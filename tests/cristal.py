"""Versión de pruebas (23-12-2026): el estilo Cristal, más cerca del Liquid Glass del iPhone (src/js/profile/cristal, README.md; su
aspecto, en src/css/pruebas/cristal.css, y lo que cambia en módulos de la app, en pruebas/parches/16-cristal.json). En el navegador, con
la cuenta sintética.
- La app publicada, igual: ni la barra se encoge ni las páginas llevan su título arriba.
- El vidrio, solo en lo que flota: en cada pantalla, qué lleva desenfoque y cuánto ocupa; nada a pantalla completa, ni las páginas, ni
  el fondo oscuro de las ventanas, ni la de añadir comida. Debajo de una página, la barra, que no se ve, no trabaja. La sombra de lo que
  está siempre a la vista va en una capa suya, que es lo que cuesta menos en el iPhone.
- La barra de pestañas se encoge al bajar con el dedo y vuelve al subir, al llegar arriba y al cambiar de pestaña; no con un temblor ni
  cuando es la app la que se mueve. Encogida, un toque abre su pestaña, y al arrastrar por ella la burbuja va bajo el dedo.
- El botón de volver se queda arriba, redondo y de 44 px, con el título de la página al lado en cuanto pasa el grande; también después de
  cambiar un ajuste y al volver a la página. En Overview, «Atrás» y «Editar».
- Las ventanas de abajo, separadas del borde; mientras siguen al dedo o se cierran, sin desenfoque. El menú ☰, igual que en la app
  publicada (lo decidió el propietario): su velo, sus letras y su sitio.
- Se lee con cualquier cosa detrás: con todo blanco por debajo, en los tres niveles, el texto de cada pieza de vidrio tiene 4,5 de
  contraste o más y los iconos, 3 (WCAG 1.4.3 y 1.4.11).
- Las casillas de Ajustes, como interruptores que se tocan enteros y dicen si están puestos. Lo que se toca responde mientras se toca.
- Las esquinas van a la par: la de dentro es la de fuera menos lo que las separa.
- Con Clásico, nada de esto. Sin animaciones, si se quitan; sin transparencia, si el móvil lo pide. En inglés, traducido. En 320 px, todo
  cabe. Sin errores de página.

  python3 build.py && python3 build.py --pruebas && python3 tests/cristal.py [dist/pruebas/index.html] [dist/stratafit.html]
"""
import os
import sys

from playwright.sync_api import sync_playwright

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import nutricion_v5 as nv  # noqa: E402  la página con la cuenta de prueba
from browser import ENGINE, launch  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
passes, fails = [], []
SEED = """(()=>{S.biometrics={sex:'F',age:'34',h:'178',w:'79.5',act:'2',goal:'1'};S.tourSeen=1;S.selectedDay=0;S.glassLevel=2;S.glassOn=1;
  S.logs=[...Array(40)].map((_,i)=>({d:new Date(Date.UTC(2026,9,5)+i*2*864e5).toISOString().slice(0,10),n:'Pecho',v:4000,s:16,m:52,q:7}));
  S.achievements=Object.fromEntries(ACHIEVEMENTS.map(x=>[x[0],Date.now()]));saveState();R()})()"""
