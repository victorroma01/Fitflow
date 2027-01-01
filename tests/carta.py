"""Versión de pruebas (17-12-2026): Entrenos a la carta con las tarjetas como las de Programas y su foto bien encuadrada
(src/js/routines/carta, README.md; lo que cambia en routines/ondemand y routines/fast, en pruebas/parches/13-carta.json), en el
navegador, con la cuenta sintética de las pruebas.
- La app publicada, igual: sus tarjetas de 132 px, con la foto centrada, y la portada de dentro, baja.
- La lista: diez tarjetas del tamaño de las de Programas (a lo ancho, casi 16:9: a 390 px, 203 de alto), con el nombre de 24 px
  y, a su derecha, el nivel; debajo, el subtítulo, los grupos y las cifras, de 14,5 px. Dicen lo mismo que antes y llevan la
  misma foto que antes, ahora encuadrada en su foco (CARTA_FOCO, que se lee aquí de su archivo): cada foto que sale, con hombre
  y con mujer, tiene el suyo. Se abren tocándolas y con Intro.
- Dentro, la vista previa: la portada igual de alta que la tarjeta, con la misma foto en el mismo foco y las cifras de antes,
  abajo.
- A 320 px: 180 de alto y el nombre de 21 px, que pasa a dos líneas en lugar de cortarse.
- El entreno rápido (22-12-2026): la portada de la propuesta, como la de dentro de una rutina: igual de alta y con la foto en su
  foco. Con cada grupo de músculos y todas las fotos de su portada, con hombre y con mujer; la misma foto y las cifras de antes.
- En inglés, traducido, y sin errores de página.

  python3 build.py && python3 build.py --pruebas && python3 tests/carta.py [dist/pruebas/index.html] [dist/stratafit.html]
"""
import os
import re
import sys

from playwright.sync_api import sync_playwright

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import nutricion_v5 as nv  # noqa: E402  la página con la cuenta de prueba
from browser import launch  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
passes, fails = [], []
# cada tarjeta: su tamaño, el de su nombre y el de su nivel (si lo lleva), sus líneas, su foto y dónde va
CARDS = """[...document.querySelectorAll('#sh .od-card')].map(c=>{const r=c.getBoundingClientRect(),b=c.querySelector('.program-row b')||c.querySelector('b'),
  t=c.querySelector('.program-row .level-tag'),bs=getComputedStyle(b),cs=getComputedStyle(c);
  return {w:Math.round(r.width),h:Math.round(r.height),name:b.textContent,fs:parseFloat(bs.fontSize),row:!!c.querySelector('.program-row'),
    tag:t?t.textContent.trim():'',right:t?t.getBoundingClientRect().left>=b.getBoundingClientRect().right:true,
    small:[...c.querySelectorAll('small')].map(s=>parseFloat(getComputedStyle(s).fontSize)),
    lines:c.innerText.split('\\n').map(s=>s.trim()).filter(Boolean).sort(),
    img:(cs.backgroundImage.match(/url\\("?([^")]+)"?\\)/)||[])[1]||'',pos:cs.backgroundPosition,
    role:c.getAttribute('role'),tab:c.tabIndex,a:c.dataset.a,i:c.dataset.i,
    fits:b.scrollWidth<=b.clientWidth+1,two:b.getBoundingClientRect().height>parseFloat(bs.lineHeight)*1.5}})"""
HERO = """(h=>h&&{h:Math.round(h.getBoundingClientRect().height),cls:h.className,img:(getComputedStyle(h).backgroundImage.match(/url\\("?([^")]+)"?\\)/)||[])[1]||'',
  pos:getComputedStyle(h).backgroundPosition,gap:Math.round(h.getBoundingClientRect().bottom-h.querySelector('.stats').getBoundingClientRect().bottom),
  stats:h.querySelector('.stats').innerText.replace(/\\s+/g,' ').trim().toUpperCase()})(document.querySelector('#sh .od-hero'))"""


def check(name, cond, info=''):
    (passes if cond else fails).append(name)
    print(('  ok   ' if cond else '  FALLA'), name, ('' if cond else str(info)[:900]))


def focus_table():
    """CARTA_FOCO, de su archivo: nombre de la foto → «x% y%»."""
    src = open(os.path.join(ROOT, 'src', 'js', 'routines', 'carta', 'index.js'), encoding='utf-8').read()
    body = re.search(r'const CARTA_FOCO = \{(.*?)\};', src, re.S).group(1)
    return dict(re.findall(r"'([^']+)': '([^']+)'", body))


