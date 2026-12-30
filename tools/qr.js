#!/usr/bin/env node
/* StrataFit · la dirección de la app y su código QR (Perfil → Compartir App: src/js/system/compartir), sin dependencias.
   Un código QR es un texto escrito en cuadros, aquí la dirección de la app: la cámara la lee y la abre, sin pasar por ninguna otra web. Se calcula con
   esto, y no en el móvil, porque la dirección es siempre la misma.
   Uso:  node tools/qr.js https://…     cambia la dirección: escribe src/js/system/compartir/qr.js con ella y con su código
         node tools/qr.js --check       falla si el código no es el de la dirección que lleva al lado (lo mira tests/qr.test.mjs)
   Sigue la norma (ISO/IEC 18004): el texto en bytes, la corrección de errores más alta (la H: se lee aunque no se vea casi un tercio, y por eso puede llevar el
   logo en el centro) y el tamaño más pequeño en que cabe, hasta el 6 (58 letras). */
const fs = require('fs'), path = require('path');
const FILE = path.join(__dirname, '..', 'src', 'js', 'system', 'compartir', 'qr.js');
/* por tamaño, del 1 al 6: cuántos bytes lleva, cuántos de ellos son de corrección en cada bloque y cuántos bloques son */
const SIZES = [[26, 17, 1], [44, 28, 1], [70, 22, 2], [100, 16, 4], [134, 22, 4], [172, 28, 4]];

/* ── los bytes: el texto y, para corregir errores, los de Reed-Solomon (cuentas en GF(256), con el polinomio 0x11d) ── */
const EXP = [], LOG = [];
for (let i = 0, x = 1; i < 255; i++, x = x << 1 ^ (x > 127 ? 0x11d : 0)) { EXP[i] = x; LOG[x] = i; }
const times = (a, b) => a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0;
/** Los n bytes de corrección de un bloque: el resto de dividirlo por (x + 1)(x + 2)(x + 4)… */
const correction = (block, n) => {
  let by = [1];
  for (let i = 0; i < n; i++) by = by.concat(0).map((c, k) => c ^ (k ? times(by[k - 1], EXP[i]) : 0));
  const rest = block.concat(Array(n).fill(0));
  block.forEach((_, i) => { const f = rest[i]; by.forEach((c, k) => { rest[i + k] ^= times(c, f); }); });
  return rest.slice(block.length);
};
const bin = (v, n) => v.toString(2).padStart(n, '0');
/** Los bytes del código: el texto, repartido en bloques, y la corrección de cada uno. Van entremezclados: el primero de cada bloque, el segundo… */
const bytesOf = (text, [total, fix, blocks]) => {
  const src = [...Buffer.from(text)], room = total - fix * blocks;
  let bits = '0100' + bin(src.length, 8) + src.map(b => bin(b, 8)).join('');
  bits += '0'.repeat(Math.min(4, room * 8 - bits.length));
  bits += '0'.repeat(-bits.length & 7);
  const data = bits.match(/.{8}/g).map(b => parseInt(b, 2));
  while (data.length < room) data.push(0xec, 0x11);
  data.length = room;
  /* si no salen iguales, los últimos bloques llevan un byte más */
  const parts = [], short = blocks - room % blocks;
  for (let b = 0, at = 0; b < blocks; b++) parts.push(data.slice(at, at += Math.floor(room / blocks) + (b < short ? 0 : 1)));
  const mix = L => L[blocks - 1].flatMap((_, i) => L.map(p => p[i])).filter(v => v != null);
  return mix(parts).concat(mix(parts.map(p => correction(p, fix))));
};

/* ── los cuadros ── */
/* las ocho tramas de la norma: cambian unos cuadros sí y otros no para que no queden manchas grandes ni nada que parezca una esquina */
const MASKS = [(x, y) => (x + y) % 2, (x, y) => y % 2, x => x % 3, (x, y) => (x + y) % 3, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2,
  (x, y) => x * y % 2 + x * y % 3, (x, y) => (x * y % 2 + x * y % 3) % 2, (x, y) => ((x + y) % 2 + x * y % 3) % 2];
