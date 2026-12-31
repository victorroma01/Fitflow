// Pruebas de lo puro de la Librería de Nutrición V5 (src/js/nutrition/v5/catalog.js y label.js), sin navegador:
//   node --test tests/nutricion_v5.test.mjs
// Los casos de la especificación del paso 9 (§7.3) y de su anexo 9A.8–9A.12: conversión de unidades, null frente a 0, la
// referencia por 100 g o 100 ml que tiene que confirmar el usuario (y su huella), alias, hold y review; las filas de la API v2
// (kcal, Nutri-Score, categoría, códigos de 1 a 64 cifras tal cual), el cursor de la navegación, la ficha de get_food_v1 y los
// indicios de la fuente, que no eligen nada; y que las respuestas que no cuadran se rechazan.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const dir = mkdtempSync(join(tmpdir(), 'sf-nutri5-'));
writeFileSync(join(dir, 'package.json'), '{"type":"module"}');
for (const f of ['catalog.js', 'label.js'])
  writeFileSync(join(dir, f), readFileSync(new URL('../src/js/nutrition/v5/' + f, import.meta.url), 'utf8'));
const K = await import(pathToFileURL(join(dir, 'catalog.js')));
const L = await import(pathToFileURL(join(dir, 'label.js')));

const near = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) <= eps, a + ' ≠ ' + b);
// una ficha como la que devuelve lookup_food_v1 (los campos que no se dan, null)
const food = (o = {}) => {
  const f = { scanned_code: '08410090051363', scanned_in_spain: true, scanned_basis_hint: 21, code: '08410090051363', name: 'Atún Calvo 3+1', name_es: null, name_en: 'Atún claro en aceite de girasol', brand: 'Calvo', in_spain: true, basis: 0, nutriscore: 1, basis_hint: 21, basis_group_flag: 0, quality_status: 'pass', auto_registration_allowed: false };
  for (const m of ['kcal_x10', 'fat_x100', 'sat_x100', 'carbs_x100', 'sugar_x100', 'fiber_x100', 'protein_x100', 'salt_x100']) f[m] = null;
  for (const v of K.VITAMINS.concat(K.MINERALS)) f[v[0]] = null;
  return Object.assign(f, o);
};
const lookup = (o = {}, status = 'pass') => K.parseLookup({ status, food: food({ quality_status: status, ...o }), auto_registration_allowed: false });
// una ficha como la de get_food_v1 (sin scanned_code ni scanned_basis_hint, con category_id)
const got = (code, o = {}, status = 'pass') => {
  const f = food({ code, quality_status: status, category_id: 2, ...o });
  delete f.scanned_code;
  delete f.scanned_in_spain;
  delete f.scanned_basis_hint;
  return K.parseGet({ status, canonical_code: code, lookup_mode: 'internal_id', food: f, auto_registration_allowed: false }, code);
};
// una confirmación que vale para esa ficha (la de la v2: con su huella)
const conf = (f, u = 'g') => K.confirmation(u, true, f.fp, 1);

