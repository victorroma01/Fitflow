"""Los fallos que salieron en el análisis técnico y de seguridad del 25-12-2026, arreglados en la versión 1.0.4.3 (docs/tecnica/revision-1.0.4.md):
en la app publicada y en la versión de pruebas, la que se le pase. Con el Firebase de prueba de tests/fakefb.py.
- Un aviso de «Privacidad y datos», que es el contacto de privacidad de los textos legales: escrito sin conexión, sigue en la lista al
  volver a abrir la app y llega a la nube al volver la red; la respuesta se ve, y sigue ahí al abrirla otra vez. Uno que ya se había
  borrado de la lista vuelve de la nube, con su respuesta.
- El botón fijo de abajo, tocado de verdad (en su sitio de la pantalla, no con .click()): en Entreno rápido, «Ver propuesta» estaba
  tapado por otro igual y apagado, y tocarlo no hacía nada; en el temporizador WOD, un segundo «Empezar» subía con la página.
- Con el menú abierto, la página de detrás no se mueve al arrastrar el dedo. Con el móvil tumbado, el menú se desplaza y su última opción
  responde.
- Dos toques seguidos en «Enviar» o en «Cambiar contraseña» lo hacen una sola vez.
- La copia de seguridad como texto: sin permiso para el portapapeles, no dice que se ha copiado ni cambia la fecha de la última
  copia; con él, las dos cosas.
- El cambio de día con la app abierta: al volver a ella por la mañana, y a medianoche si se está viendo, Nutrición enseña el día nuevo; quien
  miraba el día anterior sigue viendo esa fecha; con un entreno en marcha no se toca nada, y al acabarlo se ve el día nuevo.
- «Mis alimentos»: el botón de borrar no va dentro de otro botón, y tocar en cualquier parte de la fila sigue eligiendo el alimento.
- Un arranque lento (más de 7 s en leer lo guardado): sale la pantalla de error, y se quita sola en cuanto la app arranca.
- La pantalla es lo principal de la página (role="main") para los lectores de pantalla. Sin errores de página.

  python3 build.py && python3 tests/arreglos.py [dist/stratafit.html]
  python3 build.py --pruebas && python3 tests/arreglos.py dist/pruebas/index.html
"""
import datetime
import os
import sys

from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import nutricion_v5 as nv  # noqa: E402  la página con la cuenta de prueba
from browser import ENGINE, launch, app_url, context_opts  # noqa: E402
from fakefb import FakeFirebase  # noqa: E402

ROOT = os.path.dirname(HERE)
TECH = '@stratafit-960ec.firebaseapp.com'
TOAST = "document.querySelector('#tt').innerText"
APP = "document.querySelector('#app').innerText.replace(/\\s+/g,' ')"
SHEET = "(s=>s?s.innerText.replace(/\\s+/g,' ').trim():'')(document.querySelector('#sh .sheet'))"
MINE = "JSON.stringify((S.reports||[]).map(x=>[x.k,x.s,x.rp||'']))"
# lo guardado en IndexedDB tarda esos milisegundos en llegar; y se apunta lo que diga la pantalla de error y si la app ya había arrancado
SLOW = """(()=>{const open=IDBFactory.prototype.open;IDBFactory.prototype.open=function(...a){const r=open.apply(this,a);
  Object.defineProperty(r,'onsuccess',{set(f){r.addEventListener('success',e=>setTimeout(()=>f.call(r,e),%d))},configurable:true});return r};
  new MutationObserver(()=>{const e=document.getElementById('ffem');if(e&&!window.__late)window.__late=[e.textContent,!!window.__ffok]}).observe(document,{childList:true,subtree:true})})()"""
passes, fails = [], []


def check(name, cond, info=''):
    (passes if cond else fails).append(name)
    print(('  ok   ' if cond else '  FALLA'), name, ('' if cond else str(info)[:700]))


