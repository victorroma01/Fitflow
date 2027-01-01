"""En qué se va el tiempo al abrir y al usar la app (01-01-2027), con los datos de tests/perf.py (más de 1 MB) y la CPU cuatro veces más lenta, como
un móvil modesto. No es una prueba que pase o falle: sirve para comparar dos compilaciones en el mismo ordenador, por turnos
(docs/tecnica/rendimiento.md).

  python3 tests/perf_uso.py dist/pruebas/index.html [dist/app/index.html …] [--solo=abrir|acciones|quieta]     (PERF_ROUNDS=3 vueltas, PERF_CPU=4)

- **Abrirla**: hasta que se ve, la primera vez y las siguientes, con 4G (9 Mbps y 85 ms) y sin contar la red, y lo que se descarga. Sin service worker:
  con él, las siguientes son las de «sin contar la red». La sirve como GitHub Pages: comprimida y con su huella (ETag).
- **Cada acción** (las pestañas, Overview, un entreno, la Librería…): cuánto trabaja el código, cuánto el navegador en calcular los estilos, en colocar y en
  pintar, y la tarea más larga, que es lo que la app tardaría en contestar a otro toque.
- **Quieta**: cuántas veces pinta y cuántos fotogramas pide en cuatro segundos sin tocarla, pantalla a pantalla. Lo suyo es cero.
Con una CPU compartida, los números bailan: se miden sin nada más en marcha, y solo vale comparar los de una misma vez.
Requiere:  pip install playwright  &&  playwright install chromium   (solo Chromium: usa sus trazas)
"""
import collections, gzip, hashlib, http.server, mimetypes, os, statistics, sys, threading
from playwright.sync_api import sync_playwright
import perf
from browser import launch

ROUNDS = int(os.environ.get('PERF_ROUNDS', 3))
CPU = float(os.environ.get('PERF_CPU', 4))
NETS = {'con 4G': {'offline': False, 'latency': 85, 'downloadThroughput': 9e6 / 8, 'uploadThroughput': 4e6 / 8}, 'sin contar la red': None}
# cuándo se ve la app (window.__ffok) y cuándo está lista (window.__ffready)
MARKS = ''.join("Object.defineProperty(window,'%s',{set(v){window.%s=window.%s||performance.now()},get(){return window.%s?1:undefined},configurable:true});" % (k, m, m, m)
                for k, m in (('__ffok', '__seen'), ('__ffready', '__ready')))
ACTIONS = [
    ('Nutrición', 'A.selectTab(1)'), ('Dashboard', 'A.selectTab(2)'), ('Perfil', 'A.selectTab(3)'), ('Workout', 'A.selectTab(0)'),
    ('Otro día', "document.querySelectorAll('#app .days button')[2].click()"), ('Volver al día', "document.querySelectorAll('#app .days button')[0].click()"),
    ('Abrir Overview', 'A.openOverview()'), ('La ficha de un ejercicio', "A.exerciseHowTo(0,{dataset:{n:'Press banca'}})"), ('Cerrarla', 'A.closeSheet()'),
    ('Volver de Overview', 'A.overviewBack()'), ('Empezar un entreno', 'A.startWorkout()'), ('Marcar una serie', "document.querySelector('#app .check').click()"),
    ('Acabarlo', 'A.discardWorkout()'), ('El menú ☰', 'A.openMenu()'), ('Cerrarlo', 'A.closeMenu()'), ('Programas', 'A.openPrograms()'), ('Cerrarlos', 'A.closeSheet()'),
    ('La Librería', 'A.openLibrary()'), ('Un grupo', "document.querySelector('#sh [data-a=libraryGroup]').click()"), ('Un ejercicio', 'A.exerciseDetail(3)'),
    ('Volver al grupo', 'A.libraryBack()'), ('Cerrar la Librería', 'A.closeSheet()'), ('Registros', 'A.openLogs()'), ('Cerrar Registros', 'A.closeSheet()'),
    ('Ajustes', 'A.openSettings()'), ('Cerrar Ajustes', 'A.closeSheet()')]
# qué hace el hilo de la página, por el nombre de la traza
KINDS = {**dict.fromkeys(['FunctionCall', 'EvaluateScript', 'RunMicrotasks', 'TimerFire', 'FireAnimationFrame', 'EventDispatch', 'ParseHTML'], 'código'),
         'UpdateLayoutTree': 'estilos', 'Layout': 'colocar', **dict.fromkeys(['PrePaint', 'Layerize', 'UpdateLayer', 'Commit', 'Paint', 'PaintImage'], 'pintar')}
