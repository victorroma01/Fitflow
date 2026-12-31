/* StrataFit · los fallos de la app que han dejado los móviles (appErrors), listos para contarlos. Funciones sueltas, sin red: las usan
   tools/admin/errores.mjs y tests/errores.test.mjs. Lo cuenta src/js/system/errores/README.md.
   - Lo que llega lo escribe un móvil, y podría ser cualquier cosa: solo se deja pasar lo que tiene la forma de un fallo, con sus topes.
   - Los iguales de todos los móviles van juntos, con cuántas veces y en cuántos avisos. De qué cuenta es cada uno no se dice en ningún sitio. */
import { createHash } from 'node:crypto';

/* como mucho, los fallos distintos de un aviso (los que manda la app), de una pasada y lo que cabe en una llamada a GitHub (admite 64 KB) */
const PER_REPORT = 10;
const PER_RUN = 60;
const PER_CALL = 40000;
/* lo de hace más de esto no se cuenta (un móvil con el reloj mal, o uno que llevaba meses sin abrirse) */
const OLD = 60 * 864e5;
/* lo que hace iguales a dos fallos, como en la app (system/errores/limpiar): el sitio y el mensaje, sin los números. En siete cifras, su seña */
const signOf = (w, m) => createHash('sha256').update((w + '|' + m).toLowerCase().replace(/\d+/g, '#')).digest('hex').slice(0, 7);
const isText = (x, max) => typeof x == 'string' && x.length <= max;
const isInt = (x, min, max) => Number.isInteger(x) && x >= min && x <= max;
/* sin saltos de línea ni caracteres que no se ven */
const line = x => x.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069\ufeff]/g, ' ').replace(/\s+/g, ' ').trim();

/** Los fallos de un aviso, los que tienen su forma. @param {any} d @param {number} now */
export const failsOf = (d, now) => {
  if (!d || !isText(d.v, 12) || !isText(d.b, 24) || !isText(d.d, 80) || !isText(d.e, 8000))
    return [];
  let list;
  try {
    list = JSON.parse(d.e);
  }
  catch (e) {
    return [];
  }
  return (Array.isArray(list) ? list : []).slice(0, PER_REPORT).filter(x => x && isText(x.w, 200) && isText(x.m, 500) && x.m && isText(x.s, 2000) && isText(x.v, 12)
    && isInt(x.n, 1, 1000) && isInt(x.a, 1, now + 864e5) && isInt(x.z, x.a, now + 864e5) && x.z > now - OLD)
    .map(x => ({ w: line(x.w), m: line(x.m), s: line(x.s), v: line(x.v), n: x.n, a: x.a, z: x.z }));
};

const add = (list, x) => list.includes(x) || list.push(x);
/** Los de todos los avisos `docs`, juntos: uno por cada distinto, primero los que más avisos tienen. Cada uno: su seña (i), dónde (w), qué (m), por dónde
    iba (s), cuántas veces (n), en cuántos avisos (u), en qué versiones (v) y compilaciones (b), en qué móviles (d: { tipo: avisos }) y la primera y la
    última vez (a, z). @param {any[]} docs @param {number} now */
export const groupFails = (docs, now) => {
  const by = new Map();
  for (const d of docs) {
    const seen = new Set();
    for (const x of failsOf(d, now)) {
      const i = signOf(x.w, x.m);
      const g = by.get(i) || { i, w: x.w, m: x.m, s: x.s, n: 0, u: 0, v: [], b: [], d: {}, a: x.a, z: x.z };
      by.set(i, g);
      g.n += x.n;
      add(g.v, x.v);
      if (x.z >= g.z && x.s)
        g.s = x.s;
      g.a = Math.min(g.a, x.a);
      g.z = Math.max(g.z, x.z);
      if (seen.has(i))
        continue;
      seen.add(i);
      g.u++;
      add(g.b, line(d.b));
      const kind = line(d.d) || 'sin dato';
      g.d[kind] = (g.d[kind] || 0) + 1;
    }
  }
  return [...by.values()].sort((a, b) => b.u - a.u || b.n - a.n || b.z - a.z);
};

/** En cuántas llamadas se mandan: [[fallo…]…], cada una de un tamaño que GitHub admite. Los que no caben en una pasada se quedan fuera: si siguen
    pasando, vuelven mañana. @param {any[]} list */
export const splitFails = list => {
  const out = [];
  let size = 0;
  for (const x of list.slice(0, PER_RUN)) {
    const n = JSON.stringify(x).length;
    if (!out.length || size + n > PER_CALL) {
      out.push([]);
      size = 0;
    }
    out[out.length - 1].push(x);
    size += n;
  }
  return out;
};
