"""Versión de pruebas (30-12-2026): los productos de la Librería que corrigen los usuarios los verifica la administración (src/js/nutrition/verificar), con
la Librería de prueba de tests/nutricion_v5.py y dos móviles o más con la misma nube.
Lo principal, también con el emulador de Firebase, que aplica las reglas de verdad (la CI, «Reglas y nube»; las reglas, una a una, en
tests/rules.test.mjs):
- Un usuario corrige un producto: le vale desde ese momento y se envía a revisar, con lo que había, lo que pone su etiqueta y el usuario con el que firma.
- La administración lo ve en Perfil y en Administración → Productos por revisar, con lo que dice la Librería debajo de cada valor que cambia. Lo compara,
  cambia lo que haga falta y lo verifica: sale así para todos, y su propuesta queda resuelta y se borra.
- Un producto verificado ya no lo corrige nadie más, ni la app ni las reglas dejan: solo se puede pedir que se revise, y mientras no cambia nada.
- La administración rechaza una petición con una explicación, que le llega a quien la envió. Y desde la ficha de un producto, lo verifica o le quita la
  verificación, y vuelve a la ficha.
Y con el Firebase de prueba:
- Lo que no puede ser no se guarda: ni lo que pasa de su tope, ni una parte mayor que el todo, ni unas kcal que no salen de sus grasas, hidratos y
  proteínas (los kJ). Lo raro se pregunta antes. Y hay que decir si es por 100 g o por 100 ml.
- Sin conexión, la propuesta espera y sale al volver la red. Con diez en revisión, la siguiente espera a que haya hueco. La misma cambiada va a su hueco.
  «Volver a los valores de la Librería» la retira.
- Dos usuarios con el mismo producto: la administración elige qué propuesta mira y resuelve las dos a la vez. Si alguien cambia la suya entretanto, el
  producto se verifica y la nueva queda por revisar.
- «Borrar todo» y «Eliminar cuenta» también borran lo que se haya propuesto. La app publicada no lleva nada de esto.
- La Política de privacidad lo cuenta (desde la 1.0.7), en los dos idiomas. En inglés, todo traducido, y en 320 px nada se sale.

  python3 build.py && python3 build.py --pruebas && python3 tests/verificar.py [dist/pruebas/index.html] [dist/stratafit.html]
  python3 build.py --emulador --pruebas && SF_CLOUD=emulador python3 tests/verificar.py   (dentro de firebase emulators:exec)
"""
import json
import os
import re
import sys
import time

from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import contacto as ct  # noqa: E402  los móviles, el Firebase de prueba y el emulador
import nutricion_v5 as nv  # noqa: E402  la Librería de prueba
import v5_corregir as vc  # noqa: E402  escanear, escribir en el formulario y guardarlo
from borrado import APP, delete_ready, go  # noqa: E402  borrar desde la app
from browser import launch  # noqa: E402
from contacto import wait  # noqa: E402
from fakefb import PROJECT  # noqa: E402

ROOT = os.path.dirname(HERE)
EMU = ct.EMU
if EMU:
    from cloud import EmuFirebase
TUNA = nv.TUNA.lstrip('0')
passes, fails = [], []
VERIFIED = 'foodVerified/index'
CLICK, TABLE, TOAST = vc.CLICK, vc.TABLE, vc.TOAST
TAGS = "[...document.querySelectorAll('#n5body .n5-tags .n5-tag')].map(e=>e.innerText.trim())"
NOTE = "(e=>e?e.innerText.replace(/\\s+/g,' ').trim():'')(document.querySelector('#n5vals .n5-legend'))"
BUTTON = "(e=>e?e.innerText.trim():'')(document.querySelector('#n5vals [data-a=n5Fix]'))"
DIALOG = "document.getElementById('dg').innerText.replace(/\\s+/g,' ').trim()"
# la página de la administración: el título, de quién es, lo que hay debajo de cada valor, los campos, los botones y si algo se sale
PAGE = """(e=>{const p=e&&e.closest('.sheet');return e&&{title:p.querySelector('h1').innerText,of:e.querySelector('b').innerText,warn:(x=>x?x.innerText:'')(e.querySelector('.n5-warn')),
  notes:[...e.querySelectorAll('th small')].map(x=>x.innerText),v:Object.fromEntries([...e.querySelectorAll('.n5-table input')].map(i=>[i.id.slice(4),i.value])),unit:(x=>x?x.innerText.trim():'')(e.querySelector('#lfunit [aria-pressed=true]')),
  who:[...p.querySelectorAll('.fv-who button')].map(b=>[b.innerText,b.getAttribute('aria-pressed')]),b:[...e.querySelectorAll('button')].map(b=>b.innerText.trim()).slice(2),
  link:p.querySelector('a[target]').href,wide:p.scrollWidth-p.clientWidth}})(document.getElementById('fvone'))"""


def check(name, cond, info=''):
    (passes if cond else fails).append(name)
    print(('  ok   ' if cond else '  FALLA'), name, ('' if cond else str(info)[:900]))


