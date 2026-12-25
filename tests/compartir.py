"""Versión de pruebas (25-12-2026): Compartir App, en Perfil (src/js/system/compartir, README.md), en el navegador, con la cuenta sintética.
- La app publicada, igual: no lo tiene. Su dirección, sin la sesión abierta, lleva a la página para entrar o crear la cuenta, que es lo que promete el código.
- Va debajo de Contacto y encima de «Cerrar sesión», con dos opciones: el enlace y el código QR.
- Compartir enlace: abre el «Compartir» del móvil con el nombre de la app y la dirección de la publicada, también desde la de pruebas. Si se cancela, o si
  ya estaba abierto, no dice nada. Donde no lo hay, o no se deja usar, se copia; y si tampoco se puede, se enseña.
- Código QR: lo que se ve en la pantalla, cuadro a cuadro, es el código (tests/qr.test.mjs lo lee), oscuro sobre blanco, con su margen, y el logo solo tapa
  el hueco que se le deja. Con cualquier ancho de pantalla cabe entero sin desplazar la página. Debajo, la dirección. Su «←» vuelve a Perfil.
- En inglés, todo traducido. Sin errores de página.

  python3 build.py && python3 build.py --pruebas && python3 tests/compartir.py [dist/pruebas/index.html] [dist/stratafit.html]
"""
import io
import os
import re
import sys

from PIL import Image
from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import nutricion_v5 as nv  # noqa: E402  la página con la cuenta de prueba
from browser import capture, launch, app_url, context_opts  # noqa: E402

ROOT = os.path.dirname(HERE)
SRC = open(os.path.join(ROOT, 'src', 'js', 'system', 'compartir', 'qr.js'), encoding='utf-8').read()
URL = re.search(r"APP_URL = '([^']+)'", SRC).group(1)
ROWS = re.search(r"QR_ROWS = '([^']+)'", SRC).group(1).split(' ')
CODE = [[int(c) for c in bin(int(r, 16))[2:].zfill(len(ROWS))] for r in ROWS]
passes, fails = [], []

TITLE = "(document.querySelector('#sh h1')||{textContent:''}).textContent.trim()"
TOAST = "document.querySelector('#tt').innerText"
# los apartados del final de Perfil y las filas del nuevo: [acción, nombre, línea de debajo, si lleva la flecha]
END = "[...document.querySelectorAll('#app .pf-rows ~ .section-label')].map(e=>e.textContent.trim()).concat(document.querySelector('#app .pf-signout')?'fin':'')"
CARD = """(()=>{const h=[...document.querySelectorAll('#app .section-label')].find(e=>/^(Compartir App|Share the App)$/.test(e.textContent.trim()));
  return h?[...h.nextElementSibling.querySelectorAll('.setting-row')].map(b=>{const l=b.querySelector('.setting-label'),s=l.querySelector('small');return [b.dataset.a,l.firstChild.textContent.trim(),s?s.textContent.trim():'',b.querySelectorAll('svg').length>1]}):null})()"""
BOX = "(r=>({x:r.x,y:r.y,width:r.width,height:r.height}))(document.querySelector('#aqr .app-code').getBoundingClientRect())"


def check(name, cond, info=''):
    (passes if cond else fails).append(name)
    print(('  ok   ' if cond else '  FALLA'), name, ('' if cond else str(info)[:700]))


def wait(pg, js, secs=8):
    for _ in range(secs * 10):
        if pg.evaluate(js):
            return True
        pg.wait_for_timeout(100)
    return False


def seen(pg, errs):
    """Los cuadros del código tal como salen en la pantalla, con los cuatro de margen: 1 oscuro, 0 claro, 2 de color (el logo)."""
    im = Image.open(io.BytesIO(capture(pg, errs, lambda: pg.screenshot(clip=pg.evaluate(BOX), caret='initial')))).convert('RGB')
    n = len(ROWS) + 8
    out = []
    for y in range(n):
        out.append([])
        for x in range(n):
            r, g, b = im.getpixel((int((x + .5) * im.width / n), int((y + .5) * im.height / n)))
            out[-1].append(2 if max(r, g, b) - min(r, g, b) > 40 else 1 if r < 60 else 0 if r > 240 else 3)
    return out


