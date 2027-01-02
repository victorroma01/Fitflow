"""Versión de pruebas (02-01-2027): la revisión quincenal de las kcal y el mínimo de los objetivos para perder peso (src/js/nutrition/quincena, README.md; lo que cambia en la app, en pruebas/parches/29-quincena.json), en el
navegador, con la cuenta sintética, el reloj en un día fijo y datos inventados. Las cuentas, sueltas y con muchos más casos, en tests/quincena.test.mjs.
- La app publicada, igual: ni tarjeta ni fila. Con lo que se guarda aquí funciona y no lo pierde.
- Cuándo sale: la tarjeta, a los quince días justos, solo hoy y solo si se está anotando; en «Mi nutrición», siempre, con el día de la próxima.
- La página: las kcal que propone, contra la cuenta hecha aquí; el peso con su ritmo, las kcal y los macros de los quince días; y lo que dice en cada caso.
- Cambiar las kcal: el objetivo, los macros, el gasto diario en todas partes y la revisión, apuntada; lo ya anotado no cambia. Sigue tras recargar, pesarse o cambiar de objetivo, y
  cambiar de objetivo empieza otra quincena. Con otra actividad no vale, y vuelve con la de antes.
- Seguir igual, rechazar lo que propone, saltarla y quitar el ajuste.
- Sin pesaje: se apunta ahí mismo (con coma, con Intro; uno imposible no se guarda) y sale el resultado.
- Con las kcal a mano, se cambian ellas y se respetan los porcentajes. Con poco peso para la altura, no propone bajar y ofrece cambiar de objetivo.
- El mínimo: un objetivo para perder peso no baja de 1200 kcal en una mujer ni de 1500 en un hombre, y «Mi nutrición» dice por qué; quien ya gasta menos se queda en lo que gasta.
  Sigue al pesarse, al abrir la app y en la revisión. A mano se pone lo que se quiera, y en la app publicada las kcal son las de siempre.
- «←» vuelve a donde se abrió. La página se descarga al abrirla.
- Los textos legales, en los dos idiomas: que lo que propone la app y las imágenes de los ejercicios son solo eso, y que hay que consultar siempre a un profesional. En la app publicada, los de siempre.
- Unos datos dañados no rompen nada ni meten código.
- Con 320 px no se corta ni se sale nada; en inglés, todo traducido. Sin errores de página.

  python3 build.py && python3 build.py --pruebas && python3 tests/quincena.py [dist/pruebas/index.html] [dist/stratafit.html]
"""
import datetime
import json
import os
import sys

from playwright.sync_api import sync_playwright

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import nutricion_v5 as nv  # noqa: E402  la página con la cuenta de prueba
from browser import launch  # noqa: E402
from pantallas import CLEAN  # noqa: E402  ya no se mueve nada

passes, fails = [], []
TODAY = '2027-01-17'
MAN = {'sex': 'M', 'age': '34', 'h': '178', 'w': '82', 'act': '2', 'goal': '0'}
# los tipos de dieta (nutrition/diet): su sitio en la lista, el factor sobre el gasto y los gramos de proteína y de grasa por kilo
CUT, KEEP, BULK = (2, .85, 2.2, .8), (3, 1, 1.8, 1), (4, 1.12, 2, 1)
# una quincena: `ws`, los pesajes (hace cuántos días, kg); `eat`, cuánto se come, en parte del objetivo; `skip`, los días sin anotar; `macro`, lo mismo de cada macro
SEED = """(o)=>{const D=n=>{const d=new Date();d.setHours(12);d.setDate(d.getDate()-n);return dayKey(d)};sheet();
  S.biometrics={...o.bio};S.nutritionGoals={k:2000,c:50,p:20,f:30,n:3,dt:o.dt};applyDiet(true);if(o.man)Object.assign(S.nutritionGoals,o.man,{man:1});
  const g=S.nutritionGoals,wave=[.04,-.06,.02,-.02,.05,-.03];S.meals={};
  for(let i=1;i<=o.days;i++){if(o.skip.includes(i))continue;const s=o.eat*(1+(i<=12?wave[i%6]:0)),t=[g.k*g.c/400,g.k*g.p/400,g.k*g.f/900].map((v,j)=>v*s*o.macro[j]);
    S.meals[D(i)]={0:[{n:'Comida',g:100,b:[g.k*s,...t,0,0]}]}}
  S.weightLog=o.ws.map(([d,w])=>({d:D(d),w}));delete S.kcalReview;if(o.rec)S.kcalReview=o.rec;saveState();A.selectTab(1);R()}"""
TEXT = "(s=>{const e=document.querySelector(s);return e?e.innerText.replace(/\\s+/g,' ').trim():''})"
TOAST = TEXT + "('#tt')"
GOALS = "JSON.parse(JSON.stringify((({k,c,p,f,man,dt,adj})=>({k,c,p,f,man,dt,adj}))(S.nutritionGoals)))"


def check(name, cond, info=''):
    (passes if cond else fails).append(name)
    print(('  ok   ' if cond else '  FALLA'), name, ('' if cond else str(info)[:900]))


def half_up(x):
    return int(x + .5)


def spend(bio):
    """Mifflin-St Jeor, hecha aquí: (metabolismo basal, gasto con la actividad)."""
    bm = 10 * float(bio['w']) + 6.25 * float(bio['h']) - 5 * float(bio['age']) + (-161 if bio['sex'] == 'F' else 5)
    return bm, bm * [1.2, 1.375, 1.55, 1.725, 1.9][int(bio['act'])]


