/* ═══ nutrition/v5/catalog ═══
   Nutrición V5 (solo en la versión de pruebas: src/js/nutrition/v5/README.md). Lo puro de la Librería: qué devuelve la API de
   Supabase (stratafit_api, v1; lo que cambie con la v2 va en parseSearch), comprobado campo a campo; los nutrientes en las unidades de la app; y cuándo se puede anotar un
   producto del catálogo. Sin red, sin pantalla y sin estado: lo prueban tests/nutricion_v5.test.mjs.
   Reglas (especificación del paso 9):
   · null es «sin dato» y nunca se convierte en 0; un 0 explícito vale 0. No se redondea: solo al enseñar.
   · La referencia de los valores (basis) está sin confirmar en todo el catálogo (0): hasta que el usuario dice si su etiqueta es
     por 100 g o por 100 ml, no se calcula ni se anota nada. Su confirmación vale para ese código físico (el leído) y para esta
     versión de los datos (DATA_REV); un alias no hereda la de su código canónico, ni al revés.
   · hold no se anota nunca desde el catálogo; review pide comprobar la etiqueta, igual que un grupo con conflicto.
   · g y ml no se convierten entre sí.
   Define: API_VERSION, DATA_REV, QUERY_MIN, QUERY_MAX, SEARCH_LIMIT, CODE_RE, MACRO_FIELDS, VITAMINS, MINERALS, NUTRI_LETTERS, apiNum, code14, cleanCode, cleanQuery, apiText, nutriLetter, searchRow, parseSearch, parseLookup, foodName, foodLabel, nutrients, BASIS_UNIT, unitFor, checkNeeded, registerBlock, perAmount, QTY_MIN, QTY_MAX, validQty, snapshot, confirmation
*/
/** La versión de la API y la de los datos importados (la revisión de Open Food Facts de la importación): van en las claves de la
    caché y en lo anotado, y una confirmación de unidad de otra versión ya no vale. */
export const API_VERSION = 'v1';
export const DATA_REV = '7f75c003';
/** Lo que admite la búsqueda: de 3 a 120 caracteres (sin los espacios de los lados) y 30 resultados. */
export const QUERY_MIN = 3;
export const QUERY_MAX = 120;
export const SEARCH_LIMIT = 30;
/** Un código de barras: 8, 12, 13 o 14 cifras, como texto (con sus ceros de delante). */
const CODE_RE = /^(?:\d{8}|\d{12,14})$/;
/** Lo que trae cada ficha por 100 de su referencia: [clave de la app, campo de la API, divisor, unidad]. */
const MACRO_FIELDS = [['kcal', 'kcal_x10', 10, 'kcal'], ['fat', 'fat_x100', 100, 'g'], ['sat', 'sat_x100', 100, 'g'], ['carbs', 'carbs_x100', 100, 'g'], ['sugar', 'sugar_x100', 100, 'g'], ['fiber', 'fiber_x100', 100, 'g'], ['protein', 'protein_x100', 100, 'g'], ['salt', 'salt_x100', 100, 'g']];
/** Las 13 vitaminas y los 15 minerales: [campo de la API (en mg), nombre, unidad en la que se enseña]. En µg, el valor por 1000. */
export const VITAMINS = [['vitamin_a_mg', 'Vitamina A', 'µg'], ['vitamin_b1_mg', 'Vitamina B1', 'mg'], ['vitamin_b2_mg', 'Vitamina B2', 'mg'], ['vitamin_pp_mg', 'Vitamina B3', 'mg'], ['pantothenic_acid_mg', 'Vitamina B5', 'mg'], ['vitamin_b6_mg', 'Vitamina B6', 'mg'], ['biotin_mg', 'Vitamina B7', 'µg'], ['vitamin_b9_mg', 'Vitamina B9', 'µg'], ['vitamin_b12_mg', 'Vitamina B12', 'µg'], ['vitamin_c_mg', 'Vitamina C', 'mg'], ['vitamin_d_mg', 'Vitamina D', 'µg'], ['vitamin_e_mg', 'Vitamina E', 'mg'], ['vitamin_k_mg', 'Vitamina K', 'µg']];
export const MINERALS = [['calcium_mg', 'Calcio', 'mg'], ['iron_mg', 'Hierro', 'mg'], ['magnesium_mg', 'Magnesio', 'mg'], ['potassium_mg', 'Potasio', 'mg'], ['phosphorus_mg', 'Fósforo', 'mg'], ['zinc_mg', 'Zinc', 'mg'], ['sodium_mg', 'Sodio', 'mg'], ['copper_mg', 'Cobre', 'mg'], ['manganese_mg', 'Manganeso', 'mg'], ['selenium_mg', 'Selenio', 'µg'], ['iodine_mg', 'Yodo', 'µg'], ['fluoride_mg', 'Flúor', 'mg'], ['chloride_mg', 'Cloruro', 'mg'], ['chromium_mg', 'Cromo', 'µg'], ['molybdenum_mg', 'Molibdeno', 'µg']];
/** Nutri-Score: 1 a 5 son A a E. */
const NUTRI_LETTERS = ['', 'a', 'b', 'c', 'd', 'e'];
/** Un número que vale: finito y no negativo; cualquier otra cosa (null, un texto, NaN) es «sin dato». @param {any} v */
const apiNum = v => typeof v == 'number' && isFinite(v) && v >= 0 ? v : null;
/** El código con 14 cifras, como lo guarda el servidor. @param {string} c */
export const code14 = c => c.padStart(14, '0');
/** El código escrito o leído, limpio: solo cifras y con un largo que vale; si no, ''. Nunca un número (perdería los ceros).
    @param {any} v */
