/* ═══ extras/logros/celebracion ═══
   Versión de pruebas (pedido el 24-12-2026): al ganar una medalla, se abre en grande y se celebra.
   - Cuándo: con las de hoy, al acabar el entreno (o al registrar cardio, un WOD, una medida…). Las exclusivas, todas; de las permanentes que se ganen a
     la vez, solo la más difícil. Van una detrás de otra, y lo demás avisa después, al cerrar la última. Las de otros días, que llegan juntas la primera
     vez que se abre la app con esto, avisan como siempre.
   - Qué se ve: la medalla sube girando y llega de frente; en ese momento salta lo que le toca (confeti.js), se encienden la luz y los rayos de detrás, y
     salen su nombre y la fecha. Después se mece un poco y se queda quieta. Se puede girar con el dedo: por detrás lleva grabados el logo, el nombre y la
     fecha. La pinta escena.js; aquí se decide cuáles, cuándo y con qué textos.
   - Es una ventana de aviso más (core/ui, dialog): el foco, «atrás» y los lectores de pantalla van como en las otras.
   - Con «Reducir animaciones», o en un navegador sin WebGL 2, la medalla en grande, quieta y sin nada que salte.
   - También se puede repetir, desde la ventana de una que ya se tiene (index.js, A.medalParty).
   Define: RIMS, LEVELS, SOFT, calm, partyWait, partyClosed, partyFree, partyOf, PARTY_STAGE, partyScene, playParty, fadeParty, openParty, partyQueue, partyLater, partyOn, runParties, celebrateToday
*/
import { html, raw } from '../../core/html.js';
import { say } from '../../core/i18n.js';
import { S, W } from '../../core/state.js';
import { applyStyles } from '../../core/dynstyle.js';
import { logError } from '../../core/errors.js';
import { dialog } from '../../core/ui.js';
import { $, dayKey, fmtDateShort } from '../../core/util.js';
import { ACHIEVEMENTS } from '../achievements.js';
import { dayGlow, partyBits } from './confeti.js';
import { stageParty } from './escena.js';
import { specialOf } from './exclusivos.js';
import { badgeKind, badgeMetal, medalArt, medalCrest, medalFace } from './medallas.js';
/** El borde de cada metal (medallas.js), de la luz a la sombra: el color del canto y de la otra cara. @type {Record<string, string[]>} */
const RIMS = { gold: ['#fff0c4', '#cba45c', '#6b4b1d'], silver: ['#ffffff', '#b4b7bd', '#55585f'], bronze: ['#ffdcc0', '#bd7e58', '#5f3520'], rose: ['#ffe6da', '#d19c86', '#7a4a3c'], steel: ['#c9ccd1', '#6a6d72', '#26282b'] };
/* de la más fácil a la más difícil */
const LEVELS = ['Bronce', 'Plata', 'Oro', 'Platino', 'Leyenda'];
/* arranca deprisa y frena despacio */
const SOFT = 'cubic-bezier(.16,.84,.3,1)';
const calm = () => document.documentElement.classList.contains('reduce-motion') || matchMedia('(prefers-reduced-motion: reduce)').matches;
const partyWait = (/** @type {number} */ ms) => new Promise(done => setTimeout(done, ms));
/** Cuando `e` ya no esté en la ventana de avisos: la ha cerrado su botón, «atrás» o quien sea. @param {Element} e */
const partyClosed = e => new Promise(done => {
  const watch = new MutationObserver(() => {
    if (e.isConnected)
      return;
    watch.disconnect();
    done(0);
  });
  watch.observe($('#dg'), { childList: true });
});
/* espera a que no haya otra ventana, el aviso de versión ni el recorrido encima, y a que la app esté a la vista; y si nadie la ha pedido (`alone`), a que
   no haya un entreno en marcha */
const partyFree = async (/** @type {boolean} */ alone) => {
  while (alone && W || $('#dg').firstElementChild || $('#upd') || $('#tour') || document.visibilityState != 'visible')
    await partyWait(300);
};
/** Lo que se celebra de un logro conseguido: su nombre, su línea de arriba, la de la fecha, la fecha que lleva grabada y lo que salta (confeti.js).
    @param {string} id */
const partyOf = id => {
  const won = (S.achievements || {})[id];
  const special = specialOf(id, won);
  const date = (/** @type {string} */ day) => fmtDateShort(day, { day: 'numeric', month: 'long' });
  const stamp = (/** @type {string} */ day) => fmtDateShort(day, { day: 'numeric', month: 'short', year: 'numeric' });
  const today = dayKey(new Date());
  if (special)
    return { name: special.name, kind: 'Medalla exclusiva', when: special.day == today ? say `Conseguida hoy, ${date(special.day)}` : say `Conseguida el ${date(special.day)}`, stamp: stamp(special.day), show: id.slice(0, 3) };
  const x = ACHIEVEMENTS.find(a => a[0] == id);
  if (!x || !won)
    return null;
  const [kind, level] = badgeKind(id);
  /* (los que ya se tenían cuando llegaron los logros a la app se guardan con un guion, sin día) */
  const day = /^\d{4}-\d\d-\d\d$/.test(won) ? won : '';
  return { name: String(raw(x[1])), kind: html`${raw(kind)} · ${raw(level)}`, when: !day ? 'Conseguido' : day == today ? say `Conseguido hoy, ${date(day)}` : say `Conseguido el ${date(day)}`, stamp: day && stamp(day), show: level };
};
/* la medalla quieta, con su luz detrás: lo que se ve sin animaciones, y el sitio que ocupa en la escena */
const PARTY_STAGE = (/** @type {string} */ id) => html`
  <div class="party-stage" data-noswipe aria-hidden="true">
    <i class="party-rays"></i>
    <i class="party-glow"></i>
    ${medalArt(id, true, true)}
  </div>`;
