"""Versión de pruebas (25-12-2026): Contacto, en Perfil (src/js/system/contacto, README.md; lo que cambia en otros módulos, en
pruebas/parches/20-contacto.json): el chat con la administración de la app y su correo. Con dos móviles, el de un usuario y el de la
administración, y el Firebase de prueba de tests/fakefb.py, que aplica al chat lo que dicen las reglas (chats, en firestore.rules).
- La app publicada, igual: ni Contacto en Perfil ni Mensajes en Administración, y no pide nada del chat ni toca lo que la versión de pruebas
  dejó sin enviar.
- Perfil: Contacto va debajo de Información y, detrás de él, Compartir App (tests/compartir.py) y «Cerrar sesión». El correo es un enlace que abre la app de correo con la dirección y el asunto; el botón de
  al lado copia la dirección y, si el móvil no deja, la enseña.
- «Chat» abre una página, no la conversación. Sin ninguna, el botón blanco «Iniciar Chat»; con una, su fila: lo último que se dijo, cuándo y si está sin leer
  o sin enviar. Se pinta ya con lo que se sabe, se pone al día sola y, sin conexión, lo dice y deja escribir. En las dos, el avatar del soporte técnico, en un círculo.
- El chat, sin conversación: el saludo, sin botón de borrar y con «Enviar» apagado. Al escribir se enciende y el campo crece, hasta seis líneas. Al
  enviar, el mensaje sale a la derecha y llega a la nube con la forma que piden las reglas; el campo se vacía y sigue con el foco. Lo que se
  escribe sale tal cual: sus líneas, sin interpretar etiquetas y, en inglés, sin traducir aunque coincida con una frase de la app.
- La administración: el aviso en Perfil, cuántos hay por leer en Administración y la lista (el usuario, lo último y si está por leer o por
  contestar). Al abrir la conversación queda leída, y el usuario ve «Visto». Lo que contesta le llega al usuario sin tocar nada.
- Con el chat cerrado: tras sincronizar, el aviso breve, la fila de Perfil y el globo del icono; al abrirlo se quitan. Se mira cada diez minutos como
  mucho. Con el chat abierto, cada seis segundos, sin bajar los mensajes si no ha cambiado nada; al cerrarlo se deja de preguntar.
- Sin conexión: el mensaje espera, lo dice, sigue ahí al volver a abrir la app y se envía solo tras la siguiente sincronización. Si la respuesta se pierde
  por el camino, no llega dos veces. Con otra cuenta en el mismo móvil no se envía ni se queda guardado.
- Si las dos partes escriben a la vez, quedan los dos mensajes. Con 200, al llegar otro se van los más antiguos.
- Borrar la conversación la borra para las dos partes, y cada una vuelve a su página. «Eliminar cuenta» lo dice y también la borra.
- Con el teclado abierto (una pantalla visible más corta, corrida o no), la página y la barra donde se escribe caben en lo que se ve, y al cerrarlo vuelven a
  su sitio. Tocar la conversación lo cierra. Aunque sea corta, se puede desplazar: el dedo no mueve la pantalla. En el iPhone sube y baja sin esperar a que avise.
- Una conversación larga: se abre ya pintada, con los 40 últimos mensajes y los anteriores con un botón. Leyendo lo de antes, un mensaje nuevo no mueve la página: lo
  dice un aviso. Al enviar se ve moverse, salvo con las animaciones reducidas, y solo se pinta lo nuevo. Los enlaces de la administración se pueden tocar.
- Los textos legales: el Aviso legal 1.0.5 y la Política de privacidad 1.0.8, en los dos idiomas, dicen el correo y qué se guarda del chat; quien
  aceptó las condiciones de antes no tiene que aceptarlas otra vez.
- En inglés, todo traducido. En 320 px, nada se sale. Sin errores de página ni choques con la CSP.

Con el emulador de Firebase (en la CI, con firestore.rules de verdad) se pasa lo principal: escribir, contestar, leer, escribir a la vez, llenar la
conversación y borrarla.

  python3 build.py && python3 build.py --pruebas && python3 tests/contacto.py [dist/pruebas/index.html] [dist/stratafit.html]
  python3 build.py --emulador --pruebas && SF_CLOUD=emulador python3 tests/contacto.py   (dentro de firebase emulators:exec)
"""
import json
import os
import re
import sys
import time
import urllib.request

from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from browser import launch, app_url, context_opts  # noqa: E402
from fakefb import DOMAIN, FakeFirebase  # noqa: E402

ROOT = os.path.dirname(HERE)
EMU = os.environ.get('SF_CLOUD') == 'emulador'
INIT = '\n'.join(l for l in open(os.path.join(HERE, 'init.js'), encoding='utf-8').read().split('\n') if not l.startswith('//'))
MAIL = 'stratafit.support@gmail.com'
KEY = 'ffchat'
# lo aceptado con los textos de antes del chat (24-12-2026)
CONSENT = {'t': {'v': '1.0.4', 'at': 1}, 'h': {'v': '1.0.2', 'at': 1, 'st': 1}}
passes, fails, errs = [], [], []

TOAST = "(t=>t?t.innerText.replace(/\\s+/g,' ').trim():'')(document.querySelector('#tt .toast'))"
# la conversación tal como se ve: lo escrito ([mío, texto]), las líneas pequeñas, lo que se puede tocar y dónde está cada cosa
TALK = """(()=>{const l=document.getElementById('talk');if(!l)return null;const p=l.closest('.sheet'),b=document.querySelector('.talk-pill'),f=document.getElementById('tkt'),r=e=>{const q=e.getBoundingClientRect();return [Math.round(q.top),Math.round(q.bottom)]};
  const m=[...l.querySelectorAll('.talk-msg')],last=m[m.length-1];
  return {title:p.querySelector('h1').innerText,m:m.filter(e=>e.querySelector('time')).map(e=>[e.classList.contains('own'),e.querySelector('.talk-text').innerText]),
    who:m.filter(e=>e.querySelector('time')).map(e=>e.querySelector('.visually-hidden').textContent),hello:m.some(e=>!e.querySelector('time')),
    small:[...l.querySelectorAll('.talk-note,.talk-status')].map(e=>e.innerText.replace(/\\s+/g,' ').trim()),days:[...l.querySelectorAll('.talk-day')].map(e=>e.innerText),
    clocks:l.querySelectorAll('time svg').length,drop:!document.querySelector('.talk-drop').hidden,send:!document.querySelector('.talk-send').disabled,text:f.value,focus:document.activeElement==f,
    page:r(p),head:r(p.querySelector('.cr-top'))[0],bar:r(b),field:Math.round(f.offsetHeight),last:last?r(last):null,end:Math.round(p.scrollHeight-p.scrollTop-p.clientHeight),y:Math.round(p.scrollTop),wide:p.scrollWidth-p.clientWidth}})()"""
# la página de antes de entrar: el botón para empezar uno, el chat que hay ([con quién, lo último, su etiqueta]), lo que dice y si se puede reintentar
ENTRY = """(()=>{const e=document.getElementById('chat');if(!e)return null;const p=e.closest('.sheet'),t=s=>(x=>x?x.innerText.replace(/\\s+/g,' ').trim():'')(e.querySelector(s));
  return {title:p.querySelector('h1').innerText,go:t('.chat-go'),row:e.querySelector('.talk-row')?[t('b'),t('.talk-last'),t('.status-pill')]:null,says:t('.chat-start>p')||t('.talk-note'),
    retry:!!e.querySelector('.chat-retry'),wide:p.scrollWidth-p.clientWidth}})()"""
# el avatar del soporte: si ha llegado, sus píxeles, su caja, el radio (la mitad de la caja: un círculo) y si lleva algo alrededor
FACE = """(()=>{const e=document.querySelector('#chat .chat-pic');if(!e||e.tagName!='IMG')return null;const r=e.getBoundingClientRect(),c=getComputedStyle(e);
  return [e.complete&&e.naturalWidth,e.naturalHeight,r.width,r.height,c.borderRadius,c.objectFit,c.borderStyle,c.backgroundColor,c.boxShadow]})()"""
