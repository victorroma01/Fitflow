// Versión de pruebas (16-12-2026): los ejercicios con el nombre de su lote de animaciones y el cruce de poleas nuevo
// (src/js/library/nombres, README.md), sin navegador.
//   node --test tests/nombres.test.mjs
// - Cada ejercicio vinculado a mano a una animación (src/media/ejercicios/animaciones.json) se enseña con el nombre de su
//   lote, y solo esos; ninguno de esos nombres es el de siempre de otro ejercicio, salvo «Cruce de poleas» (el que se enseña
//   del nuevo), que lleva un espacio duro y no se vuelve a cambiar.
// - En inglés, el nombre de siempre de cada uno, con los parches de i18n/en-library, dice lo mismo que el de su lote.
// - El ejercicio nuevo está en la librería con sus datos, su figura, su consejo y cómo se hace (en español y en inglés), que no
//   se parecen a los de ningún otro.
// - El remo con mancuerna, que en su animación se hace de pie (L02-04, corregida el 23-12-2026), con su consejo y cómo se hace de
//   esa variante, también en inglés; la librería de la app publicada sigue contando la de la rodilla en el banco.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import parches from '../tools/parches.js';

globalThis.window = {}; // core/util anota en window que ha cargado
const ROOT = new URL('..', import.meta.url);
const read = f => readFileSync(new URL(f, ROOT), 'utf8');
const { EXERCISES } = await import('../src/js/data/library.js');
const LIB = new Set(EXERCISES.map(e => e.n));
const { EX_ALIASES } = await import('../src/js/data/aliases.js');
const { FIG_POSES } = await import('../src/js/data/figposes.js');
const { LOT_NAMES, LOT_EXERCISES, LOT_HOWTO } = await import('../src/js/library/nombres/datos.js');
await import('../src/js/library/nombres/index.js');
const ffP = globalThis.ffPruebas;
const D = JSON.parse(read('src/media/ejercicios/animaciones.json'));
const NEW = LOT_EXERCISES[0];

test('cada ejercicio vinculado a mano se enseña con el nombre de su lote, y solo esos', () => {
  const hand = D.m.filter(r => r.vinculo == 'confirmado por el propietario');
  assert.equal(hand.length, 11);
  assert.deepEqual(Object.fromEntries(hand.map(r => [r.ejercicio, r.nombre_entrega])), LOT_NAMES);
  assert.deepEqual(Object.keys(LOT_NAMES).filter(n => !LIB.has(n) && n != NEW.n), [], 'no son de la librería');
});

test('ninguno de esos nombres es el de siempre de otro ejercicio, salvo «Cruce de poleas», con un espacio duro que no se vuelve a cambiar', () => {
  assert.deepEqual(Object.values(LOT_NAMES).filter(s => LIB.has(s)), ['Cruce de poleas']);
  assert.equal(ffP.exShown('Cruce de poleas medio'), 'Cruce de\u00a0poleas');
  assert.equal(ffP.exShown('Cruce de poleas'), 'Cruce de poleas alto');
  for (const [n, s] of Object.entries(LOT_NAMES)) {
    const shown = ffP.exShown(n);
    assert.equal(shown.replace(/\u00a0/g, ' '), s, n);
    assert.equal(ffP.exShown(shown), shown, n + ': se vuelve a cambiar');
  }
  /* lo demás, tal cual */
  for (const x of ['Sentadilla', 'Press banca declinado', 'Pecho', 'Cruce de poleas alto', '', 'Fondos en paralelas'])
    assert.equal(ffP.exShown(x), x);
});

test('se encuentran al buscarlos también por el nombre de su lote', () => {
  for (const [n, s] of Object.entries(LOT_NAMES))
    assert.ok((EX_ALIASES[n] || '').includes(s), n);
});

test('en inglés, el nombre de siempre de cada uno (con los parches de i18n/en-library) dice lo mismo que el de su lote', () => {
  const dict = src => Object.fromEntries([...src.matchAll(/^ {2}"((?:[^"\\]|\\.)*)": "((?:[^"\\]|\\.)*)",?$/gm)].map(m => [m[1], m[2]]));
  let lib = read('src/js/i18n/en-library.js');
  const P = parches.allPatches().filter(p => p.archivo == 'i18n/en-library.js');
  assert.equal(P.length, 5);
  for (const p of P) {
    assert.equal(lib.split(p.busca).length, 2, p.busca);
    lib = lib.replace(p.busca, p.pon);
  }
  const EN = { ...dict(lib), ...dict(read('src/js/i18n/en-nombres.js')) };
  for (const [n, s] of Object.entries(LOT_NAMES)) {
    assert.ok(EN[n], 'sin inglés: ' + n);
    /* el de «Cruce de poleas» (el nuevo) no se busca por su nombre del lote: es el de siempre del de las poleas altas */
    if (!(s in LOT_NAMES))
      assert.equal(EN[n], EN[s], n + ' / ' + s);
  }
  assert.equal(EN['Cruce de poleas medio'], 'Cable crossover');
  assert.equal(EN['Cruce de poleas'], 'High cable crossover');
});

