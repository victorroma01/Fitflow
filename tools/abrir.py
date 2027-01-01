#!/usr/bin/env python3
"""StrataFit: abre la app en este ordenador con una cuenta de prueba y datos inventados, para ver lo que se está programando. No habla
con Firebase ni con Supabase, así que no hace falta ninguna clave ni se toca ningún dato de verdad.

  python3 tools/abrir.py               la app publicada
  python3 tools/abrir.py --pruebas     la versión de pruebas (pruebas/README.md)
  python3 tools/abrir.py --puerto 9000

Compila si hace falta y sirve la app en http://localhost:8123. Al recargar la página, si algo de src/ o de pruebas/ ha cambiado, la
compila otra vez; si la compilación falla, la página enseña el error. Los cambios que se hagan en la app se quedan en ese navegador:
para empezar de cero, borra los datos del sitio. Lo que necesita la nube (entrar, sincronizar, la Librería de Supabase) no se puede ver
así: para eso están el emulador de Firebase (build.py --emulador) y las pruebas.

La cuenta y los datos son los de las pruebas automáticas (tests/init.js, tests/seed.js y tests/extra.js)."""
import argparse
import http.server
import os
import re
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# lo que, si cambia, obliga a compilar otra vez
SOURCES = ('src', 'pruebas', 'build.py', 'CHANGELOG.md', 'CHANGELOG.en.md', 'static')


def built(tests):
    """El archivo que se sirve y la orden que lo compila."""
    if tests:
        return os.path.join(ROOT, 'dist', 'pruebas', 'index.html'), [sys.executable, 'build.py', '--pruebas']
    return os.path.join(ROOT, 'dist', 'stratafit.html'), [sys.executable, 'build.py', '--only', 'single']


def newest(path):
    """Cuándo se cambió por última vez `path` (una carpeta: lo más nuevo de dentro)."""
    if not os.path.isdir(path):
        return os.path.getmtime(path) if os.path.exists(path) else 0
    return max([os.path.getmtime(path)] + [os.path.getmtime(os.path.join(d, f)) for d, _, files in os.walk(path) for f in files])


def refresh(out, cmd):
    """Compila si hace falta. Devuelve '' o, si falla, lo que ha dicho la compilación."""
    if os.path.exists(out) and os.path.getmtime(out) >= max(newest(os.path.join(ROOT, s)) for s in SOURCES):
        return ''
    print('Compilando…', flush=True)
    r = subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True)
    print('Hecho' if not r.returncode else 'La compilación ha fallado (el error, en la página)', flush=True)
    return (r.stdout + r.stderr).strip() or 'La compilación ha fallado' if r.returncode else ''


def account_js():
    """La sesión de prueba, antes de que cargue la app; y, la primera vez, los datos inventados."""
    rd = lambda n: '\n'.join(l for l in open(os.path.join(ROOT, 'tests', n), encoding='utf-8').read().split('\n') if not l.startswith('//'))
    return rd('init.js') + '''
// ni service worker (al recargar tiene que salir lo que se acaba de compilar, y no lo guardado) ni reCAPTCHA, que solo funciona en la
// dirección de la app
delete Navigator.prototype.serviceWorker;
const add = Node.prototype.appendChild;
Node.prototype.appendChild = function (n) {
  if (!n || n.tagName != 'SCRIPT' || !/recaptcha/.test(n.src)) return add.apply(this, arguments);
  n.removeAttribute('src');
  queueMicrotask(() => n.dispatchEvent(new Event('error')));
  return n;
};
addEventListener('load', async () => {
  await window.__ffready;
  if (localStorage.getItem('abrir-datos')) return;
  %s;
  %s;
  await flushState();
  localStorage.setItem('abrir-datos', '1');
  location.reload();
});''' % (rd('seed.js').strip().rstrip(';'), rd('extra.js').strip().rstrip(';'))


def page(out):
    """La app compilada, con la cuenta de prueba delante de su código (y permitida en su política de seguridad)."""
    t = open(out, encoding='utf-8').read()
    t, n = re.subn(r"(script-src )", r"\1'self' ", t, count=1)
    i = t.find('<script')
    if n != 1 or i < 0:
        raise RuntimeError('la página compilada no es como se espera')
    return t[:i] + '<script src="/cuenta-de-prueba.js"></script>' + t[i:]


def server(tests, port):
    out, cmd = built(tests)

    class Handler(http.server.SimpleHTTPRequestHandler):
        def __init__(self, *a, **k):
            super().__init__(*a, directory=os.path.dirname(out), **k)

        def send(self, text, kind, code=200):
            data = text.encode('utf-8')
            self.send_response(code)
            self.send_header('Content-Type', kind + '; charset=utf-8')
            self.send_header('Content-Length', str(len(data)))
            self.send_header('Cache-Control', 'no-store')
            self.end_headers()
            self.wfile.write(data)

        def do_GET(self):
            path = self.path.split('?')[0]
            if path == '/cuenta-de-prueba.js':
                return self.send(account_js(), 'text/javascript')
            if path in ('/', '/index.html'):
                bad = refresh(out, cmd)
                return self.send(bad, 'text/plain', 500) if bad else self.send(page(out), 'text/html')
            return super().do_GET()

        def log_message(self, *a):
            pass

    return http.server.ThreadingHTTPServer(('127.0.0.1', port), Handler)


def main():
    ap = argparse.ArgumentParser(description='Abre la app en este ordenador con una cuenta de prueba y datos inventados.')
    ap.add_argument('--pruebas', action='store_true', help='la versión de pruebas')
    ap.add_argument('--puerto', type=int, default=8123)
    a = ap.parse_args()
    srv = server(a.pruebas, a.puerto)
    print('%s, con una cuenta de prueba: http://localhost:%d  (Ctrl+C para parar)' % ('La versión de pruebas' if a.pruebas else 'La app', srv.server_address[1]), flush=True)
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        print()


if __name__ == '__main__':
    main()
