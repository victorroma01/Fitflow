// Versión de pruebas (16-12-2026 y 30-12-2026): los ejercicios con el nombre de su lote de animaciones, los que la librería no tenía y
// los que se cuentan como en su animación (src/js/library/nombres, README.md), sin navegador.
//   node --test tests/nombres.test.mjs
// - Cada ejercicio vinculado a mano a una animación (src/media/ejercicios/animaciones.json) se enseña con el nombre de su
//   lote, y los cinco «pull over», con el que pidió el propietario (31-12-2026); solo esos. Ninguno de esos nombres es el de siempre de otro
//   ejercicio, salvo «Cruce de poleas» (el que se enseña del nuevo), que lleva un espacio duro y no se vuelve a cambiar.
// - Se encuentran por él y por el de siempre; y los cinco «pull over», escritos junto o separado. Donde no es un nombre (el título de la
//   librería, la máquina y cómo se hace) también se lee separado.
// - En inglés, el nombre de siempre de cada uno, con los parches de i18n/en-library, dice lo mismo que el de su lote.
// - Los ejercicios nuevos están en la librería con sus datos y su figura: el cruce de poleas y, desde el 30-12-2026, los pájaros en
//   polea cruzada y con banda, que vuelven con el nombre que se quitó por ser el mismo que otro (data/aliases, EX_RETIRED) y dejan de
//   ser otro nombre de ese.
// - Los 11 que en su animación se hacen de otra forma que en la librería, con el consejo y cómo se hace de esa: el remo con mancuerna
//   (L02-04, corregida el 23-12-2026) y diez de los lotes 12 a 20; la app publicada sigue contando la suya.
// - Todos esos textos, también en inglés, de una longitud razonable y, con ellos puestos, ninguno de la librería se parece a otro.
// - Los parches del material (workout/equipmap): el banco inclinado de las elevaciones tumbado de lado y el remo posterior, sin banco.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import parches from '../tools/parches.js';

globalThis.window = {}; // core/util anota en window que ha cargado
const ROOT = new URL('..', import.meta.url);
const read = f => readFileSync(new URL(f, ROOT), 'utf8');
const { EXERCISES } = await import('../src/js/data/library.js');
const LIB = new Set(EXERCISES.map(e => e.n));
const { EX_ALIASES, EX_RETIRED } = await import('../src/js/data/aliases.js');
const PLAIN_ALIASES = { ...EX_ALIASES }; // los de la app publicada
const { FIG_POSES } = await import('../src/js/data/figposes.js');
const { LOT_NAMES, LOT_EXERCISES, LOT_HOWTO } = await import('../src/js/library/nombres/datos.js');
await import('../src/js/library/nombres/index.js');
const ffP = globalThis.ffPruebas;
const D = JSON.parse(read('src/media/ejercicios/animaciones.json'));
const NEW = LOT_EXERCISES[0];
const REAR = LOT_EXERCISES.slice(1);
/* los que no se enseñan con el nombre de su lote, sino con el que pidió el propietario: los cinco «pull over», separado */
const ASKED = {
  'Jalón con brazos rectos con cuerda': 'Pull over con cuerda', 'Pullover en polea': 'Pull over en polea', 'Pullover máquina': 'Pull over máquina',
  'Pullover mancuerna': 'Pull over mancuerna', 'Pullover con barra Z': 'Pull over con barra Z'
};
/* lo que cuenta la versión de pruebas de los nuevos y de los de LOT_HOWTO: nombre → [consejo, cómo se hace] */
const TEXTS = new Map([...LOT_EXERCISES.map(x => [x.n, x.es]), ...Object.entries(LOT_HOWTO)]);

