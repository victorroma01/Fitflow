"""Versión de pruebas (23-12-2026): la gota de la barra de pestañas, como la del iPhone (src/js/profile/cristal/gota.js y lienzo.js; README.md
de esa carpeta). En el navegador, con la cuenta sintética y el reloj de la página parado, que se mueve a mano fotograma a fotograma: así da
igual lo rápido que sea el ordenador. Lo que se ve y lo que no lleva vidrio, en tests/cristal.py.
- Quieta, la barra no trabaja: ni lienzo ni nada que se mueva.
- Con un toque, la marca se despega donde está; la pestaña nueva se pinta y después viaja la gota, sin pasarse, y se posa. En menos de 0,8 s
  está la barra de siempre, con la marca en su sitio.
- Al arrastrar va con el dedo, y al soltar se abre la pestaña de debajo. Si el gesto se cancela, vuelve a la suya.
- Un fotograma largo (la app, pintando) no la hace saltar.
- Lo que dibuja: quieta, lo mismo que la barra; hecha gota, los iconos de dentro, más grandes y del color de acento, y los de fuera, igual.
  Se lee del propio lienzo en el momento en que lo pinta: las capturas del WebKit de Linux no sacan lo que pinta la tarjeta gráfica.
- Sin WebGL, la burbuja de core/tabbar. Si el móvil se queda sin memoria gráfica a medias, la barra de siempre, y otra vez la gota después.
- Con Clásico o sin animaciones, no sale. Sin errores de página.

  python3 build.py --pruebas && python3 tests/gota.py [dist/pruebas/index.html]
"""
import base64
import io
import os
import sys

import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import nutricion_v5 as nv  # noqa: E402  la página con la cuenta de prueba
from browser import ENGINE, launch  # noqa: E402
from cristal import SEED  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FRAME = 16
passes, fails = [], []
# el dedo en la barra (al soltarlo en una pestaña, el navegador hace además el clic) y cómo está todo en un fotograma
TOOLS = """(()=>{const n=document.querySelector('nav'),bs=()=>[...n.querySelectorAll('button')];
window.__at=i=>n.offsetLeft+4+(i+.5)*(n.offsetWidth-8)/4;
window.__pe=(t,x,y,click)=>{const y0=n.offsetTop+31,o=t=='pointerdown'?document.elementFromPoint(x,y0):n;o.dispatchEvent(new PointerEvent(t,{bubbles:true,cancelable:true,pointerId:5,isPrimary:true,button:0,buttons:t=='pointerup'?0:1,clientX:x,clientY:y0+(y||0),pointerType:'touch'}));if(click)document.elementFromPoint(x,y0).closest('button').click()};
window.__see=()=>{const s=gota.state(),c=n.querySelector('.cr-gota'),g=n.querySelector('.nav-bubble').getBoundingClientRect();return {s,x:s?n.offsetLeft+s.x:null,L:s?s.L:0,tab:S.tab,on:bs().findIndex(b=>b.classList.contains('on')),hover:bs().findIndex(b=>b.classList.contains('hover')),
  fab:!!document.querySelector('.n5-fab'),canvas:!!c&&getComputedStyle(c).visibility!='hidden',icons:getComputedStyle(bs()[3]).color,mark:+getComputedStyle(n.querySelector('.nav-bubble')).opacity,bubble:g.left+g.width/2,cls:[...n.classList].filter(k=>k!='bubble-on').join(' '),frames:window.__frames||0}};})()"""


def check(name, cond, info=''):
    (passes if cond else fails).append(name)
    print(('  ok   ' if cond else '  FALLA'), name, ('' if cond else str(info)[:900]))