# lo que se mira de la pantalla, y cómo se desplaza con el dedo (el aviso de que se mueve y, en cada fotograma, unos píxeles)
TOOLS = """(()=>{const q=s=>document.querySelector(s),cs=(e,k)=>getComputedStyle(e,k);
const f=e=>{const c=cs(e),v=c.backdropFilter||c.webkitBackdropFilter;return v&&v!='none'?v:''};
const box=e=>{const r=e.getBoundingClientRect();return {x:Math.round(r.left),y:Math.round(r.top),w:Math.round(r.width),h:Math.round(r.height),r:Math.round(innerWidth-r.right),b:Math.round(innerHeight-r.bottom)}};
window.__blur=()=>[...document.querySelectorAll('body *')].filter(e=>{const c=cs(e),r=e.getBoundingClientRect();return f(e)&&c.display!='none'&&c.visibility!='hidden'&&r.width*r.height>1&&r.top<innerHeight&&r.bottom>0}).map(e=>{const r=box(e);return [e.id||e.dataset.a||(e.nodeName=='NAV'?'nav':(e.getAttribute('class')||'').split(' ').slice(0,2).join('.')),Math.round(r.w*r.h/innerWidth/innerHeight*100)]});
window.__bar=()=>{const n=q('nav'),b=box(n),g=box(n.querySelector('.nav-bubble')),t=n.querySelector('.tab-name');return {min:document.documentElement.classList.contains('cr-min'),...b,name:t?+cs(t).opacity:null,on:[...n.querySelectorAll('button')].findIndex(x=>x.classList.contains('on')),hover:[...n.querySelectorAll('button')].findIndex(x=>x.classList.contains('hover')),bubble:g.x+g.w/2,blur:f(n)}};
window.__top=()=>{const p=q('#sh.full .sheet')||q('#app'),r=p.querySelector('.cr-top');if(!r)return null;const b=r.querySelector('button'),t=r.querySelector('.cr-title'),h=p.querySelector('h1,h2');return {b:box(b),t:t?t.textContent:'',seen:t?+cs(t).opacity:0,show:t?cs(t).display:'',hidden:t?t.getAttribute('aria-hidden'):'',h1:h?h.textContent:'',name:b.getAttribute('aria-label')||b.textContent.trim(),under:+cs(r,'::before').opacity,hit:document.elementFromPoint(box(b).x+8,box(b).y+20)===b,bg:cs(p).backgroundColor,page:f(p)}};
window.__drag=async(dy,el)=>{const n=Math.max(1,Math.round(Math.abs(dy)/14));for(let i=0;i<n;i++){document.dispatchEvent(new Event('wheel'));(el?q(el):window).scrollBy({top:dy/n,behavior:'instant'});await new Promise(r=>requestAnimationFrame(r))}await new Promise(r=>setTimeout(r,600));return scrollY};
window.__pe=(t,x,y)=>{const n=q('nav');(t=='pointerdown'?document.elementFromPoint(x,y):n).dispatchEvent(new PointerEvent(t,{bubbles:true,cancelable:true,pointerId:5,isPrimary:true,button:0,buttons:t=='pointerup'?0:1,clientX:x,clientY:y,movementX:t=='pointermove'?6:0,pointerType:'touch'}))};
window.__menu=()=>JSON.stringify(['.menu-backdrop','.menu-panel','.menu-blur','.menu-shade','.menu-items','.menu-close','.menu-title','.menu-item','.menu-item span','.menu-item svg'].map(s=>{const e=q('#mn '+s),c=cs(e);return [s,Object.values(box(e)).join(),...['display','flexDirection','alignItems','gap','padding','margin','color','opacity','fontSize','fontWeight','letterSpacing','textTransform','textShadow','borderRadius','borderWidth','boxShadow','backgroundColor','backgroundImage','backdropFilter','maskImage','animationName','animationDuration'].map(k=>c[k])]}));
/* lo peor que se lee una pieza de vidrio: con blanco puro detrás, a través de su desenfoque (que lo oscurece) y de su relleno, el menor
   contraste de sus textos y de sus iconos, en los niveles 1, 2 y 3. Debajo de la barra de pestañas está además el fundido de abajo
   (body::after), que a la altura de cada cosa oscurece lo que diga su degradado */
const num=s=>(s.match(/[\\d.]+/g)||[]).map(Number),rgba=s=>{const n=num(s),k=s.startsWith('color(srgb')?255:1;return [n[0]*k||0,n[1]*k||0,n[2]*k||0,n[3]??1]},over=(a,b)=>[0,1,2].map(i=>a[i]*a[3]+b[i]*(1-a[3]));
const lum=c=>c.map(v=>(v/=255)<=.03928?v/12.92:((v+.055)/1.055)**2.4).reduce((t,v,i)=>t+v*[.2126,.7152,.0722][i],0),ratio=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
window.__white=s=>[1,2,3].map(l=>{const R=document.documentElement,was=R.dataset.gm;R.dataset.gm=l;const g=q(s),n=+(/brightness\\(([\\d.]+)/.exec(f(g))||[0,1])[1]*255,worst={t:[99,''],i:[99,'']};
  const a=cs(document.body,'::after'),H=parseFloat(a.height),stops=[[0,0],...[...a.backgroundImage.matchAll(/\\/ ([\\d.]+)\\) ([\\d.]+)%/g)].map(m=>[+m[2]/100,+m[1]])],fade=y=>{if(g.nodeName!='NAV')return 0;const t=Math.min(stops[stops.length-1][0],Math.max(0,(y-innerHeight+H)/H)),i=stops.findIndex(x=>x[0]>=t),[u,v]=[stops[Math.max(0,i-1)],stops[i]];return u===v?v[1]:u[1]+(v[1]-u[1])*(t-u[0])/(v[0]-u[0])};
  const see=(e,k,name)=>{const w=e.getBoundingClientRect(),z=n*(1-fade(w.top+w.height/2));let b=over(rgba(cs(g).backgroundColor),[z,z,z]);const up=[];for(let x=e;x&&x!==g;x=x.parentElement)up.unshift(x);for(const x of up)b=over(rgba(cs(x).backgroundColor),b);const on=e.closest('nav button.on');if(on&&!rgba(cs(on).backgroundColor)[3])b=over(rgba(cs(q('.nav-bubble'),'::before').backgroundColor),b);
    const r=ratio(over(rgba(cs(e).color),b),b);if(r<worst[k][0])worst[k]=[+r.toFixed(2),name]};
  const w=document.createTreeWalker(g,NodeFilter.SHOW_TEXT);while(w.nextNode()){const t=w.currentNode.textContent.trim(),e=w.currentNode.parentElement;if(t&&e.getClientRects().length&&!e.closest('svg'))see(e,/^\\W$/.test(t)||!parseFloat(cs(e).fontSize)?'i':'t',t.slice(0,24))}
  g.querySelectorAll('svg').forEach(v=>v.getClientRects().length&&see(v,'i','icono'));R.dataset.gm=was;return [worst.t,worst.i]});
window.__box=s=>q(s)?box(q(s)):null;window.__css=(s,k)=>cs(q(s))[k];window.__f=s=>f(q(s))})()"""


