"""Versión de pruebas (22-12-2026): el paso de una pantalla a otra, con fluidez (src/js/core/pantallas, README.md; lo que cambia en
core/render, core/ui, core/swipe, library/browse y routines/builder, en pruebas/parches/15-pantallas.json). En el navegador, con la
cuenta sintética. Cada cambio se mira en el acto (la pantalla nueva ya está puesta), a medias (la animación, parada en un punto) y al
acabar (no queda nada de la de antes).
- La app publicada, igual: todo cambia de golpe y sin capas.
- Overview y Evolución del peso entran por la derecha por encima de la pestaña y, al volver, se van y la descubren donde estaba. El
  botón «Empezar entreno» va con su página y vuelve a quedar fijo.
- Las pestañas cambian al momento, sin capas ni nada que se mueva (24-12-2026; hasta entonces se fundían); con la barra, cada una sigue donde
  se dejó, y una nueva se abre arriba.
- La página que se va sigue a la vista un momento, pero la app ya no la encuentra (25-12-2026: lo que llegaba entonces de la nube la volvía a abrir).
- Las páginas entran y se cierran por la derecha, lisas y sin animar cada tarjeta; con Cristal, tapan del todo la pestaña de la que
  salen, también al llegar (23-12-2026: en el iPhone se leía detrás). Las subpáginas y los grupos de la Librería, igual, con la de
  antes debajo. El botón fijo de una página va con ella. Al volver de la ficha de un
  ejercicio, la lista sigue donde estaba.
- Las ventanas de abajo suben de una pieza, sin animar cada fila (en «Añadir alimento» eran sesenta), y bajan al cerrarse; al cambiar lo de
  dentro, no vuelven a subir. El entreno, al empezar y al acabar, con un velo que se aclara; y mientras se entrena, las flechas de la serie en
  curso solo cambian de opacidad, que no obliga a pintar nada otra vez.
- El menú ☰ se queda debajo de la página que abre hasta que ella llega, y un aviso contestado se apaga.
- Toques seguidos: siempre acaba en la pantalla del último y sin restos. Deslizar para volver con el dedo no se anima dos veces.
- En una pantalla más ancha que la app (un iPad, un ordenador, el móvil tumbado), Overview sale de un velo y las páginas se funden, en lugar de
  deslizarse.
- Sin animaciones (lo pide el sistema o Reducir animaciones), de golpe. Sin errores de página.

  python3 build.py && python3 build.py --pruebas && python3 tests/pantallas.py [dist/pruebas/index.html] [dist/stratafit.html]
"""
import os
import random
import sys

from playwright.sync_api import sync_playwright

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import nutricion_v5 as nv  # noqa: E402  la página con la cuenta de prueba
from browser import launch  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
passes, fails = [], []
# hace algo y mira en el acto; después para las animaciones en el punto `t` (ms), mira otra vez y las deja seguir
LOOK = """(()=>{window.__x=(e)=>e?Math.round(e.getBoundingClientRect().left):null;
window.__row=r=>{const e=[...r.querySelectorAll('.item-split')].find(e=>e.getBoundingClientRect().top>150);return e?[e.textContent.trim().slice(0,30),Math.round(e.getBoundingClientRect().top)]:null};
window.__see=()=>{const q=s=>document.querySelector(s),r=document.documentElement.classList,b=q('#app .sticky-btn');
  const g=q('.pt-screen'),w=q('.pt-veil'),o=q('.pt-gone:not(.pt-over):not(.pt-below)'),u=q('#sh .sheet-under,#sh .sheet.pt-below'),v=q('#sh .sheet.pt-over'),p=q('#sh .sheet'),k=q('#sh>.sticky-btn'),j=q('.pt-gone.pt-over>.sticky-btn');
  return {app:__x(q('#app')),op:+getComputedStyle(q('#app')).opacity,head:(q('#app h1,#app h2')||{textContent:''}).textContent.trim(),
    ov:!!q('#app [data-a=overviewBack]'),y:Math.round(scrollY),nav:getComputedStyle(q('nav')).display!='none',
    old:g?{x:__x(g),op:+getComputedStyle(g).opacity,y:Math.round(g.querySelector('.pt-view').scrollTop),nav:!!g.querySelector('nav'),inert:g.inert,z:getComputedStyle(g.closest('.pt-stage')||g).zIndex,
      low:[...g.querySelectorAll('nav,.sticky-btn,.player-bar')].map(e=>Math.round(innerHeight-e.getBoundingClientRect().bottom))}:null,
    gone:o?{x:__x(o),row:__row(o),full:o.classList.contains('full'),top:Math.round(o.querySelector('.sheet').getBoundingClientRect().top),y:Math.round(o.querySelector('.sheet').scrollTop),dark:o.querySelector('.backdrop')?+getComputedStyle(o.querySelector('.backdrop')).opacity:0}:null,
    under:u?{x:__x(u),row:__row(u),y:Math.round(u.scrollTop),t:(u.querySelector('h1,h2')||{textContent:''}).textContent}:null,
    over:v?{x:__x(v),row:__row(v),y:Math.round(v.scrollTop),t:(v.querySelector('h1,h2')||{textContent:''}).textContent}:null,
    page:p?{x:__x(p),row:__row(p),y:Math.round(p.scrollTop),t:(p.querySelector('h1,h2,h3')||{textContent:''}).textContent,blur:getComputedStyle(p).backdropFilter||getComputedStyle(p).webkitBackdropFilter||'none',bg:getComputedStyle(p).backgroundColor,top:Math.round(p.getBoundingClientRect().top),op:+getComputedStyle(p).opacity,btn:__x(k),fade:!!k&&k.getAnimations().length>0}:null,overBtn:__x(j),
    bar:Math.round(innerHeight-(window.__bar||q('nav').getBoundingClientRect()).bottom),btn:b?{pos:getComputedStyle(b).position,x:__x(b),gap:Math.round(innerHeight-b.getBoundingClientRect().bottom)}:null,
    bar_blur:(s=>s?s.backdropFilter||s.webkitBackdropFilter||'none':'')(q('#app .player-bar')&&getComputedStyle(q('#app .player-bar'))),
    menu:q('.pt-menu .menu-panel')?{out:q('.pt-menu .menu-panel').classList.contains('out'),x:__x(q('.pt-menu .menu-items')),op:+getComputedStyle(q('.pt-menu .menu-items')).opacity,item:+getComputedStyle(q('.pt-menu .menu-item')).opacity,z:getComputedStyle(q('.pt-menu')).zIndex}:null,
    veil:w?{op:+getComputedStyle(w).opacity,all:JSON.stringify([w.getBoundingClientRect().left,w.getBoundingClientRect().top,w.offsetWidth-innerWidth,w.offsetHeight-innerHeight])=='[0,0,0,0]',inert:w.inert,z:getComputedStyle(w.parentElement).zIndex}:null,
    ask:q('.pt-dialog>*')?+getComputedStyle(q('.pt-dialog>*')).opacity:null,open:!!q('#mn').firstChild+2*!!q('#dg').firstChild,
    glass:r.contains('glass'),cls:['sliding','sliding-page','pt-in','pt-side'].filter(c=>r.contains(c)),cards:document.getAnimations().filter(a=>a.animationName=='rsi').length,moves:document.getAnimations().length}};
window.__mid=(act,t)=>{act();const a=__see(),all=document.getAnimations();all.forEach(x=>{x.pause();x.currentTime=t});const m=__see();all.forEach(x=>x.play());return {now:a,mid:m}}})()"""
CLEAN = "!document.querySelector('.pt-screen,.pt-veil,.pt-gone,.sheet-under,.sheet.pt-over,.sheet.pt-below,.pt-moves,.pt-menu,.pt-dialog')&&!['sliding','sliding-page','pt-in','pt-side'].some(c=>document.documentElement.classList.contains(c))&&!document.querySelector('#app').getAttribute('style')"