/** Qué tal se lee, según la norma (menos es mejor): tiras y manchas del mismo color, lo que parece una esquina y cuánto falta para que haya tanto claro como oscuro. */
const penalty = m => {
  const n = m.length, lines = [...m, ...m.map((_, i) => m.map(r => r[i]))].map(r => r.join(''));
  let p = 0;
  for (const l of lines) {
    for (const [run] of l.matchAll(/0{5,}|1{5,}/g)) p += run.length - 2;
    for (const [, a, b] of ('0000' + l + '0000').matchAll(/(?=(0000)?1011101(0000)?)/g)) p += 40 * (a && b ? 2 : a || b ? 1 : 0);
  }
  for (let y = 1; y < n; y++) for (let x = 1; x < n; x++) if (m[y][x] == m[y - 1][x] && m[y][x] == m[y][x - 1] && m[y][x] == m[y - 1][x - 1]) p += 3;
  return p + 10 * Math.floor(Math.abs(m.flat().filter(Boolean).length * 20 / (n * n) - 10));
};
/** El código de un texto: sus filas, con 1 en los cuadros oscuros. */
const qr = text => {
  const len = Buffer.byteLength(text), size = SIZES.findIndex(([total, fix, blocks]) => total - fix * blocks >= len + 2);
  if (size < 0) throw new Error('demasiado larga: ' + len + ' letras');
  const n = 21 + 4 * size, draft = Array.from({ length: n }, () => Array(n).fill(null));
  /* una marca: cuadrados uno dentro de otro, claros los de `light` */
  const mark = (cx, cy, r, light) => {
    for (let y = Math.max(0, cy - r); y <= Math.min(n - 1, cy + r); y++) for (let x = Math.max(0, cx - r); x <= Math.min(n - 1, cx + r); x++)
      draft[y][x] = light.includes(Math.max(Math.abs(x - cx), Math.abs(y - cy))) ? 0 : 1;
  };
  for (const [x, y] of [[3, 3], [n - 4, 3], [3, n - 4]]) mark(x, y, 4, [2, 4]);
  if (size) mark(n - 7, n - 7, 2, [1]);
  for (let i = 8; i < n - 8; i++) draft[6][i] = draft[i][6] = 1 - i % 2;
  /* dónde va escrito, dos veces, qué corrección y qué trama lleva: 15 bits, del 0 al 14 */
  const format = [...Array(15)].map((_, i) => [i < 6 ? [8, i] : i < 8 ? [8, i + 1] : i < 9 ? [7, 8] : [14 - i, 8], i < 8 ? [n - 1 - i, 8] : [8, n - 15 + i]]);
  format.flat().concat([[8, n - 8]]).forEach(([x, y]) => { draft[y][x] = 1; });
  /* los bytes, en los huecos: de dos en dos columnas, de derecha a izquierda, subiendo y bajando (la columna de puntos no cuenta) */
  const bits = bytesOf(text, SIZES[size]).map(b => bin(b, 8)).join(''), free = [];
  for (let right = n - 1, up = true; right > 0; right -= right == 8 ? 3 : 2, up = !up)
    for (let i = 0; i < n; i++) for (const x of [right, right - 1]) if (draft[up ? n - 1 - i : i][x] == null) free.push([x, up ? n - 1 - i : i]);
  const all = MASKS.map((mask, k) => {
    const m = draft.map(r => r.slice());
    free.forEach(([x, y], i) => { m[y][x] = +(bits[i] || 0) ^ (mask(x, y) ? 0 : 1); });
    let rest = (2 << 3 | k) << 10;
    for (let i = 14; i > 9; i--) if (rest >> i & 1) rest ^= 0x537 << i - 10;
    const word = ((2 << 3 | k) << 10 | rest) ^ 0x5412;
    format.forEach((L, i) => L.forEach(([x, y]) => { m[y][x] = word >> i & 1; }));
    return m;
  });
  return all.reduce((best, m) => penalty(m) < penalty(best) ? m : best);
};

/* ── el módulo de la app ── */
const source = url => `/* ═══ system/compartir/qr ═══
   Versión de pruebas: la dirección de la app publicada, que es siempre su última versión, y su código QR. Lo escribe tools/qr.js: no se edita a mano.
   Define: APP_URL, QR_ROWS
*/
/** La dirección de la app. */
export const APP_URL = '${url}';
/** Las filas del código, de arriba abajo: sus cuadros, 1 el oscuro y 0 el claro, en hexadecimal. */
export const QR_ROWS = '${qr(url).map(r => parseInt(r.join(''), 2).toString(16)).join(' ')}'.split(' ');
`;
module.exports = { FILE, qr, source };
if (require.main === module) {
  const arg = process.argv[2] || '';
  if (arg == '--check') {
    const now = fs.readFileSync(FILE, 'utf8'), url = (/APP_URL = '([^']+)'/.exec(now) || [])[1];
    if (now != source(url)) { console.error('ERROR: el código QR no es el de su dirección (src/js/system/compartir/qr.js): node tools/qr.js ' + url); process.exit(1); }
    console.log('Código QR al día: ' + url);
  }
  else if (/^https:\/\/[\w./~-]+$/.test(arg)) {
    fs.writeFileSync(FILE, source(arg));
    console.log(path.relative(process.cwd(), FILE) + ': ' + arg + ', ' + qr(arg).length + ' cuadros de lado');
  }
  else { console.error('Uso: node tools/qr.js https://…   |   node tools/qr.js --check'); process.exit(1); }
}
