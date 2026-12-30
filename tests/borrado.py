"""Versión de pruebas (30-12-2026): borrar los datos, y que no vuelvan (pruebas/parches/22-borrado.json; la palabra, src/js/profile/perfil/borrar.js). Con dos
móviles y el Firebase de prueba de tests/fakefb.py. Vale para las tres formas de borrar: «Borrar todos los datos», retirar el consentimiento y «Eliminar cuenta».
- La palabra: «Borrar todo» no se enciende hasta que se escribe BORRAR, en mayúsculas (en inglés, DELETE); «Cancelar» no borra nada. Es la misma pregunta desde
  Ajustes, desde Privacidad y desde la pantalla que pide la aceptación. En la app publicada, la de siempre.
- Si la app intenta sincronizar en cualquier momento del borrado, no vuelve a subir nada. Tampoco si ya estaba sincronizando, o guardando la copia de seguridad en
  la nube, al empezar a borrar.
- Otro móvil que sincroniza a la vez que en este se retira el consentimiento: haya leído ya lo que sea, no deja nada en la nube, borra lo suyo y pide la
  aceptación. Tampoco se queda la copia de seguridad que estuviera guardando.
- Si la app se cierra cuando lo de la nube ya se ha borrado y lo del móvil no, al abrirla lo acaba de borrar.
- Sin conexión no se borra nada, se dice, y la app sigue sincronizando después.
- Con más documentos de los que caben en una escritura, se borran todos.

  python3 build.py && python3 build.py --pruebas && python3 tests/borrado.py [dist/pruebas/index.html] [dist/stratafit.html]
"""
import json
import os
import sys

from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from browser import launch  # noqa: E402
from contacto import Fake, Phones, enc, errs, wait  # noqa: E402

ROOT = os.path.dirname(HERE)
passes, fails = [], []
GATE = "window.__ffok&&!!document.getElementById('lgc1')"
LOGIN = "window.__ffok&&!!document.getElementById('lgw')"
APP = "window.__ffready&&!document.getElementById('lgw')"
TOAST = "document.getElementById('tt').innerText"
# lo que tiene la cuenta: un entreno, una comida, el peso, una medida, la foto y el sexo
DATA = """(d=>{S.logs=[{d,n:'Pierna',v:5000,s:18,m:60,q:7,id:'e1'}];S.meals[d]={0:[{n:'Pollo',g:100,b:[110,0,23,1.5,0,.1]}]};S.weightLog=[{d,w:78}];S.measures=[{d,v:{ci:84}}];
  S.biometrics={sex:'M',age:'34',h:'178',w:'78',act:2,goal:1};S.profile={img:'data:image/jpeg;base64,/9j/4AAQSkZJRg==',pc:Date.now()};saveState()})(new Date().toISOString().slice(0,10))"""
# cuánto de eso queda en el móvil
LOCAL = "[S.logs.length,Object.keys(S.meals||{}).length,(S.weightLog||[]).length,(S.measures||[]).length,S.profile&&S.profile.img?1:0,(S.biometrics||{}).sex?1:0]"
# la red de la página: con __armed, cada petición hace además que la app intente sincronizar; con __stop, la petición que se dice se para antes de salir o al
# volver, hasta __go
NET = """(()=>{const f=window.fetch;window.__tries=0;window.__stop=null;window.fetch=async function(u,o){
  const s=((o&&o.method)||'GET')+' '+String(u&&u.url||u)+' '+(o&&o.body||'');
  if(window.__armed&&window.__tries<40&&/firestore/.test(s)){for(const ms of [0,15,60])setTimeout(()=>{window.__tries++;window.syncNow&&syncNow()},ms)}
  const w=window.__stop;if(!w||w.used||!new RegExp(w.what).test(s))return f.apply(this,arguments);
  w.used=1;const free=new Promise(ok=>window.__go=ok);
  if(w.when=='before'){window.__held=1;await free;return f.apply(this,arguments)}
  const r=await f.apply(this,arguments);window.__held=1;await free;return r}})();"""


def check(name, cond, info=''):
    (passes if cond else fails).append(name)
    print(('  ok   ' if cond else '  FALLA'), name, ('' if cond else str(info)[:1200]))


