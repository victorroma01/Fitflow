/* ═══ nutrition/v5/scan ═══
   Nutrición V5 (solo en la versión de pruebas). «Escanear» (el botón de la derecha del menú +): la cámara y el lector de siempre
   (extras/foods-online: scanCamera, que en la versión de pruebas va desde el arranque), y el código, leído o escrito, se busca en la
   Librería (lookup_food_v1, que resuelve los códigos alternativos) y abre su ficha (library.js: también si no está, si está
   bloqueado o si falla la consulta). El permiso de cámara denegado y un navegador sin cámara los dice el lector de siempre. La
   imagen no sale del móvil: solo se envía el número.
   Define: scanOn, scanView, scanStart, scanStop  · acciones/registros: 2
*/
import { A } from '../../core/registry.js';
import { onSheetClose } from '../../core/ui.js';
import { html } from '../../core/html.js';
import { scanCamera, stopScan } from '../../extras/foods-online.js';
import { libScanFound } from './library.js';
import { st, ui } from './state.js';
/* la cámara está encendida (o encendiéndose) para esta hoja */
let scanOn = false;
/** El escáner: la cámara (#f2v, con su marco), lo que dice (#f2sm) y el código escrito a mano (#f2ean). */
export const scanView = () => html`
  <p class="n5-note">Encuadra el código de barras del envase.</p>
  <div class="scan-view n5-scan"><video id="f2v" playsinline muted autoplay></video><div class="scan-guide"></div></div>
  <p id="f2sm" class="n5-note" role="status">Abriendo la cámara…</p>
  <label class="n5-field" for="f2ean">O escribe el código (8, 12, 13 o 14 cifras)</label>
  <input id="f2ean" inputmode="numeric" autocomplete="off" maxlength="14" placeholder="Por ejemplo 8410000000000" data-enter="n5ScanTyped">
  <button class="primary w-full" data-a="n5ScanTyped">Buscar producto</button>
  <p class="n5-note">Solo se envía el número del código a la Librería. La imagen de la cámara no sale del móvil.</p>`;
/** Enciende la cámara (una vez: si ya lo está, nada). */
export const scanStart = () => {
  if (scanOn || st.view != 'scan' || !document.getElementById('f2v'))
    return;
  scanOn = true;
  scanCamera(libScanFound);
};
/** Apaga la cámara (al salir del escáner, al volver a pintar la hoja y al cerrarla). */
export const scanStop = () => {
  if (!scanOn)
    return;
  scanOn = false;
  stopScan();
};
onSheetClose.push(scanStop);
/* — manejadores (registros A / C / U) — */
A.n5Scan = () => {
  st.item = null;
  st.view = 'scan';
  ui.paint();
};
A.n5ScanTyped = () => libScanFound(String(( /** @type {HTMLInputElement | null} */(document.getElementById('f2ean')) || { value: '' }).value).replace(/\D/g, ''), '');
