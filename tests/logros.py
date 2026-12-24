"""Versión de pruebas (24-12-2026): los logros en el Dashboard, su página con las medallas del propietario y los exclusivos de los días
señalados (src/js/extras/logros, README.md; lo que cambia en dashboard/home, extras/achievements y profile/analysis, en
pruebas/parches/19-logros.json), en el navegador, con la cuenta sintética de las pruebas y la fecha que toque en cada caso.
- La app publicada, igual: los logros en Perfil, con su lista y sus medallas de siempre, y nada de los exclusivos. Con uno guardado desde
  la versión de pruebas (la cuenta es la misma), ni lo cuenta ni lo borra ni falla.
- El Dashboard: debajo de las cuatro cifras, «Logros» y «Ver todos», y la última medalla, con su nombre, su día y cuántas se llevan. Al
  volver a pintar la pestaña no se dibuja otra vez. Sin ninguna, la primera, en gris, y cómo se consigue. La víspera y el día de una
  exclusiva, la línea que lo avisa; cuando ya se tiene, no.
- La página, en dos partes: los 25 permanentes, en el orden del catálogo, los conseguidos con su día y los que faltan en gris, con lo que se
  lleva; y los 14 exclusivos, primero los que se tienen y después los que vienen, por fecha, con un candado y su año en la placa. Arriba, la
  próxima exclusiva. Tocar una abre su ventana, en grande, y al cerrarla el foco vuelve a ella.
- Las medallas: 39 imágenes distintas, en sus dos tamaños, y todas llegan; si una no llega, queda una medalla lisa. En su ventana, la categoría y la
  dificultad, que es su metal.
- Los exclusivos se dan por la fecha de los entrenos (también cardio y WOD, y los de antes), con el día en que fue y el aviso de siempre: cada
  año, el suyo; el 29 de febrero, solo si es bisiesto; y el aniversario, desde el año siguiente al primer entreno. En ningún otro día.
- El análisis mensual los cuenta entre los del mes. En inglés, todo traducido. En 320 px, nada se sale. Sin errores de página.

  python3 build.py && python3 build.py --pruebas && python3 tests/logros.py [dist/pruebas/index.html] [dist/stratafit.html]
"""
import datetime
import json
import os
import re
import sys

from playwright.sync_api import sync_playwright

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import nutricion_v5 as nv  # noqa: E402  la página con la cuenta de prueba
from browser import launch  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
passes, fails = [], []
# lo guardado: siete de siempre y dos exclusivos; el último, Halloween de 2026, el mismo día que «Datos a salvo»
WON = {'e1': '2026-09-02', 'e2': '2026-10-03', 'v1': '2026-10-11', 'p1': '-', 'm1': '2026-10-17', 'e3': '2026-10-30', 'k1': '2026-10-31', 'hal26': '2026-10-31', 'hal25': '2025-10-31'}
# la sección del Dashboard, tal como se ve
CARD = """(()=>{const a=document.getElementById('app'),h=a.querySelector('.medals-head'),c=a.querySelector('.medals-card');if(!c)return null;const t=e=>e?e.textContent.replace(/\\s+/g,' ').trim():'';
  const m=c.querySelector('button'),s=c.querySelector('.medals-soon'),grey=e=>e.querySelector('.medal').classList.contains('off');
  return {title:t(h.querySelector('h2')),all:t(h.querySelector('button')),before:h.previousElementSibling.classList.contains('grid-2'),after:c.nextElementSibling.classList.contains('week-card'),
    name:t(m.querySelector('b')),line:t(m.querySelector('small')),count:t(m.querySelector('.medals-count')),label:m.querySelector('.medals-count').getAttribute('aria-label'),grey:grey(m),
    acts:[h.querySelector('button').dataset.a,m.dataset.a],soon:s?[t(s.querySelector('b')),t(s.querySelector('small')),s.dataset.v]:null}})()"""
