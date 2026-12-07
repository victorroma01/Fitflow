// Pruebas de lo puro de los códigos de fuera y los textos de Open Food Facts en la Librería de Nutrición V5
// (src/js/nutrition/v5/catalog.js), sin navegador:
//   node --test tests/v5_codigos.test.mjs
// El código tal como llega (de 1 a 64 cifras, con sus ceros y sin recortarlo); la respuesta de lookup_foods_v1 (varios códigos en
// una llamada) y la de lookup_food_v1 con códigos que no son de 14 cifras; la versión del catálogo; y la limpieza de los textos de
// Open Food Facts: lo que es claramente un dato de contacto o personal se quita y lo dudoso se deja (puede ser el nombre comercial).
// Todos los datos son inventados.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const dir = mkdtempSync(join(tmpdir(), 'sf-v5codigos-'));
writeFileSync(join(dir, 'package.json'), '{"type":"module"}');
writeFileSync(join(dir, 'catalog.js'), readFileSync(new URL('../src/js/nutrition/v5/catalog.js', import.meta.url), 'utf8'));
const K = await import(pathToFileURL(join(dir, 'catalog.js')));

test('el código de fuera: de 1 a 64 cifras, tal cual (con sus ceros, sin recortar), sin espacios ni guiones', () => {
  assert.equal(K.offCode(' 0000389456021 '), '0000389456021');
  assert.equal(K.offCode('84-1000-000000-1'), '8410000000001');
  assert.equal(K.offCode('255555555555555553'), '255555555555555553');
  assert.equal(K.offCode('9'.repeat(64)), '9'.repeat(64));
  assert.equal(K.offCode('9'.repeat(65)), '');
  assert.equal(K.offCode('8410a00000001'), '');
  assert.equal(K.offCode(''), '');
  assert.equal(K.offCode(null), '');
  /* el buscador de siempre los recorta a 14 cifras: aquí no */
  assert.equal(K.offCode('3777777777777777777777771').length, 25);
});

test('lookup_food_v1 con códigos que no son de 14 cifras (8, 13, de 15 a 34): bloqueado o ficha, como los demás', () => {
  assert.deepEqual(K.parseLookup({ status: 'hold', scanned_code: '0000987654327', canonical_code: '0000987654327', auto_registration_allowed: false, catalog_rev: 7 }),
    { status: 'hold', scanned: '0000987654327', canonical: '0000987654327' });
  const r = K.parseLookup({ status: 'pass', auto_registration_allowed: false, food: { code: '01234505', scanned_code: '00000012345050', quality_status: 'pass', name: 'Prueba UPC-E', brand: null, basis: 1, kcal_x10: 1000 } });
  assert.equal(r.food.code, '01234505');
  assert.equal(r.food.scanned, '00000012345050');
  assert.throws(() => K.parseLookup({ status: 'hold', scanned_code: '12a', canonical_code: '1' }), /bad/);
});

test('la versión del catálogo: un entero positivo de la respuesta; si no, 0', () => {
  assert.equal(K.catalogRev({ status: 'not_found', catalog_rev: 2026120601 }), 2026120601);
  assert.equal(K.catalogRev({ catalog_rev: '2026120601' }), 0);
  assert.equal(K.catalogRev({ catalog_rev: -1 }), 0);
  assert.equal(K.catalogRev([{ catalog_rev: 3 }]), 0);
  assert.equal(K.catalogRev(null), 0);
});

