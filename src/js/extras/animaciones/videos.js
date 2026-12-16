/* ═══ extras/animaciones/videos ═══
   Solo en la versión de pruebas (README.md). Los vídeos de las animaciones, en el móvil: el que se ve por primera vez se
   descarga una vez y se guarda (IndexedDB, base «ffanim», como las miniaturas de las figuras en «fffig»: extras/pictures); la
   siguiente vez sale de ahí, sin gastar datos. Se guardan sus bytes (no un Blob: Safari ha fallado al guardarlos en
   IndexedDB) y, aparte, cuándo se vio cada uno: con más de MAX, se borran los que llevan más tiempo sin verse. El nombre de
   cada vídeo lleva su huella (tools/animaciones.py), así que lo guardado nunca se queda viejo. Son vídeos de la librería,
   iguales para cualquiera (no son datos de nadie): no se borran al cerrar la sesión.
   Sin IndexedDB, o si falla, el vídeo se reproduce desde su dirección, como cualquier archivo (y lo guarda el navegador).
   Define: MAX, animDb, trim, videoSource
*/
import { hasIdb, idbStore } from '../../core/idb.js';
/* los vídeos que se guardan como mucho (unos 130 KB cada uno: unos 20 MB) */
const MAX = 150;
/* v: los bytes de cada vídeo; u: cuándo se vio por última vez (las dos, por el nombre de su archivo) */
const animDb = idbStore('ffanim', { v: null, u: null });
/* con más de MAX guardados, se borran los que llevan más tiempo sin verse */
const trim = () => animDb('u', 'readonly', st => [st.getAllKeys(), st.getAll()]).then(([keys, times]) => {
  if (keys.length <= MAX)
    return null;
  const old = keys.map((/** @type {any} */ k, /** @type {number} */ i) => [k, times[i]]).sort((a, b) => a[1] - b[1]).slice(0, keys.length - MAX).map(x => x[0]);
  return Promise.all([animDb('v', 'readwrite', st => old.map(k => st.delete(k))), animDb('u', 'readwrite', st => old.map(k => st.delete(k)))]);
}).catch(() => null);
/** De dónde se reproduce el vídeo `src` (media/ejercicios/…): url, una dirección blob: con sus bytes guardados (blob: true;
    quien la usa la suelta con URL.revokeObjectURL) o, si no se pueden guardar, la suya. No falla: sin conexión y sin el vídeo
    guardado, da la suya, que tampoco cargará (y se queda la portada).
    @param {string} src
    @returns {Promise<{ url: string, blob: boolean }>} */
export const videoSource = async (src) => {
  if (!hasIdb())
    return { url: src, blob: false };
  const key = src.slice(src.lastIndexOf('/') + 1);
  try {
    /** @type {ArrayBuffer | undefined} */
    let bytes = await animDb('v', 'readonly', st => st.get(key));
    if (!bytes) {
      const r = await fetch(src);
      if (!r.ok)
        return { url: src, blob: false };
      bytes = await r.arrayBuffer();
      const saved = /** @type {ArrayBuffer} */ (bytes);
      animDb('v', 'readwrite', st => st.put(saved, key)).then(trim, () => null);
    }
    animDb('u', 'readwrite', st => st.put(Date.now(), key)).catch(() => null);
    return { url: URL.createObjectURL(new Blob([/** @type {ArrayBuffer} */ (bytes)], { type: 'video/mp4' })), blob: true };
  }
  catch (e) {
    return { url: src, blob: false };
  }
};
