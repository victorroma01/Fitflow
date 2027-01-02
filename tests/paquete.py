"""Cómo se abre y cómo se pone al día la versión de pruebas (src/js/system/paquete, pruebas/parches/28-paquete.json): partida en archivos, como la
app publicada, y con su propio service worker. Se sirven las dos como en GitHub Pages, la publicada en /fitflow/ y la de pruebas en
/fitflow/pruebas/, y se mira:

- lo que se descarga al abrirla: ni el inglés (en español), ni el diagnóstico de Supabase, ni la celebración de las medallas, ni lo poco usado de la app;
  y que todo eso llega al usarlo;
- la página: un solo manifiesto, un solo icono y las etiquetas de app instalable, fijos en el HTML;
- con su service worker: se abre sin pedir el código otra vez y sin conexión; las fotos se comprueban una vez por versión; los vídeos no se guardan;
- con la app publicada instalada en el mismo navegador: cada una con su caché, sin tocar la de la otra, y sin lo que la publicada guardó de /pruebas/;
- al publicarse otra versión: si no se ha tocado nada, se cambia sola al abrirla, una vez; si ya se está usando, avisa la cinta; y una página
  que sigue abierta con la anterior aún carga lo que no había usado;
- desde la página de antes (una sola, sin service worker propio), guardada por el service worker de la app publicada: llega a la nueva.

  python3 tests/paquete.py dist/pruebas/index.html dist/app/index.html
En WebKit, Playwright no puede abrir una página que controla su service worker: allí se mira todo lo que no depende de él.
"""
import collections, functools, http.server, json, os, re, shutil, sys, tempfile, threading
from playwright.sync_api import TimeoutError, sync_playwright

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from browser import ENGINE, launch  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
INIT = '\n'.join(l for l in open(os.path.join(ROOT, 'tests', 'init.js'), encoding='utf-8').read().split('\n') if not l.startswith('//'))
SW = ENGINE != 'webkit'
passes, fails = [], []
REQS = []


def check(name, cond, info=''):
    (passes if cond else fails).append(name)
    print(('  ok   ' if cond else '  FALLA'), name, ('' if cond else str(info)[:900]))


class Handler(http.server.SimpleHTTPRequestHandler):
    """Como GitHub Pages: cada archivo vale 10 minutos en la caché del navegador. Apunta lo que se pide."""

    def do_GET(self):
        REQS.append(self.path.split('?')[0].replace('/fitflow/', ''))
        super().do_GET()

    def end_headers(self):
        self.send_header('Cache-Control', 'max-age=600')
        super().end_headers()

    def log_message(self, *a):
        pass


def rd(*p):
    return open(os.path.join(*p), encoding='utf-8').read()


def wr(text, *p):
    # de una vez, como al publicar de verdad: un service worker que lo pida justo entonces no se lleva medio archivo
    f = os.path.join(*p)
    with open(f + '.nuevo', 'w', encoding='utf-8') as h:
        h.write(text)
    os.replace(f + '.nuevo', f)


def publish(orig, dest, pid=None):
    """Publica en `dest` la versión de pruebas `orig`; con `pid`, como otra: su huella y cada archivo de código con otro nombre."""
    old = json.loads(rd(orig, 'version.json'))['id']
    names = {f: f[:-3] + '-' + pid + '.js' if pid else f for f in os.listdir(os.path.join(orig, 'js'))}

    def fix(t):
        for a, b in names.items():
            t = t.replace(a, b)
        return t.replace(old, pid) if pid else t
    shutil.rmtree(os.path.join(dest, 'js'), ignore_errors=True)
    os.makedirs(os.path.join(dest, 'js'))
    for a, b in names.items():
        wr(fix(rd(orig, 'js', a)), dest, 'js', b)
    for f in ('index.html', 'sw.js', 'version.json'):
        wr(fix(rd(orig, f)), dest, f)
    return old