test('cada ejercicio vinculado a mano se enseña con el nombre de su lote, y los cinco «pull over», con el que pidió el propietario; solo esos', () => {
  /* el remo alto en máquina (30-12-2026), no: el propietario pidió que conservara el suyo */
  const hand = D.m.filter(r => r.vinculo == 'confirmado por el propietario' && r.ejercicio != 'Remo alto en máquina');
  assert.equal(hand.length, 11);
  assert.deepEqual({ ...Object.fromEntries(hand.map(r => [r.ejercicio, r.nombre_entrega])), ...ASKED }, LOT_NAMES);
  /* los que pidió conservan su ficha: su animación va por el nombre de siempre, que no cambia */
  assert.deepEqual(D.m.filter(r => r.ejercicio in ASKED).map(r => r.id + ' ' + r.ejercicio).sort(),
    ['L09-08 Pullover mancuerna', 'L09-09 Pullover con barra Z', 'L13-01 Pullover en polea', 'L13-02 Pullover máquina', 'L13-03 Jalón con brazos rectos con cuerda']);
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

test('los cinco «pull over» se ven escritos separado, y se encuentran escritos junto o separado', () => {
  assert.deepEqual([...LIB].filter(n => /pull ?over/i.test(n) || n in ASKED).sort(), Object.keys(ASKED).sort());
  /* y como también se dicen */
  const more = { 'Pullover en polea': 'en polea alta', 'Pullover máquina': 'en máquina', 'Pullover mancuerna': 'con mancuerna' };
  for (const [n, s] of Object.entries(ASKED)) {
    assert.equal(ffP.exShown(n), s);
    const t = (n + ' ' + EX_ALIASES[n]).toLowerCase();
    for (const w of [s.slice(10), more[n] || s.slice(10)])
      for (const x of ['pull over ', 'pullover '])
        assert.ok(t.includes(x + w.toLowerCase()), n + ': ' + x + w);
    assert.ok(EX_ALIASES[n].startsWith(PLAIN_ALIASES[n] || ''), n + ': pierde los que tenía');
  }
});

test('y donde la app dice «pullover» sin ser el nombre de un ejercicio, también separado: su título en la librería, la máquina y cómo se hace', () => {
  const P = parches.allPatches().filter(p => /pull ?over/i.test(p.busca) && !p.archivo.startsWith('i18n/'));
  assert.deepEqual(P.map(p => p.archivo).sort(), ['data/equipment.js', 'data/exinfo.js', 'data/library.js']);
  /* con los parches, y fuera de los nombres de siempre, que no cambian, no queda ninguno junto en lo que se lee en español */
  const old = new RegExp(Object.keys(ASKED).join('|'), 'g');
  for (const p of P) {
    const src = read('src/js/' + p.archivo);
    assert.equal(src.split(p.busca).length, 2, p.busca);
    assert.deepEqual(src.replace(p.busca, p.pon).replace(old, '').match(/.{0,20}\bpullover\b(?!-machine).{0,20}/gi), null, p.archivo);
  }
});

test('en inglés, el nombre de siempre de cada uno (con los parches de i18n/en-library) dice lo mismo que el de su lote', () => {
  const dict = src => Object.fromEntries([...src.matchAll(/^ {2}"((?:[^"\\]|\\.)*)": "((?:[^"\\]|\\.)*)",?$/gm)].map(m => [m[1], m[2]]));
  let lib = read('src/js/i18n/en-library.js');
  const P = parches.allPatches().filter(p => p.archivo == 'i18n/en-library.js');
  assert.equal(P.length, 10); // cinco nombres de los lotes 01 a 10; tres de los «pull over»; «Leaning lateral raises» y la máquina de elevaciones laterales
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
  assert.equal(EN['Elevaciones laterales inclinado'], 'Leaning lateral raises');
  assert.equal(EN['Jalón con brazos rectos con cuerda'], 'Rope pullover');
  assert.equal(EN['Pull over'], 'Pullover');
  assert.equal(EN['Máquina de pull over'], 'Pullover machine');
  for (const x of LOT_EXERCISES)
    assert.ok(EN[x.n], 'sin inglés: ' + x.n);
  const names = [...LIB, ...LOT_EXERCISES.map(x => x.n)].map(n => EN[n] || n);
  assert.deepEqual(names.filter((n, i) => names.indexOf(n) != i), [], 'dos ejercicios con el mismo nombre en inglés');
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

test('los pájaros en polea cruzada y con banda vuelven a la librería con su nombre: sus datos, su sitio y su figura', () => {
  const of = n => EXERCISES.find(x => x.n == n);
  assert.deepEqual(REAR.map(x => x.n), ['Pájaros en polea cruzada', 'Pájaros con banda']);
  for (const [x, same, before, after] of [[REAR[0], 'Pájaros en polea', 'Pájaros en polea', 'Face pull'], [REAR[1], 'Pull-apart con banda', 'Pájaros en banco inclinado', 'Face pull con banda']]) {
    const e = of(x.n), old = of(same);
    assert.equal(EX_RETIRED.get(x.n), same);
    /* del mismo grupo, tipo, músculos y material que el que ocupó su sitio, y en la lista, entre los pájaros */
    assert.deepEqual([e.c, e.g, e.t, e.q, e.p, e.s], [old.c, old.g, old.t, old.q, old.p, old.s], x.n);
    assert.ok(of(before).k < e.k && e.k < of(after).k, x.n);
    assert.equal(FIG_POSES[x.n], FIG_POSES[same]);
    /* al buscarlo ya no sale el otro (y que lo guardado con ese nombre vuelve a ser suyo, en tests/nombres.py) */
    assert.ok(PLAIN_ALIASES[same].includes(x.n) && !EX_ALIASES[same].includes(x.n), x.n);
  }
});

const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9ñ ]+/g, ' ').split(/\s+/).filter(Boolean);
const shingles = s => {
  const w = norm(s), o = new Set();
  for (let i = 0; i + 2 < w.length; i++)
    o.add(w[i] + ' ' + w[i + 1] + ' ' + w[i + 2]);
  return o;
};
const jaccard = (a, b) => {
  let n = 0;
  for (const x of a)
    if (b.has(x))
      n++;
  return n / (a.size + b.size - n);
};

test('el consejo y cómo se hace de los nuevos y de los 11 que se cuentan como se ven: ninguno se parece a otro, y también en inglés', () => {
  const rows = read('src/js/data/exinfo.js').match(/setExInfo\(`([\s\S]*)`\);/)[1].trim().split('\n').map(l => l.split('|'));
  /* la librería de la versión de pruebas: la de la app con estos puestos */
  const all = [...rows.filter(r => !TEXTS.has(r[0])), ...[...TEXTS].map(([n, t]) => [n, ...t])];
  assert.equal(all.length, LIB.size + LOT_EXERCISES.length);
  const en = Object.fromEntries([...read('src/js/i18n/en-nombres.js').matchAll(/^ {2}"((?:[^"\\]|\\.)*)": "((?:[^"\\]|\\.)*)",?$/gm)].map(m => [m[1], m[2]]));
  for (const k of [1, 2]) {
    const sh = all.map(r => [r[0], shingles(r[k])]);
    for (const [n, t] of TEXTS) {
      const s = t[k - 1];
      assert.ok(s.length >= [0, 25, 90][k] && s.length <= [0, 190, 480][k] && /[.!]$/.test(s), n + ': ' + s.length);
      const mine = shingles(s);
      assert.deepEqual(sh.filter(r => r[0] != n && jaccard(mine, r[1]) > .5).map(r => r[0]), [], n + ': se parece');
      const e = en[s];
      assert.ok(e, 'sin inglés: ' + s.slice(0, 40));
      assert.ok(/[.!]$/.test(e) && e.length > s.length * .5 && e.length < s.length * 1.9 && !/[áéíóúñ¿¡]/i.test(e), n + ': su inglés');
    }
  }
  /* y la versión de pruebas los da a library/howto en el idioma de la app (lotExInfo) */
  assert.deepEqual(ffP.lotExInfo(), [...TEXTS].map(([n, t]) => [n, ...t]));
});

/* los que se cuentan como en su animación → lo que se ve en ella y lo que ya no tienen que decir */
const AS_SEEN = {
  'Remo mancuerna': [/ambos pies en el suelo.*respaldo del banco ajustado a 45°/, /apoya una rodilla|mano y rodilla/i],
  'Remo en polea alta': [/agarre estrecho.*codos cerca de los costados/, /codos abiertos|cuerda/],
  'Press hombro en polea': [/ponte de pie a su lado, con el agarre en la mano más cercana/, /dos poleas/],
  'Elevaciones laterales en polea': [/entre dos poleas bajas.*eleva los dos brazos/, /mano más alejada/],
  'Elevaciones laterales inclinado': [/Agárrate a un poste.*deja caer el cuerpo recto/, /banco|Túmbate/],
  'Elevaciones laterales a una mano en polea': [/libre en la cintura.*mano más alejada/, /poste/],
  'Elevaciones laterales tumbado de lado': [/Inclina el banco unos 30°, túmbate de lado/, /banco plano|en el suelo/],
  'Elevaciones frontales en polea': [/con ella a un lado.*mano más cercana/, /entre las piernas|De espaldas/],
  'Pájaros en polea': [/polea a la altura del hombro y ponte de lado a ella.*mano más alejada/, /dos poleas|mano contraria/],
  'Sentadilla frontal': [/cruza los brazos por encima para sujetarla/, /barra con los dedos/],
  'Sentadilla con bandas': [/sujeta un extremo con cada mano a la altura de los hombros/, /detrás del cuello/]
};

test('los 11 que se hacen de otra forma que en la librería, contados como en su animación; la app publicada, igual', () => {
  assert.deepEqual(Object.keys(LOT_HOWTO), Object.keys(AS_SEEN));
  for (const [n, [yes, no]] of Object.entries(AS_SEEN)) {
    const t = LOT_HOWTO[n].join(' ');
    assert.match(t, yes, n);
    assert.doesNotMatch(t, no, n);
    assert.ok(D.m.some(r => r.ejercicio == n), n + ': sin animación');
  }
  /* la de la app publicada no cambia: su figura sigue siendo la de la rodilla en el banco */
  assert.match(read('src/js/data/exinfo.js'), /^Remo mancuerna\|Apoya mano y rodilla en el banco/m);
  assert.equal(FIG_POSES['Remo mancuerna'], 'row db');
});

test('el material de los que se ven con otro (workout/equipmap, con sus parches): el banco inclinado y sin banco', async () => {
  let src = read('src/js/workout/equipmap.js');
  const P = parches.allPatches().filter(p => p.archivo == 'workout/equipmap.js');
  assert.equal(P.length, 2);
  for (const p of P) {
    assert.equal(src.split(p.busca).length, 2, p.para);
    src = src.replace(p.busca, () => p.pon);
  }
  src = src.replace(/from '\.\.\//g, `from '${new URL('src/js/', ROOT)}`);
  const { dayGear } = await import('data:text/javascript,' + encodeURIComponent(src));
  assert.deepEqual(dayGear(['Elevaciones laterales tumbado de lado']), ['dumbbell', 'bench-incline']);
  assert.deepEqual(dayGear(['Remo posterior con mancuernas']), ['dumbbell']);
  /* los de su familia, como estaban; y los nuevos, el suyo */
  assert.deepEqual(dayGear(['Elevaciones laterales sentado']), ['dumbbell', 'bench']);
  assert.deepEqual(dayGear(['Remo con apoyo en pecho']), ['dumbbell', 'bench-incline']);
  assert.deepEqual(REAR.map(x => dayGear([x.n])), [['cable'], ['long-band']]);
});

test('la app publicada no lleva nada de esto', () => {
  const main = read('src/js/main.js');
  assert.doesNotMatch(main, /nombres|LOT_NAMES/);
  assert.doesNotMatch(read('src/js/core/i18n.js'), /exShown|ffPruebas/);
  assert.doesNotMatch(read('src/js/core/html.js'), /exShown|ffPruebas/);
  assert.deepEqual(LOT_EXERCISES.filter(x => LIB.has(x.n)), []);
});
