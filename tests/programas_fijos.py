"""Versión de pruebas (14-12-2026): los programas predefinidos, fijos, y el aviso antes de dejar sin ejercicios un día de un
programa propio (src/js/programs/fijos, README.md; lo que cambia en módulos de la app publicada, en pruebas/parches/01-fijos.json).
- La app publicada, igual: en Overview se edita todo, el menú no tiene «Ordenar esta semana», la Librería tiene «+ Al día»,
  quitar el último ejercicio de un día no pregunta y, si la cuenta trae un orden de la semana (S.weekOrder), no lo usa.
- Un predefinido: al editar en Overview, de cada ejercicio solo «Cambiar» (que funciona) y sus tres rayas para moverlo, sin
  «+ Añadir ejercicio», con el nombre sin editar y una nota que dice qué se puede cambiar. Lo demás que cambiaría el plan no
  hace nada y lo dice. Durante el entreno, el tempo y el descanso se siguen eligiendo. La Librería, sin «+ Al día».
- El orden de la semana: en el menú, «Ordenar esta semana»; mover un día (arrastrándolo: A.weekOrderMove; el gesto, en
  tests/arrastrar.py) y guardar cambia el reparto solo de esta semana (la siguiente vuelve al del programa), se puede deshacer,
  sigue al volver a abrir la app, los días hechos no se mueven, «Volver al orden del programa», con un entreno en curso no se
  abre, y al cambiar de programa se olvida. En un ciclo (Push Pull Leg, de 10 días), igual.
- Un programa propio: se edita todo, sin nota ni «Ordenar esta semana»; quitar el último ejercicio de un día pregunta antes
  (Cancelar no quita nada; Quitar lo deja de descanso y se puede deshacer).
- En inglés, todo traducido; y sin errores de página.

  python3 build.py && python3 build.py --pruebas && python3 tests/programas_fijos.py [dist/pruebas/index.html] [dist/stratafit.html]
"""
import json
import os
import sys

from playwright.sync_api import sync_playwright

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import nutricion_v5 as nv  # noqa: E402  la página con la cuenta de prueba
from browser import launch  # noqa: E402

passes, fails = [], []


def check(name, cond, info=''):
    (passes if cond else fails).append(name)
    print(('  ok   ' if cond else '  FALLA'), name, ('' if cond else str(info)[:700]))


TOAST = "(t=>t?t.innerText.replace(/\\s+/g,' ').trim():'')(document.querySelector('#tt .toast'))"
DIALOG = "(d=>d?d.innerText.replace(/\\s+/g,' ').trim():'')(document.querySelector('#dg'))"
LOCKED = 'En los programas predefinidos solo se cambian unos ejercicios por otros, su orden y el de los días de esta semana'
# los botones de cada ejercicio al editar en Overview (sin sus tres rayas, que no son un botón de acción: HANDLES)
EDIT_BTNS = "[...document.querySelectorAll('#app .exercise-row button:not(.drag-handle),#app .exercise-row select')].map(b=>b.dataset.a||b.dataset.c)"
HANDLES = "document.querySelectorAll('#app .exercise-row .drag-handle').length"
# el reparto de la semana: el día del plan que toca cada día, y lo que dice cada botón de día
SLOTS = "[0,1,2,3,4,5,6].map(j=>planIndex(j))"
DAYS = "[...document.querySelectorAll('#app .days .day')].map(b=>b.textContent.replace(/\\s+/g,'').replace('DÍA',''))"
MENU = "[...document.querySelectorAll('#mn .menu-item')].map(b=>b.dataset.v)"
# los días de «Ordenar esta semana»: su texto, si tiene sus tres rayas, si no se mueve (data-drag-fixed) y si está hecho
ROWS = "[...document.querySelectorAll('#sh .create-day')].map(c=>({t:c.querySelector('b').textContent.trim(),h:!!c.querySelector('.drag-handle'),fixed:c.hasAttribute('data-drag-fixed'),done:/Hecho/.test(c.innerText)}))"


def open_menu(pg):
    pg.evaluate("A.closeMenu();A.openMenu()")
    pg.wait_for_timeout(400)
    return pg.evaluate(MENU)


def close_menu(pg):
    pg.evaluate("A.closeMenu()")
    pg.wait_for_timeout(300)


