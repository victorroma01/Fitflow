"""Versión de pruebas: lo de después de la depuración de privacidad de la Librería (src/js/nutrition/v5/README.md), con el
Supabase de prueba de tests/nutricion_v5.py (que contesta también lookup_foods_v1 y, aquí, catalog_rev) y un Open Food Facts
de prueba (page.route). Todos los datos son inventados.
- El buscador de Open Food Facts de V5: una sola llamada a lookup_foods_v1 con los códigos tal cual llegan (sin recortarlos a 14
  cifras); lo bloqueado no se enseña y se dice; lo que está en la Librería, una sola vez, con su nombre y su marca de allí (sin
  marca si allí no la tiene) y, al tocarlo, su ficha; lo que no está, sin datos de contacto; sin un nombre que valga, «Nuevo»
  vacío; lo dudoso (un dominio suelto) se deja. Lo buscado y lo comprobado se recuerdan un rato.
- Lo que se añade de él se vuelve a mirar sin caché con su código tal cual (también uno de 18 cifras) y pasa a «Mis alimentos»
  con el texto limpio.
- Si la Librería no contesta: el texto limpio y el aviso; al añadir, no se añade sin comprobar.
- Las copias (una plantilla): una sola llamada, y lo copiado lleva el nombre de ahora de la Librería; la plantilla no cambia.
- La versión del catálogo: al subir, las cachés se vacían (la misma búsqueda vuelve a pedirse) y los elegidos hace poco se ponen
  al día en una llamada (el nombre de ahora y fuera lo que ahora está bloqueado).
- Con el servidor antes de su SQL (sin lookup_foods_v1 ni versión del catálogo), los elegidos hace poco se intentan poner al día
  una vez y no en cada repintado.
- En inglés, a 320 px y sin errores de página ni de la CSP. La app publicada no lleva nada de esto.

  python3 build.py && python3 build.py --pruebas && python3 tests/v5_codigos.py [dist/pruebas/index.html] [dist/stratafit.html]
"""
import json
import os
import re
import sys
import time

from playwright.sync_api import sync_playwright

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import nutricion_v5 as nv  # noqa: E402  la Librería de prueba, la página y las esperas
from browser import launch  # noqa: E402

passes, fails = [], []
LIBGOOD = '08410000000011'          # en la Librería (pass), sin marca allí
TWIN = '8410000000011'              # el mismo número con 13 cifras: el mismo producto de la Librería
HOLD13 = '0000987654327'            # bloqueada, guardada con 13 cifras (como la de la 10.8)
LONG18 = '255555555555555553'       # no está en la Librería; Open Food Facts lo da con 18 cifras
NONAME = '0000123400001'            # su nombre no es más que un correo
DOUBT = '0000123400002'             # un dominio suelto en el nombre: se deja
YOGUR = ['0000123400011', '0000123400012']
NUT = {'energy-kcal_100g': 400, 'carbohydrates_100g': 60, 'proteins_100g': 8, 'fat_100g': 12, 'fiber_100g': 3, 'salt_100g': 0.5}


def check(name, cond, info=''):
    (passes if cond else fails).append(name)
    print(('  ok   ' if cond else '  FALLA'), name, ('' if cond else str(info)[:700]))