def wait(pg, expr, ms=20000):
    """Espera a que se cumpla `expr`, también si la página se recarga entretanto."""
    for _ in range(ms // 100):
        try:
            if pg.evaluate(expr):
                return True
        except Exception:
            pass
        pg.wait_for_timeout(100)
    return False


def main(path):
    errs = []
    with sync_playwright() as p:
        b = launch(p)
        fb = FakeFirebase()
        fb.users['leo' + TECH] = {'uid': 'uleo', 'pw': 'clave-leo-1', 'claims': {}, 'valid_after': 0}

        def device(page_path):
            """Un móvil con la cuenta «leo» dentro de la app."""
            c = b.new_context(viewport={'width': 390, 'height': 844}, color_scheme='dark', locale='es-ES', **context_opts(page_path))
            c.add_init_script('window.__sfNoSession=1;window.__sfNet=1;')
            c.add_init_script(nv.rd('init.js'))
            fb.install(c)
            pg = c.new_page()
            pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
            pg.goto(app_url(page_path))
            wait(pg, "window.__ffok && !!document.getElementById('lgw')")
            pg.fill('#lgu', 'leo')
            pg.fill('#lgp', 'clave-leo-1')
            pg.click('[data-a=loginSubmit]')
            wait(pg, "!!document.querySelector('[data-a=consentAccept]') || (window.__ffok && !document.getElementById('lgw'))")
            if pg.evaluate("!!document.querySelector('[data-a=consentAccept]')"):
                pg.evaluate("for (const id of ['lgc1','lgc2']) { const e=document.getElementById(id); if (e && !e.checked) e.click(); }")
                pg.click('[data-a=consentAccept]')
            inside(pg)
            return c, pg

        def inside(pg):
            wait(pg, "window.__ffok && !document.getElementById('lgw') && !document.querySelector('[data-a=consentAccept]')")
            pg.wait_for_timeout(900)
            pg.evaluate("for (const id of ['tour','wlc']) { const e=document.getElementById(id); if (e) e.remove(); } S.tourSeen=1;saveState()")

        def reopen(pg):
            pg.evaluate("savesDone()")
            pg.reload()
            inside(pg)

        def ask(c, pg, text):
            """Escribe un aviso de «Privacidad y datos» sin conexión, como desde Privacidad, y vuelve a abrir la app."""
            fb.set_offline(c, True)
            pg.evaluate("A.openPrivacyContact()")
            pg.wait_for_timeout(300)
            pg.fill('#rpx', text)
            pg.evaluate("A.reportSend()")
            wait(pg, TOAST + ".includes('Sin conexión')", 8000)
            said = pg.evaluate(TOAST)
            reopen(pg)
            return said

        def phone(page_path, w=390, h=844):
            """Un móvil que ya usaba la app, con la pantalla de ese tamaño, para tocarla con el dedo."""
            c = b.new_context(viewport={'width': w, 'height': h}, has_touch=True, locale='es-ES', reduced_motion='reduce', **context_opts(page_path))
            c.add_init_script(nv.rd('init.js'))
            pg = c.new_page()
            pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
            pg.goto(app_url(page_path))
            wait(pg, 'window.__ffok')
            pg.evaluate(nv.rd('seed.js'))
            pg.wait_for_timeout(500)
            return c, pg

        def tap(pg, selector, n=0):
            """Toca donde se ve ese elemento: lo recibe lo que esté encima, sea lo que sea."""
            pg.evaluate("([s,n])=>document.querySelectorAll(s)[n].scrollIntoView({block:'center',behavior:'instant'})", [selector, n])
            pg.wait_for_timeout(150)
            pg.touchscreen.tap(*pg.evaluate("([s,n])=>{const r=document.querySelectorAll(s)[n].getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]}", [selector, n]))
            pg.wait_for_timeout(600)

        def finger(c, pg, x, y, dy, dx=0):
            """Un dedo que se arrastra desde (x, y)."""
            cdp = c.new_cdp_session(pg)
            cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x, 'y': y}]})
            for i in range(1, 13):
                cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': x + dx * i / 12, 'y': y + dy * i / 12}]})
                pg.wait_for_timeout(16)
            cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
            pg.wait_for_timeout(500)

        def fast(page_path):
            """Entreno rápido por primera vez: elige un grupo y toca «Ver propuesta». Lo que se ve después."""
            c, pg = phone(page_path)
            pg.evaluate('A.selectTab(0);A.openFast()')
            pg.wait_for_timeout(600)
            off = pg.evaluate("document.querySelector('#sh [data-a=fastShow]').disabled")
            tap(pg, '#sh [data-a=fastGroup]')
            tap(pg, '#sh > [data-a=fastShow]')
            seen = pg.evaluate(SHEET)
            c.close()
            return off, seen

        sent = lambda: [d for d in fb.docs if d.startswith('reports/uleo-')]

        print('El contacto de privacidad')
        c, pg = device(path)
        ev = pg.evaluate
        said = ask(c, pg, 'Quiero saber qué datos míos guardáis')
        check('escrito sin conexión, dice que se enviará al volver la red y sigue en la lista al volver a abrir la app',
              said == 'Sin conexión: se enviará solo al volver la red' and ev(MINE) == '[["p",0,""]]' and not sent(), str([said, ev(MINE), sent()]))
        fb.set_offline(c, False)
        ev("A.openSettings();A.openSettingsPage(0,{dataset:{v:'cuenta'}});A.accountSyncNow()")
        wait(pg, "(S.reports||[]).some(x=>x.s)", 15000)
        d = fb.data(sent()[0]) if sent() else {}
        check('y al volver la red llega, una sola vez y como lo que es', len(sent()) == 1 and d.get('k') == 'p' and d.get('t') == 'Quiero saber qué datos míos guardáis' and d.get('u') == 'leo', str([sent(), d]))
        doc = fb.docs[sent()[0]]
        doc['fields'].update({'rp': {'stringValue': 'Los que ves en la app'}, 'ra': {'integerValue': '1798156926175'}, 'st': {'stringValue': 'v'}})
        ev("A.closeSheet();A.openMyReports()")
        shown = wait(pg, "/Los que ves en la app/.test(%s)" % SHEET, 8000)
        reopen(pg)
        check('la respuesta se ve en «Fallos y sugerencias», y sigue ahí al volver a abrir la app', shown and ev(MINE) == '[["p",1,"Los que ves en la app"]]', ev(MINE))
        ev("S.reports=[];saveState()")
        ev("A.openMyReports()")
        back = wait(pg, "/Privacidad y datos/.test(%s) && /Los que ves en la app/.test(%s)" % (SHEET, SHEET), 8000)
        check('uno que se había borrado de la lista vuelve de la nube, con su respuesta', back and ev(MINE) == '[["p",1,"Los que ves en la app"]]', str([ev(MINE), ev(SHEET)[:300]]))
        ev("window.__list=S.reports;A.closeSheet();A.openMyReports()")
        pg.wait_for_timeout(1200)
        check('y con todos en la lista, abrirla no la toca', ev("S.reports===window.__list && S.reports.length==1"), ev(MINE))

        print('El botón fijo de abajo')
        off, seen = fast(path)
        check('en Entreno rápido, sin ningún grupo está apagado; con uno, tocarlo enseña la propuesta', off and 'Tu entreno rápido' in seen and 'Empezar entreno' not in seen[:40], seen[:200])
        c2, p2 = phone(path, 375, 667)
        e2 = p2.evaluate
        e2("S.wodConfig={m:'amrap'};A.selectTab(0);A.openWod()")
        p2.wait_for_timeout(600)
        tap(p2, '#sh [data-a=wodMode]', 1)
        e2("(s=>{s.scrollTop=9999})(document.querySelector('#sh .sheet'))")
        p2.wait_for_timeout(200)
        go = e2("[...document.querySelectorAll('#sh [data-a=wodGo]')].map(e=>[e.closest('#sh > .sticky-btn')?1:0,Math.round(e.getBoundingClientRect().bottom)])")
        check('en el temporizador WOD, un solo «Empezar» tras cambiar el modo, y abajo del todo aunque la página se desplace', e2("S.wodConfig.m") == 'emom' and len(go) == 1 and go[0][0] == 1 and 600 < go[0][1] <= 667, str(go))
        e2("window.__go=document.querySelector('#sh > .sticky-btn')")
        tap(p2, '#sh [data-a=wodStep]')
        check('si es igual, es el mismo (no se vuelve a crear en cada toque)', e2("window.__go===document.querySelector('#sh > .sticky-btn')"))
        tap(p2, '#sh [data-a=wodGo]')
        check('y al tocarlo empieza', wait(p2, "!!document.querySelector('#f2w,[data-a=wodExit]')", 3000), e2(APP)[:200])
        c2.close()

        if ENGINE == 'chromium':  # (solo Chromium deja arrastrar con un dedo de verdad)
            print('El menú')
            c2, p2 = phone(path)
            e2 = p2.evaluate
            e2('A.openMenu()')
            p2.wait_for_timeout(500)
            moved = []
            for x in (330, 60):
                finger(c2, p2, x, 500, -200)
                moved.append(e2('scrollY'))
            check('con él abierto, arrastrar el dedo no mueve la página de detrás', moved == [0, 0] and e2("!!document.querySelector('.menu-panel')"), str(moved))
            x, y = e2("(r=>[r.left+12,r.top+r.height/2])([...document.querySelectorAll('.menu-item')].map(e=>e.getBoundingClientRect()).sort((a,b)=>a.left-b.left)[0])")
            finger(c2, p2, x, y, 0, 170)
            check('y deslizar una opción hacia la derecha lo cierra, como antes', e2("!document.querySelector('.menu-panel')"))
            c2.close()

        print('Con el móvil tumbado')
        c2, p2 = phone(path, 667, 375)  # un iPhone SE
        e2 = p2.evaluate
        last = "[...document.querySelectorAll('.menu-item')].pop()"
        e2('A.openMenu()')
        p2.wait_for_timeout(500)
        low = e2(last + '.getBoundingClientRect().bottom')
        tap(p2, '.menu-item', e2("document.querySelectorAll('.menu-item').length") - 1)
        check('el menú no cabe entero, pero se desplaza, y su última opción responde', low > 375 and e2("!document.querySelector('.menu-panel')") and 'Semana reiniciada' in e2(TOAST), str([low, e2(TOAST)]))
        e2('A.openMenu()')
        p2.wait_for_timeout(500)
        p2.touchscreen.tap(*e2("(r=>[r.left+30,r.top+200])(document.querySelector('.menu-items').getBoundingClientRect())"))
        p2.wait_for_timeout(500)
        check('y un toque en un hueco lo cierra', e2("!document.querySelector('.menu-panel')"))
        c2.close()

        print('Dos toques seguidos')
        n = len(sent())
        ev("(A.openReport||A.openMyReports)();A.reportChooseKind(0,{dataset:{v:'s'}})")
        pg.wait_for_timeout(300)
        pg.fill('#rpx', 'Que el descanso se pueda alargar')
        ev("A.reportSend();A.reportSend()")
        wait(pg, "/^Enviado/.test(%s)" % TOAST, 8000)
        pg.wait_for_timeout(600)
        check('en «Enviar», un solo aviso', len(sent()) == n + 1 and ev("S.reports.filter(x=>x.k=='s').length") == 1, str([n, len(sent()), ev(MINE)]))
        ev("A.closeSheet();A.openSettings();A.openSettingsPage(0,{dataset:{v:'clave'}})")
        pg.wait_for_timeout(300)
        for i, v in (('#acp0', 'clave-leo-1'), ('#acp1', 'clave-leo-2'), ('#acp2', 'clave-leo-2')):
            pg.fill(i, v)
        fb.calls.clear()
        ev("A.accountChangePassword();A.accountChangePassword()")
        wait(pg, "/Contraseña cambiada/.test(%s)" % TOAST, 8000)
        pg.wait_for_timeout(600)
        check('en «Cambiar contraseña», un solo cambio, y sin decir que la de antes no es correcta', fb.users['leo' + TECH]['pw'] == 'clave-leo-2'
              and len([x for x in fb.calls if x == ('auth', 'update')]) == 1 and 'no es correcta' not in ev("document.querySelector('#sh').innerText"), str(fb.calls))
        said = []
        ev("A.closeSheet();(A.openReport||A.openMyReports)();A.reportChooseKind(0,{dataset:{v:'f'}})")
        for _ in range(2):
            ev("document.querySelector('#tt').innerHTML='';A.reportSend()")
            pg.wait_for_timeout(200)
            said.append(ev(TOAST))
        check('y si falta algo por rellenar, se puede volver a tocar', len(said) == 2 and all('Explícalo un poco más' in x for x in said), str(said))
        c.close()

        print('La copia de seguridad como texto')
        pg = nv.page(b, path, nv.Library(), errs)
        ev = pg.evaluate
        ev("S.lastBackupDate=5;saveState();A.openBackup()")
        pg.wait_for_timeout(300)
        ev("window.__copy=t=>Promise.reject(new DOMException('no','NotAllowedError'));document.execCommand=()=>false;"
           "Object.defineProperty(navigator,'clipboard',{value:{writeText:t=>window.__copy(t)},configurable:true});A.backupCopyText()")
        pg.wait_for_timeout(300)
        check('sin permiso para el portapapeles: no dice que se ha copiado, y la fecha de la última copia no cambia',
              ev(TOAST) == 'Selecciona el texto y cópialo' and ev('S.lastBackupDate') == 5, str([ev(TOAST), ev('S.lastBackupDate')]))
        ev("window.__copy=t=>{window.__got=t;return Promise.resolve()};A.backupCopyText()")
        pg.wait_for_timeout(300)
        check('con él: el texto entero, «Texto copiado» y la fecha de hoy', ev(TOAST) == 'Texto copiado' and ev("window.__got===document.getElementById('bk').value && JSON.parse(window.__got)._sf.app=='StrataFit'")
              and ev('Date.now()-S.lastBackupDate') < 60000, str([ev(TOAST), ev('S.lastBackupDate')]))

        print('«Mis alimentos» y la pantalla, para los lectores de pantalla')
        ev("S.myFoods=[{n:'Batido casero',b:[120,10,9,4,1,.1]}];saveState();A.closeSheet();S.tab=1;R();A.n5FabAdd?A.n5FabAdd():A.openAddFood(0)")
        wait(pg, "!!document.querySelector('#rs .own-food')", 8000)
        pg.wait_for_timeout(500)
        ev("document.querySelector('#rs .own-food').scrollIntoView({block:'center',behavior:'instant'})")
        pg.wait_for_timeout(300)
        nested = ev("[...document.querySelectorAll('#rs [role=button] button, #rs button button')].length")
        name = ev("(e=>[e.getAttribute('role'),e.tabIndex,e.textContent.trim()])(document.querySelector('#rs .own-food > [data-a=pickFood]'))")
        at = ev("(()=>{const q=s=>{const r=document.querySelector('#rs .own-food'+s).getBoundingClientRect();return [r.x,r.y,r.width,r.height]};return {row:q(''),kcal:q(' small'),del:q(' .own-food-delete')}})()")
        mid = lambda r: (r[0] + r[2] / 2, r[1] + r[3] / 2)
        hit = lambda x, y: ev("([x,y])=>(e=>e?e.dataset.a:'')(document.elementFromPoint(x,y).closest('[data-a]'))", [x, y])
        where = [hit(*mid(at['kcal'])), hit(at['row'][0] + 3, mid(at['row'])[1]), hit(mid(at['row'])[0], at['row'][1] + 3), hit(*mid(at['del']))]
        check('el botón de borrar no va dentro de otro botón, y toda la fila sigue eligiendo el alimento', nested == 0 and name == ['button', 0, 'Batido casero']
              and where == ['pickFood', 'pickFood', 'pickFood', 'ownFoodDeleteAsk'], str([nested, name, where]))
        pg.mouse.click(*mid(at['kcal']))
        pg.wait_for_timeout(500)
        check('al tocarla se abre ese alimento', ev("(document.querySelector('.n5-food-name')||document.querySelector('#gr')&&document.querySelector('#sh h3')||{}).textContent") == 'Batido casero', ev(SHEET)[:200])
        check('la pantalla es lo principal de la página', ev("document.querySelectorAll('[role=main]').length") == 1 and ev("document.getElementById('app').getAttribute('role')") == 'main')
        pg.context.close()

        print('El cambio de día con la app abierta')
        c = b.new_context(viewport={'width': 390, 'height': 844}, locale='es-ES', timezone_id='Europe/Madrid', **context_opts(path))
        c.add_init_script(nv.rd('init.js'))
        pg = c.new_page()
        ev = pg.evaluate
        pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
        # las 23:30 del 25-12-2026 en Madrid
        pg.clock.install(time=datetime.datetime(2026, 12, 25, 22, 30, tzinfo=datetime.timezone.utc))
        pg.goto(app_url(path))
        pg.clock.run_for(1500)
        see = lambda st: ev("s=>{Object.defineProperty(document,'visibilityState',{value:s,configurable:true});document.dispatchEvent(new Event('visibilitychange'))}", st)

        def night(hours):
            """La app, en segundo plano durante unas horas."""
            see('hidden')
            pg.clock.run_for(500)
            pg.clock.fast_forward(int(hours * 36e5))
            see('visible')
            pg.clock.run_for(1500)

        ev("S.meals={};S.meals[dayKey(new Date())]={0:[{n:'Turrón',g:100,b:[500,50,10,30,2,0]}]};S.water={};S.water[dayKey(new Date())]=1500;S.tab=1;saveState();R()")
        pg.clock.run_for(400)
        eve = ev(APP)
        night(9)
        t = ev(APP)
        check('al volver a la app por la mañana, «Hoy» es el día nuevo, sin lo de ayer', 'Hoy' in eve[:12] and 'Turrón' in eve and 'Agua 1.5' in eve and ev("dayKey(new Date())") == '2026-12-26'
              and 'Hoy' in t[:12] and 'Turrón' not in t and 'Agua 0 ' in t, t[:300])
        ev("A.nutritionDay(-1)")
        pg.clock.run_for(400)
        t = ev(APP)
        night(24)
        t2 = ev(APP)
        check('quien miraba el día anterior sigue viendo esa misma fecha', '25 dic' in t[:20] and 'Turrón' in t and ev("dayKey(new Date())") == '2026-12-27' and '25 dic' in t2[:20] and 'Turrón' in t2, str([t[:60], t2[:60]]))
        # de día, hasta poco antes de medianoche, y a la vista mientras cambia
        night(14.4)
        ev("S.meals[dayKey(new Date())]={0:[{n:'Roscón',g:100,b:[400,50,8,15,2,0]}]}")
        ev("A.nutritionDay(1);A.nutritionDay(1)")
        pg.clock.run_for(300)
        before, day0 = ev(APP), ev("dayKey(new Date())")
        left = ev("(n=>+new Date(n.getFullYear(),n.getMonth(),n.getDate()+1)-+n)(new Date())")
        pg.clock.run_for(left + 2500)
        t = ev(APP)
        check('a medianoche, a la vista, cambia sola', 'Hoy' in before[:12] and 'Roscón' in before and day0 == '2026-12-27' and ev("dayKey(new Date())") == '2026-12-28' and 'Hoy' in t[:12] and 'Roscón' not in t,
              str([day0, before[:80], t[:80]]))
        ev("S.tab=0;R();A.startWorkout()")
        pg.clock.run_for(500)
        ev("window.__seen=0;new MutationObserver(l=>window.__seen+=l.filter(m=>m.type=='childList'&&m.target.id=='app').length).observe(document.getElementById('app'),{childList:true})")
        night(25)
        going = ev("!!W && window.__seen==0")
        ev("W=null;S.tab=1;R()")
        pg.clock.run_for(300)
        check('con un entreno en marcha no se toca nada, y al acabarlo se ve el día nuevo', going and 'Hoy' in ev(APP)[:12] and ev("dayKey(new Date())") == '2026-12-29', str([going, ev(APP)[:80]]))
        c.close()

        print('Un arranque lento')
        c = b.new_context(viewport={'width': 390, 'height': 844}, locale='es-ES', **context_opts(path))
        c.add_init_script(nv.rd('init.js'))
        c.add_init_script(SLOW % 8500)
        pg = c.new_page()
        pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
        pg.goto(app_url(path), wait_until='commit')
        started = wait(pg, 'window.__ffok', 20000)
        pg.wait_for_timeout(300)
        said = pg.evaluate('window.__late') or ['', True]
        check('a los 7 s dice que no ha terminado de arrancar; al arrancar, esa pantalla se quita sola', 'tiempo agotado' in said[0] and not said[1] and started
              and pg.evaluate("!document.getElementById('ffe') && !!document.querySelector('#app [data-a=openMenu]')"), str([said, started, pg.evaluate("!!document.getElementById('ffe')")]))
        c.close()
        check('sin errores de página', not errs, str(errs[:5]))
        b.close()
    print(f'\n{len(passes)} correctas, {len(fails)} fallan')
    if fails:
        print('FALLAN:', *fails, sep='\n  ')
        sys.exit(1)


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'dist', 'stratafit.html'))
