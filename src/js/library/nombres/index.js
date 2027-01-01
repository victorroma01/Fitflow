/* ═══ library/nombres ═══
   Versión de pruebas (pedido el 16-12-2026, con las animaciones de los lotes 01 a 10, y el 30-12-2026, con las de los lotes 11
   a 20): los ejercicios de la librería con el nombre de su lote (y cinco, desde el 31-12-2026, con el que pidió el propietario), los que
   la librería no tenía y los que se cuentan como se ven (library/nombres/datos: LOT_NAMES, LOT_EXERCISES y LOT_HOWTO). Lo cuenta su
   README.md.
   - En español, la app enseña cada ejercicio de LOT_NAMES con el nombre de su lote allí donde enseña su nombre. Lo que lo pinta
     es lo mismo que en inglés lo traduce: core/i18n (tr) le pregunta aquí cómo se enseña (exShown), y core/html se lo pide
     para cada valor de una plantilla que va donde se lee texto, igual que raw() y say`…` (los parches de pruebas/parches/08-nombres.json).
     Lo que va en un value o un data-… no cambia, y lo guardado tampoco: el ejercicio se sigue llamando como siempre.
   - Un nombre que se enseña y que es, a la vez, el de siempre de otro ejercicio («Cruce de poleas»: el que se enseña del
     nuevo y el de siempre del de las poleas altas) lleva un espacio duro antes de su última palabra: se ve igual y, si alguien
     lo vuelve a pasar por tr, ya no se cambia por el otro.
   - Se encuentran al buscarlos también por el nombre de su lote (EX_ALIASES, data/aliases), y los «pull over», escritos junto o
     separado (LOT_ALIASES).
   - Los ejercicios nuevos, en la librería al cargar, como los del Híbrido ondulante (programs/ondulante/libreria): en EXERCISES,
     EX_ALIASES y FIG_POSES, y su consejo y cómo se hace con lotExInfo (library/howto, un parche detrás del de moreExInfo).
     Los encuadres de su figura van en el parche de data/figboxes (tools/pruebas_figuras.js). El que vuelve con un nombre que se
     había quitado por ser el mismo que otro (EX_RETIRED) deja de ser otro nombre de ese al buscarlo; lo que se guardó con él
     vuelve a ser suyo (library/model: exByName y liveName miran antes si está en la librería).
   - Los de LOT_HOWTO, con el consejo y cómo se hace de la variante que enseña su animación, también con lotExInfo.
   Define: namesHooks, lotNames
*/
import { EXERCISES } from '../../data/library.js';
import { EX_ALIASES, EX_RETIRED } from '../../data/aliases.js';
import { FIG_POSES } from '../../data/figposes.js';
import { tr } from '../../core/i18n.js';
import '../../i18n/en-nombres.js';
import { LOT_ALIASES, LOT_EXERCISES, LOT_HOWTO, LOT_NAMES } from './datos.js';
const namesHooks = globalThis.ffPruebas || (globalThis.ffPruebas = {});
LOT_EXERCISES.forEach(x => {
  if (EXERCISES.some(e => e.n == x.n))
    return;
  EXERCISES.push({ n: x.n, c: x.c, g: x.g, t: x.t, p: x.p.split(','), s: x.s.split(','), q: x.q, k: x.k });
  EX_ALIASES[x.n] = x.alias;
  FIG_POSES[x.n] = x.fig;
  const same = EX_RETIRED.get(x.n);
  if (same && EX_ALIASES[same])
    EX_ALIASES[same] = EX_ALIASES[same].replace(x.n, '').trim();
});
/* nombre de siempre → como se enseña (con el espacio duro si ese nombre es también el de siempre de otro) */
const lotNames = new Map(Object.entries(LOT_NAMES).map(([n, s]) => [n, Object.prototype.hasOwnProperty.call(LOT_NAMES, s) ? s.replace(/ (?=\S+$)/, '\u00a0') : s]));
/* y al buscarlos, también por ese nombre y por los de LOT_ALIASES */
[...Object.entries(LOT_NAMES), ...Object.entries(LOT_ALIASES)].forEach(([n, s]) => {
  const a = EX_ALIASES[n] || '';
  if (!a.includes(s))
    EX_ALIASES[n] = a ? a + ' ' + s : s;
});
/** Cómo se enseña en español el texto `s`: con el nombre de su lote si es un ejercicio de LOT_NAMES; si no, tal cual.
    @param {string} s */
namesHooks.exShown = s => lotNames.has(s) ? lotNames.get(s) : s;
/* el consejo y cómo se hace de los nuevos y de los que enseñan otra variante, en el idioma de la app: [nombre, consejo, cómo se hace]
   (en inglés, los del diccionario: i18n/en-nombres) */
namesHooks.lotExInfo = () => LOT_EXERCISES.map(x => [x.n, x.es]).concat(Object.entries(LOT_HOWTO)).map(([n, es]) => [n, tr(es[0]), tr(es[1])]);