def check(name, cond, info=''):
    (passes if cond else fails).append(name)
    print(('  ok   ' if cond else '  FALLA'), name, ('' if cond else str(info)[:900]))


def main(path, prod):
    with sync_playwright() as p:
        b = launch(p)

        def go(pg, act, t=120, rest=750):
            """Hace `act`, lo mira en el acto y en el punto t, y espera a que acabe: (en el acto, a medias, al acabar)."""
            r = pg.evaluate("__mid(()=>{" + act + "}," + str(t) + ")")
            pg.wait_for_timeout(rest)
            return r['now'], r['mid'], pg.evaluate("__see()"), pg.evaluate(CLEAN)

        def open_page(f, **k):
            errs = []
            pg = nv.page(b, f, nv.Library(), errs, **k)
            pg.evaluate(LOOK)
            return pg, errs

        print('La app publicada, igual')
        pg, errs = open_page(prod)
        pg.evaluate("A.selectTab(0)")
        n, _, _, _ = go(pg, "A.openOverview()")
        check('Overview, de golpe y sin capas', n['ov'] and n['app'] == 0 and not n['old'] and not n['cls'], str(n))
        n, _, _, _ = go(pg, "A.overviewBack();A.openPrograms();A.closeSheet()")
        check('y al cerrar una página, también', not n['gone'] and not n['page'], str(n))
        pg.context.close()

        print('Overview y Evolución del peso')
        pg, errs = open_page(path)
        ev = pg.evaluate
        ev("A.selectTab(0);scrollTo({top:180,behavior:'instant'})")
        pg.wait_for_timeout(500)
        ev("window.__bar=document.querySelector('nav').getBoundingClientRect()")
        n, m, e, clean = go(pg, "A.openOverview()")
        check('Overview está puesto en el acto, arriba del todo; entra desde la derecha por encima de Workout, que se queda debajo donde estaba, con su barra y sin poder tocarse',
              n['ov'] and n['y'] == 0 and n['app'] >= 380 and n['old'] and n['old']['y'] == 180 and n['old']['nav'] and n['old']['inert'] and n['old']['z'] == '0' and ev("document.querySelector('#app').getAttribute('style')||''") == '', str(n))
        bar = e['bar']
        check('a medias, entre los dos sitios, y Workout se corre un poco a la izquierda, con su barra abajo', 0 < m['app'] < 380 and -95 < m['old']['x'] < 0 and m['old']['low'] == [bar], str([m['app'], m['old'], bar]))
        check('«Empezar entreno» va con su página', m['btn'] and m['btn']['pos'] == 'absolute' and m['btn']['x'] == m['app'] + 14 and 0 < m['btn']['gap'] < 40, str(m['btn']))
        gap = e['btn']['gap']
        check('al acabar, no queda nada de lo de antes y el botón vuelve a quedar fijo', clean and e['app'] == 0 and e['btn']['pos'] == 'fixed' and e['btn']['x'] == 14 and gap == m['btn']['gap'], str([clean, e]))
        ev("scrollTo({top:120,behavior:'instant'})")
        n, m, e, clean = go(pg, "A.overviewBack()")
        check('al volver, Workout está en el acto, quieto, y Overview, con su botón abajo, se va por la derecha por encima de la barra', not n['ov'] and n['old'] and n['old']['y'] == 120 and n['old']['z'] == '6' and n['nav'] and 0 < m['old']['x'] < 390 and n['app'] == m['app'] == 0
              and m['old']['low'] == [gap], str([n, m, gap]))
        check('y Workout queda donde estaba', clean and e['y'] == 180 and e['app'] == 0, str([clean, e]))
        ev("A.selectTab(2)")
        pg.wait_for_timeout(500)
        n, m, e, clean = go(pg, "A.openWeight()")
        check('Evolución del peso, igual (la barra, siempre a la vista)', n['old'] and not n['old']['nav'] and n['nav'] and 0 < m['app'] < 390 and clean, str([n, clean]))
        n, m, e, clean = go(pg, "A.weightBack()")
        check('y vuelve a Dashboard', n['head'] == 'Dashboard' and 0 < m['old']['x'] < 390 and clean, str([n, m, clean]))

        print('Las pestañas')
        ev("A.selectTab(0)")
        pg.wait_for_timeout(500)
        n, m, e, clean = go(pg, "A.selectTab(1)", 90)
        whole = lambda s: s['app'] == 0 and s['op'] == 1 and not s['old'] and not s['veil'] and not s['cls']
        check('cambian al momento: la nueva, entera y en su sitio, sin capas', n['head'] == 'Hoy' and whole(n) and whole(m) and whole(e) and clean, str([n, m, clean]))
        n, m, e, clean = go(pg, "A.selectTab(0)", 90)
        check('y hacia atrás, también', whole(n) and whole(m) and clean, str([n, m, clean]))
        ev("A.selectTab(2);scrollTo({top:300,behavior:'instant'})")
        pg.wait_for_timeout(500)
        # (con la barra, la pantalla se pinta en el fotograma siguiente: en un ordenador cargado puede tardar)
        pg.click('nav button:nth-child(4)')
        nv.until(pg, "__see().head=='Perfil'")
        pg.wait_for_timeout(600)
        a = ev("[S.tab,scrollY]")
        pg.click('nav button:nth-child(3)')
        nv.until(pg, "__see().head=='Dashboard'")
        pg.wait_for_timeout(600)
        check('con la barra, una pestaña nueva se abre arriba, y al volver a otra sigue donde se dejó', a == [3, 0] and ev("[S.tab,scrollY]") == [2, 300], str([a, ev("[S.tab,scrollY]")]))
        ev("A.selectTab(1)")
        pg.wait_for_timeout(700)
        ev("A.selectTab(2)")
        pg.wait_for_timeout(500)
        check('desde otro sitio (una tarjeta, «atrás»), arriba', ev("[S.tab,scrollY]") == [2, 0], str(ev("[S.tab,scrollY]")))
        check('sin errores de página', not errs, str(errs[:4]))

        print('Las páginas')
        ev("A.selectTab(0)")
        pg.wait_for_timeout(500)
        n, m, e, clean = go(pg, "A.openPrograms()")
        check('una página entra por la derecha', n['page'] and n['page']['x'] >= 380 and 0 < m['page']['x'] < 390 and e['page']['x'] == 0 and clean, str([n['page'], m['page'], e['page'], clean]))
        check('mientras se mueve va lisa, sin desenfoque, y sus tarjetas no se animan una a una', m['page']['blur'] == 'none' and not m['cards'], str([m['page'], m['cards']]))
        check('con Cristal, al llegar tapa del todo la pestaña: lisa y sin desenfoque, que en el iPhone no volvía (23-12)',
              e['glass'] and e['page']['blur'] == 'none' and e['page']['bg'] in ('rgb(0, 0, 0)', 'color(srgb 0 0 0)'), str([e['glass'], e['page']]))
        ev("document.querySelector('#sh .sheet').scrollTop=400")
        # (la que se deja es el mismo elemento, en su capa ya pintada: si pasara a otro, el iPhone la pintaría entera otra vez)
        n, m, e, clean = go(pg, "document.querySelector('#sh .sheet').__me=1;document.querySelectorAll('#sh .pg-card')[2].click();window.__same=(document.querySelector('#sh .sheet.pt-below')||{}).__me===1&&!document.querySelector('#sh .sheet').__me")
        check('una subpágina entra por encima de la de antes, que se queda debajo donde estaba, sin cambiar de elemento', n['under'] and n['under']['t'] == 'Programas' and n['under']['y'] == 400 and 0 < m['page']['x'] < 390 and clean and e['page']['t'] != 'Programas' and ev('__same'), str([n, clean, ev('__same')]))
        n, m, e, clean = go(pg, "document.querySelector('#sh .sheet').__me=1;document.querySelector('#sh [aria-label=Volver]').click();window.__same=(document.querySelector('#sh .sheet.pt-over')||{}).__me===1&&!document.querySelector('#sh .sheet').__me")
        check('al volver, es ella la que se va y descubre la de antes, en el mismo sitio y sin animar otra vez sus tarjetas', ev('__same') and n['page']['t'] == 'Programas' and n['over'] and 0 < m['over']['x'] < 390 and -95 < m['page']['x'] < 0 and not m['cards']
              and e['page']['y'] == 400 and clean, str([n, m, e['page'], clean]))
        n, m, e, clean = go(pg, "document.querySelectorAll('#sh .pg-card')[2].click()")
        check('su botón fijo («Cambiar plan de entrenamiento») va con ella', m['page']['btn'] == m['page']['x'] + 14 and e['page']['btn'] == 14 and clean, str([m['page'], e['page'], clean]))
        ev("document.querySelectorAll('#sh [data-a=previewChooseLevel]')[2].click()")
        check('y al repintarse la página no aparece otra vez poco a poco', ev("(()=>{const s=__see();return s.page.btn==14&&!s.page.fade&&!s.over&&!s.under})()"), str(ev("__see()")))
        n, m, e, clean = go(pg, "document.querySelector('#sh [aria-label=Volver]').click()")
        check('también al volver', m['over'] and m['overBtn'] == m['over']['x'] + 14 and e['page']['btn'] is None and clean, str([m, e['page'], clean]))
        n, m, e, clean = go(pg, "A.closeSheet()")
        check('al cerrarla, ya no está (#sh vacío) y lo que se ve se va por la derecha, donde estaba', not n['page'] and n['gone'] and n['gone']['full'] and n['gone']['y'] == 400 and 0 < m['gone']['x'] < 390, str([n, m['gone']]))
        check('y no queda nada', clean and not e['page'] and not e['gone'], str([clean, e]))
        # lo que llega de la nube mientras una página se va: la app mira si sigue abierta ($, core/util) para pintarla otra vez, y si la encontrara volvería a
        # salir, encima de la nueva o, si se ha cerrado, como una ventana de abajo
        there = "q=>[!!document.querySelector(q),!!ffPruebas.pick(q)]"
        ev("A.openSettings();A.openMyReports()")
        pg.wait_for_timeout(750)
        ev("window.__there=%s;window.__a=__there('#rpl');A.openDiagnostics();window.__b=__there('#rpl').concat(__there('#diagt'))" % there)
        pg.wait_for_timeout(750)
        ev("A.closeSheet();window.__c=__there('#diagt')")
        pg.wait_for_timeout(750)
        gone = [ev('__a'), ev('__b'), ev('__c'), ev("__there('#diagt')")]
        check('la página que se va, aunque se vea, para la app ya no está: lo que llegue tarde no la vuelve a abrir', gone == [[True, True], [True, False, True, True], [True, False], [False, False]], str(gone))

        n, m, e, clean = go(pg, "A.routineEditorBack()")
        check('«Workout personalizado» también entra así, con «Crear workout»', 0 < m['page']['x'] < 390 and m['page']['btn'] == m['page']['x'] + 14 and e['page']['btn'] == 14 and clean, str([m['page'], e['page'], clean]))
        n, m, e, clean = go(pg, "A.routineNew()")
        a = n['under'] and m['page']['btn'] == m['page']['x'] + 14 and clean and ev("document.querySelectorAll('#sh>.sticky-btn').length") == 1
        n, m, e, clean = go(pg, "A.routineNewDiscard()")
        check('y crear uno y dejarlo es entrar en otra página y volver', a and n['over'] and m['overBtn'] == m['over']['x'] + 14 and -95 < m['page']['x'] < 0 and m['page']['btn'] == m['page']['x'] + 14 and clean and ev("S.routines.length") == 0, str([a, m, clean]))
        ev("A.closeSheet()")
        pg.wait_for_timeout(500)

        print('La Librería de ejercicios')
        n, m, e, clean = go(pg, "A.openLibrary()")
        n, m, e, clean = go(pg, "document.querySelector('#sh [data-a=libraryGroup]').click()")
        check('un grupo entra como una página, con los grupos debajo', n['under'] and 0 < m['page']['x'] < 390 and clean and ev("!!document.querySelector('#sh .sheet [data-back]')"), str([n, clean]))
        # se baja poco a poco (las filas de arriba ya se han visto) y con un alto aproximado que no acierta, como pasa con otras letras: el
        # navegador lo usa para las filas que no se ven (content-visibility), y la lista saltaría al mover la página o pintarla otra vez
        ev("(()=>{const s=[...document.styleSheets].pop();s.insertRule('.item-split{contain-intrinsic-size:auto 40px}',s.cssRules.length)})()")
        for y in range(200, 2300, 150):
            ev(f"document.querySelector('#sh .sheet').scrollTop={y}")
            pg.wait_for_timeout(40)
        pg.wait_for_timeout(400)
        was = ev("__see()")['page']['row']
        same = lambda r: r and r[0] == was[0] and abs(r[1] - was[1]) < 2
        # (la ficha tarda un momento, lo que tardan en llegar sus textos: se mira en cuanto la lista queda debajo)
        a = ev("new Promise(done=>{A.exerciseDetail(3);const look=()=>{const s=__see();s.under?done(s.under.row):requestAnimationFrame(look)};look()})")
        pg.wait_for_timeout(750)
        n, m, e, clean = go(pg, "A.libraryBack()")
        check('al abrir la ficha de un ejercicio y al volver, la lista, muy abajo, sigue donde estaba', same(a) and same(n['page']['row']) and same(e['page']['row']) and clean, str([was, a, n['page'], e['page'], clean]))
        n, m, e, clean = go(pg, "document.querySelector('#sh [data-back]').click()")
        check('y «‹ Grupos» se va por la derecha, sin que la lista salte', n['over'] and same(m['over']['row']) and 0 < m['over']['x'] < 390 and clean and not ev("!!document.querySelector('#sh .sheet [data-back]')"), str([was, n, m['over'], clean]))
        n, m, e, clean = go(pg, "document.querySelector('#sh input[data-u=librarySearch]').value='remo';U.librarySearch('remo')")
        check('buscar no mueve la página', not n['under'] and not n['over'] and n['page']['x'] == 0 and clean, str(n))
        ev("A.closeSheet()")
        pg.wait_for_timeout(500)

        print('Lo que no se pinta otra vez')
        # con otro nivel, otra sombra o inert, WebKit vuelve a pintar la página entera, aunque no se note; y con algo que se hereda (pointer-events),
        # cada foto de fondo. Ni la que se deja, al empezar, ni la nueva, al acabar, cambian en nada: los toques se los lleva una capa que va encima
        ev("""()=>{const MOVES=/^(transform|perspective|transition)/;window.__snap=e=>[e,...e.querySelectorAll('*')].map(x=>{const c=getComputedStyle(x),o={};for(const k of c)if(!MOVES.test(k))o[k]=c.getPropertyValue(k);return [x,o]});
          window.__diff=a=>{const n={};for(const [x,o] of a){const c=getComputedStyle(x);for(const k in o)if(c.getPropertyValue(k)!=o[k])n[k]=(n[k]||0)+1}return n};
          window.__turn=act=>{const a=__snap(document.querySelector('#sh .sheet'));act();const all=document.getAnimations();all.forEach(x=>{x.pause();x.currentTime=120});const d=__diff(a),old=a[0][0];
            window.__taps=[8,innerWidth-8].map(x=>{const e=document.elementFromPoint(x,420);return old.contains(e)?'la de antes':e.closest('.pt-gone')?'la capa':e.closest('#sh .sheet')?'la nueva':e.className});window.__new=__snap(document.querySelector('#sh .sheet'));all.forEach(x=>x.play());return d}}""")
        out = {}
        ev("A.closeSheet();A.openPrograms()")
        pg.wait_for_timeout(700)
        for name, act in (('entrar', "document.querySelectorAll('#sh .pg-card')[2].click()"), ('volver', "document.querySelector('#sh [aria-label=Volver]').click()")):
            a = ev("__turn(()=>{" + act + "})")
            pg.wait_for_timeout(700)
            out[name] = [a, ev("__diff(__new)"), ev("__taps")]
        z = ev("getComputedStyle(document.querySelector('#sh .sheet')).zIndex")
        check('ni la página que se deja, al empezar, ni la nueva, al acabar, cambian en nada', all(not a and not c for a, c, _ in out.values()) and z == '9', str([out, z]))
        check('y mientras se ve la que se deja, no se puede tocar; la nueva, sí', [out[k][2] for k in out] == [['la capa', 'la nueva'], ['la nueva', 'la capa']], str([v[2] for v in out.values()]))
        ev("A.closeSheet()")
        pg.wait_for_timeout(500)
        # tampoco pasan de no tener transform a tenerlo, ni al revés: es otra cosa por la que WebKit las pinta enteras, al empezar a moverse y al
        # pararse. Así que lo llevan siempre, quietas y moviéndose
        ev("""()=>{window.__still=act=>{const r=[],see=()=>r.push(...[...document.querySelectorAll('#sh .sheet')].map(e=>getComputedStyle(e).transform));see();act();see();const all=document.getAnimations();
          for(const t of [0,120,1e4]){all.forEach(x=>{x.pause();x.currentTime=Math.min(t,x.effect.getComputedTiming().endTime)});see()}all.forEach(x=>x.play());return r}}""")
        out = {}
        for name, act in (('página', 'A.openPrograms()'), ('entrar', "document.querySelectorAll('#sh .pg-card')[2].click()"), ('volver', "document.querySelector('#sh [aria-label=Volver]').click()"),
                          ('ventana', "A.exerciseHowTo(0,{dataset:{n:'Remo con barra'}})"), ('añadir', 'A.n5FabAdd()')):
            if name in ('ventana', 'añadir'):
                ev("A.closeSheet()")
                pg.wait_for_timeout(500)
            out[name] = ev("__still(()=>{" + act + "})")
            pg.wait_for_timeout(700)
            out[name] += ev("[...document.querySelectorAll('#sh .sheet')].map(e=>getComputedStyle(e).transform)")
        check('las páginas y las ventanas llevan siempre un transform, también quietas: ni al empezar a moverse ni al pararse hay que pintarlas otra vez',
              all(len(v) > 4 and 'none' not in v for v in out.values()), str({k: sorted(set(v)) for k, v in out.items()}))
        ev("A.closeSheet()")
        pg.wait_for_timeout(500)
        # (24-12: con una altura en %, cada página que entraba o se quitaba a su lado obligaba al iPhone a pintar las dos enteras otra vez)
        ev("(()=>{window.__box=s=>{const e=document.querySelector(s),r=e.getBoundingClientRect(),c=getComputedStyle(e);return [r.left,r.top,r.width-innerWidth,r.height-innerHeight,c.maxHeight]}})()")
        ev("A.openPrograms()")
        pg.wait_for_timeout(700)
        on = ev("__box('#sh .sheet')")
        away = ev("(()=>{A.closeSheet();const u=document.querySelector('.pt-gone'),r=__box('.pt-gone .sheet');return [r.slice(1),u.parentElement.className]})()")
        pg.wait_for_timeout(600)
        check('una página mide lo que la pantalla por sus bordes, y no en %, también al irse', on == [0, 0, 0, 0, 'none'] and away == [[0, 0, 0, 'none'], 'pt-stage'], str([on, away]))
        # (pedirle que suba arriba del todo, o mirar lo que mide, obligaría a colocarla en ese momento y otra vez al pintarla)
        ev("""(()=>{const d=Object.getOwnPropertyDescriptor(Element.prototype,'scrollTop');window.__tops=[];Object.defineProperty(Element.prototype,'scrollTop',{configurable:true,get(){return d.get.call(this)},
          set(v){if(this.matches('.sheet'))__tops.push(v);d.set.call(this,v)}});window.__free=()=>{Object.defineProperty(Element.prototype,'scrollTop',d);return __tops}})()""")
        ev("A.openLibrary()")
        pg.wait_for_timeout(500)
        ev("__tops.length=0")
        new = ev("(()=>{document.querySelector('#sh [data-a=libraryGroup]').click();return __tops.splice(0)})()")
        pg.wait_for_timeout(600)
        ev("document.querySelector('#sh .sheet').scrollTop=400;__tops.length=0")
        deep = ev("(()=>{A.exerciseDetail(3);return __tops.splice(0)})()")
        pg.wait_for_timeout(600)
        back = ev("(()=>{A.libraryBack();const p=document.querySelector('#sh .sheet');return [__tops.splice(0),Math.round(p.scrollTop),p.classList.contains('still')]})()")
        pg.wait_for_timeout(600)
        ev("__free()")
        check('una página nueva no se coloca antes de tiempo: ya está arriba y nadie se lo pide; al volver, solo una vez, para dejarla donde estaba', new == [] and deep == [] and back == [[400], 400, True], str([new, deep, back]))
        ev("A.closeSheet()")
        pg.wait_for_timeout(500)

        print('En el iPhone, #sh y la capa de lo que se va están siempre')
        # (24-12: cuando una capa aparece o se quita, el iPhone pinta otra vez lo que hay debajo: así no es la pestaña entera)
        ev("window.__ios=document.documentElement.classList.contains('ios');document.documentElement.classList.add('ios')")
        # (y vacías no miden nada: en #sh se escucha el dedo que baja una ventana, y el iPhone esperaría a la app para desplazar una pestaña)
        ev("(()=>{window.__layer=s=>{const e=document.querySelector(s),c=getComputedStyle(e);return [e.childNodes.length,e.offsetWidth,e.offsetHeight,c.position,c.transform!='none',c.willChange,c.pointerEvents,c.backgroundColor,c.backgroundImage]}})()")
        size = ev("[innerWidth,innerHeight]")
        like = ['fixed', True, 'transform', 'none', 'rgba(0, 0, 0, 0)', 'none']
        layer = ev("['#sh','.pt-stage'].map(__layer)")
        under = ev("!!document.elementFromPoint(200,420).closest('#app')")
        check('vacías, no miden nada, no pintan nada y se toca lo de debajo', layer == [[0, 0, 0] + like] * 2 and under, str([layer, under]))
        ev("A.openPrograms()")
        pg.wait_for_timeout(700)
        page = [ev("__box('#sh .sheet')"), ev("!!document.elementFromPoint(200,420).closest('#sh .sheet')"), ev("__layer('#sh')")[1:]]
        away = ev("(()=>{A.closeSheet();return ['#sh','.pt-stage'].map(__layer)})()")
        pg.wait_for_timeout(600)
        ev("A.openPrograms()")
        pg.wait_for_timeout(700)
        n, m, e, clean = go(pg, "A.closeSheet()")
        check('una página se ve y se toca igual, y se va por la derecha, en la otra; al acabar, vacías', page == [[0, 0, 0, 0, 'none'], True, size + like] and away == [[0, 0, 0] + like, [1] + size + like] and n['gone'] and 0 < m['gone']['x'] < 390
              and clean and ev("['#sh','.pt-stage'].map(__layer)") == layer, str([page, away, m['gone'], clean]))
        ev("A.exerciseHowTo(0,{dataset:{n:'Remo con barra'}})")
        pg.wait_for_timeout(800)
        win = ev("(()=>{const r=document.querySelector('#sh .sheet').getBoundingClientRect();return [Math.round(innerHeight-r.bottom),!!document.elementFromPoint(200,r.top+60).closest('#sh .sheet'),document.elementFromPoint(200,40).className]})()")
        pg.mouse.click(200, 40)
        pg.wait_for_timeout(600)
        check('una ventana, también, y tocar fuera la cierra', win == [8, True, 'backdrop'] and not ev("document.querySelector('#sh').firstChild") and ev(CLEAN), str(win))
        ev("__ios||document.documentElement.classList.remove('ios')")

        print('Las ventanas de abajo y el entreno')
        ev("A.exerciseHowTo(0,{dataset:{n:'Remo con barra'}})")
        pg.wait_for_timeout(700)
        top = ev("__see()")['page']['top']
        n, m, e, clean = go(pg, "A.closeSheet()")
        check('una ventana de abajo baja al cerrarse y el fondo se aclara a la vez', top > 60 and not n['page'] and n['gone'] and not n['gone']['full'] and m['gone']['top'] > top + 20 and 0 < m['gone']['dark'] < 1 and clean, str([top, n, m['gone'], clean]))
        ev("A.selectTab(1)")
        pg.wait_for_timeout(300)
        n, m, e, clean = go(pg, "A.n5FabAdd()")
        rows = ev("document.querySelectorAll('#sh .sheet .item').length")
        check('«Añadir alimento», con sus decenas de filas, sube de una pieza: ninguna se anima por su cuenta', rows > 30 and not n['cards'] and not m['cards'] and m['page']['top'] > e['page']['top'] and clean, str([rows, n['cards'], m['cards'], m['page'], e['page'], clean]))
        ev("A.closeSheet();A.selectTab(0)")
        pg.wait_for_timeout(500)
        n, m, e, clean = go(pg, "A.exerciseHowTo(0,{dataset:{n:'Remo con barra'}})")
        n, m, e, clean = go(pg, "A.exerciseHowTo(0,{dataset:{n:'Dominadas'}})")
        check('si solo cambia lo de dentro, no vuelve a subir', n['page']['top'] == m['page']['top'] and clean, str([n['page'], m['page'], clean]))
        ev("A.closeSheet()")
        pg.wait_for_timeout(500)
        n, m, e, clean = go(pg, "A.startWorkout()", 90)
        veil = lambda n, m: n['veil'] and n['veil'] == {'op': 1, 'all': True, 'inert': True, 'z': '8'} and 0 < m['veil']['op'] < 1 and not n['old']
        check('al empezar un entreno, su pantalla está puesta en el acto y sale de un velo que se aclara, sin moverse y sin quitarle el cristal a sus mandos', ev("!!W") and veil(n, m) and m['app'] == 0 and m['op'] == 1 and 'blur' in m['bar_blur'] and clean, str([n, m, clean]))
        arrows = ev("""document.getAnimations().filter(a=>a.effect.target&&a.effect.target.closest('.arrows')).map(a=>[a.effect.pseudoElement,[...new Set(a.effect.getKeyframes().flatMap(k=>Object.keys(k)))].filter(k=>!['offset','easing','composite','computedOffset'].includes(k)).join()])""")
        check('las flechas de la serie en curso se encienden solo con la opacidad de su copia', len(arrows) > 1 and all(x == ['::after', 'opacity'] for x in arrows), str(arrows))
        n, m, e, clean = go(pg, "A.discardWorkout()", 90)
        check('y al salir de él, igual, con la pestaña y su barra', not ev("!!W") and n['nav'] and e['nav'] and veil(n, m) and clean, str([n, m, clean]))

        print('El menú ☰ y los avisos')
        ev("A.openMenu()")
        pg.wait_for_timeout(700)
        x0 = ev("Math.round(document.querySelector('#mn .menu-items').getBoundingClientRect().left)")
        own = ev("""[...document.querySelectorAll('#mn .menu-item')].map(e=>getComputedStyle(e)).map(s=>s.transform!='none'&&/transform/.test(s.willChange))""")
        check('sus opciones, cada una en su capa, y quien las lleva con la opacidad entera: el iPhone las pinta una vez', len(own) >= 5 and all(own) and ev("getComputedStyle(document.querySelector('#mn .menu-items')).opacity") == '1', str(own))
        n, m, e, clean = go(pg, "document.querySelector('#mn [data-v=openPrograms]').click()")
        check('al abrir una página desde el menú, se queda quieto debajo hasta que ella llega', n['open'] == 0 and m['menu'] and not m['menu']['out'] and m['menu']['x'] == x0 and m['menu']['op'] > .99 and m['menu']['z'] == '8'
              and 0 < m['page']['x'] < 390 and e['page']['x'] == 0 and clean, str([x0, n['open'], m['menu'], m['page'], clean]))
        ev("A.closeSheet();A.openMenu()")
        pg.wait_for_timeout(700)
        n, m, e, clean = go(pg, "document.querySelector('#mn [data-v=resetWeek]').click()")
        check('si no abre ninguna, se cierra como con su ✕', n['open'] == 0 and m['menu'] and m['menu']['out'] and m['menu']['item'] == 1 and clean, str([n['open'], m['menu'], clean]))
        ev("A.discardAsk()")
        pg.wait_for_timeout(500)
        n, m, e, clean = go(pg, "document.querySelector('#dg .dialog-box button').click()", 80)
        check('un aviso contestado ya no está, y se apaga donde estaba', n['open'] == 0 and 0 < m['ask'] < 1 and clean, str([n['open'], m['ask'], clean]))

        print('Toques seguidos')
        acts = ["A.openOverview()", "A.overviewBack()", "A.openPrograms()", "A.closeSheet()", "A.openLibrary()", "document.querySelector('#sh [data-a=libraryGroup]')&&document.querySelector('#sh [data-a=libraryGroup]').click()", "A.selectTab(1)", "A.selectTab(2)", "A.selectTab(0)", "A.openWeight()", "A.weightBack()", "A.openSettings()"]
        rnd = random.Random(7)
        bad = []
        # (la mitad, con la clase del iPhone, que tiene sus capas)
        for r in range(24):
            ev(f"document.documentElement.classList.toggle('ios',{str(r % 2 == 1).lower()})")
            seq = [rnd.choice(acts) for _ in range(6)]
            for a in seq:
                ev(f"(()=>{{{a}}})()")
                pg.wait_for_timeout(rnd.choice([0, 20, 60, 130]))
            pg.wait_for_timeout(700)
            s = ev("[document.querySelectorAll('#sh .sheet').length<=1,document.querySelectorAll('nav').length==1,document.querySelector('#app').children.length>0,!document.querySelector('.pt-stage').firstChild,[...document.querySelectorAll('#sh .sheet')].every(e=>!e.style.transform&&__x(e)==0)]")
            if not ev(CLEAN) or not all(s):
                bad.append([seq, s, ev("__see()")])
            ev("(()=>{A.closeSheet();if(document.querySelector('#app [data-a=overviewBack]'))A.overviewBack();A.weightBack();A.selectTab(0)})()")
            pg.wait_for_timeout(550)
        ev("__ios||document.documentElement.classList.remove('ios')")
        check('de cualquier manera, acaba sin restos', not bad, str(bad[:2]))
        check('sin errores de página', not errs, str(errs[:4]))
        pg.context.close()

        print('En una pantalla más ancha que la app')
        pg, errs = open_page(path)
        ev = pg.evaluate
        pg.set_viewport_size({'width': 1180, 'height': 820})
        ev("A.selectTab(0)")
        pg.wait_for_timeout(500)
        x0 = ev("__see()")['app']
        n, m, e, clean = go(pg, "A.openOverview()", 90)
        check('Overview sale de un velo, en su sitio y con su botón', x0 > 200 and n['ov'] and veil(n, m) and m['app'] == x0 and m['btn'] == e['btn'] and e['btn']['pos'] == 'fixed' and e['app'] == x0 and clean, str([x0, n, m, e, clean]))
        n, m, e, clean = go(pg, "A.overviewBack()", 90)
        check('y al volver, también', not n['ov'] and veil(n, m) and m['app'] == x0 and clean, str([n, m, clean]))
        n, m, e, clean = go(pg, "A.openPrograms()", 90)
        a = m['page']['x'] == e['page']['x'] and 0 < m['page']['op'] < 1 and clean
        n, m, e, clean = go(pg, "document.querySelectorAll('#sh .pg-card')[2].click()", 90)
        c = m['page']['x'] == e['page']['x'] and 0 < m['page']['op'] < 1 and n['under'] and m['page']['fade'] and clean
        n, m, e, clean = go(pg, "document.querySelector('#sh [aria-label=Volver]').click()", 90)
        d = m['over'] and m['over']['x'] == e['page']['x'] == m['page']['x'] and clean
        n, m, e, clean = go(pg, "A.closeSheet()", 90)
        check('las páginas se funden sin moverse, al entrar, al volver y al cerrarlas', a and c and d and m['gone'] and m['gone']['x'] == 0 and clean, str([a, c, d, m['gone'], clean]))
        check('sin errores de página', not errs, str(errs[:4]))
        pg.context.close()

        print('Deslizar para volver')
        pg, errs = open_page(path, touch=True)
        ev = pg.evaluate
        finger = """(xs)=>{const t=document.querySelector('#sh .sheet')||document.querySelector('#app');const f=(n,x)=>t.dispatchEvent(new PointerEvent(n,{bubbles:true,pointerId:5,isPrimary:true,pointerType:'touch',clientX:x,clientY:300}));
          f('pointerdown',20);xs.forEach(x=>f('pointermove',x));return ()=>0}"""
        ev("A.selectTab(0);A.openPrograms()")
        pg.wait_for_timeout(100)
        ev("(" + finger + ")([40,90,160,240])")
        s = ev("__see()")
        check('si empieza a medias de entrar, la página se queda con el dedo', s['page']['x'] == 220 and s['cls'] == ['sliding'] and not s['gone'], str(s))
        ev("document.querySelector('#sh .sheet').dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:5,isPrimary:true,pointerType:'touch',clientX:240,clientY:300}))")
        seen = []
        for _ in range(12):
            pg.wait_for_timeout(30)
            x = ev("__see()")
            seen.append(bool(x['gone'] or x['over']))
        check('y al soltarla se va con el dedo, sin animarse otra vez', not any(seen) and ev(CLEAN) and not ev("!!document.querySelector('#sh .sheet')"), str(seen))
        # una página que dejó su sitio a otra se guarda al dejar de verse: con el dedo sale debajo, donde estaba
        ev("A.openPrograms()")
        pg.wait_for_timeout(600)
        ev("document.querySelector('#sh .sheet').scrollTop=400;document.querySelectorAll('#sh .pg-card')[2].click()")
        pg.wait_for_timeout(600)
        ev("(" + finger + ")([40,90,160,240])")
        s = ev("__see()")
        ev("document.querySelector('#sh .sheet').dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:5,isPrimary:true,pointerType:'touch',clientX:240,clientY:300}))")
        pg.wait_for_timeout(700)
        e = ev("__see()")
        check('de una subpágina, con el dedo se descubre la de antes en su punto, y al soltar queda ella', s['page']['x'] == 220 and s['under'] and s['under']['t'] == 'Programas' and s['under']['y'] == 400
              and e['page']['t'] == 'Programas' and e['page']['y'] == 400 and ev(CLEAN) and ev("document.querySelectorAll('#sh .sheet').length") == 1, str([s['page'], s['under'], e['page']]))
        ev("A.closeSheet()")
        pg.wait_for_timeout(500)
        # Overview y Evolución del peso (24-12): con `left`, como en la app publicada, había que colocarlas y pintarlas en cada movimiento del dedo
        up = "(x,n)=>document.querySelector('#app').dispatchEvent(new PointerEvent(n,{bubbles:true,pointerId:5,isPrimary:true,pointerType:'touch',clientX:x,clientY:300}))"
        ev("A.selectTab(0);scrollTo({top:120,behavior:'instant'})")
        pg.wait_for_timeout(500)
        ev("A.openOverview()")
        pg.wait_for_timeout(700)
        gap = ev("Math.round(innerHeight-document.querySelector('#app .sticky-btn').getBoundingClientRect().bottom)")
        ev("(" + finger + ")([40,90,160,240])")
        s = ev("""(()=>{const a=document.querySelector('#app'),b=a.querySelector('.sticky-btn'),u=document.querySelector('.screen-under'),f=a.querySelector('.pt-fade').getBoundingClientRect();
          return {move:[a.style.transform,a.style.left,a.style.willChange,__x(a)],btn:[__x(b),b.style.transform,Math.round(innerHeight-b.getBoundingClientRect().bottom)],z:[getComputedStyle(u).zIndex,getComputedStyle(a).zIndex],
            tab:!!u.querySelector('[data-a=openOverview]')&&!!u.querySelector('nav'),fade:[Math.round(f.bottom-innerHeight),f.height>80,getComputedStyle(a,'::after').content]}})()""")
        ev("(" + up + ")(240,'pointerup')")
        pg.wait_for_timeout(600)
        e = ev("[!!document.querySelector('#app [data-a=openOverview]'),scrollY]")
        check('Overview va con el dedo en su capa, con su botón y el fundido de detrás, y la pestaña debajo; al soltar queda la pestaña, donde estaba', s == {'move': ['translateX(220px)', '', 'transform', 220], 'btn': [234, '', gap], 'z': ['0', '1'], 'tab': True, 'fade': [0, True, 'none']}
              and e == [True, 120] and ev(CLEAN), str([s, gap, e]))
        ev("A.selectTab(2);A.openWeight()")
        pg.wait_for_timeout(700)
        ev("(" + finger + ")([40,90])")
        s = ev("[document.querySelector('#app').style.transform,document.querySelector('#app').style.left,!!document.querySelector('.screen-under [data-a=openWeight]')]")
        ev("(" + up + ")(90,'pointercancel')")
        pg.wait_for_timeout(500)
        check('y si el gesto se queda a medias, vuelve a su sitio y no queda nada', s == ['translateX(70px)', '', True] and ev("weightView") == 1 and ev("__see()")['app'] == 0 and ev(CLEAN), str(s))
        ev("A.weightBack()")
        pg.wait_for_timeout(500)
        check('sin errores de página', not errs, str(errs[:4]))
        pg.context.close()

        print('Sin animaciones, de golpe')
        for how in ('el sistema', 'Reducir animaciones'):
            pg, errs = open_page(path)
            ev = pg.evaluate
            if how == 'el sistema':
                pg.emulate_media(reduced_motion='reduce')
            else:
                ev("S.reduceMotion=1;R()")
            out = []
            for a in ("A.selectTab(0);A.openMenu();document.querySelector('#mn [data-v=resetWeek]').click()", "A.discardAsk();document.querySelector('#dg .dialog-box button').click()", "A.selectTab(0);A.selectTab(1)", "A.selectTab(0);A.openOverview()", "A.overviewBack()", "A.openPrograms()", "document.querySelectorAll('#sh .pg-card')[2].click()", "document.querySelector('#sh [aria-label=Volver]').click()", "A.closeSheet()", "A.startWorkout()", "A.discardWorkout()"):
                ev(f"(()=>{{{a}}})()")
                s = ev("__see()")
                out.append(not (s['old'] or s['veil'] or s['gone'] or s['under'] or s['over'] or s['cls'] or s['app'] or s['menu'] or s['ask'] is not None) and (not s['page'] or s['page']['x'] == 0))
                pg.wait_for_timeout(60)
            check(f'{how}: ninguna capa y todo en su sitio en el acto', all(out) and not errs, str([out, errs[:3]]))
            pg.context.close()
        b.close()
    print(f'\n{len(passes)} correctas, {len(fails)} fallan')
    if fails:
        print('FALLAN:', *fails, sep='\n  ')
        sys.exit(1)


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'dist', 'pruebas', 'index.html'), sys.argv[2] if len(sys.argv) > 2 else os.path.join(ROOT, 'dist', 'stratafit.html'))