ROUND = ['50%', 'cover', 'none', 'rgba(0, 0, 0, 0)', 'none']
# la fila del chat en Perfil: su línea y si va resaltada
ROW = "(s=>s?[s.innerText,s.classList.contains('pf-news')]:null)(document.querySelector('[data-a=openChat] small'))"
# una pantalla visible que se puede acortar y correr, como hace el teclado del móvil
VIEW = """(()=>{const v=new EventTarget();const o={h:0,top:0};window.__view=(h,top)=>{o.h=h;o.top=top;v.dispatchEvent(new Event('resize'))};
  Object.defineProperties(v,{height:{get:()=>o.h||innerHeight},width:{get:()=>innerWidth},offsetTop:{get:()=>o.top},offsetLeft:{get:()=>0},pageTop:{get:()=>o.top+scrollY},pageLeft:{get:()=>0},scale:{get:()=>1}});
  Object.defineProperty(window,'visualViewport',{configurable:true,get:()=>v})})();"""
# lo que mira el iPhone al tocar donde se escribe, y por dónde pasa la barra después
TOUCH = """(()=>{const f=document.getElementById('tkt'),b=document.getElementById('tkb'),m=window.__touch={at:0,bar:[]};
  document.addEventListener('focus',e=>{if(e.target==f){const r=f.getBoundingClientRect();m.at=(r.top+r.bottom)/2;m.bar=[];let n=0;const s=()=>{m.bar.push(Math.round(b.getBoundingClientRect().top));if(++n<20)requestAnimationFrame(s)};
    requestAnimationFrame(()=>requestAnimationFrame(s))}},true)})()"""
# el teclado de Android, como lo cuenta Chrome a la app que se encarga de hacerle sitio
KEYS = """(()=>{const k=new EventTarget();let h=0,on=false;window.__set=[];
  Object.defineProperties(k,{overlaysContent:{get:()=>on,set:v=>{on=v;window.__set.push(v)}},boundingRect:{get:()=>new DOMRect(0,h?innerHeight-h:0,h?innerWidth:0,h)}});
  window.__keys=x=>{h=x;k.dispatchEvent(new Event('geometrychange'))};
  Object.defineProperty(navigator,'virtualKeyboard',{configurable:true,get:()=>k})})();"""
ANDROID = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36'
IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.2 Mobile/15E148 Safari/604.1'
BADGE = "window.__badge=[];navigator.setAppBadge=n=>{window.__badge.push(n);return Promise.resolve()};navigator.clearAppBadge=()=>{window.__badge.push(0);return Promise.resolve()};"


def check(name, cond, info=''):
    (passes if cond else fails).append(name)
    print(('  ok   ' if cond else '  FALLA'), name, ('' if cond else str(info)[:900]))


def wait(pg, expr, timeout=15000):
    for _ in range(int(timeout / 100)):
        try:
            if pg.evaluate(expr):
                return True
        except Exception:
            pass
        pg.wait_for_timeout(100)
    return False


def enc(v):
    """Un valor de Python → un valor de Firestore."""
    if isinstance(v, str):
        return {'stringValue': v}
    if isinstance(v, dict):
        return {'mapValue': {'fields': {k: enc(x) for k, x in v.items()}}}
    return {'arrayValue': {'values': [enc(x) for x in v]}} if isinstance(v, list) else {'integerValue': str(int(v))}


def profile(name):
    return {k: enc(v) for k, v in {'u': name, 'ca': 1, 'm': 1, 'pr': {}, 'cs': CONSENT}.items()}


class Fake(FakeFirebase):
    """El Firebase de prueba, con cuentas ya hechas."""
    def account(self, user, email=None, role=None):
        e = (email or user + '@' + DOMAIN).lower()
        self.users[e] = {'uid': 'uid' + re.sub(r'\W|_', '', user.lower()), 'pw': 'contraseña-1', 'claims': {'role': role} if role else {}, 'valid_after': 0, 'verified': True}
        if email:
            self.users[e]['name'] = user
        self._put('users/' + self.users[e]['uid'], profile(('@' if email else '') + user))
        return {'uid': self.users[e]['uid'], 'u': user, 'email': email}

    def tokens(self, a):
        return self._tokens(next(e for e, x in self.users.items() if x['uid'] == a['uid']))

    def put(self, path, fields):
        self._put(path, fields)

    def reads(self, path):
        return len([c for c in self.calls if c == ('GET', '/' + path)])


def emulator():
    """El emulador, con la misma interfaz (lo que habla con él, de tests/cloud.py)."""
    from cloud import EmuFirebase

    class Emu(EmuFirebase):
        def _app(self, op, body):
            """Una petición como las de la app. (Con el permiso de administración de _req, el emulador no devuelve la sesión.)"""
            r = urllib.request.Request('%s/identitytoolkit.googleapis.com/v1/accounts:%s?key=x' % (self.AUTH, op), data=json.dumps(dict(body, returnSecureToken=True)).encode(), headers={'Content-Type': 'application/json'})
            with urllib.request.urlopen(r, timeout=20) as f:
                return json.loads(f.read().decode())

        def account(self, user, email=None, role=None):
            e = (email or user + '@' + DOMAIN).lower()
            uid = self._app('signUp', {'email': e, 'password': 'contraseña-1'})['localId']
            # como en Firebase: el usuario de una cuenta de correo, en su nombre, y el rol, en sus permisos
            self._req('%s/identitytoolkit.googleapis.com/v1/projects/%s/accounts:update' % (self.AUTH, self.P),
                      {'localId': uid, **({'displayName': user, 'emailVerified': True} if email else {}), **({'customAttributes': json.dumps({'role': role})} if role else {})})
            self.put('users/' + uid, profile(('@' if email else '') + user))
            return {'uid': uid, 'u': user, 'email': email}

        def tokens(self, a):
            r = self._app('signInWithPassword', {'email': a['email'] or (a['u'] + '@' + DOMAIN).lower(), 'password': 'contraseña-1'})
            return r['idToken'], r['refreshToken']

        def data(self, path):
            try:
                d = self._req('%s/v1/projects/%s/databases/(default)/documents/%s' % (self.FS, self.P, path))
            except Exception:
                return None
            from fakefb import _dec
            return {k: _dec(v) for k, v in d.get('fields', {}).items()}
    fb = Emu()
    fb.clear()
    return fb


def talk(fb, uid):
    """La conversación en la nube: (los mensajes [quién, texto], quién tiene algo sin leer), o None."""
    d = fb.data('chats/' + uid)
    return d and ([[x['w'], x['t']] for x in d['m']], d['p'])


def put_talk(fb, a, msgs, p):
    """Deja en la nube la conversación de la cuenta `a`: [quién, texto, cuándo (ms)]."""
    m = [{'w': w, 't': t, 'at': at} for w, t, at in msgs]
    fb.put('chats/' + a['uid'], {k: enc(v) for k, v in {'u': ('@' if a['email'] else '') + a['u'], 'm': m, 'at': m[-1]['at'], 'p': p}.items()})


