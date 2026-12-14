"""Versión de pruebas (14-12-2026): el programa predefinido «Híbrido ondulante» (src/js/programs/ondulante, README.md), de la
rutina del propietario («Entrenamiento híbrido (Ondulante)»).
- La app publicada, igual: siete programas, sin él.
- En la versión de pruebas, el octavo, con su nota y sus 21 días: tres semanas de lunes a domingo, con entreno el lunes, el
  miércoles y el viernes. Cada día, los ejercicios de la rutina (de la librería), con las series, las repeticiones y el
  descanso de su cualidad, y un final de EMOM o AMRAP: una serie gigante de 4 rondas.
- Desde Programas: su tarjeta (3 entrenos por semana) y su vista previa (la nota, el ciclo de 21 días, los días y los finales
  como series gigantes, SG, y no como superseries: programs/ondulante/bloques); al elegirlo, el plan es el suyo. Las tres semanas, cada una con su reparto, y la cuarta vuelve a la primera. En Overview, el
  final como serie gigante; como predefinido, fijo (solo «Cambiar») y con «Ordenar esta semana» en el menú.
- Los niveles: principiante, sin los finales, con 8-10 repeticiones y variantes guiadas (también en lo que solo lleva este
  programa); avanzado, con una serie más en los primeros ejercicios. Cada uno, su nota en la vista previa.
- En inglés, traducido; y sin errores de página.

  python3 build.py && python3 build.py --pruebas && python3 tests/ondulante.py [dist/pruebas/index.html] [dist/stratafit.html]
"""
import json
import os
import sys

from playwright.sync_api import sync_playwright

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import nutricion_v5 as nv  # noqa: E402  la página con la cuenta de prueba
from browser import launch  # noqa: E402

passes, fails = [], []
NAME = 'Híbrido ondulante'
SHEET = "(s=>s?s.innerText.replace(/\\s+/g,' ').trim():'')(document.querySelector('#sh .sheet'))"
DIALOG = "(d=>d?d.innerText.replace(/\\s+/g,' ').trim():'')(document.querySelector('#dg'))"
EDIT_BTNS = "[...document.querySelectorAll('#app .exercise-row button,#app .exercise-row select')].map(b=>b.dataset.a||b.dataset.c)"
R = 'Descanso'
DAYS = ['Fuerza · Tren inferior', R, 'Potencia · Tren superior', R, 'Hipertrofia · Full Body', R, R,
        'Potencia · Tren inferior', R, 'Hipertrofia · Tren superior', R, 'Fuerza · Full Body', R, R,
        'Hipertrofia · Tren inferior', R, 'Fuerza · Tren superior', R, 'Potencia · Full Body', R, R]
EMOM1 = [['Flexiones', 25], ['Box jump', 15], ['Kettlebell swing', 20], ['Dominadas', 6]]
EMOM2 = [['Thruster', 10], ['Step up', 16], ['Flexiones', 25], ['Sit-ups', 25]]
AMRAP1 = [['Dominadas', 5], ['Flexiones', 20], ['Sentadilla', 15], ['Sit-ups', 25]]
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
    (18, 120, [['Clean pull', 3, [4, 6]], ['Press hombro mancuernas', 3, [4, 6]], ['Hip thrust', 3, [4, 6]], ['Curl nórdico', 3, [4, 6]], ['Crunch en polea', 3, [12, 15], 60]], EMOM1),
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

        ev("A.openPrograms()")
        pg.wait_for_timeout(500)
        cards = ev("[...document.querySelectorAll('#sh .pg-card')].map(c=>c.innerText.replace(/\\s+/g,' ').trim())")
        mine = [c for c in cards if NAME in c]
        check('en Programas, su tarjeta: 3 entrenos por semana', len(mine) == 1 and '3 entrenos por semana' in mine[0] and ev("!!document.querySelector('#sh .pg-card[data-i=\"7\"]')"), str(cards))
        ev("A.openProgramPreview(7,{})")
        pg.wait_for_timeout(500)
        s = ev(SHEET)
        check('su vista previa: la nota, el ciclo de 21 días y sus días', 'Periodización ondulante en ciclos de 3 semanas' in s and 'el plan propone 4' in s and 'Ciclo de 21 días' in s
              and 'Día 1 · Fuerza · Tren inferior' in s and 'Día 19 · Potencia · Full Body' in s, s[:600])
        codes = ev("[...document.querySelectorAll('#sh .card:not(.technique-list) .technique-code')].map(c=>c.textContent.trim())")
        legend = ev("(c=>c?c.innerText.replace(/\\s+/g,' ').trim():'')(document.querySelector('#sh .technique-list'))")
        check('los finales salen como series gigantes (SG), no como superseries, también en la leyenda', codes.count('SG') == 36 and 'SS' not in codes
              and legend.replace(' ', '') == 'TécnicasdeintensidadSGSeriegigante', str([legend, codes.count('SG'), codes[:10]]))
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
        ev("A.openOverview()")
        pg.wait_for_timeout(400)
        o = ev("document.getElementById('app').innerText.replace(/\\s+/g,' ')")
        check('Overview del lunes: los cuatro ejercicios y el final como serie gigante', 'Serie gigante' in o and 'Sentadilla' in o and 'Kettlebell swing' in o, o[:500])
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

        print('Los niveles')
        ini = json.loads(ev("JSON.stringify(levelPlan(parseProgram(7),'ini',7))"))
        train = [x for x in ini if x['ex']]
        check('principiante: los mismos días, sin los finales, hasta 6 ejercicios y 8-10 repeticiones (o más)', [x['n'] for x in ini] == DAYS and len(train) == 9
              and all(len(x['ex']) <= 6 and all('b' not in e and e['rg'][0] >= 8 for e in x['ex']) for x in train)
              and not any(e['n'] in ('Box jump', 'Thruster', 'Power clean', 'Russian twist', 'Sit-ups') for x in train for e in x['ex']), json.dumps(train[:2], ensure_ascii=False))
        names = [e['n'] for x in train for e in x['ex']]
        check('con variantes guiadas, también en lo que solo lleva este programa', 'Dominadas lastradas' not in names and 'Clean pull' not in names and 'Curl nórdico' not in names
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
        check('el programa, sus días, su nota y sus series gigantes, traducidos', 'Undulating hybrid' in cards and 'Undulating periodization in 3-week cycles' in s and 'Day 1 · Strength · Lower body' in s
              and 'Giant set' in s
              and 'Day 19 · Power · Full body' in s and not miss, str([[x for x in ('Undulating hybrid', 'Day 1 · Strength · Lower body', 'Day 19 · Power · Full body') if x not in cards + s], miss]))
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