COLS = ['código', 'estilos', 'colocar', 'pintar', 'más larga']
SCREENS = [
    ('Workout', 'A.selectTab(0)'), ('Nutrición', 'A.selectTab(1)'), ('Dashboard', 'A.selectTab(2)'), ('Perfil', 'A.selectTab(3)'), ('Overview', 'A.selectTab(0);A.openOverview()'),
    ('Una ficha', "A.exerciseHowTo(0,{dataset:{n:'Press banca'}})"), ('La Librería', 'A.closeSheet();A.overviewBack();A.openLibrary()'), ('Un entreno', 'A.closeSheet();A.startWorkout()'),
    ('Descansando', "document.querySelector('#app .check').click()"), ('Programas', 'A.discardWorkout();A.openPrograms()'), ('Logros', 'A.closeSheet();A.selectTab(2);A.openAchievements()')]


def serve(root):
    """La carpeta `root`, como la da GitHub Pages: comprimida y con ETag; el navegador pregunta siempre (como pasados sus 10 minutos)."""
    mimetypes.add_type('application/manifest+json', '.webmanifest')
    files = {}

    class Pages(http.server.BaseHTTPRequestHandler):
        protocol_version = 'HTTP/1.1'

        def log_message(self, *a):
            pass

        def do_GET(self):
            p = self.path.split('?')[0]
            f = os.path.join(root, (p + 'index.html' if p.endswith('/') else p).lstrip('/'))
            if not os.path.isfile(f):
                self.send_response(404)
                self.send_header('Content-Length', '0')
                return self.end_headers()
            if f not in files:
                data, kind = open(f, 'rb').read(), mimetypes.guess_type(f)[0] or 'application/octet-stream'
                text = kind.startswith(('text/', 'application/j', 'application/manifest'))
                files[f] = (gzip.compress(data, 6) if text else data, kind + ('; charset=utf-8' if text else ''), text, '"%s"' % hashlib.sha256(data).hexdigest()[:20])
            data, kind, text, tag = files[f]
            same = self.headers.get('If-None-Match') == tag
            self.send_response(304 if same else 200)
            for k, v in [('ETag', tag), ('Cache-Control', 'max-age=0')] + ([] if same else [('Content-Type', kind), ('Content-Length', str(len(data)))] + ([('Content-Encoding', 'gzip')] if text else [])):
                self.send_header(k, v)
            self.end_headers()
            if not same:
                srv.bytes += len(data)
                self.wfile.write(data)

    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), Pages)
    srv.bytes = 0
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, 'http://127.0.0.1:%d/' % srv.server_address[1]


def app(p, path):
    """La app de `path` abierta, con los muchos datos ya guardados, y su sesión de CDP."""
    srv, url = serve(os.path.dirname(os.path.abspath(path)))
    b = launch(p)
    c = b.new_context(viewport={'width': 390, 'height': 844}, service_workers='block')
    c.add_init_script(perf.rd('init.js'))
    c.add_init_script(MARKS)
    pg = c.new_page()
    pg.goto(url)
    pg.wait_for_function('window.__ready')
    pg.wait_for_timeout(300)
    pg.evaluate(perf.rd('seed.js'))
    pg.evaluate(perf.BIG)
    pg.wait_for_timeout(1200)
    return srv, url, b, pg, c.new_cdp_session(pg)


def trace(pg, cdp, act, categories=('devtools.timeline', 'blink.user_timing', 'disabled-by-default-devtools.timeline')):
    """Las trazas del navegador mientras pasa `act`."""
    events, done = [], []
    more, end = lambda e: events.extend(e['value']), lambda e: done.append(1)
    cdp.on('Tracing.dataCollected', more)
    cdp.on('Tracing.tracingComplete', end)
    cdp.send('Tracing.start', {'transferMode': 'ReportEvents', 'traceConfig': {'includedCategories': list(categories)}})
    act()
    cdp.send('Tracing.end')
    while not done:
        pg.wait_for_timeout(40)
    cdp.remove_listener('Tracing.dataCollected', more)
    cdp.remove_listener('Tracing.tracingComplete', end)
    return events


def opening(p, path, net, again):
    """Hasta que se ve la app (ms, mediana de tres veces) y lo que descarga la última (KB)."""
    srv, url, b, pg, cdp = app(p, path)
    cdp.send('Network.enable')
    if NETS[net]:
        cdp.send('Network.emulateNetworkConditions', NETS[net])
    cdp.send('Emulation.setCPUThrottlingRate', {'rate': CPU})
    seen = []
    for _ in range(3):
        if not again:
            cdp.send('Network.clearBrowserCache')
        srv.bytes = 0
        pg.goto('about:blank')
        pg.goto(url)
        pg.wait_for_function('window.__ready', timeout=60000)
        seen.append(pg.evaluate('window.__seen'))
        pg.wait_for_timeout(400)
    kb = srv.bytes / 1024
    b.close()
    srv.shutdown()
    return statistics.median(seen), kb


