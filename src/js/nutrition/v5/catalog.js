/* ═══ nutrition/v5/catalog ═══
   Nutrición V5 (solo en la versión de pruebas: src/js/nutrition/v5/README.md). Lo puro de la Librería: qué devuelve la API v2
   de Supabase (stratafit_api: search_foods_v2, browse_category_v1 y get_food_v1; y lookup_food_v1, la del escáner),
   comprobado campo a campo; los nutrientes en las unidades de la app; y cuándo se puede anotar un producto del catálogo. Sin
   red, sin pantalla y sin estado: lo prueban tests/nutricion_v5.test.mjs.
   Reglas (especificación del paso 9 y su anexo 9A.8–9A.12):
   · null es «sin dato» y nunca se convierte en 0; un 0 explícito vale 0. No se redondea: solo al enseñar.
   · El código de una fila de las listas y de get_food_v1 va siempre tal cual llega (de 1 a 64 cifras, como texto): sin
     rellenarlo, recortarlo ni pasarlo a número. El escáner solo admite 8, 12, 13 o 14 cifras (lookup_food_v1); un UPC-E (8
     cifras) se busca también por su UPC-A (upcA), con la regla de GS1 y su cifra de control.
   · La referencia de los valores (basis) está sin confirmar en todo el catálogo (0): la primera vez que se anota un producto,
     el usuario confirma que los valores de la ficha son los de su etiqueta y dice si son por 100 g o por 100 ml; si no lo
     sabe o no coinciden, no se calcula ni se anota nada. Los indicios de la fuente (basis_hint) solo se enseñan: no eligen.
   · Su confirmación vale para ese código físico (el de la fila, o el leído en el escáner), para esta versión de los datos
     (DATA_REV) y para la huella de sus datos nutricionales y de calidad (foodPrint): si cambian, hay que confirmarla otra
     vez. Un alias no hereda la de su código canónico, ni al revés.
   · hold no se anota nunca desde el catálogo; review y un grupo con conflicto piden comprobar la etiqueta cada vez.
   · Si un valor no es el de su etiqueta, el usuario lo corrige (30-12-2026: ./fix). Su corrección es suya, de ese código físico, y vale mientras la
     Librería siga diciendo lo mismo de ese valor (applyFix).
   · g y ml no se convierten entre sí.
   Define: API_VERSION, DATA_REV, QUERY_MIN, QUERY_MAX, SEARCH_LIMIT, CATEGORY_MAX, CODE_RE, LIST_RE, MACRO_FIELDS, VITAMINS, MINERALS, MICROS, NUTRI_LETTERS, apiNum, apiInt, code14, cleanCode, upcA, listCode, offCode, cleanQuery, apiText, nutriLetter, categoryId, searchRow, parseSearch, parseBrowse, foodPrint, foodOf, parseLookup, parseGet, catalogRev, parseLookups, DNI_LETTERS, dniOk, ibanOk, ibanPrefix, gtinLike, TLD, AT, DOT, STREET, NUM_WORD, LOT_BEFORE, UNIT_AFTER, TEXT_CUT, CUT_AS, TEXT_DOUBT, keepMatch, screenText, usableName, foodName, foodLabel, nutrients, BASIS_UNIT, hintUnit, confValid, unitFor, confirmedFor, checkNeeded, registerBlock, LABEL_FIELDS, applyFix, fixFrom, labelProblem, perAmount, QTY_MIN, QTY_MAX, validQty, snapshot, confirmation
*/
/** La versión de la API y la de los datos importados (la revisión de Open Food Facts de la importación): van en las claves de la
    caché y en lo anotado, y una confirmación de unidad de otra versión ya no vale. */
export const API_VERSION = 'v2';
export const DATA_REV = '7f75c003';
/** Lo que admite la búsqueda: de 3 a 120 caracteres (sin los espacios de los lados); 20 filas por lista (desde el 05-12-2026,
    antes 30: un tercio menos de datos por lista, y el servidor no da más; la búsqueda no tiene más páginas, la navegación por
    categorías sí). */
