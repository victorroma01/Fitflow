// Pruebas de lo puro de la Librería de Nutrición V5 (src/js/nutrition/v5/catalog.js), sin navegador:
//   node --test tests/nutricion_v5.test.mjs
// Los casos de la especificación del paso 9 (§7.3): conversión de unidades, null frente a 0, la referencia por 100 g o 100 ml que
// tiene que confirmar el usuario, alias, hold y review; y que las respuestas de la API que no cuadran se rechazan.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const dir = mkdtempSync(join(tmpdir(), 'sf-nutri5-'));
writeFileSync(join(dir, 'package.json'), '{"type":"module"}');
writeFileSync(join(dir, 'catalog.js'), readFileSync(new URL('../src/js/nutrition/v5/catalog.js', import.meta.url), 'utf8'));
const K = await import(pathToFileURL(join(dir, 'catalog.js')));

const near = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) <= eps, a + ' ≠ ' + b);
// una ficha como la que devuelve lookup_food_v1 (los campos que no se dan, null)
const food = (o = {}) => {
  const f = { scanned_code: '08410090051363', scanned_in_spain: true, scanned_basis_hint: 21, code: '08410090051363', name: 'Atún Calvo 3+1', name_es: null, name_en: 'Atún claro en aceite de girasol', brand: 'Calvo', in_spain: true, basis: 0, nutriscore: 1, basis_hint: 21, basis_group_flag: 0, quality_status: 'pass', auto_registration_allowed: false };
  for (const m of ['kcal_x10', 'fat_x100', 'sat_x100', 'carbs_x100', 'sugar_x100', 'fiber_x100', 'protein_x100', 'salt_x100']) f[m] = null;
  for (const v of K.VITAMINS.concat(K.MINERALS)) f[v[0]] = null;
  return Object.assign(f, o);
};
const lookup = (o = {}, status = 'pass') => K.parseLookup({ status, food: food({ quality_status: status, ...o }), auto_registration_allowed: false });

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
  assert.equal(K.registerBlock(f, 'g', false), '');
  const n = K.nutrients(f);
  near(K.perAmount(n.kcal, 150), 367.95);
  near(K.perAmount(n.carbs, 150), 18.51);
});
test('referencia sin confirmar (basis 0): no se puede anotar', () => {
  const f = lookup().food;
  assert.equal(f.basis, 0);
  assert.equal(K.unitFor(f, null), '');
  assert.equal(K.registerBlock(f, '', true), 'unit');
  // el indicio de la fuente no elige la unidad
  assert.equal(K.unitFor(f, undefined), '');
});
test('g y ml no se mezclan: la unidad que no es la del servidor se bloquea', () => {
  const f = lookup({ basis: 2 }).food;
  assert.equal(K.unitFor(f, K.confirmation('g', true, 1)), 'ml');
  assert.equal(K.registerBlock(f, 'g', false), 'mismatch');
  assert.equal(K.registerBlock(f, 'ml', false), '');
});
test('la confirmación es de ese código y de esta versión de los datos: un alias no hereda la del canónico', () => {
  const confs = { '08410090051363': K.confirmation('g', true, 1) };
  const alias = K.parseLookup({ status: 'pass', food: food({ scanned_code: '00000000050968', code: '02350965003997' }), auto_registration_allowed: false }).food;
  assert.equal(K.unitFor(alias, confs[alias.scanned]), '');
  const canon = lookup().food;
  assert.equal(K.unitFor(canon, confs[canon.scanned]), 'g');
  assert.equal(K.unitFor(canon, { ...confs[canon.scanned], rv: 'otra' }), '');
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
test('códigos: como texto, con sus ceros, de 8, 12, 13 o 14 cifras', () => {
  assert.equal(K.cleanCode('00000000050968'), '00000000050968');
  assert.equal(K.cleanCode(' 8410090051363 '), '8410090051363');
  assert.equal(K.cleanCode('12345678'), '12345678');
  for (const bad of ['1234567', '123456789', '12345678901', '123456789012345', 'https://x.es/8410090051363', '8410a90051363', '', null])
    assert.equal(K.cleanCode(bad), '');
  assert.equal(K.code14('8410090051363'), '08410090051363');
});
test('la búsqueda: lista de filas comprobadas; [] es vacío; lo que no es lista, error', () => {
  const ok = { code: '08410090051363', display_name: 'Atún claro', original_name: 'Atún claro', brand: 'Calvo', in_spain: true, quality_status: 'pass', basis: 0, basis_hint: 21, basis_group_flag: 0, auto_registration_allowed: false };
  const rows = K.parseSearch([ok, { ...ok, code: '123' }, { ...ok, code: '08410090051364', quality_status: 'hold' }, { ...ok }, null]);
  assert.equal(rows.length, 1);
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
test('búsqueda v1: las filas no traen kcal ni Nutri-Score aunque lleguen (no se suponen); con la v2, sí', () => {
  const row = { code: '08410090051363', display_name: 'Atún claro', original_name: 'Atún claro', brand: 'Calvo', in_spain: true, quality_status: 'pass', basis: 0, basis_hint: 21, basis_group_flag: 0, kcal_x10: 2450, nutriscore: 2 };
  const [v1] = K.parseSearch([row]);
  assert.equal(v1.kcal, null);
  assert.equal(v1.ns, '');
  const [v2] = K.parseSearch([row], { kcal: true, ns: true });
  near(v2.kcal, 245);
  assert.equal(v2.ns, 'b');
  // y sin dato sigue siendo sin dato
  const [none] = K.parseSearch([{ ...row, kcal_x10: null, nutriscore: null }], { kcal: true, ns: true });
  assert.equal(none.kcal, null);
  assert.equal(none.ns, '');
});