class Lib(nv.Library):
    """La de tests/nutricion_v5.py, con más fichas y, si rev, catalog_rev en las respuestas que son un objeto (get_food_v1,
    lookup_food_v1 y lookup_foods_v1), como el servidor con el bloque 1."""

    def __init__(self):
        super().__init__()
        self.rev = None
        self.no_batch = False  # como el servidor sin el bloque 1: lookup_foods_v1 no existe (404 PGRST202)
        good = nv.food(LIBGOOD, name='Galletas María de prueba', brand=None, name_en='Test Maria biscuits', kcal_x10=4400, nutriscore=3)
        self.foods[LIBGOOD] = good
        self.gets[LIBGOOD] = nv.got(good, 6)
        hold = {'status': 'hold', 'scanned_code': HOLD13, 'canonical_code': HOLD13, 'auto_registration_allowed': False}
        self.foods[HOLD13.zfill(14)] = hold
        self.gets[HOLD13] = {'status': 'hold', 'canonical_code': HOLD13, 'auto_registration_allowed': False}

    def __call__(self, route):
        lib = self

        class R:
            request = route.request

            def fulfill(self, **kw):
                if lib.no_batch and route.request.url.split('?')[0].endswith('/lookup_foods_v1'):
                    kw = dict(kw, status=404, body=json.dumps({'code': 'PGRST202', 'details': None, 'hint': None,
                                                               'message': 'Could not find the function stratafit_api.lookup_foods_v1 in the schema cache'}))
                b = kw.get('body')
                if lib.rev and b and b.startswith('{'):
                    o = json.loads(b)
                    if 'code' not in o or 'items' in o:
                        o['catalog_rev'] = lib.rev
                        kw['body'] = json.dumps(o)
                return route.fulfill(**kw)

            def abort(self, *a):
                return route.abort(*a)
        return super().__call__(R())


def off_hits(q):
    """Lo que contesta el Open Food Facts de prueba a cada búsqueda."""
    p = lambda code, name, brands='', ns='c': {'code': code, 'product_name': name, 'brands': brands, 'nutriments': NUT, 'nutriscore_grade': ns}
    if q.startswith('galletas'):
        return [p(TWIN, 'Galletas María info@ejemplo-prueba.es', 'Marca Vieja, Otra'), p(LIBGOOD, 'Galletas María', 'Marca Vieja'),
                p(HOLD13, 'Producto bloqueado de prueba www.privado-prueba.es', 'Marca privada'), p(LONG18, 'Pan de leña - Tel. 600 11 22 33', 'Horno de prueba'),
                p(NONAME, 'contacto@ejemplo-prueba.es', ''), p(DOUBT, 'Hello.com Snacks de prueba', 'Hello.com'), p('', 'Sin código de prueba', 'Marca sin código')]
    if q.startswith('yogur'):
        return [p(YOGUR[0], 'Yogur natural de prueba', 'Lácteos de prueba'), p(YOGUR[1], 'Yogur griego de prueba @yogur_prueba', 'Lácteos de prueba')]
    return []