def main(path):
    with sync_playwright() as p:
        b = launch(p)

        def open_page(before='', stop=True):
            """La app, a dos píxeles por px, como en un móvil. `before`: lo que se hace antes de que cargue."""
            errs = []
            orig = b.new_context

            def ctx(**k):
                c = orig(device_scale_factor=2, **k)
                if before:
                    c.add_init_script(before)
                return c
            b.new_context = ctx
            pg = nv.page(b, path, nv.Library(), errs)
            b.new_context = orig
            pg.evaluate(SEED)
            pg.evaluate(TOOLS)
            pg.evaluate("A.selectTab(0)")
            pg.wait_for_timeout(1100)
            if stop:
                pg.clock.install()
                pg.clock.pause_at(pg.evaluate('Date.now()') + 100)
            return pg, errs

        def run(pg, n):
            """n fotogramas, y cómo estaba todo en cada uno."""
            out = []
            for _ in range(n):
                pg.clock.run_for(FRAME)
                out.append(pg.evaluate('__see()'))
            return out

        def rest(pg, n=90):
            """Fotogramas hasta que la barra se queda quieta (n como mucho)."""
            out = []
            while len(out) < n and (not out or out[-1]['s']):
                out += run(pg, 1)
            return out

        def still(pg):
            """Hasta que acaben las transiciones de la barra (crecer al tocarla, el color de los iconos), que van con el reloj de verdad."""
            pg.wait_for_timeout(60)
            nv.until(pg, "document.querySelector('nav').getAnimations({subtree:true}).every(a=>a.playState!='running')", 5000)
            pg.wait_for_timeout(60)

        def settled(pg, f):
            """El último fotograma, con la barra otra vez a su tamaño."""
            still(pg)
            f.append(pg.evaluate('__see()'))
            return f[-1]

        pg, errs = open_page()
        ev = pg.evaluate
        at = [ev('__at(%d)' % i) for i in range(4)]
        g = ev('__see()')
        check('quieta, la barra no trabaja: sin lienzo a la vista y sin nada que se mueva', g['s'] is None and not g['canvas'] and g['cls'] == '' and g['mark'] == 1, g)
        gl = ev("(()=>{const r=gota.draw({});gota.off();return r})()")
        if not gl:
            print('  (este navegador no tiene WebGL: solo se prueba la burbuja)')
        else:
            print('Con un toque')
            ev("__pe('pointerdown',%f)" % at[1])
            f = run(pg, 1)
            check('sale el lienzo y, con él, los iconos y la marca de la barra dejan de verse', f[0]['canvas'] and f[0]['icons'] == 'rgba(0, 0, 0, 0)' and f[0]['mark'] == 0, f[0])
            f += run(pg, 8)
            check('la marca se hace gota donde está, en la pestaña abierta', f[-1]['L'] > .8 and all(abs(x['x'] - at[0]) < .5 for x in f) and f[-1]['tab'] == 0, [f[-1], at])
            still(pg)
            grown = "(n=>n.getBoundingClientRect().width/n.offsetWidth)(document.querySelector('nav'))"
            nv.until(pg, f"Math.abs({grown}-1.045)<.002", 3000)  # (es una transición aparte: en un navegador lento acaba después que la gota)
            g = ev(grown)
            check('y la barra crece un poco', abs(g - 1.045) < .002, g)
            ev("__pe('pointerup',%f,0,1)" % at[1])
            f = rest(pg)
            n = len(f) + 9
            settled(pg, f)
            painted = next((i for i, x in enumerate(f) if x['fab']), 99)
            moved = next((i for i, x in enumerate(f) if x['x'] and x['x'] > at[0] + 1), -1)
            xs = [x['x'] for x in f if x['x']]
            check('la pestaña nueva se pinta antes de que la gota salga', f[-1]['tab'] == 1 and 0 <= painted < moved, [painted, moved])
            check('viaja sin volver atrás y sin pasarse', all(b >= a - .01 for a, b in zip(xs, xs[1:])) and max(xs) < at[1] + 1.2, [round(x) for x in xs])
            check('y se posa: en total, menos de 0,8 s', f[-1]['s'] is None and n * FRAME < 800, n)
            check('al acabar está la barra de siempre, con la marca en su sitio', not f[-1]['canvas'] and f[-1]['cls'] == '' and f[-1]['mark'] == 1 and f[-1]['on'] == 1 and abs(f[-1]['bubble'] - at[1]) < 1.5, f[-1])
            check('no hay ningún fotograma sin iconos', all(x['canvas'] or x['icons'] != 'rgba(0, 0, 0, 0)' for x in f))
            ev("__pe('pointerdown',%f);__pe('pointerup',%f,0,1)" % (at[1], at[1]))
            f = rest(pg)
            check('un toque en la pestaña abierta: se despega y se vuelve a posar, y acaba', max(x['L'] for x in f) > .7 and f[-1]['s'] is None and f[-1]['tab'] == 1 and all(abs(x['x'] - at[1]) < 1.2 for x in f if x['x']), f[-1])

            print('Al arrastrar')
            ev("__pe('pointerdown',%f)" % at[1])
            run(pg, 18)
            x1 = at[3] - 12
            for i in range(1, 11):
                ev("__pe('pointermove',%f)" % (at[1] + (x1 - at[1]) * i / 10))
                run(pg, 1)
            f = run(pg, 16)
            check('va con el dedo, y dice la pestaña de debajo', abs(f[-1]['x'] - x1) < 1.5 and f[-1]['hover'] == 3 and f[-1]['L'] > .95 and f[-1]['tab'] == 1, [f[-1], x1])
            ev("__pe('pointerup',%f)" % x1)
            g = settled(pg, rest(pg))
            check('al soltarla se abre esa, y se posa en su sitio', g['tab'] == 3 and g['s'] is None and abs(g['bubble'] - at[3]) < 1.5, g)
            ev("__pe('pointerdown',%f)" % at[0])
            run(pg, 4)
            ev("__pe('pointermove',%f,-40);__pe('pointercancel',%f,-40)" % (at[0], at[0]))
            f = rest(pg)
            check('si el gesto se cancela, vuelve a su pestaña', f[-1]['tab'] == 3 and f[-1]['s'] is None and all(abs(x['x'] - at[3]) < 1.2 for x in f if x['x']), f[-1])
            ev("__pe('pointerdown',%f)" % at[0])
            run(pg, 8)
            ev("__pe('pointerup',%f,0,1)" % at[0])
            f = run(pg, 5)
            pg.clock.fast_forward(500)
            g = ev('__see()')
            check('un fotograma largo no la hace saltar', g['s'] and 0 < f[-1]['x'] - g['x'] < 110, [f[-1]['x'], g['x']])
            g = settled(pg, rest(pg))
            check('(y llega igual)', g['tab'] == 0 and g['s'] is None, g)

            print('Lo que dibuja')
            box = lambda s: ev("(r=>({x:r.left,y:r.top,width:r.width,height:r.height}))(document.querySelector('%s').getBoundingClientRect())" % s)
            clip = box('nav')

            def shot(js):
                """Una captura de la barra, con lo que diga `js`. En WebKit, cada captura deja un aviso en la consola, que no es de la
                app (docs/tecnica/pruebas.md)."""
                ev(js)
                still(pg)
                n = len(errs)
                png = pg.screenshot(clip=clip, caret='initial')
                pg.wait_for_timeout(80)
                errs[n:] = [e for e in errs[n:] if 'Refused to apply a stylesheet' not in e]
                return np.asarray(Image.open(io.BytesIO(png)).convert('RGB')).astype(int)

            # (sin nada detrás de la barra, que la captura es de ella) la barra; y la misma sin sus iconos ni su marca, que es donde pinta el lienzo
            a = shot("document.querySelector('#app').style.visibility='hidden'")
            bare = shot("document.querySelector('nav').classList.add('go-solo')")

            def look(draw):
                """La barra con la gota así: lo que acaba de pintar el lienzo, encima de la barra sin iconos."""
                u = ev("(()=>{gota.draw(%s);return document.querySelector('.cr-gota').toDataURL()})()" % draw)
                im = np.asarray(Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGBA')).astype(float)
                im = im[36:36 + bare.shape[0], 36:36 + bare.shape[1]]
                k = im[:, :, 3:] / 255
                return (im[:, :, :3] * k + bare * (1 - k)).round().astype(int)

            tw = at[1] - at[0]
            z = look('{x:%f,L:0}' % (at[0] - 16))
            o = box('.cr-gota')
            check('el lienzo está donde la barra, y sobresale lo mismo por cada lado', all(abs(o[i] - clip[i] - j) < .1 for i, j in (('x', -18), ('y', -18), ('width', 36), ('height', 36))), [o, clip])
            d = np.abs(a - z).max(axis=2)
            # (la barra lleva una perspectiva, y cada ordenador le suaviza el borde a las letras a su manera: en GitHub cambia el 1 % de los puntos)
            check('quieta, lo mismo que la barra', d.mean() < 2.5 and (d > 60).mean() < .015, [round(float(d.mean()), 2), round(float((d > 60).mean()), 4)])
            drop = '{x:%f,L:1}' % (at[1] - 16)
            c = look(drop)
            blue = lambda im: (im[:, :, 2] - im[:, :, 0] > 60)
            wide = lambda m: (lambda v: int(v[-1] - v[0] + 1) if len(v) else 0)(np.where(m.any(axis=0))[0])
            k = c.shape[1] / (tw * 4 + 8)
            i0, i1 = int(4 * k), int((4 + tw) * k)
            top = int(38 * k)
            was, now = wide(blue(a)[:top, i0:i1]), wide(blue(c)[:top, i1:int((4 + 2 * tw) * k)])
            grey = lambda im: ((im.max(axis=2) - im.min(axis=2) < 24) & (im.min(axis=2) > 120))
            check('hecha gota, el icono de dentro sale del color de acento, y el de la pestaña que deja, gris', was > 20 and now > 14 and not blue(c)[:top, i0:i1].any() and grey(c)[:top, i0:i1].any(), [was, now])
            ink = lambda im, i: wide((im.max(axis=2) > 120)[int(11 * k):top, int((4 + i * tw + 14) * k):int((4 + (i + 1) * tw - 14) * k)])
            check('y más grande', 1.08 < ink(c, 1) / max(1, ink(a, 1)) < 1.3, [ink(a, 1), ink(c, 1)])
            check('los de fuera, igual', np.abs(a[:, int((4 + 3 * tw) * k):] - c[:, int((4 + 3 * tw) * k):]).max(axis=2).mean() < 2.5)
            if ENGINE != 'webkit':
                d = np.abs(shot('gota.draw(%s)' % drop) - c).max(axis=2)
                check('y así se ve en la pantalla', d.mean() < 1.5, round(float(d.mean()), 2))
            ev("gota.off();document.querySelector('#app').style.visibility=''")

            print('Si el móvil se queda sin memoria gráfica')
            ev("__pe('pointerdown',%f)" % at[2])
            run(pg, 6)
            ev("window.__lose=document.querySelector('.cr-gota').getContext('webgl').getExtension('WEBGL_lose_context');__lose.loseContext()")
            nv.until(pg, '!gota.state()', 5000)
            g = run(pg, 2)[-1]
            check('a medias, vuelve la barra de siempre', g['s'] is None and not g['canvas'] and g['icons'] != 'rgba(0, 0, 0, 0)' and g['mark'] == 1, g)
            ev("__pe('pointerup',%f,0,1)" % at[2])
            check('y el toque abre su pestaña', run(pg, 4)[-1]['tab'] == 2)
            ev("__lose.restoreContext()")
            nv.until(pg, "!document.querySelector('.cr-gota').getContext('webgl').isContextLost()", 5000)
            ev("__pe('pointerdown',%f)" % at[0])
            g = run(pg, 9)[-1]
            check('después, la gota otra vez', g['canvas'] and g['L'] > .8, g)
            ev("__pe('pointerup',%f,0,1)" % at[0])
            rest(pg)

        print('Cuando no toca')
        for what, js in (('con Clásico', 'S.glassLevel=0;R()'), ('sin animaciones', 'S.glassLevel=2;S.reduceMotion=1;R()')):
            ev(js)
            run(pg, 3)
            ev("__pe('pointerdown',%f)" % at[2])
            g = run(pg, 6)[-1]
            ev("__pe('pointerup',%f,0,1)" % at[2])
            check(what + ', no sale, y la barra va igual', g['s'] is None and not g['canvas'] and run(pg, 4)[-1]['tab'] == 2, g)
            ev("A.selectTab(0)")
        check('sin errores de página', not errs, errs[:3])
        pg.context.close()

        print('Sin WebGL')
        pg, errs = open_page("(()=>{const g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t){return /webgl/.test(t)?null:g.apply(this,arguments)}})()", stop=False)
        ev = pg.evaluate

        def under(i):
            """La burbuja, cuando llega a la pestaña i: se acerca al dedo con el reloj de verdad."""
            nv.until(pg, '(s=>s.hover==%d&&Math.abs(s.bubble-%f)<4)(__see())' % (i, at[i]), 5000)
            still(pg)
            return ev('__see()')

        ev("__pe('pointerdown',%f)" % at[1])
        g = under(1)
        big = ev("getComputedStyle(document.querySelector('.nav-bubble'),'::before').transform")
        check('al cogerla, la burbuja se despega, más grande que la barra, bajo el dedo', g['s'] is None and g['mark'] == 1 and big.startswith('matrix(1.14, 0, 0, 1.24') and abs(g['bubble'] - at[1]) < 4 and g['hover'] == 1, [g, big])
        for i in range(1, 7):
            ev("__pe('pointermove',%f)" % (at[1] + (at[3] - at[1]) * i / 6))
        g = under(3)
        check('va con él', g['hover'] == 3 and abs(g['bubble'] - at[3]) < 4, g)
        ev("__pe('pointerup',%f)" % at[3])
        check('y al soltarla se abre', nv.until(pg, 'S.tab==3', 5000))
        check('sin errores de página (sin WebGL)', not errs, errs[:3])
        pg.context.close()
        b.close()
    print('\n%d correctas, %d fallan' % (len(passes), len(fails)))
    return 1 if fails else 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'dist', 'pruebas', 'index.html')))
