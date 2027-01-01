"""Versión de pruebas (16-12-2026 y 30-12-2026): los ejercicios con el nombre de su lote de animaciones, los que la librería no tenía y
los que se cuentan como en su animación (src/js/library/nombres, README.md; lo que cambia en core/i18n, core/html, i18n/en-library,
workout/equipmap y data/equipment, en pruebas/parches/08-nombres.json), en el navegador.
- La app publicada, igual: «Press banca» se llama así y no hay cruce de poleas nuevo.
- En la librería, cada uno de los 11 se ve con el nombre de su lote, en su ficha (library/ficha) y en las listas, con su animación. Y los
  cinco «pull over», escritos así, separado, como pidió el propietario el 31-12-2026: también su título en la lista de Pecho, su máquina y cómo se hace.
- Se encuentran al buscarlos por el nombre del lote y también por el de siempre; los «pull over», también escritos junto.
- El cruce de poleas: el de siempre se ve como «Cruce de poleas alto», con la animación de L08-04 y lo que decía (poleas
  altas); el nuevo, como «Cruce de poleas», con la de L08-02, su consejo y cómo se hace; en la lista de Pecho, en su sitio.
- El remo con mancuerna se cuenta de pie, como se ve en su animación (L02-04, corregida el 23-12-2026), en español y en
  inglés; en la app publicada, con la rodilla en el banco, como su figura. Y los otros diez de LOT_HOWTO, de los lotes 12 a 20, igual:
  con la suya y lo que se ve en ella.
- Los pájaros en polea cruzada y con banda vuelven a la librería: con su animación, su consejo y cómo se hace, en la lista de Hombros
  entre los pájaros, y se encuentran al buscarlos (los que ocuparon su sitio ya no salen por ese nombre). Lo que se guardó con ese
  nombre vuelve a ser suyo; en la app publicada, que no los tiene, sigue siendo el que quedó.
- El equipamiento del día: las elevaciones tumbado de lado, con el banco inclinado; el remo posterior, sin banco; y la máquina de
  elevaciones laterales, sin decir que es de pie.
- En el entreno (el día y la sesión) y en un programa predefinido, igual, y lo que identifica al ejercicio (el data-n de su imagen) sigue
  siendo su nombre de siempre; con un historial guardado con ese nombre, su mejor marca sale en su ficha y lo guardado no cambia de nombre.
- En inglés, el nombre de su lote, traducido (Barbell bench press, High cable crossover, Cable crossover…), sin frases sin
  traducir. Y sin errores de página.

  python3 build.py && python3 build.py --pruebas && python3 tests/nombres.py [dist/pruebas/index.html] [dist/stratafit.html]
"""
import json
import os
import subprocess
import sys

from playwright.sync_api import sync_playwright

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import nutricion_v5 as nv  # noqa: E402  la página con la cuenta de prueba
from browser import launch  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = json.load(open(os.path.join(ROOT, 'src', 'media', 'ejercicios', 'animaciones.json'), encoding='utf-8'))
BY = {r['ejercicio']: r for r in DATA['m']}
LOT, HOWTO, NEW = json.loads(subprocess.run(
    ['node', '--input-type=module', '-e', "import(%s).then(m=>process.stdout.write(JSON.stringify([m.LOT_NAMES,m.LOT_HOWTO,m.LOT_EXERCISES])))"
     % json.dumps('file://' + os.path.join(ROOT, 'src', 'js', 'library', 'nombres', 'datos.js'))], capture_output=True, text=True, check=True).stdout)
