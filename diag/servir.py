"""Deja en diag/web las páginas compiladas (previa y pruebas), sin CSP, con la sesión inventada de las pruebas y el guion (driver.js), y las sirve."""
import http.server, os, re, shutil, sys, threading
root = os.path.dirname(os.path.abspath(__file__)); web = os.path.join(root, 'web'); port = 8123
shutil.rmtree(web, ignore_errors=True); os.makedirs(web)
shutil.copytree(os.path.join(root, '..', 'dist', 'pruebas'), os.path.join(web, 'pruebas'))
if os.path.isdir('/tmp/previa/dist/pruebas'): shutil.copytree('/tmp/previa/dist/pruebas', os.path.join(web, 'previa'))
ini = '\n'.join(l for l in open(os.path.join(root, '..', 'tests', 'init.js'), encoding='utf-8').read().split('\n') if not l.startswith('//'))
mark = "window.__t0=performance.now();Object.defineProperty(window,'__ffok',{set(v){window.__tok=window.__tok||performance.now()},get(){return window.__tok?1:undefined},configurable:true});"
head = '<script>' + mark + ini + "\ntry{localStorage.setItem('fflang','es')}catch(e){}\n(function(){const f=window.fetch;window.fetch=function(u){return /^https?:/.test(String(u&&u.url||u))&&!String(u&&u.url||u).startsWith(location.origin)?Promise.reject(new TypeError('sin red')):f.apply(this,arguments)}})()</script>"
for f in [x for x in ('pruebas/index.html', 'previa/index.html') if os.path.isfile(os.path.join(web, x))]:
    p = os.path.join(web, f); s = open(p, encoding='utf-8').read(); n = len(s)
    s = re.sub(r'<meta http-equiv="Content-Security-Policy"[^>]*>', '', s); assert len(s) < n, f
    s = s.replace('<head>', '<head>' + head, 1)
    open(p, 'w', encoding='utf-8').write(s + '<script>' + open(os.path.join(root, 'driver.js'), encoding='utf-8').read() + '</script>')
class H(http.server.SimpleHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'
    def log_message(self, f, *a): sys.stderr.write(f % a + '\n')
if '--solo' not in sys.argv:
    os.chdir(web)
    for n in range(40):
        srv = http.server.ThreadingHTTPServer(('127.0.0.1', port + n), H)
        threading.Thread(target=srv.serve_forever, daemon=n < 39).start()