def tree(fb, a):
    """Lo que hay en la nube de la cuenta, sin su perfil."""
    return sorted(k.split('/', 2)[2] for k in fb.docs if k.startswith('users/%s/' % a['uid']))


def open_phone(k, a, seed=True, **o):
    c, pg = k.phone(a, extra=NET, **o)
    if seed:
        pg.evaluate(DATA)
        pg.evaluate('syncNow()')
        wait(pg, "syncState().st=='ok'&&!!S.cloudBackup")
        pg.evaluate('syncNow()')
        wait(pg, "syncState().st=='ok'&&!pendingDocs()")
    return c, pg


def go(pg, how, ready, wait_ms=30000):
    """Borra (`how`) y espera a que la app se abra otra vez. Devuelve si lo ha hecho."""
    pg.evaluate("window.__same=1")
    pg.evaluate(how)
    return wait(pg, "!window.__same&&" + ready, wait_ms)


WAYS = [('Borrar todos los datos', 'void A.resetAllConfirmed()', APP), ('Retirar el consentimiento', 'void A.consentWithdraw()', GATE)]


def delete_ready(pg):
    pg.evaluate("A.closeSheet();A.openDeleteAccount()")
    pg.wait_for_timeout(300)
    pg.fill('#dlp', 'contraseña-1')


def word(k, prod):
    print('La palabra')
    fb = k.fb
    a = fb.account('Ada_1')
    ASK = "(b=>({title:document.querySelector('#dgt').innerText,text:document.querySelector('#dg p').innerText.replace(/\\s+/g,' '),off:b.disabled,label:b.innerText}))(document.querySelector('#dg [data-v=resetAllConfirmed]'))"
    for lang, w, wrong in (('es', 'BORRAR', ('borrar', 'Borrar', 'BORRA', 'BORRAR TODO')), ('en', 'DELETE', ('delete', 'BORRAR'))):
        c, pg = open_phone(k, a, lang=lang, w=320, h=568)
        had = pg.evaluate(LOCAL)
        k.profile(pg)
        pg.evaluate('A.openSettings()')
        pg.wait_for_timeout(500)
        pg.click('#sh .pf-erase [data-a=resetAllAsk]')
        pg.wait_for_timeout(300)
        d = pg.evaluate(ASK)
        # (el iPhone coloca la pantalla según cómo está la ventana al entrar en el campo)
        pg.evaluate("document.addEventListener('focus',e=>{if(e.target.id=='erw')window.__in=!!document.querySelector('.erase-short .erase-word')},true)")
        pg.click('#erw')
        at = pg.evaluate('[document.activeElement.id,window.__in]')
        check('al tocar el campo se entra en él, con la ventana ya encogida (%s)' % lang, at == ['erw', True], at)
        seen = []
        for t in wrong:
            pg.fill('#erw', t)
            seen.append(pg.evaluate(ASK)['off'])
        pg.fill('#erw', ' ' + w + ' ')
        ready = not pg.evaluate(ASK)['off']
        size = "(r=>[Math.round(r.top),Math.round(r.bottom),r.width<=innerWidth])(document.querySelector('.dialog-box').getBoundingClientRect())"
        short = pg.evaluate(size)
        check('«%s» no se enciende hasta escribir %s, en mayúsculas (%s)' % (d['label'], w, lang), d['off'] and all(seen) and ready and w in d['text'], [d, seen, ready])
        pg.click('#dg [data-v=doNothing]')
        pg.wait_for_timeout(300)
        pg.click('#sh .pf-erase [data-a=resetAllAsk]')
        pg.wait_for_timeout(300)
        box = pg.evaluate(size)
        # (lo que deja libre el teclado de un Galaxy S23, en el navegador y con la barra de contraseñas de Chrome encima: 329 px)
        check('la ventana cabe en la pantalla más pequeña y, al ir a escribir, encima del teclado, con sus dos botones (%s)' % lang, box[0] >= 0 and box[1] <= 568 and box[2] and short[1] <= 329 and short[2], [box, short])
        pg.click('#dg [data-v=doNothing]')
        pg.wait_for_timeout(300)
        check('«Cancelar» no borra nada, y al volver a abrirla hay que escribirla otra vez (%s)' % lang, pg.evaluate(LOCAL) == had and 'logs/' in ' '.join(tree(fb, a))
              and pg.evaluate("(document.querySelector('#sh .pf-erase [data-a=resetAllAsk]').click(),document.getElementById('erw').value==''&&document.querySelector('.erase-go').disabled)"), pg.evaluate(LOCAL))
        pg.click('#dg [data-v=doNothing]')
        c.close()
    c, pg = open_phone(k, a, seed=False)
    pg.evaluate("A.closeSheet();A.openLegal(0,{dataset:{v:'privacy'}})")
    wait(pg, "!!document.querySelector('#lgl [data-a=resetAllAsk]')")
    pg.evaluate("document.querySelector('#lgl [data-a=resetAllAsk]').click()")
    check('desde Privacidad, la misma pregunta', pg.evaluate(ASK)['off'])
    pg.fill('#erw', 'BORRAR')
    pg.evaluate("window.__same=1")
    pg.click('#dg [data-v=resetAllConfirmed]')
    ok = wait(pg, "!window.__same&&" + APP)
    check('escrita y confirmada, se borra todo, en la nube y en el móvil', ok and pg.evaluate(LOCAL) == [0] * 6 and not [x for x in tree(fb, a) if not x.startswith('data/')], [ok, tree(fb, a), pg.evaluate(LOCAL)])
    c.close()
    c, pg = k.phone(a, path=prod)
    pg.evaluate("A.openSettings();A.resetAllAsk()")
    pg.wait_for_timeout(200)
    d, order = pg.evaluate(ASK), pg.evaluate("[...document.querySelectorAll('#ajs .section-label')].map(e=>e.innerText)")
    check('la app publicada, igual: pregunta sin pedir ninguna palabra, y Datos sigue en su sitio', not d['off'] and not pg.evaluate("!!document.getElementById('erw')") and [x.lower() for x in order[2:5]] == ['entreno', 'datos', 'app'], [d, order])
    c.close()


