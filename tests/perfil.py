"""Versión de pruebas (22-12-2026): Perfil, más simple e intuitivo, y Datos biométricos en su página, con las medidas dentro
(src/js/profile/perfil/README.md; pruebas/parches/11-perfil.json). También Ajustes → Estilo (src/js/profile/tema). En el
navegador, con datos sintéticos.
- La app publicada, igual: Perfil con sus filas y sus tarjetas desplegables; Ajustes, «Tema y estilo» y sin exportar los datos.
- Perfil: cabe en una pantalla (390 × 844), sin nada que desplegar. La ficha dice el usuario, sus entrenos y desde cuándo, y la
  edad, la altura y el peso (sin alguno, qué falta); las filas, sus cifras y sus avisos. Todo lleva a su sitio, también lo del
  admin, que solo ve él. El plan no sale, ni con programa ni sin él: se ve y se cambia en Workout.
- La foto: sin ella, el consentimiento de siempre y el selector del móvil; con ella, se pregunta si cambiarla o quitarla.
- Datos biométricos: los datos, con su unidad y lo que significa la actividad elegida; el gasto diario, con la barra en
  proporción, y Medidas. Se guardan como siempre (C.bioField), la página se pone al día sin moverse, un valor imposible se avisa
  y no se guarda, y la «←» de cada página vuelve a la anterior. En 320 px, los números caben y nada se sale por los lados.
- Ajustes: «Exportar datos (CSV)», que vuelve a Ajustes; y «Estilo», con «Cristal» o «Clásico» según el elegido y sin el tema.
- En inglés, todo traducido. Sin errores de página.

  python3 build.py && python3 build.py --pruebas && python3 tests/perfil.py [dist/pruebas/index.html] [dist/stratafit.html]
"""
import os
import sys
import time

from playwright.sync_api import sync_playwright

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import nutricion_v5 as nv  # noqa: E402  la página con la cuenta de prueba
from browser import launch  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PHOTO = os.path.join(ROOT, 'src', 'img', 'day', 'hombros.jpg')
passes, fails = [], []
# con todos los logros que dan estos datos ya conseguidos: si faltara uno, su aviso saldría a los 4 s, encima del que se esté mirando
SEED = """(()=>{S.biometrics={sex:'F',age:'34',h:'178',w:'79.5',act:'2',goal:'1'};
  S.measures=[{d:'2026-11-17',v:{ci:86,pe:101}},{d:'2026-12-15',v:{ci:84.5,pe:102}}];
  S.logs=[...Array(42)].map((_,i)=>({d:new Date(Date.UTC(2025,9,5)+i*3*864e5).toISOString().slice(0,10),n:'Pecho',v:4000,s:16,m:52,q:7}));
  S.achievements=Object.fromEntries(ACHIEVEMENTS.filter((x,i)=>i<8||x[0]=='m1').map(x=>[x[0],Date.now()]));saveState();R()})()"""
# Perfil, tal como se ve
PROFILE = """(()=>{const a=document.getElementById('app');const t=(s,r)=>{const e=(r||a).querySelector(s);return e?e.textContent.replace(/\\s+/g,' ').trim():''};
  return {h1:t('.page-head h1'),folds:a.querySelectorAll('details').length,scroll:document.documentElement.scrollHeight-innerHeight,
    settings:t('.page-head [data-a=openSettings]'),name:t('.pf-name b'),line:t('.pf-name small'),role:t('.pf-role'),photo:!!a.querySelector('.pf-photo img'),
    figures:[...a.querySelectorAll('.pf-figures>span')].map(f=>f.textContent.trim()),body:t('.pf-open'),todo:!!a.querySelector('.pf-todo'),
    plan:a.querySelectorAll('[data-a=openPrograms],.hero').length,
    rows:[...a.querySelectorAll('.pf-rows .setting-row')].map(r=>[r.dataset.a,t('.setting-label',r),t('.setting-value',r)]),brand:t('.brand')}})()"""