# lo que cuenta la versión de pruebas de los que no son el cruce de poleas ni el remo con mancuerna: nombre → [consejo, cómo se hace]
TOLD = {**{x['n']: x['es'] for x in NEW[1:]}, **{n: t for n, t in HOWTO.items() if n != 'Remo mancuerna'}}
EN = {'Flexiones con manos elevadas': 'Incline push-ups', 'Flexiones con pies elevados': 'Decline push-ups', 'Press banca': 'Barbell bench press',
      'Press inclinado barra': 'Incline barbell press', 'Press banca mancuernas': 'Dumbbell bench press', 'Press inclinado mancuernas': 'Incline dumbbell press',
      'Aperturas mancuernas': 'Dumbbell flyes', 'Remo mancuerna': 'Dumbbell row', 'Fondos': 'Forward-leaning parallel bar dips',
      'Cruce de poleas': 'High cable crossover', 'Cruce de poleas medio': 'Cable crossover', 'Jalón con brazos rectos con cuerda': 'Rope pullover',
      'Pullover en polea': 'Cable pullover', 'Pullover máquina': 'Machine pullover', 'Pullover mancuerna': 'Dumbbell pullover', 'Pullover con barra Z': 'EZ-bar pullover'}
# los cinco del mismo movimiento, como se ven
OVER = ['Pull over con barra Z', 'Pull over con cuerda', 'Pull over en polea', 'Pull over mancuerna', 'Pull over máquina']
passes, fails = [], []
# el texto que se ve, con los espacios duros como espacios
TEXT = "(e=>e?e.textContent.replace(/\\u00a0/g,' ').replace(/\\s+/g,' ').trim():null)(%s)"


def check(name, cond, info=''):
    (passes if cond else fails).append(name)
    print(('  ok   ' if cond else '  FALLA'), name, ('' if cond else str(info)[:700]))


def detail(pg, n):
    """La ficha de la librería del ejercicio `n`: su título, el vídeo y la portada de su animación y lo que dice; y en la app publicada, que lo lleva, su
    botón «Cómo se hace: …»."""
    pg.evaluate("A.closeSheet()")
    pg.wait_for_timeout(200)
    pg.evaluate("n=>A.exerciseDetail(exAll().findIndex(e=>e.n==n))", n)
    pg.wait_for_timeout(500)
    return pg.evaluate("""(()=>{const q=s=>document.querySelector('#sh '+s),f=q('[data-a=exerciseHowTo]'),st=q('.anim-stage');
      const t=e=>e?e.textContent.replace(/\\u00a0/g,' ').replace(/\\s+/g,' ').trim():null;
      return {title:t(q('h2')),label:f&&f.getAttribute('aria-label').replace(/\\u00a0/g,' '),anim:st&&st.dataset.anim||'',
      poster:(st&&st.querySelector('img.anim-poster')||{}).src||'',text:t(document.querySelector('#sh'))}})()""")


def moves(d, n):
    """¿Lleva la ficha `d` la animación del ejercicio `n`? Su vídeo y su portada."""
    return d['anim'].endswith(BY[n]['mp4']) and d['poster'].endswith(BY[n]['portada'])


def howto(pg, n):
    pg.evaluate("A.closeSheet()")
    pg.wait_for_timeout(200)
    pg.evaluate("n=>A.exerciseHowTo(0,{dataset:{n}})", n)
    pg.wait_for_timeout(900)
    return pg.evaluate("""(()=>{const st=document.querySelector('#sh .anim-stage');const t=e=>e?e.textContent.replace(/\\u00a0/g,' ').replace(/\\s+/g,' ').trim():'';
      return {anim:st?st.dataset.anim||'':'',text:t(document.querySelector('#sh'))}})()""")


def search(pg, q):
    """Los nombres que salen al buscar `q` en la librería, como se ven."""
    return pg.evaluate("""q=>{libState.q=q;const d=document.createElement('div');d.innerHTML=libBody();libState.q='';
      return [...d.querySelectorAll('.exercise-cell b')].map(b=>b.textContent.replace(/\\u00a0/g,' ').trim()).filter(Boolean)}""", q)