class Phones(ct.Phones):
    """Los móviles de la prueba, con la Librería de prueba."""
    def __init__(self, browser, fb, path):
        super().__init__(browser, fb, path)
        self.lib = nv.Library()
        put = fb.install

        def install(ctx):
            put(ctx)
            ctx.route(nv.SUPA + '/**', self.lib)
        fb.install = install

    def later(self, pg, minutes=11):
        """Pasa el rato que deja la app entre una consulta y otra (con 361 minutos, también para los productos verificados), y se sincroniza."""
        pg.evaluate("m=>{const n=Date.now.bind(Date);Date.now=()=>n()+m*6e4;syncNow()}", minutes)
        pg.wait_for_timeout(1800 if EMU else 1000)

    def correct(self, pg, unit='g', code=vc.SCAN, sure=True, **values):
        """Escanea, escribe esos valores y guarda; con `sure`, contesta que sí si se pregunta. Devuelve lo que se ha preguntado."""
        vc.scan(pg, code)
        vc.fix(pg, **values)
        if unit:
            pg.evaluate(CLICK % ('[data-a=labelUnit][data-v=%s]' % unit))
        vc.save(pg)
        ask = pg.evaluate(DIALOG)
        if ask and sure:
            self.answer(pg)
        pg.wait_for_timeout(1200 if EMU else 500)
        return ask

    def answer(self, pg):
        """El botón principal de la ventana que hay."""
        pg.evaluate("document.querySelector('#dg button.primary').click()")
        pg.wait_for_timeout(1200 if EMU else 500)

    def reviews(self, pg):
        """Administración → Productos por revisar: lo que dice su fila en Perfil, la entrada y la lista."""
        self.profile(pg)
        row = pg.evaluate("(e=>e?e.innerText.replace(/\\s+/g,' ').trim():'')(document.querySelector('#app [data-a=openAdmin]'))")
        pg.evaluate('A.openAdmin()')
        wait(pg, "!!document.querySelector('[data-a=openFoodReviews]')")
        pg.wait_for_timeout(1200 if EMU else 500)
        self.shut(pg)
        count = pg.evaluate("document.getElementById('fvn').innerText")
        pg.click('[data-a=openFoodReviews]')
        wait(pg, "!!document.getElementById('fvlist')&&!/Cargando|Loading/.test(document.getElementById('sh').innerText)")
        pg.wait_for_timeout(1200 if EMU else 500)
        return row, count, pg.evaluate("[...document.querySelectorAll('.fv-row')].map(e=>[e.querySelector('b').innerText,...[...e.querySelectorAll('small')].map(x=>x.innerText),(x=>x?x.innerText:'')(e.querySelector('.status-pill'))])")

    def open(self, pg, i=0):
        """De la lista, el producto `i`."""
        pg.evaluate("i=>document.querySelectorAll('[data-a=fvOpen]')[i].click()", i)
        pg.wait_for_timeout(500)
        return pg.evaluate(PAGE)

    def verify(self, pg):
        """«Verificar», y que sí."""
        pg.evaluate(CLICK % '[data-a=fvSave]')
        pg.wait_for_timeout(300)
        ask = pg.evaluate(DIALOG)
        if ask:
            self.answer(pg)
            pg.wait_for_timeout(700)
        return ask


def proposal(fb, a, slot=0):
    return fb.data('foodReviews/%s-%d' % (a['uid'], slot))


def verified(fb, code=TUNA):
    """Lo verificado de ese producto: sus ocho valores y su referencia, o None."""
    line = ((fb.data(VERIFIED) or {}).get('p') or {}).get(code)
    return line and [int(x) for x in line.split(',')][:9]


def raw(pg, writes):
    """Cada escritura, sin pasar por la app y con la sesión de ese móvil: [ruta, campos (None: borrar) y, si no es entero, qué campos]. Devuelve el estado
    de cada respuesta."""
    base, project = (EmuFirebase.FS, EmuFirebase.P) if EMU else ('https://firestore.googleapis.com', PROJECT)
    root = 'projects/%s/databases/(default)/documents' % project
    body = []
    for path, data, *mask in writes:
        w = {'delete': root + '/' + path} if data is None else {'update': {'name': root + '/' + path, 'fields': {k: ct.enc(v) for k, v in data.items()}}}
        body.append(dict(w, updateMask={'fieldPaths': mask[0]}) if mask else w)
    return pg.evaluate("""async ([url,all])=>{const out=[];for(const w of all)out.push((await fetch(url,{method:'POST',headers:{Authorization:'Bearer '+account.it,'Content-Type':'application/json'},body:JSON.stringify({writes:[w]})})).status);return out}""",
                       [base + '/v1/' + root + ':commit', body])


def put_proposal(fb, a, slot, code, st='p', **more):
    """Deja en la nube una propuesta de la cuenta `a`."""
    d = {'uid': a['uid'], 'u': ('@' if a['email'] else '') + a['u'], 'c': code, 'n': 'Producto ' + code[-2:], 'b': 'Marca', 'g': 'g', 'l': [2450, 1700, -1, 0, -1, -1, 2400, 100],
         'p': [2100, 1250, -1, 0, -1, -1, 2400, 100], 'k': 'c', 'at': 1000 + slot, 'st': st, **more}
    fb.put('foodReviews/%s-%d' % (a['uid'], slot), {k: ct.enc(v) for k, v in d.items()})


