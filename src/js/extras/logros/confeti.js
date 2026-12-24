/* ═══ extras/logros/confeti ═══
   Versión de pruebas (pedido el 24-12-2026): lo que salta al celebrar una medalla (celebracion.js). Cada día señalado tiene lo suyo: copos en
   Navidad, corazones en San Valentín, pétalos en Primavera, murciélagos en Halloween, fuegos artificiales en Año Nuevo… Las permanentes, confeti del
   metal que las distingue: bronce, plata, oro, platino y, para la de Leyenda, fuegos artificiales.
   - Aquí se decide qué sale, de dónde y a qué velocidad; lo mueve y lo pinta la tarjeta gráfica (escena.js), que con eso sabe dónde está cada pieza en
     cada momento. Por eso no hay que hacer cuentas mientras se ve.
   - Unas piezas pasan por detrás de la medalla y otras por delante, hacia quien mira: esas se ven más grandes y desenfocadas.
   Define: SNOW, GOLD, SILVER, BRONZE, ICE, PARTY, dayGlow, SHAPES_IN_ORDER, BIT_PATHS, BIT_CELL, bitSheet, between, oneOf, rgbOf, BIT_SIZE, newBit, bigBurst, glints, cannons, skyShell, embers, SHOWS, shineSpots, partyBits
*/
const SNOW = ['#ffffff', '#e4f1ff', '#c4defa'];
const GOLD = ['#f8d982', '#e4b04a', '#ffeab0'];
const SILVER = ['#f2f5f9', '#c3cbd6', '#ffffff'];
const BRONZE = ['#f0b48a', '#c27a4c', '#ffdcc0'];
const ICE = ['#d8e8ff', '#9fc2f5', '#ffffff'];
/** día señalado (exclusivos.js) o dificultad (medallas.js) → [el color de la luz de detrás, cómo sale, sus piezas: forma y colores].
    @type {Record<string, [string, string, [string, string[]][]]>} */
