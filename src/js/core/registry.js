/* ═══ core/registry ═══
   Registros de eventos delegados: A (data-a), C (data-c change) y U (data-u input).
   Define: A, C, U, oneAtATime
*/
/* Cada función con interfaz añade sus manejadores junto a su código:  A.nombre=(i,b)=>{…}  ←  data-a="nombre" data-i=i
   A: clic (data-a) · C: cambio de select/checkbox (data-c) · U: escritura en inputs (data-u). Una clave no puede definirse dos veces
   (tools/check.js lo comprueba). Estas tres const deben ser lo primero que se carga después de core/util. */
/** Clic (data-a): cada uno recibe el número de data-i y el elemento pulsado (y desde el código, lo que haga falta).
    @type {Record<string, (...args: any[]) => any>} */
export const A = {};
/** Cambio (data-c): el campo que ha cambiado. @type {Record<string, (...args: any[]) => any>} */
export const C = {};
/** Escritura (data-u): el campo en el que se escribe. @type {Record<string, (...args: any[]) => any>} */
export const U = {};
/** Una acción que tarda en contestar (con mala conexión, varios segundos): mientras la anterior no ha acabado, otro toque no la empieza
    otra vez. @template {(...args: any[]) => any} F @param {F} f @returns {F} */
export const oneAtATime = f => {
  /** @type {Promise<any> | null} */
  let going = null;
  return /** @type {F} */ ((/** @type {any[]} */ ...a) => going || (going = Promise.resolve(f(...a)).finally(() => {
    going = null;
  })));
};
