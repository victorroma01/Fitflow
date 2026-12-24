/* ═══ extras/logros/trazos ═══
   Versión de pruebas: la geometría de las medallas (medallas.js y dibujos.js). Todo devuelve texto para el atributo `d` de un trazado
   SVG, con un decimal: a 100 unidades por medalla, más no se nota y ocupa.
   Define: num1, polar, pointText, softPolygon, sharpPolygon, starPoints
*/
/** Un número con un decimal como mucho. @param {number} v */
export const num1 = v => String(Math.round(v * 10) / 10);
/** El punto que está a `r` de (cx, cy) en el ángulo `a`, en grados: 0 es la derecha y 90, abajo.
    @param {number} cx @param {number} cy @param {number} r @param {number} a @returns {[number, number]} */
export const polar = (cx, cy, r, a) => [cx + r * Math.cos(a * Math.PI / 180), cy + r * Math.sin(a * Math.PI / 180)];
/** «x y». @param {number[]} p */
export const pointText = p => p.map(num1).join(' ');
/** Un polígono con las esquinas redondeadas; `q`, qué parte de cada lado se lleva la curva.
    @param {number[][]} pts @param {number} q */
export const softPolygon = (pts, q) => pts.map((p, i) => {
  const before = pts[(i + pts.length - 1) % pts.length];
  const after = pts[(i + 1) % pts.length];
  const towards = (/** @type {number[]} */ o) => pointText([p[0] + (o[0] - p[0]) * q, p[1] + (o[1] - p[1]) * q]);
  return `${i ? 'L' : 'M'}${towards(before)}Q${pointText(p)} ${towards(after)}`;
}).join('') + 'z';
/** El mismo, con las esquinas vivas. @param {number[][]} pts */
export const sharpPolygon = pts => pts.map((p, i) => (i ? 'L' : 'M') + pointText(p)).join('') + 'z';
/** Los vértices de una estrella de `n` puntas, de radio `r1` por fuera y `r2` por dentro; la primera, en el ángulo `a0`.
    @param {number} n @param {number} r1 @param {number} r2 @param {number} cx @param {number} cy @param {number} [a0] */
export const starPoints = (n, r1, r2, cx, cy, a0 = -90) => Array.from({ length: 2 * n }, (_, i) => polar(cx, cy, i % 2 ? r2 : r1, a0 + i * 180 / n));