def same_phone(k):
    fb = k.fb
    n = 0
    for name, how, ready in WAYS:
        print(name + ', en el mismo móvil')
        for case in ('every', 'sync', 'backup'):
            n += 1
            a = fb.account('Eva_%d' % n)
            c, pg = open_phone(k, a)
            full = tree(fb, a)
            if n == 1:
                check('(antes: registros, foto y copia de seguridad en la nube)', all(x in ' '.join(full) for x in ('data/core', 'data/index', 'logs/', 'meals/', 'private/avatar', 'backup/meta')), full)
            if case == 'every':
                pg.evaluate("S.weightLog.push({d:'2026-12-01',w:79});saveState();window.__armed=1")
            else:
                # lo que estaba subiendo al empezar a borrar, parado antes de salir hasta después
                pg.evaluate("window.__stop={what:%s,when:'before'}" % json.dumps('POST .*:commit' if case == 'sync' else 'POST .*backup/meta'))
                pg.evaluate("S.weightLog.push({d:'2026-12-01',w:79});saveState();void syncNow()" if case == 'sync' else "void A.cloudBackupSave()")
                wait(pg, 'window.__held')
                pg.evaluate("setTimeout(()=>window.__go(),900)")
            ok = go(pg, how, ready)
            pg.wait_for_timeout(2500)
            left = [x for x in tree(fb, a) if how != WAYS[0][1] or not x.startswith('data/')]
            core = fb.part('users/%s/data/core' % a['uid']) or {}
            prof = fb.data('users/' + a['uid']) or {}
            what = {'every': 'aunque la app intente sincronizar en cada momento del borrado, nada vuelve', 'sync': 'si ya estaba sincronizando, tampoco', 'backup': 'ni si estaba guardando la copia de seguridad'}[case]
            check(what, ok and left == [] and not core.get('wl') and not core.get('ms') and prof.get('sx') == '' and pg.evaluate(LOCAL) == [0] * 6,
                  [ok, left, {x: core.get(x) for x in ('wl', 'ms')}, prof.get('sx'), pg.evaluate(LOCAL), pg.evaluate('window.__tries')])
            c.close()
        a = fb.account('Ivo_%d' % n)
        c, pg = open_phone(k, a)
        # lo de la nube ya se ha borrado, pero la app se cierra antes de saberlo
        pg.evaluate("window.__stop={what:'POST .*:commit',when:'after'}")
        pg.evaluate(how)
        wait(pg, 'window.__held')
        gone = tree(fb, a) == []
        pg.reload()
        wait(pg, ready, 30000)
        if ready == APP:
            wait(pg, 'S.logs.length==0', 15000)
        pg.wait_for_timeout(1500)
        left = [x for x in tree(fb, a) if ready == GATE or not x.startswith('data/')]
        check('si la app se cierra con la nube ya borrada y el móvil no, al abrirla lo acaba de borrar', gone and pg.evaluate(ready) and pg.evaluate(LOCAL) == [0] * 6 and left == [], [gone, pg.evaluate(LOCAL), left])
        c.close()
        a = fb.account('Noa_%d' % n)
        c, pg = open_phone(k, a)
        full, had = tree(fb, a), pg.evaluate(LOCAL)
        fb.set_offline(c, True)
        pg.evaluate(how)
        ok = wait(pg, "/Sin conexión/.test(%s)" % TOAST)
        pg.wait_for_timeout(300)
        kept = tree(fb, a) == full and pg.evaluate(LOCAL) == had and pg.evaluate('account.cs.h.st') == 1
        fb.set_offline(c, False)
        pg.evaluate("S.weightLog.push({d:'2026-12-02',w:77});saveState()")
        pg.evaluate('syncNow()')
        wait(pg, "syncState().st=='ok'&&!pendingDocs()")
        check('sin conexión se dice, no se borra nada y la app sigue sincronizando después', ok and kept and len((fb.part('users/%s/data/core' % a['uid']) or {}).get('wl', [])) == 2, [ok, kept, pg.evaluate('syncState()')])
        c.close()