/** La escena de una medalla, ya preparada, con su cara; o null si no hace falta (quieta), si el navegador no puede o si algo no llega (sin conexión).
    @param {string} id */
const partyScene = async (id) => {
  const p = calm() ? null : partyOf(id);
  if (!p)
    return null;
  const sides = await Promise.race([Promise.all([medalFace(id), medalCrest(p.name, p.stamp)]).catch(() => null), partyWait(4000).then(() => null)]);
  try {
    const scene = sides && await stageParty({ face: sides[0], crest: sides[1], rim: RIMS[badgeMetal(id)], day: dayGlow(p.show) });
    return scene && { ...scene, face: sides[0] };
  }
  catch (e) {
    logError('celebración', e);
    return null;
  }
};
/** Pone en marcha la escena en la ventana `back`, con los textos detrás de la medalla. Devuelve si ha podido.
    @param {HTMLElement} back @param {string} show @param {Awaited<ReturnType<typeof partyScene>>} scene */
const playParty = (back, show, scene) => {
  const stage = /** @type {HTMLElement} */ (back.querySelector('.party-stage'));
  /* dónde está la medalla y lo que ocupan sus tres líneas */
  const where = () => {
    const r = stage.getBoundingClientRect();
    const y = r.top + r.height / 2;
    const lines = [...back.querySelectorAll('.party-kind,h3,p')].map(e => {
      const text = document.createRange();
      text.selectNodeContents(e);
      return text.getBoundingClientRect();
    });
    const [top, bottom] = [lines[0].top, lines[2].bottom];
    return { x: r.left + r.width / 2, y, size: r.width, words: [0, y - (top + bottom) / 2, Math.max(...lines.map(l => l.width)) / 2, (bottom - top) / 2] };
  };
  const { canvas } = scene;
  canvas.className = 'party-scene';
  canvas.setAttribute('aria-hidden', 'true');
  back.prepend(canvas);
  back.classList.add('live');
  /* los textos, detrás de la medalla: sus animaciones, ya puestas, empiezan cuando ella */
  const bits = partyBits(show, scene.face, { w: back.clientWidth, h: back.clientHeight, ...where() });
  /** @type {Animation[]} */
  const texts = [];
  const showTexts = () => texts.forEach(a => a.playState == 'paused' && a.play());
  /* si el móvil se queda sin memoria para ella, la medalla quieta */
  const lost = () => {
    back.classList.remove('live');
    showTexts();
  };
  if (!scene.start(where, bits, showTexts, lost)) {
    back.classList.remove('live');
    return false;
  }
  [...back.querySelectorAll('.party-kind,h3,p,.grid-2')].forEach((e, i) => {
    const a = e.animate([{ transform: 'translateY(16px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 620, delay: 1120 + i * 95, easing: SOFT, fill: 'backwards' });
    a.pause();
    texts.push(a);
  });
  stage.addEventListener('pointerdown', e => {
    stage.setPointerCapture(e.pointerId);
    scene.grab(e.clientX);
  });
  stage.addEventListener('pointermove', e => stage.hasPointerCapture(e.pointerId) && scene.drag(e.clientX));
  ['pointerup', 'pointercancel'].forEach(name => stage.addEventListener(name, scene.drop));
  back.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240, easing: 'ease-out' });
  return true;
};
/* ya cerrada, se desvanece: no es una ventana, solo su imagen */
const fadeParty = async (/** @type {HTMLElement} */ back) => {
  back.inert = true;
  document.body.append(back);
  await back.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 240, easing: 'ease-in', fill: 'forwards' }).finished.catch(() => 0);
  back.remove();
};
/** Abre la medalla `id` («nav26») y la celebra; acaba cuando se cierra. `alone`: sola, sin que nadie la pida. @param {string} id @param {boolean} [alone] */
export const openParty = async (id, alone = false) => {
  const p = partyOf(id);
  if (!p)
    return;
  await partyFree(alone);
  const scene = await partyScene(id);
  let played = false;
  /** @type {HTMLElement} */
  let back = null;
  try {
    /* (mientras se preparaba, puede haberse abierto otra cosa) */
    await partyFree(alone);
    dialog(p.name, p.when, [['Continuar', 'doNothing', 'primary']]);
    back = /** @type {HTMLElement} */ ($('#dg .dialog-backdrop'));
    back.classList.add('party');
    back.style.setProperty('--day', dayGlow(p.show));
    back.firstElementChild.insertAdjacentHTML('afterbegin', html`${PARTY_STAGE(id)}<small class="party-kind">${raw(p.kind)}</small>`);
    applyStyles(back);
    played = !!scene && playParty(back, p.show, scene);
    await partyClosed(back);
  }
  finally {
    if (scene)
      (played ? fadeParty(back) : Promise.resolve()).then(scene.end);
  }
};
/** @type {string[]} */
const partyQueue = [];
/** @type {(() => void)[]} */
const partyLater = [];
let partyOn = false;
const runParties = async () => {
  partyOn = true;
  /* que antes se vea el resumen del entreno */
  await partyWait(600);
  while (partyQueue.length)
    await openParty(partyQueue.shift(), true).catch(e => logError('celebración', e));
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
