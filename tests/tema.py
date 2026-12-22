"""Versión de pruebas (16-12-2026): solo el tema oscuro (src/js/profile/tema, README.md; lo que cambia en core/state,
profile/settings, profile/appearance y system/updates, en pruebas/parches/09-tema.json), en el navegador.
- La app publicada, igual: con el móvil en claro y el tema automático, en claro; en Ajustes → Tema y estilo, los tres temas; y
  el icono de la app, el del tema claro.
- La versión de pruebas, siempre en oscuro: con el móvil en claro, el fondo y el color de la barra del sistema, los del tema
  oscuro; también con el tema claro elegido en la app publicada, que se queda guardado como estaba.
- En Ajustes → Estilo (hasta el 17-12-2026, «Tema y estilo»), sin elegir el tema (el cristal y el movimiento siguen); la
  fila dice el estilo, sin el tema (tests/biometricos.py lo mira a fondo). El aviso del color de acento ya no habla del tema
  claro, también en inglés.
- El icono de la app (el que queda en la pantalla de inicio al añadirla) sigue al tema del móvil: el logo del tema claro con
  el móvil en claro y el del oscuro con el móvil en oscuro, y cambia si el móvil cambia de tema con la app abierta, sin dejar
  el de antes. Sin errores de página.

  python3 build.py && python3 build.py --pruebas && python3 tests/tema.py [dist/pruebas/index.html] [dist/stratafit.html]
"""
import os
import sys

from playwright.sync_api import sync_playwright

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import nutricion_v5 as nv  # noqa: E402  la página con la cuenta de prueba
from browser import launch  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
passes, fails = [], []
# el color de una esquina del icono de la app (el logo del tema claro es blanco; el del oscuro, azul noche: 23, 27, 44) y
# cuántas etiquetas hay del icono y del manifiesto
ICON = """new Promise(r=>{const l=[...document.querySelectorAll('link[rel="apple-touch-icon"]')];const m=document.querySelectorAll('link[rel="manifest"]').length;
  if(!l.length)return r({n:0,m});const i=new Image();i.onload=()=>{const c=document.createElement('canvas');c.width=c.height=180;const x=c.getContext('2d');
  x.drawImage(i,0,0);r({n:l.length,m,px:[...x.getImageData(3,3,1,1).data].slice(0,3)})};i.src=l[l.length-1].href})"""
STATE = """(()=>{const m=document.querySelector('meta[name="theme-color"]:not([media])');
  return {theme:document.documentElement.dataset.theme||'',bg:getComputedStyle(document.body).backgroundColor,bar:m?m.content:'',saved:S.theme}})()"""


def check(name, cond, info=''):
    (passes if cond else fails).append(name)
    print(('  ok   ' if cond else '  FALLA'), name, ('' if cond else str(info)[:700]))


class Scheme:
    """El navegador, con el móvil en tema claro u oscuro (prefers-color-scheme) desde el principio."""

    def __init__(self, b, scheme):
        self.b, self.scheme = b, scheme

    def new_context(self, **k):
        return self.b.new_context(color_scheme=self.scheme, **k)


def dark(px):
    return px and max(px) < 60


def white(px):
    return px and min(px) > 240


def settings(pg):
    pg.evaluate("A.openSettingsPage(0,{dataset:{v:'tema'}})")
    pg.wait_for_timeout(400)
    return pg.evaluate("""(()=>({themes:document.querySelectorAll('[data-a=themeChoose]').length,glass:document.querySelectorAll('[data-a=glassToggle],[data-a^=glass]').length,
      labels:[...document.querySelectorAll('#app label, #sh label')].map(l=>l.textContent.trim())}))()""")


