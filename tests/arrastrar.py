"""Versión de pruebas (16-12-2026): mover días y ejercicios manteniéndolos pulsados y arrastrándolos, en lugar de con flechas
(src/js/programs/arrastrar, README.md; lo que cambia en módulos de la app publicada, en pruebas/parches/05-arrastrar.json). Con el gesto de
verdad: el dedo (en Chromium, los eventos táctiles de Chrome por CDP; con WebKit y Firefox, que no los dan, el mismo gesto con el
ratón, y deslizar para volver, que solo atiende al dedo, no se prueba), el ratón y el teclado.
- «Ordenar esta semana» (un predefinido): mantener pulsado un día y arrastrarlo lo mueve; desde sus tres rayas, sin esperar; un
  desplazamiento rápido no levanta nada; un día hecho no se mueve ni deja que otro ocupe su sitio; con el teclado, en sus tres
  rayas, las flechas lo suben y lo bajan; con el ratón, igual que con el dedo.
- La fluidez, fotograma a fotograma: se hunde mientras se mantiene y crece poco a poco; mientras se arrastra, nada cambia de sitio
  en la página (solo se desplazan) y la tarjeta va bajo el dedo; la de al lado se desliza; al soltar se posa y nada salta ni
  parpadea; cerca del borde la página se desplaza sola, y no al levantarla ya allí; con «Reducir animaciones», sin deslizarse.
- Overview, al editar: se arrastra cualquier parte de la tarjeta (también su botón «Cambiar», que al soltar no se pulsa; un toque
  sí lo pulsa); deslizar para volver no se queda con el dedo; «Listo» pregunta si guardar el orden nuevo. Una superserie se
  mueve entera, y dos bloques que quedan juntos no se unen.
- Un programa propio: la propuesta guiada, la hecha con mis workouts y «Ordenar semana», sin flechas, con cómo se mueven; al
  arrastrar un día, cambia; «Guardar orden» lo guarda.
- El Híbrido ondulante: su portada es la foto de box jumps; el EMOM o el AMRAP no tiene las tres rayas, no se mueve, dice que va
  siempre al final, y nada pasa por debajo de él.
- En inglés, todo traducido; la app publicada, con sus flechas y sin nada de esto; y sin errores de página.

  python3 build.py && python3 build.py --pruebas && python3 tests/arrastrar.py [dist/pruebas/index.html] [dist/stratafit.html]
"""
import json
import os
import sys

from playwright.sync_api import sync_playwright

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import nutricion_v5 as nv  # noqa: E402  la página con la cuenta de prueba
from browser import ENGINE, launch  # noqa: E402

passes, fails = [], []
# toques de verdad: solo Chromium los da (CDP); con los demás motores, el mismo gesto con el ratón
TOUCH = ENGINE == 'chromium'


def check(name, cond, info=''):
    (passes if cond else fails).append(name)
    print(('  ok   ' if cond else '  FALLA'), name, ('' if cond else str(info)[:700]))


ROWS = "[...document.querySelectorAll('#sh .create-day')].map(c=>c.querySelector('b').textContent.trim())"
NAMES = "S.plan[S.selectedDay].ex.map(e=>e.n)"
SHEET = "(s=>s?s.innerText.replace(/\\s+/g,' '):'')(document.querySelector('#sh .sheet'))"
# lo que ha pasado en <html> mientras: si se ha levantado una tarjeta (dragging) o se ha deslizado para volver (sliding)
WATCH = ("window.__seen={dragging:0,sliding:0};window.__mo&&window.__mo.disconnect();window.__mo=new MutationObserver(()=>{const c=document.documentElement.classList;"
         "if(c.contains('dragging'))__seen.dragging=1;if(c.contains('sliding'))__seen.sliding=1});window.__mo.observe(document.documentElement,{attributes:true,attributeFilter:['class']})")


# lo que se ve en cada fotograma (requestAnimationFrame) de las tarjetas de `sel`: el orden en la página y, de cada una (por su
# nombre, sin el número del día, que va con el sitio), su centro en la pantalla, sus clases, su escala, su desplazamiento y su
# opacidad
REC = ("(sel=>{window.__rec=[];window.__recOn=true;const key=c=>c.querySelector('b').textContent.split(' · ').slice(1).join(' · ');"
       "(function loop(){if(!window.__recOn)return;const seen={},cs=[...document.querySelectorAll(sel)];"
       "window.__rec.push({order:cs.map(c=>c.dataset.i).join(),cards:Object.fromEntries(cs.map(c=>{const k=key(c);seen[k]=(seen[k]||0)+1;"
       "const r=c.getBoundingClientRect();return[k+'#'+seen[k],{y:r.top+r.height/2,cls:c.className,sc:getComputedStyle(c).scale,tr:c.style.translate,op:getComputedStyle(c).opacity}]}))});"
       "requestAnimationFrame(loop)})()})(%s)")

