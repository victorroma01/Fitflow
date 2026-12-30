// qué escenas se pasan (ESCENAS, separadas por comas)
import { adb, wait } from './lib.mjs';
// Chrome en español, como el móvil del propietario: si no, ofrece traducir la página y su aviso tapa lo que se toca
adb('shell am force-stop com.android.chrome'); adb('shell cmd locale set-app-locales com.android.chrome --locales es-ES'); await wait(6000);
for (const s of (process.env.ESCENAS || 'compartir').split(',')) {
  try { await (await import(`./escena-${s}.mjs`)).default(); } catch (e) { console.log('SFA fallo en', s, e && e.stack); }
}
process.exit(0);
