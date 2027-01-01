// Versión de pruebas (31-12-2026): los fallos de la app, que llegan solos (src/js/system/errores, README.md), sin navegador.
//   node --test tests/errores.test.mjs
// - Lo que se envía de un fallo no lleva nada de la persona: ni su usuario, ni su correo, ni lo que ha escrito, ni direcciones, ni identificadores.
// - Lo que dice qué ha fallado, sí: el sitio, el mensaje del navegador y por dónde iba el código.
// - Quedarse sin conexión o una extensión del navegador no son fallos de la app.
// - Los iguales van juntos, y cabe en lo que admiten las reglas de Firestore.
// - Lo que hace GitHub con ellos (tools/admin/fallos.mjs): juntar los de todos los móviles sin decir de quién son, y repartirlos en envíos.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { packErrors } from '../src/js/system/errores/limpiar.js';
import { groupFails, splitFails } from '../tools/admin/fallos.mjs';

/* un fallo, como lo apunta la app (core/errors), y lo que se envía de él */
const fail = (t, o = {}) => ({ t, w: 'guardar ff:logs', m: 'QuotaExceededError: The quota has been exceeded.', s: 'at x (https://ejemplo/c.js:1:2)', v: '1.0.4.3', ...o });
const sentOf = (o, names) => packErrors([fail(1, o)], names)[0];
const cleanText = (m, names) => sentOf({ m }, names).m;
const cleanStack = s => sentOf({ s }).s;

test('de un mensaje se quita lo que puede ser de la persona', () => {
  const names = ['Ana Pérez', 'ana_p', 'Mi rutina de los lunes', ''];
  const C = [
    ['Unexpected token \'H\', "Hola, soy Ana"... is not valid JSON', 'Unexpected token \'…\', \'…\'... is not valid JSON'],
    ['JSON Parse error: Unexpected identifier "Hola"', 'JSON Parse error: Unexpected identifier \'…\''],
    ['no se pudo leer a ana_p de Ana Pérez', 'no se pudo leer a […] de […]'],
    ['no existe «Mi rutina de los lunes»', 'no existe \'…\''],
    ['correo ana.perez+app@correo.es repetido', 'correo [correo] repetido'],
    ['falta users/kX3fT9aLq0Zb7Rw2Yv5Nc8Md1Pe6/data/core', 'falta users/[id]/data/core'],
    ['no cabe en 1735645200000 ms', 'no cabe en # ms'],
    ['GET https://firestore.googleapis.com/v1/projects/x/users/abc?key=AIza123 falló', 'GET abc falló'],
    ['etiqueta “pan con tomate” rara', 'etiqueta \'…\' rara']
  ];
  for (const [a, b] of C)
    assert.equal(cleanText(a, names), b);
  for (const [a] of C)
    assert.doesNotMatch(cleanText(a, names), /ana|p[eé]rez|hola|lunes|correo\.es|AIza|tomate|kX3f/i, a);
});

test('y se queda lo que dice qué ha fallado', () => {
  for (const s of ['TypeError: Cannot read properties of undefined (reading \'n\')', 'TypeError: undefined is not an object (evaluating \'S.profile.name\')', 'QuotaExceededError: The quota has been exceeded.',
    'ReferenceError: Can\'t find variable: plan', 'NotFoundError: The object can not be found here.', 'guardar ff:logs', 'pasar las partes a IndexedDB: borrar ff:meals'])
    assert.equal(cleanText(s), s);
  /* Firefox lo escribe entre comillas dobles */
  assert.equal(cleanText('TypeError: can\'t access property "n", e is undefined').includes('is undefined'), true);
});

test('por dónde iba el código: la función, el archivo, la línea y la columna, sin direcciones y sin repetir el mensaje', () => {
  assert.equal(cleanStack('TypeError: Cannot read properties of undefined (reading \'n\') | at saveSet (https://victorroma01.github.io/Fitflow/pruebas/:1:20345) | at A.logSet (https://victorroma01.github.io/Fitflow/pruebas/index.html?x=1:1:20999)'),
    'saveSet (index:1:20345) < A.logSet (index.html:1:20999)');
  /* Safari */
  assert.equal(cleanStack('saveSet@https://victorroma01.github.io/Fitflow/js/app-1a2b.js:3:14 | https://victorroma01.github.io/Fitflow/js/app-1a2b.js:9:2'), 'saveSet@app-1a2b.js:3:14 < app-1a2b.js:9:2');
  assert.equal(cleanStack(''), '');
});