class Phones:
    """Los móviles de la prueba y lo que se hace en ellos."""
    def __init__(self, browser, fb, path):
        self.b, self.fb, self.path = browser, fb, path

    def phone(self, a, path=None, w=390, h=844, lang='es', extra='', store=None, wait_ms=500, **opts):
        """Un móvil con la sesión de la cuenta `a` ya abierta, sin el recorrido de la primera vez. `store`: lo que ya tenía guardado. Si después se cierra la
        sesión o se elimina la cuenta, no se vuelve a abrir."""
        path = path or self.path
        c = self.b.new_context(viewport={'width': w, 'height': h}, color_scheme='dark', locale='en-US' if lang == 'en' else 'es-ES', has_touch=True, **opts, **context_opts(path))
        it, rt = self.fb.tokens(a)
        s = {'uid': a['uid'], 'u': a['u'], 'it': it, 'rt': rt, 'exp': int(time.time() * 1000) + 3000000, 'cs': CONSENT}
        if a['email']:
            s.update(em=a['email'], ev=1)
        keep = {'ffacct': json.dumps(s), 'ffown': a['uid'], 'ff': json.dumps({'_parts': 1, 'tour': 1}), 'fflang': lang}
        keep.update(store or {})
        c.add_init_script('window.__sfNoSession=1;window.__sfNet=1;window.__i18nMiss=new Set();if(!localStorage.getItem("ffacct")&&!sessionStorage.__in)for(const [k,v] of Object.entries(%s))localStorage.setItem(k,v);sessionStorage.__in=1;' % json.dumps(keep) + BADGE + extra)
        c.add_init_script(INIT)
        self.fb.install(c)
        pg = c.new_page()
        pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
        pg.goto(app_url(path))
        wait(pg, 'window.__ffok')
        pg.wait_for_timeout(wait_ms)
        self.shut(pg)
        return c, pg

    def shut(self, pg):
        """Quita el aviso de añadir el correo, que sale a una cuenta de usuario."""
        pg.evaluate("(d=>{const x=[...d.querySelectorAll('button')].find(e=>/Ahora no|Not now/.test(e.innerText));if(x)x.click()})(document.querySelector('#dg'))")

    def sync(self, pg):
        pg.evaluate('syncNow()')
        pg.wait_for_timeout(600)

    def profile(self, pg):
        pg.evaluate("A.closeSheet();S.tab=3;R()")
        pg.wait_for_timeout(200)
        self.shut(pg)

    def entry(self, pg):
        """Perfil → Contacto → Chat: la página de antes de entrar."""
        self.profile(pg)
        pg.evaluate("document.querySelector('[data-a=openChat]').click()")
        wait(pg, "!!document.querySelector('#chat [data-a=chatEnter]')")
        pg.wait_for_timeout(600)
        return pg.evaluate(ENTRY)

    def chat(self, pg):
        self.entry(pg)
        pg.click('#chat [data-a=chatEnter]')
        wait(pg, "!!document.getElementById('talk')")
        pg.wait_for_timeout(700)
        return pg.evaluate(TALK)

    def send(self, pg, text):
        pg.fill('#tkt', text)
        pg.click('.talk-send')

    def list(self, pg):
        """Administración → Mensajes, y cada conversación: [usuario, lo último, su etiqueta]."""
        self.profile(pg)
        pg.evaluate('A.openAdmin()')
        wait(pg, "!!document.querySelector('[data-a=openTalks]')")
        pg.wait_for_timeout(500)
        self.shut(pg)
        pg.click('[data-a=openTalks]')
        wait(pg, "!!document.getElementById('talks')&&!/Cargando/.test(document.getElementById('sh').innerText)")
        pg.wait_for_timeout(500)
        return pg.evaluate("[...document.querySelectorAll('.talk-row')].map(e=>[e.querySelector('b').textContent,e.querySelector('.talk-last').textContent,(x=>x?x.textContent:'')(e.querySelector('.status-pill'))])")

    def admin_chat(self, pg, name):
        self.list(pg)
        pg.evaluate("n=>[...document.querySelectorAll('[data-a=talkShow]')].find(e=>e.querySelector('b').textContent==n).click()", name)
        wait(pg, "!!document.getElementById('talk')")
        pg.wait_for_timeout(700)
        return pg.evaluate(TALK)


def shows(text):
    return '/%s/.test(document.getElementById("talk").innerText)' % text


COUNT = "document.querySelectorAll('#talk .talk-msg:has(time)').length"


def core(k, mia, adm):
    """Lo principal: también con el emulador, que aplica las reglas de verdad."""
    print('El chat, entre un usuario y la administración')
    fb = k.fb
    c1, p1 = k.phone(mia)
    c2, p2 = k.phone(adm)
    e = k.entry(p1)
    look = p1.evaluate("(s=>[s.backgroundColor,s.color])(getComputedStyle(document.querySelector('.chat-go')))")
    check('sin ninguna conversación, «Chat» abre una página con el botón «Iniciar Chat», de fondo blanco', e['title'] == 'Chat' and e['go'] == 'Iniciar Chat' and e['row'] is None and not e['retry']
          and look == ['rgb(255, 255, 255)', 'rgb(11, 11, 13)'] and fb.data('chats/' + mia['uid']) is None, [e, look])
    face = p1.evaluate(FACE)
    check('encima, el avatar del soporte técnico, en un círculo', face == [264, 264, 88, 88] + ROUND, face)
    t = k.chat(p1)
    check('al tocarlo: el saludo, sin nada que borrar y con «Enviar» apagado', t and t['title'] == 'Chat' and t['hello'] and t['m'] == [] and not t['drop'] and not t['send']
          and t['small'] == ['Solo lo leéis tú y la administración de la app. Nunca te pediremos la contraseña.'], t)
    one = 'Hola:\n¿puedo <b>cambiar</b> mi usuario?'
    p1.fill('#tkt', one)
    t = p1.evaluate(TALK)
    check('al escribir, «Enviar» se enciende y el campo crece', t['send'] and t['field'] > 60, t)
    p1.click('.talk-send')
    wait(p1, shows('Enviado'))
    t = p1.evaluate(TALK)
    check('al enviarlo: a la derecha, tal como se ha escrito, con «Enviado»; el campo, vacío y con el foco; y ya se puede borrar',
          t['m'] == [[True, one]] and t['small'][-1] == 'Enviado' and t['days'] == ['Hoy'] and t['text'] == '' and t['focus'] and t['field'] < 50 and t['drop'] and not t['send'] and t['clocks'] == 0, t)
    d = fb.data('chats/' + mia['uid'])
    check('en la nube, con el usuario con el que firma y sin leer para la administración', d and set(d) == {'u', 'm', 'at', 'p'} and d['u'] == '@mia_2' and d['p'] == 'a' and len(d['m']) == 1
          and set(d['m'][0]) == {'w', 't', 'at'} and d['m'][0]['w'] == 'u' and d['m'][0]['t'] == one and d['at'] == d['m'][0]['at'], d)
    t = k.admin_chat(p2, '@mia_2')
    check('la administración la abre desde Administración → Mensajes: el usuario arriba y su mensaje a la izquierda', t and t['title'] == '@mia_2' and t['m'] == [[False, one]] and t['who'] == ['@mia_2:'] and not t['hello'], t)
    check('y queda leída', talk(fb, mia['uid'])[1] == '', talk(fb, mia['uid']))
    k.send(p2, 'Todavía no, pero lo apuntamos.')
    wait(p2, shows('Enviado'))
    ok = wait(p1, COUNT + '==2', 12000)
    t = p1.evaluate(TALK)
    check('lo que contesta le llega al usuario sin tocar nada, a la izquierda', ok and t['m'] == [[True, one], [False, 'Todavía no, pero lo apuntamos.']] and t['who'] == ['Tú:', 'Soporte técnico:'], t)
    ok = wait(p2, shows('Visto'), 12000)
    check('y al leerlo, la administración ve «Visto»', ok and talk(fb, mia['uid'])[1] == '', p2.evaluate(TALK))
    p1.fill('#tkt', 'Vale, gracias')
    p2.fill('#tkt', 'Te avisamos')
    p1.evaluate("document.querySelector('.talk-send').click()")
    p2.evaluate("document.querySelector('.talk-send').click()")
    for pg in (p1, p2):
        wait(pg, COUNT + '==4', 14000)
    both = talk(fb, mia['uid'])[0]
    check('si escriben a la vez, quedan los dos mensajes, una vez cada uno', len(both) == 4 and sorted(both[2:]) == [['a', 'Te avisamos'], ['u', 'Vale, gracias']]
          and [x[1] for x in p1.evaluate(TALK)['m']] == [x[1] for x in both] == [x[1] for x in p2.evaluate(TALK)['m']], both)
    now = int(time.time() * 1000)
    put_talk(fb, mia, [('a' if i % 2 else 'u', 'mensaje %d' % i, now - 9000000 + i * 1000) for i in range(200)], '')
    ok = wait(p1, shows('mensaje 199'), 12000)
    k.send(p1, 'El 201')
    wait(p1, shows('El 201') + '&&' + shows('Enviado'))
    full = talk(fb, mia['uid'])[0]
    check('con 200 mensajes, al llegar otro se van los más antiguos: quedan los 150 últimos y el nuevo', ok and len(full) == 151 and full[0][1] == 'mensaje 50' and full[-1] == ['u', 'El 201'], [len(full), full[0], full[-1]])
    p1.click('.talk-drop')
    p1.wait_for_timeout(300)
    said = p1.inner_text('#dg')
    p1.click('#dg [data-v=talkDrop]')
    ok = wait(p1, "!!document.querySelector('.chat-go')")
    check('el usuario la borra, para las dos partes, y vuelve a la página de antes, con «Iniciar Chat»', ok and 'Se borra para las dos partes' in said and fb.data('chats/' + mia['uid']) is None, [said, p1.evaluate(ENTRY)])
    ok = wait(p2, shows('El usuario ha borrado la conversación'), 14000)
    k.send(p2, '¿Sigues ahí?')
    p2.wait_for_timeout(800)
    t = p2.evaluate(TALK)
    check('la administración lo ve y no la puede empezar ella: lo escrito vuelve al campo', ok and fb.data('chats/' + mia['uid']) is None and t['text'] == '¿Sigues ahí?' and t['m'] == [], t)
    k.profile(p2)
    # (a una cuenta sin correo le sale antes, un poco después de sincronizar, el aviso de añadirlo)
    k.sync(p2)
    wait(p2, "/correo/.test(document.querySelector('#dg').innerText)", 4000)
    k.shut(p2)
    k.sync(p2)
    p2.wait_for_timeout(1500)
    said = p2.inner_text('#dg')
    check('y eso no es un fallo de la app: no pregunta si puede avisar (system/errores)', 'fallos' not in said and 'correo' not in said, said)
    k.chat(p1)
    k.send(p1, 'Otra pregunta')
    wait(p1, shows('Enviado'))
    p1.click('#sh [aria-label=Volver]')
    wait(p1, "!!document.getElementById('chat')")
    e = p1.evaluate(ENTRY)
    check('con una ya empezada, la página tiene el chat para entrar, con lo último que se dijo, y no el botón', e['row'] == ['Soporte técnico', 'Tú: Otra pregunta', ''] and e['go'] == '', e)
    face = p1.evaluate(FACE)
    check('y el mismo avatar, en un círculo de 46 px', face == [264, 264, 46, 46] + ROUND, face)
    t = k.admin_chat(p2, '@mia_2')
    check('el usuario empieza otra', t['m'] == [[False, 'Otra pregunta']], t)
    p2.click('.talk-drop')
    p2.wait_for_timeout(300)
    p2.click('#dg [data-v=talkDrop]')
    ok = wait(p2, "!!document.getElementById('talks')")
    p2.wait_for_timeout(500)
    check('y la administración también puede borrarla: vuelve a la lista, ya sin ella', ok and fb.data('chats/' + mia['uid']) is None and p2.evaluate("!document.querySelector('[data-a=talkShow]')"), p2.inner_text('#sh'))
    c1.close()
    c2.close()


