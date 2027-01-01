/* ═══ extras/animaciones/reproductor ═══
   Solo en la versión de pruebas (README.md). El vídeo de «Cómo se hace» (index.js, animStage): su sitio llega a la hoja con la
   portada encima y el vídeo se crea cuando ese sitio se ve y su página ya ha acabado de entrar (arrived). Se suelta (se para, se le
   quita la fuente, que libera su memoria, y se borra) al cerrar la hoja o cambiar de ejercicio, y si deja de verse más de
   HIDDEN_RELEASE ms. Así nunca hay más de MAX_PLAYERS vídeos a la vez, y ninguno fuera de la pantalla.
   - Sin sonido, en bucle, sin controles y en su sitio (playsinline: en el iPhone, sin pantalla completa); a su velocidad y con
     su duración, tal cual llegan (tools/animaciones.py los comprueba y no los toca). Aparece sobre la portada al moverse.
   - Si el navegador no deja que empiece solo (el iPhone en modo de bajo consumo), se queda la portada; al tocarla, empieza.
   - Con la app en segundo plano, se para; al volver, sigue.
   - Si no carga (sin conexión y sin guardar), se queda la portada.
   Define: HIDDEN_RELEASE, MAX_PLAYERS, ARRIVE_MAX, players, watchers, resume, release, arrived, createPlayer, onSeen, watch, scan, animHost
*/
import { videoSource } from './videos.js';
/* lo que se espera con el vídeo parado y sin verse antes de soltarlo (ms) */
const HIDDEN_RELEASE = 8000;
/* vídeos a la vez como mucho */
const MAX_PLAYERS = 2;
/* lo que se espera como mucho a que una página acabe de entrar (ms) */
const ARRIVE_MAX = 800;
/** @typedef {{ v: HTMLVideoElement | null, url: string, blob: boolean, gone: boolean, seen: boolean, timer: number,
    io: IntersectionObserver | null }} Player */
/** @type {Map<HTMLElement, Player>} el reproductor de cada sitio que tiene uno */
const players = new Map();
/** @type {Map<Element | Document, IntersectionObserver>} quien vigila los sitios de cada página que se desliza */
const watchers = new Map();
/** Que se mueva, si se ve y la app está delante; si no le dejan (bajo consumo), se queda la portada. @param {Player} p */
const resume = p => {
  if (!p.v || !p.seen || document.hidden)
    return;
  const r = p.v.play();
  if (r)
    r.catch(() => null);
};
/** Suelta el reproductor del sitio `st`: lo para, le quita la fuente (libera su memoria) y lo borra; si el sitio ya no está
    en la página, deja de vigilarlo. @param {HTMLElement} st */
const release = st => {
  const p = players.get(st);
  if (p) {
    players.delete(st);
    p.gone = true;
    clearTimeout(p.timer);
    if (p.v) {
      p.v.pause();
      p.v.removeAttribute('src');
      p.v.load();
      p.v.remove();
    }
    if (p.blob)
      URL.revokeObjectURL(p.url);
    st.classList.remove('on');
    delete st.dataset.on;
  }
  if (!st.isConnected)
    for (const w of watchers.values())
      w.unobserve(st);
};
/** Cuando ya ha entrado la página o la ventana de `st` (si no se mueve, en el acto). Preparar un vídeo le cuesta al móvil un momento, y a mitad de la
    entrada la frenaba. Mientras, se ve la portada, que es su primer fotograma. @param {HTMLElement} st */
const arrived = st => {
  const page = st.closest('.sheet');
  const moves = page && page.getAnimations ? page.getAnimations().map(a => a.finished.catch(() => null)) : [];
  return moves.length ? Promise.race([Promise.all(moves), new Promise(done => setTimeout(done, ARRIVE_MAX))]) : null;
};
/** Crea el vídeo del sitio `st` (si ya hay MAX_PLAYERS, antes suelta los que no se ven y, si hace falta, el más antiguo).
    @param {HTMLElement} st */
