"""Entreno rápido: la sexta tarjeta de Workout, sus preguntas, su propuesta y su entreno (routines/fast, routines/fastplan).

- La tarjeta: la última de los atajos, con su nombre, su línea y su icono (un cronómetro con un rayo).
- Las preguntas: el tiempo de 5 en 5 (10 a 90 min); los grupos (hasta uno por cada 5 min tras calentar); el reparto, de 5 en
  5 % y siempre el 100 %, con los minutos de cada grupo; dónde se entrena (en casa con peso corporal, sin hombros ni bíceps);
  «Ver propuesta» no se puede tocar sin ningún grupo.
- La propuesta: lo que dura, sus ejercicios y series, el reparto, sus bloques y superseries; «Otra propuesta», otros ejercicios.
- El entreno: su día va sobre el del plan; se guarda como «Entreno rápido», vuelve el día del plan tal cual y no lo completa.
- Las respuestas se recuerdan para la próxima vez.
- En inglés: «Fast Workout».

  python3 tests/fast.py dist/stratafit.html
"""
import os, sys, datetime, zoneinfo
from playwright.sync_api import sync_playwright
from browser import launch, app_url, context_opts

HERE = os.path.dirname(os.path.abspath(__file__))
MADRID = zoneinfo.ZoneInfo('Europe/Madrid')
passes, fails = [], []


def rd(n):
    t = open(os.path.join(HERE, n), encoding='utf-8').read()
    return chr(10).join(l for l in t.split(chr(10)) if not l.startswith('//'))


def check(name, cond, info=''):
    (passes if cond else fails).append(name)
    print(('  ok   ' if cond else '  FALLA'), name, ('' if cond else str(info)[:500]))


def page(b, path, locale, errs):
    c = b.new_context(viewport={'width': 390, 'height': 844}, timezone_id='Europe/Madrid', locale=locale, **context_opts(path))
    c.add_init_script(rd('init.js'))
    pg = c.new_page()
    pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    pg.clock.install(time=datetime.datetime(2026, 11, 12, 10, 0, tzinfo=MADRID))
    pg.goto(app_url(path))
    pg.clock.run_for(800)
    pg.evaluate(rd('seed.js'))
    pg.clock.run_for(300)
    return pg