def main(path, prod):
    errs = []
    off_calls = []

    def off(route):
        u = route.request.url
        off_calls.append(u)
        m = re.search(r'[?&](?:q|search_terms)=([^&]*)', u)
        q = re.sub(r'\+|%20', ' ', m.group(1)).lower() if m else ''
        hits = off_hits(q)
        body = {'hits': hits} if 'search.openfoodfacts.org' in u else {'products': hits}
        route.fulfill(status=200, headers={'Access-Control-Allow-Origin': '*', 'Content-Type': 'application/json'}, body=json.dumps(body))

    with sync_playwright() as p:
        b = launch(p)
        html0 = open(prod, encoding='utf-8').read()
        check('la app publicada no lleva nada de esto', 'lookup_foods_v1' not in html0 and 'n5OffPick' not in html0 and 'catalog_rev' not in html0)

        def open_app(lib, lang='es', width=390):
            pg = nv.page(b, path, lib, errs, width=width, lang=lang)
            pg.context.route(re.compile(r'^https://(search|world)\.openfoodfacts\.org/'), off)
            pg.evaluate("S.tab=1;R()")
            pg.wait_for_timeout(300)
            return pg

        def off_search(pg, q, meal='0'):
            ev = pg.evaluate
            ev("A.n5FabAdd()")
            pg.wait_for_timeout(250)
            ev("document.getElementById('n5meal').value=%s;document.getElementById('n5meal').dispatchEvent(new Event('change',{bubbles:true}))" % json.dumps(meal))
            ev("document.querySelector('[data-a=n5Tab][data-v=lib]').click()")
            pg.wait_for_timeout(250)
            ev("document.querySelector('[data-a=n5OldSearch]').click()")
            pg.wait_for_timeout(250)
            ev("const i=document.getElementById('f2q');i.value=%s;document.querySelector('[data-a=searchFoodOnline]').click()" % json.dumps(q))
            return nv.until(pg, "(e=>!!e&&!!e.innerText.trim()&&!/Buscando|Searching|tarda/.test(e.innerText))(document.getElementById('rs'))", 8000)

        rs = lambda pg: pg.evaluate("document.getElementById('rs').innerText")
        toast = lambda pg: pg.evaluate("document.getElementById('tt').textContent")
        today = None

        print('El buscador de Open Food Facts (V5)')
        lib = Lib()
        pg = open_app(lib)
        ev = pg.evaluate
        today = ev("(d=>new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10))(new Date())")
        ok = off_search(pg, 'galletas')
        t = rs(pg)
        batch = lib.of('lookup_foods_v1')
        check('una sola llamada a la Librería con todos los códigos tal cual (13, 14 y 18 cifras, sin recortar), y ninguna ficha',
              ok and len(batch) == 1 and batch[0]['body']['p_codes'] == [TWIN, LIBGOOD, HOLD13, LONG18, NONAME, DOUBT] and not lib.of('get_food_v1') and not lib.of('lookup_food_v1'),
              str([c['body'] for c in batch]) + t[:300])
        rows = ev("[...document.querySelectorAll('#rs [data-a=n5OffPick]')].map(e=>e.innerText.replace(/\\s+/g,' ').trim())")
        check('lo que está en la Librería, una sola vez, con su nombre de allí y sin la marca de Open Food Facts (allí no tiene)',
              sum('Galletas María de prueba' in r for r in rows) == 1 and 'Marca Vieja' not in t and any(r.startswith('Galletas María de prueba Librería') for r in rows), str(rows))
        check('lo bloqueado no se enseña (ni su nombre ni su marca) y se dice', 'Producto bloqueado' not in t and 'Marca privada' not in t and 'privado-prueba' not in t
              and 'Un resultado no se enseña: está bloqueado en la Librería.' in t, t)
        check('lo que no está, sin datos de contacto; lo dudoso (un dominio suelto) se deja', 'Pan de leña (Horno de prueba)' in t and '600 11 22 33' not in t and 'Tel.' not in t
              and 'info@' not in t and 'contacto@' not in t and 'Hello.com Snacks de prueba (Hello.com)' in t, t)
        check('sin un nombre que valga, se dice; y lo que no tiene código se enseña igual', 'Producto sin un nombre que se pueda usar' in t and 'Sin código de prueba (Marca sin código)' in t
              and len(rows) == 5, str(rows))
        # su ficha de la Librería
        ev("[...document.querySelectorAll('#rs [data-a=n5OffPick]')].find(e=>e.innerText.includes('Galletas María de prueba')).click()")
        nv.opened(pg)
        body = ev("document.getElementById('n5body').innerText")
        g = lib.of('lookup_food_v1')
        check('al tocar lo que está en la Librería se abre su ficha (lookup_food_v1 con su código tal cual, el primero de los dos), con su referencia por confirmar',
              len(g) == 1 and g[0]['body'] == {'p_code': TWIN} and not lib.of('get_food_v1') and 'Galletas María de prueba' in body and 'Marca Vieja' not in body
              and ev("!!document.querySelector('#sh .n5-sheet [data-a=n5Back]')"), str(g) + body[:300])
        ev("A.n5Back()")
        pg.wait_for_timeout(200)
        check('«Volver» desde esa ficha lleva a la Librería', ev("(e=>!!e&&e.getAttribute('aria-selected')=='true')(document.querySelector('[data-a=n5Tab][data-v=lib]'))"))
        ev("A.closeSheet()")
        # otra vez lo mismo: de lo recordado (ni Open Food Facts ni la Librería)
        n_off, n_b = len(off_calls), len(lib.of('lookup_foods_v1'))
        off_search(pg, 'galletas')
        check('la misma búsqueda otra vez: lo buscado y lo comprobado se recuerdan (ninguna llamada)', len(off_calls) == n_off and len(lib.of('lookup_foods_v1')) == n_b,
              str(len(off_calls) - n_off) + ' ' + str(len(lib.of('lookup_foods_v1')) - n_b))
        # añadir lo que no está: se mira otra vez por su código tal cual (18 cifras), sin caché
        l0 = len(lib.of('lookup_food_v1'))
        n0 = len(ev("(S.meals[%s]||{})['0']||[]" % json.dumps(today)))
        ev("[...document.querySelectorAll('#rs [data-a=n5OffPick]')].find(e=>e.innerText.includes('Pan de leña')).click()")
        pg.wait_for_timeout(300)
        ev("document.querySelector('[data-a=addFood]').click()")
        nv.until(pg, "!document.querySelector('#sh .sheet')||/^(No se puede|Este producto)/.test(document.getElementById('tt').textContent)", 5000)
        pg.wait_for_timeout(200)
        m0 = ev("(S.meals[%s]||{})['0']||[]" % json.dumps(today))
        mine = ev("(S.myFoods||[]).find(f=>f.ean==%s)" % json.dumps(LONG18))
        check('al añadir lo que no está: se mira otra vez sin caché con su código de 18 cifras y se anota sin el teléfono',
              [c['body'] for c in lib.of('lookup_food_v1')[l0:]] == [{'p_code': LONG18}] and len(m0) == n0 + 1 and m0[-1]['n'] == 'Pan de leña (Horno de prueba)',
              str(lib.of('lookup_food_v1')[l0:]) + str(m0[-1:]) + toast(pg))
        check('y pasa a «Mis alimentos» con el texto limpio y su código entero', bool(mine) and mine['n'] == 'Pan de leña (Horno de prueba)', str(mine))
        # sin un nombre que valga: «Nuevo», vacío
        off_search(pg, 'galletas')
        ev("[...document.querySelectorAll('#rs [data-a=n5OffPick]')].find(e=>e.innerText.includes('Producto sin un nombre')).click()")
        pg.wait_for_timeout(400)
        check('sin un nombre que valga: lo dice y abre «Nuevo», vacío (no copia nada)',
              toast(pg) == 'Este producto no tiene un nombre que se pueda usar: créalo a mano en «Nuevo».'
              and ev("document.querySelector('[data-a=n5Tab][data-v=new]').getAttribute('aria-selected')") == 'true'
              and ev("[...document.querySelectorAll('#n5body input')].every(i=>!i.value||i.value=='0')"), toast(pg))
        ev("A.closeSheet()")
        # si la Librería no contesta: el texto limpio, el aviso y, al añadir, no se añade
        lib.mode = 'server'
        off_search(pg, 'yogur')
        t = rs(pg)
        check('si la Librería no contesta: se enseña limpio y se dice que no se ha podido comprobar', 'Yogur griego de prueba (Lácteos de prueba)' in t and '@yogur' not in t
              and 'No se ha podido comprobar en la Librería: al añadir uno, se comprobará.' in t, t)
        n0 = len(ev("(S.meals[%s]||{})['0']||[]" % json.dumps(today)))
        ev("document.querySelector('#rs [data-a=n5OffPick]').click()")
        pg.wait_for_timeout(300)
        ev("document.querySelector('[data-a=addFood]').click()")
        nv.until(pg, "/^No se ha podido/.test(document.getElementById('tt').textContent)", 5000)
        check('y al añadir uno sin poder comprobarlo, no se añade', toast(pg) == 'No se ha podido comprobar este producto en la Librería. Inténtalo dentro de un momento.'
              and len(ev("(S.meals[%s]||{})['0']||[]" % json.dumps(today))) == n0, toast(pg))
        lib.mode = 'ok'
        ev("A.closeSheet()")

        print('Las copias y la versión del catálogo')
        old = {'n': 'Galletas viejas info@ejemplo-prueba.es (Marca Vieja)', 'g': 30, 'b': [440, 60, 8, 12, 3, 0.5], 'src': 'off', 'c': LIBGOOD, 'q': 'pass', 'u': 'g'}
        ev("S.meals[%s]={};S.mealTemplates={t:{'0':[%s]},r:{'0':[%s]}};saveState('core')" % (json.dumps(today), json.dumps(old), json.dumps(old)))
        b0 = len(lib.of('lookup_foods_v1'))
        ev("A.templateApply()")
        nv.until(pg, "document.getElementById('tt').textContent.startsWith('Plantilla aplicada')", 5000)
        pg.wait_for_timeout(200)
        got = ev("(S.meals[%s]||{})['0']||[]" % json.dumps(today))
        bt = lib.of('lookup_foods_v1')[b0:]
        check('una plantilla: una sola llamada sin caché, y lo copiado lleva el nombre de ahora de la Librería (sin la marca vieja)',
              len(bt) == 1 and bt[0]['body']['p_codes'] == [LIBGOOD] and len(got) == 1 and got[0]['n'] == 'Galletas María de prueba', str(bt) + str(got))
        check('la plantilla guardada no cambia', ev("S.mealTemplates.t['0'][0].n") == old['n'])
        ev("S.mealTemplates={};S.meals[%s]={}" % json.dumps(today))
        # la versión del catálogo: rev 1 → buscar en la Librería (se guarda) → rev 2 → la misma búsqueda vuelve al servidor
        hist = [{'c': LIBGOOD, 'n': 'Galletas viejas info@ejemplo-prueba.es', 'u': 'g', 'g': 30, 'at': 1, 'v': 'g'},
                {'c': HOLD13, 'n': 'Bloqueada de prueba', 'u': 'g', 'g': 10, 'at': 1, 'v': 's'},
                {'c': nv.TUNA, 'n': 'Atún viejo', 'u': 'g', 'g': 80, 'at': 1, 'v': 'g'}]
        lib.rev = 1
        ev("S.foodLib=Object.assign(S.foodLib||{},{h:%s,r:1})" % json.dumps(hist))
        ev("A.n5FabAdd()")
        pg.wait_for_timeout(200)
        ev("document.querySelector('[data-a=n5Tab][data-v=lib]').click()")
        pg.wait_for_timeout(200)
        typ = lambda v: ev("const i=document.getElementById('n5q');i.value=%s;i.dispatchEvent(new Event('input',{bubbles:true}))" % json.dumps(v))
        typ('atún')
        nv.searched(pg)
        s0 = len(lib.of('search_foods_v2'))
        ev("document.querySelector('#n5res [data-a=n5Open]').click()")
        nv.opened(pg)
        ev("A.n5Back()")
        typ('')
        pg.wait_for_timeout(500)
        typ('atún')
        nv.searched(pg)
        check('con la misma versión, la búsqueda sale de lo guardado', len(lib.of('search_foods_v2')) == s0 and ev("S.foodLib.r") == 1, str(len(lib.of('search_foods_v2')) - s0))
        lib.rev = 2
        b0 = len(lib.of('lookup_foods_v1'))
        # otra ficha, que no está en la caché: su respuesta trae la versión nueva
        ev("document.querySelectorAll('#n5res [data-a=n5Open]')[1].click()")
        nv.opened(pg)
        ev("A.n5Back()")
        nv.until(pg, "S.foodLib.r==2", 5000)
        typ('')
        pg.wait_for_timeout(500)
        typ('atún')
        nv.searched(pg)
        check('al subir la versión (2), lo guardado se olvida: la misma búsqueda vuelve a pedirse', len(lib.of('search_foods_v2')) == s0 + 1, str(len(lib.of('search_foods_v2')) - s0))
        h = ev("S.foodLib.h.map(x=>[x.c,x.n])")
        bt = lib.of('lookup_foods_v1')[b0:]
        check('y los elegidos hace poco se ponen al día en una llamada: el nombre de ahora y fuera lo bloqueado', len(bt) == 1 and sorted(bt[0]['body']['p_codes']) == sorted([LIBGOOD, HOLD13, nv.TUNA])
              and h == [[LIBGOOD, 'Galletas María de prueba'], [nv.TUNA, 'Atún claro en aceite de oliva (Calvo)']] and ev("S.foodLib.r") == 2, str(bt) + str(h))
        ev("A.n5Back();A.n5Tab&&0")
        typ('')
        pg.wait_for_timeout(300)
        hl = ev("(e=>e?e.innerText:'')(document.getElementById('n5body'))")
        check('en «Elegidos hace poco» se ve el nombre nuevo y no lo bloqueado', 'Galletas María de prueba' in hl and 'Bloqueada de prueba' not in hl and 'info@' not in hl, hl[:300])
        ev("A.closeSheet()")
        check('sin errores de página ni de la CSP', not errs and not ev("window.__csp||0"), str(errs[:5]) + str(ev("window.__csp||0")))
        pg.context.close()

        print('En inglés y a 320 px')
        lib = Lib()
        pg = open_app(lib, lang='en', width=320)
        ev = pg.evaluate
        off_search(pg, 'galletas')
        t = rs(pg)
        check('en inglés: la etiqueta y los avisos', 'Library' in t and "One result isn't shown: it's blocked in the Library." in t and 'Product without a usable name' in t
              and 'Test Maria biscuits' in t, t)
        check('a 320 px, sin desbordar', ev("(e=>e.scrollWidth<=e.clientWidth+1)(document.querySelector('#sh .sheet')||document.body)"))
        # el servidor antes de su SQL (sin lookup_foods_v1 ni versión del catálogo): los elegidos hace poco se intentan poner al día
        # una vez, no en cada repintado
        ev("A.closeSheet()")
        lib.no_batch = True
        hist = [{'c': LIBGOOD, 'n': 'Old biscuits', 'u': 'g', 'g': 30, 'at': 1, 'v': 'g'}, {'c': nv.TUNA, 'n': 'Old tuna', 'u': 'g', 'g': 80, 'at': 1, 'v': 'g'}]
        ev("S.foodLib=Object.assign(S.foodLib||{},{h:%s});delete S.foodLib.r" % json.dumps(hist))
        b0 = len(lib.of('lookup_foods_v1'))
        ev("A.n5FabAdd()")
        pg.wait_for_timeout(200)
        ev("document.querySelector('[data-a=n5Tab][data-v=lib]').click()")
        pg.wait_for_timeout(400)
        for v in ('tuna', '', 'tun', ''):
            ev("const i=document.getElementById('n5q');i.value=%s;i.dispatchEvent(new Event('input',{bubbles:true}))" % json.dumps(v))
            pg.wait_for_timeout(700)
        bt = lib.of('lookup_foods_v1')[b0:]
        check('con el servidor antes de su SQL (sin lote ni versión), los elegidos hace poco se intentan una vez y no en cada repintado',
              len(bt) == 1 and sorted(bt[0]['body']['p_codes']) == sorted([LIBGOOD, nv.TUNA]) and not ev("S.foodLib.r")
              and ev("S.foodLib.h.map(x=>x.n)") == ['Old biscuits', 'Old tuna'], str([x['body'] for x in bt]) + str(ev("S.foodLib.r")))
        lib.no_batch = False
        ev("A.closeSheet()")
        check('sin textos sin traducir', not ev("[...(window.__i18nMiss||[])].filter(x=>/Librería|bloquead|comprobar|nombre que se pueda/.test(x)).length"),
              str(ev("[...(window.__i18nMiss||[])]")[:10]))
        check('sin errores de página ni de la CSP (inglés)', not errs and not ev("window.__csp||0"), str(errs[:5]))
        pg.context.close()
        b.close()
    print(f'\n{len(passes)} correctas, {len(fails)} fallan')
    if fails:
        print('FALLAN:', *fails, sep='\n  ')
        sys.exit(1)


if __name__ == '__main__':
    ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    main(sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'dist', 'pruebas', 'index.html'), sys.argv[2] if len(sys.argv) > 2 else os.path.join(ROOT, 'dist', 'stratafit.html'))