const PARTY = {
  ano: ['#e9b949', 'fireworks', [['strip', GOLD], ['star', GOLD], ['curl', GOLD]]],
  rey: ['#8f56cc', 'burst', [['strip', GOLD], ['star', GOLD], ['strip', ['#a56be0', '#7a3fb8']]]],
  val: ['#e2486f', 'burst', [['heart', ['#ff5c82', '#e0325f', '#ff9db4']], ['heart', ['#ff5c82', '#ffc4d2']], ['strip', ['#f8c9b8', '#d99a86', '#fff0ea']]]],
  bis: ['#2ba0a9', 'burst', [['strip', SILVER], ['strip', ['#35b5b5', '#8fe0dc']], ['dot', SILVER]]],
  pri: ['#63ab4d', 'burst', [['petal', ['#ffc0da', '#f58cba', '#ffffff']], ['petal', ['#f58cba', '#f7dc8c']], ['leaf', ['#7fc65a', '#4f9a3c']]]],
  dep: ['#3f74d8', 'burst', [['strip', GOLD], ['star', GOLD], ['strip', ['#4f8cf0', '#ffffff']]]],
  tra: ['#c98a52', 'burst', [['spark', ['#ffc36b', '#fff0c2', '#ff9238']], ['spark', ['#ffc36b', '#ffffff']], ['strip', SILVER]]],
  sjn: ['#ef7a2a', 'embers', [['spark', ['#ffb347', '#ffe6a3', '#ff7a2a']]]],
  ver: ['#2fb3ae', 'burst', [['strip', GOLD], ['dot', ['#3cc6c4', '#a6ece6', '#ffffff']], ['strip', ['#ff9a4d', '#ffd166']]]],
  hal: ['#ee7a22', 'burst', [['bat', ['#8b6bd6', '#5d4a8c', '#b39cf0']], ['strip', ['#ff8f2e', '#ffc073', '#d9620f']], ['bat', ['#ff8f2e', '#5d4a8c']]]],
  nbu: ['#4a78d8', 'burst', [['star', SILVER], ['flake', SNOW], ['strip', SILVER]]],
  nav: ['#38a862', 'burst', [['flake', SNOW], ['strip', ['#dc3a45', '#2fae66', '#f7dc8c']], ['strip', ['#dc3a45', '#e2b553', '#2fae66']]]],
  nvi: ['#4f6fe0', 'fireworks', [['strip', GOLD], ['curl', GOLD], ['strip', SILVER]]],
  ani: ['#e6b84e', 'burst', [['strip', GOLD], ['star', GOLD], ['curl', ['#6f8cff', '#ff7f9b', '#5fe0b0']], ['strip', ['#6f8cff', '#ff7f9b', '#5fe0b0']]]],
  Bronce: ['#c47a48', 'burst', [['strip', BRONZE], ['strip', BRONZE], ['dot', BRONZE]]],
  Plata: ['#7d93b5', 'burst', [['strip', SILVER], ['strip', SILVER], ['star', SILVER]]],
  Oro: ['#e3b14b', 'burst', [['strip', GOLD], ['star', GOLD], ['strip', GOLD], ['curl', GOLD]]],
  Platino: ['#6f95d8', 'burst', [['strip', SILVER], ['star', ICE], ['strip', ICE], ['spark', ICE]]],
  Leyenda: ['#d8433c', 'fireworks', [['strip', GOLD], ['star', GOLD], ['strip', ['#e2473f', '#ff8a7d']], ['curl', GOLD]]]
};
/** El color de la luz de un día o de una dificultad. @param {string} key */
export const dayGlow = key => PARTY[key][0];
/* el orden de las formas en su hoja (bitSheet): el número de cada una */
const SHAPES_IN_ORDER = ['strip', 'dot', 'spark', 'star', 'heart', 'petal', 'leaf', 'flake', 'bat', 'glint', 'curl'];
/* las formas, en una caja de -1 a 1; el copo es un brazo, que se repite seis veces, y la serpentina, un trazo */
const BIT_PATHS = {
  star: 'M0-1L.24-.32.95-.31.38.12.59.81 0 .4-.59.81-.38.12-.95-.31-.24-.32z',
  heart: 'M0 .95C-1.15.1-1-.85-.48-.85-.2-.85 0-.62 0-.42 0-.62.2-.85.48-.85 1-.85 1.15.1 0 .95z',
  petal: 'M0-1C.75-.5.7.45 0 1-.7.45-.75-.5 0-1z',
  leaf: 'M0-1C.5-.45.45.4 0 1-.45.4-.5-.45 0-1z',
  bat: 'M0-.3L.13-.52.2-.32C.5-.5.85-.48 1.25-.2 1-.2.84-.04.78.18.62.02.48.04.38.24.22.12.1.22 0 .46-.1.22-.22.12-.38.24-.48.04-.62.02-.78.18-.84-.04-1-.2-1.25-.2-.85-.48-.5-.5-.2-.32L-.13-.52z',
  flake: 'M0 0V-1M-.3-.74L0-.46 .3-.74M-.17-.97L0-.8 .17-.97',
  curl: 'M-.95.25C-.7-.75-.35-.6-.2-.05S.3.75.5.05 .8-.55.95-.3'
};
/* cada forma, en un cuadro de 128 píxeles, con aire alrededor para que al verse pequeña no se cuele la de al lado */
const BIT_CELL = 128;
/** La hoja con todas las formas, en blanco: el color se lo pone escena.js. Devuelve la hoja y cuántas lleva. @returns {[HTMLCanvasElement, number]} */
export const bitSheet = () => {
  const c = document.createElement('canvas');
  c.width = BIT_CELL * SHAPES_IN_ORDER.length;
  c.height = BIT_CELL;
  const g = c.getContext('2d');
  g.fillStyle = g.strokeStyle = '#fff';
  SHAPES_IN_ORDER.forEach((name, i) => {
    /* (el murciélago se sale de la caja: va algo más pequeño) */
    const k = BIT_CELL * (name == 'bat' ? .32 : .4);
    g.setTransform(k, 0, 0, k, (i + .5) * BIT_CELL, BIT_CELL / 2);
    if (name == 'strip')
      g.fillRect(-1, -.5, 2, 1);
    else if (name == 'dot') {
      g.beginPath();
      g.arc(0, 0, 1, 0, 7);
      g.fill();
    }
    else if (name == 'spark' || name == 'glint') {
      const light = g.createRadialGradient(0, 0, 0, 0, 0, 1);
      light.addColorStop(0, '#fff');
      light.addColorStop(.35, name == 'spark' ? '#fffc' : '#fff8');
      light.addColorStop(1, '#fff0');
      g.fillStyle = light;
      /* el destello: dos rayos finos en cruz y el centro */
      (name == 'spark' ? [[1, 1]] : [[1, .045], [.045, 1], [.2, .2]]).forEach(([x, y]) => {
        g.save();
        g.scale(x, y);
        g.fillRect(-1, -1, 2, 2);
        g.restore();
      });
      g.fillStyle = '#fff';
    }
    else if (name == 'flake') {
      g.lineWidth = .13;
      for (let arm = 0; arm < 6; arm++) {
        g.stroke(new Path2D(BIT_PATHS.flake));
        g.rotate(Math.PI / 3);
      }
    }
    else if (name == 'curl') {
      g.lineWidth = .3;
      g.stroke(new Path2D(BIT_PATHS.curl));
    }
    else
      g.fill(new Path2D(BIT_PATHS[name]));
  });
  return [c, SHAPES_IN_ORDER.length];
};
const between = (/** @type {number} */ a, /** @type {number} */ b) => a + Math.random() * (b - a);
/** @template T @param {T[]} list @returns {T} */
const oneOf = list => list[Math.floor(Math.random() * list.length)];
/** De 0 a 1. @param {string} c */
const rgbOf = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255);
/** @type {Record<string, [number, number]>} */
const BIT_SIZE = { bat: [11, 21], spark: [1.7, 3], dot: [2.4, 5.2], strip: [4.6, 9.6], flake: [4.5, 11.5], curl: [8, 14] };
/** Los números de una pieza, como los lee escena.js: de dónde sale (x, y, z, cuándo), a qué velocidad y cuánto dura, su radio, su forma, lo que cae y lo
    que la frena el aire, su color, su azar, y cuánto gira y da la vuelta. En puntos y segundos, desde el centro de la medalla; la y, hacia arriba, y la
    z, hacia quien mira.
    @param {number} at @param {number} x @param {number} y @param {number} angle en grados, con 90 hacia arriba @param {number} speed
    @param {[string, string[]]} piece @param {{ weight?: number, air?: number, life?: number, deep?: number, r?: number }} [more] */
