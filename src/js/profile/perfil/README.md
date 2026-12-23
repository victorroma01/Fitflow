# Perfil, más simple (versión de pruebas)

Solo en la versión de pruebas (<https://victorroma01.github.io/Fitflow/pruebas/>), desde el 22-12-2026. El propietario pidió un
Perfil «más simplificado e intuitivo». La app publicada no cambia.

## Qué se ve

Antes, Perfil eran ocho tarjetas, una por cosa, dos de ellas desplegables: había que deslizar y desplegar. Ahora cada cosa se abre con
un toque. De arriba abajo:

- **Ajustes**, a la derecha del título: solo su icono, una rueda dentada, sin la palabra (lo pidió el propietario el 23-12-2026). El
  lector de pantalla sí dice «Ajustes». Lleva un punto si hay una respuesta nueva en Fallos y sugerencias.
- **La ficha**: la foto, el usuario, cuántos entrenos lleva y desde cuándo («42 entrenos desde octubre») y, si es el admin, que lo
  es. Debajo, la edad, la altura y el peso, que llevan a **Datos biométricos y medidas**. Si falta alguno, lo dice: «Completa
  tus datos biométricos».
  - Al tocar **la foto**: sin ella, el consentimiento de siempre (la primera vez) y el selector del móvil; con ella, se pregunta
    si cambiarla o quitarla.
- **Logros** («9 de 25»), **Análisis mensual** (hasta que pasa el primer mes, dice desde cuándo se verá) y, solo para el admin,
  **Administración**.
- **Información**: Privacidad y Aviso legal. Su «←» vuelve a Perfil.
- **Cerrar sesión**, al final. Pregunta antes, como siempre.

**El plan no está.** Salía en Workout y aquí, y el propietario lo quitó al ver las capturas: el programa se ve, se elige y se cambia en
Workout (el nivel, arriba; los programas, en ☰ → Programas).

**Exportar datos (CSV)** pasa a Ajustes → Datos, junto a la copia de seguridad. En un aviso nuevo, «Fallo» queda centrado en su botón,
como las otras dos opciones.

### Qué cambia en Ajustes (23-12-2026)

- **Soporte**, el último apartado: **Informar de un fallo** y **Diagnóstico**, que estaban en App, y **Fallos y sugerencias**, que
  estaba en Perfil. Sus páginas vuelven a Ajustes con su «←», y una respuesta nueva se avisa en su fila.
- **Información** y **Cerrar sesión** salen: están al final de Perfil. Tampoco está en Cuenta el botón «Cerrar sesión», que era otro
  camino a lo mismo.
- **Las frases que decían dónde estaba cada cosa** dicen el sitio nuevo (`movedTexts`): al escribir un aviso y al enviarlo, si el
  servidor no deja eliminar la cuenta y al volver a entrar con otra cuenta.

**Pendiente: los textos legales.** El Aviso legal y la Política de privacidad dicen «Perfil → Fallos y sugerencias» como contacto. El
enlace sigue abriendo el formulario, pero el camino que nombran ha cambiado. No se tocan sin decírselo antes al propietario.

### Datos biométricos, en su página

Hasta el 22-12-2026 era una tarjeta desplegable de Perfil. Lleva dentro **Medidas**, como pidió el propietario el 17-12-2026:

- el **sexo**, en dos botones; la **edad, la altura y el peso**, en una fila, cada uno con su unidad dentro del campo;
- la **actividad diaria** y el **objetivo físico**: el campo dice la elegida y, en la actividad, lo que significa («Moderada» y
  debajo «8.000-10.000 pasos o 3-5 entrenos»), sin cortarse. Al tocarlo se abre el selector del móvil, con cada opción completa;
- el **gasto diario estimado**: el total y una barra con lo que es metabolismo basal y lo que suma la actividad. Lo calcula la app
  como siempre (fórmula Mifflin-St Jeor, `tdee`). Sin edad, altura y peso, dice que hacen falta;
- **Medidas**, con la fecha de la última. Abre la página de siempre, y su «←» vuelve aquí.

## Lo guardado no cambia

Los datos son los de siempre (`S.biometrics`, `S.measures`, `S.profile`) y se guardan como siempre. Cada campo lo recoge `C.bioField`
(`profile/home`), que comprueba que el valor es posible y pone al día el plan de nutrición cuando cambia el objetivo; la foto,
`C.photoFile` y su consentimiento, los de `profile/home`. La app publicada lo ve igual.

## Cómo funciona por dentro

| Archivo | Qué |
| --- | --- |
| `index.js` | La pestaña (`profilePage`, en `globalThis.ffPruebas`), Soporte de Ajustes (`supportCard`), las frases con el sitio nuevo (`movedTexts`) y la foto (`A.profilePhoto`, `A.profilePhotoPick`). |
| `biometricos.js` | La página Datos biométricos (`A.openBody`), que se pone al día al cambiar un dato sin perder el foco ni el sitio. |
| `src/js/i18n/en-perfil.js` | El inglés de lo nuevo. Lo demás ya estaba traducido. |
| `src/css/pruebas/perfil.css` | Su aspecto. Las filas son las de Ajustes (`.setting-row`). |
| `pruebas/perfil.js` | La entrada de la versión de pruebas. |

Los parches (`pruebas/parches/11-perfil.json`; `node tools/parches.js` los lista):

- `profile/home`: la pestaña, la de `profilePage` si la hay;
- `profile/settings`: la fila «Exportar datos (CSV)», en Ajustes → Datos; y Soporte, en lugar de Información y «Cerrar sesión»;
- `extras/csv` y `extras/measures`: la «←» de Exportar datos vuelve a Ajustes y la de Medidas, a Datos biométricos;
- `system/report`: la «←» de Fallos y sugerencias vuelve a Ajustes, las frases con el sitio nuevo y, al ver una respuesta, el punto
  de Ajustes se quita en el momento;
- `account/privacy` y `account/login`: sus frases con el sitio nuevo;
- `core/icons`: el icono de Ajustes. El de la app parece un sol: al lado de la palabra se entendía, solo no.

**La actividad y el objetivo** usan una lista del sistema (`select`) transparente encima de la cara que se ve. Así el móvil abre
su selector de siempre y el campo enseña la elegida en dos líneas en lugar de cortarla.

## Estilo, en Ajustes

Con solo el tema oscuro ([profile/tema](../tema/README.md)), la fila «Tema y estilo» es **«Estilo»**, con «Cristal» o «Clásico»
según el elegido; su página se llama Estilo y no repite la etiqueta encima de las dos opciones. Son tres parches del grupo de solo el
tema oscuro (`profile/settings`, dos, y `profile/appearance`, uno).

## Pruebas

`tests/perfil.py`, en el navegador y con datos sintéticos:

- la app publicada, igual: Perfil con sus filas y sus dos desplegables, y «Tema y estilo»;
- Perfil, sin desplegables y sin el plan, con Cristal y con Clásico; lo que dicen la ficha y las filas, también en una cuenta nueva y
  para el admin; Información y «Cerrar sesión», al final; que cada cosa abre lo suyo y su «←» vuelve a Perfil;
- Ajustes, solo con su icono, con su nombre para el lector de pantalla y con el punto de las respuestas nuevas, que se quita al verlas;
- la foto: el consentimiento, elegirla, cambiarla y quitarla;
- Datos biométricos: lo que dice, que se guarda como siempre, que un valor imposible se avisa y no se guarda, que cada «←»
  vuelve a la página anterior y que en 320 px los números caben;
- dentro de Ajustes: sus apartados, con Soporte al final y sin Información ni «Cerrar sesión» (tampoco en Cuenta), y adónde vuelve cada
  página; exportar los datos y «Estilo»;
- en inglés, todo traducido; sin errores de página.

Los tamaños de pantalla, la accesibilidad y el contraste, en `tests/layout.py`, `tests/a11y.py` y `tests/contrast.py`, que recorren
también las pantallas de la versión de pruebas.

## Cómo volver atrás

Borrar esta carpeta, `src/js/i18n/en-perfil.js`, `src/css/pruebas/perfil.css`, `pruebas/perfil.js` y
`pruebas/parches/11-perfil.json`, y devolver a `system/recorrido/pasos.js` los pasos de Perfil de antes. Vuelve el Perfil de la app
publicada, con los mismos datos.

## Para llevarlo a la app publicada

Con autorización: `profilePage` en lugar de `profileTab` (`profile/home`) y Datos biométricos, a un módulo de `profile/`; los
parches de Ajustes, Medidas, Exportar datos y los avisos, en sus módulos (y el camino a Fallos y sugerencias, en los textos legales);
los estilos, con los de Perfil (`css/99-profile`), y el inglés, con el
de la app (`i18n/en-ui`). Si se lleva también solo el tema oscuro, «Estilo» en Ajustes.
