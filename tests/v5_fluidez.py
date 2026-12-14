"""Versión de pruebas (09-12-2026): lo que se quita solo en ella, y la fluidez de la hoja de Nutrición V5. Con el Supabase de prueba
de tests/nutricion_v5.py (aquí, además, puede retener las búsquedas y la puesta al día de los elegidos hace poco, para contestar
cuando la prueba quiera).
- Lo que se quita, solo en la versión de pruebas (la app publicada sigue igual, y se comprueba): en un día de descanso, «+ Convertir
  en día de entreno» (la tarjeta queda seguida de los atajos, «Completar descanso» sigue, y «+ Añadir ejercicio» al editar un día de
  entreno de un programa propio también: en uno predefinido, desde el 14-12, no se edita, tests/programas_fijos.py); en Nutrición, el tipo de día de la cabecera («Día de entreno» o «Día de descanso»), con «Mi nutrición» en su
  sitio y la plantilla (una sola desde el 11-12: tests/v5_plantilla.py) funcionando.
- La lista de Alimentos, por tramos: todas las filas están en la página, pero se enseñan las primeras y, al bajar o al llegar con
  el teclado, las siguientes; al volver de un alimento, la lista queda donde estaba; buscar y elegir un grupo la dejan en su
  primer tramo; cambiar la comida de destino solo pinta los habituales (la lista, lo buscado y por dónde va no se tocan).
- La Librería: «Ver más» añade sus filas sin volver a pintar las que ya estaban, deja la lista donde estaba (también mientras
  carga: el pie mide lo mismo) y lleva el foco a la primera fila nueva (o a «Reintentar» si falla); al escribir otro texto
  con una búsqueda en marcha, lo que llega de ella no se pinta (y queda guardado); al ponerse al día los elegidos hace poco,
  solo se pintan ellos (ni el buscador, ni las tarjetas, ni el foco, ni por dónde va la hoja).
- La ficha: elegir la referencia y marcar la comprobación a media ficha no la devuelven arriba, y el foco sigue en lo pulsado; el
  aviso de «Añadir» (la ficha ha cambiado) sale a la vista.

  python3 build.py && python3 build.py --pruebas && python3 tests/v5_fluidez.py [dist/pruebas/index.html] [dist/stratafit.html]
"""
import json
import os
import sys

from playwright.sync_api import sync_playwright

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import nutricion_v5 as nv  # noqa: E402  la Librería de prueba, la página y las esperas
from browser import launch  # noqa: E402

passes, fails = [], []


def check(name, cond, info=''):
    (passes if cond else fails).append(name)
    print(('  ok   ' if cond else '  FALLA'), name, ('' if cond else str(info)[:700]))


class Lib(nv.Library):
    """La de tests/nutricion_v5.py, que además retiene las llamadas de `hold` (nombres de función) hasta que la prueba las suelta."""

    def __init__(self):
        super().__init__()
        self.hold = set()
        self.parked = []

    def __call__(self, route):
        fn = route.request.url.split('/rpc/')[-1].split('?')[0]
        body = json.loads(route.request.post_data or 'null') if route.request.method == 'POST' else None
        warm = fn == 'search_foods_v2' and isinstance(body, dict) and body.get('p_query') == 'zzqx'
        if route.request.method == 'POST' and fn in self.hold and not warm:
            self.parked.append((route, body))
            return None
        return super().__call__(route)

    def free(self, n=None):
        """Contesta las retenidas (las `n` primeras, o todas), como siempre."""
        for _ in range(len(self.parked) if n is None else n):
            route, _body = self.parked.pop(0)
            super().__call__(route)


# ¿se ve? (está en la página y ocupa sitio)
SHOWN = "(e=>!!e&&e.getClientRects().length>0)(document.querySelector(%s))"
# elige un día de la semana sin ejercicios (o con ellos) y lo pinta; devuelve cuál, o -1
PICK_DAY = """(rest=>{S.tab=0;for(let i=0;i<7;i++){S.selectedWeekday=i;syncSel();R();
  if(!!document.querySelector('#app .card.hero [data-a=completeRestDay]')==rest)return i}return -1})(%s)"""
