/* StrataFit: los flujos de GitHub Actions, sin lanzarlos. El repositorio es público y también lo es su registro; y varios flujos
   llevan la cuenta de servicio de Firebase, que lo puede todo en las cuentas y en sus datos. Por eso:
   - cada acción va fijada a su código exacto (un commit de 40 cifras, con su versión al lado): una etiqueta se puede mover;
   - los paquetes que se instalan llevan versión exacta y, donde está la cuenta de servicio, además sus huellas
     (tools/admin/package-lock.json, con npm ci) y sin ejecutar lo que traigan para instalarse (--ignore-scripts);
   - cada flujo dice qué puede hacer su token (permissions), y no se queda guardado con el código (persist-credentials: false),
     donde lo podría leer cualquier paquete de las pruebas; y lo que se lanza con la cuenta de servicio sale solo de main;
   - lo que se escribe al lanzar un flujo no va pegado en el código de un paso; y el usuario de una cuenta, además, ni en el
     nombre del trabajo ni en una variable de entorno, que quedan escritos en el registro (tools/admin/usuario.mjs).
     node --test tests/flujos.test.mjs */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { askedUser } from '../tools/admin/usuario.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const DIR = join(ROOT, '.github', 'workflows');
const flows = Object.fromEntries(readdirSync(DIR).filter(f => /\.ya?ml$/.test(f)).map(f => [f, readFileSync(join(DIR, f), 'utf8')]));
/* sin los comentarios de línea entera, que pueden nombrar lo que no se hace */
const code = f => flows[f].split('\n').filter(l => !/^\s*#/.test(l)).join('\n');
/* las órdenes de cada paso: las de una línea y las de varias («run: |») */
const steps = t => [...t.matchAll(/^( *)(?:- )?run: (?:\|\n((?:\1 {2,}.*\n|\s*\n)+)|(.+)$)/gm)].map(m => m[2] || m[3]);
/* «Desplegar reglas» aún va como antes: cambiar su archivo vuelve a desplegar las reglas de Firestore al fusionar en main
   (pruebas.yml), así que se pone al día junto con el próximo cambio de las reglas */
const LATER = ['firebase-reglas.yml'];
const all = Object.keys(flows), now = all.filter(f => !LATER.includes(f));

test('se ven los flujos', () => {
  assert.ok(all.length >= 8 && flows['pruebas.yml'] && LATER.every(f => flows[f]), all.join());
});

test('cada acción va fijada a su commit, con su versión al lado', () => {
  for (const f of now)
    for (const [, ref] of code(f).matchAll(/^\s*(?:- )?uses: (.+)$/gm))
      assert.match(ref, /^(\.\/\S+|[\w./-]+@[0-9a-f]{40} # v\d+\.\d+\.\d+)$/, f + ': ' + ref);
});

test('una misma acción, la misma versión en todos los flujos', () => {
  const seen = new Map();
  for (const f of now)
    for (const [, name, sha] of code(f).matchAll(/uses: ([\w.-]+\/[\w.-]+)[\w./-]*@([0-9a-f]{40})/g))
      seen.set(name, (seen.get(name) || new Set()).add(sha));
  assert.ok(seen.size >= 6);
  for (const [name, shas] of seen)
    assert.equal(shas.size, 1, name + ': ' + [...shas].join(' y '));
});

test('cada flujo dice qué puede hacer su token, y solo publicar pide escribir', () => {
  for (const f of all)
    assert.match(code(f), /^permissions:\n {2}contents: read$/m, f);
  for (const f of all.filter(f => f != 'pruebas.yml'))
    assert.doesNotMatch(code(f), /: write\b/, f);
});

test('el token no se queda guardado con el código que se baja', () => {
  for (const f of now) {
    const n = (code(f).match(/uses: actions\/checkout@/g) || []).length;
    const m = (code(f).match(/uses: actions\/checkout@[^\n]+\n {8}with:\n {10}persist-credentials: false\n/g) || []).length;
    assert.equal(m, n, f);
  }
});

test('los paquetes, con versión exacta; con la cuenta de servicio, con sus huellas y sin ejecutar nada al instalarse', () => {
  for (const f of now) {
    for (const [, line] of code(f).matchAll(/^\s*(?:- )?(?:run: )?(npm (?:install|i) --no-save .+)$/gm))
      for (const p of line.split(/\s+/).slice(2).filter(x => !x.startsWith('-')))
        assert.match(p, /@\d+\.\d+\.\d+$/, f + ': ' + p);
    if (code(f).includes('secrets.FIREBASE_SERVICE_ACCOUNT')) {
      assert.match(code(f), /npm ci --ignore-scripts [^\n]*--prefix tools\/admin/, f);
      assert.doesNotMatch(code(f), /npm (install|i) /, f);
    }
  }
  const lock = JSON.parse(readFileSync(join(ROOT, 'tools/admin/package-lock.json'), 'utf8'));
  const pkg = JSON.parse(readFileSync(join(ROOT, 'tools/admin/package.json'), 'utf8'));
  assert.match(pkg.dependencies['firebase-admin'], /^\d+\.\d+\.\d+$/);
  assert.equal(lock.packages['node_modules/firebase-admin'].version, pkg.dependencies['firebase-admin']);
  for (const [k, p] of Object.entries(lock.packages))
    if (k) {
      assert.match(p.resolved, /^https:\/\/registry\.npmjs\.org\//, k);
      assert.match(p.integrity, /^sha512-/, k);
    }
});

test('lo que cambia cuentas con la cuenta de servicio solo sale de main', () => {
  for (const f of all.filter(f => /^admin-/.test(f) || f == 'firebase-reglas.yml'))
    assert.match(code(f), /^ {4}if: github\.ref == 'refs\/heads\/main'$/m, f);
});

test('lo que se escribe al lanzar un flujo no va en el código de un paso, y el usuario, en ningún sitio que quede escrito', () => {
  for (const f of all) {
    const t = code(f);
    for (const cmd of steps(t))
      assert.doesNotMatch(cmd, /\$\{\{\s*(inputs|github\.event|github\.head_ref|github\.ref_name)\b/, f + ': ' + cmd);
    assert.doesNotMatch(t, /inputs\.usuario/, f);
  }
  for (const f of ['admin-contrasena.yml', 'admin-rol.yml'])
    assert.match(code(f), /run: node tools\/admin\/\w+\.mjs -( |$)/m, f);
});

test('el usuario: del argumento o, con «-», del archivo del evento, tapado en el registro', () => {
  const dir = mkdtempSync(join(tmpdir(), 'flujos-'));
  try {
    const ask = (arg, event) => {
      const lines = [], path = join(dir, 'event.json');
      if (event !== undefined)
        writeFileSync(path, event);
      return [askedUser(arg, { GITHUB_EVENT_PATH: event === undefined ? join(dir, 'no-esta.json') : path }, l => lines.push(l)), lines];
    };
    const of = usuario => JSON.stringify({ inputs: { usuario } });
    assert.deepEqual(ask('Ana'), ['Ana', []]);
    assert.deepEqual(ask(undefined), ['', []]);
    assert.deepEqual(ask('-', of(' Ana.P ')), ['Ana.P', ['::add-mask::Ana.P', '::add-mask::ana.p']]);
    assert.deepEqual(ask('-', of('ana')), ['ana', ['::add-mask::ana']]);
    /* un salto de línea no puede colar otra orden de GitHub */
    assert.ok(ask('-', of('ana\n::set-env name=X::1'))[1].every(l => !/[\r\n]/.test(l)));
    for (const bad of [of(''), '{}', 'no es json', undefined])
      assert.deepEqual(ask('-', bad), ['', []]);
  }
  finally {
    rmSync(dir, { recursive: true });
  }
});

test('ni el usuario ni quién administra salen en lo que escriben los scripts', () => {
  for (const f of ['contrasena.mjs', 'rol.mjs', 'firebase.mjs']) {
    const t = readFileSync(join(ROOT, 'tools/admin', f), 'utf8');
    for (const [call] of t.matchAll(/\b(?:console\.log|fail)\((?:[^()]|\([^()]*\))*\)/g))
      assert.doesNotMatch(call.replace(/'[^']*'/g, "''"), /\b(user|name|u|role)\b/, f + ': ' + call);
  }
});