def overview_edit(pg, wd=0):
    """Overview del día `wd` de la semana, editando."""
    pg.evaluate("S.tab=0;S.selectedWeekday=%d;syncSel();R()" % wd)
    pg.wait_for_timeout(150)
    pg.evaluate("A.openOverview()")
    pg.wait_for_timeout(250)
    pg.evaluate("A.overviewEdit()")
    pg.wait_for_timeout(250)


def overview_close(pg, save=False):
    """Sale de Overview: si pregunta por los cambios, «Descartar» (o, con `save`, «Guardar»)."""
    pg.evaluate("A.overviewEdit()")
    pg.wait_for_timeout(200)
    v = 'overviewSave' if save else 'overviewDiscard'
    if pg.evaluate("!!document.querySelector('#dg [data-v=%s]')" % v):
        pg.evaluate("document.querySelector('#dg [data-v=%s]').click()" % v)
        pg.wait_for_timeout(200)
    pg.evaluate("A.overviewBack()")
    pg.wait_for_timeout(400)


def library_buttons(pg):
    """Los «+ Al día» de la Librería: en la lista de un grupo y en la ficha de un ejercicio (con sus variantes)."""
    ev = pg.evaluate
    ev("A.openLibrary()")
    pg.wait_for_timeout(300)
    ev("A.libraryGroup(0,{dataset:{v:'Pecho'}})")
    pg.wait_for_timeout(300)
    rows = ev("document.querySelectorAll('#sh [data-a=libraryAddToDay]').length")
    ev("A.exerciseDetail(+document.querySelector('#sh .exercise-cell[data-a=exerciseDetail]').dataset.i)")
    pg.wait_for_timeout(700)
    detail = ev("document.querySelectorAll('#sh [data-a=libraryAddToDay]').length")
    ev("A.closeSheet()")
    pg.wait_for_timeout(300)
    return rows, detail


