"""Versión de pruebas (14-12-2026): el correo personal en las cuentas y la página «Cuenta», mejorada (src/js/account/correo,
README.md; lo que cambia en módulos de la app publicada, en pruebas/parches/02-correo.json). Con el Firebase de prueba de
tests/fakefb.py (sus enlaces, en `mails`, se «abren» con open_link).
- La app publicada, igual: se entra con usuario, el registro pide usuario y contraseña, «¿Has olvidado la contraseña?» dice
  que se pida al administrador, Cuenta es la de siempre y, con una cuenta de usuario, no sale ningún aviso.
- Crear una cuenta: correo, usuario y contraseña. El correo va a Firebase en minúsculas, el usuario como su nombre (displayName)
  y se manda el enlace para confirmarlo, en el idioma de la app. Lo que falta o no vale se dice y no se crea nada; un correo
  que ya tiene cuenta, también. El token de la sesión lleva el usuario como nombre (lo piden las reglas de Firestore: el
  Firebase de prueba también) y el perfil de Firestore no lleva el correo.
- Cuenta, con el correo sin confirmar: lo dice, «Reenviar» manda otro enlace (uno por minuto) y «Ya lo he abierto» lo da por
  confirmado cuando lo está.
- Entrar con el correo (en mayúsculas o no) trae el usuario de la cuenta; con el usuario, una cuenta que tiene correo no entra
  y se dice que se entre con el correo.
- Una cuenta de antes (de usuario): al abrir la app, el aviso de añadir el correo; «Ahora no» lo aparta dos semanas. Añadirlo
  pide la contraseña (una que no es no manda nada), deja el usuario en la cuenta y manda el enlace; mientras, se sigue entrando
  con el usuario. Al abrir el enlace, Firebase cambia el correo y cierra las sesiones: volver a entrar con la contraseña entra
  con el correo nuevo, y desde entonces se entra con él (y no con el usuario). En otro móvil que entraba con el usuario, la
  sesión caduca y «Vuelve a entrar» pide el correo; con él, entra en la misma cuenta. Cambiar la contraseña sigue funcionando.
- «¿Has olvidado la contraseña?»: el enlace al correo, la misma respuesta haya o no una cuenta con él, uno por minuto; con él,
  otra contraseña, y se entra con ella.
- Dos toques seguidos en «Reenviar» o en «¿Has olvidado la contraseña?» piden un solo correo. Una cuenta con correo se puede eliminar: con
  una contraseña que no es no se borra nada; con la buena, sus datos y la cuenta.
- Los textos legales: la app publicada, los de siempre (1.0); la versión de pruebas, con el correo (también en inglés): el Aviso
  legal, que lo lleva desde la 1.0.1 (hoy, la 1.0.5), y la Política de privacidad, también desde la 1.0.1 (hoy, la 1.0.6:
  tests/privacidad.py y tests/nombre.py), que acepta quien crea la cuenta en ella, con el consentimiento 1.0.2; y la app publicada no los pide
  otra vez a quien los aceptó allí.
- En inglés, todo traducido; y sin errores de página.

  python3 build.py && python3 build.py --pruebas && python3 tests/cuenta_correo.py [dist/pruebas/index.html] [dist/stratafit.html]
"""
import base64
import json
import os
import sys

from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from browser import launch, app_url, context_opts  # noqa: E402
from fakefb import FakeFirebase  # noqa: E402

INIT = '\n'.join(l for l in open(os.path.join(HERE, 'init.js'), encoding='utf-8').read().split('\n') if not l.startswith('//'))
TECH = '@stratafit-960ec.firebaseapp.com'
TOAST = "(t=>t?t.innerText.replace(/\\s+/g,' ').trim():'')(document.querySelector('#tt .toast'))"
DIALOG = "(d=>d?d.innerText.replace(/\\s+/g,' ').trim():'')(document.querySelector('#dg'))"
SHEET = "(s=>s?s.innerText.replace(/\\s+/g,' ').trim():'')(document.querySelector('#sh .sheet'))"
ACCT = "JSON.stringify({u:account.u,em:account.em||'',ev:account.ev||0,pe:account.pe||'',x:account.x||0})"
passes, fails = [], []


def claims(t):
    """Lo que lleva un token de sesión (su segunda parte)."""
    try:
        return json.loads(base64.urlsafe_b64decode(str(t).split('.')[1] + '==='))
    except Exception:
        return {}


