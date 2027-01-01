"""Versión de pruebas (23-12-2026): Medidas, rehecha con el modelo del propietario (src/js/profile/perfil/medidas.js y su README.md).
En el navegador, con datos sintéticos.
- La app publicada, igual, y lee lo que se guarda aquí.
- La pantalla: las ocho partes sobre el modelo, cada una con su última medida y lo que ha cambiado, o «Añadir». Sus etiquetas se tocan
  enteras (44 px), caben, no se pisan y dicen su nombre a quien no las ve; debajo, los registros.
- Las cintas: blancas, sea cual sea el color de acento, que llevan los puntos de los que salen las líneas. En las tres fotos empiezan y acaban en el borde del cuerpo. La que pasa por detrás
  del brazo, detrás.
- Dentro de una parte: la medida, lo que ha cambiado, la gráfica (al tocarla, el punto más cercano dice su medida y su día), dónde va la
  cinta y sus registros.
- Un registro: solo lo que se rellena, con coma o con punto; en la parte que se toca, cómo se mide; lo imposible y lo vacío se avisan y no
  se guardan; en otra fecha, en su sitio; en una que ya estaba, se juntan. Se cambia, se cambia de día y se borra preguntando.
- Adónde vuelve cada «←»: a Perfil o a Datos biométricos, según de dónde se venga.
- En inglés, todo traducido y con punto decimal. En 320 px todo cabe. Sin errores de página.

  python3 build.py && python3 build.py --pruebas && python3 tests/medidas.py [dist/pruebas/index.html] [dist/stratafit.html]
"""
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
DATA = [('2026-05-18', {'cu': 38.5, 'ho': 119, 'pe': 99.5, 'br': 35.5, 'ci': 91, 'ca': 101, 'mu': 57.5, 'ge': 37}), ('2026-07-06', {'pe': 100, 'br': 36, 'ci': 89.5, 'ca': 100.5}),
        ('2026-11-17', {'cu': 38.8, 'ho': 121, 'pe': 101.8, 'br': 37, 'ci': 86, 'ca': 99, 'mu': 58.8, 'ge': 37.8}), ('2026-12-15', {'cu': 39, 'ho': 121.5, 'pe': 102.5, 'br': 37.4, 'ci': 84.5, 'ca': 98.5, 'mu': 59, 'ge': 37.8})]
# con todos los logros ya conseguidos: si faltara uno, su aviso saldría encima del que se esté mirando
SEED = """(m=>{S.biometrics={sex:'M',age:'25',h:'176',w:'84',act:'1',goal:'1'};S.tourSeen=1;S.glassOn=1;S.glassLevel=2;S.measures=m.map(([d,v])=>({d,v:{...v}}));
  S.achievements=Object.fromEntries(ACHIEVEMENTS.map(x=>[x[0],Date.now()]));saveState();A.closeSheet();S.tab=3;R()})"""
TOOLS = """(()=>{const q=s=>document.querySelector(s),t=e=>e?e.textContent.replace(/\\s+/g,' ').trim():'',box=e=>{const r=e.getBoundingClientRect();return {x:r.left,y:r.top,r:r.right,b:r.bottom,w:r.width,h:r.height}};
window.__t=s=>t(q(s));window.__title=()=>t(q('#sh.full h1')).trim();
window.__tags=()=>{const m=q('.ms-map');if(!m)return null;const c=box(m);return [...m.querySelectorAll('.ms-tag')].map(e=>{const b=box(e),n=e.querySelector('small');
  return {k:e.dataset.v,a:e.dataset.a,name:t(e.querySelector('span')).replace(n?t(n):'','').trim(),change:n?t(n):'',value:t(e.querySelector('b')),label:e.getAttribute('aria-label'),h:Math.round(b.h),
    x:b.x,y:b.y,r:b.r,b:b.b,inside:b.x>=c.x&&b.r<=c.r+.5&&b.y>=c.y&&b.b<=c.b,cut:[...e.querySelectorAll('span,b')].some(x=>x.scrollWidth>e.clientWidth+1),
    hit:(()=>{const x=document.elementFromPoint(b.x+b.w/2,b.y+b.h/2);return x&&x.closest('.ms-tag')===e})()}})};
window.__tapes=()=>[document.querySelectorAll('.ms-map .ms-tape').length,document.querySelectorAll('.ms-map .ms-tape.ms-off').length];
window.__records=()=>[...document.querySelectorAll('#sh .setting-row[data-a=msEdit]')].map(t);
window.__pt=()=>{const g=[...document.querySelectorAll('.ms-pt')];return {n:g.length,on:g.findIndex(x=>x.classList.contains('on')),only:g.filter(x=>x.classList.contains('on')).length,text:t(g.find(x=>x.classList.contains('on'))&&g.find(x=>x.classList.contains('on')).querySelector('text')),seen:g.map(x=>+getComputedStyle(x.querySelector('text')).opacity)}};
window.__form=()=>({date:q('#msd').value,vals:Object.fromEntries([...document.querySelectorAll('[id^=msv_]')].map(e=>[e.id.slice(4),e.value]).filter(x=>x[1])),
  before:[...document.querySelectorAll('.ms-fields .pf-label small')].map(t),tips:[...document.querySelectorAll('.ms-tip')].map((e,i)=>getComputedStyle(e).display!='none'?i:-1).filter(i=>i>=0),
  focus:document.activeElement?document.activeElement.id:'',thumbs:document.querySelectorAll('.ms-thumb image:not(mask image)').length,del:!!q('[data-a=msDeleteAsk]')});
window.__toast=()=>t(q('.toast'));window.__dialog=()=>{const d=q('#dg [role=dialog]');return d?[t(d.querySelector('h3')),t(d.querySelector('p')),...[...d.querySelectorAll('button')].map(t)]:[]}})()"""


