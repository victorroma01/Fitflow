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
- La celebración (extras/logros/celebracion): al acabar un entreno en un día señalado, su medalla en grande encima del resumen; las de otros días solo
  avisan. De las permanentes, la más difícil de las que se ganen a la vez. Si son dos, una detrás de otra; lo demás se dice al cerrar. Con un entreno en
  marcha, espera. Se repite desde la ventana de una que ya se tiene. Las demás pruebas van sin ella (tests/init.js), que si no, el 25 de diciembre fallarían.
- Su escena (extras/logros/escena): ocupa la pantalla, a la resolución del móvil, y deja de pintar sola. Al acabar, lo que se ve es la imagen de la medalla,
  en su sitio. Un toque la gira, y vuelve de frente; al girar es un disco rígido, que no se dobla. Al girar el móvil se vuelve a colocar. Si se pierde la memoria de la tarjeta, sin WebGL 2 o con menos
  movimiento, la medalla quieta. Al cerrarla no queda nada, ni el lienzo ni su memoria. (Donde el navegador de la prueba no tiene WebGL 2, solo la quieta.)
- El análisis mensual los cuenta entre los del mes. En inglés, todo traducido. En 320 px, nada se sale. Sin errores de página.

  python3 build.py && python3 build.py --pruebas && python3 tests/logros.py [dist/pruebas/index.html] [dist/stratafit.html]
"""
import base64
import datetime
import io
import json
import os
import re
import sys

from PIL import Image
from playwright.sync_api import sync_playwright

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import nutricion_v5 as nv  # noqa: E402  la página con la cuenta de prueba
from browser import capture, launch  # noqa: E402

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
    bar:c.querySelector('.bar i')?c.querySelector('.bar i').style.width:'',on:!m.classList.contains('off'),lock:!!c.querySelector('small svg'),src:i.getAttribute('src'),art:i.complete&&i.naturalWidth==264&&!m.classList.contains('lost'),year:(m.querySelector('.medal-year')||{dataset:{year:''}}).dataset.year}});
  const n=s.querySelector('.medals-next'),g=[...s.querySelectorAll('.medal-grid')];
  return {h1:t(s.querySelector('h1')),heads:[...s.querySelectorAll('.medals-head')].map(h=>[...h.children].map(t)),near:t(s.querySelector('.medals-sum small')),bar:s.querySelector('.medals-sum .bar i').style.width,
    next:[n.dataset.v,...[...n.querySelectorAll('.medals-name>*')].map(t)],usual:grid(g[0]),special:grid(g[1]),grey:getComputedStyle(s.querySelector('.medal.off')).filter,gold:getComputedStyle(g[1]).boxShadow!=getComputedStyle(g[0]).boxShadow,
    wide:s.scrollWidth-s.clientWidth,cut:[...s.querySelectorAll('.medal-cell b,.medals-name b')].filter(b=>b.scrollWidth>b.clientWidth+1).map(t)}})()"""
WINDOW = """(()=>{const d=document.querySelector('#dg .medal-box');if(!d)return null;const t=e=>e?e.textContent.replace(/\\s+/g,' ').trim():'';
  return {first:d.firstElementChild.matches('.medal'),size:d.firstElementChild.offsetWidth,img:[...d.querySelectorAll('.medal img')].map(i=>i.naturalWidth),h:t(d.querySelector('h3')),p:[...d.querySelector('p').childNodes].map(n=>t(n)).filter(Boolean),fact:t(d.querySelector('.medal-fact')),bar:(d.querySelector('.bar i')||{style:{}}).style.width||'',
    b:[...d.querySelectorAll('button')].map(t)}})()"""


# la celebración, si está en la pantalla
PARTY = """(()=>{const d=document.querySelector('#dg .party');if(!d)return null;const t=e=>e?e.textContent.replace(/\\s+/g,' ').trim():'',r=d.getBoundingClientRect(),i=d.querySelectorAll('.medal img');
  return {art:i[i.length-1].getAttribute('src'),year:(d.querySelector('.medal-year')||{dataset:{year:''}}).dataset.year,text:[...d.querySelectorAll('.party-kind,h3,p')].map(t),b:[...d.querySelectorAll('button')].map(t),scene:d.classList.contains('live')&&d.querySelectorAll('canvas').length==1,full:r.width==innerWidth&&r.height==innerHeight}})()"""
