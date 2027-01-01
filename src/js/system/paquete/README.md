# Cómo se abre y cómo se pone al día la versión de pruebas

Solo en la versión de pruebas (<https://victorroma01.github.io/Fitflow/pruebas/>), desde el 01-01-2027. Viene de la revisión
general que pidió el propietario ese día: que la app vaya más rápida y más robusta en el iPhone y en Android. La app publicada no
cambia.

## Qué había y qué hay

Hasta entonces la versión de pruebas era **una sola página** de 2,3 MB, con todo el código dentro. El móvil la leía entera en cada
apertura, también lo que casi nunca se usa, y sin conexión no abría. Ahora va en **el mismo formato que la app publicada**:

- **Partida en archivos** (`js/`, módulos con un nombre que cambia con su contenido). Al abrir se carga lo que hace falta (unos
  850 KB, 390 comprimidos) y el resto (1,2 MB), al usarlo.
- **Con su propio service worker** (`sw.js`): guarda la página y todo su código, la abre al momento y también sin conexión.

Lo que se gana, medido con el procesador cuatro veces más lento y 1,3 MB de datos, está en
[rendimiento.md](../../../../docs/tecnica/rendimiento.md#la-versión-de-pruebas-partida-en-archivos-el-01-01-2027).

Es además la forma en la que se publicará: lo que se prueba aquí se descarga, se guarda y se pone al día como en la app de verdad.

## De qué se encarga cada parte

| Qué | Dónde |
| --- | --- |
| Compilarla: el código partido, la página, su huella y su service worker | `build.py`, `pruebas_build` |
| El service worker: el de la app publicada (`static/sw.js`) con unos cambios | `pruebas/parches/28-paquete.json`, los de `sw.js` |
| Saber si la página que se ve es la última, y cambiarla por la nueva | `version.js` |
| La cinta «Versión de prueba», cambiarse sola al abrir, y lo que se descarga al usarlo (el inglés y el diagnóstico) | `index.js` |
| Cuándo se registra el service worker, y los iconos y las etiquetas fijos en la página | los parches de `system/updates` |
| El inglés de la versión de pruebas, en un solo archivo | `src/js/i18n/en-pruebas.js`, que junta los diccionarios de sus módulos |
| Comprobarlo | `tests/paquete.py` |

```mermaid
flowchart TD
  A["Se abre /pruebas/"] --> B{"¿Hay una copia<br/>guardada?"}
  B -- no --> C["La página, de la red"] --> D["Con la app ya pintada:<br/>se registra sw.js, que guarda<br/>la página, el código y los iconos"]
  B -- sí --> E["La copia, al momento"]
  E --> F["Por detrás, el service worker<br/>mira si la página ha cambiado"]
  E --> G["La app, ya arrancada, pide version.json"]
  G --> H{"¿Su huella es<br/>la de esta página?"}
  H -- sí --> I["Nada más"]
  H -- no --> J{"¿Se ha tocado<br/>ya algo?"}
  J -- no --> K["Descarga la nueva y<br/>se recarga sola, una vez"]
  J -- sí --> L["La cinta: «Versión<br/>nueva · recargar»"]
```

## La versión nueva

`build.py` da a cada compilación una **huella**: las 10 primeras cifras del SHA-256 de la página y de todo lo que va con ella (el
código, las fotos, las medallas, las animaciones, el manifiesto y el service worker). Es la misma si no cambia nada. Va en la página
(`<meta name="ff-pruebas">`), en `sw.js` y en `version.json`, que se publica a su lado y que siempre se pide a la red.

Con un service worker, lo que se abre es la copia guardada: si se acaba de publicar otra, la primera apertura sería la de antes. Por
eso, al abrir, la app lo mira (`checkPageVersion`) y, si hay otra:

- **Si aún no se ha tocado nada** (ni un toque ni una tecla) y no hay un entreno en marcha, se cambia sola: pide la nueva con
  `?fresh=`, que el service worker guarda con todo su código, espera a que esté escrito lo pendiente (`reloadApp`) y recarga. Una
  sola vez por versión (`sessionStorage`, `ffpr-nueva`): si la web aún reparte la de antes, no da vueltas.
- **Si ya se está usando**, no se interrumpe nada: la cinta dice «Versión nueva · recargar». Lo mismo al volver a la app después de
  un rato (se mira una vez por minuto como mucho) y si se abrió desde un acceso directo del icono (`?a=peso`), cuya pantalla ya se
  ha abierto y no volvería a salir.

Antes de recargar se espera también a lo que acaba de pedir guardar la misma acción (`savesDone`, en `core/persist`, con un parche). `saveState` lo deja para cuando la acción
termine, y hasta entonces `savesDone` no lo contaba: si la misma acción guardaba y recargaba, lo último podía no llegar a escribirse. Ninguna de la app lo hace, pero sí lo
hacía `tools/abrir.py`, y una de cada diez veces abría sin sus datos de prueba (01-01-2027).

El [diagnóstico de Supabase](../supabase/README.md) también mira la versión: con una página vieja lo avisa y no deja empezar la
prueba de concurrencia. Se apunta con `onPageVersion`, y con `pageHeld` dice cuándo hay una prueba en marcha que no se puede cortar.

## El service worker

Es el de la app publicada, [`static/sw.js`](../../../../static/sw.js), con estos cambios. Cada uno es un parche, así que si el
original cambia y uno ya no encaja, la compilación para y lo dice.

- **Su propia caché**, `ff-pruebas-1`. Las cachés son de toda la web (`victorroma01.github.io`), así que solo borra las suyas. La de
  la app publicada (`ff-app-2`) no la toca, salvo para quitar de ella lo que guardó de `/pruebas/` cuando la atendía él: páginas
  viejas, fotos y vídeos que ya no usa nadie y que ocupaban sitio en el móvil.
- **El código no se descarga dos veces.** Su nombre cambia con su contenido: lo que ya está guardado vale, y lo que la página acaba
  de bajar sale de la caché del navegador.
- **Cada foto se comprueba una vez por versión**, no cada vez que se ve: se guarda con la huella de la versión en la que se comprobó
  (cabecera `x-ff`). Las fotos no se descargan al instalarse: se guardan al verlas.
- **Las portadas y las miniaturas de las animaciones** llevan su huella en el nombre: una vez guardadas, no se vuelven a pedir.
- **Los vídeos de las animaciones no se guardan** (son 40 MB, y el móvil los pide por trozos): siempre de la red. Sin conexión se ve
  su portada.

**Convivencia con la publicada.** El service worker de la app publicada tiene un alcance, `/Fitflow/`, que incluye `/pruebas/`. Manda
el más concreto, así que en cuanto el de la versión de pruebas está instalado, la atiende él. Cuando el de la publicada se actualiza
(muy de vez en cuando) borra las cachés que no son suyas, también esta: la siguiente apertura de `/pruebas/` va a la red y la vuelve a
guardar.

**Quien venía de la página única.** Aquella página ya intentaba registrar `sw.js`, que no existía. Al publicarse este, lo instala en la
primera apertura y, en la siguiente, sale la nueva, también si la página vieja la guardaba el service worker de la publicada
(`tests/paquete.py` lo comprueba).

### Si algún día hay que quitarlo

Borrar `sw.js` de la web no basta: los móviles que lo tienen instalado lo seguirían usando. Hay que publicar en su lugar, en
`/pruebas/sw.js`, uno que se quite a sí mismo, y dejarlo un tiempo:

```js
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys())
    if (k.startsWith('ff-pruebas-'))
      await caches.delete(k);
  await self.registration.unregister();
  for (const w of await self.clients.matchAll({ type: 'window' }))
    w.navigate(w.url);
})()));
```

## Lo que se carga al usarlo

Igual que en la app publicada ([`core/lazy`](../../core/lazy.js)): el temporizador WOD, los consejos de los ejercicios, los textos
legales, el análisis, las figuras… Y de la versión de pruebas:

| Qué | Cuándo | Quién lo pide |
| --- | --- | --- |
| El inglés de sus módulos (`i18n/en-pruebas`) | al abrir, solo con la app en inglés | `index.js`, con el de la app (`loadEnglish`) |
| El diagnóstico de Supabase (`system/supabase`) | al tocar la cinta | `index.js` |
| La celebración de las medallas (`extras/logros/fiesta.js`, con su escena y su confeti) | al ganar una o al tocar «Celebrar» | `extras/logros/celebracion.js` |

Un módulo de pruebas que se use poco se carga así: `lazyLoad('nombre', () => import('./modulo.js'))` o, si lo abre un botón,
`lazyAction('nombre', () => import('./modulo.js'), ['accion'])`, las dos de `core/lazy`. Lo cargado se apunta al evaluarse, como los
demás (una acción en `A`, o con una función como `setParty`). `build.py`, los tipos y las comprobaciones siguen también esos
`import('…')`. Hay que pensar qué pasa si no llega (sin conexión y sin tenerlo guardado): `lazyAction` ya lo avisa; con `lazyLoad`,
lo decide quien lo llama. Y no basta con que el `import()` sea dinámico: si otro módulo importa ese archivo de la forma normal, va con
el arranque.
