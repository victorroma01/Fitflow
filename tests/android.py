"""Versión de pruebas (25-12-2026): lo que hace falta para que la app vaya en Android como en el iPhone (src/js/system/android,
README.md; los parches de pruebas/parches/21-android.json), en el navegador y con la pantalla de un Galaxy S23 (360 × 780).
- La app publicada, igual: una sola entrada en el historial, que vuelve a ponerse después de cada «atrás».
- «Atrás» muchas veces seguidas: una entrada por cada cosa que cierra, puesta al abrirla, y volver no añade ninguna (es lo que Chrome
  se salta: por eso la segunda vez salía de la app). Con la pestaña, una página, la de dentro, un paso dentro de una página (la Librería), una
  ventana de aviso y el menú; también cerrándolas con su botón, con el gesto que ya enseña Chrome, hacia delante, tras recargar y en un entreno.
- En inglés, «atrás» y deslizar desde una página de dentro vuelven a la de fuera (cerraban las dos).
- En el iPhone no se toca el historial.
- Se puede instalar: un solo manifiesto, en su idioma, con su nombre y todos sus iconos.
- Con el teclado abierto no se ve lo que va fijo abajo (la barra de pestañas, los mandos del entreno), que quedaba encima de él; al cerrarlo, vuelve.
  Y los avisos, que salen arriba, bajan lo que el móvil haya corrido la pantalla: también en el iPhone.
- Bajar el dedo arriba del todo no recarga la app, solo en Android; y desplazar una página no espera a la app: lo que se toca con el dedo solo
  la frena en una ventana que sube desde abajo, que se cierra bajándola, y en las listas que se ordenan.

  python3 build.py && python3 build.py --pruebas && python3 tests/android.py [dist/pruebas/index.html] [dist/stratafit.html]
"""
import os
import sys

from playwright.sync_api import sync_playwright

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from browser import app_url, context_opts, launch  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
INIT = '\n'.join(x for x in open(os.path.join(ROOT, 'tests', 'init.js'), encoding='utf-8').read().split('\n') if not x.startswith('//'))
ANDROID = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36'
IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.2 Mobile/15E148 Safari/604.1'
# cuántas entradas se añaden al historial, y qué escucha el dedo sin ser pasivo (el navegador espera por ello antes de desplazar). El de window no
# cuenta: lo pone Playwright
SPY = """(()=>{const push=History.prototype.pushState;window.__push=0;History.prototype.pushState=function(){window.__push++;return push.apply(this,arguments)};
  const L=new Map();const kinds=['touchstart','touchmove','wheel'];const add=EventTarget.prototype.addEventListener,del=EventTarget.prototype.removeEventListener;
  EventTarget.prototype.addEventListener=function(t,f,o){if(kinds.includes(t)&&!(o&&o.passive)&&!((this===window||this===document)&&(!o||o.passive===undefined))){if(!L.has(this))L.set(this,new Set());L.get(this).add(t)}return add.apply(this,arguments)};
  EventTarget.prototype.removeEventListener=function(t){L.has(this)&&L.get(this).delete(t);return del.apply(this,arguments)};
  window.__blocks=()=>[...L].filter(([e,s])=>s.size&&(e===document||e!==window&&e.isConnected)).map(([e,s])=>(e===document?'document':'#'+(e.id||e.className))+':'+[...s])})();"""
# una pantalla visible que se puede acortar, y correr hacia arriba, como hace el teclado
VIEW = """(()=>{const v=new EventTarget();let h=0,top=0;window.__view=(x,y)=>{h=x;top=y||0;v.dispatchEvent(new Event('resize'))};
  Object.defineProperties(v,{height:{get:()=>h||innerHeight},width:{get:()=>innerWidth},offsetTop:{get:()=>top},offsetLeft:{get:()=>0},scale:{get:()=>1}});
  Object.defineProperty(window,'visualViewport',{configurable:true,get:()=>v})})();"""