const newBit = (at, x, y, angle, speed, [shape, tones], more = {}) => {
  const a = angle * Math.PI / 180;
  const deep = more.deep === undefined ? 520 : more.deep;
  const [small, large] = BIT_SIZE[shape] || [5, 10];
  /* las que no dan la vuelta en el aire: el copo, despacio */
  const flat = shape == 'dot' || shape == 'spark' || shape == 'glint';
  return [
    /* por detrás de la medalla; el destello, encima */
    x, y, shape == 'glint' ? 20 : between(-90, -20), at,
    Math.cos(a) * speed, Math.sin(a) * speed, between(-deep * .5, deep), more.life || between(2.8, 4.4),
    more.r || small + (large - small) * Math.random() ** 1.5, SHAPES_IN_ORDER.indexOf(shape), more.weight === undefined ? 520 : more.weight, more.air || 2.7,
    ...rgbOf(oneOf(tones)), Math.random(),
    between(-5, 5) * (shape == 'bat' ? .12 : shape == 'flake' ? .3 : 1), flat ? 0 : shape == 'flake' ? between(.8, 2.2) : between(4, 11)
  ];
};
/** Lo que hace falta saber: la pantalla, dónde queda la medalla en ella, cuánto mide y sus puntos más brillantes (shineSpots).
    @typedef {{ w: number, h: number, x: number, y: number, size: number, spots: number[][], pieces: [string, string[]][] }} Scene */
