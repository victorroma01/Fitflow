"""Versión de pruebas (22-12-2026): el token de App Check, guardado en el móvil mientras vale (src/js/cloud/appcheck-guardado,
README.md; los parches de cloud/appcheck y cloud/net, en pruebas/parches/14-appcheck.json), en el navegador, con el Firebase de
prueba de tests/fakefb.py y un reCAPTCHA de prueba (tests/browser.py).
- La app publicada, igual: cada apertura carga reCAPTCHA y pide su token, y no guarda nada.
- La versión de pruebas: al entrar, pide uno y lo guarda; al volver a abrirse, usa ese (no carga reCAPTCHA ni pide otro) y cada
  petición a Firebase lo lleva.
- Pide uno nuevo si el guardado ha caducado, está a menos de 5 minutos de caducar, es de otra app de App Check, no se entiende o el
  reloj del móvil se ha atrasado.
- Si Firebase rechaza el guardado (App Check exigido), pide otro y repite la petición: sincroniza sin que se note, el nuevo queda
  guardado y también se puede entrar en una cuenta. Sin reCAPTCHA, la nube no deja, no se queda dando vueltas y el rechazado se
  borra; al volver reCAPTCHA, sincroniza.
- Un rechazo del token recién pedido en esa apertura no pide otro (como en la app publicada): se arregla al volver a abrirla.
- Lo guardado no lleva nada de la cuenta, no se sincroniza ni va en la copia de seguridad, y sigue ahí al cerrar la sesión.
  Sin errores de página ni nada anotado en Diagnóstico.

  python3 build.py && python3 build.py --pruebas && python3 tests/appcheck_guardado.py [dist/pruebas/index.html] [dist/stratafit.html]
"""
import json
import os
import re
import sys

from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from browser import RECAPTCHA, app_url, context_opts, launch, recaptcha_route  # noqa: E402
from fakefb import FakeFirebase  # noqa: E402

INIT = '\n'.join(l for l in open(os.path.join(HERE, 'init.js'), encoding='utf-8').read().split('\n') if not l.startswith('//'))
CLOUD = re.compile(r'https://(identitytoolkit|securetoken|firestore)\.googleapis\.com/')
SCRIPT = re.compile(r'^https://www\.google\.com/recaptcha/enterprise\.js')
KEEP = "JSON.parse(localStorage.getItem('ffac')||'null')"
passes, fails = [], []


def check(name, cond, info=''):
    (passes if cond else fails).append(name)
    print(('  ok   ' if cond else '  FALLA'), name, ('' if cond else str(info)[:700]))


def wait(pg, expr, timeout=20000):
    for _ in range(int(timeout / 100)):
        try:
            if pg.evaluate(expr):
                return True
        except Exception:
            pass
        pg.wait_for_timeout(100)
    return False


class Phone:
    """Un móvil con su cuenta: la página, lo que ha pedido a reCAPTCHA y el token de App Check de cada petición a Firebase."""

    def __init__(self, browser, fb, path, errs):
        self.ctx = browser.new_context(viewport={'width': 390, 'height': 844}, color_scheme='dark', **context_opts(path))
        self.ctx.add_init_script('window.__sfNoSession=1;window.__sfNet=1;window.__sfRecaptchaNet=1;')
        self.ctx.add_init_script(INIT)
        self.ctx.route(RECAPTCHA, recaptcha_route)
        fb.install(self.ctx)
        self.fb, self.sent, self.scripts = fb, [], []
        self.pg = self.ctx.new_page()
        self.pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
        self.pg.on('request', self._seen)
        self.pg.goto(app_url(path))
        wait(self.pg, 'window.__ffok')

    def _seen(self, r):
        if CLOUD.match(r.url):
            self.sent.append(r.headers.get('x-firebase-appcheck'))
        elif SCRIPT.match(r.url):
            self.scripts.append(r.url)

    def clear(self):
        """Cuenta desde aquí. Devuelve cuántos tokens se han pedido a App Check hasta ahora."""
        del self.sent[:]
        del self.scripts[:]
        return len(self.fb.exchanges)

    def login(self, user, pw, new=False):
        """Entra (o, con new, crea la cuenta, como en la app publicada: usuario y contraseña) y espera a que se abra la app."""
        pg = self.pg
        if new:
            pg.click('[data-a=loginMode][data-v=up]')
            pg.fill('#lgp2', pw)
            pg.evaluate("for (const id of ['lgc1','lgc2']) { const e=document.getElementById(id); if (e && !e.checked) e.click(); }")
        pg.fill('#lgu', user)
        pg.fill('#lgp', pw)
        pg.click('[data-a=loginSubmit]')
        wait(pg, "!!document.querySelector('[data-a=consentAccept]') || !document.getElementById('lgw') || /No se ha podido/.test(document.getElementById('lgw').innerText)", 25000)
        if pg.evaluate("!!document.querySelector('[data-a=consentAccept]')"):
            pg.evaluate("for (const id of ['lgc1','lgc2']) { const e=document.getElementById(id); if (e && !e.checked) e.click(); }")
            pg.click('[data-a=consentAccept]')
        ok = wait(pg, "window.__ffok && !document.getElementById('lgw')", 20000)
        self.quiet()
        return ok

    def quiet(self):
        self.pg.evaluate("for (const id of ['tour','wlc']) { const e=document.getElementById(id); if (e) e.remove(); } S.tourSeen=1")

    def reopen(self):
        self.pg.reload()
        wait(self.pg, 'window.__ffok')
        self.quiet()

    def sync(self):
        """Sincroniza ahora y dice cómo ha quedado. (Después, la app mira si hay mensajes nuevos en el chat: también se espera a eso.)"""
        st = self.pg.evaluate("syncNow({full:1}).then(() => syncState().st)")
        self.pg.wait_for_timeout(300)
        return st

    def noted(self):
        return [x['m'] for x in self.pg.evaluate('errorLog()') if x['w'] == 'App Check']


