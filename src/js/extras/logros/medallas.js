/* ═══ extras/logros/medallas ═══
   Versión de pruebas (pedido el 24-12-2026): el dibujo de cada medalla, en SVG, en lugar del de extras/medals. Lo cuenta el README.md.
   - Las 25 de siempre: la forma y el color dicen la familia (entrenos, toneladas, rachas…), y el metal, el nivel. Cada nivel lleva más
     adorno que el anterior: la plata, puntos en el borde; el oro, laurel; el platino, además, una estrella; y la amatista, una corona.
   - Las exclusivas (exclusivos.js): un blasón de metal oscuro con un filete del color de su día, su dibujo (escenas.js) y una placa con su año.
   - Sin conseguir, la misma con cada color pasado a gris oscuro (greyTone). Sin `filter`, que el iPhone aplica en cada pintada.
   Cada una es un SVG que se basta solo, en una caja de 100 × 100: sus degradados llevan un nombre propio (medalCount), porque la misma
   puede estar a la vez en el Dashboard, en la página y en su ventana.
   Define: METALS_OF, ENAMELS, regular, SHAPES_OF, leafPath, LAUREL, STEMS, RAYS, STAR, CROWN, MEDAL_LOOKS, SPECIAL_LOOKS, medalCount, gradient, sharedDefs, plateWidth, plate, steadyMedal, CREST, specialMedal, greyTone, medalArt
*/
import { html, raw } from '../../core/html.js';
import { METAL_ICONS } from './dibujos.js';
import { SCENES } from './escenas.js';
import { num1, pointText, polar, sharpPolygon, softPolygon, starPoints } from './trazos.js';
/* metal → [el borde, de la luz a la sombra y otra vez a la luz; el dibujo, de arriba abajo; la tinta de la placa]. El orden de los
   cinco primeros es el del nivel */