def until(pg, expr, ms=12000):
    """Espera a que `expr` se cumpla en la página. Puede recargarse mientras tanto."""
    for _ in range(ms // 100):
        try:
            if pg.evaluate(expr):
                return True
        except Exception as e:
            if 'context was destroyed' not in str(e) and 'navigat' not in str(e):
                raise
        pg.wait_for_timeout(100)
    return False


PRINT = "(m=>m?m.content:'')(document.querySelector('meta[name=\"ff-pruebas\"]'))"
READY = "!!window.__ffok&&typeof A=='object'"
# lo que guarda una caché, por su dirección dentro de la web; [] si no existe (sin crearla)
CACHED = "caches.has('%s').then(h=>h?caches.open('%s').then(c=>c.keys()).then(k=>k.map(r=>r.url.split('/fitflow/')[1])):[])"
cached = lambda pg, name: pg.evaluate(CACHED % (name, name))
LOADED = "performance.getEntriesByType('resource').map(e=>e.name.split('/').pop().split('?')[0])"
PILLS = "[...document.querySelectorAll('#pruebas button,#pruebas span')].map(b=>b.textContent.trim())"


def context(b, errs, lang='es-ES', **k):
    c = b.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, locale=lang, color_scheme='dark', **k)
    c.add_init_script(INIT)
    c.add_init_script("try{window.__loads=(+sessionStorage.getItem('t-loads')||0)+1;sessionStorage.setItem('t-loads',window.__loads)}catch(e){}")
    pg = c.new_page()
    pg.on('pageerror', lambda e: errs.append(str(e)[:250]))
    return c, pg


def go(pg, url):
    """Abre `url`, con otra oportunidad. Con el service worker cambiando a la vez, un navegador enganchado a una prueba se queda a veces esperando para siempre: 6 de 240
    veces con la máquina cargada, y ninguna de 360 con el mismo Chrome suelto (02-01-2027). Es la herramienta, que para cada service worker al engancharse a él; no la app."""
    try:
        pg.goto(url, timeout=12000)
    except TimeoutError:
        print('   (se ha quedado esperando: se abre otra vez)')
        pg.evaluate("sessionStorage.removeItem('t-loads')")
        pg.goto(url)


def visit(pg, url):
    go(pg, url)
    return until(pg, READY)


