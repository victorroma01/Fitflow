/* ═══ system/compartir ═══
   Versión de pruebas (pedido el 25-12-2026): «Compartir App», en Perfil, debajo de Contacto, para invitar a otra persona. Lo cuenta su README.md.
   - Compartir enlace: la dirección de la app, por el «Compartir» del móvil. Donde no lo hay, se copia.
   - Código QR: la misma dirección, para escanearla con la cámara de otro móvil.
   Llevan a la app publicada (qr.js, APP_URL), también desde la de pruebas. Quien no tiene la sesión abierta llega a la página para entrar o crear la cuenta.
   Define: shareHooks, qrIcon, QR_LOGO, qrSquares, qrPicture, qrPage, shareUrl  · acciones/registros: 2
*/
import { html } from '../../core/html.js';
import { say } from '../../core/i18n.js';
import { icon } from '../../core/icons.js';
import { A } from '../../core/registry.js';
import { toast } from '../../core/toast.js';
import { fullPage, pgHead } from '../../core/ui.js';
import { BRAND_LOGOS } from '../../data/photos.js';
import { lineIcon, profileRow } from '../../profile/perfil/index.js';
import { copyText } from '../files.js';
import { APP_URL, QR_ROWS } from './qr.js';
import '../../i18n/en-compartir.js';
const shareHooks = globalThis.ffPruebas || (globalThis.ffPruebas = {});
const qrIcon = lineIcon(['M5 4h3.5a1 1 0 0 1 1 1v3.5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z', 'M15.5 4H19a1 1 0 0 1 1 1v3.5a1 1 0 0 1-1 1h-3.5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z', 'M5 14.5h3.5a1 1 0 0 1 1 1V19a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-3.5a1 1 0 0 1 1-1z', 'M14.5 14.5h2.2v2.2M20 14.5v2.2M14.5 20v-.6M20 20h-2.6v-1']);
/** Perfil → Compartir App (profile/perfil lo pide aquí). */
shareHooks.shareCard = () => html`
  <div class="section-label">Compartir App</div>
  <div class="card setting-group">
    ${profileRow(icon('shr', 20), 'Compartir enlace', 'shareApp', { note: 'Por WhatsApp, Mensajes, correo…', act: true })}
    ${profileRow(qrIcon, 'Código QR', 'openAppCode', { note: 'Para escanearlo con otro móvil' })}
  </div>`;
/* el logo del centro: cuántos cuadros de lado se le dejan. Al código no le hacen falta: se lee aunque no se vea casi un tercio (tools/qr.js) */
const QR_LOGO = 9;
/** Los cuadros oscuros, en un solo trazo: los que van seguidos en una fila, de una vez. */
const qrSquares = () => {
  const n = QR_ROWS.length;
  const mid = (n - QR_LOGO) / 2;
  return QR_ROWS.map((row, y) => {
    const dark = parseInt(row, 16).toString(2).padStart(n, '0');
    const seen = y < mid || y >= mid + QR_LOGO ? dark : dark.slice(0, mid) + '0'.repeat(QR_LOGO) + dark.slice(mid + QR_LOGO);
    return [...seen.matchAll(/1+/g)].map(run => `M${run.index} ${y}h${run[0].length}v1h-${run[0].length}z`).join('');
  }).join('');
};
/** El dibujo: los cuadros tal cual, sin redondear nada, que es lo que lee cualquier cámara; alrededor, los cuatro en blanco que pide la norma; y en el
    centro, la S del logo. */
const qrPicture = () => {
  const n = QR_ROWS.length;
  return html`
    <svg class="app-code" viewBox="-4 -4 ${n + 8} ${n + 8}" role="img" aria-label="${say `Código QR con la dirección ${APP_URL}`}">
      <path d="${qrSquares()}" shape-rendering="crispEdges"></path>
      <svg x="${n / 2 - 2.7}" y="${n / 2 - 3.7}" width="5.4" height="7.4" viewBox="29 24 133 182">
        <image href="${BRAND_LOGOS.claro}" width="288" height="288"></image>
      </svg>
    </svg>`;
};
/** La página del código. */
const qrPage = () => html`
  <div id="aqr">
    ${pgHead('Código QR')}
    <p class="muted m-n6-0-14">
      Que la otra persona abra la cámara de su móvil y apunte aquí. Llegará a la página para entrar o crear su cuenta.
    </p>
    ${qrPicture()}
    <p class="muted app-address">${APP_URL.replace(/^https:\/\/|\/$/g, '')}</p>
  </div>`;
/** El «Compartir» del móvil con el enlace: si ha salido, se haya enviado o no. Va aquí, y no en system/files con los demás, porque ese módulo es de la
    app publicada. */
const shareUrl = async () => {
  if (!navigator.share)
    return false;
  try {
    await navigator.share({ title: shareHooks.appName, url: APP_URL });
    return true;
  }
  catch (e) {
    /* se ha cerrado sin mandarlo, o ya estaba abierto (dos toques seguidos) */
    return ['AbortError', 'InvalidStateError'].includes(e && e.name);
  }
};
/* — manejadores (registros A / C / U) — */
A.shareApp = async () => {
  if (!await shareUrl())
    toast(await copyText(APP_URL) ? 'Enlace copiado' : APP_URL);
};
A.openAppCode = () => fullPage(qrPage());