def main(path, prod):
    with sync_playwright() as p:
        b = launch(p)
        errs = []

        print('La app publicada, igual')
        pg = nv.page(b, prod, nv.Library(), errs)
        ev = pg.evaluate
        d = detail(pg, 'Press banca')
        check('«Press banca» se llama así, sin el nombre del lote, y no hay cruce de poleas nuevo',
              d['title'] == 'Press banca' and d['label'] == 'Cómo se hace: Press banca' and not ev("EXERCISES.some(e=>e.n=='Cruce de poleas medio')")
              and not ev("!!(globalThis.ffPruebas&&globalThis.ffPruebas.exShown)"), str(d))
        d = detail(pg, 'Jalón con brazos rectos con cuerda')
        check('y el jalón con brazos rectos con cuerda, también', d['title'] == 'Jalón con brazos rectos con cuerda', str(d))
        h0 = howto(pg, 'Remo mancuerna')
        check('el remo con mancuerna, con la rodilla en el banco, como su figura', 'Apoya una rodilla y la mano del mismo lado' in h0['text'] and not h0['anim'], str(h0))
        h0 = howto(pg, 'Pájaros con banda')
        check('los pájaros con banda, que no tiene, siguen siendo el pull-apart', 'Sepárala abriendo los brazos hacia los lados hasta que toque el pecho' in h0['text']
              and ev("exByName('Pájaros con banda').n") == 'Pull-apart con banda', str(h0))
        pg.context.close()

        print('La librería, con el nombre de los lotes')
        pg = nv.page(b, path, nv.Library(), errs)
        ev = pg.evaluate
        bad = []
        for n, s in LOT.items():
            d = detail(pg, n)
            if not (d['title'] == s and moves(d, n) and 'Cómo se hace' in d['text']):
                bad.append([n, d['title'], d['anim'][-40:], d['poster'][-40:], d['text'][:120]])
        check('las 16 fichas: el nombre de su lote (y cinco, el que pidió el propietario), su animación y cómo se hace', len(LOT) == 16 and not bad, str(bad))
        ev("A.closeSheet()")
        found = {q: search(pg, q) for q in ('press banca con barra', 'press inclinado barra', 'flexiones inclinadas', 'cruce de poleas alto', 'fondos en paralelas inclinado')}
        check('se encuentran por el nombre del lote y por el de siempre, y se ven con el del lote',
              'Press banca con barra' in found['press banca con barra'] and 'Press banca' not in found['press banca con barra']
              and 'Press inclinado con barra' in found['press inclinado barra'] and 'Flexiones inclinadas' in found['flexiones inclinadas']
              and 'Cruce de poleas alto' in found['cruce de poleas alto'] and 'Cruce de poleas' not in found['cruce de poleas alto']
              and 'Fondos en paralelas inclinado adelante' in found['fondos en paralelas inclinado'], json.dumps(found, ensure_ascii=False))
        found = {q: search(pg, q) for q in ('pull over', 'pullover', 'brazos rectos con cuerda', 'pull over con mancuerna', 'pullover con mancuerna', 'pull over en máquina')}
        check('los cinco «pull over», escritos junto o separado; y el de la cuerda, también por el nombre de siempre',
              sorted(found['pull over']) == sorted(found['pullover']) == OVER and found['brazos rectos con cuerda'] == ['Pull over con cuerda']
              and found['pull over con mancuerna'] == found['pullover con mancuerna'] == ['Pull over mancuerna'] and found['pull over en máquina'] == ['Pull over máquina'],
              json.dumps(found, ensure_ascii=False))
        ev("A.openLibrary();A.libraryGroup(0,{dataset:{v:'Espalda'}})")
        pg.wait_for_timeout(500)
        rows = ev("[...document.querySelectorAll('#sh b, #app b')].map(b=>b.textContent.replace(/\\u00a0/g,' ').trim())")
        check('en la lista de Espalda, en su sitio y sin el nombre de siempre',
              [r for r in rows if 'ull' in r and 'over' in r] == ['Pull over en polea', 'Pull over máquina', 'Pull over con cuerda'] and not any('brazos rectos' in r for r in rows), str(rows)[:600])
        ev("A.openLibrary();A.libraryGroup(0,{dataset:{v:'Pecho'}})")
        pg.wait_for_timeout(500)
        rows = ev("[...document.querySelectorAll('#sh b, #app b')].map(b=>b.textContent.replace(/\\u00a0/g,' ').trim())")
        cross = [r for r in rows if r.startswith('Cruce de poleas') or r == 'Aperturas en polea']
        check('en la lista de Pecho, los cruces en su sitio: aperturas en polea, el nuevo, el alto y el bajo',
              cross[:4] == ['Aperturas en polea', 'Cruce de poleas', 'Cruce de poleas alto', 'Cruce de poleas bajo'], str(cross))
        titles = ev("[...document.querySelectorAll('#sh .section-label')].map(e=>e.textContent.trim())")
        seen = ev("document.querySelector('#sh').textContent")
        h = howto(pg, 'Pullover máquina')
        ev("A.closeSheet();S.plan[0]={n:'Prueba',ex:[{n:'Pullover máquina',s:3}]};S.selectedDay=0;saveState();R();A.openOverview()")
        pg.wait_for_timeout(350)
        gear = ev("document.querySelector('#app .equip-open').getAttribute('aria-label')")
        ev("A.overviewBack()")
        check('«pull over», separado también donde no es un nombre: el título de los dos de Pecho, la máquina y cómo se hace',
              'Pull over' in titles and 'ullover' not in seen and 'Siéntate en la máquina de pull over' in h['text'] and 'ullover' not in h['text']
              and gear == 'Equipamiento (1): Máquina de pull over', json.dumps([titles, h['text'][:200], gear], ensure_ascii=False))

        print('El cruce de poleas')
        h1 = howto(pg, 'Cruce de poleas')
        check('el de siempre se ve como «Cruce de poleas alto», con la animación de L08-04 y lo que decía (poleas altas)',
              h1['anim'].split('/')[-1].startswith('L08-04.') and 'Cruce de poleas alto' in h1['text'] and 'Con las poleas altas' in h1['text'], str(h1))
        h2 = howto(pg, 'Cruce de poleas medio')
        check('el nuevo, como «Cruce de poleas», con la animación de L08-02 y cómo se hace',
              h2['anim'].split('/')[-1].startswith('L08-02.') and h2['text'].startswith('Cruce de poleas') and not h2['text'].startswith('Cruce de poleas alto')
              and 'Con las poleas a la altura de los hombros' in h2['text'], str(h2))
        h3 = howto(pg, 'Remo mancuerna')
        check('el remo con mancuerna, de pie y con la mano en el respaldo, como en su animación (L02-04, corregida el 23-12)',
              h3['anim'].split('/')[-1].startswith('L02-04.59fecd26') and 'Coloca ambos pies en el suelo' in h3['text'] and 'respaldo del banco ajustado a 45°' in h3['text']
              and 'rodilla y la mano' not in h3['text'], str(h3))
        d = detail(pg, 'Cruce de poleas medio')
        check('su ficha: «Cruce de poleas», su consejo, sus músculos y su animación',
              d['title'] == 'Cruce de poleas' and 'Sube las poleas a la altura de los hombros' in d['text'] and 'Pectoral' in d['text']
              and moves(d, 'Cruce de poleas medio'), str(d))

        print('Los de los lotes 11 a 20: los pájaros que vuelven y los que se cuentan como se ven')
        bad = []
        for n, (tip, how) in TOLD.items():
            h = howto(pg, n)
            if not (h['anim'].split('/')[-1] == BY[n]['mp4'] and h['text'].startswith(n) and how in h['text']):
                bad.append([n, h['anim'], h['text'][:200]])
            d = detail(pg, n)
            if not (d['title'] == n and tip in d['text'] and how in d['text'] and moves(d, n)):
                bad.append([n, d['title'], d['anim'], d['text'][:200]])
        check('los 12, con su animación, su consejo y cómo se hace tal como se ve', len(TOLD) == 12 and not bad, json.dumps(bad[:3], ensure_ascii=False))
        ev("A.closeSheet();A.openLibrary();A.libraryGroup(0,{dataset:{v:'Hombros'}})")
        pg.wait_for_timeout(500)
        rows = ev("[...document.querySelectorAll('#sh b, #app b')].map(b=>b.textContent.replace(/\\u00a0/g,' ').trim())")
        rear = [r for r in rows if r.startswith('Pájaros')]
        check('los pájaros en polea cruzada y con banda, en la lista de Hombros, entre los pájaros',
              rear == ['Pájaros mancuernas', 'Pájaros en máquina', 'Pájaros en polea', 'Pájaros en polea cruzada', 'Pájaros en banco inclinado', 'Pájaros con banda'], str(rear))
        found = {q: search(pg, q) for q in ('pájaros con banda', 'pájaros en polea cruzada', 'pajaros')}
        check('se encuentran al buscarlos, sin el que ocupó su sitio', found['pájaros con banda'] == ['Pájaros con banda'] and found['pájaros en polea cruzada'] == ['Pájaros en polea cruzada']
              and set(rear) <= set(found['pajaros']) and 'Pull-apart con banda' not in found['pajaros'], json.dumps(found, ensure_ascii=False))
        check('lo que se guardó con ese nombre vuelve a ser suyo; los demás que se quitaron siguen siendo el que quedó',
              ev("['Pájaros con banda','Pájaros en polea cruzada','Prensa 45°','Jalón con brazos rectos'].map(n=>exByName(n).n)")
              == ['Pájaros con banda', 'Pájaros en polea cruzada', 'Prensa', 'Pullover en polea'])
        gear = {}
        for n in ('Elevaciones laterales tumbado de lado', 'Remo posterior con mancuernas', 'Elevaciones laterales en máquina', 'Pájaros con banda', 'Pájaros en polea cruzada'):
            ev("n=>{A.closeSheet();S.plan[0]={n:'Prueba',ex:[{n,s:3}]};S.selectedDay=0;saveState();R();A.openOverview()}", n)
            pg.wait_for_timeout(350)
            gear[n] = ev("document.querySelector('#app .equip-open').getAttribute('aria-label')").split(': ')[1]
            ev("A.overviewBack()")
        check('su equipamiento: con el banco inclinado, sin banco y la máquina de elevaciones laterales, sin decir que es de pie',
              list(gear.values()) == ['Mancuerna y Banco inclinado', 'Mancuerna', 'Máquina elevación lateral', 'Banda larga', 'Polea'], json.dumps(gear, ensure_ascii=False))

        print('En el entreno')
        hist = [{'d': '2026-12-10', 's': [[8, 90, 0, 0]]}]
        ev("h=>{S.exerciseHistory=Object.assign({},S.exerciseHistory,{'Press banca':h});S.plan[0]={n:'Prueba',ex:[{n:'Press banca',s:3},{n:'Fondos',s:3},"
           "{n:'Cruce de poleas',s:3},{n:'Cruce de poleas medio',s:3}]};S.selectedDay=0;saveState();R()}", hist)
        ev("A.openOverview()")
        pg.wait_for_timeout(700)
        day = ev(TEXT % "document.getElementById('app')")
        check('el día: cada uno con el nombre de su lote', all(x in day for x in ('Press banca con barra', 'Fondos en paralelas inclinado adelante', 'Cruce de poleas alto'))
              and 'Cruce de poleas Cruce' not in day, day[:600])
        tap = ev("[...document.querySelectorAll('#app .exercise-row .thumb')].map(t=>[t.dataset.n,(t.getAttribute('aria-label')||'').replace(/\\u00a0/g,' ')])")
        check('lo que abre la ficha de cada uno, con su nombre de siempre; lo que se lee, con el de su lote', tap == [['Press banca', 'Cómo se hace: Press banca con barra'],
              ['Fondos', 'Cómo se hace: Fondos en paralelas inclinado adelante'], ['Cruce de poleas', 'Cómo se hace: Cruce de poleas alto'],
              ['Cruce de poleas medio', 'Cómo se hace: Cruce de poleas']], str(tap))
        ev("A.overviewBack()")
        pg.wait_for_timeout(300)
        ev("A.startWorkout()")
        pg.wait_for_timeout(900)
        ses = ev(TEXT % "document.getElementById('app')")
        check('la sesión: el ejercicio que toca, con el nombre de su lote', 'Press banca con barra' in ses, ses[:400])
        ev("A.discardWorkout&&A.discardWorkout()")
        pg.wait_for_timeout(400)
        ev("A.closeSheet();A.closeMenu&&A.closeMenu()")
        ev("A.closeSheet();A.openPrograms();A.openProgramPreview(0,{})")
        pg.wait_for_timeout(700)
        prog = ev(TEXT % "document.getElementById('sh')||document.getElementById('app')")
        check('un programa predefinido (Bro Split): sus ejercicios, con el nombre de su lote', 'Press banca con barra' in prog and 'Cruce de poleas alto' in prog
              and 'Fondos en paralelas inclinado adelante' in prog, prog[:500])
        d = detail(pg, 'Press banca')
        check('su historial, guardado con el nombre de siempre, sigue con él: su mejor marca sale en su ficha', 'Tu mejor marca' in d['text'] and '90' in d['text'], d['text'][:500])
        stored = ev("savesDone&&savesDone().then?savesDone().then(()=>window.__stored()):window.__stored()")
        check('y lo guardado no cambia de nombre', stored and 'Press banca' in (stored.get('hist') or stored.get('exerciseHistory') or {})
              and not any(k in json.dumps(stored, ensure_ascii=False) for k in ('Press banca con barra', 'Fondos en paralelas inclinado adelante')), str(stored)[:300])
        check('sin errores de página', not errs, str(errs[:5]))
        pg.context.close()

        print('En inglés')
        errs2 = []
        pg = nv.page(b, path, nv.Library(), errs2, lang='en')
        ev = pg.evaluate
        bad = [[n, d['title']] for n in EN for d in [detail(pg, n)] if d['title'] != EN[n]]
        check('cada uno, con el nombre de su lote en inglés (Barbell bench press, High cable crossover, Cable crossover…)', not bad, str(bad))
        h2 = howto(pg, 'Cruce de poleas medio')
        # (los consejos y cómo se hace llegan ya en inglés, y también se apuntan: no cuentan)
        miss = ev("[...(window.__i18nMiss||[])].filter(x=>/poleas|Press|Fondos|Flexiones|Aperturas|Remo|Pull over|Jalón/.test(x)&&!/ (the|your) /.test(x))")
        check('el nuevo, con cómo se hace en inglés, y sin frases sin traducir', 'With the pulleys at shoulder height' in h2['text'] and not miss and not errs2,
              str([h2['text'][:200], miss[:5], errs2[:3]]))
        h3 = howto(pg, 'Remo mancuerna')
        check('y el remo con mancuerna, de pie', 'Place both feet on the floor' in h3['text'] and 'knee and the hand' not in h3['text'], str(h3)[:300])
        told = {n: howto(pg, n)['text'] for n in TOLD}
        miss = ev("[...(window.__i18nMiss||[])].filter(x=>/polea|banda|barra|brazo|codos|tronco/.test(x))")
        check('los 12 de los lotes 11 a 20, con sus textos en inglés', all('ou' in t and how not in t for (n, (tip, how)), t in zip(TOLD.items(), told.values())) and not miss
              and told['Elevaciones laterales inclinado'].startswith('Leaning lateral raises') and told['Pájaros con banda'].startswith('Band reverse flyes')
              and 'cross your arms over it' in told['Sentadilla frontal'], json.dumps([miss[:4], {n: t[:120] for n, t in told.items()}], ensure_ascii=False))
        pg.context.close()
        b.close()
    print(f'\n{len(passes)} correctas, {len(fails)} fallan')
    if fails:
        print('FALLAN:', *fails, sep='\n  ')
        sys.exit(1)


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'dist', 'pruebas', 'index.html'), sys.argv[2] if len(sys.argv) > 2 else os.path.join(ROOT, 'dist', 'stratafit.html'))
