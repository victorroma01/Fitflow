/* ═══ extras/logros/dibujos ═══
   Versión de pruebas: lo que va en el centro de las 25 medallas de siempre (medallas.js, steadyMedal), del metal de cada una y dibujado
   alrededor de (0, 0), en ±24. Los de las exclusivas, en escenas.js.
   Cada dibujo es [lo macizo, los detalles]: lo macizo se pinta también en negro, un poco más abajo, y así lleva su sombra. `url(#i)` es el
   degradado del metal y `#d`, el tono oscuro del esmalte: los pone medallas.js.
   Define: METAL_ICONS
*/
/** @type {Record<string, [string, string]>} */
export const METAL_ICONS = {
  dumbbell: ['<g transform="rotate(-28)"><path d="M-10-3h20v6h-20zM-15-13.5h2.6a3 3 0 0 1 3 3v21a3 3 0 0 1-3 3H-15a3 3 0 0 1-3-3v-21a3 3 0 0 1 3-3zM12.4-13.5H15a3 3 0 0 1 3 3v21a3 3 0 0 1-3 3h-2.6a3 3 0 0 1-3-3v-21a3 3 0 0 1 3-3zM-22-9h1a2.5 2.5 0 0 1 2.5 2.5v13A2.5 2.5 0 0 1-21 9h-1a2.5 2.5 0 0 1-2.5-2.5v-13A2.5 2.5 0 0 1-22-9zM21-9h1a2.5 2.5 0 0 1 2.5 2.5v13A2.5 2.5 0 0 1 22 9h-1a2.5 2.5 0 0 1-2.5-2.5v-13A2.5 2.5 0 0 1 21-9z"/></g>',
    '<g transform="rotate(-28)" fill="none"><path d="M-5.5-3v6M-1.8-3v6M1.8-3v6M5.5-3v6" stroke="#d" stroke-opacity=".45" stroke-width="1.1"/><path d="M-15.7-10v20M11.7-10v20M-22.3-6v12M20.7-6v12" stroke="#fff" stroke-opacity=".8" stroke-width="1.5" stroke-linecap="round"/></g>'],
  kettle: ['<path d="M-9.5-4.5C-13-15.5-9.5-21 0-21S13-15.5 9.5-4.5" fill="none" stroke="url(#i)" stroke-width="5.6" stroke-linecap="round"/><path d="M-8.5-6.5h17C14.5-2.8 18 2.5 18 8.3c0 5.4-2.5 9.7-6.2 12.2h-23.6C-15.5 18-18 13.7-18 8.3-18 2.5-14.5-2.8-8.5-6.5z"/>',
    '<path d="M-13.5 9.5c-.6-5 1.7-9.3 5.6-11.8" fill="none" stroke="#fff" stroke-opacity=".85" stroke-width="2.2" stroke-linecap="round"/><path d="M0 1l2.2 4.5 5 .7-3.6 3.5.9 5L0 12.3l-4.5 2.4.9-5-3.6-3.5 5-.7z" fill="#d" fill-opacity=".8"/>'],
  flame: ['<path d="M2-24C3.5-14.5 15-9.5 15 5.5 15 15 8.5 22 0 22s-15-6.8-15-16c0-6.3 3.4-10 5.7-14.8 1 3.2 2.6 4.9 4.9 5.7C-5.6-11-2.5-18.5 2-24z"/>',
    '<path d="M1-2.5c1 4.5 7 6.8 7 12.5 0 4.9-3.3 8.5-7.5 8.5S-7 15-7 11c0-3.2 1.8-5.1 3-7.5.6 1.6 1.5 2.5 2.7 2.9C-1.8 3-.9.3 1-2.5z" fill="#d" fill-opacity=".82"/>'],
  trophy: ['<path d="M-12-16.5h-8c0 9 3.7 13.6 10.5 14.6M12-16.5h8c0 9-3.7 13.6-10.5 14.6" fill="none" stroke="url(#i)" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M-13-21.5h26v9.5C13-2.5 7.8 4.5 0 4.5S-13-2.5-13-12zM-2.9 3h5.8v8.5h-5.8zM-10 11h20c1 0 1.7.6 1.9 1.5l1.3 6.5h-26.4l1.3-6.5c.2-.9.9-1.5 1.9-1.5z"/>',
    '<path d="M0-18.3l2.2 4.5 5 .7-3.6 3.5.9 5L0-7l-4.5 2.4.9-5-3.6-3.5 5-.7z" fill="#d" fill-opacity=".8"/><path d="M-9.8-18v6c0 4.5 1.3 8.2 3.4 10.8" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="1.7" stroke-linecap="round"/>'],
  heart: ['<path d="M0 20C-10 12.5-22 4-22-7.5-22-14.8-16.9-20-10.6-20-6-20-2.1-17.5 0-13.5 2.1-17.5 6-20 10.6-20 16.9-20 22-14.8 22-7.5 22 4 10 12.5 0 20z"/>',
    '<path d="M-20.5-1h10l3.8-7.5L-.9 7l4.6-10.5L6-1h14.5" fill="none" stroke="#d" stroke-opacity=".85" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>'],
  shoe: ['<path d="M-22.5 6c-1.2-4.3-1.6-9.2-.9-14.3.3-1.9 2.3-2.6 3.9-1.5 3.6 2.5 7.7 2.3 10.5-.9l4-4.5c1.1-1.2 2.9-1.2 3.9 0L6.6-6c2 2.3 4.5 3.7 7.5 4.3l4.7.9c3.9.8 6 3.2 6.2 6.8z"/><path d="M-22.7 8.8H25c.3 4.5-2.2 7.2-6.5 7.2H7.5L3.3 13.2H-3L-6.5 16h-11c-3.5 0-5.2-2.8-5.2-7.2z"/>',
    '<path d="M-3.3-10.7l4.6 3M-.2-13l4.3 3M-6.4-8l4.6 3" fill="none" stroke="#d" stroke-opacity=".8" stroke-width="1.9" stroke-linecap="round"/><path d="M-20.3-5.5c-.2 2.8 0 5.5.6 8M10.5 2.3h10" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="1.6" stroke-linecap="round"/>'],
  watch: ['<path d="M-4.5-24h9v3.6h-9zM-1.9-21h3.8v5h-3.8z"/><path d="M12.5-14.5l3.6-3.6" fill="none" stroke="url(#i)" stroke-width="4" stroke-linecap="round"/><circle cy="3" r="18"/>',
    '<circle cy="3" r="13.5" fill="#d" fill-opacity=".9"/><path d="M0 3V-8A11 11 0 0 1 9.5 8.5z" fill="#fff" fill-opacity=".35"/><path d="M0-7.5V3l5.8 3.4" fill="none" stroke="url(#i)" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M-10.7 3h1.7M9 3h1.7M0 13.7V12" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="1.5" stroke-linecap="round"/>'],
  cutlery: ['<path d="M-17.5-20.5c0-1.2 2-1.2 2 0v9.5h2.3v-9.5c0-1.2 2.2-1.2 2.2 0v9.5h2.3v-9.5c0-1.2 2-1.2 2 0 .4 4 .6 7 .6 10 0 4-1.7 6.3-4 7.2l1.2 21c.1 1.9-1.1 3.3-3 3.3s-3.1-1.4-3-3.3l1.2-21c-2.3-.9-4-3.2-4-7.2 0-3 .2-6 .2-10zM6.5-20.5c0-1.7 1.6-2.4 2.9-1.2C14.2-17.5 17-11.5 17-3.5c0 4.7-1.8 7.3-4.7 8.3l.7 12.9c.1 1.9-1.2 3.3-3.2 3.3s-3.4-1.4-3.3-3.3z"/>',
    '<path d="M9.5-15.5v18" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="1.5" stroke-linecap="round"/>'],
  tape: ['<path d="M-6 17.5h27c1.4 0 2.5-1.1 2.5-2.5V7.5C23.5 6.1 22.4 5 21 5H-6z"/><circle cx="-6.5" cy="0" r="17.5"/>',
    '<circle cx="-6.5" cy="0" r="10.8" fill="#d" fill-opacity=".88"/><circle cx="-6.5" cy="0" r="4.6" fill="url(#i)"/><path d="M9.5 17.3v-5.3M14 17.3v-3.5M18.5 17.3v-5.3" fill="none" stroke="#d" stroke-opacity=".8" stroke-width="1.8"/><path d="M-20.5-2.5A14.2 14.2 0 0 1-9.5-13.9" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="1.8" stroke-linecap="round"/>'],
  scale: ['<path d="M-11-21h22A10 10 0 0 1 21-11v22a10 10 0 0 1-10 10h-22a10 10 0 0 1-10-10v-22a10 10 0 0 1 10-10z"/>',
    '<path d="M-13-1a13 13 0 0 1 26 0z" fill="#d" fill-opacity=".9"/><path d="M0-2l5.2-7.2" fill="none" stroke="url(#i)" stroke-width="2.7" stroke-linecap="round"/><path d="M-9.7-3.5l1.7.6M-6.4-8.7l1.3 1.3M0-11.3v1.8M9.7-3.5l-1.7.6" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="1.4" stroke-linecap="round"/><path d="M-9.5 8.5h19M-9.5 13.5h19" fill="none" stroke="#d" stroke-opacity=".4" stroke-width="1.9" stroke-linecap="round"/>'],
  lock: ['<path d="M-9.5-2v-7a9.5 9.5 0 0 1 19 0v7" fill="none" stroke="url(#i)" stroke-width="5"/><path d="M-11-4h22a6 6 0 0 1 6 6v13a6 6 0 0 1-6 6h-22a6 6 0 0 1-6-6V2a6 6 0 0 1 6-6z"/>',
    '<path d="M0 3.5a4 4 0 0 1 2.2 7.3l1 4.7h-6.4l1-4.7A4 4 0 0 1 0 3.5z" fill="#d" fill-opacity=".88"/><path d="M-12.5 .5h13" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="1.7" stroke-linecap="round"/>']
};