def core(k, mia, ana, adm):
    """Lo principal: también con el emulador, que aplica las reglas de verdad."""
    print('Un usuario corrige y la administración verifica')
    fb = k.fb
    c1, p1 = k.phone(mia)
    c2, p2 = k.phone(adm)
    k.correct(p1, kcal='215', fat='12,5')
    d = proposal(fb, mia)
    check('al corregir un producto, le vale desde ese momento y se envía a revisar', p1.evaluate(TABLE).get('Energía') == 'Antes: 245 kcal 215 kcal' and p1.evaluate(TAGS)[0] == 'Sin alertas detectadas'
          and p1.evaluate(NOTE) == 'Lo resaltado lo has corregido tú. Lo estamos revisando: cuando esté verificado, saldrá así para todos.', [p1.evaluate(TABLE), p1.evaluate(NOTE)])
    check('en la nube: el producto, lo que había, lo que pone su etiqueta y con qué usuario firma; nada más', d and {x: d[x] for x in d if x != 'at'} == {
          'uid': mia['uid'], 'u': '@mia_2', 'c': TUNA, 'n': 'Atún claro en aceite de oliva', 'b': 'Calvo', 'g': 'g', 'l': [2450, 1700, -1, 0, -1, -1, 2400, 100], 'p': [2150, 1250, -1, 0, -1, -1, 2400, 100],
          'k': 'c', 'st': 'p'} and d['at'] > 0, d)
    k.later(p2)
    row, count, L = k.reviews(p2)
    check('la administración lo ve en Perfil, en Administración y en la lista', '1 producto por revisar' in row and count == '1 por revisar' and len(L) == 1 and L[0][:2] == ['Atún claro en aceite de oliva', 'Calvo']
          and L[0][2].startswith('Cambian 2 valores · @mia_2 · ') and L[0][3] == '', [row, count, L])
    g = k.open(p2)
    check('el producto se abre con lo que propone en los campos y, debajo de lo que cambia, lo que dice la Librería', g and g['title'] == 'Atún claro en aceite de oliva' and g['of'] == 'Lo que propone @mia_2' and g['unit'] == 'Por 100 g'
          and g['v'] == {'kcal': '215', 'fat': '12,5', 'sat': '', 'carbs': '0', 'sugar': '', 'fiber': '', 'protein': '24', 'salt': '1'} and g['notes'] == ['Librería: 245 kcal', 'Librería: 17 g'] and not g['warn'] and not g['who']
          and g['b'] == ['Verificar', 'Rechazar'] and g['link'] == 'https://world.openfoodfacts.org/product/' + TUNA.zfill(13), g)
    p2.fill('#n5f-sat', '2,1')
    ask = k.verify(p2)
    check('cambia lo que haga falta, confirma y queda verificado, con lo que ha puesto', 'los usuarios ya no podrán cambiarlos' in ask and verified(fb) == [2150, 1250, 210, 0, -1, -1, 2400, 100, 1]
          and (proposal(fb, mia) or {}).get('st') == 'v' and p2.evaluate(TOAST) == 'Verificado: ya sale así para todos', [ask, fb.data(VERIFIED), proposal(fb, mia), p2.evaluate(TOAST)])
    check('y vuelve a la lista, ya sin él', p2.evaluate("!!document.getElementById('fvlist')&&!document.querySelector('.fv-row')&&/No hay nada por revisar/.test(document.getElementById('sh').innerText)"), p2.evaluate("document.getElementById('sh').innerText"))

    print('Un producto verificado')
    k.later(p1)
    said = p1.evaluate(TOAST)
    t = p1.evaluate(TABLE)
    check('a quien lo corrigió se le dice, y la ficha que tenía abierta sale ya verificada, con lo que puso la administración', said == 'Verificado: «Atún claro en aceite de oliva» ya sale así para todos' and p1.evaluate(TAGS)[0] == 'Verificado'
          and t.get('Energía') == '215 kcal' and t.get('Grasas') == '12,5 g' and t.get('de las cuales saturadas') == '2,1 g' and p1.evaluate(NOTE).startswith('Valores verificados por StrataFit el ') and p1.evaluate(BUTTON) == 'Pedir revisión', [said, p1.evaluate(TAGS), t, p1.evaluate(NOTE)])
    check('lo resuelto se borra de la nube', proposal(fb, mia) is None, proposal(fb, mia))
    c3, p3 = k.phone(ana)
    k.later(p3)
    vc.search(p3, 'atun')
    rows = p3.evaluate("[...document.querySelectorAll('#n5res .n5-row')].map(r=>r.innerText.replace(/\\s+/g,' ').trim())")
    check('a los demás les sale igual en las listas, con «Verificado»', any('Atún claro' in x and '215 kcal · por 100 g' in x and 'Verificado' in x for x in rows) and any('Atún al natural' in x and 'Verificado' not in x for x in rows), rows)
    vc.scan(p3)
    p3.evaluate("(e=>{e.value='200';e.dispatchEvent(new Event('input',{bubbles:true}))})(document.getElementById('n5qty'))")
    check('y al escanearlo: verificado, sin nada que comprobar, y se anota con un toque', p3.evaluate(TAGS)[0] == 'Verificado' and not p3.evaluate("document.querySelector('[data-c=n5Check]')||document.querySelector('[data-a=n5Unit]')")
          and not p3.evaluate("document.getElementById('n5add').disabled") and '430 kcal' in p3.evaluate("document.getElementById('n5pv').innerText"), [p3.evaluate(TAGS), p3.evaluate("document.getElementById('n5pv').innerText")])
    p3.evaluate(CLICK % '#n5add')
    p3.wait_for_timeout(600)
    it = p3.evaluate("Object.values(S.meals[dayKey(new Date())]||{}).flat().pop()")
    check('lo anotado lleva lo verificado', it and it['b'] == [215, 0, 24, 12.5, None, 1] and it['g'] == 200 and it['q'] == 'pass' and 'fx' not in it, it)
    vc.scan(p3)
    p3.evaluate(CLICK % '#n5vals [data-a=n5Fix]')
    head = p3.evaluate("document.querySelector('#n5fix').innerText")
    p3.fill('#n5f-kcal', '205')
    vc.save(p3)
    p3.wait_for_timeout(1200 if EMU else 500)
    d = proposal(fb, ana)
    check('no se puede corregir, solo pedir que se revise: se envía y, mientras, sus valores no cambian', head.startswith('Pedir una revisión') and d and d['k'] == 'r' and d['u'] == 'Ana_1' and d['l'][0] == 2150 and d['p'][0] == 2050
          and p3.evaluate(TABLE).get('Energía') == '215 kcal' and not (p3.evaluate("(S.foodLib.x||{})[%s]" % json.dumps(nv.TUNA)) or {}).get('v') and p3.evaluate(NOTE).endswith('Has pedido que lo revisemos: te avisaremos.'), [head, d, p3.evaluate(NOTE)])
    d = {'uid': ana['uid'], 'u': 'Ana_1', 'c': '1', 'n': 'Atún', 'b': '', 'g': 'g', 'l': d['l'], 'p': d['l'], 'k': 'c', 'at': 1, 'st': 'p'}
    mine = 'foodReviews/%s-' % ana['uid']
    denied = raw(p3, [(mine + '1', dict(d, c=TUNA)), (mine + '1', dict(d, p=[3350, 0, 0, 1000, 0, -1, 1000, 0])), (mine + '10', d), (VERIFIED, {'p': {}, 'm': 1}), (mine + '0', {'st': 'v', 'rp': '', 'ra': 1}, ['st', 'rp', 'ra']),
                      (VERIFIED, None), (mine + '1', d), (mine + '1', None)])
    check('y aunque se salte la app, las reglas no le dejan: ni corregir lo verificado, ni valores imposibles, ni más huecos, ni verificar', denied == [403] * 6 + [200, 200], denied)
    k.later(p2)
    row, count, L = k.reviews(p2)
    g = k.open(p2)
    check('la administración ve que es una petición sobre algo ya verificado, y lo que hay ahora', len(L) == 1 and L[0][2].startswith('Ya verificado: piden revisarlo · Ana_1') and g and g['notes'] == ['Ahora: 215 kcal'] and g['v']['kcal'] == '205'
          and g['b'] == ['Verificar', 'Rechazar', 'Quitar la verificación'], [L, g])
    p2.evaluate(CLICK % '[data-a=fvNo]')
    # (en un S23 el teclado deja a la vista 377 px)
    at = p2.evaluate("(e=>[document.activeElement==e,getComputedStyle(e).fontFamily==getComputedStyle(document.body).fontFamily,...['.cr-top','[for=fvwhy]','#fvwhy','[data-a=fvRefuse]'].map(s=>(r=>[Math.round(r.top),Math.round(r.bottom)])(document.querySelector('#sh '+s).getBoundingClientRect()))])(document.getElementById('fvwhy'))")
    check('al rechazarla se puede escribir por qué, con la letra de la app, debajo de la cabecera y con el botón de enviarlo por encima del teclado', at[0] and at[1] and at[2][1] <= at[3][0] and at[3][1] <= at[4][0] and at[4][1] < at[5][0]
          and at[5][1] <= 360, at)
    p2.fill('#fvwhy', '  En la etiqueta pone 215 kcal  ')
    p2.evaluate(CLICK % '[data-a=fvRefuse]')
    wait(p2, "!!document.getElementById('fvlist')")
    d = proposal(fb, ana)
    check('la rechaza, con una explicación', d and d['st'] == 'n' and d['rp'] == 'En la etiqueta pone 215 kcal' and verified(fb)[0] == 2150 and p2.evaluate(TOAST) == 'Rechazado: se lo diremos', [d, p2.evaluate(TOAST)])
    k.later(p3)
    check('que le llega a quien la envió; el producto sigue igual', p3.evaluate(TOAST) == 'Hemos revisado «Atún claro en aceite de oliva» y no lo hemos podido verificar'
          and p3.evaluate(NOTE).endswith('Lo hemos revisado y sigue igual. «En la etiqueta pone 215 kcal»') and proposal(fb, ana) is None and p3.evaluate(TABLE).get('Energía') == '215 kcal', [p3.evaluate(TOAST), p3.evaluate(NOTE), proposal(fb, ana)])

    print('Desde la ficha de un producto, la administración')
    k.later(p2)
    vc.scan(p2)
    b = p2.evaluate(BUTTON)
    p2.evaluate(CLICK % '#n5vals [data-a=n5Fix]')
    p2.wait_for_timeout(400)
    g = p2.evaluate(PAGE)
    p2.evaluate(CLICK % '[data-a=fvDropAsk]')
    p2.wait_for_timeout(300)
    ask = p2.evaluate(DIALOG)
    k.answer(p2)
    nv.opened(p2)
    p2.wait_for_timeout(500)
    check('le quita la verificación y vuelve a su ficha', b == 'Verificar' and g and g['of'] == 'Lo que está verificado' and g['b'] == ['Verificar', 'Quitar la verificación'] and not g['notes'] and 'los usuarios podrán corregirlo' in ask
          and verified(fb) is None and p2.evaluate(TAGS)[0] == 'Sin alertas detectadas' and p2.evaluate(TABLE).get('Energía') == '245 kcal', [b, g, ask, fb.data(VERIFIED), p2.evaluate(TAGS)])
    k.later(p1, 361)
    check('quien lo había corregido vuelve a tener lo suyo, y se puede corregir otra vez', p1.evaluate(TABLE).get('Energía') == 'Antes: 245 kcal 215 kcal' and p1.evaluate(BUTTON) == 'Corregir', [p1.evaluate(TABLE), p1.evaluate(BUTTON)])
    p2.evaluate(CLICK % '#n5vals [data-a=n5Fix]')
    p2.wait_for_timeout(400)
    p2.fill('#n5f-kcal', '240')
    p2.evaluate(CLICK % '[data-a=fvSave]')
    p2.wait_for_timeout(200)
    asked = p2.evaluate("!document.getElementById('lfask').hidden") and not p2.evaluate(DIALOG)
    p2.evaluate(CLICK % '[data-a=labelUnit][data-v=g]')
    k.verify(p2)
    nv.opened(p2)
    p2.wait_for_timeout(500)
    check('y lo verifica sin que nadie lo haya pedido, diciendo a qué se refiere', asked and verified(fb) == [2400, 1700, -1, 0, -1, -1, 2400, 100, 1] and p2.evaluate(TAGS)[0] == 'Verificado' and p2.evaluate(TABLE).get('Energía') == '240 kcal', [asked, fb.data(VERIFIED), p2.evaluate(TAGS)])
    for c in (c1, c2, c3):
        c.close()
    fb.put(VERIFIED, {'p': ct.enc({}), 'm': ct.enc(1)})


