"""Medidas de fluidez de la versión de pruebas (22-12-2026): lo que tarda en verse cada cambio de pantalla y cada paso del recorrido,
con los datos de tests/perf.py (más de 1 MB) y la CPU cuatro veces más lenta, como un móvil. No es una prueba que pase o falle: sirve
para comparar dos compilaciones en el mismo ordenador (docs/tecnica/rendimiento.md).

  python3 tests/perf_pantallas.py dist/pruebas/index.html [otra/pruebas/index.html …]     (PERF_ROUNDS=3 vueltas, PERF_CPU=4)

De cada cambio de pantalla: cuándo se ha pintado su primer fotograma tras el toque (ms), los fotogramas que se pierden en 700 ms, lo que suman las tareas
largas (más de 50 ms sin poder contestar) y, sin frenar la CPU, cuántas veces se pinta y cuánto se tarda en ello. Del recorrido, la
suma de sus pasos: hasta que se ve el texto nuevo, hasta que se quedan quietos el foco y la página, y los fotogramas perdidos.
Requiere:  pip install playwright  &&  playwright install chromium   (solo Chromium: usa sus trazas)
"""
import os, statistics, sys
from playwright.sync_api import sync_playwright
import nutricion_v5 as nv
import perf
from browser import launch

ROUNDS = int(os.environ.get('PERF_ROUNDS', 3))
CPU = float(os.environ.get('PERF_CPU', 4))
TAB = "document.querySelectorAll('nav button')[%d].click()"
CLICK = "document.querySelector('#sh %s').click()"
# nombre, lo de antes (sin contarlo) y el cambio que se mide
CASES = [
    ('Workout → Nutrición', 'A.selectTab(0)', TAB % 1),
    ('Nutrición → Dashboard', 'A.selectTab(1)', TAB % 2),
    ('Dashboard → Perfil', 'A.selectTab(2)', TAB % 3),
    ('Perfil → Workout', 'A.selectTab(3)', TAB % 0),
    ('Abrir Overview', 'A.selectTab(0);scrollTo(0,0)', 'A.openOverview()'),
    ('Volver de Overview', 'A.selectTab(0);A.openOverview()', 'A.overviewBack()'),
    ('Abrir Programas', 'A.selectTab(0)', 'A.openPrograms()'),
    ('Cerrar Programas', 'A.openPrograms()', 'A.closeSheet()'),
    ('Abrir la Librería', 'A.selectTab(0)', 'A.openLibrary()'),
    ('Abrir Registros', 'A.selectTab(0)', 'A.openLogs()'),
    ('Abrir Ajustes', 'A.selectTab(3)', 'A.openSettings()'),
    ('Ajustes → Estilo', 'A.selectTab(3);A.openSettings()', CLICK % '[data-a=openSettingsPage][data-v=tema]'),
    ('Estilo → Ajustes', "A.selectTab(3);A.openSettings();A.openSettingsPage(0,{dataset:{v:'tema'}})", CLICK % '[aria-label=Volver]'),
    ('Evolución del peso', 'A.selectTab(2)', 'A.openWeight()'),
]
# deja la app sin nada abierto
CLEAR = "(()=>{const has=s=>document.querySelector(s);if(has('#sh .sheet'))A.closeSheet();if(has('#app [data-a=overviewBack]'))A.overviewBack();if(has('#app [data-a=weightBack]'))A.weightBack()})()"
# __run(cambio, ms): los fotogramas desde el toque, y las tareas largas
SPY = """window.__long=[];new PerformanceObserver(l=>l.getEntries().forEach(e=>__long.push([e.startTime,e.duration]))).observe({entryTypes:['longtask']});
window.__lost=(fr,t0)=>fr.map((f,i)=>f-(i?fr[i-1]:t0)).reduce((a,x)=>a+Math.max(0,Math.round(x/16.7)-1),0);
window.__run=(js,ms)=>new Promise(done=>{const fr=[];let t0;__long.length=0;
  const tick=()=>{const n=performance.now();fr.push(n);if(n-t0<ms)requestAnimationFrame(tick);
    else setTimeout(()=>done({seen:fr[1]-t0,lost:__lost(fr,t0),long:__long.filter(l=>l[0]>=t0-5).reduce((a,l)=>a+l[1],0)}),60)};
  requestAnimationFrame(()=>setTimeout(()=>{t0=performance.now();requestAnimationFrame(tick);js()},0))});0"""
