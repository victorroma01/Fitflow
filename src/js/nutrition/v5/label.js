/* ═══ nutrition/v5/label ═══
   Nutrición V5 (solo en la versión de pruebas). Lo puro de los valores que pone la etiqueta de un producto de la Librería: cuáles son, cuáles no pueden ser
   (labelProblem) y cuáles hay que mirar dos veces (labelDoubts), la corrección de cada usuario (applyFix, fixFrom) y lo que ha verificado la
   administración (applyVerified: nutrition/verificar). Sin red, sin pantalla y sin estado: lo prueba tests/nutricion_v5.test.mjs.
   Los límites de labelProblem están también en firestore.rules (possibleLabel): si cambian aquí, cambian allí.
   Define: LABEL_FIELDS, noValues, withSodium, applyFix, fixFrom, energyFrom, energyOdd, energyRange, labelProblem, BIG_CHANGE, labelDoubts, packLabel, packValues, unpackLabel, applyVerified
*/
import { MACRO_FIELDS, apiNum } from './catalog.js';
/** Los valores de una etiqueta, en su orden: [clave, nombre, unidad, lo más que puede ser por 100]. */
export const LABEL_FIELDS = /** @type {[string, string, string, number][]} */ ([['kcal', 'Energía', 'kcal', 900], ['fat', 'Grasas', 'g', 100], ['sat', 'de las cuales saturadas', 'g', 100], ['carbs', 'Hidratos de carbono', 'g', 100], ['sugar', 'de los cuales azúcares', 'g', 100], ['fiber', 'Fibra', 'g', 100], ['protein', 'Proteínas', 'g', 100], ['salt', 'Sal', 'g', 100]]);
/** ¿Una ficha sin ningún valor? La Librería conoce el producto, pero no lo que pone su etiqueta. @param {Record<string, any>} v */
export const noValues = v => v.kcal == null && v.fat == null && v.carbs == null && v.protein == null;
/** El sodio de los minerales sale de la sal (el 40 %): si `out` cambia la sal de `f`, también cambia, si lo había. @param {any} f @param {Record<string, any>} out */
const withSodium = (f, out) => {
  if (f.sodium_mg != null && out.salt_x100 !== f.salt_x100)
    out.sodium_mg = out.salt_x100 == null ? null : out.salt_x100 * 4;
  return out;
};
/** La ficha con lo que ha corregido el usuario. `fix`: de cada valor corregido, { clave: [lo que decía la Librería, lo de su etiqueta] }, en las unidades de la
    API (null: sin dato). Una corrección vale mientras la Librería siga diciendo lo mismo: si cambia ese valor, manda el suyo. Lo demás de la ficha no cambia,
    tampoco su huella. `fixed`: las claves corregidas. @param {any} f @param {any} fix */
export const applyFix = (f, fix) => {
  /** @type {Record<string, any>} */
  const out = { ...f, fixed: [] };
  for (const [key, api] of /** @type {string[][]} */ (MACRO_FIELDS)) {
    const x = fix && fix[key];
    if (Array.isArray(x) && x[0] === f[api] && x[1] !== x[0]) {
      out[api] = apiNum(x[1]);
      out.fixed.push(key);
    }
  }
  return withSodium(f, out);
};
/** Lo que hay que recordar de lo que dice la etiqueta, para applyFix: solo lo que no es lo de la Librería, o null si es todo igual. `label`: los valores
    por 100, por clave (null: sin dato); los que no estén, como los tenga `now`, la ficha que se estaba viendo. @param {any} f @param {any} now
    @param {Record<string, number | null>} label */