def values(k, mia):
    print('Lo que no puede ser y lo que hay que mirar dos veces')
    fb = k.fb
    c, pg = k.phone(mia)
    vc.scan(pg)
    vc.fix(pg, kcal='900')
    vc.save(pg)
    first = [pg.evaluate("[...document.querySelectorAll('#lfask,#n5fixmsg')].map(e=>!e.hidden)"), pg.evaluate("document.getElementById('lfask').innerText")]
    pg.evaluate(CLICK % '[data-a=labelUnit][data-v=g]')
    seen = []
    # [lo escrito, dónde se dice, lo que se dice]
    for v, at, text in (({'kcal': '901'}, 'kcal', 'Energía: escribe un número de 0 a 900.'), ({'kcal': '900'}, 'kcal', 'Con esas grasas, hidratos y proteínas salen unas 249 kcal, y pone 900. ¿Son los kJ?'),
                        ({'kcal': '80'}, 'kcal', 'Con esas grasas, hidratos y proteínas salen unas 249 kcal, y pone 80. Compruébalo en la etiqueta.'),
                        ({'fat': '95'}, 'fat', 'Hidratos, proteínas y grasas no pueden sumar más de 100 g por 100 g.'), ({'salt': '-1'}, 'salt', 'Sal: escribe un número de 0 a 100.'),
                        ({'sat': '17,1'}, 'sat', 'Las grasas saturadas no pueden ser más que las grasas.'), ({'sugar': '1'}, 'sugar', 'Los azúcares no pueden ser más que los hidratos de carbono.')):
        for key, was in (('kcal', '245'), ('fat', '17'), ('sat', ''), ('sugar', ''), ('salt', '1')):
            pg.fill('#n5f-' + key, v.get(key, was))
        vc.save(pg)
        f = pg.evaluate(vc.FORM)
        seen.append([v, bool(f) and f['msg'] == text and f['under'] == f['focus'] == 'n5f-' + at, f and [f['msg'], f['under'], f['focus']]])
    check('hay que decir si es por 100 g o por 100 ml', first == [[True, False], 'Elige si los valores de la etiqueta son por 100 g o por 100 ml.'], first)
    check('lo imposible se dice en su sitio y no se guarda ni se envía', all(x[1] for x in seen) and not pg.evaluate("S.foodLib&&S.foodLib.x") and proposal(fb, mia) is None and not pg.evaluate(DIALOG), [x for x in seen if not x[1]])
    for key, v in (('salt', '1'), ('sat', ''), ('sugar', ''), ('kcal', '160'), ('fat', '8')):
        pg.fill('#n5f-' + key, v)
    vc.save(pg)
    ask = pg.evaluate(DIALOG)
    kept = pg.evaluate("S.foodLib&&S.foodLib.x")
    pg.evaluate("document.querySelector('#dg button').click()")
    pg.wait_for_timeout(300)
    f = pg.evaluate(vc.FORM)
    check('un cambio muy grande se pregunta antes, y «Revisar» deja seguir escribiendo', ask == '¿Es lo que pone en tu etiqueta? Energía: de 245 kcal a 160 kcal. Grasas: de 17 g a 8 g. Revisar Sí, es así' and not kept and f and f['v']['fat'] == '8' and not f['msg'] and not proposal(fb, mia), [ask, kept, f])
    pg.fill('#n5f-kcal', '130')
    vc.save(pg)
    ask = pg.evaluate(DIALOG)
    k.answer(pg)
    d = proposal(fb, mia)
    check('unas kcal que no son las que salen, también; con «Sí, es así» se guarda y se envía', 'Con esas grasas, hidratos y proteínas salen unas 168 kcal, y pone 130. Compruébalo en la etiqueta.' in ask and d and d['p'][:2] == [1300, 800]
          and pg.evaluate(TABLE).get('Energía') == 'Antes: 245 kcal 130 kcal', [ask, d])
    c2, p2 = k.phone(k.adm)
    row, count, L = k.reviews(p2)
    g = k.open(p2)
    check('la administración lo ve señalado', L[0][3] == 'Mirar bien' and g['warn'].startswith('Con esas grasas, hidratos y proteínas salen unas 168 kcal'), [L, g])
    p2.fill('#n5f-kcal', '900')
    ask = k.verify(p2)
    f = p2.evaluate("(m=>!m.hidden&&m.innerText.trim())(document.getElementById('n5fixmsg'))")
    check('ella tampoco puede poner lo que no puede ser', not ask and f and '¿Son los kJ?' in f and verified(fb) is None, [ask, f])
    c2.close()
    vc.scan(pg)
    pg.evaluate(CLICK % '#n5vals [data-a=n5Fix]')
    pg.evaluate(CLICK % '[data-a=n5FixUndo]')
    pg.wait_for_timeout(500)
    check('«Volver a los valores de la Librería» la retira', proposal(fb, mia) is None and pg.evaluate(TABLE).get('Energía') == '245 kcal' and not pg.evaluate("S.foodLib.x[%s]" % json.dumps(nv.TUNA)), [proposal(fb, mia), pg.evaluate(TABLE)])
    # en la Librería hay fichas con más kcal de las que puede tener nada (admite hasta 1.000): son las primeras que hay que poder corregir
    # (y con un nombre larguísimo, que se corta sin partir un emoji: medio, la nube no lo admite)
    k.lib.foods[nv.TUNA] = nv.food(nv.TUNA, kcal_x10=10000, name='x' * 119 + '🐟 en aceite')
    c3, p3 = k.phone(mia)
    k.correct(p3, kcal='245')
    d = proposal(fb, mia)
    check('un valor imposible de la Librería se puede corregir: vale para él y se envía', p3.evaluate(TABLE).get('Energía') == 'Antes: 1000 kcal 245 kcal' and d and d['l'][0] == 10000 and d['p'][0] == 2450 and d['n'] == 'x' * 119
          and 'Lo estamos revisando' in p3.evaluate(NOTE), [p3.evaluate(TABLE), d, p3.evaluate(NOTE)])
    k.lib.foods[nv.TUNA] = nv.food(nv.TUNA)
    p3.evaluate(CLICK % '#n5vals [data-a=n5Fix]')
    p3.evaluate(CLICK % '[data-a=n5FixUndo]')
    p3.wait_for_timeout(500)
    c3.close()
    c.close()