def slope(ws):
    """Kilos por semana, con la recta que mejor pasa por los pesajes."""
    xs = [-d for d, _ in ws]
    mx, mw = sum(xs) / len(xs), sum(w for _, w in ws) / len(ws)
    return 7 * sum((x - mx) * (w - mw) for x, (_, w) in zip(xs, ws)) / sum((x - mx) ** 2 for x in xs)


def proposal(bio, diet, ws, eat=1.0, k=None, low=None):
    """Lo que tiene que proponer: la mitad de lo que falta hasta las kcal que salen del gasto de verdad, con un 10 % como mucho y de diez en diez. `k`, las kcal a mano; `low`, las del mínimo."""
    td = spend(bio)[1]
    factor = k / td if k else diet[1]
    k = k or low or half_up(td * factor)
    move = ((k * eat - slope(ws) * 1100) * factor - k) / 2
    return half_up((k + max(-k / 10, min(k / 10, move))) / 10) * 10


def seed(pg, **o):
    o = {'bio': MAN, 'dt': CUT[0], 'days': 15, 'skip': [], 'eat': 1, 'macro': [1, 1, 1], 'ws': [[15, 82.1], [10, 82.4], [6, 81.9], [3, 82.2], [0, 82]], **o}
    pg.evaluate(SEED, o)
    pg.wait_for_timeout(120)


def arrived(pg):
    """Espera a que la página de la revisión haya llegado y la de antes se haya ido del todo, con sus botones (unos 400 ms, o más si el equipo va cargado)."""
    nv.until(pg, "!!document.getElementById('kqp')&&" + CLEAN)
    pg.wait_for_timeout(50)


def open_it(pg):
    pg.evaluate('A.openKcalReview()')
    arrived(pg)


def text(pg, sel='#kqp'):
    return pg.evaluate(TEXT + '(%s)' % json.dumps(sel))


def result(pg):
    return text(pg, '#kqp .kq-result')


def day(n):
    """La clave del día que fue hace `n` días."""
    return (datetime.date.fromisoformat(TODAY) - datetime.timedelta(days=n)).isoformat()