export const QUERY_MIN = 3;
export const QUERY_MAX = 120;
export const SEARCH_LIMIT = 20;
/** Las categorías de la Librería van de 1 a 16 (categories.js); null es «sin clasificar». */
const CATEGORY_MAX = 16;
/** Un código de barras del escáner (o escrito): 8, 12, 13 o 14 cifras, como texto (con sus ceros de delante). */
const CODE_RE = /^(?:\d{8}|\d{12,14})$/;
/** El identificador de una fila de las listas y de get_food_v1: de 1 a 64 cifras ASCII. */
const LIST_RE = /^[0-9]{1,64}$/;
/** Lo que trae cada ficha por 100 de su referencia: [clave de la app, campo de la API, divisor, unidad]. */
const MACRO_FIELDS = [['kcal', 'kcal_x10', 10, 'kcal'], ['fat', 'fat_x100', 100, 'g'], ['sat', 'sat_x100', 100, 'g'], ['carbs', 'carbs_x100', 100, 'g'], ['sugar', 'sugar_x100', 100, 'g'], ['fiber', 'fiber_x100', 100, 'g'], ['protein', 'protein_x100', 100, 'g'], ['salt', 'salt_x100', 100, 'g']];
/** Las 13 vitaminas y los 15 minerales: [campo de la API (en mg), nombre, unidad en la que se enseña]. En µg, el valor por 1000. */
export const VITAMINS = [['vitamin_a_mg', 'Vitamina A', 'µg'], ['vitamin_b1_mg', 'Vitamina B1', 'mg'], ['vitamin_b2_mg', 'Vitamina B2', 'mg'], ['vitamin_pp_mg', 'Vitamina B3', 'mg'], ['pantothenic_acid_mg', 'Vitamina B5', 'mg'], ['vitamin_b6_mg', 'Vitamina B6', 'mg'], ['biotin_mg', 'Vitamina B7', 'µg'], ['vitamin_b9_mg', 'Vitamina B9', 'µg'], ['vitamin_b12_mg', 'Vitamina B12', 'µg'], ['vitamin_c_mg', 'Vitamina C', 'mg'], ['vitamin_d_mg', 'Vitamina D', 'µg'], ['vitamin_e_mg', 'Vitamina E', 'mg'], ['vitamin_k_mg', 'Vitamina K', 'µg']];
export const MINERALS = [['calcium_mg', 'Calcio', 'mg'], ['iron_mg', 'Hierro', 'mg'], ['magnesium_mg', 'Magnesio', 'mg'], ['potassium_mg', 'Potasio', 'mg'], ['phosphorus_mg', 'Fósforo', 'mg'], ['zinc_mg', 'Zinc', 'mg'], ['sodium_mg', 'Sodio', 'mg'], ['copper_mg', 'Cobre', 'mg'], ['manganese_mg', 'Manganeso', 'mg'], ['selenium_mg', 'Selenio', 'µg'], ['iodine_mg', 'Yodo', 'µg'], ['fluoride_mg', 'Flúor', 'mg'], ['chloride_mg', 'Cloruro', 'mg'], ['chromium_mg', 'Cromo', 'µg'], ['molybdenum_mg', 'Molibdeno', 'µg']];
/* las 28 juntas, en ese orden (la huella de una ficha y sus campos) */
const MICROS = VITAMINS.concat(MINERALS);
/** Nutri-Score: 1 a 5 son A a E. */
const NUTRI_LETTERS = ['', 'a', 'b', 'c', 'd', 'e'];
/** Un número que vale: finito y no negativo; cualquier otra cosa (null, un texto, NaN) es «sin dato». @param {any} v */
const apiNum = v => typeof v == 'number' && isFinite(v) && v >= 0 ? v : null;
/** Un entero de la API, o 0 si no lo es (los indicios y las marcas de la referencia: 0 es «nada»). @param {any} v */
const apiInt = v => Number.isInteger(v) ? v : 0;
/** El código con 14 cifras, como lo guarda el servidor. @param {string} c */
export const code14 = c => c.padStart(14, '0');
/** El código escrito o leído, limpio: solo cifras y con un largo que vale; si no, ''. Nunca un número (perdería los ceros).
    @param {any} v */
export const cleanCode = v => {
  const s = String(v == null ? '' : v).replace(/[\s-]/g, '');
  return CODE_RE.test(s) ? s : '';
};
/** El UPC-A (12 cifras) de un código UPC-E de 8 (sistema 0 o 1, seis cifras y la de control), o '' si no lo es: la regla de
    GS1 para descomprimirlo, y su cifra de control tiene que ser la del UPC-A. En la base (30-11-2026) un producto con UPC-E
    está con sus 8 cifras (como las guarda quien lo escanea), con su UPC-A o con los dos: por eso el escáner prueba los dos.
    @param {any} v */
export const upcA = v => {
  const s = String(v == null ? '' : v);
  if (!/^[01]\d{7}$/.test(s))
    return '';
  const d = s.slice(1, 7);
  const x = d[5];
  const body = s[0] + (x <= '2' ? d.slice(0, 2) + x + '0000' + d.slice(2, 5) : x == '3' ? d.slice(0, 3) + '00000' + d.slice(3, 5) : x == '4' ? d.slice(0, 4) + '00000' + d[4] : d.slice(0, 5) + '0000' + x);
  let sum = 0;
  for (let i = 0; i < 11; i++)
    sum += (i % 2 ? 1 : 3) * +body[i];
  return (10 - sum % 10) % 10 == +s[7] ? body + s[7] : '';
};
/** El código de una fila de las listas, si lo es (de 1 a 64 cifras, y un texto: un número no vale); si no, ''. Sin tocarlo.
    @param {any} v */
export const listCode = v => typeof v == 'string' && LIST_RE.test(v) ? v : '';
/** Un código de fuera (Open Food Facts, «Mis alimentos», lo copiado) para comprobarlo en la Librería tal como llega: de 1 a 64
    cifras, sin espacios ni guiones, con sus ceros y sin recortarlo; '' si no lo es. El servidor prueba él y sus variantes válidas
    (lookup_food_v1 y lookup_foods_v1: el mismo número con otros ceros delante y, sin duda posible, su gemelo UPC-E / UPC-A).
    @param {any} v */
