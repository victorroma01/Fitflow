/* StrataFit · el código QR de Perfil → Compartir App (tools/qr.js y src/js/system/compartir/qr.js), sin navegador. Lo lee un lector escrito aquí a partir de
   la norma, que no comparte nada con lo que lo escribe:
   - el de la app dice su dirección, y es el que da la herramienta (si se cambia la dirección a mano, falla);
   - con el logo encima quedan sin leer muchos menos bytes de los que se pueden corregir;
   - con textos de todas las longitudes, hasta 58 letras, lo que se lee es lo que se escribió; con más, lo dice. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import tool from '../tools/qr.js';

const file = readFileSync(tool.FILE, 'utf8');
const url = /APP_URL = '([^']+)'/.exec(file)[1];
const rows = /QR_ROWS = '([^']+)'/.exec(file)[1].split(' ');
const matrix = rows.map(r => [...parseInt(r, 16).toString(2).padStart(rows.length, '0')].map(Number));

/* α^i en GF(256) */
const pow = [1];
for (let i = 1; i < 255; i++) pow.push(pow[i - 1] * 2 % 256 ^ (pow[i - 1] > 127 ? 0x1d : 0));
const mul = (a, b) => a && b ? pow[(pow.indexOf(a) + pow.indexOf(b)) % 255] : 0;
/* bloques y bytes de corrección por bloque de los tamaños 1 a 6, con el nivel H (la tabla 9 de la norma) */
const BLOCKS = [[1, 17], [1, 28], [2, 22], [4, 16], [4, 22], [4, 28]];
/* los cuadros que no llevan bytes: las tres esquinas con lo que las rodea, las líneas de puntos y la marca pequeña */
const reserved = (x, y, n) => x < 9 && y < 9 || x > n - 9 && y < 9 || x < 9 && y > n - 9 || x == 6 || y == 6 || n > 21 && Math.abs(x - n + 7) < 3 && Math.abs(y - n + 7) < 3;
const DARK = [(i, j) => (i + j) % 2, i => i % 2, (i, j) => j % 3, (i, j) => (i + j) % 3, (i, j) => ((i >> 1) + Math.floor(j / 3)) % 2, (i, j) => i * j % 6, (i, j) => (i * j % 2 + i * j % 3) % 2, (i, j) => ((i + j) % 2 + i * j % 3) % 2];
/** Los bytes de cada bloque, tal como están en el dibujo. */
const blocksOf = m => {
  const n = m.length, seen = [];
  /* las dos copias del formato: el nivel de corrección y la trama */
  const one = [...[0, 1, 2, 3, 4, 5, 7, 8].map(x => m[8][x]), ...[7, 5, 4, 3, 2, 1, 0].map(y => m[y][8])];
  const two = [...[1, 2, 3, 4, 5, 6, 7].map(k => m[n - k][8]), ...[8, 7, 6, 5, 4, 3, 2, 1].map(k => m[8][n - k])];
  assert.deepEqual(one, two, 'las dos copias del formato son iguales');
  const format = parseInt(one.join(''), 2) ^ 0b101010000010010;
  assert.equal(format >> 13, 0b10, 'el nivel de corrección es el H');
  const mask = DARK[format >> 10 & 7];
  let bits = '';
  for (let c = n - 1, up = 1; c > 0; c -= 2, up ^= 1) {
    if (c == 6) c--;
    for (let k = 0; k < n; k++) for (const x of [c, c - 1]) {
      const y = up ? n - 1 - k : k;
      if (!reserved(x, y, n)) bits += m[y][x] ^ (mask(y, x) == 0);
    }
  }
  const [count, fix] = BLOCKS[(n - 21) / 4], bytes = bits.match(/.{8}/g).map(b => parseInt(b, 2)), room = bytes.length - count * fix;
  const out = Array.from({ length: count }, () => []);
  const size = i => Math.floor(room / count) + (i >= count - room % count ? 1 : 0);
  let at = 0;
  for (let k = 0; k < Math.ceil(room / count); k++) for (let i = 0; i < count; i++) if (k < size(i)) out[i].push(bytes[at++]);
  for (let k = 0; k < fix; k++) for (let i = 0; i < count; i++) out[i].push(bytes[at++]);
  return { blocks: out, fix };
};
/** Lo que dice el código. Todos sus bloques tienen que ser correctos: divisibles por el polinomio de la norma. */
const read = m => {
  const { blocks, fix } = blocksOf(m);
  for (const b of blocks) for (let i = 0; i < fix; i++) assert.equal(b.reduce((sum, v) => mul(sum, pow[i]) ^ v, 0), 0, 'la corrección de errores cuadra');
  const bits = blocks.flatMap(b => b.slice(0, -fix)).map(v => v.toString(2).padStart(8, '0')).join('');
  assert.equal(bits.slice(0, 4), '0100', 'va en bytes');
  const len = parseInt(bits.slice(4, 12), 2);
  return Buffer.from([...Array(len)].map((_, i) => parseInt(bits.slice(12 + 8 * i, 20 + 8 * i), 2))).toString();
};

test('el código de la app dice su dirección, que es la de la app publicada', () => {
  assert.equal(read(matrix), url);
  assert.equal(url, 'https://victorroma01.github.io/Fitflow/');
});

test('es el que da la herramienta con esa dirección', () => {
  assert.equal(file, tool.source(url), 'node tools/qr.js ' + url);
});

test('con el logo encima se lee con mucho margen', () => {
  const n = matrix.length, side = +/QR_LOGO = (\d+);/.exec(readFileSync(new URL('../src/js/system/compartir/index.js', import.meta.url), 'utf8'))[1], from = (n - side) / 2;
  assert.ok(Number.isInteger(from), 'el hueco va en el centro');
  /* los peores casos: que en el hueco se lea todo claro o todo oscuro */
  for (const v of [0, 1]) {
    const seen = blocksOf(matrix.map((r, y) => r.map((c, x) => x >= from && x < from + side && y >= from && y < from + side ? v : c)));
    const wrong = blocksOf(matrix).blocks.map((b, i) => b.filter((c, k) => c != seen.blocks[i][k]).length);
    assert.ok(Math.max(...wrong) <= seen.fix / 4, `bytes tapados por bloque: ${wrong}; se corrigen ${seen.fix / 2}`);
  }
});

test('con textos de cualquier longitud, hasta 58 letras', () => {
  for (let k = 1; k < 59; k++) {
    const text = [...Array(k)].map((_, i) => String.fromCharCode(33 + (i * 37 + k * 11) % 94)).join('');
    const m = tool.qr(text);
    assert.equal(read(m), text);
    for (const [x, y] of [[0, 0], [m.length - 7, 0], [0, m.length - 7]]) assert.equal(m.slice(y, y + 7).map(r => r.slice(x, x + 7).join('')).join(), '1111111,1000001,1011101,1011101,1011101,1000001,1111111', 'las tres esquinas');
  }
  assert.equal(read(tool.qr('https://ñandú.es/')), 'https://ñandú.es/');
  assert.throws(() => tool.qr('x'.repeat(59)), /demasiado larga: 59/);
});
