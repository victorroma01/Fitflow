"""Versión de pruebas (pruebas/README.md): el diagnóstico de Supabase, para cualquier cuenta con la sesión iniciada.

Con un Supabase de prueba (page.route) que guarda lo que le llega y contesta como el de verdad, y la renovación del token de
Firebase (securetoken.googleapis.com) también de prueba:
- Sin sesión, la cinta solo dice «Versión de pruebas», y ni la página ni las pruebas se abren aunque se pidan.
- Con una cuenta normal, la cinta es el botón; «Hacer las 7 pruebas» llama a las siete funciones, en orden, por POST a
  /rest/v1/rpc/, con las cabeceras apikey, Authorization (Bearer y el token de la sesión; la 7.ª, sin ella), Content-Type y
  Content-Profile y los parámetros de cada una. Cada tarjeta dice el estado HTTP, el tiempo, cuántos resultados y el error.
- La primera ronda de la página es en frío, y las siguientes y las de «Medir», en caliente: la tabla de tiempos y la lista
  de rondas lo dicen, y las comprobaciones, qué se ha hecho.
- «Renovar el token y repetir» pide uno nuevo a Firebase, y la ronda va con él.
- Al cerrar la sesión y volver a entrar, las rondas siguen ahí, y la siguiente es de una sesión nueva; con la cuenta de admin,
  el aviso del claim role.
- El informe junta las comprobaciones, los tiempos y las rondas, sin tokens, ni el uid, ni el usuario, ni el correo (lo que
  queda en la pestaña, tampoco). «Borrar los resultados» los quita.
- Lo que sale mal: un error que repite el token, el rol que no existe, una respuesta que no es JSON, el límite de llamadas y
  sin conexión.
- La app publicada (dist/stratafit.html) no lleva nada de esto, ni Supabase en su CSP.

  python3 build.py --pruebas && python3 tests/supabase_pruebas.py [dist/pruebas/index.html]
"""
import os, re, sys, json, time, base64
from urllib.parse import parse_qs
from playwright.sync_api import sync_playwright
from browser import launch, app_url, context_opts

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SUPA = 'https://geczdfrycywzziphetfk.supabase.co'
KEY = 'sb_publishable_44K3jEHMgy0xo57RyN91bA_qjDJk5aD'
STORE = 'ffpruebas-supabase'
# lo que no puede salir en el informe ni quedarse en la pestaña: el uid, el usuario, el correo y los tokens
UID, USERNAME, MAIL = 'uid-secreto-123', 'Usuaria-Secreta', 'usuaria-secreta@correo.example'
SECRETS = [UID, USERNAME, MAIL, 'rt-secreto']
passes, fails = [], []


def rd(n):
    t = open(os.path.join(HERE, n), encoding='utf-8').read()
    return chr(10).join(l for l in t.split(chr(10)) if not l.startswith('//'))


def check(name, cond, info=''):
    (passes if cond else fails).append(name)
    print(('  ok   ' if cond else '  FALLA'), name, ('' if cond else str(info)[:500]))


def b64(o):
    return base64.urlsafe_b64encode(json.dumps(o).encode()).decode().rstrip('=')


def token(sig, auth=None, **extra):
    """Un token con la forma de los de Firebase, hecho ahora (la app solo lee su parte del medio; aquí nadie comprueba la firma).
    auth: cuándo se entró (auth_time); si no se dice, ahora, como al iniciar sesión."""
    now = int(time.time())
    claims = {'iss': 'https://securetoken.google.com/stratafit-960ec', 'aud': 'stratafit-960ec', 'sub': UID, 'user_id': UID, 'email': MAIL,
              'auth_time': now if auth is None else auth, 'iat': now, 'exp': now + 3600,
              'firebase': {'sign_in_provider': 'password', 'identities': {'email': [MAIL]}}}
    claims.update(extra)
    t = b64({'alg': 'RS256', 'kid': 'prueba'}) + '.' + b64(claims) + '.' + ('firma' + sig) * 4
    SECRETS.extend(t.split('.')[1:])
    return t


def session(tok, rt):
    return {'uid': UID, 'u': USERNAME, 'it': tok, 'rt': rt, 'exp': 4102444800000, 'cs': {'t': {'v': '1.0', 'at': 1}, 'h': {'v': '1.0', 'at': 1, 'st': 1}}}