def center(pg, sel, dy=0.5):
    """El punto de `sel` en la pantalla: en medio a lo ancho y a `dy` de su alto. Antes lo lleva al centro de la pantalla: cerca
    del borde, la página se desplaza sola al arrastrar (y la tarjeta iría más lejos). Sin el desplazamiento suave de la app, para
    que esté ya en su sitio al medirlo."""
    pg.evaluate("document.documentElement.style.scrollBehavior='auto';document.querySelector(%s).scrollIntoView({block:'center'})" % json.dumps(sel))
    pg.wait_for_timeout(150)
    return pg.evaluate("(r=>({x:r.left+r.width/2,y:r.top+r.height*%s}))(document.querySelector(%s).getBoundingClientRect())" % (dy, json.dumps(sel)))


class Finger:
    """Un dedo: en Chromium, los eventos táctiles de Chrome (CDP), con sus eventos de puntero y el clic de un toque, como en el
    móvil; con los demás motores, el ratón."""

    def __init__(self, pg):
        self.pg = pg
        self.cdp = pg.context.new_cdp_session(pg) if TOUCH else None

    def down(self, x, y):
        if self.cdp:
            self.cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x, 'y': y}]})
        else:
            self.pg.mouse.move(x, y)
            self.pg.mouse.down()

    def move(self, x, y):
        if self.cdp:
            self.cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': x, 'y': y}]})
        else:
            self.pg.mouse.move(x, y)

    def up(self):
        if self.cdp:
            self.cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
        else:
            self.pg.mouse.up()

    def drag(self, at, dy, hold=450, steps=14, dx=0, wait=40):
        """Pulsa en `at`, mantiene `hold` ms, mueve (dx, dy) en `steps` pasos y suelta."""
        x, y = at['x'], at['y']
        self.down(x, y)
        self.pg.wait_for_timeout(hold)
        for k in range(1, steps + 1):
            self.move(x + dx * k / steps, y + dy * k / steps)
            self.pg.wait_for_timeout(wait)
        self.pg.wait_for_timeout(120)
        self.up()
        self.pg.wait_for_timeout(500)

    def tap(self, at):
        self.down(at['x'], at['y'])
        self.pg.wait_for_timeout(60)
        self.up()
        self.pg.wait_for_timeout(400)


def overview_edit(pg, wd=0):
    pg.evaluate("A.closeSheet();S.tab=0;S.selectedWeekday=%d;syncSel();R()" % wd)
    pg.wait_for_timeout(250)
    pg.evaluate("A.openOverview()")
    pg.wait_for_timeout(400)
    pg.evaluate("A.overviewEdit()")
    pg.wait_for_timeout(350)


def overview_close(pg, save=False):
    pg.evaluate("A.overviewEdit()")
    pg.wait_for_timeout(250)
    v = 'overviewSave' if save else 'overviewDiscard'
    if pg.evaluate("!!document.querySelector('#dg [data-v=%s]')" % v):
        pg.evaluate("document.querySelector('#dg [data-v=%s]').click()" % v)
        pg.wait_for_timeout(250)
    pg.evaluate("A.overviewBack()")
    pg.wait_for_timeout(350)


