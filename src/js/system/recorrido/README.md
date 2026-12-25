# El recorrido nuevo (versión de pruebas)

Solo en la versión de pruebas (<https://victorroma01.github.io/Fitflow/pruebas/>), desde el 17-12-2026. El propietario pidió
mejorar el recorrido de la app con todo lo nuevo, más largo y más detallado en cada apartado, fluido y con la opción de
omitirlo en todo momento; el 22-12-2026, optimizarlo. La app publicada sigue con el suyo, de 5 pasos (`system/tour`).

## Qué se ve

Sale una vez por cuenta, como el de antes: la primera vez que se entra, cuando la app está libre, con una bienvenida
(«¿Te enseñamos la app? Son 33 pasos en seis apartados, unos 4 minutos. Puedes omitirlo cuando quieras.»), los seis apartados
y dos botones, «Empezar el recorrido» y «Omitir». En una cuenta nueva, tras la bienvenida con sus datos, empieza directamente.
Contestar lo da por visto (`S.tourSeen`, en las preferencias de la cuenta: no vuelve a salir, tampoco en otro móvil), y se
vuelve a ver en **Ajustes → Ver el recorrido**.

Son seis apartados y treinta y tres pasos (`pasos.js`). Cada paso ilumina una parte de la app y la explica:

| Apartado | Pasos |
| --- | --- |
| Workout (7) | El programa y el nivel, con el menú ☰ («Ordenar esta semana» en los predefinidos) · la semana y los días · el entreno del día (se abre siempre aquí) · en Overview, cada ejercicio con su vídeo · «Editar»: cambiar y mover arrastrando · las demás formas de entrenar · la barra de pestañas, que se puede usar en su paso |
| Programas (3) | Los predefinidos y el «Plan actual» · el Híbrido ondulante · crear, importar y compartir un programa |
| Nutrición (6) | El día y «Mi nutrición» · lo que se lleva del día · el botón + y sus cuatro pestañas (con la Librería) · las comidas · plantilla y agua · la semana de comidas |
| Dashboard (6) | Los números · los logros, con los exclusivos · las rachas · el progreso y los récords · el calendario · el peso |
| Perfil (6) | La foto y el nombre · Datos biométricos, con las medidas · el análisis mensual · la privacidad y el consentimiento de los datos de salud · Contacto, el chat y el correo, y Compartir App, el enlace y el código QR (los dos, desde el 25-12-2026) |
| Ajustes (5) | La cuenta y la sincronización · estilo, color e idioma · la copia de seguridad y exportar los datos · Soporte, para contar un fallo o una mejora · volver a ver el recorrido |

Lo que no vale para una cuenta no sale: sin programa, ni la semana ni Overview, y el entreno del día explica cómo elegir uno;
en un día de descanso, lo dice. Al final, «¡Listo!» y «Empezar a entrenar» (sin programa, «Seleccionar programa», que abre
Programas).

### La tarjeta

Abajo de la pantalla o, si lo iluminado queda abajo (la barra de pestañas, el botón +), arriba. Lleva:

- arriba, dónde se está («Nutrición · 3 de 6») y **«Omitir»**, en todos los pasos;
- el título y la explicación del paso;
- una marca por apartado: los vistos, llenos; el de ahora, lo que se lleva de él. Tocar una lleva a su primer paso;
- **«Atrás»** (no en el primero) y **«Siguiente»** («Terminar» en el último).

### Fluido

Al tocar «Siguiente», todo cambia **a la vez y en 0,38 s**, siempre igual: también a 30 fotogramas por segundo, como va el iPhone
en modo de bajo consumo. Hasta el 22-12-2026, cada cosa iba detrás de la otra (primero el texto, luego la página y al final el
foco, que la perseguía) y tardaba el doble, o más en un móvil lento ([lo medido](../../../../docs/tecnica/rendimiento.md#la-fluidez-de-la-versión-de-pruebas-el-22-12-2026)).

- **La pantalla y el texto nuevos están puestos en el acto.** El texto de antes se apaga encima, un poco hacia donde se va, y la
  pantalla cambia con un fundido corto, sin moverse ([core/pantallas](../../core/pantallas/README.md)).
- **El foco va derecho a su sitio** mientras la página se desplaza a la par, y llegan juntos. Si lo iluminado ya se veía entero
  por encima de la tarjeta, la página no se mueve. Al empezar, el foco se cierra sobre lo primero desde toda la pantalla (0,56 s).
- **La tarjeta cambia de lado sin cruzar la pantalla**: se apaga donde estaba y sale en el otro.
- Con varios toques seguidos, va al último desde donde esté. Si la app cambia debajo (llega una foto, una sincronización o se
  gira el móvil), el foco se recoloca. Quieto, no gasta nada.
- Las fotos de Programas, que salen a mitad del recorrido, se piden al empezarlo.
- Sin animaciones si el usuario las ha quitado (Ajustes → Reducir animaciones) o lo pide su sistema: todo cambia de golpe.

### Moverse y salir

- Avanzar y retroceder: «Siguiente» y «Atrás», deslizar la tarjeta de lado (a la izquierda, el siguiente) o las flechas del
  teclado.
- Salir en cualquier paso: «Omitir», «atrás» del sistema o Escape. Si el recorrido había abierto una página (Overview,
  Programas, Ajustes), la cierra, y vuelve a la pestaña en la que se estaba. Lo da por visto.

Mientras está abierto, la app de detrás no se puede tocar (salvo la barra de pestañas en su paso). Las páginas que abre son las
de siempre, con sus acciones (`A.openOverview` y `A.overviewBack`, `A.openPrograms`, `A.openSettings` y `A.closeSheet`): no
cambia nada de lo guardado.

## Cómo funciona por dentro

| Archivo | Qué |
| --- | --- |
| `index.js` | La bienvenida, la tarjeta y el foco, el movimiento (`rcMove`), el paso a paso (`rcGo`), la salida (`rcEnd`) y «¡Listo!»; y lo que le pasa `system/tour`: `tourCheck`, `tourSkip` y `tourReplay`, en `globalThis.ffPruebas`. |
| `pasos.js` | Los apartados y los pasos: su pestaña o su página, qué ilumina, su texto y cuándo sale. |
| `src/js/i18n/en-recorrido.js` | El inglés. |
| `src/css/pruebas/recorrido.css` | Su aspecto, con Cristal y con Clásico, y sin animaciones si se piden. |
| `pruebas/recorrido.js` | La entrada de la versión de pruebas. |

Los parches (`pruebas/parches/12-recorrido.json`, cuatro, en `system/tour`): trae `globalThis.ffPruebas`, y al
arrancar (`tourCheck`), con «Omitir» o «atrás» (`A.tourSkip`, al que llama `core/back`) y con «Ver el recorrido»
(`A.tourReplay`) usa el nuevo si está.

**Un paso** (`rcGo`) pone su pantalla (`rcScreen`) y su texto (`rcFill`) y, antes de que se pinte nada, `rcGoal` averigua dónde
acabará el foco: lleva la página a donde tiene que quedar, mide y la devuelve. Con eso, `rcMove` mueve las dos cosas en un solo
recorrido, según el tiempo que ha pasado y no los fotogramas que haya habido (`rcTick`). Si lo que explica aún no está, porque la
app lo pone un momento después, `rcSeek` lo espera.

**El foco** (`rcDraw`) son dos piezas: la capa oscura, en cuatro partes alrededor (`.rc-dim`), que solo se mueven, y el borde de
color con las esquinas redondeadas (`.rc-spot`). Antes era una sombra enorme (`box-shadow`) que el navegador volvía a pintar, de
la pantalla entera, en cada fotograma. Van en píxeles enteros, para que no se vea la junta.

**Lo que ha cambiado debajo** (`rcWake`): si lo iluminado ya no está donde el foco (un desplazamiento que no es suyo, un cambio de
tamaño o un repintado de la app), lo recoloca, como mucho ocho veces por paso.

La raíz es la de siempre (`#tour`), así la app la ve como algo abierto (`appBusy`, «atrás»).

**El botón + de Nutrición** (`nutrition/v5/fab`) se esconde con lo que hay encima; con este recorrido (`#tour[data-fab]`) se
queda debajo de su capa oscura, sin poder tocarse, para que su paso lo ilumine.

## Pruebas

`tests/recorrido.py`, en el navegador y con la cuenta de prueba:

- la app publicada, con su recorrido de 5 pasos;
- la bienvenida, con los seis apartados y los pasos; «Omitir» y «atrás» lo dan por visto y dejan la pestaña donde estaba;
- los treinta y tres pasos con «Siguiente»: su apartado y su número, su título y su texto, «Omitir» y «Atrás»; lo iluminado existe,
  se ve entero y la tarjeta no lo tapa; la pestaña o la página que toca, y cerrada después; la barra de pestañas, usable solo
  en su paso; el botón +, iluminado en el suyo; «¡Listo!» y de vuelta a Workout, sin nada abierto;
- las marcas, las flechas, «Atrás» (que vuelve a abrir la página del paso) y deslizar; Escape, «atrás» y «Omitir» en cualquier
  paso, también con una página abierta;
- fluido, mirado fotograma a fotograma: el texto nuevo, puesto en el acto; el foco y la página, a la vez y en menos de medio
  segundo, también a 30 fotogramas por segundo; la capa oscura, sin huecos; la tarjeta, sin cruzar la pantalla; varios toques
  seguidos; lo que se queda pegado arriba (el resumen de Nutrición), entero; al girar el móvil, en su sitio; y quieto, sin
  trabajar. Sin animaciones, de golpe;
- sin programa (sin la semana ni Overview, y «Seleccionar programa» al final); desde Ajustes; en inglés, traducido y sin
  frases traducidas dos veces; sin errores de página.

## Cómo volver atrás

Borrar esta carpeta, `src/js/i18n/en-recorrido.js`, `src/css/pruebas/recorrido.css`, `pruebas/recorrido.js` y
`pruebas/parches/12-recorrido.json`; y en `nutrition/v5/fab.js`, volver a `!$('#tour')`. Vuelve el recorrido de 5 pasos, con el
mismo «visto».

## Para llevarlo a la app publicada

Con autorización: este módulo en lugar de `system/tour` (o sus pasos y su forma de moverse dentro de él), con sus estilos y su
inglés en los de la app. Los pasos de lo que solo tiene la versión de pruebas (el Híbrido ondulante, el botón + y la Librería,
Datos biométricos con las medidas, el estilo sin el tema) van con ello cuando se lleve.