export const offCode = v => {
  const s = String(v == null ? '' : v).replace(/[\s-]/g, '');
  return LIST_RE.test(s) ? s : '';
};
/** Lo que se busca, como lo recibe el servidor: sin espacios repetidos ni a los lados. @param {any} q */
export const cleanQuery = q => String(q == null ? '' : q).replace(/\s+/g, ' ').trim();
/** Un texto de la ficha: sin espacios de más y con un largo razonable; '' si no es un texto. @param {any} v @param {number} max */
const apiText = (v, max) => typeof v == 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '';
/** La letra del Nutri-Score ('a'…'e') o '' si no lo tiene. @param {any} v */
const nutriLetter = v => Number.isInteger(v) && v >= 1 && v <= 5 ? NUTRI_LETTERS[v] : '';
/** La categoría de una fila o de una ficha: de 1 a 16, o 0 sin clasificar (null). @param {any} v */
const categoryId = v => Number.isInteger(v) && v >= 1 && v <= CATEGORY_MAX ? v : 0;
/** Una fila de una lista (search_foods_v2 o browse_category_v1), comprobada; null si le falta lo imprescindible (no se
    enseña). Trae sus kcal (kcal_x10, por 100 de su referencia) y su Nutri-Score: null y '' si no los tiene (sin dato, no cero).
    @param {any} r */
const searchRow = r => {
  if (!r || typeof r != 'object' || !listCode(r.code))
    return null;
  const name = apiText(r.display_name, 120) || apiText(r.original_name, 120);
  if (!name || r.quality_status != 'pass' && r.quality_status != 'review')
    return null;
  const kcal = apiNum(r.kcal_x10);
  return { code: r.code, name, orig: apiText(r.original_name, 120), brand: apiText(r.brand, 60), es: r.in_spain === true, q: r.quality_status, basis: [0, 1, 2].includes(r.basis) ? r.basis : 0, hint: apiInt(r.basis_hint), flag: apiInt(r.basis_group_flag), kcal: kcal == null ? null : kcal / 10, ns: nutriLetter(r.nutriscore), cat: categoryId(r.category_id) };
};
/** La respuesta de search_foods_v2: las filas que valen (un [] es «sin resultados»), sin repetir ninguna. Lanza 'bad' si no es
    una lista. @param {any} j */
export const parseSearch = j => {
  if (!Array.isArray(j))
    throw 'bad';
  /** @type {any[]} */
  const out = [];
  const seen = new Set();
  for (const r of j) {
    const x = searchRow(r);
    if (x && !seen.has(x.code)) {
      seen.add(x.code);
      out.push(x);
    }
  }
  return out;
};
/** Una página de browse_category_v1: { rows (las que valen, de esa categoría y sin repetir), n (cuántas filas llegaron: si son
    menos que las pedidas, es la última página), cursor }. El cursor de la página siguiente sale de la última fila tal como llegó
    (sin ordenar ni quitar nada antes): in_spain, cursor_bucket y cursor_pos, los tres; si no los trae, lanza 'bad' (no se
    inventa un cursor). @param {any} j @param {number} cat */
export const parseBrowse = (j, cat) => {
  const rows = parseSearch(j).filter(x => x.cat == cat);
  const last = j.length ? j[j.length - 1] : null;
  if (last && (typeof last.in_spain != 'boolean' || !Number.isInteger(last.cursor_bucket) || !Number.isInteger(last.cursor_pos)))
    throw 'bad';
  return { rows, n: j.length, cursor: last ? { spain: last.in_spain, bucket: last.cursor_bucket, pos: last.cursor_pos } : null };
};
/** La huella de lo que dice una ficha de sus datos nutricionales y de su calidad (estado, referencia, conflicto de grupo y todos
    los valores): si cambia algo, la confirmación de la unidad ya no vale. 8 cifras hexadecimales (FNV-1a de 32 bits).
    @param {any} f */
const foodPrint = f => {
  const s = JSON.stringify([f.status, f.basis, f.flag, MACRO_FIELDS.map(m => f[m[1]]), MICROS.map(v => f[v[0]])]);
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++)
    h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0;
  return h.toString(16).padStart(8, '0');
};
/** La ficha, con los campos que se usan: status, code (el de la ficha), scanned (el código físico abierto: el de la fila o el
    leído), name, name_es, name_en, brand, es, basis, hint (el indicio de la referencia de ese código físico), flag, ns, cat (la
    categoría: solo la da get_food_v1), via ('get' o 'scan': por dónde se vuelve a pedir antes de anotarla), los valores por 100
    (con su nombre de la API) y fp (foodPrint).
    @param {any} f @param {string} status @param {string} scanned @param {any} hint @param {number} cat @param {string} via */