def main(path, prod):
    errs = []
    with sync_playwright() as p:
        b = launch(p)

        print('La app publicada, igual')
        check('no lleva los parches ni los programas fijos', 'ffPruebas' not in open(prod, encoding='utf-8').read() and 'weekOrderOpen' not in open(prod, encoding='utf-8').read())
        pg = nv.page(b, prod, nv.Library(), errs)
        ev = pg.evaluate
        overview_edit(pg)
        btns = ev(EDIT_BTNS)
        check('en Overview se edita todo: series, descanso, rango, Cambiar y Quitar, «+ Añadir ejercicio» y el nombre',
              all(x in btns for x in ('planSetMinus', 'planSetPlus', 'setRest', 'setRepRange', 'openSwap', 'removePlanExercise'))
              and ev("!!document.querySelector('#app [data-a=openPicker]')") and ev("!!document.querySelector('#app input[data-c=setDayName]')"), str(btns))
        overview_close(pg)
        check('el menú no tiene «Ordenar esta semana»', 'weekOrderOpen' not in open_menu(pg) and 'resetWeek' in ev(MENU))
        close_menu(pg)
        rows, detail = library_buttons(pg)
        check('la Librería tiene «+ Al día»', rows > 5 and detail >= 1, str([rows, detail]))
        ev("S.weekOrder={k:'0:int',w:S.week,o:[0,2,1,3,4,5,6]};S.selectedWeekday=1;syncSel();R()")
        pg.wait_for_timeout(200)
        check('con un orden de la semana en la cuenta, no lo usa (y lo conserva)', ev(SLOTS) == [0, 1, 2, 3, 4, 5, 6] and ev(DAYS)[1] == '2' and ev("!!S.weekOrder"), str(ev(DAYS)))
        ev("S.plan[0].ex.splice(1);S.selectedWeekday=0;syncSel();R()")
        overview_edit(pg)
        ev("document.querySelector('#app [data-a=removePlanExercise]').click()")
        pg.wait_for_timeout(250)
        check('quitar el último ejercicio de un día no pregunta', ev(DIALOG) == '' and ev("S.plan[0].ex.length") == 0, ev(DIALOG))
        pg.context.close()

        print('Un programa predefinido, fijo')
        pg = nv.page(b, path, nv.Library(), errs)
        ev = pg.evaluate
        toast = lambda: ev(TOAST)
        plan = lambda: ev("JSON.stringify(S.plan)")
        check('la cuenta de prueba tiene un predefinido de 7 días (Bro Split, nivel intermedio)', ev("S.program===0&&S.level=='int'&&!(S.ownProgramIndex>=0)&&S.plan.length==7"))
        overview_edit(pg)
        btns = ev(EDIT_BTNS)
        note = ev("(p=>p?p.textContent.replace(/\\s+/g,' ').trim():'')(document.querySelector('#app .card.hero+p'))")
        check('Overview, editando: de cada ejercicio solo «Cambiar» y sus tres rayas, sin «+ Añadir ejercicio» y con el nombre sin editar',
              btns and set(btns) == {'openSwap'} and len(btns) == ev("S.plan[S.selectedDay].ex.length") and ev(HANDLES) == len(btns)
              and not ev("!!document.querySelector('#app [data-a=openPicker]')")
              and not ev("!!document.querySelector('#app input[data-c=setDayName]')") and ev("document.querySelector('#app .card.hero h2').textContent") == 'Pecho', str(btns))
        check('y una nota que dice qué se puede cambiar, que se mueven arrastrándolos y dónde se ordena la semana',
              note.startswith('Es un programa predefinido: puedes cambiar un ejercicio por otro con «Cambiar» y moverlo manteniéndolo pulsado y arrastrándolo.')
              and '«Ordenar esta semana»' in note, note)
        order0 = ev("S.plan[S.selectedDay].ex.map(e=>e.n)")
        ev("A.overviewMove([1,0,2,3,4])")
        pg.wait_for_timeout(200)
        moved = ev("S.plan[S.selectedDay].ex.map(e=>e.n)")
        check('el orden de sus ejercicios se cambia (A.overviewMove; el gesto, en tests/arrastrar.py)', moved == [order0[1], order0[0]] + order0[2:], str([order0, moved]))
        overview_close(pg)
        check('y «Descartar» deja el orden de antes', ev("S.plan[S.selectedDay].ex.map(e=>e.n)") == order0)
        overview_edit(pg)
        before = ev("S.plan[S.selectedDay].ex[0].n")
        ev("document.querySelector('#app .exercise-row [data-a=openSwap]').click()")
        pg.wait_for_timeout(300)
        ev("document.querySelector('#sh [data-a=swapDo]').click()")
        pg.wait_for_timeout(300)
        after = ev("({n:S.plan[S.selectedDay].ex[0].n,o:S.plan[S.selectedDay].ex[0].o})")
        check('«Cambiar» cambia el ejercicio por otro, como siempre', after['n'] != before and after['o'] == before, str([before, after]))
        overview_close(pg)
        check('y «Descartar» lo devuelve', ev("S.plan[S.selectedDay].ex[0].n") == before)
        p0 = plan()
        tried = []
        for js in ("A.removePlanExercise(0)", "A.planSetPlus(0)", "A.planSetMinus(0)", "A.linkToPrevious(1)", "A.overviewLink(1)", "A.openPicker()", "A.pickerAdd(0)",
                   "A.libraryAddToDay(0,document.createElement('button'))", "A.toggleWeekView()", "C.setDayName({value:'Otro'})",
                   "C.setRepRange({value:'3-5'},0)", "C.setRest({value:'30'},0)"):
            ev("document.getElementById('tt').innerHTML=''")
            ev(js)
            pg.wait_for_timeout(120)
            tried.append(toast() == LOCKED)
        check('lo demás que cambiaría el plan no hace nada y lo dice (quitar, series, superseries, añadir, editar la semana, nombre, rango, descanso)',
              all(tried) and plan() == p0 and not ev("!!document.querySelector('#sh [data-u=pickerSearch]')") and not ev("!!document.querySelector('#app [data-a=toggleWeekView]')"), str(tried))
        ev("A.closeSheet();S.selectedWeekday=0;syncSel();R()")
        ev("A.startWorkout()")
        pg.wait_for_timeout(500)
        chips = ev("({t:document.querySelectorAll('[data-c=setPlanTempo]').length,r:document.querySelectorAll('[data-c=setRest]').length})")
        ev("C.setRest({value:'45'},0);C.setPlanTempo({value:'3/0/1/0'},0)")
        pg.wait_for_timeout(150)
        check('durante el entreno, el tempo y el descanso se siguen eligiendo', chips['t'] > 0 and chips['r'] > 0 and ev("S.plan[S.selectedDay].ex[0].r") == 45
              and ev("S.plan[S.selectedDay].ex[0].t") == '3/0/1/0', str(chips))
        ev("A.discardWorkout()")
        pg.wait_for_timeout(300)
        rows, detail = library_buttons(pg)
        check('la Librería, sin «+ Al día» (ni en la lista ni en la ficha)', rows == 0 and detail == 0, str([rows, detail]))

        print('El orden de la semana')
        menu = open_menu(pg)
        check('en el menú, «Ordenar esta semana», entre «Rotar ejercicios» y «Reiniciar semana»', menu[menu.index('rotationShow') + 1:menu.index('resetWeek')] == ['weekOrderOpen'], str(menu))
        ev("document.querySelector('#mn [data-v=weekOrderOpen]').click()")
        pg.wait_for_timeout(500)
        r = ev(ROWS)
        lead = ev("document.querySelector('#sh .sheet p').textContent.replace(/\\s+/g,' ').trim()")
        hint = ev("document.querySelector('#sh .sheet').innerText")
        check('la hoja: los siete días de la semana en su orden, cada uno con sus tres rayas, sin flechas, y cómo se mueven',
              [x['t'] for x in r] == ['Día 1 · Pecho', 'Día 2 · Espalda', 'Día 3 · Descanso', 'Día 4 · Hombros', 'Día 5 · Piernas', 'Día 6 · Brazos (bíceps y tríceps)', 'Día 7 · Descanso']
              and all(x['h'] and not x['fixed'] for x in r) and not ev("!!document.querySelector('#sh .create-move')")
              and 'Mantén pulsado un día o un descanso y arrástralo para moverlo.' in hint
              and lead == 'Semana 1. El cambio vale solo para esta semana: la siguiente vuelve al orden del programa.', str([r, lead]))
        ev("A.weekOrderMove([0,2,1,3,4,5,6])")
        pg.wait_for_timeout(300)
        r = ev(ROWS)
        check('mover el día 2 detrás del 3 los cambia, y sale «Volver al orden del programa»', [x['t'] for x in r][1:3] == ['Día 2 · Descanso', 'Día 3 · Espalda']
              and ev("!!document.querySelector('#sh [data-a=weekOrderReset]')") and not ev("!!S.weekOrder"), str(r))
        for bad in ('[0,1,2]', '[0,0,1,2,3,4,5]', '[7,1,2,3,4,5,6]', 'null'):
            ev("A.weekOrderMove(%s)" % bad)
        pg.wait_for_timeout(200)
        check('un orden que no es de los siete días no cambia nada', [x['t'] for x in ev(ROWS)][1:3] == ['Día 2 · Descanso', 'Día 3 · Espalda'])
        ev("document.querySelector('#sh [data-a=weekOrderSave]').click()")
        pg.wait_for_timeout(400)
        check('guardar: el día 2 pasa a descanso y el 3 a Espalda, solo esta semana, y se puede deshacer',
              ev("JSON.stringify(S.weekOrder)") == json.dumps({'k': '0:int', 'w': 1, 'o': [0, 2, 1, 3, 4, 5, 6]}, separators=(',', ':'))
              and ev(SLOTS) == [0, 2, 1, 3, 4, 5, 6] and ev(DAYS) == ['1', '☾', '3', '4', '5', '6', '☾'] and toast().startswith('Orden de esta semana guardado')
              and ev("!!document.querySelector('#tt .toast-undo')") and not ev("!!document.querySelector('#sh .sheet')"), str([ev("S.weekOrder"), ev(DAYS), toast()]))
        ev("S.selectedWeekday=2;syncSel();R()")
        pg.wait_for_timeout(200)
        check('el día 3 enseña Espalda', ev("document.querySelector('#app .card.hero h2').textContent") == 'Espalda')
        ev("document.querySelector('#tt .toast-undo').click()")
        pg.wait_for_timeout(300)
        check('deshacer vuelve al orden del programa', not ev("'weekOrder' in S") and ev(SLOTS) == [0, 1, 2, 3, 4, 5, 6]
              and ev("document.querySelector('#app .card.hero h2').textContent") == 'Día de descanso', str([ev("S.weekOrder"), ev("document.querySelector('#app .card.hero h2').textContent")]))
        ev("A.weekOrderOpen();A.weekOrderMove([0,2,1,3,4,5,6]);A.weekOrderSave()")
        pg.wait_for_timeout(300)
        ev("A.changeWeek(1)")
        pg.wait_for_timeout(200)
        wk2 = ev(SLOTS)
        ev("A.changeWeek(-1)")
        pg.wait_for_timeout(200)
        check('la semana siguiente vuelve al orden del programa; esta sigue cambiada', wk2 == [0, 1, 2, 3, 4, 5, 6] and ev(SLOTS) == [0, 2, 1, 3, 4, 5, 6], str(wk2))
        pg.wait_for_timeout(600)
        pg.reload()
        nv.until(pg, 'window.__ffok')
        pg.wait_for_timeout(400)
        check('se guarda con la cuenta: al volver a abrir la app sigue', ev("S.weekOrder&&S.weekOrder.w") == 1 and ev(SLOTS) == [0, 2, 1, 3, 4, 5, 6] and ev(DAYS)[1] == '☾', str(ev("S.weekOrder")))
        ev("S.doneDays['1-3']=1;R()")
        ev("A.weekOrderOpen()")
        pg.wait_for_timeout(400)
        r = ev(ROWS)
        note = ev("document.querySelector('#sh').innerText")
        check('un día hecho no se mueve (sin sus tres rayas, «Hecho ✓», fijo en la lista) y se avisa', r[3]['done'] and not r[3]['h'] and r[3]['fixed']
              and all(x['h'] for j, x in enumerate(r) if j != 3) and 'Los días ya hechos no se mueven.' in note, str(r))
        ev("A.weekOrderMove([0,1,3,2,4,5,6])")
        pg.wait_for_timeout(250)
        r = ev(ROWS)
        check('un orden que lo movería no cambia nada', [x['t'] for x in r][2:5] == ['Día 3 · Espalda', 'Día 4 · Hombros', 'Día 5 · Piernas'], str([x['t'] for x in r]))
        ev("A.weekOrderMove([0,1,4,3,2,5,6])")
        pg.wait_for_timeout(250)
        r = ev(ROWS)
        check('y los demás pasan por encima: el día 3 al sitio del 5', [x['t'] for x in r][2:5] == ['Día 3 · Piernas', 'Día 4 · Hombros', 'Día 5 · Espalda'], str([x['t'] for x in r]))
        ev("document.querySelector('#sh [data-a=weekOrderReset]').click()")
        pg.wait_for_timeout(250)
        r = ev(ROWS)
        check('«Volver al orden del programa» lo deja como el del programa', [x['t'] for x in r][1:5] == ['Día 2 · Espalda', 'Día 3 · Descanso', 'Día 4 · Hombros', 'Día 5 · Piernas']
              and not ev("!!document.querySelector('#sh [data-a=weekOrderReset]')"), str([x['t'] for x in r]))
        ev("document.querySelector('#sh [data-a=weekOrderSave]').click()")
        pg.wait_for_timeout(300)
        check('y guardado así, el orden cambiado se borra', not ev("'weekOrder' in S") and ev(SLOTS) == [0, 1, 2, 3, 4, 5, 6])
        ev("delete S.doneDays['1-3'];S.selectedWeekday=0;syncSel();R()")
        ev("A.startWorkout()")
        pg.wait_for_timeout(400)
        ev("document.getElementById('tt').innerHTML='';A.weekOrderOpen()")
        pg.wait_for_timeout(250)
        check('con un entreno en curso no se abre', toast() == 'Termina o descarta el entreno en curso' and not ev("!!document.querySelector('#sh [data-a=weekOrderSave]')"), toast())
        ev("A.discardWorkout()")
        pg.wait_for_timeout(300)
        ev("A.weekOrderOpen();A.weekOrderMove([1,0,2,3,4,5,6]);A.weekOrderSave()")
        pg.wait_for_timeout(200)
        has = ev("!!S.weekOrder")
        ev("A.openProgramPreview(3);A.programSelect(3)")
        pg.wait_for_timeout(300)
        ev("document.querySelector('#dg [data-v=programSelectConfirmed]').click()")
        pg.wait_for_timeout(400)
        check('al cambiar de programa, el orden cambiado se olvida', has and ev("S.program") == 3 and not ev("'weekOrder' in S") and ev("S.plan.length") == 10, str([has, ev("S.program")]))
        ev("A.changeWeek(1)")
        pg.wait_for_timeout(200)
        base2, base3 = ev(SLOTS), ev("[0,1,2,3,4,5,6].map(j=>planIndex(j,3))")
        ev("A.weekOrderOpen();A.weekOrderMove([1,0,2,3,4,5,6]);A.weekOrderSave()")
        pg.wait_for_timeout(300)
        check('en un ciclo (Push Pull Leg, de 10 días): cambia solo esta semana, la 2',
              ev("S.weekOrder.w") == 2 and ev(SLOTS) == [base2[1], base2[0]] + base2[2:] and ev("[0,1,2,3,4,5,6].map(j=>planIndex(j,3))") == base3
              and ev("[0,1,2,3,4,5,6].map(j=>planIndex(j,2,S.plan.slice()))") == base2, str([base2, ev(SLOTS)]))
        check('sin errores de página', not errs, str(errs[:5]))
        pg.context.close()

        print('Un programa propio')
        pg = nv.page(b, path, nv.Library(), errs)
        ev = pg.evaluate
        toast = lambda: ev(TOAST)
        ev("S.ownPrograms=[{n:'Mío',plan:JSON.parse(JSON.stringify(S.plan)),t:1}];S.ownProgramIndex=0;S.plan=JSON.parse(JSON.stringify(S.plan));R()")
        check('el menú no tiene «Ordenar esta semana» (sus días se ordenan en Programas)', 'weekOrderOpen' not in open_menu(pg))
        close_menu(pg)
        overview_edit(pg)
        btns = ev(EDIT_BTNS)
        hint = ev("(p=>p?p.textContent.replace(/\\s+/g,' ').trim():'')(document.querySelector('#app .card.hero+p'))")
        check('en Overview se edita todo, con las tres rayas de cada ejercicio y, en lugar de la nota, cómo se mueven',
              all(x in btns for x in ('planSetMinus', 'planSetPlus', 'setRest', 'setRepRange', 'openSwap', 'removePlanExercise'))
              and ev("!!document.querySelector('#app [data-a=openPicker]')") and ev("!!document.querySelector('#app input[data-c=setDayName]')")
              and ev(HANDLES) == ev("S.plan[S.selectedDay].ex.length") and hint == 'Mantén pulsado un ejercicio y arrástralo para cambiar el orden.', str([btns, hint]))
        n = ev("S.plan[0].ex.length")
        ev("document.querySelector('#app [data-a=removePlanExercise]').click()")
        pg.wait_for_timeout(250)
        # (el ejercicio, con el nombre con el que se ve: el de su lote, si lo tiene; library/nombres)
        check('quitar un ejercicio que no es el último no pregunta', ev(DIALOG) == '' and ev("S.plan[0].ex.length") == n - 1
              and toast().startswith('«%s» quitado del día' % ev("tr('Press banca')")), toast())
        ev("S.plan[0].ex.splice(1);R()")
        pg.wait_for_timeout(200)
        last = ev("tr(S.plan[0].ex[0].n).replace(/\\u00a0/g,' ')")
        ev("document.querySelector('#app [data-a=removePlanExercise]').click()")
        pg.wait_for_timeout(250)
        check('quitar el último pregunta antes, con Cancelar y Quitar',
              ev(DIALOG) == '¿Pasar a día de descanso? «%s» es el último ejercicio de este día. Si lo quitas, el día pasará a ser de descanso. Cancelar Quitar' % last
              and ev("S.plan[0].ex.length") == 1, ev(DIALOG))
        ev("document.querySelector('#dg [data-v=doNothing]').click()")
        pg.wait_for_timeout(250)
        check('Cancelar no quita nada', ev(DIALOG) == '' and ev("S.plan[0].ex.length") == 1)
        ev("document.querySelector('#app [data-a=removePlanExercise]').click()")
        pg.wait_for_timeout(250)
        ev("document.querySelector('#dg [data-v=fijosRemoveLast]').click()")
        pg.wait_for_timeout(300)
        quitado = ev("S.plan[0].ex.length") == 0 and toast().startswith('«%s» quitado del día' % last)
        overview_close(pg, save=True)
        ev("S.selectedWeekday=0;syncSel();R()")
        pg.wait_for_timeout(200)
        check('Quitar lo deja de descanso', quitado and ev(DAYS)[0] == '☾' and ev("!!document.querySelector('#app [data-a=completeRestDay]')"), str(ev(DAYS)))
        ev("S.plan[0].ex=[{n:'Press banca',s:3}];R()")
        overview_edit(pg)
        ev("document.querySelector('#app [data-a=removePlanExercise]').click()")
        pg.wait_for_timeout(250)
        ev("document.querySelector('#dg [data-v=fijosRemoveLast]').click()")
        pg.wait_for_timeout(300)
        ev("document.querySelector('#tt .toast-undo').click()")
        pg.wait_for_timeout(300)
        check('y se puede deshacer', ev("S.plan[0].ex.length") == 1 and ev("S.plan[0].ex[0].n") == 'Press banca')
        overview_close(pg)
        rows, detail = library_buttons(pg)
        check('la Librería tiene «+ Al día»', rows > 5 and detail >= 1, str([rows, detail]))
        check('sin errores de página', not errs, str(errs[:5]))
        pg.context.close()

        print('En inglés')
        errs2 = []
        pg = nv.page(b, path, nv.Library(), errs2, lang='en')
        ev = pg.evaluate
        overview_edit(pg)
        note = ev("(p=>p?p.textContent.replace(/\\s+/g,' ').trim():'')(document.querySelector('#app .card.hero+p'))")
        ev("A.removePlanExercise(0)")
        pg.wait_for_timeout(150)
        locked = ev(TOAST)
        overview_close(pg)
        menu = ev("A.closeMenu();A.openMenu();[...document.querySelectorAll('#mn .menu-item')].map(b=>b.textContent.trim())")
        close_menu(pg)
        ev("A.weekOrderOpen()")
        pg.wait_for_timeout(400)
        sheet = ev("document.querySelector('#sh .sheet').innerText.replace(/\\s+/g,' ')+' | '+document.querySelector('#sh [data-a=weekOrderSave]').textContent.trim()")
        ev("A.weekOrderMove([0,2,1,3,4,5,6]);A.weekOrderSave()")
        pg.wait_for_timeout(300)
        saved = ev(TOAST)
        ev("S.ownPrograms=[{n:'Mine',plan:JSON.parse(JSON.stringify(S.plan)),t:1}];S.ownProgramIndex=0;S.plan=JSON.parse(JSON.stringify(S.plan));S.plan[0].ex.splice(1);R()")
        overview_edit(pg)
        ev("document.querySelector('#app [data-a=removePlanExercise]').click()")
        pg.wait_for_timeout(250)
        dialog = ev(DIALOG)
        miss = ev("[...(window.__i18nMiss||[])].filter(x=>/predefinid|Ordenar esta|Hecho|orden del programa|día de descanso|último ejercicio|Orden de esta|Semana {0}|Mantén pulsado|Mover /.test(x))")
        check('la nota, el aviso, el menú, la hoja y el aviso del programa propio, traducidos',
              note.startswith('This is a preset program: you can swap an exercise for another with “Change” and move it by pressing and holding it')
              and locked == "In preset programs you can only swap exercises, change their order and reorder this week's days" and 'Reorder this week' in menu
              and 'Reorder this week' in sheet and 'Press and hold a day or a rest day, then drag it to move it.' in sheet and 'Week 1. The change applies to this week only' in sheet and 'Save order' in sheet and saved.startswith("This week's order saved")
              and dialog.startswith('Make it a rest day?') and 'is the last exercise of this day' in dialog and not miss,
              str([note, locked, menu, sheet[-160:], saved, dialog, miss]))
        check('sin errores de página en inglés', not errs2, str(errs2[:5]))
        pg.context.close()
        b.close()
    print(f'\n{len(passes)} correctas, {len(fails)} fallan')
    if fails:
        print('FALLAN:', *fails, sep='\n  ')
        sys.exit(1)


if __name__ == '__main__':
    ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    main(sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'dist', 'pruebas', 'index.html'), sys.argv[2] if len(sys.argv) > 2 else os.path.join(ROOT, 'dist', 'stratafit.html'))
