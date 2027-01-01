"""Versión de pruebas (24-12-2026; solo el mapa pequeño, 30-12): los mapas musculares, con el cuerpo de debajo ya dibujado (src/js/extras/mapa, README.md;
los parches de extras/anatomy, en pruebas/parches/18-mapa.json). En el navegador, con la cuenta sintética.
- La app publicada, igual: el mapa grande de la ficha, dibujado cada vez.
- La versión de pruebas: hasta que las imágenes están (de frente y de espaldas), el dibujo de siempre; se hacen una vez, con los píxeles del
  móvil; y desde entonces el mapa de la ficha lleva el cuerpo como imagen, con los mismos músculos en color encima, y se ve igual, punto a punto. En
  otro ejercicio valen las mismas.
- El de un grupo de la Librería, también; uno más ampliado que las imágenes se sigue dibujando, y no se prepara ninguna para él.
- Si el navegador no puede hacerlas, el dibujo de siempre, sin insistir. Sin errores de página ni choques con la CSP.

  python3 build.py && python3 build.py --pruebas && python3 tests/mapa.py [dist/pruebas/index.html] [dist/stratafit.html]
"""
import io
import os
import sys

from PIL import Image, ImageChops
from playwright.sync_api import sync_playwright

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import nutricion_v5 as nv  # noqa: E402  la página con la cuenta de prueba
from browser import capture, launch  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# el mapa de la ficha: el grande en la app publicada y el pequeño, al lado de los nombres, en la versión de pruebas (library/ficha)
BIG = '#sh .anatomy-full'
SMALL = '#sh .howto-maps'
# sus imágenes y sus músculos en color (y el cuerpo, si va dibujado)
MAP = """s => (m => m ? { img: [...m.querySelectorAll('image')].map(e => e.getAttribute('href').slice(0, 5)), use: [...m.querySelectorAll('use')].map(e => e.getAttribute('href')) } : null)(document.querySelector(s))"""
# para saber el tamaño de cada lienzo que la app guarda como imagen
SIZES = "window.__drawn=[];(o=>HTMLCanvasElement.prototype.toBlob=function(){window.__drawn.push([this.width,this.height]);return o.apply(this,arguments)})(HTMLCanvasElement.prototype.toBlob);"
passes, fails = [], []


def check(name, cond, info=''):
    (passes if cond else fails).append(name)
    print(('  ok   ' if cond else '  FALLA'), name, ('' if cond else str(info)[:700]))


def wait(pg, js, secs=10):
    for _ in range(int(secs * 10)):
        v = pg.evaluate(js)
        if v:
            return v
        pg.wait_for_timeout(100)
    return None


