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
- La API v2 (anexo 9A, §6), con una cuenta normal y con la de admin: las tres tandas (búsqueda v2 y fichas; las 16
  categorías; la página 2, el idioma y un cursor incompleto) llaman a lo que tienen que llamar, en orden, con sus parámetros
  (los de la página 2, con el cursor de la última fila de la 1, tal cual) y sin el token en las de «sin sesión»; lo que no
  cuadra con el contrato falla y lo dice; el límite (429) y su recuperación, aparte y preguntando; las comprobaciones, las
  latencias (p50 y p95), las peticiones y el informe, sin tokens ni datos de la cuenta.
- La versión del panel: la página lleva la huella de su version.json; si la publicada es otra (una copia vieja, como la que
  enseña el service worker de la app publicada), la cinta y el panel lo avisan con «Recargar», la carga no empieza (tampoco
  si se sabe mientras espera su hora) y el informe lo dice; «Recargar», con un service worker, pide antes la página con
  ?fresh=; sin poder saberlo, ni aviso ni bloqueo.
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
    return {'uid': UID, 'u': USERNAME, 'it': tok, 'rt': rt, 'exp': 4102444800000, 'cs': {'t': {'v': '1.0.2', 'at': 1}, 'h': {'v': '1.0.1', 'at': 1, 'st': 1}}}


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
# la v2: filas con el contrato de search_foods_v2 y browse_category_v1, y las fichas de get_food_v1 de la especificación
def v2row(code, cat, name='Atún', lang='es', spain=True, bucket=None, pos=None, kcal=2450, ns=2):
    r = {'code': code, 'display_name': (name + (' (en)' if lang == 'en' else '')), 'original_name': name, 'brand': None, 'in_spain': spain, 'quality_status': 'pass', 'basis': 0,
         'basis_hint': 21, 'basis_group_flag': 0, 'auto_registration_allowed': False, 'kcal_x10': kcal, 'nutriscore': ns, 'category_id': cat}
    if bucket is not None:
        r.update({'cursor_bucket': bucket, 'cursor_pos': pos})
    return r


def browse(cat, lang):
    # 45 filas por categoría, en el orden del servidor: 25 de España (bucket 900 y 800) y 20 de fuera (bucket 2047)
    out = []
    for i in range(45):
        spain = i < 25
        bucket, pos = (900, i + 1) if i < 15 else (800, i - 14) if i < 25 else (2047, i - 24)
        out.append(v2row('%02d%06d' % (cat, i), cat, 'Producto %d' % i, lang, spain, bucket, pos, kcal=None if i % 9 == 0 else 100 + i, ns=None if i % 4 == 0 else i % 5 + 1))
    return out


def gfood(code, status='pass', cat=2, kcal=2600, ns=5):
    f = {'code': code, 'name': 'Ficha', 'name_es': None, 'name_en': None, 'brand': None, 'in_spain': True, 'basis': 0, 'kcal_x10': kcal, 'nutriscore': ns, 'basis_hint': 21,
         'basis_group_flag': 0, 'quality_status': status, 'auto_registration_allowed': False, 'category_id': cat}
    return {'status': status, 'canonical_code': code, 'lookup_mode': 'internal_id', 'food': f, 'auto_registration_allowed': False}


SEARCH = [v2row('08410090051363', 2, 'Atún claro', kcal=1980, ns=1), v2row('0843165611405', None, 'Atún raro', kcal=None, ns=None), v2row('236839950000100344002755', 9, 'Pa de pessic')]
TOSTA = [v2row('08434165483965', None, 'TostaRica', kcal=4630, ns=None), v2row('08410014413604', 6, 'Tosta Rica')]
GETS = {c: gfood(c) for c in ('00000050184453', '09051209', '236839950000100344002755')}
GETS.update({c: gfood(c, 'review', 16) for c in ('00004467', '232849010000100320003202')})
GETS.update({c: {'status': 'hold', 'canonical_code': c, 'auto_registration_allowed': False} for c in ('03270190117209', '14104228', '602200015115010803328')})
for r in SEARCH + TOSTA:
    GETS.setdefault(r['code'], gfood(r['code'], cat=r['category_id'], kcal=r['kcal_x10'], ns=r['nutriscore']))