export const cleanCode = v => {
  const s = String(v == null ? '' : v).replace(/[\s-]/g, '');
  return CODE_RE.test(s) ? s : '';
};
/** Lo que se busca, como lo recibe el servidor: sin espacios repetidos ni a los lados. @param {any} q */
export const cleanQuery = q => String(q == null ? '' : q).replace(/\s+/g, ' ').trim();
/** Un texto de la ficha: sin espacios de más y con un largo razonable; '' si no es un texto. @param {any} v @param {number} max */
const apiText = (v, max) => typeof v == 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '';
/** La letra del Nutri-Score ('a'…'e') o '' si no lo tiene. @param {any} v */
const nutriLetter = v => Number.isInteger(v) && v >= 1 && v <= 5 ? NUTRI_LETTERS[v] : '';
/** Lo que la búsqueda trae en cada fila además de lo de la v1, según la versión de la API (api.js, LIBRARY_API): kcal, las
    kcal por 100 de su referencia (kcal_x10, como en la ficha); ns, el Nutri-Score (nutriscore, de 1 a 5). La v1 no los trae:
    sus filas van con kcal null y ns '' (sin dato, no cero), y los dos están en la ficha de cada producto.
    @typedef {{ kcal?: boolean, ns?: boolean }} RowExtras */
/** Una fila de la búsqueda, comprobada; null si le falta lo imprescindible (no se enseña).
    @param {any} r @param {RowExtras} extra */
const searchRow = (r, extra) => {
  if (!r || typeof r != 'object' || typeof r.code != 'string' || !/^\d{14}$/.test(r.code))
    return null;
  const name = apiText(r.display_name, 120) || apiText(r.original_name, 120);
  if (!name || r.quality_status != 'pass' && r.quality_status != 'review')
    return null;
  const kcal = extra.kcal ? apiNum(r.kcal_x10) : null;
  return { code: r.code, name, orig: apiText(r.original_name, 120), brand: apiText(r.brand, 60), es: r.in_spain === true, q: r.quality_status, basis: [0, 1, 2].includes(r.basis) ? r.basis : 0, hint: Number.isInteger(r.basis_hint) ? r.basis_hint : 0, flag: Number.isInteger(r.basis_group_flag) ? r.basis_group_flag : 0, kcal: kcal == null ? null : kcal / 10, ns: extra.ns ? nutriLetter(r.nutriscore) : '' };
};
/** La respuesta de la búsqueda: las filas que valen (un [] es «sin resultados»), sin repetir ninguna. Lanza 'bad' si no es una
    lista. `extra`: lo que trae cada fila además de lo de la v1 (RowExtras; sin él, nada).
    @param {any} j @param {RowExtras} [extra] */
export const parseSearch = (j, extra = {}) => {
  if (!Array.isArray(j))
    throw 'bad';
  /** @type {any[]} */
  const out = [];
  const seen = new Set();
  for (const r of j) {
    const x = searchRow(r, extra);
    if (x && !seen.has(x.code)) {
      seen.add(x.code);
      out.push(x);
    }
  }
  return out;
};
/** La respuesta de lookup_food_v1, comprobada: { status: 'pass' | 'review', food } (la ficha, con los campos que se usan),
    { status: 'hold', scanned, canonical } (sin ficha) o { status: 'not_found' }. Cualquier otra cosa (un estado que no se conoce,
    una ficha rota o que no cuadra con su estado) lanza 'bad': se falla sin enseñar nada.
    @param {any} j */