def main(path, app):
    orig, prod = os.path.dirname(os.path.abspath(path)), os.path.dirname(os.path.abspath(app))
    site = tempfile.mkdtemp(prefix='sf_paquete_')
    web, test = os.path.join(site, 'fitflow'), os.path.join(site, 'fitflow', 'pruebas')
    shutil.copytree(prod, web)
    os.makedirs(test)
    # (las animaciones ocupan 45 MB: van enlazadas)
    for f in os.listdir(orig):
        if f == 'media':
            os.symlink(os.path.join(orig, f), os.path.join(test, f))
        elif os.path.isdir(os.path.join(orig, f)):
            shutil.copytree(os.path.join(orig, f), os.path.join(test, f))
        else:
            shutil.copy(os.path.join(orig, f), test)
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Handler, directory=site))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    base = 'http://localhost:%d/fitflow/' % srv.server_address[1]
    url = base + 'pruebas/'
    pid = json.loads(rd(orig, 'version.json'))['id']
    code = ['pruebas/js/' + f for f in os.listdir(os.path.join(orig, 'js'))]
    errs = []
    try:
        with sync_playwright() as p:
            b = launch(p)

            print('Lo que se descarga al abrirla')
            c, pg = context(b, errs, service_workers='block')
            ev = pg.evaluate
            check('arranca', visit(pg, url), ev("document.body.innerText.slice(0,200)"))
            loaded = ev(LOADED)
            late = r'(wod|csv|exinfo|analysis|pdf|legal|ondemand|fast|reports|motor3d|figboxes|en-[a-z]+|fiesta)-'
            eager = [f for f in os.listdir(os.path.join(orig, 'js')) if f in loaded]
            check('al abrir se descarga menos de la mitad del código, y nada de lo que se carga al usarlo',
                  0 < len(eager) < len(code) and sum(os.path.getsize(os.path.join(orig, 'js', f)) for f in eager) * 2 < sum(os.path.getsize(os.path.join(web, f)) for f in code)
                  and not [f for f in loaded if re.match(late, f)], str(eager))
            check('el diagnóstico de Supabase y la celebración de las medallas no están entre lo que se abre',
                  not any('supa-informe' in rd(orig, 'js', f) or 'party-stage' in rd(orig, 'js', f) for f in eager))
            head = ev("""[document.querySelectorAll('link[rel=manifest]').length,[...document.querySelectorAll('link[rel="apple-touch-icon"]')].map(l=>l.getAttribute('href')).join(),
              document.querySelectorAll('meta[name=apple-mobile-web-app-capable]').length,document.querySelectorAll('meta[name="theme-color"]').length,document.querySelector('meta[name=robots]').content,document.title]""")
            check('un solo manifiesto, un solo icono (el del tema del móvil), las etiquetas de app instalable y un color de la barra, fijos en la página',
                  head == [1, 'icon-dark-192.png', 1, 1, 'noindex, nofollow', 'STRATAFIT Training & Nutrition · pruebas'], str(head))
            files = ev("Promise.all([...document.querySelectorAll('link[href$=\".png\"],link[rel=manifest]')].map(l=>fetch(l.href).then(r=>r.ok))).then(a=>a.every(Boolean)&&a.length>3)")
            check('y sus archivos están publicados', files)
            ev("A.openSupabaseDiag()")
            check('el diagnóstico de Supabase se abre al tocar la cinta', until(pg, "!!document.querySelector('#sh #supa')"), ev("document.querySelector('#sh').innerText.slice(0,120)"))
            ev("A.closeSheet()")
            ev("A.openWod()")
            check('y el temporizador WOD, al abrirlo', until(pg, "/Temporizador WOD/.test(document.querySelector('#sh').innerText)"))
            ev("A.closeSheet()")
            kept = ev("""(async()=>{S.logs.push({d:'2026-10-01',n:'Espalda',v:1000,s:4,m:20,q:7});S.defaultRest=111;saveState();await savesDone();
              return JSON.parse(localStorage.getItem('ff')||'{}').rest})()""")
            check('antes de recargar se espera también a lo que acaba de pedir guardar la misma acción', kept == 111, str(kept))
            check('sin errores ni bloqueos de la CSP', not errs and not ev("window.__csp||[]"), str(errs[:3]) + str(ev("window.__csp||[]")))
            c.close()

            print('En inglés')
            c, pg = context(b, errs, 'en-US', service_workers='block')
            check('arranca', visit(pg, url))
            en = [f for f in pg.evaluate(LOADED) if f.startswith('en-')]
            check('se descarga el diccionario de la app y el de la versión de pruebas, antes de pintar',
                  sorted(f.rsplit('-', 1)[0] for f in en) == ['en-foods', 'en-library', 'en-more', 'en-programs', 'en-pruebas', 'en-ui'] and 'Test version' in pg.evaluate(PILLS), str(en) + str(pg.evaluate(PILLS)))
            check('sin errores', not errs, str(errs[:3]))
            c.close()

            if not SW:
                print('  ——   lo demás depende del service worker, que Playwright no puede probar en WebKit')
                return
            notes = collections.Counter()

            print('Con su service worker')
            c, pg = context(b, errs)
            ev = pg.evaluate
            del REQS[:]
            visit(pg, url)
            first = list(REQS)
            check('se instala con la página ya cargada, solo para /pruebas/', until(pg, "navigator.serviceWorker.ready.then(r=>!!r.active&&r.scope.endsWith('/fitflow/pruebas/'))"), ev("location.href"))
            need = ['pruebas/', 'pruebas/index.html', 'pruebas/manifest.webmanifest', 'pruebas/manifest.en.webmanifest', 'pruebas/icon-180.png', 'pruebas/icon-dark-192.png'] + code
            check('y guarda la página, todo el código y los iconos', until(pg, "caches.open('ff-pruebas-1').then(c=>c.keys()).then(k=>k.length>=%d)" % len(need)) and not set(need) - set(cached(pg, 'ff-pruebas-1')),
                  str(sorted(set(need) - set(cached(pg, 'ff-pruebas-1')))[:5]))
            notes.update(r for r in REQS[len(first):] if r.startswith('pruebas/js/'))
            check('el código que acababa de descargar la página no se descarga otra vez', not [r for r in notes if r in first], str([r for r in notes if r in first][:4]))
            visit(pg, url)
            check('a la siguiente, la página es suya', ev("!!navigator.serviceWorker.controller&&navigator.serviceWorker.controller.scriptURL.endsWith('/pruebas/sw.js')"))
            pg.wait_for_timeout(900)
            # las fotos: la primera vez que se ven con el service worker se guardan; después salen de la caché sin preguntar al servidor
            ev("A.openLibrary()")
            pg.wait_for_timeout(1200)
            shown = ev("[...document.querySelectorAll('#sh .cat-card img')].map(i=>i.getAttribute('src')).filter(s=>s.startsWith('img/'))")
            del REQS[:]
            visit(pg, url)
            ev("A.openLibrary()")
            pg.wait_for_timeout(1500)
            again = [r for r in REQS if r.startswith(('pruebas/js/', 'pruebas/img/', 'pruebas/assets/'))]
            check('se abre sin volver a pedir el código ni las fotos ya comprobadas con esta versión; solo la página y version.json', shown and not again and 'pruebas/version.json' in REQS, str(again[:6]) + str(len(shown)))
            # los vídeos de las animaciones, siempre de la red; sus portadas, guardadas
            media = sorted(os.listdir(os.path.join(orig, 'media', 'ejercicios', 'm')))
            mp4, webp = next(f for f in media if f.endswith('.mp4')), next(f for f in media if '-portada.' in f)
            ev("u=>Promise.all(u.map(x=>fetch(x).then(r=>r.blob()))).then(()=>1)", ['media/ejercicios/m/' + mp4, 'media/ejercicios/m/' + webp])
            pg.wait_for_timeout(300)
            kept = cached(pg, 'ff-pruebas-1')
            check('los vídeos de las animaciones no se guardan (40 MB); sus portadas, sí', not [u for u in kept if u.endswith('.mp4')] and 'pruebas/media/ejercicios/m/' + webp in kept)
            c.set_offline(True)
            visit(pg, url)
            check('abre sin conexión', until(pg, READY) and ev("document.querySelector('#app').innerText.length>50"))
            ev("A.openLibrary()")
            pg.wait_for_timeout(900)
            check('con las fotos que ya se habían visto', ev("[...document.querySelectorAll('#sh .cat-card img')].slice(0,3).every(i=>i.complete&&i.naturalWidth>0)"))
            ev("A.openWod()")
            ok = until(pg, "/Temporizador WOD/.test(document.querySelector('#sh').innerText)")
            ev("A.closeSheet()")
            ev("A.openSupabaseDiag()")
            check('y lo que se carga al usarlo, también sin haberlo usado antes', ok and until(pg, "!!document.querySelector('#sh #supa')"))
            check('sin poder saber si hay otra versión, la cinta no dice nada', ev(PILLS) == ['Versión de prueba'], str(ev(PILLS)))
            c.set_offline(False)
            check('sin errores', not errs, str(errs[:3]))

            print('Se publica otra versión')
            del errs[:]
            publish(orig, test, 'a' * 10)
            ev("sessionStorage.removeItem('t-loads')")
            go(pg, url)
            check('abre con la que tenía guardada y, sin tocar nada, se cambia sola por la nueva', until(pg, PRINT + "=='" + 'a' * 10 + "'&&" + READY) and ev('window.__loads') == 2, str([ev(PRINT), ev('window.__loads')]))
            pg.wait_for_timeout(2500)
            check('una sola vez, y la cinta ya no avisa', ev('window.__loads') == 2 and ev(PILLS) == ['Versión de prueba'], str([ev('window.__loads'), ev(PILLS)]))
            check('lo guardado de la cuenta sigue ahí', ev("!!localStorage.getItem('ffacct')&&S.logs!==undefined"))
            publish(orig, test, 'b' * 10)
            go(pg, url)
            until(pg, READY)
            pg.evaluate("window.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))")
            ok = until(pg, PILLS + ".length==2")
            pg.wait_for_timeout(1500)
            check('si ya se está usando, no se recarga: avisa la cinta', ok and ev(PRINT) == 'a' * 10 and ev(PILLS) == ['Versión de prueba', 'Versión nueva · recargar'], str([ev(PRINT), ev(PILLS)]))
            until(pg, "caches.open('ff-pruebas-1').then(c=>c.match('codigo-actual.json')).then(r=>r?r.text():'').then(t=>t.includes('-bbbbbbbbbb.js'))")
            ev("A.openWod()")
            check('y esa página aún carga lo que no había usado, aunque su código ya no esté en el servidor', until(pg, "/Temporizador WOD/.test(document.querySelector('#sh').innerText)"))
            ev("A.closeSheet()")
            pg.evaluate("document.querySelector('#pruebas .pruebas-nueva').click()")
            check('al tocarla, la nueva', until(pg, PRINT + "=='" + 'b' * 10 + "'&&" + READY), ev(PRINT))
            # con un acceso directo del icono, lo que pide ya se ha hecho: no se recarga sola
            publish(orig, test, 'c' * 10)
            pg.goto(url + '?a=peso')
            check('abierta desde un acceso directo del icono, abre su pantalla y avisa la cinta, sin recargar', until(pg, READY) and until(pg, PILLS + ".length==2") and ev("weightView===1") and ev(PRINT) == 'b' * 10, str([ev(PRINT), ev(PILLS)]))
            # version.json dice otra versión, pero la web aún reparte la misma página: una recarga y no más
            publish(orig, test, 'd' * 10)
            wr(json.dumps({'id': 'e' * 10}), test, 'version.json')
            pg.goto('about:blank')
            ev("1")
            c2, p2 = context(b, errs)
            visit(p2, url)
            p2.wait_for_timeout(3500)
            check('si la web aún reparte la de antes, se recarga una vez y se queda la cinta', until(p2, PILLS + ".length==2") and p2.evaluate('window.__loads') == 2, str([p2.evaluate('window.__loads'), p2.evaluate(PILLS)]))
            c2.close()
            check('sin errores', not errs, str(errs[:3]))
            c.close()

            print('Con la app publicada en el mismo navegador')
            publish(orig, test)
            c, pg = context(b, errs)
            ev = pg.evaluate
            visit(pg, base)
            ev("navigator.serviceWorker.ready.then(()=>1)")
            until(pg, "caches.open('ff-app-2').then(c=>c.match('./')).then(r=>!!r)")
            # la página de antes de la versión de pruebas: una sola, que registra su service worker al abrirse; la guarda el de la publicada
            wr('<!DOCTYPE html><meta charset="utf-8"><title>antes</title><h1>la de antes</h1><script>window.__antes=1;navigator.serviceWorker.register("sw.js").catch(()=>{})</script>', test, 'index.html')
            os.rename(os.path.join(test, 'sw.js'), os.path.join(test, 'sw-aun-no.js'))
            go(pg, url)
            pg.wait_for_timeout(600)
            go(pg, url)
            pg.wait_for_timeout(600)
            before = [u for u in cached(pg, 'ff-app-2') if u.startswith('pruebas/')]
            check('(la página de antes la guardaba y la atendía el service worker de la app publicada)', 'pruebas/' in before and ev("navigator.serviceWorker.controller.scriptURL.endsWith('/fitflow/sw.js')"), str(before))
            os.remove(os.path.join(test, 'sw-aun-no.js'))
            publish(orig, test)
            go(pg, url)
            pg.wait_for_timeout(300)
            old = ev("!!window.__antes")
            until(pg, "navigator.serviceWorker.ready.then(r=>r.scope.endsWith('/pruebas/'))")
            go(pg, url)
            check('al publicar la nueva, se abre una vez más la de antes y, a la siguiente, la nueva, ya con su service worker', old and until(pg, READY) and ev(PRINT) == pid
                  and ev("navigator.serviceWorker.controller.scriptURL.endsWith('/pruebas/sw.js')"), str([old, ev(PRINT)]))
            left = cached(pg, 'ff-app-2')
            check('la caché de la app publicada sigue entera, ya sin lo que guardó de /pruebas/', 'index.html' in left and any(u.startswith('js/') for u in left) and not [u for u in left if u.startswith('pruebas/')], str(left[:6]))
            c.set_offline(True)
            check('sin conexión, la publicada abre la suya', visit(pg, base) and ev("FFDEP===1&&!document.getElementById('pruebas')"))
            check('y la de pruebas, la suya', visit(pg, url) and ev(PRINT) == pid)
            c.set_offline(False)
            check('sin errores', not errs, str(errs[:3]))
            c.close()
            b.close()
    finally:
        srv.shutdown()
        shutil.rmtree(site, ignore_errors=True)
        print('\n%d correctas, %d fallan' % (len(passes), len(fails)))
        if fails:
            print('FALLAN:', *fails, sep='\n  ')
            sys.exit(1)


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'dist', 'pruebas', 'index.html'), sys.argv[2] if len(sys.argv) > 2 else os.path.join(ROOT, 'dist', 'app', 'index.html'))
