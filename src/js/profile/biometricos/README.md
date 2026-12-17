# Datos biométricos, con las medidas dentro (versión de pruebas)

Solo en la versión de pruebas (<https://victorroma01.github.io/Fitflow/pruebas/>), desde el 17-12-2026. El propietario pidió que
Medidas fuera un apartado de Datos biométricos, y estilizar y mejorar ese apartado. La app publicada no cambia.

## Qué se ve

En **Perfil**, la fila de Medidas ya no está: va dentro de **Datos biométricos**.

- **Cerrada**, la tarjeta dice la edad, la altura y el peso que haya («34 años · 178 cm · 79.5 kg»). Sin ninguno, lo que hay
  dentro: «Edad, altura, peso, actividad, objetivo y medidas».
- **Abierta**, de arriba abajo:
  - el **sexo**, en dos botones (Hombre, Mujer), como los demás de dos opciones de la app;
  - la **edad, la altura y el peso**, en una fila, cada uno con su unidad dentro del campo (años, cm, kg);
  - la **actividad diaria** y el **objetivo físico**: el campo dice la elegida y, en la actividad, lo que significa
    («Moderada» y debajo «8.000-10.000 pasos o 3-5 entrenos»), sin cortarse. Al tocarlo se abre el selector del móvil, con cada
    opción completa;
  - el **gasto diario estimado**: el total y una barra con lo que es metabolismo basal (el color de acento) y lo que suma la
    actividad (más claro), con las dos cifras debajo. Lo calcula la app como siempre (fórmula Mifflin-St Jeor, `tdee`). Sin
    edad, altura y peso, dice que hacen falta;
  - **Medidas**, al final, con la fecha de la última («La última, el 15 de diciembre»; sin ninguna, «Cintura, brazo, pecho… y
    cómo cambian»). Abre la página de Medidas de siempre.

Con Cristal y con Clásico, cada campo lleva el aspecto de los demás de su estilo. En inglés, todo traducido.

## Lo guardado no cambia

Los datos son los de siempre (`S.biometrics`, `S.measures`) y se guardan como siempre: cada campo lo recoge `C.bioField`
(`profile/home`), que comprueba que el valor es posible (si no, lo avisa y no lo guarda) y pone al día el plan de nutrición
cuando cambia el objetivo. Los dos botones del sexo le pasan su valor (`A.bioSex`). La app publicada lo ve igual.

## Cómo funciona por dentro

| Archivo | Qué |
| --- | --- |
| `index.js` | `bioPanel`, la tarjeta, en `globalThis.ffPruebas`, y `A.bioSex`. |
| `src/js/i18n/en-biometricos.js` | El inglés de lo nuevo. Lo demás ya estaba traducido. |
| `src/css/pruebas/biometricos.css` | Su aspecto: la fila de tres campos, la cara de las listas, la barra del gasto y la fila de Medidas. |
| `pruebas/biometricos.js` | La entrada de la versión de pruebas. |

Los parches de `pruebas/parches.json` («datos biométricos y medidas», tres, en `profile/home`):

- trae `globalThis.ffPruebas`;
- la fila de Medidas de Perfil, solo si no hay `bioPanel`;
- la tarjeta de Datos biométricos, la de `bioPanel` si la hay.

**La actividad y el objetivo** usan una lista del sistema (`select`) transparente encima de la cara que se ve. Así el móvil
abre su selector de siempre, con cada opción completa, y el campo enseña la elegida en dos líneas en lugar de cortarla.

## Estilo, en Ajustes

Con solo el tema oscuro ([profile/tema](../tema/README.md)), la fila «Tema y estilo» pasa a ser **«Estilo»**, con «Cristal» o
«Clásico» según el elegido, sin el tema; su página se llama Estilo y no repite la etiqueta encima de Cristal y Clásico. Son tres
parches del grupo de solo el tema oscuro (`profile/settings`, dos, y `profile/appearance`, uno).

## Pruebas

`tests/biometricos.py`, en el navegador y con datos sintéticos:

- la app publicada, igual: la fila de Medidas, la tarjeta de siempre y «Tema y estilo»;
- Perfil sin la fila de Medidas; la tarjeta cerrada, con la edad, la altura y el peso (y sin datos, qué hay dentro);
- abierta: el sexo marcado, los tres campos con su unidad, la actividad y el objetivo (y la lista encima, transparente y del
  mismo tamaño), el gasto diario (sus cifras suman el total y la barra va en proporción) y Medidas con la fecha de la última;
- se cambian como siempre: la edad, el sexo y la actividad se guardan, la tarjeta sigue abierta y todo se pone al día; un valor
  imposible se avisa y no se guarda; Medidas abre su página;
- Ajustes: «Estilo» con «Cristal» o «Clásico», y su página; en inglés, todo traducido; sin errores de página.

## Cómo volver atrás

Borrar esta carpeta, `src/js/i18n/en-biometricos.js`, `src/css/pruebas/biometricos.css`, `pruebas/biometricos.js` y los tres
parches de «datos biométricos y medidas». Vuelven la fila de Medidas y la tarjeta de antes, con los mismos datos.

## Para llevarlo a la app publicada

Con autorización: en `profile/home`, `bioPanel` en lugar de `bioCard` y sin la fila de Medidas; los estilos, con los de Perfil
(`css/99-profile`), y el inglés, con el de la app (`i18n/en-ui`). Si se lleva también solo el tema oscuro, «Estilo» en Ajustes.
