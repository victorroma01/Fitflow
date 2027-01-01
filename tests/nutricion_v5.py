"""Versión de pruebas: Nutrición V5 (src/js/nutrition/v5/README.md), con un Supabase de prueba (page.route) que contesta como la API
v2 de la Librería (search_foods_v2, browse_category_v1, get_food_v1 y, para el escáner, lookup_food_v1) y guarda lo que le llega,
y la renovación del token de Firebase también de prueba.
- El botón + (44 px, centrado encima de la barra, solo en Nutrición) y su menú: las tres acciones en abanico, la X roja girada
  −45°, y cerrarlo con la X, tocando fuera, con Escape y sin animación si se reducen; las comidas, sin botones («Añadir»,
  «Guardar plato» y «Scan» pasan al +; «Buscar» se quita).
- La hoja: 85 % de alto, cuatro pestañas en orden (Alimentos la primera), «Añadir a» con las comidas del usuario y la que se
  propone (la primera vacía; la de lo último añadido si fue hace poco).
- Alimentos, con lo de siempre: un habitual con un toque, la lista y la ficha de un alimento con sus gramos (en esta hoja), y lo
  que se añade y se guarda en los habituales. Nuevo: lo que falta o no vale se dice; lo que vale se guarda en «Mis alimentos».
- Librería: las 16 categorías reales en su orden, con su icono; la búsqueda (400 ms, 3 caracteres, una llamada aunque se escriba
  deprisa, la caché, sin consultas por fila), con sus cabeceras y parámetros (p_category_id null en la general, que trae también
  lo no clasificado); kcal y Nutri-Score en las filas, con «referencia pendiente de confirmar»; una categoría: su primera
  página, «Ver más» con el cursor de la última fila tal como llegó (los tres campos), sin repetir filas, sin dos cargas a la
  vez, el error de una página sin perder lo cargado y su final; buscar dentro (con su categoría), volver a la lista al borrar y
  buscar lo mismo en toda la Librería; sin resultados, el límite de consultas y sin conexión.
- La ficha (get_food_v1 con el código exacto de la fila, también uno de 13 cifras sin clasificar): su categoría, los indicios
  de la referencia (que no eligen nada), confirmar la etiqueta y la unidad la primera vez, los nutrientes (con «—» sin dato),
  anotar (otra vez del servidor antes, por el mismo camino), lo que se guarda (la copia con su huella y la confirmación de ese
  código), recordarla al volver a abrirla, review (cada vez), la ficha que cambia en el servidor (y la confirmación que deja de
  valer), un código que no está, hold y un alias (escáner: lookup_food_v1, con el indicio del código leído).
- El escáner (sin cámara: lo dice) con el código escrito; los platos guardados (guardar, añadir, borrar preguntando y deshacer).
- En la pestaña, «ml» y «—» en lo anotado de la Librería y el aviso de totales incompletos.
- En inglés (los nombres de las categorías del anexo 9A), a 320 y 820 px de ancho y sin errores de página ni de la CSP. La app
  publicada (dist/stratafit.html) no lleva nada.

  python3 build.py && python3 build.py --pruebas && python3 tests/nutricion_v5.py [dist/pruebas/index.html] [dist/stratafit.html]
"""
import os, re, sys, json, time, base64, urllib.parse
from urllib.parse import parse_qs
from playwright.sync_api import sync_playwright
from browser import launch, app_url, context_opts, on_day

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SUPA = 'https://geczdfrycywzziphetfk.supabase.co'
KEY = 'sb_publishable_44K3jEHMgy0xo57RyN91bA_qjDJk5aD'
UID = 'uid-nutri5'
CARDS = ['carne-aves', 'pescado-marisco', 'huevos-lacteos', 'frutas', 'verduras-hortalizas', 'cereales-derivados', 'legumbres', 'frutos-secos-semillas',
         'panaderia-reposteria', 'aceites-grasas', 'bebidas', 'platos-preparados', 'salsas-condimentos', 'dulces-snacks', 'nutricion-deportiva', 'otros-alimentos']
passes, fails = [], []
NET_NOISE = re.compile(r'Failed to load resource|Cross-Origin Request Blocked|NetworkError when attempting to fetch|CORS request did not succeed')
# lo mismo en WebKit, que lo da como error de página: «Fetch API cannot load https://….googleapis.com/… due to access control
# checks.» (Playwright lo parte por su primer «:»). Solo con la dirección de Google que la prueba corta: otro fallo sigue contando
CUT_NOISE = re.compile(r'googleapis\.com/\S* due to access control checks\.?\s*$')


def rd(n):
    t = open(os.path.join(HERE, n), encoding='utf-8').read()
    return chr(10).join(l for l in t.split(chr(10)) if not l.startswith('//'))


def check(name, cond, info=''):
    (passes if cond else fails).append(name)
    print(('  ok   ' if cond else '  FALLA'), name, ('' if cond else str(info)[:600]))


def b64(o):
    return base64.urlsafe_b64encode(json.dumps(o).encode()).decode().rstrip('=')


def token(sig):
    now = int(time.time())
    claims = {'iss': 'https://securetoken.google.com/stratafit-960ec', 'aud': 'stratafit-960ec', 'sub': UID, 'user_id': UID, 'auth_time': now - 60, 'iat': now, 'exp': now + 3600,
              'firebase': {'sign_in_provider': 'password'}}
    return b64({'alg': 'RS256', 'kid': 'prueba'}) + '.' + b64(claims) + '.' + ('firma' + sig) * 4


MACROS = ['kcal_x10', 'fat_x100', 'sat_x100', 'carbs_x100', 'sugar_x100', 'fiber_x100', 'protein_x100', 'salt_x100']
MICROS = ['vitamin_a_mg', 'vitamin_b1_mg', 'vitamin_b2_mg', 'vitamin_pp_mg', 'pantothenic_acid_mg', 'vitamin_b6_mg', 'biotin_mg', 'vitamin_b9_mg', 'vitamin_b12_mg', 'vitamin_c_mg',
          'vitamin_d_mg', 'vitamin_e_mg', 'vitamin_k_mg', 'calcium_mg', 'iron_mg', 'magnesium_mg', 'potassium_mg', 'phosphorus_mg', 'zinc_mg', 'sodium_mg', 'copper_mg', 'manganese_mg',
          'selenium_mg', 'iodine_mg', 'fluoride_mg', 'chloride_mg', 'chromium_mg', 'molybdenum_mg']


def food(code, scanned=None, status='pass', **o):
    """Una ficha como la de lookup_food_v1 (los campos sin dar, null)."""
    f = {'scanned_code': scanned or code, 'scanned_in_spain': True, 'scanned_basis_hint': 21, 'code': code, 'name': 'Atún claro en aceite de oliva', 'name_es': None,
         'name_en': 'Light tuna in olive oil', 'brand': 'Calvo', 'in_spain': True, 'basis': 0, 'nutriscore': 2, 'basis_hint': 21, 'basis_group_flag': 0, 'quality_status': status,
         'auto_registration_allowed': False}
    for k in MACROS + MICROS:
        f[k] = None
    f.update({'kcal_x10': 2450, 'protein_x100': 2400, 'fat_x100': 1700, 'carbs_x100': 0, 'salt_x100': 100, 'iron_mg': 1.2, 'vitamin_d_mg': 0.004})
    f.update(o)
    return {'status': status, 'food': f, 'auto_registration_allowed': False}


ROW = lambda code, name, brand, q='pass', cat=2, kcal=2450, ns=2, hint=21: {'code': code, 'display_name': name, 'original_name': name, 'brand': brand, 'in_spain': True, 'quality_status': q,
                                                                          'basis': 0, 'basis_hint': hint, 'basis_group_flag': 0, 'auto_registration_allowed': False, 'kcal_x10': kcal,
                                                                          'nutriscore': ns, 'category_id': cat}
TUNA, REVIEW, MILK, ALIAS, CANON, HOLD = '08410090051363', '08480000123459', '08400000000017', '00000000050968', '02350965003997', '00000000002820'
# de 13 cifras y sin clasificar, como los hay en la Librería (la fila se abre con su código tal cual, sin rellenarlo a 14)
ODD = '0843165611405'
# UPC-E 04149002 → UPC-A 041000004902; 03811009 → 038000001109 (pares reales de la base)
UPCA_RING, EAN8_RING, UPCA_FLAKES = '00041000004902', '00000004149002', '00038000001109'


def got(lk, cat):
    """La ficha de get_food_v1 a partir de la de lookup_food_v1: sin scanned_code ni scanned_basis_hint, con su categoría."""
    if lk['status'] == 'hold':
        return {'status': 'hold', 'canonical_code': lk['canonical_code'], 'auto_registration_allowed': False}
    f = {k: v for k, v in lk['food'].items() if not k.startswith('scanned_')}
    f['category_id'] = cat
    return {'status': lk['status'], 'canonical_code': f['code'], 'lookup_mode': 'internal_id', 'food': f, 'auto_registration_allowed': False}


def browse_rows(cat, lang):
    """Las filas de una categoría, en el orden del servidor (España primero, bucket de mayor a menor, pos de menor a mayor). La 2
    (Pescado y marisco) tiene 35: 20 de España y 15 de fuera; las demás, 3."""
    out = []
    n = 35 if cat == 2 else 3
    for i in range(1, n + 1):
        spain = i <= 20 if cat == 2 else True
        bucket, pos = (900, i) if i <= 10 else (800, i - 10) if i <= 20 else (2047, i - 20) if i <= 30 else (1000, i - 30)
        code = '%02d%011d' % (cat, i)
        name = ('Canned food %d' if lang == 'en' else 'Conserva %d') % i if cat == 2 else 'Item %d-%d' % (cat, i)
        r = ROW(code, name, None, cat=cat, kcal=i * 100, ns=None if i % 7 == 0 else i % 5 + 1, hint=0)
        r.update({'in_spain': spain, 'cursor_bucket': bucket, 'cursor_pos': pos})
        out.append(r)
    return out


# ¿Puede este motor reproducir en un <video> lo que sale de un lienzo, como si fuera la cámara? Chromium y Firefox, sí. El WebKit
# de Playwright en Linux tiene captureStream, pero el vídeo no llega a arrancar (y el escáner se queda en «Abriendo la cámara…»):
# allí no hay cámara de prueba. Hace lo que el escáner, con un vídeo como el suyo (en la página, mudo y con autoplay): espera a
# play() y a que el vídeo tenga imagen, con un tope de 3 s cada cosa.
CAMERA = """(async()=>{let t=0,st=null,v=null;try{
  if(typeof HTMLCanvasElement.prototype.captureStream!='function'||!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia))return false;
  const c=document.createElement('canvas');c.width=32;c.height=24;const g=c.getContext('2d');let k=0;
  t=setInterval(()=>{g.fillStyle=k++%2?'#888':'#999';g.fillRect(0,0,32,24)},60);
  v=document.createElement('video');v.muted=true;v.playsInline=true;v.autoplay=true;document.body.appendChild(v);
  st=c.captureStream(12);v.srcObject=st;
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  if(!await Promise.race([v.play().then(()=>true,()=>true),wait(3000).then(()=>false)]))return false;
  for(let i=0;i<50;i++){if(v.readyState>=2&&v.videoWidth)return true;await wait(60)}
  return false}catch(e){return false}finally{clearInterval(t);try{st&&st.getTracks().forEach(x=>x.stop())}catch(e){}if(v){v.srcObject=null;v.remove()}}})()"""


# el menú del botón +, en cada fotograma: de cada acción, dónde está respecto al centro del + (x, y), su opacidad y la de su nombre
FAB_REC = ("window.__fr=[];window.__on=true;(function l(){if(!window.__on)return;const m=document.querySelector('#dg .n5-fab-menu'),f=document.getElementById('n5fab');"
           "const c=(r=>[r.left+r.width/2,r.top+r.height/2])(f.getBoundingClientRect());"
           "window.__fr.push({t:performance.now(),a:m?[1,2,3].map(i=>{const e=m.querySelector('.n5-a'+i),r=e.getBoundingClientRect();"
           "return[Math.round(r.left+r.width/2-c[0]),Math.round(r.top+r.height/2-c[1]),+(+getComputedStyle(e).opacity).toFixed(2),+(+getComputedStyle(e.querySelector('span')).opacity).toFixed(2)]}):null});"
           "requestAnimationFrame(l)})()")
