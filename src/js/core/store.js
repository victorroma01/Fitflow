/* ═══ core/store ═══
   Capa de almacenamiento. TODA la persistencia local pasa por aquí: ninguna otra parte del código llama a localStorage.
   Escribe en localStorage del dispositivo y avisa de cada cambio al adaptador de Store.remote: cloud/sync, que sube a
   Firebase las partes del estado que cambian (ver docs/tecnica/backend.md). Las partes grandes del estado viven en IndexedDB
   (core/persist, I-04): core/persist avisa de ellas con Store.note.
   Define: Store
*/
import { LANG_KEY } from './util.js';
import { logError } from './errors.js';
/* Claves que usa la app (y, por tanto, lo único que habría que sincronizar con un servidor):
   app  → estado S: el núcleo (perfil, plan, programas, ajustes, peso…); los entrenos, el historial y las comidas
          van aparte, con claves que empiezan por «ff:» (ff:logs, ff:hist, ff:meals:2026-10…), en IndexedDB (base
          "ffdata") o, si no la hay, aquí (ver core/persist)
   wip  → entreno en curso (para reanudar si se cierra la app)
   pre  → copia automática previa a restaurar una copia de seguridad (permite deshacer)
   rs   → resumen pendiente de mostrar tras restaurar
   err  → registro de errores del dispositivo (core/errors; no se sincroniza)
   bad  → copia del estado que no se pudo leer, apartada antes de empezar de cero (no se sincroniza)
   ver  → última versión de la app abierta en este dispositivo (para enseñar las novedades tras actualizar)
   seen → versión cuyas novedades ya se enseñaron (para no repetirlas)
   inst → versión con la que empezó la app en este dispositivo; si ya tenía una anterior a la 1.0.1, esa (para saber si el icono
          de la pantalla de inicio es el de antes del logo nuevo)
   icon → 1 cuando ya se vio el aviso del icono nuevo del iPhone (system/iconnotice)
   acct → sesión de la cuenta en este dispositivo: usuario, uid y tokens de Firebase (cloud/session; no se sincroniza)
   own  → uid de la cuenta cuyos datos hay en el móvil (si entra otra cuenta, se borran antes: cloud/session)
   sync → estado de la sincronización con Firebase: versión de cada documento y huellas de lo último sincronizado
          (cloud/sync)
   lgn  → intentos fallidos de entrar, para la espera creciente (account/login)
   space → cuándo se avisó por última vez de que queda poco espacio (system/space; no se sincroniza)
   rev  → marca de lo último guardado: cada apertura de la app la cambia al guardar, y así otra pestaña o ventana sabe que lo
          suyo ya no es lo último (core/persist; no se sincroniza)
   gone → 1 justo después de eliminar la cuenta en este dispositivo: al abrirse de nuevo, la app lo dice una vez
          (account/privacy; no se sincroniza)
   lang → idioma elegido en Ajustes para este móvil, 'es' o 'en'; si falta, manda el del móvil. Lo lee core/util al cargar,
          antes que nada (LANG_KEY), y no se sincroniza ni se borra al cerrar sesión: es del dispositivo
   La versión de pruebas guarda además, en ffac, su token de App Check (cloud/appcheck-guardado); en ffchat, lo que se ha escrito en el
   chat de Contacto y aún no ha salido (system/contacto); y en fffails, si deja enviar los fallos de la app y por dónde va (system/errores).
   Ninguno se sincroniza.
   Las copias automáticas viven en IndexedDB (base "ffsnap"; ver system/snapshots). */
export const Store = {
  K: { app: 'ff', wip: 'ffw', pre: 'ffpre', rs: 'ffrs', err: 'fferr', bad: 'ffbad', ver: 'ffver', seen: 'ffseen', inst: 'ffinst', icon: 'fficon', acct: 'ffacct', own: 'ffown', sync: 'ffsync', lgn: 'fflgn', space: 'ffspace', rev: 'ffrev', gone: 'ffgone', lang: LANG_KEY },
  /** @type {RemoteAdapter | null} */
  remote: null,
  /* get/set/del NO capturan errores, igual que localStorage: cada llamador decide qué hacer si falla (sin espacio, modo privado…).
     Con quiet no se avisa a Store.remote (core/persist ya avisó al decidir el cambio) */
  /** @param {string} k */
  get(k) {
    return localStorage.getItem(k);
  },
  /** @param {string} k
      @param {string} v
      @param {any} [quiet] */
  set(k, v, quiet) {
    localStorage.setItem(k, v);
    if (!quiet)
      Store.note(k, v);
  },
  /** @param {string} k
      @param {any} [quiet] */
  del(k, quiet) {
    localStorage.removeItem(k);
    if (!quiet)
      Store.note(k, null);
  },
  /** Claves guardadas que empiezan por `prefix` (las partes del estado: core/persist).
      @param {string} prefix */
  keys(prefix) {
    const out = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k != null && k.startsWith(prefix))
        out.push(k);
    }
    return out;
  },
  /** Aviso a un adaptador remoto (si hay); un fallo del adaptador nunca debe impedir guardar en local.
      @param {string} k
      @param {string | null} v */
  note(k, v) {
    try {
      if (Store.remote && Store.remote.changed)
        Store.remote.changed(k, v);
    }
    catch (e) {
      if (k != Store.K.err && typeof logError == 'function')
        logError('Store.remote', e);
    }
  },
  /* aviso al adaptador de que un guardado ha terminado bien y no queda nada del estado sin escribir en este dispositivo
     (core/persist): lo que esperaba a eso para apuntarse (lo sincronizado, en cloud/sync) ya puede */
  noteSaved() {
    try {
      if (Store.remote && Store.remote.saved)
        Store.remote.saved();
    }
    catch (e) {
      if (typeof logError == 'function')
        logError('Store.remote', e);
    }
  }
};
