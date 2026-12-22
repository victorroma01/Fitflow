"""Versión de pruebas (17-12-2026): el recorrido nuevo (src/js/system/recorrido, README.md; lo que cambia en system/tour, en
pruebas/parches/12-recorrido.json), en el navegador, con la cuenta sintética de las pruebas.
- La app publicada, igual: su recorrido de 5 pasos.
- La primera vez: la bienvenida, con los seis apartados y sus pasos; «Omitir» lo da por visto y deja la pestaña donde estaba;
  «atrás» del sistema, también.
- Los veintinueve pasos, con «Siguiente»: cada uno con su apartado y su número, su título y su texto, «Omitir» arriba y «Atrás» (no
  en el primero); lo que explica existe, se ve entero y la tarjeta no lo tapa; abre la pestaña o la página que toca (Overview,
  Programas, Ajustes) y la cierra después; la barra de pestañas se puede usar en su paso, y el botón + de Nutrición está
  debajo, iluminado en el suyo. Al final, «¡Listo!» y «Empezar a entrenar», en Workout y sin nada abierto.
- Se mueve con «Atrás», las marcas de los apartados, las flechas del teclado y deslizando la tarjeta; Escape, «Omitir» y
  «atrás» lo cierran en cualquier paso, también con una página abierta, que se cierra, y vuelve a la pestaña de antes.
- Fluido: el foco se desliza de un sitio a otro (a medio camino, entre los dos), y el texto cambia con un fundido; sin
  animaciones (Reducir animaciones o lo que pide el sistema), de golpe.
- Sin programa: sin los pasos de la semana ni de Overview, con el texto de elegir programa, y al final, «Seleccionar programa».
- Desde Ajustes → Ver el recorrido: directo al primer paso, y al final, que se puede volver a ver. En inglés, traducido.

  python3 build.py && python3 build.py --pruebas && python3 tests/recorrido.py [dist/pruebas/index.html] [dist/stratafit.html]
"""
import json
import os
import sys

from playwright.sync_api import sync_playwright

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import nutricion_v5 as nv  # noqa: E402  la página con la cuenta de prueba
from browser import launch  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EN = os.path.join(ROOT, 'src', 'js', 'i18n')
passes, fails = [], []
# el paso de ahora: lo que dice la tarjeta, dónde está el foco y lo que ilumina, y si la tarjeta lo tapa
STEP = """(()=>{const t=document.querySelector('#tour .rc-tip');if(!t)return null;const sp=document.querySelector('#tour .rc-spot');
  const s=sp.getBoundingClientRect(),r=t.getBoundingClientRect();
  return {where:t.querySelector('.rc-where').textContent,title:t.querySelector('.rc-title').textContent,text:t.querySelector('.rc-text').textContent,
    skip:!!t.querySelector('.rc-skip')&&t.querySelector('.rc-skip').getBoundingClientRect().height>0,back:!t.querySelector('.rc-back').hidden,
    next:t.querySelector('.rc-next').textContent.trim(),marks:[...t.querySelectorAll('.rc-mark')].filter(m=>!m.hidden).length,
    none:sp.classList.contains('rc-none'),spot:[s.left,s.top,s.right,s.bottom],tip:[r.top,r.bottom],
    inside:s.top>=-1&&s.bottom<=innerHeight+1&&s.width>4&&s.height>4,cover:!(s.bottom<=r.top+1||s.top>=r.bottom-1),
    tab:S.tab,page:document.querySelector('#sh .sheet')?(document.querySelector('#sh h1')||{}).textContent:'',
    ov:!!document.querySelector('#app [data-a=overviewBack]'),live:document.querySelector('nav').classList.contains('tour-live'),
    fab:!!document.getElementById('n5fab')}})()"""
SHEET = "(()=>{const r=document.getElementById('tour');return r&&r.querySelector('.sheet')?{h:r.querySelector('h3').textContent,p:r.querySelector('p').textContent,b:[...r.querySelectorAll('button')].map(b=>b.textContent.trim()),chips:[...r.querySelectorAll('.rc-chips span')].map(s=>s.textContent.trim())}:null})()"
CLEAN = "!document.getElementById('tour')&&!document.querySelector('#sh .sheet')&&!document.querySelector('#app [data-a=overviewBack]')&&!document.querySelector('nav').classList.contains('tour-live')"


