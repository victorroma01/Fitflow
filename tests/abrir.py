"""tools/abrir.py, lo que usa quien programa para ver la app en su ordenador: la sirve con la cuenta de prueba y sus datos, sin salir a
internet, sin errores y sin chocar con su política de seguridad.

  python3 build.py && python3 tests/abrir.py            (la app; con --pruebas, la versión de pruebas: python3 build.py --pruebas)
"""
import os
import re
import subprocess
import sys

from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from browser import launch  # noqa: E402

fails = []


def check(name, cond, info=''):
    print(('  ok   ' if cond else '  FALLA'), name, ('' if cond else str(info)[:500]))
    if not cond:
        fails.append(name)


def main(args):
    srv = subprocess.Popen([sys.executable, os.path.join(HERE, '..', 'tools', 'abrir.py'), '--puerto', '0'] + args, stdout=subprocess.PIPE, text=True)
    try:
        url = re.search(r'http://localhost:\d+', srv.stdout.readline() or '')
        check('dice dónde se abre', bool(url))
        if not url:
            return
        with sync_playwright() as p:
            b = launch(p)
            c = b.new_context(viewport={'width': 390, 'height': 844})
            pg = c.new_page()
            errs, out = [], []
            pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
            pg.on('request', lambda r: out.append(r.url) if r.url.startswith('http') and 'localhost' not in r.url else None)
            pg.goto(url.group(0) + '/')
            ok = False
            for _ in range(150):
                try:
                    ok = pg.evaluate("!!(window.__ffok == 1 && performance.getEntriesByType('navigation')[0].type == 'reload' && S.logs.length > 10)")
                except Exception:
                    ok = False  # (se está recargando, ya con los datos)
                if ok:
                    break
                pg.wait_for_timeout(200)
            pg.wait_for_timeout(500)
            check('se abre con la cuenta de prueba y sus datos', ok and pg.evaluate('account.u') == 'Prueba' and len(pg.inner_text('#app')) > 100)
            pg.click('nav button:nth-child(3)')
            pg.wait_for_timeout(300)
            check('se puede usar: las pestañas cambian', pg.evaluate('S.tab') == 2)
            check('sin errores y sin chocar con la política de seguridad (CSP)', not errs and not pg.evaluate('window.__csp || []'), str([errs, pg.evaluate('window.__csp || []')]))
            check('sin salir a internet', not out, str(out[:4]))
            b.close()
    finally:
        srv.terminate()


if __name__ == '__main__':
    main([x for x in sys.argv[1:] if x == '--pruebas'])
    print('TODO CORRECTO' if not fails else 'FALLA: ' + ' · '.join(fails))
    sys.exit(1 if fails else 0)