def many(k):
    print('Con muchos documentos')
    fb = k.fb
    a = fb.account('Lea_1')
    c, pg = open_phone(k, a)
    for y in range(1900, 2000):
        for m in range(1, 10):
            fb.put('users/%s/meals/%d-0%d' % (a['uid'], y, m), {'j': enc('{}'), 'm': enc(1), 'r': enc('x'), 'v': enc(1), 'd': enc('x')})
    n = len([x for x in fb.calls if x[1].endswith(':commit')])
    ok = go(pg, WAYS[1][1], GATE)
    commits = len([x for x in fb.calls if x[1].endswith(':commit')]) - n
    check('se borran todos, en tres veces', ok and tree(fb, a) == [] and commits == 3 and (fb.data('users/' + a['uid']) or {}).get('cs', {}).get('h', {}).get('st') == 0, [ok, len(tree(fb, a)), commits])
    c.close()


def other_phone(k):
    print('Retirar el consentimiento, con otro móvil sincronizando a la vez')
    fb = k.fb
    n = 0
    # dónde se para la sincronización del otro móvil hasta que en este se ha acabado de borrar
    for what, when, change, name in (('GET .*/users/[^/]+( |$)', 'after', 0, 'ya había leído el perfil, con el consentimiento dado'), ('GET .*/data/index', 'after', 0, 'ya había visto lo que hay en la nube'),
                                     ('POST .*:commit', 'before', 1, 'iba a subir un cambio'), ('POST .*backup/meta', 'before', 2, 'estaba guardando la copia de seguridad')):
        n += 1
        a = fb.account('Gil_%d' % n)
        c1, p1 = open_phone(k, a)
        c2, p2 = open_phone(k, a, seed=False)
        wait(p2, "syncState().st=='ok'&&S.logs.length==1&&!!S.cloudBackup")
        p2.wait_for_timeout(400)
        p2.evaluate("window.__stop={what:%s,when:%s}" % (json.dumps(what), json.dumps(when)))
        if change == 1:
            p2.evaluate("S.weightLog.push({d:'2026-12-03',w:76});saveState()")
        p2.evaluate("window.__same=1")
        # (el perfil se vuelve a leer en cada apertura y cada diez minutos: aquí, al abrirla)
        if n == 1:
            p2.context.add_init_script("if(!sessionStorage.__once){sessionStorage.__once=1;window.__stop={what:%s,when:%s}}" % (json.dumps(what), json.dumps(when)))
            p2.reload(wait_until='commit')
        else:
            p2.evaluate('void A.cloudBackupSave()' if change == 2 else 'void syncNow()')
        held = wait(p2, 'window.__held', 20000)
        ok = go(p1, WAYS[1][1], GATE)
        p2.evaluate('window.__go()')
        # si lo que tenía a medias no le decía nada de la retirada, se entera la próxima vez que sincroniza
        p2.wait_for_timeout(900)
        if p2.evaluate("!document.getElementById('lgw')"):
            p2.evaluate('void syncNow()')
        ok2 = wait(p2, GATE + "&&S.logs.length==0", 20000)
        p2.wait_for_timeout(700)
        prof = fb.data('users/' + a['uid']) or {}
        check('si %s: en la nube no queda nada, y él también borra lo suyo y pide la aceptación' % name, held and ok and ok2 and tree(fb, a) == [] and p2.evaluate(LOCAL) == [0] * 6 and prof.get('cs', {}).get('h', {}).get('st') == 0,
              [held, ok, ok2, tree(fb, a), p2.evaluate(LOCAL), prof.get('cs')])
        c1.close()
        c2.close()


