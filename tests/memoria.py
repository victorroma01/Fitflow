"""Memoria: tras muchas vueltas por la app, ¿se queda algo? Da vueltas por casi todo (las pestañas, las páginas, un entreno entero con
su vídeo y su medalla, las comidas y las medidas), deja los datos como estaban en cada una y mide, después de recoger la basura, lo que
sigue vivo: los elementos de la página, los que escuchan toques y la memoria del programa. Si algo creciera con cada vuelta, en un móvil
que tiene la app abierta días acabaría yendo a tirones o cerrándose sola.
Las tres primeras vueltas no cuentan: cargan lo que se descarga al usarlo y guardan lo que se guarda una vez.
Solo en Chromium, que es el que deja medirlo.

  python3 tests/memoria.py dist/pruebas/index.html [vueltas]      (12, si no se dice)
"""
import os
import sys

from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import nutricion_v5 as nv  # noqa: E402  (rd: los datos de prueba)
from browser import ENGINE, launch, app_url, context_opts, no_library  # noqa: E402

WARM = 3
# lo que puede cambiar de una vuelta a otra sin que se quede nada: elementos, escuchas y memoria (MB)
LIMITS = {'Nodes': 60, 'JSEventListeners': 6, 'JSHeapUsedSize': 1.0}
# qué se hace y cuánto se espera (ms). Lo que no existe en una compilación se salta
STEPS = [
    ("A.selectTab(0)", 60), ("A.selectTab(1)", 60), ("A.selectTab(2)", 60), ("A.selectTab(3)", 60),
    ("A.openMenu()", 120), ("A.closeMenu()", 260),
    ("A.openLibrary()", 120), ("A.closeSheet()", 120), ("A.openLogs()", 120), ("A.closeSheet()", 120),
    ("A.openSettings()", 120), ("A.closeSheet()", 120), ("A.openAnalysis()", 200), ("A.closeSheet()", 120),
    ("A.openFast()", 160), ("A.closeSheet()", 120), ("A.openWod()", 160), ("A.closeSheet()", 120),
    ("A.selectTab(0);A.startWorkout()", 300), ("A.exerciseDetail(0)", 350), ("A.closeSheet()", 150),
    ("document.querySelector('[data-a=exerciseHowTo]')?.click()", 350), ("A.closeSheet()", 150),
    ("document.querySelector('[data-a=toggleSetDone]')?.click()", 150), ("A.openSwap(0)", 200), ("A.closeSheet()", 150),
    ("W.sets.forEach(a=>a.forEach(s=>{s.ok=1;s.w=40;s.r=10}));A.finishAsk()", 200),
    ("document.querySelector('#dg [data-v=finishSave]').click();window.__done=(window.__done||0)+1", 700), ("A.closeSheet()", 1400),
    # la medalla, a pantalla completa, y «Continuar» (en Navidad salen dos: la del día y la de los 50)
    ("window.__parties=(window.__parties||0)+(document.querySelector('.party')?1:0);document.querySelector('.party [data-a=dialogAnswer]')?.click()", 700),
    ("document.querySelector('.party [data-a=dialogAnswer]')?.click()", 350),
    ("A.selectTab(1);A.openAddFood(0)", 250), ("A.closeSheet()", 150), ("A.openFoodSearch(0)", 250), ("A.closeSheet()", 150),
    ("A.selectTab(3);A.openMeasures()", 250), ("A.closeSheet()", 150),
    ("A.openAchievements()", 350), ("document.querySelector('#sh [data-a=openMedal]')?.click()", 450), ("A.closeSheet()", 200), ("A.closeSheet()", 150),
    # los datos, como al empezar: así no crecen, y en la vuelta siguiente se gana otra vez la medalla
    ("(o=>{for(const k of Object.keys(S))if(!(k in o))delete S[k];Object.assign(S,o)})(JSON.parse(window.__snap));saveState();R()", 120),
]
passes, fails = [], []


