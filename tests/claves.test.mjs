/* StrataFit · que el repositorio no lleve claves (docs/tecnica/backend.md, «La clave web de Firebase»), como mira el secret
   scanning de GitHub: ni una clave de API de Google (la web de Firebase la pone build.py al compilar, del secreto
   FIREBASE_API_KEY; en el código solo va su marca) ni una clave privada (la de la cuenta de servicio solo existe como el secreto
   FIREBASE_SERVICE_ACCOUNT). Mira los archivos que sigue git, línea a línea, sin las imágenes ni las fuentes.
   Lo que encuentra sale con su archivo y su línea, nunca con la clave. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const BINARY = /\.(png|jpe?g|webp|gif|ico|woff2?|ttf|otf|pdf|zip|gz)$/i;
const PATTERNS = [
  ['clave de API de Google', /AIza[0-9A-Za-z_-]{35}/],
  ['clave privada', /-----BEGIN (?:RSA |EC |OPENSSH |ENCRYPTED )?PRIVATE KEY-----/]
];

test('ningún archivo del repositorio lleva una clave de API de Google ni una clave privada', t => {
  let files;
  try {
    files = execFileSync('git', ['ls-files', '-z'], { cwd: ROOT }).toString().split('\0').filter(Boolean);
  }
  catch (e) {
    t.skip('sin git: no hay archivos que mirar');
    return;
  }
  const found = [];
  for (const f of files.filter(f => !BINARY.test(f))) {
    let text;
    try {
      text = readFileSync(join(ROOT, f), 'utf8');
    }
    catch (e) {
      continue;
    }
    text.split('\n').forEach((line, n) => {
      for (const [what, re] of PATTERNS)
        if (re.test(line))
          found.push(f + ':' + (n + 1) + ' (' + what + ')');
    });
  }
  assert.deepEqual(found, [], 'hay claves en el repositorio (quítalas: docs/tecnica/backend.md, «La clave web de Firebase»):\n' + found.join('\n'));
});

test('la app y las herramientas toman la clave web del secreto, por su marca', () => {
  const read = f => readFileSync(join(ROOT, f), 'utf8');
  assert.ok(read('src/js/cloud/config.js').includes("apiKey: '@@FIREBASE_API_KEY@@'"), 'cloud/config: la marca de la clave web');
  const build = read('build.py');
  assert.ok(build.includes("FIREBASE_KEY_MARK = '@@FIREBASE_API_KEY@@'") && build.includes("os.environ.get('FIREBASE_API_KEY'"), 'build.py: la clave, de FIREBASE_API_KEY');
  assert.ok(read('.gitignore').split('\n').includes('.firebase-api-key'), '.gitignore: .firebase-api-key');
  const flow = read('.github/workflows/pruebas.yml');
  assert.equal((flow.match(/FIREBASE_KEY_REQUIRED: '1'/g) || []).length, 2, 'pruebas.yml: lo que se publica (el paquete y la versión de pruebas), con la clave de verdad');
});