def check(name, cond, info=''):
    (passes if cond else fails).append(name)
    print(('  ok   ' if cond else '  FALLA'), name, ('' if cond else str(info)[:700]))


def wait(pg, expr, timeout=20000):
    for _ in range(int(timeout / 100)):
        try:
            if pg.evaluate(expr):
                return True
        except Exception:
            pass
        pg.wait_for_timeout(100)
    return False


def main(path, prod):
    fb = FakeFirebase()
    errs = []
    with sync_playwright() as p:
        b = launch(p)

        def device(page_path, lang='es'):
            c = b.new_context(viewport={'width': 390, 'height': 844}, color_scheme='dark', locale='en-US' if lang == 'en' else 'es-ES', **context_opts(page_path))
            c.add_init_script('window.__sfNoSession=1;window.__sfNet=1;window.__i18nMiss=new Set();' + ("localStorage.setItem('fflang','en');" if lang == 'en' else ''))
            c.add_init_script(INIT)
            fb.install(c)
            pg = c.new_page()
            pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
            pg.goto(app_url(page_path))
            wait(pg, 'window.__ffok')
            return c, pg

        def ticks(pg):
            pg.evaluate("for (const id of ['lgc1','lgc2']) { const e=document.getElementById(id); if (e && !e.checked) e.click(); }")

        def signed_in(pg):
            """Tras «Entrar»: la pantalla de la aceptación, si sale, y la app abierta, sin el recorrido de la primera vez."""
            wait(pg, "!!document.querySelector('[data-a=consentAccept]') || !document.getElementById('lgw')", 15000)
            if pg.evaluate("!!document.querySelector('[data-a=consentAccept]')"):
                ticks(pg)
                pg.click('[data-a=consentAccept]')
            ok = wait(pg, "window.__ffok && !document.getElementById('lgw')", 20000)
            pg.wait_for_timeout(600)
            pg.evaluate("for (const id of ['tour','wlc']) { const e=document.getElementById(id); if (e) e.remove(); } S.tourSeen=1")
            return ok

        def login(pg, who, pw):
            pg.fill('#lgu', who)
            pg.fill('#lgp', pw)
            pg.click('[data-a=loginSubmit]')

        def open_account(pg):
            pg.evaluate("A.closeSheet();A.openSettings();A.openSettingsPage(0,{dataset:{v:'cuenta'}})")
            pg.wait_for_timeout(500)

        def legal(pg, kind):
            pg.evaluate("A.openLegal(0,{dataset:{v:'%s'}})" % kind)
            pg.wait_for_timeout(500)
            return pg.evaluate("document.getElementById('sh').innerText.replace(/\\s+/g,' ')")

        def mails(kind=None, to=None):
            return [m for m in fb.mails if (not kind or m['type'] == kind) and (not to or m['to'] == to)]

        def signed(pg, uid):
            """Envía un aviso y dice con qué usuario ha llegado a la nube ('' si no ha llegado)."""
            pg.evaluate("A.closeSheet();(A.openReport||A.openMyReports)();A.reportChooseKind(0,{dataset:{v:'s'}})")
            pg.wait_for_timeout(300)
            pg.fill('#rpx', 'Que el descanso se pueda alargar')
            pg.evaluate('A.reportSend()')
            wait(pg, "/^Enviado|Sin conexión|No se/.test(%s)" % TOAST, 8000)
            pg.evaluate('A.closeSheet()')
            sent = sorted(d for d in fb.docs if d.startswith('reports/%s-' % uid))
            return fb.data(sent[-1])['u'] if sent else ''

        print('La app publicada, igual')
        fb.users['leo' + TECH] = {'uid': 'u-leo', 'pw': 'clave-leo-1', 'claims': {}, 'valid_after': 0}
        c, pg = device(prod)
        ev = pg.evaluate
        html = open(prod, encoding='utf-8').read()
        check('no lleva el correo personal', 'ffPruebas' not in html and 'ffForgotOpen' not in html and 'VERIFY_AND_CHANGE_EMAIL' not in html)
        labels = ev("[...document.querySelectorAll('#lgw label')].map(l=>l.textContent.trim())")
        check('se entra con usuario; «¿Has olvidado la contraseña?» dice que se pida al administrador', labels == ['Usuario', 'Contraseña']
              and 'Pídele al administrador una temporal' in ev("document.getElementById('lgw').innerText") and not ev("!!document.querySelector('[data-a=ffForgotOpen]')"), str(labels))
        ev("A.loginMode(0,{dataset:{v:'up'}})")
        check('crear la cuenta pide usuario y contraseña, sin correo', ev("[...document.querySelectorAll('#lgw input')].map(i=>i.id).join()") == 'lgu,lgp,lgp2,lgc1,lgc2')
        ev("A.loginMode(0,{dataset:{v:'in'}})")
        login(pg, 'leo', 'clave-leo-1')
        check('una cuenta de usuario entra', signed_in(pg))
        pg.wait_for_timeout(6500)
        check('y no sale ningún aviso de añadir el correo', ev(DIALOG) == '', ev(DIALOG))
        open_account(pg)
        s = ev(SHEET)
        check('Cuenta es la de siempre', not ev("!!document.querySelector('#sh [data-a=ffMailForm]')") and 'Usuario leo Tipo de cuenta Usuario Sincronización' in s
              and 'seguridad' not in s.lower() and 'correo' not in s.lower(), s[:300])
        c.close()

        c, pg = device(prod)
        t, t2 = legal(pg, 'privacy'), legal(pg, 'terms')
        check('sus textos legales, los de siempre (1.0: el registro, con usuario y contraseña)', 'Para registrarte necesitas un nombre de usuario y una contraseña.' in t
              and '· Versión 1.0 ' in t + ' ' and 'Versión 1.0.1' not in t and 'Sin necesidad de facilitar tu nombre real, correo electrónico o teléfono.' in t
              and 'Si la cuenta tiene correo electrónico' not in t2, t[:300])
        c.close()

        print('Los textos legales de la versión de pruebas (el correo, desde la 1.0.1)')
        c, pg = device(path)
        t, t2 = legal(pg, 'privacy'), legal(pg, 'terms')
        check('la Política de privacidad dice que se pide el correo, para qué y dónde se guarda (en su versión 1.0.6, del 25-12)',
              'Para registrarte necesitas un correo electrónico, un nombre de usuario y una contraseña.' in t and 'Las cuentas creadas antes de que se pidiera el correo pueden añadirlo' in t
              and 'no se usa para enviarte comunicaciones comerciales' in t and 'no se guardan en la base de datos de tus registros' in t
              and 'enviarte los mensajes necesarios de tu cuenta' in t and 'gestión de la cuenta (también su correo electrónico)' in t
              and 'la contraseña que tú eliges, tu correo electrónico' in t and 'autenticación (también el envío de los correos de la cuenta)' in t
              and 'se conservan tu usuario, tu correo y tu contraseña' in t and 'El correo electrónico es un dato personal' in t
              and 'Correo, usuario y contraseña, sin tu nombre real ni teléfono.' in t and 'Versión 1.0.6' in t and '25 de diciembre de 2026' in t, t[:400])
        check('y el Aviso legal, que el correo sea propio y esté al día', 'Si la cuenta tiene correo electrónico, debe ser uno propio y al que el usuario tenga acceso' in t2 and 'Versión 1.0.5' in t2, t2[:300])
        c.close()

        print('Crear una cuenta con correo')
        c, pg = device(path)
        ev = pg.evaluate
        labels = ev("[...document.querySelectorAll('#lgw label')].map(l=>l.textContent.trim())")
        check('al entrar: «Correo o usuario» y «¿Has olvidado la contraseña?»', labels == ['Correo o usuario', 'Contraseña'] and ev("!!document.querySelector('#lgw [data-a=ffForgotOpen]')")
              and 'Pídele al administrador' not in ev("document.getElementById('lgw').innerText"), str(labels))
        pg.click('[data-a=loginMode][data-v=up]')
        pg.wait_for_timeout(200)
        check('crear la cuenta pide correo, usuario y contraseña, y avisa de que esa cuenta solo entra en la versión de pruebas',
              ev("[...document.querySelectorAll('#lgw input')].map(i=>i.id).join()") == 'lgm,lgu,lgp,lgp2,lgc1,lgc2'
              and ev("[...document.querySelectorAll('#lgw label')].map(l=>l.textContent.trim()).slice(0,2)") == ['Correo', 'Usuario']
              and 'Por ahora, una cuenta con correo solo entra en la versión de pruebas' in ev("document.getElementById('lgw').innerText"))
        pg.fill('#lgu', 'Ana_1')
        pg.fill('#lgp', 'contraseña-1')
        pg.fill('#lgp2', 'contraseña-1')
        ticks(pg)
        tried = []
        for m, want in (('', 'Escribe tu correo.'), ('ana@', 'Ese correo no es válido.'), ('ana' + TECH, 'Escribe tu correo personal.')):
            pg.fill('#lgm', m)
            pg.click('[data-a=loginSubmit]')
            pg.wait_for_timeout(150)
            tried.append(ev("document.getElementById('lge').textContent") == want)
        check('un correo que falta o no vale se dice, y no se crea nada', all(tried) and not fb.users.get('ana@'), str(tried))
        fb.users['ya@example.com'] = {'uid': 'u-ya', 'pw': 'otra-clave-1', 'claims': {}, 'valid_after': 0}
        pg.fill('#lgm', 'ya@example.com')
        pg.click('[data-a=loginSubmit]')
        wait(pg, "document.getElementById('lge').textContent.length>5 && !/Creando/.test(document.getElementById('lge').textContent)", 8000)
        check('un correo que ya tiene cuenta, también', ev("document.getElementById('lge').textContent") == 'Ya hay una cuenta con ese correo. Entra con él o recupera la contraseña.',
              ev("document.getElementById('lge').textContent"))
        pg.fill('#lgm', 'Ana@Example.com')
        pg.click('[data-a=loginSubmit]')
        ok = signed_in(pg)
        u = fb.user_by_email('ana@example.com') or {}
        m = mails('VERIFY_EMAIL', 'ana@example.com')
        check('con correo, usuario y contraseña se crea: el correo en minúsculas, el usuario como su nombre y el enlace para confirmarlo, en español',
              ok and u.get('name') == 'Ana_1' and u.get('pw') == 'contraseña-1' and not u.get('verified') and len(m) == 1 and m[0]['locale'] == 'es', str([ok, u, m]))
        check('la sesión: el usuario y el correo, sin confirmar', ev(ACCT) == json.dumps({'u': 'Ana_1', 'em': 'ana@example.com', 'ev': 0, 'pe': '', 'x': 0}, separators=(',', ':')), ev(ACCT))
        check('acepta las condiciones de la versión de pruebas (1.0.5) y su consentimiento (1.0.2)', ev("account.cs.t.v+'|'+account.cs.h.v") == '1.0.5|1.0.2', ev("JSON.stringify(account.cs)"))
        tok = claims(ev('account.it'))
        check('y su token ya lleva el usuario como nombre de la cuenta (las reglas de Firestore lo piden)', tok.get('name') == 'Ana_1' and tok.get('email') == 'ana@example.com', str(tok))
        pg.wait_for_timeout(500)
        prof = fb.data('users/' + u.get('uid', '')) or {}
        check('el perfil de Firestore no lleva el correo, y su usuario va con una @: quien administra no lo confunde con la cuenta de usuario del mismo nombre', prof.get('u') == '@Ana_1' and 'ana@example.com' not in json.dumps(prof), str(prof))
        by = signed(pg, u['uid'])
        check('sus avisos van firmados igual, y en la app su usuario se sigue viendo sin la @', by == '@Ana_1' and ev('account.u') == 'Ana_1' and '@Ana_1' not in ev('document.body.innerText'), by)
        open_account(pg)
        s = ev(SHEET)
        check('Cuenta: «Tu cuenta» con el correo sin confirmar, cómo confirmarlo, Sincronización, Seguridad y Eliminar cuenta («Cerrar sesión», al final de Perfil)',
              'Usuario Ana_1 Correo ana@example.com (sin confirmar) Tipo de cuenta Usuario Confirma tu correo' in s and 'Sincronizar ahora' in s and 'Cambiar contraseña' in s
              and 'Cambiar el correo' in s and 'Cerrar sesión' not in s and 'Eliminar cuenta' in s, s)
        # (dos toques seguidos mandan uno: con el del registro, dos en total)
        ev("(b=>{b.click();b.click()})(document.querySelector('#sh [data-a=ffMailResend]'))")
        wait(pg, TOAST + "=='Enlace enviado a ana@example.com'", 8000)
        t1 = ev(TOAST)
        ev("document.querySelector('#sh [data-a=ffMailResend]').click()")
        pg.wait_for_timeout(300)
        check('«Reenviar» manda otro enlace, uno por minuto', t1 == 'Enlace enviado a ana@example.com' and ev(TOAST) == 'Espera un minuto antes de pedir otro enlace' and len(mails('VERIFY_EMAIL', 'ana@example.com')) == 2, str([t1, ev(TOAST)]))
        ev("document.querySelector('#sh [data-a=ffMailCheck]').click()")
        pg.wait_for_timeout(600)
        t1 = ev(TOAST)
        fb.open_link(mails('VERIFY_EMAIL', 'ana@example.com')[-1]['code'])
        ev("document.querySelector('#sh [data-a=ffMailCheck]').click()")
        pg.wait_for_timeout(600)
        check('«Ya lo he abierto»: sin abrir, lo dice; abierto, correo confirmado', t1 == 'Aún no está confirmado: abre el enlace del correo' and ev(TOAST) == 'Correo confirmado'
              and json.loads(ev(ACCT))['ev'] == 1 and 'Correo ana@example.com Tipo' in ev(SHEET) and not ev("!!document.querySelector('#sh [data-a=ffMailCheck]')"), str([t1, ev(TOAST)]))
        ev("A.signOutConfirmed()")
        pg.wait_for_timeout(1500)
        wait(pg, 'window.__ffok && !!document.getElementById(\'lgw\')')
        login(pg, 'ANA@example.com', 'contraseña-1')
        ok = signed_in(pg)
        check('se entra con el correo (en mayúsculas o no) y trae el usuario de la cuenta', ok and json.loads(ev(ACCT))['u'] == 'Ana_1' and json.loads(ev(ACCT))['em'] == 'ana@example.com', ev(ACCT))
        c.close()
        c, pg = device(path)
        ev = pg.evaluate
        login(pg, 'Ana_1', 'contraseña-1')
        wait(pg, "/incorrectos/.test(document.getElementById('lge').textContent)", 8000)
        check('con el usuario, una cuenta que tiene correo no entra, y se dice que se entre con el correo',
              ev("document.getElementById('lge').textContent") == 'Usuario o contraseña incorrectos. Si tu cuenta tiene correo, entra con tu correo.', ev("document.getElementById('lge').textContent"))
        c.close()

        print('Una cuenta de antes (de usuario)')
        fb.users['pepe' + TECH] = {'uid': 'u-pepe', 'pw': 'clave-pepe-1', 'claims': {}, 'valid_after': 0}
        c, pg = device(path)
        ev = pg.evaluate
        login(pg, 'pepe', 'clave-pepe-1')
        check('entra con su usuario', signed_in(pg) and ev(ACCT) == json.dumps({'u': 'pepe', 'em': '', 'ev': 0, 'pe': '', 'x': 0}, separators=(',', ':')), ev(ACCT))
        shown = wait(pg, "!!document.querySelector('#dg [data-v=ffMailNow]')", 15000)
        check('al abrir la app, el aviso de añadir el correo, que no obliga', shown and ev(DIALOG) == 'Añade tu correo Con tu correo entrarás con él y podrás recuperar la contraseña tú mismo, '
              'sin pedírsela al administrador. No es obligatorio: puedes seguir entrando con tu usuario. Ahora no Añadir correo', ev(DIALOG))
        ev("document.querySelector('#dg [data-v=ffMailLater]').click()")
        pg.wait_for_timeout(300)
        later = ev("account.ea") or 0
        pg.reload()
        wait(pg, 'window.__ffok')
        pg.wait_for_timeout(7000)
        check('«Ahora no» lo aparta dos semanas (al volver a abrir la app no sale)', later > 0 and ev(DIALOG) == '', ev(DIALOG))
        ev("localStorage.setItem('ffacct',JSON.stringify(Object.assign(JSON.parse(localStorage.getItem('ffacct')),{ea:Date.now()-15*864e5})))")
        pg.reload()
        wait(pg, 'window.__ffok')
        check('pasadas, vuelve', wait(pg, "!!document.querySelector('#dg [data-v=ffMailNow]')", 15000))
        ev("document.querySelector('#dg [data-v=ffMailNow]').click()")
        pg.wait_for_timeout(600)
        check('«Añadir correo» abre Cuenta con el formulario: correo y contraseña, y el aviso de que la app publicada entra solo con usuario',
              ev("!!document.querySelector('#sh #ffam') && !!document.querySelector('#sh #ffap')") and 'Añadir tu correo' in ev(SHEET) and 'Correo Sin añadir' in ev(SHEET)
              and 'La app publicada todavía entra solo con el usuario' in ev(SHEET), ev(SHEET)[:400])
        pg.fill('#ffam', 'Pepe@Example.com')
        pg.fill('#ffap', 'no-es-la-clave')
        ev("document.querySelector('#sh [data-a=ffMailSend]').click()")
        wait(pg, "/no es correcta/.test(document.getElementById('ffae').textContent)", 8000)
        check('con una contraseña que no es, no se manda nada', ev("document.getElementById('ffae').textContent") == 'La contraseña no es correcta.' and not mails('VERIFY_AND_CHANGE_EMAIL'), ev("document.getElementById('ffae').textContent"))
        pg.fill('#ffap', 'clave-pepe-1')
        ev("document.querySelector('#sh [data-a=ffMailSend]').click()")
        wait(pg, "!!account.pe", 8000)
        pg.wait_for_timeout(300)
        m = mails('VERIFY_AND_CHANGE_EMAIL', 'pepe@example.com')
        check('con la buena: el usuario queda en la cuenta y se manda el enlace al correo nuevo', len(m) == 1 and fb.users['pepe' + TECH].get('name') == 'pepe'
              and json.loads(ev(ACCT))['pe'] == 'pepe@example.com' and ev(TOAST) == 'Enlace enviado a pepe@example.com', str([m, ev(ACCT)]))
        s = ev(SHEET)
        check('Cuenta lo dice: por confirmar, con «Reenviar», «Ya lo he abierto» y «Usar otro correo»', 'Correo Por confirmar' in s and 'Te hemos enviado un enlace a pepe@example.com.' in s
              and ev("[...document.querySelectorAll('#sh .card button')].map(b=>b.dataset.a).filter(a=>/^ffMail/.test(a))") == ['ffMailResend', 'ffMailCheck', 'ffMailForm'], s[:300])
        c2, p2 = device(path)
        login(p2, 'pepe', 'clave-pepe-1')
        check('mientras, se sigue entrando con el usuario', signed_in(p2))
        fb.open_link(m[0]['code'])
        ev("document.querySelector('#sh [data-a=ffMailCheck]').click()")
        pg.wait_for_timeout(1200)
        check('al abrir el enlace, Firebase cambia el correo y cierra las sesiones: la app pide volver a entrar', fb.has_email('pepe@example.com') and not fb.has_email('pepe' + TECH)
              and json.loads(ev(ACCT))['x'] == 1, ev(ACCT))
        ev("A.closeSheet();A.reloginShow()")
        pg.wait_for_timeout(300)
        pg.fill('#lrp', 'clave-pepe-1')
        ev("A.reloginSubmit()")
        wait(pg, "!account.x", 8000)
        pg.wait_for_timeout(300)
        check('volver a entrar con la contraseña entra con el correo nuevo, que deja de estar pendiente', ev(ACCT) == json.dumps({'u': 'pepe', 'em': 'pepe@example.com', 'ev': 1, 'pe': '', 'x': 0}, separators=(',', ':')), ev(ACCT))
        print('  (otro móvil, que entraba con el usuario)')
        e2 = p2.evaluate
        e2("A.closeSheet();A.openSettings();A.openSettingsPage(0,{dataset:{v:'cuenta'}})")
        e2("A.accountSyncNow()")
        expired = wait(p2, "account.x==1", 15000)
        e2("A.closeSheet();A.reloginShow()")
        p2.wait_for_timeout(300)
        hidden = e2("document.getElementById('lrmw').hidden")
        p2.fill('#lrp', 'clave-pepe-1')
        e2("A.reloginSubmit()")
        wait(p2, "!document.getElementById('lrmw').hidden", 8000)
        msg = e2("document.getElementById('lre').textContent")
        check('su sesión caduca y, con el usuario, ya no entra: pide el correo', expired and hidden and not e2("document.getElementById('lrmw').hidden")
              and msg == 'No se ha podido entrar: revisa la contraseña. Si le añadiste tu correo a la cuenta en otro móvil, escríbelo arriba.', str([expired, hidden, msg]))
        p2.fill('#lrm', 'Pepe@Example.com')
        e2("A.reloginSubmit()")
        wait(p2, "!account.x", 8000)
        p2.wait_for_timeout(300)
        check('con el correo vuelve a entrar en la misma cuenta, sin perder lo del móvil', e2(ACCT) == json.dumps({'u': 'pepe', 'em': 'pepe@example.com', 'ev': 1, 'pe': '', 'x': 0}, separators=(',', ':'))
              and e2("!document.querySelector('#sh #lrp')"), e2(ACCT))
        by = signed(p2, fb.user_by_email('pepe@example.com')['uid'])
        check('sigue con el usuario de siempre, sin la @: su perfil es de cuando entraba con él', by == 'pepe' and (fb.data('users/' + fb.user_by_email('pepe@example.com')['uid']) or {}).get('u') == 'pepe', by)
        c2.close()
        open_account(pg)
        ev("A.openSettingsPage(0,{dataset:{v:'clave'}})")
        pg.wait_for_timeout(300)
        pg.fill('#acp0', 'clave-pepe-1')
        pg.fill('#acp1', 'clave-pepe-2')
        pg.fill('#acp2', 'clave-pepe-2')
        ev("A.accountChangePassword()")
        wait(pg, "/Contraseña cambiada/.test(document.querySelector('#tt').innerText)", 8000)
        check('cambiar la contraseña sigue funcionando (la actual se comprueba con el correo)', fb.users['pepe@example.com']['pw'] == 'clave-pepe-2', ev(TOAST))
        c.close()
        c, pg = device(path)
        ev = pg.evaluate
        login(pg, 'pepe', 'clave-pepe-2')
        wait(pg, "/incorrectos/.test(document.getElementById('lge').textContent)", 8000)
        bad = ev("document.getElementById('lge').textContent")
        login(pg, 'pepe@example.com', 'clave-pepe-2')
        check('desde entonces se entra con el correo, y no con el usuario', 'Si tu cuenta tiene correo, entra con tu correo.' in bad and signed_in(pg) and json.loads(ev(ACCT))['u'] == 'pepe', str([bad, ev(ACCT)]))
        pg.wait_for_timeout(6500)
        check('y ya no sale el aviso', ev(DIALOG) == '', ev(DIALOG))
        c.close()

        print('Recuperar la contraseña')
        c, pg = device(path)
        ev = pg.evaluate
        pg.fill('#lgu', 'pepe@example.com')
        ev("document.querySelector('[data-a=ffForgotOpen]').click()")
        pg.wait_for_timeout(300)
        check('«¿Has olvidado la contraseña?» abre la hoja con el correo escrito', ev("document.getElementById('ffrm').value") == 'pepe@example.com' and 'Recuperar la contraseña' in ev(SHEET))
        n0 = len(mails('PASSWORD_RESET'))
        ev("A.ffForgotSend();A.ffForgotSend()")
        wait(pg, "/Mira tu correo/.test(document.querySelector('#sh').innerText)", 8000)
        s1 = ev(SHEET)
        ev("A.ffForgotOpen()")
        pg.wait_for_timeout(200)
        pg.fill('#ffrm', 'nadie@example.com')
        ev("A.ffForgotSend()")
        pg.wait_for_timeout(300)
        check('manda el enlace (en español) y responde lo mismo haya o no cuenta; uno por minuto',
              s1.startswith('Mira tu correo Si hay una cuenta con pepe@example.com, te llegará un enlace') and len(mails('PASSWORD_RESET')) == n0 + 1
              and mails('PASSWORD_RESET')[-1]['to'] == 'pepe@example.com' and mails('PASSWORD_RESET')[-1]['locale'] == 'es'
              and ev("document.getElementById('ffre').textContent") == 'Espera un minuto antes de pedir otro enlace.', s1)
        fb.open_link(mails('PASSWORD_RESET')[-1]['code'], 'clave-nueva-3')
        ev("A.closeSheet()")
        login(pg, 'pepe@example.com', 'clave-nueva-3')
        check('con el enlace, otra contraseña, y se entra con ella', signed_in(pg))
        check('sin errores de página', not errs, str(errs[:5]))
        c.close()

        print('Eliminar una cuenta con correo')
        errs[:] = []
        fb.users['iris@example.com'] = {'uid': 'uiris', 'pw': 'clave-iris-1', 'claims': {}, 'valid_after': 0, 'name': 'Iris', 'verified': True}
        c, pg = device(path)
        ev = pg.evaluate
        login(pg, 'iris@example.com', 'clave-iris-1')
        ok = signed_in(pg)
        wait(pg, "/al día/.test(syncLine())", 15000)
        had = [d for d in fb.docs if 'uiris' in d]
        ev("A.closeSheet();A.openSettings();A.openSettingsPage(0,{dataset:{v:'cuenta'}});A.openDeleteAccount()")
        pg.wait_for_timeout(400)
        pg.fill('#dlp', 'no-es-la-clave')
        ev("A.deleteAccountConfirmed()")
        bad = wait(pg, "/La contraseña no es correcta/.test(document.querySelector('#sh').innerText)", 8000)
        check('con una contraseña que no es, no se borra nada', ok and had and bad and fb.has_email('iris@example.com') and [d for d in fb.docs if 'uiris' in d] == had, str([ok, bad, had]))
        pg.fill('#dlp', 'clave-iris-1')
        ev("A.deleteAccountConfirmed()")
        out = wait(pg, "window.__ffok && !!document.getElementById('lgw')", 15000)
        check('con la buena (se comprueba con el correo), se borran sus datos y la cuenta, y la app vuelve al inicio de sesión', out and not fb.has_email('iris@example.com')
              and not [d for d in fb.docs if 'uiris' in d], str([out, fb.has_email('iris@example.com'), [d for d in fb.docs if 'uiris' in d]]))
        check('sin errores de página al eliminarla', not errs, str(errs[:5]))
        c.close()

        print('En inglés')
        errs2 = []
        errs[:] = []
        fb.users['eva' + TECH] = {'uid': 'u-eva', 'pw': 'clave-eva-1', 'claims': {}, 'valid_after': 0}
        c, pg = device(path, 'en')
        ev = pg.evaluate
        login_en = ev("[...document.querySelectorAll('#lgw label')].map(l=>l.textContent.trim())+'|'+document.querySelector('[data-a=ffForgotOpen]').textContent")
        login(pg, 'eva', 'clave-eva-1')
        signed_in(pg)
        notice = ev(DIALOG) if wait(pg, "!!document.querySelector('#dg [data-v=ffMailNow]')", 15000) else ''
        ev("document.querySelector('#dg [data-v=ffMailNow]') && document.querySelector('#dg [data-v=ffMailNow]').click()")
        pg.wait_for_timeout(600)
        page = ev(SHEET)
        # (lo que pasa por el diccionario sin ser una frase, como data-v="cuenta" de la lista de Ajustes, sale también en la publicada)
        miss = ev("[...(window.__i18nMiss||[])].filter(x=>!/[=#]/.test(x)&&/correo|Correo|contraseña|enlace|Cuenta|cuenta|Seguridad|Reenviar|abierto/.test(x))")
        check('el inicio de sesión, el aviso y Cuenta, traducidos', login_en == 'Email or username,Password|Forgot your password?' and notice.startswith('Add your email With your email')
              and 'your account' in page.lower() and 'Add your email' in page and 'security' in page.lower() and 'Your password' in page and not miss, str([login_en, notice, page[:300], miss]))
        t = legal(pg, 'privacy')
        check('y los textos legales en inglés, con el correo', 'To sign up, you need an email address, a username, and a password.' in t
              and 'Email, username, and password, without your real name or phone number.' in t and 'Version 1.0.6' in t, t[:400])
        check('sin errores de página en inglés', not errs and not errs2, str(errs[:5]))
        c.close()
        c, pg = device(prod)
        login(pg, 'eva', 'clave-eva-1')
        wait(pg, "!!document.querySelector('[data-a=consentAccept]') || (window.__ffok && !document.getElementById('lgw'))", 15000)
        pg.wait_for_timeout(800)
        check('la app publicada da por buenos las condiciones 1.0.5 y el consentimiento 1.0.2 aceptados en la versión de pruebas: no los pide otra vez',
              not pg.evaluate("!!document.querySelector('[data-a=consentAccept]')") and not pg.evaluate("!!document.getElementById('lgw')"))
        c.close()
        b.close()
    print(f'\n{len(passes)} correctas, {len(fails)} fallan')
    if fails:
        print('FALLAN:', *fails, sep='\n  ')
        sys.exit(1)


if __name__ == '__main__':
    ROOT = os.path.dirname(HERE)
    main(sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'dist', 'pruebas', 'index.html'), sys.argv[2] if len(sys.argv) > 2 else os.path.join(ROOT, 'dist', 'stratafit.html'))
