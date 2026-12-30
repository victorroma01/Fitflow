// Versión de pruebas (16-12-2026): las animaciones de los ejercicios (src/js/extras/animaciones, README.md), sin navegador.
//   node --test tests/animaciones.test.mjs
// Lo que se importó de las entregas de los lotes 01 a 10 (16-12-2026) y 11 a 20 (30-12-2026) y del remo alto en máquina, suelto (30-12-2026),
// con tools/animaciones.py (src/media/ejercicios/animaciones.json):
// - cada archivo está y es el que dice el JSON (SHA-256), con su huella en el nombre; no sobra ninguno ni hay dos iguales;
// - las 199 fichas, vinculadas a 199 ejercicios distintos, y ninguna sin vincular. De los lotes 01 a 10, 98: 87 de la librería por su
//   nombre exacto y 11 que confirmó a mano el propietario el 16-12-2026 (9 de la librería; L08-04, el cruce de poleas de siempre, el
//   de las poleas altas, y L08-02, que pasó de él al cruce de poleas nuevo de la versión de pruebas: library/nombres). De los lotes 11
//   a 20, las 100, con el material de su ejercicio: 97 por su nombre exacto (dos, de ejercicios que añade la versión de pruebas: los
//   pájaros en polea cruzada y con banda) y 3 por el que tenía antes en la librería (data/aliases, EX_RETIRED), que el 30-12-2026
//   tomaron el sitio de las tres del lote 02 y 03 que tenía (L02-08, L02-10 y L03-02), a petición del propietario;
// - el remo alto en máquina, el último de Espalda que se veía con su figura 3D: con su vídeo y su postura de inicio, tal cual, y con el
//   nombre de siempre, como pidió el propietario. Ya la tienen todos los de Espalda, Pecho y Hombros;
// - L05-01B (la ficha adicional del lote 05) es la suya, «Curl martillo alterno»; L10-02 reutiliza los archivos de L09-10 y no
//   se copian dos veces; las duraciones son las de la entrega (2,8 s; L09-05, 5,6 s; L09-06, 2,85 s; L11-06, 5 s; L13-07 y L17-07,
//   4,2 s);
// - las 22 sustituidas por ID con las entregas de corrección (tools/animaciones.py --sustituir): el 16-12-2026, el lote 01 R4,
//   L09-08 con el pantalón blanco, L09-09 y L09-10 V14 y el lote 10 V15; el 17-12, L08-08 sobre negro puro, L07-01 a L07-03
//   con el encuadre corregido y L04-06 V4; el 23-12, L02-04, de pie con el banco a 45°. Llevan sus vídeos, y L10-02 sigue a
//   L09-10;
// - los retoques del 17-12-2026 (--portadas-del-video y --recomprimir 17): las portadas de los lotes 01 a 10, del primer fotograma de
//   su vídeo y todas a 960 × 540; los 10 vídeos del lote 08, comprimidos otra vez con CRF 17 (L08-08 trae ya el suyo con CRF 17). Los lotes 11
//   a 20 van tal cual llegaron, los vídeos y las portadas;
// - indice.js (lo que lee la app) es el que sale del JSON, y la app publicada no lleva nada de esto.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';

globalThis.window = {}; // core/util anota en window que ha cargado
const { EXERCISES } = await import('../src/js/data/library.js');
const { EX_RETIRED } = await import('../src/js/data/aliases.js');
const { LOT_EXERCISES, LOT_NAMES } = await import('../src/js/library/nombres/datos.js');
const { ANIM } = await import('../src/js/extras/animaciones/indice.js');
const ROOT = new URL('..', import.meta.url);
const MEDIA = new URL('src/media/ejercicios/', ROOT);
const D = JSON.parse(readFileSync(new URL('animaciones.json', MEDIA), 'utf8'));
const sha = p => createHash('sha256').update(readFileSync(p)).digest('hex');
const LIB = new Set(EXERCISES.map(e => e.n));
/* la entrega de los lotes 11 a 20, y lo que es de ella */
const SECOND = 'StrataFit_Maestro_Lotes_11_a_20_Claude.zip';
const isNew = r => /^L(1[1-9]|20)-/.test(r.id);
/* y la del remo alto en máquina, de una sola ficha y sin ID (se llama como sus archivos), que también va tal cual llegó */
const HIGH_ROW = 'Remo_Alto_Hammer';
const asDelivered = r => isNew(r) || r.id == HIGH_ROW;
/* y los que añade la versión de pruebas a la librería (library/nombres) */
const TEST_EX = new Set(LOT_EXERCISES.map(e => e.n));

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
  assert.equal(files.filter(f => f.endsWith('.mp4')).length, 198);
  assert.equal(files.length, 594);
});

