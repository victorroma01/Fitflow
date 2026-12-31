"""Versión de pruebas (31-12-2026): los fallos de la app llegan solos, si la persona lo permite (src/js/system/errores, README.md; lo que cambia en otros
módulos, en pruebas/parches/26-errores.json). En el navegador, con el Firebase de prueba de tests/fakefb.py, que aplica lo que dicen las reglas (appErrors,
en firestore.rules). Lo que se envía de cada fallo y lo que hace GitHub con ellos se prueba sin navegador, en tests/errores.test.mjs.
- La app publicada, igual: ni pregunta, ni la casilla de Ajustes, ni nada en la nube.
- Si no ha fallado nada, no se pregunta. Quedarse sin conexión no es un fallo.
- Cuando algo falla, tras sincronizar y con la app tranquila, se pregunta una sola vez. Hasta que se dice que sí no se envía nada; con «No enviar» o cerrándola sin
  contestar, nunca. No se vuelve a preguntar, tampoco al abrir la app otra vez.
- Con «Enviar», o desde Ajustes → Soporte, llega un aviso con la forma que piden las reglas y sin nada de la persona: ni su usuario, ni su correo, ni su
  cuenta, ni lo que ha escrito. Como mucho uno al día, y después solo los fallos nuevos. Sin conexión, espera.
- Al quitarlo en Ajustes se borra lo que estuviera sin recoger. También con «Borrar todos los datos» y con «Eliminar cuenta».
- Con otra cuenta en el mismo móvil se vuelve a preguntar. La Política de privacidad 1.0.8 lo cuenta, en los dos idiomas. En inglés, todo traducido. En 320 px
  nada se sale.

  python3 build.py && python3 build.py --pruebas && python3 tests/errores.py [dist/pruebas/index.html] [dist/stratafit.html]
"""
import json
import os
import re
import sys
import time

from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import contacto  # noqa: E402  los móviles y las cuentas de prueba
from browser import launch  # noqa: E402
from contacto import Fake, Phones, wait  # noqa: E402

ROOT = os.path.dirname(HERE)
passes, fails, errs = [], [], contacto.errs
MINE = 'prueba: algo falla'
TOAST = "document.querySelector('#tt').innerText"
# lo que se pregunta: el título, el texto y los botones (con lo que hace cada uno)
ASK = "(d=>d&&d.innerText.trim()&&d.querySelector('button')?{text:d.innerText.replace(/\\s+/g,' ').trim(),go:[...d.querySelectorAll('button')].map(b=>[b.innerText.trim(),b.dataset.v])}:null)(document.querySelector('#dg'))"
# la casilla de Ajustes → Soporte: si está puesta y su texto
ROW = "(A.openSettings(),(e=>e?[e.querySelector('input').checked,e.innerText.replace(/\\s+/g,' ').trim(),e.scrollWidth-e.clientWidth]:null)(document.querySelector('#ajs .pf-fails')))"
KEPT = "JSON.parse(localStorage.getItem('fffails')||'null')"


def check(name, cond, info=''):
    (passes if cond else fails).append(name)
    print(('  ok   ' if cond else '  FALLA'), name, ('' if cond else str(info)[:900]))


def crash(pg, text=MINE):
    """Algo falla en la app, como fallaría de verdad."""
    pg.evaluate("m=>{queueMicrotask(()=>{throw new Error(m)})}", text)
    pg.wait_for_timeout(150)


def sync(pg, ms=700):
    pg.evaluate('syncNow()')
    pg.wait_for_timeout(ms)


def sent(fb, a):
    return fb.data('appErrors/' + a['uid'])


def tapped(pg, action):
    pg.click('#dg [data-v=%s]' % action)
    pg.wait_for_timeout(500)


