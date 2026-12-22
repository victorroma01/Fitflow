"""Versión de pruebas (17-12-2026): Perfil → Datos biométricos, más claro y con las medidas dentro, y Ajustes → Estilo
(src/js/profile/biometricos y src/js/profile/tema, README.md; los parches de profile/home, profile/settings y
profile/appearance, en pruebas/parches/11-biometricos.json), en el navegador, con datos sintéticos.
- La app publicada, igual: Perfil con la fila de Medidas y la tarjeta de siempre; Ajustes, «Tema y estilo».
- La versión de pruebas: Perfil sin la fila de Medidas; la tarjeta, cerrada, dice la edad, la altura y el peso (sin datos,
  qué hay dentro); abierta, el sexo en dos botones, la edad, la altura y el peso con su unidad, la actividad y el objetivo con
  lo que significa la elegida (y la lista del sistema encima, transparente), el gasto diario (el total, el metabolismo basal y
  la actividad, los de tdee(), y la barra en proporción) y Medidas, con la fecha de la última, que abre su página.
- Se cambian como siempre (C.bioField): la edad, el sexo y la actividad se guardan, la tarjeta sigue abierta y todo se pone
  al día; un valor imposible se avisa y no se guarda.
- En un móvil de 320 px, los números caben con su unidad y la página no se mueve hacia los lados.
- Ajustes: «Estilo», con «Cristal» o «Clásico» según el elegido y sin el tema; su página se llama Estilo y no repite la
  etiqueta. En inglés, todo traducido. Sin errores de página.

  python3 build.py && python3 build.py --pruebas && python3 tests/biometricos.py [dist/pruebas/index.html] [dist/stratafit.html]
"""
import os
import sys

from playwright.sync_api import sync_playwright

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import nutricion_v5 as nv  # noqa: E402  la página con la cuenta de prueba
from browser import launch  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
passes, fails = [], []
SEED = """(()=>{S.biometrics={sex:'F',age:'34',h:'178',w:'79.5',act:'2',goal:'1'};
  S.measures=[{d:'2026-11-17',v:{ci:86,pe:101}},{d:'2026-12-15',v:{ci:84.5,pe:102}}];saveState();R()})()"""
# Perfil: la fila de Medidas, la tarjeta nueva y lo que dice cerrada
PROFILE = """(()=>{const p=document.querySelector('#app details.bio-panel');
  return {row:!!document.querySelector('#app .link-card[data-a=openMeasures]'),panel:!!p,
    line:p?p.querySelector('summary small').textContent.trim():'',title:p?p.querySelector('summary b').textContent.trim():''}})()"""
OPEN = "(()=>{const p=document.querySelector('#app details.bio-panel');p.open=true;return p.open})()"
# lo que hay dentro de la tarjeta abierta
INSIDE = """(()=>{const p=document.querySelector('#app details.bio-panel');const t=s=>(p.querySelector(s)||{}).textContent;
  const faces=[...p.querySelectorAll('.bio-pick-face')].map(f=>[...f.querySelectorAll('b,small')].map(x=>x.textContent.trim()).join(' · '));
  const sel=[...p.querySelectorAll('.bio-pick-box select')].map(s=>{const a=s.getBoundingClientRect(),b=s.parentNode.querySelector('.bio-pick-face').getBoundingClientRect();
    return {i:s.dataset.i,op:getComputedStyle(s).opacity,cover:Math.abs(a.width-b.width)<1&&Math.abs(a.height-b.height)<1,n:s.options.length,v:s.value}});
  const bar=p.querySelector('.bio-energy-bar i');
  return {open:p.open,sex:[...p.querySelectorAll('.segmented button')].map(b=>[b.dataset.v,b.classList.contains('on')]),
    nums:[...p.querySelectorAll('.bio-num')].map(l=>[l.querySelector('input').dataset.i,l.querySelector('input').value,l.querySelector('i').textContent.trim()]),
    faces,sel,total:t('.bio-energy-total b'),parts:[...p.querySelectorAll('.bio-energy-parts b')].map(b=>b.textContent.trim()),
    bar:bar?parseFloat(bar.style.width):-1,empty:t('.bio-energy-empty')||'',
    measures:(p.querySelector('.bio-measures[data-a=openMeasures] small')||{}).textContent||''}})()"""
ROW = """(A.openSettings(),new Promise(r=>setTimeout(()=>r([...document.querySelectorAll('[data-a=openSettingsPage][data-v=tema]')].map(b=>
  [(b.querySelector('.setting-label')||{}).textContent.trim(),(b.querySelector('.setting-value')||{textContent:''}).textContent.trim()])),400)))"""