export const fixFrom = (f, now, label) => {
  /** @type {Record<string, (number | null)[]>} */
  const fix = {};
  for (const [key, api, div] of /** @type {[string, string, number][]} */ ( /** @type {any} */(MACRO_FIELDS))) {
    const x = label[key];
    const v = x === undefined ? now[api] : x === null ? null : Math.round(x * div);
    if (v !== f[api])
      fix[key] = [f[api], v];
  }
  return Object.keys(fix).length ? fix : null;
};
/** Las kcal que salen de unas grasas, hidratos, proteínas y fibra, como las calcula una etiqueta: 9, 4, 4 y 2 por gramo. @param {Record<string, any>} v */
export const energyFrom = v => 9 * (v.fat || 0) + 4 * (v.carbs || 0) + 4 * (v.protein || 0) + 2 * (v.fiber || 0);
/** Las kcal que saldrían de los datos de una ficha, si las que pone se apartan en más de 25 y de un quinto; si no, null. Tampoco cuenta lo que tiene su
    explicación: por arriba, el alcohol de una bebida (`cat` 11, o sin categoría y casi sin grasas ni proteínas) y la fibra que la ficha no dice; por abajo,
    los edulcorantes, que van con los hidratos y dan 2,4 por gramo. En la Librería (30-12-2026) era casi siempre un error de quien copió la etiqueta.
    @param {Record<string, any>} v @param {number} cat */
export const energyOdd = (v, cat) => {
  if (v.kcal == null || v.fat == null || v.carbs == null || v.protein == null)
    return null;
  const sum = energyFrom(v);
  const off = v.kcal - sum;
  if (Math.abs(off) <= Math.max(25, sum / 5))
    return null;
  const rest = Math.max(0, 100 - v.fat - v.carbs - v.protein);
  const sugar = v.sugar || 0;
  const fine = off > 0 ? cat == 11 || !cat && v.fat < 1 && v.protein < 1.5 || v.fiber == null && v.carbs > 3 && off <= 1.5 * rest + 10
    : v.carbs > 5 && sugar < v.carbs / 2 && v.kcal >= 9 * v.fat + 4 * v.protein + 4 * sugar + 2 * (v.carbs - sugar) - 20;
  return fine ? null : Math.round(sum);
};
/** Entre cuántas kcal puede dar 100 (`unit`: 'g' o 'ml') de algo con esas grasas, hidratos y proteínas: [lo menos, lo más], o null si falta alguno. De lo que no
    es nada de eso (agua, fibra, sal…) solo dan la fibra, 2 por gramo, y el alcohol, 7: en una bebida puede serlo todo; en un alimento, muy poco. Por abajo, los
    hidratos no cuentan, que los edulcorantes casi no dan. Con margen para lo que se redondea: 15 kcal y, por arriba, un 5 % más (hay etiquetas por ración, con
    las cifras ya redondeadas, que se pasan a 100 g).
    @param {Record<string, number | null>} v @param {string} unit @returns {[number, number] | null} */
const energyRange = (v, unit) => {
  const { fat, carbs, protein, fiber } = v;
  if (fat == null || carbs == null || protein == null)
    return null;
  const rest = Math.max(0, 100 - fat - carbs - protein);
  const other = unit == 'g' ? rest * .7 + 2 * Math.min(rest, fiber == null ? rest * .4 : fiber) : rest * 7;
  return [Math.max(0, 7.65 * fat + 3 * protein - 15), 1.05 * (9 * fat + 4 * (carbs + protein) + other) + 15];
};
/** Lo que no cuadra en los valores de una etiqueta (`v`: por clave; null, sin dato), o null: [clave, por qué]. 'range': no es un número entre 0 y su tope;
    'part': es más que aquello de lo que forma parte (las saturadas, de las grasas; los azúcares, de los hidratos); 'sum': las grasas, los hidratos y las
    proteínas pasan de 100 g; 'energy': con ellos no pueden salir esas kcal (energyRange). Se miran todos, también los que el usuario no ha tocado: lo que se
    verifica es la etiqueta entera. La clave es, de las que no cuadran, una de las que ha cambiado (`touched`), si hay alguna.
    @param {Record<string, number | null>} v @param {string[]} touched @param {string} unit  'g' o 'ml' @returns {[string, string] | null} */