def published(k, leo, adm, prod):
    """La app publicada no sabe nada del chat."""
    print('La app publicada, igual')
    kept = json.dumps({'uid': leo['uid'], 'q': [{'t': 'Hola', 'at': 5}]})
    c, pg = k.phone(leo, path=prod, store={KEY: kept})
    k.sync(pg)
    k.profile(pg)
    check('Perfil, sin Contacto', pg.evaluate("!document.querySelector('[data-a=openChat],a[href^=mailto]')&&!/Contacto/.test(document.getElementById('app').innerText)"))
    check('no pide nada del chat ni toca lo que la versión de pruebas dejó sin enviar', not [x for x in k.fb.calls if 'chats' in x[1]] and pg.evaluate("localStorage.getItem('%s')" % KEY) == kept, [x for x in k.fb.calls if 'chats' in x[1]])
    c.close()
    c, pg = k.phone(adm, path=prod)
    k.profile(pg)
    pg.evaluate('A.openAdmin()')
    wait(pg, "!!document.querySelector('[data-a=openReports]')")
    check('Administración, sin Mensajes', pg.evaluate("!document.querySelector('[data-a=openTalks]')"))
    c.close()


def profile_page(k, mia):
    print('Perfil → Contacto')
    c, pg = k.phone(mia, extra="window.__copied=[];Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:t=>window.__denied?Promise.reject(new Error('no')):(window.__copied.push(t),Promise.resolve())}});")
    k.profile(pg)
    order = pg.evaluate("[...document.querySelectorAll('#app .section-label,#app .pf-signout')].map(e=>e.innerText.trim())")
    check('Contacto, debajo de Información', order == ['Información', 'Contacto', 'Compartir App', 'Cerrar sesión'], order)
    rows = pg.evaluate("[...document.querySelectorAll('#app [data-a=openChat],#app .contact-mail a')].map(e=>e.innerText.replace(/\\s+/g,' ').trim())")
    check('con el chat y el correo', rows == ['Chat Escríbenos y te contestamos aquí', 'Correo electrónico ' + MAIL], rows)
    link = pg.evaluate("document.querySelector('.contact-mail a').getAttribute('href')")
    check('el correo abre la app de correo, con la dirección y el asunto', link == 'mailto:' + MAIL + '?subject=Consulta%20sobre%20StrataFit', link)
    pg.click('[data-a=contactCopy]')
    pg.wait_for_timeout(200)
    said = pg.evaluate(TOAST)
    pg.evaluate('window.__denied=1')
    pg.click('[data-a=contactCopy]')
    pg.wait_for_timeout(200)
    check('el botón de al lado copia la dirección y, si el móvil no deja, la enseña', pg.evaluate('window.__copied') == [MAIL] and said == 'Dirección copiada' and pg.evaluate(TOAST) == MAIL, [said, pg.evaluate(TOAST)])
    c.close()


def entrance(k, mia):
    print('La página de antes de entrar')
    fb = k.fb
    now = int(time.time() * 1000)
    path = 'chats/' + mia['uid']
    c, pg = k.phone(mia, wait_ms=1800)
    k.profile(pg)
    n = fb.reads(path)
    e = pg.evaluate("(document.querySelector('[data-a=openChat]').click(),%s)" % ENTRY)
    pg.wait_for_timeout(700)
    check('entra ya pintada, con lo que se sabía, y preguntar si ha cambiado algo es una lectura', e['go'] == 'Iniciar Chat' and fb.reads(path) == n + 1, [e, fb.reads(path) - n])
    put_talk(fb, mia, [('u', 'Hola', now - 86400000 * 3), ('a', 'Hola,\n¿en qué te ayudo?', now - 86400000 * 2)], 'u')
    pg.wait_for_timeout(11000)
    quiet = fb.reads(path) == n + 1
    e = k.entry(pg)
    day = pg.evaluate("[document.querySelector('#chat small').textContent,String(new Date(%d).getDate())]" % (now - 86400000 * 2))
    check('con el chat empezado en otro móvil: la fila, con lo último, su día y «Nuevo» si está sin leer; mientras no había ninguno, no se preguntaba', quiet and e['row'] == ['Soporte técnico', 'Hola, ¿en qué te ayudo?', 'Nuevo'] and e['go'] == '' and day[0].split(' ')[0] == day[1]
          and talk(fb, mia['uid'])[1] == 'u', [quiet, e, day])
    pg.click('#sh [aria-label=Volver]')
    pg.wait_for_timeout(700)
    row = pg.evaluate(ROW)
    pg.evaluate("document.querySelector('[data-a=openChat]').click()")
    pg.click('#chat [data-a=chatEnter]')
    wait(pg, "!!document.getElementById('talk')")
    pg.wait_for_timeout(900)
    pg.click('#sh [aria-label=Volver]')
    wait(pg, "!!document.getElementById('chat')")
    e = pg.evaluate(ENTRY)
    check('Perfil también lo dice; al entrar queda leído, y al volver la fila ya no avisa', row == ['Mensaje nuevo', True] and talk(fb, mia['uid'])[1] == '' and e['row'] == ['Soporte técnico', 'Hola, ¿en qué te ayudo?', ''], [row, e])
    pg.focus('#chat .talk-row')
    put_talk(fb, mia, [('u', 'Hola', now - 90000), ('a', 'Ya está', now)], 'u')
    ok = wait(pg, "/Ya está/.test(document.getElementById('chat').innerText)", 12000)
    check('con la página abierta, un mensaje nuevo sale solo, sin perder el foco', ok and pg.evaluate(ENTRY)['row'][2] == 'Nuevo' and pg.evaluate("document.activeElement.matches('#chat .talk-row')"), pg.evaluate(ENTRY))
    c.close()
    fb.docs.pop(path, None)
    # al abrir la app sin conexión no se sabe si hay uno
    c, pg = k.phone(mia)
    fb.set_offline(c, True)
    pg.reload()
    wait(pg, 'window.__ffok')
    e = k.entry(pg)
    check('sin conexión y sin saber si hay uno, se dice y se puede escribir', e['go'] == 'Iniciar Chat' and e['retry'] and e['says'].startswith('Ahora no se puede ver si ya tienes un chat'), e)
    put_talk(fb, mia, [('a', 'Hola', now)], '')
    fb.set_offline(c, False)
    pg.evaluate("window.dispatchEvent(new Event('online'))")
    ok = wait(pg, "!!document.querySelector('#chat .talk-row')", 5000)
    check('al volver la red, aparece', ok and pg.evaluate(ENTRY)['row'] == ['Soporte técnico', 'Hola', ''], pg.evaluate(ENTRY))
    c.close()
    fb.docs.pop(path, None)


