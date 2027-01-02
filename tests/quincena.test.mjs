// Pruebas de las cuentas de la revisión quincenal y del mínimo de kcal (src/js/nutrition/quincena/calculo.js, versión de pruebas), sin navegador: node --test tests/quincena.test.mjs
// Cada caso es una quincena inventada: lo que se ha comido, los pesajes y el objetivo. Al final, personas enteras, quincena a quincena.
process.env.TZ = 'Europe/Madrid';
import test from 'node:test';
import assert from 'node:assert/strict';
import { appendFileSync, cpSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// los módulos son JS de la app (módulos ES): se copian, con sus carpetas, donde haya un "type": "module"
const dir = mkdtempSync(join(tmpdir(), 'sf-quincena-'));
writeFileSync(join(dir, 'package.json'), '{"type":"module"}');
for (const f of ['core/util.js', 'core/calc.js', 'nutrition/quincena/calculo.js']) {
  mkdirSync(join(dir, f, '..'), { recursive: true });
  cpSync(fileURLToPath(new URL('../src/js/' + f, import.meta.url)), join(dir, f));
}
// weightPace es de dentro: aquí se prueba suelta
appendFileSync(join(dir, 'nutrition/quincena/calculo.js'), 'export { weightPace };\n');
globalThis.window = {};
const C = await import(pathToFileURL(join(dir, 'core/calc.js')));
const Q = await import(pathToFileURL(join(dir, 'nutrition/quincena/calculo.js')));

const TODAY = '2027-01-16';
/* los tipos de dieta, como en nutrition/diet: nombre, factor, g de proteína y de grasa por kilo */
const DIET = { mini: ['Mini cut', .75, 2.4, .8], recomp: ['Recomposición', 1, 2.2, .9], cut: ['Hipocalórica', .85, 2.2, .8], keep: ['Mantenimiento', 1, 1.8, 1], bulk: ['Hipercalórica', 1.12, 2, 1] };
const MAN = { sex: 'M', age: 34, h: 178, w: 82, act: 2 };
const WOMAN = { sex: 'F', age: 30, h: 164, w: 60, act: 1 };
/* gasta 1329 kcal: con cualquier déficit de la app se quedaría por debajo de 1200. La otra ya gasta menos: 1052 */
const SMALL = { sex: 'F', age: 50, h: 155, w: 55, act: 0 };
const TINY = { sex: 'F', age: 70, h: 150, w: 45, act: 0 };
/** El objetivo de un gasto diario, como lo calcula la app. */
const planFor = (td, body, diet) => C.dietPlan(Q.planSpend(td, diet, body.sex), body.w, diet);
/** Una quincena. `kg`: lo que cambia el peso por semana; `eat`: cuánto se come, en parte del objetivo (o una función del día); `skip`: días sin anotar. */
const review = ({ body = MAN, diet = DIET.cut, kg = 0, eat = 1, skip = [], fix = 0, man = 0, k = 0, from = '2027-01-01', first = false, weights = null, at = [15, 0], macros = [1, 1, 1] } = {}) => {
  const e = C.energyNeeds(body);
  const spend = { bm: e.bm, base: e.td, td: e.td + fix };
  const goals = man ? { k, c: 45, p: 30, f: 25, man: 1 } : planFor(spend.td, body, diet);
  const t = C.macroTargets(goals);
  const meals = {};
  for (let i = 1; i <= 25; i++) {
    if (skip.includes(i))
      continue;
    const s = typeof eat == 'function' ? eat(i) : eat;
    meals[Q.dayPlus(TODAY, -i)] = { 0: [{ n: 'x', g: 100, b: [goals.k * s, t[1] * s * macros[0], t[2] * s * macros[1], t[3] * s * macros[2], 0, 0] }] };
  }
  const log = weights || at.map(d => ({ d: Q.dayPlus(TODAY, -d), w: body.w - kg * d / 7 }));
  return { ...Q.kcalCheck({ today: TODAY, from, first, meals, weights: log, goals, diet, spend, w: body.w, h: body.h, sex: body.sex }), goals, spend };
};

test('dayPlus y daysBetween: también con el cambio de hora y de año', () => {
  assert.equal(Q.dayPlus('2026-12-31', 1), '2027-01-01');
  assert.equal(Q.dayPlus('2027-03-01', -1), '2027-02-28');
  assert.equal(Q.dayPlus('2026-03-28', 2), '2026-03-30');
  assert.equal(Q.daysBetween('2026-10-20', '2026-11-04'), 15);
  assert.equal(Q.daysBetween('2027-01-16', '2027-01-01'), -15);
});

test('weightPace: con dos pesajes, de uno a otro; con más, la recta que mejor pasa', () => {
  const two = Q.weightPace([{ d: '2027-01-02', w: 82.8 }, { d: '2027-01-16', w: 82 }], '2026-12-29', TODAY);
  assert.equal(two.why, '');
  assert.ok(Math.abs(two.rate + .4) < 1e-9);
  assert.ok(Math.abs(two.start - 82.8) < 1e-9);
  // uno suelto, un día de mucha agua, no manda
  const many = Q.weightPace([0, 2, 4, 6, 8, 10, 12].map(i => ({ d: Q.dayPlus('2027-01-02', i), w: 82.8 - i * .4 / 7 })).concat({ d: TODAY, w: 83.4 }), '2026-12-29', TODAY);
  assert.ok(many.rate > -.4 && many.rate < .15, String(many.rate));
  assert.ok(many.rate < (83.4 - 82.8) / 2, 'de la primera a la última subiría 0,3 por semana');
});

test('weightPace: cuándo no se sabe', () => {
  const w = (...a) => Q.weightPace(a.map(([d, v]) => ({ d, w: v })), '2026-12-26', TODAY).why;
  assert.equal(w(), 'none');
  assert.equal(w(['2026-12-20', 82]), 'none');
  assert.equal(w(['2026-12-29', 82], ['2027-01-12', 81]), 'old');
  assert.equal(w(['2026-12-29', 82], ['2027-01-13', 81]), '');
  assert.equal(w(['2027-01-16', 82]), 'short');
  assert.equal(w(['2027-01-07', 82], ['2027-01-16', 81.5]), 'short');
  assert.equal(w(['2027-01-06', 82], ['2027-01-16', 81.5]), '');
  assert.equal(w(['2027-01-02', 82], ['2027-01-16', 28]), 'odd');
  // más de un 3 % por semana no puede ser; algo menos, sí
  assert.equal(w(['2027-01-02', 87], ['2027-01-16', 82]), 'odd');
  assert.equal(w(['2027-01-02', 86.8], ['2027-01-16', 82]), '');
  // los de después de hoy no cuentan
  assert.equal(w(['2027-01-02', 82], ['2027-01-20', 81]), 'old');
});

test('antes de los quince días no dice nada, pero enseña cómo va', () => {
  const r = review({ from: '2027-01-10' });
  assert.equal(r.act, 'wait');
  assert.equal(r.due, false);
  assert.equal(r.days, 6);
  assert.equal(r.food.logged, 6);
  assert.equal(review({ from: TODAY }).days, 0);
  assert.equal(review({ from: TODAY }).act, 'wait');
});

test('la quincena son los últimos quince días terminados: hoy no cuenta', () => {
  const r = review({ from: '2026-11-01', kg: -.37 });
  assert.equal(r.days, 15);
  assert.deepEqual([r.food.days[0].k, r.food.days[14].k], ['2027-01-01', '2027-01-15']);
});

test('va al ritmo previsto: las kcal siguen igual', () => {
  for (const [diet, kg] of [[DIET.cut, -.37], [DIET.cut, -.5], [DIET.keep, 0], [DIET.keep, .25], [DIET.recomp, -.2], [DIET.bulk, .3]]) {
    const r = review({ diet, kg });
    assert.deepEqual([r.act, r.why, r.next], ['keep', 'good', r.goals.k], diet[0] + ' ' + kg);
  }
  // aunque no haya cumplido: si el peso va bien, no hay nada que cambiar
  assert.equal(review({ kg: -.37, eat: 1.3 }).why, 'good');
  assert.equal(review({ kg: -.37, skip: [1, 2, 3, 4, 5, 6, 7, 8] }).why, 'good');
});

test('el margen: con déficit o superávit, un 0,25 % del peso por semana; para mantenerse, un 0,35 %', () => {
  // 82 kg: 0,205 y 0,287 kg por semana
  const want = review().want;
  assert.deepEqual([review({ kg: want + .2 }).side, review({ kg: want + .21 }).side, review({ kg: want - .2 }).side, review({ kg: want - .21 }).side], [0, 1, 0, -1]);
  assert.deepEqual([.28, .29, -.28, -.29].map(kg => review({ diet: DIET.keep, kg }).side), [0, 1, 0, -1]);
});

test('ha cumplido y el peso no baja: menos kcal, la mitad de la diferencia y un 10 % como mucho', () => {
  const r = review({ kg: 0 });
  assert.deepEqual([r.act, r.why, r.aim, r.side], ['adjust', 'down', -1, 1]);
  // 411 kcal de déficit que no se han notado: la mitad, por el factor (0,85), son 175
  assert.equal(r.goals.k, 2329);
  assert.equal(r.next, 2150);
  assert.equal(r.next % 10, 0);
  // sube de peso: el tope del 10 %
  assert.equal(review({ kg: .6 }).next, Math.round(r.goals.k * .9 / 10) * 10);
});

test('la corrección deja justo esas kcal al recalcular el plan, y el peso de después las sigue moviendo', () => {
  for (const [diet, kg] of [[DIET.cut, 0], [DIET.mini, 0], [DIET.keep, .5], [DIET.keep, -.5], [DIET.bulk, -.1], [DIET.bulk, .8], [DIET.recomp, .6]]) {
    const r = review({ diet, kg });
    assert.equal(r.act, 'adjust', diet[0] + ' ' + kg);
    const fix = Math.round(r.fix * 10) / 10;
    const plan = C.dietPlan(r.spend.base + fix, MAN.w, diet);
    assert.equal(plan.k, r.next, diet[0]);
    C.macroTargets(plan).forEach((v, i) => assert.ok(Math.abs(v - r.plan[i]) < .6, diet[0] + ' ' + i));
    // la proteína y las grasas siguen igual (van por kilo); lo que cambia son los hidratos
    assert.ok(Math.abs(r.plan[2] - r.targets[2]) < r.next * .01);
    assert.ok(Math.sign(r.plan[1] - r.targets[1]) == Math.sign(r.next - r.goals.k));
  }
});

test('baja demasiado deprisa, o baja sin buscarlo: más kcal', () => {
  const fast = review({ kg: -1 });
  assert.deepEqual([fast.act, fast.why, fast.side], ['adjust', 'up', -1]);
  assert.ok(fast.next > fast.goals.k && fast.next <= fast.goals.k * 1.1 + 5);
  assert.equal(review({ diet: DIET.keep, kg: -.5 }).why, 'up');
  // quiere subir y no sube, habiendo cumplido o comiendo aún más
  assert.equal(review({ diet: DIET.bulk, kg: 0 }).why, 'up');
  assert.equal(review({ diet: DIET.bulk, kg: 0, eat: 1.2 }).why, 'up');
});

test('la primera quincena con déficit se pierde agua: aún no se sube, salvo si pasa del 1 % por semana', () => {
  assert.equal(review({ kg: -.75, first: true }).why, 'water');
  assert.equal(review({ kg: -.75 }).why, 'up');
  assert.equal(review({ kg: -1, first: true }).why, 'up');
  // en las demás, da igual que sea la primera
  assert.equal(review({ kg: 0, first: true }).why, 'down');
  assert.equal(review({ diet: DIET.bulk, kg: .8, first: true }).why, 'down');
});

test('no ha cumplido con las kcal: no se tocan', () => {
  assert.deepEqual([review({ kg: 0, eat: 1.16 }).act, review({ kg: 0, eat: 1.16 }).why], ['keep', 'more']);
  assert.equal(review({ kg: 0, eat: .8 }).why, 'notes');
  assert.equal(review({ diet: DIET.bulk, kg: 0, eat: .85 }).why, 'less');
  assert.equal(review({ kg: -1, eat: .8 }).why, 'less');
  for (const eat of [1.16, .8])
    assert.equal(review({ kg: 0, eat }).next, review().goals.k);
});

test('un desvío pequeño que se explica con lo comido: se deja para la próxima', () => {
  const r = review({ diet: DIET.keep, kg: .3, eat: 1.095 });
  assert.equal(r.side, 1);
  assert.deepEqual([r.act, r.why, r.next], ['keep', 'small', r.goals.k]);
});

test('lo que falta: pesajes o días anotados', () => {
  assert.deepEqual([review({ weights: [] }).act, review({ weights: [] }).why], ['data', 'none']);
  assert.equal(review({ at: [15, 5] }).why, 'old');
  assert.equal(review({ at: [0] }).why, 'short');
  // quedan nueve anotados
  const few = review({ kg: 0, skip: [1, 2, 3, 4, 5, 6] });
  assert.deepEqual([few.act, few.why, few.food.logged], ['data', 'days', 9]);
  assert.equal(review({ kg: 0, skip: [1, 2, 3, 4, 5] }).act, 'adjust');
});

test('los pesajes de antes de la quincena no cuentan (tres días de margen)', () => {
  const at = (...d) => d.map(x => ({ d: Q.dayPlus(TODAY, -x), w: 82 }));
  assert.equal(review({ weights: at(18, 0) }).weight.why, '');
  assert.equal(review({ weights: at(19, 0) }).weight.why, 'short');
  // la primera vez, con una quincena que empezó hace mucho, hasta 21
  assert.equal(review({ from: '2026-10-01', weights: at(21, 0) }).weight.why, '');
  assert.equal(review({ from: '2026-10-01', weights: at(22, 0) }).weight.why, 'short');
});

test('nunca por debajo del mínimo', () => {
  // una mujer de 60 kg, sedentaria y con mini cut: ya come menos de su metabolismo basal
  const small = { ...WOMAN, act: 0 };
  const r = review({ body: small, diet: DIET.mini, kg: .2 });
  assert.deepEqual([r.act, r.why, r.next], ['keep', 'floor', r.goals.k]);
  // un poco por encima del mínimo, baja hasta él y no más: 1.500 kcal para un hombre, 1.200 para una mujer o su metabolismo basal, lo que sea más
  const near = review({ body: { ...WOMAN, act: 1 }, diet: DIET.mini, kg: .4, fix: 90 });
  assert.deepEqual([near.goals.k, near.act, near.next], [1423, 'adjust', 1320]);
  const man = review({ body: { ...MAN, w: 56, h: 170, age: 60, act: 1 }, diet: DIET.mini, kg: .4, fix: 360 });
  assert.ok(man.spend.bm < 1500 && man.goals.k > 1550);
  assert.equal(man.next, 1500);
  for (const body of [MAN, WOMAN, { ...MAN, w: 55 }, { ...WOMAN, w: 48, h: 158 }, { ...MAN, w: 130 }])
    for (const diet of Object.values(DIET))
      for (const kg of [-1, 0, .4, 1]) {
        const x = review({ body, diet, kg });
        const min = Math.max(x.spend.bm, body.sex == 'F' ? 1200 : 1500);
        assert.ok(x.next >= x.goals.k || x.next >= min, JSON.stringify([body, diet[0], kg, x.next]));
      }
});

test('el mínimo de un objetivo para perder peso: 1200 kcal en una mujer y 1500 en un hombre', () => {
  const kcal = (body, diet) => planFor(C.energyNeeds(body).td, body, diet).k;
  // sin el mínimo saldrían 997, 1130 y 1484
  assert.deepEqual([kcal(SMALL, DIET.mini), kcal(SMALL, DIET.cut), kcal({ sex: 'M', age: 30, h: 175, w: 70, act: 0 }, DIET.mini)], [1200, 1200, 1500]);
  // por encima, lo de siempre; y sin déficit no hay mínimo que valga
  assert.deepEqual([kcal(MAN, DIET.mini), kcal(MAN, DIET.cut), kcal(WOMAN, DIET.cut)], [2055, 2329, 1536]);
  assert.deepEqual([DIET.keep, DIET.recomp, DIET.bulk].map(d => kcal(TINY, d)), [1052, 1052, 1178]);
  // quien ya gasta menos que el mínimo: lo que gasta, sin restar nada
  assert.deepEqual([kcal(TINY, DIET.mini), kcal(TINY, DIET.cut)], [1052, 1052]);
  // la proteína y la grasa siguen yendo por kilo: lo que sube son los hidratos
  const e = C.energyNeeds(SMALL);
  const [low, now] = [C.dietPlan(e.td, SMALL.w, DIET.mini), planFor(e.td, SMALL, DIET.mini)].map(C.macroTargets);
  assert.ok(Math.abs(now[2] - 132) < 2 && Math.abs(now[3] - 44) < 1 && now[1] > low[1] + 30, String([low, now]));
});

test('el mínimo, de 800 a 4000 kcal de gasto: nunca menos, nunca más de lo que se gasta, y sin saltos', () => {
  for (const sex of ['F', 'M', undefined])
    for (const diet of Object.values(DIET)) {
      const min = sex == 'F' ? 1200 : 1500;
      let last = 0;
      for (let td = 800; td <= 4000; td++) {
        const k = Q.planSpend(td, diet, sex) * diet[1];
        assert.ok(Math.abs(k - (diet[1] < 1 ? Math.max(td * diet[1], Math.min(td, min)) : td * diet[1])) < 1e-9, [sex, diet[0], td, k].join(' '));
        assert.ok(!last || k >= last && k - last < 1.13, 'sin saltos');
        last = k;
      }
    }
});

test('con el mínimo puesto, entre lo previsto y lo que pide el déficit va bien', () => {
  const at = kg => review({ body: SMALL, diet: DIET.mini, kg });
  const r = at(-.12);
  // con 1200 kcal se espera bajar 0,12 kg por semana; el mini cut buscaba 0,3
  assert.deepEqual([r.goals.k, r.aim, Math.round(r.want * 100) / 100], [1200, -1, -.12]);
  assert.deepEqual([-.12, -.25, -.3, -.43].map(kg => [at(kg).why, at(kg).quick]), [['good', false], ['good', false], ['good', true], ['good', true]]);
  // si no baja ni eso, no se quitan más: más de 1200 kcal ya no se restan
  assert.deepEqual([at(.05).act, at(.05).why, at(.05).next], ['keep', 'floor', 1200]);
  // si baja más de lo que pide el mini cut, unas kcal más, la mitad del camino: (1200 + 0,6 × 1100) × 0,75 = 1395
  assert.deepEqual([at(-.6).why, at(-.6).side, at(-.6).next], ['up', -1, 1300]);
  // con esas ya se sale del mínimo, y manda el gasto corregido: comiendo 1300 y gastando 1860 se bajan 0,51 por semana
  const then = review({ body: SMALL, diet: DIET.mini, kg: -.51, fix: at(-.6).fix });
  assert.deepEqual([then.goals.k, then.quick, then.why], [1300, false, 'good']);
  // quien ya gasta menos que el mínimo: si baja mucho, es que gasta más, y se sube al menos hasta él
  const tiny = kg => review({ body: TINY, diet: DIET.mini, kg });
  assert.deepEqual([tiny(0).goals.k, tiny(0).why, tiny(-.2).why, tiny(.2).why], [1052, 'good', 'good', 'floor']);
  assert.deepEqual([tiny(-.6).why, tiny(-.6).next], ['up', 1200]);
});

test('lo que se propone es lo que queda al aceptarlo, también con el mínimo', () => {
  let n = 0;
  for (const body of [MAN, WOMAN, SMALL, TINY, { ...MAN, w: 62, act: 0 }, { ...SMALL, w: 48, act: 1 }])
    for (const diet of Object.values(DIET))
      for (let kg = -1.2; kg <= 1; kg += .1)
        for (const fix of [0, -140.4, 260.7]) {
          const r = review({ body, diet, kg, fix });
          if (r.act != 'adjust')
            continue;
          n++;
          assert.equal(planFor(r.spend.base + Math.round(r.fix * 10) / 10, body, diet).k, r.next, JSON.stringify([body, diet[0], kg, fix]));
          assert.ok(diet[1] >= 1 || r.next >= (body.sex == 'F' ? 1200 : 1500));
        }
  assert.ok(n > 500, String(n));
});

test('con poco peso para su altura no se propone bajar nunca', () => {
  const thin = { ...WOMAN, w: 48 }; // IMC 17,8
  for (const kg of [-.3, 0, .5])
    assert.deepEqual([review({ body: thin, kg }).act, review({ body: thin, kg }).why], ['keep', 'thin']);
  assert.equal(review({ body: thin, diet: DIET.keep, kg: .5 }).why, 'thin');
  assert.equal(review({ body: thin, diet: DIET.keep, kg: 0 }).why, 'good');
  // subir, sí
  assert.equal(review({ body: thin, diet: DIET.bulk, kg: -.1 }).why, 'up');
});

test('con las kcal a mano, lo previsto sale de esas kcal', () => {
  const r = review({ man: 1, k: 2000, kg: 0 });
  assert.equal(r.aim, -1);
  assert.ok(Math.abs(r.want - (2000 - r.spend.td) / 1100) < 1e-9);
  assert.equal(r.act, 'adjust');
  assert.equal(r.next, 1800); // el tope del 10 %
  assert.deepEqual(r.plan, C.macroTargets({ ...r.goals, k: 1800 }), 'sus porcentajes siguen');
  // tras aplicarlo, lo previsto es lo mismo: la corrección mueve el gasto con las kcal
  const then = review({ man: 1, k: 1800, kg: -.5, fix: r.fix });
  assert.ok(Math.abs(then.want / then.spend.td - r.want / r.spend.td) < 1e-9);
});

test('los macros: cada uno con su marca', () => {
  assert.deepEqual(review({ kg: -.37 }).marks, [0, 0, 0, 0]);
  assert.deepEqual(review({ kg: -.37, macros: [1.3, .7, 1] }).marks, [0, 1, -1, 0]);
  // proteína de más no es un fallo
  assert.deepEqual(review({ kg: -.37, macros: [1, 1.4, .8] }).marks, [0, 0, 0, -1]);
  assert.equal(review({ eat: 1.2 }).marks[0], 1);
});

test('sin comidas ni pesajes, o con datos raros, no falla', () => {
  for (const meals of [{}, { '2027-01-10': null }, { '2027-01-10': { 0: 'x' } }, { '2027-01-10': { 0: [{ n: 'x', g: 'a', b: null }] } }]) {
    const spend = { bm: 1700, td: 2700, base: 2700 };
    const r = Q.kcalCheck({ today: TODAY, from: '2026-01-01', first: false, meals, weights: [], goals: { k: 2300, c: 44, p: 31, f: 25 }, diet: DIET.cut, spend, w: 82, h: 178, sex: 'M' });
    assert.deepEqual([r.act, r.why, r.food.logged, r.next], ['data', 'none', 0, 2300]);
  }
  // un macro puesto a 0 no es un fallo
  assert.deepEqual(Q.kcalCheck({ today: TODAY, from: '2026-01-01', first: false, meals: {}, weights: [], goals: { k: 2300, c: 0, p: 50, f: 50, man: 1 }, diet: DIET.cut, spend: { bm: 1700, td: 2700, base: 2700 }, w: 82, h: 178 }).marks[1], 0);
});

/* ── personas enteras: con un gasto distinto del de la fórmula, un peso que sube y baja por el agua y apuntes incompletos, las revisiones acercan las kcal a las que hacen falta ── */
const rng = seed => () => {
  seed |= 0;
  seed = seed + 0x6D2B79F5 | 0;
  let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
};
test('600 personas, seis quincenas: el error de las kcal baja a la mitad y no da bandazos', () => {
  const rnd = rng(20270102);
  const gauss = (m, s) => m + s * Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());
  const errors = [[], []];
  let big = 0;
  for (let i = 0; i < 600; i++) {
    const body = { sex: i % 2 ? 'F' : 'M', age: 35, h: i % 2 ? 165 : 178, w: gauss(i % 2 ? 68 : 84, 8), act: 2 };
    const diet = [DIET.cut, DIET.keep, DIET.bulk][i % 3];
    const real = gauss(1, .1);
    const unlogged = Math.min(.2, Math.max(0, gauss(.06, .05)));
    let fix = 0;
    let from = '2026-03-01';
    const weights = [];
    const ideal = () => C.energyNeeds(body).td * real * diet[1] * (1 - unlogged);
    const target = () => planFor(C.energyNeeds(body).td + fix, body, diet).k;
    errors[0].push(target() - ideal());
    for (let r = 0; r < 6; r++) {
      const e = C.energyNeeds(body);
      const goals = planFor(e.td + fix, body, diet);
      const meals = {};
      let water = 0;
      for (let d = 0; d < 15; d++) {
        const day = Q.dayPlus(from, d);
        water = .35 * water + gauss(0, .45);
        if (d % 3 == 0)
          weights.push({ d: day, w: Math.round((body.w + water) * 10) / 10 });
        const eaten = goals.k * gauss(1, .08);
        meals[day] = { 0: [{ n: 'x', g: 100, b: [eaten, 1, 1, 1, 0, 0] }] };
        body.w += (eaten / (1 - unlogged) - C.energyNeeds(body).td * real) / 7700;
      }
      const today = Q.dayPlus(from, 15);
      weights.push({ d: today, w: Math.round((body.w + water) * 10) / 10 });
      const x = Q.kcalCheck({ today, from, first: !r, meals, weights, goals, diet, spend: { bm: e.bm, base: e.td, td: e.td + fix }, w: body.w, h: body.h, sex: body.sex });
      if (x.act == 'adjust') {
        fix = x.fix;
        if (Math.abs(x.next - goals.k) > goals.k * .1 + 5)
          big++;
      }
      from = today;
    }
    errors[1].push(target() - ideal());
  }
  const rms = a => Math.sqrt(a.reduce((s, v) => s + v * v, 0) / a.length);
  assert.equal(big, 0);
  if (process.env.SF_NUMEROS)
    console.log(rms(errors[0]), rms(errors[1]));
  assert.ok(rms(errors[1]) < rms(errors[0]) * .62, `antes, ${Math.round(rms(errors[0]))} kcal; después, ${Math.round(rms(errors[1]))}`);
});
