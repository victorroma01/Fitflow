/* StrataFit · los tipos del guardado por partes y de la sincronización (core/parts, core/persist, cloud/merge, cloud/docs,
   cloud/sync), para el comprobador de tipos (tools/types.js). No es código: no entra en la app. */

/** Las huellas de los elementos de un documento en la última sincronización: { clave del elemento: huella }. */
type Hashes = Record<string, string>;
/** Los elementos de un documento, por su clave: un entreno por su id, un día de comidas por su fecha, el historial de un
    ejercicio por su nombre, cada clave del núcleo. */
type Items = Map<string, any>;
/** Cómo se trata un tipo de documento al juntar lo de dos dispositivos (cloud/merge: KINDS). */
interface DocKind {
  /** el documento, partido en elementos */
  split: (value: any) => Items;
  /** los elementos, otra vez como documento */
  join: (items: Items) => any;
  /** qué hacer con un elemento cambiado en los dos lados */
  both: (local: any, remote: any, localNewer: boolean) => any;
}
/** Lo que se recuerda de un documento sincronizado: su versión en la nube y las huellas de sus elementos (del perfil, solo las huellas). */
interface DocBase {
  r?: string;
  h: Hashes;
}
/** Lo que cloud/sync recuerda de la última sincronización (Store.K.sync). */
interface SyncMeta {
  /** id de este dispositivo */
  dev: string;
  /** de cada documento, lo de DocBase */
  base: Record<string, DocBase>;
  /** cuándo cambió por última vez en el móvil cada tipo de documento (ms) */
  lt: Record<string, number>;
  /** y las preferencias */
  pt: number;
  /** 1 tras entrar: en un conflicto gana la nube */
  fresh: number;
  /** última sincronización completa (ms) */
  last: number;
}
/** El estado guardado, repartido en claves (core/parts: splitState): el texto de cada una y las claves de todas sus partes. */
interface StateSplit {
  out: Record<string, string>;
  keys: string[];
}
/** Un documento leído de Firestore (cloud/firestore): sus campos y su versión (updateTime), para escribir con condición. */
interface RemoteDoc {
  data: Record<string, any>;
  ut: string;
  id?: string;
}
/** Un mensaje del chat de Contacto (versión de pruebas: system/contacto/mensajes): quién lo escribe ('u', el usuario; 'a', la
    administración), su texto y cuándo (ms). */
interface TalkMessage {
  w: string;
  t: string;
  at: number;
}
/** La conversación de una cuenta con la administración, como está en la nube (chats/{uid}), y su versión. */
interface Talk {
  /** el usuario, como firma sus avisos */
  u: string;
  /** del más antiguo al más nuevo */
  m: TalkMessage[];
  /** cuándo fue el último */
  at: number;
  /** quién tiene algo sin leer: 'u', 'a' o '' (nadie) */
  p: string;
  ut: string;
  /** en la lista de la administración, la cuenta */
  uid?: string;
}
/** La conversación que se ve en la página del chat (system/contacto/charla). */
interface TalkState {
  /** de qué cuenta */
  uid: string;
  /** quién la mira: 'u', el usuario; 'a', la administración */
  who: string;
  /** el título de la página y la acción de su «←» */
  title: string;
  back: string;
  /** los mensajes de la nube; null, si aún no hay conversación; undefined, sin leer todavía */
  data: Talk | null | undefined;
  /** cómo va esa primera lectura: 'load', 'ok' o 'err' */
  st: string;
  /** el primer mensaje que se pinta: los de antes, si se piden */
  from: number;
  /** cuántos hay pintados o por encima; null, mientras no se sabe cuántos son */
  shown: number | null;
  /** 1 mientras se envía, y por qué no ha salido lo último */
  busy: number;
  err: string;
  /** lo que envía la administración, hasta que sale */
  out: { t: string; at: number }[];
  /** cuándo se abrió y cuándo pasó algo por última vez (ms) */
  born: number;
  at: number;
  /** cambia con cada cambio de data */
  n: number;
  /** se está preguntando si hay algo nuevo */
  asking: number;
}
/** La sesión de la cuenta en este dispositivo (cloud/session; Store.K.acct). */
interface Account {
  uid: string;
  /** usuario */
  u: string;
  /** token de sesión, token de renovación y cuándo caduca el de sesión (ms) */
  it: string;
  rt: string;
  exp: number;
  /** 1 si la sesión ya no vale y hay que volver a entrar; 2 si es porque la cuenta ya no existe */
  x?: number;
  /** 1 o 2 si hay que cambiar una contraseña temporal */
  mc?: number;
  /** constancia de la aceptación de las condiciones y del consentimiento (cloud/consent) y 1 si aún no ha subido a la nube */
  cs?: Consent;
  csu?: number;
  /** Versión de pruebas, desde el 14-12-2026 (account/correo): em, el correo personal con el que se entra; ev, 1 si está
      confirmado; pe, el que se ha pedido y aún no se ha confirmado; ea, cuándo se dijo «Ahora no» al aviso de añadirlo; pu, el
      usuario del perfil, si no es el que le toca por su correo (una cuenta de antes que lo añadió) */
  em?: string;
  ev?: number;
  pe?: string;
  ea?: number;
  pu?: string;
}
/** Una marca de la constancia: versión del texto, cuándo y, en el consentimiento, su estado (1 dado, 0 retirado; retirado,
    `ga` es cuándo se había dado). */
interface ConsentMark {
  v: string;
  at: number;
  st?: number;
  ga?: number;
}
/** Lo que la cuenta ha aceptado: t, las condiciones de uso; h, el consentimiento para tratar los datos de salud. */
interface Consent {
  t?: ConsentMark;
  h?: ConsentMark;
}
/** El adaptador al que core/store avisa de lo que se guarda (cloud/sync). */
interface RemoteAdapter {
  /** una clave se ha escrito (o borrado: sin valor) */
  changed?: (key: string, value?: string | null) => void;
  /** un guardado ha terminado bien y no queda nada sin escribir */
  saved?: () => void;
}