const foodOf = (f, status, scanned, hint, cat, via) => {
  /** @type {Record<string, any>} */
  const food = { status, code: f.code, scanned, name: apiText(f.name, 120), name_es: apiText(f.name_es, 120), name_en: apiText(f.name_en, 120), brand: apiText(f.brand, 60), es: f.in_spain === true, basis: [0, 1, 2].includes(f.basis) ? f.basis : 0, hint: apiInt(hint), flag: apiInt(f.basis_group_flag), ns: nutriLetter(f.nutriscore), cat, via };
  for (const m of MACRO_FIELDS)
    food[m[1]] = apiNum(f[m[1]]);
  for (const v of MICROS)
    food[v[0]] = apiNum(f[v[0]]);
  food.fp = foodPrint(food);
  return food;
};
/** La respuesta de lookup_food_v1 (el escáner), comprobada: { status: 'pass' | 'review', food } (la ficha: foodOf, con el
    indicio de la referencia del código leído, scanned_basis_hint, sin heredar el del canónico), { status: 'hold', scanned,
    canonical } (sin ficha) o { status: 'not_found' }. Cualquier otra cosa (un estado que no se conoce, una ficha rota o que no
    cuadra con su estado) lanza 'bad': se falla sin enseñar nada.
    @param {any} j */
export const parseLookup = j => {
  if (!j || typeof j != 'object' || Array.isArray(j))
    throw 'bad';
  if (j.status == 'not_found')
    return { status: 'not_found' };
  if (j.status == 'hold') {
    const scanned = listCode(j.scanned_code);
    const canonical = listCode(j.canonical_code);
    if (!scanned || 'food' in j && j.food != null)
      throw 'bad';
    return { status: 'hold', scanned, canonical };
  }
  if (j.status != 'pass' && j.status != 'review')
    throw 'bad';
  const f = j.food;
  if (!f || typeof f != 'object' || f.quality_status != j.status || !listCode(f.code) || !listCode(f.scanned_code))
    throw 'bad';
  if (!apiText(f.name, 120) && !apiText(f.name_es, 120) && !apiText(f.name_en, 120))
    throw 'bad';
  return { status: j.status, food: foodOf(f, j.status, f.scanned_code, f.scanned_basis_hint, 0, 'scan') };
};
/** La respuesta de get_food_v1 (una fila de una lista, abierta con su código tal cual: `code`), comprobada como parseLookup:
    { status: 'pass' | 'review', food } (con su categoría y el indicio de su referencia, basis_hint), { status: 'hold', scanned,
    canonical } (sin ficha) o { status: 'not_found' }; lo demás lanza 'bad'. Un 200 no es una ficha: lo es el estado y su ficha.
    @param {any} j @param {string} code */
export const parseGet = (j, code) => {
  if (!j || typeof j != 'object' || Array.isArray(j))
    throw 'bad';
  if (j.status == 'not_found')
    return { status: 'not_found' };
  if (j.status == 'hold') {
    if ('food' in j && j.food != null)
      throw 'bad';
    return { status: 'hold', scanned: code, canonical: listCode(j.canonical_code) };
  }
  if (j.status != 'pass' && j.status != 'review')
    throw 'bad';
  const f = j.food;
  if (!f || typeof f != 'object' || f.quality_status != j.status || !listCode(f.code))
    throw 'bad';
  if (!apiText(f.name, 120) && !apiText(f.name_es, 120) && !apiText(f.name_en, 120))
    throw 'bad';
  return { status: j.status, food: foodOf(f, j.status, code, f.basis_hint, categoryId(f.category_id), 'get') };
};
/** La versión del catálogo que trae una respuesta de la Librería (catalog_rev: get_food_v1, lookup_food_v1 y lookup_foods_v1),
    o 0 si no la trae. Cuando sube, la app vacía sus cachés (cache.js) y pone al día los elegidos hace poco (recent.js).
    @param {any} j */
export const catalogRev = j => j && typeof j == 'object' && !Array.isArray(j) && Number.isInteger(j.catalog_rev) && j.catalog_rev > 0 ? j.catalog_rev : 0;
/** La respuesta de lookup_foods_v1 (varios códigos: `codes`, en el orden en que se pidieron), comprobada: { rev, items }, con
    cada código y lo que es en la Librería: { status: 'pass' | 'review', canonical, name, name_es, name_en, brand, kcal, ns, basis }
    (lo que enseña una fila de una lista, con su nombre y su marca depurados), { status: 'hold', canonical } (sin nada más) o
    { status: 'not_found' | 'invalid' }. Lo que no cuadra (otro número de respuestas, otro orden, un bloqueado con nombre…)
    lanza 'bad'. @param {any} j @param {string[]} codes */