# la página Datos biométricos
BODY = """(()=>{const p=document.getElementById('bodyp');if(!p)return null;const t=s=>(p.querySelector(s)||{}).textContent;
  const faces=[...p.querySelectorAll('.bio-pick-face')].map(f=>[...f.querySelectorAll('b,small')].map(x=>x.textContent.trim()).join(' · '));
  const sel=[...p.querySelectorAll('.bio-pick-box select')].map(s=>{const a=s.getBoundingClientRect(),b=s.parentNode.querySelector('.bio-pick-face').getBoundingClientRect();
    return {i:s.dataset.i,op:getComputedStyle(s).opacity,cover:Math.abs(a.width-b.width)<1&&Math.abs(a.height-b.height)<1,n:s.options.length,v:s.value}});
  const bar=p.querySelector('.bio-energy-bar i');
  return {sex:[...p.querySelectorAll('.segmented button')].map(b=>[b.dataset.v,b.classList.contains('on')]),
    nums:[...p.querySelectorAll('.bio-num')].map(l=>[l.querySelector('input').dataset.i,l.querySelector('input').value,l.querySelector('i').textContent.trim()]),
    cut:[...p.querySelectorAll('.bio-num input')].filter(i=>i.scrollWidth>i.clientWidth).map(i=>i.value),
    faces,sel,total:t('.bio-energy-total b')||'',parts:[...p.querySelectorAll('.bio-energy-parts b')].map(b=>b.textContent.trim()),
    bar:bar?parseFloat(bar.style.width):-1,empty:t('.bio-energy-empty')||'',measures:t('[data-a=openMeasures] small')||''}})()"""
TITLE = "(document.querySelector('#sh h1')||{textContent:''}).textContent.trim()"
DIALOG = "(()=>{const d=document.querySelector('#dg [role=dialog]');return d?[d.querySelector('h3').textContent.trim(),...[...d.querySelectorAll('button')].map(b=>b.textContent.trim())]:[]})()"
SETTINGS = """(A.openSettings(),new Promise(r=>setTimeout(()=>r([...document.querySelectorAll('#sh .setting-row')].map(b=>
  [b.dataset.a+(b.dataset.v?':'+b.dataset.v:''),(b.querySelector('.setting-label')||{textContent:''}).textContent.trim(),(b.querySelector('.setting-value')||{textContent:''}).textContent.trim()])),400)))"""
STYLE_PAGE = """(A.openSettingsPage(0,{dataset:{v:'tema'}}),new Promise(r=>setTimeout(()=>r({title:[...document.querySelectorAll('h1,h2,.page-title')].map(h=>h.textContent.trim()).filter(Boolean),
  labels:[...document.querySelectorAll('#app label, #sh label')].map(l=>l.textContent.trim()),glass:document.querySelectorAll('[data-a=glassToggle]').length,
  themes:document.querySelectorAll('[data-a=themeChoose]').length}),400)))"""
ADMIN = """(()=>{account.it='x.'+btoa(JSON.stringify({role:'admin'}))+'.x';
  S.reports=[{id:'a-1',k:'f',a:'x',t:'x',ca:1,s:1,st:'v',rp:'ok',ra:2}];R()})()"""


def check(name, cond, info=''):
    (passes if cond else fails).append(name)
    print(('  ok   ' if cond else '  FALLA'), name, ('' if cond else str(info)[:700]))


def wait(pg, js, secs=6):
    """Espera a que js dé algo verdadero y lo devuelve (la CSP de la app no deja usar wait_for_function)."""
    end = time.time() + secs
    while time.time() < end:
        v = pg.evaluate(js)
        if v:
            return v
        pg.wait_for_timeout(60)
    return pg.evaluate(js)


def profile(pg):
    pg.evaluate(SEED)
    pg.evaluate("A.selectTab(3)")
    pg.wait_for_timeout(500)
    return pg.evaluate(PROFILE)


def back(pg):
    """Toca la «←» de la página abierta."""
    pg.click('#sh [aria-label=Volver]')
    pg.wait_for_timeout(450)


