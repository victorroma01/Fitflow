"""Temporal: ¿por qué se queda colgada a veces una prueba en WebKit de Linux (22-12 animaciones.py, 01-01 nombres.py)? Abre y cierra fichas de ejercicio con
su vídeo miles de veces, a ritmo irregular, y, si una orden tarda más de 45 s, dice cuál era y en qué está cada hilo del navegador (gdb)."""
import os, random, subprocess, sys, threading, time
ROOT = sys.argv[1]; MIN = float(sys.argv[2]); SEED = int(sys.argv[3])
sys.path.insert(0, os.path.join(ROOT, 'tests'))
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
            sh = lambda c: print(subprocess.run(c, shell=True, capture_output=True, text=True, errors='replace').stdout[-60000:], flush=True)
            sh("ps -eo pid,ppid,pcpu,stat,etimes,wchan:24,comm --sort=-pcpu | head -25")
            for p in subprocess.run('pgrep -f "WebProcess|MiniBrowser|NetworkProcess|GPUProcess"', shell=True, capture_output=True, text=True).stdout.split():
                print('=== PROCESO', p, open('/proc/%s/comm' % p).read().strip() if os.path.exists('/proc/%s/comm' % p) else '', flush=True)
                sh("top -H -b -n 1 -p %s | head -20" % p)
                sh("sudo gdb -p %s -batch -ex 'set pagination off' -ex 'set print thread-events off' -ex 'thread apply all bt 30' 2>/dev/null | grep -v '^\\[New\\|^$' | cut -c1-220" % p)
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
