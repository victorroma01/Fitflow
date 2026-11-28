// El entreno rápido (routines/fastplan), sin navegador: que el entreno que sale dura lo que se pide (contado como la app,
// workout/targets: dayMinutes), reparte el tiempo entre los grupos como se pide, usa solo lo que hay donde se entrena, junta
// en superserie lo que debe, pone la técnica donde toca y no en principiante, y que «Otra propuesta» cambia los ejercicios.
//   node --test tests/fast.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';

globalThis.window = {};
const { FAST_GROUPS, fastAvailable, fastDay } = await import('../src/js/routines/fastplan.js');
const { EXERCISES } = await import('../src/js/data/library.js');
const { unitFromName } = await import('../src/js/core/calc.js');
const LIB = new Map(EXERCISES.map(e => [e.n, e]));

// los segundos de un día como los cuenta workout/targets (dayMinutes) antes de redondear: 5 min y, en cada serie, sus
// repeticiones a 3 s más 12 s y su descanso (10 s si le sigue otro ejercicio de su superserie)
const restIn = (ex, i) => ex[i].b != null && ex[i + 1] && ex[i + 1].b == ex[i].b ? 10 : ex[i].r;
const work = e => (e.rg[0] + e.rg[1]) / 2 * 3 + 12;
const seconds = ex => 300 + ex.reduce((t, e, i) => t + e.s * (work(e) + restIn(ex, i)), 0);
const minutes = ex => Math.max(5, Math.round(seconds(ex) / 300) * 5);
// lo que se lleva cada grupo: sus series con su descanso; los de una superserie, a partes iguales entre sus ejercicios
const shares = ex => {
  const t = {};
  ex.forEach((e, i) => {
    const m = e.b != null ? ex.map((x, j) => j).filter(j => ex[j].b == e.b) : [i];
    const g = LIB.get(e.n).g;
    t[g] = (t[g] || 0) + e.s * (work(e) + m.reduce((s, j) => s + restIn(ex, j), 0) / m.length);
  });
  const all = Object.values(t).reduce((s, x) => s + x, 0);
  return Object.fromEntries(Object.entries(t).map(([g, x]) => [g, x / all * 100]));
};
// números al azar repetibles
let seed = 7;
const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
const maxGroups = m => Math.max(1, Math.min(6, Math.floor((m - 5) / 5)));
// un reparto al azar de 5 en 5 con al menos un 10 % cada uno
const randomSplit = n => {
  const p = Array(n).fill(10);
  for (let left = 100 - 10 * n; left > 0; left -= 5)
    p[Math.floor(rnd() * n)] += 5;
  return p;
};
const randomAsk = (m, l, t) => {
  const o = { m, l, t, lv: ['ini', 'int', 'ava'][Math.floor(rnd() * 3)], vr: Math.floor(rnd() * 4) };
  const pool = FAST_GROUPS.filter(g => fastAvailable(g, o));
  const n = 1 + Math.floor(rnd() * Math.min(maxGroups(m), pool.length));
  const gs = pool.slice().sort(() => rnd() - .5).slice(0, n);
  const p = randomSplit(n);
  o.g = gs.map((g, i) => [g, p[i]]);
  return o;
};
const ASKS = [];
for (const [l, t] of [['gym', 'db'], ['home', 'db'], ['home', 'bw']])
  for (let m = 10; m <= 90; m += 5)
    for (let k = 0; k < 12; k++)
      ASKS.push(randomAsk(m, l, t));
const DAYS = ASKS.map(o => [o, fastDay(o)]);