def photo_name(url):
    """El nombre de la foto de una portada en el paquete de la versión de pruebas (img/day/mujer/pecho.webp → mujer/pecho)."""
    m = re.search(r'img/day/(.+)\.(?:jpg|webp)$', url)
    return m.group(1) if m else ''


def css_pos(at):
    """«22% 50%» como lo da getComputedStyle, con la capa del degradado delante (0px 0px)."""
    return '0px 0px, ' + at


def open_list(pg, sex):
    pg.evaluate("sx => { sheet(); S.biometrics = S.biometrics || {}; S.biometrics.sex = sx; A.openOnDemand(); }", sex)
    pg.wait_for_timeout(700)


# los grupos de un entreno rápido, uno por cada portada (Tríceps y Antebrazos llevan la de Bíceps, y Gemelos la de Cuádriceps)
FAST = ['Pecho', 'Espalda', 'Hombros', 'Bíceps', 'Cuádriceps', 'Isquios y glúteos', 'Abdomen']


def fast_covers(pg, sex):
    """La portada de la propuesta de un entreno rápido con cada grupo y cada foto suya («Otra propuesta» pasa a la siguiente), y la
    que pintaría la app sin el módulo: [grupo, la de ahora, la de antes]."""
    out = []
    # el entreno rápido se descarga al usarlo, y mientras llega, cada acción suya espera por su lado (en Safari, no en orden): se abre antes una vez
    pg.evaluate("A.openFast()")
    pg.wait_for_selector('#sh [data-a=fastGroup]', state='attached', timeout=20000)
    for g in FAST:
        pg.evaluate("""([sx, g]) => { sheet(); S.biometrics = S.biometrics || {}; S.biometrics.sex = sx;
          S.fastPrefs = { m: 35, g: [[g, 100]], l: 'gym', t: 'db' }; A.openFast(); A.fastShow(); }""", [sex, g])
        shown = []
        for _ in range(8):
            pg.wait_for_timeout(150)
            now = pg.evaluate(HERO)
            if not now or now['img'] in shown:
                break
            shown.append(now['img'])
            # la de antes, de la misma propuesta: sin el módulo, routines/fast pinta la suya (el parche no hace nada)
            pg.evaluate("window.__odHero = ffPruebas.odHero; delete ffPruebas.odHero; A.fastAgain()")
            pg.wait_for_timeout(150)
            nxt = pg.evaluate(HERO)
            out.append([g, now, nxt])
            pg.evaluate("ffPruebas.odHero = window.__odHero; A.openFast(); A.fastShow()")
            for _ in shown:
                pg.evaluate("A.fastAgain()")
    return out


