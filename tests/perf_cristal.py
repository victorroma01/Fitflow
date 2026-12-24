"""Lo que trabaja el estilo Cristal en la versión de pruebas (23-12-2026): en cada pantalla, cuántas capas con desenfoque hay a la vez y
qué parte de la pantalla ocupan, y lo que cuesta pintar y juntar las capas mientras se desplaza o se abre algo. No es una prueba que pase
o falle: sirve para comparar dos compilaciones en el mismo ordenador (docs/tecnica/rendimiento.md).

  python3 tests/perf_cristal.py ANTES/index.html [DESPUÉS/index.html …]     (PERF_ROUNDS=3 vueltas; PERF_GLASS=3, el nivel de
  Cristal, en las compilaciones que los tienen: la app publicada y las de pruebas de antes del 24-12-2026)

El porcentaje suma cada capa: dos a pantalla completa son un 200 %. Los milisegundos salen de las trazas del navegador, de 90 fotogramas
seguidos: pintar los trozos de página (RasterTask) y juntar las capas, con sus desenfoques (Display::DrawAndSwap). Aquí no hay tarjeta
gráfica, así que juntarlas cuesta mucho más que en un móvil: vale la proporción entre las dos, no el número.
Requiere:  pip install playwright  &&  playwright install chromium   (solo Chromium: usa sus trazas)
"""
import json, os, statistics, sys
from playwright.sync_api import sync_playwright
import nutricion_v5 as nv
from browser import launch
from cristal import SEED

GLASS = int(os.environ.get('PERF_GLASS', 3))
ROUNDS = int(os.environ.get('PERF_ROUNDS', 3))
# nombre, cómo se llega y qué se desplaza (nada: solo se mira)
CASES = [
    ('Workout', 'A.selectTab(0)', 'win'),
    ('Nutrición', 'A.selectTab(1)', 'win'),
    ('Dashboard', 'A.selectTab(2)', 'win'),
    ('Entreno en marcha', 'A.selectTab(0);A.startWorkout()', 'win'),
    ('Programas', 'A.selectTab(0);A.openPrograms()', '#sh .sheet'),
    ('Librería, un grupo', "A.selectTab(0);A.openLibrary();A.libraryGroup(0,{dataset:{v:'Pecho'}})", '#sh .sheet'),
    ('Ventana de abajo', "A.selectTab(0);A.exerciseHowTo(0,{dataset:{n:'Press banca'}})", ''),
    ('Menú ☰', 'A.selectTab(0);A.openMenu()', ''),
    ('Aviso', "A.selectTab(3);confirmDialog('¿Cerrar sesión?','Tus datos quedan guardados en tu cuenta.','doNothing','Cerrar sesión')", ''),
    ('Añadir comida', 'A.selectTab(1);A.n5FabAdd()', ''),
]
LAYERS = """()=>{let n=0,a=0;for(const e of document.querySelectorAll('body *')){const c=getComputedStyle(e),f=c.backdropFilter||c.webkitBackdropFilter;if(!f||f=='none'||c.display=='none'||c.visibility=='hidden')continue;
  const r=e.getBoundingClientRect(),w=Math.max(0,Math.min(innerWidth,r.right)-Math.max(0,r.left)),h=Math.max(0,Math.min(innerHeight,r.bottom)-Math.max(0,r.top));if(w*h>1){n++;a+=w*h}}return [n,Math.round(a/innerWidth/innerHeight*100)]}"""
SCROLL = """sel=>new Promise(done=>{const e=sel=='win'?document.scrollingElement:document.querySelector(sel);let n=0,way=1;const f=()=>{const y=e.scrollTop;e.scrollTo({top:y+7*way,behavior:'instant'});if(Math.abs(e.scrollTop-y)<1)way=-way;++n<90?requestAnimationFrame(f):done()};requestAnimationFrame(f)})"""


def costs(b, pg, act):
    """Los milisegundos de pintar trozos de página y de juntar las capas mientras corre `act`."""
    b.start_tracing(page=pg, categories=['cc', 'viz', 'devtools.timeline', 'disabled-by-default-devtools.timeline'])
    act()
    events = json.loads(b.stop_tracing())['traceEvents']
    return [sum(e.get('dur', 0) for e in events if e['name'] == n) / 1000 for n in ('RasterTask', 'Display::DrawAndSwap')]


def main(paths):
    with sync_playwright() as p:
        b = launch(p)
        got = {}
        for r in range(ROUNDS):
            for i, path in enumerate(paths):
                for name, go, scroll in CASES:
                    pg = nv.page(b, path, nv.Library(), [], width=402)
                    pg.evaluate(SEED)
                    pg.evaluate('S.glassLevel=%d;R()' % GLASS)
                    pg.evaluate('(()=>{%s})()' % go)
                    pg.wait_for_timeout(1500)
                    layers = pg.evaluate(LAYERS)
                    ms = costs(b, pg, lambda: pg.evaluate(SCROLL, scroll)) if scroll else None
                    got.setdefault(name, {}).setdefault(i, []).append((layers, ms))
                    pg.context.close()
        b.close()
    print('nivel %d · capas con desenfoque, %% de la pantalla · ms de pintar y de juntar, 90 fotogramas' % GLASS)
    for name, by in got.items():
        out = []
        for i in range(len(paths)):
            (n, area), ms = by[i][0][0], [x[1] for x in by[i] if x[1]]
            out.append('%d · %3d %%' % (n, area) + (' · %4.0f + %5.0f ms' % tuple(statistics.median(v) for v in zip(*ms)) if ms else ''))
        print('  %-20s %s' % (name, '   →   '.join(out)))


if __name__ == '__main__':
    main(sys.argv[1:] or [os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'dist', 'pruebas', 'index.html')])
