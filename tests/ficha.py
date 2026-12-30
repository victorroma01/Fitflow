"""Versión de pruebas (30-12-2026): la ficha de un ejercicio, una sola (src/js/library/ficha, README.md; lo que cambia en la app, en pruebas/parches/25-ficha.json),
en el navegador, con la cuenta sintética.
- La app publicada, igual: «Cómo se hace» y la ficha, cada una en su pantalla, con un botón de la una a la otra; en Overview, la imagen no abre nada.
- En el entreno, al tocar la imagen de un ejercicio: una ventana de abajo con todo y en su orden: el ejercicio en movimiento, su nombre y sus etiquetas, sus
  músculos (el mapa, en pequeño y a la izquierda), cómo se hace, el consejo y tu mejor marca. Sin botón a otra pantalla, sin el mapa grande y sin nada que se amplíe.
- En Overview, la misma, también con el teclado y en los finales del Híbrido ondulante. Al editar, no: ahí las tarjetas se arrastran.
- En la Librería, en su página y con sus variantes: al tocar una se abre la suya, y «←» vuelve a la lista, donde estaba. «+ Al día», solo si el plan se puede
  cambiar.
- Dice lo mismo que las dos de antes: el nombre, las etiquetas, los músculos, cómo se hace, el consejo y las variantes. Y si el módulo no está, salen esas dos.
- Uno sin vídeo, con su figura 3D; uno propio, con su icono al lado del nombre, y en la Librería se renombra y se elimina; uno guardado con un nombre que ya no
  está, la del que queda.
- Con 320 px no se corta ni se sale nada; con el móvil tumbado, el nombre se ve sin desplazar; en inglés, todo traducido. Sin errores de página.

  python3 build.py && python3 build.py --pruebas && python3 tests/ficha.py [dist/pruebas/index.html] [dist/stratafit.html]
"""
import json
import os
import sys

from playwright.sync_api import sync_playwright

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import nutricion_v5 as nv  # noqa: E402  la página con la cuenta de prueba
from browser import launch  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
passes, fails = [], []
# lo que hay en la ficha abierta: lo que dice y dónde empieza cada parte
SEE = """(()=>{const $$=s=>[...document.querySelectorAll('#sh '+s)],t=e=>e.textContent.replace(/\\u00a0/g,' ').replace(/\\s+/g,' ').trim(),r=s=>{const e=$$(s)[0];return e?e.getBoundingClientRect():null};
  const st=$$('.figure-stage')[0],m=r('.howto-maps'),w=r('.howto-muscles');
  return {page:document.getElementById('sh').className,name:$$('.ficha-name').map(t)[0],tags:$$('.ficha-head .tag').map(t),muscles:$$('.howto-muscles').map(t),
  labels:$$('.ficha-rest .section-label').map(t),texts:$$('.ficha-rest .howto-text').map(t),rows:$$('.ficha-rest .exercise-cell b').map(t),
  stage:st?(st.classList.contains('anim-stage')?'vídeo':'3D'):'',tops:['.figure-stage','.ficha-name','.ficha-head .tag','.howto-maps','.ficha-rest .howto-text'].map(s=>(x=>x&&Math.round(x.top))(r(s))),
  left:!!m&&!!w&&m.right<=w.left&&w.top<m.bottom&&m.width<w.width,maps:$$('.howto-maps svg').length,big:$$('.anatomy-full').length,
  taps:$$('.sheet [data-a]').map(e=>e.dataset.a).filter((a,i,l)=>l.indexOf(a)==i)}})()"""
OPEN = "!!document.querySelector('#sh .sheet')"
FICHA = "!!document.querySelector('#sh .ficha-name')"


def check(name, cond, info=''):
    (passes if cond else fails).append(name)
    print(('  ok   ' if cond else '  FALLA'), name, ('' if cond else str(info)[:900]))


def close(pg):
    pg.evaluate("A.closeSheet()")
    pg.wait_for_timeout(500)


def see(pg):
    """La ficha, cuando ya está quieta."""
    nv.until(pg, FICHA, 8000)
    pg.wait_for_timeout(600)
    return pg.evaluate(SEE)


def index(pg, n):
    return pg.evaluate("n=>exAll().findIndex(e=>e.n==n)", n)


def rising(tops):
    """¿Va cada parte más abajo que la anterior?"""
    return all(a is not None and b is not None and a < b for a, b in zip(tops, tops[1:]))


