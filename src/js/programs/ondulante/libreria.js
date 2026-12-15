/* ═══ programs/ondulante/libreria ═══
   Versión de pruebas (pedido el 15-12-2026): los ejercicios nuevos del Híbrido ondulante (programs/ondulante/ejercicios.js),
   en la librería al cargar, antes de que arranque la app: en EXERCISES (data/library), con sus otros nombres (EX_ALIASES,
   data/aliases), su figura (FIG_POSES, data/figposes) y su consejo y cómo se hacen (library/howto: el catálogo de
   data/exinfo o i18n/en-exinfo, que se carga al usarlo; un parche de setExInfo le añade estos con moreExInfo, traducidos con
   el diccionario). Los encuadres
   de sus figuras van en otro parche, el de data/figboxes.js (tools/pruebas_figuras.js); las variantes del motor que las
   dibujan, en los parches de extras/motor3d.js.
   Define: libraryHooks
*/
import { EXERCISES } from '../../data/library.js';
import { EX_ALIASES } from '../../data/aliases.js';
import { FIG_POSES } from '../../data/figposes.js';
import { tr } from '../../core/i18n.js';
import { NEW_EXERCISES } from './ejercicios.js';
const libraryHooks = globalThis.ffPruebas || (globalThis.ffPruebas = {});
NEW_EXERCISES.forEach(x => {
  if (EXERCISES.some(e => e.n == x.n))
    return;
  EXERCISES.push({ n: x.n, c: x.c, g: x.g, t: x.t, p: x.p.split(','), s: x.s.split(','), q: x.q, k: x.k });
  EX_ALIASES[x.n] = x.alias;
  FIG_POSES[x.n] = x.fig;
});
/* el consejo y cómo se hace cada uno, en el idioma de la app: [nombre, consejo, cómo se hace] (en inglés, los del diccionario:
   i18n/en-hibrido-ondulante) */
libraryHooks.moreExInfo = () => NEW_EXERCISES.map(x => [x.n, tr(x.es[0]), tr(x.es[1])]);