def delete_account(k):
    print('Eliminar cuenta')
    fb = k.fb
    a = fb.account('Rut_1')
    c, pg = open_phone(k, a)
    delete_ready(pg)
    pg.evaluate("S.weightLog.push({d:'2026-12-01',w:79});saveState();window.__armed=1")
    ok = go(pg, 'void A.deleteAccountConfirmed()', LOGIN)
    pg.wait_for_timeout(1500)
    left = [x for x in fb.docs if a['uid'] in x]
    check('aunque la app intente sincronizar en cada momento, no queda nada ni en la nube ni en el móvil', ok and left == [] and pg.evaluate(LOCAL) == [0] * 6, [ok, left, pg.evaluate(LOCAL)])
    c.close()
    a = fb.account('Rut_2')
    c, pg = open_phone(k, a)
    full = tree(fb, a)
    delete_ready(pg)
    # se corta la red justo después de comprobar la contraseña
    pg.evaluate("window.__stop={what:'GET .*/users/',when:'before'}")
    pg.evaluate('void A.deleteAccountConfirmed()')
    wait(pg, 'window.__held')
    fb.set_offline(c, True)
    pg.evaluate('window.__go()')
    ok = wait(pg, "/no se han podido borrar/i.test(document.getElementById('dle').innerText)")
    kept = tree(fb, a) == full
    fb.set_offline(c, False)
    pg.evaluate("S.weightLog.push({d:'2026-12-02',w:77});saveState()")
    pg.evaluate('syncNow()')
    wait(pg, "syncState().st=='ok'&&!pendingDocs()")
    same = len((fb.part('users/%s/data/core' % a['uid']) or {}).get('wl', [])) == 2
    done = go(pg, 'void A.deleteAccountConfirmed()', LOGIN)
    check('si se corta, se dice, no se ha borrado nada y la app sigue sincronizando; y se puede repetir', ok and kept and same and done and not [x for x in fb.docs if a['uid'] in x], [ok, kept, same, done])
    c.close()


def main(path, prod):
    fb = Fake()
    with sync_playwright() as p:
        b = launch(p)
        k = Phones(b, fb, path)
        word(k, prod)
        same_phone(k)
        many(k)
        other_phone(k)
        delete_account(k)
        b.close()
    check('sin errores de página', not errs, errs[:5])
    print('\n%d correctas, %d fallos' % (len(passes), len(fails)))
    sys.exit(1 if fails else 0)


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'dist', 'pruebas', 'index.html'), sys.argv[2] if len(sys.argv) > 2 else os.path.join(ROOT, 'dist', 'stratafit.html'))