# cuántas veces ha pintado la escena
DRAWN = """()=>{globalThis.drawn=0;const p=(globalThis.WebGL2RenderingContext||{prototype:{}}).prototype,f=p.drawArrays;if(f)p.drawArrays=function(...a){drawn++;return f.apply(this,a)}}"""
# lo que se ve de la medalla en la escena (A) y su imagen (B), en n por n puntos. El lienzo solo se puede leer en el fotograma en el que se pinta: se le
# pide que pinte y, si ya no está, otra vez
LOOK = """const d=document.querySelector('#dg .party'),c=d.querySelector('canvas'),r=d.querySelector('.party-stage').getBoundingClientRect(),k=c.width/c.clientWidth,i=[...d.querySelectorAll('.medal img')].pop();await i.decode();
  const read=(x,n,...box)=>{const q=document.createElement('canvas');q.width=q.height=n;const g=q.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(x,...box,0,0,n,n);return g.getImageData(0,0,n,n).data};
  const look=async n=>{let D;for(let t=0;t<90;t++){document.dispatchEvent(new Event('visibilitychange'));await new Promise(ok=>requestAnimationFrame(ok));D=read(c,n,r.left*k,r.top*k,r.width*k,r.height*k);if(D[(n*n/2+n/2)*4]+D[(n*n/2+n/2)*4+1]>8)break}return [D,read(i,n,0,0,i.naturalWidth,i.naturalHeight)]};"""
# lo que se diferencian (de 0 a 255), de media y por trozos, el centro de la medalla de la escena y el de su imagen
SAME = """async()=>{""" + LOOK + """const n=240,m=(await look(n)).map(D=>{const m=Array(300).fill(0);for(let y=0;y<120;y++)for(let x=0;x<120;x++)for(let j=0;j<3;j++)m[((y/12|0)*10+(x/12|0))*3+j]+=D[((y+40)*n+x+60)*4+j]/144;return m});
  return m[0].reduce((s,v,n)=>s+Math.abs(v-m[1][n]),0)/m[0].length}"""
# girada `a` grados, cada punto de la foto tiene que estar donde estaría en un disco rígido visto desde 1000 puntos: lo que se diferencia de media su tono (la
# luz cambia al girar; el tono, no) en una cuadrícula de puntos de la cara, y lo mismo si se buscara un poco más arriba, para comparar
RIGID = """async([a,photo])=>{""" + LOOK + """const n=300,[A,B]=photo?[Uint8Array.from(atob(photo),c=>c.charCodeAt(0)),read(i,n,0,0,i.naturalWidth,i.naturalHeight)]:await look(n);
  const tone=(D,x,y)=>{let s=[0,0,0];for(let v=-3;v<=3;v++)for(let u=-3;u<=3;u++){const o=((Math.round(y)+v)*n+Math.round(x)+u)*4;s=s.map((t,j)=>t+D[o+j])}const all=s[0]+s[1]+s[2]+1;return [s[0]/all,s[1]/all]};
  const t=a*Math.PI/180,z=r.width*.0375,far=up=>{let sum=0,m=0;for(let v=-.34;v<=.341;v+=.04)for(let u=-.34;u<=.341;u+=.04){if(u*u+v*v>.13)continue;const X=u*r.width,Y=v*r.width,px=X*Math.cos(t)+z*Math.sin(t),pz=-X*Math.sin(t)+z*Math.cos(t)-z,w=1-pz/1000;
    const p=tone(A,n/2+px/w/r.width*n,n/2+(Y/w/r.width-up)*n),q=tone(B,n/2+u*n,n/2+v*n);sum+=Math.abs(p[0]-q[0])+Math.abs(p[1]-q[1]);m++}return sum/m};
  return [far(0),far(.04)]}"""


def rigid(pg, errs, angle, photo=False):
    """RIGID, leyendo el lienzo; o con una captura de la medalla, si el lienzo se lee en blanco (en Safari pasa a veces mientras el dedo la sujeta:
    en blanco, las dos medidas salen iguales)."""
    bent = None if photo else pg.evaluate(RIGID, [angle, None])
    if bent and bent[0] != bent[1]:
        return bent
    print('  (con una captura: el lienzo se lee en blanco)')
    r = pg.evaluate("(r=>({x:r.left,y:r.top,width:r.width,height:r.height}))(document.querySelector('.party-stage').getBoundingClientRect())")
    im = Image.open(io.BytesIO(capture(pg, errs, lambda: pg.screenshot(clip=r, caret='initial')))).convert('RGBA').resize((300, 300), Image.LANCZOS)
    return pg.evaluate(RIGID, [angle, base64.b64encode(im.tobytes()).decode()])