export const labelProblem = (v, touched, unit) => {
  const pick = (/** @type {string[]} */ ...keys) => keys.find(k => touched.includes(k)) || keys[0];
  for (const [key, , , max] of LABEL_FIELDS) {
    const x = v[key];
    if (x != null && !(x >= 0 && x <= max))
      return [key, 'range'];
  }
  for (const [part, all] of [['sat', 'fat'], ['sugar', 'carbs']]) {
    const x = v[part];
    const whole = v[all];
    if (x != null && whole != null && x > whole)
      return [pick(part, all), 'part'];
  }
  if ((v.fat || 0) + (v.carbs || 0) + (v.protein || 0) > 100.5)
    return [pick('fat', 'carbs', 'protein'), 'sum'];
  const e = energyRange(v, unit);
  return e && v.kcal != null && (v.kcal < e[0] || v.kcal > e[1]) ? [pick('kcal', 'fat', 'carbs', 'protein'), 'energy'] : null;
};
/** Cuánto tiene que cambiar un valor, además de en un tercio, para mirarlo dos veces: las kcal, la sal y los demás. */
const BIG_CHANGE = { kcal: 60, salt: 1, g: 8 };
/** Lo que puede ser, pero hay que mirar dos veces: { big: las claves que cambian mucho de `was` (lo de la Librería) a `v`; kcal: las kcal que salen de sus
    grasas, hidratos y proteínas, si se apartan de las de la etiqueta en más de 25 y de un quinto; si no, 0 }. @param {Record<string, any>} was
    @param {Record<string, any>} v */
export const labelDoubts = (was, v) => {
  const big = LABEL_FIELDS.map(x => x[0]).filter(k => {
    const d = Math.abs((v[k] || 0) - (was[k] || 0));
    return was[k] != null && v[k] != null && d > (k == 'kcal' ? BIG_CHANGE.kcal : k == 'salt' ? BIG_CHANGE.salt : BIG_CHANGE.g) && d > Math.max(was[k], v[k]) / 3;
  });
  const sum = Math.round(energyFrom(v));
  const off = v.kcal != null && energyRange(v, 'g') && Math.abs(v.kcal - sum) > Math.max(25, sum / 5);
  return { big, kcal: off ? sum : 0 };
};
/** Los ocho valores de una ficha, en el orden de LABEL_FIELDS y en las unidades de la API: décimas de kcal y centésimas de gramo; −1, sin dato. Así van en las
    propuestas y en lo verificado (nutrition/verificar). @param {any} f @returns {number[]} */
export const packLabel = f => MACRO_FIELDS.map(m => {
  const x = apiNum(f[m[1]]);
  return x == null ? -1 : Math.round(x);
});
/** Lo mismo con unos valores por clave, en las unidades de la app. @param {Record<string, number | null>} v @returns {number[]} */
export const packValues = v => MACRO_FIELDS.map(m => {
  const x = v[m[0]];
  return x == null ? -1 : Math.round(x * /** @type {number} */ (m[2]));
});
/** Al revés: por clave y en las unidades de la app (null: sin dato). @param {number[]} L @returns {Record<string, number | null>} */
export const unpackLabel = L => Object.fromEntries(MACRO_FIELDS.map((m, i) => [m[0], L[i] >= 0 ? L[i] / /** @type {number} */ (m[2]) : null]));
/** La ficha con lo que ha verificado la administración: sus ocho valores y a qué se refieren (`rec`: [los ocho de packLabel, 1 por 100 g o 2 por 100 ml, cuándo]).
    Ya no hay nada que comprobar en ella ni manda lo que corrigiera el usuario. `ver`: cuándo se verificó. @param {any} f @param {number[]} rec */
export const applyVerified = (f, rec) => {
  /** @type {Record<string, any>} */
  const out = { ...f, status: 'pass', flag: 0, basis: rec[8], fixed: [], ver: rec[9] || 1 };
  MACRO_FIELDS.forEach((m, i) => {
    out[ /** @type {string} */(m[1])] = rec[i] >= 0 ? rec[i] : null;
  });
  return withSodium(f, out);
};