# lo que hay abierto: cuántas entradas nuestras, la pestaña, la página, el aviso y el menú
NOW = """(()=>{const p=document.querySelector('#sh .sheet');return{sf:(history.state&&history.state.sf)||0,tab:S.tab,page:p?p.dataset.pg||'(hoja)':'',
  step:!!(p&&p.querySelector('[data-back]')),ask:!!document.querySelector('#dg').firstChild,menu:!!document.querySelector('#mn .menu-panel:not(.out)'),push:window.__push}})()"""
passes, fails, errs = [], [], []


def check(name, cond, info=''):
    (passes if cond else fails).append(name)
    print(('  ok   ' if cond else '  FALLA'), name, ('' if cond else str(info)[:900]))


def phone(b, path, ua=ANDROID, lang='es', extra=''):
    c = b.new_context(viewport={'width': 360, 'height': 780}, color_scheme='dark', locale='en-US' if lang == 'en' else 'es-ES', has_touch=True, user_agent=ua, **context_opts(path))
    c.add_init_script("try{localStorage.setItem('fflang','%s')}catch(e){}" % lang + SPY + extra)
    c.add_init_script(INIT)
    pg = c.new_page()
    pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
    pg.goto(app_url(path))
    ready(pg)
    return c, pg


def ready(pg):
    pg.wait_for_function('window.__ffok==1', timeout=20000)
    pg.wait_for_timeout(500)


def do(pg, js, ms=450):
    """Hace `js` como si se hubiera tocado algo: las entradas del historial solo se ponen entonces."""
    pg.evaluate("document.dispatchEvent(new PointerEvent('pointerup',{bubbles:true}));" + js + ';0')
    pg.wait_for_timeout(ms)
    return pg.evaluate(NOW)


def back(pg, ms=450):
    pg.go_back()
    pg.wait_for_timeout(ms)
    return pg.evaluate(NOW)


def published(b, prod):
    print('La app publicada, igual')
    c, pg = phone(b, prod)
    do(pg, 'A.selectTab(3)')
    do(pg, 'A.openSettings()')
    s = do(pg, "A.openSettingsPage(0,{dataset:{v:'tema'}})")
    n = back(pg)
    check('una sola entrada, que vuelve a ponerse después de cada «atrás»', s['sf'] == 1 and n['sf'] == 1 and n['push'] == s['push'] + 1 and n['page'] == 'Ajustes', [s, n])
    check('sin nada de lo de Android', pg.evaluate("!document.documentElement.classList.contains('android') && getComputedStyle(document.documentElement).overscrollBehaviorY=='auto'"))
    c.close()