def notices(k, mia, adm):
    print('Con el chat cerrado')
    fb = k.fb
    now = int(time.time() * 1000)
    put_talk(fb, mia, [('u', 'Hola', now - 90000000), ('a', 'Hola, dime', now - 60000)], 'u')
    was = fb.reads('chats/' + mia['uid'])
    c, pg = k.phone(mia, store={'ff': json.dumps({'_parts': 1, 'tour': 1, 'iconBadge': 1})}, wait_ms=1800)
    said = pg.evaluate(TOAST)
    k.profile(pg)
    row = pg.evaluate(ROW)
    pg.evaluate("Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>'hidden'});document.dispatchEvent(new Event('visibilitychange'));delete document.visibilityState")
    badge = pg.evaluate('window.__badge')
    check('si hay algo sin leer: el aviso, la fila de Perfil resaltada y el globo del icono', said == 'Tienes un mensaje nuevo: está en Perfil → Chat' and row == ['Mensaje nuevo', True] and badge and badge[-1] >= 1, [said, row, badge])
    n = fb.reads('chats/' + mia['uid'])
    k.sync(pg)
    k.sync(pg)
    check('no se mira en cada sincronización', fb.reads('chats/' + mia['uid']) == n == was + 1, [was, n, fb.reads('chats/' + mia['uid'])])
    t = k.chat(pg)
    check('al abrirlo, con el día de cada mensaje, queda leído', t['days'] == [t['days'][0], 'Hoy'] and t['m'] == [[True, 'Hola'], [False, 'Hola, dime']] and talk(fb, mia['uid'])[1] == '', t)
    n = fb.reads('chats/' + mia['uid'])
    pg.wait_for_timeout(13000)
    open_reads = fb.reads('chats/' + mia['uid']) - n
    k.profile(pg)
    row = pg.evaluate(ROW)
    n = fb.reads('chats/' + mia['uid'])
    pg.wait_for_timeout(7000)
    check('abierto, pregunta cada seis segundos; al cerrarlo, deja de preguntar, y la fila ya no avisa', open_reads == 2 and fb.reads('chats/' + mia['uid']) == n and row == ['Escríbenos y te contestamos aquí', False],
          [open_reads, fb.reads('chats/' + mia['uid']) - n, row])
    put_talk(fb, mia, [('u', 'Descanso', now)], 'a')
    leo = fb.account('Leo_3')
    put_talk(fb, leo, [('a', 'De nada', now - 86400000 * 3), ('u', 'Gracias', now - 86400000 * 2)], '')
    zoe = fb.account('Zoe_4')
    put_talk(fb, zoe, [('u', '¿Hay\nvídeos?', now - 86400000 * 5), ('a', 'Sí, en cada ejercicio', now - 86400000 * 4)], '')
    ca, pa = k.phone(adm, wait_ms=1800)
    said = pa.evaluate(TOAST)
    k.profile(pa)
    row = pa.evaluate("document.querySelector('[data-a=openAdmin]').innerText.replace(/\\s+/g,' ').trim()")
    check('la administración: el aviso y cuántos hay por leer, en la fila de Administración', said == 'Hay mensajes por leer: están en Perfil → Administración' and row == 'Administración 1 mensaje por leer', [said, row])
    pa.evaluate('A.openAdmin()')
    wait(pa, "!!document.querySelector('[data-a=openTalks]')")
    pa.wait_for_timeout(400)
    line = pa.evaluate("document.querySelector('[data-a=openTalks]').innerText.replace(/\\s+/g,' ').trim()")
    L = k.list(pa)
    check('Mensajes: primero la del último; por leer, por contestar o contestada, con lo último que se dijo', line == 'Mensajes 1 por leer' and L == [['@mia_2', 'Descanso', 'Nuevo'], ['Leo_3', 'Gracias', 'Por contestar'], ['Zoe_4', 'Tú: Sí, en cada ejercicio', '']], [line, L])
    n = len([x for x in fb.calls if x == ('GET', '/chats')])
    pa.evaluate("document.querySelector('[data-a=talkShow]').click()")
    wait(pa, "!!document.getElementById('talk')")
    pa.wait_for_timeout(700)
    pa.click('#sh [aria-label=Volver]')
    pa.wait_for_timeout(600)
    L = pa.evaluate("[...document.querySelectorAll('.talk-row')].map(e=>(x=>x?x.textContent:'')(e.querySelector('.status-pill')))")
    k.profile(pa)
    row = pa.evaluate("document.querySelector('[data-a=openAdmin]').innerText.replace(/\\s+/g,' ').trim()")
    check('al volver de una, la lista está al día sin pedirla otra vez, y Perfil ya no avisa', L == ['Por contestar', 'Por contestar', ''] and len([x for x in fb.calls if x == ('GET', '/chats')]) == n and row == 'Administración', [L, row])
    c.close()
    ca.close()
    for a in (mia, leo, zoe):
        fb.docs.pop('chats/' + a['uid'], None)