PAGE = """(A.openSettingsPage(0,{dataset:{v:'tema'}}),new Promise(r=>setTimeout(()=>r({title:[...document.querySelectorAll('h1,h2,.page-title')].map(h=>h.textContent.trim()).filter(Boolean),
  labels:[...document.querySelectorAll('#app label, #sh label')].map(l=>l.textContent.trim()),glass:document.querySelectorAll('[data-a=glassToggle]').length,
  themes:document.querySelectorAll('[data-a=themeChoose]').length}),400)))"""


def check(name, cond, info=''):
    (passes if cond else fails).append(name)
    print(('  ok   ' if cond else '  FALLA'), name, ('' if cond else str(info)[:700]))


def profile(pg):
    pg.evaluate(SEED)
    pg.evaluate("A.selectTab(3)")
    pg.wait_for_timeout(400)
    return pg.evaluate(PROFILE)


def main(path, prod):
    with sync_playwright() as p:
        b = launch(p)
        errs = []

        print('La app publicada, igual')
        pg = nv.page(b, prod, nv.Library(), errs)
        s = profile(pg)
        check('Perfil, con la fila de Medidas y la tarjeta de siempre', s['row'] and not s['panel'], str(s))
        row = pg.evaluate(ROW)
        check('Ajustes, «Tema y estilo» con el tema y el estilo', row and row[0][0] == 'Tema y estilo' and ' · ' in row[0][1], str(row))
        pg.context.close()

        print('La versión de pruebas: Perfil')
        pg = nv.page(b, path, nv.Library(), errs)
        ev = pg.evaluate
        s = profile(pg)
        check('sin la fila de Medidas: está dentro de Datos biométricos', not s['row'] and s['panel'] and s['title'] == 'Datos biométricos', str(s))
        check('cerrada, dice la edad, la altura y el peso', s['line'] == '34 años · 178 cm · 79.5 kg', str(s))
        ev(OPEN)
        pg.wait_for_timeout(200)
        i = ev(INSIDE)
        check('el sexo, en dos botones, con el elegido marcado', i['sex'] == [['M', False], ['F', True]], str(i['sex']))
        check('la edad, la altura y el peso, con su unidad', i['nums'] == [['age', '34', 'años'], ['h', '178', 'cm'], ['w', '79.5', 'kg']], str(i['nums']))
        check('la actividad y el objetivo dicen la elegida (la actividad, con lo que significa)',
              i['faces'] == ['Moderada · 8.000-10.000 pasos o 3-5 entrenos', 'Mantenimiento'], str(i['faces']))
        check('y la lista del sistema va encima, transparente y del mismo tamaño, con todas las opciones',
              [(x['i'], x['op'], x['cover'], x['n'], x['v']) for x in i['sel']] == [('act', '0', True, 5, '2'), ('goal', '0', True, 4, '1')], str(i['sel']))
        bm, td = [int(x.split()[0]) for x in i['parts']][0], int(i['total'].split()[0])
        act = int(i['parts'][1].split()[0])
        check('el gasto diario: el total, el metabolismo basal y la actividad, que suman el total', td > bm > 0 and act == td - bm and i['parts'][0].endswith('kcal'), str(i))
        check('la barra, en proporción: lo que es metabolismo basal', abs(i['bar'] - 100 * bm / td) < 0.2, str([i['bar'], bm, td]))
        check('Medidas, al final, con la fecha de la última', i['measures'] == 'La última, el 15 de diciembre', i['measures'])

        print('Se cambian como siempre')
        pg.fill('#app details.bio-panel input[data-i=age]', '35')
        pg.dispatch_event('#app details.bio-panel input[data-i=age]', 'change')
        pg.wait_for_timeout(300)
        s2, i2 = ev(PROFILE), ev(INSIDE)
        check('la edad se guarda, la tarjeta sigue abierta y lo de arriba se pone al día',
              ev("S.biometrics.age") == '35' and i2['open'] and s2['line'] == '35 años · 178 cm · 79.5 kg' and int(i2['total'].split()[0]) != td, str([s2, i2['open'], i2['total']]))
        pg.click('#app details.bio-panel .segmented button[data-v=M]')
        pg.wait_for_timeout(300)
        i3 = ev(INSIDE)
        check('el sexo, con un toque', ev("S.biometrics.sex") == 'M' and i3['sex'] == [['M', True], ['F', False]] and i3['open'], str(i3['sex']))
        pg.select_option('#app details.bio-panel select[data-i=act]', '4')
        pg.wait_for_timeout(300)
        i4 = ev(INSIDE)
        check('la actividad: se guarda y la cara dice la nueva, con el gasto al día', ev("S.biometrics.act") == '4' and i4['faces'][0].startswith('Muy alta')
              and int(i4['total'].split()[0]) > int(i3['total'].split()[0]), str([i4['faces'], i4['total'], i3['total']]))
        pg.fill('#app details.bio-panel input[data-i=age]', '5')
        pg.dispatch_event('#app details.bio-panel input[data-i=age]', 'change')
        pg.wait_for_timeout(300)
        toast = ev("(document.querySelector('.toast')||{}).textContent||''")
        check('un valor imposible se avisa y no se guarda', ev("S.biometrics.age") == '35' and 'Escribe un valor entre' in toast, str([ev("S.biometrics.age"), toast]))
        pg.set_viewport_size({'width': 320, 'height': 568})
        ev("S.biometrics={sex:'M',age:'34',h:'178',w:'102.5',act:'2',goal:'1'};R()")
        ev(OPEN)
        pg.wait_for_timeout(300)
        cut = ev("[...document.querySelectorAll('#app .bio-num input')].filter(i=>i.scrollWidth>i.clientWidth).map(i=>i.value)")
        check('en 320 px, los números caben con su unidad y la página no se mueve hacia los lados', cut == [] and ev("document.documentElement.scrollWidth") <= 320, str([cut, ev("document.documentElement.scrollWidth")]))
        pg.set_viewport_size({'width': 390, 'height': 844})
        ev("S.biometrics={};S.measures=[];R()")
        pg.wait_for_timeout(300)
        s5, i5 = ev(PROFILE), ev(INSIDE)
        check('sin datos: qué hay dentro, que falta lo necesario para el gasto y qué son las medidas',
              s5['line'] == 'Edad, altura, peso, actividad, objetivo y medidas' and i5['empty'].startswith('Rellena edad, altura y peso')
              and i5['measures'] == 'Cintura, brazo, pecho… y cómo cambian', str([s5, i5['empty'], i5['measures']]))
        pg.click('#app details.bio-panel .bio-measures')
        pg.wait_for_timeout(500)
        check('Medidas abre su página', ev("!!document.getElementById('f2ms')"), '')

        print('Ajustes → Estilo')
        ev("A.closeSheet&&A.closeSheet()")
        row = ev(ROW)
        g = ev("document.documentElement.classList.contains('glass')")
        check('«Estilo», con el estilo elegido y sin el tema', row and row[0][0] == 'Estilo' and row[0][1] == ('Cristal' if g else 'Clásico'), str([row, g]))
        ev("A.glassToggle(0,{dataset:{v:'0'}})")
        row2 = ev(ROW)
        check('con Clásico, «Clásico»', row2 and row2[0] == ['Estilo', 'Clásico'], str(row2))
        pgs = ev(PAGE)
        check('su página: Estilo, sin elegir el tema y sin repetir «Estilo» encima de Cristal y Clásico',
              'Estilo' in pgs['title'] and 'Estilo' not in pgs['labels'] and 'Tema' not in pgs['labels'] and pgs['glass'] == 2 and pgs['themes'] == 0, str(pgs))
        check('sin errores de página', not errs, str(errs[:5]))
        pg.context.close()

        print('En inglés')
        errs2 = []
        pg = nv.page(b, path, nv.Library(), errs2, lang='en')
        ev = pg.evaluate
        s = profile(pg)
        ev(OPEN)
        pg.wait_for_timeout(200)
        i = ev(INSIDE)
        check('la tarjeta, traducida', s['title'] == 'Body data' and s['line'] == '34 years · 178 cm · 79.5 kg' and i['nums'][0][2] == 'years'
              and i['faces'][0].startswith('Moderate') and i['measures'] == 'Latest: December 15', str([s, i['nums'], i['faces'], i['measures']]))
        txt = ev("document.querySelector('#app details.bio-panel').textContent.replace(/\\s+/g,' ')")
        check('el gasto diario, traducido', 'Estimated daily expenditure' in txt and 'Basal metabolic rate' in txt and 'Using the Mifflin-St Jeor formula' in txt, txt[-300:])
        row = ev(ROW)
        check('Ajustes: «Style»', row and row[0][0] == 'Style' and row[0][1] in ('Glass', 'Classic'), str(row))
        miss = ev("[...(window.__i18nMiss||[])].filter(s=>/biométric|Edad|años|Gasto|Metabolismo|Medidas|última|Estilo/.test(s))")
        check('sin frases sin traducir', not miss and not errs2, str([miss, errs2[:3]]))
        pg.context.close()
        b.close()
    print(f'\n{len(passes)} correctas, {len(fails)} fallan')
    if fails:
        print('FALLAN:', *fails, sep='\n  ')
        sys.exit(1)


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'dist', 'pruebas', 'index.html'), sys.argv[2] if len(sys.argv) > 2 else os.path.join(ROOT, 'dist', 'stratafit.html'))