def backs(b, path):
    print('«Atrás», seguido')
    c, pg = phone(b, path)
    s0 = pg.evaluate(NOW)
    a = do(pg, 'A.selectTab(3)')
    p1 = do(pg, 'A.openSettings()')
    p2 = do(pg, "A.openSettingsPage(0,{dataset:{v:'tema'}})")
    check('cada cosa que se abre pone la suya', s0['sf'] == 0 and 0 < a['sf'] < p1['sf'] < p2['sf'], [s0, a, p1, p2])
    L = [back(pg) for _ in range(3)]
    check('tres seguidos cierran la página de dentro, la de fuera y la pestaña, y volver no añade ninguna',
          [(x['page'], x['tab']) for x in L] == [('Ajustes', 3), ('', 3), ('', 0)] and {x['push'] for x in L} == {p2['push']}, [p2, L])
    check('en Workout, sin nada abierto, el siguiente sale de la app', L[2]['sf'] == 0, L[2])

    do(pg, 'A.selectTab(3)')
    p1 = do(pg, 'A.openSettings()')
    do(pg, "A.openSettingsPage(0,{dataset:{v:'tema'}})")
    n1 = do(pg, "document.querySelector('#sh .sheet button').click()", 700)
    n2 = do(pg, "document.querySelector('#sh .sheet button').click()", 700)
    n3 = back(pg)
    check('cerradas con su «←», las suyas se quitan, y «atrás» sigue por donde toca', n1['page'] == 'Ajustes' and n1['sf'] == p1['sf'] and n2['page'] == '' and n2['sf'] == p1['sf'] - 1 and n3['tab'] == 0 and n3['sf'] == 0, [p1, n1, n2, n3])

    pg.go_forward()
    pg.wait_for_timeout(500)
    n = pg.evaluate(NOW)
    check('hacia delante no abre ni cierra nada, y vuelve sola', (n['page'], n['tab'], n['sf']) == ('', 0, 0), n)

    s = do(pg, 'A.openLibrary()')
    g = do(pg, "document.querySelector('#sh [data-a=libraryGroup]').click()")
    L = [back(pg), back(pg)]
    check('un paso dentro de una página, igual: la Librería, de un grupo a los grupos y fuera', s['page'] and g['step'] and g['sf'] == s['sf'] + 1 and [(x['page'], x['step']) for x in L] == [(s['page'], False), ('', False)] and L[1]['sf'] == 0, [s, g, L])

    do(pg, 'A.selectTab(3)')
    do(pg, 'A.openSettings()')
    s = do(pg, 'A.resetAllAsk()')
    L = [back(pg) for _ in range(3)]
    check('una ventana de aviso, encima de una página', s['ask'] and [(x['ask'], x['page'], x['tab']) for x in L] == [(False, 'Ajustes', 3), (False, '', 3), (False, '', 0)] and L[-1]['push'] == s['push'], [s, L])

    s = do(pg, 'A.openMenu()')
    n = back(pg)
    check('el menú ☰', s['menu'] and not n['menu'] and n['sf'] == 0, [s, n])

    # un aviso que se abre solo, sin haber tocado nada desde el último «atrás»
    s = do(pg, 'A.openSettings()')
    t = back(pg)
    pg.evaluate("confirmDialog('¿Seguro?','Se ha abierto sola','doNothing','Vale');A.openSettings();0")
    pg.wait_for_timeout(450)
    u = pg.evaluate(NOW)
    n = back(pg)
    pg.evaluate("confirmDialog('¿Seguro?','Se ha abierto sola','doNothing','Vale');0")
    pg.wait_for_timeout(450)
    v = pg.evaluate(NOW)
    w = do(pg, '0')
    check('lo que se abre solo después de volver no añade ninguna hasta que se toca algo: Chrome se saltaría todas', t['sf'] == 0 and u['sf'] > 1 and n['sf'] == u['sf'] - 1 and not n['ask'] and v['ask'] and v['push'] == u['push'] and w['sf'] > v['sf'], [s, t, u, n, v, w])
    do(pg, "document.querySelector('#dg').innerHTML='';A.closeSheet()", 700)

    # el gesto de Android: Chrome ya ha enseñado cómo se va la página (hasUAVisualTransition) y no se mueve otra vez
    s = do(pg, 'A.openSettings()')
    m = pg.evaluate("""n=>{const e=new PopStateEvent('popstate',{state:{sf:n-1}});Object.defineProperty(e,'hasUAVisualTransition',{value:true});dispatchEvent(e);
      return{moves:document.getAnimations().filter(a=>a.playState=='running'&&!a.animationName&&a.effect.target&&a.effect.target.closest('#sh,.pt-stage')).length,open:!!document.querySelector('#sh .sheet')}}""", s['sf'])
    check('con el gesto, si Chrome ya la ha movido, la página se va sin moverse otra vez', not m['open'] and m['moves'] == 0, m)
    pg.reload()
    ready(pg)

    s = do(pg, 'A.selectTab(3);A.openSettings()')
    pg.reload()
    ready(pg)
    r = pg.evaluate(NOW)
    do(pg, 'A.selectTab(2)')
    n = back(pg)
    check('tras recargar con una página abierta no queda ninguna de antes, y «atrás» sigue cerrando lo que se abre', s['sf'] > 1 and r['sf'] == 0 and r['page'] == '' and n['tab'] == 0 and n['sf'] == 0, [s, r, n])

    do(pg, 'A.startWorkout()', 700)
    L = []
    for _ in range(4):
        x = back(pg)
        L.append([x['sf'] > 0, pg.evaluate("!!W&&document.getElementById('tt').textContent.includes('El entreno sigue')")])
    check('en un entreno no sale: lo avisa, también varias veces seguidas', L == [[True, True]] * 4, L)
    c.close()

    c, pg = phone(b, path, ua=IPHONE)
    n0 = pg.evaluate('history.length')
    do(pg, 'A.selectTab(3)')
    do(pg, 'A.openSettings()')
    n = do(pg, "A.openSettingsPage(0,{dataset:{v:'tema'}})")
    check('en el iPhone, que no tiene «atrás», el historial no se toca', n['push'] == 0 and n['sf'] == 0 and pg.evaluate('history.length') == n0, n)
    c.close()