def check(name, cond, info=''):
    (passes if cond else fails).append(name)
    print(('  ok   ' if cond else '  FALLA'), name, ('' if cond else str(info)[:900]))


def edges(tapes):
    """Lo que se aparta cada extremo de una cinta del borde del cuerpo, en píxeles de su foto, y cuáles quedan dentro de él. tapes:
    { 'Cintura': [su trazo en la foto de frente, en la de lado y en la de espaldas] }; da { 'Cintura frente': [izquierda, derecha, ['l']] }."""
    from PIL import Image
    out = {}
    for i, name in enumerate(['frente', 'lado', 'espalda']):
        a = Image.open(os.path.join(ROOT, 'src', 'img', 'cuerpo', name + '.webp')).convert('RGBA').getchannel('A')

        def near(x, y, a=a):
            row = [a.getpixel((k, round(y))) > 127 for k in range(a.width)]
            return min([abs(x - k) for k in range(1, a.width) if row[k] != row[k - 1]] or [999])
        for part, d in tapes.items():
            n = [float(v) for v in re.findall(r'-?\d+\.?\d*', d[i])]
            out[part + ' ' + name] = [near(n[0], n[1]), near(n[-2], n[-1])]
            out[part + ' ' + name].append([k for k, x, y in (('l', n[0], n[1]), ('r', n[-2], n[-1])) if 0 <= x < a.width and a.getpixel((round(x), round(y))) > 127])
    return out