def offline(k, mia, other):
    print('Sin conexión')
    fb = k.fb
    c, pg = k.phone(mia)
    k.chat(pg)
    fb.set_offline(c, True)
    k.send(pg, 'Uno')
    k.send(pg, 'Dos')
    wait(pg, shows('Sin conexión'))
    t = pg.evaluate(TALK)
    kept = json.loads(pg.evaluate("localStorage.getItem('%s')" % KEY) or 'null')
    check('los mensajes esperan, con su reloj, y se dice', t['m'] == [[True, 'Uno'], [True, 'Dos']] and t['clocks'] == 2 and t['small'][-1] == 'Sin conexión: se enviará al volver la red. Reintentar'
          and kept and kept['uid'] == mia['uid'] and [x['t'] for x in kept['q']] == ['Uno', 'Dos'], [t, kept])
    pg.reload()
    wait(pg, 'window.__ffok')
    k.profile(pg)
    row = pg.evaluate(ROW)
    e = k.entry(pg)
    t = k.chat(pg)
    check('al volver a abrir la app siguen ahí, y lo dicen Perfil y la página de antes de entrar', row == ['Sin enviar: saldrá al volver la red', False] and e['row'] == ['Soporte técnico', 'Tú: Dos', 'Sin enviar'] and t['m'] == [[True, 'Uno'], [True, 'Dos']] and fb.data('chats/' + mia['uid']) is None, [row, e, t])
    k.profile(pg)
    fb.set_offline(c, False)
    k.sync(pg)
    wait(pg, "!localStorage.getItem('%s')" % KEY)
    pg.wait_for_timeout(300)
    check('al volver la red salen solos, en orden y una vez', talk(fb, mia['uid']) == ([['u', 'Uno'], ['u', 'Dos']], 'a') and pg.evaluate("localStorage.getItem('%s')" % KEY) is None and pg.evaluate(ROW)[0] == 'Escríbenos y te contestamos aquí', talk(fb, mia['uid']))
    k.chat(pg)
    fb.lose = 1
    k.send(pg, 'Tres')
    wait(pg, shows('Sin conexión'))
    waits = pg.evaluate(TALK)['clocks']
    pg.click('[data-a=talkRetry]')
    wait(pg, shows('Enviado'))
    t = pg.evaluate(TALK)
    check('si llegó pero la respuesta se perdió, al reintentarlo no llega dos veces', waits == 1 and talk(fb, mia['uid'])[0] == [['u', 'Uno'], ['u', 'Dos'], ['u', 'Tres']] and [x[1] for x in t['m']] == ['Uno', 'Dos', 'Tres'] and t['clocks'] == 0, [waits, talk(fb, mia['uid']), t])
    c.close()
    kept = json.dumps({'uid': mia['uid'], 'q': [{'t': 'De mia', 'at': 7}]})
    c, pg = k.phone(other, store={KEY: kept})
    k.sync(pg)
    t = k.chat(pg)
    check('lo que dejó escrito otra cuenta en el mismo móvil ni se envía ni se guarda', t['m'] == [] and pg.evaluate("localStorage.getItem('%s')" % KEY) is None and fb.data('chats/' + other['uid']) is None and len(talk(fb, mia['uid'])[0]) == 3, t)
    c.close()
    fb.docs.pop('chats/' + mia['uid'], None)


def erase(k):
    print('«Eliminar cuenta»')
    fb = k.fb
    eva = fb.account('Eva_5')
    c, pg = k.phone(eva)
    k.chat(pg)
    k.send(pg, 'Me voy')
    wait(pg, shows('Enviado'))
    pg.evaluate("A.closeSheet();A.openSettings();A.openSettingsPage(0,{dataset:{v:'cuenta'}});A.openDeleteAccount()")
    pg.wait_for_timeout(500)
    said = pg.inner_text('#dlc')
    pg.fill('#dlp', 'contraseña-1')
    pg.evaluate('A.deleteAccountAsk()')
    pg.wait_for_timeout(300)
    pg.evaluate("localStorage.setItem('%s',JSON.stringify({uid:'%s',q:[{t:'Algo a medias',at:9}]}))" % (KEY, eva['uid']))
    with pg.expect_navigation(timeout=30000):
        pg.evaluate("document.querySelector('#dg [data-v=deleteAccountConfirmed]').click()")
    out = wait(pg, "window.__ffok&&!!document.getElementById('lgw')")
    left = [x for x in fb.docs if eva['uid'] in x]
    check('dice que también se borra el chat, y lo borra: ni en la nube ni en el móvil queda nada', out and 'También se borran tu conversación del chat de Contacto y tus correcciones de productos.' in said and left == [] and pg.evaluate("localStorage.getItem('%s')" % KEY) is None, [said[:300], left])
    c.close()


def keyboard(k, mia):
    print('Con el teclado abierto')
    fb = k.fb
    now = int(time.time() * 1000)
    put_talk(fb, mia, [('u' if i % 3 else 'a', 'Mensaje %d, con algo de texto para que ocupe un par de líneas en la pantalla.' % i, now - 8000000 + i * 1000) for i in range(24)], '')
    c, pg = k.phone(mia, extra=VIEW)
    a = k.chat(pg)
    check('se abre por el final, con el último mensaje encima de la barra', a['page'] == [0, 844] and a['end'] <= 1 and a['last'][1] <= a['bar'][0] and a['bar'][1] == 844 - 14, a)
    seen = []
    for y in (0, 190, 336):
        pg.evaluate('window.__view(508,%d)' % y)
        pg.wait_for_timeout(350)
        seen.append((y, pg.evaluate(TALK)))
    check('el título queda arriba y la barra, encima del teclado; sigue por el final y con el fondo de la página detrás del teclado, corra o no la pantalla',
          all(x['page'] == [y, 844] and x['head'] == a['head'] + y and x['bar'][1] == y + 508 - 8 and x['end'] <= 1 and x['last'][1] <= x['bar'][0] for y, x in seen), seen)
    pg.fill('#tkt', '\n'.join('línea %d' % i for i in range(9)))
    pg.wait_for_timeout(350)
    t = pg.evaluate(TALK)
    check('el campo crece hasta seis líneas, sin tapar el último mensaje', t['field'] == 142 and t['bar'][1] == 844 - 8 and t['last'][1] <= t['bar'][0], t)
    pg.fill('#tkt', '')
    pg.wait_for_timeout(350)
    pg.click('.talk-pill', position={'x': 340, 'y': 27})
    kept = pg.evaluate(TALK)['focus']
    pg.click('#talk .talk-msg:last-of-type .talk-text')
    check('tocar «Enviar» apagado no cierra el teclado; tocar la conversación, sí', kept and not pg.evaluate(TALK)['focus'], kept)
    pg.evaluate('window.__view(0,0)')
    pg.wait_for_timeout(350)
    t = pg.evaluate(TALK)
    check('al cerrarlo, todo vuelve a su sitio', t['page'] == a['page'] and t['bar'] == a['bar'] and t['end'] <= 1, t)
    pg.evaluate("document.querySelector('#sh .sheet').scrollTop=300")
    pg.fill('#tkt', 'A medias')
    k.profile(pg)
    t = k.chat(pg)
    check('lo que se dejó a medio escribir sigue ahí al volver', t['text'] == 'A medias' and t['send'], t)
    fb.docs.pop('chats/' + mia['uid'], None)
    pg.reload()
    wait(pg, 'window.__ffok')
    t = k.chat(pg)
    check('una conversación corta también se puede desplazar, un píxel: así el dedo no mueve la pantalla', t['m'] == [] and pg.evaluate("(p=>p.scrollHeight-p.clientHeight)(document.querySelector('#sh .sheet'))") == 1, t)
    c.close()

    # en el iPhone: el centro del campo justo al recibir el foco, que es lo que mira para correr la pantalla, y dónde está la barra en cada fotograma
    put_talk(fb, mia, [('u' if i % 3 else 'a', 'Mensaje %d, con algo de texto para que ocupe un par de líneas en la pantalla.' % i, now - 8000000 + i * 1000) for i in range(24)], '')
    c, pg = k.phone(mia, extra=VIEW, user_agent=IPHONE)
    k.chat(pg)
    pg.evaluate(TOUCH)
    guess = 403
    pg.tap('#tkt')
    pg.wait_for_timeout(400)
    t, m = pg.evaluate(TALK), pg.evaluate('window.__touch')
    check('en el iPhone, al tocar donde se escribe está en el centro de lo que se verá, para que no corra la pantalla, y no llega a verse ahí', t['focus'] and abs(m['at'] - (844 - guess) / 2) <= 1 and len(m['bar']) > 4
          and all(a >= b for a, b in zip(m['bar'], m['bar'][1:])) and m['bar'][0] > 500, m)
    check('la barra y los mensajes suben sin esperar al teclado', t['bar'][1] == 844 - guess - 8 and t['last'][1] <= t['bar'][0] and t['end'] <= 1 and t['head'] == a['head'], [t, a])
    pg.evaluate('window.__view(441,0)')
    pg.wait_for_timeout(350)
    t = pg.evaluate(TALK)
    check('y cuando sale, se ajustan a lo que mide', t['bar'][1] == 441 - 8 and t['last'][1] <= t['bar'][0], t)
    pg.evaluate('document.activeElement.blur();document.activeElement.focus();document.getElementById("tkt").focus()')
    pg.wait_for_timeout(350)
    u = pg.evaluate(TALK)
    check('si pierde el foco y lo recupera sin que el teclado se vaya, siguen encima de él', u['focus'] and u['bar'] == t['bar'], [t, u])
    pg.tap('#talk .talk-msg:last-of-type .talk-text')
    pg.wait_for_timeout(350)
    t = pg.evaluate(TALK)
    pg.evaluate('window.__view(0,0)')
    pg.wait_for_timeout(350)
    u = pg.evaluate(TALK)
    check('al cerrarlo bajan con él, sin esperar a que se haya ido', not t['focus'] and t['bar'] == u['bar'] == a['bar'] and t['last'] == u['last'] and t['end'] <= 1, [t, u])
    pg.tap('#tkt')
    pg.wait_for_timeout(400)
    u = pg.evaluate(TALK)
    check('la vez siguiente van derechos a lo que midió', u['bar'][1] == 441 - 8 and abs(pg.evaluate('window.__touch.at') - 441 / 2) <= 1, u)
    pg.wait_for_timeout(2600)
    t = pg.evaluate(TALK)
    pg.evaluate("document.getElementById('tkt').blur()")
    pg.tap('#tkt')
    pg.wait_for_timeout(300)
    u = pg.evaluate(TALK)
    check('si no sale ninguno (uno de verdad, conectado), la barra vuelve abajo, y ya no se mueve', t['focus'] and u['focus'] and t['bar'][1] == u['bar'][1] == 844 - 14, [t, u])
    c.close()

    # en Android (la pantalla de un Galaxy S23): la app se encarga ella del sitio del teclado, y solo en el chat
    c, pg = k.phone(mia, w=360, h=780, extra=KEYS, user_agent=ANDROID)
    a = k.chat(pg)
    on = pg.evaluate('navigator.virtualKeyboard.overlaysContent')
    pg.tap('#tkt')
    pg.evaluate('window.__keys(300)')
    pg.wait_for_timeout(350)
    t = pg.evaluate(TALK)
    check('en Android, con el chat abierto, el teclado no encoge ni corre la pantalla: la barra se pone encima, con los mensajes detrás, y el título no se mueve', on and t['focus']
          and t['bar'][1] == 480 - 8 and t['last'][1] <= t['bar'][0] and t['end'] <= 1 and t['head'] == a['head'] and t['page'] == [0, 780], [on, t, a])
    pg.evaluate('window.__keys(0)')
    pg.wait_for_timeout(350)
    t = pg.evaluate(TALK)
    pg.evaluate('window.__keys(300)')
    pg.wait_for_timeout(350)
    u = pg.evaluate(TALK)
    check('si se cierra el teclado con su flecha, baja, aunque se siga escribiendo ahí; y si sale otra vez, sube', t['focus'] and t['bar'] == a['bar'] and u['bar'][1] == 480 - 8, [t, u])
    pg.tap('#talk .talk-msg:last-of-type .talk-text')
    pg.wait_for_timeout(350)
    t = pg.evaluate(TALK)
    check('al tocar la conversación, baja a la vez que se cierra', not t['focus'] and t['bar'] == a['bar'] and t['end'] <= 1, t)
    pg.evaluate('window.__keys(0)')
    pg.fill('#tkt', 'Una línea')
    pg.press('#tkt', 'Enter')
    t = pg.evaluate(TALK)
    check('en un móvil, Intro cambia de línea; no envía', t['text'] == 'Una línea\n' and len(t['m']) == len(a['m']), [t['text'], len(t['m']), len(a['m'])])
    pg.fill('#tkt', '')
    k.profile(pg)
    still = pg.evaluate('navigator.virtualKeyboard.overlaysContent')
    pg.evaluate("A.openBody()")
    pg.wait_for_timeout(500)
    pg.tap('#sh input[data-c=bioField]')
    check('fuera del chat, el sitio del teclado lo hace el navegador, como siempre', still and not pg.evaluate('navigator.virtualKeyboard.overlaysContent'), pg.evaluate('window.__set'))
    c.close()