export const parseLookups = (j, codes) => {
  if (!j || typeof j != 'object' || Array.isArray(j) || !Array.isArray(j.items) || j.items.length != codes.length)
    throw 'bad';
  /** @type {Map<string, any>} */
  const items = new Map();
  j.items.forEach((/** @type {any} */ x, /** @type {number} */ k) => {
    if (!x || typeof x != 'object' || x.i !== k + 1)
      throw 'bad';
    const code = codes[k];
    if (x.status == 'invalid' || x.status == 'not_found') {
      items.set(code, { status: x.status });
      return;
    }
    if (x.code !== code || !listCode(x.canonical_code))
      throw 'bad';
    if (x.status == 'hold') {
      if ('name' in x || 'brand' in x)
        throw 'bad';
      items.set(code, { status: 'hold', canonical: x.canonical_code });
      return;
    }
    if (x.status != 'pass' && x.status != 'review')
      throw 'bad';
    const f = { name: apiText(x.name, 120), name_es: apiText(x.name_es, 120), name_en: apiText(x.name_en, 120), brand: apiText(x.brand, 60) };
    if (!f.name && !f.name_es && !f.name_en)
      throw 'bad';
    items.set(code, { status: x.status, canonical: x.canonical_code, ...f, kcal: apiNum(x.kcal_x10) == null ? null : x.kcal_x10 / 10, ns: nutriLetter(x.nutriscore), basis: apiInt(x.basis) });
  });
  return { rev: catalogRev(j), items };
};
/* ── Los textos de fuera (Open Food Facts, lo guardado de él, lo copiado) antes de enseñarlos o anotarlos ──
   Lo que es claramente un dato de contacto o personal se quita (TEXT_CUT), sin inventar nada:
   · correos (también con [at], (arroba), «at … dot», espacios alrededor de la @ o la arroba ancha), direcciones web con http
     o www, perfiles de redes (instagram.com/…, wa.me/…) y un usuario tras «IG:», «Instagram:», «síguenos en @»…;
   · IBAN (con espacios, guiones o en minúsculas: solo si cuadra su control), DNI y NIE (con puntos, guiones o espacios: solo
     si cuadra su letra), un pasaporte tras esa palabra y una dirección postal completa (vía, número y código postal);
   · teléfonos: 9 cifras o más, juntas o con separadores, también con la letra O en lugar de algún cero («6OO 112 233») y los
     escritos con palabras (siete o más: «seis cero cero…»). No se toman por teléfono un código de producto válido de 8, 12, 13
     o 14 cifras seguidas que no empiece por 00, un número tras «lote», «ref.», «código» o «art.», ni una cantidad con su unidad
     (UFC, mg, UI…);
   · @usuarios, salvo una @marca al principio del texto, sin cifras ni guion bajo («@Ease»), que solo se señala.
   Lo dudoso (TEXT_DOUBT: un dominio suelto como «marca.com», algo que parece una dirección o esa @marca) se deja como está,
   porque puede ser el nombre comercial: solo se señala. Sin lookbehind (los Safari antiguos no lo entienden). Los mismos
   criterios se aplican al importar el catálogo. */
const DNI_LETTERS = 'TRWAGMYFPDXBNJZSQVHLCKE';
/** ¿Cuadra la letra de control de un DNI (o de un NIE, con su X, Y o Z cambiada por 0, 1 o 2)? @param {string} digits @param {string} letter */
const dniOk = (digits, letter) => DNI_LETTERS[Number(digits) % 23] === letter.toUpperCase();
/** ¿Cuadra el control de un IBAN (módulo 97)? Sin espacios ni guiones. @param {string} compact */
const ibanOk = compact => {
  const s = compact.toUpperCase();
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(s))
    return false;
  let m = 0;
  for (const ch of s.slice(4) + s.slice(0, 4))
    for (const d of /\d/.test(ch) ? ch : String(ch.charCodeAt(0) - 55))
      m = (m * 10 + +d) % 97;
  return m === 1;
};
/** El IBAN válido más largo con el que empieza `m` (con sus espacios o guiones), o ''. @param {string} m */
const ibanPrefix = m => {
  /** @type {[string, number][]} */
  const an = [];
  [...m].forEach((c, i) => {
    if (/[A-Za-z0-9]/.test(c))
      an.push([c, i]);
  });
  for (let n = an.length; n >= 15; n--)
    if (ibanOk(an.slice(0, n).map(x => x[0]).join('')))
      return m.slice(0, an[n - 1][1] + 1);
  return '';
};
/** ¿Es un código de producto (GTIN) válido de 8, 12, 13 o 14 cifras seguidas que no empieza por 00? @param {string} m */
const gtinLike = m => {
  if (!/^\d+$/.test(m) || ![8, 12, 13, 14].includes(m.length) || m.startsWith('00'))
    return false;
  let sum = 0;
  for (let i = 0; i < m.length - 1; i++)
    sum += +m[i] * ((m.length - 1 - i) % 2 ? 3 : 1);
  return (10 - sum % 10) % 10 == +m[m.length - 1];
};
const TLD = '(?:com|es|net|org|eu|info|biz|it|fr|de|pt|nl|be|ch|at|dk|gr|pl|co|uk|io|cat|gal|eus|shop|store|online)';
const AT = '(?:\\(\\s*(?:at|arroba)\\s*\\)|\\[\\s*(?:at|arroba)\\s*\\]|\\{\\s*(?:at|arroba)\\s*\\}|\\s(?:at|arroba)\\s|\\s@\\s?|@\\s|＠)';
const DOT = '(?:\\s*\\.\\s*|\\s*\\(\\s*(?:dot|punto)\\s*\\)\\s*|\\s*\\[\\s*(?:dot|punto)\\s*\\]\\s*|\\s(?:dot|punto)\\s)';
const STREET = '(?:c\\/|calle|carrer|r[úu]a|avda\\.?|avenida|av\\.|plaza|pza\\.?|pla[çc]a|paseo|passeig|ctra\\.?|carretera|camino|ronda|traves[íi]a|pol[íi]gono|pol\\.|via|viale|rue|strasse|straße|str\\.|street|road)';
const NUM_WORD = '(?:cero|uno|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|zero|one|two|three|four|five|six|seven|eight|nine)';
/** Lo que va justo antes de un número que no es un teléfono: «lote», «ref.», «código», «art.» (y una o dos letras pegadas al
    número, como la L de «L2024/123456»). */