class Library:
    """La Librería de prueba: search_foods_v2, browse_category_v1, get_food_v1 y lookup_food_v1 como la API v2 (también sin token:
    401). mode: 'ok', 'off' (sin conexión), 'limit' (429 con Retry-After), 'daily' (429 con el detalle «daily»: el cupo del día de
    la cuenta, desde el 04-12-2026), 'global' y 'ip' (429 con esos detalles: el tope de todas las cuentas y el de la conexión,
    desde el 05-12-2026), 'blocked' (403 con el detalle «blocked»: la cuenta está bloqueada), 'noselect' (400 de PostgREST si
    la llamada lleva select), 'server' (500), 'quota' (402: el proyecto restringido por su cuota) o 'paused' (540: el
    proyecto en pausa, como los deja Supabase en el plan Free tras una semana casi sin uso). Con select (las listas,
    desde el 05-12-2026), contesta solo esas columnas, como PostgREST, y lo guarda en sel; fail_next: la página siguiente de una
    categoría falla una vez (500); crowd: cuántas de las próximas llamadas reciben el 429 de ir demasiadas a la vez (PT429 con
    el detalle «concurrent»: el servidor deja 6 en curso por cuenta desde el 03-12-2026). El despertar de la Librería (la
    búsqueda mínima con la que la app abre la conexión al enseñar la Librería o el escáner: una fila de «zzqx») va aparte, en
    warm y no en calls, y contesta [] sin pasar por mode ni crowd; con hold_warm se queda sin contestar (en held) hasta
    release() o drop()."""

    def __init__(self):
        self.calls, self.mode, self.fail_next, self.crowd = [], 'ok', False, 0
        self.warm, self.hold_warm, self.held = [], False, []
        self.foods = {TUNA: food(TUNA), REVIEW: food(REVIEW, status='review', name='Atún al natural', brand='Hacendado', basis_hint=50, scanned_basis_hint=50),
                      MILK: food(MILK, name='Leche semidesnatada', brand='Pascual', kcal_x10=460, protein_x100=310, fat_x100=None, carbs_x100=470, calcium_mg=120, basis_hint=22, scanned_basis_hint=22,
                                 nutriscore=None),
                      ALIAS: food(CANON, scanned=ALIAS, name='Almendras', brand='Marcona', kcal_x10=5790, scanned_basis_hint=0),
                      CANON: food(CANON, name='Almendras', brand='Marcona', kcal_x10=5790),
                      HOLD: {'status': 'hold', 'scanned_code': HOLD, 'canonical_code': HOLD, 'auto_registration_allowed': False},
                      # UPC-E (30-11-2026): el de Ring-O-Noodle está con su UPC-A y sus 8 cifras son las de un EAN-8 de otro producto;
                      # el de Corn Flakes, solo con su UPC-A
                      UPCA_RING: food(UPCA_RING, name='Ring-O-Noodle', brand='Lipton'), EAN8_RING: food(EAN8_RING, name='Producto EAN-8 de prueba', brand=None),
                      UPCA_FLAKES: food(UPCA_FLAKES, name='Corn Flakes', brand="Kellogg's")}
        self.gets = {TUNA: got(self.foods[TUNA], 2), REVIEW: got(self.foods[REVIEW], 2), MILK: got(self.foods[MILK], 3),
                     ODD: got(food(ODD, name='Tosta Rica', brand='Cuétara', kcal_x10=4630, nutriscore=None), None), HOLD: got(self.foods[HOLD], None)}

    def __call__(self, route):
        r = route.request
        cors = {'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'apikey, authorization, content-type, content-profile', 'Access-Control-Allow-Methods': 'POST, OPTIONS'}
        if r.method == 'OPTIONS':
            return route.fulfill(status=204, headers=cors)
        u = urllib.parse.urlsplit(r.url)
        fn = u.path.split('/rpc/')[-1]
        sel = (urllib.parse.parse_qs(u.query).get('select') or [None])[0]
        h = r.all_headers()
        body = json.loads(r.post_data or 'null')
        call = {'fn': fn, 'sel': sel, 'h': {k: h.get(k) for k in ('apikey', 'authorization', 'content-type', 'content-profile')}, 'body': body, 't': time.time()}
        if fn == 'search_foods_v2' and isinstance(body, dict) and body.get('p_query') == 'zzqx' and body.get('p_limit') == 1:
            self.warm.append(call)
            if self.hold_warm:
                return self.held.append(route)
            return route.fulfill(status=200, headers={**cors, 'Content-Type': 'application/json'}, body='[]')
        self.calls.append(call)
        send = lambda st, o, extra={}: route.fulfill(status=st, headers={**cors, 'Content-Type': 'application/json', **extra}, body=json.dumps(o))
        cols = sel.split(',') if sel else None
        listing = lambda rows: send(200, [{k: x[k] for k in cols if k in x} for x in rows] if cols else rows)
        bad = lambda m: send(400, {'code': '22023', 'message': m})
        if self.mode == 'off':
            return route.abort()
        if not h.get('authorization'):
            return send(401, {'code': '42501', 'message': 'Firebase authentication required'})
        if self.crowd:
            self.crowd -= 1
            return send(429, {'code': 'PT429', 'details': 'concurrent', 'hint': None, 'message': 'Too many requests'})
        if self.mode == 'limit':
            return send(429, {'code': 'PT429', 'message': 'Too many requests'}, {'Retry-After': '7', 'Access-Control-Expose-Headers': 'Retry-After'})
        if self.mode in ('daily', 'global', 'ip'):
            return send(429, {'code': 'PT429', 'details': self.mode, 'hint': None, 'message': 'Too many requests'})
        if self.mode == 'blocked':
            return send(403, {'code': 'PT403', 'details': 'blocked', 'hint': None, 'message': 'Account blocked'})
        if self.mode == 'noselect' and sel:
            return send(400, {'code': 'PGRST100', 'details': None, 'hint': None, 'message': '"failed to parse select parameter"'})
        if self.mode == 'server':
            return send(500, {'message': 'boom'})
        if self.mode == 'quota':
            return send(402, {'message': 'Service for this project is restricted'})
        if self.mode == 'paused':
            return send(540, {'message': 'Project paused'})
        if fn == 'search_foods_v2':
            q, cat = body.get('p_query', ''), body.get('p_category_id')
            if cat is not None and not 1 <= cat <= 16:
                return bad('Invalid category')
            if 'xyzw' in q or not 3 <= len(q.strip()) <= 120:
                return listing([])
            rows = [ROW(TUNA, 'Atún claro en aceite de oliva', 'Calvo'), ROW(REVIEW, 'Atún al natural', 'Hacendado', 'review', hint=50),
                    ROW(MILK, 'Leche semidesnatada', 'Pascual', cat=3, kcal=460, ns=None, hint=22), ROW(ODD, 'Tosta Rica', 'Cuétara', cat=None, kcal=4630, ns=None)]
            return listing([x for x in rows if cat is None or x['category_id'] == cat][:body.get('p_limit', 30)])
        if fn == 'browse_category_v1':
            cat = body.get('p_category_id')
            cur = [body.get(k) for k in ('p_after_spain', 'p_after_bucket', 'p_after_pos')]
            if not isinstance(cat, int) or not 1 <= cat <= 16:
                return bad('Invalid category')
            if sum(v is not None for v in cur) not in (0, 3):
                return bad('Incomplete cursor')
            rows = browse_rows(cat, body.get('p_lang'))
            if cur[0] is not None:
                if self.fail_next:
                    self.fail_next = False
                    return send(500, {'message': 'boom'})
                key = lambda x: (not x['in_spain'], -x['cursor_bucket'], x['cursor_pos'])
                after = (not cur[0], -cur[1], cur[2])
                # y una fila repetida (la penúltima de la página anterior), que la app no tiene que enseñar dos veces
                prev = [x for x in rows if key(x) <= after]
                rows = [x for x in rows if key(x) > after]
                rows = [prev[-2]] + rows if cat == 2 and rows and len(prev) >= 2 else rows
            return listing(rows[:body.get('p_limit', 30)])
        if fn == 'get_food_v1':
            code = body.get('p_code')
            if not isinstance(code, str) or not re.fullmatch(r'[0-9]{1,64}', code):
                return bad('Invalid food identifier')
            for x in browse_rows(int(code[:2]), 'es') if len(code) == 13 and code[:2].isdigit() and 1 <= int(code[:2]) <= 16 else []:
                if x['code'] == code:
                    return send(200, got(food(code, name=x['display_name'], brand=None, kcal_x10=x['kcal_x10'], nutriscore=x['nutriscore'], basis_hint=0), x['category_id']))
            return send(200, self.gets.get(code, {'status': 'not_found'}))
        if fn == 'lookup_food_v1':
            return send(200, self.foods.get(str(body.get('p_code', '')).zfill(14), {'status': 'not_found'}))
        if fn == 'lookup_foods_v1':
            codes = body.get('p_codes') if isinstance(body, dict) else None
            if not isinstance(codes, list) or not 1 <= len(codes) <= 30:
                return bad('Invalid barcode list')
            items = []
            for i, c in enumerate(codes, 1):
                if not isinstance(c, str) or not re.fullmatch(r'[0-9]{1,64}', c):
                    items.append({'i': i, 'status': 'invalid'})
                    continue
                g = self.gets.get(c)
                r = g if g and g['status'] != 'not_found' else self.foods.get(c.zfill(14))
                if not r or r['status'] == 'not_found':
                    items.append({'i': i, 'code': c, 'status': 'not_found'})
                elif r['status'] == 'hold':
                    items.append({'i': i, 'code': c, 'status': 'hold', 'canonical_code': r['canonical_code']})
                else:
                    f = r['food']
                    items.append({k: v for k, v in {'i': i, 'code': c, 'status': r['status'], 'canonical_code': f['code'], 'scanned_code': f.get('scanned_code', c), 'name': f['name'],
                                                    'name_es': f.get('name_es'), 'name_en': f.get('name_en'), 'brand': f.get('brand'), 'basis': f.get('basis'),
                                                    'kcal_x10': f.get('kcal_x10'), 'nutriscore': f.get('nutriscore')}.items() if v is not None})
            return send(200, {'catalog_rev': 2026120601, 'items': items})
        return send(404, {'message': 'no'})

    def of(self, fn):
        return [c for c in self.calls if c['fn'] == fn]

    def release(self):
        """Contesta los despertares retenidos, como el servidor: []."""
        cors = {'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'apikey, authorization, content-type, content-profile', 'Access-Control-Allow-Methods': 'POST, OPTIONS'}
        while self.held:
            self.held.pop(0).fulfill(status=200, headers={**cors, 'Content-Type': 'application/json'}, body='[]')

    def drop(self):
        """Corta los despertares retenidos, como si se fuera la red."""
        while self.held:
            self.held.pop(0).abort()


def until(pg, expr, ms=15000):
    for _ in range(ms // 100):
        if pg.evaluate(expr):
            return True
        pg.wait_for_timeout(100)
    return False


def searched(pg, ms=6000):
    """Espera a que la búsqueda de la Librería termine (pasados los 400 ms y la respuesta): ni «Buscando…» ni nada vacío."""
    pg.wait_for_timeout(450)
    return until(pg, "(e=>!!e&&!!e.innerText.trim()&&!/Buscando|Searching/.test(e.innerText))(document.getElementById('n5res'))", ms)


def opened(pg, ms=6000):
    """Espera a que la ficha de un producto termine de abrirse."""
    return until(pg, "(e=>!!e&&!!e.innerText.trim()&&!/Abriendo la ficha|Opening the record/.test(e.innerText))(document.getElementById('n5body'))", ms)


def page(b, path, lib, errs, width=390, lang='es', theme='', touch=False, party=False, day=''):
    # day: como si hoy fuera ese día (browser.on_day); touch: con pantalla táctil (los eventos touch*, como en el móvil; tests/arrastrar.py); party: con la celebración de las exclusivas (tests/logros.py)
    c = b.new_context(viewport={'width': width, 'height': 844}, locale='en-US' if lang == 'en' else 'es-ES', has_touch=touch, **context_opts(path))
    tok = token('n5')
    sess = {'uid': UID, 'u': 'Prueba', 'it': tok, 'rt': 'rt-n5', 'exp': 4102444800000, 'cs': {'t': {'v': '1.0.2', 'at': 1}, 'h': {'v': '1.0.1', 'at': 1, 'st': 1}}}
    c.add_init_script("try{if(!sessionStorage.getItem('t-seeded')){sessionStorage.setItem('t-seeded','1');localStorage.setItem('ffacct',%s);localStorage.setItem('ffown',%s);%s}}catch(e){}"
                      % (json.dumps(json.dumps(sess)), json.dumps(UID), "localStorage.setItem('fflang','en');" if lang == 'en' else ''))
    c.add_init_script('window.__sfNet=1;window.__i18nMiss=new Set();window.__party=%d' % party)
    if day:
        c.add_init_script(on_day(day))
    c.add_init_script(rd('init.js'))
    c.route(SUPA + '/**', lib)
    c.route(re.compile(r'^https://[^/]*googleapis\.com/'), lambda r: r.abort())
    c.route(re.compile(r'^https://www\.(google|gstatic)\.com/'), lambda r: r.abort())
    pg = c.new_page()
    pg.on('pageerror', lambda e: None if CUT_NOISE.search(str(e)) else errs.append(str(e)[:300]))
    # en la consola, los errores de la app; no los de las peticiones que la prueba corta (Firebase, App Check), que cada motor
    # cuenta a su manera (Chromium: «Failed to load resource»; Firefox: «Cross-Origin Request Blocked»; WebKit, como error de
    # página: CUT_NOISE)
    pg.on('console', lambda m: errs.append('consola: ' + m.text[:300]) if m.type == 'error' and not NET_NOISE.search(m.text) else None)
    pg.goto(app_url(path))
    until(pg, 'window.__ffok')
    pg.wait_for_timeout(300)
    if theme:
        pg.evaluate("document.documentElement.setAttribute('data-theme',%s)" % json.dumps(theme))
    return pg


def main(path, prod):
    errs = []
    with sync_playwright() as p:
        b = launch(p)

        print('La app publicada')
        html = open(prod, encoding='utf-8').read()
        check('no lleva Nutrición V5 ni la Librería de Supabase', 'n5-fab' not in html and 'n5-sheet' not in html and SUPA not in html and 'search_foods_v' not in html and 'get_food_v1' not in html)
        lib = Library()
        pg = page(b, prod, lib, errs)
        ev = pg.evaluate
        ev("S.tab=1;R()")
        pg.wait_for_timeout(300)
        check('Nutrición, con los cuatro botones de siempre en cada comida y sin el botón +',
              ev("[...document.querySelectorAll('.meal-actions')][0].querySelectorAll('button').length") == 4 and not ev("!!document.getElementById('n5fab')"))
        pg.context.close()

        print('El botón + y su menú')
        lib = Library()
        pg = page(b, path, lib, errs)
        ev = pg.evaluate
        today = ev("(d=>new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10))(new Date())")
        check('en Workout no se ve', not ev("(b=>!!b&&!b.hidden)(document.getElementById('n5fab'))"))
        ev("S.tab=1;R()")
        pg.wait_for_timeout(300)
        fab = ev("(b=>{const r=b.getBoundingClientRect(),n=document.querySelector('nav').getBoundingClientRect();return {w:r.width,h:r.height,cx:r.left+r.width/2,gap:n.top-r.bottom,vw:innerWidth,hidden:b.hidden,label:b.getAttribute('aria-label')}})(document.getElementById('n5fab'))")
        check('en Nutrición: 44 × 44 px, centrado, encima de la barra de pestañas y con nombre',
              not fab['hidden'] and fab['w'] == 44 and fab['h'] == 44 and abs(fab['cx'] - fab['vw'] / 2) <= 1 and 4 <= fab['gap'] <= 30 and fab['label'], str(fab))
        check('las comidas, sin botones: Añadir, Guardar plato y Scan pasan al +, y «Buscar» se quita',
              ev("document.querySelectorAll('#app .card').length") > 3 and not ev("document.querySelector('#app .meal-actions, #app [data-a=openFoodSearch], #app [data-a=openAddFood], #app [data-a=openMealScanner], #app [data-a=saveDishAsk]')"))
        ev("document.getElementById('n5fab').click()")
        pg.wait_for_timeout(650)
        menu = ev("""(()=>{const f=document.getElementById('n5fab').getBoundingClientRect(),c=[f.left+f.width/2,f.top+f.height/2];
          const act=[...document.querySelectorAll('#dg .n5-fab-act')].map(a=>{const r=a.getBoundingClientRect();return [Math.round(r.left+r.width/2-c[0]),Math.round(r.top+r.height/2-c[1]),a.innerText.trim(),r.width]});
          const x=document.querySelector('#dg .n5-fab-x');return {act,bg:getComputedStyle(x).backgroundColor,tf:getComputedStyle(x.querySelector('svg')).transform,dlg:document.querySelector('#dg [role=dialog]').getAttribute('aria-modal'),
          exp:document.getElementById('n5fab').getAttribute('aria-expanded'),focus:!!document.activeElement.closest('#dg')}})()""")
        want = [[-73, -45, 'Añadir'], [0, -80, 'Guardar plato'], [73, -45, 'Escanear']]
        check('el menú: Añadir, Guardar plato y Escanear, de 42 px, en (−73, −45), (0, −80) y (73, −45)',
              all(abs(a[0] - w[0]) <= 2 and abs(a[1] - w[1]) <= 2 and a[2] == w[2] and a[3] == 42 for a, w in zip(menu['act'], want)) and len(menu['act']) == 3, str(menu['act']))
        check('la X: roja (#ED303C) y el + girado −45°; es una ventana (el foco entra)',
              menu['bg'] == 'rgb(237, 48, 60)' and menu['tf'].startswith('matrix(0.707') and ', -0.707' in menu['tf'] and menu['dlg'] == 'true' and menu['exp'] == 'true' and menu['focus'], str(menu))
        shade = ev("getComputedStyle(document.querySelector('#dg .n5-fab-shade')).backgroundImage")
        alphas = [float(a) for a in re.findall(r'rgba\(0, 0, 0, ([0-9.]+)\)', shade)]
        check('el fondo: negro, más oscuro abajo y cada vez más claro hasta arriba del todo',
              shade.startswith('linear-gradient(to top') and len(alphas) >= 3 and alphas[0] >= .8 and alphas[-1] <= .3
              and all(x > y for x, y in zip(alphas, alphas[1:])), shade)
        ribbon = "getComputedStyle(document.querySelector('.pruebas-cinta')).visibility"
        seen = [ev(ribbon)]
        ev("document.querySelector('#dg .n5-fab-x').click()")
        pg.wait_for_timeout(500)
        check('con el menú abierto no se ve la cinta «Versión de prueba», que quedaría encima; al cerrarlo, vuelve', seen + [ev(ribbon)] == ['hidden', 'visible'], str(seen))
        check('la X lo cierra (con su animación) y el foco vuelve al +', not ev("!!document.querySelector('#dg').firstChild") and ev("document.activeElement.id") == 'n5fab'
              and ev("document.getElementById('n5fab').getAttribute('aria-expanded')") == 'false')
        # fotograma a fotograma (requestAnimationFrame): dónde está cada acción respecto al centro del +, su opacidad y la de su nombre
        ev(FAB_REC)
        ev("document.getElementById('n5fab').click()")
        pg.wait_for_timeout(700)
        ev("window.__t1=performance.now();document.querySelector('#dg .n5-fab-x').click()")
        pg.wait_for_timeout(500)
        fr = ev("window.__on=false,window.__fr.map(f=>({...f,close:f.t>=window.__t1}))")
        opn = [f for f in fr if not f['close'] and f['a']]
        t0 = opn[0]['t'] if opn else 0
        arrive = [next((f['t'] - t0 for f in opn if abs(f['a'][k][0] - w[0]) <= 2 and abs(f['a'][k][1] - w[1]) <= 2), 9e9) for k, w in enumerate(want)]
        lab = [[f['a'][k][3] for f in opn] for k in range(3)]
        check('al abrirse, las tres salen casi a la vez y en un tercio de segundo están en su sitio; su nombre aparece al llegar',
              max(arrive) <= 380 and max(arrive) - min(arrive) <= 120 and all(x[0] == 0 and x[-1] == 1 for x in lab)
              and all(f['a'][k][3] < .5 for f in opn for k in range(3) if f['t'] - t0 < 100), str([arrive, [x[:8] for x in lab]]))
        cls = [f for f in fr if f['close']]
        end = next((f['t'] - cls[0]['t'] for f in cls if not f['a']), 9e9) if cls else 9e9
        far = [f for f in cls if f['a'] and abs(f['a'][0][0]) > 36]
        check('al cerrarse, vuelven al + sin pasarse, sin apagarse por el camino, y el menú se quita en menos de 0,35 s',
              cls and far and all(f['a'][k][2] >= .9 for f in far for k in range(3)) and all(f['a'][0][0] <= 1 and f['a'][2][0] >= -1 for f in cls if f['a'])
              and end <= 350, str([end, [(f['t'] - cls[0]['t'], f['a']) for f in cls[:12]]]))
        ev("document.getElementById('n5fab').click()")
        pg.wait_for_timeout(700)
        ev("document.querySelector('#dg .n5-fab-x').click()")
        pg.wait_for_timeout(90)
        c = ev("(r=>({x:r.left+r.width/2,y:r.top+r.height/2}))(document.getElementById('n5fab').getBoundingClientRect())")
        pg.mouse.click(c['x'], c['y'])
        pg.wait_for_timeout(700)
        again = ev("""(m=>m&&{cls:m.className,act:[...m.querySelectorAll('.n5-fab-act')].map(a=>(r=>[Math.round(r.left+r.width/2),Math.round(r.top+r.height/2)])(a.getBoundingClientRect())),
          exp:document.getElementById('n5fab').getAttribute('aria-expanded')})(document.querySelector('#dg .n5-fab-menu'))""")
        check('si se toca el + mientras se cierra, vuelve a abrirse desde donde iba (y se queda abierto)',
              bool(again) and again['cls'] == 'n5-fab-menu open' and again['exp'] == 'true'
              and all(abs(a[0] - c['x'] - w[0]) <= 2 and abs(a[1] - c['y'] - w[1]) <= 2 for a, w in zip(again['act'], want)), str([again, c]))
        ev("A.n5FabClose()")
        pg.wait_for_timeout(500)
        ev("document.getElementById('n5fab').click()")
        pg.wait_for_timeout(100)
        ev("document.querySelector('.n5-fab-shade').click()")
        pg.wait_for_timeout(500)
        check('tocar fuera lo cierra', not ev("!!document.querySelector('#dg').firstChild"))
        ev("document.getElementById('n5fab').click()")
        pg.keyboard.press('Escape')
        pg.wait_for_timeout(500)
        check('Escape lo cierra', not ev("!!document.querySelector('#dg').firstChild"))
        ev("document.documentElement.classList.add('reduce-motion');document.getElementById('n5fab').click()")
        ev("A.n5FabClose()")
        check('sin animaciones (Ajustes), se cierra al momento', not ev("!!document.querySelector('#dg').firstChild"))
        ev("document.documentElement.classList.remove('reduce-motion')")

        print('La hoja «Añadir alimento»')
        ev("S.frequentFoods={'Plátano':{c:3,g:120,b:[89,23,1.1,0.3,2.6,0],t:Date.now()}};S.meals={};R()")
        ev("document.getElementById('n5fab').click()")
        ev("document.querySelector('[data-a=n5FabAdd]').click()")
        pg.wait_for_timeout(400)
        sh = ev("""(()=>{const s=document.querySelector('#sh .n5-sheet');return {h:s.getBoundingClientRect().height/innerHeight,tabs:[...s.querySelectorAll('.n5-tabs [role=tab]')].map(b=>[b.textContent.trim(),b.getAttribute('aria-selected')]),
          meals:[...s.querySelectorAll('#n5meal option')].map(o=>o.textContent.trim()),sel:document.getElementById('n5meal').value,label:s.querySelector('.n5-dest label').textContent.trim(),
          lbl:s.getAttribute('aria-labelledby'),title:document.getElementById('n5t').textContent}})()""")
        check('85 % de alto; Alimentos | Librería | Nuevo | Platos guardados, con Alimentos elegida',
              abs(sh['h'] - 0.85) < 0.01 and sh['tabs'] == [['Alimentos', 'true'], ['Librería', 'false'], ['Nuevo', 'false'], ['Platos guardados', 'false']], str(sh))
        check('«Añadir a» con las comidas del usuario, la primera vacía elegida; la hoja se llama «Añadir alimento»',
              sh['label'] == 'Añadir a' and sh['meals'] == ['Desayuno', 'Comida', 'Cena'] and sh['sel'] == '0' and sh['lbl'] == 'n5t' and sh['title'] == 'Añadir alimento', str(sh))
        check('Alimentos: los habituales (con su cantidad), el buscador, los grupos y la lista de siempre',
              ev("[...document.querySelectorAll('#n5body .quick-add .chip')].map(b=>b.textContent.trim()).join('|')") == 'Plátano · 120 g'
              and ev("document.querySelectorAll('#rs .item').length") > 100 and ev("!!document.querySelector('#n5body .food-groups .chip.on')"))
        ev("document.getElementById('n5meal').value='1';document.getElementById('n5meal').dispatchEvent(new Event('change',{bubbles:true}))")
        ev("document.querySelector('[data-a=frequentAdd]').click()")
        pg.wait_for_timeout(300)
        m = ev("S.meals[%s]" % json.dumps(today)) or {}
        check('un habitual, con un toque: en la comida elegida (Comida), con sus gramos; la hoja se cierra y lo dice',
              (m.get('1') or [{}])[0].get('n') == 'Plátano' and m['1'][0]['g'] == 120 and not ev("!!document.querySelector('#sh .n5-sheet')")
              and ev("document.getElementById('tt').textContent").startswith('Añadido a Comida: Plátano'), str(m) + ev("document.getElementById('tt').textContent"))
        ev("A.n5FabAdd()")
        pg.wait_for_timeout(300)
        check('al volver a abrirla, la comida propuesta es la de lo último añadido (hace menos de 30 min)', ev("document.getElementById('n5meal').value") == '1')
        ev("const i=document.querySelector('#n5body input[data-u=foodSearch]');i.value='pechuga de pollo';i.dispatchEvent(new Event('input',{bubbles:true}))")
        pg.wait_for_timeout(200)
        name = ev("document.querySelector('#rs .item span').textContent.trim()")
        ev("(e=>(e.closest('[data-a]')||e.querySelector('[data-a=pickFood]')).click())(document.querySelector('#rs .item'))")
        pg.wait_for_timeout(300)
        check('elegir un alimento de la lista: su ficha en esta hoja (gramos y lo que lleva), con «Volver»',
              ev("!!document.querySelector('#sh .n5-sheet #gr')") and ev("document.querySelector('#n5body .n5-title').textContent.trim()") == name
              and ev("!!document.querySelector('.n5-head [data-back]')") and '165 kcal' in ev("document.getElementById('pv').innerText"), name + ' ' + ev("document.getElementById('pv').innerText"))
        ev("const g=document.getElementById('gr');g.value='abc';g.dispatchEvent(new Event('input',{bubbles:true}))")
        check('una cantidad que no vale: dice cuánto se añadiría (100 g, como siempre)', 'se añaden 100 g' in ev("document.getElementById('pv').innerText"), ev("document.getElementById('pv').innerText"))
        ev("const g=document.getElementById('gr');g.value='150';g.dispatchEvent(new Event('input',{bubbles:true}))")
        check('150 g: 248 kcal (165 × 1,5)', '248 kcal' in ev("document.getElementById('pv').innerText"), ev("document.getElementById('pv').innerText"))
        ev("document.querySelector('[data-a=n5AddFood]').click()")
        pg.wait_for_timeout(300)
        m = ev("S.meals[%s]" % json.dumps(today))
        check('«Añadir»: lo de siempre (en la comida, con sus gramos, y en los habituales), y dice a cuál',
              m['1'][-1]['n'] == name and m['1'][-1]['g'] == 150 and ev("S.frequentFoods[%s].c" % json.dumps(name)) == 1 and ev("document.getElementById('tt').textContent").startswith('Añadido a Comida'), str(m['1'][-1]))

        print('Nuevo')
        ev("A.n5FabAdd()")
        ev("document.querySelector('[data-a=n5Tab][data-v=new]').click()")
        say = lambda: ev("(e=>e&&!e.hidden?e.textContent:'')(document.getElementById('n5newmsg'))")
        ev("A.n5NewSave()")
        check('sin nombre, lo dice', say() == 'Escribe el nombre del alimento.', say())
        ev("document.getElementById('n0').value='Tortitas caseras';document.getElementById('n_k').value='1200';A.n5NewSave()")
        check('kcal de más, lo dice', say() == 'Kcal: escribe un número de 0 a 900.', say())
        ev("document.getElementById('n_k').value='380';document.getElementById('n_c').value='70';document.getElementById('n_p').value='20';document.getElementById('n_f').value='15,5';A.n5NewSave()")
        check('hidratos, proteínas y grasas que suman más de 100 g, lo dice', 'no pueden sumar más de 100 g' in say(), say())
        ev("document.getElementById('n_p').value='12';A.n5NewSave()")
        pg.wait_for_timeout(200)
        check('lo que vale, a «Mis alimentos» (el vacío cuenta como 0) y se ve en Alimentos, buscado',
              ev("JSON.stringify(S.myFoods.slice(-1)[0])") == json.dumps({'n': 'Tortitas caseras', 'b': [380, 70, 12, 15.5, 0, 0]}, separators=(',', ':'))
              and ev("document.querySelector('[data-a=n5Tab][data-v=foods]').getAttribute('aria-selected')") == 'true'
              and ev("[...document.querySelectorAll('#rs .item span')].map(s=>s.textContent.trim()).includes('Tortitas caseras')"), ev("JSON.stringify(S.myFoods.slice(-1))"))
        ev("document.querySelector('#rs .own-food-delete').click()")
        pg.wait_for_timeout(200)
        ev("document.querySelector('#dg [data-v=ownFoodDelete]').click()")
        pg.wait_for_timeout(200)
        check('borrarlo de «Mis alimentos»: pregunta y lo borra (la lista sigue en la hoja)', not ev("S.myFoods.some(f=>f.n=='Tortitas caseras')") and ev("!!document.querySelector('#sh .n5-sheet #rs')"))

        print('Librería')
        ev("document.querySelector('[data-a=n5Tab][data-v=lib]').click()")
        # sus iconos, cargados (en Firefox tardan más que un tiempo fijo; si alguno no carga, la comprobación lo dice)
        until(pg, "(i=>i.length==16&&i.every(x=>x.complete&&x.naturalWidth>0))([...document.querySelectorAll('.n5-cat img')])", 10000)
        cards = ev("[...document.querySelectorAll('.n5-cat')].map(c=>[c.dataset.v,c.querySelector('b').textContent.trim(),c.querySelector('img').naturalWidth>0])")
        check('las 16 categorías, en el orden del diseño, con su icono y sus nombres', [c[0] for c in cards] == CARDS and all(c[2] for c in cards)
              and [c[1] for c in cards][:3] == ['Carne y aves', 'Pescado y marisco', 'Huevos y lácteos'] and cards[15][1] == 'Otros alimentos', str(cards[:3]))
        check('el título es «Librería» y la atribución de Open Food Facts está, corta («© Open Food Facts contributors · ODbL») y con sus dos enlaces',
              ev("document.querySelector('#n5body .n5-title').textContent") == 'Librería'
              and ' '.join(ev("document.querySelector('.n5-attr').textContent").split()) == '© Open Food Facts contributors · ODbL'
              and ev("[...document.querySelectorAll('.n5-attr a')].map(a=>a.href).join()") == 'https://world.openfoodfacts.org/data,https://opendatacommons.org/licenses/odbl/1-0/')
        typ = lambda v: ev("const i=document.getElementById('n5q');i.value=%s;i.dispatchEvent(new Event('input',{bubbles:true}))" % json.dumps(v))
        res = lambda: ev("document.getElementById('n5res').innerText")
        rows = lambda: ev("[...document.querySelectorAll('#n5res .n5-row')].map(r=>r.querySelector('b').textContent.trim())")
        typ('at')
        pg.wait_for_timeout(600)
        check('con 2 letras no se busca: lo dice', not lib.calls and 'Escribe al menos 3 letras' in res())
        typ('atu')
        pg.wait_for_timeout(150)
        typ('atun')
        pg.wait_for_timeout(250)
        early = len(lib.calls)
        searched(pg)
        s = lib.of('search_foods_v2')
        check('se busca al dejar de escribir (400 ms): una sola llamada, la última, en todo el catálogo (p_category_id null)',
              early == 0 and len(s) == 1 and s[0]['body'] == {'p_query': 'atun', 'p_lang': 'es', 'p_limit': 20, 'p_category_id': None}, str(s))
        check('la búsqueda pide 20 filas y solo las columnas que se usan (select, sin original_name ni auto_registration_allowed)',
              s[0]['sel'] == 'code,display_name,brand,in_spain,quality_status,basis,basis_hint,basis_group_flag,kcal_x10,nutriscore,category_id', str(s[0]['sel']))
        check('con apikey, Authorization (Bearer y el token de la sesión), Content-Type y Content-Profile',
              s[0]['h']['apikey'] == KEY and s[0]['h']['authorization'].startswith('Bearer ey') and s[0]['h']['content-type'] == 'application/json' and s[0]['h']['content-profile'] == 'stratafit_api')
        t = res()
        check('los resultados (también lo no clasificado), cuántos son, «Revisar» en review, y sin una consulta por fila', 'Atún claro en aceite de oliva' in t and 'Hacendado' in t and 'Revisar' in t
              and 'Tosta Rica' in t and '4 coincidencias.' in t and not lib.of('get_food_v1') and not lib.of('lookup_food_v1'), t)
        kc = ev("[...document.querySelectorAll('#n5res .n5-row')].map(r=>[r.querySelector('.n5-kcal').textContent.replace(/\\s+/g,' ').trim(),(r.querySelector('.nutri-score')||{}).textContent||''])")
        check('cada fila con sus kcal (por 100 de una referencia pendiente de confirmar) y su Nutri-Score; sin dato, «—» y sin Nutri-Score',
              kc[0] == ['245 kcal · referencia pendiente de confirmar', 'B'] and kc[2] == ['46 kcal · referencia pendiente de confirmar', ''] and 'por 100 g' not in t, str(kc))
        typ('')
        typ('atun')
        pg.wait_for_timeout(700)
        check('la misma búsqueda otra vez: de la caché, sin llamar', len(lib.of('search_foods_v2')) == 1)
        typ('')
        pg.wait_for_timeout(100)

        print('Una categoría')
        ev("document.querySelector('.n5-cat[data-v=pescado-marisco]').click()")
        until(pg, "document.querySelectorAll('#n5res .n5-row').length>0", 5000)
        br = lib.of('browse_category_v1')
        t = ev("document.getElementById('n5body').innerText")
        check('una categoría: su nombre, «volver» y su primera página (browse_category_v1, la categoría 2, 20 filas), sin búsquedas sugeridas',
              len(br) == 1 and br[0]['body'] == {'p_category_id': 2, 'p_lang': 'es', 'p_limit': 20} and len(rows()) == 20 and rows()[0] == 'Conserva 1'
              and br[0]['sel'] == 'code,display_name,brand,in_spain,quality_status,basis,basis_hint,basis_group_flag,kcal_x10,nutriscore,category_id,cursor_bucket,cursor_pos'
              and 'Pescado y marisco' in t and 'Primero, los productos de España.' in t and ev("!!document.querySelector('[data-a=n5CatBack]')") and not ev("!!document.querySelector('[data-a=n5Suggest]')"), str(br) + t[:300])
        check('sus filas, con kcal y Nutri-Score, sin pedir ninguna ficha; y «Ver más» (la página está completa)', '10 kcal · referencia pendiente de confirmar' in t and not lib.of('get_food_v1')
              and ev("!!document.querySelector('#n5res [data-a=n5More]')"), t[-400:])
        lib.fail_next = True
        ev("A.n5More();A.n5More()")
        until(pg, "!/Cargando más/.test(document.getElementById('n5res').innerText)", 5000)
        br = lib.of('browse_category_v1')
        t = res()
        check('«Ver más»: una sola carga aunque se pida dos veces, con el cursor de la última fila tal como llegó (los tres campos)',
              len(br) == 2 and br[1]['body'] == {'p_category_id': 2, 'p_lang': 'es', 'p_limit': 20, 'p_after_spain': True, 'p_after_bucket': 800, 'p_after_pos': 10}, str(br[1:]))
        check('si falla la página siguiente, se dice, se puede reintentar y no se pierde lo cargado', len(rows()) == 20 and 'Reintentar' in t and 'problema' in t, t[-300:])
        ev("document.querySelector('#n5res [data-a=n5More]').click()")
        until(pg, "!/Cargando más/.test(document.getElementById('n5res').innerText)", 5000)
        br = lib.of('browse_category_v1')
        r = rows()
        check('al reintentar, la misma página; sin repetir la fila que ya estaba y, como llegan menos de 20, es la última',
              len(br) == 3 and br[2]['body'] == br[1]['body'] and len(r) == 35 and len(set(r)) == 35 and r[-1] == 'Conserva 35' and 'No hay más productos en esta categoría.' in res()
              and not ev("!!document.querySelector('#n5res [data-a=n5More]')"), str([len(r), r[-3:]]))
        check('tras «Ver más», el foco pasa a la primera fila nueva', ev("(a=>!!a&&a.dataset.v=='browse'&&a.dataset.i=='20')(document.activeElement)"))
        typ('atun')
        searched(pg)
        s = lib.of('search_foods_v2')
        t = res()
        check('escribir dentro de la categoría busca en ella (search_foods_v2 con p_category_id 2) y ofrece buscar en toda la Librería',
              s[-1]['body'] == {'p_query': 'atun', 'p_lang': 'es', 'p_limit': 20, 'p_category_id': 2} and rows() == ['Atún claro en aceite de oliva', 'Atún al natural']
              and ev("!!document.querySelector('#n5res [data-a=n5SearchAll]')") and 'Buscar en Pescado y marisco' in ev("document.getElementById('n5q').placeholder"), str(s[-1]) + t)
        n = len(lib.calls)
        typ('')
        pg.wait_for_timeout(300)
        check('al borrar lo escrito, vuelve la lista de la categoría tal como estaba, sin volver a pedirla', len(rows()) == 35 and len(lib.calls) == n)
        typ('xyzw')
        searched(pg)
        check('sin resultados en la categoría: lo dice (lo no clasificado solo sale en toda la Librería)', 'No hay nada para «xyzw» en Pescado y marisco' in res()
              and ev("!!document.querySelector('#n5res [data-a=n5SearchAll]')"), res())
        typ('atun')
        pg.wait_for_timeout(600)
        ev("document.querySelector('#n5res [data-a=n5SearchAll]').click()")
        searched(pg)
        check('«Buscar en toda la Librería»: lo mismo, sin la categoría (también lo no clasificado)', not ev("!!document.querySelector('[data-a=n5CatBack]')")
              and 'Tosta Rica' in res() and ev("document.getElementById('n5q').value") == 'atun' and len(rows()) == 4, res())
        typ('')
        pg.wait_for_timeout(100)
        check('sin texto y sin categoría: otra vez las tarjetas', ev("document.querySelectorAll('.n5-cat').length") == 16)
        typ('xyzw')
        searched(pg)
        check('sin resultados: lo dice, y ofrece el buscador de antes', 'No hay nada para «xyzw» en la Librería' in res() and ev("!!document.querySelector('#n5res [data-a=n5OldSearch]')"))
        lib.mode = 'limit'
        typ('salmon')
        searched(pg)
        n = len(lib.calls)
        t = res()
        typ('merluza')
        searched(pg)
        check('el límite de consultas (429): lo dice, con lo que hay que esperar (Retry-After), y no se vuelve a llamar hasta entonces',
              re.search(r'Espera [67] s', t) and len(lib.calls) == n and 'Reintentar' in t, t)
        lib.mode = 'off'
        ev("A.n5Tab(0,document.querySelector('[data-a=n5Tab][data-v=lib]'))")
        pg.wait_for_timeout(7500)
        typ('sardinas')
        searched(pg)
        t = res()
        check('sin conexión con la Librería: lo dice y se puede reintentar', ('conexión' in t or 'Sin conexión' in t) and 'Reintentar' in t, t)
        lib.mode = 'ok'
        ev("document.querySelector('[data-a=n5Retry]').click()")
        searched(pg)
        check('«Reintentar» vuelve a buscar', 'coincidencias' in res())
        lib.mode = 'quota'
        typ('lubina')
        searched(pg)
        t = res()
        check('el proyecto restringido por su cuota (402): la Librería no está disponible, y no se ofrece reintentar', 'no está disponible' in t and 'Reintentar' not in t, t)
        lib.mode = 'ok'

        print('La ficha de un producto')
        typ('atun')
        searched(pg)
        ev("[...document.querySelectorAll('#n5res .n5-row')].find(r=>r.innerText.includes('Tosta Rica')).click()")
        opened(pg)
        g = lib.of('get_food_v1')
        t = ev("document.getElementById('n5body').innerText")
        check('una fila se abre con get_food_v1 y su código exacto (13 cifras, sin rellenar); sin categoría, no se inventa',
              len(g) == 1 and g[0]['body'] == {'p_code': ODD} and not lib.of('lookup_food_v1') and 'Código ' + ODD in t and 'Pescado' not in t, str(g) + t[:300])
        ev("document.querySelector('[data-a=n5Back]').click()")
        pg.wait_for_timeout(200)
        before = len(lib.of('get_food_v1'))
        ev("[...document.querySelectorAll('#n5res .n5-row')].find(r=>r.innerText.includes('Atún claro')).click()")
        opened(pg)
        t = ev("document.getElementById('n5body').innerText")
        g = lib.of('get_food_v1')
        check('un solo «Volver», en la cabecera fija', ev("document.querySelectorAll('#sh .n5-sheet .n5-back').length") == 1 and ev("!!document.querySelector('.n5-head [data-back]')"))
        check('se pide su ficha (una consulta) y se enseña: nombre, marca, código, su categoría real y Nutri-Score', len(g) == before + 1 and g[-1]['body'] == {'p_code': TUNA}
              and 'Atún claro en aceite de oliva' in t and 'Calvo' in t and 'Código 08410090051363' in t and 'Pescado y marisco' in ev("document.querySelector('.n5-tags').innerText")
              and ev("!!document.querySelector('.nutri-score-scale .ns-b.on')"), t[:400])
        check('la referencia por confirmar: el indicio de la fuente (100 g), sin elegir nada; sin elegirla no se puede añadir',
              'Referencia nutricional pendiente de confirmar' in t and 'Indicios de referencia en g; comprueba la etiqueta.' in t
              and ev("[...document.querySelectorAll('[data-a=n5Unit]')].every(b=>b.getAttribute('aria-pressed')=='false')") and ev("document.getElementById('n5add').disabled")
              and 'Elige a qué se refieren los valores de tu etiqueta.' in t and 'referencia pendiente de confirmar' in ev("document.querySelector('.n5-card-head').innerText"), t)
        rows_t = ev("Object.fromEntries([...document.querySelectorAll('.n5-table tr')].map(r=>[r.querySelector('th').textContent.trim(),r.querySelector('td').textContent.trim()]))")
        check('los nutrientes por 100: 245 kcal, 24 g de proteínas, 0 g de hidratos (un 0 es 0) y «—» sin dato (azúcares, fibra)',
              rows_t.get('Energía') == '245 kcal' and rows_t.get('Proteínas') == '24 g' and rows_t.get('Hidratos de carbono') == '0 g' and rows_t.get('de los cuales azúcares') == '—' and rows_t.get('Fibra') == '—'
              and rows_t.get('Hierro') == '1,2 mg' and rows_t.get('Vitamina D') == '4 µg', str(rows_t))
        ev("document.querySelector('[data-a=n5Unit][data-v=\"?\"]').click()")
        check('«No lo sé»: no se calcula ni se anota; ofrece crearlo a mano', not ev("!!document.getElementById('n5add')") and ev("!!document.querySelector('[data-a=n5Manual]')"))
        ev("document.querySelector('[data-a=n5Unit][data-v=g]').click()")
        ev("const q=document.getElementById('n5qty');q.value='150';q.dispatchEvent(new Event('input',{bubbles:true}))")
        pv = ev("document.getElementById('n5pv').innerText")
        t = ev("document.getElementById('n5body').innerText")
        check('«Por 100 g» y 150 g: 368 kcal (245 × 1,5, redondeado solo al enseñarlo); la primera vez, hay que confirmar la etiqueta',
              '368 kcal' in pv and 'Proteínas 36 g' in pv and 'Hidratos 0 g' in pv and ev("document.getElementById('n5add').disabled") and 'Marca que has comprobado' in t
              and ev("!!document.querySelector('.n5-link[data-a=n5Fix]')") and 'Algún valor de mi etiqueta es distinto' in t, pv + t[-500:])
        ev("document.querySelector('[data-c=n5Check]').click()")
        check('con la etiqueta comprobada, se puede añadir', not ev("document.getElementById('n5add').disabled"))
        n = len(lib.of('get_food_v1'))
        ev("document.getElementById('n5meal').value='2';document.getElementById('n5meal').dispatchEvent(new Event('change',{bubbles:true}))")
        ev("document.getElementById('n5add').click()")
        pg.wait_for_timeout(600)
        it = (ev("S.meals[%s]" % json.dumps(today)).get('2') or [{}])[-1]
        check('la ficha llegó del servidor hace menos de 2 minutos: se anota con ella, sin volver a pedirla', len(lib.of('get_food_v1')) == n and not lib.of('lookup_food_v1'))
        check('lo anotado: en Cena, con nombre y marca, 150 g, sus valores por 100 (null sin dato), de dónde sale y la huella de la ficha',
              it.get('n') == 'Atún claro en aceite de oliva (Calvo)' and it.get('g') == 150 and it.get('b') == [245, 0, 24, 17, None, 1] and it.get('src') == 'off'
              and it.get('c') == TUNA and it.get('q') == 'pass' and it.get('ns') == 'b' and it.get('rv') == '7f75c003' and re.fullmatch(r'[0-9a-f]{8}', it.get('fp') or '') and 'u' not in it and 'sc' not in it
              and it.get('mi', {}).get('iron_mg') == 1.2, str(it))
        check('dice a qué comida ha ido y vuelve a los resultados', ev("document.getElementById('tt').textContent").startswith('Añadido a Cena: Atún claro') and 'coincidencias' in res())
        typ('')
        conf = ev("S.foodLib.c[%s]" % json.dumps(TUNA))
        check('se guarda la confirmación de ese código (unidad, etiqueta comprobada, versión y huella de los datos) y sale en «Elegidos hace poco»',
              conf and conf['u'] == 'g' and conf['ok'] == 1 and conf['rv'] == '7f75c003' and conf['fp'] == it.get('fp') and ev("S.foodLib.h[0].c") == TUNA and ev("S.foodLib.h[0].v") == 'g'
              and 'Elegidos hace poco' in ev("document.getElementById('n5body').innerText"), str(conf))
        n = len(lib.of('get_food_v1'))
        ev("document.querySelector('[data-a=n5History]').click()")
        opened(pg)
        t = ev("document.getElementById('n5body').innerText")
        check('al abrirlo otra vez (con get_food_v1, de la caché): la referencia y la comprobación ya están, y lo dice',
              ev("document.querySelector('[data-a=n5Unit][data-v=g]').getAttribute('aria-pressed')") == 'true' and ev("document.querySelector('[data-c=n5Check]').checked")
              and not ev("document.getElementById('n5add').disabled") and 'La última vez confirmaste que los valores de tu etiqueta son por 100 g.' in t and not lib.of('lookup_food_v1'), t[-600:])
        lib.gets[TUNA] = got(food(TUNA, kcal_x10=2600), 2)
        # tres minutos después: la de la caché ya no vale para anotar
        ev("(n=>{Date.now=()=>n()+18e4})(Date.now.bind(Date))")
        n = len(lib.of('get_food_v1'))
        ev("document.getElementById('n5add').click()")
        pg.wait_for_timeout(600)
        t = ev("document.getElementById('n5body').innerText")
        check('con la ficha de hace más de 2 minutos, antes de anotarla otra vez del servidor por el mismo camino (get_food_v1, sin caché)',
              len(lib.of('get_food_v1')) == n + 1 and lib.of('get_food_v1')[-1]['body'] == {'p_code': TUNA} and not lib.of('lookup_food_v1'))
        check('si la ficha ha cambiado en el servidor, no se anota: se enseña la nueva, la confirmación ya no vale y lo dice',
              len((ev("S.meals[%s]" % json.dumps(today)).get('2') or [])) == 1 and 'La ficha ha cambiado en el servidor' in t and '260 kcal' in t
              and 'Los datos de esta ficha han cambiado desde tu última confirmación' in t and ev("document.getElementById('n5add').disabled")
              and ev("[...document.querySelectorAll('[data-a=n5Unit]')].every(b=>b.getAttribute('aria-pressed')=='false')"), t[-700:])
        ev("document.querySelector('[data-a=n5Back]').click()")
        pg.wait_for_timeout(200)
        typ('atun')
        searched(pg)
        ev("[...document.querySelectorAll('#n5res .n5-row')].find(r=>r.innerText.includes('Hacendado')).click()")
        opened(pg)
        t = ev("document.getElementById('n5body').innerText")
        ev("document.querySelector('[data-a=n5Unit][data-v=g]').click()")
        dis = ev("document.getElementById('n5add').disabled")
        t2 = ev("document.getElementById('n5body').innerText")
        ev("document.querySelector('[data-c=n5Check]').click()")
        check('review: el aviso, sin indicio de referencia (la fuente no la dice), y hay que marcar que se ha comprobado la etiqueta',
              dis and 'Revisar con la etiqueta' in t and 'Esta ficha tiene alguna alerta' in t and 'La Librería no sabe si estos valores son por 100 g o por 100 ml.' in t
              and 'Indicios de referencia' not in t and 'Marca que has comprobado' in t2 and not ev("document.getElementById('n5add').disabled"), t[:500])
        ev("document.getElementById('n5add').click()")
        pg.wait_for_timeout(600)
        typ('')
        ev("document.querySelector('[data-a=n5History]').click()")
        opened(pg)
        check('review, al volver a abrirlo: recuerda la unidad, pero la comprobación de la etiqueta se pide otra vez',
              ev("document.querySelector('[data-a=n5Unit][data-v=g]').getAttribute('aria-pressed')") == 'true' and not ev("document.querySelector('[data-c=n5Check]').checked")
              and ev("document.getElementById('n5add').disabled"))
        ev("document.querySelector('[data-a=n5Back]').click()")
        pg.wait_for_timeout(200)
        ev("(m=>{m.value='2';m.dispatchEvent(new Event('change',{bubbles:true}))})(document.getElementById('n5meal'))")
        typ('atun')
        searched(pg)
        ev("[...document.querySelectorAll('#n5res .n5-row')].find(r=>r.innerText.includes('Leche')).click()")
        opened(pg)
        t = ev("document.getElementById('n5body').innerText")
        ev("document.querySelector('[data-a=n5Unit][data-v=ml]').click()")
        ev("document.querySelector('[data-c=n5Check]').click()")
        ev("const q=document.getElementById('n5qty');q.value='250';q.dispatchEvent(new Event('input',{bubbles:true}))")
        t2 = ev("document.getElementById('n5body').innerText")
        check('el indicio de 100 ml, sin elegirla; por 100 ml: la cantidad en ml y, si falta un valor (las grasas), lo avisa',
              'Indicios de referencia en ml; comprueba la etiqueta.' in t and 'Huevos y lácteos' in t and 'Cantidad (ml)' in t2 and 'Faltan datos de este producto' in t2
              and 'Grasas —' in ev("document.getElementById('n5pv').innerText"), t2[:600])
        ev("document.getElementById('n5add').click()")
        pg.wait_for_timeout(600)
        milk = ev("S.meals[%s]['2'].slice(-1)[0]" % json.dumps(today))
        check('lo anotado en ml lleva u: ml y null en las grasas', milk['u'] == 'ml' and milk['g'] == 250 and milk['b'][3] is None and milk['b'][0] == 46, str(milk))
        ev("(s=>{s.splice(s.findIndex(x=>x.n=='Atún al natural (Hacendado)'),1)})(S.meals[%s]['2'])" % json.dumps(today))

        print('El escáner, hold, un código que no está y un alias')
        ev("A.closeSheet()")
        ev("document.getElementById('n5fab').click()")
        ev("document.querySelector('[data-a=n5FabScan]').click()")
        pg.wait_for_timeout(800)
        t = ev("document.getElementById('n5body').innerText")
        check('Escanear: la cámara (aquí no la hay: lo dice) y el código escrito', ev("!!document.querySelector('#n5body #f2v')") and 'Escanear código' in ev("document.querySelector('.n5-head').innerText")
              and 'Abriendo la cámara' not in ev("document.getElementById('f2sm').textContent") and ev("!!document.getElementById('f2ean')"), t)
        ev("document.getElementById('f2ean').value='12345';A.n5ScanTyped()")
        check('un código que no vale: lo dice', ev("document.getElementById('f2sm').textContent") == 'El código debe tener 8, 12, 13 o 14 cifras.')
        n = len(lib.of('get_food_v1'))
        ev("document.getElementById('f2ean').value='2820';A.n5ScanTyped()")
        ev("document.getElementById('f2ean').value='00000000002820';A.n5ScanTyped()")
        pg.wait_for_timeout(500)
        t = ev("document.getElementById('n5body').innerText")
        check('hold (lookup_food_v1, el del escáner, no get_food_v1): no se puede anotar; dice por qué puede ser y ofrece crearlo a mano', 'No se puede anotar desde la Librería' in t and not ev("!!document.getElementById('n5add')")
              and 'está bloqueada: sus datos tienen problemas o el producto no es un alimento.' in t and 'Si es un alimento y tienes el envase' in t
              and ev("!!document.querySelector('[data-a=n5Manual]')") and lib.of('lookup_food_v1')[-1]['body'] == {'p_code': '00000000002820'} and len(lib.of('get_food_v1')) == n, t)
        ev("document.querySelector('[data-a=n5Back]').click()")
        pg.wait_for_timeout(400)
        check('«Escanear otro» vuelve al escáner', ev("!!document.querySelector('#n5body #f2v')"))
        ev("document.getElementById('f2ean').value='8410000000000';A.n5ScanTyped()")
        pg.wait_for_timeout(500)
        ev("document.querySelector('[data-a=n5Manual]').click()")
        check('un código que no está: lo dice y «Crear a mano» lleva a Nuevo', ev("document.querySelector('[data-a=n5Tab][data-v=new]').getAttribute('aria-selected')") == 'true')
        ev("A.closeSheet()")
        ev("document.getElementById('n5fab').click()")
        ev("document.querySelector('[data-a=n5FabScan]').click()")
        pg.wait_for_timeout(300)
        ev("document.getElementById('f2ean').value=%s;A.n5ScanTyped()" % json.dumps(ALIAS))
        pg.wait_for_timeout(500)
        t = ev("document.getElementById('n5body').innerText")
        check('un alias: el código leído y su ficha (el canónico), con el indicio del código leído (ninguno), no el del canónico',
              'Código leído 00000000050968 · ficha 02350965003997' in t and 'Indicios de referencia' not in t and 'La Librería no sabe si estos valores' in t, t[:600])
        ev("document.querySelector('[data-a=n5Unit][data-v=g]').click()")
        ev("document.querySelector('[data-c=n5Check]').click()")
        ev("document.getElementById('n5add').click()")
        pg.wait_for_timeout(600)
        check('la referencia se guarda para el código leído, no para el canónico', ev("!!S.foodLib.c[%s]&&!S.foodLib.c[%s]&&S.foodLib.h[0].v=='s'" % (json.dumps(ALIAS), json.dumps(CANON))))
        # el tope de 300 confirmaciones: fuera la más antigua por su fecha, aunque las claves de 8 cifras sin ceros delante
        # (numéricas para JavaScript) vayan primero en el objeto
        ev("(d=>{d.c={};for(let i=0;i<299;i++)d.c[String(10000000+i)]={u:'g',ok:1,rv:'7f75c003',fp:'x',at:1e12+i};d.c['00000000000001']={u:'g',ok:1,rv:'7f75c003',fp:'x',at:1}})(S.foodLib)")
        ev("document.getElementById('f2ean').value=%s;A.n5ScanTyped()" % json.dumps(ALIAS))
        opened(pg)
        ev("document.querySelector('[data-a=n5Unit][data-v=g]').click()")
        ev("document.querySelector('[data-c=n5Check]').click()")
        ev("document.getElementById('n5add').click()")
        pg.wait_for_timeout(600)
        check('300 confirmaciones como mucho: sale la más antigua (por su fecha), no la primera clave',
              ev("Object.keys(S.foodLib.c).length") == 300 and not ev("'00000000000001' in S.foodLib.c") and ev("'10000000' in S.foodLib.c") and ev("%s in S.foodLib.c" % json.dumps(ALIAS)),
              str(ev("Object.keys(S.foodLib.c).length")))
        # (lo anotado otra vez para esta comprobación sale de la comida: lo que sigue cuenta lo de antes)
        ev("(m=>{for(const k in m){const l=m[k];if(Array.isArray(l)&&l.filter(x=>x.c==%s).length>1){l.pop();return}}})(S.meals[%s])" % (json.dumps(CANON), json.dumps(today)))
        ev("document.getElementById('f2ean').value=%s;A.n5ScanTyped()" % json.dumps(CANON))
        pg.wait_for_timeout(500)
        check('y el canónico no la hereda: hay que confirmarla otra vez', ev("[...document.querySelectorAll('[data-a=n5Unit]')].every(b=>b.getAttribute('aria-pressed')=='false')")
              and ev("document.getElementById('n5add').disabled") and 'La última vez confirmaste' not in ev("document.getElementById('n5body').innerText"))
        ev("A.closeSheet()")

        print('En la pestaña')
        ev("R()")
        pg.wait_for_timeout(300)
        rowt = ev("[...document.querySelectorAll('#app .item')].map(r=>r.innerText.replace(/\\s+/g,' ')).join(' | ')")
        check('lo anotado en ml: con «ml» y nombre «Mililitros de…»; sin dato, «—»', ev("!!document.querySelector('#app .n5-qty input[aria-label^=\"Mililitros de Leche\"]')") and 'G —' in rowt, rowt)
        check('bajo el resumen: totales incompletos (un alimento sin todos sus datos)', 'Totales incompletos: a un alimento anotado le faltan datos' in ev("document.getElementById('app').innerText"))

        print('Platos guardados')
        ev("document.getElementById('n5fab').click()")
        ev("document.querySelector('[data-a=n5FabSave]').click()")
        pg.wait_for_timeout(300)
        t = ev("document.getElementById('n5body').innerText")
        check('con un nombre que no tiene ningún plato, no avisa de que se sustituirá', not ev("document.getElementById('n5taken').offsetParent"))
        check('Guardar plato: la comida con alimentos (la de lo último añadido), lo que lleva y su nombre', ev("document.getElementById('n5savemeal').value") == '2'
              and 'Atún claro en aceite de oliva (Calvo) · 150 g' in t and 'Leche semidesnatada (Pascual) · 250 ml' in t and ev("document.getElementById('pn').value") == 'Cena', t[:500])
        ev("document.getElementById('n5savemeal').value='0';document.getElementById('n5savemeal').dispatchEvent(new Event('change',{bubbles:true}))")
        check('una comida vacía no se guarda', ev("document.querySelector('[data-a=n5Save]').disabled") and 'Esta comida no tiene alimentos' in ev("document.getElementById('n5body').innerText"))
        ev("document.getElementById('n5savemeal').value='2';document.getElementById('n5savemeal').dispatchEvent(new Event('change',{bubbles:true}))")
        ev("const n=document.getElementById('pn');n.value='Cena ligera';n.dispatchEvent(new Event('input',{bubbles:true}))")
        ev("document.querySelector('[data-a=n5Save]').click()")
        pg.wait_for_timeout(300)
        d = ev("S.savedDishes.slice(-1)[0]")
        check('se guarda con lo de siempre (una copia con sus valores, también los de la Librería) y se ve en «Platos guardados»',
              d['n'] == 'Cena ligera' and len(d['it']) == 3 and [x.get('u') for x in d['it'] if x['n'].startswith('Leche')] == ['ml'] and ev("document.querySelector('[data-a=n5Tab][data-v=dishes]').getAttribute('aria-selected')") == 'true'
              and 'Cena ligera' in ev("document.getElementById('n5body').innerText") and ev("document.getElementById('tt').textContent") == 'Plato «Cena ligera» guardado', str(d)[:300])
        card = ev("document.querySelector('.n5-plate').innerText")
        check('su tarjeta: kcal y cuántos alimentos, cuáles, sus macros, el aviso de datos que faltan y «Añadir»', '3 alimentos' in card and 'Leche semidesnatada (Pascual) · 250 ml' in card
              and 'A algún alimento le faltan datos' in card and 'Añadir plato a' in card, card)
        ev("document.getElementById('n5meal').value='0';document.getElementById('n5meal').dispatchEvent(new Event('change',{bubbles:true}))")
        g0, b0 = len(lib.of('get_food_v1')), len(lib.of('lookup_foods_v1'))
        ev("document.querySelector('[data-a=n5DishAdd]').click()")
        until(pg, "!document.querySelector('#sh .n5-sheet')", 5000)
        pg.wait_for_timeout(200)
        m0 = ev("S.meals[%s]['0']" % json.dumps(today))
        bt = lib.of('lookup_foods_v1')[b0:]
        check('antes de copiar el plato, lo que lleva de la Librería se comprueba en una sola llamada (lookup_foods_v1 sin caché, con todos sus códigos)',
              len(bt) == 1 and sorted(bt[0]['body']['p_codes']) == sorted({x['c'] for x in d['it'] if x.get('src') == 'off'}) and len(lib.of('get_food_v1')) == g0, str(bt))
        check('«Añadir plato»: una copia en la comida elegida (Desayuno), la hoja se cierra y lo dice', len(m0) == 3 and [x.get('u') for x in m0 if x['n'].startswith('Leche')] == ['ml'] and not ev("!!document.querySelector('#sh .n5-sheet')")
              and ev("document.getElementById('tt').textContent") == 'Plato «Cena ligera» añadido a Desayuno', str(m0)[:300])
        ev("A.n5FabAdd()")
        ev("document.querySelector('[data-a=n5Tab][data-v=dishes]').click()")
        ev("document.querySelector('[data-a=n5DishDeleteAsk]').click()")
        pg.wait_for_timeout(200)
        check('borrar un plato pregunta', '¿Borrar este plato?' in ev("document.getElementById('dg').innerText"))
        ev("document.querySelector('#dg [data-v=n5DishDelete]').click()")
        pg.wait_for_timeout(200)
        gone = not ev("S.savedDishes.some(d=>d.n=='Cena ligera')") and 'Todavía no tienes platos guardados' in ev("document.getElementById('n5body').innerText")
        ev("document.querySelector('[data-a=toastUndo]').click()")
        pg.wait_for_timeout(200)
        check('lo borra y se puede deshacer', gone and ev("S.savedDishes.some(d=>d.n=='Cena ligera')") and 'Cena ligera' in ev("document.getElementById('n5body').innerText"))
        ev("A.closeSheet()")

        print('Lo bloqueado en la Librería no vuelve por otro camino')
        toast = lambda: ev("document.getElementById('tt').textContent")
        blocked = 'No se ha copiado nada: Pienso de prueba ya no se puede anotar desde la Librería (está bloqueado).'
        pienso = {'n': 'Pienso de prueba', 'g': 100, 'b': [350, 40, 25, 12, 3, 1], 'src': 'off', 'c': HOLD, 'q': 'pass', 'rv': '7f75c003', 'fp': 'x', 'at': 1}
        atun = {'n': 'Atún claro en aceite de oliva (Calvo)', 'g': 80, 'b': [200, 0, 25, 11, 0, 1], 'src': 'off', 'c': TUNA, 'q': 'pass', 'rv': '7f75c003', 'fp': 'x', 'at': 1}
        yday = ev("(d=>{d.setDate(d.getDate()-1);return new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)})(new Date())")
        # crear a mano desde una ficha en hold: el formulario vacío (no copia el nombre, los valores ni el código)
        ev("A.n5FabScan()")
        pg.wait_for_timeout(300)
        ev("document.getElementById('f2ean').value=%s;A.n5ScanTyped()" % json.dumps(HOLD))
        opened(pg)
        ev("document.querySelector('[data-a=n5Manual]').click()")
        pg.wait_for_timeout(200)
        check('crear a mano desde una ficha en hold: Nuevo, con el formulario vacío (no copia nada de la ficha)',
              ev("document.querySelector('[data-a=n5Tab][data-v=new]').getAttribute('aria-selected')") == 'true'
              and ev("[...document.querySelectorAll('#n5body #n0, #n5body input[id^=n_]')].every(e=>e.value==='')"))
        ev("A.closeSheet()")
        # un producto que pasa a hold con su ficha abierta y su unidad confirmada: al anotar (más de 2 minutos después de abrirla) se
        # pide otra vez y ya no se anota
        ev("A.n5FabAdd()")
        ev("document.querySelector('[data-a=n5Tab][data-v=lib]').click()")
        pg.wait_for_timeout(200)
        typ('atun')
        searched(pg)
        ev("[...document.querySelectorAll('#n5res .n5-row')].find(r=>r.innerText.includes('Atún claro')).click()")
        opened(pg)
        if ev("document.querySelector('[data-a=n5Unit][data-v=g]').getAttribute('aria-pressed')") != 'true':
            ev("document.querySelector('[data-a=n5Unit][data-v=g]').click()")
        if not ev("document.querySelector('[data-c=n5Check]').checked"):
            ev("document.querySelector('[data-c=n5Check]').click()")
        pg.wait_for_timeout(150)
        was = lib.gets[TUNA]
        lib.gets[TUNA] = {'status': 'hold', 'canonical_code': TUNA, 'auto_registration_allowed': False}
        before = json.dumps(ev("S.meals[%s]" % json.dumps(today)), sort_keys=True)
        can = ev("(b=>!!b&&!b.disabled)(document.getElementById('n5add'))")
        ev("(n=>{Date.now=()=>n()+18e4})(Date.now.bind(Date))")
        ev("document.getElementById('n5add').click()")
        until(pg, "document.getElementById('n5body').innerText.includes('No se puede anotar desde la Librería')", 5000)
        t = ev("document.getElementById('n5body').innerText")
        check('un producto que pasa a hold con su ficha abierta y su unidad confirmada: al anotarlo pasados 2 minutos se pide otra vez, no se anota y dice que está bloqueado',
              can and 'No se puede anotar desde la Librería' in t and 'bloqueada' in t and json.dumps(ev("S.meals[%s]" % json.dumps(today)), sort_keys=True) == before, t[:300])
        lib.gets[TUNA] = was
        ev("A.closeSheet()")
        # un plato con un producto que ahora está en hold: no se copia nada y se dice cuál
        ev("S.savedDishes.push({n:'Plato con pienso',it:[%s,%s]})" % (json.dumps(pienso), json.dumps(atun)))
        before = json.dumps(ev("S.meals[%s]" % json.dumps(today)), sort_keys=True)
        ev("A.n5FabAdd()")
        ev("document.querySelector('[data-a=n5Tab][data-v=dishes]').click()")
        pg.wait_for_timeout(200)
        b0 = len(lib.of('lookup_foods_v1'))
        ev("[...document.querySelectorAll('.n5-plate')].find(p=>p.innerText.includes('Plato con pienso')).querySelector('[data-a=n5DishAdd]').click()")
        until(pg, "document.getElementById('tt').textContent.startsWith('No se ha copiado')", 5000)
        check('un plato con un producto en hold: no se añade nada, la hoja sigue abierta y dice cuál',
              toast() == blocked and json.dumps(ev("S.meals[%s]" % json.dumps(today)), sort_keys=True) == before and ev("!!document.querySelector('#sh .n5-sheet')")
              and any(HOLD in c['body']['p_codes'] for c in lib.of('lookup_foods_v1')[b0:]), toast())
        ev("A.closeSheet()")
        ev("S.savedDishes.pop()")
        # la comida de ayer: con el pienso no se copia; con el atún (pass), sí
        ev("S.meals[%s]={'0':[%s]}" % (json.dumps(yday), json.dumps(pienso)))
        ev("A.n5FabAdd()")
        ev("document.getElementById('n5meal').value='0';document.getElementById('n5meal').dispatchEvent(new Event('change',{bubbles:true}))")
        n0 = len(ev("S.meals[%s]['0']" % json.dumps(today)))
        ev("document.querySelector('[data-a=copyYesterday]').click()")
        until(pg, "document.getElementById('tt').textContent.startsWith('No se ha copiado')", 5000)
        check('«Repetir comida de ayer» con un producto en hold: no se copia y lo dice', toast() == blocked and len(ev("S.meals[%s]['0']" % json.dumps(today))) == n0, toast())
        ev("S.meals[%s]['0']=[%s]" % (json.dumps(yday), json.dumps(atun)))
        ev("document.querySelector('[data-a=copyYesterday]').click()")
        until(pg, "!document.querySelector('#sh .n5-sheet')", 5000)
        check('con todo en pass: se copia como siempre (y la hoja se cierra)', len(ev("S.meals[%s]['0']" % json.dumps(today))) == n0 + 1 and toast() == 'Comida de ayer añadida', toast())
        # sin poder comprobarlo (decisión 7, 04-12-2026): se copia igual, se apunta y se comprueba después
        pend = lambda: ev("(S.foodLib&&S.foodLib.p||[]).map(e=>({d:e.d,c:e.c,f:e.f||null}))")
        has_hold = lambda: ev("Object.values(S.meals[%s]||{}).flat().some(x=>x&&x.c==%s)" % (json.dumps(today), json.dumps(HOLD)))
        reopen = lambda: ev("A.n5FabAdd();document.getElementById('n5meal').value='0';document.getElementById('n5meal').dispatchEvent(new Event('change',{bubbles:true}))")
        reopen()
        lib.mode = 'off'
        b0 = len(lib.of('lookup_foods_v1'))
        ev("document.querySelector('[data-a=copyYesterday]').click()")
        until(pg, "document.getElementById('tt').textContent.startsWith('Copiado sin comprobar')", 5000)
        check('si la Librería no contesta: se copia igual, lo dice y lo apunta para comprobarlo después (con la cuenta: S.foodLib.p)',
              toast() == 'Copiado sin comprobar: la Librería no ha contestado. Se comprobará más tarde.' and len(ev("S.meals[%s]['0']" % json.dumps(today))) == n0 + 2
              and pend() == [{'d': today, 'c': [TUNA], 'f': None}], toast() + ' ' + str(pend()))
        check('y Nutrición lo dice en ese día', until(pg, "!!document.getElementById('n5pend')", 3000)
              and ev("document.getElementById('n5pend').textContent.trim()") == 'Lo copiado sin comprobar se comprobará en la Librería en cuanto se pueda.')
        lib.mode = 'ok'
        ev("window.dispatchEvent(new Event('online'))")
        check('al volver la conexión se comprueba (lookup_foods_v1): todo bien, se olvida y el aviso se va',
              until(pg, "!(S.foodLib&&S.foodLib.p)&&!document.getElementById('n5pend')", 6000) and any(TUNA in c['body']['p_codes'] for c in lib.of('lookup_foods_v1')[b0:]), str(pend()))
        # sin conexión de verdad: no se pregunta a la Librería; al volver, el pienso resulta bloqueado
        ev("S.meals[%s]['0']=[%s]" % (json.dumps(yday), json.dumps(pienso)))
        reopen()
        g0, b0 = len(lib.of('get_food_v1')), len(lib.of('lookup_foods_v1'))
        pg.context.set_offline(True)
        ev("document.querySelector('[data-a=copyYesterday]').click()")
        until(pg, "document.getElementById('tt').textContent.startsWith('Copiado sin conexión')", 5000)
        check('sin conexión: se copia sin preguntar a la Librería y lo dice', toast() == 'Copiado sin conexión: se comprobará en la Librería cuando vuelva.'
              and has_hold() and len(lib.of('get_food_v1')) == g0 and len(lib.of('lookup_foods_v1')) == b0 and pend() == [{'d': today, 'c': [HOLD], 'f': None}], toast())
        pg.context.set_offline(False)
        ok = until(pg, "!!document.getElementById('n5pendwarn')", 8000)
        w = ev("(e=>e?e.innerText.replace(/\\s+/g,' ').trim():'')(document.getElementById('n5pendwarn'))")
        check('al volver la conexión: está bloqueado, lo dice y Nutrición lo avisa en ese día con «Quitar de este día» y «Dejarlo»',
              ok and w == 'Pienso de prueba: lo copiaste sin comprobar y en la Librería está bloqueado (sus datos tienen problemas o no es un alimento). Quitar de este día Dejarlo'
              and toast() == 'Lo que copiaste sin comprobar lleva algo bloqueado en la Librería: míralo en Nutrición.' and pend() == [{'d': today, 'c': [HOLD], 'f': [HOLD]}], w + ' | ' + toast())
        ev("document.querySelector('#n5pendwarn [data-a=n5PendRemove]').click()")
        pg.wait_for_timeout(200)
        check('«Quitar de este día»: lo quita de ese día y el aviso se va', not has_hold() and toast().startswith('Quitado: Pienso de prueba') and pend() == []
              and not ev("!!document.getElementById('n5pendwarn')"), toast())
        ev("document.querySelector('#tt .toast-undo').click()")
        pg.wait_for_timeout(200)
        check('y se puede deshacer', has_hold())
        ev("S.foodLib.p=[{at:Date.now(),d:%s,c:[%s],n:{%s:'Pienso de prueba'},f:[%s]}];R()" % (json.dumps(today), json.dumps(HOLD), json.dumps(HOLD), json.dumps(HOLD)))
        until(pg, "!!document.getElementById('n5pendwarn')", 3000)
        ev("document.querySelector('#n5pendwarn [data-a=n5PendKeep]').click()")
        pg.wait_for_timeout(200)
        check('«Dejarlo»: el aviso se va y lo anotado se queda', not ev("!!document.getElementById('n5pendwarn')") and has_hold() and pend() == [])
        ev("delete S.meals[%s]" % json.dumps(yday))
        # «Aplicar plantilla» con el pienso: no se aplica; sin él, sí
        saved = ev("JSON.stringify(S.meals[%s])" % json.dumps(today))
        ev("S.meals[%s]={};S.mealTemplates={t:{'0':[%s]},r:{'0':[%s]}}" % (json.dumps(today), json.dumps(pienso), json.dumps(pienso)))
        ev("A.templateApply()")
        until(pg, "document.getElementById('tt').textContent.startsWith('No se ha copiado')", 5000)
        check('«Aplicar plantilla» con un producto en hold: no se aplica y lo dice', toast() == blocked and ev("Object.keys(S.meals[%s]).length" % json.dumps(today)) == 0, toast())
        ev("S.mealTemplates={t:{'0':[%s]},r:{'0':[%s]}}" % (json.dumps(atun), json.dumps(atun)))
        ev("A.templateApply()")
        until(pg, "document.getElementById('tt').textContent.startsWith('Plantilla aplicada')", 5000)
        check('y sin él, se aplica como siempre', (ev("S.meals[%s]['0']" % json.dumps(today)) or [{}])[0].get('c') == TUNA, toast())
        ev("S.meals[%s]=JSON.parse(%s);S.mealTemplates={}" % (json.dumps(today), json.dumps(saved)))
        # lo de «Mis alimentos» con código de barras (el buscador de antes lo guarda ahí): si está en hold, no se añade; si está en
        # la Librería, se abre su ficha; si no está, se añade con su texto sin datos de contacto (y lo guardado no se toca)
        ev("S.myFoods.push({n:'Croquettes chat (prueba)',b:[350,30,30,12,2,1],ean:%s},{n:'Atún guardado (prueba)',b:[200,0,25,11,0,1],ean:%s},"
           "{n:'Galletas info@ejemplo-prueba.es (prueba)',b:[450,70,6,16,3,1],ean:'0000123400001'})" % (json.dumps(HOLD), json.dumps(TUNA)))
        n1 = len(ev("S.meals[%s]['1']" % json.dumps(today)))
        for nm, ok in (('Croquettes chat (prueba)', False), ('Atún guardado (prueba)', 'lib'), ('Galletas info@ejemplo-prueba.es (prueba)', True)):
            ev("A.n5FabAdd()")
            ev("document.getElementById('n5meal').value='1';document.getElementById('n5meal').dispatchEvent(new Event('change',{bubbles:true}))")
            ev("const i=document.querySelector('#n5body input[data-u=foodSearch]');i.value=%s;i.dispatchEvent(new Event('input',{bubbles:true}))" % json.dumps(nm))
            pg.wait_for_timeout(200)
            ev("(e=>(e.closest('[data-a]')||e.querySelector('[data-a=pickFood]')).click())(document.querySelector('#rs .item'))")
            pg.wait_for_timeout(200)
            l0 = len(lib.of('lookup_food_v1'))
            # (sin el aviso del anterior, que se parece al que se espera)
            ev("document.getElementById('tt').textContent='';document.querySelector('[data-a=n5AddFood]').click()")
            until(pg, "!document.querySelector('#sh .n5-sheet')||/^(No se puede|Este producto)/.test(document.getElementById('tt').textContent)", 5000)
            pg.wait_for_timeout(100)
            asked = [c['body'] for c in lib.of('lookup_food_v1')[l0:]]
            if ok == 'lib':
                opened(pg)
                t = ev("document.getElementById('n5body').innerText")
                check('uno de «Mis alimentos» con código que está en la Librería: no se añade desde la lista, se abre su ficha (su nombre, su referencia)',
                      toast() == 'Este producto está en la Librería: anótalo desde su ficha.' and asked == [{'p_code': TUNA}] and 'Atún claro en aceite de oliva' in t
                      and 'Atún guardado' not in t and len(ev("S.meals[%s]['1']" % json.dumps(today))) == n1, str(asked) + toast() + t[:200])
                ev("A.closeSheet()")
            elif ok:
                m1 = ev("S.meals[%s]['1']" % json.dumps(today))
                check('uno de «Mis alimentos» con código que no está en la Librería: se añade sin el dato de contacto, y lo guardado sigue igual',
                      len(m1) == n1 + 1 and m1[-1]['n'] == 'Galletas (prueba)' and asked == [{'p_code': '0000123400001'}]
                      and ev("S.myFoods.some(f=>f.n=='Galletas info@ejemplo-prueba.es (prueba)')") and toast().endswith(': Galletas (prueba)'), str(asked) + str(m1[-1:]) + toast())
            else:
                check('uno de «Mis alimentos» con código en hold: no se añade y lo dice (sin su nombre)',
                      toast() == 'No se puede añadir: en la Librería este producto está bloqueado (sus datos tienen problemas o no es un alimento).'
                      and len(ev("S.meals[%s]['1']" % json.dumps(today))) == n1 and asked == [{'p_code': HOLD}], str(asked) + toast())
                ev("A.closeSheet()")
        ev("S.myFoods=S.myFoods.filter(f=>!/\\(prueba\\)$/.test(f.n))")

        print('UPC-E')
        ev("A.n5FabScan()")
        pg.wait_for_timeout(300)
        l0 = len(lib.of('lookup_food_v1'))
        ev("document.getElementById('f2ean').value='03811009';A.n5ScanTyped()")
        opened(pg)
        t = ev("document.getElementById('n5body').innerText")
        check('8 cifras escritas que no están: se prueba su UPC-A (si es un UPC-E válido) y se abre esa ficha',
              [c['body'] for c in lib.of('lookup_food_v1')[l0:]] == [{'p_code': '03811009'}, {'p_code': '038000001109'}] and 'Corn Flakes' in t, str(lib.of('lookup_food_v1')[l0:]) + t[:200])
        ev("A.closeSheet()")
        if ev(CAMERA):
            # la cámara de prueba: un lienzo que cambia y un lector que dice «UPC-E 04149002» (como BarcodeDetector en Android)
            ev("""(()=>{const c=document.createElement('canvas');c.width=320;c.height=240;const g=c.getContext('2d');let k=0;
              setInterval(()=>{g.fillStyle=k++%2?'#888':'#999';g.fillRect(0,0,320,240)},80);
              navigator.mediaDevices.getUserMedia=async()=>c.captureStream(12);
              window.BarcodeDetector=class{async detect(){return [{rawValue:'04149002',format:'upc_e'}]}}})()""")
            l0 = len(lib.of('lookup_food_v1'))
            ev("A.n5FabScan()")
            until(pg, "/Ring-O-Noodle|EAN-8/.test((document.getElementById('n5body')||{}).innerText||'')", 8000)
            t = ev("document.getElementById('n5body').innerText")
            check('la cámara lee un UPC-E: se busca primero su UPC-A (no el EAN-8 con las mismas cifras, que es otro producto)',
                  'Ring-O-Noodle' in t and 'EAN-8' not in t and [c['body'] for c in lib.of('lookup_food_v1')[l0:]][:1] == [{'p_code': '041000004902'}], str(lib.of('lookup_food_v1')[l0:]) + t[:200])
            ev("A.closeSheet()")
        else:
            print('  (este motor no reproduce un lienzo como si fuera la cámara: la lectura de un UPC-E por la cámara se prueba en Chromium y en Firefox)')
        check('sin errores de página ni de la CSP', not errs and not ev("window.__csp||0"), str(errs[:5]) + str(ev("window.__csp||0")))
        pg.context.close()

        print('Demasiadas consultas en curso a la vez (el 429 con el detalle «concurrent»)')
        # en una página nueva: el límite propio de la app (45 consultas por minuto) va por página, y la de arriba ya ha hecho las suyas
        lib = Library()
        pg = page(b, path, lib, errs)
        ev = pg.evaluate
        ev("S.tab=1;R()")
        pg.wait_for_timeout(300)
        ev("document.getElementById('n5fab').click()")
        pg.wait_for_timeout(500)
        ev("document.querySelector('[data-a=n5FabAdd]').click()")
        pg.wait_for_timeout(300)
        ev("document.querySelector('[data-a=n5Tab][data-v=lib]').click()")
        pg.wait_for_timeout(300)
        lib.crowd = 1
        typ('bonito')
        searched(pg)
        check('no es el límite del minuto: la consulta se repite sola y salen los resultados', len(lib.calls) == 2 and 'coincidencias' in res() and 'Espera' not in res(), str(len(lib.calls)) + ' ' + res())
        lib.crowd = 3
        typ('caballa')
        searched(pg)
        t = res()
        check('si sigue igual tras repetirla dos veces: lo dice, con una espera de 2 s y no hasta el minuto siguiente',
              len(lib.calls) == 5 and re.search(r'Espera [12] s', t) and 'Reintentar' in t, str(len(lib.calls)) + ' ' + t)
        pg.wait_for_timeout(2200)
        ev("document.querySelector('[data-a=n5Retry]').click()")
        searched(pg)
        check('y pasados esos 2 s, «Reintentar» busca', len(lib.calls) == 6 and 'coincidencias' in res(), str(len(lib.calls)) + ' ' + res())
        pg.context.close()

        print('El despertar de la Librería (una búsqueda mínima al enseñarla, tras 5 minutos sin consultas)')
        # en dos páginas nuevas: la primera vez que se enseña la Librería en una página no ha habido ninguna consulta
        opener = lambda: [ev("S.tab=1;R()"), pg.wait_for_timeout(300), ev("document.getElementById('n5fab').click()"), pg.wait_for_timeout(500),
                          ev("document.querySelector('[data-a=n5FabAdd]').click()"), pg.wait_for_timeout(300)]
        lib = Library()
        lib.hold_warm = True
        pg = page(b, path, lib, errs)
        ev = pg.evaluate
        opener()
        check('con la hoja en Alimentos, no sale nada', not lib.warm and not lib.calls, str(lib.warm))
        ev("document.querySelector('[data-a=n5Tab][data-v=lib]').click()")
        ok = any(pg.wait_for_timeout(100) or lib.warm for _ in range(30))
        w = lib.warm[0] if lib.warm else {}
        check('al enseñar la Librería sale una búsqueda mínima con la sesión: search_foods_v2, una fila, «zzqx», en todo el catálogo',
              ok and len(lib.warm) == 1 and w['body'] == {'p_query': 'zzqx', 'p_lang': 'es', 'p_limit': 1, 'p_category_id': None}
              and w['h']['authorization'].startswith('Bearer ey') and w['h']['authorization'].endswith('firman5' * 4) and w['h']['content-profile'] == 'stratafit_api' and not lib.calls, str(lib.warm))
        check('y no se nota: la Librería enseña sus categorías, sin «Buscando…»', 'Buscando' not in res() and ev("!!document.querySelector('#n5res [data-a=n5Cat]')"), res()[:200])
        t0 = time.time()
        typ('atún')
        pg.wait_for_timeout(1000)
        check('la primera búsqueda espera al despertar, que sigue en marcha: pasados 400 ms y 0,6 s más, aún no ha salido', not lib.calls, str(lib.calls))
        lib.release()
        searched(pg)
        sent_after = lib.calls[0]['t'] - t0 if lib.calls else 0
        check('al contestar el despertar, sale la búsqueda y llegan sus resultados', len(lib.calls) == 1 and lib.calls[0]['body']['p_query'] == 'atún' and 'coincidencias' in res() and 1.0 <= sent_after < 1.5,
              str(round(sent_after, 2)) + ' ' + res()[:120])
        ev("document.querySelector('[data-a=n5Tab][data-v=foods]').click()")
        pg.wait_for_timeout(200)
        ev("document.querySelector('[data-a=n5Tab][data-v=lib]').click()")
        pg.wait_for_timeout(300)
        ev("A.closeSheet()")
        pg.wait_for_timeout(300)
        opener()
        ev("document.querySelector('[data-a=n5Tab][data-v=lib]').click()")
        pg.wait_for_timeout(400)
        check('volver a la Librería poco después, o cerrar la hoja y abrirla, no despierta otra vez', len(lib.warm) == 1, str(len(lib.warm)))
        check('sin errores de página', not errs, str(errs[:3]))
        pg.context.close()
        lib = Library()
        lib.hold_warm = True
        pg = page(b, path, lib, errs)
        ev = pg.evaluate
        opener()
        ev("document.querySelector('[data-a=n5Tab][data-v=lib]').click()")
        any(pg.wait_for_timeout(100) or lib.warm for _ in range(30))
        t0 = time.time()
        typ('caballa')
        ok = any(pg.wait_for_timeout(100) or lib.calls for _ in range(40))
        waited = lib.calls[0]['t'] - t0 if lib.calls else 0
        searched(pg)
        check('si el despertar no contesta, la búsqueda sale igual: 400 ms y 1,5 s de espera como mucho, y salen sus resultados',
              ok and len(lib.warm) == 1 and 1.7 <= waited < 2.6 and 'coincidencias' in res(), str(round(waited, 2)) + ' ' + res()[:120])
        lib.drop()
        pg.wait_for_timeout(400)
        check('y que el despertar falle no se dice: la búsqueda sigue a la vista, sin errores', 'coincidencias' in res() and 'No se ha podido' not in res() and not errs, res()[:160] + str(errs[:3]))
        pg.context.close()

        print('El cupo del día (el 429 con el detalle «daily», desde el 04-12-2026)')
        lib = Library()
        pg = page(b, path, lib, errs)
        ev = pg.evaluate
        ev("S.tab=1;R()")
        pg.wait_for_timeout(300)
        ev("A.n5FabAdd()")
        ev("document.querySelector('[data-a=n5Tab][data-v=lib]').click()")
        pg.wait_for_timeout(300)
        lib.mode = 'daily'
        typ('salmon')
        searched(pg)
        t = res()
        n = len(lib.calls)
        check('el cupo del día: lo dice, sin «Reintentar»', 'Has llegado al límite de consultas de hoy de la Librería. Mañana vuelve a funcionar' in t and 'Reintentar' not in t, t)
        typ('merluza')
        searched(pg)
        check('y no se vuelve a llamar hasta las 00:00 de Madrid', len(lib.calls) == n and 'límite de consultas de hoy' in res(), str(len(lib.calls) - n))
        ev("A.closeSheet()")
        atun = {'n': 'Atún claro en aceite de oliva (Calvo)', 'g': 80, 'b': [200, 0, 25, 11, 0, 1], 'src': 'off', 'c': TUNA, 'q': 'pass', 'rv': '7f75c003', 'fp': 'x', 'at': 1}
        today = ev("(d=>new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10))(new Date())")
        ev("S.savedDishes.push({n:'Plato de atún',it:[%s]})" % json.dumps(atun))
        ev("A.n5FabAdd()")
        ev("document.querySelector('[data-a=n5Tab][data-v=dishes]').click()")
        pg.wait_for_timeout(200)
        ev("[...document.querySelectorAll('.n5-plate')].find(p=>p.innerText.includes('Plato de atún')).querySelector('[data-a=n5DishAdd]').click()")
        until(pg, "document.getElementById('tt').textContent.startsWith('Copiado sin comprobar')", 5000)
        t = ev("document.getElementById('tt').textContent")
        check('un plato con el cupo del día gastado: se añade igual, lo dice y se comprobará mañana',
              t == 'Copiado sin comprobar: has llegado al límite de consultas de hoy de la Librería. Se comprobará mañana.'
              and ev("Object.values(S.meals[%s]||{}).flat().some(x=>x&&x.c==%s)" % (json.dumps(today), json.dumps(TUNA)))
              and ev("(S.foodLib.p||[]).length") == 1 and len(lib.calls) == n, t)
        check('sin errores', not errs, str(errs[:3]))
        pg.context.close()

        print('Los topes del 05-12-2026: el select no aceptado, el de la conexión, el de todas las cuentas y la cuenta bloqueada')
        lib = Library()
        pg = page(b, path, lib, errs)
        ev = pg.evaluate
        ev("S.tab=1;R()")
        pg.wait_for_timeout(300)
        ev("A.n5FabAdd()")
        ev("document.querySelector('[data-a=n5Tab][data-v=lib]').click()")
        pg.wait_for_timeout(300)
        lib.mode = 'noselect'
        typ('atun')
        searched(pg)
        s = lib.of('search_foods_v2')
        check('si el servidor no acepta el select (400 de PostgREST): se repite una vez sin él y se enseña lo que llega',
              len(s) == 2 and s[0]['sel'] and s[1]['sel'] is None and s[1]['body'] == s[0]['body'] and 'Atún claro en aceite de oliva' in res(), str([(c['sel'], c['body']) for c in s]))
        typ('leche')
        searched(pg)
        s = lib.of('search_foods_v2')
        check('y ya no se manda en esta página', len(s) == 3 and s[2]['sel'] is None and 'Leche semidesnatada' in res(), str([c['sel'] for c in s]))
        lib.mode = 'ip'
        typ('salmon')
        searched(pg)
        t = res()
        n = len(lib.calls)
        check('el tope de la conexión (429 «ip»): lo dice, con lo que hay que esperar, y se puede reintentar', re.search(r'Hay muchas consultas desde esta conexión\. Espera \d+ s', t) and 'Reintentar' in t, t)
        typ('merluza')
        searched(pg)
        check('y no se vuelve a llamar hasta el minuto siguiente', len(lib.calls) == n, str(len(lib.calls) - n))
        check('sin errores', not errs, str(errs[:3]))
        pg.context.close()

        lib = Library()
        pg = page(b, path, lib, errs)
        ev = pg.evaluate
        ev("S.tab=1;R()")
        pg.wait_for_timeout(300)
        ev("A.n5FabAdd()")
        ev("document.querySelector('[data-a=n5Tab][data-v=lib]').click()")
        pg.wait_for_timeout(300)
        lib.mode = 'global'
        typ('salmon')
        searched(pg)
        t = res()
        n = len(lib.calls)
        check('el tope de todas las cuentas (429 «global»): lo dice, sin «Reintentar»', 'La Librería ha llegado hoy a su límite de consultas. Mañana vuelve a funcionar' in t and 'Reintentar' not in t, t)
        typ('merluza')
        searched(pg)
        check('y no se vuelve a llamar hasta las 00:00 de Madrid', len(lib.calls) == n and 'ha llegado hoy a su límite' in res(), str(len(lib.calls) - n))
        ev("A.closeSheet()")
        today = ev("(d=>new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10))(new Date())")
        ev("S.savedDishes.push({n:'Plato de atún',it:[%s]})" % json.dumps(atun))
        ev("A.n5FabAdd()")
        ev("document.querySelector('[data-a=n5Tab][data-v=dishes]').click()")
        pg.wait_for_timeout(200)
        ev("[...document.querySelectorAll('.n5-plate')].find(p=>p.innerText.includes('Plato de atún')).querySelector('[data-a=n5DishAdd]').click()")
        until(pg, "document.getElementById('tt').textContent.startsWith('Copiado sin comprobar')", 5000)
        t = ev("document.getElementById('tt').textContent")
        check('un plato con el tope de todas las cuentas: se añade igual, lo dice y se comprobará mañana',
              t == 'Copiado sin comprobar: la Librería ha llegado hoy a su límite de consultas. Se comprobará mañana.' and ev("(S.foodLib.p||[]).length") == 1 and len(lib.calls) == n, t)
        check('sin errores', not errs, str(errs[:3]))
        pg.context.close()

        lib = Library()
        pg = page(b, path, lib, errs)
        ev = pg.evaluate
        ev("S.tab=1;R()")
        pg.wait_for_timeout(300)
        ev("A.n5FabAdd()")
        ev("document.querySelector('[data-a=n5Tab][data-v=lib]').click()")
        pg.wait_for_timeout(300)
        lib.mode = 'blocked'
        typ('salmon')
        searched(pg)
        t = res()
        n = len(lib.calls)
        check('una cuenta bloqueada (403 «blocked»): lo dice, sin «Reintentar»', 'Esta cuenta no puede usar ahora la Librería' in t and 'Reintentar' not in t, t)
        typ('merluza')
        searched(pg)
        check('y no se insiste: no se vuelve a llamar en un rato', len(lib.calls) == n, str(len(lib.calls) - n))
        check('sin errores', not errs, str(errs[:3]))
        pg.context.close()

        print('El token de la sesión que no se puede renovar (22-12-2026): sin red no es una sesión caducada')
        for how, said in (('red', 'No se ha podido consultar la Librería. Comprueba la conexión.'), ('servidor', 'La Librería tiene un problema ahora mismo. Inténtalo en un momento.'),
                          ('caducada', 'Tu sesión ha caducado: vuelve a entrar para usar la Librería.')):
            lib = Library()
            pg = page(b, path, lib, errs)
            ev = pg.evaluate
            # el token, a punto de caducar: antes de consultar hay que renovarlo, y la red falla (page corta googleapis.com), Firebase
            # contesta un error suyo o la sesión ya no vale
            if how != 'red':
                st, m = (503, 'UNAVAILABLE') if how == 'servidor' else (400, 'TOKEN_EXPIRED')
                reply = {'status': st, 'headers': {'Access-Control-Allow-Origin': '*', 'Content-Type': 'application/json'}, 'body': json.dumps({'error': {'code': st, 'message': m}})}
                pg.context.route(re.compile(r'^https://securetoken\.googleapis\.com/'), lambda r: r.fulfill(**reply))
            ev("(()=>{const a=JSON.parse(localStorage.getItem('ffacct'));a.exp=Date.now()+6e4;localStorage.setItem('ffacct',JSON.stringify(a))})()")
            pg.reload()
            until(pg, 'window.__ffok')
            ev("S.tab=1;R()")
            pg.wait_for_timeout(300)
            ev("A.n5FabAdd()")
            ev("document.querySelector('[data-a=n5Tab][data-v=lib]').click()")
            pg.wait_for_timeout(300)
            typ('salmon')
            searched(pg)
            t = res()
            again = ev("!!document.querySelector('#n5res [data-a=reloginShow]')")
            retry = 'Reintentar' in t
            check('(%s) lo dice como es, con %s, y no llama a la Librería' % (how, '«Volver a entrar»' if how == 'caducada' else '«Reintentar» y sin pedir volver a entrar'),
                  said in t and again == (how == 'caducada') and retry == (how != 'caducada') and not lib.calls, str([t, again, retry, len(lib.calls)]))
            check('(%s) sin errores' % how, not errs, str(errs[:3]))
            pg.context.close()

        print('El proyecto en pausa (540)')
        lib = Library()
        pg = page(b, path, lib, errs)
        ev = pg.evaluate
        ev("S.tab=1;R()")
        pg.wait_for_timeout(300)
        ev("A.n5FabAdd()")
        ev("document.querySelector('[data-a=n5Tab][data-v=lib]').click()")
        pg.wait_for_timeout(300)
        lib.mode = 'paused'
        typ('salmon')
        searched(pg)
        t = res()
        check('dice que la Librería no está disponible, sin «Reintentar»', 'La Librería no está disponible ahora mismo.' in t and 'Reintentar' not in t, t)
        check('sin errores', not errs, str(errs[:3]))
        pg.context.close()

        print('En inglés, a 320 y a 360 px, y a 820 px')
        for width, lang in ((320, 'en'), (360, 'en'), (820, 'es')):
            lib = Library()
            pg = page(b, path, lib, errs, width=width, lang=lang)
            ev = pg.evaluate
            ev("S.tab=1;R()")
            pg.wait_for_timeout(300)
            ev("document.getElementById('n5fab').click()")
            pg.wait_for_timeout(500)
            acts = ev("[...document.querySelectorAll('#dg .n5-fab-act span')].map(s=>s.textContent.trim())")
            acts_text = ev("document.querySelector('#dg').innerText+' '+[...document.querySelectorAll('#dg [aria-label],#n5fab')].map(e=>e.getAttribute('aria-label')).join(' ')")
            inside = ev("[...document.querySelectorAll('#dg .n5-fab-act')].every(a=>{const r=a.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth})")
            ev("document.querySelector('[data-a=n5FabAdd]').click()")
            pg.wait_for_timeout(300)
            tabs = ev("[...document.querySelectorAll('.n5-tabs button')].map(b=>b.textContent.trim())")
            ev("document.querySelector('[data-a=n5Tab][data-v=lib]').click()")
            pg.wait_for_timeout(300)
            names = ev("[...document.querySelectorAll('.n5-cat b')].map(b=>b.textContent.trim())")
            clip = ev("[...document.querySelectorAll('.n5-cat b')].filter(b=>b.scrollWidth>b.clientWidth+1).length")
            over = ev("(s=>s.scrollWidth>s.clientWidth+1)(document.getElementById('n5body'))")
            sheetw = ev("document.querySelector('#sh .n5-sheet').getBoundingClientRect().width")
            if lang == 'en':
                check('en inglés: el menú, las pestañas y las categorías (con los nombres del anexo 9A)', acts == ['Add', 'Save dish', 'Scan'] and tabs == ['Foods', 'Library', 'New', 'Saved dishes']
                      and names[:3] == ['Meat & poultry', 'Fish & seafood', 'Eggs & dairy'] and names[11] == 'Ready meals' and ev("document.getElementById('n5q').placeholder") == 'Search food, brand, or product…',
                      str([acts, tabs, names]))
                # lo que se ve de Nutrición V5 en inglés (el menú, las cuatro pestañas y una tarjeta abierta): nada en español
                seen = acts_text
                for t in ('foods', 'new', 'dishes', 'lib'):
                    ev("document.querySelector('[data-a=n5Tab][data-v=%s]').click()" % t)
                    pg.wait_for_timeout(150)
                    seen += ' ' + ev("document.querySelector('#sh .n5-sheet').innerText") + ' ' + ev("[...document.querySelectorAll('#sh .n5-sheet [aria-label],#sh .n5-sheet [placeholder]')].map(e=>(e.getAttribute('aria-label')||'')+' '+(e.getAttribute('placeholder')||'')).join(' ')")
                ev("document.querySelector('.n5-cat').click()")
                until(pg, "document.querySelectorAll('#n5res .n5-row').length>0", 5000)
                seen += ' ' + ev("document.querySelector('#sh .n5-sheet').innerText")
                check('en inglés, la categoría se pide en inglés', (lib.of('browse_category_v1') or [{}])[-1].get('body') == {'p_category_id': 1, 'p_lang': 'en', 'p_limit': 20}, str(lib.calls[-1:]))
                spanish = [w for w in ['Añadir', 'Librería', 'Alimentos', 'Nuevo', 'Platos', 'Guardar', 'Escanear', 'Buscar', 'Cerrar', 'categoría', 'sugeridas', 'Datos de', 'Todavía',
                                       'comida', 'Habituales', 'Desayuno', 'Carne', 'pollo', 'Mis alimentos', 'vacío', 'por 100 g'] if w in seen]
                check('en inglés, nada de Nutrición V5 queda en español', not spanish, str(spanish) + seen[:400])
            check('a %d px: el menú cabe, las tarjetas no cortan su nombre y nada se sale de la hoja' % width, inside and not clip and not over and (width < 600 or sheetw <= 562), str([inside, clip, over, sheetw]))
            pg.context.close()
        check('sin errores de página', not errs, str(errs[:5]))
        b.close()
    print('\n%d bien, %d mal' % (len(passes), len(fails)))
    if fails:
        print('FALLAN:', *fails, sep='\n  ')
        sys.exit(1)


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'dist', 'pruebas', 'index.html'), sys.argv[2] if len(sys.argv) > 2 else os.path.join(ROOT, 'dist', 'stratafit.html'))
