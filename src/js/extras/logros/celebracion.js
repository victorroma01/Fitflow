/* ═══ extras/logros/celebracion ═══
   Versión de pruebas (pedido el 24-12-2026): al ganar una medalla, se abre en grande y se celebra (fiesta.js, que se descarga entonces).
   Aquí se decide cuáles y cuándo:
   - Con las de hoy, al acabar el entreno (o al registrar cardio, un WOD, una medida…). Las exclusivas, todas; de las permanentes que se ganen a
     la vez, solo la más difícil. Van una detrás de otra, y lo demás avisa después, al cerrar la última. Las de otros días, que llegan juntas la primera
     vez que se abre la app con esto, avisan como siempre.
   - También se puede repetir, desde la ventana de una que ya se tiene (index.js, A.medalParty).
   - Si la celebración no se puede descargar (sin conexión y sin tenerla guardada), la medalla avisa como siempre.
   Define: LEVELS, showParty, setParty, openParty, partyQueue, partyLater, partyOn, plainNotice, runParties, celebrateToday
*/
import { say } from '../../core/i18n.js';
import { lazyLoad } from '../../core/lazy.js';
import { S } from '../../core/state.js';
import { logError } from '../../core/errors.js';
import { toast } from '../../core/toast.js';
import { dayKey } from '../../core/util.js';
import { ACHIEVEMENTS } from '../achievements.js';
import { specialOf } from './exclusivos.js';
import { badgeKind } from './medallas.js';
/* de la más fácil a la más difícil */
const LEVELS = ['Bronce', 'Plata', 'Oro', 'Platino', 'Leyenda'];
/** lo que la abre en grande: fiesta.js lo deja aquí al cargarse @type {((id: string, alone?: boolean) => Promise<void>) | null} */
let showParty = null;
/** fiesta.js se apunta aquí. @param {(id: string, alone?: boolean) => Promise<void>} f */
export const setParty = f => {
  showParty = f;
};
/** Abre la medalla `id` («nav26») y la celebra; acaba cuando se cierra. `alone`: sola, sin que nadie la pida. @param {string} id @param {boolean} [alone] */
export const openParty = (id, alone) => lazyLoad('medal-party', () => import('./fiesta.js')).then(() => showParty(id, alone));
/** @type {string[]} */
const partyQueue = [];
/** @type {(() => void)[]} */
const partyLater = [];
let partyOn = false;
/* el aviso de siempre (extras/achievements), para una que no se ha podido celebrar */
const plainNotice = (/** @type {string} */ id) => {
  const s = specialOf(id, S.achievements[id]);
  const x = ACHIEVEMENTS.find(a => a[0] == id);
  toast(say `Logro: ${s ? s.name : x ? String(x[1]) : ''}`);
};
const runParties = async () => {
  partyOn = true;
  /* que antes se vea el resumen del entreno */
  await new Promise(done => setTimeout(done, 600));
  while (partyQueue.length) {
    const id = partyQueue.shift();
    await openParty(id, true).catch(e => {
      logError('celebración', e);
      plainNotice(id);
    });
  }
  partyOn = false;
  partyLater.splice(0).forEach(f => f());
};
/** Lo que se acaba de ganar (`list`, de checkAchievements: [clave, nombre]): saca de ahí lo que se celebra (las exclusivas de hoy y, de las permanentes,
    la más difícil) y devuelve cómo dar el aviso de lo demás: como siempre o, si hay celebración, cuando se cierre.
    @param {any[][]} list @returns {(f: () => void, ms: number) => void} */
export const celebrateToday = list => {
  const today = dayKey(new Date());
  const level = (/** @type {any[]} */ x) => LEVELS.indexOf(badgeKind(x[0])[1]);
  const top = list.reduce((a, b) => level(b) > (a ? level(a) : -1) ? b : a, null);
  const party = list.filter(x => specialOf(String(x[0]), '') && S.achievements[x[0]] == today);
  if (top)
    party.push(top);
  party.forEach(x => {
    list.splice(list.indexOf(x), 1);
    partyQueue.push(String(x[0]));
  });
  if (partyQueue.length && !partyOn)
    runParties();
  return partyOn ? f => partyLater.push(() => setTimeout(f, 300)) : (f, ms) => setTimeout(f, ms);
};
