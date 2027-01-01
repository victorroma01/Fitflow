# Solo el tema oscuro (versión de pruebas)

Solo en la versión de pruebas (<https://victorroma01.github.io/Fitflow/pruebas/>), desde el 16-12-2026. El propietario pidió
quitar el tema claro: queda solo el oscuro, salvo el icono de la app, que puede ser el claro o el oscuro según el tema del
móvil. La app publicada no cambia.

## Qué se ve

- **La app, siempre en oscuro**, tenga el móvil el tema claro o el oscuro: el fondo, los colores, el logo y el color de la
  barra del sistema (`theme-color`). La página va en oscuro desde que carga.
- **Ajustes → Estilo** (hasta el 17-12, «Tema y estilo») ya no ofrece elegir el tema (Auto, Oscuro, Claro). Siguen el estilo
  (Cristal o Clásico) y el movimiento. La fila de Ajustes dice el estilo elegido, «Cristal» o «Clásico», sin el tema; su
  página se llama Estilo y no repite la etiqueta encima de Cristal y Clásico (pedido el 17-12-2026).
- **El aviso del color de acento** ya no habla del tema claro: «…para que todo se lea bien sobre el fondo oscuro».
- **El icono de la app**, el que queda en la pantalla de inicio al añadirla desde el navegador, sigue al tema del móvil: con el
  móvil en oscuro, el logo del tema oscuro; en claro, el del claro. Si el móvil cambia de tema con la app abierta, cambia con
  él.

**Lo que no se puede hacer en una web.** El iPhone y Android fijan el icono al añadir la app a la pantalla de inicio y no lo
cambian después: el icono que queda es el del tema que tenía el móvil en ese momento. Para que cambie solo, cada vez que el
móvil cambia de tema, hace falta la app de las tiendas (App Store y Google Play), que puede llevar sus dos iconos: el iPhone
usa el oscuro con el modo oscuro (iOS 18) y Android, el icono temático (Android 13).

## Lo guardado no cambia

El tema que se eligió en la app publicada (`S.theme`: automático, oscuro o claro) se queda guardado como estaba, en el móvil y
en la nube. La versión de pruebas no lo usa ni lo cambia, y la app publicada lo sigue usando.

## Cómo funciona por dentro

| Archivo | Qué |
| --- | --- |
| `index.js` | `onlyDark` (la app, en oscuro) y `accentNote` (el aviso del color de acento), en `globalThis.ffPruebas`. Al cargar, pone la página en oscuro y el icono que toca (`homeIcon`), y lo cambia si el móvil cambia de tema. |
| `src/js/i18n/en-tema.js` | El inglés del aviso del color de acento. |
| `pruebas/tema.js` | La entrada de la versión de pruebas. |

Los parches de `pruebas/parches/09-tema.json` (ocho):

- `core/state` (dos): `applyTheme` pone siempre el oscuro con `onlyDark`, sin tocar `S.theme`. El inicio de sesión ya iba
  siempre en oscuro.
- `profile/settings` (tres): trae `globalThis.ffPruebas`; la página, «Estilo», sin elegir el tema; y la fila, «Estilo», con
  «Cristal» o «Clásico».
- `profile/appearance` (tres): el aviso del color de acento, de `accentNote`, y la página Estilo sin la etiqueta «Estilo».

**El icono de la pantalla de inicio** es un archivo que nombra la página (`<link rel="apple-touch-icon">`): `icon-dark-192.png` con el móvil en
oscuro e `icon-180.png` en claro. `homeIcon` solo cambia cuál de los dos. Hasta el 01-01-2027, con la página única, la app lo dibujaba al
abrirse, y hacían falta tres parches en `system/updates`; ahora los dos van al lado de la página, como en la app publicada
([system/paquete](../../system/paquete/README.md)). El manifiesto, que es lo que mira Android, ya lo lleva la página
([system/android](../../system/android/README.md)).

El CSS no cambia: con `data-theme="dark"` ya se ven los colores, el logo y el resto del tema oscuro.

## Pruebas

`tests/tema.py`, en el navegador:

- la app publicada, igual: con el móvil en claro, en claro; los tres temas en Ajustes; el icono, el del tema claro;
- la versión de pruebas, en oscuro con el móvil en claro (el fondo y la barra del sistema), también con el tema claro guardado,
  que no cambia;
- Estilo sin elegir el tema, la fila con el estilo y sin el tema (`tests/perfil.py` la mira a fondo) y el aviso del color
  de acento, también en inglés;
- el icono: el claro con el móvil en claro, el oscuro si pasa a oscuro con la app abierta (uno solo, con su manifiesto) y al
  abrirla con el móvil en oscuro.

## Cómo volver atrás

Borrar esta carpeta, `src/js/i18n/en-tema.js`, `pruebas/tema.js` y `pruebas/parches/09-tema.json`. Lo guardado no ha cambiado: cada
uno vuelve a ver el tema que eligió.

## Para llevarlo a la app publicada

Con autorización:

1. En `core/state`, `applyTheme` con el oscuro siempre, y quitar de `profile/appearance` y `profile/settings` el selector de
   tema; el CSS del tema claro (`[data-theme="light"]` y `prefers-color-scheme: light`) puede quedarse o quitarse.
2. El icono: en la app instalable (`build.py`, `HEAD_TAGS`) el icono de la pestaña ya cambia con el tema del móvil; el de la
   pantalla de inicio (`icon-180.png` y el manifiesto) es uno solo. Con la app de las tiendas, sus dos iconos.
3. Decidir qué pasa con `S.theme`: dejarlo guardado (por si vuelve el tema claro) o quitarlo con una reparación (`core/repair`).