def queue(k, mia):
    print('Sin conexión, con todo lleno y cambiando la misma')
    fb = k.fb
    c, pg = k.phone(mia)
    vc.scan(pg)
    vc.fix(pg, fat='16')
    pg.evaluate(CLICK % '[data-a=labelUnit][data-v=g]')
    fb.set_offline(c, True)
    vc.save(pg)
    pg.wait_for_timeout(700)
    note = pg.evaluate(NOTE)
    fb.set_offline(c, False)
    pg.evaluate("window.dispatchEvent(new Event('online'))")
    pg.wait_for_timeout(900)
    d = proposal(fb, mia)
    check('sin conexión se guarda y espera; al volver la red, se envía sola', note == 'Lo resaltado lo has corregido tú. Se enviará a revisar al volver la conexión.' and d and d['p'][1] == 1600 and pg.evaluate("S.foodLib.x[%s].r.s" % json.dumps(nv.TUNA)) == 'p', [note, d])
    k.correct(pg, unit='', fat='15')
    check('si la cambia antes de que se revise, va al mismo hueco', proposal(fb, mia)['p'][1] == 1500 and proposal(fb, mia, 1) is None, [proposal(fb, mia), proposal(fb, mia, 1)])
    pg.evaluate(CLICK % '#n5vals [data-a=n5Fix]')
    pg.evaluate(CLICK % '[data-a=n5FixUndo]')
    pg.wait_for_timeout(500)
    for i in range(10):
        put_proposal(fb, mia, i, '84000000000%02d' % i, 'v' if i == 7 else 'p')
    k.correct(pg, unit='', fat='16')
    check('un hueco ya resuelto se vuelve a usar', proposal(fb, mia, 7)['c'] == TUNA and proposal(fb, mia, 7)['st'] == 'p', proposal(fb, mia, 7))
    k.correct(pg, code=nv.REVIEW.lstrip('0').zfill(13), kcal='240')
    note = pg.evaluate(NOTE)
    slots = sorted(proposal(fb, mia, i)['c'] for i in range(10))
    check('con diez en revisión, la siguiente vale para él y espera', note == 'Lo resaltado lo has corregido tú. Ya tienes diez en revisión: se enviará cuando revisemos alguna.' and pg.evaluate(TABLE).get('Energía') == 'Antes: 245 kcal 240 kcal' and len(slots) == 10
          and not any('foodReviews/%s-10' % mia['uid'] == x for x in fb.docs), [note, slots])
    fb.docs['foodReviews/%s-3' % mia['uid']]['fields']['st'] = ct.enc('n')
    k.later(pg)
    check('y sale en cuanto se revisa una', proposal(fb, mia, 3)['c'] == nv.REVIEW.lstrip('0') and pg.evaluate(NOTE).endswith('Lo estamos revisando: cuando esté verificado, saldrá así para todos.'), [proposal(fb, mia, 3), pg.evaluate(NOTE)])
    n = len(fb.calls)
    k.sync(pg)
    k.sync(pg)
    check('no se pregunta en cada sincronización', not [x for x in fb.calls[n:] if 'food' in x[1] or 'runQuery' in x[1]], fb.calls[n:])
    c.close()
    for i in range(10):
        fb.docs.pop('foodReviews/%s-%d' % (mia['uid'], i), None)


