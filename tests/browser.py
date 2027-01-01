"""Navegador y dirección de la app para las pruebas.

Motor: variable de entorno SF_BROWSER = chromium (por defecto) | webkit (el motor de Safari, el del iPhone) | firefox.
Letra: SF_FONT="DejaVu Sans" pone esa letra en toda la app. El ancho de los textos cambia de un sistema a otro (San Francisco
en el iPhone, Roboto en Android, DejaVu en los ordenadores de GitHub, que es de las más anchas) y nada debe depender de él:
sirve para repetir aquí lo que falla allí.
Dirección: todo se sirve por HTTP desde su carpeta, como en GitHub Pages: el paquete (dist/app, con sw.js al lado), porque
sus módulos ES no cargan desde file://, y también el archivo único (con file://, WebKit no guarda datos, y Chromium a veces
abre la página recargada con el almacenamiento vacío). SF_HTTP=0 abre el archivo único como archivo, con Chromium.

Día: SF_DAYS=3 abre la app como si hoy fuera dentro de 3 días (también con números negativos): la semana de la cuenta de prueba
cambia con el día, y una prueba no puede depender de en cuál se pasa. Para las pruebas que no comparan con la fecha de Python.

Errores de página: en WebKit, el aviso de una lectura de Blob cortada por una recarga no llega a quien los escucha
(BLOB_NOISE); y el que deja cada captura lo descarta capture.

Idioma: las pruebas abren la app con el navegador en español (new_context lo pone si la prueba no pide otro). La del inglés
(tests/english.py) lo pide en inglés. SF_LOCALE=en-US abre en inglés cualquier prueba que no mire los textos: la de los tamaños
de pantalla (tests/layout.py) se pasa así también, porque en inglés los textos miden otra cosa.

La app lee de IndexedDB los entrenos, el historial y las comidas antes de pintar nada, y los guarda allí sin esperar
(core/persist, I-04). Por eso, en todas las pruebas, page.goto y page.reload esperan antes a que lo guardado quede escrito
(savesDone) y, después, a que la app termine de arrancar (window.__ffready). En otras páginas no esperan nada.
"""
import datetime, os, re, json, threading, functools, http.server, gc, signal, time, traceback
from greenlet import greenlet
from playwright.sync_api import Page, Browser

ENGINE = os.environ.get('SF_BROWSER', 'chromium')
HTTP = os.environ.get('SF_HTTP', '1') != '0' or ENGINE != 'chromium'
FONT = os.environ.get('SF_FONT', '')
LOCALE = os.environ.get('SF_LOCALE', 'es-ES')
DAYS = int(os.environ.get('SF_DAYS') or 0)
# el reloj de la página, adelantado DAYS días: un Date con el mismo prototipo (instanceof sigue valiendo), solo con otro «ahora». Sus funciones no
# son enumerables, como las del de verdad: el reloj de Playwright (page.clock) copia encima del suyo las que lo son, y se quedaba parado
DAYS_SRC = "(function(){var N=%d*864e5,D=Date,p=function(v){return{value:v,writable:true,configurable:true}};function F(){return new.target?Reflect.construct(D,arguments.length?arguments:[D.now()+N],new.target):new D(D.now()+N).toString()}F.prototype=D.prototype;F.prototype.constructor=F;Object.defineProperties(F,{now:p(function(){return D.now()+N}),parse:p(D.parse),UTC:p(D.UTC)});window.Date=F})()"
DAYS_JS = DAYS_SRC % DAYS
# la letra pedida, puesta con una hoja de estilo creada desde el código (la CSP de la app no deja añadir una etiqueta <style>)
FONT_JS = "addEventListener('DOMContentLoaded',()=>{try{const s=new CSSStyleSheet();s.replaceSync(%s);document.adoptedStyleSheets=[...document.adoptedStyleSheets,s]}catch(e){}})" % json.dumps('*{font-family:"%s" !important}' % FONT)