def main(path, prod):
    with sync_playwright() as p:
        b = launch(p)
        fb = Fake()
        k = Phones(b, fb, path)

        print('La app publicada, igual')
        leo = fb.account('Leo_9')
        c, pg = k.phone(leo, path=prod)
        crash(pg)
        sync(pg)
        check('ni pregunta ni casilla, y no guarda ni envía nada', pg.evaluate(ASK) is None and pg.evaluate(ROW) is None and pg.evaluate(KEPT) is None and sent(fb, leo) is None, pg.evaluate(ASK))
        c.close()

        print('Preguntar')
        mia = fb.account('mia_2', email='mia@example.com')
        c, pg = k.phone(mia)
        ev = pg.evaluate
        sync(pg)
        row = ev(ROW)
        check('sin ningún fallo no se pregunta; en Ajustes → Soporte, la casilla, sin poner', ev(ASK) is None and ev(KEPT) is None and row and not row[0] and row[1].startswith('Enviar los fallos de la app'), [ev(ASK), row])
        ev('A.closeSheet()')
        ev("queueMicrotask(()=>{throw new TypeError('Failed to fetch')})")
        pg.wait_for_timeout(150)
        sync(pg)
        check('quedarse sin conexión no es un fallo', ev(ASK) is None, ev(ASK))
        crash(pg, MINE + ' al leer «Mi rutina» de mia_2 (mia@example.com) en users/' + mia['uid'] + '/data/core')
        ev('A.openSettings()')
        pg.wait_for_timeout(300)
        sync(pg)
        busy = ev(ASK)
        ev('A.closeSheet()')
        pg.wait_for_timeout(400)
        sync(pg)
        q = ev(ASK)
        check('si algo falla, se pregunta al volver a la app, no en medio de otra cosa', busy is None and q and q['text'].startswith('¿Nos avisas de los fallos?') and 'Nunca tu usuario, tus registros ni nada que hayas escrito' in q['text']
              and q['go'] == [['No enviar', 'failsNo'], ['Enviar', 'failsYes']], [busy, q])
        look = ev("[...document.querySelectorAll('#dg button')].map(b=>(s=>[s.backgroundColor,s.color,s.fontWeight,Math.round(b.getBoundingClientRect().height)].join())(getComputedStyle(b)))")
        check('las dos respuestas pesan lo mismo', len(set(look)) == 1, look)
        check('y hasta que conteste no se envía nada', sent(fb, mia) is None, sent(fb, mia))
        tapped(pg, 'failsNo')
        check('con «No enviar» no se envía', ev(TOAST) == 'La app no enviará los fallos' and ev(KEPT)['ok'] == 0 and sent(fb, mia) is None, [ev(TOAST), ev(KEPT), sent(fb, mia)])
        crash(pg, 'otro fallo distinto')
        sync(pg)
        again = ev(ASK)
        pg.reload()
        wait(pg, 'window.__ffok')
        pg.wait_for_timeout(600)
        k.shut(pg)
        crash(pg, 'y otro más')
        sync(pg)
        check('no se vuelve a preguntar, tampoco al abrir la app otra vez', again is None and ev(ASK) is None and sent(fb, mia) is None, [again, ev(ASK)])

        print('Enviar')
        ev('A.openSettings()')
        pg.click('#ajs .pf-fails')
        pg.wait_for_timeout(600)
        d = sent(fb, mia)
        got = json.loads(d['e']) if d else []
        check('se activa en Ajustes → Soporte, y lo que había fallado llega ya', ev(TOAST) == 'Gracias. La app nos avisará si algo falla' and d and set(d) == {'v', 'b', 'd', 'l', 'c', 'at', 'e'} and d['l'] == 'es' and d['b'].startswith('pruebas ') and len(got) == 3, [ev(TOAST), d])
        whole = json.dumps(d, ensure_ascii=False)
        check('sin nada de la persona: ni usuario, ni correo, ni cuenta, ni lo que ha escrito', d and not re.search(r'mia_2|example|Mi rutina|%s|http' % mia['uid'], whole, re.I) and '[correo]' in whole, whole)
        check('con lo que hace falta para arreglarlo: dónde, qué, por dónde iba el código, la versión y cuántas veces', got and all(set(x) == {'w', 'm', 's', 'v', 'n', 'a', 'z'} for x in got)
              and any(x['m'].startswith('Error: ' + MINE) or x['m'].startswith(MINE) for x in got) and d['d'], got)
        crash(pg, 'el fallo de luego')
        sync(pg)
        check('como mucho, un aviso al día', sent(fb, mia) == d, sent(fb, mia))
        # al día siguiente
        ev("(o=>localStorage.setItem('fffails',JSON.stringify({...o,d:o.d-21*36e5})))(%s)" % KEPT)
        fb.docs['appErrors/' + mia['uid']]['fields']['at'] = {'integerValue': str(d['at'] - 21 * 3600000)}
        ev('A.closeSheet()')
        sync(pg)
        d2 = sent(fb, mia)
        got = json.loads(d2['e'])
        check('al día siguiente, solo lo nuevo', len(got) == 1 and 'el fallo de luego' in got[0]['m'], got)
        # otro móvil de la cuenta ya ha enviado los suyos hoy: las reglas no admiten otro
        c2, p2 = k.phone(mia, store={'fffails': json.dumps({'u': mia['uid'], 'ok': 1, 'at': d['c']})})
        crash(p2, 'en el otro móvil')
        sync(p2)
        check('dos móviles, un aviso al día entre los dos: el segundo espera a mañana', sent(fb, mia) == d2 and p2.evaluate(KEPT)['d'] > 0 and not p2.evaluate("errorLog().some(e=>/PERMISSION/.test(e.m))"), [p2.evaluate(KEPT), sent(fb, mia)])
        c2.close()
        ev('A.openSettings()')
        pg.click('#ajs .pf-fails')
        pg.wait_for_timeout(600)
        check('al quitarlo se borra lo que estuviera sin recoger, y no se envía nada más', ev(TOAST) == 'La app no enviará los fallos' and sent(fb, mia) is None and ev(ROW)[0] is False, [ev(TOAST), sent(fb, mia)])
        c.close()

        print('Con «Enviar», sin conexión y con otra cuenta')
        ana = fb.account('ana_4', email='ana@example.com')
        c, pg = k.phone(ana)
        ev = pg.evaluate
        crash(pg)
        sync(pg)
        fb.set_offline(c, True)
        tapped(pg, 'failsYes')
        off = sent(fb, ana)
        fb.set_offline(c, False)
        sync(pg, 1200)
        d = sent(fb, ana)
        check('sin conexión espera y sale al volver la red', off is None and ev(KEPT)['ok'] == 1 and d and MINE in d['e'], [off, d, ev(KEPT)])
        bea = fb.account('bea_5', email='bea@example.com')
        kept = ev("localStorage.getItem('fffails')")
        log = ev("localStorage.getItem('fferr')")
        c.close()
        c, pg = k.phone(bea, store={'fffails': kept, 'fferr': log})
        ev = pg.evaluate
        sync(pg)
        check('lo que contestó una cuenta no vale para otra: se le pregunta', (ev(ASK) or {}).get('text', '').startswith('¿Nos avisas') and sent(fb, bea) is None, ev(ASK))
        pg.reload()
        wait(pg, 'window.__ffok')
        pg.wait_for_timeout(600)
        k.shut(pg)
        sync(pg)
        check('cerrar la app sin contestar es que no', ev(ASK) is None and ev(KEPT)['u'] == bea['uid'] and ev(KEPT)['ok'] == 0 and sent(fb, bea) is None, [ev(ASK), ev(KEPT)])
        c.close()

        print('Borrar')
        def allowed(user):
            """Un móvil con una cuenta que ya deja enviarlos y tiene un aviso sin recoger."""
            who = fb.account(user, email=user + '@example.com')
            c, pg = k.phone(who, store={'fffails': json.dumps({'u': who['uid'], 'ok': 1, 'at': int(time.time() * 1000) - 5000})})
            crash(pg)
            sync(pg)
            return who, c, pg, sent(fb, who) is not None
        who, c, pg, was = allowed('zoe_7')
        pg.evaluate('A.resetAllAsk()')
        pg.wait_for_timeout(300)
        pg.fill('#erw', 'BORRAR')
        pg.evaluate('window.__same=1')
        pg.click('#dg [data-v=resetAllConfirmed]')
        wait(pg, '!window.__same&&window.__ffok', 30000)
        check('«Borrar todos los datos» se lleva también el aviso sin recoger', was and sent(fb, who) is None, [was, sent(fb, who)])
        c.close()
        who, c, pg, was = allowed('pia_8')
        pg.evaluate("A.closeSheet();A.openSettings();A.openSettingsPage(0,{dataset:{v:'cuenta'}});A.openDeleteAccount()")
        pg.wait_for_timeout(500)
        pg.fill('#dlp', 'contraseña-1')
        pg.evaluate('A.deleteAccountAsk()')
        pg.wait_for_timeout(300)
        with pg.expect_navigation(timeout=30000):
            pg.evaluate("document.querySelector('#dg [data-v=deleteAccountConfirmed]').click()")
        wait(pg, "window.__ffok&&!!document.getElementById('lgw')")
        check('y «Eliminar cuenta»: no queda nada suyo, ni en la nube ni en el móvil', was and not [x for x in fb.docs if who['uid'] in x] and pg.evaluate(KEPT) is None, [was, [x for x in fb.docs if who['uid'] in x], pg.evaluate(KEPT)])
        c.close()
        who, c, pg, was = allowed('sol_9')
        with pg.expect_navigation(timeout=30000):
            pg.evaluate('A.signOutConfirmed()')
        wait(pg, "window.__ffok&&!!document.getElementById('lgw')")
        check('al cerrar la sesión, lo que contestó se quita del móvil con lo demás de la cuenta', was and pg.evaluate(KEPT) is None, pg.evaluate(KEPT))
        c.close()

        print('La Política de privacidad')
        for lang, want in (('es', ['31 de diciembre de 2026 · Versión 1.0.8', 'Errores de la aplicación. Si lo activas, cuando algo falla la aplicación nos envía el error, la parte donde ha ocurrido, su versión y el tipo de dispositivo y de navegador. No incluye tu nombre de usuario ni tus registros. Puedes desactivarlo en Ajustes cuando quieras.',
                                   'la fotografía de perfil y el envío de errores.', 'Los errores de la aplicación solo se envían si lo has activado.', 'Errores de la aplicación: 30 días.']),
                           ('en', ['December 31, 2026 · Version 1.0.8', 'App errors. If you turn it on, when something fails the app sends us the error, the part where it happened, its version, and the type of device and browser. It does not include your username or your records. You can turn it off in Settings whenever you want.',
                                   'the profile photo and sending errors.', 'App errors are only sent if you have turned that on.', 'App errors: 30 days.'])):
            c, pg = k.phone(mia, lang=lang)
            asked = pg.evaluate("!!document.querySelector('.consent-check')")
            pg.evaluate("A.openLegal(0,{dataset:{v:'privacy'}})")
            wait(pg, "/1\\.0\\.8/.test(document.getElementById('sh').innerText)")
            text = re.sub(r'\s+', ' ', pg.inner_text('#sh'))
            check('la 1.0.8 cuenta qué se envía, solo si se activa, y cuánto se guarda, sin tener que aceptar nada otra vez (%s)' % lang, not asked and all(x in text for x in want), [asked, [x for x in want if x not in text]])
            c.close()

        print('En inglés y en 320 px')
        eva = fb.account('eva_6', email='eva@example.com')
        for lang in ('es', 'en'):
            fb.docs.pop('appErrors/' + eva['uid'], None)
            c, pg = k.phone(eva, lang=lang, w=320, h=568)
            ev = pg.evaluate
            crash(pg)
            sync(pg)
            q = ev(ASK)
            cut = ev("(d=>[...d.querySelectorAll('*')].filter(e=>e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).display!='inline').length)(document.querySelector('#dg'))")
            tapped(pg, 'failsYes')
            row = ev(ROW)
            miss = [x for x in ev('[...window.__i18nMiss]') if re.search(r'fall|envi|avis', x, re.I)]
            check('nada se sale (%s)' % lang, cut == 0 and row and row[2] <= 0 and ev("document.documentElement.scrollWidth<=innerWidth"), [cut, row])
            if lang == 'en':
                check('la pregunta y la casilla, en inglés', q['text'].startswith('Will you let us know when something fails?') and [x[0] for x in q['go']] == ["Don't send", 'Send'] and row[0] and row[1].startswith('Send app errors')
                      and not miss and sent(fb, eva)['l'] == 'en', [q, row, miss, sent(fb, eva)])
            c.close()
        b.close()
    left = [e for e in errs if not re.search(r'prueba: algo falla|otro fallo distinto|y otro más|el fallo de luego|en el otro móvil|Failed to fetch', e)]
    check('sin otros errores de página', not left, left[:5])
    print('\n%d correctas, %d fallos' % (len(passes), len(fails)))
    sys.exit(1 if fails else 0)


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'dist', 'pruebas', 'index.html'), sys.argv[2] if len(sys.argv) > 2 else os.path.join(ROOT, 'dist', 'stratafit.html'))
