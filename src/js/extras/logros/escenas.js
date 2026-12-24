/* ═══ extras/logros/escenas ═══
   Versión de pruebas: el dibujo de cada medalla exclusiva (medallas.js, specialMedal), a color y en un círculo de radio 29 alrededor de
   (0, 0); la placa con el año tapa lo que quede por debajo de y = 25. El estilo es el mismo en todas: formas limpias en dos tonos, la
   izquierda a la luz y la derecha en sombra. El propietario descartó dos antes (24-12-2026): uno más amable y otro, con púas, demasiado
   agresivo. Son funciones para no montar ninguna hasta que se pide.
   Define: plane, halves, goldStar, dots, beams, SCENES
*/
import { num1, pointText, polar, starPoints } from './trazos.js';
/** Un trazado de un solo color. @param {string} fill @param {string} d */
const plane = (fill, d) => `<path d="${d}z" fill="${fill}"/>`;
/** Lo mismo a los dos lados, en dos tonos: `d` es la mitad izquierda. @param {string} light @param {string} dark @param {string} d */
const halves = (light, dark, d) => plane(light, d) + `<g transform="scale(-1 1)">${plane(dark, d)}</g>`;
/** Una estrella de oro de cinco puntas, tallada. @param {number} x @param {number} y @param {number} r */
const goldStar = (x, y, r) => starPoints(5, r, r * .42, x, y).map((p, i, all) => `<path d="M${x} ${y}L${pointText(p)}L${pointText(all[(i + 1) % 10])}z" fill="${i % 2 ? '#e8a419' : '#fff0a8'}"/>`).join('');
/** Puntos: [x, y, radio]. @param {string} fill @param {number[][]} list */
const dots = (fill, list) => `<g fill="${fill}">${list.map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="${p[2]}"/>`).join('')}</g>`;
/** Los rayos de un sol o de un fuego artificial, como trazos redondeados.
    @param {number} x @param {number} y @param {number} n @param {number} r1 @param {number} r2 @param {number} r3 los cortos @param {string} color @param {number} w */
const beams = (x, y, n, r1, r2, r3, color, w) => `<path d="${Array.from({ length: n }, (_, i) => `M${pointText(polar(x, y, r1, i * 360 / n - 90))}L${pointText(polar(x, y, i % 2 ? r3 : r2, i * 360 / n - 90))}`).join('')}" stroke="${color}" stroke-width="${num1(w)}" stroke-linecap="round"/>`;
/** @type {Record<string, () => string>} */
export const SCENES = {
  /* Navidad: el árbol */
  tree: () => dots('#ffffff', [[-21, -7, 1.2], [-14, -18, .9], [20, -10, 1.2], [13, -20, .9], [-23, 5, .9], [23, 4, 1], [-11, -9, .7], [12, -5, .8]])
    + plane('#f4f9ff', 'M-25.8 13.5C-14 9 14 9 25.8 13.5A29.2 29.2 0 0 1-25.8 13.5') + plane('#cfe0f5', 'M4 10.2C12 10.2 20 11.3 25.8 13.5A29.2 29.2 0 0 1 4 29')
    + '<path d="M-2.6 14H0V22H-2.6z" fill="#9c5a33"/><path d="M0 14H2.6V22H0z" fill="#6f3b1e"/>'
    + halves('#2fb868', '#157a41', 'M0-6L-16.5 14C-11 16.6-5 17.3 0 17.3') + halves('#3bcb78', '#1b8e4d', 'M0-13.5L-12.6 3.6C-8.4 5.7-4 6.2 0 6.2') + halves('#4fe08d', '#25a55d', 'M0-20.5L-8.8-7.3C-5.9-5.8-3-5.4 0-5.4')
    + dots('#ffd34d', [[-4.2, -8.8, 1.4], [6.2, 2.3, 1.6], [-9.5, 12, 1.7]]) + dots('#ffffff', [[-6, 2.8, 1.5], [2.5, 12.6, 1.6]]) + dots('#ff7584', [[3.4, -9.8, 1.3], [10.8, 11.6, 1.6]]) + goldStar(0, -22, 5.8),
  /* Nochebuena: la estrella, sobre unas cumbres nevadas */
  comet: () => dots('#ffffff', [[-19, -14, .9], [-12, -21, .7], [-23, -4, .7], [-5, -17, .8], [21, 3, .8], [-9, -5, .6]])
    + plane('#17407c', 'M-25 14.8L-17.5 4-10 13-1.5 4.5 7 15 15 6 25 14.8A29 29 0 0 1-25 14.8') + plane('#0e2c5c', 'M-17.5 4L-10 13-13 24-19 16zM-1.5 4.5L7 15 4 28-3 16zM15 6L25 14.8 20 21 13 16')
    + plane('#ffffff', 'M-17.5 4L-21.4 9.6-18.6 11-16.8 9-14.6 10.8-13.6 8.7zM-1.5 4.5L-5.8 8.8-3.4 11-1.2 9 1.4 11 2.4 9.3zM15 6L10.9 10.6 13.5 12.3 15.3 10.5 17.7 12.3 19.3 9.8')
    + plane('#8fd3ff', 'M6-13.5L-25-1.5 4-9.5') + plane('#d8f0ff', 'M6-12L-20 7 6.5-7')
    + [[8, -27, 5.4, -12.6, 10.6, -12.6], [24, -10, 10.6, -12.6, 10.6, -7.4], [8, 7, 10.6, -7.4, 5.4, -7.4], [-8, -10, 5.4, -7.4, 5.4, -12.6]]
      .map(q => plane('#ffffff', `M8-10L${q[2]} ${q[3]} ${q[0]} ${q[1]}`) + plane('#a9dcff', `M8-10L${q[4]} ${q[5]} ${q[0]} ${q[1]}`)).join(''),
  /* Nochevieja: las doce */
  midnight: () => plane('#ff8fd8', 'M-24-10l3 1-1 3-3-1zM20-18l2.6 1.9-1.9 2.6-2.6-1.9zM23.5 5l2.9.7-.7 2.9-2.9-.7zM-15-22.5l2.9-.6.6 2.9-2.9.6') + plane('#ffd34d', 'M13-24.5l2.5 1.6-1.6 2.5-2.5-1.6zM-26.5 4l2.9-.6.6 2.9-2.9.6zM24.5-8.5l2.5 1.5-1.5 2.5-2.5-1.5') + dots('#8fe3ff', [[-19.5, -16.5, 1.4], [-26, -2.5, 1.2], [5, -26, 1.3], [23, -12.5, 1.2], [24, 12, 1.2]])
    + '<circle r="20" fill="#ffd65c"/><path d="M0-20A20 20 0 0 1 0 20z" fill="#d1920f"/><circle r="16.3" fill="#fffaf0"/><path d="M0-16.3A16.3 16.3 0 0 1 0 16.3z" fill="#e9dfee"/>'
    + Array.from({ length: 12 }, (_, i) => `<path d="M${pointText(polar(0, 0, i % 3 ? 13.3 : 11.8, i * 30))}L${pointText(polar(0, 0, 14.6, i * 30))}" stroke="${i % 3 ? '#8a7a9c' : '#2d1250'}" stroke-width="${i % 3 ? 1.2 : 2.2}" stroke-linecap="round"/>`).join('')
    + '<path d="M0 1L-1.3-12" stroke="#c22f9f" stroke-width="2" stroke-linecap="round"/><path d="M0 1V-8.5" stroke="#2d1250" stroke-width="3" stroke-linecap="round"/><circle cy=".8" r="2.5" fill="#2d1250"/>',
  /* Año Nuevo: el día 1, entre fuegos artificiales */
  first: () => beams(0, -3, 20, 12, 25, 19, '#ffd04a', 1.9) + beams(0, -3, 20, 8, 15, 11, '#fff3c4', 1.5) + dots('#ff8fa8', [[-22, -13, 1.5], [21, -15, 1.5], [-24, 6, 1.3]]) + dots('#8fd3ff', [[23.5, 4, 1.5], [-14, -23, 1.3], [14, -24, 1.3]])
    + '<path d="M-9-9.5L.5-20H7.5V12.5H12.5V21H-10.5V12.5H-2.8V-8.5L-6.5-5.2z" fill="#0d1040" stroke="#0d1040" stroke-width="5" stroke-linejoin="round"/>'
    + plane('#ffffff', 'M-9-9.5L.5-20H7.5V12.5H12.5V21H-10.5V12.5H-2.8V-8.5L-6.5-5.2') + plane('#c3cdf0', 'M2.4-20H7.5V12.5H12.5V21H2.4'),
  /* Reyes: la corona */
  crown: () => dots('#ffffff', [[-16, -19, 1.1], [16, -19, 1.1], [-8, -23.5, .8], [8, -23.5, .8]])
    + halves('#ffd95e', '#e0a01a', 'M0-17L-10.5-1.5-22-9.5-18.5 12H0') + halves('#fff0a8', '#c78410', 'M-22-9.5L-18.5 12H-12.5L-10.5-1.5')
    + halves('#fff6d0', '#f2c14a', 'M-19.5 13H0V20H-18.5A1.5 1.5 0 0 1-20 18.5V14.5A1.5 1.5 0 0 1-19.5 13') + '<path d="M-19.5 12.6H19.5" stroke="#8a5600" stroke-opacity=".5" stroke-width="1.2"/>'
    + `<g stroke="#8a5600" stroke-width=".8">${dots('#ffe07c', [[-22, -11, 2.7], [22, -11, 2.7], [0, -19, 3.2]])}</g>` + plane('#b26bff', 'M0-6L4.2-.5 0 5-4.2-.5') + plane('#e3c6ff', 'M0-6L-4.2-.5H0') + dots('#7429c9', [[-10.5, 16.5, 1.9], [0, 16.5, 2.2], [10.5, 16.5, 1.9]]),
  /* San Valentín: un corazón tallado como una piedra */
  heart: () => plane('#ff8aa3', 'M0-7L-8.5-17-10.5-3.5') + plane('#ffc2cf', 'M-8.5-17L-17-15.5-10.5-3.5') + plane('#ff6786', 'M-17-15.5L-22.5-6.5-10.5-3.5') + plane('#e02b56', 'M-22.5-6.5L-18.5 4.5-10.5-3.5') + plane('#b81640', 'M-18.5 4.5L0 22V5L-10.5-3.5') + plane('#ff3f69', 'M0-7L-10.5-3.5 0 5')
    + plane('#f04a71', 'M0-7L8.5-17 10.5-3.5') + plane('#ff8aa3', 'M8.5-17L17-15.5 10.5-3.5') + plane('#d62850', 'M17-15.5L22.5-6.5 10.5-3.5') + plane('#a81239', 'M22.5-6.5L18.5 4.5 10.5-3.5') + plane('#800928', 'M18.5 4.5L0 22V5L10.5-3.5') + plane('#c41e49', 'M0-7L10.5-3.5 0 5')
    + plane('#ffffff', 'M20-24l1.2 2.8 2.8 1.2-2.8 1.2-1.2 2.8-1.2-2.8-2.8-1.2 2.8-1.2zM-23 8l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9'),
  /* el 29 de febrero, en su hoja del calendario */
  leap: () => '<rect x="-17.5" y="-16" width="35" height="37" rx="5" fill="#ffffff"/><path d="M0-16H12.5A5 5 0 0 1 17.5-11V16A5 5 0 0 1 12.5 21H0z" fill="#dcecee"/><path d="M-12.5-16H0V-6H-17.5V-11A5 5 0 0 1-12.5-16z" fill="#ff6b78"/><path d="M0-16H12.5A5 5 0 0 1 17.5-11V-6H0z" fill="#d93f50"/>'
    + '<path d="M-9-20V-12.5M9-20V-12.5" stroke="#032c2e" stroke-width="4.2" stroke-linecap="round"/><path d="M-9-20V-12.5M9-20V-12.5" stroke="#cffff8" stroke-width="2" stroke-linecap="round"/><text y="14" text-anchor="middle" font-size="21" font-weight="800" fill="#0b4a4c" class="ff-inherit">29</text>',
  /* Primavera: una flor abierta */
  blossom: () => halves('#7fd45a', '#4aa336', 'M-3 11C-9 4.5-17 4-24.5 7.5-20 15-11.5 17.5-3 14') + '<path d="M0 4V28" stroke="#3a8a2a" stroke-width="3" stroke-linecap="round"/>'
    + [0, 1, 2, 3, 4].map(i => `<g transform="translate(0 -5) rotate(${i * 72})">${halves('#ffc0da', '#f27cb0', 'M0 0C-9.5-4.5-11-14-5-19-3.2-20.5-1.2-19.7 0-17.5')}</g>`).join('') + '<circle cy="-5" r="5" fill="#ffd95e"/><path d="M0-10A5 5 0 0 1 0 0z" fill="#e8a419"/>' + dots('#8a5600', [[-1.8, -6.5, .7], [1.7, -6.3, .7], [0, -3.3, .7]]),
  /* el Día del Deporte: la antorcha */
  torch: () => plane('#ff8a2b', 'M3-27C5-19 14.5-14 14.5-4.5 14.5 1.5 9 4.5 0 4.5S-14.5 1.5-14.5-4.5C-14.5-10-11.5-13-9.5-17-8.6-14.3-7.2-12.8-5.3-12.1-5-17.5-2-23 3-27') + plane('#ffc83d', 'M1.5-17C2.7-12 9-10 9-4 9 0 5.5 3 0 3S-8.5 0-8.5-3.5C-8.5-6.8-6.6-8.8-5.3-11.4-4.7-9.7-3.8-8.7-2.5-8.3-1.7-11.5-.6-14.3 1.5-17') + plane('#fff6d0', 'M.5-7.5C1.3-5 4-3.8 4-1 4 1 2.3 2.5 0 2.5S-4 1.2-4-.7C-4-2.5-2.7-3.5-2.1-4.8-1.7-3.9-1.2-3.5-.5-3.3-.7-4.8-.2-6.1.5-7.5')
    + halves('#ffffff', '#aebbd0', 'M0 3.5H-13C-14.5 3.5-15.2 4.7-14.7 6L-13.7 8.5C-13.4 9.4-12.7 10-11.7 10H0') + halves('#ffd95e', '#c98a12', 'M0 10H-9L-4 29H0') + '<path d="M-7.9 14.5H7.9M-6.7 19H6.7" stroke="#7a4a00" stroke-opacity=".45" stroke-width="1.3"/>',
  /* el Día del Trabajo: el martillo y el yunque */
  anvil: () => '<path d="M-7-5L-15-10M-3-9L-8-18M3-11L3-21" stroke="#ffc83d" stroke-width="2.2" stroke-linecap="round"/>' + dots('#ffe9a8', [[-18.5, -14, 1.2], [-11, -22, 1.2], [-20, -5, 1.1]])
    + plane('#f0f3f8', 'M-25 3.5C-20 1-15-1-11-1H17.5C18.9-1 20-.1 20 1.3V3.5') + plane('#a3adbf', 'M-25 3.5H20V6.5C15 8.5 10 9 8.5 11.5H-7.5C-11 9-18 8.5-25 3.5') + plane('#6b7486', 'M-7.5 11.5H8.5C8 14.5 8.5 16.5 11 18.5H-10C-7.5 16.5-7 14.5-7.5 11.5') + plane('#c6cedb', 'M-13 18.5H14V25H-13') + plane('#7f899c', 'M1 18.5H14V25H1') + plane('#8992a4', 'M1 3.5H20V6.5C15 8.5 10 9 8.5 11.5H1')
    + '<g transform="translate(2.5 -3) rotate(40)"><rect x="-2" y="-25" width="4" height="18" rx="1.8" fill="#d08a45"/><path d="M0-25A2 1.8 0 0 1 2-23.2V-7H0z" fill="#965820"/><rect x="-9.5" y="-10.5" width="19" height="10.5" rx="2.6" fill="#ffffff"/><path d="M0-10.5H6.9A2.6 2.6 0 0 1 9.5-7.9V-2.6A2.6 2.6 0 0 1 6.9 0H0z" fill="#a3adbf"/></g>',
  /* San Juan: la hoguera */
  bonfire: () => dots('#ffd34d', [[-13, -13, 1.1], [15, -11, 1.3], [10, -19.5, 1], [20, -2, 1], [-20, -3, 1]]) + dots('#ffffff', [[-20, -14, .8], [21, -15, .8], [-8, -23, .7]])
    + plane('#ff6a2b', 'M3-23C5-14 16-9 16 4 16 13 9 18 0 18S-16 13-16 4C-16-2.5-12-5.5-9.5-10.5-8.5-7.3-7-5.3-4.7-4.5-5.5-12-2-19 3-23') + plane('#ffb02e', 'M1.5-11.5C3-5.5 10.5-3 10.5 5.5 10.5 12.5 6 17 0 17S-10.5 12.5-10.5 6.5C-10.5 2.5-8.2 0-6.5-3.3-5.7-1.2-4.5.1-2.9.6-2.5-4-1-8.5 1.5-11.5') + plane('#fff3b0', 'M.5-1.5C1.5 2 5.5 3.5 5.5 8.5 5.5 13 3 16 0 16S-5.5 13.5-5.5 9.7C-5.5 7-4 5.2-3.2 3.2-2.7 4.5-2 5.3-1 5.6-1.3 2.8-.7.5.5-1.5')
    + '<g stroke-linecap="round"><path d="M17 22.5L-15 13.5" stroke="#6f3b1e" stroke-width="5.6"/><path d="M-17 22.5L15 13.5" stroke="#a8622f" stroke-width="5.6"/><path d="M-16.5 21.2L14.5 12.5" stroke="#d9935a" stroke-width="1.7"/></g>',
  /* Pleno verano: el sol sobre el mar */
  sun: () => beams(0, 1, 24, 18.5, 25.5, 22, '#fff3b0', 2.2) + '<circle cy="1" r="14.5" fill="#fff0a0"/><path d="M0-13.5A14.5 14.5 0 0 1 0 15.5z" fill="#ffd02e"/>'
    + plane('#2bb6dd', 'M-28.8 5C-24.5 2-20.5 2-16.5 5S-9 8-5 5 3 2 7 5 14.5 8 18.5 5 25 2.5 28.5 4.5A29 29 0 0 1-28.8 5') + plane('#0f7fb0', 'M-27.5 11.5C-23.5 9-20 9-16.5 11.5S-9 14-5 11.5 3 9 7 11.5 14.5 14 18.5 11.5 24.5 9.5 27.3 11A29 29 0 0 1-27.5 11.5') + plane('#0a5f8c', 'M-24.5 18C-21 16-18.5 16-16 18S-9 20-5 18 3 16 7 18 14.5 20 18.5 18 22.5 16.8 24.3 17.3A29 29 0 0 1-24.5 18')
    + '<path d="M-26 5.5C-23 4-19.5 4-16.8 6.2M-3 5.2C0 3.7 3.5 3.7 6 5.9M19.5 5.6C22 4.3 24.5 4 27 4.9" fill="none" stroke="#d6f6ff" stroke-width="1.3" stroke-linecap="round"/>',
  /* Halloween: la calabaza, con la luna detrás */
  pumpkin: () => '<circle cx="13" cy="-13" r="10.5" fill="#fff1cf"/><path d="M13-23.5A10.5 10.5 0 0 1 13-2.5z" fill="#e8d3a0"/>' + plane('#6ea82e', 'M-2.5-6C-3-10.5-1.5-13.5 3-15L5-11.5C2.5-10.5 2-8.5 2-6')
    + halves('#f0801f', '#c25208', 'M-3-6.5C-15-11.5-24-3-24 7S-16 23.5-4 22') + halves('#ff9a3c', '#de6a12', 'M0-7.5C-9-11.5-14.5-2-14.5 8S-8.5 24 0 22.8') + halves('#ffb466', '#f58a2b', 'M0-7.5C-4-5.5-5.5 0-5.5 8S-4 21.5 0 22.8')
    + '<g fill="#ffe96b" stroke="#4a1a00" stroke-width="1.8" stroke-linejoin="round"><path d="M-15 1.5L-4.5 5-11.5 8.5zM15 1.5L4.5 5 11.5 8.5zM-14.5 12C-8 15 8 15 14.5 12 13 18 9 20.3 6 20.7L3.7 17.7.3 21-3.5 17.8-6.5 20.6C-10 20-13.3 17.5-14.5 12z"/></g>',
  /* el aniversario: dos mancuernas cruzadas y una estrella */
  bars: () => [36, -36].map(a => `<g transform="rotate(${a})"><path d="M-25-2H25V2H-25zM-20.7-7.5H-15.7V-11H-10.5V11H-15.7V7.5H-20.7zM20.7-7.5H15.7V-11H10.5V11H15.7V7.5H20.7z" fill="#141b58" stroke="#141b58" stroke-width="2.6" stroke-linejoin="round"/><rect x="-25" y="-2" width="50" height="4" rx="1.8" fill="#dfe5f0"/><path d="M-25 0H25V.2A1.8 1.8 0 0 1 23.2 2H-23.2A1.8 1.8 0 0 1-25 .2z" fill="#8f9ab0"/>${[1, -1].map(k => `<g transform="scale(${k} 1)"><rect x="10.5" y="-11" width="5.2" height="22" rx="2" fill="#ffffff"/><path d="M13.1-11H13.7A2 2 0 0 1 15.7-9V9A2 2 0 0 1 13.7 11H13.1z" fill="#a3adbf"/><rect x="16.5" y="-7.5" width="4.2" height="15" rx="1.7" fill="#e6ebf3"/><path d="M18.6-7.5H19A1.7 1.7 0 0 1 20.7-5.8V5.8A1.7 1.7 0 0 1 19 7.5H18.6z" fill="#8f9ab0"/></g>`).join('')}</g>`).join('')
    + `<path d="M${starPoints(5, 11, 4.7, 0, -.5).map(pointText).join('L')}z" fill="#0d1240" stroke="#0d1240" stroke-width="3" stroke-linejoin="round"/>` + goldStar(0, -.5, 11)
};
