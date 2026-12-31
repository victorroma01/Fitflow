"""Versión de pruebas (31-12-2026): Administración dice cuántas cuentas hay, no quién es quién (src/js/account/cuentas, README.md; lo que cambia en otros
módulos, en pruebas/parches/27-cuentas.json). En el navegador, con el Firebase de prueba de tests/fakefb.py.
- La app publicada, igual: la lista de cuentas, con el usuario, el sexo, el móvil y el alta de cada una.
- En la de pruebas, solo cantidades: cuántas cuentas, cuántos hombres y mujeres, cuántas con iPhone y con Android y, si las hay, cuántas no son ninguna de las
  dos cosas. Ningún usuario en la página, y al móvil no llega el perfil de nadie: se pide el número.
- Si no se puede cargar, lo dice y deja reintentar. En inglés, todo traducido. En 320 px nada se sale.

  python3 build.py && python3 build.py --pruebas && python3 tests/cuentas_totales.py [dist/pruebas/index.html] [dist/stratafit.html]
"""
import os
import re
import sys

from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import contacto  # noqa: E402  los móviles y las cuentas de prueba
from browser import launch  # noqa: E402
from contacto import Fake, Phones, wait  # noqa: E402

ROOT = os.path.dirname(HERE)
passes, fails, errs = [], [], contacto.errs
# las tarjetas de cantidades: su nombre y sus números, en orden
CARDS = "[...document.querySelectorAll('#sh .os-counts')].map(c=>[c.getAttribute('aria-label'),[...c.children].map(d=>d.querySelector('small').innerText+' '+d.querySelector('b').innerText)])"
LABEL = "[...document.querySelectorAll('#sh .section-label')].map(e=>e.textContent)"
READY = "!!document.getElementById('adm')&&!/Cargando|Loading/.test(document.getElementById('sh').innerText)"


def check(name, cond, info=''):
    (passes if cond else fails).append(name)
    print(('  ok   ' if cond else '  FALLA'), name, ('' if cond else str(info)[:900]))


def main(path, prod):
    with sync_playwright() as p:
        b = launch(p)
        fb = Fake()
        k = Phones(b, fb, path)
        adm = fb.account('Jefa_1', role='admin')
        text = lambda v: {'stringValue': v}
        for u, sx, os_ in (('Ana_1', 'F', 'ios'), ('Leo_2', 'M', 'ios'), ('Hugo_3', 'M', 'android'), ('Pau_4', 'M', 'android'), ('Sol_5', 'F', 'otro'), ('Mar_6', '', '')):
            fb.put('users/u' + u, {'u': text(u), 'sx': text(sx), 'ca': {'integerValue': '1766000000000'}, **({'os': text(os_)} if os_ else {})})
        fb.docs['users/' + adm['uid']]['fields'].update({'sx': text('F')})
        names = re.compile(r'Ana_1|Leo_2|Hugo_3|Pau_4|Sol_5|Mar_6|Jefa_1')

        print('La app publicada, igual')
        c, pg = k.phone(adm, path=prod)
        pg.evaluate('A.openAdmin()')
        wait(pg, READY)
        t = pg.inner_text('#sh')
        check('la lista, con el usuario, el sexo y el móvil de cada una', len(set(names.findall(t))) == 7 and 'Hombre' in t and 'Cuentas (7)' in pg.evaluate(LABEL), t[:500])
        c.close()

        print('En la de pruebas, solo cantidades')
        c, pg = k.phone(adm)
        pg.wait_for_timeout(600)
        fb.calls.clear()
        pg.evaluate('A.openAdmin()')
        wait(pg, READY)
        pg.wait_for_timeout(300)
        # (el móvil de la administración, en esta prueba, es un ordenador: «otro»)
        cards = pg.evaluate(CARDS)
        check('cuántas hay, cuántos hombres y mujeres y cuántas con iPhone y con Android', 'Cuentas (7)' in pg.evaluate(LABEL)
              and cards == [['Hombres y mujeres', ['Hombres 3', 'Mujeres 3', 'Sin dato 1']], ['Sistema del móvil', ['iPhone 2', 'Android 2', 'Otro o sin dato 3']]], [pg.evaluate(LABEL), cards])
        t = pg.inner_text('#sh')
        check('y nada de quién es quién: ni un usuario, ni su sexo, ni su alta', not names.search(t) and not re.search(r'\bHombre\b|\bMujer\b|2025', t) and pg.evaluate("!document.querySelector('#sh .account-list')"), t)
        check('al móvil no llega el perfil de nadie: se piden cinco números', ('GET', '/users') not in fb.calls and fb.calls.count(('POST', ':runAggregationQuery')) == 5, fb.calls)
        look = pg.evaluate("[...document.querySelectorAll('#sh .os-counts')].map(c=>new Set([...c.children].map(d=>Math.round(d.getBoundingClientRect().top))).size)")
        check('cada tarjeta, en una fila', look == [1, 1], look)
        for u, sx, os_ in (('Sol_5', 'F', 'ios'), ('Mar_6', 'M', 'android')):
            fb.docs['users/u' + u]['fields'].update({'sx': text(sx), 'os': text(os_)})
        fb.docs['users/' + adm['uid']]['fields'].update({'os': text('ios')})
        pg.evaluate("A.closeSheet();A.openAdmin()")
        wait(pg, "%s[0][1].length==2" % CARDS)
        cards = pg.evaluate(CARDS)
        check('si están todas, solo las dos cantidades; y al volver a abrirla se ponen al día', cards == [['Hombres y mujeres', ['Hombres 4', 'Mujeres 3']], ['Sistema del móvil', ['iPhone 4', 'Android 3']]], cards)
        c.close()

        print('Sin conexión, en inglés y en 320 px')
        c, pg = k.phone(adm, lang='en', w=320, h=568)
        fb.set_offline(c, True)
        pg.evaluate('A.openAdmin()')
        wait(pg, "!!document.querySelector('#sh [data-a=openAdmin]')", 20000)
        said = pg.inner_text('#sh')
        fb.set_offline(c, False)
        pg.click('#sh button[data-a=openAdmin]')
        wait(pg, "!!document.querySelector('#sh .os-counts')")
        pg.wait_for_timeout(300)
        cards = pg.evaluate(CARDS)
        miss = [x for x in pg.evaluate('[...window.__i18nMiss]') if re.search(r'hombre|mujer|cuenta|móvil', x, re.I)]
        check('si no se puede cargar, lo dice y deja reintentar', 'Retry' in said and len(cards) == 2, said[:300])
        check('en inglés, y nada se sale en 320 px', [x[0] for x in cards] == ['Men and women', 'Phone system'] and cards[0][1][0].startswith('Men ') and not miss
              and pg.evaluate("[...document.querySelectorAll('#sh .os-counts>div')].every(d=>(r=>[...d.children].every(e=>(x=>x.left>=r.left-1&&x.right<=r.right+1)(e.getBoundingClientRect())))(d.getBoundingClientRect()))&&(s=>s.scrollWidth<=s.clientWidth)(document.querySelector('#sh .sheet')||document.getElementById('sh'))"), [cards, miss])
        c.close()
        b.close()
    check('sin errores de página', not errs, errs[:5])
    print('\n%d correctas, %d fallos' % (len(passes), len(fails)))
    sys.exit(1 if fails else 0)


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'dist', 'pruebas', 'index.html'), sys.argv[2] if len(sys.argv) > 2 else os.path.join(ROOT, 'dist', 'stratafit.html'))