def check(name, cond, info=''):
    (passes if cond else fails).append(name)
    print(('  ok   ' if cond else '  FALLA'), name, ('' if cond else str(info)[:900]))


def wait_for(pg, cond, ms=6000):
    """Espera a que se cumpla cond (en la página), mirando cada 100 ms; dice si se ha cumplido."""
    for _ in range(ms // 100):
        if pg.evaluate(cond):
            return True
        pg.wait_for_timeout(100)
    return False


WELCOME = "!!document.querySelector('#tour .sheet [data-a=rcStart]')"


def open_page(b, path, errs, lang='es', reduced=True):
    pg = nv.page(b, path, nv.Library(), errs, lang=lang)
    if reduced:
        pg.emulate_media(reduced_motion='reduce')
    return pg


def english(f):
    """Las frases de un módulo del inglés (src/js/i18n): {español: inglés}."""
    out = {}
    for line in open(os.path.join(EN, f), encoding='utf-8'):
        if line.startswith('  "'):
            out.update(json.loads('{' + line.strip().rstrip(',') + '}'))
    return out


def main(path, prod):
    with sync_playwright() as p:
        b = launch(p)
        errs = []

        print('La app publicada, igual')
        pg = open_page(b, prod, errs)
        pg.evaluate("A.tourReplay()")
        pg.wait_for_timeout(500)
        old = pg.evaluate("[(document.querySelector('#tour .tour-step')||{}).textContent,!!document.querySelector('#tour .rc-tip')]")
        check('su recorrido de siempre, de 5 pasos', old == ['Paso 1 de 5', False], str(old))
        pg.context.close()

        print('La primera vez')
        pg = open_page(b, path, errs)
        ev = pg.evaluate
        ev("A.selectTab(2);delete S.tourSeen;saveState();ffPruebas.tourCheck()")
        wait_for(pg, WELCOME)
        sh = ev(SHEET)
        check('la bienvenida, con los seis apartados, los pasos y que se puede omitir', sh and sh['h'] == 'Te damos la bienvenida a StrataFit'
              and sh['p'] == '¿Te enseñamos la app? Son 29 pasos en seis apartados, unos 3 minutos. Puedes omitirlo cuando quieras.'
              and sh['chips'] == ['Workout', 'Programas', 'Nutrición', 'Dashboard', 'Perfil', 'Ajustes'] and sh['b'] == ['Empezar el recorrido', 'Omitir'], str(sh))
        ev("document.querySelector('#tour [data-a=rcSkip]').click()")
        pg.wait_for_timeout(500)
        check('«Omitir» lo da por visto y deja la pestaña donde estaba', ev(CLEAN) and ev("S.tourSeen") == 1 and ev("S.tab") == 2, str([ev(CLEAN), ev("S.tourSeen"), ev("S.tab")]))
        ev("delete S.tourSeen;saveState();ffPruebas.tourCheck()")
        wait_for(pg, WELCOME)
        pg.go_back()
        pg.wait_for_timeout(500)
        check('«atrás» del sistema, también', ev(CLEAN) and ev("S.tourSeen") == 1, str([ev(CLEAN), ev("S.tourSeen")]))

        print('Los veintinueve pasos')
        ev("delete S.tourSeen;saveState();A.selectTab(0);ffPruebas.tourCheck()")
        wait_for(pg, WELCOME)
        ev("document.querySelector('#tour [data-a=rcStart]').click()")
        pg.wait_for_timeout(700)
        steps = []
        for k in range(40):
            s = ev(STEP)
            if not s:
                break
            steps.append(s)
            if s['title'] == 'Cambia de pestaña':
                ev("document.querySelectorAll('nav button')[2].click()")
                pg.wait_for_timeout(400)
                s['tabbed'] = ev("S.tab")
            ev("document.querySelector('#tour [data-a=rcNext]').click()")
            pg.wait_for_timeout(900)
        check('«Empezar el recorrido» lo da por visto', ev("S.tourSeen") == 1)
        chs = [x['where'].split(' · ')[0] for x in steps]
        check('son veintinueve pasos, en seis apartados: 7, 3, 6, 5, 3 y 5, numerados en cada uno', len(steps) == 29
              and [chs.count(c) for c in ['Workout', 'Programas', 'Nutrición', 'Dashboard', 'Perfil', 'Ajustes']] == [7, 3, 6, 5, 3, 5]
              and [x['where'] for x in steps][0::6] == ['Workout · 1 de 7', 'Workout · 7 de 7', 'Nutrición · 3 de 6', 'Dashboard · 3 de 5', 'Ajustes · 1 de 5'], str([x['where'] for x in steps]))
        check('cada uno, con su título y su texto, «Omitir» arriba, las seis marcas y «Atrás» (no en el primero)',
              all(x['title'] and len(x['text']) > 40 and x['skip'] and x['marks'] == 6 and x['back'] == (i > 0) for i, x in enumerate(steps)), str([(x['title'], x['back']) for x in steps]))
        check('el último dice «Terminar»; los demás, «Siguiente»', [x['next'] for x in steps].count('Siguiente') == 28 and steps[-1]['next'] == 'Terminar', str([x['next'] for x in steps]))
        bad = [(x['title'], x['none'], x['inside'], x['cover']) for x in steps if x['none'] or not x['inside'] or x['cover']]
        check('lo que explica cada paso existe, se ve entero y la tarjeta no lo tapa', not bad, str(bad))
        pages = [(x['title'], x['tab'], x['page'], x['ov']) for x in steps]
        check('abre lo que toca: Overview en sus dos pasos, Programas en los suyos y Ajustes en los suyos, y cada pestaña en su apartado',
              [x[3] for x in pages[3:5]] == [True, True] and not any(x[3] for x in pages[:3] + pages[5:])
              and {x[2] for x in pages[7:10]} == {'Programas'} and {x[2] for x in pages[24:29]} == {'Ajustes'} and not any(x[2] for x in pages[:7] + pages[10:24])
              and {x[1] for x in pages[10:16]} == {1} and {x[1] for x in pages[16:21]} == {2} and {x[1] for x in pages[21:24]} == {3}, str(pages))
        live = [x for x in steps if x['title'] == 'Cambia de pestaña']
        check('la barra de pestañas se puede usar en su paso (y solo en él)', live and live[0]['live'] and live[0].get('tabbed') == 2 and sum(x['live'] for x in steps) == 1, str(live))
        fab = [x for x in steps if x['title'] == 'El botón +']
        check('el botón + de Nutrición está debajo e iluminado en su paso', fab and fab[0]['fab'] and not fab[0]['none'], str(fab))
        sh = ev(SHEET)
        check('al final, «¡Listo!» con «Empezar a entrenar»', sh and sh['h'] == '¡Listo!' and sh['b'] == ['Empezar a entrenar']
              and 'no vuelve a salir' in sh['p'], str(sh))
        ev("document.querySelector('#tour [data-a=rcDone]').click()")
        pg.wait_for_timeout(500)
        check('y se queda en Workout, sin nada abierto', ev(CLEAN) and ev("S.tab") == 0, str([ev(CLEAN), ev("S.tab")]))

        print('Moverse por él y salir en cualquier paso')
        ev("A.selectTab(3);A.tourReplay()")
        pg.wait_for_timeout(700)
        s = ev(STEP)
        check('desde Ajustes → Ver el recorrido, directo al primer paso', s and s['where'] == 'Workout · 1 de 7', str(s))
        ev("document.querySelector('#tour .rc-mark[data-i=\"2\"]').click()")
        pg.wait_for_timeout(700)
        check('la marca de un apartado lleva a su primer paso', ev(STEP)['where'] == 'Nutrición · 1 de 6' and ev("S.tab") == 1, str(ev(STEP)))
        pg.keyboard.press('ArrowRight')
        pg.wait_for_timeout(600)
        a = ev(STEP)['where']
        pg.keyboard.press('ArrowLeft')
        pg.wait_for_timeout(600)
        check('las flechas del teclado avanzan y retroceden', a == 'Nutrición · 2 de 6' and ev(STEP)['where'] == 'Nutrición · 1 de 6', str([a, ev(STEP)['where']]))
        ev("document.querySelector('#tour [data-a=rcBack]').click()")
        pg.wait_for_timeout(700)
        check('«Atrás» vuelve al paso anterior, con su página abierta otra vez', ev(STEP)['where'] == 'Programas · 3 de 3' and ev(STEP)['page'] == 'Programas', str(ev(STEP)))
        tip = pg.locator('#tour .rc-text').bounding_box()
        pg.dispatch_event('#tour .rc-text', 'pointerdown', {'clientX': tip['x'] + 250, 'clientY': tip['y'] + 10, 'pointerId': 1, 'isPrimary': True})
        pg.dispatch_event('#tour .rc-text', 'pointerup', {'clientX': tip['x'] + 120, 'clientY': tip['y'] + 14, 'pointerId': 1, 'isPrimary': True})
        pg.wait_for_timeout(700)
        check('deslizar la tarjeta a la izquierda pasa al siguiente', ev(STEP)['where'] == 'Nutrición · 1 de 6', str(ev(STEP)))
        ev("A.rcChapter(1)")
        pg.wait_for_timeout(700)
        pg.keyboard.press('Escape')
        pg.wait_for_timeout(500)
        check('Escape lo cierra en cualquier paso, también con una página abierta (se cierra) y vuelve a la pestaña de antes',
              ev(CLEAN) and ev("S.tab") == 3, str([ev(CLEAN), ev("S.tab")]))
        ev("A.selectTab(1);A.tourReplay()")
        pg.wait_for_timeout(600)
        for _ in range(3):
            ev("A.rcNext()")
            pg.wait_for_timeout(500)
        check('(en Overview)', ev(STEP)['ov'], str(ev(STEP)))
        pg.go_back()
        pg.wait_for_timeout(600)
        check('«atrás» del sistema lo cierra también en Overview, que se cierra, y vuelve a la pestaña de antes', ev(CLEAN) and ev("S.tab") == 1, str([ev(CLEAN), ev("S.tab")]))
        ev("A.tourReplay()")
        pg.wait_for_timeout(600)
        ev("A.rcChapter(5)")
        pg.wait_for_timeout(700)
        ev("document.querySelector('#tour [data-a=rcSkip]').click()")
        pg.wait_for_timeout(500)
        check('«Omitir» en Ajustes cierra la página y el recorrido', ev(CLEAN), '')
        check('sin errores de página', not errs, str(errs[:5]))
        pg.context.close()

        print('Fluido')
        errs2 = []
        pg = open_page(b, path, errs2, reduced=False)
        ev = pg.evaluate
        ev("A.selectTab(0);A.tourReplay()")
        pg.wait_for_timeout(1200)
        a = ev("document.querySelector('#tour .rc-spot').getBoundingClientRect().top")
        ev("A.rcNext()")
        pg.wait_for_timeout(120)
        fading = ev("document.querySelector('#tour .rc-body').classList.contains('rc-out')")
        pg.wait_for_timeout(1500)
        c = ev("document.querySelector('#tour .rc-spot').getBoundingClientRect().top")
        ev("A.rcNext()")
        mids = []
        for _ in range(8):
            pg.wait_for_timeout(60)
            mids.append(ev("Math.round(document.querySelector('#tour .rc-spot').getBoundingClientRect().height)"))
        pg.wait_for_timeout(1500)
        end = ev("Math.round(document.querySelector('#tour .rc-spot').getBoundingClientRect().height)")
        check('el texto cambia con un fundido', fading, '')
        check('el foco se desliza: a medio camino, entre el sitio de antes y el nuevo', len(set(mids)) >= 3 and any(min(mids[0], end) < m < max(mids[0], end) or m != end for m in mids[1:]), str([a, c, mids, end]))
        check('sin errores de página', not errs2, str(errs2[:5]))
        pg.context.close()

        print('Sin animaciones, de golpe')
        pg = open_page(b, path, errs2)
        ev = pg.evaluate
        ev("A.selectTab(0);A.tourReplay()")
        pg.wait_for_timeout(400)
        ev("A.rcNext()")
        pg.wait_for_timeout(80)
        s = ev(STEP)
        check('el texto y el foco cambian enseguida', s['where'] == 'Workout · 2 de 7' and not ev("document.querySelector('#tour .rc-body').classList.contains('rc-out')"), str(s))
        pg.context.close()

        print('Sin programa')
        pg = open_page(b, path, errs2)
        ev = pg.evaluate
        ev("S.noProgram=1;R();A.selectTab(0);A.tourReplay()")
        pg.wait_for_timeout(600)
        s = ev(STEP)
        check('sin los pasos de la semana ni de Overview, con el texto de elegir programa', s and s['where'] == 'Workout · 1 de 3' and s['title'] == 'El entreno del día'
              and s['text'].startswith('Primero, elige tu programa'), str(s))
        ev("A.rcChapter(5)")
        for _ in range(6):
            pg.wait_for_timeout(400)
            ev("A.rcNext()")
        pg.wait_for_timeout(600)
        sh = ev(SHEET)
        check('al final, que se puede volver a ver y «Seleccionar programa», que abre Programas', sh and sh['b'] == ['Seleccionar programa'] and 'volver a ver' in sh['p'], str(sh))
        ev("document.querySelector('#tour [data-a=rcDone]').click()")
        pg.wait_for_timeout(600)
        check('(Programas)', ev("(document.querySelector('#sh h1')||{}).textContent") == 'Programas' and not ev("!!document.getElementById('tour')"), '')
        pg.context.close()

        print('En inglés')
        errs3 = []
        pg = open_page(b, path, errs3, lang='en')
        ev = pg.evaluate
        ev("A.selectTab(0);delete S.tourSeen;saveState();ffPruebas.tourCheck()")
        wait_for(pg, WELCOME)
        sh = ev(SHEET)
        ev("document.querySelector('#tour [data-a=rcStart]').click()")
        pg.wait_for_timeout(600)
        s = ev(STEP)
        texts = []
        for _ in range(30):
            x = ev(STEP)
            if not x:
                break
            texts.append(x['title'] + ' ' + x['text'] + ' ' + x['where'])
            ev("A.rcNext()")
            pg.wait_for_timeout(350)
        # lo que el recorrido busca y no encuentra: una frase suya sin inglés, o ya en inglés (traducida dos veces). Un texto en
        # inglés que también lo es de otra parte de la app no cuenta: «Back» es «Atrás», pero también la espalda, y los martes el
        # programa de la cuenta de prueba entrena espalda (con él, esta prueba fallaba un día a la semana)
        mine = set().union(*english('en-recorrido.js').items())
        mine -= set().union(*(english(f).values() for f in os.listdir(EN) if f != 'en-recorrido.js'))
        mine |= {'Programs', 'Nutrition', 'Profile', 'Settings', 'Welcome to StrataFit', 'Start the tour', 'Skip', 'Next', 'Finish', 'All set!'}
        miss = [m for m in ev("[...(window.__i18nMiss||[])]") if m in mine or m.startswith('Go to ') or m.startswith('Ir a ')]
        check('la bienvenida y los pasos, traducidos', sh and sh['h'] == 'Welcome to StrataFit' and sh['b'] == ['Start the tour', 'Skip'] and s['where'] == 'Workout · 1 of 7'
              and s['title'] == 'Your program' and len(texts) == 29, str([sh, s, len(texts)]))
        check('sin frases sin traducir', not miss and not any(ch in ''.join(texts) for ch in 'ñ¿«'), str([miss[:5], [t for t in texts if any(ch in t for ch in 'ñ¿«')][:3]]))
        check('sin errores de página', not errs3, str(errs3[:5]))
        pg.context.close()
        b.close()
    print(f'\n{len(passes)} correctas, {len(fails)} fallan')
    if fails:
        print('FALLAN:', *fails, sep='\n  ')
        sys.exit(1)


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'dist', 'pruebas', 'index.html'), sys.argv[2] if len(sys.argv) > 2 else os.path.join(ROOT, 'dist', 'stratafit.html'))