const LOT_BEFORE = /(?:^|[^\p{L}])(?:lote?s?|lot|batch|ref(?:erencia)?|c[óo]d(?:igo)?|art(?:[íi]culo)?)\.?\s*(?:n[º°o]\.?\s*)?[:#]?\s*\p{L}{0,2}$/iu;
/** Lo que va justo después de una cantidad, que no es un teléfono (1.000.000.000 UFC, 2000 mg…). */
const UNIT_AFTER = /^\s*(?:ufc|cfu|millones|million|billion|bacterias|mg|µg|mcg|ui|iu|kcal|kj)(?!\p{L})/iu;
/** [qué se quita, cómo se encuentra]. Por este orden: la dirección completa antes que los teléfonos (lleva cifras), y los
    teléfonos con O y con palabras antes que los de siempre. @type {[string, RegExp][]} */
const TEXT_CUT = [
  ['email', /[\p{L}\p{N}._%+-]+@[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)*\.\p{L}{2,}/gu],
  ['email', new RegExp('[\\p{L}\\p{N}._%+-]+\\s*' + AT + '\\s*[\\p{L}\\p{N}-]+(?:' + DOT + '[\\p{L}\\p{N}-]+)*?' + DOT + TLD + '(?![\\p{L}\\p{N}])', 'giu')],
  ['web', /(?:https?:\/\/|www\.)[^\s,;()]+/giu],
  ['social', /(^|[^\p{L}\p{N}.])(?:(?:instagram|facebook|fb|tiktok|twitter|x|youtube|linkedin|pinterest|threads)\.com|t\.me|wa\.me)\/[^\s,;()]+/giu],
  ['social', /(^|[\s(,;:])(?:instagram|insta|ig|tiktok|twitter|facebook|fb|threads|s[íi]guenos(?:\s+en)?|follow(?:\s+us)?(?:\s+on)?)(?![\p{L}\p{N}])\s*(?::\s*@?|@)[\p{L}\p{N}_.]*[\p{L}\p{N}_]{2,}/giu],
  ['iban', /\b[A-Za-z]{2}\d{2}(?:[ -]?[A-Za-z0-9]{4}){3,7}(?:[ -]?[A-Za-z0-9]{1,3})?\b/g],
  ['dni', /\b(\d{2})\.?(\d{3})\.?(\d{3})[- ]?([A-Za-z])\b/g],
  ['nie', /\b([XYZxyz])[- ]?(\d{7})[- ]?([A-Za-z])\b/g],
  ['passport', /(^|[^\p{L}])(?:pasaporte|passport)\s*(?:n[º°o]\.?\s*)?[:#]?\s*[A-Za-z]{0,3}\d{6,9}[A-Za-z]?(?![\p{L}\p{N}])/giu],
  ['address', new RegExp('(^|[^\\p{L}])' + STREET + '[^\\d\\n]{1,40}\\d{1,4}(?:[^\\d\\n]{1,20}\\d{1,4}){0,2}[^\\d\\n]{0,40}\\b\\d{5}\\b(?:\\s+\\p{L}+(?:[ -]\\p{L}+)?)?', 'giu')],
  ['words', new RegExp('(^|[^\\p{L}])' + NUM_WORD + '(?:[\\s,.-]+' + NUM_WORD + '){6,}(?!\\p{L})', 'giu')],
  ['phoneO', /(^|[^\p{L}\p{N}])\+?\d[\dOo]*(?:[ .()/-]+[\dOo]+)*(?![\p{L}\p{N}])/gu],
  ['phone', /\+?\d[\d .()/-]{7,}\d/g],
  ['handle', /(^|[\s(,;:])@[\p{L}\p{N}_.]{2,}/gu],
];
/** Lo que se dice que se ha quitado, por regla. @type {Record<string, string>} */
const CUT_AS = { dni: 'id', nie: 'id', passport: 'id', words: 'phone', phoneO: 'phone' };
/** @type {[string, RegExp][]} */
const TEXT_DOUBT = [
  ['domain', new RegExp('(?:^|[^\\p{L}\\p{N}@.-])(?:[\\p{L}\\p{N}-]+\\.)*[\\p{L}\\p{N}-]{2,}\\.' + TLD + '(?![\\p{L}\\p{N}])', 'iu')],
  ['address', new RegExp('(?:^|[^\\p{L}])' + STREET + '\\s+\\S+', 'iu')],
  ['handle', /^@\p{L}[\p{L}.]*(?:\s|$)/u],
];
/** ¿Se queda `m` (lo encontrado por la regla `k` en `s`, desde `off`; `g`, sus grupos)? Lo que no es lo que parece. @param {string} k
    @param {string} m @param {any[]} g @param {number} off @param {string} s */
const keepMatch = (k, m, g, off, s) => {
  if (k == 'phone' || k == 'phoneO') {
    const body = k == 'phoneO' ? m.slice(g[0].length) : m;
    if (k == 'phoneO' && (!/[Oo]/.test(body) || (body.match(/[\dOo]/g) || []).length < 9 || (body.match(/\d/g) || []).length < 6))
      return true;
    if (k == 'phone' && (m.match(/\d/g) || []).length < 9)
      return true;
    return gtinLike(body) || UNIT_AFTER.test(s.slice(off + m.length)) || LOT_BEFORE.test(s.slice(Math.max(0, off + m.length - body.length - 24), off + m.length - body.length));
  }
  if (k == 'dni')
    return !dniOk(g[0] + g[1] + g[2], g[3]);
  if (k == 'nie')
    return !dniOk('XYZ'.indexOf(g[0].toUpperCase()) + g[1], g[2]);
  /* una @marca al principio del texto, sin cifras ni guion bajo: se señala (TEXT_DOUBT) y no se quita */
  if (k == 'handle')
    return off === 0 && g[0] === '' && !/[\d_]/.test(m.slice(1));
  return false;
};
/** Un texto de fuera, limpio: { t, cut, doubt }. `t`, sin lo que es claramente un dato de contacto o personal y sin los signos
    que se quedan sueltos, con `max` caracteres como mucho; `cut`, qué se ha quitado (email, web, social, iban, id, address,
    phone, handle); `doubt`, lo dudoso que se ha dejado (domain, address, handle). @param {any} v @param {number} max */
export const screenText = (v, max) => {
  let t = typeof v == 'string' ? v : '';
  /** @type {string[]} */
  const cut = [];
  for (const [k, re] of TEXT_CUT)
    t = t.replace(re, (/** @type {any[]} */ ...a) => {
      const m = /** @type {string} */ (a[0]);
      const off = /** @type {number} */ (a[a.length - 2]);
      const s = /** @type {string} */ (a[a.length - 1]);
      const g = a.slice(1, a.length - 2);
      if (keepMatch(k, m, g, off, s))
        return m;
      if (k == 'iban') {
        const p = ibanPrefix(m);
        if (!p)
          return m;
        cut.push('iban');
        return ' ' + m.slice(p.length);
      }
      cut.push(CUT_AS[k] || k);
      /* lo de antes que la regla necesita para saber dónde empieza (un espacio, un paréntesis…) se queda */
      return (['social', 'passport', 'address', 'words', 'phoneO', 'handle'].includes(k) ? g[0] || '' : '') + ' ';
    });
  /* las etiquetas que se quedan sin su dato («Tel.», «e-mail:», «DNI»…) */
  if (cut.length)
    t = t.replace(/(^|[\s(,;:])(?:tel(?:[ée]fono)?|tlf|tfno|m[óo]vil|phone|fax|e-?mail|correo|web|whatsapp|instagram|facebook|dni|nie|iban|pasaporte|passport)\b\.?:?/giu, '$1 ');
  t = t.replace(/\(\s*\)|\[\s*\]/g, ' ').replace(/\s+/g, ' ').replace(/^[\s,;:|·/\-–—)\]]+|[\s,;:|·/\-–—(\[]+$/g, '').trim().slice(0, max).trim();
  return { t, cut, doubt: TEXT_DOUBT.filter(([, re]) => re.test(t)).map(([k]) => k) };
};
/** Un nombre que se puede usar: con dos letras al menos (no solo cifras y signos). @param {string} t */
export const usableName = t => (String(t).match(/\p{L}/gu) || []).length >= 2;
/** El nombre de la ficha en el idioma de la app (el principal si no lo tiene en ese). @param {any} f @param {string} lang */
export const foodName = (f, lang) => (lang == 'en' ? f.name_en || f.name || f.name_es : f.name_es || f.name || f.name_en) || '';
/** El nombre con el que se anota: como los de Open Food Facts de siempre (nutrition/add), con la marca entre paréntesis.
    @param {any} f @param {string} lang */
export const foodLabel = (f, lang) => {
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
/** Hacia dónde apuntan los indicios de la fuente sobre la referencia de este código (basis_hint 11, 21 y 31: 100 g; 12, 22 y
    32: 100 ml), solo si su grupo no tiene conflictos (basis_group_flag 0); si se contradicen, no hay indicios o hay conflicto,
    ''. Solo se enseña: nunca elige la unidad. @param {any} f */
export const hintUnit = f => f.flag ? '' : [11, 21, 31].includes(f.hint) ? 'g' : [12, 22, 32].includes(f.hint) ? 'ml' : '';
/** ¿Vale lo que confirmó el usuario de este código para esta ficha? Su unidad, que comprobó la etiqueta, esta versión de los
    datos y la misma huella (foodPrint). @param {any} f @param {any} conf */
const confValid = (f, conf) => !!(f && conf && conf.rv == DATA_REV && conf.fp && conf.fp == f.fp && conf.ok === 1 && (conf.u == 'g' || conf.u == 'ml'));
/** La unidad con la que se calcula: la del servidor si la ha confirmado; si no, la que confirmó el usuario para este código
    físico (si aún vale: confValid); si no, '' (no se puede calcular).
    @param {any} f
    @param {any} conf  lo guardado de ese código: { u, ok, rv, fp, at } (confirmation) */
const unitFor = (f, conf) => {
  if (f && (f.basis == 1 || f.basis == 2))
    return BASIS_UNIT[f.basis];
  return confValid(f, conf) ? conf.u : '';
};
/** Lo que se recupera al abrir la ficha de lo que confirmó el usuario de ese código: u (la unidad, o ''), checked (si la
    comprobación de la etiqueta ya está hecha: solo en pass sin conflicto; review y un conflicto la piden cada vez) y stale (había
    una confirmación, pero de otros datos: cambiaron sus valores o su calidad, y hay que revisarla). @param {any} f @param {any} conf */
export const confirmedFor = (f, conf) => {
  const ok = confValid(f, conf);
  const u = unitFor(f, conf);
  return { u, checked: ok && u == conf.u && f.status == 'pass' && !f.flag, stale: !ok && !!(conf && conf.fp) };
};
/** ¿Hay que comprobar los valores con la etiqueta antes de anotarlo? Con la referencia sin confirmar por el servidor (todo el
    catálogo hoy), en review y en un grupo con conflicto, sí. @param {any} f */
export const checkNeeded = f => f.basis == 0 || f.status == 'review' || f.flag > 0;
/** Por qué no se puede anotar aún (o '' si se puede): 'hold' nunca; 'unit' sin referencia confirmada; 'mismatch' si la elegida no
    es la del servidor (g y ml no se convierten); 'check' si hay que comprobar la etiqueta y no se ha hecho.
    @param {any} f  la ficha (parseGet().food o parseLookup().food), o { status: 'hold' }
    @param {string} u  la unidad elegida ('g', 'ml' o '')
    @param {boolean} checked  si el usuario ha comprobado que los valores son los de su etiqueta */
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
/** Los valores de una etiqueta, en su orden: [clave, nombre, unidad, lo más que puede ser por 100]. */
export const LABEL_FIELDS = /** @type {[string, string, string, number][]} */ ([['kcal', 'Energía', 'kcal', 900], ['fat', 'Grasas', 'g', 100], ['sat', 'de las cuales saturadas', 'g', 100], ['carbs', 'Hidratos de carbono', 'g', 100], ['sugar', 'de los cuales azúcares', 'g', 100], ['fiber', 'Fibra', 'g', 100], ['protein', 'Proteínas', 'g', 100], ['salt', 'Sal', 'g', 100]]);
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
  return out;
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
/** Lo que no cuadra en los valores de una etiqueta (`v`: por clave; null, sin dato), o null: [clave, por qué]. 'range': no es un número entre 0 y su tope;
    'part': es más que aquello de lo que forma parte (las saturadas, de las grasas; los azúcares, de los hidratos); 'sum': las grasas, los hidratos y las
    proteínas pasan de 100 g. Solo se mira lo que tiene que ver con los que se han cambiado (`touched`): lo demás es lo de la Librería.
    @param {Record<string, number | null>} v @param {string[]} touched @returns {[string, string] | null} */
export const labelProblem = (v, touched) => {
  const has = (/** @type {string[]} */ ...keys) => keys.some(k => touched.includes(k));
  for (const [key, , , max] of LABEL_FIELDS) {
    const x = v[key];
    if (has(key) && x != null && !(x >= 0 && x <= max))
      return [key, 'range'];
  }
  for (const [part, all] of [['sat', 'fat'], ['sugar', 'carbs']]) {
    const x = v[part];
    const whole = v[all];
    if (has(part, all) && x != null && whole != null && x > whole)
      return [has(part) ? part : all, 'part'];
  }
  const sum = ['fat', 'carbs', 'protein'];
  return has(...sum) && sum.reduce((t, k) => t + (v[k] || 0), 0) > 100.5 ? [/** @type {string} */ (sum.find(k => has(k))), 'sum'] : null;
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
    midió en ml; si no, g), src ('off', Open Food Facts por la Librería), c (código de la ficha), sc (el leído, si era otro), q
    (calidad al anotarlo), fx (las claves de los valores que ha corregido el usuario, si alguno: applyFix), ns (Nutri-Score), mi (azúcares,
    saturadas, vitaminas y minerales que tenga, por 100), rv (versión de los datos), fp (la huella de la ficha: foodPrint) y at (cuándo).
    @param {any} f  la ficha (parseGet().food o parseLookup().food)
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
  if (f.fixed && f.fixed.length)
    it.fx = f.fixed;
  if (f.ns)
    it.ns = f.ns;
  if (Object.keys(mi).length)
    it.mi = mi;
  it.rv = DATA_REV;
  it.fp = f.fp;
  it.at = at;
  return it;
};
/** Lo que se guarda al anotar un código: la unidad que dijo el usuario, si comprobó que los valores son los de su etiqueta, la
    versión de los datos, la huella de la ficha (foodPrint) y cuándo. @param {string} u @param {boolean} ok @param {string} fp @param {number} at */
export const confirmation = (u, ok, fp, at) => ({ u, ok: ok ? 1 : 0, rv: DATA_REV, fp, at });