/* las 11 que el propietario confirmó a mano el 16-12-2026: 9 a la vez y, después, L08-04 (el cruce de poleas de siempre, que se
   enseña como «Cruce de poleas alto») y L08-02 (el cruce de poleas nuevo de la versión de pruebas); y el remo alto en máquina, el
   30-12-2026 */
const HAND = {
  'L01-02': 'Flexiones con manos elevadas', 'L01-03': 'Flexiones con pies elevados', 'L01-04': 'Press banca',
  'L01-05': 'Press inclinado barra', 'L01-06': 'Press banca mancuernas', 'L01-07': 'Press inclinado mancuernas',
  'L01-08': 'Aperturas mancuernas', 'L02-04': 'Remo mancuerna', 'L08-02': 'Cruce de poleas medio', 'L08-04': 'Cruce de poleas',
  'L09-01': 'Fondos', [HIGH_ROW]: 'Remo alto en máquina'
};

/* las tres de los lotes 11 a 20 que, el 30-12-2026, tomaron el sitio de la que tenía su ejercicio → el ejercicio y la de antes */
const INSTEAD = {
  'L12-05': ['Remo con apoyo en pecho', 'L02-08'], 'L13-01': ['Pullover en polea', 'L02-10'], 'L20-03': ['Prensa', 'L03-02']
};

test('las 199 fichas, vinculadas a 199 ejercicios distintos: 184 por su nombre exacto, 12 confirmadas a mano y 3 por su nombre de antes', () => {
  assert.equal(D.m.length, 199);
  assert.equal(new Set(D.m.map(r => r.id)).size, 199);
  const names = D.m.map(r => r.ejercicio);
  assert.equal(new Set(names).size, 199, 'un ejercicio con dos animaciones');
  const by = how => Object.fromEntries(D.m.filter(r => r.vinculo == how).map(r => [r.id, r.ejercicio]));
  assert.deepEqual(by('confirmado por el propietario'), HAND);
  assert.deepEqual(by('su nombre de antes en la librería'), Object.fromEntries(Object.entries(INSTEAD).map(([i, [n]]) => [i, n])));
  assert.equal(Object.keys(by('nombre exacto')).length, 184);
  assert.deepEqual(D.m.filter(r => r.vinculo == 'nombre exacto' && r.ejercicio != r.nombre_entrega).map(r => r.id), []);
  assert.deepEqual(names.filter(n => !LIB.has(n) && !TEST_EX.has(n)), [], 'no son de la librería');
  assert.deepEqual(names.filter(n => TEST_EX.has(n)), ['Cruce de poleas medio', 'Pájaros en polea cruzada', 'Pájaros con banda']);
  assert.deepEqual(D.sin_vincular, []);
});

test('los lotes 11 a 20: las 100 con su ejercicio, del mismo material; tres, en lugar de la que tenía', () => {
  const rows = D.m.filter(isNew);
  assert.deepEqual(rows.map(r => r.id), Array.from({ length: 100 }, (_, i) => `L${11 + Math.floor(i / 10)}-${String(i % 10 + 1).padStart(2, '0')}`));
  assert.deepEqual(rows.filter(r => r.entrega != SECOND).map(r => r.id), []);
  const lib = new Map([...EXERCISES, ...LOT_EXERCISES].map(e => [e.n, e]));
  assert.deepEqual(rows.filter(r => lib.get(r.ejercicio).q != r.material).map(r => r.id), [], 'otro material');
  /* el grupo también, menos el pull-apart con banda: la entrega lo pone en Espalda, y la librería, en Hombros */
  assert.deepEqual(rows.filter(r => lib.get(r.ejercicio).g != r.grupo).map(r => r.id), ['L15-01']);
  /* las tres que tomaron el sitio de otra: su nombre en la entrega es el que tenía antes el ejercicio; la de antes ya no está, ni sus
     archivos, y queda apuntada */
  assert.deepEqual(Object.fromEntries(rows.filter(r => r.en_lugar_de).map(r => [r.id, [r.ejercicio, r.en_lugar_de]])), INSTEAD);
  assert.deepEqual(D.relevadas.map(x => [x.por, [x.ejercicio, x.id]]), Object.entries(INSTEAD));
  for (const [id, [n, before]] of Object.entries(INSTEAD)) {
    assert.equal(EX_RETIRED.get(rows.find(r => r.id == id).nombre_entrega), n, id);
    assert.ok(!D.m.some(r => r.id == before) && !readdirSync(new URL('m/', MEDIA)).some(f => f.startsWith(before)), before + ': sigue ahí');
  }
});