def main(path, prod):
    foco = focus_table()
    with sync_playwright() as p:
        b = launch(p)
        errs = []

        print('La app publicada, igual')
        pg = nv.page(b, prod, nv.Library(), errs)
        ev = pg.evaluate
        open_list(pg, 'M')
        old = ev(CARDS)
        check('sus diez tarjetas de 132 px, sin la fila de Programas, con la foto centrada', len(old) == 10 and all(c['h'] in (132, 148) and not c['row'] and c['pos'] == '0% 0%, 50% 50%' for c in old),
              str([[c['h'], c['row'], c['pos']] for c in old]))
        ev("A.onDemandShow(0)")
        pg.wait_for_timeout(400)
        hero = ev(HERO)
        check('y la portada de dentro, baja y centrada', hero and 'carta-hero' not in hero['cls'] and hero['h'] < 150 and hero['pos'] == '0% 0%, 50% 50%', str(hero))
        pg.context.close()

        print('La lista')
        pg = nv.page(b, path, nv.Library(), errs)
        ev = pg.evaluate
        vw = ev("innerWidth")
        ev("A.openPrograms()")
        pg.wait_for_timeout(500)
        pgh = ev("Math.round(document.querySelector('#sh .pg-card').getBoundingClientRect().height)")
        seen = {}
        for sex in ('M', 'F'):
            open_list(pg, sex)
            cards = ev(CARDS)
            # las de antes, en la misma página: sin el módulo, routines/ondemand pinta las suyas (el parche no hace nada)
            ev("window.__odCard = ffPruebas.odCard; delete ffPruebas.odCard; A.openOnDemand()")
            pg.wait_for_timeout(500)
            before = ev(CARDS)
            ev("ffPruebas.odCard = window.__odCard; A.openOnDemand()")
            pg.wait_for_timeout(500)
            if sex == 'M':
                check('diez tarjetas, cada una un botón que abre su rutina', len(cards) == 10 and all(c['role'] == 'button' and c['tab'] == 0 and c['a'] == 'onDemandShow' and c['i'] == str(k) for k, c in enumerate(cards)),
                      str([[c['role'], c['tab'], c['a'], c['i']] for c in cards]))
                check('del tamaño de las de Programas: a lo ancho y casi 16:9 (a 390 px, 203 de alto)', all(c['w'] >= vw - 40 and abs(c['h'] - .52 * vw) < 3 and abs(c['h'] - pgh) <= 1 for c in cards),
                      str([vw, pgh, [[c['w'], c['h']] for c in cards]]))
                check('el nombre de 24 px con su nivel a la derecha, como en Programas, y lo de debajo de 14,5 px',
                      all(c['row'] and c['fs'] == 24 and c['right'] and c['small'] and all(s == 14.5 for s in c['small']) for c in cards)
                      and [c['tag'] for c in cards] == ['Avanzado', 'Avanzado', '', '', '', 'Avanzado', '', 'Avanzado', '', 'Principiante'],
                      str([[c['fs'], c['tag'], c['right'], c['small']] for c in cards]))
            check(f'({sex}) dicen lo mismo que antes', [c['lines'] for c in cards] == [c['lines'] for c in before], str([[c['lines'], d['lines']] for c, d in zip(cards, before) if c['lines'] != d['lines']][:2]))
            check(f'({sex}) y llevan la misma foto que antes', [c['img'] for c in cards] == [c['img'] for c in before] and all(c['img'] for c in cards),
                  str([[c['name'], c['img'][-30:], d['img'][-30:]] for c, d in zip(cards, before) if c['img'] != d['img']]))
            names = [photo_name(c['img']) for c in cards]
            check(f'({sex}) cada foto, con su foco', all(n in foco for n in names), str([[c['name'], n] for c, n in zip(cards, names) if n not in foco]))
            check(f'({sex}) encuadrada en él', all(c['pos'] == css_pos(foco.get(n, '?')) for c, n in zip(cards, names)),
                  str([[c['name'], n, c['pos']] for c, n in zip(cards, names) if c['pos'] != css_pos(foco.get(n, '?'))]))
            seen[sex] = cards

        print('Dentro, la vista previa')
        for sex in ('M', 'F'):
            open_list(pg, sex)
            heroes, olds = [], []
            for k in range(10):
                ev("k => A.onDemandShow(k)", k)
                pg.wait_for_timeout(250)
                heroes.append(ev(HERO))
                ev("window.__odHero = ffPruebas.odHero; delete ffPruebas.odHero")
                ev("k => A.onDemandShow(k)", k)
                pg.wait_for_timeout(250)
                olds.append(ev(HERO))
                ev("ffPruebas.odHero = window.__odHero; 0")  # (sin el 0, evaluate llamaría a la función que devuelve)
            cards = seen[sex]
            if sex == 'M':
                check('la portada, igual de alta que la tarjeta, con las cifras abajo', all('carta-hero' in h['cls'] and abs(h['h'] - c['h']) <= 1 and 0 <= h['gap'] <= 24 for h, c in zip(heroes, cards)),
                      str([[h['h'], h['gap']] for h in heroes]))
            check(f'({sex}) con las cifras de antes', [h['stats'] for h in heroes] == [o['stats'] for o in olds] and all(re.match(r'\d+ EJERCICIOS \d+ SERIES \d+ MINUTOS$', h['stats']) for h in heroes),
                  str([[h['stats'], o['stats']] for h, o in zip(heroes, olds)][:3]))
            check(f'({sex}) y la foto de su tarjeta, en su foco', all(h['img'] == c['img'] and h['pos'] == c['pos'] for h, c in zip(heroes, cards)),
                  str([[c['name'], h['pos'], c['pos']] for h, c in zip(heroes, cards) if h['img'] != c['img'] or h['pos'] != c['pos']]))

        print('Se abre')
        open_list(pg, 'M')
        pg.click('#sh .od-card[data-i="2"]')
        pg.wait_for_timeout(500)
        t1 = ev("(document.querySelector('#sh h1')||{}).textContent")
        open_list(pg, 'M')
        pg.focus('#sh .od-card[data-i="5"]')
        pg.keyboard.press('Enter')
        pg.wait_for_timeout(500)
        t2 = ev("(document.querySelector('#sh h1')||{}).textContent")
        check('tocándola y con Intro', t1 == 'Chest Crusher' and t2 == 'Pull Essentials', str([t1, t2]))

        print('El entreno rápido')
        for sex in ('M', 'F'):
            covers = fast_covers(pg, sex)
            names = [photo_name(c[1]['img']) for c in covers]
            check(f'({sex}) la portada de la propuesta, igual de alta que la de una rutina y con las cifras abajo, con cada grupo',
                  {c[0] for c in covers} == set(FAST) and all('carta-hero' in c[1]['cls'] and abs(c[1]['h'] - seen[sex][0]['h']) <= 1 and 0 <= c[1]['gap'] <= 24 for c in covers),
                  str([[c[0], c[1]['h'], c[1]['gap']] for c in covers]))
            check(f'({sex}) sus {len(names)} fotos, cada una en su foco', len(names) >= 12 and all(n in foco and c[1]['pos'] == css_pos(foco[n]) for n, c in zip(names, covers)),
                  str([[c[0], n, c[1]['pos']] for n, c in zip(names, covers) if n not in foco or c[1]['pos'] != css_pos(foco[n])]))
            # la propuesta siguiente lleva la foto siguiente de la misma portada: sin el módulo, la app pasa por las mismas
            check(f'({sex}) las mismas fotos que sin el módulo, donde van centradas y en una franja baja',
                  {c[1]['img'] for c in covers} == {c[2]['img'] for c in covers} and all('carta-hero' not in c[2]['cls'] and c[2]['h'] < 150 and c[2]['pos'] == '0% 0%, 50% 50%' for c in covers),
                  str([[c[0], c[1]['img'][-22:], c[2]['img'][-22:], c[2]['h']] for c in covers][:6]))
            check(f'({sex}) y sus cifras', all(re.match(r'\d+ EJERCICIOS \d+ SERIES \d+ MINUTOS$', c[1]['stats']) for c in covers), str([c[1]['stats'] for c in covers][:4]))
        check('sin errores de página', not errs, str(errs[:5]))
        pg.context.close()

        print('A 320 px')
        errs2 = []
        pg = nv.page(b, path, nv.Library(), errs2, width=320)
        ev = pg.evaluate
        open_list(pg, 'M')
        small = ev(CARDS)
        long = [c for c in small if c['name'] in ('Shoulder Shredder', 'Dynamic Warm-Up')]
        check('180 de alto y el nombre de 21 px, entero', all(c['h'] == 180 and c['fs'] == 21 and c['fits'] for c in small), str([[c['name'], c['h'], c['fs'], c['fits']] for c in small]))
        check('el largo, en dos líneas', len(long) == 2 and all(c['two'] for c in long), str(long))
        check('(sin errores de página)', not errs2, str(errs2[:5]))
        pg.context.close()

        print('En inglés')
        errs3 = []
        pg = nv.page(b, path, nv.Library(), errs3, lang='en')
        ev = pg.evaluate
        open_list(pg, 'M')
        en = ev(CARDS)
        ev("A.onDemandShow(0)")
        pg.wait_for_timeout(400)
        hero = ev(HERO)
        mine = {'Advanced', 'Beginner', 'Avanzado', 'Principiante', 'ejercicios', 'series', 'Hombros', 'Pecho'}
        miss = [m for m in ev("[...(window.__i18nMiss||[])]") if any(w in m for w in mine)]
        check('traducido', en and en[0]['tag'] == 'Advanced' and '10 exercises · 34 sets · 70 min' in en[0]['lines'] and 'Biceps · Triceps · Forearms' in en[0]['lines']
              and hero and hero['stats'] == '10 EXERCISES 34 SETS 70 MINUTES', str([en[0]['lines'] if en else None, hero]))
        check('sin frases sin traducir ni traducidas dos veces', not miss and not any(ch in ' '.join(sum((c['lines'] for c in en), [])) for ch in 'ñáéíóú¿«'), str(miss[:5]))
        check('(sin errores de página)', not errs3, str(errs3[:5]))
        pg.context.close()
        b.close()
    print(f'\n{len(passes)} correctas, {len(fails)} fallan')
    if fails:
        print('FALLAN:', *fails, sep='\n  ')
        sys.exit(1)


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'dist', 'pruebas', 'index.html'), sys.argv[2] if len(sys.argv) > 2 else os.path.join(ROOT, 'dist', 'stratafit.html'))