def several(k, mia, ana):
    print('Varias propuestas del mismo producto')
    fb = k.fb
    put_proposal(fb, mia, 0, TUNA, p=[2150, 1250, -1, 0, -1, -1, 2400, 100], at=2)
    put_proposal(fb, ana, 4, TUNA, p=[2200, 1300, -1, 0, -1, -1, 2400, 100], at=1)
    put_proposal(fb, ana, 5, '1234567', at=3)
    c, pg = k.phone(k.adm)
    row, count, L = k.reviews(pg)
    g = k.open(pg)
    pg.evaluate("document.querySelectorAll('[data-a=fvWho]')[1].click()")
    pg.wait_for_timeout(300)
    h = pg.evaluate(PAGE)
    check('un producto, una fila, primero el que más lleva esperando; dentro se elige qué propuesta se mira', count == '2 por revisar' and [x[0] for x in L] == ['Producto 63', 'Producto 67'] and '2 usuarios' in L[0][2]
          and g['who'] == [['Ana_1', 'true'], ['@mia_2', 'false']] and g['v']['kcal'] == '220' and h['of'] == 'Lo que propone @mia_2' and h['v']['kcal'] == '215', [count, L, g, h])
    # mientras la administración la mira, Ana cambia la suya
    put_proposal(fb, ana, 4, TUNA, p=[2300, 1400, -1, 0, -1, -1, 2400, 100], at=9)
    k.verify(pg)
    a, m = proposal(fb, ana, 4), proposal(fb, mia)
    check('si alguien cambia la suya entretanto, el producto se verifica y la nueva sigue por revisar', verified(fb) == [2150, 1250, -1, 0, -1, -1, 2400, 100, 1] and m['st'] == 'v' and a['st'] == 'p', [fb.data(VERIFIED), m, a])
    row, count, L = k.reviews(pg)
    k.open(pg, 1)
    k.verify(pg)
    check('las del mismo producto se resuelven a la vez', count == '2 por revisar' and proposal(fb, ana, 4)['st'] == 'v' and verified(fb)[0] == 2300 and proposal(fb, ana, 5)['st'] == 'p', [count, proposal(fb, ana, 4), fb.data(VERIFIED)])
    fb.set_offline(c, True)
    k.open(pg)
    k.verify(pg)
    check('sin conexión se dice y no se pierde lo escrito', pg.evaluate(TOAST) == 'Sin conexión: prueba otra vez' and bool(pg.evaluate(PAGE)) and verified(fb, '1234567') is None, [pg.evaluate(TOAST), pg.evaluate(PAGE)])
    fb.set_offline(c, False)
    k.verify(pg)
    check('y se puede repetir', verified(fb, '1234567') == [2100, 1250, -1, 0, -1, -1, 2400, 100, 1] and pg.evaluate("document.querySelectorAll('.fv-row').length") == 0, fb.data(VERIFIED))
    c.close()
    for x in [x for x in fb.docs if x.startswith('food')]:
        fb.docs.pop(x)


