"""Versión de pruebas: Nutrición V5 (src/js/nutrition/v5/README.md), con un Supabase de prueba (page.route) que contesta como la API
v1 de la Librería y guarda lo que le llega, y la renovación del token de Firebase también de prueba.
- El botón + (44 px, centrado encima de la barra, solo en Nutrición) y su menú: las tres acciones en abanico, la X roja girada
  −45°, y cerrarlo con la X, tocando fuera, con Escape y sin animación si se reducen; las comidas, sin botones («Añadir»,
  «Guardar plato» y «Scan» pasan al +; «Buscar» se quita).
- La hoja: 85 % de alto, cuatro pestañas en orden (Alimentos la primera), «Añadir a» con las comidas del usuario y la que se
  propone (la primera vacía; la de lo último añadido si fue hace poco).
- Alimentos, con lo de siempre: un habitual con un toque, la lista y la ficha de un alimento con sus gramos (en esta hoja), y lo
  que se añade y se guarda en los habituales. Nuevo: lo que falta o no vale se dice; lo que vale se guarda en «Mis alimentos».
- Librería: las 16 tarjetas en su orden, con su icono; la búsqueda (400 ms, 3 caracteres, una llamada aunque se escriba
  deprisa, la caché, sin consultas por fila), con sus cabeceras y parámetros (sin categoría: la v1 no la tiene); una tarjeta
  abre sus búsquedas sugeridas y lo dice; sin resultados, el límite de consultas y sin conexión.
- La ficha: la referencia por confirmar (100 g, 100 ml o «no lo sé»), los nutrientes (con «—» sin dato), anotar (otra vez del
  servidor antes), lo que se guarda (la copia y la confirmación de ese código), review, hold, un código que no está, un alias y
  la ficha que cambia en el servidor.
- El escáner (sin cámara: lo dice) con el código escrito; los platos guardados (guardar, añadir, borrar preguntando y deshacer).
- En la pestaña, «ml» y «—» en lo anotado de la Librería y el aviso de totales incompletos.
- En inglés, a 320 y 820 px de ancho y sin errores de página ni de la CSP. La app publicada (dist/stratafit.html) no lleva nada.

  python3 build.py && python3 build.py --pruebas && python3 tests/nutricion_v5.py [dist/pruebas/index.html] [dist/stratafit.html]
"""
import os, re, sys, json, time, base64
from urllib.parse import parse_qs
from playwright.sync_api import sync_playwright
from browser import launch, app_url, context_opts

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SUPA = 'https://geczdfrycywzziphetfk.supabase.co'
KEY = 'sb_publishable_44K3jEHMgy0xo57RyN91bA_qjDJk5aD'
UID = 'uid-nutri5'
CARDS = ['carne-aves', 'pescado-marisco', 'huevos-lacteos', 'frutas', 'verduras-hortalizas', 'cereales-derivados', 'legumbres', 'frutos-secos-semillas',
         'panaderia-reposteria', 'aceites-grasas', 'bebidas', 'platos-preparados', 'salsas-condimentos', 'dulces-snacks', 'nutricion-deportiva', 'otros-alimentos']
passes, fails = [], []
NET_NOISE = re.compile(r'Failed to load resource|Cross-Origin Request Blocked|NetworkError when attempting to fetch|CORS request did not succeed')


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


ROW = lambda code, name, brand, q='pass': {'code': code, 'display_name': name, 'original_name': name, 'brand': brand, 'in_spain': True, 'quality_status': q, 'basis': 0, 'basis_hint': 21,
                                           'basis_group_flag': 0}
TUNA, REVIEW, MILK, ALIAS, CANON, HOLD = '08410090051363', '08480000123459', '08400000000017', '00000000050968', '02350965003997', '00000000002820'