def _where(*_):
    """Al pararla tests/run.sh por tardar demasiado (SIGTERM): en qué línea de la prueba estaba. Playwright deja la prueba en un hilo ligero (greenlet) mientras
    espera al navegador, y una traza normal solo enseña el suyo. Después, un momento para que Playwright cierre el navegador."""
    print('Parada a mitad, en:', flush=True)
    here = os.path.dirname(os.path.abspath(__file__))
    for g in [x for x in gc.get_objects() if isinstance(x, greenlet) and x.gr_frame]:
        for f in traceback.extract_stack(g.gr_frame):
            if os.path.dirname(os.path.abspath(f.filename)) == here:
                print('  %s:%d, %s: %s' % (os.path.basename(f.filename), f.lineno, f.name, f.line), flush=True)
    time.sleep(3)
    os._exit(143)


signal.signal(signal.SIGTERM, _where)


def on_day(day):
    """El reloj de la página en `day` ('2026-12-23'), a la hora que sea: para una prueba con fechas fijas, que si no fallaría al cambiar de año (la app dice el
    año de una fecha solo si no es el de ahora). Se pone en el contexto, con add_init_script."""
    return DAYS_SRC % ((datetime.date.fromisoformat(day) - datetime.date.today()).days - DAYS)


def launch(p, sound=False):
    """Abre el navegador elegido. sound=True permite sonar sin gesto del usuario (solo hace falta y existe en Chromium)."""
    args = ['--autoplay-policy=no-user-gesture-required'] if sound and ENGINE == 'chromium' else []
    return getattr(p, ENGINE).launch(args=args)


