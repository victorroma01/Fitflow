/* StrataFit · versión de pruebas (pruebas/README.md): que los parches y los módulos de pruebas estén bien enganchados. Los
   parches (pruebas/parches/) cambian módulos de la app publicada en la copia que compila y llaman a lo que los módulos de la
   versión de pruebas dejan en globalThis.ffPruebas, sin importarlos; si falta, el parche no hace nada (if (ffP.x) …) y no lo
   dice nadie. Aquí, sin compilar:
   - cada enganche que usa un parche o un módulo lo pone un módulo de la versión de pruebas, y uno solo;
   - cada enganche que se pone lo usa alguien (no queda ninguno muerto);
   - cada parche dice para qué es y no repite lo que busca otro del mismo módulo;
   - cada archivo de parches dice qué es y la carpeta de su código, que carga un módulo de pruebas/. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import parches from '../tools/parches.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
/* los módulos de la versión de pruebas: los de pruebas/, que solo importan el index.js de cada cosa («../programs/fijos/index.js» es
   src/js/programs/fijos), y los de la carpeta de cada una */
const loaders = readdirSync(join(ROOT, 'pruebas')).filter(f => f.endsWith('.js'));
const DIRS = loaders.flatMap(f => [...readFileSync(join(ROOT, 'pruebas', f), 'utf8').matchAll(/^import '\.\.\/(.+)\/index\.js';$/gm)].map(m => 'src/js/' + m[1]));
const files = DIRS.flatMap(d => readdirSync(join(ROOT, d)).filter(f => f.endsWith('.js')).map(f => join(ROOT, d, f)));
const patches = parches.allPatches();
/* cómo se nombra un parche en un aviso: su archivo, su número en él y el módulo que cambia */
const nameOf = p => `${p.file}, parche ${p.n} (${p.archivo})`;
/* «const x = globalThis.ffPruebas || (globalThis.ffPruebas = {})», también con /** @type {any} *\/ delante */
const ALIAS = /const\s+(\w+)\s*=\s*(?:\/\*\*[^*]*\*\/\s*)?\(?globalThis\)?\.ffPruebas\s*\|\|/g;
const put = new Map();
const used = new Map();
const note = (m, k, where) => m.set(k, [...new Set([...(m.get(k) || []), where])]);
for (const f of files) {
  const t = readFileSync(f, 'utf8');
  const rel = relative(ROOT, f);
  for (const [, a] of t.matchAll(ALIAS)) {
    for (const [, k] of t.matchAll(new RegExp(`(?<![\\w$.])${a}\\.(\\w+)\\s*=(?!=)`, 'g')))
      note(put, k, rel);
    for (const [, k] of t.matchAll(new RegExp(`(?<![\\w$.])${a}\\.(\\w+)(?![\\w$])(?!\\s*=[^=])`, 'g')))
      note(used, k, rel);
  }
}
patches.forEach(p => {
  for (const [, k] of p.pon.matchAll(/(?<![\w$.])ffP\.(\w+)(?![\w$])(?!\s*=[^=])/g))
    note(used, k, nameOf(p));
  assert.doesNotMatch(p.pon, /(?<![\w$.])ffP\.\w+\s*=(?!=)/, `${nameOf(p)} pone un enganche: eso lo hacen los módulos`);
});

test('cada enganche que se usa lo pone un módulo de la versión de pruebas, y uno solo', () => {
  assert.ok(used.size > 20, 'se ven los enganches que usan los parches');
  const missing = [...used].filter(([k]) => !put.has(k)).map(([k, w]) => `${k} (lo usa: ${w.join(', ')})`);
  assert.deepEqual(missing, [], 'nadie los pone: el parche no haría nada');
  const twice = [...put].filter(([, w]) => w.length > 1).map(([k, w]) => `${k} (${w.join(', ')})`);
  assert.deepEqual(twice, [], 'los pone más de un módulo: ganaría el último que se carga');
});

test('cada enganche que se pone lo usa alguien', () => {
  const dead = [...put].filter(([k]) => !used.has(k)).map(([k, w]) => `${k} (${w.join(', ')})`);
  assert.deepEqual(dead, []);
});

test('cada parche dice para qué es y no busca lo mismo que otro de su módulo', () => {
  const seen = new Set();
  for (const p of patches) {
    assert.ok(p.para && p.para.length > 10, `${nameOf(p)} dice para qué es («para»)`);
    const k = p.archivo + '\0' + p.busca;
    assert.ok(!seen.has(k), `${nameOf(p)} busca lo mismo que otro de su módulo`);
    seen.add(k);
  }
});

test('cada módulo de pruebas/ carga una carpeta, y cada archivo de parches dice qué es y de qué carpeta', () => {
  for (const f of loaders)
    assert.match(readFileSync(join(ROOT, 'pruebas', f), 'utf8'), /^import '\.\.\/.+\/index\.js';$/m, `pruebas/${f} no carga ninguna`);
  for (const d of DIRS)
    assert.ok(existsSync(join(ROOT, d, 'README.md')), `${d} no tiene README.md`);
  for (const { file, data } of parches.patchFiles()) {
    assert.match(file, /^\d\d-[a-z]+\.json$/, `${file}: su número da el orden en que se aplican`);
    assert.ok(data['qué es'] && data.parches.length, `${file} dice qué es y lleva parches`);
    /* sin carpeta, el cambio entero va en los parches (04-rendimiento) */
    if (data['código'])
      assert.ok(DIRS.includes(data['código']), `${file}: ningún módulo de pruebas/ carga ${data['código']}`);
  }
});
