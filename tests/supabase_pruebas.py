"""Versión de pruebas (pruebas/README.md): el diagnóstico de Supabase, solo para la cuenta con rol de admin.

Con un Supabase de prueba (page.route) que guarda lo que le llega y contesta como el de verdad:
- Sin rol de admin, la cinta solo dice «Versión de pruebas», y ni la página ni las pruebas se abren aunque se pidan.
- Con él, la cinta es el botón; «Hacer las 6 pruebas» llama a las seis funciones, en orden, por POST a /rest/v1/rpc/, con las
  cabeceras apikey, Authorization (Bearer y el token de la sesión), Content-Type y Content-Profile y los parámetros de cada una.
- Cada tarjeta dice el estado HTTP, el tiempo, cuántos resultados y el error; la de hold, sin ficha, y la de search_foods,
  denegada, pasan; con el claim role «admin», el aviso de que Supabase lo usa como rol de Postgres.
- El token no está en la página, ni en la consola, ni en lo guardado aparte de la sesión, ni en un error que lo repita.
- Sin conexión con Supabase, cada prueba lo dice; con el rol que no existe, cada una enseña el error.
- La app publicada (dist/stratafit.html) no lleva nada de esto, ni Supabase en su CSP.

  python3 build.py --pruebas && python3 tests/supabase_pruebas.py [dist/pruebas/index.html]
"""
import os, sys, json, base64
from playwright.sync_api import sync_playwright
from browser import launch, app_url, context_opts

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SUPA = 'https://geczdfrycywzziphetfk.supabase.co'
KEY = 'sb_publishable_44K3jEHMgy0xo57RyN91bA_qjDJk5aD'
passes, fails = [], []


def rd(n):
    t = open(os.path.join(HERE, n), encoding='utf-8').read()
    return chr(10).join(l for l in t.split(chr(10)) if not l.startswith('//'))


def check(name, cond, info=''):
    (passes if cond else fails).append(name)
    print(('  ok   ' if cond else '  FALLA'), name, ('' if cond else str(info)[:500]))


def b64(o):
    return base64.urlsafe_b64encode(json.dumps(o).encode()).decode().rstrip('=')


def token(**extra):
    """Un token con la forma de los de Firebase (la app solo lee su parte del medio; aquí nadie comprueba la firma)."""
    claims = {'iss': 'https://securetoken.google.com/stratafit-960ec', 'aud': 'stratafit-960ec', 'sub': 'prueba', 'firebase': {'sign_in_provider': 'password'}}
    claims.update(extra)
    return b64({'alg': 'RS256', 'kid': 'prueba'}) + '.' + b64(claims) + '.' + 'firmadeprueba' * 3


ADMIN = token(role='admin')
USER = token()
ROWS = [{'code': '0%d' % (8410000000000 + i), 'display_name': 'Atún %d' % i, 'original_name': 'Atún', 'brand': 'Marca', 'in_spain': True, 'quality_status': 'pass', 'basis': 100,
         'basis_hint': None, 'basis_group_flag': None, 'auto_registration_allowed': False} for i in range(3)]
