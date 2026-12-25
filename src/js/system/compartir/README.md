# Compartir App: el enlace y el código QR (versión de pruebas)

Solo en la versión de pruebas (<https://victorroma01.github.io/Fitflow/pruebas/>), desde el 25-12-2026. El propietario pidió en Perfil, debajo de
Contacto, un apartado «Compartir App» con dos opciones: el enlace de la última versión de la app y un código QR que, al escanearlo, lleve a la página para
entrar o registrarse. La app publicada no cambia.

## Qué se ve

En Perfil, entre Contacto y «Cerrar sesión»:

- **Compartir enlace** abre el «Compartir» del móvil (WhatsApp, Mensajes, correo, AirDrop…) con la dirección de la app. Si se cierra sin mandarlo, no pasa
  nada. Donde no lo hay, como en algunos navegadores de ordenador, se copia y lo dice: «Enlace copiado».
- **Código QR** abre una página con el código en grande y, debajo, la dirección, para quien prefiera escribirla. La otra persona abre la cámara de su móvil, apunta
  y llega a la app. Se ve también sin conexión.

**Los dos llevan a la app publicada**, también desde la versión de pruebas: `https://victorroma01.github.io/Fitflow/`, que es siempre su última versión. Quien no
tiene la sesión abierta llega a «Entrar / Crear cuenta»; quien la tiene, a la app.

## El código

Un QR es un texto escrito en cuadros: la cámara lee la dirección y la abre. No pasa por ninguna otra web ni caduca, y no se sabe quién lo escanea.

- **Va ya calculado** (`qr.js`), porque la dirección es siempre la misma. Lo hace `tools/qr.js`, sin dependencias, con la norma ISO/IEC 18004.
- **Se lee aunque falte un trozo.** Lleva la corrección de errores más alta, que recupera casi un tercio. Por eso puede llevar el logo en el centro, que tapa
  nueve cuadros de lado: en el peor caso, 4 bytes de los 11 que se pueden corregir en cada bloque.
- **Se dibuja tal cual**: cuadros sin redondear, oscuros sobre blanco con cualquier color de acento, y los cuatro de margen que pide la norma. Con las esquinas
  redondeadas quedaba más vistoso, pero uno de los tres lectores con los que se probó dejaba de leerlo.

**Si un día cambia la dirección** (un dominio propio, por ejemplo): `node tools/qr.js https://la-nueva/`. Escribe la dirección y su código, y con eso cambian las dos
opciones. Los códigos ya impresos seguirán llevando a la de antes, así que conviene no imprimir ninguno hasta tener la definitiva.

## Cómo funciona por dentro

| Archivo | Qué |
| --- | --- |
| `index.js` | La tarjeta (`shareCard`, que pide `profile/perfil`), la página del código (`A.openAppCode`) y compartir (`A.shareApp`). |
| `qr.js` | La dirección (`APP_URL`) y las filas del código (`QR_ROWS`). Lo escribe `tools/qr.js`: no se edita a mano. |
| `src/css/pruebas/compartir.css` | El papel blanco del código. |
| `src/js/i18n/en-compartir.js` | El inglés. |
| `pruebas/compartir.js` | La entrada de la versión de pruebas. No tiene parches. |

El dibujo es un SVG: las filas van en hexadecimal y `qrSquares` las pasa a un solo trazo. El logo es un recorte del que ya lleva la app (`data/photos`, `BRAND_LOGOS`).

`navigator.share` se usa aquí, y no en `system/files` con lo demás que habla con el móvil, porque ese módulo es de la app publicada. `tools/check.js` (la frontera con el
sistema) lo admite mientras tanto.

## Pruebas

- `tests/qr.test.mjs`, sin navegador: un lector escrito aparte, a partir de la norma, lee el código de la app y dice su dirección; con el logo encima queda margen; y con
  textos de hasta 58 letras se lee lo que se escribió.
- `tests/compartir.py`: el apartado, en su sitio; el «Compartir» del móvil, cancelarlo y copiar; que lo que se ve en la pantalla, cuadro a cuadro, es el código, de 320 a 430 px; que la app
  publicada, sin sesión, abre la página para entrar o crear la cuenta; y en inglés.

Con las capturas de la página lo leyeron además tres programas que no son de este proyecto (ZXing, ZBar y OpenCV), también en fotos inventadas: de lejos, torcidas, movidas y con ruido.

Lo que solo hace el sistema se vio el 25-12-2026 con toques de verdad, en un Android 16 y en un iPhone simulados: sale el «Compartir» de cada uno, con el nombre y el enlace. Y el lector de
Apple, el de la cámara del iPhone, lee el código de la captura a cualquier tamaño y girado. **Con la cámara de un móvil de verdad, falta.**

## Cómo volver atrás

Borrar esta carpeta, `src/css/pruebas/compartir.css`, `src/js/i18n/en-compartir.js`, `pruebas/compartir.js`, `tools/qr.js`, `tests/compartir.py` y `tests/qr.test.mjs`. En
`src/js/profile/perfil/index.js`, la línea de `shareCard`; en `tools/check.js`, el permiso para `navigator.share`; y su paso del recorrido (`system/recorrido/pasos.js`).

## Para llevarlo a la app publicada

Con autorización: importar `index.js` en `src/js/main.js`, llevar `shareUrl` a `system/files` y quitar el permiso de `tools/check.js`, y pasar el estilo a `css/99-profile`. Depende de
Perfil ([profile/perfil](../../profile/perfil/README.md)), que tiene que pasar antes o a la vez.