class _Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def app_url(path):
    """Dirección para abrir el archivo `path`: file:// o, si toca, un servidor HTTP local de su carpeta (vive lo que la prueba)."""
    path = os.path.abspath(path)
    if not HTTP and not is_package(path):
        return 'file://' + path
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(_Quiet, directory=os.path.dirname(path)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return 'http://127.0.0.1:%d/%s' % (srv.server_address[1], os.path.basename(path))


def is_package(path):
    """¿Es el index.html del paquete (con su sw.js al lado)?"""
    return os.path.exists(os.path.join(os.path.dirname(os.path.abspath(path)), 'sw.js'))


def app_code(path):
    """Todo el código de la app que abre `path`, como texto: la página y, si va partida (el paquete y la versión de pruebas), sus js/."""
    d = os.path.join(os.path.dirname(os.path.abspath(path)), 'js')
    files = [path] + ([os.path.join(d, f) for f in sorted(os.listdir(d))] if is_package(path) and os.path.isdir(d) else [])
    return '\n'.join(open(f, encoding='utf-8').read() for f in files)


def context_opts(path):
    """Opciones del contexto: por HTTP, el archivo único va sin service worker (no hay sw.js a su lado). La versión de pruebas sí lo
    tiene, pero sus pruebas van sin él: contestan ellas a la red, y lo que pide un service worker no pasa por sus rutas. El suyo lo mira
    tests/paquete.py."""
    if HTTP and (not is_package(path) or os.path.basename(os.path.dirname(os.path.abspath(path))) == 'pruebas'):
        return {'service_workers': 'block'}
    return {}


def capture(page, errs, take):
    """La captura que hace `take` (una función), para mirar lo pintado con la consola vigilada (`errs`). En WebKit, Playwright mete y quita una
    hoja de estilos vacía en cada captura (para acompasar las animaciones) y la política de seguridad de la app la rechaza con un aviso en
    la consola: ese aviso, y solo ese, se descarta si llega durante la captura, y también su bloqueo, que tests/init.js apunta en
    window.__csp («style-src-elem inline»). Lo que la app pinte con estilos en línea lo sigue viendo tests/security.py."""
    n = len(errs)
    k = page.evaluate("(window.__csp || []).length")
    png = take()
    page.wait_for_timeout(80)
    errs[n:] = [e for e in errs[n:] if 'Refused to apply a stylesheet' not in e]
    page.evaluate("k => { const c = window.__csp || []; window.__csp = c.slice(0, k).concat(c.slice(k).filter(x => !/^style-src(-elem)? inline/.test(x))); }", k)
    return png


def _quiet(page, expr):
    """Evalúa expr en la página si se puede (si la página no es la app, o está cambiando, no pasa nada)."""
    try:
        return page.evaluate(expr)
    except Exception:
        return None


def _settled(nav):
    """page.goto / page.reload que antes esperan a lo pendiente de guardar y después a que la app arranque. Lo pendiente incluye
    lo que la app guarda al cerrarse (el repaso de core/persist, al recibir «pagehide»): se le pide antes de salir y se espera
    a que quede escrito. Si no, empieza al cerrarse la página y termina con la nueva ya abierta, que entonces se recarga sola
    (core/boot, savedByPredecessor) en mitad de la prueba."""
    def run(self, *a, **k):
        _quiet(self, "window.savesDone ? (window.dispatchEvent(new Event('pagehide')), savesDone()) : null")
        r = nav(self, *a, **k)
        _quiet(self, 'window.__ffready || null')
        return r
    return run


# Firefox (Gecko) da '' al leer innerText de #sh, la capa de las hojas y páginas: mide 0 de alto y su contenido va con posición
# fija. Las páginas de dentro (.sheet) sí lo dan. Como las pruebas leen «lo que se ve en la hoja» con #sh, en Firefox se lee de sus
# hijos. Y, leído justo después de cambiar la página, Gecko da el texto sin lo que se acaba de añadir, que aún no ha colocado (en
# el entreno rápido, sin la frase que sale al elegir «Peso corporal», ni lo de debajo): por eso antes se pide su alto
# (offsetHeight), que lo coloca, como lo ve quien usa la app. La app no usa innerText: es solo cómo miran las pruebas.
GECKO_TEXT_JS = """(() => { const d = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'innerText');
  Object.defineProperty(HTMLElement.prototype, 'innerText', { configurable: true, set(v) { d.set.call(this, v); },
    get() { void this.offsetHeight; const t = d.get.call(this); return t || this.id != 'sh' ? t : [...this.children].map(c => d.get.call(c)).filter(Boolean).join('\\n'); } }); })()"""


# El WebKit de Linux, el de Playwright, se queda parado para siempre si se suelta un vídeo a medio cargar: el hilo principal espera un cerrojo dentro de
# GStreamer, la biblioteca con la que pone los vídeos en Linux (Safari usa la de Apple). Las pruebas abren y cierran las fichas de los ejercicios más deprisa que
# nadie, y dos se colgaron así (docs/tecnica/pruebas.md, «En GitHub»). Aquí, soltar un vídeo (load sin fuente, extras/animaciones/reproductor) espera a que haya
# cargado, o fallado; lo demás pasa en el acto, como siempre: se para, pierde la fuente y sale de la página.
WEBKIT_VIDEO_JS = """(() => { const P = HTMLMediaElement.prototype, load = P.load;
  P.load = function () {
    if (this.hasAttribute('src') || this.error || this.readyState > 1 || this.networkState != 2) return load.call(this);
    let left = 1; const go = () => { if (left-- > 0) setTimeout(() => load.call(this), 150); };
    this.addEventListener('loadeddata', go); this.addEventListener('error', go); setTimeout(go, 8000); }; })()"""


# reCAPTCHA Enterprise en las pruebas. Con App Check configurado (cloud/config), la app carga reCAPTCHA de Google antes de hablar
# con Firebase, y en las pruebas no se sale a internet. Hay dos sustitutos:
#  · RECAPTCHA_INIT, en todas las páginas: cuando la app va a añadir el <script> de reCAPTCHA, no se añade; se le da uno de
#    mentira y se le avisa de que ha cargado. Y el cambio de su token por el de App Check falla como sin conexión, salvo que la
#    prueba traiga su Firebase de prueba (window.__sfNet). Sin rutas de Playwright: en Firefox, un contexto con rutas ya no
#    abre sin conexión una página que sirve su service worker (tests/deploy.py).
#  · recaptcha_route, para la prueba de App Check (tests/cloud.py, que lo pide con window.__sfRecaptchaNet y c.route(RECAPTCHA,
#    recaptcha_route)): el <script> se pide de verdad y lo contesta esta ruta con un reCAPTCHA que hace lo que el de Google le
#    pide a la CSP de la app (build.py): trae su código de gstatic, pone su sello (sin estilo propio: la CSP no admite estilos en
#    línea) con su marco dentro y avisa a su servidor.
# Los dos dejan en window.__rc con qué clave y acción se pidió el último token.
#  · Y un tercero, para cuando reCAPTCHA no llega (sin conexión, un bloqueador): con window.__sfRecaptchaFail, el <script> se
#    añade a la página sin su dirección (no sale a internet) y recibe el mismo evento «error» que si no hubiera cargado, que
#    es lo que ven la app y la pantalla de error de index.html. window.__rcFail cuenta las veces. Sin rutas, como el primero.
RECAPTCHA_INIT = """(function(){try{
var add=Node.prototype.appendChild;
Node.prototype.appendChild=function(n){
 if(window.__sfRecaptchaFail&&n&&n.tagName==='SCRIPT'&&/^https:\\/\\/www\\.google\\.com\\/recaptcha\\//.test(n.src||'')){
  var u=n.src;n.removeAttribute('src');Object.defineProperty(n,'src',{get:function(){return u},configurable:true});
  add.call(this,n);window.__rcFail=(window.__rcFail||0)+1;
  Promise.resolve().then(function(){n.dispatchEvent(new Event('error'))});
  return n}
 if(!window.__sfRecaptchaNet&&n&&n.tagName==='SCRIPT'&&/^https:\\/\\/www\\.google\\.com\\/recaptcha\\//.test(n.src||'')){
  window.grecaptcha={enterprise:{ready:function(f){f()},execute:function(k,o){window.__rc=[k,o&&o.action];return Promise.resolve('rc-tok')}}};
  Promise.resolve().then(function(){if(n.onload)n.onload()});
  return n}
 return add.apply(this,arguments)};
var f=window.fetch;
if(f)window.fetch=function(u){if(!window.__sfNet&&/content-firebaseappcheck\\.googleapis\\.com/.test(String(u&&u.url||u)))return Promise.reject(new TypeError('Failed to fetch'));return f.apply(this,arguments)};
}catch(e){}})();"""
RECAPTCHA = re.compile(r'^https://(www\.google\.com|recaptcha\.google\.com|www\.gstatic\.com)/recaptcha/')
RECAPTCHA_JS = """(function(){var loaded=null;
window.grecaptcha={enterprise:{
 ready:function(f){loaded=loaded||new Promise(function(res){var s=document.createElement('script');s.src='https://www.gstatic.com/recaptcha/releases/prueba/recaptcha__es.js';s.onload=s.onerror=res;document.head.appendChild(s)});loaded.then(f)},
 execute:function(key,o){window.__rc=[key,o&&o.action];
  if(!document.querySelector('.grecaptcha-badge')){var d=document.createElement('div');d.className='grecaptcha-badge';var fr=document.createElement('iframe');fr.src='https://www.google.com/recaptcha/enterprise/anchor?k='+encodeURIComponent(key);fr.width=256;fr.height=60;d.appendChild(fr);document.body.appendChild(d)}
  var tok=function(){return 'rc-tok'};
  return fetch('https://www.google.com/recaptcha/enterprise/clr?k='+encodeURIComponent(key),{method:'POST',body:'x'}).then(tok,tok)}}};
})();"""


def recaptcha_route(route):
    """Contesta a reCAPTCHA de prueba: su script, el código que trae de gstatic, su marco y sus avisos."""
    u = route.request.url
    if '/enterprise.js' in u:
        return route.fulfill(content_type='application/javascript', body=RECAPTCHA_JS)
    if u.endswith('.js'):
        return route.fulfill(content_type='application/javascript', body='/* reCAPTCHA de prueba */')
    if '/anchor' in u:
        return route.fulfill(content_type='text/html', body='<!doctype html><title>reCAPTCHA de prueba</title>')
    return route.fulfill(content_type='text/plain', body='ok', headers={'access-control-allow-origin': '*'})


def no_library(context):
    """La Librería de alimentos (Supabase, solo en la versión de pruebas), sin contestar: para las pruebas que abren todas las
    pantallas y no traen un Supabase de prueba. Sin esto, llamarían al de verdad con una sesión inventada."""
    context.route(re.compile(r'^https://[a-z0-9]+\.supabase\.co/'), lambda r: r.abort())


def _with_setup(make):
    """browser.new_context que prepara cada página del contexto: con SF_DAYS, adelanta su reloj; con SF_FONT, pone esa letra; en Firefox, lee bien el texto de las
    hojas; en WebKit, suelta los vídeos sin colgarse; y reCAPTCHA, siempre de prueba. El idioma del navegador es el español salvo que la prueba pida otro (locale): la app
    se pone en el idioma del móvil, y el de Playwright, si no se dice, es el inglés."""
    def run(self, *a, **k):
        k.setdefault('locale', LOCALE)
        c = make(self, *a, **k)
        if DAYS:
            c.add_init_script(DAYS_JS)
        if FONT:
            c.add_init_script(FONT_JS)
        if ENGINE == 'firefox':
            c.add_init_script(GECKO_TEXT_JS)
        if ENGINE == 'webkit':
            c.add_init_script(WEBKIT_VIDEO_JS)
        c.add_init_script(RECAPTCHA_INIT)
        return c
    return run


# Lo que WebKit apunta como error de JavaScript cuando la página se recarga o se cierra con la lectura de un Blob a medias (la
# app guarda cada miniatura de figura en el móvil leyendo su imagen: extras/pictures, keep): «Cannot load blob:http://…/<uuid>
# due to access control checks.». Playwright lo da como error de página, partido por su primer «:» («ttp://…/<uuid> due to
# access control checks.»). No es un error del código: la lectura se pierde con la página y esa miniatura se dibuja otra vez
# la próxima (que se guardan y se leen lo comprueba tests/figures.py). Solo vale para la dirección de un Blob, cuya ruta es
# un UUID: un fallo de red de verdad lleva otra dirección y sigue contando.
BLOB_NOISE = re.compile(r'\S*://[^/\s]+/[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12} due to access control checks\.?\s*$', re.I)


def _without_noise(on):
    """page.on que, en WebKit, no pasa a quien escucha los errores de página el aviso de una lectura de Blob cortada."""
    def run(self, event, f):
        if event == 'pageerror' and ENGINE == 'webkit':
            listener = f
            f = lambda e: None if BLOB_NOISE.search(str(e)) else listener(e)
        return on(self, event, f)
    return run


def _page_text(self, selector, **k):
    """page.inner_text en Firefox: Playwright lo lee en un contexto aparte, donde no vale el arreglo de GECKO_TEXT_JS (y el texto
    de #sh sale vacío o a medias). Se lee en la página, esperando a que el elemento exista como hace Playwright."""
    for _ in range(50):
        r = self.evaluate("s => { const e = document.querySelector(s); return e ? [e.innerText] : null; }", selector)
        if r:
            return r[0]
        self.wait_for_timeout(100)
    raise AssertionError('no existe ' + selector)


if not getattr(Page, '_ff_settled', False):
    Page.goto = _settled(Page.goto)
    Page.reload = _settled(Page.reload)
    Browser.new_context = _with_setup(Browser.new_context)
    Page.on = _without_noise(Page.on)
    if ENGINE == 'firefox':
        Page.inner_text = _page_text
    Page._ff_settled = True