def main(path, prod):
    with sync_playwright() as p:
        b = launch(p)
        plain = b.new_context
        # como un iPhone, con tres píxeles por punto: es donde se notaría una imagen peor que el dibujo
        b.new_context = lambda **k: plain(device_scale_factor=3, **k)

        def open_page(f, init=''):
            errs = []
            if init:
                b.new_context = lambda **k: (lambda c: (c.add_init_script(init), c)[1])(plain(device_scale_factor=3, **k))
            pg = nv.page(b, f, nv.Library(), errs)
            b.new_context = lambda **k: plain(device_scale_factor=3, **k)
            pg.evaluate("A.selectTab(0)")
            return pg, errs

        def settle(pg):
            """Espera a que lo que se acaba de abrir deje de moverse: en un ordenador lento, un tiempo fijo se queda corto."""
            pg.wait_for_timeout(200)
            wait(pg, "!document.getAnimations().some(a => a.playState == 'running' && a.effect.target && a.effect.target.closest('#sh'))")
            pg.wait_for_timeout(300)

        def card(pg, i, sel=SMALL):
            """Abre la ficha del ejercicio i y espera a que llegue: su mapa."""
            pg.evaluate("A.closeSheet()")
            pg.wait_for_timeout(500)
            pg.evaluate("i => { A.exerciseDetail(i) }", i)
            wait(pg, "!!document.querySelector('%s')" % sel)
            settle(pg)
            return pg.evaluate(MAP, sel)

        def photo(pg, errs, sel=SMALL):
            """Lo que se ve ahí."""
            r = pg.evaluate("s => (r => ({ x: r.left, y: r.top, width: r.width, height: r.height }))(document.querySelector(s).getBoundingClientRect())", sel)
            png = capture(pg, errs, lambda: pg.screenshot(clip=r, caret='initial'))
            return Image.open(io.BytesIO(png)).convert('RGB')

        def same(name, a, b, most=1.5, retry=None):
            """¿Se ven igual? De media, menos de un tono de 256 de diferencia, y casi ningún punto distinto (el grano de un borde). Si no, se mira otra vez, con
            la foto que hace `retry`: en un ordenador muy cargado, el navegador puede tardar en pintar las imágenes."""
            for left in (2, 1, 0):
                diff = ImageChops.difference(a, b).convert('L') if a.size == b.size else None
                h = diff.histogram() if diff else [0]
                n = sum(h) or 1
                mean = sum(i * v for i, v in enumerate(h)) / n
                far = sum(h[13:]) / n * 100
                ok = diff and mean < 1 and far < most
                if ok or not retry or not left:
                    break
                pg.wait_for_timeout(700)
                b = retry()
            check(name, ok, f'{a.size} {b.size} media {mean:.2f}, distintos {far:.2f} %')

        print('La app publicada, igual')
        pg, errs = open_page(prod)
        pg.evaluate("A.openLibrary()")
        pg.wait_for_timeout(2500)
        m = card(pg, 3, BIG)
        check('el mapa, dibujado', m and not m['img'] and '#bF' in m['use'] and '#bB' in m['use'], str(m))
        colors = [u for u in m['use'] if u not in ('#bF', '#bB')]
        pg.context.close()

        print('La versión de pruebas')
        pg, errs = open_page(path, SIZES)
        m = card(pg, 3)
        # los mismos músculos que en el grande; en el pequeño, sin la trama de rayas
        plain_colors = [u.replace('#r', '#p') for u in colors]
        check('mientras no están las imágenes, el dibujo de siempre, con los músculos del grande', m and not m['img'] and m['use'][0] == '#sF' and [u for u in m['use'] if u not in ('#sF', '#sB')] == plain_colors, str([m, colors]))
        drawn = photo(pg, errs)
        ready = wait(pg, "['F', 'B'].every(v => ffPruebas.bodyImage(v, .2))", 15)
        check('al rato están, de frente y de espaldas', ready)
        m = card(pg, 3)
        check('y la ficha lleva el cuerpo como imagen, con los mismos músculos en color', m and m['img'] == ['blob:'] * 2 and m['use'] == plain_colors, str([m, colors]))
        order = pg.evaluate("s => [...document.querySelectorAll(s + ' svg')].map(s => [...s.children].map(e => e.nodeName))", SMALL)
        check('el cuerpo, debajo de ellos', len(order) == 2 and all(o[0] == 'image' and 'image' not in o[1:] for o in order), str(order))
        size = pg.evaluate("""s => new Promise(r => { const i = new Image(); i.onload = () => r([i.naturalWidth, i.naturalHeight]); i.src = document.querySelector(s + ' image').getAttribute('href'); })""", SMALL)
        check('con los píxeles del móvil, tres por punto', size == [282, 578], str(size))
        same('se ve igual', drawn, photo(pg, errs), 2.5, retry=lambda: photo(pg, errs))
        hrefs = "s => [...document.querySelectorAll(s + ' image')].map(e => e.getAttribute('href'))"
        urls = pg.evaluate(hrefs, SMALL)
        m = card(pg, 40)
        check('en otro ejercicio, las mismas imágenes con sus músculos', m and pg.evaluate(hrefs, SMALL) == urls and m['use'] and m['use'] != plain_colors, str(m))

        # los demás sitios, con las imágenes y sin ellas (como mientras no están)
        for name, act, sel in (('la ficha, en el entreno', "A.exerciseHowTo(0,{dataset:{n:'Remo con barra'}})", SMALL),
                               ('un grupo de la Librería', "A.openLibrary();document.querySelector('#sh [data-a=libraryGroup]').click()", '#sh .anatomy-box')):
            seen = []
            for on in (True, False):
                pg.evaluate("on => { window.__im = window.__im || ffPruebas.bodyImage; A.closeSheet(); ffPruebas.bodyImage = on ? __im : () => '' }", on)
                pg.wait_for_timeout(500)
                pg.evaluate("() => {" + act + "}")
                settle(pg)
                pg.wait_for_timeout(400)
                seen.append([pg.evaluate("s => [...document.querySelectorAll(s + ' svg')].map(x => [x.querySelectorAll('image').length, x.children[0].nodeName, x.querySelectorAll('use').length])", sel), photo(pg, errs, sel)])
            (a, x), (b_, y) = seen
            check(name + ': el cuerpo, como imagen, y los mismos músculos en color', a and all(k[:2] == [1, 'image'] and q[:2] == [0, 'use'] and q[2] == k[2] + 1 for k, q in zip(a, b_)), str([a, b_]))
            same(name + ': se ve igual', y, x, 2.5)
        pg.evaluate("ffPruebas.bodyImage = __im")
        check('un mapa más ampliado que las imágenes se sigue dibujando', pg.evaluate("ffPruebas.bodyImage('F', .7) === ''"))
        # (los lienzos cuadrados son las miniaturas de las figuras 3D: extras/figure3d)
        drawn_ones = [x for x in pg.evaluate('window.__drawn') if x[0] != x[1]]
        check('y no se prepara ninguna para él: solo las dos pequeñas, una vez', drawn_ones == [[282, 578]] * 2, str(drawn_ones))
        check('sin errores de página ni choques con la CSP', not errs and not pg.evaluate("window.__csp || []"), str([errs[:3], pg.evaluate("window.__csp || []")]))
        pg.context.close()

        for where, act in (('la Librería', 'openLibrary'), ('el Overview de un día', 'openOverview'), ('un entreno', 'startWorkout')):
            print('Al abrir %s, ya se hacen' % where)
            pg, errs = open_page(path)
            pg.evaluate("a => { A[a](); }", act)
            pg.wait_for_timeout(4000)
            m = card(pg, 3)
            check('la primera ficha ya las lleva', m and m['img'] == ['blob:'] * 2, str(m))
            pg.context.close()

        print('Si el navegador no puede')
        pg, errs = open_page(path, "window.__tries=0;(o=>HTMLCanvasElement.prototype.toBlob=function(){if(this.height!=578)return o.apply(this,arguments);window.__tries++;throw new Error('sin lienzo')})(HTMLCanvasElement.prototype.toBlob);")
        pg.evaluate("A.openLibrary()")
        pg.wait_for_timeout(2500)
        m = card(pg, 3)
        m2 = card(pg, 40)
        check('el dibujo de siempre, y no insiste', m and m2 and not m['img'] and not m2['img'] and m['use'][0] == '#sF' and pg.evaluate('window.__tries') == 1 and not errs, str([m, pg.evaluate('window.__tries'), errs]))
        pg.context.close()
        b.close()
    print('\n%d correctas, %d fallan' % (len(passes), len(fails)))
    return 1 if fails else 0


if __name__ == '__main__':
    a = sys.argv[1:]
    sys.exit(main(a[0] if a else os.path.join(ROOT, 'dist', 'pruebas', 'index.html'), a[1] if len(a) > 1 else os.path.join(ROOT, 'dist', 'stratafit.html')))
