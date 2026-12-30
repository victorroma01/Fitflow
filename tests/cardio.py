"""Versión de pruebas (30-12-2026): Registrar cardio, en su página (src/js/workout/cardio, README.md; lo que cambia en la app, en pruebas/parches/23-cardio.json), en
el navegador, con la cuenta sintética.
- La app publicada, igual: su hoja, con minutos y segundos.
- La página se abre desde Workout, con las ocho actividades y, puesta, la de la última vez.
- El tiempo se escribe en horas, minutos y segundos, con toques y teclado de verdad: al entrar en un campo se marca lo que hay, Intro pasa al siguiente, y lo que
  pasa de 59 va a su sitio (90 minutos son 1 h 30 min) sin estropear lo que se está escribiendo en otro.
- El ritmo o la velocidad de cada actividad, contra la cuenta hecha aquí. En natación y remo la distancia va en metros, y al cambiar de actividad pasa a su unidad.
- El día: hoy, ayer u otro, nunca uno futuro. «Otro día» abre el calendario, con la fecha a la vista también en un móvil pequeño, donde quedaba detrás de «Guardar».
- Lo que se guarda, campo a campo; lo que no vale se dice y no se guarda; y se ve en Registros y en el Dashboard.
- Las últimas sesiones: al tocar una se rellena igual, sin cambiar el día elegido.
- La app publicada lee sin fallos lo que se guarda aquí, también «Escaleras», que no conoce.
- Con 320 px no se corta ni se sale nada; en inglés, todo traducido y con punto decimal. Sin errores de página.

  python3 build.py && python3 build.py --pruebas && python3 tests/cardio.py [dist/pruebas/index.html] [dist/stratafit.html]
"""
import datetime
import json
import os
import sys

from playwright.sync_api import sync_playwright

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import nutricion_v5 as nv  # noqa: E402  la página con la cuenta de prueba
from browser import launch  # noqa: E402

passes, fails = [], []
KINDS = [('run', 'Carrera'), ('walk', 'Caminata'), ('bike', 'Bici'), ('row', 'Remo'), ('swim', 'Natación'), ('ell', 'Elíptica'), ('stair', 'Escaleras'), ('oth', 'Otro')]
FORM = """(()=>{const v=s=>(document.querySelector(s)||{}).value,t=s=>((document.querySelector(s)||{}).innerText||'').replace(/\\s+/g,' ').trim();
  return {t:(document.querySelector('.cd-types [aria-checked=true]')||{dataset:{}}).dataset.v,time:[v('#cdh'),v('#cdm'),v('#cds')],dist:v('#cddist'),unit:t('.cd-fit+i'),pace:t('#cdpace'),
    day:t('.cd-day .segmented .on'),date:v('#cddate')}})()"""
LOGS = "S.logs.filter(l=>l.k=='c')"
TOAST = "document.querySelector('#tt').innerText.trim()"


def check(name, cond, info=''):
    (passes if cond else fails).append(name)
    print(('  ok   ' if cond else '  FALLA'), name, ('' if cond else str(info)[:900]))


def clock(sec):
    sec = int(sec + .5)
    h, m, s = sec // 3600, sec % 3600 // 60, sec % 60
    return '%d:%02d:%02d' % (h, m, s) if h else '%d:%02d' % (m, s)


def num(v, places=1):
    """Un número como lo redondea la app, sin ceros de más y con punto."""
    return ('%.*f' % (places, int(v * 10 ** places + .5) / 10 ** places)).rstrip('0').rstrip('.')


def pace(t, km, sec):
    """El ritmo o la velocidad, con su cuenta: por km a pie, por 500 m en remo, por 100 m nadando y, en lo demás, km/h."""
    if t in ('run', 'walk'):
        return clock(sec / km) + ' /km'
    if t == 'row':
        return clock(sec / (km * 2)) + ' /500 m'
    if t == 'swim':
        return clock(sec / (km * 10)) + ' /100 m'
    return num(km / (sec / 3600)) + ' km/h'


def form(pg):
    return pg.evaluate(FORM)


def put(pg, field, text):
    """Toca un campo y escribe, tecla a tecla, como en el móvil: lo que hubiera está marcado y se sustituye."""
    pg.click(field)
    pg.wait_for_timeout(60)
    pg.keyboard.type(text)