const lote = (items, rev = 2026120601) => ({ catalog_rev: rev, items });
test('lookup_foods_v1: cada código, por su posición; bloqueados sin nada más; la fila de la Librería con su nombre y su marca', () => {
  const codes = ['0000987654327', '08410000000011', '1', '8'];
  const r = K.parseLookups(lote([
    { i: 1, code: codes[0], status: 'hold', canonical_code: codes[0] },
    { i: 2, code: codes[1], status: 'review', canonical_code: '08410000000011', scanned_code: '08410000000011', name: 'Galletas de prueba', brand: 'Marca X', basis: 1, kcal_x10: 4500, nutriscore: 4 },
    { i: 3, code: codes[2], status: 'not_found' },
    { i: 4, status: 'invalid' },
  ]), codes);
  assert.equal(r.rev, 2026120601);
  assert.deepEqual(r.items.get(codes[0]), { status: 'hold', canonical: codes[0] });
  const v = r.items.get(codes[1]);
  assert.equal(v.status, 'review');
  assert.equal(v.name, 'Galletas de prueba');
  assert.equal(v.brand, 'Marca X');
  assert.equal(v.kcal, 450);
  assert.equal(v.ns, 'd');
  assert.equal(K.foodLabel(v, 'es'), 'Galletas de prueba (Marca X)');
  assert.deepEqual(r.items.get(codes[2]), { status: 'not_found' });
  assert.deepEqual(r.items.get(codes[3]), { status: 'invalid' });
  /* sin marca en la Librería: sin marca (no se toma la de fuera) */
  const s = K.parseLookups(lote([{ i: 1, code: '2', status: 'pass', canonical_code: '2', name: 'Pan' }]), ['2']);
  assert.equal(K.foodLabel(s.items.get('2'), 'es'), 'Pan');
});

test('lookup_foods_v1: lo que no cuadra se rechaza (otro número u orden, un bloqueado con nombre, otro código, sin nombre)', () => {
  const one = (x, codes = ['5']) => () => K.parseLookups(lote([x]), codes);
  assert.throws(one({ i: 1, code: '5', status: 'hold', canonical_code: '5', name: 'Algo' }), /bad/);
  assert.throws(one({ i: 1, code: '5', status: 'hold', canonical_code: '5', brand: 'Algo' }), /bad/);
  assert.throws(one({ i: 2, code: '5', status: 'not_found' }), /bad/);
  assert.throws(one({ i: 1, code: '6', status: 'pass', canonical_code: '6', name: 'Pan' }), /bad/);
  assert.throws(one({ i: 1, code: '5', status: 'pass', canonical_code: '5' }), /bad/);
  assert.throws(one({ i: 1, code: '5', status: 'raro', canonical_code: '5', name: 'Pan' }), /bad/);
  assert.throws(() => K.parseLookups(lote([]), ['5']), /bad/);
  assert.throws(() => K.parseLookups({ items: 'no' }, ['5']), /bad/);
  assert.throws(() => K.parseLookups([], ['5']), /bad/);
});

const clean = t => K.screenText(t, 120);
test('textos de fuera: se quita lo que es claramente un contacto o un dato personal', () => {
  const cases = [
    ['Galletas www.ejemplo-prueba.com', 'Galletas', 'web'],
    ['Mermelada https://ejemplo.test/tienda?x=1 casera', 'Mermelada casera', 'web'],
    ['info@ejemplo-prueba.es', '', 'email'],
    ['Pan de leña - Tel. 600 11 22 33', 'Pan de leña', 'phone'],
    ['Aceite +34 912 345 678', 'Aceite', 'phone'],
    ['Queso curado @quesos_prueba', 'Queso curado', 'handle'],
    ['Miel (instagram: @miel.prueba)', 'Miel', 'social'],
    ['Producto ES91 2100 0418 4502 0005 1332', 'Producto', 'iban'],
    ['Pastel 12345678Z', 'Pastel', 'id'],
    ['Salsa X1234567L', 'Salsa', 'id'],
  ];
  for (const [t, want, kind] of cases) {
    const r = clean(t);
    assert.equal(r.t, want, t);
    assert.ok(r.cut.includes(kind), t + ' → ' + r.cut);
  }
});