LOOKUP = {
    '8410090051363': {'status': 'pass', 'food': {'code': '08410090051363', 'display_name': 'Atún claro'}, 'auto_registration_allowed': False},
    '00000000050968': {'status': 'pass', 'food': {'code': '02350965003997', 'display_name': 'Almendras'}, 'auto_registration_allowed': False},
    '00000000002820': {'status': 'hold', 'scanned_code': '00000000002820', 'canonical_code': '00000000002820', 'auto_registration_allowed': False},
}
CORS = {'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'apikey, authorization, content-type, content-profile', 'Access-Control-Allow-Methods': 'POST, OPTIONS'}


class Supabase:
    """El Supabase de prueba: guarda cada llamada (función, cabeceras y cuerpo) y contesta según `mode`: 'ok' como el de verdad,
    'off' sin conexión, 'role' como con un rol de Postgres que no existe, 'echo' con un error que repite el token y 'text' con
    una respuesta que no es JSON."""

    def __init__(self):
        self.calls, self.mode = [], 'ok'

    def __call__(self, route):
        r = route.request
        if r.method == 'OPTIONS':
            return route.fulfill(status=204, headers=CORS)
        fn = r.url.split('/rpc/')[-1]
        h = r.all_headers()
        body = json.loads(r.post_data or 'null')
        self.calls.append({'fn': fn, 'method': r.method, 'h': {k: h.get(k) for k in ('apikey', 'authorization', 'content-type', 'content-profile')}, 'body': body})
        send = lambda st, o: route.fulfill(status=st, headers={**CORS, 'Content-Type': 'application/json'}, body=json.dumps(o))
        if self.mode == 'off':
            return route.abort()
        if self.mode == 'role':
            return send(400, {'code': '22023', 'details': None, 'hint': None, 'message': 'role "admin" does not exist'})
        if self.mode == 'echo':
            return send(401, {'code': 'PGRST301', 'message': 'No se ha podido leer el JWT ' + (h.get('authorization') or '')[7:]})
        if self.mode == 'text':
            return route.fulfill(status=502, headers={**CORS, 'Content-Type': 'text/html'}, body='<html>Bad gateway</html>')
        if fn == 'search_foods_v1':
            return send(200, ROWS if body.get('p_lang') == 'es' else ROWS[:2])
        if fn == 'lookup_food_v1':
            return send(200, LOOKUP.get(body.get('p_code'), {'status': 'not_found'}))
        return send(401, {'code': '42501', 'details': None, 'hint': None, 'message': 'permission denied for function search_foods'})


def until(pg, expr, ms=20000):
    """Espera a que `expr` se cumpla en la página (wait_for_function evalúa texto, y la CSP de la app no lo deja)."""
    for _ in range(ms // 100):
        if pg.evaluate(expr):
            return True
        pg.wait_for_timeout(100)
    return False


def page(b, path, tok, errs, logs, supa):
    c = b.new_context(viewport={'width': 390, 'height': 844}, locale='es-ES', **context_opts(path))
    # la sesión, antes de la de init.js (que solo pone la suya si no hay ninguna)
    c.add_init_script("try{localStorage.setItem('ffacct',JSON.stringify({uid:'prueba',u:'Prueba',it:%s,rt:'x',exp:4102444800000,cs:{t:{v:'1.0',at:1},h:{v:'1.0',at:1,st:1}}}));localStorage.setItem('ffown','prueba')}catch(e){}" % json.dumps(tok))
    c.add_init_script(rd('init.js'))
    c.route(SUPA + '/**', supa)
    pg = c.new_page()
    pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    pg.on('console', lambda m: logs.append(m.text))
    pg.goto(app_url(path))
    until(pg, 'window.__ffok')
    pg.wait_for_timeout(300)
    return pg


def main(path):
    errs, logs = [], []
    with sync_playwright() as p:
        b = launch(p)

        print('Sin rol de admin')
        supa = Supabase()
        pg = page(b, path, USER, errs, logs, supa)
        ev = pg.evaluate
        check('la cinta dice «Versión de pruebas» y no es un botón', ev("(e=>!!e&&e.textContent.trim()=='Versión de pruebas'&&!e.querySelector('button'))(document.getElementById('pruebas'))"))
        ev("A.openSupabaseDiag()")
        pg.wait_for_timeout(300)
        ev("A.supaRun()")
        pg.wait_for_timeout(600)
        check('ni la página ni las pruebas se abren aunque se pidan', not ev("!!document.querySelector('.supa-panel')") and not supa.calls, str(supa.calls[:1]))
        pg.context.close()

        print('Con rol de admin')
        supa = Supabase()
        pg = page(b, path, ADMIN, errs, logs, supa)
        ev = pg.evaluate
        cards = lambda: ev("[...document.querySelectorAll('.supa-test')].map(c=>c.innerText.replace(/\\s+/g,' ').trim())")

        def run_all():
            ev("document.querySelector('[data-a=supaRun]').click()")
            until(pg, "(b=>!!b&&!b.disabled&&/Repetir/.test(b.innerText))(document.querySelector('[data-a=supaRun]'))", 30000)

        check('la cinta es el botón del diagnóstico', ev("!!document.querySelector('#pruebas button[data-a=openSupabaseDiag]')"))
        ev("document.querySelector('#pruebas button').click()")
        pg.wait_for_timeout(400)
        check('abre la página «Supabase · diagnóstico», sin haber llamado a nada', ev("!!document.querySelector('#sh .supa-panel')") and 'Supabase · diagnóstico' in ev("document.querySelector('#sh').innerText") and not supa.calls)
        run_all()
        fns = [c['fn'] for c in supa.calls]
        check('las seis llamadas, en orden y por POST', fns == ['search_foods_v1'] * 2 + ['lookup_food_v1'] * 3 + ['search_foods'] and all(c['method'] == 'POST' for c in supa.calls), str(fns))
        want_h = {'apikey': KEY, 'authorization': 'Bearer ' + ADMIN, 'content-type': 'application/json', 'content-profile': 'stratafit_api'}
        check('con apikey, Authorization (Bearer y el token de la sesión), Content-Type y Content-Profile', all(c['h'] == want_h for c in supa.calls),
              str([{k: (v if k != 'authorization' else (v or '')[:12]) for k, v in c['h'].items()} for c in supa.calls[:1]]))
        check('y los parámetros de cada una', [c['body'] for c in supa.calls] == [{'p_query': 'atun', 'p_lang': 'es'}, {'p_query': 'almond', 'p_lang': 'en'}, {'p_code': '8410090051363'},
                                                                              {'p_code': '00000000050968'}, {'p_code': '00000000002820'}, {'p_query': 'atun'}], str([c['body'] for c in supa.calls]))
        cs = cards()
        check('las búsquedas: HTTP 200, el tiempo y cuántos resultados, y pasan', 'HTTP 200' in cs[0] and ' ms · 3 resultados' in cs[0] and ' ms · 2 resultados' in cs[1] and all('Pasa' in c for c in cs[:2]), str(cs[:2]))
        check('los códigos con ficha: estado pass, con ficha nutricional (y el código canónico, si es otro), y pasan',
              'Estado pass · con ficha nutricional' in cs[2] and '1 resultado' in cs[2] and 'código' not in cs[2] and 'código canónico 02350965003997' in cs[3] and all('Pasa' in c for c in cs[2:4]), str(cs[2:4]))
        check('el de hold: estado hold, sin ficha nutricional, y pasa', 'Estado hold · sin ficha nutricional' in cs[4] and '0 resultados' in cs[4] and 'Pasa' in cs[4], cs[4])
        check('search_foods: HTTP 401 con su error, denegado, y pasa', 'HTTP 401' in cs[5] and '42501 · permission denied for function search_foods' in cs[5] and 'Pasa' in cs[5], cs[5])
        shown = ev("document.querySelector('#sh').innerText")
        check('«6 de 6 pasan»', '6 de 6 pasan' in shown, shown[:300])
        check('del token, solo lo que mira Supabase: de este proyecto, el proveedor y el claim role, con su aviso',
              'sí · sí' in shown and 'password' in shown and 'Claim role\nadmin' in shown and 'Supabase usa el claim role del token como rol de Postgres' in shown, shown[:600])
        stored = ev("Object.keys(localStorage).filter(k=>k!='ffacct'&&(localStorage.getItem(k)||'').includes(%s))" % json.dumps(ADMIN.split('.')[1]))
        check('el token no está en la página, ni en la consola, ni guardado aparte de la sesión',
              ADMIN.split('.')[1] not in ev("document.documentElement.outerHTML") and not any(ADMIN.split('.')[1] in l for l in logs) and not stored, str(stored))

        print('Lo que sale mal')
        supa.mode = 'echo'
        run_all()
        cs = cards()
        check('un error que repite el token lo enseña tapado', all('[token]' in c and ADMIN.split('.')[2] not in c for c in cs) and ADMIN.split('.')[1] not in ev("document.documentElement.outerHTML"), cs[0])
        supa.mode = 'role'
        run_all()
        cs = cards()
        check('con un rol que no existe, cada una enseña el error y falla (la denegada, sin decidir)',
              all('HTTP 400' in c and '22023 · role "admin" does not exist' in c for c in cs) and all('Falla' in c for c in cs[:5]) and 'Sin decidir' in cs[5], str(cs[:1] + cs[5:]))
        supa.mode = 'text'
        run_all()
        check('una respuesta que no es JSON lo dice', all('La respuesta no es JSON' in c for c in cards()), cards()[0])
        supa.mode = 'off'
        run_all()
        cs = cards()
        check('sin conexión, cada una lo dice', all('No se ha podido enviar' in c and 'HTTP —' in c for c in cs) and '0 de 6 pasan' in ev("document.querySelector('#sh').innerText"), cs[0])
        check('sin errores ni bloqueos de la CSP', not errs and not ev("window.__csp||[]"), str(errs[:3]) + str(ev("window.__csp||[]")))
        pg.context.close()

        print('La app publicada')
        app = os.path.join(ROOT, 'dist', 'stratafit.html')
        supa = Supabase()
        pg = page(b, app, ADMIN, errs, logs, supa)
        ev = pg.evaluate
        check('no lleva la cinta, ni el diagnóstico, ni Supabase en su CSP',
              not ev("!!document.getElementById('pruebas')") and ev("typeof A.openSupabaseDiag") == 'undefined' and 'supabase.co' not in ev("document.querySelector('meta[http-equiv=Content-Security-Policy]').content"))
        check('sin errores', not errs, str(errs[:3]))
        b.close()
    print('\n%d comprobaciones, %d fallos' % (len(passes) + len(fails), len(fails)))
    if fails:
        print('FALLAN:', '; '.join(fails))
        sys.exit(1)
    print('TODO CORRECTO')


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'dist', 'pruebas', 'index.html'))
