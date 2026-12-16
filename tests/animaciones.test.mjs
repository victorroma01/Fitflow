// Versión de pruebas (16-12-2026): las animaciones de los ejercicios (src/js/extras/animaciones, README.md), sin navegador.
//   node --test tests/animaciones.test.mjs
// Lo que se importó de la entrega de los lotes 01 a 10 (tools/animaciones.py, src/media/ejercicios/animaciones.json):
// - cada archivo está y es el que dice el JSON (SHA-256), con su huella en el nombre; no sobra ninguno ni hay dos iguales;
// - las 101 fichas están contadas: 100 vinculadas a 100 ejercicios distintos de la librería (91 por su nombre exacto y las 9
//   que el propietario confirmó a mano el 16-12-2026) y 1 sin vincular (L08-04, hasta que decida), sin sus archivos en el
//   repositorio;
// - L05-01B (la ficha adicional del lote 05) es la suya, «Curl martillo alterno»; L10-02 reutiliza los archivos de L09-10 y no
//   se copian dos veces; las duraciones son las de la entrega (2,8 s; L09-05, 5,6 s; L09-06, 2,85 s);
// - indice.js (lo que lee la app) es el que sale del JSON, y la app publicada no lleva nada de esto.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';

globalThis.window = {}; // core/util anota en window que ha cargado
const { EXERCISES } = await import('../src/js/data/library.js');
const { ANIM } = await import('../src/js/extras/animaciones/indice.js');
const ROOT = new URL('..', import.meta.url);
const MEDIA = new URL('src/media/ejercicios/', ROOT);
const D = JSON.parse(readFileSync(new URL('animaciones.json', MEDIA), 'utf8'));
const sha = p => createHash('sha256').update(readFileSync(p)).digest('hex');
const LIB = new Set(EXERCISES.map(e => e.n));

test('cada archivo es el del JSON, con su huella en el nombre; ni sobran ni se repiten', () => {
  const used = new Set();
  for (const r of D.m)
    for (const [k, h] of [['mp4', 'sha256'], ['portada', 'sha256_portada'], ['mini', 'sha256_mini']]) {
      const p = new URL('m/' + r[k], MEDIA);
      assert.ok(existsSync(p), r.id + ': falta ' + r[k]);
      assert.equal(sha(p), r[h], r.id + ': ' + r[k] + ' no es el del JSON');
      assert.equal(r[k].split('.').at(-2), r[h].slice(0, 8), r.id + ': ' + r[k] + ' sin su huella en el nombre');
      used.add(r[k]);
    }
  const files = readdirSync(new URL('m/', MEDIA));
  assert.deepEqual(files.filter(f => !used.has(f)), [], 'archivos de más');
  const hashes = files.map(f => sha(new URL('m/' + f, MEDIA)));
  assert.equal(new Set(hashes).size, hashes.length, 'dos archivos iguales');
  assert.equal(files.filter(f => f.endsWith('.mp4')).length, 99);
  assert.equal(files.length, 297);
});

/* las 9 que el propietario confirmó a mano el 16-12-2026 (L08-04, «Cruce de poleas alto», la deja sin vincular hasta decidir) */
const HAND = {
  'L01-02': 'Flexiones con manos elevadas', 'L01-03': 'Flexiones con pies elevados', 'L01-04': 'Press banca',
  'L01-05': 'Press inclinado barra', 'L01-06': 'Press banca mancuernas', 'L01-07': 'Press inclinado mancuernas',
  'L01-08': 'Aperturas mancuernas', 'L02-04': 'Remo mancuerna', 'L09-01': 'Fondos'
};