def long_talk(k, mia, adm):
    print('Una conversación larga')
    fb = k.fb
    now = int(time.time() * 1000)
    L = [('u' if i % 3 else 'a', 'Mensaje %d, con algo de texto para que ocupe un par de líneas en la pantalla.' % i, now - 8000000 + i * 1000) for i in range(70)]
    L.append(('a', 'Está en https://ejemplo.com/ayuda?a=1&b="2". Y aquí <b>no</b>: http://ejemplo.com', now - 5000000))
    put_talk(fb, mia, L, '')
    c, pg = k.phone(mia)
    k.sync(pg)
    fb.set_offline(c, True)
    k.profile(pg)
    # la página, en el mismo momento de abrirla: sin esperar a la red ni a otro pintado
    t = pg.evaluate("(document.querySelector('[data-a=openChat]').click(),document.querySelector('[data-a=chatEnter]').click(),%s)" % TALK)
    check('se abre ya pintada y por el final, sin esperar a la red: la trajo la primera mirada', len(t['m']) == 40 and t['m'][-1][1].startswith('Está en https') and t['end'] <= 1 and t['small'] == [], [len(t['m']), t['m'][-1], t['end'], t['small']])
    fb.set_offline(c, False)
    pg.wait_for_timeout(600)
    links = pg.evaluate("[...document.querySelectorAll('#talk a')].map(a=>[a.getAttribute('href'),a.textContent,a.target,a.rel])")
    check('una dirección web de la administración se puede tocar; solo si es segura (https), sin las comillas ni el punto de detrás',
          links == [['https://ejemplo.com/ayuda?a=1&b=', 'https://ejemplo.com/ayuda?a=1&b=', '_blank', 'noopener']] and pg.evaluate(TALK)['m'][-1][1] == L[-1][1], links)
    TOP = "(e=>e?[e.querySelector('.talk-text').innerText.slice(0,11),Math.round(e.getBoundingClientRect().top)]:null)([...document.querySelectorAll('#talk .talk-msg')].find(e=>e.querySelector('time')&&e.querySelector('.talk-text').innerText.startsWith('Mensaje 31,')))"
    pg.evaluate("document.querySelector('#sh .sheet').scrollTop=0")
    pg.wait_for_timeout(200)
    a = pg.evaluate(TOP)
    first = pg.evaluate(TALK)
    pg.click('.talk-more')
    pg.wait_for_timeout(400)
    b = pg.evaluate(TOP)
    t = pg.evaluate(TALK)
    # (un píxel es lo que se pierde al redondear: Safari no desplaza medios píxeles)
    check('de entrada, los 40 últimos; «Ver los mensajes anteriores» trae los demás sin mover lo que se veía', first['m'][0][1].startswith('Mensaje 31,') and not first['hello'] and a and b and a[0] == b[0] and abs(a[1] - b[1]) <= 1 and len(t['m']) == 71 and t['hello']
          and pg.evaluate("!document.querySelector('.talk-more')"), [a, b, len(t['m']), first['m'][0]])
    PILL = "(e=>[!e.hidden,e.innerText.trim()])(document.getElementById('tkn'))"
    pg.evaluate("document.querySelector('#sh .sheet').scrollTop=300")
    put_talk(fb, mia, L + [('a', 'Uno nuevo', now)], 'u')
    wait(pg, shows('Uno nuevo'), 12000)
    pg.wait_for_timeout(350)
    t, p1 = pg.evaluate(TALK), pg.evaluate(PILL)
    pg.click('#tkn')
    wait(pg, "document.getElementById('tkn').hidden")
    pg.wait_for_timeout(500)
    u = pg.evaluate(TALK)
    check('leyendo lo de antes, un mensaje nuevo no mueve la página: lo dice un aviso, que lleva hasta él y se quita', t['y'] == 300 and t['end'] > 300 and p1 == [True, 'Mensaje nuevo'] and u['end'] <= 1, [t['y'], t['end'], p1, u['end']])
    # lo que se mueve con un mensaje nuevo
    MOVES = "document.getAnimations().filter(a=>a.effect.target&&a.effect.target.closest('#talk,#tkb')&&!a.animationName&&!a.transitionProperty).map(a=>a.effect.target.id||a.effect.target.className)"
    old = pg.evaluate("[...document.querySelectorAll('#talk .talk-msg')].slice(0,-1).map(e=>e.__v=1).length")
    pg.fill('#tkt', 'Hecho')
    m1 = pg.evaluate("(document.querySelector('.talk-send').click(),%s)" % MOVES)
    wait(pg, shows('Enviado'))
    pg.wait_for_timeout(350)
    keep = pg.evaluate("[...document.querySelectorAll('#talk .talk-msg')].filter(e=>e.__v).length")
    t = pg.evaluate(TALK)
    check('al enviar, la conversación sube y el mensaje entra; los demás no se pintan otra vez', m1 == ['talk', 'talk-msg own end'] and keep == old and t['m'][-1] == [True, 'Hecho'] and t['end'] <= 1, [m1, keep, old, t['end']])
    c.close()
    c, pg = k.phone(mia, reduced_motion='reduce')
    k.chat(pg)
    pg.fill('#tkt', 'Otro')
    m2 = pg.evaluate("(document.querySelector('.talk-send').click(),%s)" % MOVES)
    check('con las animaciones reducidas, nada se mueve', m2 == [] and pg.evaluate(TALK)['end'] <= 1, m2)
    c.close()
    put_talk(fb, mia, [('u', 'Entra en https://ejemplo.com/malo', now)], 'a')
    c, pg = k.phone(adm)
    t = k.admin_chat(pg, '@mia_2')
    check('la dirección que manda un usuario, a la administración le sale como texto', t['m'] == [[False, 'Entra en https://ejemplo.com/malo']] and pg.evaluate("!document.querySelector('#talk a')"), t['m'])
    c.close()
    fb.docs.pop('chats/' + mia['uid'], None)


