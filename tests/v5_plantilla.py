"""Versión de pruebas (11-12-2026): la plantilla única de Nutrición V5 (src/js/nutrition/v5/template.js), en vez de una por tipo
de día. Con el Supabase de prueba de tests/nutricion_v5.py.
- La app publicada, igual: su tarjeta sigue siendo «Plantillas · día de…» y guarda por tipo de día (t o r). Si la cuenta trae
  una plantilla única guardada en la versión de pruebas (S.dayTemplate), ni la usa, ni la cuenta en la copia de seguridad, ni
  la pierde al guardar y volver a abrir.
- En la versión de pruebas, la tarjeta es «Plantilla», una sola vez, y la de siempre no se enseña; Nutrición no dice el tipo de
  día por ningún lado.
- Sin plantilla: lo dice, y ni aplica ni guarda un día vacío. Guardar el día la deja en S.dayTemplate (una copia, solo las
  comidas con algo) sin tocar las de siempre (S.mealTemplates); aplicarla rellena solo las comidas vacías, con copias;
  guardar otra la sustituye y se puede deshacer; al volver a abrir la app sigue ahí.
- Con una plantilla de antes (o dos iguales), esa hace de única sin tocarla. Con dos distintas, pregunta cuál se queda: hasta
  entonces no aplica nada; elegir copia esa a la única, deja las dos de antes como estaban y se puede deshacer.
- Lo que lleva la plantilla se comprueba antes en la Librería: con un producto bloqueado no se copia nada.
- En inglés, todo traducido.

  python3 build.py && python3 build.py --pruebas && python3 tests/v5_plantilla.py [dist/pruebas/index.html] [dist/stratafit.html]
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


ARROZ = {'n': 'Arroz de prueba', 'g': 150, 'b': [130, 28, 2.7, 0.3, 0.4, 0]}
POLLO = {'n': 'Pollo de prueba', 'g': 200, 'b': [110, 0, 23, 1.5, 0, 0.1]}
AVENA = {'n': 'Avena de prueba', 'g': 60, 'b': [370, 60, 13, 7, 10, 0]}
PIENSO = {'n': 'Pienso de prueba', 'g': 100, 'b': [350, 40, 25, 12, 3, 1], 'src': 'off', 'c': nv.HOLD, 'q': 'pass', 'rv': '7f75c003', 'fp': 'x', 'at': 1}
# lo que se ve de la pestaña (innerText no trae lo que no se enseña)
SEEN = "document.getElementById('app').innerText"
# las tarjetas de plantilla que se ven, por su título
CARDS = "[...document.querySelectorAll('#app details')].filter(d=>d.getClientRects().length&&d.querySelector('[data-a=templateApply],[data-a=n5TemplateKeep]')).map(d=>d.querySelector('summary').textContent.trim())"
TOAST = "(t=>t?t.innerText.trim():'')(document.querySelector('#tt .toast'))"
STATUS = "(s=>s?s.textContent.trim().replace(/\\s+/g,' '):'')(document.querySelector('#n5tpl small'))"


def main(path, prod):
    errs = []
    with sync_playwright() as p:
        b = launch(p)

        print('La app publicada, igual')
        pg = nv.page(b, prod, nv.Library(), errs)
        ev = pg.evaluate
        today = ev("(d=>new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10))(new Date())")
        ev("S.tab=1;S.mealTemplates={};S.meals[%s]={0:[%s]};R()" % (json.dumps(today), json.dumps(ARROZ)))
        pg.wait_for_timeout(200)
        cards = ev(CARDS)
        ev("A.templateSave()")
        keys = ev("Object.keys(S.mealTemplates)")
        check('su tarjeta sigue siendo «Plantillas · día de…» y guarda por tipo de día', len(cards) == 1 and cards[0] in ('Plantillas · día de entreno', 'Plantillas · día de descanso')
              and keys in (['t'], ['r']) and not ev("!!document.getElementById('n5tpl')"), str([cards, keys]))
        # una cuenta con la plantilla única de la versión de pruebas: la app publicada no la usa ni la cuenta, y la conserva
        ev("S.dayTemplate={1:[%s]};S.meals[%s]={};saveState();R()" % (json.dumps(POLLO), json.dumps(today)))
        ev("A.templateApply()")
        pg.wait_for_timeout(300)
        d = ev("S.meals[%s]" % json.dumps(today)) or {}
        check('con una plantilla única en la cuenta, aplica la suya (la de ese tipo de día), no la única', [x['n'] for x in d.get('0', [])] == ['Arroz de prueba'] and '1' not in d, str(d))
        copy = ev("(o=>({sum:o._sf.sum.filter(x=>/plantilla/.test(x)),u:o.dayTemplate,back:parseBackup(JSON.stringify(o)).s.dayTemplate}))(JSON.parse(buildBackup()))")
        check('su copia de seguridad cuenta las suyas (una), y lleva la única tal cual, también al restaurarla',
              len(copy['sum']) == 1 and copy['sum'][0].endswith('y 1 plantilla de día') and copy['u'] == {'1': [POLLO]} and copy['back'] == {'1': [POLLO]}, str(copy))
        ev("A.templateSave()")
        pg.wait_for_timeout(600)
        pg.reload()
        nv.until(pg, 'window.__ffok')
        pg.wait_for_timeout(400)
        kept = ev("({u:S.dayTemplate,k:Object.keys(S.mealTemplates||{})})")
        check('y la conserva al guardar y volver a abrir', kept['u'] == {'1': [POLLO]} and kept['k'] in (['t'], ['r']), str(kept))
        pg.context.close()

        print('La tarjeta «Plantilla»')
        lib = nv.Library()
        pg = nv.page(b, path, lib, errs)
        ev = pg.evaluate
        toast = lambda: ev(TOAST)
        day = lambda: ev("S.meals[%s]" % json.dumps(today)) or {}
        tpl = lambda: ev("S.mealTemplates||{}")  # las de siempre
        one = lambda: ev("S.dayTemplate||null")  # la única
        ev("S.tab=1;S.mealTemplates={};delete S.dayTemplate;S.meals[%s]={};R()" % json.dumps(today))
        pg.wait_for_timeout(300)
        seen = ev(SEEN)
        check('una sola tarjeta, «Plantilla»: la de siempre no se enseña', ev(CARDS) == ['Plantilla'] and ev("document.querySelectorAll('#app [data-a=templateApply]').length") == 2
              and ev("[...document.querySelectorAll('#app [data-a=templateApply]')].filter(e=>e.getClientRects().length||e.closest('details').getClientRects().length).length") == 1, str(ev(CARDS)))
        check('Nutrición no dice el tipo de día por ningún lado', not any(w in seen.lower() for w in ('día de entreno', 'día de descanso', 'según tu rutina')), seen[:300])
        ev("document.querySelector('#n5tpl summary').click()")
        pg.wait_for_timeout(200)
        btns = ev("[...document.querySelectorAll('#n5tpl button')].filter(e=>e.getClientRects().length).map(e=>e.textContent.trim())")
        check('abierta: «Aplicar plantilla» y «Guardar día como plantilla», con su ayuda, y que todavía no hay plantilla',
              btns == ['Aplicar plantilla', '?', 'Guardar día como plantilla', '?'] and ev(STATUS) == 'Todavía no tienes plantilla. Rellena el día y pulsa Guardar.', str([btns, ev(STATUS)]))
        ev("document.querySelector('#n5tpl .help-btn[data-v=tpa]').click()")
        pg.wait_for_timeout(150)
        tip = ev("(t=>t?t.textContent:'')(document.getElementById('tip'))")
        check('la ayuda ya no habla del tipo de día', tip == 'Rellena las comidas vacías de este día con tu plantilla. Lo que ya hayas anotado no se toca.', tip)
        ev("document.querySelector('#n5tpl .help-btn[data-v=tpa]').click()")
        ev("document.querySelector('#n5tpl [data-a=templateApply]').click()")
        pg.wait_for_timeout(300)
        t1 = toast()
        ev("document.querySelector('#n5tpl [data-a=templateSave]').click()")
        pg.wait_for_timeout(200)
        check('sin plantilla no aplica nada, y un día vacío no se guarda', t1 == 'No hay plantilla guardada' and toast() == 'Añade alimentos al día antes de guardarlo' and tpl() == {} and one() is None and day() == {}, str([t1, toast(), tpl(), one()]))

        print('Guardar y aplicar')
        ev("S.meals[%s]={0:[%s],2:[%s,%s]};R()" % (json.dumps(today), json.dumps(ARROZ), json.dumps(POLLO), json.dumps(AVENA)))
        ev("document.querySelector('#n5tpl [data-a=templateSave]').click()")
        pg.wait_for_timeout(250)
        u = one() or {}
        kcal = round(130 * 1.5 + 110 * 2 + 370 * 0.6)
        check('guardar el día la deja como única (solo las comidas con algo), sin tocar las de siempre, y la tarjeta lo dice con sus kcal',
              tpl() == {} and sorted(u.keys()) == ['0', '2'] and [x['n'] for x in u.get('2', [])] == ['Pollo de prueba', 'Avena de prueba']
              and toast() == 'Plantilla guardada' and not ev("!!document.querySelector('#tt .toast-undo')")
              and ev(STATUS) == 'Plantilla guardada · %d kcal. Solo se rellenan las comidas vacías.' % kcal, str([tpl(), u, toast(), ev(STATUS)]))
        ev("S.meals[%s][0][0].g=999" % json.dumps(today))
        check('es una copia: cambiar el día no cambia la plantilla', one()['0'][0]['g'] == 150)
        ev("S.meals[%s]={0:[%s]};R()" % (json.dumps(today), json.dumps(AVENA)))
        ev("document.querySelector('#n5tpl [data-a=templateApply]').click()")
        nv.until(pg, "/^Plantilla aplicada/.test(%s)" % TOAST, 5000)
        d = day()
        check('aplicarla rellena solo las comidas vacías, y lo anotado no se toca', [x['n'] for x in d.get('0', [])] == ['Avena de prueba'] and [x['n'] for x in d.get('2', [])] == ['Pollo de prueba', 'Avena de prueba']
              and toast() == 'Plantilla aplicada a 1 comida', str([d, toast()]))
        ev("S.meals[%s][2][0].g=1" % json.dumps(today))
        check('lo copiado es una copia: cambiarlo no cambia la plantilla', one()['2'][0]['g'] == 200)
        d = day()
        ev("document.querySelector('#n5tpl [data-a=templateApply]').click()")
        nv.until(pg, "/^Todas las comidas/.test(%s)" % TOAST, 5000)
        check('con todas las comidas de la plantilla ya ocupadas, lo dice y no cambia nada', toast() == 'Todas las comidas ya tienen alimentos' and day() == d, str([toast(), day()]))
        before = json.dumps(one(), sort_keys=True)
        ev("S.meals[%s]={1:[%s]};R()" % (json.dumps(today), json.dumps(POLLO)))
        ev("document.querySelector('#n5tpl [data-a=templateSave]').click()")
        pg.wait_for_timeout(250)
        u = one() or {}
        undo = ev("!!document.querySelector('#tt .toast-undo')")
        check('guardar otro día la sustituye, y se puede deshacer', list(u.keys()) == ['1'] and undo and ev(STATUS).startswith('Plantilla guardada · 220 kcal'), str([u, undo, ev(STATUS)]))
        ev("document.querySelector('#tt .toast-undo').click()")
        pg.wait_for_timeout(250)
        check('deshacer vuelve a la de antes', json.dumps(one(), sort_keys=True) == before and ev(STATUS) == 'Plantilla guardada · %d kcal. Solo se rellenan las comidas vacías.' % kcal, str(one()))
        # se guarda con la cuenta: al volver a abrir la app sigue ahí, y la de antes que hubiera también
        ev("S.mealTemplates={r:%s};saveState('core')" % json.dumps({'1': [POLLO]}))
        pg.wait_for_timeout(600)
        pg.reload()
        nv.until(pg, 'window.__ffok')
        pg.wait_for_timeout(400)
        ev("S.tab=1;R()")
        pg.wait_for_timeout(300)
        check('al volver a abrir la app sigue guardada, y la de antes, como estaba', json.dumps(one(), sort_keys=True) == before and tpl() == {'r': {'1': [POLLO]}} and ev(CARDS) == ['Plantilla'], str([one(), tpl()]))
        ev("document.querySelector('#n5tpl summary').click()")
        pg.wait_for_timeout(200)

        print('Con plantillas de antes')
        old_r = {'1': [POLLO]}
        ev("S.mealTemplates={r:%s};delete S.dayTemplate;S.meals[%s]={};R()" % (json.dumps(old_r), json.dumps(today)))
        pg.wait_for_timeout(200)
        s1 = ev(STATUS)
        ev("document.querySelector('#n5tpl [data-a=templateApply]').click()")
        nv.until(pg, "/^Plantilla aplicada/.test(%s)" % TOAST, 5000)
        check('con una sola de antes (la de descanso), esa hace de plantilla, sin tocarla', s1.startswith('Plantilla guardada · 220 kcal') and [x['n'] for x in day().get('1', [])] == ['Pollo de prueba']
              and tpl() == {'r': old_r} and one() is None, str([s1, day(), tpl(), one()]))
        ev("S.meals[%s]={0:[%s]};R()" % (json.dumps(today), json.dumps(ARROZ)))
        ev("document.querySelector('#n5tpl [data-a=templateSave]').click()")
        pg.wait_for_timeout(250)
        check('guardar el día escribe la única y deja la de antes como estaba', tpl() == {'r': old_r} and list((one() or {}).keys()) == ['0'] and ev("!!document.querySelector('#tt .toast-undo')"), str([tpl(), one()]))
        ev("document.querySelector('#tt .toast-undo').click()")
        pg.wait_for_timeout(250)
        check('y deshacerlo vuelve a la de antes', tpl() == {'r': old_r} and one() is None and not ev("'dayTemplate' in S") and ev(STATUS).startswith('Plantilla guardada · 220 kcal'), str([tpl(), one()]))
        ev("S.mealTemplates={t:%s,r:%s};R()" % (json.dumps(old_r), json.dumps(old_r)))
        pg.wait_for_timeout(200)
        check('con dos de antes iguales no pregunta nada', not ev("!!document.querySelector('#n5tpl [data-a=n5TemplateKeep]')") and ev(STATUS).startswith('Plantilla guardada · 220 kcal'), ev("document.getElementById('n5tpl').innerText"))
        old_t = {'0': [ARROZ], '2': [AVENA]}
        ev("S.mealTemplates={t:%s,r:%s};S.meals[%s]={};R()" % (json.dumps(old_t), json.dumps(old_r), json.dumps(today)))
        pg.wait_for_timeout(200)
        ask = ev("({t:document.getElementById('n5tpl').innerText,b:[...document.querySelectorAll('#n5tpl button')].filter(e=>e.getClientRects().length).map(e=>e.textContent.trim())})")
        ev("A.templateApply()")
        pg.wait_for_timeout(300)
        check('con dos distintas, pregunta cuál se queda (con sus kcal) y, hasta entonces, no aplica nada',
              ask['b'] == ['La de entreno · %d kcal' % round(130 * 1.5 + 370 * 0.6), 'La de descanso · 220 kcal'] and 'Elige cuál se queda' in ask['t']
              and toast() == 'Elige antes cuál de tus dos plantillas se queda' and day() == {}, str([ask, toast(), day()]))
        ev("document.querySelector('#n5tpl [data-a=n5TemplateKeep][data-v=t]').click()")
        pg.wait_for_timeout(250)
        check('elegir una la copia a la única y deja las dos de antes como estaban', one() == old_t and tpl() == {'t': old_t, 'r': old_r} and toast().startswith('Plantilla elegida')
              and ev(STATUS).startswith('Plantilla guardada · %d kcal' % round(130 * 1.5 + 370 * 0.6)) and not ev("!!document.querySelector('#n5tpl [data-a=n5TemplateKeep]')"), str([one(), tpl(), toast()]))
        ev("S.dayTemplate[0][0].g=1")
        check('es una copia: cambiar la única no cambia la de antes', tpl()['t']['0'][0]['g'] == 150)
        ev("S.dayTemplate[0][0].g=150")
        ev("document.querySelector('#tt .toast-undo').click()")
        pg.wait_for_timeout(250)
        check('y se puede deshacer: vuelve a preguntar', tpl() == {'t': old_t, 'r': old_r} and one() is None and ev("document.querySelectorAll('#n5tpl [data-a=n5TemplateKeep]').length") == 2, str([tpl(), one()]))
        ev("document.querySelector('#n5tpl [data-a=n5TemplateKeep][data-v=r]').click()")
        pg.wait_for_timeout(250)
        ev("document.querySelector('#n5tpl [data-a=templateApply]').click()")
        nv.until(pg, "/^Plantilla aplicada/.test(%s)" % TOAST, 5000)
        check('elegida la de descanso, se aplica esa', one() == old_r and [x['n'] for x in day().get('1', [])] == ['Pollo de prueba'] and '0' not in day(), str([one(), day()]))

        print('La comprobación en la Librería')
        n0 = len(lib.of('lookup_foods_v1'))
        ev("S.mealTemplates={};S.dayTemplate={0:[%s],1:[%s]};S.meals[%s]={};R()" % (json.dumps(ARROZ), json.dumps(PIENSO), json.dumps(today)))
        ev("document.querySelector('#n5tpl [data-a=templateApply]').click()")
        nv.until(pg, "/^No se ha copiado/.test(%s)" % TOAST, 5000)
        check('con un producto bloqueado en la plantilla no se copia nada, y lo dice',
              toast() == 'No se ha copiado nada: Pienso de prueba ya no se puede anotar desde la Librería (está bloqueado).' and day() == {} and len(lib.of('lookup_foods_v1')) == n0 + 1, str([toast(), day()]))
        ev("S.mealTemplates={};delete S.dayTemplate;S.meals[%s]={};R()" % json.dumps(today))
        check('sin errores de página', not errs, str(errs[:5]))
        pg.context.close()

        print('En inglés')
        errs2 = []
        pg = nv.page(b, path, nv.Library(), errs2, lang='en')
        ev = pg.evaluate
        ev("S.tab=1;S.mealTemplates={};delete S.dayTemplate;S.meals[%s]={};R()" % json.dumps(today))
        pg.wait_for_timeout(300)
        ev("document.querySelector('#n5tpl summary').click()")
        pg.wait_for_timeout(200)
        en = ev("document.getElementById('n5tpl').innerText.replace(/\\s+/g,' ').trim()")
        ev("S.mealTemplates={t:%s,r:%s};R()" % (json.dumps({'0': [ARROZ]}), json.dumps({'1': [POLLO]})))
        pg.wait_for_timeout(200)
        en2 = ev("document.getElementById('n5tpl').innerText.replace(/\\s+/g,' ').trim()")
        ev("document.querySelector('#n5tpl [data-a=n5TemplateKeep][data-v=t]').click()")
        pg.wait_for_timeout(250)
        en3 = ev(TOAST)
        seen = ev(SEEN)
        miss = ev("[...(window.__i18nMiss||[])].filter(x=>/[Pp]lantilla/.test(x))")
        check('la tarjeta, la pregunta y los avisos, traducidos',
              en == "Template Apply template ? Save day as template ? You don't have a template yet. Fill in the day and tap Save."
              and en2.startswith('Template You had two templates: one for workout days and one for rest days.') and 'Workout days · 195 kcal' in en2 and 'Rest days · 220 kcal' in en2
              and en3.startswith('Template chosen') and not miss, str([en, en2, en3, miss]))
        check('y tampoco en inglés se dice el tipo de día fuera de esa pregunta', not any(w in seen for w in ('Workout day', 'Rest day', 'workout day', 'rest day')), seen[:300])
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