test('el remo alto en máquina: su vídeo y su postura de inicio, tal cual, con el nombre de siempre; y en Espalda ya no falta ninguno', () => {
  const r = D.m.find(x => x.id == HIGH_ROW);
  assert.deepEqual([r.ejercicio, r.grupo, r.material, r.duracion_s, r.fotogramas, r.fps], ['Remo alto en máquina', 'Espalda', 'Máquina', 2.8, 168, 60]);
  assert.equal(r.sha256, '233930b266928c32616b59b11cc36e1ad797f9d840b015a621cbe4c13a8c8ef3', 'su vídeo');
  assert.deepEqual([r.portada_entrega, r.sha256_portada], ['posturas/Remo_Alto_Hammer_inicio.webp', '81fe5a97028dfca1784669311ae14680c8a62e029d9d56835867c795460bc2ea'], 'su portada, la postura de inicio');
  assert.ok(!Object.hasOwn(LOT_NAMES, r.ejercicio), 'se ve con otro nombre');
  for (const g of ['Espalda', 'Pecho', 'Hombros'])
    assert.deepEqual([...EXERCISES, ...LOT_EXERCISES].filter(e => e.g == g && !ANIM.m[e.n]).map(e => e.n), [], g + ': sin animación');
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
  assert.deepEqual(D.m.filter(r => r.duracion_s != 2.8).map(r => [r.id, r.duracion_s]),
    [['L09-05', 5.6], ['L09-06', 2.85], ['L11-06', 5], ['L13-07', 4.2], ['L17-07', 4.2]]);
  assert.deepEqual(D.m.filter(r => r.fps != 60 || Math.round(r.duracion_s * 60) != r.fotogramas).map(r => r.id), []);
});

/* las sustituidas el 16-12-2026, el 17-12 y el 23-12: ficha → [la entrega de corrección, las 8 primeras cifras del SHA-256 de su vídeo] */
const REPLACED = {
  'L01-05': ['StrataFit_Lote_01_Integracion_Claude.zip', '241f0c02'], 'L01-06': ['StrataFit_Lote_01_Integracion_Claude.zip', '10ca0055'],
  'L01-07': ['StrataFit_Lote_01_Integracion_Claude.zip', '1708cf6c'], 'L01-09': ['StrataFit_Lote_01_Integracion_Claude.zip', '7bc4190c'],
  'L09-08': ['StrataFit_L09-08_Pantalon_Blanco_Claude.zip', '4c78c70d'], 'L09-09': ['StrataFit_Lote_10_V15_Claude.zip', '2700832c'],
  'L09-10': ['StrataFit_Lote_10_V15_Claude.zip', '413533f8'], 'L10-01': ['StrataFit_Lote_10_V15_Claude.zip', 'edf79f30'],
  'L10-03': ['StrataFit_Lote_10_V15_Claude.zip', '0e3eec4e'], 'L10-04': ['StrataFit_Lote_10_V15_Claude.zip', '708ce9e2'],
  'L10-05': ['StrataFit_Lote_10_V15_Claude.zip', '63dd135f'], 'L10-06': ['StrataFit_Lote_10_V15_Claude.zip', '73503da7'],
  'L10-07': ['StrataFit_Lote_10_V15_Claude.zip', '96ec62a5'], 'L10-08': ['StrataFit_Lote_10_V15_Claude.zip', '8211ce88'],
  'L10-09': ['StrataFit_Lote_10_V15_Claude.zip', '8a030d87'], 'L10-10': ['StrataFit_Lote_10_V15_Claude.zip', 'd557d207'],
  'L08-08': ['StrataFit_L08-08_Fondo_Negro_Claude.zip', '38c9d073'], 'L07-01': ['StrataFit_L07_01-03_Encuadre_Claude.zip', '58b2d91c'],
  'L07-02': ['StrataFit_L07_01-03_Encuadre_Claude.zip', 'fae0ac2d'], 'L07-03': ['StrataFit_L07_01-03_Encuadre_Claude.zip', 'dc709f81'],
  'L04-06': ['StrataFit_L04-06_Apertura_V4_Claude.zip', '5f76fde3'], 'L02-04': ['StrataFit_L02-04_Remo_Banco_45_Fundido_Symmetry_Claude.zip', '59fecd26']
};