# la página
PAGE = """(()=>{const s=document.querySelector('#sh .sheet');if(!s)return null;const t=e=>e?e.textContent.replace(/\\s+/g,' ').trim():'';
  const grid=g=>[...g.querySelectorAll('.medal-cell')].map(c=>{const m=c.querySelector('.medal'),i=m.querySelector('img');return {id:c.dataset.v,name:t(c.querySelector('b')),note:t(c.querySelector('small')),
    bar:c.querySelector('.bar i')?c.querySelector('.bar i').style.width:'',on:!m.classList.contains('off'),lock:!!c.querySelector('small svg'),src:i.getAttribute('src'),art:i.complete&&i.naturalWidth==264&&!m.classList.contains('lost'),year:t(m.querySelector('.medal-year'))}});
  const n=s.querySelector('.medals-next'),g=[...s.querySelectorAll('.medal-grid')];
  return {h1:t(s.querySelector('h1')),heads:[...s.querySelectorAll('.medals-head')].map(h=>[...h.children].map(t)),near:t(s.querySelector('.medals-sum small')),bar:s.querySelector('.medals-sum .bar i').style.width,
    next:[n.dataset.v,...[...n.querySelectorAll('.medals-name>*')].map(t)],usual:grid(g[0]),special:grid(g[1]),grey:getComputedStyle(s.querySelector('.medal.off')).filter,gold:getComputedStyle(g[1]).boxShadow!=getComputedStyle(g[0]).boxShadow,
    wide:s.scrollWidth-s.clientWidth,cut:[...s.querySelectorAll('.medal-cell b,.medals-name b')].filter(b=>b.scrollWidth>b.clientWidth+1).map(t)}})()"""
WINDOW = """(()=>{const d=document.querySelector('#dg .medal-box');if(!d)return null;const t=e=>e?e.textContent.replace(/\\s+/g,' ').trim():'';
  return {first:d.firstElementChild.matches('.medal'),size:d.firstElementChild.offsetWidth,img:[...d.querySelectorAll('.medal img')].map(i=>i.naturalWidth),h:t(d.querySelector('h3')),p:[...d.querySelector('p').childNodes].map(n=>t(n)).filter(Boolean),fact:t(d.querySelector('.medal-fact')),bar:(d.querySelector('.bar i')||{style:{}}).style.width||'',
    b:[...d.querySelectorAll('button')].map(t)}})()"""


def check(name, cond, info=''):
    (passes if cond else fails).append(name)
    print(('  ok   ' if cond else '  FALLA'), name, ('' if cond else str(info)[:900]))


def noon(day):
    """Mediodía de un día (AAAA-MM-DD): el reloj de la página se queda ahí, y los temporizadores siguen."""
    return datetime.datetime.fromisoformat(day + 'T12:00:00+00:00')


def seed(pg, day, logs, won):
    """La cuenta, en el día `day`, con entrenos en las fechas de `logs` y esos logros guardados."""
    pg.clock.set_fixed_time(noon(day))
    pg.evaluate("""([logs,won])=>{S.logs=logs.map(d=>typeof d=='string'?{d,n:'Pecho',v:4000,s:16,m:52,q:7}:d);S.achievements=won;S.measures=[];S.weightLog=[];S.meals={};S.lastBackupDate='2026-10-31';S.recordCount=1;
      sheet();saveState();A.selectTab(2)}""", [logs, won])
    pg.wait_for_timeout(250)


def drawn(pg):
    """Espera a que lleguen todas las medallas de la página (o de la ventana abierta)."""
    nv.until(pg, "document.querySelectorAll('#sh .medal-cell').length&&[...document.querySelectorAll('#sh .medal img,#dg .medal img')].every(i=>i.complete)")


