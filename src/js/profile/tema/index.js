/* ═══ profile/tema ═══
   Versión de pruebas (pedido el 16-12-2026): solo el tema oscuro. Lo cuenta su README.md.
   - La app se ve siempre en oscuro, tenga el móvil el tema claro o el oscuro: core/state (applyTheme) lo pregunta aquí
     (onlyDark), y Ajustes → Tema y estilo ya no ofrece elegir el tema (profile/settings), con los parches de
     pruebas/parches/09-tema.json. Lo guardado no cambia: el tema que se eligió en la app publicada (S.theme) se queda como estaba y
     ella lo sigue usando.
   - Al cargar, la página ya va en oscuro (data-theme), sin esperar al arranque.
   - El icono de la app, el que queda en la pantalla de inicio al añadirla, sí sigue al tema del móvil: el logo del tema
     oscuro con el móvil en oscuro y el del claro con el móvil en claro, y cambia si el móvil cambia de tema con la app abierta
     (system/updates, que en el archivo único hace el icono al vuelo, lo pide aquí, appIcon, cuando ya se ha cargado todo). El
     móvil fija ese icono al añadir la app y no lo cambia después.
   - El aviso del color de acento ya no habla del tema claro (profile/appearance: accentNote).
   Define: themeHooks, darkQuery
*/
import { say } from '../../core/i18n.js';
import { BRAND_LOGOS } from '../../data/photos.js';
import '../../i18n/en-tema.js';
const themeHooks = globalThis.ffPruebas || (globalThis.ffPruebas = {});
themeHooks.onlyDark = true;
if (typeof document != 'undefined')
  document.documentElement.dataset.theme = 'dark';
/* el tema del móvil (null donde no se puede saber) */
const darkQuery = () => typeof matchMedia == 'function' ? matchMedia('(prefers-color-scheme: dark)') : null;
/** El logo del icono de la app según el tema del móvil; si el móvil cambia de tema, `set` recibe el otro.
    @param {(src: string) => void} set */
themeHooks.appIcon = set => {
  const q = darkQuery();
  if (q && q.addEventListener)
    q.addEventListener('change', () => set(q.matches ? BRAND_LOGOS.oscuro : BRAND_LOGOS.claro));
  return q && q.matches ? BRAND_LOGOS.oscuro : BRAND_LOGOS.claro;
};
/** El aviso del color de acento, sin el tema claro. */
themeHooks.accentNote = () => say `Con «Personalizado» eliges cualquier color: la app ajusta sus tonos para que todo se lea bien sobre el fondo oscuro.`;