def main(path, prod):
    with sync_playwright() as p:
        b = launch(p)
        errs = []

        print('La app publicada, igual')
        pg = nv.page(b, prod, nv.Library(), errs)
        ev = pg.evaluate
        page = open(prod, encoding='utf-8').read()
        ev("A.createProgram();A.createGuided();A.guidedGenerate()")
        pg.wait_for_timeout(400)
        check('sin nada de esto: los días con sus flechas, sin tres rayas ni tarjetas que se arrastran',
              'data-drag' not in page and 'drag-handle' not in page and ev("document.querySelectorAll('#sh .create-move button').length") == 14
              and not ev("!!document.querySelector('[data-drag]')"), str(ev("document.querySelectorAll('#sh .create-move button').length")))
        pg.context.close()

        print('«Ordenar esta semana», con el dedo' if TOUCH else '«Ordenar esta semana», con el ratón haciendo de dedo (%s no da toques de verdad)' % ENGINE)
        pg = nv.page(b, path, nv.Library(), errs, touch=True)
        ev = pg.evaluate
        f = Finger(pg)
        ev("A.weekOrderOpen()")
        pg.wait_for_timeout(500)
        start = ev(ROWS)
        h = ev("document.querySelector('#sh .create-day[data-i=\"1\"]').offsetHeight")
        ev(WATCH)
        f.drag(center(pg, '#sh .create-day[data-i="1"]', .4), h * 1.25)
        r = ev(ROWS)
        check('mantener pulsado el día 2 y arrastrarlo debajo del 3 los cambia (el número va con el sitio: es el día de la semana)',
              r[1:3] == ['Día 2 · Descanso', 'Día 3 · Espalda'] and r[0] == start[0] and r[3:] == start[3:] and ev("window.__seen.dragging") == 1
              and not ev("document.documentElement.classList.contains('dragging')") and ev("!!document.querySelector('#sh [data-a=weekOrderReset]')"), str([start, r]))
        check('al soltarla, ninguna tarjeta se queda levantada, hundida ni movida',
              ev("document.querySelectorAll('#sh .drag-lifted,#sh .drag-shift,#sh .drag-settle,#sh .drag-pressing').length") == 0
              and ev("[...document.querySelectorAll('#sh .create-day')].every(c=>!c.style.transform&&!c.style.translate)"))
        ev(WATCH)
        at = center(pg, '#sh .create-day[data-i="4"]')
        f.down(at['x'], at['y'])
        for k in range(1, 6):
            f.move(at['x'], at['y'] - 18 * k)
            pg.wait_for_timeout(20)
        pg.wait_for_timeout(500)
        f.up()
        pg.wait_for_timeout(300)
        check('un desplazamiento rápido (el dedo se mueve antes de levantarse) no levanta nada', ev("window.__seen.dragging") == 0 and ev(ROWS) == r)
        ev(WATCH)
        at = center(pg, '#sh .create-day[data-i="5"] .drag-handle')
        f.drag(at, -h * 1.2, hold=40)
        r2 = ev(ROWS)
        check('desde sus tres rayas se levanta al momento, sin esperar', ev("window.__seen.dragging") == 1 and r2[4:6] == [r[5].replace('Día 6', 'Día 5'), r[4].replace('Día 5', 'Día 6')], str(r2))
        ev("A.weekOrderReset()")
        pg.wait_for_timeout(250)
        ev("S.doneDays[S.week+'-3']=1;A.weekOrderOpen()")
        pg.wait_for_timeout(400)
        base = ev(ROWS)
        h = ev("document.querySelector('#sh .create-day[data-i=\"2\"]').offsetHeight")
        f.drag(center(pg, '#sh .create-day[data-i="2"]', .4), h * 2.3)
        r = ev(ROWS)
        check('un día hecho se queda en su sitio y el que se arrastra pasa por encima: el 3 al sitio del 5',
              r[3] == base[3] and r[4] == 'Día 5 · Descanso' and r[2] == base[4].replace('Día 5', 'Día 3'), str([base, r]))
        ev(WATCH)
        f.drag(center(pg, '#sh .create-day[data-i="3"]'), -h * 1.5)
        check('y el hecho no se levanta', ev("window.__seen.dragging") == 0 and ev(ROWS) == r)
        ev("A.weekOrderReset()")
        pg.wait_for_timeout(250)
        ev("document.querySelector('#sh .create-day[data-i=\"0\"] .drag-handle').focus()")
        pg.keyboard.press('ArrowDown')
        pg.wait_for_timeout(300)
        r = ev(ROWS)
        focus = ev("(a=>a&&a.classList.contains('drag-handle')?a.getAttribute('aria-label'):'')(document.activeElement)")
        check('con el teclado, en sus tres rayas, la flecha abajo lo baja y sigue con el foco para seguir moviéndolo',
              r[0:2] == ['Día 1 · Espalda', 'Día 2 · Pecho'] and focus == 'Mover Día 2 · Pecho', str([r, focus]))
        pg.keyboard.press('ArrowDown')
        pg.wait_for_timeout(300)
        r = ev(ROWS)
        check('y salta el día hecho', r[2] == 'Día 3 · Pecho' or r[4] == 'Día 5 · Pecho', str(r))
        ev("delete S.doneDays[S.week+'-3'];A.weekOrderReset()")
        pg.wait_for_timeout(250)
        check('sin errores de página', not errs, str(errs[:5]))
        pg.context.close()

        print('«Ordenar esta semana», con el ratón')
        pg = nv.page(b, path, nv.Library(), errs)
        ev = pg.evaluate
        ev("A.weekOrderOpen()")
        pg.wait_for_timeout(500)
        h = ev("document.querySelector('#sh .create-day[data-i=\"0\"]').offsetHeight")
        at = center(pg, '#sh .create-day[data-i="0"]', .4)
        pg.mouse.move(at['x'], at['y'])
        pg.mouse.down()
        pg.wait_for_timeout(450)
        for k in range(1, 13):
            pg.mouse.move(at['x'], at['y'] + h * 1.25 * k / 12)
            pg.wait_for_timeout(30)
        pg.mouse.up()
        pg.wait_for_timeout(500)
        r = ev(ROWS)
        check('mantener pulsado con el ratón y arrastrar, igual', r[0:2] == ['Día 1 · Espalda', 'Día 2 · Pecho'], str(r))
        pg.context.close()

        print('Fluidez: lo que se ve en cada fotograma, con el dedo' if TOUCH else 'Fluidez: lo que se ve en cada fotograma, con el ratón haciendo de dedo')
        pg = nv.page(b, path, nv.Library(), errs, touch=True)
        ev = pg.evaluate
        f = Finger(pg)
        ev("A.weekOrderOpen()")
        pg.wait_for_timeout(500)
        start = ev(ROWS)
        one = ev("(a=>(b=>b.top+b.height/2-a.top-a.height/2)(document.querySelector('#sh .create-day[data-i=\"2\"]').getBoundingClientRect()))"
                 "(document.querySelector('#sh .create-day[data-i=\"1\"]').getBoundingClientRect())")
        at = center(pg, '#sh .create-day[data-i="1"]', .4)
        c0 = ev("(r=>r.top+r.height/2)(document.querySelector('#sh .create-day[data-i=\"1\"]').getBoundingClientRect())")
        ev(REC % json.dumps('#sh .create-day'))
        f.down(at['x'], at['y'])
        pg.wait_for_timeout(200)
        sink = ev("document.querySelector('#sh .create-day[data-i=\"1\"]').classList.contains('drag-pressing')")
        pg.wait_for_timeout(300)
        # un sitio y una quinta parte hacia abajo, en 12 pasos; un momento quieto (la de al lado acaba de apartarse) y se suelta
        for k in range(1, 13):
            f.move(at['x'], at['y'] + one * 1.2 * k / 12)
            pg.wait_for_timeout(30)
        pg.wait_for_timeout(300)
        held = ev("(c=>(r=>({y:r.top+r.height/2,order:[...document.querySelectorAll('#sh .create-day')].map(c=>c.dataset.i).join()}))(c.getBoundingClientRect()))"
                  "(document.querySelector('#sh .create-day[data-i=\"1\"]'))")
        f.up()
        pg.wait_for_timeout(700)
        frames = ev("window.__recOn=false,window.__rec")
        r = ev(ROWS)
        me, nb = 'Espalda#1', 'Descanso#1'
        up_ = [x for x in frames if 'drag-lifted' in x['cards'][me]['cls']]
        grow = sorted({round(float(x['cards'][me]['sc']), 4) for x in up_ if x['cards'][me]['sc'] not in ('none', '')})
        check('mientras se mantiene pulsada, se hunde un poco; al levantarse, crece poco a poco (no de golpe)',
              sink and len([v for v in grow if v < 1.0299]) >= 2 and max(grow, default=0) >= 1.0299, str([sink, grow[:12]]))
        same = {x['order'] for x in up_}
        check('mientras se arrastra, nada cambia de sitio en la página (solo se desplazan) y la tarjeta va bajo el dedo',
              same == {'0,1,2,3,4,5,6'} and held['order'] == '0,1,2,3,4,5,6' and abs((held['y'] - (at['y'] + one * 1.2)) - (c0 - at['y'])) < 1.5,
              str([same, held, c0, at, one]))
        ys = [x['cards'][nb]['y'] for x in up_]
        y0 = ys[0] if ys else 0
        between = [y for y in ys if y0 - one + 1 < y < y0 - 1]
        check('la de al lado se aparta deslizándose a su sitio nuevo (pasa por varios puntos intermedios), y se queda allí',
              len(between) >= 3 and ys and abs(ys[-1] - (y0 - one)) < 1, str([y0, one, [round(y) for y in ys[:40]]]))
        settle = [k for k, x in enumerate(frames) if 'drag-settle' in x['cards'][me]['cls']]
        last = settle[-1] if settle else -1
        after = frames[last + 1:last + 12] if settle else []
        glide = [frames[k]['cards'][me]['y'] for k in settle]
        # en los fotogramas que siguen (ya en su orden nuevo y repintadas), cada tarjeta, donde estaba y tal como se veía
        jump = max((abs(x['cards'][k]['y'] - frames[last]['cards'][k]['y']) for x in after for k in x['cards']), default=99)
        blink = [k for x in after for k in x['cards'] if x['cards'][k]['op'] != frames[last]['cards'][k]['op']]
        check('al soltarla, se posa deslizándose en su sitio y, al quedar en su orden nuevo, nada salta ni parpadea',
              len(settle) >= 3 and len({round(y) for y in glide}) >= 3 and len(after) >= 5 and 'drag-' not in ' '.join(c['cls'] for c in after[0]['cards'].values())
              and jump < 1 and not blink and r[1:3] == ['Día 2 · Descanso', 'Día 3 · Espalda'], str([len(settle), [round(y) for y in glide], jump, blink[:5], r]))
        ev("A.weekOrderReset()")
        pg.wait_for_timeout(300)
        # en una pantalla baja, la página se desplaza: cerca del borde, sola; la tarjeta, bajo el dedo
        pg.set_viewport_size({'width': 390, 'height': 560})
        pg.wait_for_timeout(200)
        ev("document.querySelector('#sh .sheet').style.scrollBehavior='auto';document.querySelector('#sh .sheet').scrollTop=0")
        pg.wait_for_timeout(150)
        at = ev("(r=>({x:r.left+r.width/2,y:r.top+r.height/2}))(document.querySelector('#sh .create-day[data-i=\"1\"] .drag-handle').getBoundingClientRect())")
        c0 = ev("(r=>r.top+r.height/2)(document.querySelector('#sh .create-day[data-i=\"1\"]').getBoundingClientRect())")
        ev("document.querySelector('#sh .sheet').style.scrollBehavior=''")
        f.down(at['x'], at['y'])
        pg.wait_for_timeout(60)
        for k in range(1, 9):
            f.move(at['x'], at['y'] + (530 - at['y']) * k / 8)
            pg.wait_for_timeout(30)
        pg.wait_for_timeout(800)
        st = ev("(c=>({top:document.querySelector('#sh .sheet').scrollTop,y:(r=>r.top+r.height/2)(c.getBoundingClientRect())}))(document.querySelector('#sh .create-day[data-i=\"1\"]'))")
        f.up()
        pg.wait_for_timeout(60)
        top1 = ev("document.querySelector('#sh .sheet').scrollTop")
        pg.wait_for_timeout(600)
        top2 = ev("document.querySelector('#sh .sheet').scrollTop")
        r = ev(ROWS)
        check('cerca del borde, la página se desplaza sola y la tarjeta sigue bajo el dedo; al soltarla, queda donde se ve y la página no se mueve',
              st['top'] > 120 and abs((st['y'] - 530) - (c0 - at['y'])) < 2 and next(k for k, x in enumerate(r) if x.endswith('Espalda')) >= 4
              and abs(top2 - top1) <= 1, str([st, c0, at, top1, top2, r]))
        ev("A.weekOrderReset()")
        pg.wait_for_timeout(300)
        ev("(s=>{s.style.scrollBehavior='auto';s.scrollTop=s.scrollHeight})(document.querySelector('#sh .sheet'))")
        pg.wait_for_timeout(150)
        top0 = ev("document.querySelector('#sh .sheet').scrollTop")
        at = ev("(r=>({x:r.left+r.width/2,y:r.top+r.height/2}))(document.querySelector('#sh .create-day[data-i=\"2\"] .drag-handle').getBoundingClientRect())")
        ev("document.querySelector('#sh .sheet').style.scrollBehavior=''")
        ev(WATCH)
        f.down(at['x'], at['y'])
        pg.wait_for_timeout(700)
        top1 = ev("document.querySelector('#sh .sheet').scrollTop")
        f.up()
        pg.wait_for_timeout(500)
        check('al levantarla ya cerca del borde, la página no se desplaza hasta que el dedo se mueve',
              ev("window.__seen.dragging") == 1 and at['y'] < 80 and top0 > 0 and top1 == top0 and ev(ROWS) == start, str([at, top0, top1]))
        pg.set_viewport_size({'width': 390, 'height': 844})
        ev("C.reduceMotion({checked:true})")
        pg.wait_for_timeout(200)
        at = center(pg, '#sh .create-day[data-i="0"] .drag-handle')
        f.down(at['x'], at['y'])
        pg.wait_for_timeout(60)
        for k in range(1, 7):
            f.move(at['x'], at['y'] + one * 1.2 * k / 6)
            pg.wait_for_timeout(30)
        pg.wait_for_timeout(60)
        f.up()
        now = ev("document.querySelectorAll('#sh .drag-settle,#sh .drag-lifted,#sh .drag-shift').length")
        r = ev(ROWS)
        check('con «Reducir animaciones», al soltarla queda en su sitio al momento, sin deslizarse',
              ev("document.documentElement.classList.contains('reduce-motion')") and now == 0 and r[0:2] == ['Día 1 · Espalda', 'Día 2 · Pecho'], str([now, r]))
        ev("C.reduceMotion({checked:false});A.weekOrderReset()")
        pg.wait_for_timeout(250)
        check('sin errores de página', not errs, str(errs[:5]))
        pg.context.close()

        print('Overview, al editar')
        pg = nv.page(b, path, nv.Library(), errs, touch=True)
        ev = pg.evaluate
        f = Finger(pg)
        overview_edit(pg)
        before = ev(NAMES)
        h = ev("document.querySelector('#app .drag-item[data-i=\"0\"]').offsetHeight")
        f.drag(center(pg, '#app .drag-item[data-i="0"] [data-a=openSwap]'), h * 1.3)
        after = ev(NAMES)
        check('se arrastra cualquier parte de la tarjeta, también su «Cambiar», que al soltar no se pulsa',
              after == [before[1], before[0]] + before[2:] and not ev("!!document.querySelector('#sh [data-a=swapDo]')"), str([before, after]))
        letters = ev("[...document.querySelectorAll('#app .drag-item')].map(x=>x.querySelector('b.muted').textContent.trim()+' '+x.querySelector('.exercise-row b').textContent.replace(/\\u00a0/g,' '))")
        # (cada ejercicio, con el nombre con el que se ve: el de su lote, si lo tiene; library/nombres)
        shown = [ev("n=>tr(n).replace(/\\u00a0/g,' ')", n) for n in before[:2]]
        check('y las series se vuelven a nombrar por su orden', letters[0:2] == ['SERIE A ' + shown[1], 'SERIE B ' + shown[0]], str(letters))
        f.tap(center(pg, '#app .drag-item[data-i="2"] [data-a=openSwap]'))
        check('un toque en «Cambiar» sí lo pulsa', ev("!!document.querySelector('#sh [data-a=swapDo]')"))
        ev("A.closeSheet()")
        pg.wait_for_timeout(300)
        if TOUCH:
            ev(WATCH)
            f.drag(center(pg, '#app .drag-item[data-i="2"] .exercise-row b'), 40, dx=150, steps=10)
            check('deslizar para volver no se queda con el dedo que ha levantado la tarjeta', ev("window.__seen.dragging") == 1 and ev("window.__seen.sliding") == 0
                  and ev("!!document.querySelector('#app [data-a=overviewEdit]')") and ev("document.querySelector('#app [data-a=overviewEdit]').textContent.trim()") == 'Listo')
        else:
            print('  (deslizar para volver solo atiende al dedo: con %s no se prueba)' % ENGINE)
        ev("A.overviewEdit()")
        pg.wait_for_timeout(250)
        dlg = ev("(d=>d?d.innerText.replace(/\\s+/g,' ').trim():'')(document.querySelector('#dg'))")
        ev("document.querySelector('#dg [data-v=overviewSave]').click()")
        pg.wait_for_timeout(300)
        check('«Listo» pregunta si guardar el orden nuevo, y se guarda', dlg.startswith('¿Guardar los cambios?') and ev(NAMES)[0:2] == [before[1], before[0]], dlg)
        ev("A.overviewBack()")
        pg.wait_for_timeout(300)
        if TOUCH:
            ev("A.openOverview()")
            pg.wait_for_timeout(400)
            at = center(pg, '#app .exercise-row b')
            ev(WATCH)
            f.down(8, at['y'])
            for k in range(1, 9):
                f.move(8 + 25 * k, at['y'] + 2)
                pg.wait_for_timeout(25)
            sliding = ev("window.__seen.sliding")
            f.up()
            pg.wait_for_timeout(500)
            check('sin levantar nada, deslizar para volver funciona como siempre', sliding == 1 and ev("window.__seen.dragging") == 0)
        ev("A.closeSheet();S.ownPrograms=[{n:'Mío',plan:JSON.parse(JSON.stringify(S.plan)),t:1}];S.ownProgramIndex=0;S.plan=JSON.parse(JSON.stringify(S.plan));"
           "S.plan[0].ex=[{n:'Press banca',s:3},{n:'Fondos',s:3,b:7},{n:'Cruce de poleas',s:3,b:7},{n:'Press inclinado mancuernas',s:3}];R()")
        pg.wait_for_timeout(200)
        # (con la pantalla alta: los ejercicios de un programa propio, al editar, llevan todos sus botones y la superserie mide
        # más de media pantalla; así el gesto cabe entero, sin salirse de ella, también con el ratón de Firefox y WebKit)
        pg.set_viewport_size({'width': 390, 'height': 1400})
        overview_edit(pg)
        blocks = ev("document.querySelectorAll('#app .drag-item').length")
        hint = ev("(p=>p?p.textContent.trim():'')(document.querySelector('#app .card.hero+p'))")
        at = center(pg, '#app .drag-item[data-i="1"] .exercise-row b', .5)
        # lo que hay del centro de la superserie al del bloque de debajo, y un poco más
        dy = ev("(a=>(b=>b.top+b.height/2-a.top-a.height/2)(document.querySelector('#app .drag-item[data-i=\"2\"]').getBoundingClientRect()))"
                "(document.querySelector('#app .drag-item[data-i=\"1\"]').getBoundingClientRect())") + 40
        f.drag(at, dy)
        ex = ev("S.plan[0].ex.map(e=>[e.n,e.b==null?null:e.b])")
        check('una superserie es una tarjeta y se mueve entera, con su marca',
              blocks == 3 and hint == 'Mantén pulsado un ejercicio y arrástralo para cambiar el orden.'
              and ex == [['Press banca', None], ['Press inclinado mancuernas', None], ['Fondos', 7], ['Cruce de poleas', 7]], str([blocks, hint, ex, at, dy]))
        pg.set_viewport_size({'width': 390, 'height': 844})
        ev("S.plan[0].ex=[{n:'Press banca',s:3,b:5},{n:'Fondos',s:3,b:5},{n:'Cruce de poleas',s:3},{n:'Remo con barra',s:3,b:5},{n:'Dominadas',s:3,b:5}];R()")
        pg.wait_for_timeout(200)
        ev("A.overviewMove([0,2,1])")
        pg.wait_for_timeout(200)
        ex = ev("S.plan[0].ex.map(e=>e.b==null?null:e.b)")
        check('dos bloques con la misma marca que quedan juntos no se unen: el segundo lleva otra',
              ev("S.plan[0].ex.map(e=>e.n)") == ['Press banca', 'Fondos', 'Remo con barra', 'Dominadas', 'Cruce de poleas'] and ex[0] == ex[1] == 5
              and ex[2] == ex[3] and ex[2] not in (None, 5) and ex[4] is None and ev("(x=>x.filter((e,i)=>!(i&&e.b!=null&&x[i-1].b==e.b)).length)(S.plan[0].ex)") == 3, str(ex))
        ev("S.plan[0].ex=[{n:'Press banca',s:3}];R()")
        pg.wait_for_timeout(200)
        check('con un solo ejercicio, ni tres rayas ni cómo se mueven', ev("document.querySelectorAll('#app .drag-handle').length") == 0
              and not ev("!!document.querySelector('#app .card.hero+p')"))
        overview_close(pg)
        check('sin errores de página', not errs, str(errs[:5]))
        pg.context.close()

        print('Un programa propio')
        pg = nv.page(b, path, nv.Library(), errs, touch=True)
        ev = pg.evaluate
        f = Finger(pg)
        ev("A.createProgram();A.createGuided();A.guidedGenerate()")
        pg.wait_for_timeout(500)
        s = ev(SHEET)
        start = ev(ROWS)
        check('la propuesta guiada: sin flechas, con sus tres rayas y cómo se mueven los días',
              not ev("!!document.querySelector('#sh .create-move')") and ev("document.querySelectorAll('#sh .create-day .drag-handle').length") == len(start) == 7
              and 'Mantén pulsado un día o un descanso y arrástralo para moverlo.' in s and 'flechas' not in s, s[:300])
        h = ev("document.querySelector('#sh .create-day[data-i=\"0\"]').offsetHeight")
        f.drag(center(pg, '#sh .create-day[data-i="0"]', .4), h * 1.25)
        r = ev(ROWS)
        check('arrastrar el día 1 debajo del 2 los cambia', r[0].split(' · ', 1)[1] == start[1].split(' · ', 1)[1] and r[1].split(' · ', 1)[1] == start[0].split(' · ', 1)[1]
              and r[2:] == start[2:], str([start, r]))
        ev("A.createSave()")
        pg.wait_for_timeout(400)
        # (pregunta si empezar con él: ahora no)
        ask = ev("(d=>d?d.innerText.replace(/\\s+/g,' ').trim():'')(document.querySelector('#dg'))")
        if ask:
            ev("document.querySelector('#dg [data-v]:not(.primary)').click()")
            pg.wait_for_timeout(300)
        k = ev("S.ownPrograms.length-1")
        saved = ev("S.ownPrograms[%d].plan.map(d=>d.n)" % k)
        check('y se crea con ese orden', saved[0] == r[0].split(' · ', 1)[1] and saved[1] == r[1].split(' · ', 1)[1], str(saved))
        ev("A.openOwnProgram(%d);A.ownProgramEdit()" % k)
        pg.wait_for_timeout(400)
        s = ev(SHEET)
        start = ev(ROWS)
        check('«Ordenar semana»: sin flechas, con sus tres rayas y cómo se mueven', 'Mantén pulsado un día o un descanso y arrástralo para moverlo.' in s and 'flechas' not in s
              and ev("document.querySelectorAll('#sh .create-day .drag-handle').length") == len(start), s[:300])
        f.drag(center(pg, '#sh .create-day[data-i="2"]', .4), -h * 1.25)
        r = ev(ROWS)
        ev("document.querySelector('#sh [data-a=ownProgramEditSave]').click()")
        pg.wait_for_timeout(400)
        saved = ev("S.ownPrograms[%d].plan.map(d=>d.n)" % k)
        check('al arrastrar un día cambia, y «Guardar orden» lo guarda', r[1].split(' · ', 1)[1] == start[2].split(' · ', 1)[1] and saved[1] == start[2].split(' · ', 1)[1]
              and saved[2] == start[1].split(' · ', 1)[1], str([start, r, saved]))
        ev("A.closeSheet();S.routines=[{n:'Empuje',bl:[{ex:['Press banca'],s:3},{ex:['Press militar barra'],s:3}]},{n:'Tirón',bl:[{ex:['Remo con barra'],s:3}]},"
           "{n:'Pierna',bl:[{ex:['Sentadilla'],s:3}]}];A.createProgram();A.createFromRoutines();[0,1,2].forEach(i=>A.createToggleRoutine(i,{dataset:{i}}))")
        pg.wait_for_timeout(400)
        s = ev(SHEET)
        n = ev("document.querySelectorAll('#sh .create-day').length")
        check('la hecha con mis workouts: sin flechas, con sus tres rayas y cómo se mueven',
              n > 1 and ev("document.querySelectorAll('#sh .create-day .drag-handle').length") == n and not ev("!!document.querySelector('#sh .create-move')")
              and 'Alterno grupos musculares para que descanses cada zona. Mantén pulsado un día y arrástralo para cambiar el orden.' in s, s[:400])
        start = ev(ROWS)
        ev("A.createDayMove([1,0].concat([...Array(%d).keys()].slice(2)))" % n)
        pg.wait_for_timeout(300)
        r = ev(ROWS)
        check('y al mover un día, cambia', r[0].split(' · ', 1)[1] == start[1].split(' · ', 1)[1] and r[1].split(' · ', 1)[1] == start[0].split(' · ', 1)[1], str([start, r]))
        ev("A.createDayMove([0,0])")
        pg.wait_for_timeout(200)
        check('un orden que no es de sus días no cambia nada', ev(ROWS) == r)
        check('sin errores de página', not errs, str(errs[:5]))
        pg.context.close()

        print('El Híbrido ondulante')
        pg = nv.page(b, path, nv.Library(), errs, touch=True)
        ev = pg.evaluate
        f = Finger(pg)
        ev("A.openPrograms()")
        pg.wait_for_timeout(500)
        cover = ev("(c=>c?c.dataset.style||'':'')(document.querySelector('#sh .pg-card[data-i=\"7\"]'))")
        check('su portada, la foto de box jumps (CrossFit)', 'img/day/boxjumps.webp' in cover and 'crossfit' not in cover, cover)
        ev("A.openProgramPreview(7,{})")
        pg.wait_for_timeout(500)
        ev("document.querySelector('#sh [data-a=programSelect]').click()")
        pg.wait_for_timeout(300)
        ev("document.querySelector('#dg [data-v=programSelectConfirmed]').click()")
        pg.wait_for_timeout(500)
        overview_edit(pg)
        before = ev(NAMES)
        items = ev("[...document.querySelectorAll('#app .drag-item')].map(x=>x.dataset.i+(x.hasAttribute('data-drag-fixed')?'F':''))")
        fin = ev("(p=>p?p.textContent.trim():'')(document.querySelector('#app .final-card p'))")
        check('el final (EMOM o AMRAP) no se mueve: sin tres rayas, fijo en la lista, y lo dice',
              items == ['0', '1', '2', '3', '4F'] and ev("document.querySelectorAll('#app .final-card .drag-handle').length") == 0
              and ev("document.querySelectorAll('#app .exercise-row .drag-handle').length") == 4 and fin == 'Va siempre al final del entreno: no se mueve.', str([items, fin]))
        ev("A.overviewMove([0,1,2,4,3])")
        pg.wait_for_timeout(200)
        check('un orden que lo movería no cambia nada', ev(NAMES) == before)
        at = center(pg, '#app .drag-item[data-i="0"] .exercise-row b')
        end = ev("document.querySelector('#app .final-card').getBoundingClientRect().bottom")
        f.drag(at, min(830, end) - at['y'], steps=20, wait=45)
        after = ev(NAMES)
        check('y nada pasa por debajo de él: el primero, arrastrado hasta abajo del todo, queda justo antes',
              after == before[1:4] + [before[0]] + before[4:], str([before, after]))
        f.drag(center(pg, '#app .final-card .final-item b'), -300)
        check('el final no se levanta', ev(NAMES) == after)
        overview_close(pg)
        check('sin errores de página', not errs, str(errs[:5]))
        pg.context.close()

        print('En inglés')
        errs2 = []
        pg = nv.page(b, path, nv.Library(), errs2, lang='en')
        ev = pg.evaluate
        ev("A.weekOrderOpen()")
        pg.wait_for_timeout(400)
        s1 = ev(SHEET)
        label = ev("document.querySelector('#sh .drag-handle').getAttribute('aria-label')")
        ev("A.closeSheet();S.ownPrograms=[{n:'Mine',plan:JSON.parse(JSON.stringify(S.plan)),t:1}];S.ownProgramIndex=0;S.plan=JSON.parse(JSON.stringify(S.plan));R()")
        overview_edit(pg)
        hint = ev("(p=>p?p.textContent.trim():'')(document.querySelector('#app .card.hero+p'))")
        label2 = ev("document.querySelector('#app .drag-handle').getAttribute('aria-label')")
        overview_close(pg)
        ev("A.createProgram();A.createGuided();A.guidedGenerate()")
        pg.wait_for_timeout(400)
        s2 = ev(SHEET)
        miss = ev("[...(window.__i18nMiss||[])].filter(x=>/Mantén|Mover|Va siempre|Alterno/.test(x))")
        check('cómo se mueven, en las tres pantallas, y el nombre de las tres rayas, traducidos',
              'Press and hold a day or a rest day, then drag it to move it.' in s1 and label == 'Move Day 1 · Chest'
              and hint == 'Press and hold an exercise, then drag it to change the order.' and label2.startswith('Move ') and 'Mover' not in label2
              and 'Press and hold a day or a rest day, then drag it to move it.' in s2 and not miss, str([s1[:200], label, hint, label2, s2[:200], miss]))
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