def main(path, prod):
    with sync_playwright() as p:
        b = launch(p)

        print('La app publicada, igual')
        errs0 = []
        pg = nv.page(b, prod, nv.Library(), errs0, width=390)
        ev = pg.evaluate
        seed(pg, '2026-12-24', ['2026-10-31', '2026-12-22', '2026-12-24'], WON)
        check('en el Dashboard no hay logros', ev("!document.querySelector('#app .medals-card')&&!/Ver todos/.test(document.getElementById('app').textContent)"))
        ev("A.openAchievements();sheet();A.selectTab(3)")
        pg.wait_for_timeout(200)
        check('en Perfil, su fila, que no cuenta los exclusivos', '7 de 25 conseguidos' in ev("document.querySelector('#app [data-a=openAchievements]').textContent"), ev("document.querySelector('#app [data-a=openAchievements]').textContent"))
        ev("A.openAchievements()")
        pg.wait_for_timeout(500)
        old = ev("[document.querySelectorAll('#sh .achievement').length,document.querySelectorAll('#sh .medal-cell').length,document.querySelector('#sh svg.medal').getAttribute('viewBox'),JSON.stringify(S.achievements)]")
        check('su página, con la lista de 25 y las medallas de siempre; y los exclusivos guardados siguen ahí', old[:3] == [25, 0, '0 0 64 64'] and json.loads(old[3]).get('hal26') == '2026-10-31' and 'nbu26' not in old[3], str(old))
        code = open(os.path.join(ROOT, prod) if not os.path.isabs(prod) else prod, encoding='utf-8').read()
        check('y en su código no hay nada de esto', 'Nochevieja' not in code and 'medals-card' not in code)
        check('sin errores de página', not errs0, str(errs0[:5]))
        pg.context.close()

        errs = []
        pg = nv.page(b, path, nv.Library(), errs, width=390)
        ev = pg.evaluate

        print('El Dashboard')
        seed(pg, '2026-12-22', ['2026-09-02', '2026-12-22'], WON)
        c = ev(CARD)
        check('debajo de las cuatro cifras y encima de la semana, «Logros» y «Ver todos»', c and c['title'] == 'Logros' and c['all'] == 'Ver todos' and c['before'] and c['after'], str(c))
        check('la última medalla (en el mismo día, la exclusiva), con su día y cuántas se llevan, contando los exclusivos',
              c['name'] == 'Halloween 2026' and c['line'] == '31 de octubre de 2026' and c['count'] == '9' and c['label'] == '9 medallas' and not c['grey'], str(c))
        check('las dos llevan a la página, y sin ninguna exclusiva cerca no hay aviso', c['acts'] == ['openAchievements'] * 2 and c['soon'] is None, str(c))
        same = ev("(()=>{const m=()=>document.querySelector('#app .medals-card .medal'),a=m();R();return a==m()})()")
        check('al volver a pintar la pestaña, la medalla es la misma, sin pedirla otra vez', same)
        seed(pg, '2026-12-22', [], {})
        c = ev(CARD)
        check('sin ninguna, la primera, en gris, y cómo se consigue', c['name'] == 'Primer paso' and c['line'] == 'Registra tu primer entreno' and c['count'] == '0' and c['label'] == '0 medallas' and c['grey'], str(c))
        for day, soon in [('2026-12-23', ['Mañana: Nochebuena 2026', 'Entrena mañana y te llevas su medalla', 'nbu26']), ('2026-12-24', ['Hoy: Nochebuena 2026', 'Entrena hoy y te llevas su medalla', 'nbu26']),
                          ('2026-12-25', ['Hoy: Navidad 2026', 'Entrena hoy y te llevas su medalla', 'nav26']), ('2026-12-26', None), ('2026-12-31', ['Hoy: Nochevieja 2026', 'Entrena hoy y te llevas su medalla', 'nvi26'])]:
            seed(pg, day, ['2026-09-02'], {'e1': '2026-09-02'})
            check(f'el {day[8:]} de diciembre, ' + (soon[0] if soon else 'sin aviso'), ev(CARD)['soon'] == soon, str(ev(CARD)['soon']))
        seed(pg, '2026-12-25', ['2026-09-02', '2026-12-25'], {'e1': '2026-09-02', 'nav26': '2026-12-25'})
        check('cuando ya se tiene, el aviso se va y es la última', ev(CARD)['soon'] is None and ev(CARD)['name'] == 'Navidad 2026', str(ev(CARD)))

        print('Los exclusivos')
        seed(pg, '2026-12-25', ['2026-09-02', '2026-12-23', '2026-12-25'], {'e1': '2026-09-02', 'v1': '2026-09-02', 'p1': '-', 'k1': '-'})
        ev("A.openAchievements();sheet()")  # (al abrir la página se comprueban, como al acabar un entreno)
        pg.wait_for_timeout(2300)
        check('entrenar el día de Navidad da su medalla, con ese día, y avisa como los demás', ev("S.achievements.nav26") == '2026-12-25' and ev("document.getElementById('tt').textContent").strip() == 'Logro: Navidad 2026',
              str([ev("S.achievements"), ev("document.getElementById('tt').textContent")]))
        check('y solo esa: el 23 no es de nadie', sorted(ev("Object.keys(S.achievements)")) == ['e1', 'k1', 'nav26', 'p1', 'v1'], str(ev("S.achievements")))
        check('no se da dos veces', ev("ffPruebas.wonSpecials(S.achievements).length") == 0)
        won = lambda logs: ev("logs=>{const w={},k=S.logs;S.logs=logs.map(d=>typeof d=='string'?{d,n:'x',v:0}:d);const r=ffPruebas.wonSpecials(w).map(x=>x[1]);S.logs=k;return [w,r]}", logs)  # noqa: E731
        w = won([{'d': '2026-01-01', 'n': 'Cardio', 'v': 0, 'k': 'c', 'c': {'km': 5, 'sec': 1800}}, {'d': '2026-01-06', 'n': 'WOD', 'v': 0, 'k': 'w'}])[0]
        check('valen también el cardio y los WOD', w == {'ano26': '2026-01-01', 'rey26': '2026-01-06'}, str(w))
        year = ['2027-01-01', '2027-01-06', '2027-02-14', '2027-03-20', '2027-04-06', '2027-05-01', '2027-06-24', '2027-08-15', '2027-10-31', '2027-12-24', '2027-12-25', '2027-12-31']
        w = won(['2027-07-07'] + year)
        check('un año entero: los doce días, cada uno con el suyo, del primero al último', list(w[0].values()) == year and len(set(w[0])) == 12 and w[1][0] == 'Año Nuevo 2027' and w[1][-1] == 'Nochevieja 2027', str(w))
        w = won(['2025-12-25', '2026-12-25'])[0]
        check('cada año, el suyo (y el segundo es además el aniversario de quien empezó ese día)', w == {'nav25': '2025-12-25', 'nav26': '2026-12-25', 'ani26': '2026-12-25'}, str(w))
        w = [won([d, '2027-07-07'])[0] for d in ('2027-02-28', '2028-02-29')]
        check('el 29 de febrero, solo en los años bisiestos', w[0] == {} and 'bis28' in won(['2027-07-07', '2028-02-29'])[0], str(w))
        w = [won(['2025-10-05', d])[0] for d in ('2025-10-05', '2026-10-04', '2026-10-05', '2028-10-05')] + [won(['2024-02-29', d])[0].get('ani25') for d in ('2025-02-28', '2025-03-01')]
        check('el aniversario, desde el año siguiente al primer entreno; quien empezó un 29 de febrero, el 28', w == [{}, {}, {'ani26': '2026-10-05'}, {'ani28': '2028-10-05'}, '2025-02-28', None], str(w))

        print('La página')
        logs = [f'2026-{m:02}-{d:02}' for m in (9, 10, 11) for d in range(2, 28, 2)] + ['2026-10-31', '2025-10-31']  # (el primero, el 31-10-2025: el de 2026 es también su aniversario)
        seed(pg, '2026-12-24', logs, dict(WON))
        ev("A.openAchievements()")
        drawn(pg)
        s = ev(PAGE)
        check('dos partes, con cuántos se llevan de cada una, y la que más cerca está', s['h1'] == 'Logros' and s['heads'] == [['25 permanentes', '8 conseguidos'], ['14 exclusivos', '3 conseguidos']] and s['bar'] == '32%' and s['near'].startswith('El más cercano: '), str(s))
        check('la próxima exclusiva: hoy, Nochebuena', s['next'] == ['nbu26', 'Hoy', 'Nochebuena 2026', 'Entrena el día de Nochebuena. Solo se consigue ese día.'], str(s['next']))
        u = {x['id']: x for x in s['usual']}
        check('los 25 permanentes, siempre en el orden del catálogo', list(u) == ev("ACHIEVEMENTS.map(x=>x[0])") and len(u) == 25, str(list(u)))
        check('los conseguidos, a color y con su día (o «Conseguido»)', {k for k, x in u.items() if x['on']} == {k for k in ev("S.achievements") if k in u} and u['v2']['on'] and u['e3']['note'] == '30 oct 2026' and u['p1']['note'] == 'Conseguido' and not u['e3']['bar'], str(u))
        check('los que faltan, en gris y con lo que se lleva de cada uno', not u['e4']['on'] and u['e4']['note'] == '41 / 100' and u['e4']['bar'] == '41%' and u['v3']['note'] == '164 / 500 t' and u['c1']['bar'] == '0%' and s['grey'] == 'grayscale(1) opacity(0.35)', str([u['e4'], u['v3'], s['grey']]))
        x = s['special']
        check('los exclusivos, en otra sección: primero los que se tienen, del último al primero, con su fecha', s['gold'] and [(e['id'], e['note'], e['on'], e['lock']) for e in x[:3]] == [('hal26', '31 oct 2026', True, False), ('ani26', '31 oct 2026', True, False), ('hal25', '31 oct 2025', True, False)], str(x[:3]))
        check('y después los 14 que vienen, por fecha, en gris y con un candado (el 29 de febrero, el próximo que hay)', [e['id'] for e in x[3:]] == ['nbu26', 'nav26', 'nvi26', 'ano27', 'rey27', 'val27', 'pri27', 'dep27', 'tra27', 'sjn27', 'ver27', 'hal27', 'ani27', 'bis28']
              and all(e['lock'] and not e['on'] for e in x[3:]) and x[4]['note'] == '25 dic 2026' and x[-1]['note'] == '29 feb 2028', str([(e['id'], e['note']) for e in x[3:]]))
        check('cada exclusivo lleva su año en la placa, y los permanentes, ninguno', all(e['year'] == '20' + e['id'][3:] for e in x) and not any(e['year'] for e in s['usual']), str([(e['id'], e['year']) for e in x]))
        check('nada se corta ni se sale', s['wide'] == 0 and not s['cut'], str([s['wide'], s['cut']]))
        check('39 medallas, todas distintas, y todas llegan', len({e['src'] for e in s['usual'] + x}) == 39 and all(e['art'] for e in s['usual'] + x), str([e['src'] for e in s['usual'] + x if not e['art']]))
        folder = os.path.join(ROOT, 'src', 'assets', 'badges')
        names = {os.path.basename(e['src']) for e in s['usual'] + x}
        check('en sus dos tamaños, y sin que sobre ninguna', all({f for f in os.listdir(os.path.join(folder, k)) if f.endswith('.webp')} == names for k in ('', 'mini')))

        def window(sel):
            pg.click('#sh ' + sel)
            nv.until(pg, "document.querySelector('#dg .medal-box')")
            drawn(pg)
            return ev(WINDOW)
        w = window('.medal-cell[data-v=e4]')
        check('una que falta: en grande, cómo se consigue y cuánto se lleva', w == {'first': True, 'size': 200, 'img': [264, 640], 'h': 'Centenario', 'p': ['Entrenamientos · Platino', '100 entrenos registrados', '41 / 100'], 'fact': '41 / 100', 'bar': '41%', 'b': ['Cerrar']}, str(w))
        pg.click('#dg button')
        pg.wait_for_timeout(400)
        check('se cierra, la página sigue debajo y el foco vuelve a su medalla', ev("!document.querySelector('#dg [role=dialog]')&&!!document.querySelector('#sh .medal-grid')&&(document.activeElement.dataset||{}).v=='e4'"), ev("document.activeElement.outerHTML.slice(0,120)"))
        w = window('.medal-cell[data-v=hal26]')
        check('una conseguida: cuándo (y una exclusiva, a más tamaño, que se ve más grande)', w['img'] == [264, 800] and w['h'] == 'Halloween 2026' and w['fact'] == 'Conseguido el 31 de octubre de 2026' and not w['bar'], str(w))
        pg.go_back()
        pg.wait_for_timeout(500)
        check('«atrás» del sistema la cierra, y no la página', ev("!document.querySelector('#dg [role=dialog]')&&!!document.querySelector('#sh .medal-grid')"))
        w = window('.medal-cell[data-v=ano27]')
        check('una exclusiva que viene: qué día es y cuánto falta', w['h'] == 'Año Nuevo 2027' and w['p'][:2] == ['Edición exclusiva', 'Entrena el primer día del año.'] and w['fact'] == 'viernes, 1 de enero · En 8 días', str(w))
        pg.click('#dg button')
        pg.wait_for_timeout(300)

        print('Una imagen que no llega')
        lost = """async()=>{const wait=ms=>new Promise(r=>setTimeout(r,ms)),a=document.querySelector('#sh .medal-cell[data-v=e1] .medal');a.querySelector('img').src='assets/badges/mini/no-esta.webp';
          A.openMedal(0,{dataset:{v:'e2'}});const b=document.querySelector('#dg .medal');b.querySelectorAll('img')[1].src='assets/badges/no-esta.webp';for(let i=0;i<40&&(!a.classList.contains('lost')||b.querySelectorAll('img').length>1);i++)await wait(50);
          return [a.className,getComputedStyle(a.querySelector('img')).visibility,getComputedStyle(a,'::before').borderRadius,b.className,b.querySelectorAll('img').length]}"""
        w = ev(lost)
        check('sin la de la cuadrícula, una medalla lisa; sin la grande, queda la pequeña', w == ['medal lost', 'hidden', '50%', 'medal', 1], str(w))
        ev("document.querySelector('#dg button').click();sheet()")
        errs[:] = [e for e in errs if '404' not in e and 'no-esta' not in e]  # (el aviso del navegador por las dos que faltan a propósito)

        print('Una cuenta sin ningún entreno')
        seed(pg, '2026-12-22', [], {})
        ev("A.openAchievements()")
        s = ev(PAGE)
        check('los 14 exclusivos también, y el aniversario, el último y sin fecha', s['heads'] == [['25 permanentes', '2 conseguidos'], ['14 exclusivos', '0 conseguidos']] and s['special'][-1]['id'] == 'ani27' and s['special'][-1]['note'] == 'El día de tu primer entreno', str([s['heads'], s['special'][-1]]))
        w = window('.medal-cell[data-v=ani27]')
        check('y su ventana lo dice', w['h'] == 'Tu aniversario 2027' and w['fact'] == 'El día de tu primer entreno', str(w))
        pg.click('#dg button')
        pg.wait_for_timeout(300)

        print('El análisis mensual')
        ev("sheet()")
        seed(pg, '2027-01-02', ['2026-10-31', '2026-12-22', '2026-12-25', '2026-12-31'], {'e1': '2026-10-31', 'nav26': '2026-12-25', 'nvi26': '2026-12-31', 'e2': '2026-12-22'})
        ev("A.openAnalysis()")
        nv.until(pg, "document.querySelector('#sh [data-a=analysisMonth]')")
        for _ in range(3):  # (hasta llegar a diciembre)
            if 'Logros conseguidos' in ev("document.querySelector('#sh').textContent"):
                break
            ev("document.querySelector('#sh [data-a=analysisMonth]').click()")
            pg.wait_for_timeout(500)
        got = ev("(e=>e?e.nextElementSibling.textContent:'')([...document.querySelectorAll('#sh .analysis-ranking small')].find(x=>x.textContent=='Logros conseguidos'))")
        check('cuenta los exclusivos entre los del mes', set(got.split(' · ')) == {'Navidad 2026', 'Nochevieja 2026', 'Constancia'}, got)
        check('sin errores de página', not errs, str(errs[:5]))
        pg.context.close()

        print('En 320 px y sin animaciones')
        errs2 = []
        pg = nv.page(b, path, nv.Library(), errs2, width=320)
        ev = pg.evaluate
        seed(pg, '2026-12-24', logs, dict(WON))
        c = ev("(()=>{const e=document.querySelector('#app .medals-card');return [document.documentElement.scrollWidth-innerWidth,[...e.querySelectorAll('b')].filter(b=>b.scrollWidth>b.clientWidth+1).length]})()")
        check('el Dashboard cabe', c == [0, 0], str(c))
        ev("A.openAchievements()")
        drawn(pg)
        s = ev(PAGE)
        check('la página también, con todos los nombres enteros', s['wide'] == 0 and not s['cut'] and len(s['usual']) == 25, str([s['wide'], s['cut']]))
        check('sin errores de página', not errs2, str(errs2[:5]))
        pg.context.close()

        print('En inglés')
        errs3 = []
        pg = nv.page(b, path, nv.Library(), errs3, width=390, lang='en')
        ev = pg.evaluate
        seed(pg, '2026-12-24', logs, dict(WON))
        c = ev(CARD)
        check('el Dashboard', c['title'] == 'Achievements' and c['all'] == 'See all' and c['name'] == 'Halloween 2026' and c['line'] == 'October 31, 2026' and c['label'] == '9 medals'
              and c['soon'] == ['Today: Christmas Eve 2026', 'Work out today and its medal is yours', 'nbu26'], str(c))
        ev("A.openAchievements()")
        drawn(pg)
        s = ev(PAGE)
        check('la página', s['heads'] == [['25 permanent', '8 earned'], ['14 exclusive', '3 earned']] and s['near'].startswith('Closest: '), str([s['heads'], s['near']]))
        check('con los días señalados', [x['name'] for x in s['special'][3:]] == ['Christmas Eve', 'Christmas', "New Year's Eve", "New Year's Day", "Three Kings' Day", "Valentine's Day", 'First Day of Spring', 'Day of Sport', "Workers' Day", 'Midsummer', 'High Summer', 'Halloween', 'Your Anniversary', 'Leap Day']
              and s['next'] == ['nbu26', 'Today', 'Christmas Eve 2026', 'Work out on Christmas Eve. You can only earn it that day.'], str([s['special'], s['next']]))
        w = [ev(f"(A.openMedal(0,{{dataset:{{v:'{i}'}}}}),{WINDOW})") for i in ('ani27', 'hal26', 'e4')]
        check('y sus ventanas', w[0]['h'] == 'Your Anniversary 2027' and w[0]['p'][:2] == ['Exclusive edition', 'Work out on the same date as your very first workout.'], str(w[0]))
        check('(conseguida y por conseguir)', w[1]['fact'] == 'Earned on October 31, 2026' and w[1]['p'][1] == 'Work out on Halloween.' and w[2]['p'][0] == 'Workouts · Platinum' and w[2]['b'] == ['Close'], str(w[1:]))
        mine = set(re.findall(r'^  "((?:[^"\\]|\\.)*)": "', open(os.path.join(ROOT, 'src', 'js', 'i18n', 'en-logros.js'), encoding='utf-8').read(), re.M))
        miss = [m for m in ev("[...(window.__i18nMiss||[])]") if m in mine or re.search('[ñ¿«]', m) and 'medalla' in m]
        check('sin frases sin traducir', not miss, str(miss[:5]))
        check('sin errores de página', not errs3, str(errs3[:5]))
        pg.context.close()
        b.close()
    print(f'\n{len(passes)} correctas, {len(fails)} fallan')
    if fails:
        print('FALLAN:', *fails, sep='\n  ')
        sys.exit(1)


if __name__ == '__main__':
    a = sys.argv[1:]
    main(a[0] if a else 'dist/pruebas/index.html', a[1] if len(a) > 1 else 'dist/stratafit.html')
