"""Versión de pruebas (14-12-2026, y 15-12-2026): el programa predefinido «Híbrido ondulante» (src/js/programs/ondulante,
README.md), de la rutina del propietario («Entrenamiento híbrido (Ondulante)»).
- La app publicada, igual: siete programas, sin él.
- En la versión de pruebas, el octavo, con su nota y sus 21 días: tres semanas de lunes a domingo, con entreno el lunes, el
  miércoles y el viernes. Cada día, los ejercicios de la rutina (de la librería), con las series, las repeticiones y el
  descanso de su cualidad, y un final de EMOM o AMRAP: un bloque de 4 ejercicios y 4 rondas.
- Los tres ejercicios que la librería no tenía (programs/ondulante/ejercicios): en la librería, con su figura, sus músculos,
  cómo se hacen y sus otros nombres al buscar; no en la app publicada.
- Desde Programas: su tarjeta (3 entrenos por semana), con las demás más grandes que en la app publicada (16-12-2026: casi 16:9,
  css/pruebas/programas.css), y su vista previa (la nota, el ciclo de 21 días, los días y los finales
  con su código, EMOM o AMRAP, sin descanso, y no como superseries: programs/ondulante/bloques); al elegirlo, el plan es el
  suyo. Las tres semanas, cada una con su reparto, y la cuarta vuelve a la primera. En Overview, el final en su tarjeta, con
  su reloj y sin tempo (programs/ondulante/finales); como predefinido, fijo (solo «Cambiar») y con «Ordenar esta semana» en el
  menú. Los minutos del día cuentan los del final.
- En el entreno, los finales: su tarjeta, sin tempo ni descanso, con el reloj del EMOM (minuto a minuto, con el ejercicio que
  toca, que queda hecho al acabar su minuto; pausa, seguir y reiniciar) y el del AMRAP (+1 ronda, rondas de más o de menos y
  las rondas hechas al acabar).
- Los niveles: principiante, sin los finales, con 8-10 repeticiones y variantes guiadas (también en lo que solo lleva este
  programa); avanzado, con una serie más en los primeros ejercicios. Cada uno, su nota en la vista previa.
- En inglés, traducido; y sin errores de página.

  python3 build.py && python3 build.py --pruebas && python3 tests/ondulante.py [dist/pruebas/index.html] [dist/stratafit.html]
"""
import json
import os
import re
import sys

from playwright.sync_api import sync_playwright

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import nutricion_v5 as nv  # noqa: E402  la página con la cuenta de prueba
from browser import launch  # noqa: E402

passes, fails = [], []
NAME = 'Híbrido ondulante'
SHEET = "(s=>s?s.innerText.replace(/\\s+/g,' ').trim():'')(document.querySelector('#sh .sheet'))"
DIALOG = "(d=>d?d.innerText.replace(/\\s+/g,' ').trim():'')(document.querySelector('#dg'))"
# los botones de cada ejercicio al editar en Overview (sin las tres rayas para moverlo: tests/arrastrar.py)
EDIT_BTNS = "[...document.querySelectorAll('#app .exercise-row button:not(.drag-handle),#app .exercise-row select,#app .final-item button,#app .final-item select')].map(b=>b.dataset.a||b.dataset.c)"
NEW = {'Snatch high pull': ['CrossFit', 'Full', 'Halterofilia', 'Barra', 'high pull'], 'Glute-ham raise': ['Culturismo', 'Isquios y glúteos', 'Curl femoral', 'Peso corporal', 'ghr'],
       'Sentadilla sin peso': ['Culturismo', 'Cuádriceps', 'Sentadilla', 'Peso corporal', 'air squat']}
APP = "document.getElementById('app').innerText.replace(/\\s+/g,' ')"
TXT = "(e=>e?e.innerText.replace(/\\s+/g,' ').trim():'')(document.querySelector(%s))"
R = 'Descanso'
DAYS = ['Fuerza · Tren inferior', R, 'Potencia · Tren superior', R, 'Hipertrofia · Full Body', R, R,
        'Potencia · Tren inferior', R, 'Hipertrofia · Tren superior', R, 'Fuerza · Full Body', R, R,
        'Hipertrofia · Tren inferior', R, 'Fuerza · Tren superior', R, 'Potencia · Full Body', R, R]