const METALS_OF = {
  bronze: [['#ffe6cd', '#dd9c68', '#a35d31', '#673216', '#c98a5b'], ['#fff1e2', '#f2bd90', '#c98350'], '#45200b'],
  silver: [['#ffffff', '#d3dae4', '#97a2b4', '#596375', '#c6ced9'], ['#ffffff', '#e3e8f0', '#aeb8c7'], '#29303c'],
  gold: [['#fff8d2', '#fbd657', '#d69d17', '#8a5903', '#f6c945'], ['#fffbe3', '#ffe07c', '#e3ab2c'], '#4a2f00'],
  platinum: [['#ffffff', '#cdeaf8', '#8cbdd8', '#3f6f8c', '#bfe3f3'], ['#ffffff', '#def3fc', '#a0cfe4'], '#123548'],
  amethyst: [['#fff0ff', '#e0abff', '#a455e6', '#551a9b', '#d190ff'], ['#ffffff', '#f2dbff', '#cb94f3'], '#35085f']
};
/* esmalte → de lo iluminado al borde */
const ENAMELS = {
  violet: ['#9a86ff', '#4c2cc0', '#1f0c60'], crimson: ['#ff7a90', '#b51c49', '#540922'], orange: ['#ffb963', '#dc5a18', '#6f1e04'],
  green: ['#57e695', '#0c8c5a', '#043f2f'], blue: ['#58d0ff', '#0b72b6', '#04345b'], steel: ['#707b90', '#2f3644', '#10131a'],
  lime: ['#bdec55', '#5c9c18', '#264606'], pink: ['#ff9bd0', '#c52f86', '#5a0d3c'], indigo: ['#9cadff', '#4353cb', '#1a226c'],
  sky: ['#8cc0ff', '#2869cf', '#0c2b68']
};
/** @param {number} n @param {number} r @param {number} a0 */
const regular = (n, r, a0) => Array.from({ length: n }, (_, i) => polar(50, 47, r, a0 + i * 360 / n));
/* forma → [contorno, altura de su centro, cuánto ocupa el esmalte] */
const SHAPES_OF = {
  coin: ['M12 47a38 38 0 1 0 76 0a38 38 0 1 0-76 0z', 47, .8],
  hexagon: [softPolygon(regular(6, 43, -90), .14), 47, .81],
  shield: ['M50 6c8.5 5.6 19 8.8 31.5 9.4 2.7.1 4.3 1.7 4.3 4.3V44c0 21.5-13.5 35.5-33 43.5-1.9.8-3.7.8-5.6 0C27.7 79.5 14.2 65.5 14.2 44V19.7c0-2.6 1.6-4.2 4.3-4.3C31 14.8 41.5 11.6 50 6z', 45.5, .81],
  burst: [softPolygon(starPoints(16, 43.5, 38, 50, 47), .28), 47, .8],
  octagon: [softPolygon(regular(8, 41.5, 22.5), .16), 47, .81],
  drop: ['M50 3.5c1.4 0 2.5.6 3.6 1.6C71 19 88.5 31.5 88.5 51.5 88.5 72.5 71.3 88.5 50 88.5S11.5 72.5 11.5 51.5C11.5 31.5 29 19 46.4 5.1c1.1-1 2.2-1.6 3.6-1.6z', 50, .8],
  tile: ['M32 8.5h36c11.3 0 20.5 9.2 20.5 20.5v36c0 11.3-9.2 20.5-20.5 20.5H32c-11.3 0-20.5-9.2-20.5-20.5V29C11.5 17.7 20.7 8.5 32 8.5z', 47, .81],
  kite: [softPolygon([[50, -1], [98, 47], [50, 95], [2, 47]], .24), 47, .79]
};
/** Una hoja de 13 de largo que sale de (x, y), girada `a` grados desde arriba. @param {number[]} from @param {number} a @param {number} size */
const leafPath = ([x, y], a, size) => {
  const c = Math.cos(a * Math.PI / 180) * size;
  const s = Math.sin(a * Math.PI / 180) * size;
  const p = (/** @type {number} */ u, /** @type {number} */ v) => pointText([x + u * c - v * s, y + u * s + v * c]);
  return `M${p(0, 0)}C${p(-4.6, -3)} ${p(-4, -9)} ${p(0, -13)}C${p(4, -9)} ${p(4.6, -3)} ${p(0, 0)}z`;
};
/* el laurel: dos ramas por fuera del borde, de abajo hacia arriba, y sus tallos */
const LAUREL = [0, 1, 2, 3, 4, 5].map(i => {
  const a = 119 + i * 17.5;
  return leafPath(polar(50, 47, 42, a), a - 207, 1 - i * .05) + leafPath(polar(50, 47, 42, 180 - a), 207 - a, 1 - i * .05);
}).join('');
const STEMS = `M${pointText(polar(50, 47, 43, 105))}A43 43 0 0 1 ${pointText(polar(50, 47, 43, 214))}M${pointText(polar(50, 47, 43, 75))}A43 43 0 0 0 ${pointText(polar(50, 47, 43, -34))}`;
/* los rayos del esmalte, muy suaves */
const RAYS = Array.from({ length: 14 }, (_, i) => sharpPolygon([[0, 0], polar(0, 0, 30, i * 360 / 14 - 5.5), polar(0, 0, 30, i * 360 / 14 + 5.5)])).join('');
const STAR = softPolygon(starPoints(5, 9.5, 4.3, 50, 9), .12);
const CROWN = 'M38 15.5L35.8 2.6c-.2-1 .9-1.7 1.7-1.1L44 6l5-7.3c.5-.7 1.5-.7 2 0L56 6l6.5-4.5c.8-.6 1.9.1 1.7 1.1L62 15.5c-.1.8-.8 1.3-1.5 1.3h-21c-.8 0-1.4-.5-1.5-1.3z';
/* logro → [forma, esmalte, metal, dibujo, placa] */
const MEDAL_LOOKS = {
  e1: ['coin', 'violet', 'bronze', 'dumbbell', '1'], e2: ['coin', 'violet', 'silver', 'dumbbell', '10'], e3: ['coin', 'violet', 'gold', 'dumbbell', '50'], e4: ['coin', 'violet', 'platinum', 'dumbbell', '100'], e5: ['coin', 'violet', 'amethyst', 'dumbbell', '250'],
  v1: ['hexagon', 'crimson', 'bronze', 'kettle', '10 t'], v2: ['hexagon', 'crimson', 'silver', 'kettle', '100 t'], v3: ['hexagon', 'crimson', 'gold', 'kettle', '500 t'], v4: ['hexagon', 'crimson', 'platinum', 'kettle', '1000 t'],
  s1: ['shield', 'orange', 'bronze', 'flame', '4'], s2: ['shield', 'orange', 'silver', 'flame', '12'], s3: ['shield', 'orange', 'gold', 'flame', '26'],
  p1: ['burst', 'green', 'bronze', 'trophy', '1'], p2: ['burst', 'green', 'silver', 'trophy', '10'], p3: ['burst', 'green', 'gold', 'trophy', '25'],
  c1: ['kite', 'blue', 'bronze', 'heart', ''], c2: ['kite', 'blue', 'silver', 'shoe', '50 km'], c3: ['kite', 'blue', 'gold', 'shoe', '200 km'],
  w1: ['octagon', 'steel', 'bronze', 'watch', '1'], w2: ['octagon', 'steel', 'gold', 'watch', '10'],
  n1: ['drop', 'lime', 'silver', 'cutlery', '7'], n2: ['drop', 'lime', 'gold', 'cutlery', '30'],
  m1: ['tile', 'pink', 'silver', 'tape', ''], b1: ['tile', 'indigo', 'silver', 'scale', '10'], k1: ['shield', 'sky', 'gold', 'lock', '']
};
/* día señalado (exclusivos.js) → [su color, de la luz a la sombra; el fondo del dibujo; el dibujo (escenas.js)] */
/** @type {Record<string, [string[], string[], string]>} */
const SPECIAL_LOOKS = {
  ano: [['#fff3c4', '#ffd04a', '#d9930f', '#8a5600'], ['#4f63d6', '#1b2473', '#080a2c'], 'first'],
  rey: [['#ecd2ff', '#b26bff', '#7429c9', '#3c0f75'], ['#8b4fe0', '#4a1a8a', '#1f0840'], 'crown'],
  val: [['#ffd0da', '#ff5c82', '#d41f4e', '#7c0828'], ['#8a1a42', '#470a20', '#1c020b'], 'heart'],
  bis: [['#cffff8', '#3fe0cf', '#0f9c93', '#04504d'], ['#2fb5ad', '#0a6664', '#032c2e'], 'leap'],
  pri: [['#e4ffc4', '#9ce34a', '#5aa31a', '#2a5a06'], ['#3f9e5a', '#14603a', '#052b1a'], 'blossom'],
  dep: [['#cfe7ff', '#4ea6ff', '#1668cf', '#06346f'], ['#3b7fe0', '#123f94', '#061a45'], 'torch'],
  tra: [['#ffe0b8', '#ffa23d', '#cf6a0c', '#6f3200'], ['#6b7486', '#2c323f', '#0e1117'], 'anvil'],
  sjn: [['#ffd2b0', '#ff6a2b', '#c93a08', '#6b1800'], ['#6a45b5', '#301760', '#100726'], 'bonfire'],
  ver: [['#fff3b0', '#ffd02e', '#e08c0a', '#8a4a00'], ['#ffb45c', '#f2643f', '#a62660'], 'sun'],
  hal: [['#ffd9b0', '#ff8f2e', '#cf5a08', '#6b2600'], ['#54408c', '#241842', '#0a0616'], 'pumpkin'],
  nbu: [['#e6f6ff', '#7cc8ff', '#2f86d0', '#0e3f75'], ['#3f5fd0', '#162a78', '#070d30'], 'comet'],
  nav: [['#ffc2c7', '#ff4d5e', '#c4142c', '#7a0719'], ['#d8293f', '#8a0f24', '#3a0410'], 'tree'],
  nvi: [['#ffd6f4', '#f06ad6', '#a8289a', '#560c52'], ['#7a45b0', '#341560', '#120527'], 'midnight'],
  ani: [['#d9deff', '#7d8dff', '#3f4fd6', '#1a2480'], ['#4a58c9', '#1c2673', '#090d30'], 'bars']
};
let medalCount = 0;
/** Los tonos de un degradado, repartidos por igual. @param {string[]} tones */
const gradient = tones => tones.map((c, i) => html`<stop offset="${num1(i * 100 / (tones.length - 1))}%" stop-color="${c}"/>`);
/** Los degradados de todas: el borde (`u`m), el esmalte (`u`e) y la sombra de su canto, que lo hunde en el metal (`u`s).
    @param {string} u @param {string[]} rim @param {string[]} enamel */