def check(name, cond, info=''):
    (passes if cond else fails).append(name)
    print(('  ok   ' if cond else '  FALLA'), name, ('' if cond else str(info)[:900]))


def main(path, prod):
    with sync_playwright() as p:
        b = launch(p)

        def open_page(f, **k):
            errs = []
            pg = nv.page(b, f, nv.Library(), errs, **k)
            pg.evaluate(SEED)
            pg.evaluate(TOOLS)
            pg.wait_for_timeout(300)
            return pg, errs

        def clean(what, errs):
            check('sin errores de página (%s)' % what, not errs, errs[:3])

        print('La app publicada, igual')
        pg, errs = open_page(prod)
        ev = pg.evaluate
        ev("A.selectTab(2)")
        ev("__drag(300)")
        g = ev("__bar()")
        check('la barra no se encoge al bajar', not g['min'] and g['name'] is None and g['w'] == 370, g)
        ev("A.openPrograms()")
        check('y una página lleva su fila de siempre, sin título', not ev("!!document.querySelector('.cr-top,.cr-title')"))
        # su menú ☰, en oscuro, para compararlo con el de la versión de pruebas
        ev("A.closeSheet();S.theme='dark';applyTheme();A.openMenu()")
        pg.wait_for_timeout(900)
        menu = ev("__menu()")
        clean('la app publicada', errs)
        pg.context.close()

        print('La barra de pestañas')
        pg, errs = open_page(path)
        ev = pg.evaluate
        ev("A.selectTab(2)")
        pg.wait_for_timeout(700)
        full = ev("__bar()")
        check('es una cápsula de vidrio, separada de los bordes, con la pestaña abierta en su burbuja', full['x'] == 16 and full['r'] == 16 and full['h'] == 62 and full['b'] == 8 and 'blur(18px)' in full['blur'] and full['on'] == 2
              and abs(full['bubble'] - (full['x'] + full['w'] * 2.5 / 4)) < 3, full)
        check('la burbuja va lisa y la pestaña abierta se dice con el color de acento', ev("getComputedStyle(document.querySelector('.nav-bubble'),'::before').boxShadow") == 'none' and ev("__css('nav button.on','color')!=__css('nav button:not(.on)','color')"))
        ev("__drag(15)")
        check('un temblor del dedo no la mueve', not ev("__bar()")['min'])
        ev("__drag(260)")
        g = ev("__bar()")
        check('al bajar se encoge, sin moverse de abajo, y se quedan los iconos', g['min'] and g['w'] < full['w'] * .85 and 44 <= g['h'] < full['h'] and g['b'] == full['b'] and g['name'] == 0 and abs(g['x'] - g['r']) <= 1, g)
        ev("__drag(-15)")
        check('subir un poco no la cambia', ev("__bar()")['min'])
        ev("__drag(-60)")
        g = ev("__bar()")
        check('subir un poco más, sí: vuelve entera, con sus nombres', not g['min'] and g['w'] == full['w'] and g['name'] == 1 and ev('scrollY') > 40, g)
        ev("__drag(200)")
        check('(otra vez encogida)', ev("__bar()")['min'])
        ev("__drag(-2000)")
        check('arriba del todo, entera', not ev("__bar()")['min'] and ev('scrollY') == 0)
        ev("scrollTo({top:300,behavior:'instant'})")
        pg.wait_for_timeout(500)
        check('si es la app la que se desplaza, se queda como está', not ev("__bar()")['min'] and ev('scrollY') == 300)
        ev("__drag(120)")
        c = ev("(r=>[r.left+r.width/2,r.top+r.height/2])(document.querySelectorAll('nav button')[1].getBoundingClientRect())")
        check('(encogida)', ev("__bar()")['min'])
        pg.mouse.click(*c)
        pg.wait_for_timeout(700)
        g = ev("__bar()")
        check('un toque en una pestaña con la barra encogida la abre, y la barra vuelve a su tamaño', ev('S.tab') == 1 and not g['min'] and g['w'] == full['w'] and g['on'] == 1 and ev('scrollY') == 0, [ev('S.tab'), g])
        ev("__drag(260)")
        m = ev("__bar()")
        x0 = m['x'] + m['w'] * 1.5 / 4
        y0 = m['y'] + m['h'] / 2
        ev("__pe('pointerdown',%f,%f)" % (x0, y0))
        pg.wait_for_timeout(60)
        a = ev("__bar()")['min']
        pg.wait_for_timeout(800)
        g = ev("__bar()")
        check('al mantenerla pulsada vuelve a su tamaño (no en el acto) y la burbuja se queda bajo el dedo', m['min'] and a and not g['min'] and g['w'] == full['w'] and g['hover'] == 1 and abs(g['bubble'] - x0) < 4, [m, a, g, x0])
        x1 = full['x'] + full['w'] * 3.4 / 4
        for i in range(1, 7):
            ev("__pe('pointermove',%f,%f)" % (x0 + (x1 - x0) * i / 6, y0))
        pg.wait_for_timeout(400)
        g = ev("__bar()")
        check('y al arrastrar va con él hasta la pestaña de debajo', g['hover'] == 3 and abs(g['bubble'] - x1) < 4, [g, x1])
        lens = ev("getComputedStyle(document.querySelector('.nav-bubble'),'::before').transform")
        check('cogida, la burbuja es una gota más grande que la barra', lens.startswith('matrix(1.14, 0, 0, 1.24'), lens)
        ev("__pe('pointerup',%f,%f)" % (x1, y0))
        pg.wait_for_timeout(700)
        check('al soltarla, se abre', ev('S.tab') == 3 and ev("__bar()")['on'] == 3)

        print('El vidrio, solo en lo que flota')
        ev("A.selectTab(0)")
        pg.wait_for_timeout(600)
        g = ev("__blur()")
        check('en Workout, solo la barra', [x[0] for x in g] == ['nav'] and g[0][1] <= 8, g)
        own = "(s=>{const e=document.querySelector(s),a=getComputedStyle(e,'::after');return [getComputedStyle(e).boxShadow,a.boxShadow.split('px').length>20,a.willChange,a.pointerEvents]})"
        layer = ['none', True, 'transform', 'none']
        rim = {'nav': ev(own + "('nav')")}
        ev("A.selectTab(1)")
        pg.wait_for_timeout(700)
        rim['tarjeta fija'] = ev(own + "('.card.pos-sticky')")
        ev("A.n5FabAdd()")
        pg.wait_for_timeout(900)
        g = ev("__blur()")
        check('la ventana de añadir comida, que ocupa casi toda la pantalla, opaca y sin desenfoque', '.n5-sheet' not in str(g) and sum(x[1] for x in g) < 25 and ev("__css('#sh .sheet','backgroundColor')") == 'rgb(23, 23, 27)' and not ev("__f('#sh .sheet')"), g)
        ev("A.closeSheet();A.selectTab(0)")
        pg.wait_for_timeout(700)
        ev("A.openPrograms()")
        pg.wait_for_timeout(900)
        g = ev("__blur()")
        check('en una página, solo el botón de volver: la barra de debajo, que no se ve, no trabaja', [x[0] for x in g] == ['closeSheet'] and g[0][1] <= 1, g)
        ev("A.closeSheet()")
        pg.wait_for_timeout(600)
        ev("A.openMenu()")
        pg.wait_for_timeout(700)
        g = ev("__blur()")
        check('con el menú ☰, su velo de siempre', sorted(x[0] for x in g) == ['menu-blur', 'menu-shade', 'nav'], g)
        ev("A.closeMenu();confirmDialog('¿Seguro?','Una pregunta.','doNothing','Sí')")
        pg.wait_for_timeout(600)
        g = ev("__blur()")
        check('con un aviso, el suyo', sorted(x[0] for x in g) == ['dialog-box', 'nav'] and sum(x[1] for x in g) < 35, g)
        ev("A.dialogAnswer(0,{dataset:{v:'doNothing'}});A.startWorkout()")
        pg.wait_for_timeout(700)
        ev("__drag(240)")
        g = ev("__blur()")
        check('en el entreno, sus mandos; la cabecera se funde sin desenfocar', [x[0] for x in g] == ['player-bar'] and g[0][1] <= 8 and 'gradient' in ev("__css('.session-head','backgroundImage')"), g)
        n = ev("__box('.player-bar')")
        check('y los mandos van en una barra como la de las pestañas', n['x'] == 16 and n['r'] == 16 and n['h'] == 62 and n['b'] == 8, n)
        rim['mandos'] = ev(own + "('.player-bar')")
        check('la sombra y la luz de lo que está siempre a la vista, en una capa suya: en la del desenfoque, el iPhone iba más lento', all(v == layer for v in rim.values()), rim)
        pg.context.close()
        clean('la barra y el vidrio', errs)

        print('Las páginas')
        pg, errs = open_page(path)
        ev = pg.evaluate
        ev("A.selectTab(3);A.openSettings()")
        pg.wait_for_timeout(900)
        t = ev("__top()")
        check('el botón de volver: un círculo de vidrio de 44 px, con su nombre y donde estaba', t['b']['w'] == 44 and t['b']['h'] == 44 and t['b']['x'] == 14 and t['b']['y'] == 16 and t['name'] == 'Volver' and t['hit'], t)
        check('arriba, solo el título grande, sin nada fundido', t['seen'] == 0 and t['under'] == 0 and t['h1'] == t['t'] == 'Ajustes' and t['hidden'] == 'true', t)
        check('la página, lisa', t['bg'] == 'rgb(0, 0, 0)' and not t['page'], t)
        ev("__drag(24,'#sh .sheet')")
        t = ev("__top()")
        check('al empezar a bajar, lo que pasa por detrás se funde, y el título aún no sale', t['under'] == 1 and t['seen'] == 0, t)
        ev("__drag(240,'#sh .sheet')")
        t = ev("__top()")
        check('cuando pasa el grande, el botón sigue arriba, se puede tocar y lleva el título al lado', t['seen'] == 1 and t['b']['y'] == 16 and t['hit'], t)
        ev("R()")
        pg.wait_for_timeout(300)
        t = ev("__top()")
        check('tras pintarse otra vez (un ajuste que cambia), sigue igual', t['seen'] == 1 and t['under'] == 1, t)
        ev("A.openSettingsPage(0,{dataset:{v:'sonido'}})")
        pg.wait_for_timeout(700)
        t = ev("__top()")
        check('una página suya empieza sin él', t['h1'] == 'Sonido y avisos' and t['seen'] == 0 and t['under'] == 0, t)
        pg.click('#sh .cr-top button')
        pg.wait_for_timeout(700)
        t = ev("__top()")
        check('y al volver, la de antes sigue donde estaba, con su título', t['h1'] == 'Ajustes' and t['seen'] == 1 and ev("document.querySelector('#sh .sheet').scrollTop") > 200, t)
        pg.click('#sh [data-a=openSettingsPage][data-v=sonido]')
        n = ev("""new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>{const f=r=>{const p=document.querySelector(r),c=p&&p.querySelector('.cr-title');return c?[c.textContent,+getComputedStyle(c).opacity,+getComputedStyle(p.querySelector('.cr-top'),'::before').opacity,Math.round(p.querySelector('.cr-top button').getBoundingClientRect().top)]:null};ok([f('#sh .sheet-under'),f('#sh .sheet:not(.sheet-under)')])})))""")
        check('al pasar a otra, la que se queda debajo conserva su título y su botón desde el primer fotograma', n == [['Ajustes', 1, 1, 16], ['Sonido y avisos', 0, 0, 16]], n)
        pg.wait_for_timeout(700)
        ev("A.openSettings()")
        pg.wait_for_timeout(700)
        ev("__drag(-2000,'#sh .sheet')")
        t = ev("__top()")
        check('arriba otra vez, solo el grande', t['seen'] == 0 and t['under'] == 0, t)
        pg.click('#sh .cr-top button')
        pg.wait_for_timeout(600)
        check('el botón vuelve a la pestaña', not ev("!!document.querySelector('#sh .sheet')") and ev('S.tab') == 3)
        ev("A.selectTab(0);A.openLibrary()")
        pg.wait_for_timeout(600)
        ev("A.exerciseDetail(3)")
        pg.wait_for_timeout(900)
        ev("__drag(500,'#sh .sheet')")
        t = ev("__top()")
        check('la ficha de un ejercicio lleva su nombre', t['seen'] == 1 and t['t'] == ev("exAll()[3].n") and t['b']['y'] == 16, t)
        ev("A.libraryBack()")
        n = ev("new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>{const p=document.querySelector('.pt-gone.pt-over .sheet'),c=p&&p.querySelector('.cr-title');ok(c?[c.textContent===exAll()[3].n,+getComputedStyle(c).opacity,Math.round(p.querySelector('.cr-top button').getBoundingClientRect().top)]:null)})))")
        check('y al volver se va con él', n == [True, 1, 16], n)
        pg.wait_for_timeout(700)
        ev("A.closeSheet();A.openOverview()")
        pg.wait_for_timeout(900)
        a = ev("__top()")
        ev("__drag(260)")
        t = ev("__top()")
        check('en Overview, «Atrás» y «Editar» se quedan arriba', a['name'] == t['name'] == '‹ Atrás' and t['b']['y'] == 14 and t['under'] == 1 and t['hit'] and ev("__box('#app .cr-top [data-a=overviewEdit]').y") == 14, [a, t])
        pg.click('#app [data-a=overviewBack]')
        n = ev("new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>{const v=document.querySelector('.pt-view'),r=v&&v.querySelector('.cr-top');ok(r?[Math.round(r.querySelector('button').getBoundingClientRect().top),+getComputedStyle(r,'::before').opacity]:null)})))")
        check('al volver se van con ella, sin saltar', n == [14, 1], n)
        pg.wait_for_timeout(700)
        check('y «Atrás» vuelve a Workout', ev("!!document.querySelector('#app [data-a=openOverview]')"))
        clean('las páginas', errs)

        print('Las ventanas, el menú y los interruptores')
        ev("A.exerciseHowTo(0,{dataset:{n:'Press banca'}})")
        pg.wait_for_timeout(900)
        s = ev("__box('#sh .sheet')")
        check('una ventana de abajo, separada 8 px de los bordes, con vidrio y sin desenfocar toda la pantalla', s['x'] == s['r'] == s['b'] == 8 and 'blur(20px)' in ev("__f('#sh .sheet')") and not ev("__f('#sh .backdrop')")
              and ev("__css('#sh .sheet','borderRadius')") == '40px', [s, ev("__f('#sh .sheet')")])
        ev("document.documentElement.classList.add('sliding')")
        check('mientras sigue al dedo, sin desenfoque y opaca', not ev("__f('#sh .sheet')") and ev("__css('#sh .sheet','backgroundColor')") == 'rgb(23, 23, 27)')
        ev("document.documentElement.classList.remove('sliding')")
        ev("A.closeSheet()")
        g = ev("(e=>e?[...__blur().map(x=>x[0])]:null)(document.querySelector('.pt-gone .sheet'))")
        s2 = ev("__box('.pt-gone .sheet')")
        check('al cerrarse se va la misma, sin desenfoque', g == ['nav'] and s2 and s2['x'] == 8 and s2['w'] == s['w'] and s2['h'] == s['h'], [g, s2])
        pg.wait_for_timeout(600)
        ev("A.openMenu()")
        pg.wait_for_timeout(700)
        m = ev("__menu()")
        r = ev("[...document.querySelectorAll('.menu-item')].map(e=>{const r=e.getBoundingClientRect();return [e.textContent.trim(),Math.round(r.height),document.elementFromPoint(r.right-40,r.top+r.height/2).closest('.menu-item')===e]})")
        check('el menú ☰, igual que en la app publicada: su velo, sus letras y su sitio', m == menu, [m, menu])
        check('con todas sus opciones a mano (44 px o más)', len(r) == 6 and all(x[1] >= 44 and x[2] for x in r), r)
        pg.click('.menu-close')
        pg.wait_for_timeout(500)
        a = ev("!document.querySelector('.menu-panel')")
        ev("A.openMenu()")
        pg.wait_for_timeout(600)
        pg.mouse.click(60, 700)
        pg.wait_for_timeout(500)
        c = ev("!document.querySelector('.menu-panel')")
        ev("A.openMenu()")
        pg.wait_for_timeout(600)
        pg.click('.menu-item[data-v=openCalendar]')
        pg.wait_for_timeout(900)
        check('se cierra con la ✕, tocando fuera y al elegir, que abre lo suyo', a and c and ev("!document.querySelector('.menu-panel')") and ev("__top()")['h1'] == 'Calendario', [a, c])
        ev("A.closeSheet();A.selectTab(3);A.openSettings();A.openSettingsPage(0,{dataset:{v:'sonido'}})")
        pg.wait_for_timeout(900)
        sw = "[...document.querySelectorAll('#ajs input[type=checkbox]')].map(e=>{const r=e.getBoundingClientRect(),l=e.closest('label').getBoundingClientRect();return [e.checked,Math.round(r.width),Math.round(r.height),Math.round(innerWidth-r.right),Math.round(l.height),getComputedStyle(e).backgroundPositionX.split(',')[0],getComputedStyle(e).backgroundColor]})"
        g = ev(sw)
        check('las casillas de Ajustes son interruptores, a la derecha, en una fila de 44 px', len(g) >= 4 and all(x[1:4] == [62, 28, 14] and x[4] >= 44 for x in g), g)
        on = g[0]
        pg.click('#ajs label:has(input[type=checkbox])', position={'x': 20, 'y': 22})
        pg.wait_for_timeout(700)
        off = ev(sw)[0]
        check('se tocan en cualquier punto de su fila, y se ve cómo quedan', on[0] and not off[0] and on[5] == '22px' and off[5] == '2px' and on[6] != off[6] and ev('S.sound') == 0, [on, off])
        clean('ventanas y menú', errs)
        pg.context.close()

        print('Se lee con cualquier cosa detrás, y responde al tocarlo')
        pg, errs = open_page(path)
        ev = pg.evaluate

        def readable(what, sel):
            w = ev("__white('%s')" % sel)
            check('con todo blanco por detrás se lee, en los tres niveles: ' + what, len(w) == 3 and all(t[0] >= 4.5 and i[0] >= 3 for t, i in w) and any(x[1] for r in w for x in r), w)

        def press(sel, js):
            """Lo que dice js con el dedo puesto en sel, sin soltarlo dentro: no se elige nada."""
            r = ev("(r=>[r.left+r.width/2,r.top+r.height/2])(document.querySelector('%s').getBoundingClientRect())" % sel)
            pg.mouse.move(*r)
            pg.mouse.down()
            pg.wait_for_timeout(450)
            out = ev(js)
            pg.mouse.move(2, 2)
            pg.mouse.up()
            pg.wait_for_timeout(600)
            return out

        ev("A.selectTab(0)")
        pg.wait_for_timeout(500)
        readable('la barra de pestañas', 'nav')
        ev("A.levelMenuToggle()")
        pg.wait_for_timeout(500)
        readable('el menú del nivel', '.level-menu')
        ev("A.levelMenuClose();A.exerciseHowTo(0,{dataset:{n:'Press banca'}})")
        pg.wait_for_timeout(700)
        readable('una ventana', '#sh .sheet')
        nest = "((o,i)=>{const a=document.querySelector(o),b=[...document.querySelectorAll(i)].pop(),x=a.getBoundingClientRect(),y=b.getBoundingClientRect(),k=e=>Math.min(parseFloat(getComputedStyle(e).borderTopLeftRadius),e.getBoundingClientRect().height/2);return [k(a),k(b),Math.round(x.right-y.right),Math.round(x.bottom-y.bottom)]})"
        c = ev(nest + "('#sh .sheet','#sh .sheet>button')")
        check('la esquina de su botón va con la de la ventana', abs(c[0] - c[1] - c[2]) <= 2, c)
        ev("A.closeSheet();confirmDialog('¿Cerrar sesión?','Tus datos quedan guardados en tu cuenta.','doNothing','Cerrar sesión')")
        pg.wait_for_timeout(700)
        readable('un aviso', '#dg [role=dialog]')
        c = ev(nest + "('#dg [role=dialog]','#dg button')")
        check('y las de los botones de un aviso, con la suya', abs(c[0] - c[1] - c[2]) <= 1 and c[2] == c[3], c)
        ev("A.dialogAnswer(0,{dataset:{v:''}});A.openMeasures();A.msNew(0,{dataset:{}});A.msSave()")
        pg.wait_for_timeout(700)
        readable('un aviso breve', '.toast')
        readable('el botón de volver', '#sh .cr-top>button')
        ev("A.closeSheet();A.selectTab(1)")
        pg.wait_for_timeout(700)
        readable('la tarjeta fija de Nutrición', '.card.pos-sticky')
        ev("A.selectTab(0);A.startWorkout()")
        pg.wait_for_timeout(900)
        readable('los mandos del entreno', '.player-bar')
        g = press('.player-bar button', "(c=>[c.backgroundColor,c.transform])(getComputedStyle(document.querySelector('.player-bar button')))")
        check('un mando del entreno se enciende y crece mientras se toca', g == ['rgba(255, 255, 255, 0.14)', 'matrix(1.1, 0, 0, 1.1, 0, 0)'], g)
        ev("A.discardWorkout();A.selectTab(3);A.openSettings();A.openSettingsPage(0,{dataset:{v:'sonido'}})")
        pg.wait_for_timeout(900)
        knob = "(c=>[c.backgroundPositionX.split(',')[0],c.backgroundSize.split(',').pop().trim().split(' ')[0]])(getComputedStyle(document.querySelector('#ajs input[type=checkbox]')))"
        a, was = ev(knob), ev('S.sound')
        g = press('#ajs label:has(input[type=checkbox])', knob)
        check('la pieza de un interruptor se estira hacia dentro mientras se toca, y sin soltarla ahí no cambia nada', a == ['22px', '14px'] and g == ['16px', '20px'] and ev(knob) == a and ev('S.sound') == was, [a, g, ev(knob)])
        ev("A.openSettingsPage(0,{dataset:{v:'tema'}})")
        pg.wait_for_timeout(700)
        g = press('#ajs .segmented button.on', "getComputedStyle(document.querySelector('#ajs .segmented button.on')).backgroundColor")
        check('y lo elegido en un mando partido se enciende', g == 'rgba(255, 255, 255, 0.3)', g)
        clean('lo que se lee y lo que se toca', errs)
        pg.context.close()

        print('Lo que se elige')
        pg, errs = open_page(path)
        ev = pg.evaluate
        for lv, blur in ((1, 'blur(12px)'), (3, 'blur(14px)')):
            ev("S.glassLevel=%d;R()" % lv)
            pg.wait_for_timeout(200)
            check('nivel %d: el mismo vidrio, con lo suyo' % lv, blur in ev("__bar()")['blur'] and ev("__bar()")['h'] == 62, ev("__bar()"))
        ev("S.glassLevel=0;R();A.selectTab(2)")
        pg.wait_for_timeout(600)
        ev("__drag(300)")
        g = ev("__bar()")
        check('con Clásico, la barra de siempre, que no se encoge', not g['min'] and g['x'] == 10 and g['name'] == 1 and g['h'] > 62, g)
        ev("A.openPrograms()")
        pg.wait_for_timeout(700)
        ev("__drag(300,'#sh .sheet')")
        t = ev("__top()")
        check('y la «←» de siempre, que se va con la página, sin título', t['show'] == 'none' and t['b']['y'] < 0, t)
        ev("A.closeSheet();S.glassLevel=2;S.reduceMotion=1;R();A.selectTab(0)")
        pg.wait_for_timeout(500)
        ev("A.openMenu()")
        check('sin animaciones, si se quitan', ev("document.getAnimations().length") == 0 and ev("__css('.menu-items','animationName')") == 'none')
        ev("A.closeMenu()")
        clean('los niveles, Clásico y sin animaciones', errs)
        if ENGINE == 'chromium':
            pg.context.new_cdp_session(pg).send('Emulation.setEmulatedMedia', {'features': [{'name': 'prefers-reduced-transparency', 'value': 'reduce'}]})
            pg.wait_for_timeout(200)
            check('si el móvil pide menos transparencia, la barra va opaca y sin desenfoque', ev("__bar()")['blur'] == '' and ev("__css('nav','backgroundColor')") == 'rgb(30, 30, 34)', [ev("__bar()"), ev("__css('nav','backgroundColor')")])
        pg.context.close()

        pg, errs = open_page(path, width=320, lang='en')
        ev = pg.evaluate
        ev("A.selectTab(3);A.openSettings()")
        pg.wait_for_timeout(800)
        ev("__drag(240,'#sh .sheet')")
        t = ev("__top()")
        check('en inglés, el título de arriba también', t['t'] == t['h1'] and t['t'] not in ('', 'Ajustes') and t['seen'] == 1, t)
        ev("A.closeSheet();A.selectTab(0);A.openLibrary()")
        pg.wait_for_timeout(600)
        ev("A.exerciseDetail(3)")
        pg.wait_for_timeout(900)
        ev("__drag(500,'#sh .sheet')")
        r = ev("(()=>{const r=[...document.querySelectorAll('#sh .cr-top>*')].map(e=>e.getBoundingClientRect());return {n:r.length,ok:r.every((x,i)=>x.left>=0&&x.right<=innerWidth&&(!i||x.left>=r[i-1].right-1)),wide:document.documentElement.scrollWidth}})()")
        check('en 320 px, el botón, el título y lo de la derecha caben sin pisarse', r['ok'] and r['wide'] == 320, r)
        ev("A.closeSheet();A.openMenu()")
        pg.wait_for_timeout(700)
        m = ev("({box:__box('.menu-items'),cut:[...document.querySelectorAll('.menu-item')].filter(e=>e.scrollWidth>e.clientWidth+1).length})")
        check('y el menú, también', m['box']['x'] >= 8 and m['cut'] == 0, m)
        clean('en inglés y en 320 px', errs)
        pg.context.close()
        b.close()
    print('\n%d correctas, %d fallan' % (len(passes), len(fails)))
    return 1 if fails else 0


if __name__ == '__main__':
    a = sys.argv[1:]
    sys.exit(main(a[0] if a else os.path.join(ROOT, 'dist', 'pruebas', 'index.html'), a[1] if len(a) > 1 else os.path.join(ROOT, 'dist', 'stratafit.html')))