export const parseLookup = j => {
  if (!j || typeof j != 'object' || Array.isArray(j))
    throw 'bad';
  if (j.status == 'not_found')
    return { status: 'not_found' };
  if (j.status == 'hold') {
    const scanned = typeof j.scanned_code == 'string' && /^\d{14}$/.test(j.scanned_code) ? j.scanned_code : '';
    const canonical = typeof j.canonical_code == 'string' && /^\d{14}$/.test(j.canonical_code) ? j.canonical_code : '';
    if (!scanned || 'food' in j && j.food != null)
      throw 'bad';
    return { status: 'hold', scanned, canonical };
  }
  if (j.status != 'pass' && j.status != 'review')
    throw 'bad';
  const f = j.food;
  if (!f || typeof f != 'object' || f.quality_status != j.status || typeof f.code != 'string' || !/^\d{14}$/.test(f.code) || typeof f.scanned_code != 'string' || !/^\d{14}$/.test(f.scanned_code))
    throw 'bad';
  const name = apiText(f.name, 120);
  if (!name && !apiText(f.name_es, 120) && !apiText(f.name_en, 120))
    throw 'bad';
  /** @type {Record<string, any>} */
  const food = { status: j.status, code: f.code, scanned: f.scanned_code, name, name_es: apiText(f.name_es, 120), name_en: apiText(f.name_en, 120), brand: apiText(f.brand, 60), es: f.in_spain === true, scannedEs: f.scanned_in_spain === true, basis: [0, 1, 2].includes(f.basis) ? f.basis : 0, hint: Number.isInteger(f.basis_hint) ? f.basis_hint : 0, scannedHint: Number.isInteger(f.scanned_basis_hint) ? f.scanned_basis_hint : 0, flag: Number.isInteger(f.basis_group_flag) ? f.basis_group_flag : 0, ns: nutriLetter(f.nutriscore) };
  for (const m of MACRO_FIELDS)
    food[m[1]] = apiNum(f[m[1]]);
  for (const v of VITAMINS.concat(MINERALS))
    food[v[0]] = apiNum(f[v[0]]);
  return { status: j.status, food };
};
/** El nombre de la ficha en el idioma de la app (el principal si no lo tiene en ese). @param {any} f @param {string} lang */
export const foodName = (f, lang) => (lang == 'en' ? f.name_en || f.name || f.name_es : f.name_es || f.name || f.name_en) || '';
/** El nombre con el que se anota: como los de Open Food Facts de siempre (nutrition/add), con la marca entre paréntesis.
    @param {any} f @param {string} lang */
const foodLabel = (f, lang) => {
  const n = foodName(f, lang).slice(0, 60);
  return n + (f.brand ? ' (' + f.brand.slice(0, 24) + ')' : '');
};
/** Los nutrientes de la ficha por 100 de su referencia, en las unidades de la app (kcal, g, mg, µg): { kcal, fat, sat, carbs,
    sugar, fiber, protein, salt, vit: { campo: valor }, min: { campo: valor } }. null es «sin dato».
    @param {any} f */
export const nutrients = f => {
  /** @type {Record<string, any>} */
  const out = { vit: {}, min: {} };
  for (const m of MACRO_FIELDS) {
    const v = apiNum(f[m[1]]);
    out[m[0]] = v == null ? null : v / /** @type {number} */ (m[2]);
  }
  for (const [list, key] of [[VITAMINS, 'vit'], [MINERALS, 'min']])
    for (const v of /** @type {string[][]} */ (list)) {
      const x = apiNum(f[v[0]]);
      out[ /** @type {string} */(key)][v[0]] = x == null ? null : v[2] == 'µg' ? x * 1000 : x;
    }
  return out;
};
/** La unidad de la referencia confirmada por el servidor (1: 100 g, 2: 100 ml); 0 aún no lo está. */
const BASIS_UNIT = ['', 'g', 'ml'];
/** La unidad con la que se calcula: la del servidor si la ha confirmado; si no, la que confirmó el usuario para este código
    físico en esta versión de los datos; si no, '' (no se puede calcular).
    @param {any} f
    @param {any} conf  lo guardado de ese código: { u, ok, rv, at } (confirmation) */