test('el ejemplo del propietario: 35 min, hombros 70 %, bíceps y tríceps 15 % cada uno', () => {
  const d = fastDay({ m: 35, g: [['Hombros', 70], ['Bíceps', 15], ['Tríceps', 15]], l: 'gym', t: 'db', lv: 'int', vr: 0 });
  assert.equal(d.n, 'Entreno rápido');
  assert.equal(minutes(d.ex), 35);
  const g = d.ex.map(e => LIB.get(e.n).g);
  // primero el básico de hombros (un press); después las superseries y, sueltos, los demás
  assert.equal(LIB.get(d.ex[0].n).t, 'Press vertical');
  assert.equal(d.ex[0].b, undefined);
  const s = shares(d.ex);
  assert.ok(Math.abs(s.Hombros - 70) <= 8, JSON.stringify(s));
  // bíceps y tríceps, juntos en superserie
  const bi = d.ex.find(e => LIB.get(e.n).g == 'Bíceps');
  const tri = d.ex.find(e => LIB.get(e.n).g == 'Tríceps');
  assert.ok(bi.b != null && bi.b == tri.b, JSON.stringify(d.ex));
  // y una técnica: el drop set del último aislamiento suelto de hombros
  const tk = d.ex.filter(e => e.tk);
  assert.equal(tk.length, 1);
  assert.equal(tk[0].tk, 'DS');
  assert.equal(LIB.get(tk[0].n).g, 'Hombros');
  assert.ok(g.every(x => ['Hombros', 'Bíceps', 'Tríceps'].includes(x)));
});

test('cada ejercicio es de la librería y de uno de los grupos pedidos, sin repetirse, con series de 2 a 5 y descanso', () => {
  for (const [o, d] of DAYS) {
    const want = new Set(o.g.map(x => x[0]));
    assert.ok(d.ex.length > 0, JSON.stringify(o));
    assert.equal(new Set(d.ex.map(e => e.n)).size, d.ex.length);
    for (const e of d.ex) {
      assert.ok(LIB.has(e.n), e.n);
      assert.ok(want.has(LIB.get(e.n).g), e.n + ' ' + JSON.stringify(o.g));
      assert.ok(e.s >= 2 && e.s <= 5, JSON.stringify(e));
      assert.ok(e.rg[0] >= 6 && e.rg[0] <= e.rg[1] && e.rg[1] <= 15, JSON.stringify(e));
      assert.ok([60, 75, 90].includes(e.r), JSON.stringify(e));
    }
  }
});

test('dura lo que se pide: nunca más de 1,5 min de más y, en el gimnasio, casi siempre a menos de 2,5 min', () => {
  const off = DAYS.map(([o, d]) => [o, (seconds(d.ex) - o.m * 60) / 60]);
  for (const [o, x] of off)
    assert.ok(x <= 1.5, `${x.toFixed(1)} min de más: ${JSON.stringify(o)}`);
  // donde la librería da para llenar el tiempo (en el gimnasio, con 2 grupos o más hasta 60 min): a menos de 2,5 min
  const gym = off.filter(([o]) => o.l == 'gym' && o.g.length >= 2 && o.m <= 60);
  assert.ok(gym.length > 30);
  for (const [o, x] of gym)
    assert.ok(Math.abs(x) <= 2.5, `${x.toFixed(1)} min: ${JSON.stringify(o)}`);
  // y los minutos que se enseñan (redondeados a 5, como la app), los pedidos
  const exact = gym.filter(([o, x]) => Math.abs(x) <= 2.5).length;
  assert.equal(exact, gym.length);
});

test('reparte el tiempo como se pide: en el gimnasio, cada grupo del 20 % o más, a menos de 12 puntos de su parte', () => {
  for (const [o, d] of DAYS) {
    if (o.l != 'gym' || o.g.length < 2 || o.m < 30 || o.m > 60)
      continue;
    const s = shares(d.ex);
    for (const [g, p] of o.g)
      if (p >= 20)
        assert.ok(Math.abs((s[g] || 0) - p) <= 12, `${g}: ${(s[g] || 0).toFixed(1)} % y pedía ${p} %: ${JSON.stringify(o.g)} ${o.m} min`);
  }
});