const sharedDefs = (u, rim, enamel) => html`
  <linearGradient id="${u}m" x1=".1" y1="0" x2=".9" y2="1">${gradient(rim)}</linearGradient>
  <radialGradient id="${u}e" cx=".4" cy=".28" r=".8">${gradient(enamel)}</radialGradient>
  <linearGradient id="${u}s" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#000" stop-opacity=".55"/>
    <stop offset=".5" stop-color="#000" stop-opacity=".12"/>
    <stop offset="1" stop-color="#fff" stop-opacity=".45"/>
  </linearGradient>`;
/** Lo que ocupa el texto de la placa, a 13 de alto. @param {string} text */
const plateWidth = text => [...text].reduce((w, c) => w + (c == ' ' ? 3.7 : c == 'm' ? 12.2 : c == '1' ? 6.4 : 8.7), 0);
/** La placa de abajo, con su cifra o su año. @param {string} text @param {string} u @param {string} ink */
const plate = (text, u, ink) => {
  const w = Math.max(26, plateWidth(text) + 13);
  return html`
    <rect x="${num1(50 - w / 2)}" y="73" width="${num1(w)}" height="19" rx="9.5" fill="url(#${u}m)" stroke="${ink}" stroke-opacity=".6"/>
    <rect x="${num1(51.7 - w / 2)}" y="74.7" width="${num1(w - 3.4)}" height="15.6" rx="7.8" fill="#fff" fill-opacity=".18" stroke="#fff"
        stroke-opacity=".5" stroke-width=".8"/>
    <text x="50" y="87.2" text-anchor="middle" font-size="13" font-weight="800" fill="${ink}" class="ff-inherit">${text}</text>`;
};
/** Una de las 25 de siempre. @param {string} u el nombre de sus degradados @param {string[]} look su fila de MEDAL_LOOKS */
const steadyMedal = (u, [shape, enamel, metal, icon, text]) => {
  const [outline, cy, share] = SHAPES_OF[shape];
  const [rim, relief, ink] = METALS_OF[metal];
  const [, mid, dark] = ENAMELS[enamel];
  const level = Object.keys(METALS_OF).indexOf(metal);
  /* el contorno, encogido hacia su centro */
  const inset = (/** @type {number} */ k) => `translate(50 ${cy}) scale(${k}) translate(-50 -${cy})`;
  /* el dibujo: con placa, algo más arriba y más pequeño */
  const y = cy - (text ? 5 : 0);
  const k = shape == 'kite' ? .86 : text ? .9 : 1;
  const [solid, details] = METAL_ICONS[icon].map(s => s.replaceAll('"#d"', `"${dark}"`));
  const inMetal = (/** @type {string} */ s) => raw(s.replaceAll('url(#i)', `url(#${u}i)`));
  return html`
    <defs>
      ${sharedDefs(u, rim, ENAMELS[enamel])}
      <linearGradient id="${u}i" x1="0" y1="0" x2="0" y2="1">${gradient(relief)}</linearGradient>
    </defs>
    ${shape == 'coin' ? html`
      <path d="M34 72L24 95.5l9.5-3.2 5.3 7.2L47 79zM66 72l10 23.5-9.5-3.2-5.3 7.2L53 79z" fill="${mid}"/>
      <path d="M38.5 74L29 96M61.5 74L71 96" stroke="#fff" stroke-opacity=".35" stroke-width="2"/>` : ''}
    ${level > 1 ? html`
      <path d="${STEMS}" fill="none" stroke="${rim[2]}" stroke-width="1.7"/>
      <path d="${LAUREL}" fill="url(#${u}m)" stroke="${rim[3]}" stroke-width=".7"/>` : ''}
    <path d="${outline}" fill="url(#${u}m)" stroke="${rim[3]}" stroke-width=".8"/>
    <path d="${outline}" transform="${inset(.957)}" fill="none" stroke="#fff" stroke-opacity=".55"/>
    ${level == 1 || level > 2 ? html`
      <path d="${outline}" transform="${inset(.9)}" fill="none" stroke="${rim[3]}" stroke-opacity=".8" stroke-width="2"
          stroke-linecap="round" stroke-dasharray=".01 5.3"/>` : ''}
    <path d="${outline}" transform="${inset(share)}" fill="url(#${u}e)"/>
    <path d="${RAYS}" transform="translate(50 ${cy})" fill="#fff" fill-opacity=".07"/>
    <path d="${outline}" transform="${inset(share)}" fill="none" stroke="url(#${u}s)" stroke-width="3"/>
    <g transform="translate(50 ${y + 1.8}) scale(${k})" fill="#000" fill-opacity=".3" stroke-opacity=".3">
      ${raw(solid.replaceAll('url(#i)', '#000'))}
    </g>
    <g transform="translate(50 ${y}) scale(${k})" fill="url(#${u}i)">${inMetal(solid + details)}</g>
    ${level == 3 ? html`<path d="${STAR}" fill="url(#${u}i)" stroke="${rim[3]}"/>` : ''}
    ${level == 4 ? html`
      <path d="${CROWN}" fill="url(#${u}i)" stroke="${rim[3]}"/>
      <path d="M43.5 11.8h.01M56.5 11.8h.01" stroke="${rim[2]}" stroke-width="3.4" stroke-linecap="round"/>
      <path d="M50 11.8h.01" stroke="${rim[3]}" stroke-width="4.2" stroke-linecap="round"/>` : ''}
    ${text ? plate(text, u, ink) : ''}`;
};
/* el marco de las exclusivas: un blasón de metal oscuro, con un filete del color de su día */
const CREST = softPolygon([[50, 0], [66, 9], [88, 12], [90, 36], [94, 50], [82, 68], [70, 84], [50, 92], [30, 84], [18, 68], [6, 50], [10, 36], [12, 12], [34, 9]], .3);
/** Una exclusiva. @param {string} u @param {[string[], string[], string]} look su fila de SPECIAL_LOOKS @param {string} year */
const specialMedal = (u, [accent, enamel, scene], year) => {
  const inset = (/** @type {number} */ k) => `translate(50 47) scale(${k}) translate(-50 -47)`;
  return html`
    <defs>
      ${sharedDefs(u, ['#a9b1c0', '#565c6a', '#2a2d36', '#15161b', '#474c59'], enamel)}
      <linearGradient id="${u}a" x1=".1" y1="0" x2=".9" y2="1">${gradient(accent)}</linearGradient>
    </defs>
    <path d="${CREST}" fill="url(#${u}m)" stroke="#0c0d12" stroke-width=".8"/>
    <path d="${CREST}" transform="${inset(.96)}" fill="none" stroke="#fff" stroke-opacity=".4" stroke-width=".9"/>
    <path d="${CREST}" transform="${inset(.89)}" fill="none" stroke="url(#${u}a)" stroke-width="1.9"/>
    <circle cx="50" cy="47" r="32.4" fill="url(#${u}a)" stroke="#0c0d12" stroke-width=".8"/>
    <circle cx="50" cy="47" r="29.6" fill="url(#${u}e)"/>
    <g transform="translate(50 47)">${raw(SCENES[scene]())}</g>
    <circle cx="50" cy="47" r="29" fill="none" stroke="url(#${u}s)" stroke-width="1.8"/>
    <rect x="23.5" y="72.5" width="53" height="19.5" rx="6.5" fill="#15161b" stroke="url(#${u}a)" stroke-width="2.2"/>
    <text x="50" y="87.2" text-anchor="middle" font-size="13.8" font-weight="800" letter-spacing=".5" fill="#fff" class="ff-inherit">
      ${year}
    </text>`;
};
/** El gris de un color (#rgb o #rrggbb): según su luz, del 28 al 128 de 255. @param {string} c */
const greyTone = c => {
  const v = parseInt(c.length == 4 ? c.slice(1).replace(/./g, '$&$&') : c.slice(1), 16);
  const light = .3 * (v >> 16) + .59 * (v >> 8 & 255) + .11 * (v & 255);
  const g = Math.round(28 + light * .39);
  return '#' + ((g << 16) + (g + 1 << 8) + g + 6).toString(16);
};
/** La medalla de un logro (los de extras/achievements o, con su año, los de exclusivos.js: «nav26»), de `size` px. `on`: conseguida.
    @param {string} id @param {number} size @param {boolean} on @returns {string} */
export const medalArt = (id, size, on) => {
  const u = 'mt' + ++medalCount;
  const special = SPECIAL_LOOKS[id.slice(0, 3)];
  const svg = html`
    <svg class="medal" viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true">
      ${special ? specialMedal(u, special, '20' + id.slice(3)) : steadyMedal(u, MEDAL_LOOKS[id] || MEDAL_LOOKS.e1)}
    </svg>`;
  return on ? svg : raw(String(svg).replace(/#(?:[0-9a-f]{6}|[0-9a-f]{3})(?=")/g, greyTone));
};