def erase(k):
    print('Borrar los datos y la cuenta')
    fb = k.fb
    for how in ('todo', 'cuenta'):
        a = fb.account('Leo_' + ('7' if how == 'todo' else '8'))
        c, pg = k.phone(a)
        k.correct(pg, kcal='230')
        put_proposal(fb, a, 9, '7654321', 'n')
        had = [x for x in fb.docs if x.startswith('foodReviews/' + a['uid'])]
        if how == 'todo':
            done = go(pg, 'void A.resetAllConfirmed()', APP)
        else:
            delete_ready(pg)
            pg.evaluate('A.deleteAccountAsk()')
            pg.wait_for_timeout(300)
            done = go(pg, "document.querySelector('#dg [data-v=deleteAccountConfirmed]').click()", "window.__ffok&&!!document.getElementById('lgw')")
        left = [x for x in fb.docs if a['uid'] in x]
        check('«Borrar todo» quita también lo que ha propuesto' if how == 'todo' else 'y «Eliminar cuenta»', len(had) == 2 and done and not [x for x in left if x.startswith('food')] and (how == 'todo' or not left), [had, done, left])
        c.close()


def published(prod, path):
    print('La app publicada')
    app, test = (open(x, encoding='utf-8').read() for x in (prod, path))
    check('no lleva nada de esto', 'foodReviews' not in app and 'foodVerified' not in app and 'Correcciones de productos' not in app and 'foodReviews' in test)


def legal(k, mia):
    print('La Política de privacidad')
    for lang, want in (('es', ['31 de diciembre de 2026 · Versión 1.0.8', 'Correcciones de productos. Si corriges los valores de un producto de la Librería, guardamos tu propuesta para revisarla: el producto, los valores de tu etiqueta, tu nombre de usuario y la fecha. '
                               'La lee la administración; los demás usuarios solo ven los valores ya verificados, nunca quién los propuso. Se borra al eliminar tu cuenta.']),
                       ('en', ['December 31, 2026 · Version 1.0.8', 'Product corrections. If you correct the values of a product in the Library, we keep your proposal so that we can review it: the product, the values on your label, your username, and the date. '
                               'The administrator reads it; other users only see the verified values, never who proposed them. It is deleted when you delete your account.'])):
        c, pg = k.phone(mia, lang=lang)
        asked = pg.evaluate("!!document.getElementById('lgw')")
        pg.evaluate("A.openLegal(0,{dataset:{v:'privacy'}})")
        wait(pg, "/202\\d/.test(document.getElementById('sh').innerText)")
        pg.wait_for_timeout(300)
        text = pg.evaluate("document.getElementById('sh').innerText.replace(/\\s+/g,' ')")
        check('cuenta qué se guarda, quién lo lee y cuándo se borra, sin tener que aceptar nada otra vez (%s)' % lang, not asked and all(x in text for x in want), [asked, [x for x in want if x not in text]])
        c.close()


