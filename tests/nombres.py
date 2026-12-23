"""Versión de pruebas (16-12-2026): los ejercicios con el nombre de su lote de animaciones y el cruce de poleas nuevo
(src/js/library/nombres, README.md; lo que cambia en core/i18n, core/html e i18n/en-library, en pruebas/parches/08-nombres.json), en el
navegador.
- La app publicada, igual: «Press banca» se llama así y no hay cruce de poleas nuevo.
- En la librería, cada uno de los 11 se ve con el nombre de su lote, en su ficha (el título y «Cómo se hace: …») y en las
  listas, con su animación; lo que identifica al ejercicio (data-n) sigue siendo su nombre de siempre.
- Se encuentran al buscarlos por el nombre del lote y también por el de siempre.
- El cruce de poleas: el de siempre se ve como «Cruce de poleas alto», con la animación de L08-04 y lo que decía (poleas
  altas); el nuevo, como «Cruce de poleas», con la de L08-02, su consejo y cómo se hace; en la lista de Pecho, en su sitio.
- El remo con mancuerna se cuenta de pie, como se ve en su animación (L02-04, corregida el 23-12-2026), en español y en
  inglés; en la app publicada, con la rodilla en el banco, como su figura.
- En el entreno (el día y la sesión) y en un programa predefinido, igual; y con un historial guardado con el nombre de
  siempre, su mejor marca sale en su ficha y lo guardado no cambia de nombre.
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
LOT = json.loads(subprocess.run(['node', '--input-type=module', '-e', "import(%s).then(m=>process.stdout.write(JSON.stringify(m.LOT_NAMES)))"
                                 % json.dumps('file://' + os.path.join(ROOT, 'src', 'js', 'library', 'nombres', 'datos.js'))],
                                capture_output=True, text=True, check=True).stdout)
EN = {'Flexiones con manos elevadas': 'Incline push-ups', 'Flexiones con pies elevados': 'Decline push-ups', 'Press banca': 'Barbell bench press',
      'Press inclinado barra': 'Incline barbell press', 'Press banca mancuernas': 'Dumbbell bench press', 'Press inclinado mancuernas': 'Incline dumbbell press',
      'Aperturas mancuernas': 'Dumbbell flyes', 'Remo mancuerna': 'Dumbbell row', 'Fondos': 'Forward-leaning parallel bar dips',
      'Cruce de poleas': 'High cable crossover', 'Cruce de poleas medio': 'Cable crossover'}
passes, fails = [], []
# el texto que se ve, con los espacios duros como espacios
TEXT = "(e=>e?e.textContent.replace(/\\u00a0/g,' ').replace(/\\s+/g,' ').trim():null)(%s)"


def check(name, cond, info=''):
    (passes if cond else fails).append(name)
    print(('  ok   ' if cond else '  FALLA'), name, ('' if cond else str(info)[:700]))


def detail(pg, n):
    """La ficha de la librería del ejercicio `n`: su título, «Cómo se hace: …», su data-n y su miniatura."""
    pg.evaluate("A.closeSheet()")
    pg.wait_for_timeout(200)
    pg.evaluate("n=>A.exerciseDetail(exAll().findIndex(e=>e.n==n))", n)
    pg.wait_for_timeout(500)
    return pg.evaluate("""(()=>{const h=document.querySelector('#sh h2'),f=document.querySelector('#sh [data-a=exerciseHowTo]');
      const t=e=>e?e.textContent.replace(/\\u00a0/g,' ').replace(/\\s+/g,' ').trim():null;
      return {title:t(h),label:f&&f.getAttribute('aria-label').replace(/\\u00a0/g,' '),n:f&&f.dataset.n,mini:(f&&f.querySelector('img.anim-mini')||{}).src||'',
      text:t(document.querySelector('#sh'))}})()""")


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
        h0 = howto(pg, 'Remo mancuerna')
        check('el remo con mancuerna, con la rodilla en el banco, como su figura', 'Apoya una rodilla y la mano del mismo lado' in h0['text'] and not h0['anim'], str(h0))
        pg.context.close()

        print('La librería, con el nombre de los lotes')
        pg = nv.page(b, path, nv.Library(), errs)
        ev = pg.evaluate
        bad = []
        for n, s in LOT.items():
            d = detail(pg, n)
            if not (d['title'] == s and d['label'] == 'Cómo se hace: ' + s and d['n'] == n and d['mini'].endswith(BY[n]['mini'])):
                bad.append([n, d['title'], d['label'], d['n'], d['mini'][-40:]])
        check('las 11 fichas: el título y «Cómo se hace: …», con el nombre de su lote, y su animación; lo que lo identifica, su nombre de siempre', not bad, str(bad))
        ev("A.closeSheet()")
        found = {q: search(pg, q) for q in ('press banca con barra', 'press inclinado barra', 'flexiones inclinadas', 'cruce de poleas alto', 'fondos en paralelas inclinado')}
        check('se encuentran por el nombre del lote y por el de siempre, y se ven con el del lote',
              'Press banca con barra' in found['press banca con barra'] and 'Press banca' not in found['press banca con barra']
              and 'Press inclinado con barra' in found['press inclinado barra'] and 'Flexiones inclinadas' in found['flexiones inclinadas']
              and 'Cruce de poleas alto' in found['cruce de poleas alto'] and 'Cruce de poleas' not in found['cruce de poleas alto']
              and 'Fondos en paralelas inclinado adelante' in found['fondos en paralelas inclinado'], json.dumps(found, ensure_ascii=False))
        ev("A.openLibrary();A.libraryGroup(0,{dataset:{v:'Pecho'}})")
        pg.wait_for_timeout(500)
        rows = ev("[...document.querySelectorAll('#sh b, #app b')].map(b=>b.textContent.replace(/\\u00a0/g,' ').trim())")
        cross = [r for r in rows if r.startswith('Cruce de poleas') or r == 'Aperturas en polea']
        check('en la lista de Pecho, los cruces en su sitio: aperturas en polea, el nuevo, el alto y el bajo',
              cross[:4] == ['Aperturas en polea', 'Cruce de poleas', 'Cruce de poleas alto', 'Cruce de poleas bajo'], str(cross))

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
              and d['mini'].endswith(BY['Cruce de poleas medio']['mini']), str(d))

        print('En el entreno')
        hist = [{'d': '2026-12-10', 's': [[8, 90, 0, 0]]}]
        ev("h=>{S.exerciseHistory=Object.assign({},S.exerciseHistory,{'Press banca':h});S.plan[0]={n:'Prueba',ex:[{n:'Press banca',s:3},{n:'Fondos',s:3},"
           "{n:'Cruce de poleas',s:3},{n:'Cruce de poleas medio',s:3}]};S.selectedDay=0;saveState();R()}", hist)
        ev("A.openOverview()")
        pg.wait_for_timeout(700)
        day = ev(TEXT % "document.getElementById('app')")
        check('el día: cada uno con el nombre de su lote', all(x in day for x in ('Press banca con barra', 'Fondos en paralelas inclinado adelante', 'Cruce de poleas alto'))
              and 'Cruce de poleas Cruce' not in day, day[:600])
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
        miss = ev("[...(window.__i18nMiss||[])].filter(x=>/poleas|Press|Fondos|Flexiones|Aperturas|Remo/.test(x))")
        check('el nuevo, con cómo se hace en inglés, y sin frases sin traducir', 'With the pulleys at shoulder height' in h2['text'] and not miss and not errs2,
              str([h2['text'][:200], miss[:5], errs2[:3]]))
        h3 = howto(pg, 'Remo mancuerna')
        check('y el remo con mancuerna, de pie', 'Place both feet on the floor' in h3['text'] and 'knee and the hand' not in h3['text'], str(h3)[:300])
        pg.context.close()
        b.close()
    print(f'\n{len(passes)} correctas, {len(fails)} fallan')
    if fails:
        print('FALLAN:', *fails, sep='\n  ')
        sys.exit(1)


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'dist', 'pruebas', 'index.html'), sys.argv[2] if len(sys.argv) > 2 else os.path.join(ROOT, 'dist', 'stratafit.html'))