test('las 101 fichas: 100 vinculadas a 100 ejercicios distintos de la librería (91 por su nombre exacto y 9 confirmadas a mano) y 1 sin vincular', () => {
  assert.equal(D.m.length, 100);
  assert.equal(D.sin_vincular.length, 1);
  assert.equal(new Set([...D.m.map(r => r.id), ...D.sin_vincular.map(r => r.id)]).size, 101);
  const names = D.m.map(r => r.ejercicio);
  assert.equal(new Set(names).size, 100, 'un ejercicio con dos animaciones');
  assert.deepEqual(Object.fromEntries(D.m.filter(r => r.vinculo != 'nombre exacto').map(r => [r.id, r.ejercicio])), HAND);
  assert.deepEqual(D.m.filter(r => r.vinculo != 'nombre exacto').map(r => r.vinculo), Object.keys(HAND).map(() => 'confirmado por el propietario'));
  assert.deepEqual(names.filter(n => !LIB.has(n)), [], 'no son de la librería');
  assert.deepEqual(D.m.filter(r => r.vinculo == 'nombre exacto' && r.ejercicio != r.nombre_entrega).map(r => r.id), []);
  assert.deepEqual(D.sin_vincular.filter(r => LIB.has(r.nombre)).map(r => r.id), [], 'se podía vincular');
  /* sin vincular: sus archivos no están en el repositorio */
  const files = new Set(readdirSync(new URL('m/', MEDIA)));
  assert.deepEqual(D.sin_vincular.filter(r => [...files].some(f => f.startsWith(r.id + '.') || f.startsWith(r.id + '-'))).map(r => r.id), []);
  assert.deepEqual(D.sin_vincular.map(r => r.id), ['L08-04']);
});

test('L05-01B es la suya, L10-02 reutiliza los archivos de L09-10 y las duraciones son las de la entrega', () => {
  const by = Object.fromEntries(D.m.map(r => [r.id, r]));
  assert.equal(by['L05-01B'].ejercicio, 'Curl martillo alterno');
  assert.ok(by['L05-01B'].mp4.startsWith('L05-01B.'));
  assert.equal(by['L10-02'].ejercicio, 'Jalón agarre neutro');
  assert.equal(by['L10-02'].reutiliza, 'L09-10');
  for (const k of ['mp4', 'portada', 'mini', 'sha256'])
    assert.equal(by['L10-02'][k], by['L09-10'][k], 'L10-02: ' + k);
  assert.ok(!readdirSync(new URL('m/', MEDIA)).some(f => f.startsWith('L10-02')), 'L10-02 con archivos propios');
  assert.equal(by['L09-05'].duracion_s, 5.6);
  assert.equal(by['L09-06'].duracion_s, 2.85);
  assert.deepEqual(D.m.filter(r => !['L09-05', 'L09-06'].includes(r.id) && r.duracion_s != 2.8).map(r => r.id), []);
  assert.deepEqual(D.m.filter(r => r.fps != 60 || Math.round(r.duracion_s * 60) != r.fotogramas).map(r => r.id), []);
});

test('indice.js, lo que lee la app, es el que sale del JSON (y tools/animaciones.py --comprobar no ve nada raro)', () => {
  const out = execFileSync('python3', [new URL('tools/animaciones.py', ROOT).pathname, '--comprobar'], { encoding: 'utf8' });
  assert.match(out, /100 animaciones vinculadas, 297 archivos, 1 sin vincular: todo cuadra/);
  assert.equal(Object.keys(ANIM.m).length, 100);
  assert.deepEqual(ANIM.f, {});
  for (const r of D.m) {
    const [key, hv, hp, hm, s] = ANIM.m[r.ejercicio].split(':');
    assert.equal(key.split('>')[0], r.id);
    assert.deepEqual([hv, hp, hm, +s], [r.sha256.slice(0, 8), r.sha256_portada.slice(0, 8), r.sha256_mini.slice(0, 8), r.duracion_s]);
  }
});

test('la app publicada no lleva nada de esto', () => {
  const main = readFileSync(new URL('src/js/main.js', ROOT), 'utf8');
  assert.doesNotMatch(main, /animaciones/);
  const pics = readFileSync(new URL('src/js/extras/pictures.js', ROOT), 'utf8');
  assert.doesNotMatch(pics, /ffPruebas|animThumb|animStage/);
});