def english(k, mia, ana):
    print('En inglés y en una pantalla estrecha')
    fb = k.fb
    for lang in ('en', 'es'):
        dec = '.' if lang == 'en' else ','
        c, pg = k.phone(mia, lang=lang, w=320, h=568)
        wide = "(b=>b.scrollWidth-b.clientWidth)(document.getElementById('n5body'))"
        w = []
        vc.scan(pg)
        vc.fix(pg, kcal='130', fat='8')
        w.append(pg.evaluate(wide))
        vc.save(pg)
        unit = pg.evaluate("document.getElementById('lfask').innerText")
        pg.evaluate(CLICK % '[data-a=labelUnit][data-v=g]')
        pg.evaluate(CLICK % '[data-a=n5FixSave]')
        pg.wait_for_timeout(200)
        ask = pg.evaluate(DIALOG)
        k.answer(pg)
        note, w1 = pg.evaluate(NOTE), pg.evaluate(wide)
        put_proposal(fb, ana, 2, TUNA, u='Unnombrelarguisimo_1', n='Atún claro en aceite de oliva virgen extra con un nombre larguísimo', p=[2150, 1250, 210, 0, -1, -1, 2400, 100])
        c2, p2 = k.phone(k.adm, lang=lang, w=320, h=568)
        k.later(p2)
        row, count, L = k.reviews(p2)
        w2 = p2.evaluate("(p=>p.scrollWidth-p.clientWidth)(document.querySelector('#sh .sheet'))")
        g = k.open(p2)
        kept = p2.input_value('#n5f-kcal')
        p2.fill('#n5f-kcal', '690')
        p2.evaluate(CLICK % '[data-a=fvSave]')
        p2.wait_for_timeout(400)
        # la cabecera de la página, el campo y lo que se dice de él: de arriba abajo, y todo a la vista
        at = p2.evaluate("['.cr-top','#n5f-kcal','#n5fixmsg'].map(s=>(r=>[Math.round(r.top),Math.round(r.bottom)])(document.querySelector('#sh '+s).getBoundingClientRect()))")
        check('en la página de la administración, lo que no cuadra se ve entero, por debajo de la cabecera (%s)' % lang, at[0][1] <= at[1][0] and at[1][1] <= at[2][0] + 1 and at[2][1] <= 568, at)
        p2.fill('#n5f-kcal', kept)
        ask2 = k.verify(p2)
        k.later(pg)
        said, note2, button, tags = pg.evaluate(TOAST), pg.evaluate(NOTE), pg.evaluate(BUTTON), pg.evaluate(TAGS)
        miss = [x for q in (pg, p2) for x in q.evaluate('[...window.__i18nMiss]') if re.search(r'verific|revis|etiqueta|corr|rechaz|librer|valor|producto|propon', x, re.I)]
        check('en 320 px nada se sale (%s)' % lang, w == [0] and w1 == 0 and w2 == 0 and g['wide'] == 0, [w, w1, w2, g['wide']])
        if lang == 'en':
            check('lo del usuario, traducido', unit == 'Choose whether the values on the label are per 100 g or per 100 ml.' and ask.startswith('Is that what your label says? Energy: from 245 kcal to 130 kcal.') and ask.endswith('Yes, it is')
                  and note == "You corrected the highlighted values. We're reviewing it: once verified, it will show this way for everyone." and said.startswith('Verified: “Atún claro') and note2.startswith('Values verified by StrataFit on ')
                  and button == 'Request review' and tags[0] == 'Verified', [unit, ask, note, said, note2, button, tags])
            check('y lo de la administración', '1 product to review' in row and count == '1 to review' and '2 users' in L[0][2] and L[0][3] == 'Look closely' and g['of'] == 'What Unnombrelarguisimo_1 proposes' and g['notes'][0] == 'Library: 245 kcal'
                  and g['v']['fat'] == '12' + dec + '5' and g['b'] == ['Verify', 'Reject'] and ask2.startswith('Verify the product') and not miss, [row, count, L, g, ask2, miss])
        c.close()
        c2.close()
        for x in [x for x in fb.docs if x.startswith('food')]:
            fb.docs.pop(x)


def main(path, prod):
    fb = ct.emulator() if EMU else ct.Fake()
    with sync_playwright() as p:
        b = launch(p)
        k = Phones(b, fb, path)
        mia, ana, k.adm = fb.account('mia_2', email='mia@example.com'), fb.account('Ana_1'), fb.account('Jefa_1', role='admin')
        core(k, mia, ana, k.adm)
        if not EMU:
            for x in [x for x in fb.docs if x.startswith('food')]:
                fb.docs.pop(x)
            leo = fb.account('Bea_6')
            values(k, leo)
            queue(k, leo)
            several(k, mia, ana)
            erase(k)
            published(prod, path)
            legal(k, mia)
            english(k, fb.account('Eva_3'), ana)
        b.close()
    check('sin errores de página', not ct.errs, ct.errs[:5])
    print('\n%d correctas, %d fallos' % (len(passes), len(fails)))
    sys.exit(1 if fails else 0)


if __name__ == '__main__':
    out = os.path.join(ROOT, 'dist', *(['emu', 'pruebas'] if EMU else ['pruebas']), 'index.html')
    main(sys.argv[1] if len(sys.argv) > 1 else out, sys.argv[2] if len(sys.argv) > 2 else os.path.join(ROOT, 'dist', 'stratafit.html'))