test('textos de fuera: lo comercial y lo dudoso se deja (dominio suelto, dirección), y se señala', () => {
  const keep = ['Coca-Cola Zero 1.5L', '7UP Lima-Limón', 'Dr. Oetker Pizza', "M&M's Peanut", 'Pack 2024/12/01', 'Leche 1,5% 6 x 1 L',
                'Yogur 0% 4x125 g', 'Vitamina D3 1000 UI', 'Atún 3x80 g', 'Café 100% arábica', 'Agua 1,5 l', 'Chocolate 70 %'];
  for (const t of keep) {
    const r = clean(t);
    assert.equal(r.t, t, t);
    assert.deepEqual(r.cut, [], t);
  }
  const d = clean('Hello.com Snacks');
  assert.equal(d.t, 'Hello.com Snacks');
  assert.deepEqual(d.doubt, ['domain']);
  const a = clean('Vinos de la Calle Mayor');
  assert.equal(a.t, 'Vinos de la Calle Mayor');
  assert.deepEqual(a.doubt, ['address']);
  const h = clean('@Ease');
  assert.equal(h.t, '@Ease');
  assert.deepEqual(h.cut, []);
  assert.deepEqual(h.doubt, ['handle']);
  assert.deepEqual(clean('Galletas María').doubt, []);
});

test('textos de fuera: correos escritos de otra forma, redes, identificadores y direcciones completas', () => {
  const cases = [
    ['Miel cruda pedidos [at] ejemplo [dot] com', 'Miel cruda', 'email'],
    ['Turrón casero ventas (arroba) ejemplo.com', 'Turrón casero', 'email'],
    ['Kombucha hola @ ejemplo . es', 'Kombucha', 'email'],
    ['Granola info＠ejemplo.com', 'Granola', 'email'],
    ['Queso (IG: @quesos.prueba)', 'Queso', 'social'],
    ['Pan instagram.com/panaderia_prueba', 'Pan', 'social'],
    ['Aceite es91-2100-0418-4502-0005-1332', 'Aceite', 'iban'],
    ['Pastel 12.345.678-Z', 'Pastel', 'id'],
    ['Salsa X-1234567-L', 'Salsa', 'id'],
    ['Conservas pasaporte PAA123456', 'Conservas', 'id'],
    ['Panadería, Calle Mayor 3, 28001 Madrid', 'Panadería', 'address'],
    ['Llámanos al seis cero cero uno uno dos dos tres tres', 'Llámanos al', 'phone'],
    ['Pedidos al 6OO 112 233', 'Pedidos al', 'phone'],
  ];
  for (const [t, want, kind] of cases) {
    const r = clean(t);
    assert.equal(r.t, want, t);
    assert.ok(r.cut.includes(kind), t + ' → ' + r.cut);
  }
});

test('textos de fuera: códigos de producto, lotes, referencias y cantidades no son teléfonos', () => {
  for (const t of ['Galletas 8410000810004', 'Ref. 123456789 galletas', 'Lote 2024 12 31 09', 'Lote L2024/123456', 'Ref 87654321B',
                   'Lactobacillus casei 1.000.000.000 UFC', 'Probiótico 20.000.000.000 UFC por cápsula', 'Pack AB12 CDEF GHIJ KLMN',
                   'ES12 galletas 4 x 6 unidades', 'Siete cereales con miel', 'Cook@Home tortilla de patatas']) {
    const r = clean(t);
    assert.equal(r.t, t, t);
    assert.deepEqual(r.cut, [], t);
  }
  /* un número de 13 cifras que no es un código válido, o que empieza por 00, sí puede serlo */
  assert.ok(clean('Pedidos 0034611223344').cut.includes('phone'));
  assert.ok(clean('Pedidos 8410000810005').cut.includes('phone'));
});

test('textos de fuera: el largo, los signos sueltos y un nombre que se pueda usar', () => {
  assert.equal(K.screenText('a'.repeat(200), 60).t.length, 60);
  assert.equal(clean('(www.ejemplo.es) Galletas ()').t, 'Galletas');
  assert.equal(clean('  Galletas   integrales  ').t, 'Galletas integrales');
  assert.equal(clean(null).t, '');
  assert.equal(K.usableName('Pan'), true);
  assert.equal(K.usableName('Té'), true);
  assert.equal(K.usableName('12 34'), false);
  assert.equal(K.usableName('A1'), false);
  assert.equal(K.usableName(''), false);
});
