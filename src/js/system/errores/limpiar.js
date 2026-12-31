/* ═══ system/errores/limpiar ═══
   Versión de pruebas (pedido el 31-12-2026): lo que se envía de un fallo, sin nada de la persona. Funciones sueltas, sin importar nada
   (tests/errores.test.mjs las prueba sin navegador). Lo cuenta README.md.
   - De lo que guarda core/errors (cuándo, dónde, qué, por dónde iba el código y en qué versión) queda lo que dice qué ha fallado. Se quitan
     las direcciones (solo queda el archivo), los correos, los identificadores largos, los números largos, lo entrecomillado que no
     sea un trozo de código y lo que la app sabe que es de la persona (su usuario, su nombre, los nombres que ha puesto a sus cosas).
   - Lo que no es un fallo de la app no se envía: quedarse sin conexión, lo que la app ya espera y explica (la sesión no vale, la conversación ya no
     existe), lo que hace una extensión del navegador o un aviso suyo sin más.
   - Los fallos iguales van juntos, con cuántas veces ha pasado: iguales son los del mismo sitio y con el mismo mensaje (sin los números). GitHub hace lo
     mismo con los de todos los móviles (tools/admin/fallos.mjs).
   Define: NOT_OURS, EXPECTED, CODE_BIT, clip, escaped, fileOf, plainText, plainStack, isOurs, MAX_FAILS, MAX_CHARS, packErrors
*/
/* lo que no es un fallo de la app: la red, una extensión del navegador y dos avisos del navegador que no dicen nada */
const NOT_OURS = /failed to fetch|load failed|networkerror|network request|network connection|internet connection|conexi[oó]n a internet|timed? ?out|aborterror|the operation was aborted|-extension:\/\/|^script error\.?$|resizeobserver loop/i;
/* los códigos de la app (cloud/net, netError) de lo que ya espera y explica en la pantalla: sin conexión, la conversación o la cuenta ya no existe, la
   sesión no vale y falta el consentimiento */
const EXPECTED = /^(NETWORK|GONE|SESSION|NO_SESSION|CONSENT)\b/;
/* un trozo de código, como lo escriben los navegadores en sus mensajes: n, S.profile.name, e.stopPropagation(), a[0] */
const CODE_BIT = /^[A-Za-z_$][\w$.[\]()]{0,60}$/;
const clip = (s, n) => s.length > n ? s.slice(0, n - 1) + '…' : s;
const escaped = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/* de una dirección, su archivo, con la línea y la columna: https://…/js/a.js?x=1:20:5 → a.js:20:5 */
const fileOf = u => {
  const at = (u.match(/(:\d+){1,2}$/) || [''])[0];
  const path = u.slice(0, u.length - at.length).split(/[?#]/)[0];
  return (path.replace(/^[a-z-]+:\/\/[^/]*/i, '').split('/').pop() || 'index') + at;
};
/** El texto `text` sin nada de la persona. `names`: lo que la app sabe que es suyo (su usuario, su nombre…).
    @param {any} text
    @param {string[]} [names] */
const plainText = (text, names) => {
  let s = String(text == null ? '' : text);
  for (const n of names || [])
    if (n && n.trim().length > 2)
      s = s.replace(new RegExp(escaped(n.trim()), 'gi'), '[…]');
  /* al leer JSON, los navegadores enseñan un trozo de lo que leían: ahí no se deja nada entrecomillado */
  const data = /json/i.test(s);
  const quoted = (_, x) => !data && CODE_BIT.test(x) ? '\'' + x + '\'' : '\'…\'';
  return s.replace(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, '[correo]')
    .replace(/\b[a-z][a-z-]*:\/\/[^\s)'"»]+/gi, fileOf)
    .replace(/"([^"]*)"/g, quoted).replace(/“([^”]*)”/g, quoted).replace(/«([^»]*)»/g, quoted).replace(/`([^`]*)`/g, quoted).replace(/'([^']*)'/g, quoted)
    .replace(/[A-Za-z0-9_-]{20,}/g, x => /\d/.test(x) || /[a-z][A-Z]/.test(x) && x.length > 26 ? '[id]' : x)
    /* (la línea y la columna de un archivo, detrás de dos puntos, se quedan) */
    .replace(/(^|[^:\d])\d{5,}/g, '$1#')
    .replace(/\s+/g, ' ').trim();
};
/** Por dónde iba el código: cada paso, con su función y su archivo. El primero, en Chrome, repite el mensaje: se quita.
    @param {any} stack
    @param {string[]} [names] */
const plainStack = (stack, names) => String(stack || '').split(' | ').map(x => x.trim()).filter(x => /:\d+/.test(x) && !/^[A-Za-z]*(Error|Exception)\b/.test(x)).map(x => plainText(x, names).replace(/^at /, '')).join(' < ');
/** ¿Es un fallo de la app? @param {{ w: string, m: string, s: string }} e */
const isOurs = e => !NOT_OURS.test(e.m) && !EXPECTED.test(e.m) && !/-extension:\/\//i.test(e.s || '');
/** Como mucho, estos fallos distintos y estos caracteres en un envío (las reglas de Firestore admiten 8.000: appErrors). */
const MAX_FAILS = 10;
const MAX_CHARS = 7000;
/** Lo que se envía de la lista `log` (core/errors: [{ t, w, m, s, v }]): un fallo por cada distinto, los más repetidos primero: dónde (w),
    qué (m), por dónde iba (s), en qué versión (v), cuántas veces (n) y la primera y la última (a, z).
    @param {any[]} log
    @param {string[]} [names]
    @param {number} [since] solo los posteriores a este momento */
export const packErrors = (log, names, since) => {
  const by = new Map();
  for (const e of log) {
    if (!e || !(e.t > (since || 0)) || !isOurs({ w: String(e.w || ''), m: String(e.m || ''), s: String(e.s || '') }))
      continue;
    const w = clip(plainText(e.w, names), 60);
    const m = clip(plainText(e.m, names), 200);
    const same = (w + '|' + m).toLowerCase().replace(/\d+/g, '#');
    const had = by.get(same);
    if (had) {
      had.n++;
      had.z = Math.max(had.z, e.t);
      had.a = Math.min(had.a, e.t);
    }
    else
      by.set(same, { w, m, s: clip(plainStack(e.s, names), 400), v: String(e.v || '').slice(0, 12), n: 1, a: e.t, z: e.t });
  }
  const out = [...by.values()].sort((x, y) => y.n - x.n || y.z - x.z).slice(0, MAX_FAILS);
  while (out.length > 1 && JSON.stringify(out).length > MAX_CHARS)
    out.pop();
  return out;
};