def main(path, prod):
    with sync_playwright() as p:
        b = launch(p)
        errs = []

        print('La app publicada, igual')
        pg = nv.page(Scheme(b, 'light'), prod, nv.Library(), errs)
        ev = pg.evaluate
        st = ev(STATE)
        check('con el móvil en claro y el tema automático, en claro', st['theme'] == '' and st['bg'] == 'rgb(243, 243, 247)', str(st))
        s = settings(pg)
        check('en Ajustes → Tema y estilo, los tres temas', s['themes'] == 3 and 'Tema' in s['labels'], str(s))
        pg.wait_for_timeout(500)
        i = ev(ICON)
        check('el icono de la app, el del tema claro', i['n'] == 1 and white(i.get('px')), str(i))
        pg.context.close()

        print('La versión de pruebas, siempre en oscuro')
        pg = nv.page(Scheme(b, 'light'), path, nv.Library(), errs)
        ev = pg.evaluate
        st = ev(STATE)
        check('con el móvil en claro: el fondo y la barra del sistema, los del tema oscuro', st['theme'] == 'dark' and st['bg'] == 'rgb(0, 0, 0)' and st['bar'] == '#000000', str(st))
        ev("S.theme='light';applyTheme();saveState()")
        pg.wait_for_timeout(300)
        st = ev(STATE)
        stored = ev("savesDone().then(()=>window.__stored())")
        check('también con el tema claro elegido en la app publicada, que se queda guardado como estaba', st['theme'] == 'dark' and st['bg'] == 'rgb(0, 0, 0)'
              and st['saved'] == 'light' and stored and stored.get('theme') == 'light', str([st, stored and stored.get('theme')]))
        s = settings(pg)
        row = ev("(A.openSettings(),new Promise(r=>setTimeout(()=>r([...document.querySelectorAll('[data-a=openSettingsPage][data-v=tema]')].map(b=>b.textContent.replace(/\\s+/g,' ').trim())),400)))")
        check('en Ajustes → Estilo, sin elegir el tema (el cristal y el movimiento siguen); la fila dice el estilo, sin el tema',
              s['themes'] == 0 and 'Tema' not in s['labels'] and s['glass'] > 0 and row and row[0].replace(' ', '') in ('EstiloCristal', 'EstiloClásico'), str([s, row]))
        ev("A.openSettingsPage(0,{dataset:{v:'acento'}})")
        pg.wait_for_timeout(400)
        note = ev("(e=>e&&e.textContent.trim())(document.querySelector('.accent-note'))")
        check('el aviso del color de acento ya no habla del tema claro', note == 'Con «Personalizado» eliges cualquier color: la app ajusta sus tonos para que todo se lea bien sobre el fondo oscuro.', note)

        print('El icono de la app sigue al tema del móvil')
        i = ev(ICON)
        check('con el móvil en claro, el logo del tema claro', i['n'] == 1 and i['m'] == 1 and white(i.get('px')), str(i))
        pg.emulate_media(color_scheme='dark')
        pg.wait_for_timeout(800)
        i = ev(ICON)
        check('si el móvil pasa a oscuro con la app abierta, el del oscuro, sin dejar el de antes', i['n'] == 1 and i['m'] == 1 and dark(i.get('px')), str(i))
        st = ev(STATE)
        check('y la app sigue en oscuro', st['theme'] == 'dark' and st['bg'] == 'rgb(0, 0, 0)', str(st))
        pg.context.close()
        pg = nv.page(Scheme(b, 'dark'), path, nv.Library(), errs)
        pg.wait_for_timeout(500)
        i = pg.evaluate(ICON)
        check('al abrirla con el móvil en oscuro, el del oscuro', i['n'] == 1 and i['m'] == 1 and dark(i.get('px')), str(i))
        check('sin errores de página', not errs, str(errs[:5]))
        pg.context.close()

        print('En inglés')
        errs2 = []
        pg = nv.page(Scheme(b, 'light'), path, nv.Library(), errs2, lang='en')
        ev = pg.evaluate
        ev("A.openSettingsPage(0,{dataset:{v:'acento'}})")
        pg.wait_for_timeout(400)
        note = ev("(e=>e&&e.textContent.trim())(document.querySelector('.accent-note'))")
        st = ev(STATE)
        check('en oscuro, con el aviso del color de acento traducido', st['theme'] == 'dark' and note == 'With “Custom” you can pick any color: the app adjusts its shades so everything stays readable on the dark background.'
              and not errs2, str([st, note, errs2[:3]]))
        pg.context.close()
        b.close()
    print(f'\n{len(passes)} correctas, {len(fails)} fallan')
    if fails:
        print('FALLAN:', *fails, sep='\n  ')
        sys.exit(1)


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'dist', 'pruebas', 'index.html'), sys.argv[2] if len(sys.argv) > 2 else os.path.join(ROOT, 'dist', 'stratafit.html'))