# lo que hace la app al acabar un entreno, sin pasar por él: comprobar los logros (también, al abrir su página)
FOUND = "A.openAchievements();sheet()"
DAYS = {'ano': '01-01', 'rey': '01-06', 'val': '02-14', 'bis': '02-29', 'pri': '03-20', 'dep': '04-06', 'tra': '05-01', 'sjn': '06-24', 'ver': '08-15', 'hal': '10-31', 'nbu': '12-24', 'nav': '12-25', 'nvi': '12-31', 'ani': '09-02'}


def repeat(pg, k):
    """Repite la celebración de una medalla desde su ventana, como si ya se tuviera."""
    pg.evaluate("([k,d])=>{S.achievements[k]=d;A.openMedal(0,{dataset:{v:k}});[...document.querySelectorAll('#dg button')][0].click()}", [k, f'20{k[3:]}-{DAYS[k[:3]]}' if k[:3] in DAYS else '2026-10-05'])
    nv.until(pg, PARTY)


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
        check('entrenar el día de Navidad da su medalla, con ese día (y sin la celebración, avisa como los demás)', ev("S.achievements.nav26") == '2026-12-25' and ev("document.getElementById('tt').textContent").strip() == 'Logro: Navidad 2026',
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
        check('en sus dos tamaños, y sin que sobre ninguna', all({f for f in os.listdir(os.path.join(folder, k)) if f.endswith('.webp')} == names | more for k, more in (('', {'cifras.webp'}), ('mini', set()))))
        check('y las cifras del año, que son otra imagen', ev("(async()=>{const i=new Image();i.src=getComputedStyle(document.querySelector('.medal-year i')).backgroundImage.slice(5,-2);await i.decode();return [i.naturalWidth,i.naturalHeight,/cifras\\.webp$/.test(i.src)]})()") == [600, 440, True])

        def window(sel):
            pg.click('#sh ' + sel)
            nv.until(pg, "document.querySelector('#dg .medal-box')")
            drawn(pg)
            return ev(WINDOW)
        w = window('.medal-cell[data-v=e4]')
        check('una que falta: en grande, cómo se consigue y cuánto se lleva', w == {'first': True, 'size': 200, 'img': [264, 800], 'h': 'Centenario', 'p': ['Entrenamientos · Platino', '100 entrenos registrados', '41 / 100'], 'fact': '41 / 100', 'bar': '41%', 'b': ['Cerrar']}, str(w))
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
        ev("[...document.querySelectorAll('#dg button')].pop().click();sheet()")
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

        print('La celebración')
        errs1 = []
        pg = nv.page(b, path, nv.Library(), errs1, width=390, party=True)
        ev = pg.evaluate
        ev(DRAWN)
        gl = ev("!!document.createElement('canvas').getContext('webgl2')")
        print('  (con WebGL 2)' if gl else '  (este navegador no tiene WebGL 2: la medalla, quieta)')
        pg.wait_for_timeout(2600)  # (la app comprueba los logros al poco de abrirse)
        seed(pg, '2026-12-25', ['2025-10-05'], {'p1': '-', 'b1': '-'})
        # (cuándo sale cada cosa, que en un navegador lento no da tiempo a preguntarlo)
        ev("""()=>{globalThis.seen={};new MutationObserver(()=>{for(const [k,s] of [['resumen','#sh .summary-totals'],['medalla','#dg .party']])if(!seen[k]&&document.querySelector(s))seen[k]=performance.now()}).observe(document.body,{childList:true,subtree:true})}""")
        ev("A.selectTab(0);A.startWorkout();W.sets.forEach(a=>a.forEach(s=>{s.ok=1;s.w=40;s.r=10}));A.finishSave()")
        nv.until(pg, PARTY)
        d = ev("seen.medalla-seen.resumen")
        check('al acabar un entreno en Navidad, primero sale su resumen, y se ve un momento', d and d > 700, str(ev("seen")))
        c = ev(PARTY)
        check('y encima, la medalla en grande, con su año, cómo se llama y que es de hoy', c == {'art': 'assets/badges/navidad-2026.webp', 'year': '2026', 'text': ['Medalla exclusiva', 'Navidad 2026', 'Conseguida hoy, 25 de diciembre'], 'b': ['Continuar'], 'scene': gl, 'full': True}, str(c))
        check('ya está guardada, y no sale también en el aviso', ev("S.achievements.nav26") == '2026-12-25' and 'Navidad' not in ev("document.getElementById('tt').textContent"), ev("document.getElementById('tt').textContent"))
        check('el lector de pantalla está en su ventana, que lleva su nombre', ev("(e=>e.contains(document.activeElement)&&e.getAttribute('aria-modal')=='true'&&document.getElementById(e.getAttribute('aria-labelledby')).textContent)(document.querySelector('#dg [role=dialog]'))") == 'Navidad 2026')
        pg.wait_for_timeout(1600)
        check('lo demás que se ha ganado a la vez no se dice mientras tanto', ev("[S.achievements.e1,S.achievements.k1]") == ['2026-12-25'] * 2 and 'Logro' not in ev("document.getElementById('tt').textContent"), str([ev("S.achievements"), ev("document.getElementById('tt').textContent")]))
        still = "(async()=>{const n=drawn;await new Promise(ok=>setTimeout(ok,400));return n==drawn&&!document.getAnimations().length})()"
        if gl:
            check('la escena ocupa la pantalla, a su resolución, y no la leen los lectores', ev("(c=>[c.clientWidth==innerWidth&&c.clientHeight==innerHeight,c.width==Math.round(innerWidth*devicePixelRatio),c.getAttribute('aria-hidden')])(document.querySelector('.party canvas'))") == [True, True, 'true'])
        nv.until(pg, still, 20000)
        check('a los pocos segundos no queda nada en marcha', ev(still))
        if gl:
            d = ev(SAME)
            check('y lo que se ve es la medalla, tal como es su imagen y en su sitio', d < 6, str(d))
            n = ev("drawn")
            x, y = ev("(r=>[r.left+r.width/2,r.top+r.height/2])(document.querySelector('.party-stage').getBoundingClientRect())")
            pg.mouse.click(x, y)
            pg.wait_for_timeout(150)
            check('un toque la hace girar, y no cierra la ventana', ev("drawn") > n and ev(PARTY) is not None, str([n, ev("drawn")]))
            nv.until(pg, still, 20000)
            pg.mouse.move(x - 40, y)
            pg.mouse.down()
            pg.mouse.move(x + 20, y, steps=6)  # (0,62 grados por punto)
            pg.wait_for_timeout(400)
            bent = rigid(pg, errs1, 60 * .62)
            check('es un disco rígido: al girar no se dobla ni se estira', bent[0] < .06 and bent[0] < bent[1] * .5, str(bent))
            pg.mouse.move(x + 60, y, steps=6)
            pg.wait_for_timeout(400)
            d = ev(SAME)
            pg.mouse.up()
            nv.until(pg, still, 20000)
            check('con el dedo se le ve de lado; al soltarla, vuelve de frente y se para', d > 12 and ev(SAME) < 6, str([d, ev(SAME)]))
            pg.set_viewport_size({'width': 844, 'height': 390})
            pg.wait_for_timeout(300)
            d = ev(SAME)
            check('al girar el móvil, se vuelve a colocar', d < 6 and ev("(c=>c.clientWidth==innerWidth&&c.width==Math.round(innerWidth*devicePixelRatio))(document.querySelector('.party canvas'))"), str(d))
            pg.set_viewport_size({'width': 390, 'height': 844})
            pg.wait_for_timeout(300)
        ev("globalThis.lastScene=document.querySelector('.party canvas')")
        pg.click('#dg button')
        nv.until(pg, f"{PARTY}&&{PARTY}.text[1]=='Datos a salvo'")
        c = ev(PARTY)
        check('al cerrarla, la permanente más difícil de las que se han ganado, con su categoría y su metal', c == {'art': 'assets/badges/datos-a-salvo.webp', 'year': '', 'text': ['Sistema · Oro', 'Datos a salvo', 'Conseguido hoy, 25 de diciembre'], 'b': ['Continuar'], 'scene': gl, 'full': True}, str(c))
        pg.click('#dg button')
        nv.until(pg, "document.getElementById('tt').textContent.includes('Primer paso')")
        check('y después, debajo sigue el resumen y avisan las demás', ev("!!document.querySelector('#sh .summary-totals')&&!document.querySelector('.party')") and ev("document.getElementById('tt').textContent").strip() == 'Logros: Primer paso y Diez toneladas', ev("document.getElementById('tt').textContent"))
        ev("sheet()")
        seed(pg, '2026-12-26', ['2026-09-02', '2026-12-25'], {'e1': '2026-09-02', 'k1': '-', 'p1': '-', 'b1': '-'})
        ev(FOUND)
        nv.until(pg, "document.getElementById('tt').textContent.includes('Navidad 2026')")
        check('una de otro día, que se descubre después, solo avisa', ev("document.getElementById('tt').textContent").strip() == 'Logro: Navidad 2026' and not ev("!!document.querySelector('.party')"), ev("document.getElementById('tt').textContent"))
        seed(pg, '2027-01-01', ['2026-01-01', {'d': '2027-01-01', 'n': 'Cardio', 'v': 0, 'k': 'c', 'c': {'km': 5, 'sec': 1800}}], {'e1': '2026-01-01', 'k1': '-', 'p1': '-', 'b1': '-', 'c1': '-', 'ano26': '2026-01-01'})
        ev("A.startWorkout();" + FOUND)
        pg.wait_for_timeout(1500)
        check('con un entreno en marcha, espera', ev("S.achievements.ano27") == '2027-01-01' and not ev("!!document.querySelector('.party')"))
        ev("A.discardWorkout()")
        two = []
        for _ in range(2):
            nv.until(pg, f"{PARTY}&&!{json.dumps(two)}.includes({PARTY}.text[1])")
            two.append((ev(PARTY) or {'text': ['', '']})['text'][1])
            pg.go_back()
            pg.wait_for_timeout(300)
        check('vale también el cardio; y si son dos (el aniversario cae en Año Nuevo), una detrás de otra', sorted(two) == ['Año Nuevo 2027', 'Tu aniversario 2027'], str(two))
        nv.until(pg, "!document.querySelector('.party')")
        check('«atrás» del sistema la cierra, y no hay más', not ev("!!document.querySelector('.party')"))
        check('y no queda nada de las que se han cerrado: el lienzo, fuera de la página y vacío', not gl or ev("!lastScene.isConnected&&lastScene.width==1&&lastScene.height==1"))
        ev("A.openAchievements()")
        drawn(pg)
        pg.click('#sh .medal-cell[data-v=ano26]')
        nv.until(pg, "document.querySelector('#dg .medal-box')")
        check('la de una que ya se tiene se puede repetir, desde su ventana', [x for x in ev(WINDOW)['b']] == ['Celebrar', 'Cerrar'], str(ev(WINDOW)['b']))
        pg.click('#dg button')
        nv.until(pg, PARTY)
        c = ev(PARTY)
        check('con el día en que se consiguió', c and c['text'] == ['Medalla exclusiva', 'Año Nuevo 2026', 'Conseguida el 1 de enero'] and c['year'] == '2026', str(c))
        pg.wait_for_timeout(2300)
        pg.click('#dg button')
        pg.wait_for_timeout(600)
        check('y al cerrarla se vuelve a la página', ev("!!document.querySelector('#sh .medal-grid')&&!document.querySelector('#dg [role=dialog]')"))
        ev("sheet()")
        glow = {}
        for k in ('ano27', 'rey27', 'val27', 'bis28', 'pri27', 'dep27', 'tra27', 'sjn27', 'ver27', 'hal27', 'nbu27', 'nav27', 'nvi27', 'ani27'):
            repeat(pg, k)
            pg.wait_for_timeout(900)  # (hasta que salta el confeti)
            c = ev(PARTY)
            glow[k] = ev("document.querySelector('.party').style.getPropertyValue('--day')") if c and c['scene'] == gl and c['year'] == '20' + k[3:] else str(c)
            pg.click('#dg button')
        check('cada día, con la suya: su medalla, su color y lo que salta', all(re.fullmatch('#[0-9a-f]{6}', v) for v in glow.values()) and len(set(glow.values())) == 14, str(glow))
        glow = {}
        for k, name in (('e1', 'Bronce'), ('e2', 'Plata'), ('e3', 'Oro'), ('v4', 'Platino'), ('e5', 'Leyenda')):
            repeat(pg, k)
            pg.wait_for_timeout(900)
            c = ev(PARTY)
            glow[k] = ev("document.querySelector('.party').style.getPropertyValue('--day')") if c and c['scene'] == gl and c['text'][0].endswith(name) else str(c)
            pg.click('#dg button')
        check('y las permanentes, por su metal', all(re.fullmatch('#[0-9a-f]{6}', v) for v in glow.values()) and len(set(glow.values())) == 5, str(glow))
        seed(pg, '2027-02-14', ['2026-09-02', '2027-02-14'], ev("Object.fromEntries(ACHIEVEMENTS.map(x=>[x[0],'-']))"))
        repeat(pg, 'e5')
        pg.wait_for_timeout(600)
        ev(FOUND)
        pg.wait_for_timeout(1500)
        size = "(c=>!c||c.width==Math.round(innerWidth*devicePixelRatio)&&c.height==Math.round(innerHeight*devicePixelRatio))(document.querySelector('.party canvas'))"
        check('si se gana otra mientras se ve una, espera a que se cierre, y la primera sigue igual', ev("S.achievements.val27") == '2027-02-14' and ev(PARTY)['text'][1] == 'Leyenda' and ev(size), str([ev("S.achievements.val27"), ev(PARTY)]))
        pg.click('#dg button')
        nv.until(pg, f"{PARTY}&&{PARTY}.text[1]!='Leyenda'")
        nv.until(pg, still, 20000)
        c = ev(PARTY)
        check('y después sale la suya, entera', c and c['text'][1] == 'San Valentín 2027' and c['scene'] == gl and ev(size) and (not gl or ev(SAME) < 6), str(c))
        pg.click('#dg button')
        nv.until(pg, "!document.querySelector('.party')")
        quiet = "(()=>{const d=document.querySelector('#dg .party'),m=d.querySelector('.party-stage .medal');return [getComputedStyle(m).visibility,m.offsetWidth>100,[...d.querySelectorAll('canvas')].every(c=>getComputedStyle(c).display=='none')]})()"
        if gl:
            repeat(pg, 'nav26')
            pg.wait_for_timeout(1200)
            ev("document.querySelector('.party canvas').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()")
            pg.wait_for_timeout(300)
            check('siempre es el mismo lienzo', ev("document.querySelector('.party canvas')==lastScene"))
            check('si el móvil se queda sin memoria para la escena, la medalla quieta', ev(quiet) == ['visible', True, True] and not ev(PARTY)['scene'], str(ev(quiet)))
            pg.click('#dg button')
            pg.wait_for_timeout(400)
            ev("()=>{globalThis.realContext=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){return t=='webgl2'?null:realContext.call(this,t,...a)}}")
            repeat(pg, 'nav26')
            pg.wait_for_timeout(500)
            c = ev(PARTY)
            check('sin WebGL 2, lo mismo', ev(quiet) == ['visible', True, True] and c['text'][1] == 'Navidad 2026' and not c['scene'], str([ev(quiet), c]))
            ev("()=>{HTMLCanvasElement.prototype.getContext=realContext}")
            pg.click('#dg button')
            pg.wait_for_timeout(400)
        pg.emulate_media(reduced_motion='reduce')
        repeat(pg, 'ano27')
        pg.wait_for_timeout(700)
        c = ev(PARTY)
        check('si el móvil pide menos movimiento: la medalla en grande, quieta y sin nada que salte', c and not c['scene'] and ev(quiet) == ['visible', True, True] and c['text'][1] == 'Año Nuevo 2027' and ev("document.getAnimations().length") == 0, str([c, ev("document.getAnimations().map(a=>(a.animationName||a.transitionProperty||'waapi')+' '+(a.effect.target.className||a.effect.target.id))")]))
        check('sin errores de página', not errs1, str(errs1[:5]))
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
        ev("sheet()")
        repeat(pg, 'dep27')
        c = ev("(()=>{const d=document.querySelector('.party .dialog-box'),r=[...d.querySelectorAll('.party-kind,h3,p,button')].map(e=>e.getBoundingClientRect()),m=d.querySelector('.party-stage').getBoundingClientRect();return [document.documentElement.scrollWidth-innerWidth,d.scrollHeight-d.clientHeight,r.every((x,i)=>x.left>=0&&x.right<=innerWidth&&x.bottom<=innerHeight&&x.top>=(i?r[i-1].bottom:m.bottom)-1),m.top>0]})()")
        check('y la celebración, con el nombre más largo: todo se ve y nada se pisa', c[0] == 0 and c[1] <= 1 and c[2:] == [True, True], str(c))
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
        ev("document.querySelector('#dg button').click();sheet()")
        repeat(pg, 'nbu26')
        c = ev(PARTY)
        check('la celebración', c and c['text'] == ['Exclusive medal', 'Christmas Eve 2026', 'Earned today, December 24'] and c['b'] == ['Continue'], str(c))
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