test('no son fallos de la app: quedarse sin conexión, lo que la app ya espera y explica, una extensión del navegador o un aviso suyo sin más', () => {
  for (const m of ['TypeError: Failed to fetch', 'TypeError: Load failed', 'NetworkError when attempting to fetch resource.', 'The Internet connection appears to be offline.', 'AbortError: The operation was aborted.', 'Script error.',
    'ResizeObserver loop completed with undelivered notifications.', 'The request timed out.',
    /* los códigos de la app (cloud/net, netError): sin conexión, la conversación o la cuenta ya no existe, la sesión no vale, falta el consentimiento */
    'NETWORK: sin conexión', 'NETWORK: sin respuesta a tiempo', 'GONE', 'SESSION', 'NO_SESSION', 'CONSENT'])
    assert.equal(sentOf({ w: 'global', m, s: '' }), undefined, m);
  /* los demás códigos, y un texto que empiece igual, sí */
  for (const m of ['PERMISSION_DENIED', 'NOT_ERASED', 'BAD_RESPONSE: respuesta que no es JSON', 'APP_CHECK', 'Session storage is full', 'gone wrong'])
    assert.ok(sentOf({ w: 'global', m, s: '' }), m);
  assert.equal(sentOf({ w: 'global', m: 'x is not a function', s: 'at a (chrome-extension://abc/x.js:1:2)' }), undefined);
  assert.ok(sentOf({ w: 'guardar', m: 'QuotaExceededError', s: '' }));
});

test('los iguales van juntos, los más repetidos primero, y solo los que aún no se han enviado', () => {
  const L = packErrors([fail(10), fail(20), fail(30, { w: 'arranque' }), fail(40), fail(50, { m: 'TypeError: Failed to fetch' })], [], 10);
  assert.deepEqual(L.map(e => [e.w, e.n, e.a, e.z]), [['guardar ff:logs', 2, 20, 40], ['arranque', 1, 30, 30]]);
  assert.deepEqual(Object.keys(L[0]).sort(), ['a', 'm', 'n', 's', 'v', 'w', 'z']);
  assert.deepEqual(packErrors([], []), []);
  assert.deepEqual(packErrors([null, {}, { t: 'x' }], []), []);
});

test('son iguales los del mismo sitio y con el mismo mensaje, sin contar los números que lleve ni las mayúsculas', () => {
  const L = packErrors([fail(1, { w: 'borrar datos (paso 2)', m: 'error 12' }), fail(2, { w: 'Borrar datos (paso 3)', m: 'error 7' }), fail(3, { w: 'error 7', m: 'borrar datos (paso 2)' })], []);
  assert.deepEqual(L.map(e => e.n), [2, 1]);
});

test('cabe en lo que admiten las reglas, aunque falle todo a la vez', () => {
  const L = packErrors(Array.from({ length: 26 }, (_, i) => fail(i + 1, { w: 'sitio ' + String.fromCharCode(65 + i), m: 'mensaje raro '.repeat(30), s: Array(4).fill('at función_larga (https://ejemplo/' + 'c'.repeat(80) + '.js:1:2)').join(' | ') })), []);
  assert.ok(L.length > 1 && L.length <= 10);
  assert.ok(JSON.stringify(L).length <= 8000);
  assert.ok(L.every(e => e.w.length <= 60 && e.m.length <= 200 && e.s.length <= 400));
});

/* — lo que hace GitHub con ellos — */
const NOW = 1767100000000;
const doc = (list, o = {}) => ({ v: '1.0.4.3', b: 'pruebas 0a1b2c3d4e', d: 'iPhone · iOS 18.6 · Safari 18', l: 'es', c: 1, at: NOW, e: JSON.stringify(list), ...o });
const sent = (o = {}) => ({ w: 'guardar ff:logs', m: 'QuotaExceededError', s: 'a (index:1:2)', v: '1.0.4.3', n: 1, a: NOW - 5000, z: NOW - 1000, ...o });