def main(path, prod):
    with sync_playwright() as p:
        b = launch(p)
        errs = []

        def open_page(f, **k):
            # con el reloj en los días de sus datos (DATA)
            pg = nv.page(b, f, nv.Library(), errs, day='2026-12-23', **k)
            pg.evaluate(TOOLS)
            return pg

        def back(pg):
            pg.click('#sh [aria-label=Volver],#sh [aria-label=Back]')
            pg.wait_for_timeout(450)

        def tap(pg, sel):
            pg.click(sel)
            pg.wait_for_timeout(450)

        print('La app publicada, igual')
        pg = open_page(prod)
        pg.evaluate(SEED, DATA)
        pg.evaluate("A.openMeasures()")
        pg.wait_for_timeout(300)
        old = pg.evaluate("[!!document.getElementById('f2ms'),!!document.querySelector('.ms-map'),document.getElementById('f2ms').textContent.includes('Nueva medición')]")
        check('su página de Medidas, la de siempre', old == [True, False, True], old)
        pg.context.close()

        print('La pantalla')
        pg = open_page(path)
        ev = pg.evaluate
        ev(SEED, DATA)
        pg.wait_for_timeout(300)
        tap(pg, '#app .pf-card [data-a=openMeasures]')
        g = ev("__tags()")
        check('las ocho partes, cada una con su medida y lo que ha cambiado', [(x['name'], x['value'], x['change']) for x in g] == [
            ('Cuello', '39cm', '+0,2'), ('Hombros', '121,5cm', '+0,5'), ('Pecho', '102,5cm', '+0,7'), ('Brazo', '37,4cm', '+0,4'), ('Cintura', '84,5cm', '−1,5'),
            ('Cadera', '98,5cm', '−0,5'), ('Muslo', '59cm', '+0,2'), ('Gemelo', '37,8cm', 'igual')], g)
        check('cada etiqueta se toca entera, en 44 px o más, y dice qué es', all(x['h'] >= 44 and x['hit'] for x in g) and g[4]['label'] == 'Cintura: 84,5 cm, −1,5', [(x['h'], x['hit'], x['label']) for x in g])
        apart = lambda t: all(a['b'] <= c['y'] + 3 or c['b'] <= a['y'] + 3 or a['r'] <= c['x'] or c['r'] <= a['x'] for i, a in enumerate(t) for c in t[i + 1:])
        check('caben en la tarjeta y no se pisan', all(x['inside'] and not x['cut'] for x in g) and apart(g), g)
        check('una cinta por parte', ev("__tapes()") == [8, 0], ev("__tapes()"))
        band = "[...new Set([...document.querySelectorAll('.ms-map .ms-band')].map(e=>getComputedStyle(e).stroke))].join()"
        white = []
        for n in (2, 0):
            ev("A.accentChoose(%d)" % n)
            pg.wait_for_timeout(300)
            white.append(ev("(d=>{d.style.color='var(--a2)';document.body.append(d);const a=getComputedStyle(d).color;d.remove();return [a,%s,[...new Set([...document.querySelectorAll('.ms-map .ms-lead:not(.ms-off) circle')].map(e=>getComputedStyle(e).fill))].join()]})(document.createElement('i'))" % band))
        check('blanca, sea cual sea el color de acento; los puntos de las líneas, de ese color', white[0][0] != white[1][0] and all(w == 'rgb(255, 255, 255)' and dot == a for a, w, dot in white), white)
        photo = ev("new Promise(r=>{const i=new Image();i.onload=()=>r([i.naturalWidth,i.naturalHeight]);i.onerror=()=>r('no carga');i.src=document.querySelector('.ms-map image').getAttribute('href')})")
        check('y debajo, la foto del modelo', photo == [410, 938] and ev("document.querySelector('.ms-map svg').getAttribute('aria-hidden')") == 'true', photo)
        check('dice de cuándo es la última', ev("__t('#msp p')") == 'La última, el 15 de diciembre. Toca una parte para ver cómo cambia.', ev("__t('#msp p')"))
        check('y debajo, los registros, el último primero', ev("__records()") == ['15 de diciembreCuello 39, hombros 121,5 y 6 más', '17 de noviembreCuello 38,8, hombros 121 y 6 más', '6 de julioPecho 100, brazo 36 y 2 más',
              '18 de mayoCuello 38,5, hombros 119 y 6 más'], ev("__records()"))
        tapes = {}
        for x in g:
            ev("A.openMeasures();A.msPart(0,{dataset:{v:'%s'}})" % x['k'])
            tapes[x['name']] = ev("[...document.querySelectorAll('.ms-views .ms-band')].map(e=>e.getAttribute('d'))")
        off = edges(tapes)
        # el pecho y el brazo empiezan o acaban en la axila, y el brazo de lado va por delante del cuerpo: ahí acaban tal cual, dentro
        inner = {'Pecho frente': ['l', 'r'], 'Pecho espalda': ['l', 'r'], 'Brazo frente': ['r'], 'Brazo espalda': ['l'], 'Brazo lado': ['l', 'r']}
        far = {k: v for k, v in off.items() if v[2] != inner.get(k, []) or any(v[i] > 16 for i, s in enumerate('lr') if s not in inner.get(k, []))}
        check('cada cinta llega algo más allá del borde del cuerpo, en las tres fotos (o acaba en la axila)', len(off) == 24 and not far, far)
        cut = ev("[...document.querySelectorAll('.ms-tape')].map(e=>{const m=e.closest('[mask]');return m?document.querySelector(m.getAttribute('mask').slice(4,-1)).querySelectorAll('image').length+getComputedStyle(document.querySelector(m.getAttribute('mask').slice(4,-1))).maskType:''})")
        check('y la corta su silueta: una máscara con la propia foto', set(cut) == {'1alpha'}, cut)
        ev("A.openMeasures()")
        pg.wait_for_timeout(450)

        print('Dentro de una parte')
        tap(pg, '.ms-tag[data-v=ci]')
        check('su nombre, la medida y lo que ha cambiado, desde la última y desde la primera', ev("__title()") == 'Cintura' and ev("__t('.ms-now b')") == '84,5cm'
              and ev("__t('.ms-now p')") == '1,5 cm menos que el 17 de noviembre6,5 cm menos que el 18 de mayo', [ev("__title()"), ev("__t('.ms-now')")])
        c = ev("__pt()")
        check('la gráfica, con el último punto elegido', c['n'] == 4 and c['on'] == 3 and c['only'] == 1 and c['text'].replace(' ', '') == '84,515dic' and c['seen'] == [0, 0, 0, 1], c)
        r = ev("(e=>{const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})(document.querySelectorAll('.ms-pt circle')[1])")
        pg.mouse.click(r[0] + 14, r[1] + 40)
        c = ev("__pt()")
        check('al tocarla, el punto más cercano dice su medida y su día', c['on'] == 1 and c['only'] == 1 and c['text'].replace(' ', '') == '89,56jul' and c['seen'] == [0, 1, 0, 0], c)
        v = ev("[...document.querySelectorAll('.ms-views figure')].map(f=>[f.textContent.trim(),f.querySelectorAll('image:not(mask image)').length,f.querySelectorAll('.ms-tape').length])")
        check('dónde va la cinta, por los tres lados; de lado, el brazo por encima', v == [['De frente', 1, 1], ['De lado', 2, 1], ['De espaldas', 1, 1]], v)
        h = ev("[...document.querySelectorAll('.ms-how>p')].map(p=>p.textContent.trim())")
        check('y cómo se mide, con lo que es normal que varíe', h[0].startswith('A medio camino entre la última costilla') and h[1] == 'Es normal que la cinta varíe hasta 1 cm de una vez a otra.', h)
        check('sus registros, el último primero, con lo que cambió en cada uno', ev("__records()") == ['15 de diciembre−1,584,5', '17 de noviembre−3,586', '6 de julio−1,589,5', '18 de mayoprimera91'], ev("__records()"))
        ev("document.querySelector('#sh .setting-row[data-a=msEdit]').click()")
        pg.wait_for_timeout(450)
        was = ev("__title()")
        back(pg)
        check('de uno de ellos se vuelve a la parte', was == 'Registro' and ev("__title()") == 'Cintura', [was, ev("__title()")])

        print('Un registro nuevo')
        tap(pg, '#sh .sticky-btn button')
        f = ev("__form()")
        today = ev("dayKey(new Date())")
        check('desde una parte, con ella lista para escribir y cómo se mide debajo, solo en esa', ev("__title()") == 'Nuevo registro' and f['focus'] == 'msv_ci' and f['tips'] == [4] and f['date'] == today and not f['vals'] and not f['del'], f)
        check('cada parte, con su foto y lo que medía antes', f['thumbs'] == 8 and f['before'][4] == 'Antes, 84,5' and f['before'][0] == 'Antes, 39', f)
        tap(pg, '#sh .sticky-btn button')
        check('sin nada escrito, lo dice y no guarda', ev("__toast()").startswith('Escribe al menos una medida') and ev("S.measures.length") == 4, ev("__toast()"))
        pg.fill('#msv_ci', '8')
        tap(pg, '#sh .sticky-btn button')
        check('un valor imposible, también, y vuelve a su campo', 'Revisa cintura: escribe entre 10 y 300 cm' in ev("__toast()") and ev("S.measures.length") == 4 and ev("document.activeElement.id") == 'msv_ci', ev("__toast()"))
        pg.fill('#msv_ci', '83,94')
        tap(pg, '#sh .sticky-btn button')
        got = ev("S.measures[S.measures.length-1]")
        check('con coma, se guarda hoy, con un decimal y solo esa parte', got == {'d': today, 'v': {'ci': 83.9}} and ev("S.measures.length") == 5, got)
        check('y vuelve a la parte, ya al día', ev("__title()") == 'Cintura' and ev("__t('.ms-now b')") == '83,9cm', ev("__t('.ms-now b')"))
        back(pg)
        g = ev("__tags()")
        check('en la figura, la nueva; las demás, como estaban', g[4]['value'] == '83,9cm' and g[4]['change'] == '−0,6' and g[0]['value'] == '39cm' and ev("__t('#msp p')").startswith('La última, el 23' if today.endswith('-23') else 'La última, el '), g[4])
        tap(pg, '#sh .sticky-btn button')
        f = ev("__form()")
        check('desde la figura, sin ninguna elegida; lo que ya hay de hoy se dice, sin escribirlo', f['focus'] == '' and f['tips'] == [] and not f['vals'] and f['before'][4] == 'Ese día, 83,9' and f['before'][0] == 'Antes, 39', f)
        pg.fill('#msd', '2026-11-17')
        f = ev("__form()")
        check('con otra fecha, lo de esa fecha', f['before'][4] == 'Ese día, 86' and f['before'][0] == 'Ese día, 38,8' and not f['vals'], f)
        pg.fill('#msv_cu', '38.9')
        tap(pg, '#sh .sticky-btn button')
        got = ev("S.measures.filter(m=>m.d=='2026-11-17')")
        check('en un día que ya estaba, se juntan; con punto, igual', len(got) == 1 and got[0]['v']['cu'] == 38.9 and got[0]['v']['ci'] == 86 and ev("S.measures.map(m=>m.d).join()") == ','.join(['2026-05-18', '2026-07-06', '2026-11-17', '2026-12-15', today]), got)

        print('Cambiarlo y borrarlo')
        ev("document.querySelector('#sh .setting-row[data-a=msEdit][data-v=\"2026-07-06\"]').click()")
        pg.wait_for_timeout(450)
        f = ev("__form()")
        check('se abre con lo suyo y se puede borrar', ev("__title()") == 'Registro' and f['date'] == '2026-07-06' and f['vals'] == {'pe': '100', 'br': '36', 'ci': '89,5', 'ca': '100,5'} and f['del'], f)
        pg.fill('#msd', '2026-07-09')
        pg.fill('#msv_ci', '89')
        pg.fill('#msv_br', '')
        tap(pg, '#sh .sticky-btn button')
        got = ev("S.measures.filter(m=>m.d>='2026-07-01'&&m.d<'2026-08-01')")
        check('cambia de día, de valor y de partes, sin dejar el de antes', got == [{'d': '2026-07-09', 'v': {'pe': 100, 'ci': 89, 'ca': 100.5}}] and ev("__title()") == 'Medidas', got)
        ev("document.querySelector('#sh .setting-row[data-a=msEdit][data-v=\"2026-07-09\"]').click()")
        pg.wait_for_timeout(450)
        tap(pg, '[data-a=msDeleteAsk]')
        d = ev("__dialog()")
        check('borrar pregunta, con su fecha', d == ['¿Borrar este registro?', '9 de julio', 'Cancelar', 'Borrar'], d)
        pg.click('#dg button:has-text("Borrar")')
        pg.wait_for_timeout(500)
        check('y borra solo ese', ev("S.measures.map(m=>m.d).join()") == ','.join(['2026-05-18', '2026-11-17', '2026-12-15', today]) and ev("__title()") == 'Medidas', ev("S.measures.map(m=>m.d).join()"))
        saved = ev("JSON.stringify(S.measures)")

        print('Las «←»')
        back(pg)
        check('de Medidas, abierta desde Perfil, a Perfil', not ev("!!document.querySelector('#sh .sheet')") and ev("S.tab") == 3, ev("__title()"))
        tap(pg, '#app .pf-card [data-a=openBody]')
        tap(pg, '#bodyp [data-a=openMeasures]')
        tap(pg, '.ms-tag[data-v=ge]')
        tap(pg, '#sh .sticky-btn button')
        way = []
        for _ in range(4):
            back(pg)
            way.append(ev("__title()"))
        check('abierta desde Datos biométricos: de un registro a su parte, a Medidas, a Datos biométricos y a Perfil', way == ['Gemelo', 'Medidas', 'Datos biométricos', ''], way)

        print('La primera vez')
        ev(SEED, [])
        pg.wait_for_timeout(300)
        check('en Perfil, sin registros', 'Sin registros' in ev("__t('#app .pf-card [data-a=openMeasures]')"), ev("__t('#app .pf-card [data-a=openMeasures]')"))
        tap(pg, '#app .pf-card [data-a=openMeasures]')
        g = ev("__tags()")
        check('todas las partes, con «Añadir» y su cinta en gris', all(x['value'] == 'Añadir' and x['a'] == 'msNew' for x in g) and ev("__tapes()") == [8, 8] and g[0]['label'] == 'Cuello: sin medida. Añadir', g)
        check('dice cómo empezar, sin registros debajo', ev("__t('#msp p')").startswith('Mídete con una cinta') and ev("__records()") == [], ev("__t('#msp p')"))
        tap(pg, '.ms-tag[data-v=mu]')
        f = ev("__form()")
        check('al tocar una, su campo, listo', f['focus'] == 'msv_mu' and f['tips'] == [6] and f['before'] == ['Sin medida'] * 8, f)
        pg.fill('#msv_mu', '58')
        tap(pg, '#sh .sticky-btn button')
        check('y vuelve a la figura, con cuántas faltan', ev("__title()") == 'Medidas' and ev("__tags()")[6]['value'] == '58cm' and ev("__tags()")[6]['change'] == '' and ev("__tapes()") == [8, 7] and ev("__t('.ms-left')") == 'Te faltan 7 partes por medir.', [ev("__title()"), ev("__t('.ms-left')")])
        tap(pg, '.ms-tag[data-v=mu]')
        check('con una sola medida: la primera, sin gráfica todavía', ev("__title()") == 'Muslo' and ev("__t('.ms-now p')").startswith('Tu primera medida, el ') and ev("__t('.ms-one')") == 'Con otra medida verás aquí cómo cambia.', ev("__t('#msp1')")[:200])
        pg.context.close()

        print('Lo guardado, en la app publicada')
        pg = open_page(prod)
        pg.evaluate("(m=>{S.measures=m;saveState();A.openMeasures()})", json.loads(saved))
        pg.wait_for_timeout(300)
        t = pg.evaluate("document.getElementById('f2ms').textContent.replace(/\\s+/g,' ')")
        check('se lee igual', '83.9 cm' in t or '83,9 cm' in t, t[:300])
        pg.context.close()

        print('En inglés y en 320 px')
        pg = open_page(path, width=320, lang='en')
        ev = pg.evaluate
        ev(SEED, DATA)
        pg.wait_for_timeout(300)
        tap(pg, '#app .pf-card [data-a=openMeasures]')
        g = ev("__tags()")
        check('traducida y con punto decimal', [x['name'] for x in g] == ['Neck', 'Shoulders', 'Chest', 'Arm', 'Waist', 'Hips', 'Thigh', 'Calf'] and g[4]['value'] == '84.5cm' and ev("__records()")[0] == 'December 15Neck 39, shoulders 121.5 and 6 more', [g[4], ev("__records()")[:1]])
        check('en 320 px, las etiquetas caben, no se pisan y se tocan', all(x['inside'] and not x['cut'] and x['hit'] for x in g) and apart(g), g)
        tap(pg, '.ms-tag[data-v=br]')
        wide = ev("(p=>p.scrollWidth-p.clientWidth)(document.querySelector('#sh .sheet'))")
        check('una parte, también', ev("__title()") == 'Arm' and ev("__t('.ms-now p')") == '0.4 cm more than on November 171.9 cm more than on May 18' and wide <= 0, [ev("__t('.ms-now p')"), wide])
        tap(pg, '#sh .sticky-btn button')
        wide = ev("(p=>p.scrollWidth-p.clientWidth)(document.querySelector('#sh .sheet'))")
        check('y un registro', ev("__title()") == 'New entry' and ev("__form()")['before'][3] == 'Before: 37.4' and wide <= 0 and ev("[...document.querySelectorAll('.ms-field input')].every(i=>i.getBoundingClientRect().right<=320)"), [ev("__form()"), wide])
        miss = ev("[...(window.__i18nMiss||[])].filter(s=>/medid|Medid|cinta|registro|Registro|Añadir|Cuello|Hombros|Pecho|Brazo|Cintura|Cadera|Muslo|Gemelo|frente|lado|espaldas|primera|Antes/.test(s))")
        check('sin frases sin traducir', not miss, miss)
        pg.context.close()
        check('sin errores de página', not errs, errs[:5])
        b.close()
    print('\n%d correctas, %d fallan' % (len(passes), len(fails)))
    if fails:
        print('FALLAN:', *fails, sep='\n  ')
    return 1 if fails else 0


if __name__ == '__main__':
    a = sys.argv[1:]
    sys.exit(main(a[0] if a else os.path.join(ROOT, 'dist', 'pruebas', 'index.html'), a[1] if len(a) > 1 else os.path.join(ROOT, 'dist', 'stratafit.html')))
