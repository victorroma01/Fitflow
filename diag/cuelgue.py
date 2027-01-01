"""Temporal: ¿por qué se queda colgada a veces una prueba en WebKit de Linux (22-12 animaciones.py, 01-01 nombres.py)? Abre y cierra fichas de ejercicio con
su vídeo miles de veces, a ritmo irregular, y, si una orden tarda más de 45 s, dice cuál era y en qué está cada hilo del navegador (gdb)."""
import os, random, subprocess, sys, threading, time
ROOT = sys.argv[1]; MIN = float(sys.argv[2]); SEED = int(sys.argv[3])
sys.path.insert(0, os.path.join(ROOT, 'tests'))
import collections
import browser
LOGJS = """(() => { let id = 0; const P = HTMLMediaElement.prototype, D = Object.getOwnPropertyDescriptor(P, 'src'), seen = new WeakMap();
 const EV = ['loadstart','durationchange','loadedmetadata','loadeddata','canplay','canplaythrough','playing','error','emptied','suspend','stalled','abort','waiting'];
 const say = (v, w) => { if (!seen.has(v)) { seen.set(v, ++id); for (const e of EV) v.addEventListener(e, () => say(v, e)); } console.debug('V' + seen.get(v) + ' ' + w + ' ns=' + v.networkState + ' rs=' + v.readyState + (v.paused ? ' parado' : '') + (v.isConnected ? '' : ' fuera') + ' t=' + Math.round(performance.now())); };
 for (const m of ['load', 'play', 'pause']) { const f = P[m]; P[m] = function () { say(this, '>' + m); const r = f.apply(this, arguments); say(this, '<' + m); return r; }; }
 Object.defineProperty(P, 'src', { configurable: true, enumerable: true, get: D.get, set(v) { say(this, '>src'); D.set.call(this, v); say(this, '<src'); } });
 const rm = Element.prototype.remove; Element.prototype.remove = function () { const m = this instanceof HTMLMediaElement; if (m) say(this, '>remove'); rm.call(this); if (m) say(this, '<remove'); };
 const rr = document.createElement.bind(document); })()"""
if os.environ.get('SUELTA') == '0':
    browser.WEBKIT_VIDEO_JS = ''
browser.WEBKIT_VIDEO_JS = LOGJS + ';' + browser.WEBKIT_VIDEO_JS
LAST = collections.deque(maxlen=70)
import nutricion_v5 as nv
from browser import launch
from playwright.sync_api import sync_playwright
last = [time.time(), 'al empezar']; n = [0]
out = lambda *a: print('%6.0f' % (time.time() - t0), *a, flush=True)
t0 = time.time()

def look():
    while True:
        time.sleep(1)
        if time.time() - last[0] > 45:
            out('CUELGUE tras', n[0], 'acciones, en:', last[1])
            print('\n'.join('  js ' + x for x in LAST), flush=True)
            sh = lambda c: print(subprocess.run(c, shell=True, capture_output=True, text=True, errors='replace').stdout[-60000:], flush=True)
            sh("ps -eo pid,ppid,pcpu,stat,etimes,wchan:24,comm --sort=-pcpu | head -25")
            for p in subprocess.run('pgrep -f "WebProcess|MiniBrowser|NetworkProcess|GPUProcess"', shell=True, capture_output=True, text=True).stdout.split():
                print('=== PROCESO', p, open('/proc/%s/comm' % p).read().strip() if os.path.exists('/proc/%s/comm' % p) else '', flush=True)
                sh("top -H -b -n 1 -p %s | head -20" % p)
                sh("sudo gdb -p %s -batch -ex 'set pagination off' -ex 'set print thread-events off' -ex 'thread apply all bt 120' 2>/dev/null | grep -v '^\\[New\\|^$' | cut -c1-220" % p)
            os._exit(3)
threading.Thread(target=look, daemon=True).start()

def do(label, f):
    last[:] = [time.time(), label]
    r = f()
    last[:] = [time.time(), 'después de ' + label]
    n[0] += 1
    return r

rnd = random.Random(SEED); errs = []; opened = 0
with sync_playwright() as p:
    b = launch(p)
    while time.time() - t0 < MIN * 60:
        pg = do('abrir la página', lambda: nv.page(b, os.path.join(ROOT, 'dist', 'pruebas', 'index.html'), nv.Library(), errs, lang=rnd.choice(['es', 'en'])))
        opened += 1
        pg.on('console', lambda m: LAST.append(m.text) if m.text.startswith('V') else None)
        names = do('la lista', lambda: pg.evaluate("exAll().map(e=>e.n)"))
        for _ in range(60):
            x = rnd.choice(names)
            do('cerrar la hoja', lambda: pg.evaluate("A.closeSheet()"))
            pg.wait_for_timeout(rnd.choice([0, 30, 200, 250]))
            if rnd.random() < .5:
                do('la ficha de ' + x, lambda: pg.evaluate("n=>A.exerciseDetail(exAll().findIndex(e=>e.n==n))", x))
            else:
                do('cómo se hace ' + x, lambda: pg.evaluate("n=>A.exerciseHowTo(0,{dataset:{n}})", x))
            pg.wait_for_timeout(rnd.choice([0, 50, 120, 300, 350, 420, 500, 700, 900]))
            do('mirar la ficha', lambda: pg.evaluate("document.querySelector('#sh').textContent.length"))
        do('cerrar la página', lambda: pg.context.close())
        if opened % 10 == 0:
            out(opened, 'páginas,', n[0], 'acciones')
    do('cerrar el navegador', lambda: b.close())
out('FIN sin cuelgue:', opened, 'páginas,', n[0], 'acciones;', len(errs), 'errores', errs[:3])