def check(name, cond, info=''):
    (passes if cond else fails).append(name)
    print(('  ok   ' if cond else '  FALLA'), name, ('' if cond else str(info)[:500]))


def main(path, rounds):
    if ENGINE != 'chromium':
        print('Solo se mide en Chromium')
        return
    errs = []
    with open(path, encoding='utf-8') as f:
        test = 'name="ff-pruebas"' in f.read(4000)
    with sync_playwright() as p:
        b = launch(p)
        c = b.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True, locale='es-ES', **context_opts(path))
        # con la celebración de las medallas (extras/logros), que pinta con la tarjeta gráfica: init.js la quita si no se pide antes
        c.add_init_script('window.__party=1')
        c.add_init_script(nv.rd('init.js'))
        no_library(c)
        pg = c.new_page()
        pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
        pg.goto(app_url(path))
        pg.wait_for_function('window.__ffok')
        pg.evaluate(nv.rd('seed.js'))
        # 49 entrenos: el de cada vuelta es el 50, que tiene su medalla
        pg.evaluate("for(let i=0;S.logs.length<49;i++)S.logs.unshift({...S.logs[0],d:'2025-01-'+String(20-i).padStart(2,'0')});saveState()")
        pg.wait_for_timeout(600)
        pg.reload()
        # (al poco de abrirse, la app da las medallas que ya tocaban)
        pg.wait_for_timeout(3500)
        pg.evaluate('window.__snap=JSON.stringify(S)')
        cdp = c.new_cdp_session(pg)
        cdp.send('Performance.enable')

        def alive():
            """Lo que sigue vivo en la pestaña de Workout, con todo cerrado y sin basura."""
            pg.evaluate("A.closeSheet();A.selectTab(0)")
            pg.wait_for_timeout(1200)
            for _ in range(3):
                cdp.send('HeapProfiler.collectGarbage')
                pg.wait_for_timeout(80)
            m = {x['name']: x['value'] for x in cdp.send('Performance.getMetrics')['metrics']}
            m['JSHeapUsedSize'] /= 1048576
            return {k: round(m[k], 2) for k in LIMITS}

        for r in range(WARM + rounds):
            if r == WARM:
                first = alive()
            for js, ms in STEPS:
                pg.evaluate("(async()=>{try{%s}catch(e){(window.__bad=window.__bad||{})[%r]=String(e).slice(0,120)}})()" % (js, js[:60]))
                pg.wait_for_timeout(ms)
        last = alive()
        print('  tras %d vueltas: %s; tras %d más: %s' % (WARM, first, rounds, last))
        done, parties, bad = pg.evaluate("[window.__done, window.__parties, window.__bad||{}]")
        check('cada vuelta ha llegado hasta el final del entreno%s' % (', con su medalla' if test else ''), done == WARM + rounds and parties == (done if test else 0) and not bad, str([done, parties, bad]))
        for k, name in (('Nodes', 'no se quedan elementos de las páginas cerradas'), ('JSEventListeners', 'ni quien escucha los toques'), ('JSHeapUsedSize', 'ni crece la memoria del programa')):
            check(name, last[k] - first[k] <= LIMITS[k], '%s → %s' % (first[k], last[k]))
        left = pg.evaluate("[document.querySelectorAll('video').length,document.querySelectorAll('canvas').length,document.getAnimations().filter(a=>a.playState=='running').length]")
        check('ni vídeos, ni más de un lienzo, ni animaciones en marcha', left[0] == 0 and left[1] <= 1 and left[2] == 0, str(left))
        check('sin errores de página', not errs, str(errs[:3]))
        b.close()
    print('\n%d correctas, %d fallan' % (len(passes), len(fails)))
    sys.exit(1 if fails else 0)


main(sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, '..', 'dist', 'pruebas', 'index.html'), int(sys.argv[2]) if len(sys.argv) > 2 else 12)
