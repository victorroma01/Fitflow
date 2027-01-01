# En Android, como en el iPhone (versión de pruebas)

Solo en la versión de pruebas (<https://victorroma01.github.io/Fitflow/pruebas/>), desde el 25-12-2026. La app se ha hecho mirando sobre todo al iPhone, y el
propietario pidió que vaya igual de bien en los dos. Se mira con el tamaño de un Galaxy S23 (360 × 780). La app publicada no cambia.

## Qué cambia

### «Atrás», las veces que haga falta

El botón «atrás» de Android, y su gesto desde el borde, cierran lo que haya encima, de lo último a lo primero: una ventana, la página de dentro, la de fuera,
la pestaña. Desde Workout, sin nada abierto, sale de la app. Durante un entreno no sale: lo avisa.

Eso ya era así, pero solo la primera vez. Al pulsar «atrás» dos veces seguidas, la segunda salía de la app, también en la publicada.

**Por qué.** Una web solo se entera de «atrás» si tiene una entrada suya en el historial del navegador: al volver a la anterior, en vez de irse, cierra algo
(`core/back`). La app tenía una, y la ponía otra vez después de cada vuelta. Pero si una página añade entradas sin que nadie la haya tocado desde la última
vuelta atrás, Chrome se salta todas las suyas. Lo hace para que una web no pueda atrapar a nadie ([cómo lo explican
ellos](https://chromium.googlesource.com/chromium/src/+/127.0.6533.99/docs/history_manipulation_intervention.md)).

**Cómo va ahora** (`atras.js`). Hay una entrada por cada cosa que «atrás» va a cerrar, y se pone al abrirla, que es cuando se ha tocado la pantalla. Al volver no se añade
nunca ninguna.

- Si se cierra algo con su botón o deslizando, su entrada se quita.
- Debajo hay dos de más, y cinco en un entreno, por si «atrás» abre algo en lugar de cerrarlo (la pregunta antes de perder unos cambios). Cuando no queda nada que
  cerrar se quitan solas, y el siguiente «atrás» sale de la app.
- Si aun así faltara alguna, se pone en cuanto se toca algo, no antes (`tapped`).
- Chrome puede enseñar, mientras se hace el gesto, la pantalla que había al poner cada entrada: es justo la que va a quedar. Entonces la app no la mueve
  otra vez (`hasUAVisualTransition`).
- Tras recargar la página con algo abierto, las que hubiera se quitan.

En el iPhone no se toca el historial, como hasta ahora: no tiene ese botón, y su gesto enseñaría una pantalla vacía (I-20, en [issues.md](../../../../docs/tecnica/issues.md)).

### Se puede instalar

En Chrome, con el menú ⋮ → «Añadir a pantalla de inicio» → «Instalar», queda como una app: a pantalla completa, con su icono y con los accesos directos al mantenerlo pulsado
(Entreno, Nutrición y Peso). La publicada ya se podía; a la de pruebas le faltaba su manifiesto. Lo pone `build.py` (`pruebas_install`), con los iconos de la publicada y otro
nombre, «SF pruebas», para distinguirlas.

Si se quieren las dos en el mismo móvil, **primero la de pruebas**: su dirección está dentro de la de la publicada, y con esa ya instalada Chrome ofrece abrirla en lugar de instalar otra.

### Desplazar

- **Bajar el dedo arriba del todo no recarga la app.** En Chrome para Android es lo normal en cualquier web, y aquí pasaba sin querer, también en medio de un entreno
  (`css/pruebas/android`).
- **Ninguna página espera a la app para empezar a moverse.** Si algo escucha el dedo y puede pararlo, el navegador pregunta antes de desplazar. Lo hacía lo que cierra una ventana
  bajándola (`core/swipe`), en todas las páginas; ahora, solo mientras hay una de esas ventanas. Lo de arrastrar tarjetas ya iba solo en sus listas. Vale también para el
  iPhone.

### Con el teclado abierto

Al tocar un campo, Chrome corre la pantalla para que se vea. Pero lo que va fijo abajo se quedaba justo encima del teclado: la barra de pestañas y, en un entreno, los mandos,
que tapaban las series de debajo. Con el teclado abierto no se ven, y vuelven al cerrarlo (`teclado.js`). El iPhone los deja detrás del teclado.

Los avisos, que salen arriba del todo, se iban con la pantalla: con el campo a media altura, no se veían. Ahora bajan lo que se haya corrido (`noticeDown`, 30-12-2026), también en el
iPhone.

### Al tocar un campo

El navegador entra en un campo al empezar el toque, y el teléfono decide en ese momento lo que hace después. En dos pantallas eso daba problemas, y ahora se entra al acabar el toque
(`campo.js`, 30-12-2026). Vale también para el iPhone:

- en [Registrar cardio](../../workout/cardio/README.md), el propio toque quitaba la marca de lo que había escrito, y Android sacaba encima su menú de copiar y pegar;
- en [«Borrar todos los datos»](../../profile/perfil/README.md), la ventana se encoge al ir a escribir. El iPhone sube la pantalla según dónde está el campo al entrar en él, así
  que tiene que encogerse antes: si no, se quedaba con el título pegado a la barra de estado.

### Los cuadros de texto

Las notas de un ejercicio, los avisos y las respuestas se escribían con letra de máquina de escribir, que es la de serie de un `<textarea>`, y con el tirador de la esquina, que es para el
ratón. Ahora llevan la letra de la app, también en el iPhone, y en Android no sale el tirador (30-12-2026). Los códigos y los informes que se copian siguen con la suya.

### El chat de Contacto

Con el teclado de Android, lo cuenta [su README](../contacto/README.md#el-teclado). Y en un móvil, Intro cambia siempre de línea: para enviar está el botón.

## Y un fallo que salió al mirarlo

En inglés, volver desde una página de dentro (Settings → Account) cerraba también la de fuera, con «atrás» y deslizando el dedo, en cualquier móvil. El botón «←» se buscaba por su
nombre en español. También pasa en la publicada.

## Cómo funciona por dentro

| Archivo | Qué |
| --- | --- |
| `atras.js` | Las entradas del historial y lo que se hace al volver. |
| `teclado.js` | Pone `html.typing` mientras el teclado está abierto, y deja los avisos a la vista. |
| `campo.js` | Entrar en un campo al acabar el toque (`enterAfterTap`). |
| `index.js` | Carga lo demás y pone `html.android`. |
| `src/css/pruebas/android.css` | Lo que solo es de aspecto. |
| `pruebas/android.js` | La entrada de la versión de pruebas. |
| `build.py`, `pruebas_install` | El manifiesto, en los dos idiomas, y sus iconos. |

Los parches (`pruebas/parches/21-android.json`):

- `core/back`: no pone ninguna entrada (`HISTORY_GUARD`); qué cierra «atrás» lo sigue diciendo él (`backTarget`). Y encuentra el «←» también en inglés;
- `core/ui`: lo mismo con el «←», para conservar la página de la que se viene;
- `core/swipe`: lo que baja una ventana con el dedo solo escucha mientras hay una.

Hubo otro, en `system/updates`, para que la app no inventara un manifiesto: desde el 01-01-2027 la página lleva el suyo, como la publicada
([system/paquete](../paquete/README.md)).

## Pruebas

`tests/android.py`, con la pantalla de un S23 (360 × 780): la app publicada, igual; «atrás» seguido, con todo lo que se puede abrir, tras recargar y en un entreno; en inglés; que se puede
instalar; y que nada frena al dedo.

Un navegador de pruebas no se salta las entradas como Chrome en un móvil, así que ahí se comprueba que volver no añade ninguna.

Lo que solo hace el sistema se vio el 25-12-2026 en un Android 16 simulado, con Chrome y toques de verdad:

- «atrás» con el botón y con el gesto, despacio y muy seguido, en un entreno y tras recargar; y que la publicada sale de la app al segundo;
- bajar el dedo arriba del todo;
- los gestos: arrastrar un día, la burbuja de las pestañas, deslizar para volver, bajar una ventana y desplazar;
- el teclado, en el chat y en un entreno, con 62,5 escrito con coma;
- las doce pantallas principales, también con la letra del sistema más grande;
- el recorrido entero, de 33 pasos, aquí y en un Android 14.

**En un teléfono de verdad, falta**, y con Samsung Internet también.

## Cómo volver atrás

Borrar esta carpeta, `src/css/pruebas/android.css`, `pruebas/android.js`, `pruebas/parches/21-android.json` y `tests/android.py`; en `build.py`, `pruebas_install` y lo que la usa; y en
`tools/check.js`, el permiso de `atras.js` para usar el historial.

## Para llevarlo a la app publicada

Con autorización: `atras.js`, en lugar de lo que hace `core/back` con el historial; los otros parches, en sus módulos; y el estilo, a `css/77-experience`. El manifiesto ya lo tiene.