EMOM1 = [['Flexiones', 25], ['Box jump', 15], ['Kettlebell swing', 20], ['Dominadas', 6]]
EMOM2 = [['Thruster', 10], ['Step up', 16], ['Flexiones', 25], ['Sit-ups', 25]]
AMRAP1 = [['Dominadas', 5], ['Flexiones', 20], ['Sentadilla sin peso', 15], ['Sit-ups', 25]]
AMRAP2 = [['Power clean', 10], ['Flexiones', 20], ['Box jump', 15], ['Russian twist', 20]]
# cada día de entreno, como lo dice la rutina: su posición en el ciclo, su descanso, sus ejercicios (nombre, series y
# repeticiones; con descanso propio, el cuarto) y su final
PLAN = [
    (0, 180, [['Sentadilla', 4, [3, 4]], ['Peso muerto rumano', 3, [3, 4]], ['Sentadilla búlgara', 3, [3, 4]], ['Gemelo a una pierna', 3, [3, 4]]], EMOM1),
    (2, 120, [['Press banca', 3, [4, 6]], ['Remo mancuerna', 3, [4, 6]], ['Press militar sentado con barra', 3, [4, 6]], ['Dominadas', 3, [4, 6]]], AMRAP2),
    (4, 90, [['Press banca mancuernas', 3, [8, 10]], ['Hack squat', 3, [8, 10]], ['Elevaciones laterales a una mano en polea', 3, [8, 10]], ['Gemelo de pie', 3, [15, 15]]], EMOM2),
    (7, 120, [['Prensa unilateral', 3, [4, 6]], ['Hip thrust', 3, [4, 6]], ['Peso muerto con barra hexagonal', 3, [4, 6]], ['Zancadas', 3, [4, 6]]], AMRAP1),
    (9, 90, [['Press banca mancuernas', 3, [8, 10]], ['Press Arnold', 3, [8, 10]], ['Remo con barra', 3, [8, 10]], ['Dominadas', 3, [8, 10]]], EMOM1),
    (11, 180, [['Press banca', 3, [3, 4]], ['Sentadilla', 3, [3, 4]], ['Dominadas lastradas', 3, [3, 4]], ['Peso muerto con barra hexagonal', 3, [3, 4]]], AMRAP2),
    (14, 90, [['Sentadilla', 3, [8, 10]], ['Curl femoral sentado', 3, [8, 10]], ['Peso muerto rumano mancuernas', 3, [8, 10]], ['Zancadas', 3, [6, 8]], ['Abducción en máquina', 3, [8, 10]]], EMOM2),
    (16, 180, [['Press banca', 3, [3, 4]], ['Remo con barra', 3, [3, 4]], ['Press militar barra', 3, [3, 4]], ['Dominadas lastradas', 3, [4, 6]], ['Crunch en polea', 3, [12, 15], 60]], AMRAP2),
    (18, 120, [['Snatch high pull', 3, [4, 6]], ['Press hombro mancuernas', 3, [4, 6]], ['Hip thrust', 3, [4, 6]], ['Glute-ham raise', 3, [4, 6]], ['Crunch en polea', 3, [12, 15], 60]], EMOM1),
]


def check(name, cond, info=''):
    (passes if cond else fails).append(name)
    print(('  ok   ' if cond else '  FALLA'), name, ('' if cond else str(info)[:900]))


def expected(day):
    """Los ejercicios de un día como los deja el programa: [nombre, series, rango, descanso, bloque]."""
    _, rest, main, fin = day
    return [[e[0], e[1], e[2], e[3] if len(e) > 3 else rest, None] for e in main] + [[n, 4, [r, r], 30, 1] for n, r in fin]