def seed(sess):
    """La sesión de la primera carga, antes que la de init.js (que solo pone la suya si no hay ninguna). Al recargar no se vuelve
    a poner: con la sesión cerrada, la página sigue sin ella (y init.js tampoco pone la suya)."""
    first = "localStorage.setItem('ffacct',%s);localStorage.setItem('ffown',%s)" % (json.dumps(json.dumps(sess)), json.dumps(UID)) if sess else 'window.__sfNoSession=1'
    return "try{if(!sessionStorage.getItem('t-seeded')){sessionStorage.setItem('t-seeded','1');%s}else if(!localStorage.getItem('ffacct'))window.__sfNoSession=1}catch(e){}" % first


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
    'off' sin conexión, 'text' con una respuesta que no es JSON, 'role' como con un rol de Postgres que no existe, 'echo' con un
    error que repite el token y 'limit' como al pasar del límite de llamadas. Sin token, como el de verdad: 401 (la función pide
    una sesión de Firebase)."""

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
        if self.mode == 'text':
            return route.fulfill(status=502, headers={**CORS, 'Content-Type': 'text/html'}, body='<html>Bad gateway</html>')
        if not h.get('authorization'):
            return send(401, {'code': '42501', 'details': None, 'hint': None, 'message': 'Firebase authentication required'})
        if self.mode == 'role':
            return send(400, {'code': '22023', 'details': None, 'hint': None, 'message': 'role "admin" does not exist'})
        if self.mode == 'echo':
            return send(401, {'code': 'PGRST301', 'message': 'No se ha podido leer el JWT ' + (h.get('authorization') or '')[7:]})
        if self.mode == 'limit' and fn.endswith('_v1'):
            return send(429, {'code': 'PT429', 'details': None, 'hint': None, 'message': 'Too many requests'})
        if fn == 'search_foods_v1':
            return send(200, ROWS if body.get('p_lang') == 'es' else ROWS[:2])
        if fn == 'lookup_food_v1':
            return send(200, LOOKUP.get(body.get('p_code'), {'status': 'not_found'}))
        return send(401, {'code': '42501', 'details': None, 'hint': None, 'message': 'permission denied for function search_foods'})


class Google:
    """Firebase de prueba: la renovación del token (securetoken.googleapis.com), como la de verdad, da un token nuevo (con la
    misma hora de entrada, `auth`) y otro refresh token, pero solo a los refresh tokens de `valid`; guarda lo que se le pidió y
    los tokens que ha dado. Lo demás de googleapis.com (la sincronización, App Check), sin conexión. La app también renueva el
    token por su cuenta, al empezar a sincronizar tras abrirse (cloud/sync): esa renovación puede llegar aquí."""

    def __init__(self):
        self.refreshes, self.issued, self.valid, self.auth = [], [], set(), None

    def __call__(self, route):
        r = route.request
        if r.method == 'OPTIONS':
            return route.fulfill(status=204, headers={'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': 'POST, GET, OPTIONS'})
        q = parse_qs(r.post_data or '') if r.method == 'POST' else {}
        if '//securetoken.googleapis.com/v1/token' in r.url and (q.get('refresh_token') or [''])[0] in self.valid:
            self.refreshes.append(q)
            tok, rt = token('renovado%d' % len(self.issued), auth=self.auth), 'rt-secreto-r%d' % len(self.issued)
            self.issued.append(tok)
            self.valid.add(rt)
            return route.fulfill(status=200, headers={'Access-Control-Allow-Origin': '*', 'Content-Type': 'application/json'},
                                 body=json.dumps({'id_token': tok, 'refresh_token': rt, 'expires_in': '3600', 'token_type': 'Bearer', 'user_id': UID}))
        return route.abort()


def until(pg, expr, ms=20000):
    """Espera a que `expr` se cumpla en la página (wait_for_function evalúa texto, y la CSP de la app no lo deja)."""
    for _ in range(ms // 100):
        if pg.evaluate(expr):
            return True
        pg.wait_for_timeout(100)
    return False


def page(b, path, sess, errs, logs, supa, goog):
    c = b.new_context(viewport={'width': 390, 'height': 844}, locale='es-ES', **context_opts(path))
    c.add_init_script(seed(sess))
    # googleapis.com, a la ruta de prueba (init.js la cerraría entera, también la renovación del token)
    c.add_init_script('window.__sfNet=1')
    c.add_init_script(rd('init.js'))
    c.route(SUPA + '/**', supa)
    c.route(re.compile(r'^https://[^/]*googleapis\.com/'), goog)
    c.route(re.compile(r'^https://www\.(google|gstatic)\.com/'), lambda r: r.abort())
    pg = c.new_page()
    pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    pg.on('console', lambda m: logs.append(m.text))
    pg.goto(app_url(path))
    until(pg, 'window.__ffok')
    pg.wait_for_timeout(300)
    return pg


def reload(pg, js):
    """Ejecuta js (que recarga la página) y espera a la página nueva."""
    with pg.expect_navigation(timeout=20000):
        pg.evaluate(js)
    until(pg, 'window.__ffok')
    pg.wait_for_timeout(300)


def main(path):
    errs, logs = [], []
    with sync_playwright() as p:
        b = launch(p)

        print('Sin sesión')
        supa = Supabase()
        pg = page(b, path, None, errs, logs, supa, Google())
        ev = pg.evaluate
        check('la cinta dice «Versión de pruebas» y no es un botón', ev("(e=>!!e&&e.textContent.trim()=='Versión de pruebas'&&!e.querySelector('button'))(document.getElementById('pruebas'))"))
        ev("A.openSupabaseDiag()")
        pg.wait_for_timeout(300)
        ev("A.supaRun()")
        pg.wait_for_timeout(600)
        check('ni la página ni las pruebas se abren aunque se pidan', not ev("!!document.querySelector('#supa')") and not supa.calls, str(supa.calls[:1]))
        pg.context.close()

        print('Con una cuenta normal')
        supa, goog = Supabase(), Google()
        auth0 = int(time.time()) - 600
        user = token('normal', auth=auth0)
        pg = page(b, path, session(user, 'rt-secreto-1'), errs, logs, supa, goog)
        ev = pg.evaluate
        cards = lambda: ev("[...document.querySelectorAll('[data-supa]')].map(c=>c.innerText.replace(/\\s+/g,' ').trim())")
        shown = lambda: ev("document.querySelector('#sh').innerText")
        summary = lambda: ev("(e=>e?e.textContent.trim():'')(document.getElementById('supa-sum'))")
        rows = lambda: ev("[...document.querySelectorAll('#supa-rounds [data-round]')].map(e=>e.textContent.trim())")
        checks = lambda: dict(ev("[...document.querySelectorAll('#supa-checks > div')].map(e=>[e.children[0].textContent.trim(),e.children[1].textContent.trim()])"))

        def act(a, n, ms=30000):
            """Toca el botón `a` de la página y espera a que acabe la ronda n."""
            ev("document.querySelector('[data-a=%s]').click()" % a)
            return until(pg, "(b=>!!b&&!b.disabled)(document.querySelector('[data-a=supaRun]'))&&/^Ronda %d,/.test((document.getElementById('supa-sum')||{}).textContent||'')" % n, ms)

        def open_page():
            ev("document.querySelector('#pruebas button').click()")
            pg.wait_for_timeout(400)

        check('la cinta es el botón del diagnóstico', ev("!!document.querySelector('#pruebas button[data-a=openSupabaseDiag]')"))
        open_page()
        s = shown()
        check('abre la página «Supabase · diagnóstico», sin haber llamado a nada', ev("!!document.querySelector('#sh #supa')") and 'Supabase · diagnóstico' in s and not supa.calls)
        check('del token, lo que mira Supabase (de este proyecto, el proveedor, sin claim role) y sus horas, sin el aviso de admin',
              'sí · sí' in s and 'password' in s and 'Claim role\nsin claim (Supabase usa anon)' in s and 'Supabase usa el claim role del token' not in s
              and re.search(r'Sesión iniciada\nhace (9|10|11) min', s) and re.search(r'Token\nde hace menos de 1 min · caduca en (59|60) min|Token\nde hace menos de 1 min · caduca en 1 h 0 min', s), s[:700])
        check('ronda 1: termina', act('supaRun', 1))
        fns = [c['fn'] for c in supa.calls]
        check('las siete llamadas, en orden y por POST', fns == ['search_foods_v1'] * 2 + ['lookup_food_v1'] * 3 + ['search_foods', 'search_foods_v1'] and all(c['method'] == 'POST' for c in supa.calls), str(fns))
        want_h = {'apikey': KEY, 'authorization': 'Bearer ' + user, 'content-type': 'application/json', 'content-profile': 'stratafit_api'}
        check('las seis primeras, con apikey, Authorization (Bearer y el token de la sesión), Content-Type y Content-Profile', all(c['h'] == want_h for c in supa.calls[:6]),
              str([{k: (v if k != 'authorization' else (v or '')[:12]) for k, v in c['h'].items()} for c in supa.calls[:1]]))
        check('la séptima, igual pero sin Authorization', supa.calls[6]['h'] == {**want_h, 'authorization': None}, str({k: (v or '')[:12] for k, v in supa.calls[6]['h'].items()}))
        check('y los parámetros de cada una', [c['body'] for c in supa.calls] == [{'p_query': 'atun', 'p_lang': 'es'}, {'p_query': 'almond', 'p_lang': 'en'}, {'p_code': '8410090051363'},
                                                                              {'p_code': '00000000050968'}, {'p_code': '00000000002820'}, {'p_query': 'atun'}, {'p_query': 'atun', 'p_lang': 'es'}],
              str([c['body'] for c in supa.calls]))
        cs = cards()
        check('las búsquedas: HTTP 200, el tiempo y cuántos resultados, y pasan', 'HTTP 200' in cs[0] and ' ms · 3 resultados' in cs[0] and ' ms · 2 resultados' in cs[1] and all('Pasa' in c for c in cs[:2]), str(cs[:2]))
        check('los códigos con ficha: estado pass, con ficha nutricional (y el código canónico, si es otro), y pasan',
              'Estado pass · con ficha nutricional' in cs[2] and '1 resultado' in cs[2] and 'código' not in cs[2] and 'código canónico 02350965003997' in cs[3] and all('Pasa' in c for c in cs[2:4]), str(cs[2:4]))
        check('el de hold: estado hold, sin ficha nutricional, y pasa', 'Estado hold · sin ficha nutricional' in cs[4] and '0 resultados' in cs[4] and 'Pasa' in cs[4], cs[4])
        check('search_foods: HTTP 401 con su error, denegado, y pasa', 'HTTP 401' in cs[5] and '42501 · permission denied for function search_foods' in cs[5] and 'Pasa' in cs[5], cs[5])
        check('sin sesión: HTTP 401 con su error, denegado, y pasa', 'sin sesión' in cs[6] and 'HTTP 401' in cs[6] and '42501 · Firebase authentication required' in cs[6] and 'Pasa' in cs[6], cs[6])
        check('«Ronda 1, en frío: 7 de 7 pasan»', summary() == 'Ronda 1, en frío: 7 de 7 pasan', summary())
        check('ronda 2, en caliente', act('supaRun', 2) and summary() == 'Ronda 2, en caliente: 7 de 7 pasan', summary())
        check('«Medir»: cinco rondas más, todas en caliente', act('supaMeasure', 7, 60000) and summary() == 'Ronda 7, en caliente: 7 de 7 pasan' and len(supa.calls) == 49, '%s · %d llamadas' % (summary(), len(supa.calls)))
        t1 = ev("[...document.querySelectorAll('[data-supa-t=\"1\"] td')].map(e=>e.textContent.trim())")
        check('los tiempos: la mediana en frío (1 ronda) y en caliente (6)', len(t1) == 3 and t1[0] == '1' and re.fullmatch(r'\d+ ms \(1\)', t1[1]) and re.fullmatch(r'\d+ ms \(6\)', t1[2]), str(t1))
        rs = rows()
        check('las rondas: la primera de la página en frío; las demás, en caliente, de la misma sesión', len(rs) == 7 and 'Ronda 1 · ' in rs[0] and 'cuenta normal · sesión 1 · en frío (primera de la página)' in rs[0]
              and all('cuenta normal · sesión 1 · en caliente (tras ' in r and r.endswith('7 de 7') for r in rs[1:]), str(rs[:2]))
        ck = checks()
        check('las comprobaciones, con lo hecho y lo que falta', ck == {'Cuenta de admin': 'sin hacer', 'Cuenta normal': '7 de 7 (ronda 7)', 'Sin sesión (prueba 7)': 'acceso denegado, HTTP 401 (ronda 7)',
                                                                         'Renovación del token': 'sin hacer', 'Cerrar y volver a iniciar sesión': 'sin hacer', 'En frío y en caliente': '1 ronda en frío y 6 en caliente'}, str(ck))

        print('Renovar el token')
        # Firebase, al renovar, deja la hora en que se entró (auth_time)
        goog.auth, goog.valid = auth0, {'rt-secreto-1'}
        check('ronda 8: termina', act('supaRenew', 8, 60000), summary())
        check('pide a Firebase un token nuevo con el refresh token de la sesión', goog.refreshes and all(q.get('grant_type') == ['refresh_token'] for q in goog.refreshes)
              and goog.refreshes[0].get('refresh_token') == ['rt-secreto-1'], str([q.get('refresh_token') for q in goog.refreshes]))
        used = [c['h']['authorization'] for c in supa.calls[49:]]
        check('y la ronda va con el token nuevo', len(used) == 7 and used[6] is None and len(set(used[:6])) == 1 and used[0][7:] in goog.issued, str(len(goog.issued)))
        rs = rows()
        check('la ronda lo dice: misma sesión, token renovado a petición, de hace menos de 1 min', len(rs) == 8 and 'cuenta normal · sesión 1 · en caliente (tras ' in rs[7]
              and 'token renovado a petición · token de hace menos de 1 min · 7 de 7' in rs[7], rs[-1:])
        check('y la comprobación', checks().get('Renovación del token') == 'a petición, token nuevo; 7 de 7 (ronda 8)', str(checks()))

        print('Cerrar la sesión y volver a entrar')
        reload(pg, "A.signOutConfirmed()")
        check('sin sesión, la cinta ya no es el botón, y las rondas siguen en la pestaña',
              ev("!document.querySelector('#pruebas button')") and ev("JSON.parse(sessionStorage.getItem(%s)||'[]').length" % json.dumps(STORE)) == 8)
        again = token('reentrada')
        reload(pg, "localStorage.setItem('ffacct',%s);localStorage.setItem('ffown',%s);location.reload()" % (json.dumps(json.dumps(session(again, 'rt-secreto-3'))), json.dumps(UID)))
        open_page()
        check('al volver a entrar, la página tiene las rondas de antes', len(rows()) == 8, str(len(rows())))
        check('ronda 9: termina', act('supaRun', 9))
        check('y va con el token de la sesión nueva', [c['h']['authorization'] for c in supa.calls[56:]] == ['Bearer ' + again] * 6 + [None])
        rs = rows()
        check('la ronda es de una sesión nueva, en frío (página nueva)', 'cuenta normal · sesión 2 (nueva) · en frío (primera de la página)' in rs[8] and rs[8].endswith('7 de 7'), rs[8])
        check('y la comprobación', checks().get('Cerrar y volver a iniciar sesión') == 'sesión nueva, cuenta normal; 7 de 7 (ronda 9)', str(checks()))

        print('Con la cuenta de admin')
        admin = token('admin', role='admin')
        reload(pg, "localStorage.setItem('ffacct',%s);location.reload()" % json.dumps(json.dumps(session(admin, 'rt-secreto-4'))))
        open_page()
        s = shown()
        check('con el claim role «admin», su aviso', 'Claim role\nadmin' in s and 'Supabase usa el claim role del token como rol de Postgres: «admin»' in s, s[:700])
        check('ronda 10: termina', act('supaRun', 10))
        rs = rows()
        check('la ronda es de la cuenta de admin, en otra sesión', 'cuenta de admin · sesión 3 (nueva) · en frío (primera de la página)' in rs[9], rs[9])
        ck = checks()
        check('las comprobaciones, todas hechas', ck == {'Cuenta de admin': '7 de 7 (ronda 10)', 'Cuenta normal': '7 de 7 (ronda 9)', 'Sin sesión (prueba 7)': 'acceso denegado, HTTP 401 (ronda 10)',
                                                         'Renovación del token': 'a petición, token nuevo; 7 de 7 (ronda 8)', 'Cerrar y volver a iniciar sesión': 'sesión nueva, cuenta de admin; 7 de 7 (ronda 10)',
                                                         'En frío y en caliente': '3 rondas en frío y 7 en caliente'}, str(ck))

        print('El informe')
        pg.click('[data-a=supaCopy]')
        check('«Copiar el informe» dice si lo ha copiado', until(pg, "/Informe copiado|No se ha podido copiar/.test(document.getElementById('tt').innerText)", 6000), ev("document.getElementById('tt').innerText"))
        rep = ev("document.getElementById('supa-informe').textContent")
        lines = rep.split('\n')
        check('empieza por qué es, cuándo, la app y el navegador, y lo que no lleva',
              lines[0] == 'StrataFit · diagnóstico de Firebase Authentication con Supabase (versión de pruebas)' and re.match(r'Informe del .+ · app \d', lines[1])
              and lines[2] == 'Supabase geczdfrycywzziphetfk, esquema stratafit_api · Firebase stratafit-960ec' and lines[3].startswith('Sin tokens, contraseñas ni datos personales'), '\n'.join(lines[:4]))
        check('las comprobaciones', '\n'.join(lines[5:12]) == 'Comprobaciones\n· Cuenta de admin: 7 de 7 (ronda 10)\n· Cuenta normal: 7 de 7 (ronda 9)\n· Sin sesión (prueba 7): acceso denegado, HTTP 401 (ronda 10)\n'
              '· Renovación del token: a petición, token nuevo; 7 de 7 (ronda 8)\n· Cerrar y volver a iniciar sesión: sesión nueva, cuenta de admin; 7 de 7 (ronda 10)\n· En frío y en caliente: 3 rondas en frío y 7 en caliente', '\n'.join(lines[5:12]))
        check('los tiempos de cada prueba, en frío y en caliente', re.search(r'\n1\. search_foods_v1 · atun · es: en frío \d+ ms \(3\) · en caliente \d+ ms \(7\)\n', rep)
              and re.search(r'\n7\. search_foods_v1 · atun · es · sin sesión: en frío \d+ ms \(3\) · en caliente \d+ ms \(7\)\n', rep), rep[:1500])
        check('y cada ronda con sus siete pruebas', rep.count('\nRonda ') == 10 and re.search(r'\n  7\. Pasa · HTTP 401 · \d+ ms · — · 42501 · Firebase authentication required', rep)
              and re.search(r'\n  4\. Pasa · HTTP 200 · \d+ ms · 1 resultado · estado pass, con ficha · código canónico 02350965003997', rep), rep[-900:])
        store = ev("JSON.stringify(Object.keys(sessionStorage).map(k=>[k,sessionStorage.getItem(k)]))")
        leaks = [x for x in SECRETS if x in rep or x in store]
        check('ni el informe ni lo guardado en la pestaña llevan tokens, el uid, el usuario ni el correo', not leaks, str([x[:12] for x in leaks]))
        dom = ev("document.documentElement.outerHTML")
        check('el token no está en la página ni en la consola', not [x for x in SECRETS[4:] if x in dom or any(x in l for l in logs)])
        ev("document.querySelector('[data-a=supaClear]').click()")
        pg.wait_for_timeout(300)
        ev("document.querySelector('#dg [data-v=supaClearConfirmed]').click()")
        pg.wait_for_timeout(400)
        check('«Borrar los resultados» los quita, de la página y de la pestaña',
              not ev("!!document.getElementById('supa-rounds')") and summary() == '' and ev("sessionStorage.getItem(%s)" % json.dumps(STORE)) == '[]')

        print('Lo que sale mal')
        supa.mode = 'echo'
        act('supaRun', 1)
        cs = cards()
        check('un error que repite el token lo enseña tapado', all('[token]' in c and admin.split('.')[2] not in c for c in cs[:6]) and admin.split('.')[1] not in ev("document.documentElement.outerHTML"), cs[0])
        supa.mode = 'role'
        act('supaRun', 2)
        cs = cards()
        check('con un rol que no existe, cada una enseña el error y falla (search_foods, sin decidir; sin sesión, pasa)',
              all('HTTP 400' in c and '22023 · role "admin" does not exist' in c for c in cs[:6]) and all('Falla' in c for c in cs[:5]) and 'Sin decidir' in cs[5] and 'Pasa' in cs[6], str(cs[:1] + cs[5:]))
        supa.mode = 'text'
        act('supaRun', 3)
        check('una respuesta que no es JSON lo dice', all('La respuesta no es JSON' in c for c in cards()), cards()[0])
        supa.mode = 'limit'
        act('supaRun', 4)
        cs = cards()
        check('con el límite de llamadas, lo dice, y queda sin decidir', all('HTTP 429' in c and 'PT429 · Too many requests' in c and '60 llamadas por minuto' in c and 'Sin decidir' in c for c in cs[:5]), cs[0])
        supa.mode = 'off'
        act('supaRun', 5)
        cs = cards()
        check('sin conexión, cada una lo dice', all('No se ha podido enviar' in c and 'HTTP —' in c for c in cs) and summary().endswith('0 de 7 pasan'), cs[0])
        check('sin errores ni bloqueos de la CSP', not errs and not ev("window.__csp||[]"), str(errs[:3]) + str(ev("window.__csp||[]")))
        pg.context.close()

        print('La app publicada')
        app = os.path.join(ROOT, 'dist', 'stratafit.html')
        pg = page(b, app, session(token('publicada', role='admin'), 'rt-secreto-5'), errs, logs, Supabase(), Google())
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
