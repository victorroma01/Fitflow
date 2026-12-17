"""Versión de pruebas (17-12-2026): la app se abre siempre en Workout (src/js/profile/inicio, README.md; los parches de
core/tabbar y profile/settings, en pruebas/parches.json), en el navegador.
- La app publicada, igual: con «Al abrir la app» en Dashboard, se abre en Dashboard; y Ajustes tiene «Al abrir la app».
- La versión de pruebas, al abrirla cerrada, siempre en Workout: con «Al abrir la app» en Dashboard (lo elegido en la app
  publicada) y con la última pestaña usada, Perfil. Lo elegido se queda guardado como estaba.
- Ajustes, sin «Al abrir la app» (Tema y estilo, Color de acento e Idiomas siguen).
- Al volver a la app sin cerrarla, sigue donde estaba; abierta desde un acceso directo del icono (?a=comida), en lo suyo.
  Sin errores de página.

  python3 build.py && python3 build.py --pruebas && python3 tests/inicio.py [dist/pruebas/index.html] [dist/stratafit.html]
"""
import os
import sys

from playwright.sync_api import sync_playwright

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import nutricion_v5 as nv  # noqa: E402  la página con la cuenta de prueba
from browser import launch  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
passes, fails = [], []
# las filas de Ajustes que llevan a otra página
ROWS = "[...document.querySelectorAll('[data-a=openSettingsPage]')].map(b=>b.dataset.v)"
# la pestaña que se ve: la de S.tab y el botón marcado de la barra
TAB = "({tab:S.tab,on:[...document.querySelectorAll('nav button.on')].map(b=>b.textContent.trim()).filter(Boolean)[0]||''})"


def check(name, cond, info=''):
    (passes if cond else fails).append(name)
    print(('  ok   ' if cond else '  FALLA'), name, ('' if cond else str(info)[:700]))


def reopen(pg, query=''):
    """Cierra la app y la vuelve a abrir (con lo guardado), como al abrirla desde el icono."""
    pg.evaluate("savesDone()")
    url = pg.url.split('?')[0] + query
    pg.goto(url)
    pg.wait_for_function("window.__ffok==1", timeout=20000)
    pg.wait_for_timeout(500)


def saved(pg, start, tab):
    pg.evaluate("([a,t])=>{if(a==null)delete S.startTab;else S.startTab=a;S.tab=t;saveState('core');R()}", [start, tab])
    pg.wait_for_timeout(200)


def main(path, prod):
    with sync_playwright() as p:
        b = launch(p)
        errs = []

        print('La app publicada, igual')
        pg = nv.page(b, prod, nv.Library(), errs)
        saved(pg, 2, 3)
        reopen(pg)
        t = pg.evaluate(TAB)
        check('con «Al abrir la app» en Dashboard, se abre en Dashboard', t['tab'] == 2, str(t))
        pg.evaluate("S.tab=3;R();A.openSettings()")
        pg.wait_for_timeout(400)
        check('y Ajustes tiene «Al abrir la app»', 'inicio' in pg.evaluate(ROWS), str(pg.evaluate(ROWS)))
        pg.context.close()

        print('La versión de pruebas, siempre en Workout')
        pg = nv.page(b, path, nv.Library(), errs)
        ev = pg.evaluate
        saved(pg, 2, 3)
        reopen(pg)
        t = ev(TAB)
        stored = ev("window.__stored()")
        check('con «Al abrir la app» en Dashboard (lo elegido en la app publicada), se abre en Workout',
              t['tab'] == 0 and 'Workout' in t['on'] and ev("!!document.querySelector('#app')"), str(t))
        check('y lo elegido se queda guardado como estaba', ev("S.startTab") == 2 and stored and stored.get('startTab', stored.get('st0')) == 2,
              str([ev("S.startTab"), stored and {k: stored.get(k) for k in ('startTab', 'st0')}]))
        saved(pg, None, 3)
        reopen(pg)
        t = ev(TAB)
        check('sin nada elegido, también en Workout, y no en la última que se usó (Perfil)', t['tab'] == 0, str(t))
        ev("S.tab=3;R();A.openSettings()")
        pg.wait_for_timeout(400)
        rows = ev(ROWS)
        check('Ajustes, sin «Al abrir la app» (Tema y estilo, Color de acento e Idiomas siguen)',
              'inicio' not in rows and all(x in rows for x in ('tema', 'acento', 'idioma')) and 'Al abrir la app' not in ev("document.getElementById('app').textContent"), str(rows))
        ev("A.closeSheet&&A.closeSheet();S.tab=1;R()")
        pg.wait_for_timeout(200)
        ev("document.dispatchEvent(new Event('visibilitychange'));window.dispatchEvent(new Event('pageshow'));window.dispatchEvent(new Event('focus'))")
        pg.wait_for_timeout(400)
        check('al volver a la app sin cerrarla, sigue donde estaba (Nutrición)', ev("S.tab") == 1, str(ev(TAB)))
        reopen(pg, '?a=comida')
        t = ev(TAB)
        check('abierta desde el acceso directo «Comida» del icono, en Nutrición', t['tab'] == 1, str(t))
        check('sin errores de página', not errs, str(errs[:5]))
        pg.context.close()
        b.close()
    print(f'\n{len(passes)} correctas, {len(fails)} fallan')
    if fails:
        print('FALLAN:', *fails, sep='\n  ')
        sys.exit(1)


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'dist', 'pruebas', 'index.html'), sys.argv[2] if len(sys.argv) > 2 else os.path.join(ROOT, 'dist', 'stratafit.html'))