/** La explosión de detrás de la medalla. @param {Scene} s */
const bigBurst = (s, n = 120, at = 0) => Array.from({ length: n }, (_, i) => {
  const a = i * 360 / n + between(-6, 6);
  const c = a * Math.PI / 180;
  const bit = newBit(at, Math.cos(c) * s.size * .3, Math.sin(c) * s.size * .3, a, between(260, 1300) * s.h / 874, s.pieces[i % s.pieces.length]);
  bit[5] += 170;
  /* una de cada doce pasa muy cerca de quien mira, desenfocada */
  if (i % 12 == 5)
    bit[6] = between(1000, 1650);
  return bit;
});
/* los destellos del metal: donde más brilla, primero con el reflejo que lo cruza y luego alguno suelto */
const glints = (/** @type {Scene} */ s) => s.spots.map(([x, y], i) => newBit([1.3, 1.52, 1.75, 2.7, 3.5, 4.3][i], x * s.size, y * s.size, 0, 0, ['glint', ['#fff4d8']], { weight: 0, air: 1, deep: 0, life: .7, r: between(20, 30) }));
/* dos cañones, uno en cada esquina de abajo */
const cannons = (/** @type {Scene} */ s, at = .14) => [[-8, 64], [s.w + 8, 116]].flatMap(([x, a]) => Array.from({ length: 28 }, (_, i) => newBit(at + Math.random() * .05, x - s.x, s.y - s.h * .94, a + between(-15, 15), between(900, 1950) * s.h / 874, s.pieces[i % s.pieces.length])));
/** Un fuego artificial, en (x, y) de la pantalla, de 0 a 1. @param {Scene} s @param {number} at @param {number} x @param {number} y @param {string[]} tones */
const skyShell = (s, at, x, y, tones) => {
  const spark = (/** @type {number} */ angle, /** @type {number} */ speed, /** @type {string[]} */ colours, /** @type {any} */ more) => newBit(at, s.w * x - s.x, s.y - s.h * y, angle, speed, ['spark', colours], { weight: 150, air: 1.9, deep: 0, ...more });
  /* el resplandor (el primero no lleva: sale con el fogonazo), y las chispas en dos coronas */
  return [...at < .3 ? [] : [spark(0, 0, [tones[tones.length - 1]], { weight: 0, life: .42, r: 105 })], ...Array.from({ length: 60 }, (_, i) => spark(i * 6 + between(-2, 2), i % 3 ? between(400, 480) : between(170, 300), tones, { life: between(1, 1.7), r: between(1.5, 2.6) }))];
};
/* las pavesas de la hoguera, que suben */
const embers = (/** @type {Scene} */ s) => Array.from({ length: 190 }, () => newBit(Math.random() * 2.6, between(-10, s.w + 10) - s.x, s.y - s.h - 8, between(74, 106), between(260, 700), ['spark', ['#ffb347', '#ff7a2a', '#ffe6a3']], { r: between(2, 5), weight: -90, air: .9, life: between(1.6, 3), deep: 160 }));
/** Cómo sale cada una. @type {Record<string, (s: Scene) => number[][]>} */
const SHOWS = {
  burst: s => [...bigBurst(s), ...cannons(s)],
  fireworks: s => [
    ...bigBurst(s, 72), ...skyShell(s, .12, .5, .33, ['#ffe9a8', '#ffffff']), ...skyShell(s, .42, .18, .17, ['#ff8fb0', '#ffd6e2']), ...skyShell(s, .72, .82, .13, ['#8fd3ff', '#ffffff']),
    ...skyShell(s, 1.08, .3, .09, ['#f7dc8c', '#fff2c6']), ...skyShell(s, 1.42, .76, .25, ['#c9a2ff', '#ffffff']), ...skyShell(s, 1.8, .5, .12, ['#ffe9a8', '#ff8fb0'])
  ],
  embers: s => [...bigBurst(s, 80), ...embers(s)]
};
/** Los puntos más brillantes de una medalla, separados entre sí, de izquierda a derecha: de -.5 a .5 desde su centro, con la y hacia arriba.
    @param {HTMLCanvasElement} face */
const shineSpots = face => {
  const n = 40;
  const c = document.createElement('canvas');
  c.width = c.height = n;
  const g = c.getContext('2d');
  g.drawImage(face, 0, 0, n, n);
  const { data } = g.getImageData(0, 0, n, n);
  /* (en la placa de abajo, no, que ahí va el año) */
  const plate = (/** @type {number} */ x, /** @type {number} */ y) => y > n * .7 && Math.abs(x - n / 2) < n * .2;
  const cells = Array.from({ length: n * n }, (_, i) => [i % n, Math.floor(i / n), data[i * 4 + 3] > 250 ? data[i * 4] + data[i * 4 + 1] + data[i * 4 + 2] : 0]).filter(([x, y]) => !plate(x, y)).sort((a, b) => b[2] - a[2]);
  /** @type {number[][]} */
  const best = [];
  for (const [x, y, light] of cells) {
    if (best.length == 6 || !light)
      break;
    if (best.every(b => Math.hypot(b[0] - x, b[1] - y) > n * .2))
      best.push([x, y]);
  }
  return best.map(([x, y]) => [(x + .5) / n - .5, .5 - (y + .5) / n]).sort((a, b) => a[0] - b[0]);
};
/** Todas las piezas de `key` (PARTY), desde la medalla `face`, que está en (x, y) de una pantalla de w por h y mide `size`; los segundos, desde que salta.
    @param {string} key @param {HTMLCanvasElement} face @param {Omit<Scene, 'pieces' | 'spots'>} s */
export const partyBits = (key, face, s) => {
  const [, show, pieces] = PARTY[key];
  const scene = { ...s, pieces, spots: shineSpots(face) };
  return [...SHOWS[show](scene), ...glints(scene)];
};
