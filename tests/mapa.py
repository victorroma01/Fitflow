"""Versión de pruebas (24-12-2026): los mapas musculares, con el cuerpo de debajo ya dibujado (src/js/extras/mapa, README.md; los parches de
extras/anatomy, en pruebas/parches/18-mapa.json). En el navegador, con la cuenta sintética.
- La app publicada, igual: el mapa entero, dibujado cada vez.
- La versión de pruebas: hasta que las imágenes están (de frente y de espaldas), el dibujo de siempre; se hacen una vez, con los píxeles del
  móvil; y desde entonces la ficha lleva el cuerpo como imagen, con los mismos músculos en color encima y la trama de todos en otra imagen por
  encima, sin ningún relleno con trama, y se ve igual, punto a punto. En otro ejercicio valen las mismas.
- Los mapas pequeños («Cómo se hace» y los grupos de la Librería), también; uno más ampliado que las imágenes se sigue dibujando.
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
from browser import launch  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# el mapa de la página abierta: sus imágenes y sus músculos en color (y el cuerpo, si va dibujado)
MAP = """(m => m ? { img: [...m.querySelectorAll('image')].map(e => e.getAttribute('href').slice(0, 5)), use: [...m.querySelectorAll('use')].map(e => e.getAttribute('href')) } : null)(document.querySelector('#sh .anatomy-full'))"""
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

        def card(pg, i):
            """Abre la ficha del ejercicio i y espera a que llegue: su mapa."""
            pg.evaluate("A.closeSheet()")
            pg.wait_for_timeout(500)
            pg.evaluate("i => { A.exerciseDetail(i) }", i)
            wait(pg, "!!document.querySelector('#sh .anatomy-full')")
            settle(pg)
            return pg.evaluate(MAP)

        def photo(pg, errs, sel='#sh .anatomy-full'):
            """Lo que se ve ahí. En WebKit, Playwright pone y quita un <style> en cada captura y la CSP lo rechaza: ese aviso no es de la página
            (tests/figures.py, capture)."""
            r = pg.evaluate("s => (r => ({ x: r.left, y: r.top, width: r.width, height: r.height }))(document.querySelector(s).getBoundingClientRect())", sel)
            n = len(errs)
            k = pg.evaluate("(window.__csp || []).length")
            png = pg.screenshot(clip=r, caret='initial')
            pg.wait_for_timeout(80)
            errs[n:] = [e for e in errs[n:] if 'Refused to apply a stylesheet' not in e]
            pg.evaluate("k => { const c = window.__csp || []; window.__csp = c.slice(0, k).concat(c.slice(k).filter(x => !/^style-src(-elem)? inline/.test(x))); }", k)
            return Image.open(io.BytesIO(png)).convert('RGB')

        def same(name, a, b, most=1.5):
            """¿Se ven igual? De media, menos de un tono de 256 de diferencia, y casi ningún punto distinto (el grano de un borde)."""
            diff = ImageChops.difference(a, b).convert('L') if a.size == b.size else None
            h = diff.histogram() if diff else [0]
            n = sum(h) or 1
            mean = sum(i * v for i, v in enumerate(h)) / n
            far = sum(h[13:]) / n * 100
            check(name, diff and mean < 1 and far < most, f'{a.size} {b.size} media {mean:.2f}, distintos {far:.2f} %')

        print('La app publicada, igual')
        pg, errs = open_page(prod)
        pg.evaluate("A.openLibrary()")
        pg.wait_for_timeout(2500)
        m = card(pg, 3)
        check('el mapa, dibujado', m and not m['img'] and '#bF' in m['use'] and '#bB' in m['use'], str(m))
        colors = [u for u in m['use'] if u not in ('#bF', '#bB')]
        pg.context.close()

        print('La versión de pruebas')
        pg, errs = open_page(path)
        m = card(pg, 3)
        check('mientras no están las imágenes, el dibujo de siempre', m and not m['img'] and m['use'][0] == '#bF' and len(m['use']) == len(colors) + 2, str(m))
        drawn = photo(pg, errs)
        ready = wait(pg, "['F', 'B'].every(v => ffPruebas.bodyImages(v, false, .66) && ffPruebas.bodyImages(v, true, .2))", 15)
        check('al rato están todas, de frente y de espaldas', ready)
        m = card(pg, 3)
        plain_colors = [u.replace('#r', '#p') for u in colors]
        check('y la ficha lleva el cuerpo y la trama como imágenes, con los mismos músculos en color, que ya no llevan la suya', m and m['img'] == ['blob:'] * 4 and m['use'] == plain_colors, str([m, colors]))
        order = pg.evaluate("[...document.querySelectorAll('#sh .anatomy-full svg')].map(s => [...s.children].map(e => e.nodeName))")
        check('el cuerpo, debajo de ellos; la trama, encima', all(o[0] == o[-1] == 'image' and 'image' not in o[1:-1] for o in order), str(order))
        size = pg.evaluate("""new Promise(r => { const i = new Image(); i.onload = () => r([i.naturalWidth, i.naturalHeight]); i.src = document.querySelector('#sh .anatomy-full image').getAttribute('href'); })""")
        check('con los píxeles del móvil, tres por punto', size == [396, 812], str(size))
        same('se ve igual', drawn, photo(pg, errs))
        urls = pg.evaluate("[...document.querySelectorAll('#sh .anatomy-full image')].map(e => e.getAttribute('href'))")
        m = card(pg, 40)
        check('en otro ejercicio, las mismas imágenes con sus músculos', m and pg.evaluate("[...document.querySelectorAll('#sh .anatomy-full image')].map(e => e.getAttribute('href'))") == urls and m['use'] and m['use'] != plain_colors, str(m))

        # los pequeños, con las imágenes y sin ellas (como mientras no están)
        for name, act, sel in (('«Cómo se hace»', "A.exerciseHowTo(0,{dataset:{n:'Remo con barra'}})", '#sh .howto-maps'),
                               ('un grupo de la Librería', "A.openLibrary();document.querySelector('#sh [data-a=libraryGroup]').click()", '#sh .anatomy-box')):
            seen = []
            for on in (True, False):
                pg.evaluate("on => { window.__im = window.__im || ffPruebas.bodyImages; A.closeSheet(); ffPruebas.bodyImages = on ? __im : () => null }", on)
                pg.wait_for_timeout(500)
                pg.evaluate("() => {" + act + "}")
                settle(pg)
                pg.wait_for_timeout(400)
                seen.append([pg.evaluate("s => [...document.querySelectorAll(s + ' svg')].map(x => [x.querySelectorAll('image').length, x.children[0].nodeName, x.querySelectorAll('use').length])", sel), photo(pg, errs, sel)])
            (a, x), (b_, y) = seen
            check(name + ': el cuerpo, como imagen, y los mismos músculos en color', a and all(k[:2] == [1, 'image'] and q[:2] == [0, 'use'] and q[2] == k[2] + 1 for k, q in zip(a, b_)), str([a, b_]))
            same(name + ': se ve igual', y, x, 2.5)
        pg.evaluate("ffPruebas.bodyImages = __im")
        check('un mapa más ampliado que las imágenes se sigue dibujando', pg.evaluate("ffPruebas.bodyImages('F', false, 1.2) === null && ffPruebas.bodyImages('F', true, .7) === null"))
        check('sin errores de página ni choques con la CSP', not errs and not pg.evaluate("window.__csp || []"), str([errs[:3], pg.evaluate("window.__csp || []")]))
        pg.context.close()

        print('Al abrir la Librería, ya se hacen')
        pg, errs = open_page(path)
        pg.evaluate("A.openLibrary()")
        pg.wait_for_timeout(4500)
        m = card(pg, 3)
        check('la primera ficha ya las lleva', m and m['img'] == ['blob:'] * 4, str(m))
        pg.context.close()

        print('Si el navegador no puede')
        pg, errs = open_page(path, "window.__tries=0;(o=>HTMLCanvasElement.prototype.toBlob=function(){if(this.height!=812)return o.apply(this,arguments);window.__tries++;throw new Error('sin lienzo')})(HTMLCanvasElement.prototype.toBlob);")
        pg.evaluate("A.openLibrary()")
        pg.wait_for_timeout(2500)
        m = card(pg, 3)
        m2 = card(pg, 40)
        check('el dibujo de siempre, y no insiste', m and m2 and not m['img'] and not m2['img'] and m['use'][0] == '#bF' and pg.evaluate('window.__tries') == 1 and not errs, str([m, pg.evaluate('window.__tries'), errs]))
        pg.context.close()
        b.close()
    print('\n%d correctas, %d fallan' % (len(passes), len(fails)))
    return 1 if fails else 0


if __name__ == '__main__':
    a = sys.argv[1:]
    sys.exit(main(a[0] if a else os.path.join(ROOT, 'dist', 'pruebas', 'index.html'), a[1] if len(a) > 1 else os.path.join(ROOT, 'dist', 'stratafit.html')))