export const unitFor = (f, conf) => {
  if (f && (f.basis == 1 || f.basis == 2))
    return BASIS_UNIT[f.basis];
  return conf && conf.rv == DATA_REV && (conf.u == 'g' || conf.u == 'ml') ? conf.u : '';
};
/** ¿Hay que comprobar los valores con la etiqueta antes de anotarlo? En review y en un grupo con conflicto, sí. @param {any} f */
export const checkNeeded = f => f.status == 'review' || f.flag > 0;
/** Por qué no se puede anotar aún (o '' si se puede): 'hold' nunca; 'unit' sin referencia confirmada; 'mismatch' si la elegida no
    es la del servidor (g y ml no se convierten); 'check' si hay que comprobar la etiqueta y no se ha hecho.
    @param {any} f  la ficha (parseLookup().food), o { status: 'hold' }
    @param {string} u  la unidad elegida ('g', 'ml' o '')
    @param {boolean} checked  si el usuario ha comprobado los valores con la etiqueta */
export const registerBlock = (f, u, checked) => {
  if (!f || f.status == 'hold')
    return 'hold';
  if (u != 'g' && u != 'ml')
    return 'unit';
  if ((f.basis == 1 || f.basis == 2) && BASIS_UNIT[f.basis] != u)
    return 'mismatch';
  if (checkNeeded(f) && !checked)
    return 'check';
  return '';
};
/** Lo que hay en `qty` (g o ml) de un valor por 100: null si no hay dato. @param {number | null} per100 @param {number} qty */
export const perAmount = (per100, qty) => per100 == null ? null : per100 * qty / 100;
/** Cantidades: de 0,1 a 5000 (como al anotar a mano: nutrition/add). */
export const QTY_MIN = 0.1;
export const QTY_MAX = 5000;
/** La cantidad escrita si vale (admite la coma decimal); si no, NaN. @param {any} v */
export const validQty = v => {
  const s = String(v == null ? '' : v).trim().replace(',', '.');
  if (!/^\d+(\.\d+)?$/.test(s))
    return NaN;
  const x = parseFloat(s);
  return x >= QTY_MIN && x <= QTY_MAX ? x : NaN;
};
/** Lo que se anota en la comida: el alimento de siempre ({ n, g, b }, b por 100: kcal, hidratos, proteínas, grasas, fibra, sal,
    con null si no hay dato) y lo que dice de dónde sale, para que lo anotado no cambie aunque cambie el catálogo: u ('ml' si se
    midió en ml; si no, g), src ('off', Open Food Facts por la Librería), c (código canónico), sc (el leído, si era otro), q
    (calidad al anotarlo), ns (Nutri-Score), mi (azúcares, saturadas, vitaminas y minerales que tenga, por 100), rv (versión de
    los datos) y at (cuándo).
    @param {any} f  la ficha (parseLookup().food)
    @param {string} u  'g' o 'ml'
    @param {number} qty
    @param {string} lang
    @param {number} at */
export const snapshot = (f, u, qty, lang, at) => {
  const n = nutrients(f);
  /** @type {Record<string, number>} */
  const mi = {};
  for (const k of ['sugar', 'sat'])
    if (n[k] != null)
      mi[k] = n[k];
  for (const g of ['vit', 'min'])
    for (const k in n[g])
      if (n[g][k] != null)
        mi[k] = n[g][k];
  /** @type {Record<string, any>} */
  const it = { n: foodLabel(f, lang), g: qty, b: [n.kcal, n.carbs, n.protein, n.fat, n.fiber, n.salt] };
  if (u == 'ml')
    it.u = 'ml';
  it.src = 'off';
  it.c = f.code;
  if (f.scanned && f.scanned != f.code)
    it.sc = f.scanned;
  it.q = f.status;
  if (f.ns)
    it.ns = f.ns;
  if (Object.keys(mi).length)
    it.mi = mi;
  it.rv = DATA_REV;
  it.at = at;
  return it;
};
/** Lo que se guarda al anotar un código: la unidad que dijo el usuario, si comprobó los valores, la versión de los datos y cuándo.
    @param {string} u @param {boolean} ok @param {number} at */
export const confirmation = (u, ok, at) => ({ u, ok: ok ? 1 : 0, rv: DATA_REV, at });