def main(path, prod):
    errs = []
    with sync_playwright() as p:
        b = launch(p)

        print('La app publicada, igual')
        pg = nv.page(b, prod, nv.Library(), errs)
        ev = pg.evaluate
        ev("A.openOverview()")
        pg.wait_for_timeout(500)
        inert = ev("document.querySelectorAll('#app .exercise-row .thumb').length>0&&!document.querySelector('#app .exercise-row .thumb[data-a]')")
        ev("A.overviewBack();A.exerciseHowTo(0,{dataset:{n:'Remo con barra'}})")
        nv.until(pg, "!!document.querySelector('#sh .howto-text')", 8000)
        a = ev("[!!document.querySelector('#sh .howto-title'),!!document.querySelector('#sh [data-a=exerciseDetailByName]'),!!document.querySelector('#sh .anatomy-full')]")
        ev("document.querySelector('#sh [data-a=exerciseDetailByName]').click()")
        nv.until(pg, "!!document.querySelector('#sh .anatomy-full')", 8000)
        c = ev("[!!document.querySelector('#sh .ficha-name'),!!document.querySelector('#sh [data-a=exerciseHowTo]'),!!document.querySelector('#sh .howto-text')]")
        check('las dos pantallas, con un botón de la una a la otra, y la imagen de Overview no abre nada', a == [True, True, False] and c == [False, True, False] and inert, str([a, c, inert]))
        check('no lleva nada de la ficha única', 'ficha-name' not in open(prod, encoding='utf-8').read())
        pg.context.close()

        pg = nv.page(b, path, nv.Library(), errs)
        ev = pg.evaluate

        print('En Overview')
        ev("S.exerciseHistory=Object.assign({},S.exerciseHistory,{'Press banca':[{d:'2026-12-10',s:[[8,90,0,0]]}]});saveState();A.openOverview()")
        pg.wait_for_timeout(700)
        pg.click('#app .exercise-row .thumb')
        d = see(pg)
        check('al tocar la imagen de un ejercicio se abre su ficha, en una ventana de abajo', d['page'] == '' and d['name'] == 'Press banca con barra' and d['stage'] == 'vídeo', str(d))
        check('todo en su orden: el vídeo, el nombre, las etiquetas, los músculos y los textos', rising(d['tops']) and d['labels'] == ['Cómo se hace', 'Consejo', 'Tu mejor marca'], str([d['tops'], d['labels']]))
        check('los músculos: el mapa pequeño, de frente y de espaldas, a la izquierda, y al lado sus nombres', d['left'] and d['maps'] == 2 and d['muscles'][0].startswith('Principal Pectoral') and d['muscles'][1].startswith('Secundario '), str(d))
        check('sin el mapa grande, sin nada que tocar y sin botón a otra pantalla', d['big'] == 0 and d['taps'] == [], str([d['big'], d['taps']]))
        best = d['texts'][-1]
        check('con tu mejor marca', best.startswith('90 kg × 8 · 1RM estimado ') and best.endswith(' kg'), best)
        fromday = {k: d[k] for k in ('name', 'tags', 'muscles', 'labels', 'texts', 'taps')}
        close(pg)
        ev("document.querySelectorAll('#app .exercise-row .thumb')[1].focus()")
        pg.keyboard.press('Enter')
        d = see(pg)
        check('con el teclado, también', d['name'] == 'Press inclinado con mancuernas', str(d['name']))
        close(pg)
        ev("A.overviewEdit()")
        pg.wait_for_timeout(400)
        pg.click('#app .exercise-row .thumb')
        pg.wait_for_timeout(500)
        check('al editar, la imagen no abre nada: la tarjeta se arrastra', not ev(OPEN) and not ev("!!document.querySelector('#app .exercise-row .thumb[data-a],#app .exercise-row .thumb[role]')"), str(ev(OPEN)))
        ev("A.overviewEdit()")
        pg.wait_for_timeout(300)
        ev("A.overviewBack()")
        pg.wait_for_timeout(500)

        print('En el entreno')
        ev("A.startWorkout()")
        pg.wait_for_timeout(900)
        pg.click('#ex0 .thumb')
        d = see(pg)
        check('al tocar la imagen, la misma ficha', {k: d[k] for k in fromday} == fromday and d['page'] == '', str([d, fromday]))
        close(pg)
        check('y al cerrarla, el entreno sigue donde estaba', ev("!!W&&!!document.querySelector('#ex0 .thumb')"))
        ev("W=null;localStorage.removeItem('ffw');S.tab=0;R()")
        pg.wait_for_timeout(300)

        print('En la Librería')
        ev("A.openLibrary();A.libraryGroup(0,{dataset:{v:'Espalda'}})")
        pg.wait_for_timeout(700)
        i = index(pg, 'Remo T')
        ev("i=>document.querySelector('#sh .exercise-cell[data-i=\"'+i+'\"]').scrollIntoView({block:'center'})", i)
        pg.wait_for_timeout(400)
        was = ev("document.querySelector('#sh .sheet').scrollTop")
        pg.click('#sh .exercise-cell[data-i="%d"]' % i)
        d = see(pg)
        check('al elegir uno se abre en su página, con su vídeo, los textos y sus variantes', d['page'] == 'full' and d['name'] == 'Remo T' and d['stage'] == 'vídeo' and rising(d['tops'])
              and d['labels'][:2] == ['Cómo se hace', 'Consejo'] and d['labels'][-1] == 'Variantes (%d)' % len(d['rows']) and len(d['rows']) > 1 and 'Remo T' not in d['rows'], str(d))
        check('con un programa predefinido, sin «+ Al día»: solo volver y las variantes', set(d['taps']) == {'libraryBack', 'exerciseDetail'}, str(d['taps']))
        other = d['rows'][0]
        pg.click('#sh .ficha-rest .exercise-cell')
        nv.until(pg, "(e=>!!e&&e.textContent.replace(/\\u00a0/g,' ')==%s)(document.querySelector('#sh .sheet .ficha-name'))" % json.dumps(other), 8000)
        d = see(pg)
        check('al tocar una variante se abre la suya, desde arriba', d['name'] == other and d['page'] == 'full' and ev("document.querySelector('#sh .sheet').scrollTop") == 0, str(d['name']))
        pg.click('#sh [data-a=libraryBack]')
        pg.wait_for_timeout(700)
        now = ev("document.querySelector('#sh .sheet').scrollTop")
        check('«←» vuelve a la lista, donde estaba', not ev(FICHA) and ev("!!document.querySelector('#sh [data-back]')") and was > 100 and abs(now - was) < 3, str([was, now]))
        close(pg)
        # con un programa propio, que sí se puede cambiar
        ev("S.ownPrograms=[{n:'Mío',plan:JSON.parse(JSON.stringify(S.plan)),t:1}];S.ownProgramIndex=0;S.plan=JSON.parse(JSON.stringify(S.plan));S.selectedDay=0;R()")
        ev("i=>{A.openLibrary();A.exerciseDetail(i)}", i)
        d = see(pg)
        check('con un programa propio, «+ Al día» arriba y en cada variante', 'libraryAddToDay' in d['taps'] and ev("document.querySelectorAll('#sh [data-a=libraryAddToDay]').length") == 1 + len(d['rows']), str(d['taps']))
        pg.click('#sh .cr-top [data-a=libraryAddToDay]')
        pg.wait_for_timeout(500)
        check('y lo añade al día', ev("S.plan[0].ex.slice(-1)[0].n") == 'Remo T', str(ev("S.plan[0].ex.map(e=>e.n)")))
        close(pg)

        print('Lo que dice, con lo de las dos de antes')
        # con el módulo apagado, los parches dejan las dos pantallas como estaban: de ahí sale con qué compararla
        pairs = ev("""()=>{const F=ffPruebas.ficha,t=e=>e?e.textContent.replace(/\\u00a0/g,' ').replace(/\\s+/g,' ').trim():'',$$=s=>[...document.querySelectorAll('#sh '+s)],out=[];
          exAll().forEach((e,i)=>{if(i%6)return;ffPruebas.ficha=null;A.exerciseHowTo(0,{dataset:{n:e.n}});
            const a={name:t($$('.howto-title')[0]),muscles:$$('.howto-muscles').map(t),how:t($$('.howto-text')[0]),link:$$('[data-a=exerciseDetailByName]').length};
            A.exerciseDetail(i);const lab=x=>$$('h4.section-label').find(h=>t(h).startsWith(x)),v=lab('Variantes');
            Object.assign(a,{title:t($$('h2')[0]),tags:$$('.exchips .tag').map(t),chips:$$('.muscle-chip').map(t),tip:t(lab('Consejo').nextElementSibling),vars:v?t(v):'',rows:v?$$('.item-split .exercise-cell b').map(t):[],big:$$('.anatomy-full svg').length});
            ffPruebas.ficha=F;A.exerciseDetail(i);
            const x=$$('.ficha-rest .howto-text').map(t),l=$$('.ficha-rest .section-label').map(t);
            out.push([e.n,a,{name:t($$('.ficha-name')[0]),muscles:$$('.howto-muscles').map(t),how:x[0],tags:$$('.ficha-head .tag').map(t),tip:x[1],vars:l.find(s=>s.startsWith('Variantes'))||'',rows:$$('.ficha-rest .exercise-cell b').map(t)}])});
          return out}""")
        bad = [[n, k, a.get(k), c[k]] for n, a, c in pairs for k in ('name', 'muscles', 'how', 'tags', 'tip', 'vars', 'rows') if a.get(k) != c[k]]
        bad += [[n, 'los músculos de la ficha de antes', a['chips'], a['muscles']] for n, a, c in pairs
                if ', '.join(a['chips']) != ', '.join(m.split(' ', 1)[1] for m in a['muscles'])]
        check('%d ejercicios: el nombre, las etiquetas, los músculos, cómo se hace, el consejo y las variantes, iguales' % len(pairs), len(pairs) > 40 and all(c['how'] and c['tip'] for _, _, c in pairs) and not bad,
              json.dumps(bad[:3], ensure_ascii=False))
        check('sin el módulo, las dos de antes, con su botón y su mapa grande', all(a['link'] == 1 and a['big'] == 2 and a['title'] == a['name'] for _, a, _ in pairs))
        close(pg)

        print('Los que son distintos')
        ev("A.exerciseHowTo(0,{dataset:{n:'Curl con barra Z'}})")
        d = see(pg)
        check('uno sin vídeo, con su figura 3D', d['stage'] == '3D' and rising(d['tops']) and nv.until(pg, "!!document.querySelector('#sh .figure-stage svg')", 15000), str(d))
        close(pg)
        ev("A.exerciseHowTo(0,{dataset:{n:'Prensa 45°'}})")
        d = see(pg)
        check('uno guardado con un nombre que ya no está, la del que queda', d['name'] == 'Prensa' and d['stage'] == 'vídeo', str(d))
        close(pg)
        ev("S.customExercises.push({n:'Remo raro con cuerda',c:'Culturismo',g:'Propio',t:'Personalizado',p:[],s:[],q:'Otro'});saveState();A.exerciseHowTo(0,{dataset:{n:'Remo raro con cuerda'}})")
        d = see(pg)
        icon = ev("(e=>e&&[Math.round(e.getBoundingClientRect().width),!!e.querySelector('svg,img')])(document.querySelector('#sh .ficha-head .anatomy-box'))")
        check('uno propio: su nombre con su icono al lado y el consejo de su grupo, sin hueco de vídeo, de músculos ni de cómo se hace', d['name'] == 'Remo raro con cuerda' and not d['stage'] and icon == [72, True]
              and d['maps'] == 0 and d['labels'] == ['Consejo'] and len(d['texts']) == 1 and d['texts'][0] and d['taps'] == [], str([d, icon]))
        close(pg)
        i = index(pg, 'Remo raro con cuerda')
        ev("i=>{A.openLibrary();A.exerciseDetail(i)}", i)
        d = see(pg)
        check('en la Librería, con «Renombrar» y «Eliminar»', {'customRenamePage', 'customDeleteAsk'} <= set(d['taps']), str(d['taps']))
        pg.click('#sh [data-a=customRenamePage]')
        nv.until(pg, "!!document.getElementById('cxn')", 5000)
        pg.wait_for_timeout(500)
        pg.fill('#cxn', 'Remo con cuerda')
        pg.click('#sh [data-a=customRename]')
        pg.wait_for_timeout(300)
        d = see(pg)
        check('al renombrarlo se vuelve a su ficha, con el nombre nuevo', d['name'] == 'Remo con cuerda' and index(pg, 'Remo raro con cuerda') < 0, str(d['name']))
        close(pg)
        check('sin errores de página', not errs, str(errs[:5]))
        pg.context.close()

        print('En los finales del Híbrido ondulante')
        errs = []
        pg = nv.page(b, path, nv.Library(), errs)
        ev = pg.evaluate
        ev("S.program=7;S.level='int';S.plan=parseProgram(7);S.week=1;S.tab=0;S.selectedWeekday=0;syncSel();R();A.openOverview()")
        nv.until(pg, "document.querySelectorAll('#app .final-item .thumb').length==4", 8000)
        pg.wait_for_timeout(400)
        pg.click('#app .final-item .thumb >> nth=1')
        d = see(pg)
        check('en Overview, la imagen de uno del final abre su ficha', d['name'] == 'Box jump' and d['page'] == '' and d['labels'][:2] == ['Cómo se hace', 'Consejo'], str(d))
        close(pg)
        ev("A.overviewEdit()")
        pg.wait_for_timeout(400)
        check('y al editar, no', ev("document.querySelectorAll('#app .final-item .thumb').length==4&&!document.querySelector('#app .final-item .thumb[data-a]')"))
        ev("A.overviewEdit()")
        pg.wait_for_timeout(300)
        ev("A.overviewBack()")
        pg.wait_for_timeout(500)
        ev("A.startWorkout()")
        nv.until(pg, "!!document.querySelector('.final-row .thumb')", 8000)
        pg.wait_for_timeout(700)
        ev("document.querySelector('.final-row .thumb').click()")
        d = see(pg)
        check('en el entreno, igual', d['name'] == 'Flexiones' and d['stage'] == 'vídeo', str(d))
        check('sin errores de página', not errs, str(errs[:5]))
        pg.context.close()

        print('En pantallas pequeñas y en inglés')
        errs = []
        pg = nv.page(b, path, nv.Library(), errs, width=320)
        ev = pg.evaluate
        wide = []
        for n in ('Press inclinado agarre neutro mancuernas', 'Peso muerto con pausa', 'Press banca'):
            for act in ("n=>A.exerciseHowTo(0,{dataset:{n}})", "n=>{A.openLibrary();A.exerciseDetail(exAll().findIndex(e=>e.n==n))}"):
                ev(act, n)
                d = see(pg)
                out = ev("(()=>{const s=document.querySelector('#sh .sheet'),w=s.getBoundingClientRect();return [s.scrollWidth-s.clientWidth,...[...s.querySelectorAll('.ficha-name,.ficha-head .tag,.howto-maps,.howto-muscles,.howto-text,.figure-stage')]"
                         ".filter(e=>{const r=e.getBoundingClientRect();return r.width<1||r.left<w.left-1||r.right>w.right+1||e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).display!='inline'}).map(e=>e.className)]})()")
                if out != [0] or not d['left']:
                    wide.append([n, out, d['left']])
                close(pg)
        check('con 320 px no se corta ni se sale nada, y el mapa sigue al lado de los nombres', not wide, str(wide))
        pg.set_viewport_size({'width': 844, 'height': 390})
        ev("A.exerciseHowTo(0,{dataset:{n:'Press banca'}})")
        see(pg)
        r = ev("(e=>[Math.round(e.top),Math.round(e.bottom),innerHeight])(document.querySelector('#sh .ficha-name').getBoundingClientRect())")
        check('con el móvil tumbado, el nombre se ve sin desplazar', 0 < r[0] and r[1] < r[2], str(r))
        check('sin errores de página', not errs, str(errs[:5]))
        pg.context.close()
        errs = []
        pg = nv.page(b, path, nv.Library(), errs, lang='en')
        ev = pg.evaluate
        ev("()=>{S.exerciseHistory=Object.assign({},S.exerciseHistory,{'Press banca':[{d:'2026-12-10',s:[[8,90,0,0]]}]})}")
        ev("n=>{A.openLibrary();A.exerciseDetail(exAll().findIndex(e=>e.n==n))}", 'Press banca')
        d = see(pg)
        ev("A.closeSheet();A.openOverview()")
        pg.wait_for_timeout(600)
        label = ev("document.querySelector('#app .exercise-row .thumb').getAttribute('aria-label').replace(/\\u00a0/g,' ')")
        miss = ev("[...(window.__i18nMiss||[])].filter(x=>/[Cc]ómo se hace|Consejo|mejor marca|Variantes|Principal|Secundario|Pecho|Pectoral/.test(x))")
        check('en inglés, todo traducido', d['name'] == 'Barbell bench press' and d['labels'][:3] == ['How to do it', 'Tip', 'Your best'] and d['labels'][3].startswith('Variations (') and d['muscles'][0].startswith('Primary ')
              and d['muscles'][1].startswith('Secondary ') and label == 'How to do it: Barbell bench press' and not miss, str([d['name'], d['labels'], d['muscles'], label, miss[:5]]))
        check('sin errores de página', not errs, str(errs[:5]))
        pg.context.close()
        b.close()
    print('\n%d correctas, %d fallan' % (len(passes), len(fails)))
    return 1 if fails else 0


if __name__ == '__main__':
    a = sys.argv[1:]
    sys.exit(main(a[0] if a else os.path.join(ROOT, 'dist', 'pruebas', 'index.html'), a[1] if len(a) > 1 else os.path.join(ROOT, 'dist', 'stratafit.html')))