def actions(p, path):
    """De cada acción, los ms de cada clase de trabajo (sin lo que cuenta otra de dentro) y su tarea más larga: la mediana de las vueltas."""
    srv, url, b, pg, cdp = app(p, path)
    pg.goto(url)
    pg.wait_for_function('window.__ready')
    pg.wait_for_timeout(2500)
    cdp.send('Emulation.setCPUThrottlingRate', {'rate': CPU})

    def walk():
        for n, js in ACTIONS:
            pg.evaluate('() => { performance.mark("PERF %s"); %s }' % (n, js))
            pg.wait_for_timeout(1000)
        pg.evaluate('performance.mark("PERF fin"), 0')

    out = collections.defaultdict(list)
    for k in range(ROUNDS + 1):
        events = trace(pg, cdp, walk)
        if not k:  # (la primera vuelta carga lo que se carga al usarlo)
            continue
        page = collections.Counter((e['pid'], e['tid']) for e in events if e['name'] == 'UpdateLayoutTree').most_common(1)[0][0]
        mine = sorted((e for e in events if (e['pid'], e['tid']) == page and e.get('ph') == 'X' and e.get('dur')), key=lambda e: (e['ts'], -e['dur']))
        own, inside = [e['dur'] for e in mine], []
        for i, e in enumerate(mine):
            while inside and e['ts'] >= mine[inside[-1]]['ts'] + mine[inside[-1]]['dur']:
                inside.pop()
            if inside:
                own[inside[-1]] -= e['dur']
            inside.append(i)
        marks = sorted((e['ts'], e['name'][5:]) for e in events if e['name'].startswith('PERF '))
        for (t0, n), (t1, _) in zip(marks, marks[1:]):
            r = dict.fromkeys(COLS, 0)
            for e, d in zip(mine, own):
                if t0 <= e['ts'] < t1 and e['name'] in KINDS:
                    r[KINDS[e['name']]] += d / 1000
                if e['name'].endswith('RunTask') and e['ts'] < t1 and e['ts'] + e['dur'] >= t0:
                    r['más larga'] = max(r['más larga'], e['dur'] / 1000)
            out[n].append(r)
    b.close()
    srv.shutdown()
    return {n: {c: statistics.median(r[c] for r in rows) for c in COLS} for n, rows in out.items()}


def still(p, path):
    """En cada pantalla, sin tocarla: cuántas veces pinta y cuántos fotogramas pide en 4 s."""
    srv, url, b, pg, cdp = app(p, path)
    pg.goto(url)
    pg.wait_for_function('window.__ready')
    pg.wait_for_timeout(3500)
    out = {}
    for n, js in SCREENS:
        pg.evaluate('() => {' + js + '}')
        pg.wait_for_timeout(3200)
        names = collections.Counter(e['name'] for e in trace(pg, cdp, lambda: pg.wait_for_timeout(4000), ('devtools.timeline',)) if e.get('ph') in ('X', 'I', 'B'))
        out[n] = (names['Paint'], names['FireAnimationFrame'])
    b.close()
    srv.shutdown()
    return out


def main(args):
    only = next((a[7:] for a in args if a.startswith('--solo=')), '')
    files = [a for a in args if not a.startswith('--')] or [os.path.join(perf.HERE, '..', 'dist', 'pruebas', 'index.html')]
    head = lambda w: ' | '.join('%*s' % (w, f[-w:]) for f in files)
    with sync_playwright() as p:
        if only in ('', 'abrir'):
            res = collections.defaultdict(list)
            for _ in range(ROUNDS):
                for f in files:
                    for net in NETS:
                        for again in (False, True):
                            res[f, net, again].append(opening(p, f, net, again))
            print('%-38s %s' % ('Abrirla: hasta que se ve, y lo que baja', head(24)))
            for net in NETS:
                for again in (False, True):
                    print('%-38s %s' % (('las siguientes, ' if again else 'la primera vez, ') + net, ' | '.join('%9.0f ms %9.0f KB' % tuple(statistics.median(x[i] for x in res[f, net, again]) for i in (0, 1)) for f in files)))
        if only in ('', 'acciones'):
            done = [actions(p, f) for f in files]
            width = 10 * len(COLS)
            print('\n%-26s%s\n%-26s%s' % ('Cada acción (ms)', head(width), '', ' | '.join(''.join('%10s' % c for c in COLS) for _ in files)))
            for n, _ in ACTIONS:
                print('%-26s%s' % (n, ' | '.join(''.join('%10.1f' % d[n][c] for c in COLS) for d in done)))
            total = lambda d, c: (max if c == 'más larga' else sum)(d[n][c] for n, _ in ACTIONS)
            print('%-26s%s' % ('Todas', ' | '.join(''.join('%10.0f' % total(d, c) for c in COLS) for d in done)))
        if only in ('', 'quieta'):
            done = [still(p, f) for f in files]
            print('\n%-26s%s' % ('Quieta, en 4 s', head(28)))
            for n, _ in SCREENS:
                print('%-26s%s' % (n, ' | '.join('%5d pinta %6d fotogramas' % d[n] for d in done)))
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