class Library:
    """La Librería de prueba: search_foods_v1 y lookup_food_v1 como la API v1 (también sin token: 401). mode: 'ok', 'off' (sin
    conexión), 'limit' (429 con Retry-After) o 'server' (500)."""

    def __init__(self):
        self.calls, self.mode = [], 'ok'
        self.foods = {TUNA: food(TUNA), REVIEW: food(REVIEW, status='review', name='Atún al natural', brand='Hacendado', basis_hint=50),
                      MILK: food(MILK, name='Leche semidesnatada', brand='Pascual', kcal_x10=460, protein_x100=310, fat_x100=None, carbs_x100=470, calcium_mg=120, basis_hint=22, nutriscore=None),
                      ALIAS: food(CANON, scanned=ALIAS, name='Almendras', brand='Marcona', kcal_x10=5790),
                      CANON: food(CANON, name='Almendras', brand='Marcona', kcal_x10=5790),
                      HOLD: {'status': 'hold', 'scanned_code': HOLD, 'canonical_code': HOLD, 'auto_registration_allowed': False}}

    def __call__(self, route):
        r = route.request
        cors = {'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'apikey, authorization, content-type, content-profile', 'Access-Control-Allow-Methods': 'POST, OPTIONS'}
        if r.method == 'OPTIONS':
            return route.fulfill(status=204, headers=cors)
        fn = r.url.split('/rpc/')[-1]
        h = r.all_headers()
        body = json.loads(r.post_data or 'null')
        self.calls.append({'fn': fn, 'h': {k: h.get(k) for k in ('apikey', 'authorization', 'content-type', 'content-profile')}, 'body': body})
        send = lambda st, o, extra={}: route.fulfill(status=st, headers={**cors, 'Content-Type': 'application/json', **extra}, body=json.dumps(o))
        if self.mode == 'off':
            return route.abort()
        if not h.get('authorization'):
            return send(401, {'code': '42501', 'message': 'Firebase authentication required'})
        if self.mode == 'limit':
            return send(429, {'code': 'PT429', 'message': 'Too many requests'}, {'Retry-After': '7', 'Access-Control-Expose-Headers': 'Retry-After'})
        if self.mode == 'server':
            return send(500, {'message': 'boom'})
        if fn == 'search_foods_v1':
            q = body.get('p_query', '')
            if 'xyzw' in q:
                return send(200, [])
            return send(200, [ROW(TUNA, 'Atún claro en aceite de oliva', 'Calvo'), ROW(REVIEW, 'Atún al natural', 'Hacendado', 'review'), ROW(MILK, 'Leche semidesnatada', 'Pascual')])
        if fn == 'lookup_food_v1':
            return send(200, self.foods.get(str(body.get('p_code', '')).zfill(14), {'status': 'not_found'}))
        return send(404, {'message': 'no'})

    def of(self, fn):
        return [c for c in self.calls if c['fn'] == fn]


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


def page(b, path, lib, errs, width=390, lang='es', theme=''):
    c = b.new_context(viewport={'width': width, 'height': 844}, locale='en-US' if lang == 'en' else 'es-ES', **context_opts(path))
    tok = token('n5')
    sess = {'uid': UID, 'u': 'Prueba', 'it': tok, 'rt': 'rt-n5', 'exp': 4102444800000, 'cs': {'t': {'v': '1.0', 'at': 1}, 'h': {'v': '1.0', 'at': 1, 'st': 1}}}
    c.add_init_script("try{if(!sessionStorage.getItem('t-seeded')){sessionStorage.setItem('t-seeded','1');localStorage.setItem('ffacct',%s);localStorage.setItem('ffown',%s);%s}}catch(e){}"
                      % (json.dumps(json.dumps(sess)), json.dumps(UID), "localStorage.setItem('fflang','en');" if lang == 'en' else ''))
    c.add_init_script('window.__sfNet=1;window.__i18nMiss=new Set()')
    c.add_init_script(rd('init.js'))
    c.route(SUPA + '/**', lib)
    c.route(re.compile(r'^https://[^/]*googleapis\.com/'), lambda r: r.abort())
    c.route(re.compile(r'^https://www\.(google|gstatic)\.com/'), lambda r: r.abort())
    pg = c.new_page()
    pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
    # en la consola, los errores de la app; no los de las peticiones que la prueba corta (Firebase, App Check), que cada motor
    # cuenta a su manera (Chromium: «Failed to load resource»; Firefox: «Cross-Origin Request Blocked»)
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
        check('no lleva Nutrición V5 ni la Librería de Supabase', 'n5-fab' not in html and 'n5-sheet' not in html and SUPA not in html and 'search_foods_v1' not in html)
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
        ev("document.querySelector('#dg .n5-fab-x').click()")
        pg.wait_for_timeout(500)
        check('la X lo cierra (con su animación) y el foco vuelve al +', not ev("!!document.querySelector('#dg').firstChild") and ev("document.activeElement.id") == 'n5fab'
              and ev("document.getElementById('n5fab').getAttribute('aria-expanded')") == 'false')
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
        ev("document.querySelector('#rs .item').click()")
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
        pg.wait_for_timeout(300)
        cards = ev("[...document.querySelectorAll('.n5-cat')].map(c=>[c.dataset.v,c.querySelector('b').textContent.trim(),c.querySelector('img').naturalWidth>0])")
        check('las 16 tarjetas, en el orden de categorias.json, con su icono', [c[0] for c in cards] == CARDS and all(c[2] for c in cards) and cards[1][1] == 'Pescado y marisco', str(cards[:3]))
        check('el título es «Librería» y la atribución de Open Food Facts (ODbL 1.0) está', ev("document.querySelector('#n5body .n5-title').textContent") == 'Librería'
              and ev("[...document.querySelectorAll('.n5-attr a')].map(a=>a.href).join()") == 'https://world.openfoodfacts.org/data,https://opendatacommons.org/licenses/odbl/1-0/')
        typ = lambda v: ev("const i=document.getElementById('n5q');i.value=%s;i.dispatchEvent(new Event('input',{bubbles:true}))" % json.dumps(v))
        typ('at')
        pg.wait_for_timeout(600)
        check('con 2 letras no se busca: lo dice', not lib.calls and 'Escribe al menos 3 letras' in ev("document.getElementById('n5res').innerText"))
        typ('atu')
        pg.wait_for_timeout(150)
        typ('atun')
        pg.wait_for_timeout(250)
        early = len(lib.calls)
        searched(pg)
        s = lib.of('search_foods_v1')
        check('se busca al dejar de escribir (400 ms): una sola llamada, la última', early == 0 and len(s) == 1 and s[0]['body'] == {'p_query': 'atun', 'p_lang': 'es', 'p_limit': 30}, str(s))
        check('con apikey, Authorization (Bearer y el token de la sesión), Content-Type y Content-Profile',
              s[0]['h']['apikey'] == KEY and s[0]['h']['authorization'].startswith('Bearer ey') and s[0]['h']['content-type'] == 'application/json' and s[0]['h']['content-profile'] == 'stratafit_api')
        res = ev("document.getElementById('n5res').innerText")
        check('los resultados (nombre y marca, «Revisar» en review), cuántos son, y sin una consulta por fila', 'Atún claro en aceite de oliva' in res and 'Hacendado' in res and 'Revisar' in res
              and '3 coincidencias.' in res and not lib.of('lookup_food_v1') and 'kcal' not in res, res)
        typ('')
        typ('atun')
        pg.wait_for_timeout(700)
        check('la misma búsqueda otra vez: de la caché, sin llamar', len(lib.of('search_foods_v1')) == 1)
        typ('')
        pg.wait_for_timeout(100)
        ev("document.querySelector('.n5-cat[data-v=pescado-marisco]').click()")
        pg.wait_for_timeout(200)
        t = ev("document.getElementById('n5body').innerText")
        check('una tarjeta: su nombre, «volver», que aún no filtra y sus búsquedas sugeridas', 'Pescado y marisco' in t and 'Las categorías aún no filtran la Librería' in t
              and ev("[...document.querySelectorAll('.n5-chips .chip')].map(c=>c.textContent.trim()).slice(0,3).join()") == 'Atún,Salmón,Merluza' and ev("!!document.querySelector('[data-a=n5CatBack]')"), t[:300])
        ev("document.querySelector('.n5-chips .chip').click()")
        pg.wait_for_timeout(300)
        s = lib.of('search_foods_v1')
        check('una búsqueda sugerida busca en todo el catálogo (sin categoría: la v1 no la tiene)', s[-1]['body'] == {'p_query': 'Atún', 'p_lang': 'es', 'p_limit': 30} and ev("document.getElementById('n5q').value") == 'Atún', str(s[-1]))
        ev("document.querySelector('[data-a=n5CatBack]').click()")
        pg.wait_for_timeout(200)
        check('«volver»: otra vez las tarjetas', ev("document.querySelectorAll('.n5-cat').length") == 16)
        typ('xyzw')
        searched(pg)
        check('sin resultados: lo dice, y ofrece el buscador de antes', 'No hay nada para «xyzw»' in ev("document.getElementById('n5res').innerText") and ev("!!document.querySelector('#n5res [data-a=n5OldSearch]')"))
        lib.mode = 'limit'
        typ('salmon')
        searched(pg)
        n = len(lib.calls)
        t = ev("document.getElementById('n5res').innerText")
        typ('merluza')
        searched(pg)
        check('el límite de consultas (429): lo dice, con lo que hay que esperar (Retry-After), y no se vuelve a llamar hasta entonces',
              re.search(r'Espera [67] s', t) and len(lib.calls) == n and 'Reintentar' in t, t)
        lib.mode = 'off'
        ev("A.n5Tab(0,document.querySelector('[data-a=n5Tab][data-v=lib]'))")
        pg.wait_for_timeout(7500)
        typ('sardinas')
        searched(pg)
        t = ev("document.getElementById('n5res').innerText")
        check('sin conexión con la Librería: lo dice y se puede reintentar', ('conexión' in t or 'Sin conexión' in t) and 'Reintentar' in t, t)
        lib.mode = 'ok'
        ev("document.querySelector('[data-a=n5Retry]').click()")
        searched(pg)
        check('«Reintentar» vuelve a buscar', 'coincidencias' in ev("document.getElementById('n5res').innerText"))

        print('La ficha de un producto')
        before = len(lib.of('lookup_food_v1'))
        ev("[...document.querySelectorAll('#n5res .n5-row')].find(r=>r.innerText.includes('Atún claro')).click()")
        opened(pg)
        t = ev("document.getElementById('n5body').innerText")
        look = lib.of('lookup_food_v1')
        check('un solo «Volver», en la cabecera fija', ev("document.querySelectorAll('#sh .n5-sheet .n5-back').length") == 1 and ev("!!document.querySelector('.n5-head [data-back]')"))
        check('se pide su ficha (una consulta) y se enseña: nombre, marca, código y Nutri-Score', len(look) == before + 1 and look[-1]['body'] == {'p_code': TUNA}
              and 'Atún claro en aceite de oliva' in t and 'Calvo' in t and 'Código 08410090051363' in t and ev("!!document.querySelector('.nutri-score-scale .ns-b.on')"), t[:400])
        check('la referencia por confirmar: «Por 100 g», «Por 100 ml», «No lo sé», y sin elegirla no se puede añadir', 'Referencia nutricional pendiente de confirmar' in t and 'La fuente apunta a 100 g, sin confirmar.' in t
              and ev("document.getElementById('n5add').disabled") and 'Elige a qué se refieren los valores de tu etiqueta.' in t, t)
        rows = ev("Object.fromEntries([...document.querySelectorAll('.n5-table tr')].map(r=>[r.querySelector('th').textContent.trim(),r.querySelector('td').textContent.trim()]))")
        check('los nutrientes por 100: 245 kcal, 24 g de proteínas, 0 g de hidratos (un 0 es 0) y «—» sin dato (azúcares, fibra)',
              rows.get('Energía') == '245 kcal' and rows.get('Proteínas') == '24 g' and rows.get('Hidratos de carbono') == '0 g' and rows.get('de los cuales azúcares') == '—' and rows.get('Fibra') == '—'
              and rows.get('Hierro') == '1,2 mg' and rows.get('Vitamina D') == '4 µg', str(rows))
        ev("document.querySelector('[data-a=n5Unit][data-v=\"?\"]').click()")
        check('«No lo sé»: no se calcula ni se anota; ofrece crearlo a mano', not ev("!!document.getElementById('n5add')") and ev("!!document.querySelector('[data-a=n5Manual]')"))
        ev("document.querySelector('[data-a=n5Unit][data-v=g]').click()")
        ev("const q=document.getElementById('n5qty');q.value='150';q.dispatchEvent(new Event('input',{bubbles:true}))")
        pv = ev("document.getElementById('n5pv').innerText")
        check('«Por 100 g» y 150 g: 368 kcal (245 × 1,5, redondeado solo al enseñarlo), y se puede añadir', '368 kcal' in pv and 'Proteínas 36 g' in pv and 'Hidratos 0 g' in pv
              and not ev("document.getElementById('n5add').disabled"), pv)
        n = len(lib.of('lookup_food_v1'))
        ev("document.getElementById('n5meal').value='2';document.getElementById('n5meal').dispatchEvent(new Event('change',{bubbles:true}))")
        ev("document.getElementById('n5add').click()")
        pg.wait_for_timeout(600)
        it = (ev("S.meals[%s]" % json.dumps(today)).get('2') or [{}])[-1]
        check('antes de anotarlo, otra vez del servidor (sin caché)', len(lib.of('lookup_food_v1')) == n + 1)
        check('lo anotado: en Cena, con nombre y marca, 150 g, sus valores por 100 (null sin dato) y de dónde sale',
              it.get('n') == 'Atún claro en aceite de oliva (Calvo)' and it.get('g') == 150 and it.get('b') == [245, 0, 24, 17, None, 1] and it.get('src') == 'off'
              and it.get('c') == TUNA and it.get('q') == 'pass' and it.get('ns') == 'b' and it.get('rv') == '7f75c003' and 'u' not in it and it.get('mi', {}).get('iron_mg') == 1.2, str(it))
        check('dice a qué comida ha ido y vuelve a los resultados', ev("document.getElementById('tt').textContent").startswith('Añadido a Cena: Atún claro')
              and 'coincidencias' in ev("document.getElementById('n5res').innerText"))
        typ('')
        conf = ev("S.foodLib.c[%s]" % json.dumps(TUNA))
        check('se guarda la referencia que dijo el usuario para ese código (y esta versión de los datos) y sale en «Elegidos hace poco»',
              conf and conf['u'] == 'g' and conf['ok'] == 0 and conf['rv'] == '7f75c003' and ev("S.foodLib.h[0].c") == TUNA
              and 'Elegidos hace poco' in ev("document.getElementById('n5body').innerText"), str(conf))
        ev("document.querySelector('[data-a=n5History]').click()")
        opened(pg)
        check('al abrirlo otra vez, la referencia ya está elegida (la de ese código)', ev("document.querySelector('[data-a=n5Unit][data-v=g]').getAttribute('aria-pressed')") == 'true'
              and not ev("document.getElementById('n5add').disabled"))
        lib.foods[TUNA] = food(TUNA, kcal_x10=2600)
        ev("document.getElementById('n5add').click()")
        pg.wait_for_timeout(600)
        check('si la ficha ha cambiado en el servidor, no se anota: se enseña la nueva y lo dice',
              len((ev("S.meals[%s]" % json.dumps(today)).get('2') or [])) == 1 and 'La ficha ha cambiado en el servidor' in ev("document.getElementById('n5body').innerText")
              and '260 kcal' in ev("document.getElementById('n5body').innerText"))
        ev("document.querySelector('[data-a=n5Back]').click()")
        pg.wait_for_timeout(200)
        typ('atun')
        searched(pg)
        ev("[...document.querySelectorAll('#n5res .n5-row')].find(r=>r.innerText.includes('Hacendado')).click()")
        opened(pg)
        ev("document.querySelector('[data-a=n5Unit][data-v=g]').click()")
        dis = ev("document.getElementById('n5add').disabled")
        t = ev("document.getElementById('n5body').innerText")
        ev("document.querySelector('[data-c=n5Check]').click()")
        check('review: hay que marcar que se ha comprobado la etiqueta', dis and 'Revisar con la etiqueta' in t and 'Marca que has comprobado' in t and not ev("document.getElementById('n5add').disabled"), t[:500])
        ev("document.querySelector('[data-a=n5Back]').click()")
        pg.wait_for_timeout(200)
        ev("[...document.querySelectorAll('#n5res .n5-row')].find(r=>r.innerText.includes('Leche')).click()")
        opened(pg)
        ev("document.querySelector('[data-a=n5Unit][data-v=ml]').click()")
        ev("const q=document.getElementById('n5qty');q.value='250';q.dispatchEvent(new Event('input',{bubbles:true}))")
        t = ev("document.getElementById('n5body').innerText")
        check('por 100 ml: la cantidad en ml y, si falta un valor (las grasas), lo avisa', 'Cantidad (ml)' in t and 'Faltan datos de este producto' in t and 'Grasas —' in ev("document.getElementById('n5pv').innerText"), t[:600])
        ev("document.getElementById('n5add').click()")
        pg.wait_for_timeout(600)
        milk = ev("S.meals[%s]['2'].slice(-1)[0]" % json.dumps(today))
        check('lo anotado en ml lleva u: ml y null en las grasas', milk['u'] == 'ml' and milk['g'] == 250 and milk['b'][3] is None and milk['b'][0] == 46, str(milk))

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
        ev("document.getElementById('f2ean').value='2820';A.n5ScanTyped()")
        ev("document.getElementById('f2ean').value='00000000002820';A.n5ScanTyped()")
        pg.wait_for_timeout(500)
        t = ev("document.getElementById('n5body').innerText")
        check('hold: no se puede anotar; ofrece crearlo a mano', 'No se puede anotar desde la Librería' in t and not ev("!!document.getElementById('n5add')") and ev("!!document.querySelector('[data-a=n5Manual]')"), t)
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
        check('un alias: el código leído y su ficha (el canónico)', 'Código leído 00000000050968 · ficha 02350965003997' in t, t[:300])
        ev("document.querySelector('[data-a=n5Unit][data-v=g]').click()")
        ev("document.getElementById('n5add').click()")
        pg.wait_for_timeout(600)
        check('la referencia se guarda para el código leído, no para el canónico', ev("!!S.foodLib.c[%s]&&!S.foodLib.c[%s]" % (json.dumps(ALIAS), json.dumps(CANON))))
        ev("document.getElementById('f2ean').value=%s;A.n5ScanTyped()" % json.dumps(CANON))
        pg.wait_for_timeout(500)
        check('y el canónico no la hereda: hay que confirmarla otra vez', ev("[...document.querySelectorAll('[data-a=n5Unit]')].every(b=>b.getAttribute('aria-pressed')=='false')")
              and ev("document.getElementById('n5add').disabled"))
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
        ev("document.querySelector('[data-a=n5DishAdd]').click()")
        pg.wait_for_timeout(300)
        m0 = ev("S.meals[%s]['0']" % json.dumps(today))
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
        check('sin errores de página ni de la CSP', not errs and not ev("window.__csp||0"), str(errs[:5]) + str(ev("window.__csp||0")))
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
                check('en inglés: el menú, las pestañas y las tarjetas', acts == ['Add', 'Save dish', 'Scan'] and tabs == ['Foods', 'Library', 'New', 'Saved dishes']
                      and names[:3] == ['Meat and poultry', 'Fish and seafood', 'Eggs and dairy'] and ev("document.getElementById('n5q').placeholder") == 'Search food, brand, or product…', str([acts, tabs, names[:3]]))
                # lo que se ve de Nutrición V5 en inglés (el menú, las cuatro pestañas y una tarjeta abierta): nada en español
                seen = acts_text
                for t in ('foods', 'new', 'dishes', 'lib'):
                    ev("document.querySelector('[data-a=n5Tab][data-v=%s]').click()" % t)
                    pg.wait_for_timeout(150)
                    seen += ' ' + ev("document.querySelector('#sh .n5-sheet').innerText") + ' ' + ev("[...document.querySelectorAll('#sh .n5-sheet [aria-label],#sh .n5-sheet [placeholder]')].map(e=>(e.getAttribute('aria-label')||'')+' '+(e.getAttribute('placeholder')||'')).join(' ')")
                ev("document.querySelector('.n5-cat').click()")
                pg.wait_for_timeout(150)
                seen += ' ' + ev("document.querySelector('#sh .n5-sheet').innerText")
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
