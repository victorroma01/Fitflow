/* StrataFit · versión de pruebas (pruebas/README.md): que los parches y los módulos de pruebas estén bien enganchados. Los
   parches (pruebas/parches.json) cambian módulos de la app publicada en la copia que compila y llaman a lo que los módulos de la
   versión de pruebas dejan en globalThis.ffPruebas, sin importarlos; si falta, el parche no hace nada (if (ffP.x) …) y no lo
   dice nadie. Aquí, sin compilar:
   - cada enganche que usa un parche o un módulo lo pone un módulo de la versión de pruebas, y uno solo;
   - cada enganche que se pone lo usa alguien (no queda ninguno muerto);
   - cada parche dice para qué es y no repite lo que busca otro del mismo módulo. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
/* los módulos de la versión de pruebas: pruebas/ y lo que solo ella importa */
const DIRS = ['pruebas', 'src/js/nutrition/v5', 'src/js/programs/fijos', 'src/js/account/correo', 'src/js/programs/ondulante', 'src/js/programs/arrastrar', 'src/js/extras/animaciones', 'src/js/account/privacidad',
  'src/js/library/nombres', 'src/js/profile/tema', 'src/js/profile/inicio', 'src/js/profile/biometricos', 'src/js/system/recorrido', 'src/js/routines/carta'];
const files = DIRS.flatMap(d => readdirSync(join(ROOT, d)).filter(f => f.endsWith('.js')).map(f => join(ROOT, d, f)));
const data = JSON.parse(readFileSync(join(ROOT, 'pruebas', 'parches.json'), 'utf8'));
const text = v => Array.isArray(v) ? v.join('\n') : String(v || '');
const patches = data.parches.map(p => ({ ...p, busca: text(p.busca), pon: text(p.pon) }));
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
patches.forEach((p, i) => {
  for (const [, k] of p.pon.matchAll(/(?<![\w$.])ffP\.(\w+)(?![\w$])(?!\s*=[^=])/g))
    note(used, k, `parche ${i + 1} (${p.archivo})`);
  assert.doesNotMatch(p.pon, /(?<![\w$.])ffP\.\w+\s*=(?!=)/, `el parche ${i + 1} (${p.archivo}) pone un enganche: eso lo hacen los módulos`);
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
  patches.forEach((p, i) => {
    assert.ok(p.para && p.para.length > 10, `el parche ${i + 1} (${p.archivo}) dice para qué es («para»)`);
    const k = p.archivo + '\0' + p.busca;
    assert.ok(!seen.has(k), `el parche ${i + 1} (${p.archivo}) busca lo mismo que otro de su módulo`);
    seen.add(k);
  });
});