def main(path, prod):
    errs = []
    with sync_playwright() as p:
        b = launch(p)

        print('La app publicada')
        pg = nv.page(b, prod, nv.Library(), errs)
        pg.evaluate("S.tab=3;R()")
        check('no lo tiene', 'Compartir App' not in pg.evaluate("document.getElementById('app').innerText") and not pg.evaluate("!!(A.shareApp||A.openAppCode)"))
        pg.context.close()
        c = b.new_context(viewport={'width': 390, 'height': 844}, locale='es-ES', **context_opts(prod))
        c.add_init_script('window.__sfNoSession=1;')
        c.route(re.compile(r'^https://'), lambda r: r.abort())
        pg = c.new_page()
        pg.goto(app_url(prod))
        wait(pg, "!!document.getElementById('lgw')")
        tabs = pg.evaluate("[...document.querySelectorAll('#lgw [data-a=loginMode]')].map(e=>e.textContent.trim())")
        check('abierta sin la sesión, lleva a la página para entrar o crear la cuenta', tabs == ['Entrar', 'Crear cuenta'], tabs)
        c.close()

        print('En Perfil')
        pg = nv.page(b, path, nv.Library(), errs)
        ev = pg.evaluate
        ev("S.tab=3;R()")
        pg.wait_for_timeout(300)
        check('debajo de Contacto y encima de «Cerrar sesión»', ev(END) == ['Información', 'Contacto', 'Compartir App', 'fin'], ev(END))
        check('con dos opciones: el enlace, que no abre ninguna página, y el código QR', ev(CARD) == [['shareApp', 'Compartir enlace', 'Por WhatsApp, Mensajes, correo…', False],
              ['openAppCode', 'Código QR', 'Para escanearlo con otro móvil', True]], ev(CARD))

        print('Compartir enlace')
        ev("window.__got=[];window.__say=null;Object.defineProperty(navigator,'share',{configurable:true,value:async d=>{window.__got.push(d);if(window.__say)throw new DOMException('no',window.__say)}});"
           "Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async t=>{if(window.__shut)throw new Error('no');window.__copied=t}}})")
        pg.click('#app [data-a=shareApp]')
        pg.wait_for_timeout(200)
        check('abre el «Compartir» del móvil, con el nombre de la app y la dirección de la publicada', ev('__got') == [{'title': 'STRATAFIT Training & Nutrition', 'url': URL}] and not URL.endswith('/pruebas/') and ev(TOAST) == '', [ev('__got'), ev(TOAST)])
        for k, name in (('AbortError', 'si se cancela'), ('InvalidStateError', 'con dos toques seguidos, que ya está abierto')):
            ev("k=>{__say=k;__got=[]}", k)
            pg.click('#app [data-a=shareApp]')
            pg.wait_for_timeout(200)
            check(name + ', no dice nada ni copia nada', len(ev('__got')) == 1 and ev(TOAST) == '' and ev('window.__copied') is None, [ev(TOAST), ev('window.__copied')])
        ev("__say='NotAllowedError'")
        pg.click('#app [data-a=shareApp]')
        pg.wait_for_timeout(200)
        check('si el móvil no le deja, lo copia y lo dice', ev('__copied') == URL and ev(TOAST) == 'Enlace copiado', [ev('window.__copied'), ev(TOAST)])
        ev("__copied=null;document.querySelector('#tt').innerHTML='';Object.defineProperty(navigator,'share',{configurable:true,value:undefined})")
        pg.click('#app [data-a=shareApp]')
        pg.wait_for_timeout(200)
        check('donde no hay «Compartir», también', ev('__copied') == URL and ev(TOAST) == 'Enlace copiado', [ev('window.__copied'), ev(TOAST)])
        ev('__shut=1')
        pg.click('#app [data-a=shareApp]')
        pg.wait_for_timeout(200)
        check('y si no se puede ni copiar, la enseña', ev(TOAST) == URL, ev(TOAST))

        print('Código QR')
        pg.click('#app [data-a=openAppCode]')
        wait(pg, "!!document.getElementById('aqr')")
        pg.wait_for_timeout(800)
        ev("document.querySelector('#tt').innerHTML=''")
        n = len(ROWS)
        want = [[CODE[y - 4][x - 4] if 4 <= x < n + 4 and 4 <= y < n + 4 else 0 for x in range(n + 8)] for y in range(n + 8)]
        mid = (n - 9) // 2 + 4
        # el hueco del logo, y las puntas del margen, que son las del papel, redondeadas
        apart = lambda x, y: mid <= x < mid + 9 and mid <= y < mid + 9 or min(x, n + 7 - x) + min(y, n + 7 - y) < 4
        wrong = lambda got: [(x - 4, y - 4) for y in range(n + 8) for x in range(n + 8) if got[y][x] != want[y][x] and not apart(x, y)]
        got = seen(pg, errs)
        check('en la pantalla, cuadro a cuadro, es el código, con su margen en blanco', wrong(got) == [], wrong(got)[:20])
        hole = [got[y][x] for y in range(mid, mid + 9) for x in range(mid, mid + 9)]
        check('y en el centro está el logo, sobre blanco', set(hole) <= {0, 2, 3} and hole.count(2) >= 8, hole)
        check('dice qué es a quien no lo ve', ev("[document.querySelector('.app-code').getAttribute('role'),document.querySelector('.app-code').getAttribute('aria-label')]") == ['img', 'Código QR con la dirección ' + URL], ev("document.querySelector('.app-code').getAttribute('aria-label')"))
        check('debajo, la dirección, para quien prefiera escribirla', ev("document.querySelector('.app-address').innerText") == re.sub(r'^https://|/$', '', URL), ev("document.querySelector('.app-address').innerText"))
        for w, h in ((320, 568), (360, 740), (390, 844), (430, 932)):
            pg.set_viewport_size({'width': w, 'height': h})
            pg.wait_for_timeout(200)
            r, bad = ev(BOX), wrong(seen(pg, errs))
            check('en %d × %d cabe entero, sin desplazar la página, y se lee igual' % (w, h), r['x'] >= 0 and r['x'] + r['width'] <= w and abs(r['width'] - r['height']) < 1 and r['y'] + r['height'] <= h
                  and r['width'] >= 280 and ev("(s=>s.scrollWidth-s.clientWidth)(document.querySelector('#sh .sheet'))") <= 0 and bad == [], [r, bad[:20]])
        pg.set_viewport_size({'width': 390, 'height': 844})
        pg.click('#sh [aria-label=Volver]')
        pg.wait_for_timeout(600)
        check('su «←» vuelve a Perfil', ev("!document.querySelector('#sh .sheet')") and ev('S.tab') == 3, ev(TITLE))
        pg.context.close()

        print('En inglés')
        pg = nv.page(b, path, nv.Library(), errs, lang='en')
        ev = pg.evaluate
        ev("S.tab=3;R()")
        pg.wait_for_timeout(300)
        card = ev(CARD)
        ev('A.openAppCode()')
        pg.wait_for_timeout(400)
        text = ev("document.getElementById('aqr').innerText")
        check('todo traducido', card and [x[1] for x in card] == ['Share link', 'QR code'] and card[0][2] == 'By WhatsApp, Messages, email…' and ev(TITLE) == 'QR code' and "point it here" in text
              and ev("document.querySelector('.app-code').getAttribute('aria-label')") == 'QR code with the address ' + URL, [card, text])
        miss = ev("[...(window.__i18nMiss||[])].filter(x=>/ompartir|enlace|escane|cámara|dirección/.test(x))")
        check('sin frases sin traducir', not miss, miss)
        pg.context.close()
        check('sin errores de página', not errs, errs[:5])
        b.close()
    print(f'\n{len(passes)} correctas, {len(fails)} fallan')
    if fails:
        print('FALLAN:', *fails, sep='\n  ')
        sys.exit(1)


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'dist', 'pruebas', 'index.html'), sys.argv[2] if len(sys.argv) > 2 else os.path.join(ROOT, 'dist', 'stratafit.html'))