def main(path, prod):
    errs = []
    with sync_playwright() as p:
        b = launch(p)

        print('La app publicada, igual')
        pg = nv.page(b, prod, nv.Library(), errs)
        ev = pg.evaluate
        ev("A.openPrograms()")
        pg.wait_for_timeout(500)
        check('siete programas, sin el ondulante', ev("PROGRAM_NAMES.length") == 7 and NAME not in ev("PROGRAM_NAMES") and NAME not in ev(SHEET)
              and 'Híbrido ondulante' not in open(prod, encoding='utf-8').read(), ev("PROGRAM_NAMES"))
        check('ni los ejercicios nuevos', not ev("EXERCISES.filter(e=>%s.includes(e.n)).length" % json.dumps(list(NEW)))
              and not any(n in open(prod, encoding='utf-8').read() for n in ('Snatch high pull', 'Glute-ham raise', 'Sentadilla sin peso')))
        sizes = ev("[...document.querySelectorAll('#sh .pg-card')].map(c=>{const r=c.getBoundingClientRect(),b=c.querySelector('.program-row b');return [Math.round(r.width),Math.round(r.height),parseFloat(getComputedStyle(b).fontSize)]})")
        check('sus tarjetas de Programas, como siempre: 112 px de alto y el nombre de 17 px', sizes and all(h == 112 and f == 17 for w, h, f in sizes), str(sizes))
        pg.context.close()

        print('El programa')
        pg = nv.page(b, path, nv.Library(), errs)
        ev = pg.evaluate
        check('el octavo programa, detrás de los de siempre, con su nota y la de cada nivel', ev("PROGRAM_NAMES.length") == 8 and ev("PROGRAMS.length") == 8 and ev("PROGRAM_NAMES[7]") == NAME
              and ev("PROGRAM_NAMES.slice(0,7).join()") == 'Bro Split,Hyrox / CrossFit,Torso / Pierna,Push Pull Leg,Híbrido,Full Body,Glúteo y pierna')
        plan = ev("JSON.stringify(parseProgram(7))")
        plan = json.loads(plan)
        check('21 días: tres semanas con entreno el lunes, el miércoles y el viernes', [d['n'] for d in plan] == DAYS, [d['n'] for d in plan])
        got = {i: [[e['n'], e['s'], e.get('rg'), e.get('r'), e.get('b')] for e in plan[i]['ex']] for i, *_ in PLAN}
        bad = [DAYS[d[0]] for d in PLAN if got[d[0]] != expected(d)]
        check('cada día, los ejercicios de la rutina con sus series, repeticiones y descanso, y su final en una serie gigante de 4 rondas', not bad,
              json.dumps({k: got[next(d[0] for d in PLAN if DAYS[d[0]] == k)] for k in bad}, ensure_ascii=False))
        check('todos los ejercicios son de la librería', ev("parseProgram(7).every(d=>d.ex.every(e=>EXERCISES.some(x=>x.n==e.n)))"))

        print('Los ejercicios nuevos')
        lib = json.loads(ev("JSON.stringify(EXERCISES.filter(e=>%s.includes(e.n)))" % json.dumps(list(NEW))))
        check('en la librería, con su grupo, su tipo, su material y sus músculos', len(lib) == 3 and all([e['c'], e['g'], e['t'], e['q']] == NEW[e['n']][:4] and e['p'] and e['s'] for e in lib),
              json.dumps(lib, ensure_ascii=False))
        check('cada uno, con su figura', ev("%s.every(n=>exHasFigure(n)&&!!FIG_POSES[n])" % json.dumps(list(NEW))))
        check('y se encuentran por sus otros nombres', all(ev("EXERCISES.filter(e=>exSearchText(e).includes(%s)).map(e=>e.n)" % json.dumps(NEW[n][4])) == [n] for n in NEW),
              str([ev("EXERCISES.filter(e=>exSearchText(e).includes(%s)).map(e=>e.n)" % json.dumps(NEW[n][4])) for n in NEW]))
        how = {}
        for n in NEW:
            ev("A.exerciseHowTo(0,{dataset:{n:%s}})" % json.dumps(n))
            pg.wait_for_function("!!document.querySelector('#sh .howto-text')", timeout=8000)
            pg.wait_for_timeout(600)
            how[n] = [ev(SHEET), ev("!!document.querySelector('#sh svg[data-f3]')")]
            ev("A.closeSheet()")
            pg.wait_for_timeout(200)
        check('cómo se hacen, con su figura que se mueve', all(v[1] for v in how.values()) and 'agarre ancho de la arrancada' in how['Snatch high pull'][0]
              and 'rodillas justo detrás del acolchado' in how['Glute-ham raise'][0] and 'brazos estirados al frente' in how['Sentadilla sin peso'][0],
              str({k: [v[0][:120], v[1]] for k, v in how.items()}))

        ev("A.openPrograms()")
        pg.wait_for_timeout(500)
        cards = ev("[...document.querySelectorAll('#sh .pg-card')].map(c=>c.innerText.replace(/\\s+/g,' ').trim())")
        mine = [c for c in cards if NAME in c]
        check('en Programas, su tarjeta: 3 entrenos por semana', len(mine) == 1 and '3 entrenos por semana' in mine[0] and ev("!!document.querySelector('#sh .pg-card[data-i=\"7\"]')"), str(cards))
        # las tarjetas de Programas, más grandes (16-12-2026): a lo ancho y casi 16:9 (a 390 px, 203 de alto), con el nombre de 24 px
        sizes = ev("[...document.querySelectorAll('#sh .pg-card')].map(c=>{const r=c.getBoundingClientRect(),b=c.querySelector('.program-row b');return [Math.round(r.width),Math.round(r.height),parseFloat(getComputedStyle(b).fontSize)]})")
        vw = ev("innerWidth")
        check('las tarjetas de Programas, más grandes: a lo ancho, casi 16:9 (más de 180 px de alto) y el nombre de 24 px',
              len(sizes) == 8 and all(w >= vw - 40 and 180 <= h <= 240 and abs(h - .52 * vw) < 3 and f == 24 for w, h, f in sizes), str([vw, sizes]))
        ev("A.openProgramPreview(7,{})")
        pg.wait_for_timeout(500)
        s = ev(SHEET)
        check('su vista previa: la nota, el ciclo de 21 días y sus días', 'Periodización ondulante en ciclos de 3 semanas' in s and 'el plan propone 4' in s and 'Ciclo de 21 días' in s
              and 'Día 1 · Fuerza · Tren inferior' in s and 'Día 19 · Potencia · Full Body' in s, s[:600])
        codes = ev("[...document.querySelectorAll('#sh .card:not(.technique-list) .technique-code')].map(c=>c.textContent.trim())")
        legend = ev("(c=>c?c.innerText.replace(/\\s+/g,' ').trim():'')(document.querySelector('#sh .technique-list'))")
        check('los finales salen con su código, EMOM o AMRAP, también en la leyenda', codes.count('EMOM') == 20 and codes.count('AMRAP') == 16 and 'SS' not in codes and 'SG' not in codes
              and legend.replace(' ', '') == 'TécnicasdeintensidadEMOMUnejercicioalempezarcadaminutoAMRAPTantasrondascomopuedas', str([legend, codes[:10]]))
        check('y sin descanso: lo lleva su reloj', '· 4 × 25 reps ·' not in s and '· 4 × 6 reps ·' not in s and 'Dominadas · 4 × 6 reps Día 20' in s and 'Kettlebell swing · 4 × 20 reps EMOM' in s
              and 'Snatch high pull · 3 × 4-6 reps · 2:00' in s, s[s.find('Día 19'):s.find('Día 19') + 500])
        notes = {}
        for lv in ('ini', 'ava', 'int'):
            ev("document.querySelector('#sh [data-a=previewChooseLevel][data-v=%s]').click()" % lv)
            pg.wait_for_timeout(300)
            notes[lv] = ev("document.querySelector('#sh .m-n6-0-10').textContent.replace(/\\s+/g,' ').trim()")
        check('y la nota de cada nivel', notes['ini'].startswith('Las mismas sesiones de lunes, miércoles y viernes, sin los EMOM y AMRAP finales')
              and notes['ava'].startswith('Una serie más en los tres primeros ejercicios') and notes['int'].startswith('Periodización ondulante'), str(notes))
        ev("document.querySelector('#sh [data-a=programSelect]').click()")
        pg.wait_for_timeout(300)
        d = ev(DIALOG)
        ev("document.querySelector('#dg [data-v=programSelectConfirmed]').click()")
        pg.wait_for_timeout(500)
        check('al elegirlo, el plan es el suyo, con nivel intermedio', 'Pasarás a «Híbrido ondulante» con nivel intermedio.' in d and ev("S.program") == 7 and ev("S.level") == 'int'
              and ev("JSON.stringify(S.plan)") == json.dumps(plan, ensure_ascii=False, separators=(',', ':')), d)
        weeks = ev("[1,2,3,4].map(w=>[0,2,4].map(j=>S.plan[planIndex(j,w)].n))")
        check('cada semana, su reparto; la cuarta vuelve a la primera', weeks == [DAYS[0:5:2], DAYS[7:12:2], DAYS[14:19:2], DAYS[0:5:2]]
              and ev("[1,3,5,6].every(j=>S.plan[planIndex(j,2)].n=='Descanso')"), str(weeks))
        ev("A.closeSheet();S.tab=0;S.week=1;S.selectedWeekday=0;syncSel();R()")
        pg.wait_for_timeout(300)
        day = ev(TXT % "'#app .day-hero .stats'")
        check('los minutos del día cuentan los 16 del EMOM, no sus series', '65 minutos' in day.lower(), day)
        ev("A.openOverview()")
        pg.wait_for_timeout(400)
        o = ev(APP)
        card = ev(TXT % "'#app .final-card'")
        check('Overview del lunes: los cuatro ejercicios y el final en su tarjeta, con su reloj quieto en 16:00', 'Sentadilla' in o and 'Serie gigante' not in o
              and card.startswith('16:00 EMOM EMOM · 16 min Al empezar cada minuto, haz el ejercicio que toca y descansa lo que quede del minuto: 4 rondas.')
              and 'Min 1 Flexiones 25 reps Min 2 Box jump 15 reps Min 3 Kettlebell swing 20 reps Min 4 Dominadas 6 reps' in card
              and ev("document.querySelectorAll('#app .final-card .final-item').length") == 4, card)
        check('sin tempo, RIR ni descanso en sus ejercicios (sí en los demás)', 'Tempo' not in card and 'RIR' not in card and 'Descanso' not in card and o.count('Tempo') == 4, card)
        ev("A.overviewEdit()")
        pg.wait_for_timeout(300)
        btns = ev(EDIT_BTNS)
        check('como predefinido, fijo: de cada ejercicio solo «Cambiar»', btns and set(btns) == {'openSwap'} and not ev("!!document.querySelector('#app [data-a=openPicker]')"), str(btns))
        ev("A.overviewEdit()")
        pg.wait_for_timeout(200)
        if ev("!!document.querySelector('#dg [data-v=overviewDiscard]')"):
            ev("document.querySelector('#dg [data-v=overviewDiscard]').click()")
        ev("A.overviewBack()")
        pg.wait_for_timeout(300)
        ev("A.closeMenu();A.openMenu()")
        pg.wait_for_timeout(400)
        check('y con «Ordenar esta semana» en el menú', 'weekOrderOpen' in ev("[...document.querySelectorAll('#mn .menu-item')].map(b=>b.dataset.v)"))
        ev("A.closeMenu()")

        print('El entreno: los finales')
        CLOCK = TXT % "'#wodd4'"
        LINE = TXT % "'#wodn4'"
        OKS = "[4,5,6,7].map(i=>W.sets[i].map(s=>s.ok?1:0).join(''))"
        ev("A.startWorkout()")
        pg.wait_for_timeout(600)
        blk = ev(TXT % "'#wodb4'")
        check('el EMOM, en su tarjeta con el reloj (16:00) y sus 4 ejercicios, cada uno con sus repeticiones y una casilla por ronda',
              '16:00 EMOM EMOM · 16 min' in blk and ev("document.querySelectorAll('#wodb4 .final-row').length") == 4
              and ev("document.querySelectorAll('#wodb4 [data-a=toggleSetDone]').length") == 16 and ev("document.querySelectorAll('#app .exercise').length") == 5
              and ev("[...document.querySelectorAll('#wodb4 [data-c=finalReps]')].map(e=>e.value).join()") == '25,15,20,6', blk)
        check('sin tempo, RIR ni descanso (los demás, sí)', 'Tempo' not in blk and 'RIR' not in blk and 'Descanso' not in blk and ev(APP).count('RIR') == 4, blk)
        check('con peso solo lo que lo lleva (el kettlebell swing)', ev("[...document.querySelectorAll('#wodb4 [data-c=finalWeight]')].map(e=>e.dataset.i).join()") == '6')
        ev("document.querySelector('#wodb4 [data-a=toggleSetDone][data-i=\"5\"][data-j=\"0\"]').click()")
        pg.wait_for_timeout(200)
        check('sus series, sin descanso: lo lleva el reloj', ev("W.sets[5][0].ok") and ev("W.restEndsAt") == 0)
        ev("document.querySelector('#wodb4 [data-a=toggleSetDone][data-i=\"5\"][data-j=\"0\"]').click()")
        ev("(e=>{e.value='20';e.dispatchEvent(new Event('change',{bubbles:true}))})(document.querySelector('#wodb4 [data-c=finalReps][data-i=\"4\"]'))")
        check('las repeticiones de un ejercicio, para todas sus rondas', ev("W.sets[4].map(s=>s.r).join()") == '20,20,20,20', ev("W.sets[4].map(s=>s.r).join()"))
        ev("document.querySelector('#wodb4 [data-a=finalStart]').click()")
        pg.wait_for_timeout(400)
        d = ev(CLOCK)
        check('el reloj del EMOM: 5 s para prepararse', re.fullmatch(r'[1-5] Prepárate', d) and ev(LINE) == 'Empieza con Flexiones', [d, ev(LINE)])
        ev("W.wodClock['4'].t0 -= 150000")
        pg.wait_for_timeout(700)
        d, line = ev(CLOCK), ev(LINE)
        check('minuto a minuto, con el ejercicio que toca, resaltado', d.endswith('Min 3/16') and line == 'Ronda 1 de 4: ahora, Kettlebell swing'
              and ev("document.getElementById('ex6').classList.contains('final-now')") and not ev("document.getElementById('ex5').classList.contains('final-now')"), [d, line])
        check('el minuto que acaba deja hecho su ejercicio', ev(OKS) == ['1000', '1000', '0000', '0000'], ev(OKS))
        ev("document.querySelector('#wodb4 [data-a=finalPause]').click()")
        pg.wait_for_timeout(300)
        a = ev(CLOCK)
        pg.wait_for_timeout(1300)
        check('en pausa, se para', 'En pausa' in a and ev(CLOCK) == a and ev("!!document.querySelector('#wodb4 [data-a=finalPause].primary')"), [a, ev(CLOCK)])
        ev("document.querySelector('#wodb4 [data-a=finalPause]').click()")
        pg.wait_for_timeout(1300)
        check('y sigue donde iba', ev(CLOCK) != a and ev(CLOCK).endswith('Min 3/16'), [a, ev(CLOCK)])
        ev("A.togglePause()")
        pg.wait_for_timeout(300)
        a = ev(CLOCK)
        pg.wait_for_timeout(1200)
        check('al parar el entreno, el reloj se para también', 'En pausa' in a and ev(CLOCK) == a and ev("W.wodClock['4'].wp") == 1, [a, ev(CLOCK)])
        ev("A.togglePause()")
        pg.wait_for_timeout(1200)
        check('y sigue al seguir el entreno', ev(CLOCK).endswith('Min 3/16') and not ev("W.wodClock['4'].pa"), ev(CLOCK))
        # la app se cierra con el EMOM en marcha y se vuelve a abrir: al reanudar el entreno, el reloj espera parado donde iba
        ev("R()")
        pg.wait_for_timeout(300)
        pg.reload()
        nv.until(pg, 'window.__ffok')
        pg.wait_for_timeout(300)
        ev("A.resumeWorkout()")
        pg.wait_for_timeout(600)
        a = ev(CLOCK)
        pg.wait_for_timeout(1200)
        check('al reanudar el entreno de la app cerrada, el reloj espera parado donde iba', 'En pausa' in a and ev(CLOCK) == a and ev(LINE) == 'Ronda 1 de 4: ahora, Kettlebell swing'
              and ev("!!document.querySelector('#wodb4 [data-a=finalPause].primary')") and ev(OKS) == ['1000', '1000', '0000', '0000'], [a, ev(LINE), ev(OKS)])
        ev("document.querySelector('#wodb4 [data-a=finalPause]').click()")
        pg.wait_for_timeout(700)
        check('con «Seguir», sigue', ev(CLOCK).endswith('Min 3/16') and not ev("W.wodClock['4'].pa"), ev(CLOCK))
        ev("W.wodClock['4'].t0 -= 900000")
        pg.wait_for_timeout(700)
        check('al acabar sus 16 minutos, todo hecho', ev(CLOCK) == '0:00 Fin' and ev(LINE) == 'EMOM terminado: 16 min.' and ev(OKS) == ['1111'] * 4
              and ev("document.getElementById('wodd4').classList.contains('end')") and ev("!!document.querySelector('#wodb4 [data-a=finalStart]')"), [ev(CLOCK), ev(LINE), ev(OKS)])
        ev("document.querySelector('#wodb4 [data-a=finalStart]').click()")
        pg.wait_for_timeout(300)
        ev("document.querySelector('#wodb4 [data-a=finalReset]').click()")
        pg.wait_for_timeout(200)
        dg = ev(DIALOG)
        ev("document.querySelector('#dg [data-v=finalResetNow]').click()")
        pg.wait_for_timeout(300)
        check('reiniciar el reloj, preguntándolo: vuelve a 16:00 y no toca las rondas', '¿Reiniciar el reloj?' in dg and ev(CLOCK) == '16:00 EMOM' and not ev("W.wodClock['4']")
              and ev(OKS) == ['1111'] * 4, [dg, ev(CLOCK)])
        ev("A.discardWorkout();S.selectedWeekday=2;syncSel();R()")
        pg.wait_for_timeout(300)
        ev("A.startWorkout()")
        pg.wait_for_timeout(600)
        check('el AMRAP del miércoles, en su tarjeta: 15:00', '15:00 AMRAP AMRAP · 15 min Tantas rondas como puedas en 15 min, sin descanso entre ejercicios. El plan propone 4.' in ev(TXT % "'#wodb4'"),
              ev(TXT % "'#wodb4'")[:200])
        ev("document.querySelector('#wodb4 [data-a=finalStart]').click()")
        ev("W.wodClock['4'].t0 -= 65000")
        pg.wait_for_timeout(500)
        ev("document.querySelector('#wodb4 [data-a=finalRound]').click()")
        ev("document.querySelector('#wodb4 [data-a=finalRound]').click()")
        ev("document.querySelector('#wodb4 [data-a=toggleSetDone][data-i=\"4\"][data-j=\"2\"]').click()")
        pg.wait_for_timeout(400)
        d, line = ev(CLOCK), ev(LINE)
        # (la cuenta atrás: 15 min menos el minuto que se ha adelantado el reloj y lo que tarde la página, hasta medio minuto)
        left = (lambda m: int(m[1]) * 60 + int(m[2]) if m else -1)(re.match(r'(\d+):(\d\d) ', d))
        check('«+1 ronda» apunta cada ronda entera; el reloj cuenta atrás y dice las rondas hechas', 810 <= left <= 840 and d.endswith('Ronda 3')
              and line == 'Rondas hechas: 2, y 1 de 4 ejercicios de la siguiente' and ev(OKS) == ['1110', '1100', '1100', '1100'], [d, line, ev(OKS)])
        ev("document.querySelector('#wodb4 [data-a=finalRoundMore]').click()")
        more = ev("[4,5,6,7].map(i=>W.sets[i].length)")
        ev("document.querySelector('#wodb4 [data-a=finalRoundLess]').click()")
        check('una ronda más o menos, para todos sus ejercicios', more == [5] * 4 and ev("[4,5,6,7].map(i=>W.sets[i].length)") == [4] * 4, more)
        for _ in range(3):
            ev("document.querySelector('#wodb4 [data-a=finalRound]').click()")
        check('más rondas que las del plan: se añaden', ev(OKS) == ['11111'] * 4, ev(OKS))
        ev("W.wodClock['4'].t0 -= 900000")
        pg.wait_for_timeout(700)
        check('al acabar, el tiempo y las rondas hechas', ev(CLOCK) == '0:00 Fin' and ev(LINE) == 'Tiempo. Rondas hechas: 5', [ev(CLOCK), ev(LINE)])
        ev("A.discardWorkout()")
        pg.wait_for_timeout(200)

        print('Los niveles')
        ini = json.loads(ev("JSON.stringify(levelPlan(parseProgram(7),'ini',7))"))
        train = [x for x in ini if x['ex']]
        check('principiante: los mismos días, sin los finales, hasta 6 ejercicios y 8-10 repeticiones (o más)', [x['n'] for x in ini] == DAYS and len(train) == 9
              and all(len(x['ex']) <= 6 and all('b' not in e and e['rg'][0] >= 8 for e in x['ex']) for x in train)
              and not any(e['n'] in ('Box jump', 'Thruster', 'Power clean', 'Russian twist', 'Sit-ups') for x in train for e in x['ex']), json.dumps(train[:2], ensure_ascii=False))
        names = [e['n'] for x in train for e in x['ex']]
        check('con variantes guiadas, también en lo que solo lleva este programa', 'Dominadas lastradas' not in names and 'Snatch high pull' not in names and 'Glute-ham raise' not in names
              and 'Dominadas asistidas en máquina' in names and ini[18]['ex'][0]['n'] == 'Kettlebell swing' and 'Curl femoral' in [e['n'] for e in ini[18]['ex']], str(names))
        ava = json.loads(ev("JSON.stringify(levelPlan(parseProgram(7),'ava',7))"))
        d0 = ava[0]['ex']
        check('avanzado: una serie más en los primeros, con más descanso, y el final igual', [d0[0]['s'], d0[0]['rg'], d0[0]['r']] == [5, [3, 5], 210]
              and [e['n'] for e in d0[-4:]] == ['Flexiones', 'Box jump', 'Kettlebell swing', 'Dominadas lastradas'] and all(e.get('b') == 1 and e['s'] == 4 for e in d0[-4:]), json.dumps(d0, ensure_ascii=False))
        check('sin errores de página', not errs, str(errs[:5]))
        pg.context.close()

        print('En inglés')
        pg = nv.page(b, path, nv.Library(), errs, lang='en')
        ev = pg.evaluate
        ev("A.openPrograms()")
        pg.wait_for_timeout(500)
        cards = ev(SHEET)
        ev("A.openProgramPreview(7,{})")
        pg.wait_for_timeout(500)
        s = ev(SHEET)
        # («Full Body» a secas es el nombre de otro programa, que en inglés se queda igual)
        miss = ev("[...(window.__i18nMiss||[])].filter(x=>/ondulante|Tren |· Full Body|Periodización|Fuerza ·|Potencia ·|Hipertrofia ·/.test(x))")
        check('el programa, sus días, su nota y sus finales, traducidos', 'Undulating hybrid' in cards and 'Undulating periodization in 3-week cycles' in s and 'Day 1 · Strength · Lower body' in s
              and 'One exercise at the start of every minute' in s and 'As many rounds as you can' in s
              and 'Day 19 · Power · Full body' in s and not miss, str([[x for x in ('Undulating hybrid', 'Day 1 · Strength · Lower body', 'Day 19 · Power · Full body') if x not in cards + s], miss]))
        check('y los ejercicios nuevos', ev("tr('Sentadilla sin peso')") == 'Air squat' and ev("tr('Snatch high pull')") == 'Snatch high pull')
        ev("document.querySelector('#sh [data-a=programSelect]').click()")
        pg.wait_for_timeout(300)
        ev("document.querySelector('#dg [data-v=programSelectConfirmed]').click()")
        pg.wait_for_timeout(500)
        ev("A.closeSheet();S.tab=0;S.week=1;S.selectedWeekday=0;syncSel();R()")
        pg.wait_for_timeout(300)
        ev("A.openOverview()")
        pg.wait_for_timeout(400)
        card = ev(TXT % "'#app .final-card'")
        check('la tarjeta del final, en inglés', card.startswith('16:00 EMOM EMOM · 16 min At the start of every minute, do that minute’s exercise and rest for whatever is left of it: 4 rounds.')
              and 'Min 1 Push-ups 25 reps' in card, card)
        check('sin errores de página en inglés', not errs, str(errs[:5]))
        pg.context.close()
        b.close()
    print(f'\n{len(passes)} correctas, {len(fails)} fallan')
    if fails:
        print('FALLAN:', *fails, sep='\n  ')
        sys.exit(1)


if __name__ == '__main__':
    ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    main(sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'dist', 'pruebas', 'index.html'), sys.argv[2] if len(sys.argv) > 2 else os.path.join(ROOT, 'dist', 'stratafit.html'))