def english(b, path):
    print('En inglés')
    c, pg = phone(b, path, lang='en')
    do(pg, 'A.selectTab(3)')
    s = do(pg, 'A.openSettings()')
    do(pg, "document.querySelector('#sh .sheet').scrollTop=120")
    t = do(pg, "A.openSettingsPage(0,{dataset:{v:'tema'}})")
    L = [back(pg), pg.evaluate("document.querySelector('#sh .sheet').scrollTop"), back(pg)]
    check('desde una página de dentro, «atrás» vuelve a la de fuera, por donde estaba', s['page'] == 'Settings' and t['page'] not in ('', 'Settings') and L[0]['page'] == 'Settings' and L[1] == 120 and L[2]['page'] == '', [s, t, L])
    c.close()


def install(b, path):
    print('Instalable')
    for lang, name in (('es', 'pruebas'), ('en', 'test')):
        c, pg = phone(b, path, lang=lang)
        links = pg.evaluate("[...document.querySelectorAll('link[rel=manifest]')].map(l=>l.getAttribute('href'))")
        m = c.request.get(pg.evaluate("document.querySelector('link[rel=manifest]').href")).json()
        icons = m['icons'] + [i for s in m['shortcuts'] for i in s['icons']]
        bad = pg.evaluate("""L=>Promise.all(L.map(i=>new Promise(ok=>{const m=new Image();m.onload=()=>ok(m.naturalWidth+'x'+m.naturalHeight==i.sizes?'':i.src);m.onerror=()=>ok(i.src);m.src=i.src}))).then(L=>L.filter(Boolean))""", icons)
        check('en %s: un solo manifiesto, con su nombre, su dirección y todos sus iconos' % lang, len(links) == 1 and m['name'].endswith(' · ' + name) and m['short_name'] == 'SF ' + name and m['lang'] == lang
              and m['start_url'] == m['scope'] == './' and m['display'] == 'standalone' and len(m['shortcuts']) == 3 and len(icons) == 6 and not bad, [links, bad, m])
        c.close()