def legal(k, mia):
    print('Los textos legales')
    LEGAL = "(s=>s.innerText.replace(/\\s+/g,' '))(document.getElementById('sh'))"
    for lang, terms, privacy in (
            ('es', ['25 de diciembre de 2026 · Versión 1.0.5', 'Correo electrónico: ' + MAIL, 'por el chat, en Perfil → Contacto'],
             ['31 de diciembre de 2026 · Versión 1.0.8', 'Contacto de privacidad: ' + MAIL, 'guardamos en la nube los mensajes de la conversación', 'lo que escribas en el chat de Contacto, para contestarte',
              'buzón de contacto de StrataFit', 'como máximo los 200 últimos mensajes', 'avisos enviados y chat de Contacto)']),
            ('en', ['December 25, 2026 · Version 1.0.5', 'Email: ' + MAIL, 'through the chat, in Profile → Contact'],
             ['December 31, 2026 · Version 1.0.8', 'Privacy contact: ' + MAIL, 'we keep the messages of the conversation in the cloud', 'what you write in the Contact chat, in order to reply to you',
              'StrataFit’s contact mailbox', 'At most the last 200 messages are kept', 'reports sent, and Contact chat)'])):
        c, pg = k.phone(mia, lang=lang)
        check('quien aceptó las condiciones de antes entra sin aceptarlas otra vez (%s)' % lang, pg.evaluate("!document.getElementById('lgw')"))
        for kind, want in (('terms', terms), ('privacy', privacy)):
            pg.evaluate("A.openLegal(0,{dataset:{v:'%s'}})" % kind)
            wait(pg, "/202\\d/.test(document.getElementById('sh').innerText)")
            pg.wait_for_timeout(300)
            text = pg.evaluate(LEGAL)
            check('%s, en %s: el correo y el chat' % ('el Aviso legal' if kind == 'terms' else 'la Política de privacidad', lang), all(x in text for x in want), [x for x in want if x not in text])
        c.close()


def english(k, mia, adm):
    print('En inglés y en una pantalla estrecha')
    fb = k.fb
    now = int(time.time() * 1000)
    put_talk(fb, mia, [('u', 'Descanso', now - 60000), ('a', 'https://ejemplo.com/' + 'unapalabralarguisima' * 6, now - 50000)], 'u')
    for lang in ('en', 'es'):
        c, pg = k.phone(mia, lang=lang, w=320, h=568)
        k.profile(pg)
        cut = pg.evaluate("[...document.querySelectorAll('#app .contact-mail,#app [data-a=openChat]')].filter(e=>e.scrollWidth>e.clientWidth+1).length+(document.documentElement.scrollWidth>innerWidth?10:0)")
        mail = pg.evaluate("document.querySelector('.contact-mail small').innerText.replace(/\\s+/g,'')")
        e = k.entry(pg)
        t = k.chat(pg)
        fb.set_offline(c, True)
        k.send(pg, 'Descanso')
        pg.wait_for_timeout(500)
        t2 = pg.evaluate(TALK)
        fb.set_offline(c, False)
        check('en 320 px nada se sale: ni Contacto, ni una palabra larguísima, ni el aviso de sin conexión (%s)' % lang, cut == 0 and mail == MAIL and e['wide'] == 0 and t['wide'] == 0 and t2['wide'] == 0, [cut, mail, e, t['wide'], t2['wide']])
        if lang == 'en':
            miss = pg.evaluate('[...window.__i18nMiss]')
            check('el chat es con «Technical support»', e['row'][0] == 'Technical support', e)
            check('los mensajes salen como se escribieron, también «Descanso», que es una frase de la app', t['m'][0] == [True, 'Descanso'] and t['who'] == ['You:', 'Technical support:'], t)
            check('y lo demás, traducido', t2['small'] == ["Only you and the app's admin can read this. We'll never ask for your password.", "Offline: it will be sent when you're back online. Retry"]
                  and not [x for x in miss if re.search(r'mensaje|chat|correo|conversaci|contest|enviar', x, re.I)], [t2['small'], miss])
        c.close()
    c, pg = k.phone(adm, lang='en', w=320, h=568)
    e = k.entry(pg)
    miss = pg.evaluate('[...window.__i18nMiss]')
    check('la página de antes de entrar, en inglés', e['go'] == 'Start Chat' and e['says'] == "Write to us and we'll reply here." and e['wide'] == 0 and not [x for x in miss if re.search(r'chat|habla|escr', x, re.I)], [e, miss])
    L = k.list(pg)
    check('la administración, en inglés', L == [['@mia_2', 'You: https://ejemplo.com/' + 'unapalabralarguisima' * 6, '']] and 'Messages' in pg.inner_text('#sh h1') and pg.evaluate("(p=>p.scrollWidth-p.clientWidth)(document.querySelector('#sh .sheet'))") == 0, L)
    c.close()
    fb.docs.pop('chats/' + mia['uid'], None)


def main(path, prod):
    fb = emulator() if EMU else Fake()
    with sync_playwright() as p:
        b = launch(p)
        k = Phones(b, fb, path)
        mia, adm = fb.account('mia_2', email='mia@example.com'), fb.account('Jefa_1', role='admin')
        core(k, mia, adm)
        if not EMU:
            fb.calls.clear()
            leo = fb.account('Bea_6')
            published(k, leo, adm, prod)
            profile_page(k, mia)
            entrance(k, mia)
            notices(k, mia, adm)
            offline(k, mia, leo)
            erase(k)
            keyboard(k, mia)
            long_talk(k, mia, adm)
            legal(k, mia)
            english(k, mia, adm)
        b.close()
    check('sin errores de página', not errs, errs[:5])
    print('\n%d correctas, %d fallos' % (len(passes), len(fails)))
    sys.exit(1 if fails else 0)


if __name__ == '__main__':
    out = os.path.join(ROOT, 'dist', *(['emu', 'pruebas'] if EMU else ['pruebas']), 'index.html')
    main(sys.argv[1] if len(sys.argv) > 1 else out, sys.argv[2] if len(sys.argv) > 2 else os.path.join(ROOT, 'dist', 'stratafit.html'))