test('kcal_x10 2450 → 245 kcal; protein_x100 1234 → 12,34 g', () => {
  const n = K.nutrients(lookup({ kcal_x10: 2450, protein_x100: 1234 }).food);
  near(n.kcal, 245);
  near(n.protein, 12.34);
});
test('vitamin_d_mg 0,005 → 5 µg; hierro 2,4 mg → 2,4 mg; las de µg por 1000', () => {
  const n = K.nutrients(lookup({ vitamin_d_mg: 0.005, iron_mg: 2.4, vitamin_b12_mg: 0.00038, selenium_mg: 0.02, vitamin_c_mg: 12 }).food);
  near(n.vit.vitamin_d_mg, 5);
  near(n.min.iron_mg, 2.4);
  near(n.vit.vitamin_b12_mg, 0.38);
  near(n.min.selenium_mg, 20);
  near(n.vit.vitamin_c_mg, 12);
  assert.equal(K.VITAMINS.length, 13);
  assert.equal(K.MINERALS.length, 15);
});
test('null es «sin dato» y un 0 explícito vale 0 (nunca Number(null))', () => {
  const n = K.nutrients(lookup({ kcal_x10: 0, fat_x100: null, iron_mg: 0 }).food);
  assert.equal(n.kcal, 0);
  assert.equal(n.fat, null);
  assert.equal(n.min.iron_mg, 0);
  assert.equal(n.min.zinc_mg, null);
  assert.equal(K.perAmount(null, 150), null);
  assert.equal(K.perAmount(0, 150), 0);
  // lo que no es un número que valga, sin dato: textos, negativos, infinitos
  for (const bad of ['12', -1, Infinity, NaN, true, {}])
    assert.equal(K.nutrients(lookup({ fat_x100: bad }).food).fat, null);
});
test('150 g de un alimento por 100 g confirmado: por 1,5, sin redondear', () => {
  const f = lookup({ kcal_x10: 2453, carbs_x100: 1234 }).food;
  // con la referencia sin confirmar por el servidor, hay que comprobar la etiqueta (la primera vez y cada vez que no se recuerde)
  assert.equal(K.registerBlock(f, 'g', false), 'check');
  assert.equal(K.registerBlock(f, 'g', true), '');
  const n = K.nutrients(f);
  near(K.perAmount(n.kcal, 150), 367.95);
  near(K.perAmount(n.carbs, 150), 18.51);
});
test('referencia sin confirmar (basis 0): no se puede anotar', () => {
  const f = lookup().food;
  assert.equal(f.basis, 0);
  assert.equal(K.confirmedFor(f, null).u, '');
  assert.equal(K.registerBlock(f, '', true), 'unit');
  // el indicio de la fuente no elige la unidad
  assert.equal(K.confirmedFor(f, undefined).u, '');
});
test('g y ml no se mezclan: la unidad que no es la del servidor se bloquea', () => {
  const f = lookup({ basis: 2 }).food;
  assert.equal(K.confirmedFor(f, conf(f, 'g')).u, 'ml');
  assert.equal(K.registerBlock(f, 'g', false), 'mismatch');
  assert.equal(K.registerBlock(f, 'ml', false), '');
});
test('la confirmación es de ese código, de esta versión de los datos y de su huella: un alias no hereda la del canónico', () => {
  const canon = lookup().food;
  const confs = { '08410090051363': conf(canon) };
  const alias = K.parseLookup({ status: 'pass', food: food({ scanned_code: '00000000050968', code: '02350965003997' }), auto_registration_allowed: false }).food;
  assert.equal(K.confirmedFor(alias, confs[alias.scanned]).u, '');
  assert.equal(K.confirmedFor(canon, confs[canon.scanned]).u, 'g');
  assert.equal(K.confirmedFor(canon, { ...confs[canon.scanned], rv: 'otra' }).u, '');
  // sin comprobar la etiqueta, o de antes de la v2 (sin huella), no vale
  assert.equal(K.confirmedFor(canon, { ...confs[canon.scanned], ok: 0 }).u, '');
  const { fp, ...old } = confs[canon.scanned];
  assert.equal(K.confirmedFor(canon, old).u, '');
});
test('la huella: cambia con los valores, la calidad, la referencia o un conflicto; no con el nombre', () => {
  const f = lookup({ kcal_x10: 2450 }).food;
  assert.match(f.fp, /^[0-9a-f]{8}$/);
  assert.equal(lookup({ kcal_x10: 2450, name: 'Otro nombre', brand: 'Otra' }).food.fp, f.fp);
  for (const other of [lookup({ kcal_x10: 2451 }).food, lookup({ kcal_x10: 2450, iron_mg: 2 }).food, lookup({ kcal_x10: 2450 }, 'review').food, lookup({ kcal_x10: 2450, basis_group_flag: 1 }).food, lookup({ kcal_x10: 2450, basis: 1 }).food])
    assert.notEqual(other.fp, f.fp);
  // null y 0 no son lo mismo
  assert.notEqual(lookup({ kcal_x10: 2450, fat_x100: 0 }).food.fp, lookup({ kcal_x10: 2450, fat_x100: null }).food.fp);
});
test('lo recordado al abrir la ficha: la unidad y la comprobación (solo en pass); si los datos cambian, hay que revisarla', () => {
  const f = got('236839950000100344002755').food;
  const c = conf(f);
  assert.deepEqual(K.confirmedFor(f, c), { u: 'g', checked: true, stale: false });
  // review y un grupo con conflicto: la unidad sí, la comprobación otra vez
  const rv = got('236839950000100344002755', {}, 'review').food;
  assert.deepEqual(K.confirmedFor(rv, conf(rv)), { u: 'g', checked: false, stale: false });
  const fl = got('236839950000100344002755', { basis_group_flag: 2 }).food;
  assert.deepEqual(K.confirmedFor(fl, conf(fl)), { u: 'g', checked: false, stale: false });
  // la ficha ha cambiado (otros valores, o pasa a review): no vale y se dice
  const changed = got('236839950000100344002755', { kcal_x10: 9999 }).food;
  assert.deepEqual(K.confirmedFor(changed, c), { u: '', checked: false, stale: true });
  assert.deepEqual(K.confirmedFor(rv, c), { u: '', checked: false, stale: true });
  // sin nada guardado, o de antes de la v2: nada que recordar ni que avisar
  assert.deepEqual(K.confirmedFor(f, null), { u: '', checked: false, stale: false });
  assert.deepEqual(K.confirmedFor(f, { u: 'g', ok: 1, rv: K.DATA_REV, at: 1 }), { u: '', checked: false, stale: false });
});
test('hold no se anota ni con confirmación; review pide comprobar la etiqueta', () => {
  const h = K.parseLookup({ status: 'hold', scanned_code: '00000000002820', canonical_code: '00000000002820', auto_registration_allowed: false });
  assert.deepEqual(h, { status: 'hold', scanned: '00000000002820', canonical: '00000000002820' });
  assert.equal(K.registerBlock(h, 'g', true), 'hold');
  const r = lookup({}, 'review').food;
  assert.equal(K.registerBlock(r, 'g', false), 'check');
  assert.equal(K.registerBlock(r, 'g', true), '');
  const conflict = lookup({ basis_group_flag: 2 }).food;
  assert.equal(K.registerBlock(conflict, 'ml', false), 'check');
});
test('lo anotado: los seis valores de siempre con null, la unidad, el código y de dónde sale', () => {
  const f = K.parseLookup({ status: 'pass', food: food({ scanned_code: '00000000050968', code: '02350965003997', name: 'Queso curado', brand: 'Hacendado', kcal_x10: 4310, carbs_x100: 180, protein_x100: 2500, fat_x100: 3600, fiber_x100: null, salt_x100: 180, sugar_x100: 60, sodium_mg: 720, nutriscore: 5 }), auto_registration_allowed: false }).food;
  const it = K.snapshot(f, 'ml', 30, 'es', 1700000000000);
  assert.equal(it.fp, f.fp);
  assert.equal(it.n, 'Queso curado (Hacendado)');
  assert.equal(it.g, 30);
  assert.deepEqual(it.b, [431, 1.8, 25, 36, null, 1.8]);
  assert.equal(it.u, 'ml');
  assert.equal(it.c, '02350965003997');
  assert.equal(it.sc, '00000000050968');
  assert.equal(it.q, 'pass');
  assert.equal(it.ns, 'e');
  assert.deepEqual(it.mi, { sugar: 0.6, sodium_mg: 720 });
  assert.equal(it.rv, K.DATA_REV);
  assert.equal(K.snapshot(f, 'g', 30, 'es', 1).u, undefined);
});
test('lo que corrige el usuario: solo esos valores, y mientras la Librería siga diciendo lo mismo', () => {
  const f = got('08410090051363', { kcal_x10: 2450, fat_x100: 1700, carbs_x100: 0, fiber_x100: null, protein_x100: 2400, salt_x100: 100 }).food;
  assert.deepEqual(L.applyFix(f, null), { ...f, fixed: [] });
  // 215 kcal y no 245; 12,5 g de grasas y no 17; y la fibra, que la Librería no la tiene
  const fix = L.fixFrom(f, f, { kcal: 215, fat: 12.5, fiber: 0.3, salt: 1 });
  assert.deepEqual(fix, { kcal: [2450, 2150], fat: [1700, 1250], fiber: [null, 30] });
  const now = L.applyFix(f, fix);
  assert.deepEqual(now.fixed, ['kcal', 'fat', 'fiber']);
  const n = K.nutrients(now);
  assert.deepEqual([n.kcal, n.fat, n.fiber, n.carbs, n.protein, n.salt], [215, 12.5, 0.3, 0, 24, 1]);
  assert.equal(now.fp, f.fp, 'la huella es la de la Librería: lo confirmado sigue valiendo');
  // corregir otro más no pierde los de antes; volver a poner lo de la Librería deja de ser una corrección; vacío es «sin dato»
  assert.deepEqual(L.fixFrom(f, now, { protein: 25 }), { ...fix, protein: [2400, 2500] });
  assert.deepEqual(L.fixFrom(f, now, { kcal: 245 }), { fat: fix.fat, fiber: fix.fiber });
  assert.deepEqual(L.fixFrom(f, f, { salt: null }), { salt: [100, null] });
  assert.equal(K.nutrients(L.applyFix(f, { salt: [100, null] })).salt, null);
  assert.equal(L.fixFrom(f, now, { kcal: 245, fat: 17, fiber: null }), null);
  // la Librería cambia las kcal: mandan las suyas; las grasas corregidas siguen
  const later = L.applyFix({ ...f, kcal_x10: 2200 }, fix);
  assert.deepEqual([later.kcal_x10, later.fat_x100, later.fixed], [2200, 1250, ['fat', 'fiber']]);
  // lo guardado, estropeado: como si no hubiera nada
  assert.deepEqual(L.applyFix(f, { kcal: 'x', fat: [1], sat: null, sugar: [null, null] }).fixed, []);
});
test('lo corregido y lo anotado: lleva los valores del usuario y dice cuáles son suyos', () => {
  const f = L.applyFix(got('08410090051363', { kcal_x10: 2450, sugar_x100: 100, carbs_x100: 200 }).food, { kcal: [2450, 2150], sugar: [100, 50] });
  const it = K.snapshot(f, 'g', 50, 'es', 1);
  assert.deepEqual([it.b[0], it.mi.sugar, it.fx], [215, 0.5, ['kcal', 'sugar']]);
  assert.equal('fx' in K.snapshot(got('08410090051363', { kcal_x10: 2450 }).food, 'g', 50, 'es', 1), false);
});
test('lo que no cuadra en una etiqueta: se mira entera, y se dice en lo que se ha cambiado', () => {
  const v = { kcal: 290, fat: 17, sat: 2.5, carbs: 10, sugar: 4, fiber: null, protein: 24, salt: 1 };
  const p = (o, unit = 'g') => L.labelProblem({ ...v, ...o }, Object.keys(o), unit);
  assert.equal(p({}), null);
  assert.deepEqual(p({ kcal: 901 }), ['kcal', 'range']);
  assert.deepEqual(p({ kcal: NaN }), ['kcal', 'range']);
  assert.deepEqual(p({ salt: -1 }), ['salt', 'range']);
  assert.deepEqual(p({ sat: 18 }), ['sat', 'part']);
  assert.deepEqual(p({ fat: 2 }), ['fat', 'part']);
  assert.deepEqual(p({ sugar: 11 }), ['sugar', 'part']);
  assert.deepEqual(p({ protein: 80 }), ['protein', 'sum']);
  assert.equal(p({ fat: null, sat: 3 }), null, 'sin el dato de las grasas no hay con qué comparar');
  // un valor raro de la Librería, que el usuario no ha tocado: también hay que mirarlo
  assert.deepEqual(L.labelProblem({ ...v, sugar: 40, salt: 2 }, ['salt'], 'g'), ['sugar', 'part']);
  assert.deepEqual(L.labelProblem({ ...v, sugar: 40, carbs: 30 }, ['carbs'], 'g'), ['carbs', 'part']);
});
test('las kcal, con sus grasas, hidratos y proteínas: lo que no puede ser no pasa; lo raro, se mira dos veces', () => {
  const food = (kcal, fat, carbs, protein, fiber = null) => ({ kcal, fat, sat: null, carbs, sugar: null, fiber, protein, salt: null });
  const bad = (v, unit = 'g') => (L.labelProblem(v, [], unit) || ['', ''])[1];
  // los kJ en lugar de las kcal (el error más corriente en los datos de Open Food Facts), una ración en lugar de 100 g y unas cifras cambiadas
  for (const v of [food(605, 7.4, .5, 19), food(835, 0, 49, 0), food(457, 1.7, .9, 22.3), food(26, 39.3, 50, .8), food(89, 7, 0, 24), food(950 / 2, 0, 0, 0)])
    assert.equal(bad(v), 'energy', JSON.stringify(v));
  // etiquetas de verdad, también las que se salen de la cuenta: aceite, edulcorantes, fibra, licor, café, vinagre, ginebra y leche
  for (const v of [food(899, 99.9, 0, 0), food(0, 0, 100, 0), food(155, 0, 64, 0), food(180, 0, 2, 0, 90), food(325, 20, 2, 25, 20)])
    assert.equal(bad(v), '', JSON.stringify(v));
  for (const v of [food(327, 13, 25, 3), food(20, 0, .5, 0), food(231, 0, 0, 0), food(63, 3.6, 4.7, 3.1)])
    assert.equal(bad(v, 'ml'), '', JSON.stringify(v));
  assert.equal(bad(food(231, 0, 0, 0)), 'energy', 'por 100 g, no: no es una bebida');
  assert.equal(bad(food(300, null, 10, 4)), '', 'sin alguno de los tres no se puede saber');
  // con otro cambiado, se dice en él
  assert.deepEqual(L.labelProblem(food(600, 7, 20, 5), ['carbs'], 'g'), ['carbs', 'energy']);
  // lo que puede ser, pero es raro: mucho más que lo de la Librería, y unas kcal que no son las que salen
  const was = food(245, 17, 0, 24), all = { ...was, sat: 2.5, sugar: 0, salt: 1 };
  assert.deepEqual(L.labelDoubts(all, { ...all, kcal: 249, fat: 17.2, salt: 1.4 }), { big: [], kcal: 0 });
  assert.deepEqual(L.labelDoubts(all, { ...all, kcal: 400, fat: 35, salt: 3 }), { big: ['kcal', 'fat', 'salt'], kcal: 0 });
  assert.deepEqual(L.labelDoubts({ ...all, kcal: null }, { ...all, kcal: 190 }), { big: [], kcal: 249 });
});
test('los ocho valores en una lista (las propuestas y lo verificado), y la ficha con lo verificado', () => {
  const f = got('08410090051363', { kcal_x10: 2450, fat_x100: 1700, sat_x100: null, carbs_x100: 0, sugar_x100: null, fiber_x100: null, protein_x100: 2400, salt_x100: 100 }).food;
  assert.deepEqual(L.packLabel(f), [2450, 1700, -1, 0, -1, -1, 2400, 100]);
  assert.deepEqual(L.unpackLabel([2450, 1700, -1, 0, -1, -1, 2400, 100]), { kcal: 245, fat: 17, sat: null, carbs: 0, sugar: null, fiber: null, protein: 24, salt: 1 });
  const v = L.applyVerified({ ...f, status: 'review', flag: 3 }, [2150, 1250, 200, 0, 0, -1, 2500, 90, 1, 1767100000000]);
  assert.deepEqual([v.kcal_x10, v.fat_x100, v.sat_x100, v.fiber_x100, v.protein_x100, v.status, v.flag, v.basis, v.fixed, v.ver], [2150, 1250, 200, null, 2500, 'pass', 0, 1, [], 1767100000000]);
  // no hay que confirmar a qué se refiere ni comprobar la etiqueta: se puede añadir
  const c = K.confirmedFor(v, null);
  assert.deepEqual([c.u, K.checkNeeded(v), K.registerBlock(v, c.u, c.checked)], ['g', false, '']);
  assert.equal(v.iron_mg, f.iron_mg, 'las vitaminas y los minerales, los de la Librería');
});
test('los valores corregidos en la Librería: por qué, cuándo y de qué web; sin ellos, nada', () => {
  const f = lookup({ kcal_x10: 1120, fix: 5, fix_at: '2026-12-30', fix_src: 'https://www.elcorteingles.es/x/' }).food;
  assert.deepEqual([f.fix, f.fixAt, f.fixSrc], [5, '2026-12-30', 'https://www.elcorteingles.es/x/']);
  const g = got('08410090051363', { kcal_x10: 1120 }).food;
  assert.deepEqual([g.fix, g.fixAt, g.fixSrc], [0, '', '']);
  assert.equal(f.fp, g.fp); // no son de la huella: con los mismos valores, la confirmación sigue valiendo
});
test('energyOdd: unas kcal que no salen de sus datos; no cuenta lo que tiene su explicación', () => {
  const v = (kcal, fat, carbs, protein, o = {}) => ({ kcal, fat, carbs, protein, sugar: 0, fiber: null, ...o });
  assert.equal(L.energyOdd(v(469, 1.3, 0, 25.1), 1), 112); // los kJ en lugar de las kcal
  assert.equal(L.energyOdd(v(431, 36, 1.8, 1.8), 3), 338); // la proteína, sin su cero: 1,8 y no 25
  assert.equal(L.energyOdd(v(62, 0, 0, 0), 4), 0);
  assert.equal(L.energyOdd(v(112, 1.3, 0, 25.1), 1), null);
  assert.equal(L.energyOdd(v(null, 1.3, 0, 25.1), 1), null);
  assert.equal(L.energyOdd(v(469, null, 0, 25.1), 1), null);
  // una cerveza, en su categoría o escaneada, que llega sin ella; un caramelo sin azúcar; y una harina integral sin la fibra puesta
  assert.equal(L.energyOdd(v(43, 0, 3.6, 0.5), 11), null);
  assert.equal(L.energyOdd(v(43, 0, 3.6, 0.5), 0), null);
  assert.equal(L.energyOdd(v(236, 0, 97, 0), 14), null);
  assert.equal(L.energyOdd(v(320, 2, 57, 11), 6), null);
  // pero si es una bebida con menos kcal de las que dan sus hidratos, no
  assert.equal(L.energyOdd(v(5, 0, 10, 0.5, { sugar: 10 }), 11), 42);
});
test('noValues: la Librería conoce el producto, pero no sus valores; con los de la etiqueta, ya los tiene', () => {
  const none = { kcal_x10: null, protein_x100: null, carbs_x100: null, fat_x100: null, sat_x100: null, sugar_x100: null, fiber_x100: null, salt_x100: null };
  const f = lookup({ ...none, fix: 8, fix_at: '2026-12-30' }).food;
  assert.equal(L.noValues(K.nutrients(f)), true);
  assert.equal(L.energyOdd(K.nutrients(f), 11), null);
  const mine = L.applyFix(f, L.fixFrom(f, f, { kcal: 85, fat: 0, carbs: 2.6, protein: 0.1 }));
  assert.equal(L.noValues(K.nutrients(mine)), false);
  assert.deepEqual([mine.kcal_x10, mine.fat_x100, mine.carbs_x100, mine.protein_x100, mine.salt_x100, [...mine.fixed].sort()], [850, 0, 260, 10, null, ['carbs', 'fat', 'kcal', 'protein']]);
  // un cero es un dato, y con uno que falte no basta
  assert.equal(L.noValues({ kcal: 0, fat: 0, carbs: 0, protein: 0 }), false);
  assert.equal(L.noValues({ kcal: null, fat: null, carbs: 2, protein: null }), false);
});
test('el sodio sale de la sal: si se corrige una, cambia el otro', () => {
  const f = lookup({ kcal_x10: 1120, salt_x100: 16, sodium_mg: 64 }).food;
  assert.equal(L.applyFix(f, { salt: [16, 160] }).sodium_mg, 640);
  assert.equal(L.applyFix(f, { salt: [16, null] }).sodium_mg, null);
  assert.equal(L.applyFix(f, { kcal: [1120, 1100] }).sodium_mg, 64);
  assert.equal(L.applyFix(lookup({ salt_x100: 16 }).food, { salt: [16, 160] }).sodium_mg, null); // sin dato, sigue sin él
  assert.equal(L.applyVerified(f, [1120, 130, 50, 0, 0, -1, 2510, 160, 1, 1]).sodium_mg, 640);
  assert.equal(L.applyVerified(f, [1120, 130, 50, 0, 0, -1, 2510, 16, 1, 1]).sodium_mg, 64);
});
test('códigos: como texto, con sus ceros, de 8, 12, 13 o 14 cifras', () => {
  assert.equal(K.cleanCode('00000000050968'), '00000000050968');
  assert.equal(K.cleanCode(' 8410090051363 '), '8410090051363');
  assert.equal(K.cleanCode('12345678'), '12345678');
  for (const bad of ['1234567', '123456789', '12345678901', '123456789012345', 'https://x.es/8410090051363', '8410a90051363', '', null])
    assert.equal(K.cleanCode(bad), '');
  assert.equal(K.code14('8410090051363'), '08410090051363');
});
test('la búsqueda: lista de filas comprobadas; [] es vacío; lo que no es lista, error', () => {
  const ok = { code: '08410090051363', display_name: 'Atún claro', original_name: 'Atún claro', brand: 'Calvo', in_spain: true, quality_status: 'pass', basis: 0, basis_hint: 21, basis_group_flag: 0, auto_registration_allowed: false, kcal_x10: null, nutriscore: null, category_id: null };
  const rows = K.parseSearch([ok, { ...ok, code: 8410090051363 }, { ...ok, code: '8410a' }, { ...ok, code: '08410090051364', quality_status: 'hold' }, { ...ok }, null, { ...ok, code: '0843165611405' }]);
  assert.deepEqual(rows.map(r => r.code), ['08410090051363', '0843165611405']);
  assert.equal(rows[0].name, 'Atún claro');
  assert.deepEqual(K.parseSearch([]), []);
  assert.throws(() => K.parseSearch({ rows: [] }));
  assert.throws(() => K.parseSearch(null));
});
test('la ficha: un estado que no se conoce o una ficha que no cuadra fallan sin enseñar nada', () => {
  assert.deepEqual(K.parseLookup({ status: 'not_found' }), { status: 'not_found' });
  assert.throws(() => K.parseLookup({ status: 'raro' }));
  assert.throws(() => K.parseLookup({ status: 'pass' }));
  assert.throws(() => K.parseLookup({ status: 'pass', food: food({ quality_status: 'review' }) }));
  assert.throws(() => K.parseLookup({ status: 'pass', food: food({ code: 8410090051363 }) }));
  assert.throws(() => K.parseLookup({ status: 'hold', scanned_code: '00000000002820', food: food() }));
  assert.throws(() => K.parseLookup([]));
  // un texto en un valor numérico es «sin dato», no un número
  assert.equal(lookup({ kcal_x10: '2450' }).food.kcal_x10, null);
});
test('cantidad: de 0,1 a 5000, con coma o punto; lo demás no vale', () => {
  assert.equal(K.validQty('150'), 150);
  assert.equal(K.validQty('12,5'), 12.5);
  assert.equal(K.validQty(' 0.1 '), 0.1);
  for (const bad of ['0', '-5', '5001', 'abc', '', '1e3', null])
    assert.ok(Number.isNaN(K.validQty(bad)), String(bad));
});
test('Nutri-Score 1–5 → A–E; lo demás, sin dato', () => {
  assert.deepEqual([1, 2, 3, 4, 5].map(v => lookup({ nutriscore: v }).food.ns), ['a', 'b', 'c', 'd', 'e']);
  for (const bad of [0, 6, null, '1', 2.5])
    assert.equal(lookup({ nutriscore: bad }).food.ns, '');
});
test('búsqueda: sin espacios de más; el nombre en el idioma de la app, con la marca', () => {
  assert.equal(K.cleanQuery('  atún   claro '), 'atún claro');
  const f = lookup().food;
  assert.equal(K.foodName(f, 'es'), 'Atún Calvo 3+1');
  assert.equal(K.foodName(f, 'en'), 'Atún claro en aceite de girasol');
  assert.equal(K.snapshot({ ...f, basis: 1 }, 'g', 100, 'es', 1).n, 'Atún Calvo 3+1 (Calvo)');
});
test('filas v2: kcal_x10 / 10, Nutri-Score 1–5 → A–E y su categoría; null es sin dato (no cero) y sin clasificar es 0', () => {
  const row = { code: '08410090051363', display_name: 'Atún claro', original_name: 'Atún claro', brand: 'Calvo', in_spain: true, quality_status: 'pass', basis: 0, basis_hint: 21, basis_group_flag: 0, kcal_x10: 2450, nutriscore: 2, category_id: 2 };
  const [v2] = K.parseSearch([row]);
  near(v2.kcal, 245);
  assert.equal(v2.ns, 'b');
  assert.equal(v2.cat, 2);
  const [none] = K.parseSearch([{ ...row, kcal_x10: null, nutriscore: null, category_id: null }]);
  assert.equal(none.kcal, null);
  assert.equal(none.ns, '');
  assert.equal(none.cat, 0);
  const [zero] = K.parseSearch([{ ...row, kcal_x10: 0 }]);
  assert.equal(zero.kcal, 0);
  for (const bad of [0, 17, '2', 2.5])
    assert.equal(K.parseSearch([{ ...row, category_id: bad }])[0].cat, 0);
});
test('códigos de las listas: de 1 a 64 cifras, como texto y tal cual (sin rellenar ni recortar)', () => {
  for (const c of ['0843165611405', '09051209', '236839950000100344002755', '602200015115010803328', '9'.repeat(64), '1'])
    assert.equal(K.listCode(c), c);
  for (const bad of ['9'.repeat(65), 'invalid-code', '', ' 123', '12 3', '１２３', 123, null])
    assert.equal(K.listCode(bad), '');
});
test('navegación: el cursor de la página siguiente es el de la última fila tal como llega, los tres campos o ninguno', () => {
  const r = (code, spain, bucket, pos, o = {}) => ({ code, display_name: 'P' + code, original_name: 'P' + code, brand: null, in_spain: spain, quality_status: 'pass', basis: 0, basis_hint: 0, basis_group_flag: 0, auto_registration_allowed: false, kcal_x10: 100, nutriscore: null, category_id: 2, cursor_bucket: bucket, cursor_pos: pos, ...o });
  const page = K.parseBrowse([r('1', true, 900, 1), r('2', true, 900, 2), r('1', true, 900, 3), r('3', false, 2047, 1, { display_name: '', original_name: '' })], 2);
  // sin repetir y sin la que no vale, pero el cursor es el de la última que llegó (aunque no se enseñe)
  assert.deepEqual(page.rows.map(x => x.code), ['1', '2']);
  assert.equal(page.n, 4);
  assert.deepEqual(page.cursor, { spain: false, bucket: 2047, pos: 1 });
  // de otra categoría, no se enseña
  assert.deepEqual(K.parseBrowse([r('4', true, 5, 1, { category_id: 3 })], 2).rows, []);
  assert.deepEqual(K.parseBrowse([], 2), { rows: [], n: 0, cursor: null });
  for (const bad of [{ cursor_pos: null }, { cursor_bucket: '9' }, { in_spain: null }, { cursor_pos: 1.5 }])
    assert.throws(() => K.parseBrowse([r('1', true, 9, 1), r('2', true, 9, 2, bad)], 2));
  assert.throws(() => K.parseBrowse({}, 2));
});
test('get_food_v1: la ficha con su código exacto, su categoría y el indicio de su referencia; hold sin ficha; not_found', () => {
  const r = got('236839950000100344002755', { basis_hint: 22 });
  assert.equal(r.status, 'pass');
  assert.equal(r.food.code, '236839950000100344002755');
  assert.equal(r.food.scanned, '236839950000100344002755');
  assert.equal(r.food.cat, 2);
  assert.equal(r.food.hint, 22);
  assert.equal(r.food.via, 'get');
  assert.equal(got('09051209').food.code, '09051209');
  assert.equal(got('00004467', {}, 'review').status, 'review');
  assert.deepEqual(K.parseGet({ status: 'hold', canonical_code: '602200015115010803328', auto_registration_allowed: false }, '602200015115010803328'), { status: 'hold', scanned: '602200015115010803328', canonical: '602200015115010803328' });
  assert.deepEqual(K.parseGet({ status: 'not_found' }, '9'.repeat(64)), { status: 'not_found' });
  // lo que no cuadra falla: hold con ficha, un estado distinto en la ficha, un código que es un número, un estado raro, un 200 vacío
  assert.throws(() => K.parseGet({ status: 'hold', canonical_code: '14104228', food: {} }, '14104228'));
  assert.throws(() => K.parseGet({ status: 'pass', canonical_code: '09051209', food: { ...food({ code: '09051209' }), quality_status: 'review' } }, '09051209'));
  assert.throws(() => K.parseGet({ status: 'pass', canonical_code: '09051209', food: food({ code: 9051209 }) }, '09051209'));
  assert.throws(() => K.parseGet({ status: 'raro' }, '1'));
  assert.throws(() => K.parseGet(null, '1'));
  assert.throws(() => K.parseGet({ status: 'pass' }, '1'));
});
test('el escáner usa el indicio del código leído, sin heredar el del canónico', () => {
  const alias = K.parseLookup({ status: 'pass', food: food({ scanned_code: '00000000050968', code: '02350965003997', scanned_basis_hint: 0, basis_hint: 21 }), auto_registration_allowed: false }).food;
  assert.equal(alias.hint, 0);
  assert.equal(alias.cat, 0);
  assert.equal(alias.via, 'scan');
  assert.equal(K.hintUnit(alias), '');
  assert.equal(K.hintUnit(lookup({ scanned_basis_hint: 12 }).food), 'ml');
});
test('los indicios de la fuente: hacia g (11, 21, 31) o ml (12, 22, 32) solo sin conflicto; si no, nada. Nunca eligen la unidad', () => {
  for (const [h, u] of [[11, 'g'], [21, 'g'], [31, 'g'], [12, 'ml'], [22, 'ml'], [32, 'ml'], [0, ''], [40, ''], [50, ''], [60, '']])
    assert.equal(K.hintUnit(got('1', { basis_hint: h }).food), u, String(h));
  assert.equal(K.hintUnit(got('1', { basis_hint: 21, basis_group_flag: 1 }).food), '');
  assert.equal(K.hintUnit(got('1', { basis_hint: 12, basis_group_flag: 3 }).food), '');
  const f = got('1', { basis_hint: 11 }).food;
  assert.equal(K.confirmedFor(f, null).u, '');
  assert.equal(K.registerBlock(f, '', true), 'unit');
});
test('UPC-E → UPC-A: la regla de GS1 con su cifra de control; los pares reales de la base (30-11-2026)', () => {
  // ejemplo de GS1 (último dígito 0–2) y los otros tres casos (3, 4, 5–9)
  assert.equal(K.upcA('04252614'), '042100005264');
  assert.equal(K.upcA('01234565'), '012345000065');
  assert.equal(K.upcA('04149002'), '041000004902'); // Lipton Ring-O-Noodle: está en la base con los dos códigos
  assert.equal(K.upcA('03811009'), '038000001109'); // Kellogg's Corn Flakes
  assert.equal(K.upcA('04976400'), '049000007640'); // Sprite
  assert.equal(K.upcA('04112952'), '041129000052'); // Classico pesto: último dígito 5
  // cifra de control que no cuadra, sistema que no es 0 ni 1, largo que no es 8: no es un UPC-E
  assert.equal(K.upcA('04252615'), '');
  assert.equal(K.upcA('24252614'), '');
  assert.equal(K.upcA('0425261'), '');
  assert.equal(K.upcA('042526144'), '');
  assert.equal(K.upcA(42526144), '');
  assert.equal(K.upcA(null), '');
  // un EAN-8 español (84…) no es un UPC-E
  assert.equal(K.upcA('84123457'), '');
});