# cuántas filas de la lista de Alimentos se enseñan
SHOWN_N = "document.querySelectorAll('#rs > .item:not([hidden])').length"
# la lista de Alimentos: cuántas filas hay, cuántas se enseñan, lo que mide el contenido y por dónde va
FOODS = """(()=>{const r=[...document.querySelectorAll('#rs > .item')],b=document.getElementById('n5body');
  return {all:r.length,shown:r.filter(x=>!x.hidden).length,gaps:r.some((x,i)=>i&&!x.hidden&&r[i-1].hidden),h:b.scrollHeight,y:Math.round(b.scrollTop),view:b.clientHeight}})()"""


def main(path, prod):
    errs = []
    with sync_playwright() as p:
        b = launch(p)
        shown = lambda pg, sel: pg.evaluate(SHOWN % json.dumps(sel))

        print('La app publicada, igual')
        pg = nv.page(b, prod, Lib(), errs)
        ev = pg.evaluate
        rest = ev(PICK_DAY % 'true')
        check('en un día de descanso sigue «+ Convertir en día de entreno»', rest >= 0 and shown(pg, '#app .card.hero+button[data-a=openPicker]')
              and ev("document.querySelector('#app .card.hero+button[data-a=openPicker]').textContent.trim()") == '+ Convertir en día de entreno', str(rest))
        ev("S.tab=1;R()")
        pg.wait_for_timeout(200)
        check('y Nutrición sigue diciendo el tipo de día', shown(pg, '.nutri-day .day-type') and ev("document.querySelector('.nutri-day .day-type').textContent.trim()") in ('Día de entreno', 'Día de descanso'))
        pg.context.close()

        print('Lo que se quita en la versión de pruebas')
        lib = Lib()
        pg = nv.page(b, path, lib, errs)
        ev = pg.evaluate
        # con un programa propio: el de la cuenta de prueba es predefinido y, desde el 14-12, en uno predefinido no se edita la
        # semana (tests/programas_fijos.py)
        ev("S.ownPrograms=[{n:'Mío',plan:JSON.parse(JSON.stringify(S.plan)),t:1}];S.ownProgramIndex=0;S.plan=JSON.parse(JSON.stringify(S.plan));R()")
        today = ev("(d=>new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10))(new Date())")
        rest = ev(PICK_DAY % 'true')
        pg.wait_for_timeout(200)
        card = ev("""(()=>{const c=document.querySelector('#app .card.hero');let n=c.nextElementSibling;while(n&&!n.getClientRects().length)n=n.nextElementSibling;
          const cr=c.getBoundingClientRect(),nr=n&&n.getBoundingClientRect();
          return {gap:nr?Math.round(nr.top-cr.bottom):null,next:n?n.tagName+'.'+n.className:'',title:c.querySelector('h2').textContent.trim(),btn:c.querySelector('[data-a=completeRestDay]').textContent.trim(),
          margin:Math.round(parseFloat(getComputedStyle(c).marginBottom))}})()""")
        check('un día de descanso: su tarjeta, con «Completar descanso», y sin «+ Convertir en día de entreno»',
              rest >= 0 and card['title'] == 'Día de descanso' and card['btn'] == 'Completar descanso' and not shown(pg, '#app button[data-a=openPicker]'), str(card))
        check('tras la tarjeta van los atajos, con la separación de siempre entre tarjetas (sin el hueco del botón)',
              card['gap'] is not None and card['margin'] <= card['gap'] <= card['margin'] + 4 and 'BUTTON' not in card['next'], str(card))
        ev("A.toggleWeekView()")
        check('tampoco al editar la semana en ese día', shown(pg, '#app .card.hero [data-a=completeRestDay]') and not shown(pg, '#app button[data-a=openPicker]'))
        ev("A.toggleWeekView()")
        wd = ev("S.selectedWeekday")
        ev("document.querySelector('#app [data-a=completeRestDay]').click()")
        pg.wait_for_timeout(200)
        check('«Completar descanso» sigue haciendo lo suyo', ev("!!S.doneDays[S.week+'-'+%d]" % wd))
        train = ev(PICK_DAY % 'false')
        ev("A.toggleWeekView()")
        pg.wait_for_timeout(200)
        check('al editar un día de entreno de un programa propio, «+ Añadir ejercicio» sigue', train >= 0 and shown(pg, '#app button[data-a=openPicker]')
              and ev("document.querySelector('#app button[data-a=openPicker]').textContent.trim()") == '+ Añadir ejercicio', str(train))
        ev("document.querySelector('#app button[data-a=openPicker]').click()")
        pg.wait_for_timeout(200)
        check('y abre el buscador de ejercicios', ev("!!document.querySelector('#sh [data-u=pickerSearch]')"))
        ev("A.closeSheet();A.toggleWeekView()")
        ev("S.tab=1;R()")
        pg.wait_for_timeout(300)
        head = ev("""(()=>{const d=document.querySelector('.nutri-day'),m=d.querySelector('.my-nutrition-btn'),dr=d.getBoundingClientRect(),mr=m.getBoundingClientRect();
          return {right:Math.round(dr.right-mr.right),w:Math.round(mr.width),h:Math.round(dr.height)}})()""")
        check('Nutrición: la cabecera ya no dice el tipo de día; «Mi nutrición» sigue, a la derecha',
              not shown(pg, '.nutri-day .day-type') and shown(pg, '.nutri-day .my-nutrition-btn') and abs(head['right']) <= 1 and head['w'] == 42, str(head))
        ev("document.querySelector('.my-nutrition-btn').click()")
        pg.wait_for_timeout(250)
        check('y abre su hoja', ev("!!document.querySelector('#sh .sheet')") and ev("document.querySelector('#sh .sheet').innerText.length") > 40)
        ev("A.closeSheet()")
        pg.wait_for_timeout(250)
        kind = ev("document.querySelector('#app details.card summary').textContent.trim()")
        ev("S.meals[%s]={0:[{n:'Arroz de prueba',g:150,b:[130,28,2.7,0.3,0.4,0]}]};R();A.templateSave()" % json.dumps(today))
        tpl = ev("JSON.stringify(S.dayTemplate||{})")
        ev("S.meals[%s]={};R();A.templateApply()" % json.dumps(today))
        m = ev("S.meals[%s]" % json.dumps(today)) or {}
        check('la plantilla, que desde el 11-12 es una sola (tests/v5_plantilla.py), funciona: guardar el día y aplicarlo',
              kind == 'Plantilla' and 'Arroz de prueba' in tpl and (m.get('0') or [{}])[0].get('n') == 'Arroz de prueba', kind + ' ' + tpl[:200])
        ev("delete S.dayTemplate;S.meals[%s]={};R()" % json.dumps(today))

        print('La lista de Alimentos, por tramos')
        bottom = lambda: ev("(b=>{b.scrollTop=b.scrollHeight})(document.getElementById('n5body'))")
        yk = ev("(d=>{d.setDate(d.getDate()-1);return new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)})(new Date())")
        ev("S.meals[%s]={};S.meals[%s]={1:[{n:'Lentejas de ayer',g:200,b:[116,20,9,0.4,8,0]}]};S.frequentFoods={'Plátano':{c:3,g:120,b:[89,23,1.1,0.3,2.6,0],t:Date.now()}};R()"
           % (json.dumps(today), json.dumps(yk)))
        ev("A.n5FabAdd()")
        pg.wait_for_timeout(400)
        ev("document.getElementById('n5meal').value='0';document.getElementById('n5meal').dispatchEvent(new Event('change',{bubbles:true}))")
        f0 = ev(FOODS)
        check('al abrir: todas las filas están en la página, pero se enseñan las primeras (60), seguidas, y el contenido mide poco',
              f0['all'] > 400 and f0['shown'] == 60 and not f0['gaps'] and f0['h'] < 4500 and f0['h'] > f0['view'], str(f0))
        bottom()
        nv.until(pg, SHOWN_N + ">60", 3000)
        f1 = ev(FOODS)
        check('al bajar, el tramo siguiente (60 más), sin mover lo que se estaba viendo', f1['shown'] == 120 and not f1['gaps'] and f1['y'] > 1500, str(f1))
        ev("(r=>r[r.length-1].focus({preventScroll:true}))([...document.querySelectorAll('#rs > .item:not([hidden])')])")
        nv.until(pg, SHOWN_N + ">120", 3000)
        f2 = ev(FOODS)
        check('al llegar con el teclado a la última fila que se enseña, también', f2['shown'] == 180 and not f2['gaps'], str(f2))
        for _ in range(20):
            n = ev(SHOWN_N)
            if n >= f0['all']:
                break
            bottom()
            nv.until(pg, SHOWN_N + ">%d" % n, 3000)
        f3 = ev(FOODS)
        check('y así hasta el final: todas', f3['shown'] == f3['all'] and f3['all'] == f0['all'], str(f3))
        # otra vez desde el principio: tres tramos, a media lista, y un alimento de más abajo
        ev("A.closeSheet()")
        pg.wait_for_timeout(300)
        ev("A.n5FabAdd()")
        pg.wait_for_timeout(400)
        for n in (60, 120):
            bottom()
            nv.until(pg, SHOWN_N + ">%d" % n, 3000)
        ev("(b=>{b.scrollTop=5000})(document.getElementById('n5body'))")
        pg.wait_for_timeout(200)
        before = ev(FOODS)
        name = ev("(r=>{const x=r[130];const n=x.querySelector('span').firstChild.textContent.trim();x.click();return n})([...document.querySelectorAll('#rs > .item')])")
        pg.wait_for_timeout(300)
        picked = ev("(e=>e?e.textContent.trim():'')(document.querySelector('#n5body .n5-title'))")
        ev("document.querySelector('[data-a=n5PickBack]').click()")
        pg.wait_for_timeout(300)
        after = ev(FOODS)
        check('al volver de un alimento de más abajo, la lista queda donde estaba (las mismas filas a la vista y el mismo sitio)',
              picked == name and before['shown'] == 180 and after['shown'] == before['shown'] and abs(after['y'] - before['y']) <= 2 and before['y'] >= 4990, str([name, picked, before, after]))
        # desde arriba, que es donde está el buscador (Chromium, si la lista se acorta y vuelve a crecer, la lleva otra vez a donde estaba)
        ev("(b=>{b.scrollTop=0})(document.getElementById('n5body'))")
        pg.wait_for_timeout(150)
        ev("const i=document.querySelector('#n5body input[data-u=foodSearch]');i.value='pollo';i.dispatchEvent(new Event('input',{bubbles:true}))")
        pg.wait_for_timeout(200)
        fq = ev(FOODS)
        ev("const i=document.querySelector('#n5body input[data-u=foodSearch]');i.value='';i.dispatchEvent(new Event('input',{bubbles:true}))")
        pg.wait_for_timeout(200)
        fe = ev(FOODS)
        check('buscar enseña lo que encuentra (si es poco, todo) y, al borrar lo escrito, otra vez el primer tramo', 0 < fq['all'] < 60 and fq['shown'] == fq['all'] and fe['all'] == f0['all'] and fe['shown'] == 60, str([fq, fe]))
        ev("document.querySelector('#n5body .food-groups [data-a=foodGroup][data-i=\"0\"]').click()")
        pg.wait_for_timeout(200)
        fg = ev(FOODS)
        ev("document.querySelector('#n5body .food-groups [data-a=foodGroup][data-i=\"-1\"]').click()")
        pg.wait_for_timeout(200)
        fa = ev(FOODS)
        check('un grupo: sus filas (como mucho, el primer tramo a la vista); «Todos», otra vez el primer tramo', 0 < fg['all'] < f0['all'] and fg['shown'] == min(fg['all'], 60) and fa['shown'] == 60, str([fg, fa]))
        ev("const i=document.querySelector('#n5body input[data-u=foodSearch]');i.value='a';i.dispatchEvent(new Event('input',{bubbles:true}))")
        pg.wait_for_timeout(200)
        ev("(b=>{b.scrollTop=700})(document.getElementById('n5body'));window.__r0=document.querySelector('#rs > .item');window.__in=document.querySelector('#n5body input[data-u=foodSearch]')")
        pg.wait_for_timeout(150)
        y0 = ev("document.getElementById('n5body').scrollTop")
        hab0 = ev("document.getElementById('n5hab').offsetHeight")
        had = ev("!!document.querySelector('#n5hab [data-a=copyYesterday]')")
        ev("(s=>{s.focus({preventScroll:true});s.value='1';s.dispatchEvent(new Event('change',{bubbles:true}))})(document.getElementById('n5meal'))")
        pg.wait_for_timeout(150)
        keep = ev("({row:window.__r0.isConnected,input:window.__in.isConnected,q:window.__in.value,y:document.getElementById('n5body').scrollTop,yes:!!document.querySelector('#n5hab [data-a=copyYesterday]'),"
                  "chips:[...document.querySelectorAll('#n5hab .chip')].map(c=>c.textContent.trim()),focus:document.activeElement.id,hab:document.getElementById('n5hab').offsetHeight})")
        # si los habituales (arriba, fuera de la vista) crecen una línea, el navegador que ancla el desplazamiento lo sube lo mismo
        # para que la lista no se mueva (Chromium y el WebKit de ahora); el que no, lo deja igual: valen las dos cosas, y nada más
        grown = max(0, keep['hab'] - hab0)
        check('cambiar la comida de destino solo pinta los habituales («Repetir comida de ayer» sale para la comida que la tiene): la lista, lo buscado y por dónde va no se tocan',
              not had and keep['yes'] and keep['chips'] == ['Repetir comida de ayer', 'Plátano · 120 g'] and keep['row'] and keep['input'] and keep['q'] == 'a'
              and y0 - 2 <= keep['y'] <= y0 + grown + 2 and y0 >= 650 and keep['focus'] == 'n5meal', str([had, y0, hab0, keep]))
        ev("document.querySelector('#n5hab [data-a=frequentAdd]').click()")
        pg.wait_for_timeout(300)
        m = ev("S.meals[%s]" % json.dumps(today)) or {}
        check('y lo que se añade con un toque va a esa comida', (m.get('1') or [{}])[0].get('n') == 'Plátano' and not ev("!!document.querySelector('#sh .n5-sheet')"), str(m))
        # un alimento propio al final de la lista (por orden alfabético): borrarlo no devuelve la lista a su primer tramo
        ev("S.myFoods=(S.myFoods||[]).concat([{n:'Zzz propio de prueba',b:[100,10,5,2,1,0]}]);A.n5FabAdd()")
        pg.wait_for_timeout(400)
        for _ in range(20):
            n = ev(SHOWN_N)
            if n >= ev("document.querySelectorAll('#rs > .item').length"):
                break
            bottom()
            nv.until(pg, SHOWN_N + ">%d" % n, 3000)
        bottom()
        pg.wait_for_timeout(200)
        d0 = ev(FOODS)
        last = ev("(r=>r[r.length-1].querySelector('span').firstChild.textContent.trim())([...document.querySelectorAll('#rs > .item')])")
        ev("(r=>r[r.length-1].querySelector('.own-food-delete').click())([...document.querySelectorAll('#rs > .item')])")
        pg.wait_for_timeout(200)
        ev("document.querySelector('#dg [data-v=ownFoodDelete]').click()")
        pg.wait_for_timeout(300)
        d1 = ev(FOODS)
        check('borrar un alimento propio del final de la lista la deja donde estaba (con las filas que se enseñaban)',
              last == 'Zzz propio de prueba' and d0['shown'] == d0['all'] and d1['all'] == d0['all'] - 1 and d1['shown'] == d1['all'] and d0['y'] - d1['y'] <= 80 and d1['y'] > 5000
              and not ev("S.myFoods.some(f=>f.n=='Zzz propio de prueba')"), str([last, d0, d1]))
        ev("A.closeSheet()")
        pg.wait_for_timeout(300)

        print('La Librería')
        ev("A.n5FabAdd()")
        pg.wait_for_timeout(300)
        ev("document.querySelector('[data-a=n5Tab][data-v=lib]').click()")
        pg.wait_for_timeout(300)
        ev("document.querySelector('.n5-cat[data-v=pescado-marisco]').click()")
        nv.until(pg, "document.querySelectorAll('#n5res .n5-row').length==20", 5000)
        ev("window.__r0=document.querySelector('#n5res .n5-row');window.__q=document.getElementById('n5q');(b=>{b.scrollTop=b.scrollHeight})(document.getElementById('n5body'))")
        pg.wait_for_timeout(100)
        y0 = ev("document.getElementById('n5body').scrollTop")
        h0 = ev("document.getElementById('n5more').offsetHeight")
        lib.fail_next = True
        lib.hold = {'browse_category_v1'}
        ev("(m=>{m.focus({preventScroll:true});m.click()})(document.querySelector('#n5more [data-a=n5More]'))")
        for _ in range(60):
            if lib.parked:
                break
            pg.wait_for_timeout(50)
        pg.wait_for_timeout(150)
        wait = ev("({t:document.getElementById('n5more').innerText.trim(),h:document.getElementById('n5more').offsetHeight,y:document.getElementById('n5body').scrollTop,row:window.__r0.isConnected,"
                  "off:(b=>!!b&&b.disabled&&b.getAttribute('aria-busy')=='true')(document.querySelector('#n5more button')),act:!!document.querySelector('#n5more [data-a]')})")
        check('mientras carga la página siguiente, con la lista al final, lo que se ve no se mueve (el pie mide lo mismo: el botón, apagado y sin acción)',
              wait['t'] == 'Cargando más…' and wait['h'] == h0 and abs(wait['y'] - y0) <= 1 and wait['row'] and wait['off'] and not wait['act'] and y0 > 300, str([y0, h0, wait]))
        lib.hold = set()
        lib.free()
        nv.until(pg, "!/Cargando más/.test(document.getElementById('n5res').innerText)", 5000)
        bad = ev("({row:window.__r0.isConnected,n:document.querySelectorAll('#n5res .n5-row').length,y:document.getElementById('n5body').scrollTop,"
                 "focus:(a=>a&&a.dataset.a+':'+a.textContent.trim())(document.activeElement),more:document.querySelectorAll('#n5more').length,"
                 "style:document.getElementById('n5more').hasAttribute('style')})")
        check('si «Ver más» falla: lo dice en el pie, sin volver a pintar las filas ni moverlas, y el foco pasa a «Reintentar»',
              bad['row'] and bad['n'] == 20 and bad['focus'] == 'n5More:Reintentar' and bad['more'] == 1 and abs(bad['y'] - y0) <= 1 and not bad['style'], str([y0, bad]))
        ev("document.querySelector('#n5more [data-a=n5More]').click()")
        nv.until(pg, "document.querySelectorAll('#n5res .n5-row').length>20", 5000)
        ok = ev("({row:window.__r0.isConnected,q:window.__q.isConnected,n:document.querySelectorAll('#n5res .n5-row').length,y:document.getElementById('n5body').scrollTop,"
                "focus:(a=>a&&a.dataset.v+':'+a.dataset.i)(document.activeElement),idx:[...document.querySelectorAll('#n5res .n5-row')].every((r,i)=>r.dataset.i==i&&r.dataset.v=='browse'),"
                "end:document.getElementById('n5more').innerText.trim(),lists:document.querySelectorAll('#n5res .n5-list').length,style:!!document.querySelector('#sh .n5-sheet [style]')})")
        check('«Ver más» añade sus filas (numeradas a continuación) sin volver a pintar las que estaban ni el buscador, deja la lista donde estaba y lleva el foco a la primera nueva',
              ok['row'] and ok['q'] and ok['n'] == 35 and ok['idx'] and ok['focus'] == 'browse:20' and abs(ok['y'] - bad['y']) <= 1 and ok['lists'] == 1 and ok['end'] == 'No hay más productos en esta categoría.' and not ok['style'],
              str([bad['y'], ok]))
        ev("document.querySelector('#n5res .n5-row[data-i=\"33\"]').click()")
        nv.opened(pg)
        check('y una fila añadida abre su ficha (la suya)', 'Conserva 34' in ev("document.getElementById('n5body').innerText"), ev("document.getElementById('n5body').innerText")[:200])
        ev("document.querySelector('[data-a=n5Back]').click()")
        pg.wait_for_timeout(200)
        ev("document.querySelector('[data-a=n5CatBack]').click()")
        pg.wait_for_timeout(200)
        # una búsqueda en marcha y otro texto: lo que llega de la primera no se pinta
        typ = lambda v: ev("const i=document.getElementById('n5q');i.value=%s;i.dispatchEvent(new Event('input',{bubbles:true}))" % json.dumps(v))
        lib.hold = {'search_foods_v2'}
        s0 = len(lib.of('search_foods_v2'))
        typ('atun')
        for _ in range(60):
            if lib.parked:
                break
            pg.wait_for_timeout(50)
        ev("""window.__rows=0;window.__paints=0;window.__mo=new MutationObserver(()=>{window.__paints++;if(document.querySelector('#n5res .n5-row'))window.__rows++});
          window.__mo.observe(document.getElementById('n5res'),{childList:true,subtree:true})""")
        typ('leche')
        first = len(lib.parked)
        lib.free(1)
        for _ in range(60):
            if lib.parked:
                break
            pg.wait_for_timeout(50)
        pg.wait_for_timeout(150)
        mid = ev("({rows:window.__rows,paints:window.__paints,t:document.getElementById('n5res').innerText.trim()})")
        check('con una búsqueda en marcha, al escribir otro texto lo que llega de ella no se pinta: sigue «Buscando…», sin repintarlo',
              first == 1 and mid['rows'] == 0 and mid['paints'] == 0 and mid['t'] == 'Buscando…' and len(lib.parked) == 1 and lib.parked[0][1].get('p_query') == 'leche', str([first, mid, [x[1] for x in lib.parked]]))
        lib.hold = set()
        lib.free()
        nv.searched(pg)
        ev("window.__mo.disconnect()")
        n = len(lib.of('search_foods_v2'))
        check('la del texto de ahora sí', ev("document.querySelectorAll('#n5res .n5-row').length") == 4 and n == s0 + 2, str(n - s0))
        typ('atun')
        nv.searched(pg)
        check('y la primera quedó guardada: al volver a su texto no se pide otra vez', ev("document.querySelectorAll('#n5res .n5-row').length") == 4 and len(lib.of('search_foods_v2')) == n, str(len(lib.of('search_foods_v2')) - n))
        typ('')
        pg.wait_for_timeout(200)
        ev("A.closeSheet()")
        pg.wait_for_timeout(300)
        # los elegidos hace poco se ponen al día: solo se pintan ellos
        hist = [{'c': nv.TUNA, 'n': 'Atún de antes', 'u': 'g', 'g': 100, 'at': 1, 'v': 'g'}, {'c': nv.MILK, 'n': 'Leche de antes', 'u': 'ml', 'g': 200, 'at': 1, 'v': 'g'}]
        ev("S.foodLib=Object.assign(S.foodLib||{},{h:%s});delete S.foodLib.r" % json.dumps(hist))
        lib.hold = {'lookup_foods_v1'}
        ev("A.n5FabAdd()")
        pg.wait_for_timeout(300)
        ev("document.querySelector('[data-a=n5Tab][data-v=lib]').click()")
        for _ in range(60):
            if lib.parked:
                break
            pg.wait_for_timeout(50)
        ev("""window.__q=document.getElementById('n5q');window.__card=document.querySelectorAll('.n5-cat')[9];window.__h=document.querySelector('#n5hist .n5-row');
          (b=>{b.scrollTop=160})(document.getElementById('n5body'));window.__card.focus({preventScroll:true})""")
        pg.wait_for_timeout(100)
        y0 = ev("document.getElementById('n5body').scrollTop")
        old = ev("document.getElementById('n5hist').innerText")
        lib.hold = set()
        lib.free()
        nv.until(pg, "!!S.foodLib.r&&/Atún claro/.test(document.getElementById('n5hist').innerText)", 5000)
        h = ev("({q:window.__q.isConnected,card:window.__card.isConnected,focus:document.activeElement===window.__card,old:window.__h.isConnected,y:document.getElementById('n5body').scrollTop,"
               "t:document.getElementById('n5hist').innerText,n:document.querySelectorAll('#n5hist .n5-row').length})")
        check('los elegidos hace poco se ponen al día pintándose solo ellos: ni el buscador, ni las tarjetas, ni el foco, ni por dónde va la hoja',
              'Atún de antes' in old and y0 > 100 and h['q'] and h['card'] and h['focus'] and not h['old'] and abs(h['y'] - y0) <= 1 and 'Atún claro en aceite de oliva' in h['t'] and 'de antes' not in h['t'] and h['n'] == 2,
              str([y0, old, h]))
        ev("window.__h=document.querySelectorAll('#n5hist .n5-row')[1];window.__h.focus({preventScroll:true});delete S.foodLib.r")
        ev("S.foodLib.h[1].n='Leche de antes'")
        lib.hold = {'lookup_foods_v1'}
        ev("document.querySelector('[data-a=n5Tab][data-v=new]').click()")
        pg.wait_for_timeout(700)
        ev("(n=>{Date.now=()=>n()+7e5})(Date.now.bind(Date))")
        ev("document.querySelector('[data-a=n5Tab][data-v=lib]').click()")
        for _ in range(60):
            if lib.parked:
                break
            pg.wait_for_timeout(50)
        ev("document.querySelectorAll('#n5hist .n5-row')[1].focus({preventScroll:true})")
        lib.hold = set()
        lib.free()
        nv.until(pg, "!!S.foodLib.r&&/Leche semidesnatada/.test(document.getElementById('n5hist').innerText)", 5000)
        check('y si el foco estaba en uno de ellos, sigue en el que ocupa su sitio', ev("(a=>!!a&&a.dataset.a=='n5History'&&a.dataset.i=='1'&&/Leche semidesnatada/.test(a.innerText))(document.activeElement)"),
              ev("document.activeElement.outerHTML.slice(0,200)"))

        print('La ficha')
        typ('atun')
        nv.searched(pg)
        ev("document.querySelector('#n5res .n5-row').click()")
        nv.opened(pg)
        pg.wait_for_timeout(200)
        size = ev("(b=>({h:b.scrollHeight,view:b.clientHeight}))(document.getElementById('n5body'))")
        ev("(b=>{b.scrollTop=300})(document.getElementById('n5body'))")
        ev("(u=>{u.focus({preventScroll:true});u.click()})(document.querySelector('[data-a=n5Unit][data-v=g]'))")
        pg.wait_for_timeout(100)
        u = ev("({y:document.getElementById('n5body').scrollTop,on:document.querySelector('[data-a=n5Unit][data-v=g]').getAttribute('aria-pressed'),"
               "focus:(a=>a&&a.dataset.a+':'+a.dataset.v)(document.activeElement)})")
        check('elegir la referencia a media ficha no la devuelve arriba, y el foco sigue en el botón pulsado',
              size['h'] > size['view'] + 300 and abs(u['y'] - 300) <= 1 and u['on'] == 'true' and u['focus'] == 'n5Unit:g', str([size, u]))
        ev("(b=>{b.scrollTop=420})(document.getElementById('n5body'))")
        ev("(c=>{c.focus({preventScroll:true});c.click()})(document.querySelector('[data-c=n5Check]'))")
        pg.wait_for_timeout(100)
        c = ev("({y:document.getElementById('n5body').scrollTop,on:document.querySelector('[data-c=n5Check]').checked,focus:document.activeElement.id,add:!document.getElementById('n5add').disabled})")
        check('ni marcar la comprobación: la ficha se queda, el foco sigue en la casilla y «Añadir» queda listo',
              abs(c['y'] - 420) <= 1 and c['on'] is True and c['focus'] == 'n5chk' and c['add'] is True, str(c))
        lib.gets[nv.TUNA] = nv.got(nv.food(nv.TUNA, kcal_x10=2600), 2)
        ev("(n=>{Date.now=()=>n()+18e4})(Date.now.bind(Date))")
        ev("(b=>{b.scrollTop=b.scrollHeight})(document.getElementById('n5body'))")
        y0 = ev("document.getElementById('n5body').scrollTop")
        ev("document.getElementById('n5add').click()")
        nv.until(pg, "!!document.getElementById('n5note')", 5000)
        pg.wait_for_timeout(100)
        note = ev("""(()=>{const b=document.getElementById('n5body').getBoundingClientRect(),n=document.getElementById('n5note').getBoundingClientRect();
          return {t:document.getElementById('n5note').textContent.trim(),in:n.top>=b.top-1&&n.bottom<=b.bottom+1,y:document.getElementById('n5body').scrollTop}})()""")
        check('si la ficha ha cambiado al ir a anotarla, el aviso sale a la vista (debajo de «Añadir»), sin volver arriba',
              note['t'].startswith('La ficha ha cambiado en el servidor') and note['in'] and note['y'] > 200 and y0 > 200, str([y0, note]))
        ev("A.closeSheet()")
        check('sin errores de página', not errs, str(errs[:5]))
        pg.context.close()
        b.close()
    print(f'\n{len(passes)} correctas, {len(fails)} fallan')
    if fails:
        print('FALLAN:', *fails, sep='\n  ')
        sys.exit(1)


if __name__ == '__main__':
    ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    main(sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'dist', 'pruebas', 'index.html'), sys.argv[2] if len(sys.argv) > 2 else os.path.join(ROOT, 'dist', 'stratafit.html'))
