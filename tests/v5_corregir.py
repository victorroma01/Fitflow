"""Versión de pruebas (30-12-2026): corregir un producto de la Librería cuando algún valor no es el de su etiqueta (src/js/nutrition/v5/fix.js), en vez de crear
otro entero. Con el Supabase de prueba de tests/nutricion_v5.py y sin Firebase: lo que pasa después con la corrección (se revisa y se verifica), en
tests/verificar.py. Las reglas, sin pantalla, en tests/nutricion_v5.test.mjs.
- Al escanear uno que está: «Corregir», en la tarjeta de sus valores, y «Algún valor de mi etiqueta es distinto: corregirlo», bajo la comprobación. Nada obliga a
  crearlo a mano; se ofrece solo por si es otro producto.
- Los campos llevan lo que hay (vacío, sin dato). Lo escrito no se pierde al cambiar de comida. Lo que no cuadra se dice, lleva a su campo y no se guarda.
- Al guardar: lo corregido, resaltado, con lo de antes tachado; la etiqueta queda comprobada, y la cantidad se calcula y se anota con lo corregido. La Librería no
  recibe nada: solo se le ha preguntado.
- La próxima vez que se escanea, y también desde la búsqueda y tras volver a abrir la app, sale ya corregido. Las kcal de las listas, también.
- Si la Librería cambia un valor corregido, manda el suyo y se pide revisar; los demás siguen corregidos. «Volver a los valores de la Librería» los quita.
- Los valores que ya llegan corregidos de la Librería dicen desde cuándo y, si son los de una web, de cuál. Si las kcal no salen de los demás valores, la ficha lo dice
  y manda comparar con la etiqueta, hasta que se corrige.
- Si la Librería no tiene ningún valor, la ficha lo dice y solo deja ponerlos; con ellos, se anota como las demás. Si lleva los de referencia de ese alimento, también lo dice.
- En inglés, todo traducido y con punto decimal. En 320 px, nada se sale.

  python3 build.py --pruebas && python3 tests/v5_corregir.py [dist/pruebas/index.html]
"""
import json
import os
import sys

from playwright.sync_api import sync_playwright

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import nutricion_v5 as nv  # noqa: E402  la Librería de prueba, la página y las esperas
from browser import launch  # noqa: E402

passes, fails = [], []
SCAN = nv.TUNA.lstrip('0').zfill(13)
# la tabla de la ficha: de cada valor, lo que dice (con lo tachado delante)
TABLE = "Object.fromEntries([...document.querySelectorAll('#n5vals .n5-table tr')].slice(0,8).map(r=>[r.querySelector('th').textContent.trim(),r.querySelector('td').innerText.replace(/\\s+/g,' ').trim()]))"
# el formulario: lo que hay en cada campo, lo que dice, dónde está el foco y si algo se sale
FORM = """(f=>f&&({v:Object.fromEntries([...f.querySelectorAll('input')].map(i=>[i.id.slice(4),i.value])),msg:(m=>m.hidden?'':m.innerText.trim())(document.getElementById('n5fixmsg')),
  under:(m=>m.hidden?'':m.previousElementSibling.querySelector('input').id)(document.getElementById('n5fixmsg')),focus:document.activeElement.id,
  add:!!document.getElementById('n5add'),links:[...f.querySelectorAll('.n5-link')].map(b=>b.innerText.trim()),wide:(b=>b.scrollWidth-b.clientWidth)(document.getElementById('n5body'))}))(document.getElementById('n5fix'))"""
CLICK = "document.querySelector('%s').click()"
TOAST = "(t=>t?t.innerText.trim():'')(document.querySelector('#tt .toast'))"


def check(name, cond, info=''):
    (passes if cond else fails).append(name)
    print(('  ok   ' if cond else '  FALLA'), name, ('' if cond else str(info)[:900]))


def scan(pg, code=SCAN):
    """Escanear, con el código escrito: la ficha de ese producto."""
    pg.evaluate("A.closeSheet();S.tab=1;R();A.n5FabScan()")
    pg.wait_for_timeout(300)
    pg.evaluate("c=>{document.getElementById('f2ean').value=c;A.n5ScanTyped()}", code)
    nv.opened(pg)