def typing(b, path):
    print('Con el teclado abierto')
    seen, notes = {}, []
    for name, ua in (('android', ANDROID), ('iphone', IPHONE)):
        c, pg = phone(b, path, ua=ua, extra=VIEW)
        shown = "s=>[...document.querySelectorAll(s)].map(e=>getComputedStyle(e).visibility=='visible').join()"
        L = []
        for js, bar in (('A.selectTab(1)', 'nav,.pruebas-cinta'), ('A.selectTab(0);A.startWorkout()', '.player-bar,.pruebas-cinta')):
            do(pg, js, 700)
            for h in (0, 373, 700, 0):
                pg.evaluate('window.__view(%d)' % h)
                L.append(pg.evaluate(shown, bar))
        seen[name] = L
        # un aviso que ya estaba al abrirse el teclado, y otro que sale con él abierto: a la misma distancia del borde de lo que se ve
        put = "document.getElementById('tt').innerHTML='<div class=toast>Aviso</div>'"
        note = []
        for js in (put, 'window.__view(373,150)', put, 'window.__view(0,0)'):
            pg.evaluate(js)
            pg.wait_for_timeout(450)
            note.append(pg.evaluate("Math.round(document.querySelector('#tt .toast').getBoundingClientRect().top)"))
        notes.append([name, note, note == [note[0], note[0] + 150, note[0] + 150, note[0]]])
        c.close()
    check('en Android no se ve lo que va fijo abajo, y vuelve al cerrarlo; la barra de direcciones, al salir, no la quita', seen['android'] == ['true,true', 'false,false', 'true,true', 'true,true'] * 2, seen['android'])
    check('en el iPhone, como siempre', set(seen['iphone']) == {'true,true'}, seen['iphone'])
    check('los avisos de arriba se ven aunque el móvil haya corrido la pantalla, en los dos', all(x[2] for x in notes), notes)


def scrolling(b, path):
    print('Desplazar')
    seen = {}
    for name, ua in (('android', ANDROID), ('iphone', IPHONE)):
        c, pg = phone(b, path, ua=ua)
        seen[name] = pg.evaluate("[getComputedStyle(document.documentElement).overscrollBehaviorY,getComputedStyle(document.body).overscrollBehaviorY,document.documentElement.classList.contains('android')]")
        if name == 'iphone':
            c.close()
    check('bajar el dedo arriba del todo no recarga la app: solo en Android', seen == {'android': ['contain', 'contain', True], 'iphone': ['auto', 'auto', False]}, seen)

    c, pg = phone(b, path)
    L = {}
    for n, js in (('Workout', 'A.selectTab(0)'), ('Nutrición', 'A.selectTab(1)'), ('Dashboard', 'A.selectTab(2)'), ('Perfil', 'A.selectTab(3)'), ('Ajustes', 'A.openSettings()'), ('Librería', 'A.closeSheet();A.openLibrary()')):
        do(pg, js)
        L[n] = pg.evaluate('window.__blocks()')
    check('ni en las pestañas ni en una página hay nada que haga esperar al dedo', all(not v for v in L.values()), L)
    do(pg, 'A.closeSheet();A.selectTab(0)')
    do(pg, "sheet('<h2>Prueba</h2><p>Una ventana que sube desde abajo</p>')", 700)
    w = pg.evaluate('window.__blocks()')
    check('con una ventana que sube desde abajo sí, para bajarla con el dedo', w == ['#sh:touchmove'], w)
    if b.browser_type.name == 'chromium':
        cdp = c.new_cdp_session(pg)
        y = pg.evaluate("document.querySelector('#sh .sheet').getBoundingClientRect().top") + 30
        cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': 180, 'y': y}]})
        for k in range(1, 11):
            cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': 180, 'y': y + k * 20}]})
            pg.wait_for_timeout(16)
        cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
        pg.wait_for_timeout(600)
        n = pg.evaluate(NOW)
        check('y se cierra bajándola', n['page'] == '' and pg.evaluate('window.__blocks()') == [], [n, pg.evaluate('window.__blocks()')])
    c.close()


def main(path, prod):
    with sync_playwright() as p:
        b = launch(p)
        published(b, prod)
        backs(b, path)
        english(b, path)
        install(b, path)
        typing(b, path)
        scrolling(b, path)
        check('sin errores de página', not errs, errs)
        b.close()
    print('\n%d correctas, %d fallos' % (len(passes), len(fails)))
    return not fails


if __name__ == '__main__':
    a = sys.argv[1:]
    sys.exit(0 if main(a[0] if a else 'dist/pruebas/index.html', a[1] if len(a) > 1 else 'dist/stratafit.html') else 1)