GETS['08410090051363'] = gfood('08410090051363', cat=2, kcal=1980, ns=1)
CORS = {'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'apikey, authorization, content-type, content-profile', 'Access-Control-Allow-Methods': 'POST, OPTIONS'}


class Supabase:
    """El Supabase de prueba: guarda cada llamada (función, cabeceras y cuerpo) y contesta según `mode`: 'ok' como el de verdad,
    'off' sin conexión, 'text' con una respuesta que no es JSON, 'role' como con un rol de Postgres que no existe, 'echo' con un
    error que repite el token y 'limit' como al pasar del límite de llamadas. Sin token, como el de verdad: 401 (la función pide
    una sesión de Firebase). Para la carga: `cut`, las llamadas con token (por su orden de llegada desde que se pone, la primera
    es la 1) que se cortan como si el móvil se quedara sin red, `crowd`, las que reciben el 429 de ir demasiadas a la vez
    (PT429 con el detalle «concurrent»), `daily`, las que reciben el del cupo del día (con el detalle «daily»), y `glob` e `ipl`,
    las que reciben el del tope de todas las cuentas y el de la conexión (detalles «global» e «ip», desde el 05-12-2026)."""

    def __init__(self):
        self.calls, self.mode, self.quota = [], 'ok', None
        self.cut, self.crowd, self.daily, self.seen = set(), set(), set(), 0
        self.glob, self.ipl = set(), set()

    def __call__(self, route):
        r = route.request
        if r.method == 'OPTIONS':
            return route.fulfill(status=204, headers=CORS)
        fn = r.url.split('/rpc/')[-1]
        h = r.all_headers()
        body = json.loads(r.post_data or 'null')
        self.calls.append({'fn': fn, 'method': r.method, 'h': {k: h.get(k) for k in ('apikey', 'authorization', 'content-type', 'content-profile')}, 'body': body})
        send = lambda st, o: route.fulfill(status=st, headers={**CORS, 'Content-Type': 'application/json'}, body=json.dumps(o))
        if (self.cut or self.crowd or self.daily or self.glob or self.ipl) and h.get('authorization'):
            self.seen += 1
            if self.seen in self.cut:
                return route.abort()
            if self.seen in self.crowd:
                return send(429, {'code': 'PT429', 'details': 'concurrent', 'hint': None, 'message': 'Too many requests'})
            if self.seen in self.daily:
                return send(429, {'code': 'PT429', 'details': 'daily', 'hint': None, 'message': 'Too many requests'})
            if self.seen in self.glob or self.seen in self.ipl:
                return send(429, {'code': 'PT429', 'details': 'global' if self.seen in self.glob else 'ip', 'hint': None, 'message': 'Too many requests'})
        if h.get('content-profile') != 'stratafit_api':
            return send(406, {'code': 'PGRST106', 'details': None, 'hint': None, 'message': 'The schema must be one of the following: stratafit_api'})
        if fn in ('search_foods_v2', 'browse_category_v1', 'get_food_v1') and h.get('authorization'):
            # quota: las llamadas que quedan en el minuto (la prueba del límite); al acabarse, un 429 y, después, como un minuto nuevo
            if self.quota is not None:
                if self.quota <= 0:
                    self.quota = None
                    return send(429, {'code': 'PT429', 'details': None, 'hint': None, 'message': 'Too many requests'})
                self.quota -= 1
            return self.v2(fn, body, send)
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


    def v2(self, fn, body, send):
        bad = lambda m: send(400, {'code': '22023', 'details': None, 'hint': None, 'message': m})
        if fn == 'search_foods_v2':
            cat, q = body.get('p_category_id'), (body.get('p_query') or '').strip()
            if cat is not None and not (isinstance(cat, int) and 1 <= cat <= 16):
                return bad('Invalid category')
            if not 3 <= len(q) <= 120:
                return send(200, [])
            rows = TOSTA if q == 'tostarica' else SEARCH
            rows = [dict(x, category_id=cat) for x in rows[:1]] if cat else rows
            if self.mode == 'badrow':
                rows = [dict(rows[0], kcal_x10='245')] + rows[1:]
            return send(200, rows)
        if fn == 'browse_category_v1':
            cat = body.get('p_category_id')
            cur = [body.get(k) for k in ('p_after_spain', 'p_after_bucket', 'p_after_pos')]
            if not isinstance(cat, int) or not 1 <= cat <= 16:
                return bad('Invalid category')
            if sum(v is not None for v in cur) not in (0, 3):
                return bad('Incomplete cursor')
            rows = browse(cat, body.get('p_lang'))
            if cur[0] is not None:
                key = lambda x: (not x['in_spain'], -x['cursor_bucket'], x['cursor_pos'])
                rows = [x for x in rows if key(x) > (not cur[0], -cur[1], cur[2])]
            return send(200, rows[:body.get('p_limit') or 30])
        code = body.get('p_code')
        if not isinstance(code, str) or not re.fullmatch(r'[0-9]{1,64}', code):
            return bad('Invalid food identifier')
        return send(200, GETS.get(code, {'status': 'not_found'}))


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
    # la huella de la página (build.py --pruebas: también en su <meta name="ff-pruebas">), en version.json, a su lado
    vj = os.path.join(os.path.dirname(path), 'version.json')
    pid = json.load(open(vj, encoding='utf-8')).get('id', '') if os.path.exists(vj) else ''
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

        print('La API v2 (anexo 9A, §6)')
        supa, goog = Supabase(), Google()
        user = token('v2normal')
        pg = page(b, path, session(user, 'rt-secreto-6'), errs, logs, supa, goog)
        ev = pg.evaluate
        ev("document.querySelector('#pruebas button').click()")
        pg.wait_for_timeout(400)
        sum2 = lambda: ev("(e=>e?e.textContent.trim():'')(document.getElementById('supa-sum2'))")
        cards2 = lambda: ev("[...document.querySelectorAll('[data-supa2]')].map(c=>c.innerText.replace(/\\s+/g,' ').trim())")
        checks2 = lambda: dict(ev("[...document.querySelectorAll('#supa-checks2 > div')].map(e=>[e.children[0].textContent.trim(),e.children[1].textContent.trim()])"))

        def tanda(v, n, name, total, ms=60000):
            ev("document.querySelector('[data-a=supaTanda][data-v=%s]').click()" % v)
            return until(pg, "(b=>!!b&&!b.disabled)(document.querySelector('[data-a=supaTanda]'))&&/^Tanda %d · %s: \\d+ de %d pasan/.test((document.getElementById('supa-sum2')||{}).textContent||'')" % (n, name, total), ms)

        check('las tres tandas y la del límite, en su sitio, sin haber llamado a nada', ev("[...document.querySelectorAll('[data-a=supaTanda]')].map(b=>b.dataset.v).join()") == 'v2,cat,pag'
              and ev("!!document.querySelector('[data-a=supaLimit]')") and not supa.calls)
        check('tanda 1 (búsqueda v2 y fichas): termina', tanda('v2', 1, 'Búsqueda v2 y fichas', 26), sum2())
        fns = [c['fn'] for c in supa.calls]
        check('las 26 llamadas, en orden', fns == ['search_foods_v2'] * 6 + ['get_food_v1'] * 12 + ['lookup_food_v1'] * 3 + ['search_foods_v2', 'browse_category_v1', 'get_food_v1', 'search_foods', 'find_foods_fast'], str(fns))
        bodies = [c['body'] for c in supa.calls]
        check('con sus parámetros: la búsqueda general con p_category_id null, el filtro 2 y el 17, la corta, y las fichas con su código tal cual',
              bodies[0] == {'p_query': 'atun', 'p_lang': 'es', 'p_limit': 30, 'p_category_id': None} and bodies[1]['p_category_id'] == 2 and bodies[4]['p_query'] == 'at' and bodies[5]['p_category_id'] == 17
              and bodies[6] == {'p_code': '08410090051363'} and bodies[7] == {'p_code': '08434165483965'} and bodies[10] == {'p_code': '236839950000100344002755'} and bodies[16] == {'p_code': 'invalid-code'}
              and bodies[17] == {'p_code': '9' * 64} and bodies[19] == {'p_code': '00000000050968'}, str(bodies[:8]))
        hs = [c['h'] for c in supa.calls]
        check('con el token de la sesión, salvo las tres de «sin sesión»; la del esquema off_2m, con ese Content-Profile',
              all(x['authorization'] == 'Bearer ' + user for x in hs[:21] + hs[24:]) and all(x['authorization'] is None for x in hs[21:24]) and hs[25]['content-profile'] == 'off_2m'
              and all(x['content-profile'] == 'stratafit_api' for x in hs[:25]), str([x['authorization'] and x['authorization'][:12] for x in hs]))
        cs = cards2()
        check('las 26 pasan con un Supabase que cumple el contrato', sum2() == 'Tanda 1 · Búsqueda v2 y fichas: 26 de 26 pasan' and all('Pasa' in c for c in cs), str([c for c in cs if 'Pasa' not in c][:2]))
        check('cada una dice lo que tiene que dar y lo que ha dado: filas sin clasificar, 400 esperado, hold sin ficha, not_found, 406 del esquema',
              '1 sin clasificar' in cs[0] and 'Tiene que dar un error 400 (22023)' in cs[5] and 'HTTP 400' in cs[5] and '22023 · Invalid category' in cs[5] and 'estado hold' in cs[13]
              and 'estado not_found' in cs[17] and 'get_food_v1 · 64 nueves' in cs[17] and 'HTTP 406' in cs[25] and 'esquema off_2m' in cs[25], str([cs[0], cs[5], cs[25]]))
        check('tanda 2 (las 16 categorías): termina', tanda('cat', 2, 'Las 16 categorías: primera página', 16), sum2())
        bc = supa.calls[26:]
        check('16 llamadas a browse_category_v1, una por categoría, con 30 filas; y pasan', [c['body'] for c in bc] == [{'p_category_id': i, 'p_lang': 'es', 'p_limit': 30} for i in range(1, 17)]
              and sum2() == 'Tanda 2 · Las 16 categorías: primera página: 16 de 16 pasan', str([c['body'] for c in bc][:2]) + sum2())
        check('tanda 3 (página 2, idioma y cursor incompleto): termina', tanda('pag', 3, 'Página 2, idioma y cursor incompleto', 8), sum2())
        pc = [c['body'] for c in supa.calls[42:]]
        check('la página 2, con el cursor de la última fila de la 1 tal como llegó (los tres campos); el inglés; y el cursor incompleto, solo con p_after_bucket',
              len(pc) == 8 and pc[1] == {'p_category_id': 2, 'p_lang': 'es', 'p_limit': 30, 'p_after_spain': False, 'p_after_bucket': 2047, 'p_after_pos': 5} and pc[3]['p_category_id'] == 11
              and pc[6] == {'p_category_id': 2, 'p_lang': 'en', 'p_limit': 30} and pc[7] == {'p_category_id': 2, 'p_lang': 'es', 'p_limit': 30, 'p_after_bucket': 2047}, str(pc))
        cs = cards2()
        check('y pasan: la 2 sin repetir la 1, el inglés con las mismas filas (y sus nombres) y el cursor incompleto, con su 400',
              sum2() == 'Tanda 3 · Página 2, idioma y cursor incompleto: 8 de 8 pasan' and '30 nombres distintos en inglés' in cs[6] and 'Incomplete cursor' in cs[7], str(cs[6:]))
        supa.mode = 'badrow'
        tanda('v2', 4, 'Búsqueda v2 y fichas', 26)
        cs = cards2()
        check('lo que no cuadra con el contrato falla y lo dice (kcal_x10 como texto)', 'Falla' in cs[0] and 'No cuadra: kcal_x10 que no es un entero ni null (08410090051363)' in cs[0]
              and sum2().startswith('Tanda 4 · Búsqueda v2 y fichas: 2') and sum2().endswith('de 26 pasan'), cs[0] + ' · ' + sum2())
        supa.mode = 'ok'

        print('El límite y su recuperación')
        ev("window.__supaLimWait=300")
        supa.quota = 7
        n0 = len(supa.calls)
        ev("document.querySelector('[data-a=supaLimit]').click()")
        pg.wait_for_timeout(300)
        check('pregunta antes', 'Límite y recuperación' in ev("document.getElementById('dg').innerText") and len(supa.calls) == n0)
        ev("document.querySelector('#dg [data-v=supaLimitConfirmed]').click()")
        check('termina', until(pg, "/^Tanda 5 · Límite de 60 por minuto y recuperación: \\d de 2 pasan/.test((document.getElementById('supa-sum2')||{}).textContent||'')", 30000), sum2())
        lc = supa.calls[n0:]
        check('llamadas seguidas (con el token) hasta el 429, y una más después, que pasa', len(lc) == 9 and all(c['body'] == {'p_code': '9' * 64} and c['h']['authorization'] == 'Bearer ' + user for c in lc)
              and sum2() == 'Tanda 5 · Límite de 60 por minuto y recuperación: 2 de 2 pasan', str(len(lc)) + sum2())
        ck = checks2()
        check('las comprobaciones de la v2, con lo hecho por la cuenta normal y lo que falta', ck.get('Búsqueda v2 y fichas · cuenta normal', '').startswith('2') and ck.get('Búsqueda v2 y fichas · cuenta de admin') == 'sin hacer'
              and ck.get('Las 16 categorías: primera página · cuenta normal') == '16 de 16 (tanda 2)' and ck.get('Sin sesión: las tres funciones nuevas') == 'denegado en las 3, HTTP 401 (tanda 4)'
              and ck.get('Función privada y esquema off_2m') == 'denegado en las 2, HTTP 401 y 406 (tanda 4)' and ck.get('Límite (429) y recuperación', '').startswith('429 tras 7 llamadas bien; recuperada a los'), str(ck))
        lat = ev("[...document.querySelectorAll('#supa-lat [data-fn]')].map(r=>[r.dataset.fn,r.children[1].textContent.trim(),r.children[2].textContent.trim()])")
        check('las latencias de cada función: p50 / p95, en frío y en caliente, sin las del límite', [x[0] for x in lat] == ['browse_category_v1', 'get_food_v1', 'lookup_food_v1', 'search_foods_v2']
              and all(re.fullmatch(r'(\d+ / \d+ ms \(\d+\)|—)', x[1]) and re.fullmatch(r'\d+ / \d+ ms \(\d+\)', x[2]) for x in lat) and lat[3][1].endswith('(1)'), str(lat))
        cnt = ev("document.getElementById('supa-count').innerText")
        check('y cuántas peticiones, cómo acabaron (las negativas esperadas aparte de los errores)', 'En total (con token)\n76 (70)' in cnt and '2xx · negativas esperadas\n' in cnt, cnt)

        print('La v2 con la cuenta de admin, y el informe')
        admin = token('v2admin', role='admin')
        reload(pg, "localStorage.setItem('ffacct',%s);location.reload()" % json.dumps(json.dumps(session(admin, 'rt-secreto-7'))))
        ev("document.querySelector('#pruebas button').click()")
        pg.wait_for_timeout(400)
        check('tras volver a entrar, las tandas siguen ahí', len(ev("[...document.querySelectorAll('#supa-tandas [data-tanda]')]")) == 5)
        check('tanda 6 con la de admin: termina', tanda('v2', 6, 'Búsqueda v2 y fichas', 26))
        ck = checks2()
        check('las comprobaciones: la de admin y la sesión nueva', ck.get('Búsqueda v2 y fichas · cuenta de admin') == '26 de 26 (tanda 6)' and ck.get('Tras renovar el token o volver a entrar') == 'sesión nueva, cuenta de admin; 26 de 26 (tanda 6)', str(ck))
        rep = ev("document.getElementById('supa-informe').textContent")
        check('el informe, con la v2: sus comprobaciones, las latencias, las peticiones y cada tanda con sus pruebas',
              '\nAPI v2 de la Librería (anexo 9A, §6)\nComprobaciones de la v2\n· Búsqueda v2 y fichas · cuenta de admin: 26 de 26 (tanda 6)\n' in rep
              and re.search(r'\n· search_foods_v2: en frío (\d+ / \d+ ms \(\d+\)|—) · en caliente \d+ / \d+ ms \(\d+\)\n', rep) and '\nPeticiones: ' in rep
              and '\nTanda 6 · Búsqueda v2 y fichas · ' in rep and re.search(r'\n  18\. get_food_v1 · 64 nueves: Pasa · HTTP 200 · \d+ ms · 0 resultados · estado not_found\n', rep), rep[-1500:])
        store = ev("JSON.stringify(Object.keys(sessionStorage).map(k=>[k,sessionStorage.getItem(k)]))")
        leaks = [x for x in SECRETS if x in rep or x in store]
        check('ni el informe ni lo guardado llevan tokens, el uid, el usuario ni el correo', not leaks, str([x[:12] for x in leaks]))

        print('La prueba de concurrencia (de 2 a 5 cuentas a la vez)')
        sum3 = lambda: ev("(document.getElementById('supa-sum3')||{}).textContent||''")
        check('su parte: qué hace, la hora de inicio propuesta (un minuto en punto, a más de 2 min) y «Esperar y empezar»',
              'Concurrencia (de 2 a 5 cuentas a la vez)' in ev("document.getElementById('supa').innerText") and re.fullmatch(r'\d\d:\d\d', ev("document.getElementById('supa-hora').value") or '')
              and ev("!!document.querySelector('[data-a=supaLoad]')"))
        ev("document.getElementById('supa-hora').value='25:99'")
        n0 = len(supa.calls)
        ev("document.querySelector('[data-a=supaLoad]').click()")
        pg.wait_for_timeout(200)
        check('una hora que no vale: lo dice y no empieza', ev("document.getElementById('tt').textContent") == 'Escribe la hora de inicio como HH:MM.' and len(supa.calls) == n0 and not sum3())
        ev("window.__supaLoadIn=1500;window.__supaLoadSlot=15")
        ev("document.querySelector('[data-a=supaLoad]').click()")
        pg.wait_for_timeout(300)
        check('espera a la hora: la cuenta atrás, y las demás pruebas, desactivadas mientras', sum3().startswith('Empieza a las ') and ev("document.querySelector('[data-a=supaTanda]').disabled") and len(supa.calls) == n0, sum3())
        check('termina: las 96, bien', until(pg, "/^Carga 1: 96 de 96 bien/.test((document.getElementById('supa-sum3')||{}).textContent||'')", 30000), sum3())
        lc = supa.calls[n0:]
        fns = {}
        for c in lc:
            fns[c['fn']] = fns.get(c['fn'], 0) + 1
        p2 = [c['body'] for c in lc if c['fn'] == 'browse_category_v1' and 'p_after_spain' in c['body']]
        check('96 llamadas con el token: 32 búsquedas (8 en una categoría), 24 de categorías (8 páginas 2, con el cursor de la 1), 32 fichas y 8 del escáner',
              fns == {'search_foods_v2': 32, 'browse_category_v1': 24, 'get_food_v1': 32, 'lookup_food_v1': 8} and all(c['h']['authorization'] == 'Bearer ' + admin for c in lc)
              and len(p2) == 8 and all(set(b) == {'p_category_id', 'p_lang', 'p_limit', 'p_after_spain', 'p_after_bucket', 'p_after_pos'} for b in p2)
              and len([c for c in lc if c['fn'] == 'search_foods_v2' and c['body'].get('p_category_id')]) == 8, str(fns) + str(p2[:1]))
        rep = ev("document.getElementById('supa-informe').textContent")
        check('el informe: la carga con su hora, la cuenta (una marca de 6 cifras, no el uid), las llamadas, p50 / p95 por función y lo recibido',
              '\nConcurrencia (de 2 a 5 cuentas a la vez)\n' in rep and re.search(r'\nCarga 1 · empezó a las \d\d:\d\d:\d\d \(pedida a las \d\d:\d\d:\d\d\) · cuenta de admin · cuenta [0-9a-f]{6} · ', rep)
              and '\n  Llamadas: 96 · bien 96 · 429 del minuto 0 · 429 por ir a la vez 0 · 429 del día 0 · otros errores HTTP 0 · sin respuesta 0 · respuestas que no son JSON 0 · a la vez como mucho (este móvil) ' in rep
              and re.search(r'\n  · search_foods_v2: \d+ / \d+ ms \(32\) de 32 · recibido [\d,]+ KB\n', rep) and re.search(r'\n  · lookup_food_v1: \d+ / \d+ ms \(8\) de 8 · recibido', rep), rep[-900:])
        check('y con qué versión del panel se hizo (su huella), que el informe da por la última',
              re.search(r'\nCarga 1 · [^\n]* · panel ' + re.escape(pid) + r'\n', rep) and re.search(r'^[^\n]*\nInforme del [^\n]* · panel ' + re.escape(pid) + r' · la última · ', rep), rep[:300])
        check('y las dos ráfagas, con lo que pasó hasta su última respuesta; sin cortes, nada se repite',
              re.search(r'\n  Ráfagas \(4 a la vez\): minuto 1, 4 de 4 contestadas en \d+ ms; minuto 2, 4 de 4 contestadas en \d+ ms\n', rep)
              and 'Sin respuesta: ' not in rep and 'Repetidas al acabar' not in rep and 'El navegador avisó' not in rep and len(lc) == 96, rep[-900:])

        print('La concurrencia con un corte de red y un 429 por ir demasiadas a la vez')
        # como en la prueba del 03-12-2026 con el iPhone: la red se lleva las llamadas 3 a 11 (entre ellas, la primera página de las
        # categorías 2 y 3, así que sus páginas 2 no se pueden pedir); y la 20, una búsqueda, recibe el 429 de ir demasiadas a la vez
        n1 = len(supa.calls)
        supa.seen, supa.cut, supa.crowd = 0, set(range(3, 12)), {20}
        ev("window.__supaLoadIn=1200;window.__supaLoadSlot=25")
        ev("document.querySelector('[data-a=supaLoad]').click()")
        check('empieza', until(pg, "/^Probando… carga: /.test((document.getElementById('supa-sum3')||{}).textContent||'')", 10000), sum3())
        ev("window.dispatchEvent(new Event('offline'))")
        pg.wait_for_timeout(250)
        ev("window.dispatchEvent(new Event('online'))")
        check('termina: 84 de 94 bien, 9 sin respuesta y las 11 que faltaban, repetidas al acabar',
              until(pg, "/^Carga 2: 84 de 94 bien · .* · 9 sin respuesta · repetidas al acabar: 11 de 11 bien$/.test((document.getElementById('supa-sum3')||{}).textContent||'')", 30000), sum3())
        supa.cut, supa.crowd = set(), set()
        lc2 = supa.calls[n1:]
        p2 = [c['body'] for c in lc2 if c['fn'] == 'browse_category_v1' and 'p_after_spain' in c['body']]
        check('llegan 105: las 94 que se pudieron pedir y, al acabar, las 9 cortadas y las 2 páginas 2 (con el cursor de su página 1 repetida)',
              len(lc2) == 105 and len(p2) == 8 and sorted(b['p_category_id'] for b in p2[-2:]) == [2, 3]
              and [c['fn'] for c in lc2[94:]].count('browse_category_v1') == 4 and all(c['h']['authorization'] == 'Bearer ' + admin for c in lc2), str(len(lc2)) + str(p2[-2:]))
        rep = ev("document.getElementById('supa-informe').textContent")
        tail = rep[rep.index('\nCarga 2 · '):]
        check('el informe: lo que se quedó sin respuesta y cuándo, lo repetido, lo que avisó el navegador, las ráfagas y el 429 por ir a la vez, aparte del del minuto',
              '\n  Llamadas: 94 · bien 84 · 429 del minuto 0 · 429 por ir a la vez 1 · 429 del día 0 · otros errores HTTP 0 · sin respuesta 9 · respuestas que no son JSON 0 · sin hacer 2 · a la vez como mucho (este móvil) ' in tail
              and re.search(r'\n  Sin respuesta: 9 seguidas, de las \d\d:\d\d:\d\d a las \d\d:\d\d:\d\d \(cortadas por la red, (al momento|tras esperar (de [\d,]+ a )?[\d,]+ s)\)\n', tail)
              and re.search(r'\n  Repetidas al acabar: 11 · bien 11 · \d+ / \d+ ms \(11\) · con ellas, bien 95 de 96\n', tail)
              and re.search(r'\n  El navegador avisó: sin conexión de las \d\d:\d\d:\d\d a las \d\d:\d\d:\d\d\n', tail)
              and re.search(r'\n  Ráfagas \(4 a la vez\): minuto 1, 3 de 3 contestadas en \d+ ms; minuto 2, 4 de 4 contestadas en \d+ ms\n', tail)
              and re.search(r'\n  · search_foods_v2: \d+ / \d+ ms \(28\) de 32 · 429 1 · errores 3 · recibido', tail), tail)
        check('y en la página, bajo la carga, lo mismo en pequeño', ev("(e=>!!e&&/Sin respuesta: 9 seguidas/.test(e.textContent)&&/Repetidas al acabar: 11 · bien 11/.test(e.textContent))(document.querySelector('#supa-cargas [data-carga=\"2\"]'))"))
        # el cupo del día (desde el 04-12-2026): la llamada 5 recibe el 429 con el detalle «daily»; se cuenta aparte y no se repite
        supa.seen, supa.daily = 0, {5}
        ev("window.__supaLoadIn=1200;window.__supaLoadSlot=25")
        ev("document.querySelector('[data-a=supaLoad]').click()")
        check('una carga con un 429 del cupo del día: termina con 95 de 96 bien, sin repetirlo',
              until(pg, "/^Carga 3: 95 de 96 bien/.test((document.getElementById('supa-sum3')||{}).textContent||'')", 30000), sum3())
        supa.daily = set()
        rep3 = ev("document.getElementById('supa-informe').textContent")
        tail3 = rep3[rep3.index('\nCarga 3 · '):]
        check('el informe cuenta aparte el 429 del cupo del día', '\n  Llamadas: 96 · bien 95 · 429 del minuto 0 · 429 por ir a la vez 0 · 429 del día 1 · otros errores HTTP 0 · ' in tail3
              and 'Repetidas al acabar' not in tail3, tail3[:400])
        supa.seen, supa.daily = 0, {1}
        ev("document.querySelector('[data-a=supaRun]').click()")
        ok = until(pg, "((document.getElementById('supa-informe')||{}).textContent||'').includes('el cupo del día de esta cuenta en Supabase: 600 llamadas, o 3.000 la de admin; vuelve a las 00:00 de Madrid')", 15000)
        supa.daily = set()
        check('y en una ronda, el 429 del cupo del día se explica aparte', ok)
        # los topes del 05-12-2026: el de todas las cuentas y el de la conexión, cada uno con su explicación
        supa.seen, supa.glob, supa.ipl = 0, {1}, {2}
        ev("document.querySelector('[data-a=supaRun]').click()")
        ok = until(pg, "(t=>t.includes('el tope del día de todas las cuentas juntas en Supabase: 25.000 llamadas')&&t.includes('demasiadas llamadas desde esta conexión'))(((document.getElementById('supa-informe')||{}).textContent||''))", 15000)
        supa.glob, supa.ipl = set(), set()
        check('y en una ronda, los 429 del tope de todas las cuentas y del de la conexión se explican aparte', ok)
        store = ev("JSON.stringify(Object.keys(sessionStorage).map(k=>[k,sessionStorage.getItem(k)]))")
        leaks = [x for x in SECRETS + [admin] if x in rep or x in store]
        check('y sin tokens, el uid, el usuario ni el correo (tampoco lo guardado de la carga)', not leaks and 'ffpruebas-supabase-carga' in store, str([x[:12] for x in leaks]))
        check('sin errores ni bloqueos de la CSP', not errs and not ev("window.__csp||[]"), str(errs[:3]) + str(ev("window.__csp||[]")))
        pg.context.close()

        print('La versión del panel')
        # una copia vieja de la página (la que enseña el service worker de la app publicada mientras descarga la nueva): el
        # version.json publicado lleva otra huella
        other = 'e' * 10 if pid == 'f' * 10 else 'f' * 10
        stale_msg = 'Hay una versión nueva de esta página: recarga antes de empezar'
        published = lambda v: lambda r: r.fulfill(status=200, headers={'Content-Type': 'application/json'}, body=json.dumps({'id': v}))
        vjson = re.compile(r'/version\.json(\?|$)')
        supa, goog = Supabase(), Google()
        pg = page(b, path, session(token('version'), 'rt-secreto-6'), errs, logs, supa, goog)
        ev = pg.evaluate
        seen = []
        pg.on('request', lambda r: seen.append(r.url) if 'version.json' in r.url or 'fresh=' in r.url else None)
        pills = lambda: ev("[...document.querySelectorAll('#pruebas button')].map(b=>b.textContent.trim())")
        vrow = lambda: ev("(e=>e?e.textContent.trim():'')(document.querySelector('#supa-version b'))")
        toast_now = lambda: ev("(document.getElementById('tt')||{}).textContent||''")
        opened = lambda: ev("document.querySelector('#pruebas button[data-a=openSupabaseDiag]').click()") or pg.wait_for_timeout(400)
        check('la página lleva su huella, la de su version.json', re.fullmatch(r'[0-9a-f]{10}', pid or '') and ev("document.querySelector('meta[name=\"ff-pruebas\"]').content") == pid, pid)
        opened()
        check('es la publicada: el panel lo dice («la última»), sin aviso, y la cinta no lleva «Versión nueva»',
              until(pg, "/· la última$/.test((document.querySelector('#supa-version b')||{}).textContent||'')", 5000) and vrow() == pid + ' · la última'
              and not ev("!!document.getElementById('supa-nueva')") and pills() == ['Pruebas · Supabase'], vrow() + ' ' + str(pills()))
        pg.context.route(vjson, published(other))
        reload(pg, "location.reload()")
        check('con otra publicada: la cinta, «Versión nueva · recargar», que recarga',
              until(pg, "document.querySelectorAll('#pruebas button').length==2", 5000) and pills() == ['Pruebas · Supabase', 'Versión nueva · recargar']
              and ev("document.querySelectorAll('#pruebas button')[1].dataset.a") == 'supaReload', str(pills()))
        opened()
        box = ev("(e=>e?e.innerText.replace(/\\s+/g,' ').trim():'')(document.getElementById('supa-nueva'))")
        check('y arriba del panel, el aviso con las dos huellas y «Recargar»; su versión, «hay una nueva»',
              box.startswith('Hay una versión nueva de esta página Esta es la ' + pid + ', y la publicada, la ' + other + '. Recarga antes de hacer pruebas')
              and box.endswith('Recargar') and ev("!!document.querySelector('#supa-nueva [data-a=supaReload]')") and vrow() == pid + ' · hay una nueva, la ' + other, box + ' | ' + vrow())
        n0 = len(supa.calls)
        ev("window.__supaLoadIn=1500;window.__supaLoadSlot=15")
        ev("document.querySelector('[data-a=supaLoad]').click()")
        pg.wait_for_timeout(2500)
        check('«Esperar y empezar» no empieza: lo dice y no llama a nada', toast_now() == stale_msg and len(supa.calls) == n0 and not sum3(), toast_now() + ' · ' + str(len(supa.calls) - n0))
        check('ronda 1 (las demás pruebas no se bloquean)', act('supaRun', 1))
        rep = ev("document.getElementById('supa-informe').textContent")
        check('el informe dice que el panel no era el publicado', re.search(r'^[^\n]*\nInforme del [^\n]* · panel ' + pid + ' · hay una nueva, la ' + other + ' · ', rep), rep[:300])
        # con el service worker de la app (aquí, su controller de mentira), «Recargar» pide antes la página con ?fresh=
        ev("(()=>{try{Object.defineProperty(navigator.serviceWorker,'controller',{configurable:true,get:()=>({})})}catch(e){Object.defineProperty(navigator,'serviceWorker',{configurable:true,value:{controller:{}}})}})()")
        del seen[:]
        reload(pg, "document.querySelector('#supa-nueva [data-a=supaReload]').click()")
        fresh = [u for u in seen if 'fresh=' in u]
        check('«Recargar»: con el service worker, pide antes la página con ?fresh= (él la guarda en lugar de la vieja) y recarga',
              len(fresh) == 1 and re.search(r'/index\.html\?fresh=\d+$', fresh[0]) and seen.index(fresh[0]) < len(seen) - 1, str(seen))
        pg.context.unroute(vjson)
        reload(pg, "location.reload()")
        opened()
        check('ya publicada la que se ve: sin aviso, y «la última»',
              until(pg, "/· la última$/.test((document.querySelector('#supa-version b')||{}).textContent||'')", 5000) and pills() == ['Pruebas · Supabase'] and not ev("!!document.getElementById('supa-nueva')"), vrow() + ' ' + str(pills()))
        # se publica otra mientras la carga espera su hora: se vuelve a mirar al pulsar, y no llega a empezar
        pg.context.route(vjson, published(other))
        n0 = len(supa.calls)
        ev("window.__supaLoadIn=3000;window.__supaLoadSlot=15")
        ev("document.querySelector('[data-a=supaLoad]').click()")
        check('si se publica otra mientras espera la hora, la carga no llega a empezar: lo dice y sale el aviso',
              until(pg, "!!document.getElementById('supa-nueva')&&!(document.getElementById('supa-sum3')||{}).textContent", 5000) and toast_now() == stale_msg, toast_now() + ' · ' + sum3())
        pg.wait_for_timeout(3000)
        check('y no llama a nada, tampoco a su hora', len(supa.calls) == n0, str(len(supa.calls) - n0))
        # sin poder saber cuál es la publicada (sin conexión con GitHub Pages), ni aviso ni bloqueo
        pg.context.unroute(vjson)
        pg.context.route(vjson, lambda r: r.abort())
        reload(pg, "location.reload()")
        opened()
        check('sin saber cuál es la publicada: «sin comprobar», sin aviso', until(pg, "/· sin comprobar$/.test((document.querySelector('#supa-version b')||{}).textContent||'')", 5000) and pills() == ['Pruebas · Supabase'] and not ev("!!document.getElementById('supa-nueva')"), vrow())
        ev("window.__supaLoadIn=8000;window.__supaLoadSlot=15")
        ev("document.querySelector('[data-a=supaLoad]').click()")
        pg.wait_for_timeout(500)
        check('y la carga empieza a esperar su hora', sum3().startswith('Empieza a las '), sum3())
        ev("document.querySelector('[data-a=supaLoadStop]').click()")
        check('(cancelada)', until(pg, "!(document.getElementById('supa-sum3')||{}).textContent&&!!document.querySelector('[data-a=supaLoad]')", 5000), sum3())
        check('sin errores ni bloqueos de la CSP', not errs and not ev("window.__csp||[]"), str(errs[:3]) + str(ev("window.__csp||[]")))
        pg.context.close()

        print('La app publicada')
        app = os.path.join(ROOT, 'dist', 'stratafit.html')
        pg = page(b, app, session(token('publicada', role='admin'), 'rt-secreto-5'), errs, logs, Supabase(), Google())
        ev = pg.evaluate
        check('no lleva la cinta, ni el diagnóstico, ni Supabase en su CSP',
              not ev("!!document.getElementById('pruebas')") and ev("typeof A.openSupabaseDiag") == 'undefined' and 'supabase.co' not in ev("document.querySelector('meta[http-equiv=Content-Security-Policy]').content")
              and not ev("!!document.querySelector('meta[name=\"ff-pruebas\"]')"))
        check('sin errores', not errs, str(errs[:3]))
        b.close()
    print('\n%d comprobaciones, %d fallos' % (len(passes) + len(fails), len(fails)))
    if fails:
        print('FALLAN:', '; '.join(fails))
        sys.exit(1)
    print('TODO CORRECTO')


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'dist', 'pruebas', 'index.html'))
