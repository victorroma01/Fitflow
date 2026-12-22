/* ═══ profile/inicio ═══
   Versión de pruebas (pedido el 17-12-2026): la app se abre siempre en Workout. Lo cuenta su README.md.
   - Al abrirla cuando estaba cerrada, siempre en Workout: core/tabbar (applyStartTab) lo pregunta aquí (openTab), con un parche
     de pruebas/parches/10-inicio.json. Si se abre desde un acceso directo del icono, va a lo suyo, como siempre; y si se vuelve a ella sin
     haberla cerrado, sigue donde estaba.
   - Ajustes ya no tiene «Al abrir la app» (profile/settings, otro parche).
   - Lo guardado no cambia: la pestaña que se eligió en la app publicada (S.startTab) se queda como estaba y ella la sigue
     usando.
   Define: openHooks
*/
const openHooks = globalThis.ffPruebas || (globalThis.ffPruebas = {});
/** La pestaña con la que se abre la app: Workout, la primera de la barra (core/tabbar, TABS). */
openHooks.openTab = () => 0;