def main(path, prod):
    errs = []
    with sync_playwright() as p:
        b = launch(p)
        fb = FakeFirebase()
        fb.enforce = True

        print('La app publicada, igual')
        a = Phone(b, fb, prod, errs)
        ok = a.login('Ana_1', 'contraseña-1', new=True)
        a.sync()
        n = a.clear()
        a.reopen()
        st = a.sync()
        check('cada apertura carga reCAPTCHA y pide su token', ok and st == 'ok' and len(a.scripts) == 1 and len(fb.exchanges) == n + 1, str([ok, st, a.scripts, len(fb.exchanges) - n]))
        check('y no guarda nada', a.pg.evaluate(KEEP) is None, a.pg.evaluate(KEEP))
        a.ctx.close()

        print('La versión de pruebas, la primera vez')
        a = Phone(b, fb, path, errs)
        n = a.clear()
        ok = a.login('Ana_1', 'contraseña-1')
        st = a.sync()
        c = a.pg.evaluate(KEEP)
        check('al entrar, un solo token (también tras recargarse la app)', ok and st == 'ok' and len(fb.exchanges) == n + 1, str([ok, st, len(fb.exchanges) - n]))
        check('y queda guardado, con su caducidad (una hora)', bool(c) and c['t'] == 'ac-tok' and 3500e3 < c['x'] - c['s'] <= 3600e3, str(c))
        check('sin nada de la cuenta', bool(c) and sorted(c) == ['a', 's', 't', 'x'] and 'Ana_1' not in json.dumps(c), str(c))

        print('Al volver a abrirse')
        n = a.clear()
        a.reopen()
        st = [a.sync(), a.sync()]
        check('usa el guardado: ni carga reCAPTCHA ni pide otro', st == ['ok', 'ok'] and not a.scripts and len(fb.exchanges) == n, str([st, a.scripts, len(fb.exchanges) - n]))
        check('y cada petición a Firebase lo lleva', len(a.sent) > 2 and all(h == 'ac-tok' for h in a.sent), str(a.sent[:6]))

        print('Un guardado que no sirve')
        for name, js in [
            ('caducado', "k.x=Date.now()-1000"),
            ('a menos de 5 minutos de caducar', "k.x=Date.now()+2e5"),
            ('de otra app de App Check', "k.a='1:otra:web:app'"),
            ('guardado con el reloj adelantado', "k.s=Date.now()+36e5;k.x=Date.now()+72e5"),
            ('que no se entiende', "k='roto'"),
        ]:
            a.pg.evaluate("(()=>{let k=%s;%s;localStorage.setItem('ffac',typeof k=='string'?k:JSON.stringify(k))})()" % (KEEP, js))
            n = a.clear()
            a.reopen()
            st = a.sync()
            c = a.pg.evaluate("(()=>{try{return %s}catch(e){return 'roto'}})()" % KEEP)
            check(name + ': pide uno nuevo y lo guarda', st == 'ok' and len(fb.exchanges) == n + 1 and isinstance(c, dict) and c['t'] == 'ac-tok' and c['x'] - c['s'] > 3500e3, str([st, len(fb.exchanges) - n, c]))

        print('Firebase rechaza el guardado')
        fb.ac_token = 'ac-dos'
        n = a.clear()
        a.reopen()
        st = a.sync()
        seen = list(a.sent)
        check('pide otro y repite la petición: la app sincroniza igual', st == 'ok' and len(fb.exchanges) == n + 1 and seen[:1] == ['ac-tok'] and seen[-1] == 'ac-dos', str([st, len(fb.exchanges) - n, seen]))
        check('el nuevo queda guardado', (a.pg.evaluate(KEEP) or {}).get('t') == 'ac-dos', a.pg.evaluate(KEEP))
        n = a.clear()
        a.reopen()
        st = a.sync()
        check('y la próxima vez se usa ese', st == 'ok' and len(fb.exchanges) == n and not a.scripts and set(a.sent) == {'ac-dos'}, str([st, len(fb.exchanges) - n, a.sent[:4]]))

        print('Y sin reCAPTCHA')
        fb.ac_token = 'ac-tres'
        n_logs = a.pg.evaluate('S.logs.length')
        a.ctx.route(SCRIPT, lambda r: r.abort())
        n = a.clear()
        a.reopen()
        st = a.sync()
        check('la nube no deja sincronizar, lo de este móvil sigue entero y no se repite sin fin', st != 'ok' and a.pg.evaluate('S.logs.length') == n_logs and len(a.sent) < 12, str([st, len(a.sent)]))
        check('el rechazado se borra', a.pg.evaluate(KEEP) is None, a.pg.evaluate(KEEP))
        noted = a.noted()
        check('y lo que queda anotado es que reCAPTCHA no cargó', noted == ['reCAPTCHA no cargó'], str(noted))
        a.ctx.unroute(SCRIPT)
        st = a.sync()
        check('al volver reCAPTCHA, sincroniza y se guarda el nuevo', st == 'ok' and (a.pg.evaluate(KEEP) or {}).get('t') == 'ac-tres', str([st, a.pg.evaluate(KEEP)]))

        print('Al entrar en una cuenta')
        a.pg.evaluate("A.signOutConfirmed()")
        out = wait(a.pg, "!!document.getElementById('lgw')", 15000)
        check('al cerrar la sesión, el token sigue guardado (es del móvil, no de la cuenta)', out and (a.pg.evaluate(KEEP) or {}).get('t') == 'ac-tres', str([out, a.pg.evaluate(KEEP)]))
        fb.ac_token = 'ac-cuatro'
        n = a.clear()
        ok = a.login('Ana_1', 'contraseña-1')
        st = a.sync()
        check('con un guardado que Firebase ya no acepta, se entra a la primera', ok and st == 'ok' and len(fb.exchanges) == n + 1 and a.sent[0] == 'ac-tres', str([ok, st, len(fb.exchanges) - n, a.sent[:4]]))

        print('Un rechazo que no es por el guardado')
        a.pg.evaluate("localStorage.removeItem('ffac')")
        a.reopen()
        a.sync()
        fb.ac_token = 'ac-cinco'
        n = a.clear()
        st = a.sync()
        check('con el token recién pedido en esta apertura, no pide otro: como en la app publicada', st != 'ok' and len(fb.exchanges) == n and set(a.sent) == {'ac-cuatro'}, str([st, len(fb.exchanges) - n, a.sent[:4]]))
        a.reopen()
        st = a.sync()
        check('y al volver a abrirse, se arregla solo', st == 'ok' and a.sent[-1] == 'ac-cinco', str([st, a.sent[-4:]]))

        print('Lo demás')
        kept = (a.pg.evaluate(KEEP) or {}).get('t')
        blob = a.pg.evaluate("JSON.stringify(buildBackup())")
        check('la copia de seguridad no lo lleva', kept == 'ac-cinco' and len(blob) > 100 and kept not in blob and 'ffac' not in blob, blob[:120])
        check('ni la nube', len(fb.docs) > 2 and kept not in str(fb.docs), str(list(fb.docs)))
        check('sin errores de página', not errs, str(errs[:4]))
        b.close()

    print()
    print('%d comprobaciones, %d fallos' % (len(passes) + len(fails), len(fails)))
    print('TODO CORRECTO' if not fails else 'FALLA: ' + ' · '.join(fails[:20]))
    return 1 if fails else 0


if __name__ == '__main__':
    HERE_ROOT = os.path.dirname(HERE)
    args = [x for x in sys.argv[1:] if not x.startswith('-')]
    sys.exit(main(os.path.abspath(args[0] if args else os.path.join(HERE_ROOT, 'dist', 'pruebas', 'index.html')),
                  os.path.abspath(args[1] if len(args) > 1 else os.path.join(HERE_ROOT, 'dist', 'stratafit.html'))))