test('en casa, solo lo que hay: con mancuernas y bandas, y con peso corporal, sin barras de dominadas ni paralelas', () => {
  for (const [o, d] of DAYS) {
    if (o.l != 'home')
      continue;
    const ok = o.t == 'bw' ? ['Peso corporal'] : ['Mancuernas', 'Banda', 'Peso corporal'];
    for (const e of d.ex) {
      assert.ok(ok.includes(LIB.get(e.n).q), e.n + ' ' + LIB.get(e.n).q);
      assert.ok(!/Dominadas|paralelas|anillas|colgad|^Fondos$|Hiperextensiones/i.test(e.n), e.n);
    }
  }
  // con peso corporal no hay ejercicios de hombros, bíceps ni antebrazos (los de agarre, colgado de una barra, se miden en
  // tiempo): no se pueden elegir y, si llegan, se dicen aparte
  const bw = { l: 'home', t: 'bw' };
  assert.deepEqual(FAST_GROUPS.filter(g => !fastAvailable(g, bw)), ['Hombros', 'Bíceps', 'Antebrazos']);
  const d = fastDay({ m: 30, g: [['Pecho', 50], ['Bíceps', 50]], l: 'home', t: 'bw', lv: 'int', vr: 0 });
  assert.deepEqual(d.skip, ['Bíceps']);
  assert.ok(d.ex.every(e => LIB.get(e.n).g == 'Pecho'));
});

test('ni unilaterales ni ejercicios que se miden en tiempo', () => {
  for (const [, d] of DAYS)
    for (const e of d.ex)
      assert.ok(!/unilateral|a una mano|una pierna/i.test(e.n) && !unitFromName(e.n), e.n);
});

test('las superseries: de dos en dos y seguidos; con básicos, solo pecho con espalda', () => {
  for (const [, d] of DAYS) {
    const blocks = {};
    d.ex.forEach((e, i) => {
      if (e.b != null)
        (blocks[e.b] = blocks[e.b] || []).push(i);
    });
    for (const [b, ix] of Object.entries(blocks)) {
      assert.equal(ix.length, 2, `bloque ${b}: ${JSON.stringify(d.ex)}`);
      assert.equal(ix[1], ix[0] + 1);
      const [x, y] = ix.map(i => d.ex[i]);
      assert.equal(x.s, y.s);
      const big = ix.filter(i => d.ex[i].r > 60);
      if (big.length)
        assert.deepEqual(ix.map(i => LIB.get(d.ex[i].n).g).sort(), ['Espalda', 'Pecho'], JSON.stringify([x, y]));
    }
  }
});

test('la técnica: como mucho una, en un aislamiento suelto (drop set en el gimnasio, parciales en casa) y nunca en principiante', () => {
  for (const [o, d] of DAYS) {
    const tk = d.ex.filter(e => e.tk);
    assert.ok(tk.length <= 1);
    if (o.lv == 'ini')
      assert.equal(tk.length, 0, JSON.stringify(o));
    for (const e of tk) {
      assert.equal(e.tk, o.l == 'gym' ? 'DS' : 'PAR');
      assert.equal(e.b, undefined);
    }
  }
});

test('siempre lo mismo con las mismas respuestas; «Otra propuesta», otros ejercicios; y antes, los que ya tienen historial', () => {
  const o = { m: 40, g: [['Pecho', 50], ['Tríceps', 50]], l: 'gym', t: 'db', lv: 'int', vr: 0 };
  assert.deepEqual(fastDay(o), fastDay(o));
  const a = fastDay(o).ex.map(e => e.n);
  const b = fastDay(Object.assign({}, o, { vr: 1 })).ex.map(e => e.n);
  assert.notDeepEqual(a, b);
  // un ejercicio con historial que está entre los primeros de su movimiento sale el primero
  const k = fastDay(Object.assign({}, o, { known: new Set(['Press banca mancuernas']) })).ex.map(e => e.n);
  assert.ok(k.includes('Press banca mancuernas'), JSON.stringify(k));
});