test('el cruce de poleas nuevo, en la librería: sus datos, su sitio en la lista y su figura (la de las aperturas en polea)', () => {
  const e = EXERCISES.find(x => x.n == NEW.n);
  const of = n => EXERCISES.find(x => x.n == n);
  assert.ok(e);
  assert.deepEqual([e.c, e.g, e.t, e.q, e.p, e.s], ['Culturismo', 'Pecho', 'Aperturas y cruces', 'Polea', ['pe'], ['dA', 'bi']]);
  assert.ok(of('Aperturas en polea').k < e.k && e.k < of('Cruce de poleas').k);
  assert.equal(FIG_POSES[NEW.n], FIG_POSES['Aperturas en polea']);
  assert.equal(EXERCISES.filter(x => x.n == NEW.n).length, 1);
});

test('su consejo y cómo se hace: frases de una longitud razonable, que no se parecen a las de ningún otro, también en inglés', () => {
  const [tip, how] = NEW.es;
  assert.ok(tip.length >= 25 && tip.length <= 190 && /[.!]$/.test(tip), tip);
  assert.ok(how.length >= 90 && how.length <= 480 && /[.!]$/.test(how), how);
  const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9ñ ]+/g, ' ').split(/\s+/).filter(Boolean);
  const sh = s => {
    const w = norm(s), o = new Set();
    for (let i = 0; i + 2 < w.length; i++)
      o.add(w[i] + ' ' + w[i + 1] + ' ' + w[i + 2]);
    return o;
  };
  const jac = (a, b) => {
    let n = 0;
    for (const x of a)
      if (b.has(x))
        n++;
    return n / (a.size + b.size - n);
  };
  const rows = read('src/js/data/exinfo.js').match(/setExInfo\(`([\s\S]*)`\);/)[1].trim().split('\n').map(l => l.split('|'));
  for (const [k, t] of [[1, tip], [2, how]])
    assert.deepEqual(rows.filter(r => jac(sh(t), sh(r[k])) > .5).map(r => r[0]), [], 'parecido: ' + t.slice(0, 40));
  /* y la versión de pruebas los da a library/howto en el idioma de la app (lotExInfo) */
  assert.deepEqual(ffP.lotExInfo()[0], [NEW.n, tip, how]);
  const en = read('src/js/i18n/en-nombres.js');
  for (const t of [NEW.n, tip, how])
    assert.ok(en.includes(JSON.stringify(t) + ': "'), 'sin inglés: ' + t.slice(0, 40));
});

test('el remo con mancuerna, contado de pie, como en su animación: en la versión de pruebas y también en inglés', () => {
  assert.deepEqual(Object.keys(LOT_HOWTO), ['Remo mancuerna']);
  const [tip, how] = LOT_HOWTO['Remo mancuerna'];
  assert.deepEqual(ffP.lotExInfo().slice(LOT_EXERCISES.length), [['Remo mancuerna', tip, how]]);
  assert.match(how, /ambos pies en el suelo.*respaldo del banco ajustado a 45°/);
  assert.doesNotMatch(tip + how, /apoya una rodilla|mano y rodilla/i);
  const en = read('src/js/i18n/en-nombres.js');
  for (const t of [tip, how])
    assert.ok(en.includes(JSON.stringify(t) + ': "'), 'sin inglés: ' + t.slice(0, 40));
  /* la de la app publicada no cambia: su figura sigue siendo la de la rodilla en el banco */
  assert.match(read('src/js/data/exinfo.js'), /^Remo mancuerna\|Apoya mano y rodilla en el banco/m);
  assert.equal(FIG_POSES['Remo mancuerna'], 'row db');
});

test('la app publicada no lleva nada de esto', () => {
  const main = read('src/js/main.js');
  assert.doesNotMatch(main, /nombres|LOT_NAMES/);
  assert.doesNotMatch(read('src/js/core/i18n.js'), /exShown|ffPruebas/);
  assert.doesNotMatch(read('src/js/core/html.js'), /exShown|ffPruebas/);
  assert.ok(!LIB.has(NEW.n));
});