# un paso del recorrido, con «Siguiente»: hasta el texto nuevo y hasta que nada se mueve (20 fotogramas igual)
STEP = """()=>new Promise(done=>{const tip=document.querySelector('#tour .rc-tip');
  const title=()=>tip.querySelector('.rc-title').textContent;const old=title();const fr=[];let t0,text=0,last='',still=0,quiet=0;
  const box=()=>{const r=document.querySelector('#tour .rc-spot').getBoundingClientRect(),p=document.querySelector('#sh .sheet');return [r.x,r.y,r.width,r.height,scrollY,p?p.scrollTop:0].map(v=>Math.round(v*2)).join()};
  const tick=()=>{const n=performance.now();fr.push(n);if(!text&&title()!=old)text=n-t0;const b=box();if(b!=last){last=b;quiet=n-t0;still=0}else still++;
    if(text&&still>20&&n-t0>450||n-t0>4000)done({text,quiet,lost:__lost(fr,t0)});else requestAnimationFrame(tick)};
  requestAnimationFrame(()=>setTimeout(()=>{t0=performance.now();requestAnimationFrame(tick);tip.querySelector('.rc-next').click()},0))})"""
PAINT = {'PrePaint', 'Paint', 'Layerize', 'UpdateLayer', 'Commit'}


def paints(pg, act):
    """Cuántas veces se pinta en 600 ms y cuánto se tarda (ms), por las trazas del navegador."""
    events, done = [], []
    cdp = pg.context.new_cdp_session(pg)
    cdp.on('Tracing.dataCollected', lambda e: events.extend(e['value']))
    cdp.on('Tracing.tracingComplete', lambda e: done.append(1))
    cdp.send('Tracing.start', {'transferMode': 'ReportEvents', 'traceConfig': {'includedCategories': ['devtools.timeline', 'disabled-by-default-devtools.timeline'], 'excludedCategories': ['*']}})
    pg.evaluate('(()=>{%s})()' % act)
    pg.wait_for_timeout(600)
    cdp.send('Tracing.end')
    for _ in range(200):
        if done:
            break
        pg.wait_for_timeout(50)
    cdp.detach()
    return sum(e['name'] == 'Paint' for e in events), sum(e.get('dur', 0) for e in events if e['name'] in PAINT) / 1000


def ready(b, path, errs):
    pg = nv.page(b, path, nv.Library(), errs)
    pg.evaluate(perf.BIG)
    pg.wait_for_timeout(2500)
    pg.evaluate(SPY)
    return pg


def screens(b, path, errs):
    """La mediana de cada medida de cada cambio de pantalla: {(nombre, medida): valor}."""
    out = {}
    pg = ready(b, path, errs)
    cdp = pg.context.new_cdp_session(pg)
    # la primera vuelta no cuenta: las fotos y las miniaturas se cargan en ella
    for k in range(ROUNDS + 1):
        for name, before, act in CASES:
            for slow in (True, False):
                pg.evaluate(CLEAR)
                pg.evaluate(before)
                cdp.send('Emulation.setCPUThrottlingRate', {'rate': CPU if slow else 1})
                pg.wait_for_timeout(700)
                r = pg.evaluate('__run(()=>{%s},700)' % act) if slow else dict(zip(('paints', 'paint'), paints(pg, act)))
                if k:
                    for key, v in r.items():
                        out.setdefault((name, key), []).append(v)
    pg.context.close()
    return {k: statistics.median(v) for k, v in out.items()}


def tour(b, path, errs):
    """La mediana de lo que suman los pasos del recorrido."""
    out = []
    for _ in range(ROUNDS):
        pg = ready(b, path, errs)
        pg.context.new_cdp_session(pg).send('Emulation.setCPUThrottlingRate', {'rate': CPU})
        pg.evaluate('A.selectTab(0);A.tourReplay()')
        pg.wait_for_timeout(1500)
        steps = []
        # hasta el último paso, sin «Terminar»
        while pg.evaluate("document.querySelector('#tour .rc-next').textContent!='Terminar'"):
            steps.append(pg.evaluate(STEP))
            pg.wait_for_timeout(120)
        out.append({key: sum(s[key] for s in steps) for key in ('text', 'quiet', 'lost')} | {'steps': len(steps)})
        pg.context.close()
    return {key: statistics.median(t[key] for t in out) for key in out[0]}


if __name__ == '__main__':
    with sync_playwright() as p:
        b = launch(p)
        for path in sys.argv[1:] or ['dist/pruebas/index.html']:
            errs = []
            med = screens(b, path, errs)
            print(f'\n{path} · {ROUNDS} vueltas, CPU x{CPU:g}')
            print(f"{'':24}{'se ve':>9}{'perdidos':>10}{'largas':>10}{'pintados':>10}{'pintar':>10}")
            for name, _, _ in CASES:
                g = lambda key: med[name, key]
                print(f"{name:24}{g('seen'):6.0f} ms{g('lost'):10.0f}{g('long'):7.0f} ms{g('paints'):10.0f}{g('paint'):7.1f} ms")
            t = tour(b, path, errs)
            print(f"El recorrido, {t['steps']:.0f} cambios de paso: el texto, {t['text']:.0f} ms; quieto, {t['quiet']:.0f} ms ({t['quiet'] / t['steps']:.0f} por paso); fotogramas perdidos, {t['lost']:.0f}")
            print('Errores de página:', errs[:5] or 'ninguno', flush=True)
        b.close()