const createPlayer = st => {
  if (players.has(st) || !st.dataset.anim)
    return;
  for (const [o, q] of players)
    if (players.size >= MAX_PLAYERS && !q.seen)
      release(o);
  if (players.size >= MAX_PLAYERS)
    release(/** @type {HTMLElement} */ (players.keys().next().value));
  /** @type {Player} */
  const p = { v: null, url: '', blob: false, gone: false, seen: true, timer: 0, io: null };
  players.set(st, p);
  /* lo que cambia dentro (el vídeo que se pone y se quita) no es de las figuras: extras/pictures no lo mira */
  st.dataset.on = '1';
  Promise.all([videoSource(st.dataset.anim), arrived(st)]).then(([{ url, blob }]) => {
    if (p.gone || !st.isConnected) {
      if (blob)
        URL.revokeObjectURL(url);
      return;
    }
    const v = document.createElement('video');
    v.muted = true;
    v.defaultMuted = true;
    v.loop = true;
    v.playsInline = true;
    v.controls = false;
    v.preload = 'auto';
    v.disablePictureInPicture = true;
    for (const a of ['muted', 'playsinline', 'webkit-playsinline', 'disableremoteplayback', 'disablepictureinpicture'])
      v.setAttribute(a, '');
    v.setAttribute('aria-hidden', 'true');
    v.addEventListener('playing', () => st.classList.add('on'));
    v.addEventListener('error', () => release(st));
    v.src = url;
    p.v = v;
    p.url = url;
    p.blob = blob;
    st.append(v);
    resume(p);
  });
};
/** Lo que ve quien vigila: un sitio que aparece, se pone en marcha; uno que se va, se para y, si no vuelve, se suelta.
    @param {IntersectionObserverEntry[]} entries */
const onSeen = entries => entries.forEach(en => {
  const st = /** @type {HTMLElement} */ (en.target);
  const p = players.get(st);
  if (en.isIntersecting) {
    if (!p)
      return createPlayer(st);
    clearTimeout(p.timer);
    p.seen = true;
    resume(p);
  }
  else if (p) {
    p.seen = false;
    if (p.v)
      p.v.pause();
    clearTimeout(p.timer);
    p.timer = setTimeout(() => release(st), HIDDEN_RELEASE);
  }
});
/** Vigila el sitio `st` (con quien vigila su página: la hoja que se desliza o, fuera de una, la ventana). @param {HTMLElement} st */
const watch = st => {
  if (typeof IntersectionObserver == 'undefined')
    return createPlayer(st);
  const page = st.closest('.sheet') || document;
  let w = watchers.get(page);
  if (!w) {
    w = new IntersectionObserver(onSeen, { root: page == document ? null : page, threshold: 0.15 });
    watchers.set(page, w);
  }
  w.observe(st);
};
/* lo que ha cambiado en la hoja: los sitios nuevos, a vigilar (solo en ella: «Cómo se hace», library/howto, es lo único que
   los pinta, y así no se recorre toda la página cada vez que la hoja cambia); los reproductores cuyo sitio ya no está, a soltar */
const scan = () => {
  for (const st of /** @type {NodeListOf<HTMLElement>} */ ( /** @type {HTMLElement} */(animHost).querySelectorAll('[data-anim]:not([data-watch])'))) {
    st.dataset.watch = '1';
    watch(st);
  }
  for (const st of [...players.keys()])
    if (!st.isConnected)
      release(st);
  for (const [page, w] of watchers)
    if (page != document && !( /** @type {Element} */(page)).isConnected) {
      w.disconnect();
      watchers.delete(page);
    }
};
/* «Cómo se hace» va en la hoja (#sh): cada vez que se pinta algo en ella */
const animHost = document.getElementById('sh');
if (animHost && typeof MutationObserver != 'undefined')
  new MutationObserver(records => {
    if (records.every(r => r.target instanceof Element && r.target.closest('[data-anim]')))
      return;
    scan();
  }).observe(animHost, { childList: true, subtree: true });
/* la app en segundo plano: los vídeos, parados; al volver, los que se ven siguen */
document.addEventListener('visibilitychange', () => {
  for (const p of players.values())
    if (p.v && document.hidden)
      p.v.pause();
    else
      resume(p);
});
/* si el navegador no dejó que empezara solo, al tocar su sitio */
document.addEventListener('click', e => {
  const st = e.target instanceof Element ? /** @type {HTMLElement | null} */ (e.target.closest('[data-anim]')) : null;
  const p = st && players.get(st);
  if (p && p.v && p.v.paused)
    resume(p);
});
