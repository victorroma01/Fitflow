# Perfil, Datos biométricos y Medidas (versión de pruebas)

Solo en la versión de pruebas (<https://victorroma01.github.io/Fitflow/pruebas/>), desde el 22-12-2026. El propietario pidió un
Perfil «más simplificado e intuitivo» y, el 23-12, rehacer la ficha, los datos biométricos y las medidas. Dio el visto bueno a cada
cosa sobre capturas. La app publicada no cambia.

## Qué se ve

Antes, Perfil eran ocho tarjetas, una por cosa, dos de ellas desplegables: había que deslizar y desplegar. Ahora cada cosa se abre con
un toque. De arriba abajo:

- **Ajustes**, a la derecha del título: solo su icono, una rueda dentada, sin la palabra (lo pidió el propietario el 23-12-2026). El
  lector de pantalla sí dice «Ajustes». Lleva un punto si hay una respuesta nueva en Fallos y sugerencias.
- **La ficha**: la foto, el usuario, cuántos entrenos lleva y desde cuándo («42 entrenos desde octubre»), si es el admin y su edad, su
  altura y su peso. Debajo, dos filas: **Datos biométricos**, con lo que gasta al día (o «Complétalos», si falta algo para calcularlo), y
  **Medidas**, con la fecha de la última.
  - Al tocar **la foto**: sin ella, el consentimiento de siempre (la primera vez) y el selector del móvil; con ella, se pregunta
    si cambiarla o quitarla.
- **Análisis mensual** (hasta que pasa el primer mes, dice desde cuándo se verá) y, solo para el admin, **Administración**. Los
  **logros** estaban también aquí: el 24-12-2026, el propietario los llevó al [Dashboard](../../extras/logros/README.md).
- **Información**: Privacidad y Aviso legal. Su «←» vuelve a Perfil.
- **Contacto**, desde el 25-12-2026: el chat con la administración y el correo de la app ([system/contacto](../../system/contacto/README.md)).
- **Compartir App**, desde el mismo día: el enlace de la app y su código QR ([system/compartir](../../system/compartir/README.md)).
- **Cerrar sesión**, al final, en un rojo vivo (#ff3b30, desde el 24-12-2026; antes tiraba a rosa). Pregunta antes, como siempre.

**El plan no está.** Salía en Workout y aquí, y el propietario lo quitó al ver las capturas: el programa se ve, se elige y se cambia en
Workout (el nivel, arriba; los programas, en ☰ → Programas).

**Exportar datos (CSV)** pasa a Ajustes → Datos, junto a la copia de seguridad.

### Qué cambia en Ajustes (23-12-2026; Datos, el 30-12)

- **Datos**, lo último, con la copia de seguridad y «Exportar datos (CSV)». **«Borrar todos los datos»** va aparte, al final del todo y en el mismo rojo vivo que
  «Cerrar sesión». [Pide escribir una palabra](#borrar-todos-los-datos-con-una-palabra-30-12-2026) antes de borrar nada.
- **Soporte**, encima: **Fallos y sugerencias**, que estaba en Perfil, y **Diagnóstico**, que estaba en App. Sus páginas vuelven a
  Ajustes con su «←», y una respuesta nueva se avisa en su fila.
- **Información** y **Cerrar sesión** salen: están al final de Perfil. Tampoco está en Cuenta el botón «Cerrar sesión», que era otro
  camino a lo mismo.
- **Las frases que decían dónde estaba cada cosa** dicen el sitio nuevo (`movedTexts`): al enviar un aviso y al contestarlo, en la
  bienvenida, si algo falla, si el servidor no deja eliminar la cuenta y al volver a entrar con otra cuenta.

**Los textos legales también dicen el sitio nuevo**, con permiso del propietario (23-12-2026): en el Aviso legal y en la Política de
privacidad, el contacto está en «Ajustes → Fallos y sugerencias». Es lo único que cambia en ellos. Suben a las versiones 1.0.3 y 1.0.4,
con fecha del 23-12-2026, y no hay que volver a aceptar nada: haber aceptado la 1.0.2 sigue valiendo (`cloud/consent`, `valid`). Siguen
siendo borradores. (Al día siguiente cambiaron otra vez, por [el nombre de la app](../../system/nombre/README.md#los-textos-legales).)

### Borrar todos los datos, con una palabra (30-12-2026)

Lo pidió el propietario, para que nadie lo borre todo sin querer. La pregunta es la de siempre, con lo que se va a borrar, pero «Borrar todo» está apagado hasta que se
escribe **BORRAR**, en mayúsculas (en inglés, **DELETE**), y después hay que tocarlo. En minúsculas no vale; el teclado del móvil ya sale en mayúsculas. La ventana va
arriba y, al tocar el campo, se queda en lo justo, sin la lista de lo que se va a borrar, que ya se ha leído: así cabe entera encima del teclado, también en un móvil pequeño.

Es la misma pregunta en los tres sitios desde los que se borra: Ajustes, Privacidad y la pantalla que pide la aceptación. «Eliminar cuenta» sigue pidiendo la contraseña. «Retirar el
consentimiento» no pide ninguna palabra a propósito: el RGPD (art. 7.3) dice que tiene que ser tan fácil como darlo.

En un iPhone (iOS 26.2) y en dos Android (14 y 16) simulados, el 30-12-2026, con el teclado abierto se ven a la vez el título, la frase que dice qué escribir, el campo y los dos
botones.

Lo que pasa después de confirmarlo, y por qué lo borrado ya no puede volver, en [Borrar los datos](../../../../pruebas/README.md#borrar-los-datos).

### Fallos y sugerencias, en una sola página (25-12-2026)

Había dos opciones, una debajo de la otra: «Informar de un fallo», para escribir, y «Fallos y sugerencias», para ver lo enviado, desde donde
también se podía escribir. Venían a ser lo mismo, y el propietario pidió dejar una. Queda **Fallos y sugerencias**, en Ajustes → Soporte:

- **Arriba, «¿Qué quieres contarnos?»**: un fallo, una sugerencia o algo de privacidad y datos. Al elegirlo se abre lo demás (el texto, los datos
  técnicos y «Enviar»; en un fallo, también dónde). Hasta entonces no hay nada que rellenar, y los avisos enviados quedan a la vista.
- **Debajo, «Tus avisos»**: los enviados, con su estado y su respuesta. Al enviar uno, lo escrito se cierra y queda el primero.
- **Si llega una respuesta mientras se escribe otro**, se pone al día solo la lista. No se da por vista hasta que se abre la página sin escribir nada.
- **El contacto de privacidad**, desde los textos legales y desde Privacidad, abre la misma página con «Privacidad y datos» elegido. Su «←» vuelve al texto
  desde el que se abrió, por donde se estaba leyendo; antes llevaba a Ajustes.

En la versión de pruebas ya no está nada de la otra opción: ni su página, ni sus acciones (`openReport`, `reportNew`), ni las frases que mandaban a ella. En la
app publicada siguen las dos.

### Datos biométricos

Hasta el 22-12-2026 era una tarjeta desplegable de Perfil. Ahora es una página, de lo que resulta a lo que se cambia:

- el **gasto diario estimado**: el total y una barra con lo que es metabolismo basal y lo que suma la actividad. Lo calcula la app
  como siempre (fórmula Mifflin-St Jeor, `tdee`). Sin edad, altura y peso, dice que hacen falta;
- el **sexo**, en dos botones, y la **edad, la altura y el peso**, una fila cada uno, con su unidad al lado;
- la **actividad diaria**, en cinco barras de menos a más; debajo, cómo se llama la elegida y qué significa («Moderada», «8.000-10.000
  pasos o 3-5 entrenos»);
- el **objetivo físico**, los cuatro a la vista, con lo que busca cada uno;
- **Medidas**, al final, porque el propietario las quiso también aquí (17-12-2026).

### Medidas

Al entrar ya salen **las ocho partes del cuerpo sobre el modelo**: la cinta donde se mide cada una, su última medida y lo que ha cambiado
desde la anterior. La que no tiene ninguna está apagada y dice «Añadir». Debajo, los registros, del último al primero.

- **Al tocar una parte**: la medida de ahora, cuánto ha cambiado desde la anterior y desde la primera, su gráfica (al tocarla, el punto
  más cercano dice su medida y su día), dónde va la cinta (el modelo de frente, de lado y de espaldas), cómo se mide, cuánto puede variar
  de una vez a otra sin que haya cambiado nada, y sus registros.
- **«Nuevo registro»**: todas las partes en una lista, con su foto y lo que medía antes. En la que se toca sale cómo se mide. Se guarda
  solo lo que se rellena, con coma o con punto, en la fecha que se diga. Los campos empiezan vacíos aunque ese día ya tenga algo («Ese
  día, 84,5»), porque, si se cambiara la fecha, lo de un día acabaría en otro.
- **Un registro de antes** se abre para cambiarlo, llevarlo a otro día o borrarlo, preguntando.
- Sus «←» vuelven por donde se vino: a la parte, a Medidas y, de ahí, a Perfil o a Datos biométricos.

**El modelo** es del propietario, y de momento el mismo para hombres y mujeres (lo decidió el 23-12-2026). Dio a elegir entre una sola
figura y la de tres lados: se usan las dos cosas, la de frente en la página, donde caben las ocho partes, y las tres al entrar en cada
una. **La cinta es blanca, siempre.** El color de acento lo llevan los puntos de los que sale cada línea.

## Lo guardado no cambia

Los datos son los de siempre (`S.biometrics`, `S.measures`, `S.profile`) y se guardan como siempre. Cada campo lo recoge `C.bioField`
(`profile/home`), que comprueba que el valor es posible y pone al día el plan de nutrición cuando cambia el objetivo; la foto,
`C.photoFile` y su consentimiento, los de `profile/home`. Las medidas son `{ d, v: { clave: cm } }`, con las claves de siempre
(`extras/measures`, `MEASURES`). La app publicada lo ve igual.

## Cómo funciona por dentro

| Archivo | Qué |
| --- | --- |
| `index.js` | La pestaña (`profilePage`, en `globalThis.ffPruebas`), Soporte de Ajustes (`supportCard`), la fila de «Borrar todos los datos» (`eraseCard`), las frases con el sitio nuevo (`movedTexts`) y la foto (`A.profilePhoto`, `A.profilePhotoPick`). |
| `avisos.js` | La página Fallos y sugerencias (`noticesPage`). Los campos, el envío y la lista son los de `system/report`, que la pinta con esto. |
| `borrar.js` | La pregunta de «Borrar todos los datos», con la palabra que hay que escribir (`typedDialog`). |
| `biometricos.js` | La página Datos biométricos (`A.openBody`), que se pone al día al cambiar un dato sin perder el foco ni el sitio. |
| `medidas.js` | Medidas: la página de todas las partes (`measuresPage`), la de cada una (`A.msPart`) y el registro (`A.msNew`, `A.msEdit`). |
| `src/img/cuerpo/` | El modelo, por sus tres lados (`frente`, `lado` y `espalda`, 91 KB los tres). Solo viaja en la versión de pruebas (`build.py`, `PRUEBAS_IMG`; en la app, `MEDIA.cuerpo`). |
| `src/js/i18n/en-perfil.js` | El inglés de lo nuevo. Lo demás ya estaba traducido. |
| `src/css/pruebas/perfil.css` y `medidas.css` | Su aspecto. Las filas son las de Ajustes (`.setting-row`). |
| `pruebas/perfil.js` | La entrada de la versión de pruebas. |

Los parches (`pruebas/parches/11-perfil.json`; `node tools/parches.js` los lista):

- `profile/home`: la pestaña, la de `profilePage` si la hay; y la pregunta de «Borrar todos los datos», la de `typedDialog`;
- `profile/settings`: Soporte, en lugar de Información y «Cerrar sesión»; y Datos, al final, con «Exportar datos (CSV)» y, aparte, «Borrar todos los datos»;
- `extras/csv`: la «←» de Exportar datos vuelve a Ajustes;
- `extras/measures`: la página de Medidas, la de `measuresPage` si la hay;
- `system/report`: una sola página, con los avisos enviados debajo de lo que se escribe; y, al ver una respuesta, el punto de Ajustes se quita
  en el momento;
- `profile/legal`: la «←» de lo que se abre desde un texto legal vuelve a ese texto;
- `account/privacy`, `account/login`, `account/reports`, `system/welcome` y `core/boot`: sus frases con el sitio nuevo;
- `data/legal` e `i18n/en-legal`: dónde está el contacto, en el Aviso legal y en la Política de privacidad; y `cloud/consent`, sus
  versiones y su fecha;
- `core/icons`: el icono de Ajustes. El de la app parece un sol: al lado de la palabra se entendía, solo no.

### Las partes y sus cintas

Todo lo de una parte está en una línea de `BODY_PARTS` (`medidas.js`): su nombre, dónde va su etiqueta, la cinta en cada foto, el recorte
de cerca, lo que varía de una vez a otra y cómo se mide. Las cintas van **en píxeles de la foto**, `[x1, y1, x2, y2, curva]`, así que la
misma línea vale para la figura entera, para el detalle y para la miniatura.

- **La cinta la corta la silueta.** Cada extremo que da al aire se alarga un poco, y una máscara con la propia foto lo recorta: acaba justo
  donde acaba el cuerpo, como si le diera la vuelta. El que queda contra otra parte (la axila) acaba ahí (`inner`).
- **De lado, el brazo tapa** un trozo de algunas: ese trozo de la foto se pinta otra vez por encima (`hide`).
- **Su grosor es siempre el mismo** en pantalla, sea cual sea el tamaño del dibujo.

**Para añadir una parte**, su línea en `BODY_PARTS`; si es nueva en la app, también su clave en `MEASURES`.

**Para cambiar el modelo o añadir uno de mujer**: tres fotos (de frente, de lado y de espaldas) sin fondo, **a la misma escala y con los
pies a la misma altura**, de 938 px de alto, en WebP de calidad 86. Con otra postura u otras proporciones hay que volver a poner las
cintas; `tests/medidas.py` comprueba que cada una acaba en el borde del cuerpo, en las tres fotos. Las de ahora se recortaron de la imagen
de tres lados del propietario: fuera el fondo y su sombra entre los dedos, y el borde con su transparencia, para que no quede un halo.

## Estilo, en Ajustes

Con solo el tema oscuro ([profile/tema](../tema/README.md)), la fila «Tema y estilo» es **«Estilo»**, con «Cristal» o «Clásico»
según el elegido; su página se llama Estilo y no repite la etiqueta encima de las dos opciones. Son tres parches del grupo de solo el
tema oscuro (`profile/settings`, dos, y `profile/appearance`, uno).

## Pruebas

`tests/perfil.py` y `tests/medidas.py`, en el navegador y con datos sintéticos. El primero:

- la app publicada, igual: Perfil con sus filas y sus dos desplegables, y «Tema y estilo»;
- Perfil, sin desplegables y sin el plan, con Cristal y con Clásico; lo que dicen la ficha y las filas, también en una cuenta nueva y
  para el admin; Información y «Cerrar sesión», al final; que cada cosa abre lo suyo y su «←» vuelve a Perfil;
- Ajustes, solo con su icono, con su nombre para el lector de pantalla y con el punto de las respuestas nuevas, que se quita al verlas;
- la foto: el consentimiento, elegirla, cambiarla y quitarla;
- Datos biométricos: lo que dice, que se guarda como siempre, que un valor imposible se avisa y no se guarda, que cada «←»
  vuelve a la página anterior y que en 320 px todo cabe;
- dentro de Ajustes: sus apartados, con Soporte al final y sin Información ni «Cerrar sesión» (tampoco en Cuenta), y adónde vuelve cada
  página; exportar los datos y «Estilo»;
- en inglés, todo traducido; sin errores de página.

Y el de Medidas:

- la app publicada, con su página de siempre, y lee lo que se guarda aquí;
- las ocho partes, con su medida y su cambio; las etiquetas, que caben, no se pisan y se tocan en 44 px;
- las cintas: blancas con cualquier color de acento, que es el de los puntos, y en su sitio en las tres fotos;
- la gráfica y su punto; guardar, juntar, cambiar de día y borrar un registro; lo vacío y lo imposible;
- adónde vuelve cada «←»; en inglés y en 320 px.

Los tamaños de pantalla, la accesibilidad y el contraste, en `tests/layout.py`, `tests/a11y.py` y `tests/contrast.py`, que recorren
también las pantallas de la versión de pruebas.

## Cómo volver atrás

Borrar esta carpeta, `src/js/i18n/en-perfil.js`, `src/css/pruebas/perfil.css` y `medidas.css`, `src/img/cuerpo`, `pruebas/perfil.js` y
`pruebas/parches/11-perfil.json`; quitar `cuerpo` de `PRUEBAS_IMG` (`build.py`), y devolver a `system/recorrido/pasos.js` los pasos de
Perfil de antes. Vuelve el Perfil de la app publicada, con los mismos datos.

## Para llevarlo a la app publicada

Con autorización: `profilePage` en lugar de `profileTab` (`profile/home`), Datos biométricos, a un módulo de `profile/`, y `medidas.js`, en
lugar de la página de `extras/measures`; los parches de Ajustes, Exportar datos y los avisos, en sus módulos (y el camino a Fallos y
sugerencias, en los textos legales); el modelo, con las fotos de la app (`media()`, en `build.py`); los estilos, con los de Perfil
(`css/99-profile`), y el inglés, con el de la app (`i18n/en-ui`). Si se lleva también solo el tema oscuro, «Estilo» en Ajustes.
