# Entrenos a la carta, con las tarjetas como las de Programas (versión de pruebas)

Solo en la versión de pruebas (<https://victorroma01.github.io/Fitflow/pruebas/>), desde el 17-12-2026. El propietario pidió
las tarjetas de Entrenos a la carta como las de Programas y la imagen de dentro bien encuadrada. El 22-12-2026, también la portada de
Entreno rápido. La app publicada no cambia.

## Qué se ve

En **Workout → Entrenos a la carta**, cada rutina es una tarjeta como las de **Programas** (que en la versión de pruebas son
más grandes desde el 16-12-2026: `src/css/pruebas/programas.css`):

- del mismo tamaño: a lo ancho y casi 16:9 en un móvil (180 px de alto como poco y 240 como mucho; a 390 px, 203), con más
  foto a la vista que las de antes, de 132 px;
- abajo, el **nombre** (24 px; 21 en una pantalla estrecha, donde pasa a dos líneas en lugar de cortarse) con el **nivel** a
  su derecha, si la rutina lo da (Avanzado, Principiante), como el nivel de un programa;
- debajo, el subtítulo (el calentamiento), los grupos y las cifras («10 ejercicios · 34 series · 70 min»), de 14,5 px.

Dicen lo mismo que antes y llevan la misma foto. Se abren igual: tocándolas o, con el teclado, con Intro.

**Dentro**, en la vista previa de cada rutina, la portada es igual de alta que su tarjeta, con la foto a la vista y las cifras
(ejercicios, series y minutos) abajo; antes era una franja baja, con las cifras en medio.

En **Workout → Entreno rápido**, la portada de la propuesta es igual que esa. Antes, en su franja baja, la foto se quedaba sin
cabeza. «Otra propuesta» pasa, como siempre, a la foto siguiente de la misma portada.

## Las fotos, bien encuadradas

Las portadas se recortan para llenar la tarjeta. Hasta ahora, siempre por el centro: en las fotos más altas que la tarjeta
(sobre todo las de unos 440 × 350, y también las de 704 × 440) se perdían arriba las mancuernas o las manos en la barra y
alguna cara quedaba bajo el texto, y en las tarjetas de 132 px se cortaban cabezas. Ahora cada foto que sale en Entrenos a la
carta o en un entreno rápido tiene su **foco** (`CARTA_FOCO`, en `index.js`), por su nombre de archivo en `src/img/day` (las de la modelo, en
`mujer/`): dónde se coloca la foto en la tarjeta, en % de lo que sobra a lo ancho y a lo alto (a lo alto, 0 % es el borde de
arriba y 100 %, el de abajo).

| Foto | Foco | Qué deja dentro |
| --- | --- | --- |
| `brazos` | 22 % 50 % | Es más ancha que la tarjeta (sobra de los lados): el que hace el curl, con la barra entera. |
| `brazos-2` | 50 % 20 % | La cabeza y el curl. |
| `hombros` | 50 % 12 % | Las mancuernas arriba, la cara y el pecho. |
| `hombros-2` | 50 % 0 % | Las mancuernas arriba del todo y la cara. |
| `pecho` | 50 % 40 % | La cara y la barra. |
| `pecho-2`, `pecho-3` | 50 % 0 % | Las mancuernas arriba del todo y la cara. |
| `piernas` | 50 % 18 % | La cabeza, la barra con sus discos y la espalda. |
| `legs` | 50 % 10 % | La cara y los pies en la prensa. |
| `espalda` | 50 % 8 % | Las manos en la barra, la cabeza y la espalda. |
| `espalda-2` | 50 % 0 % | La cabeza, el remo y la barra. |
| `espalda-3` | 50 % 5 % | La cabeza, el remo y la barra. |
| `espalda-4`, `espalda-5` | 50 % 0 % | La cabeza, que está arriba del todo, y la espalda. |
| `core` | 50 % 100 % | La rueda abdominal y la barra, por encima de las cifras. |
| `funcional` | 50 % 80 % | Las cuerdas y la pesa rusa, por encima del texto. |
| `mujer/brazos` | 50 % 10 % | La cabeza y el brazo. |
| `mujer/hombros` | 50 % 8 % | La barra arriba y la cara. |
| `mujer/hombros-2` | 50 % 0 % | La cara y las mancuernas. |
| `mujer/pecho` | 50 % 40 % | La cara y la barra. |
| `mujer/piernas` | 50 % 5 % | La cara y la barra con sus discos. |
| `mujer/piernas-2`, `mujer/piernas-3` | 50 % 10 % | La cabeza y la barra con sus discos. |
| `mujer/piernas-4` | 50 % 0 % | La cara y el tronco. |
| `mujer/legs` | 50 % 5 % | La cara y la barra. |
| `mujer/legs-2`, `mujer/legs-3` | 50 % 0 % | La cabeza, que está arriba del todo, y la espalda. |
| `mujer/espalda` | 50 % 8 % | La barra y la espalda. |
| `mujer/espalda-2` | 50 % 10 % | La cara y el remo. |
| `mujer/espalda-3` | 50 % 5 % | La cabeza y la espalda. |

Están elegidos mirando cada tarjeta y su portada de dentro a 390 px y a 320 px (un iPhone grande y uno pequeño) y en un
ordenador (532 × 240). Una foto que no está en la tabla sale centrada, como en el resto de la app. Si una rutina cambia de
foto, o llega una foto nueva, se añade su foco aquí (y en esta tabla).

## Cómo funciona por dentro

| Archivo | Qué |
| --- | --- |
| `index.js` | `cartaCard` (la tarjeta) y `cartaHero` (la portada de dentro y la de un entreno rápido), en `globalThis.ffPruebas` (`odCard` y `odHero`); `CARTA_FOCO` y `cartaFrame`, que da el fondo de siempre (`workout/images`: `coverStyle`) con la foto en su foco. |
| `src/css/pruebas/carta.css` | El tamaño y las letras, los de las tarjetas de Programas, y la portada de dentro, igual de alta. |
| `pruebas/carta.js` | La entrada de la versión de pruebas. |

La foto la elige `routines/ondemand` como siempre (la portada del primer grupo de la rutina y, entre las de la misma portada,
otra versión de la foto: `odVariant`). `cartaFrame` busca esa misma foto (`photosOf`) y su nombre, por su dirección, en las
listas de fotos de la app (`data/photos`), que es la misma en el archivo único (con la foto dentro) y en el paquete. El foco
va en `background-position`, después del fondo de siempre (`0 0` para el degradado que oscurece la foto y el foco para la
foto). Nada más cambia: ni la foto, ni el oscurecido, ni los textos.

Los parches (`pruebas/parches/13-carta.json`, cinco: tres en `routines/ondemand` y dos en `routines/fast`):

- traen `globalThis.ffPruebas`;
- la tarjeta de cada rutina, la de `odCard` si la hay;
- la portada de la vista previa y la de la propuesta de un entreno rápido, la de `odHero` si la hay.

## Pruebas

`tests/carta.py`, en el navegador y con la cuenta de prueba:

- la app publicada, igual: tarjetas de 132 px con la foto centrada y la portada de dentro baja;
- las diez tarjetas, del tamaño de las de Programas (a 390 px, 203 de alto, como la de un programa), con el nombre de 24 px, el
  nivel a su derecha y lo de debajo de 14,5 px; cada una, un botón que abre su rutina;
- con el perfil de hombre y con el de mujer: dicen lo mismo y llevan la misma foto que las de antes (las pinta
  `routines/ondemand` en la misma página, sin el módulo), y cada foto tiene su foco y está encuadrada en él (la tabla se lee
  de `index.js`);
- dentro, la portada igual de alta que la tarjeta, con las cifras de antes abajo y la foto de su tarjeta en su foco;
- se abren tocándolas y con Intro;
- la portada de un entreno rápido, con cada grupo de músculos y todas sus fotos, con hombre y con mujer: igual de alta, con las
  cifras abajo, cada foto en su foco y las mismas fotos que sin el módulo;
- a 320 px, 180 de alto y el nombre de 21 px, entero (los largos, en dos líneas);
- en inglés, traducido, sin frases sin traducir; sin errores de página.

## Cómo volver atrás

Borrar esta carpeta, `src/css/pruebas/carta.css`, `pruebas/carta.js` y `pruebas/parches/13-carta.json`.
Vuelven las tarjetas y las portadas de antes, con su foto centrada.

## Para llevarlo a la app publicada

Con autorización: en `routines/ondemand`, la tarjeta de `cartaCard` en lugar de la de `odCard` y la portada de `cartaHero`, que va
también en `routines/fast`; el
foco, con las fotos (`workout/images`, junto a `coverStyle`), y los estilos, con los de Workout (`css/79-workout-hub`), junto
con los de las tarjetas de Programas si se llevan también.