def fill(pg, h='', m='', s='', dist=''):
    for field, text in (('#cdh', h), ('#cdm', m), ('#cds', s), ('#cddist', dist)):
        if text:
            put(pg, field, text)
    pg.wait_for_timeout(60)


def leave(pg):
    pg.evaluate('document.activeElement.blur()')
    pg.wait_for_timeout(60)


def open_it(pg):
    pg.evaluate("S.tab=0;R();A.openCardio()")
    nv.until(pg, "!!document.getElementById('cdp')")
    pg.wait_for_timeout(350)


def kind(pg, t):
    pg.click('.cd-types [data-v=%s]' % t)
    pg.wait_for_timeout(60)


def save(pg):
    pg.click('[data-a=cdSave]')
    pg.wait_for_timeout(350)


def main(path, prod):
    errs = []
    with sync_playwright() as p:
        b = launch(p)

        print('La app publicada')
        old = nv.page(b, prod, nv.Library(), errs)
        old.evaluate("S.tab=0;R();A.openCardio()")
        old.wait_for_timeout(300)
        check('su hoja, con minutos y segundos y siete actividades', old.evaluate("[!!document.getElementById('cdp'),!!document.getElementById('f2cdm'),document.querySelectorAll('#sh [data-a=cardioType]').length]") == [False, True, 7])

        print('La página')
        pg = nv.page(b, path, nv.Library(), errs, touch=True)
        ev = pg.evaluate
        ev("S.tab=0;R()")
        pg.click('#app [data-a=openCardio]')
        check('se abre desde Workout, en una página', nv.until(pg, "!!document.getElementById('cdp')&&document.getElementById('sh').className=='full'") and ev("document.querySelector('#sh h1').innerText") == 'Registrar cardio')
        tiles = ev("[...document.querySelectorAll('.cd-types button')].map(b=>[b.dataset.v,b.innerText.trim(),!!b.querySelector('svg'),b.getAttribute('role')])")
        check('las ocho actividades, cada una con su icono', tiles == [[t, n, True, 'radio'] for t, n in KINDS], tiles)
        f = form(pg)
        check('empieza en carrera, hoy y sin nada escrito, y sin sesiones de antes', f == {'t': 'run', 'time': ['', '', ''], 'dist': '', 'unit': 'km', 'pace': 'Ritmo —', 'day': 'Hoy', 'date': None}
              and not ev("!!document.querySelector('[data-a=cdAgain]')"), f)

        print('El tiempo')
        fill(pg, '1', '12', '30')
        check('horas, minutos y segundos, tecla a tecla', form(pg)['time'] == ['1', '12', '30'], form(pg))
        put(pg, '#cdm', '5')
        check('al entrar en un campo, lo que había está marcado: se escribe encima', form(pg)['time'] == ['1', '5', '30'], form(pg))
        pg.click('#cdm')
        pg.wait_for_timeout(60)
        check('al tocarlo otra vez ya no se marca, para corregir una cifra', ev("(e=>e.selectionStart==e.selectionEnd)(document.getElementById('cdm'))"))
        put(pg, '#cds', '7')
        leave(pg)
        check('al salir, los minutos y los segundos con dos cifras', form(pg)['time'] == ['1', '05', '07'], form(pg))
        put(pg, '#cdm', '90')
        put(pg, '#cds', '15')
        leave(pg)
        check('90 minutos pasan a las horas, y lo que se escribe después en otro campo queda bien', form(pg)['time'] == ['2', '30', '15'], form(pg))
        put(pg, '#cds', '75')
        leave(pg)
        check('75 segundos, igual', form(pg)['time'] == ['2', '31', '15'], form(pg))
        fill(pg, '99', '999', '99')
        leave(pg)
        check('lo más, 99 h 59 min 59 s', form(pg)['time'] == ['99', '59', '59'], form(pg))
        pg.click('#cdh')
        for text in ('2', '3', '4', '5'):
            pg.keyboard.type(text)
            pg.keyboard.press('Enter')
            pg.wait_for_timeout(60)
        f = form(pg)
        check('Intro pasa al campo siguiente y, en el último, cierra el teclado', f['time'] == ['2', '03', '04'] and f['dist'] == '5' and ev("document.activeElement.id") == '', [f, ev("document.activeElement.id")])

        print('El ritmo')
        out = []
        for t, name in KINDS:
            kind(pg, t)
            metres = t in ('row', 'swim')
            km, sec = (1.85, 2531) if metres else (12.34, 3785)
            fill(pg, str(sec // 3600), str(sec % 3600 // 60), str(sec % 60), '1850' if metres else '12,34')
            leave(pg)
            f = form(pg)
            want = ('Velocidad media ' if t in ('bike', 'ell', 'stair', 'oth') else 'Ritmo ') + pace(t, km, sec).replace('.', ',')
            if t in ('run', 'walk'):
                want += ' ' + num(km / (sec / 3600)).replace('.', ',') + ' km/h'
            if (f['pace'], f['unit'], f['t']) != (want, 'm' if metres else 'km', t):
                out.append([t, f, want])
        check('el de cada actividad, contra su cuenta; a pie, también la velocidad', not out, out)
        kind(pg, 'run')
        put(pg, '#cddist', '1,5')
        kind(pg, 'swim')
        a = form(pg)
        kind(pg, 'row')
        c = form(pg)
        kind(pg, 'bike')
        d = form(pg)
        check('al cambiar de actividad, la distancia pasa a su unidad: 1,5 km, 1500 m y otra vez 1,5 km', [(x['dist'], x['unit']) for x in (a, c, d)] == [('1500', 'm'), ('1500', 'm'), ('1,5', 'km')], [a, c, d])
        gap = ev("(()=>{const a=document.querySelector('.cd-fit').getBoundingClientRect(),i=document.querySelector('.cd-fit+i').getBoundingClientRect(),e=document.getElementById('cddist');return [Math.round(i.left-a.right),e.scrollWidth-e.clientWidth]})()")
        check('la unidad va justo detrás del número, que se ve entero', 0 <= gap[0] <= 8 and gap[1] <= 0, gap)

        print('Lo que no vale')
        ev("sheet()")
        open_it(pg)
        n = ev(LOGS + '.length')
        save(pg)
        check('sin tiempo no se guarda: se dice y se va a los minutos', ev(TOAST) == 'Indica al menos 1 minuto' and ev("document.activeElement.id") == 'cdm' and ev(LOGS + '.length') == n, [ev(TOAST), ev("document.activeElement.id")])
        fill(pg, m='30', dist='1001')
        save(pg)
        check('ni con una distancia imposible', ev(TOAST) == 'Revisa la distancia: como mucho, 1000 km' and ev("document.activeElement.id") == 'cddist' and ev(LOGS + '.length') == n, [ev(TOAST), ev("document.activeElement.id")])

        print('Lo que se guarda')
        today = datetime.date.fromisoformat(ev("dayKey(new Date())"))
        day = [(today - datetime.timedelta(days=k)).isoformat() for k in range(10)]
        ev("sheet()")
        open_it(pg)
        kind(pg, 'run')
        fill(pg, '1', '3', '5', '12,34')
        save(pg)
        L = ev(LOGS)
        want = {'d': day[0], 'n': 'Cardio · Carrera', 'v': 0, 's': 0, 'm': 63, 'q': 0, 'k': 'c', 'x': '12.34 km · 1:03:05 · 5:07 /km', 'c': {'t': 'run', 'km': 12.34, 'sec': 3785}}
        got = {k: v for k, v in L[-1].items() if k != 'id'} if L else None
        check('una carrera de hoy, como siempre se han guardado', len(L) == n + 1 and got == want, got)
        said = ev(TOAST)
        check('se dice, y la página se cierra', said == 'Cardio guardado' and nv.until(pg, "!document.getElementById('cdp')", 4000), said)
        for t, times, dist, pick in (('swim', ('', '15', ''), '750', '1'), ('ell', ('2', '30', ''), '', 'x'), ('stair', ('', '20', '30'), '', '0'), ('row', ('', '8', '5'), '2000', '0')):
            open_it(pg)
            kind(pg, t)
            fill(pg, *times, dist)
            pg.click('.cd-day [data-v="%s"]' % pick)
            pg.wait_for_timeout(60)
            if pick == 'x':
                x = form(pg)
                pg.fill('#cddate', day[8])
                check('«Otro día» pide la fecha y empieza por la que estaba puesta', x['date'] == day[0], x)
            save(pg)
        L = [[l['d'], l['n'], l['m'], l['x'], l['c']] for l in ev(LOGS)[n:]]
        check('nadar ayer, en metros; la elíptica de otro día, sin distancia; y todo por fechas', L == [
            [day[8], 'Cardio · Elíptica', 150, '2:30:00', {'t': 'ell', 'km': 0, 'sec': 9000}],
            [day[1], 'Cardio · Natación', 15, '750 m · 15:00 · 2:00 /100 m', {'t': 'swim', 'km': .75, 'sec': 900}],
            [day[0], 'Cardio · Carrera', 63, '12.34 km · 1:03:05 · 5:07 /km', {'t': 'run', 'km': 12.34, 'sec': 3785}],
            [day[0], 'Cardio · Escaleras', 21, '20:30', {'t': 'stair', 'km': 0, 'sec': 1230}],
            [day[0], 'Cardio · Remo', 8, '2000 m · 8:05 · 2:01 /500 m', {'t': 'row', 'km': 2, 'sec': 485}]], L)
        open_it(pg)
        fill(pg, m='10')
        pg.click('.cd-day [data-v=x]')
        ev("(e=>{e.value='2999-01-01';e.dispatchEvent(new Event('change',{bubbles:true}))})(document.getElementById('cddate'))")
        save(pg)
        check('una fecha que aún no ha llegado se queda en hoy', ev(LOGS + ".some(l=>l.d>dayKey(new Date()))") is False and ev(LOGS + '.length') == n + 6)
        ev("S.logs=S.logs.filter(l=>l.m!=10);saveState();A.openLogs()")
        rows = ev("[...document.querySelectorAll('#sh .item')].slice(0,5).map(r=>[r.querySelector('b').textContent,r.lastElementChild.textContent.trim()])")
        check('en Registros, la distancia en su unidad y, sin ella, el tiempo en horas y minutos', rows == [['Cardio · Remo', '2000 m'], ['Cardio · Escaleras', '21 min'], ['Cardio · Carrera', '12.3 km'], ['Cardio · Natación', '750 m'], ['Cardio · Elíptica', '2 h 30 min']], rows)
        ev("sheet();S.tab=2;R()")
        check('y suma en el Dashboard', '15.1 km en total' in ev("[...document.querySelectorAll('#app .card')].find(c=>c.querySelector('.cardio-stats')).innerText"))

        print('Las últimas sesiones')
        open_it(pg)
        rows = ev("[...document.querySelectorAll('#sh [data-a=cdAgain]')].map(r=>r.innerText.replace(/\\s+/g,' ').trim())")
        check('las tres últimas, la más reciente arriba, con su ritmo', [r.split(' ')[0] for r in rows] == ['Remo', 'Escaleras', 'Carrera'] and '2:01 /500 m 2000 m 8:05' in rows[0] and rows[1].endswith('21 min') and '5:07 /km 12,34 km 1:03:05' in rows[2], rows)
        f = form(pg)
        check('se abre con la actividad de la última vez', f['t'] == 'row' and f['time'] == ['', '', ''], f)
        pg.click('.cd-day [data-v="1"]')
        pg.click('#sh [data-a=cdAgain] >> nth=2')
        pg.wait_for_timeout(100)
        f = form(pg)
        check('al tocar una se rellena igual, sin cambiar el día, y arriba se ve', f['t'] == 'run' and f['day'] == 'Ayer' and f['time'] == ['1', '03', '05'] and f['dist'] == '12,34' and ev("document.querySelector('#sh .sheet').scrollTop") == 0, f)
        pg.click('.cd-day [data-v="0"]')
        save(pg)
        L = ev(LOGS)
        check('y se guarda como otra, hoy', len(L) == n + 6 and L[-1]['d'] == day[0] and L[-1]['c'] == {'t': 'run', 'km': 12.34, 'sec': 3785}, L[-1:])

        print('La app publicada, con lo guardado aquí')
        old.evaluate("L=>{sheet();S.logs=S.logs.filter(l=>l.k!='c').concat(L);S.logs.sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:0);saveState();A.openLogs()}", L)
        text = old.evaluate("document.querySelector('#sh .sheet').textContent")
        old.evaluate("sheet();S.tab=2;R()")
        check('lo enseña en Registros y en el Dashboard', all(x in text for x in ('Cardio · Escaleras', '2000 m · 8:05', '750 m · 15:00', 'Cardio · Elíptica')) and 'km en total' in old.evaluate("document.querySelector('#app').innerText"), text[:600])
        old.context.close()
        pg.context.close()

        print('Una pantalla estrecha y en inglés')
        pg = nv.page(b, path, nv.Library(), errs, width=360)
        # lo que ve Chrome en un Galaxy S23, con su barra: 360 × 656
        pg.set_viewport_size({'width': 360, 'height': 656})
        pg.evaluate("window.__cal=0;HTMLInputElement.prototype.showPicker=function(){window.__cal=this.id}")
        open_it(pg)
        pg.click('.cd-day [data-v=x]')
        pg.wait_for_timeout(100)
        at = pg.evaluate("[document.getElementById('cddate'),document.querySelector('#sh>.sticky-btn')].map(e=>{const r=e.getBoundingClientRect();return [Math.round(r.top),Math.round(r.bottom)]})")
        # (el iPhone lo abre al entrar en el campo; los demás, al pedirlo)
        cal = pg.evaluate('[window.__cal,document.activeElement.id]')
        check('«Otro día» abre el calendario, y la fecha queda a la vista, por encima de «Guardar»', cal == ['cddate', 'cddate'] and 0 < at[0][0] and at[0][1] <= at[1][0], [cal, at])
        pg.context.close()
        pg = nv.page(b, path, nv.Library(), errs, width=320)
        out = []
        for t, dist in (('run', '1000,25'), ('row', '100000'), ('bike', '999,99')):
            open_it(pg)
            kind(pg, t)
            fill(pg, '99', '59', '59', dist)
            leave(pg)
            bad = pg.evaluate("""(()=>{const c=document.querySelector('.cd-main').getBoundingClientRect(),out=[];
              document.querySelectorAll('.cd-types span,.cd-unit input,.cd-unit span,.cd-num b,.cd-num i,.cd-num input,.cd-extra,.cd-day button').forEach(e=>{const r=e.getBoundingClientRect();
                if(e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).display!='inline'||r.right>c.right-8||r.left<c.left)out.push([e.className||e.tagName,e.innerText||e.value,e.scrollWidth,e.clientWidth,Math.round(r.right-c.right)])});
              return out.concat(document.documentElement.scrollWidth>innerWidth?[['página']]:[])})()""")
            if bad:
                out.append([t, bad])
        check('a 320 px, con las cifras más largas, todo cabe', not out, out)
        pg.context.close()
        pg = nv.page(b, path, nv.Library(), errs, lang='en')
        pg.evaluate("S.logs.push({d:dayKey(new Date()),n:'Cardio · Escaleras',v:0,s:0,m:150,q:0,k:'c',x:'2:30:00',c:{t:'stair',km:0,sec:9000}})")
        open_it(pg)
        kind(pg, 'run')
        fill(pg, '1', '0', '0', '12.5')
        text = pg.evaluate("document.querySelector('#sh').innerText")
        miss = pg.evaluate("[...(window.__i18nMiss||[])].filter(x=>/cardio|Actividad|Escaleras|Hora|Minuto|Segundo|Distancia|Opcional|Ritmo|Velocidad|Día|Otro|sesion|Toca/.test(x))")
        check('en inglés, todo traducido y con punto decimal', all(x in text for x in ('Log cardio', 'Running', 'Stairs', 'Hours', 'Distance', 'Pace', '12.5 km/h', 'Latest sessions', '2 h 30 min')) and form(pg)['pace'].startswith('Pace 4:48 /km')
              and not miss, [text[:400], miss])
        pg.context.close()
        check('sin errores de página', not errs, errs)
        b.close()
    print('\n%d correctas, %d fallan' % (len(passes), len(fails)))
    return not fails


if __name__ == '__main__':
    a = sys.argv[1:]
    sys.exit(0 if main(a[0] if a else 'dist/pruebas/index.html', a[1] if len(a) > 1 else 'dist/stratafit.html') else 1)