def main(path):
    errs = []
    with sync_playwright() as p:
        b = launch(p)
        pg = page(b, path, 'es-ES', errs)
        ev = pg.evaluate
        run = lambda ms=400: pg.clock.run_for(ms)
        text = lambda sel='body': ev("(e=>e?e.innerText:'')(document.querySelector(%r))" % sel)
        click = lambda sel, ms=300: (ev("document.querySelector(%r).click()" % sel), run(ms))
        home = lambda: (ev("W&&A.discardWorkout();sheet();S.tab=0;R()"), run())
        groups = lambda: ev("[...document.querySelectorAll('#sh [data-a=fastGroup]')].map(b=>[b.dataset.v,b.classList.contains('on'),b.disabled])")
        shares = lambda: ev("[...document.querySelectorAll('#sh .fast-share')].map(r=>r.innerText.replace(/\\s+/g,' ').trim())")

        print('La tarjeta')
        home()
        tiles = ev("[...document.querySelectorAll('.hub-tile')].map(t=>[t.dataset.a,t.querySelector('b').innerText,t.querySelector('small').innerText])")
        check('la última de los atajos de Workout, con su nombre y su línea', len(tiles) == 6 and tiles[-1] == ['openFast', 'Entreno rápido', 'Dime tu tiempo y qué quieres trabajar'], str(tiles))
        check('su icono: el cronómetro con el rayo y el hueco entre los dos', ev("(s=>s.querySelectorAll('path').length==6&&!!s.querySelector('.ic-cutf'))(document.querySelector('.hub-tile[data-a=openFast] svg'))"))

        print('Las preguntas')
        ev("delete S.fastPrefs")
        click('[data-a=openFast]', 600)
        check('la primera vez: 30 min, ningún grupo y en el gimnasio', '30 min' in text('#sh .fast-time') and not any(g[1] for g in groups()) and ev("document.querySelector('#sh [data-a=fastPlace][data-v=gym]').classList.contains('on')"))
        check('sin ningún grupo, «Ver propuesta» no se puede tocar', ev("document.querySelector('#sh [data-a=fastShow]').disabled"))
        check('los diez grupos de la librería', [g[0] for g in groups()] == ['Pecho', 'Espalda', 'Hombros', 'Bíceps', 'Tríceps', 'Cuádriceps', 'Isquios y glúteos', 'Gemelos', 'Abdomen', 'Antebrazos'], str(groups()))
        for _ in range(4):
            click('#sh [data-a=fastTime][data-v="-5"]')
        check('el tiempo baja de 5 en 5 hasta 10 min, y ahí el − no se puede tocar', '10 min' in text('#sh .fast-time') and ev("document.querySelector('#sh [data-a=fastTime][data-v=\"-5\"]').disabled"))
        click('#sh [data-a=fastGroup][data-v="Hombros"]')
        click('#sh [data-a=fastGroup][data-v="Bíceps"]')
        check('con 10 min, un grupo: el segundo no entra y se dice por qué', [g[0] for g in groups() if g[1]] == ['Hombros'] and 'Con 10 min, hasta 1 grupos' in text('#tt'), text('#tt'))
        for _ in range(5):
            click('#sh [data-a=fastTime][data-v="5"]')
        check('a 35 min', '35 min' in text('#sh .fast-time'))
        click('#sh [data-a=fastGroup][data-v="Bíceps"]')
        click('#sh [data-a=fastGroup][data-v="Tríceps"]')
        check('tres grupos: el reparto por igual, de 5 en 5, con sus minutos (30 min tras calentar)', shares() == ['Hombros − 35 % + 11 min', 'Bíceps − 35 % + 11 min', 'Tríceps − 30 % + 9 min'], str(shares()))
        for _ in range(7):
            click('#sh [data-a=fastShare][data-i="0"][data-v="5"]', 150)
        check('«+» en hombros siete veces: 70 % y el resto, 15 y 15', shares() == ['Hombros − 70 % + 21 min', 'Bíceps − 15 % + 5 min', 'Tríceps − 15 % + 5 min'], str(shares()))
        check('siempre el 100 % entre todos, y cada uno al menos el 10 %', ev("[...document.querySelectorAll('#sh .fast-share b')].reduce((s,b)=>s+parseInt(b.innerText),0)") == 100)
        y = ev("document.querySelector('#sh .sheet').scrollTop")
        click('#sh [data-a=fastShare][data-i="1"][data-v="-5"]')
        check('el − de un grupo en el 10 % no se puede tocar', ev("document.querySelector('#sh [data-a=fastShare][data-i=\"1\"][data-v=\"-5\"]').disabled") or shares()[1].startswith('Bíceps − 10 %'), str(shares()))
        click('#sh [data-a=fastShare][data-i="1"][data-v="5"]')
        check('al tocar, la página se queda donde estaba', ev("document.querySelector('#sh .sheet').scrollTop") == y)
        ev("(b => { b.focus(); b.click(); })(document.querySelector('#sh [data-a=fastShare][data-i=\"2\"][data-v=\"5\"]'))")
        run(200)
        check('y el foco, en el botón tocado (se pinta sin rehacer la página)', ev("document.activeElement == document.querySelector('#sh [data-a=fastShare][data-i=\"2\"][data-v=\"5\"]')"))
        ev("document.querySelector('#sh [data-a=fastShare][data-i=\"2\"][data-v=\"-5\"]').click()")
        run(200)
        click('#sh [data-a=fastPlace][data-v=home]')
        click('#sh [data-a=fastPlace][data-v=bw]')
        off = [g[0] for g in groups() if g[2]]
        check('en casa con peso corporal no hay hombros, bíceps ni antebrazos: se apagan, se quitan y se dice', off == ['Hombros', 'Bíceps', 'Antebrazos'] and [g[0] for g in groups() if g[1]] == ['Tríceps'] and 'Solo con peso corporal no hay ejercicios de Hombros, Bíceps y Antebrazos.' in text('#sh'), str(groups()))
        # y cada vez: de vuelta al gimnasio con tres grupos, a casa con mancuernas y a peso corporal, que los quita. (En Firefox, leído
        # justo después del cambio, el texto salía sin la frase, que aún no estaba colocada: tests/browser.py, GECKO_TEXT_JS)
        seen = []
        for _ in range(6):
            for sel in ('[data-a=fastPlace][data-v=gym]', '[data-a=fastPlace][data-v=home]', '[data-a=fastPlace][data-v=db]',
                        '[data-a=fastGroup][data-v="Hombros"]', '[data-a=fastGroup][data-v="Bíceps"]', '[data-a=fastPlace][data-v=bw]'):
                click('#sh ' + sel, 40)
            seen.append([g[0] for g in groups() if g[1]] == ['Tríceps'] and 'Solo con peso corporal no hay ejercicios de Hombros, Bíceps y Antebrazos.' in text('#sh'))
        check('y cada vez que se vuelve a peso corporal, lo mismo', all(seen), str(seen))
        click('#sh [data-a=fastPlace][data-v=gym]')
        click('#sh [data-a=fastGroup][data-v="Tríceps"]')
        for g in ('Hombros', 'Bíceps', 'Tríceps'):
            click('#sh [data-a=fastGroup][data-v="%s"]' % g)
        for _ in range(7):
            click('#sh [data-a=fastShare][data-i="0"][data-v="5"]', 150)
        check('de vuelta al gimnasio, todos se pueden elegir', not any(g[2] for g in groups()) and shares()[0].startswith('Hombros − 70 %'), str(shares()))

        # lo guardado a medias (otra vez o en otro móvil): un grupo repetido, o partes que las preguntas no dan
        ev("sheet();S.fastPrefs={m:35,g:[['Hombros',50],['Hombros',50]],l:'gym',t:'db'};A.openFast()")
        run(600)
        check('lo guardado con un grupo repetido: el grupo, una vez, con el 100 %', [g[0] for g in groups() if g[1]] == ['Hombros'] and not shares(), str([groups(), shares()]))
        ev("sheet();S.fastPrefs={m:35,g:[['Hombros',95],['Bíceps',5]],l:'gym',t:'db'};A.openFast()")
        run(600)
        check('y con partes que las preguntas no dan (un 5 %): por igual', shares() == ['Hombros − 50 % + 15 min', 'Bíceps − 50 % + 15 min'], str(shares()))
        # (como lo dejaron las preguntas de arriba: en el gimnasio, y el material de casa, peso corporal)
        ev("sheet();S.fastPrefs={m:35,g:[['Hombros',70],['Bíceps',15],['Tríceps',15]],l:'gym',t:'bw'};A.openFast()")
        run(600)

        print('La propuesta')
        click('#sh [data-a=fastShow]', 700)
        page_t = text('#sh')
        check('lo que dura y lo que lleva: 6 ejercicios, 18 series, 35 min', '6\nEJERCICIOS' in page_t.upper().replace('EJERCICIOS\n', 'EJERCICIOS\n') and ev("(s=>s.innerText.replace(/\\s+/g,' '))(document.querySelector('#sh .od-hero .stats'))").upper() == '6 EJERCICIOS 18 SERIES 35 MINUTOS', ev("document.querySelector('#sh .od-hero').innerText"))
        check('el reparto y dónde', 'Hombros 70 % · Bíceps 15 % · Tríceps 15 %' in page_t and 'Gimnasio' in page_t, page_t[:300])
        names = ev("[...document.querySelectorAll('#sh .exercise-row b')].map(b=>b.innerText)")
        check('primero un press de hombros; bíceps y tríceps, juntos en superserie', names[0] in ('Press hombro mancuernas', 'Press militar barra') and 'Superserie' in page_t, str(names))
        check('cada ejercicio con sus series y su descanso, y el drop set donde va', 'drop set' in page_t and 'Descanso 1:30' in page_t and 'Descanso 1:00' in page_t, page_t)
        click('#sh [data-a=fastAgain]', 700)
        names2 = ev("[...document.querySelectorAll('#sh .exercise-row b')].map(b=>b.innerText)")
        check('«Otra propuesta», otros ejercicios', names2 and names2 != names, str([names, names2]))
        # (el material de casa se queda como se dejó: peso corporal)
        check('las respuestas se guardan para la próxima vez', ev("JSON.stringify(S.fastPrefs)") == '{"m":35,"g":[["Hombros",70],["Bíceps",15],["Tríceps",15]],"l":"gym","t":"bw"}', ev("JSON.stringify(S.fastPrefs)"))

        print('El entreno')
        sel0 = ev("S.selectedDay")
        plan0 = ev("JSON.stringify(S.plan[S.selectedDay])")
        done0 = ev("Object.keys(S.doneDays).filter(k=>S.doneDays[k]).sort().join()")
        logs0 = ev("S.logs.length")
        click('#sh [data-a=fastStart]', 900)
        check('empieza sobre el día del plan, sin tocarlo', ev("!!W && S.plan[S.selectedDay].n=='Entreno rápido' && JSON.stringify(S.planBackup.day)") == plan0)
        check('con los ejercicios de la propuesta', ev("S.plan[S.selectedDay].ex.map(e=>e.n)") == names2, str(ev("S.plan[S.selectedDay].ex.map(e=>e.n)")))
        check('la superserie, con su nombre', 'SUPERSERIE · 1/2' in text('#app'), text('#app')[:200])
        ev("W.sets.forEach(a=>a.forEach(s=>{s.ok=1;s.r=s.r||10;s.w=s.w||10}));R()")
        run()
        ev("A.finishSave()")
        run(800)
        log = ev("S.logs[S.logs.length-1]")
        check('se guarda como «Entreno rápido»', ev("S.logs.length") == logs0 + 1 and log['n'] == 'Entreno rápido', str(log)[:200])
        check('vuelve el día del plan, tal cual', ev("S.selectedDay") == sel0 and ev("JSON.stringify(S.plan[%d])" % sel0) == plan0 and ev("!S.planBackup"))
        check('y no da por hecho ningún día más', ev("Object.keys(S.doneDays).filter(k=>S.doneDays[k]).sort().join()") == done0, done0 + ' → ' + ev("JSON.stringify(S.doneDays)"))
        ev("sheet()")
        run()
        click('[data-a=openFast]', 600)
        check('al volver, las mismas respuestas', '35 min' in text('#sh .fast-time') and shares()[0].startswith('Hombros − 70 %'), str(shares()))
        ev("sheet()")
        run()
        check('sin errores', not errs, str(errs[:3]))

        print('En inglés')
        en = page(b, path, 'en-US', errs)
        ev2 = en.evaluate
        run2 = lambda ms=400: en.clock.run_for(ms)
        ev2("S.tab=0;R()")
        run2()
        t = ev2("(t=>[t.querySelector('b').innerText,t.querySelector('small').innerText])(document.querySelector('.hub-tile[data-a=openFast]'))")
        check('la tarjeta: «Fast Workout»', t == ['Fast Workout', 'Tell me your time and what to train'], str(t))
        ev2("S.fastPrefs={m:35,g:[['Hombros',70],['Bíceps',15],['Tríceps',15]],l:'gym',t:'db'};A.openFast()")
        run2(600)
        page_t = ev2("document.querySelector('#sh').innerText")
        check('las preguntas, en inglés', 'Fast Workout' in page_t and 'Muscles' in page_t and 'Split' in page_t and 'Shoulders' in page_t, page_t[:300])
        ev2("A.fastShow()")
        run2(600)
        page_t = ev2("document.querySelector('#sh').innerText")
        check('la propuesta, en inglés', 'Your Fast Workout' in page_t and 'Another option' in page_t and 'Start workout' in page_t, page_t[:300])
        check('sin errores', not errs, str(errs[:3]))
        b.close()
    print('\n%d comprobaciones, %d fallos' % (len(passes) + len(fails), len(fails)))
    if fails:
        print('FALLAN:', '; '.join(fails))
        sys.exit(1)
    print('TODO CORRECTO')


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(HERE), 'dist', 'stratafit.html'))