test('las 22 sustituidas llevan el vídeo de su entrega de corrección; L10-02 sigue a L09-10; las demás, el de los lotes', () => {
  const by = Object.fromEntries(D.m.map(r => [r.id, r]));
  for (const [id, [delivery, h]] of Object.entries(REPLACED)) {
    assert.equal(by[id].entrega, delivery, id);
    assert.equal(by[id].sha256.slice(0, 8), h, id);
    assert.ok(by[id].mp4.startsWith(id + '.'), id + ': sus archivos, con su ID');
  }
  assert.equal(by['L10-02'].sha256.slice(0, 8), '413533f8');
  assert.equal(by['L10-02'].entrega, 'StrataFit_Lote_10_V15_Claude.zip');
  assert.deepEqual(D.m.filter(r => !asDelivered(r) && !(r.id in REPLACED) && r.id != 'L10-02' && r.entrega != 'StrataFit_Maestro_Lotes_01_a_10_Pruebas.zip').map(r => r.id), []);
  /* cada sustitución está apuntada, con lo que cambió */
  assert.deepEqual(D.entregas.flatMap(e => e.sustituye || []).sort(), Object.keys(REPLACED).sort());
});

/* el ancho y el alto de un WebP, de su cabecera (VP8 con pérdida, VP8L sin pérdida o VP8X extendido) */
const webpSize = b => {
  assert.equal(b.toString('latin1', 0, 4) + b.toString('latin1', 8, 12), 'RIFFWEBP');
  const kind = b.toString('latin1', 12, 16);
  if (kind == 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  if (kind == 'VP8L') { const v = b.readUInt32LE(21); return [(v & 0x3fff) + 1, ((v >>> 14) & 0x3fff) + 1]; }
  if (kind == 'VP8X') return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1];
  return [0, 0];
};
/* el CRF con el que se comprimió un vídeo, de lo que x264 deja escrito en él */
const crfOf = p => (readFileSync(p).toString('latin1').match(/ crf=([0-9.]+) /) || [])[1];

test('los retoques del 17-12: las portadas, del primer fotograma y a 960 × 540; el lote 08, con CRF 17', () => {
  for (const r of D.m) {
    const b = readFileSync(new URL('m/' + r.portada, MEDIA));
    assert.deepEqual(webpSize(b), [960, 540], r.id + ': su portada');
    assert.ok(b.length < (asDelivered(r) ? 175000 : 25000), r.id + ': su portada pesa ' + b.length + ' B');
  }
  /* las de los lotes 11 a 20 son las de la entrega: ya son el primer fotograma de su vídeo (lo mira la herramienta al importarlas) */
  assert.equal(D.entregas.find(e => e.archivo == SECOND).portadas, '100 de la entrega, tal cual, y 0 del primer fotograma del vídeo');
  /* las 97 de los lotes 01 a 10 que tienen sus archivos, rehechas del primer fotograma de su vídeo (L10-02 usa la de L09-10) */
  const own = D.m.filter(r => !r.reutiliza && !asDelivered(r));
  assert.equal(own.length, 97);
  /* la portada de cada una sale del primer fotograma: la rehízo el retoque o, si después llegó otra entrega, su importación */
  const last = id => D.entregas.filter(e => (e.sustituye || []).includes(id)).at(-1);
  const fromImport = r => Boolean(last(r.id)?.portadas);
  assert.deepEqual(own.filter(r => !fromImport(r) && !(r.retoques || []).some(t => t.includes('portada del primer fotograma'))).map(r => r.id), []);
  /* una ficha sustituida pierde los retoques de sus archivos de antes */
  assert.deepEqual(own.filter(r => fromImport(r) && r.retoques).map(r => r.id), []);
  const lot8 = D.m.filter(r => r.lote == 8 || r.id.startsWith('L08-')).map(r => r.id).sort();
  assert.deepEqual(lot8, ['L08-01', 'L08-02', 'L08-03', 'L08-04', 'L08-05', 'L08-06', 'L08-07', 'L08-08', 'L08-09', 'L08-10']);
  for (const r of D.m) {
    const crf = crfOf(new URL('m/' + r.mp4, MEDIA));
    if (lot8.includes(r.id)) {
      assert.equal(crf, '17.0', r.id);
      if (!fromImport(r)) assert.ok(r.retoques.some(t => t.startsWith('2026-12-17: vídeo comprimido otra vez con CRF 17')), r.id);
    } else assert.ok(asDelivered(r) || +crf >= 13, r.id + ': CRF ' + crf);
  }
  assert.deepEqual(D.retoques.map(t => [t.fecha, t.fichas.length]), [['2026-12-17', 100], ['2026-12-17', 10]]);
});

test('indice.js, lo que lee la app, es el que sale del JSON (y tools/animaciones.py --comprobar no ve nada raro)', () => {
  const out = execFileSync('python3', [new URL('tools/animaciones.py', ROOT).pathname, '--comprobar'], { encoding: 'utf8' });
  assert.match(out, /199 animaciones vinculadas, 594 archivos, 0 sin vincular: todo cuadra/);
  assert.equal(Object.keys(ANIM.m).length, 199);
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