def main(path, prod):
    errs = []
    with sync_playwright() as p:
        b = launch(p)
        new = lambda **k: nv.page(b, path, nv.Library(), errs, day=TODAY, **k)
        print('La app publicada')
        old = nv.page(b, prod, nv.Library(), errs, day=TODAY)
        seed(old)
        old.evaluate('A.openMyNutrition()')
        check('ni tarjeta en Nutrición ni fila en «Mi nutrición»', old.evaluate("!document.querySelector('[data-a=openKcalReview]')&&!A.openKcalReview"))

        print('Cuándo sale')
        pg = new()
        ev = pg.evaluate
        card = "document.querySelector('#app [data-a=openKcalReview]')"
        rec = lambda n: {'from': day(n), 'since': '', 'sig': 'p2|M|178|2', 'list': []}
        seen = []
        for n in (14, 15, 16):
            seed(pg, rec=rec(n))
            seen.append(ev('!!' + card))
        check('la tarjeta, a los quince días justos', seen == [False, True, True], seen)
        seed(pg)
        check('la primera vez, con quince días ya anotados, desde el principio', ev('!!' + card) and text(pg, '#app .weigh-banner') == 'Revisión quincenal Tus kcal necesitan un ajuste Ver', text(pg, '#app .weigh-banner'))
        ev('A.nutritionDay(-1)')
        pg.wait_for_timeout(100)
        check('solo hoy, no al mirar otro día', not ev('!!' + card))
        ev('A.nutritionDay(1)')
        seed(pg, rec=None, days=20)
        a = ev('S.kcalReview')
        seed(pg, days=45)
        check('quien empezó hace menos de un mes empezó entonces con su objetivo; antes, no se sabe', [a['from'], a['since']] == [day(20)] * 2 and ev('[S.kcalReview.from,S.kcalReview.since]') == [day(45), ''], [a, ev('S.kcalReview')])
        seed(pg, skip=list(range(5, 16)))
        check('con cuatro días anotados no molesta, pero en «Mi nutrición» está', not ev('!!' + card) and (ev('A.openMyNutrition()') or True) and nv.until(pg, "!!document.querySelector('#mny [data-a=openKcalReview]')")
              and text(pg, '#mny .kq-row') == 'Revisión quincenal Ya toca', text(pg, '#mny .kq-row'))
        seed(pg, rec=rec(4))
        ev('A.openMyNutrition()')
        pg.wait_for_timeout(300)
        check('antes de tiempo, la fila dice el día de la próxima', text(pg, '#mny .kq-row') == 'Revisión quincenal 28 ene', text(pg, '#mny .kq-row'))
        seed(pg, bio={})
        ev('A.openMyNutrition()')
        pg.wait_for_timeout(300)
        check('sin edad, altura y peso no hay nada que revisar', not ev("!!document.querySelector('.kq-row')") and not ev('!!' + card) and ev('S.kcalReview===undefined'))

        print('La página')
        seed(pg)
        meals = ev('JSON.stringify(S.meals)')
        loaded = "performance.getEntriesByType('resource').filter(r=>/\\/js\\/pagina-/.test(r.name)).length"
        before = ev(loaded)
        pg.click('#app [data-a=openKcalReview]')
        ok = nv.until(pg, "!!document.getElementById('kqp')&&document.getElementById('sh').className=='full'")
        arrived(pg)
        check('se abre desde la tarjeta, y se descarga entonces', ok and before == 0 and ev(loaded) > 0, [ok, before, ev(loaded)])
        ws = [[15, 82.1], [10, 82.4], [6, 81.9], [3, 82.2], [0, 82]]
        want = proposal(MAN, CUT, ws)
        check('los quince días terminados', text(pg, '.kq-dates') == 'Del 2 de enero al 16 de enero', text(pg, '.kq-dates'))
        check('las kcal que propone, las de la cuenta hecha aquí (%d)' % want, result(pg).startswith('Propuesta 2329 %d kcal Has cumplido con tus kcal, pero tu peso no baja como estaba previsto' % want) and 'antes, 256' in result(pg) and result(pg).count('igual') == 2, result(pg))
        rate = slope(ws)
        figs = ev("[...document.querySelectorAll('.kq-figs b')].map(e=>e.textContent)")
        sign = lambda v: '0' if abs(v) < .05 else ('+' if v > 0 else '−') + nv_num(abs(v))
        check('el peso: a qué ritmo va y cuál era el previsto', figs == [sign(rate) + ' kg', sign(-.15 * spend(MAN)[1] * 7 / 7700) + ' kg'] and ev("document.querySelectorAll('.kq-chart circle').length") == 5, figs)
        bars = ev("[document.querySelectorAll('.kq-bars span').length,document.querySelectorAll('.kq-bars .ok').length,document.querySelector('.kq-bars').getAttribute('aria-label')]")
        macros = ev("[...document.querySelectorAll('.kq-macros li')].map(e=>e.innerText.replace(/\\s+/g,' ').trim())")
        check('las kcal de cada día y los macros, de media', bars == [15, 15, '15 de 15 días anotados; en 15, las kcal quedaron en objetivo'] and macros == ['Kcal 2329 / 2329 bien', 'Hidratos 256 / 256 g bien', 'Proteínas 180 / 180 g bien', 'Grasas 65 / 65 g bien'], [bars, macros])
        marks = ev("[...document.querySelectorAll('.kq-head')].map(e=>[e.querySelector('h2').textContent,!!e.querySelector('.ok'),e.querySelector('small').textContent])")
        check('cada comprobación, con su marca', marks == [['Tu peso', False, 'Baja despacio'], ['Kcal y macros', True, 'Se cumplen']], marks)
        check('abrirla no cambia nada', ev(GOALS) == {'k': 2329, 'c': 44, 'p': 31, 'f': 25, 'dt': 2}, ev(GOALS))

        print('Cambiar las kcal')
        pg.click('[data-a=kcalReviewApply]')
        pg.wait_for_timeout(500)
        g = ev(GOALS)
        check('el objetivo pasa a ser el propuesto, y la página se cierra', g['k'] == want and not ev("!!document.getElementById('kqp')") and '/ %d kcal' % want in text(pg, '#app .pos-sticky'), [g, text(pg, '#app .pos-sticky')])
        check('se dice, con el día de la próxima', ev(TOAST) == 'Ahora, %d kcal al día. Próxima revisión, el 1 de febrero' % want, ev(TOAST))
        fix = want / .85 - spend(MAN)[1]
        check('lo que se guarda: la corrección del gasto y la revisión', abs(g['adj']['v'] - fix) < .06 and g['adj']['s'] == 'M|178|2' and ev('S.kcalReview') == {'from': TODAY, 'since': day(15), 'sig': 'p2|M|178|2', 'list': [{'d': TODAY, 'a': 'set', 'k': 2329, 'n': want, 'r': round(rate, 2)}]}, [g, fix, ev('S.kcalReview')])
        check('lo ya anotado no cambia', ev('JSON.stringify(S.meals)') == meals)
        check('la tarjeta ya no sale', not ev('!!' + card))
        ev('A.openMyNutrition()')
        pg.wait_for_timeout(350)
        td = half_up(spend(MAN)[1] + fix)
        note = text(pg, '#mny .goals-note')
        check('en «Mi nutrición», el gasto corregido y de dónde sale', 'Gasto diario estimado: %d kcal' % td in note and 'Lo han ajustado tus revisiones quincenales: la fórmula da 2740.' in note and text(pg, '#mny .kq-row') == 'Revisión quincenal 1 feb' and text(pg, '#mny .goals-diff') == '−%d kcal' % (td - want), [note, text(pg, '#mny .kq-row'), text(pg, '#mny .goals-diff')])
        ev('sheet();A.openBody()')
        pg.wait_for_timeout(350)
        body = text(pg, '#bodyp')
        check('y en Datos biométricos', '{:,}'.format(td).replace(',', '.') in body and 'la fórmula da 2.740.' in body, body[:300])
        ev('sheet()')
        pg.reload()
        nv.until(pg, 'window.__ffok')
        pg.wait_for_timeout(300)
        check('tras recargar, igual', ev(GOALS) == g and ev('S.kcalReview.list.length') == 1, ev(GOALS))

        print('El ajuste no se pierde')
        # un pesaje en Evolución del peso, como siempre: las kcal siguen el peso, con la corrección puesta
        ev('A.selectTab(2);A.openWeight()')
        nv.until(pg, "!!document.getElementById('wv')")
        pg.fill('#wv', '81')
        pg.click('[data-a=weightAdd]')
        pg.wait_for_timeout(200)
        lighter = half_up((spend({**MAN, 'w': '81'})[1] + g['adj']['v']) * .85)
        check('al pesarse, las kcal siguen al peso con la corrección puesta', ev('S.nutritionGoals.k') == lighter and lighter < want, [ev('S.nutritionGoals.k'), lighter])
        ev("A.weightBack();A.selectTab(1);A.openMyNutrition()")
        pg.wait_for_timeout(300)
        pick = lambda sel, v: pg.evaluate("([s,v])=>{const e=document.querySelector(s);e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}))}", [sel, str(v)])
        pick('[data-c=goalsDiet]', 3)
        pg.wait_for_timeout(200)
        keep = half_up(spend({**MAN, 'w': '81'})[1] + g['adj']['v'])
        r = ev('S.kcalReview')
        check('al cambiar de objetivo, también, y empieza otra quincena con ese', ev('S.nutritionGoals.k') == keep and r['from'] == r['since'] == TODAY and r['sig'] == 'p3|M|178|2' and len(r['list']) == 1, [ev('S.nutritionGoals.k'), keep, r])
        pick('[data-c=goalsActivity]', 3)
        pg.wait_for_timeout(200)
        other = [ev('S.nutritionGoals.k'), 'la fórmula da' in text(pg, '#mny .goals-note')]
        pick('[data-c=goalsActivity]', 2)
        pg.wait_for_timeout(200)
        check('con otra actividad no vale; al volver a la de antes, otra vez', other == [half_up(spend({**MAN, 'w': '81', 'act': '3'})[1]), False] and ev('S.nutritionGoals.k') == keep, [other, ev('S.nutritionGoals.k'), keep])
        pick('[data-c=goalsDiet]', 2)
        pg.wait_for_timeout(200)
        # la app publicada no conoce la corrección: un pesaje en ella deja las kcal de la fórmula. Al abrir esta, vuelven a ser las suyas
        ev('S.nutritionGoals.k=2322;repairState()')
        check('si la app publicada las ha recalculado, al abrir esta vuelven', ev('S.nutritionGoals.k') == lighter, [ev('S.nutritionGoals.k'), lighter])

        print('Quitar el ajuste')
        pg.click('#mny [data-a=openKcalReview]')
        arrived(pg)
        check('el primer día de la quincena, cuándo es la próxima y las anteriores', result(pg).startswith('Empieza hoy Tu próxima revisión será el 1 de febrero.') and 'Revisiones anteriores De 2329 a %d kcal 17 de enero de 2027 · %s kg por semana' % (want, sign(rate)) in text(pg) and not ev("!!document.querySelector('#sh .sticky-btn')"), text(pg))
        pg.click('[data-a=kcalReviewOffAsk]')
        pg.wait_for_timeout(200)
        pg.click('#dg [data-v=kcalReviewOff]')
        pg.wait_for_timeout(300)
        plain = half_up(spend({**MAN, 'w': '81'})[1] * .85)
        check('pregunta, y las kcal vuelven a las de la fórmula', ev(GOALS)['k'] == plain and 'adj' not in ev(GOALS) and 'Ajuste quitado: de %d a %d kcal' % (lighter, plain) in text(pg) and not ev("!!document.querySelector('[data-a=kcalReviewOffAsk]')"), [ev(GOALS), plain, text(pg)[-300:]])
        pg.click('#sh .cr-top button')
        check('«←» vuelve a «Mi nutrición», de donde se abrió', nv.until(pg, "!!document.getElementById('mny')", 4000))

        print('Lo que dice en cada caso')
        cases = [
            ('va como estaba previsto', dict(ws=[[14, 82.8], [0, 82]]), 'Vas bien Tu peso va como estaba previsto: no hace falta cambiar nada. 2329 kcal al día, como hasta ahora', ['Según lo previsto', 'Se cumplen']),
            ('y con macros que no', dict(ws=[[14, 82.8], [0, 82]], macro=[1, .7, 1.3]), 'Vas bien Tu peso va como estaba previsto: no hace falta cambiar nada. Eso sí, te faltan proteínas y te sobran grasas.', ['Según lo previsto', 'A medias']),
            ('come de más', dict(eat=1.2, ws=[[14, 82], [0, 82]]), 'Primero, cumple con tus kcal Comes de media 470 kcal más que tu objetivo.', ['No baja', 'Por encima']),
            ('come de menos y no sube', dict(dt=BULK[0], eat=.85, ws=[[14, 82], [0, 82]]), 'Primero, llega a tus kcal Comes de media 460 kcal menos que tu objetivo.', ['No sube', 'Por debajo']),
            ('apunta de menos', dict(eat=.8, ws=[[14, 82], [0, 82.4]]), 'Lo anotado no cuadra Según lo que anotas, comes 470 kcal menos', ['Sube', 'Por debajo']),
            ('baja demasiado', dict(ws=[[14, 84.4], [0, 82]]), 'Propuesta 2329 %d kcal Bajas más deprisa de lo previsto.' % proposal(MAN, CUT, [[14, 84.4], [0, 82]]), ['Baja más deprisa', 'Se cumplen']),
            ('la primera quincena, agua', dict(ws=[[14, 83.4], [0, 82]], rec={**rec(15), 'since': day(15)}), 'Buen comienzo', ['Baja más deprisa', 'Se cumplen']),
            ('mantiene y sube', dict(dt=KEEP[0], ws=[[14, 81], [0, 82]]), 'Propuesta 2740 %d kcal Has cumplido con tus kcal, pero tu peso sube' % proposal(MAN, KEEP, [[14, 81], [0, 82]]), ['Sube', 'Se cumplen']),
            ('mantiene y baja', dict(dt=KEEP[0], ws=[[14, 83], [0, 82]]), 'Propuesta 2740 %d kcal Tu peso baja sin que lo busques' % proposal(MAN, KEEP, [[14, 83], [0, 82]]), ['Baja', 'Se cumplen']),
            ('sube demasiado', dict(dt=BULK[0], ws=[[14, 80.2], [0, 82]]), 'Propuesta 3068 %d kcal Subes más deprisa de lo previsto.' % proposal(MAN, BULK, [[14, 80.2], [0, 82]]), ['Sube más deprisa', 'Se cumplen']),
            ('dos pesajes juntos', dict(ws=[[4, 82.4], [0, 82]]), 'Falta otro pesaje Hacen falta dos separados por diez días o más. Pésate otra vez a partir del 23 de enero.', ['Faltan pesajes', 'Se cumplen']),
            ('un pesaje imposible', dict(ws=[[14, 72], [0, 82]]), 'Un pesaje no cuadra De 72 a 82 kg en 14 días.', ['No cuadra', 'Se cumplen']),
            ('nueve días anotados', dict(ws=[[14, 82], [0, 82]], skip=[1, 3, 5, 7, 9, 11]), 'Faltan días anotados Has anotado 9 de los últimos 15 días.', ['No baja', 'Faltan días anotados']),
        ]
        out = []
        for name, o, want_text, want_marks in cases:
            seed(pg, **o)
            open_it(pg)
            got = [result(pg), ev("[...document.querySelectorAll('.kq-head small')].map(e=>e.textContent)")]
            if not got[0].startswith(want_text) or got[1] != want_marks:
                out.append([name, got, want_text])
        check('los %d, con su texto, sus kcal y sus marcas' % len(cases), not out, out)

        print('Seguir igual, rechazar y saltar')
        seed(pg, ws=[[14, 82.8], [0, 82]])
        open_it(pg)
        pg.click('[data-a=kcalReviewKeep]')
        pg.wait_for_timeout(400)
        a = [ev(GOALS), ev('S.kcalReview'), ev(TOAST)]
        check('seguir: nada cambia, y empieza otra quincena', a[0]['k'] == 2329 and 'adj' not in a[0] and a[1]['from'] == TODAY and a[1]['list'] == [{'d': TODAY, 'a': 'ok', 'k': 2329, 'n': 2329, 'r': -.4}] and a[2] == 'Hecho. Próxima revisión, el 1 de febrero', a)
        seed(pg)
        open_it(pg)
        pg.click('[data-a=kcalReviewKeep]')
        pg.wait_for_timeout(400)
        a = [ev(GOALS), ev('S.kcalReview.list')]
        check('dejarlo como está aunque proponga otras: se apunta cuáles', a[0]['k'] == 2329 and 'adj' not in a[0] and a[1] == [{'d': TODAY, 'a': 'no', 'k': 2329, 'n': want, 'r': round(rate, 2)}], a)
        seed(pg, ws=[])
        open_it(pg)
        pg.click('[data-a=kcalReviewSkip]')
        pg.wait_for_timeout(400)
        check('sin datos se puede saltar', ev('S.kcalReview.list.map(x=>x.a).join()') == 'skip' and ev('S.kcalReview.from') == TODAY and not ev('!!' + card), ev('S.kcalReview'))

        print('El peso, ahí mismo')
        seed(pg, ws=[[20, 82.9], [14, 82.8]])
        check('la tarjeta lo pide', text(pg, '#app .weigh-banner') == 'Revisión quincenal Pésate para hacerla Ver', text(pg, '#app .weigh-banner'))
        open_it(pg)
        a = result(pg)
        for bad in ('', '8', '820', 'x'):
            pg.fill('#kqw', bad)
            pg.click('[data-a=kcalReviewWeigh]')
            pg.wait_for_timeout(60)
        check('uno imposible no se guarda, y se dice', a.startswith('Pésate para hacer la revisión Tu último pesaje es de hace más de tres días.') and ev('S.weightLog.length') == 2 and ev(TOAST) == 'Escribe tu peso en kg (entre 30 y 300)', [a, ev('S.weightLog'), ev(TOAST)])
        pg.fill('#kqw', '82,1')
        pg.press('#kqw', 'Enter')
        pg.wait_for_timeout(300)
        check('con coma y con Intro: queda apuntado, y sale el resultado', ev('S.weightLog.at(-1)') == {'d': TODAY, 'w': 82.1} and ev('S.biometrics.w') == 82.1 and result(pg).startswith('Vas bien') and not ev("!!document.getElementById('kqw')"), [ev('S.weightLog'), result(pg)])
        seed(pg, rec=rec(6), ws=[[5, 82.5]], days=6)
        open_it(pg)
        a = [result(pg), ev("[...document.querySelectorAll('.kq-head small')].map(e=>e.textContent)"), ev("document.querySelectorAll('.kq-bars .next').length"), ev("!!document.getElementById('kqw')"), ev("!!document.querySelector('#sh .sticky-btn')")]
        check('antes de tiempo: en qué día va, cómo lleva lo anotado y el peso de hoy; sin nada que decidir', a[0].startswith('Día 7 de 15 Tu próxima revisión será el 26 de enero.') and a[1:] == [['Aún es pronto', 'Se cumplen'], 9, True, False], a)

        print('A mano, y con poco peso')
        man = {'k': 2100, 'c': 40, 'p': 35, 'f': 25}
        ws = [[14, 82], [0, 82]]
        seed(pg, man=man, ws=ws)
        open_it(pg)
        want_man = proposal(MAN, CUT, ws, k=2100)
        a = result(pg)
        pg.click('[data-a=kcalReviewApply]')
        pg.wait_for_timeout(400)
        g = ev(GOALS)
        check('con las kcal a mano cambian ellas, con sus porcentajes, y siguen a mano', a.startswith('Propuesta 2100 %d kcal' % want_man) and [g[x] for x in ('k', 'c', 'p', 'f', 'man')] == [want_man, 40, 35, 25, 1] and ev('S.kcalReview.sig') == 'm%d' % want_man, [a, g, want_man])
        seed(pg, bio={'sex': 'F', 'age': '30', 'h': '168', 'w': '50', 'act': '1', 'goal': '0'}, ws=[[14, 50.4], [0, 50]])
        open_it(pg)
        a = [result(pg), ev("[...document.querySelectorAll('#sh .sticky-btn button')].map(e=>e.textContent)")]
        pg.click('#sh .sticky-btn .primary')
        check('con poco peso para la altura no propone bajar, aunque vaya al ritmo previsto: ofrece cambiar de objetivo', a[0].startswith('Mejor no bajar de peso') and a[1] == ['Seguir con 1448 kcal', 'Cambiar de objetivo'] and nv.until(pg, "!!document.getElementById('mny')", 4000), a)

        print('El mínimo de kcal')
        small = {'sex': 'F', 'age': '50', 'h': '155', 'w': '55', 'act': '0', 'goal': '0'}
        tiny = {'sex': 'F', 'age': '70', 'h': '150', 'w': '45', 'act': '0', 'goal': '0'}
        floor_note = 'Para perder peso, la app no baja de %d kcal: comer menos solo conviene con la supervisión de un profesional.'
        out = []
        for bio, dt, k, diff, note in (
                (small, 0, 1200, '−129 kcal', floor_note % 1200), (small, 2, 1200, '−129 kcal', floor_note % 1200), (small, 3, 1329, '±0 kcal', ''),
                ({**MAN, 'age': '30', 'h': '175', 'w': '70', 'act': '0'}, 0, 1500, '−478 kcal', floor_note % 1500), (MAN, 0, 2055, '−685 kcal', ''),
                (tiny, 0, 1052, '±0 kcal', 'Ya gastas menos de 1200 kcal, así que no se resta nada: comer menos solo conviene con la supervisión de un profesional.')):
            seed(pg, bio=bio, dt=dt)
            ev('A.openMyNutrition()')
            pg.wait_for_timeout(300)
            got = [ev('S.nutritionGoals.k'), text(pg, '#mny .goals-diff'), text(pg, '#mny .goals-ring-center'), text(pg, '#mny .goals-note')]
            if got[:3] != [k, diff, '%d kcal' % k] or not got[3].endswith(' kcal). ' + note if note else ' kcal).'):
                out.append([bio, dt, got])
        check('un objetivo para perder peso no baja de 1200 o 1500 kcal, y «Mi nutrición» dice por qué; los demás, como siempre', not out, out)
        seed(pg, bio=small, dt=0)
        g = ev(GOALS)
        check('lo que sube son los hidratos: la proteína y la grasa siguen yendo por kilo', [half_up(g['k'] * g[x] / 100 / y) for x, y in (('p', 4), ('f', 9))] == [132, 44] and g['c'] == 23, g)
        ev('A.openMyNutrition()')
        pg.wait_for_timeout(250)
        pg.fill('[data-c=goalsWeight]', '53')
        pg.press('[data-c=goalsWeight]', 'Tab')
        pg.wait_for_timeout(200)
        a = [ev('S.nutritionGoals.k')]
        ev("S.nutritionGoals.k=973;repairState()")
        a.append(ev('S.nutritionGoals.k'))
        ev("Object.assign(S.nutritionGoals,{k:973,man:1});repairState();A.openMyNutrition()")
        pg.wait_for_timeout(250)
        a += [ev('S.nutritionGoals.k'), 'no baja de' in text(pg, '#mny .goals-note')]
        pg.click('[data-a=goalsRecalculate]')
        pg.wait_for_timeout(250)
        a += [ev('S.nutritionGoals.k'), 'no baja de' in text(pg, '#mny .goals-note')]
        check('al pesarse sigue; si la app publicada las ha bajado, al abrir esta vuelven; a mano se respeta lo que se ponga, hasta que se recalcula', a == [1200, 1200, 973, False, 1200, True], a)
        up = [[14, 56.2], [0, 55]]
        more = proposal(small, (0, .75), up, low=1200)
        out = []
        for name, bio, ws, want_text, mark in (
                ('baja más de lo previsto, sin pasar de lo que busca', small, [[14, 55.6], [0, 55]], 'Vas bien Bajas algo más deprisa de lo previsto, pero no más de lo que buscas: no hace falta cambiar nada. 1200 kcal al día', 'Baja a buen ritmo'),
                ('no baja', small, [[14, 54.8], [0, 55]], 'No conviene bajar más Tu peso no va como estaba previsto, pero con 1200 kcal no conviene comer menos sin la supervisión de un profesional.', 'Sube'),
                ('baja más de lo que busca', small, up, 'Propuesta 1200 %d kcal Bajas más deprisa de lo previsto.' % more, 'Baja más deprisa')):
            seed(pg, bio=bio, dt=0, ws=ws)
            open_it(pg)
            got = [result(pg), text(pg, '.kq-head small')]
            if not got[0].startswith(want_text) or got[1] != mark:
                out.append([name, got, want_text])
        check('la revisión cuenta con él: entre lo previsto con esas kcal y lo que se busca, va bien', not out, out)
        pg.click('[data-a=kcalReviewApply]')
        pg.wait_for_timeout(300)
        check('y lo que propone es lo que queda', ev('S.nutritionGoals.k') == more > 1250, [ev('S.nutritionGoals.k'), more])

        print('Datos dañados')
        out = []
        for bad in ("S.kcalReview='x'", "S.kcalReview={from:'2026-99-99',since:'',sig:'p2|M|178|2',list:[]}", "S.kcalReview={from:5,sig:null}", "S.kcalReview={from:'2999-01-01',since:1,sig:'p2|M|178|2',list:'x'}", "S.kcalReview={from:'%s',since:'',sig:'p2|M|178|2',list:[null,5,{d:'x'},{d:'%s',a:'set',k:'<img src=x onerror=window.__bad=1>',n:1,r:0},{d:'%s',a:'zz',k:1,n:1,r:0},{d:'%s',a:'ok',k:2000,n:2000,r:'<img src=x onerror=window.__bad=1>'}]}" % ((day(15),) + (day(20),) * 3),
                    "S.nutritionGoals.adj='x'", "S.nutritionGoals.adj={v:'<b>',s:'M|178|2'}", "S.nutritionGoals.adj={v:99999,s:'M|178|2'}", "S.nutritionGoals.adj={v:-100}", "S.weightLog=[];S.meals={}"):
            seed(pg)
            ev(bad + ';repairState();R()')
            open_it(pg)
            if not result(pg) or 'NaN' in text(pg) or ev('S.nutritionGoals.k') != 2329 or ev('!!window.__bad'):
                out.append([bad, result(pg), ev(GOALS)])
        check('nada se rompe, las kcal siguen y no se mete código', not out, out)

        print('La app publicada, con lo guardado aquí')
        seed(pg)
        open_it(pg)
        pg.click('[data-a=kcalReviewApply]')
        pg.wait_for_timeout(300)
        saved = ev('[S.nutritionGoals,S.kcalReview]')
        old.evaluate("([g,r])=>{sheet();S.nutritionGoals=g;S.kcalReview=r;saveState();A.openMyNutrition()}", saved)
        a = text(old, '#mny')
        old.evaluate("sheet();A.selectTab(2);A.openWeight()")
        old.fill('#wv', '81')
        old.click('[data-a=weightAdd]')
        old.wait_for_timeout(200)
        old.reload()
        nv.until(old, 'window.__ffok')
        c = old.evaluate('[S.nutritionGoals.adj,S.kcalReview,S.nutritionGoals.k]')
        check('lo enseña sin fallos y lo conserva, también al pesarse (ahí, con las kcal de la fórmula)', str(want) in a and c == [saved[0]['adj'], saved[1], half_up(spend({**MAN, 'w': '81'})[1] * .85)], [a[:200], c])
        seed(old, bio=small, dt=0)
        old.evaluate('A.openMyNutrition()')
        old.wait_for_timeout(250)
        check('y sin el mínimo: sus kcal, las de la fórmula', old.evaluate('S.nutritionGoals.k') == 997 and text(old, '#mny .goals-note').endswith(' kcal).'), [old.evaluate('S.nutritionGoals.k'), text(old, '#mny .goals-note')])
        old.context.close()
        pg.context.close()

        print('Los textos legales')
        # cada apartado, con sus párrafos
        legal = """(v=>{A.openLegal(0,{dataset:{v}});return new Promise(r=>{const t=setInterval(()=>{const s=[...document.querySelectorAll('#sh .sheet section')].filter(e=>e.querySelector('h2'));
          if(s.length>10){clearInterval(t);r(Object.fromEntries(s.map(e=>[e.querySelector('h2').textContent,[...e.querySelectorAll('p,li')].map(x=>x.textContent)])))}},50)})})"""
        heads = {'es': ('8. Información sobre entrenamiento, salud y nutrición', ['Consultar siempre a un profesional.', 'Objetivos de calorías y revisión quincenal.', 'Imágenes y vídeos de los ejercicios.']),
                 'en': ('8. Information about training, health, and nutrition', ['Always consult a professional.', 'Calorie goals and the two-week check-in.', 'Exercise images and videos.'])}
        says = {'es': [['son propuestas de carácter general y orientativo', 'El usuario decide siempre si las sigue.'], ['debe consultar siempre a un profesional cualificado: un dietista-nutricionista'],
                       ['son solo una propuesta', 'solo se aplican si el usuario los acepta', 'siempre debe consultarse a un dietista-nutricionista o a otro profesional cualificado del sector'],
                       ['son una propuesta de cómo ejecutarlos', 'debe preguntar o informarse siempre con un profesional cualificado']],
                'en': [['are general suggestions, for guidance only', 'always the user’s decision'], ['must always consult a qualified professional: a registered dietitian or nutritionist'],
                       ['are only a suggestion', 'applied only if the user accepts them', 'must always consult a registered dietitian or nutritionist, or another qualified professional in the field'],
                       ['are a suggestion of how to perform them', 'must always ask or get information from a qualified professional']]}
        kept = {'es': 'las revisiones quincenales de tus calorías (la fecha, las calorías de antes y las nuevas, y cuánto cambió tu peso)', 'en': 'the two-week check-ins of your calories (the date, the previous and new calories, and how much your weight changed)'}
        sizes = []
        for lang in ('es', 'en'):
            pg = new(lang=lang)
            asked = pg.evaluate("!!document.querySelector('[data-a=consentAccept]')")
            sec = pg.evaluate(legal + "('terms')").get(heads[lang][0], [])
            sizes.append(len(sec))
            bad = [[h, x] for k, (h, xs) in enumerate(zip([''] + heads[lang][1], says[lang])) for x in xs if k >= len(sec) or x not in sec[k] or not sec[k].startswith(h)]
            pg.evaluate('sheet()')
            policy = [t for v in pg.evaluate(legal + "('privacy')").values() for t in v]
            check('el Aviso legal y la Política de privacidad, sin tener que aceptar nada otra vez (%s)' % lang, not bad and not asked and sum(kept[lang] in t for t in policy) == 1, [bad, asked, sec[:5]])
            pg.context.close()
        check('con los mismos párrafos en los dos idiomas', sizes == [7, 7], sizes)
        old = nv.page(b, prod, nv.Library(), errs, day=TODAY)
        sec = old.evaluate(legal + "('terms')").get(heads['es'][0], [])
        check('en la app publicada, los de siempre', len(sec) == 5 and sec[1].endswith('se recomienda consultar a un profesional cualificado.'), sec[:2])
        old.context.close()

        print('Una pantalla estrecha y en inglés')
        out, notes = [], []
        for lang in ('es', 'en'):
            pg = new(width=320, lang=lang)
            for o in (dict(macro=[1, .7, 1.3]), dict(eat=1.2, ws=[[14, 122.4], [0, 122.4]], bio={**MAN, 'w': '122.4', 'act': '4'}), dict(ws=[[20, 82.9]]), dict(rec={**rec(6), 'list': [{'d': day(6), 'a': x, 'k': 3329, 'n': 3190, 'r': -.41} for x in ('set', 'no', 'ok', 'skip', 'off')]}, days=6),
                      dict(bio={'sex': 'F', 'age': '30', 'h': '168', 'w': '50', 'act': '1', 'goal': '0'}, ws=[[14, 50.4], [0, 50]])):
                seed(pg, **o)
                open_it(pg)
                bad = pg.evaluate("""(()=>{const out=[];document.querySelectorAll('#kqp *,#sh .sticky-btn *').forEach(e=>{if(e.closest('svg,.cr-top'))return;const r=e.getBoundingClientRect(),d=getComputedStyle(e).display;
                  if(d!='none'&&r.width&&(e.scrollWidth>e.clientWidth+1&&d!='inline'||r.right>innerWidth||r.left<0))out.push([e.className||e.tagName,e.innerText.slice(0,40),e.scrollWidth,e.clientWidth])});return out})()""")
                if bad:
                    out.append([lang, o, bad])
            for bio in (small, tiny):
                seed(pg, bio=bio, dt=0)
                pg.evaluate('A.openMyNutrition()')
                pg.wait_for_timeout(250)
                notes.append(text(pg, '#mny .goals-note').split(' kcal). ')[-1])
                if pg.evaluate("document.querySelector('#sh .sheet').scrollWidth>innerWidth"):
                    out.append([lang, 'Mi nutrición'])
            if lang == 'en':
                check('el mínimo, también en inglés', notes[2:] == ["For weight loss, the app won't go below 1200 kcal: eating less is only advisable under a professional's supervision.",
                                                                     "You already burn less than 1200 kcal, so nothing is subtracted: eating less is only advisable under a professional's supervision."], notes)
                seed(pg)
                strip = text(pg, '#app .weigh-banner')
                pg.evaluate('A.openMyNutrition()')
                pg.wait_for_timeout(300)
                row = text(pg, '#mny .kq-row')
                pg.evaluate('sheet()')
                open_it(pg)
                page = text(pg)
                check('en inglés, la tarjeta', strip == 'Two-week check-in Your kcal need an adjustment Show', strip)
                check('también la fila y la página', row == 'Two-week check-in Due now' and all(x in page for x in ('January 2 to January 16', 'Suggestion 2329 %d kcal' % want, 'was 256', 'Dropping slowly', '−0.4 kg', 'On target', '15 of 15 days logged', 'This is only a suggestion')), [row, page])
            pg.context.close()
        check('a 320 px, en los dos idiomas, todo cabe', not out, out)
        check('sin errores de página', not errs, errs)
        b.close()
    print('\n%d correctas, %d fallan' % (len(passes), len(fails)))
    return not fails


def nv_num(v):
    """Un número con un decimal como mucho, redondeado como la app y con punto."""
    return ('%.1f' % (int(v * 10 + .5) / 10)).rstrip('0').rstrip('.')


if __name__ == '__main__':
    a = sys.argv[1:]
    sys.exit(0 if main(a[0] if a else 'dist/pruebas/index.html', a[1] if len(a) > 1 else 'dist/stratafit.html') else 1)
