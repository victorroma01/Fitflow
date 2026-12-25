/* StrataFit: que el README.md siga diciendo la verdad, sin navegador. Es la entrada al repositorio, y lo que cuenta sale del código:
   - la versión publicada (APPV) y su fecha, la del CHANGELOG.md;
   - cuántos ejercicios, alimentos, programas, técnicas, entrenos a la carta, logros y colores hay;
   - las carpetas de src/js, los flujos de GitHub y los archivos, las órdenes y los módulos que nombra;
   - el índice, que lleva a cada apartado, y las capturas (docs/img, tools/capturas.py), que son de la versión publicada.
   Los enlaces los mira tests/enlaces.test.mjs.
     node --test tests/readme.test.mjs */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

globalThis.window = {}; // core/util anota en window que ha cargado
const ROOT = fileURLToPath(new URL('..', import.meta.url));
const read = f => readFileSync(join(ROOT, f), 'utf8');
const README = read('README.md');
const { APPV } = await import('../src/js/core/util.js');
const { EXERCISES, PROGRAM_NAMES } = await import('../src/js/data/library.js');
const { FOODS_SRC } = await import('../src/js/data/foods.js');
const { ONDEMAND } = await import('../src/js/data/ondemand.js');
const { TECHNIQUES } = await import('../src/js/data/techniques.js');
/* una lista escrita en un módulo que necesita la página (logros, colores): se lee de su texto */
const listIn = (file, name) => {
  const m = read(file).match(new RegExp('export const ' + name + ' = (\\[[\\s\\S]*?\\n?\\]);\\n'));
  assert.ok(m, `${file}: no se encuentra ${name}`);
  return new Function('return ' + m[1])();
};
/* sin los bloques de código */
const prose = README.replace(/^\s*```[^\n]*\n[\s\S]*?^\s*```[^\n]*$/gm, '');
const WORDS = ['cero', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce', 'trece', 'catorce', 'quince'];
/* un número, en cifras o con letra */
const num = s => WORDS.includes(s.toLowerCase()) ? WORDS.indexOf(s.toLowerCase()) : +s;

test('dice la versión publicada y su fecha', () => {
  const m = README.match(/\| \*\*Versión publicada\*\* \| La \*\*V([\d.]+)\*\*, del (\d+) de ([a-z]+) de (\d{4})/);
  assert.ok(m, 'no se encuentra la fila «Versión publicada» del apartado Estado');
  assert.equal(m[1], APPV, 'la versión de «Estado» no es la de APPV (core/util)');
  const entry = read('CHANGELOG.md').match(new RegExp('^## \\[' + APPV.replace(/\./g, '\\.') + '\\] — (\\d{4})-(\\d\\d)-(\\d\\d)$', 'm'));
  assert.ok(entry, `CHANGELOG.md no tiene la entrada de la ${APPV} con su fecha`);
  const months = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  assert.deepEqual([+m[2], m[3], +m[4]], [+entry[3], months[+entry[2] - 1], +entry[1]], 'la fecha no es la del CHANGELOG.md');
});

test('las cifras son las del código', () => {
  const n = '(\\d+|' + WORDS.join('|') + ')';
  const cases = [
    ['ejercicios', n + ' ejercicios con filtros', EXERCISES.length],
    ['alimentos', n + ' alimentos dentro de la app', FOODS_SRC.length],
    ['programas', n + ' listos para empezar', PROGRAM_NAMES.length],
    ['entrenos a la carta', n + ' \\*\\*entrenos a la carta', ONDEMAND.length],
    /* sin contar la serie normal */
    ['técnicas de intensidad', n + ' técnicas de intensidad', Object.keys(TECHNIQUES).length - 1],
    ['logros', n + ' logros', listIn('src/js/extras/achievements.js', 'ACHIEVEMENTS').length],
    ['colores', n + ' colores', listIn('src/js/profile/appearance.js', 'ACCENTS').length],
  ];
  for (const [what, re, want] of cases) {
    const m = README.replace(/\n\s*/g, ' ').match(new RegExp(re, 'i'));
    assert.ok(m, `no se encuentra cuántos ${what} hay`);
    assert.equal(num(m[1]), want, what);
  }
  for (const p of PROGRAM_NAMES) assert.ok(README.replace(/\n\s*/g, ' ').includes(p), `no nombra el programa ${p}`);
});

test('están todas las carpetas de src/js y todos los flujos de GitHub', () => {
  const dirs = readdirSync(join(ROOT, 'src/js')).filter(d => statSync(join(ROOT, 'src/js', d)).isDirectory());
  assert.deepEqual(dirs.filter(d => !README.includes(`| \`${d}/\` |`)), [], 'carpetas de src/js sin su fila en «El repositorio»');
  const rows = [...README.matchAll(/^\| `([a-z0-9]+)\/` \|/gm)].map(m => m[1]);
  assert.deepEqual(rows.filter(d => !dirs.includes(d)), [], 'filas de carpetas que ya no existen');
  /* «Para empezar a leer», la última columna de cada carpeta */
  const first = [...README.matchAll(/^\| `([a-z0-9]+)\/` \|.*\| (.+) \|$/gm)].flatMap(m => [...m[2].matchAll(/`([\w-]+\.js)`/g)].map(x => m[1] + '/' + x[1]));
  assert.ok(first.length >= dirs.length, 'cada carpeta dice por dónde empezar a leer');
  assert.deepEqual(first.filter(f => !existsSync(join(ROOT, 'src/js', f))), [], 'módulos para empezar a leer que ya no existen');
  const flows = readdirSync(join(ROOT, '.github/workflows')).filter(f => f.endsWith('.yml'));
  assert.deepEqual(flows.filter(f => !README.includes('(`' + f + '`)')), [], 'flujos sin su fila en «Publicar»');
  assert.deepEqual([...README.matchAll(/\(`([a-z-]+\.yml)`\)/g)].map(m => m[1]).filter(f => !flows.includes(f)), [], 'flujos que ya no existen');
});

test('los archivos y los módulos que nombra existen', () => {
  const areas = readdirSync(join(ROOT, 'src/js')).filter(d => statSync(join(ROOT, 'src/js', d)).isDirectory());
  const bad = new Set();
  /* `tests/run.sh`, `src/js/nutrition`…, también dentro de una orden */
  for (const [, path] of README.matchAll(/(?<![\w./-])((?:src|tools|tests|docs|static|pruebas|\.github)\/[\w./-]*[\w/])(?![\w*/-])/g))
    if (!existsSync(join(ROOT, path))) bad.add(path);
  /* `core/schema`, `cloud/appcheck.js`, `nutrition/v5`: un módulo o una carpeta de src/js */
  for (const [, code] of prose.matchAll(/`([^`\n]+)`/g)) {
    const m = code.match(/^([a-z0-9]+)\/([\w-]+)(\.js)?$/);
    if (m && areas.includes(m[1]) && !existsSync(join(ROOT, 'src/js', m[1], m[2] + '.js')) && !existsSync(join(ROOT, 'src/js', m[1], m[2]))) bad.add(code);
  }
  assert.deepEqual([...bad], []);
});

test('el índice lleva a cada apartado, en su orden', () => {
  const heads = [...prose.matchAll(/^## (.+)$/gm)].map(m => m[1]).filter(h => h != 'Índice');
  const index = README.slice(README.indexOf('## Índice'), README.indexOf('\n---\n'));
  assert.deepEqual([...index.matchAll(/^\d+\. \[([^\]]+)\]/gm)].map(m => m[1]), heads);
  assert.deepEqual([...index.matchAll(/^(\d+)\. /gm)].map(m => +m[1]), heads.map((h, i) => i + 1), 'los números del índice');
});

test('las capturas son de la versión publicada, están todas y se ven con su descripción', () => {
  const stamp = JSON.parse(read('docs/img/capturas.json'));
  assert.equal(stamp.version, APPV, 'las capturas son de otra versión: python3 tools/capturas.py');
  const files = readdirSync(join(ROOT, 'docs/img')).filter(f => f.endsWith('.webp')).map(f => f.slice(0, -5)).sort();
  assert.deepEqual(files, [...stamp.capturas].sort(), 'docs/img no tiene justo las capturas de capturas.json');
  const imgs = [...README.matchAll(/<img\s[^>]*>/g)].map(m => m[0]);
  const used = new Set();
  for (const tag of imgs) {
    const src = (tag.match(/src="([^"]+)"/) || [])[1];
    assert.ok(src && existsSync(join(ROOT, src)), `no existe la imagen ${src}`);
    assert.ok(((tag.match(/alt="([^"]*)"/) || [])[1] || '').length > 8, `${src}: falta decir qué se ve (alt)`);
    if (src.startsWith('docs/img/')) used.add(src.slice(9, -5));
  }
  assert.deepEqual(files.filter(f => !used.has(f)), [], 'capturas que el README no enseña');
});