def search(pg, text):
    pg.evaluate("A.closeSheet();S.tab=1;R();A.n5FabAdd();A.n5Tab(0,{dataset:{v:'lib'}})")
    pg.wait_for_timeout(200)
    pg.evaluate("v=>{const i=document.querySelector('#n5body input[type=search]');i.value=v;i.dispatchEvent(new Event('input',{bubbles:true}))}", text)
    nv.searched(pg)


def fix(pg, **values):
    pg.evaluate(CLICK % '#n5vals [data-a=n5Fix]')
    for k, v in values.items():
        pg.fill('#n5f-' + k, v)


def unit(pg, u='g'):
    """En el formulario, a qué se refiere la etiqueta."""
    pg.evaluate(CLICK % ('[data-a=labelUnit][data-v=%s]' % u))


def save(pg):
    pg.evaluate(CLICK % '[data-a=n5FixSave]')
    pg.wait_for_timeout(200)


def main(path):
    errs = []
    with sync_playwright() as p:
        b = launch(p)
        print('Corregir un valor')
        lib = nv.Library()
        pg = nv.page(b, path, lib, errs)
        ev = pg.evaluate
        today = ev("(d=>new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10))(new Date())")
        scan(pg)
        ev(CLICK % '[data-a=n5Unit][data-v=g]')
        links = ev("[...document.querySelectorAll('#n5body [data-a=n5Fix],#n5body [data-a=n5Manual]')].map(b=>b.innerText.trim())")
        check('al escanear uno que está, se puede corregir ahí mismo, y nada lleva a crear otro', links == ['Corregir', 'Algún valor de mi etiqueta es distinto: corregirlo'], links)
        ev(CLICK % '.n5-link[data-a=n5Fix]')
        f = ev(FORM)
        check('los campos llevan lo que dice la Librería, y vacío lo que no tiene; mientras, no se puede anotar',
              f['v'] == {'kcal': '245', 'fat': '17', 'sat': '', 'carbs': '0', 'sugar': '', 'fiber': '', 'protein': '24', 'salt': '1'} and not f['add'] and f['links'] == ['¿Es otro producto? Crearlo a mano'], f)
        seen = []
        for k, v, focus, text in (('kcal', 'mucho', 'kcal', 'Energía: escribe un número de 0 a 900.'), ('kcal', '950', 'kcal', 'Energía: escribe un número de 0 a 900.'), ('sat', '18', 'sat', 'Las grasas saturadas no pueden ser más que las grasas.'),
                                  ('sugar', '3', 'sugar', 'Los azúcares no pueden ser más que los hidratos de carbono.'), ('protein', '90', 'protein', 'Hidratos, proteínas y grasas no pueden sumar más de 100 g por 100 g.')):
            was = ev(FORM)['v'][k]
            pg.fill('#n5f-' + k, v)
            save(pg)
            f = ev(FORM)
            seen.append([k, v, bool(f) and f['msg'] == text and f['focus'] == f['under'] == 'n5f-' + focus, f and [f['msg'], f['under'], f['focus']]])
            pg.fill('#n5f-' + k, was)
        check('lo que no cuadra se dice debajo de su campo, lleva a él y no se guarda', all(x[2] for x in seen) and not ev("S.foodLib&&S.foodLib.x"), seen)
        pg.fill('#n5f-kcal', '215')
        pg.fill('#n5f-fat', '12,5')
        ev("(m=>{m.value='2';m.dispatchEvent(new Event('change',{bubbles:true}))})(document.getElementById('n5meal'))")
        f = ev(FORM)
        check('lo escrito sigue ahí al cambiar de comida', f and f['v']['kcal'] == '215' and f['v']['fat'] == '12,5' and ev("document.getElementById('n5meal').value") == '2', f)
        n = len(lib.calls)
        pg.press('#n5f-fat', 'Enter')
        pg.wait_for_timeout(200)
        t = ev(TABLE)
        check('al guardar, lo corregido queda resaltado, con lo de antes tachado; lo demás, igual', t.get('Energía') == 'Antes: 245 kcal 215 kcal' and t.get('Grasas') == 'Antes: 17 g 12,5 g' and t.get('Proteínas') == '24 g' and t.get('Fibra') == '—'
              and ev("document.querySelectorAll('.n5-fixed').length") == 2 and 'Lo resaltado lo has corregido tú. Se enviará a revisar al volver la conexión.' in ev("document.getElementById('n5vals').innerText") and ev(TOAST) == 'Guardado: te sale así desde ahora, y lo revisaremos', [t, ev(TOAST)])
        check('la etiqueta queda comprobada: ya no se pregunta por ella ni a qué se refiere, y la cantidad se calcula con lo corregido', not ev("document.querySelector('[data-c=n5Check],[data-a=n5Unit]')") and not ev("document.getElementById('n5add').disabled")
              and 'por 100 g, según tu etiqueta' in ev("document.getElementById('n5vals').innerText")
              and '215 kcal' in ev("document.getElementById('n5pv').innerText") and 'Grasas 12,5 g' in ev("document.getElementById('n5pv').innerText"), ev("document.getElementById('n5pv').innerText"))
        conf = ev("S.foodLib.c[%s]" % json.dumps(nv.TUNA))
        check('y ya no hay que decirlo otra vez, aunque no se anote', conf and conf['u'] == 'g' and conf['ok'] == 1, conf)
        ev(CLICK % '#n5add')
        pg.wait_for_timeout(500)
        it = (ev("S.meals[%s]" % json.dumps(today)) or {}).get('2', [{}])[-1]
        saved = ev("S.foodLib.x[%s]" % json.dumps(nv.TUNA))
        check('se anota lo corregido, y dice qué valores son del usuario', it.get('b') == [215, 0, 24, 12.5, None, 1] and it.get('fx') == ['kcal', 'fat'] and it.get('c') == nv.TUNA and it.get('fp') == ev("S.foodLib.c[%s].fp" % json.dumps(nv.TUNA)), it)
        check('va con la cuenta, por su código; a la Librería solo se le ha preguntado', saved and saved['v'] == {'kcal': [2450, 2150], 'fat': [1700, 1250]} and saved['at'] > 0
              and {c['fn'] for c in lib.calls} <= {'lookup_food_v1', 'get_food_v1', 'search_foods_v2', 'lookup_foods_v1'} and len(lib.calls) == n and '215' not in json.dumps([c['body'] for c in lib.calls]), [saved, lib.calls[n:]])

        print('La próxima vez')
        scan(pg)
        t = ev(TABLE)
        check('al escanearlo otra vez sale corregido, con su referencia y su comprobación: se añade con un toque', t.get('Energía') == 'Antes: 245 kcal 215 kcal' and ev("document.querySelector('[data-a=n5Unit][data-v=g]').getAttribute('aria-pressed')") == 'true'
              and not ev("document.getElementById('n5add').disabled"), t)
        pg.wait_for_timeout(500)
        ev('flushState&&flushState()') if ev("typeof flushState=='function'") else None
        pg.reload()
        nv.until(pg, 'window.__ffok')
        pg.wait_for_timeout(300)
        search(pg, 'atun')
        row = ev("[...document.querySelectorAll('#n5res .n5-row')].map(r=>r.innerText.replace(/\\s+/g,' ').trim())")
        check('tras volver a abrir la app, en la búsqueda salen sus kcal; las de los demás, las de la Librería', any('Atún claro' in x and '215 kcal' in x for x in row) and any('Atún al natural' in x and '245 kcal' in x for x in row), row)
        ev("[...document.querySelectorAll('#n5res .n5-row')].find(r=>r.innerText.includes('Atún claro')).click()")
        nv.opened(pg)
        check('y al abrirlo desde ella, también', ev(TABLE).get('Grasas') == 'Antes: 17 g 12,5 g', ev(TABLE))
        fix(pg, fiber='0,4', kcal='216')
        save(pg)
        check('se puede corregir otra vez, y poner un dato que faltaba', ev(TABLE).get('Energía') == 'Antes: 245 kcal 216 kcal' and ev(TABLE).get('Fibra') == 'Antes: — 0,4 g' and ev(TABLE).get('Grasas') == 'Antes: 17 g 12,5 g', ev(TABLE))
        fix(pg, kcal='1')
        ev(CLICK % '[data-a=n5FixCancel]')
        check('«Cancelar» lo deja como estaba', ev(TABLE).get('Energía') == 'Antes: 245 kcal 216 kcal', ev(TABLE))

        print('Si la Librería cambia, y volver atrás')
        lib.foods[nv.TUNA] = nv.food(nv.TUNA, kcal_x10=2200)
        ev("(n=>{Date.now=()=>n()+864e5*2})(Date.now.bind(Date))")
        scan(pg)
        t = ev(TABLE)
        say = ev("document.getElementById('n5body').innerText")
        check('la Librería cambia las kcal: mandan las suyas y pide revisarla; lo demás sigue corregido', t.get('Energía') == '220 kcal' and t.get('Grasas') == 'Antes: 17 g 12,5 g' and 'Los datos de esta ficha han cambiado desde tu última confirmación' in say
              and ev("document.getElementById('n5add').disabled"), [t, say[-500:]])
        ev(CLICK % '#n5vals [data-a=n5Fix]')
        links = ev(FORM)['links']
        ev(CLICK % '[data-a=n5FixUndo]')
        t = ev(TABLE)
        check('«Volver a los valores de la Librería» quita lo corregido, y la etiqueta hay que comprobarla otra vez', links[0] == 'Volver a los valores de la Librería' and t.get('Grasas') == '17 g' and t.get('Fibra') == '—' and not ev("S.foodLib.x[%s]" % json.dumps(nv.TUNA)) and not ev("document.querySelectorAll('.n5-fixed').length")
              and not ev("document.querySelector('[data-c=n5Check]').checked"), [links, t])
        fix(pg, kcal='225')
        unit(pg, 'ml')
        save(pg)
        check('la referencia es la que se dice al corregir, y la etiqueta queda comprobada', 'por 100 ml, según tu etiqueta' in ev("document.getElementById('n5vals').innerText") and ev("document.querySelector('[for=n5qty]').innerText") == 'Cantidad (ml)'
              and not ev("document.querySelector('[data-c=n5Check],[data-a=n5Unit]')") and not ev("document.getElementById('n5add').disabled"))
        # justo antes de anotarlo, la Librería lo ha cambiado: lo que se acaba de decir era de los datos de antes
        lib.foods[nv.TUNA] = nv.food(nv.TUNA, kcal_x10=2300, protein_x100=2300)
        ev("(n=>{Date.now=()=>n()+36e5})(Date.now.bind(Date))")
        ev(CLICK % '#n5add')
        nv.until(pg, "!!document.getElementById('n5note')")
        check('si la ficha cambia antes de anotarla, se vuelve a preguntar', 'La ficha ha cambiado en el servidor' in ev("document.getElementById('n5note').innerText") and ev("document.querySelectorAll('[data-c=n5Check],[data-a=n5Unit]').length") == 4
              and ev("document.getElementById('n5add').disabled"), ev("document.getElementById('n5body').innerText")[-600:])
        ev(CLICK % '#n5vals [data-a=n5Fix]')
        ev(CLICK % '#n5fix [data-a=n5Manual]')
        check('si es otro producto, se puede crear a mano, como antes', ev("document.querySelector('[data-a=n5Tab][data-v=new]').getAttribute('aria-selected')") == 'true')
        pg.context.close()

        print('Los que ya llegan corregidos de la Librería')
        lib = nv.Library()
        for code, more in ((nv.TUNA, {'fix': 3, 'fix_at': '2026-12-30'}), (nv.MILK, {'fix': 5, 'fix_at': '2026-12-30', 'fix_src': 'https://supermercado.eroski.es/es/productdetail/1-x/'}), (nv.REVIEW, {'fix': 6, 'fix_at': '2026-12-30'})):
            lib.foods[code]['food'].update(more)
        pg = nv.page(b, path, lib, errs)
        ev = pg.evaluate
        note = "[...document.querySelectorAll('#n5vals .n5-legend')].map(x=>x.innerText.trim())"
        said = []
        for code in (nv.TUNA, nv.MILK, nv.REVIEW):
            scan(pg, code.lstrip('0').zfill(13))
            said.append([x for x in ev(note) if x.startswith('Valores ')])
        check('dice desde cuándo y, si son de una web, de cuál; de los que estaban bien, nada', said == [['Valores corregidos por StrataFit el 30 dic 2026: en la Librería había un error.'], ['Valores de la web supermercado.eroski.es, comprobados el 30 dic 2026.'], []], said)
        lib.foods[nv.TUNA] = nv.food(nv.TUNA, kcal_x10=10250)
        warn = "[...document.querySelectorAll('.n5-warn')].map(x=>x.innerText.trim())"
        pg.evaluate("(n=>{Date.now=()=>n()+36e5*25})(Date.now.bind(Date))")
        scan(pg)
        w = ev(warn)
        check('si sus kcal no salen de sus datos, lo dice y manda comparar con la etiqueta', ev("document.querySelector('.n5-tag-warn').innerText.trim()") == 'Revisar con la etiqueta' and w == ['Con sus grasas, hidratos y proteínas saldrían unas 249 kcal, y pone 1025. Compara los valores con tu etiqueta y corrige el que falle.'], w)
        fix(pg, kcal='245')
        unit(pg)
        save(pg)
        ev(CLICK % '[data-v=n5FixSure]')  # es un cambio grande: lo pregunta antes
        pg.wait_for_timeout(200)
        check('y al corregirlo deja de decirlo', ev(warn) == [] and not ev("document.querySelector('.n5-tag-warn')"), ev(warn))
        lib.foods[nv.REVIEW] = nv.food(nv.REVIEW, name='Edulcorante de estevia', nutriscore=None, kcal_x10=0, fat_x100=0, carbs_x100=9650, protein_x100=0, salt_x100=0, fix=6, fix_at='2026-12-31')
        scan(pg, nv.REVIEW.lstrip('0').zfill(13))
        check('ni lo dice de una ficha que ya se ha revisado y estaba bien', ev("document.querySelector('.n5-tag').innerText.trim()") == 'Sin alertas detectadas' and ev(warn) == [], [ev("document.querySelector('.n5-tag').innerText.trim()"), ev(warn)])
        scan(pg, nv.MILK.lstrip('0').zfill(13))
        fix(pg, kcal='47')
        unit(pg)
        save(pg)
        check('lo que corrige el usuario va delante', [x for x in ev(note) if 'corregid' in x] == ['Lo resaltado lo has corregido tú. Se enviará a revisar al volver la conexión.'], ev(note))
        pg.context.close()

        print('Los que llegan sin valores, o con los de referencia')
        lib = nv.Library()
        none = dict.fromkeys(nv.MACROS)
        lib.foods[nv.MILK] = nv.food(nv.MILK, status='review', name='Vino tinto crianza', brand='De prueba', nutriscore=None, **{**none, 'iron_mg': None, 'vitamin_d_mg': None, 'fix': 8, 'fix_at': '2026-12-30'})
        lib.foods[nv.TUNA] = nv.food(nv.TUNA, status='review', name='Vino blanco', nutriscore=None, **{**none, 'kcal_x10': 820, 'fat_x100': 0, 'carbs_x100': 260, 'protein_x100': 10, 'salt_x100': 0, 'fix': 9, 'fix_at': '2026-12-30'})
        pg = nv.page(b, path, lib, errs)
        ev = pg.evaluate
        tags = "[...document.querySelectorAll('#n5body .n5-tags .n5-tag')].map(x=>x.innerText.trim())"
        scan(pg, nv.MILK.lstrip('0').zfill(13))
        does = "[...document.querySelectorAll('#n5body [data-a]')].map(x=>x.innerText.trim())"
        check('sin ningún valor, lo dice y lo único que deja hacer es ponerlos', ev(tags)[0] == 'Sin valores' and ev(warn) == ['La Librería no tiene los valores de este producto. Pon los de tu etiqueta: te valen desde ahora y los revisamos.']
              and ev(does) == ['Poner los valores'] and not ev("document.querySelector('#n5vals,#n5add,#n5chk')"), [ev(tags), ev(warn), ev(does)])
        ev(CLICK % '#n5body [data-a=n5Fix]')
        f = ev(FORM)
        head = ev("document.querySelector('#n5fix b').innerText")
        for k, v in (('kcal', '85'), ('fat', '0'), ('carbs', '2,6'), ('protein', '0,1')):
            pg.fill('#n5f-' + k, v)
        unit(pg, 'ml')
        save(pg)
        ev(CLICK % '[data-v=n5FixSure]')  # las kcal del alcohol no salen de los demás valores: lo pregunta antes
        pg.wait_for_timeout(200)
        t = ev(TABLE)
        check('los campos salen vacíos y, al guardarlos, la ficha es como las demás: con ellos, sin nada tachado, y se añade con un toque', set(f['v'].values()) == {''} and head == 'Poner los valores' and t.get('Energía') == '85 kcal' and t.get('Hidratos de carbono') == '2,6 g'
              and t.get('Sal') == '—' and ev(warn) == ['Esta ficha tiene alguna alerta en sus datos: compara los valores con la etiqueta antes de anotarla.'] and not ev("document.getElementById('n5add').disabled")
              and '85 kcal' in ev("document.getElementById('n5pv').innerText"), [f['v'], head, t, ev(warn)])
        scan(pg)
        check('con los de referencia de ese alimento, lo dice, y se puede anotar o corregir', ev(tags)[0] == 'Valores de referencia' and len(ev(warn)) == 1 and ev(warn)[0].startswith('La Librería no tenía los valores de este producto: son los de referencia')
              and ev(TABLE).get('Energía') == '82 kcal' and ev(note) == ['«—» es sin dato (no es cero). Sin dato de 26 de las 28 vitaminas y minerales.'] and ev("!!document.getElementById('n5add')"), [ev(tags), ev(warn), ev(note)])
        fix(pg, kcal='77')
        unit(pg, 'ml')
        save(pg)
        ev(CLICK % '[data-v=n5FixSure]')
        pg.wait_for_timeout(200)
        check('y con los de su etiqueta, ya no', ev(tags)[0] != 'Valores de referencia' and not any('referencia de ese' in x for x in ev(warn)) and ev(TABLE).get('Energía') == 'Antes: 82 kcal 77 kcal', [ev(tags), ev(warn), ev(TABLE)])
        pg.context.close()

        print('Con el teclado de un móvil')
        # lo que ve Chrome en un Galaxy S23, con su barra: 360 × 656. Al abrir el teclado solo se achica lo que se ve (visualViewport), como al ampliar la página: a 2×, 328 px
        pg = nv.page(b, path, nv.Library(), errs, width=360)
        pg.set_viewport_size({'width': 360, 'height': 656})
        scan(pg)
        pg.evaluate("document.addEventListener('focus',e=>{window.__in=Math.round(e.target.getBoundingClientRect().top)},true)")
        # (y no lo sube si se le pide que no mueva nada: los campos de más abajo quedaban detrás del teclado)
        pg.evaluate("(f=>{HTMLElement.prototype.focus=function(o){if(o&&o.preventScroll&&/^n5f-/.test(this.id))window.__still=1;return f.call(this,o)}})(HTMLElement.prototype.focus)")
        cdp = pg.context.new_cdp_session(pg) if b.browser_type.name == 'chromium' else None
        where = "k=>[document.getElementById('n5f-'+k),document.getElementById('n5fixmsg')].map(e=>(r=>[Math.round(r.top),Math.round(r.bottom)])(e.getBoundingClientRect())).concat([[Math.round(visualViewport.offsetTop),Math.round(visualViewport.offsetTop+visualViewport.height)],[window.__in,document.activeElement.id]])"
        seen, keys = [], []
        for k, v in (('kcal', '950'), ('sat', '18'), ('protein', '90'), ('salt', '101')):
            pg.evaluate("document.getElementById('n5fix')||document.querySelector('#n5vals [data-a=n5Fix]').click()")
            unit(pg)
            was = pg.evaluate(FORM)['v'][k]
            pg.fill('#n5f-' + k, v)
            # (Firefox deja para el fotograma siguiente llevar a la vista lo que fill acaba de escribir: si se guarda antes, lo mueve después; una de cada ocho baterías)
            pg.evaluate("new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))")
            pg.evaluate("(b=>{b.scrollIntoView({block:'end'});b.focus();b.click()})(document.querySelector('[data-a=n5FixSave]'))")
            pg.wait_for_timeout(200)
            f, m, see, last = pg.evaluate(where, k)
            seen.append([k, f[1] <= m[0] + 1 and see[0] <= f[0] and m[1] <= see[1] and last == [f[0], 'n5f-' + k], f, m, see, last])
            if cdp:
                cdp.send('Emulation.setPageScaleFactor', {'pageScaleFactor': 2})
                pg.wait_for_timeout(200)
                f, m, see, last = pg.evaluate(where, k)
                keys.append([k, see[1] - see[0] == 328 and see[0] <= f[0] and m[1] <= see[1], f, m, see])
                cdp.send('Emulation.setPageScaleFactor', {'pageScaleFactor': 1})
                pg.wait_for_timeout(100)
            pg.fill('#n5f-' + k, was)
        # (el iPhone coloca la pantalla según dónde está el campo al entrar en él)
        check('lleva al campo y a lo que se dice de él, ya colocados al entrar', all(x[1] for x in seen) and not pg.evaluate('window.__still'), [seen, pg.evaluate('window.__still')])
        check('y con el teclado abierto se ven los dos, también los de más abajo', all(x[1] for x in keys), keys)
        pg.context.close()

        print('En inglés y en una pantalla estrecha')
        for lang in ('en', 'es'):
            pg = nv.page(b, path, nv.Library(), errs, width=320, lang=lang)
            scan(pg)
            fix(pg, fat='12.5' if lang == 'en' else '12,5')
            unit(pg)
            f = pg.evaluate(FORM)
            save(pg)
            pg.evaluate(CLICK % '#n5vals [data-a=n5Fix]')
            again = pg.evaluate(FORM)
            pg.fill('#n5f-sat', '50')
            save(pg)
            bad = pg.evaluate(FORM)
            pg.evaluate(CLICK % '[data-a=n5FixCancel]')
            wide = pg.evaluate("(b=>b.scrollWidth-b.clientWidth)(document.getElementById('n5body'))")
            check('nada se sale y el decimal es el del idioma (%s)' % lang, f['wide'] <= 0 and wide <= 0 and again['v']['fat'] == ('12.5' if lang == 'en' else '12,5'), [f['wide'], wide, again['v']])
            if lang == 'en':
                miss = [x for x in pg.evaluate('[...window.__i18nMiss]') if any(w in x.lower() for w in ('corr', 'etiqueta', 'valor', 'grasas', 'saldrá', 'antes'))]
                check('todo traducido', bad['msg'] == "Saturated fat can't be more than total fat." and again['links'] == ['Go back to the Library values', 'Is it a different product? Create it by hand'] and not miss, [bad['msg'], again['links'], miss])
            pg.context.close()
        b.close()
    check('sin errores de página', not errs, errs[:5])
    print('\n%d correctas, %d fallan' % (len(passes), len(fails)))
    sys.exit(1 if fails else 0)


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else 'dist/pruebas/index.html')