test('GitHub junta los iguales de todos los móviles: cuántas veces, en cuántos avisos y en qué móviles, sin decir de quién son', () => {
  const L = groupFails([
    doc([sent({ n: 3 }), sent({ w: 'arranque', m: 'x is undefined' })]),
    doc([sent({ n: 2, a: NOW - 9000, z: NOW - 500, s: 'b (index:3:4)', v: '1.0.4.2' })], { d: 'Android 15 · Chrome 143', b: 'pruebas ffffffffff' }),
    doc([sent()])
  ], NOW);
  assert.deepEqual(L.map(x => [x.w, x.n, x.u]), [['guardar ff:logs', 6, 3], ['arranque', 1, 1]]);
  assert.match(L[0].i, /^[0-9a-f]{7}$/);
  assert.notEqual(L[0].i, L[1].i);
  assert.deepEqual(L[0], { i: L[0].i, w: 'guardar ff:logs', m: 'QuotaExceededError', s: 'b (index:3:4)', n: 6, u: 3, v: ['1.0.4.3', '1.0.4.2'], b: ['pruebas 0a1b2c3d4e', 'pruebas ffffffffff'],
    d: { 'iPhone · iOS 18.6 · Safari 18': 2, 'Android 15 · Chrome 143': 1 }, a: NOW - 9000, z: NOW - 500 });
});

test('lo que no tiene la forma de un fallo no pasa: lo escribe un móvil, y podría ser cualquier cosa', () => {
  for (const d of [null, {}, doc([]), doc([], { e: 'x' }), doc([], { e: '{}' }), doc([], { e: 5 }), doc([sent()], { d: 7 }), doc([sent()], { v: 'x'.repeat(13) }), doc([null, 5, 'x', {}]),
    ...[{ w: 5 }, { m: '' }, { m: 'x'.repeat(501) }, { s: null }, { n: 0 }, { n: 1e9 }, { n: 1.5 }, { a: NOW }, { z: NOW + 9e8 }, { a: NOW - 9e9, z: NOW - 9e9 }].map(o => doc([sent(o)]))])
    assert.deepEqual(groupFails([d], NOW), [], JSON.stringify(d));
  assert.equal(groupFails([doc(Array.from({ length: 26 }, (_, i) => sent({ w: 'sitio ' + String.fromCharCode(65 + i) })))], NOW).length, 10);
  const [x] = groupFails([doc([sent({ w: 'una\n# línea\u202e rara', m: 'a\r\nb' })])], NOW);
  assert.deepEqual([x.w, x.m], ['una # línea rara', 'a b']);
});

test('y los reparte en llamadas que GitHub admite, con un tope por pasada', () => {
  const many = Array.from({ length: 80 }, (_, i) => ({ i: String(i), s: 'x'.repeat(2000) }));
  const calls = splitFails(many);
  assert.ok(calls.length > 1 && calls.every(c => c.length && JSON.stringify(c).length < 50000), String(calls.map(c => c.length)));
  assert.equal(calls.flat().length, 60);
  assert.deepEqual(splitFails([]), []);
});

test('lo que envía la app es lo que GitHub espera', () => {
  const [x] = groupFails([doc(packErrors([fail(NOW - 100), fail(NOW - 50)], []))], NOW);
  assert.deepEqual([x.w, x.n, x.u, x.a, x.z], ['guardar ff:logs', 2, 1, NOW - 100, NOW - 50]);
});

test('la tarea de GitHub: sola cada día recogiendo, a mano también para probar, solo desde main, y sin escribir nada de nadie', () => {
  const y = readFileSync(new URL('../.github/workflows/errores.yml', import.meta.url), 'utf8');
  assert.match(y, /schedule:\n\s+- cron: '\d+ \d+ \* \* \*'/);
  assert.equal((y.match(/inputs\.modo \|\| 'recoger'/g) || []).length, 2);
  assert.match(y, /if: github\.ref == 'refs\/heads\/main'/);
  assert.match(y, /group: admin-firebase/);
  assert.match(y, /ERRORES_TOKEN: \$\{\{ secrets\.ERRORES_TOKEN \}\}/);
  assert.match(y, /run: node tools\/admin\/errores\.mjs "\$MODO"/);
  const cli = readFileSync(new URL('../tools/admin/errores.mjs', import.meta.url), 'utf8');
  /* la dirección de prueba solo vale con el emulador, y el token no se escribe */
  assert.match(cli, /EMULATOR && process\.env\.ERRORES_API/);
  assert.equal((cli.match(/console\.log\(/g) || []).length, 1);
  assert.doesNotMatch(cli.replace(/Authorization: 'Bearer ' \+ token/, ''), /\+ token\b/);
});