def main(path, prod):
    with sync_playwright() as p:
        b = launch(p)
        errs = []

        print('La app publicada, igual')
        pg = nv.page(b, prod, nv.Library(), errs)
        pg.evaluate(SEED)
        pg.evaluate("A.selectTab(3)")
        pg.wait_for_timeout(400)
        old = pg.evaluate("""[...document.querySelectorAll('#app .link-card')].map(b=>b.dataset.a).concat(['desplegables: '+document.querySelectorAll('#app details.card').length,
          'ficha nueva: '+document.querySelectorAll('#app .pf-card').length])""")
        check('Perfil, con sus filas y sus dos tarjetas desplegables', all(x in old for x in ['openMeasures', 'openAchievements', 'openAnalysis', 'openCsvExport', 'openMyReports', 'openSettings',
              'desplegables: 2', 'ficha nueva: 0']), str(old))
        rows = pg.evaluate(SETTINGS)
        style = next((r for r in rows if r[0] == 'openSettingsPage:tema'), ['', '', ''])
        check('Ajustes, con «Tema y estilo» (el tema y el estilo) y sin exportar los datos', style[1] == 'Tema y estilo' and ' · ' in style[2] and not any(r[0] == 'openCsvExport' for r in rows), str(rows))
        pg.context.close()

        print('Perfil')
        pg = nv.page(b, path, nv.Library(), errs)
        ev = pg.evaluate
        s = profile(pg)
        check('cabe en una pantalla y no hay nada que desplegar', s['h1'] == 'Perfil' and s['scroll'] <= 0 and s['folds'] == 0, str(s))
        check('la ficha: el usuario, sus entrenos y desde cuándo', s['name'] == 'Prueba' and s['line'] == '42 entrenos desde octubre de 2025' and s['role'] == '', str(s))
        check('y la edad, la altura y el peso, que llevan a los datos', s['figures'] == ['34años', '178cm', '79.5kg'] and s['body'] == 'Datos biométricos y medidas' and not s['todo'], str(s))
        name = ev("PROGRAM_NAMES[S.program]")
        check('sin el plan, que se ve y se cambia en Workout', s['plan'] == 0 and name and name not in ev("document.getElementById('app').textContent"), str([s['plan'], name]))
        check('las filas: los logros, el análisis y los fallos y sugerencias, sin Administración',
              s['rows'] == [['openAchievements', 'Logros', '9 de 25'], ['openAnalysis', 'Análisis mensual', ''], ['openMyReports', 'Fallos y sugerencias', '']], str(s['rows']))
        for sel, title in [('.page-head [data-a=openSettings]', 'Ajustes'), ('.pf-rows [data-a=openAchievements]', 'Logros'),
                           ('.pf-rows [data-a=openAnalysis]', 'Análisis mensual'), ('.pf-rows [data-a=openMyReports]', 'Fallos y sugerencias'), ('.pf-body', 'Datos biométricos')]:
            pg.click('#app ' + sel)
            got = wait(pg, TITLE)
            check('se toca y abre ' + title, got == title, got)
            ev("A.closeSheet()")
            pg.wait_for_timeout(400)

        ev("A.openReport()")
        pg.wait_for_timeout(400)
        off = ev("""[...document.querySelectorAll('.report-kinds .chip')].map(c=>{const g=document.createRange();g.selectNodeContents(c);
          const t=g.getBoundingClientRect(),r=c.getBoundingClientRect();return Math.round((t.left-r.left)-(r.right-t.right))})""")
        check('en un aviso nuevo, las tres opciones van centradas', len(off) == 3 and all(abs(x) <= 2 for x in off), str(off))
        ev("A.closeSheet()")
        pg.wait_for_timeout(400)

        print('Según la cuenta')
        ev("S.logs=S.logs.slice(0,1);R()")
        one = ev(PROFILE)['line']
        ev("S.measures=[];S.logs=[{d:new Date(Date.now()-864e5).toISOString().slice(0,10),n:'Pecho',v:1,s:1,m:1}];R()")
        now = ev(PROFILE)
        ev("S.logs=[];S.biometrics.h='';S.noProgram=1;R()")
        new = ev(PROFILE)
        check('con un entreno, en singular; de este año, sin el año', one == '1 entreno, en octubre de 2025' and now['line'].startswith('1 entreno, en ') and '20' not in now['line'], str([one, now['line']]))
        check('recién empezado, el análisis dice desde cuándo se verá', now['rows'][1][1].startswith('Análisis mensualDesde el '), str(now['rows']))
        check('sin entrenos y sin algún dato: lo dice, y qué falta', new['line'] == 'Aún sin entrenos' and new['figures'] == ['34años', '—cm', '79.5kg'] and new['todo']
              and new['body'] == 'Completa tus datos biométricos', str(new))
        check('sin programa, tampoco lo pide; y el análisis, tras el primer mes', new['plan'] == 0 and new['rows'][1][1] == 'Análisis mensualTras tu primer mes de uso', str(new))
        ev("delete S.noProgram;R()")
        ev(ADMIN)
        adm = ev(PROFILE)
        check('el admin: lo dice su ficha, tiene su fila y también cabe en la pantalla', adm['role'] == 'Administrador' and adm['rows'][3][:2] == ['openAdmin', 'Administración'] and adm['folds'] == 0, str(adm))
        check('y las respuestas nuevas se avisan', adm['rows'][2][1] == 'Fallos y sugerencias1 respuesta nueva', str(adm['rows']))
        pg.context.close()

        print('La foto')
        pg = nv.page(b, path, nv.Library(), errs)
        ev = pg.evaluate
        profile(pg)
        pg.click('#app .pf-photo')
        ask = wait(pg, DIALOG)
        check('la primera vez, el consentimiento', ask == ['Foto de perfil', 'Cancelar', 'Aceptar y elegir'], str(ask))
        with pg.expect_file_chooser() as fc:
            pg.click('#dg button:has-text("Aceptar y elegir")')
        fc.value.set_files(PHOTO)
        check('se elige y se ve en la ficha', bool(wait(pg, "!!document.querySelector('#app .pf-photo img')")) and ev("/^data:image\\/jpeg/.test(S.profile.img)"), ev("String(S.profile.img).slice(0,30)"))
        pg.click('#app .pf-photo')
        ask = wait(pg, DIALOG)
        check('con ella puesta, se pregunta qué hacer', ask == ['Foto de perfil', 'Cancelar', 'Quitar', 'Cambiar'], str(ask))
        with pg.expect_file_chooser() as fc:
            pg.click('#dg button:has-text("Cambiar")')
        check('«Cambiar» abre el selector, vacío, para poder elegir la misma', ev("document.getElementById('avf').value") == '', ev("document.getElementById('avf').value"))
        fc.value.set_files(PHOTO)
        pg.wait_for_timeout(300)
        pg.click('#app .pf-photo')
        wait(pg, DIALOG)
        pg.click('#dg button:has-text("Quitar")')
        pg.wait_for_timeout(300)
        ask = wait(pg, DIALOG)
        pg.click('#dg button:has-text("Quitar")')
        pg.wait_for_timeout(300)
        check('«Quitar» lo confirma y la quita', ask and ask[0] == '¿Quitar la foto?' and ev("!S.profile.img&&!document.querySelector('#app .pf-photo img')"), str(ask))

        print('Datos biométricos, en su página')
        pg.click('#app .pf-body')
        wait(pg, BODY)
        pg.wait_for_timeout(400)
        i = ev(BODY)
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
        check('Medidas, con la fecha de la última', i['measures'] == 'La última, el 15 de diciembre', i['measures'])

        print('Se cambian como siempre')
        pg.fill('#bodyp input[data-i=age]', '35')
        pg.press('#bodyp input[data-i=age]', 'Tab')
        pg.wait_for_timeout(300)
        i2 = ev(BODY)
        check('la edad se guarda, la página sigue abierta y el gasto se pone al día', ev("S.biometrics.age") == '35' and i2 and i2['nums'][0][1] == '35' and int(i2['total'].split()[0]) != td, str(i2))
        check('y el foco sigue en su sitio (el campo siguiente)', ev("document.activeElement.dataset.i") == 'h', ev("document.activeElement.outerHTML.slice(0,120)"))
        pg.click('#bodyp .segmented button[data-v=M]')
        pg.wait_for_timeout(300)
        i3 = ev(BODY)
        check('el sexo, con un toque', ev("S.biometrics.sex") == 'M' and i3['sex'] == [['M', True], ['F', False]], str(i3['sex']))
        pg.select_option('#bodyp select[data-i=act]', '4')
        pg.wait_for_timeout(300)
        i4 = ev(BODY)
        check('la actividad: se guarda y la cara dice la nueva, con el gasto al día', ev("S.biometrics.act") == '4' and i4['faces'][0].startswith('Muy alta')
              and int(i4['total'].split()[0]) > int(i3['total'].split()[0]), str([i4['faces'], i4['total'], i3['total']]))
        pg.fill('#bodyp input[data-i=age]', '5')
        pg.press('#bodyp input[data-i=age]', 'Tab')
        wait(pg, "!!document.querySelector('.toast')")
        toast = ev("(document.querySelector('.toast')||{}).textContent||''")
        check('un valor imposible se avisa y no se guarda', ev("S.biometrics.age") == '35' and 'Escribe un valor entre' in toast and ev(BODY)['nums'][0][1] == '35', str([ev("S.biometrics.age"), toast]))
        pg.click('#bodyp [data-a=openMeasures]')
        check('Medidas abre su página', wait(pg, TITLE) and wait(pg, "!!document.getElementById('f2ms')"), ev(TITLE))
        pg.wait_for_timeout(400)
        back(pg)
        check('y su «←» vuelve a Datos biométricos', ev(TITLE) == 'Datos biométricos', ev(TITLE))
        back(pg)
        s6 = ev(PROFILE)
        check('la de Datos biométricos, a Perfil, con lo nuevo en la ficha', not ev("!!document.querySelector('#sh .sheet')") and s6['figures'] == ['35años', '178cm', '79.5kg'], str(s6))
        ev("S.biometrics={};S.measures=[];R();A.openBody()")
        pg.wait_for_timeout(400)
        i5 = ev(BODY)
        check('sin datos: qué falta para calcular el gasto y qué son las medidas', i5['empty'].startswith('Rellena edad, altura y peso') and i5['measures'] == 'Cintura, brazo, pecho… y cómo cambian', str(i5))
        ev("A.closeSheet()")
        pg.set_viewport_size({'width': 320, 'height': 568})
        ev("S.biometrics={sex:'M',age:'34',h:'178',w:'102.5',act:'2',goal:'1'};R();A.openBody()")
        pg.wait_for_timeout(400)
        wide = ev("(p=>p.scrollWidth-p.clientWidth)(document.querySelector('#sh .sheet'))")
        check('en 320 px, los números caben con su unidad y la página no se mueve hacia los lados', ev(BODY)['cut'] == [] and wide <= 0, str([ev(BODY)['cut'], wide]))
        ev("A.closeSheet()")
        pg.set_viewport_size({'width': 390, 'height': 844})
        pg.wait_for_timeout(300)

        print('Ajustes')
        rows = ev(SETTINGS)
        ids = [r[0] for r in rows]
        check('«Exportar datos (CSV)», junto a la copia de seguridad', 'openCsvExport' in ids and ids.index('openCsvExport') == ids.index('openBackup') + 1, str(rows))
        pg.click('#sh [data-a=openCsvExport]')
        check('abre su página', wait(pg, "%s=='Exportar datos'" % TITLE), ev(TITLE))
        pg.wait_for_timeout(400)
        back(pg)
        check('y su «←» vuelve a Ajustes', ev(TITLE) == 'Ajustes', ev(TITLE))
        g = ev("document.documentElement.classList.contains('glass')")
        row = next((r for r in rows if r[0] == 'openSettingsPage:tema'), ['', '', ''])
        check('«Estilo», con el estilo elegido y sin el tema', row[1] == 'Estilo' and row[2] == ('Cristal' if g else 'Clásico'), str([row, g]))
        ev("A.glassToggle(0,{dataset:{v:'0'}})")
        row = next((r for r in ev(SETTINGS) if r[0] == 'openSettingsPage:tema'), ['', '', ''])
        check('con Clásico, «Clásico»', row[1:] == ['Estilo', 'Clásico'], str(row))
        pgs = ev(STYLE_PAGE)
        check('su página: Estilo, sin elegir el tema y sin repetir «Estilo» encima de Cristal y Clásico',
              'Estilo' in pgs['title'] and 'Estilo' not in pgs['labels'] and 'Tema' not in pgs['labels'] and pgs['glass'] == 2 and pgs['themes'] == 0, str(pgs))
        ev("A.closeSheet()")
        pg.wait_for_timeout(400)
        s7 = ev(PROFILE)
        check('con Clásico, Perfil también cabe en una pantalla', s7['scroll'] <= 0 and s7['folds'] == 0, str(s7['scroll']))
        check('sin errores de página', not errs, str(errs[:5]))
        pg.context.close()

        print('En inglés')
        errs2 = []
        pg = nv.page(b, path, nv.Library(), errs2, lang='en')
        ev = pg.evaluate
        s = profile(pg)
        check('Perfil, traducido', s['h1'] == 'Profile' and s['settings'] == 'Settings' and s['line'] == '42 workouts since October 2025' and s['figures'][0] == '34years' and s['body'] == 'Body data and measurements'
              and [r[1] for r in s['rows']] == ['Achievements', 'Monthly analysis', 'Bugs and suggestions'] and s['rows'][0][2] == '9 of 25', str(s))
        ev("A.openBody()")
        pg.wait_for_timeout(400)
        i = ev(BODY)
        check('Datos biométricos, traducido', ev(TITLE) == 'Body data' and i['nums'][0][2] == 'years' and i['faces'][0].startswith('Moderate') and i['measures'] == 'Latest: December 15', str([i['nums'], i['faces'], i['measures']]))
        txt = ev("document.getElementById('bodyp').textContent.replace(/\\s+/g,' ')")
        check('y su gasto diario', all(x in txt for x in ['calculate your daily expenditure', 'Estimated daily expenditure', 'Basal metabolic rate', 'Using the Mifflin-St Jeor formula']), txt[-400:])
        rows = ev(SETTINGS)
        row = next((r for r in rows if r[0] == 'openSettingsPage:tema'), ['', '', ''])
        check('Ajustes: «Style» y «Export data (CSV)»', row[1] == 'Style' and row[2] in ('Glass', 'Classic') and any(r[0] == 'openCsvExport' and 'CSV' in r[1] and 'Export' in r[1] for r in rows), str(rows))
        ev("S.biometrics={};S.logs=[];S.measures=[];S.noProgram=1;S.tab=3;A.closeSheet();R()")
        pg.wait_for_timeout(400)
        s = ev(PROFILE)
        check('y la cuenta nueva', s['line'] == 'No workouts yet' and s['body'] == 'Complete your body data' and s['rows'][1][1] == 'Monthly analysisAfter your first month of use', str(s))
        miss = ev("[...(window.__i18nMiss||[])].filter(s=>/biométric|Edad|años|Gasto|Metabolismo|Medidas|última|Estilo|entreno|programa|Desde|Tras|foto/.test(s))")
        check('sin frases sin traducir', not miss and not errs2, str([miss, errs2[:3]]))
        pg.context.close()
        b.close()
    print(f'\n{len(passes)} correctas, {len(fails)} fallan')
    if fails:
        print('FALLAN:', *fails, sep='\n  ')
        sys.exit(1)


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'dist', 'pruebas', 'index.html'), sys.argv[2] if len(sys.argv) > 2 else os.path.join(ROOT, 'dist', 'stratafit.html'))
