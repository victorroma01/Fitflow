# Animaciones de los ejercicios (versión de pruebas)

Solo en la versión de pruebas (<https://victorroma01.github.io/Fitflow/pruebas/>), desde el 16-12-2026. El propietario entrega las animaciones
por lotes, con un manifiesto maestro y uno por lote, y pide integrarlas para revisarlas aquí. La app publicada no cambia hasta que lo apruebe
expresamente. Hoy están las masculinas de los lotes 01 a 20 y la del remo alto en máquina, que llegó suelta: **199 fichas**. La tienen todos los ejercicios de
Espalda (62), Pecho (53) y Hombros (46), y 38 de los demás grupos:

| Entrega | Llegó el | Qué trae | Puestas |
| --- | --- | --- | --- |
| `StrataFit_Maestro_Lotes_01_a_10_Pruebas.zip` | 16-12-2026 | 101 fichas, 100 vídeos propios, 202 posturas y 100 portadas | 98: a las otras tres las relevaron otras de los lotes 11 a 20 |
| `StrataFit_Maestro_Lotes_11_a_20_Claude.zip` | 30-12-2026 | 100 fichas, 100 vídeos, 205 posturas y 100 portadas | [las 100](#los-lotes-11-a-20-30-12-2026) |
| `StrataFit_Remo_Alto_Hammer_V6_Claude.zip` | 30-12-2026 | 1 ficha, sin ID: su vídeo, 2 posturas y su portada | [la suya](#el-remo-alto-en-máquina-30-12-2026) |

De los lotes 01 a 10, ese mismo día entregó las correcciones de los lotes 01, 09 y 10, que sustituyen los archivos de 16 fichas por ID ([más
abajo](#las-correcciones-del-16-12)), y decidió lo que quedaba: L08-04 va con el cruce de poleas de siempre, L08-02 con un
cruce de poleas nuevo, y los ejercicios vinculados a mano se ven con el nombre de su lote
([library/nombres](../../library/nombres/README.md)).

## Qué se ve

- **Las miniaturas** de un ejercicio con animación son su portada, recortada en cuadrado alrededor de la figura. Salen en el
  día, Overview, el entreno, la librería, el buscador, «Añadir ejercicio», Swap y los workouts. Llenan su recuadro sobre fondo
  negro, y no se dibuja la figura 3D. Desde el 22-12-2026, las del día elegido se piden en un rato libre, al abrir la app y al
  cambiar de día o de semana, y la que ya se ha cargado sale con su fila: Overview y el entreno se abren con ellas puestas, sin
  recuadros vacíos mientras entran.
- **La ficha de un ejercicio** (al tocar su imagen: [library/ficha](../../library/ficha/README.md)) muestra el vídeo y no la figura 3D:
  - en 16:9 y sobre negro, sin deformarlo;
  - sin sonido, en bucle, sin controles y en su sitio (en el iPhone, sin pantalla completa);
  - a su velocidad y con su duración, tal cual llegó: 2,8 s. Cinco duran otra cosa: las flexiones arqueras (L09-05), 5,6 s; las
    flexiones con palmada (L09-06), 2,85 s; las dominadas excéntricas (L11-06), 5 s; y el peso muerto con pausa (L13-07) y las
    elevaciones frontales alternas (L17-07), 4,2 s.
  Hasta que empieza a moverse se ve su portada. Con «Reducir animaciones» (Ajustes o el sistema), solo la portada.
- **Los demás ejercicios** siguen con su figura 3D. Lo mismo los propios, que no tienen figura.
- **Con perfil de mujer** se ve la animación femenina cuando la haya; hasta entonces, la masculina. Es como las fotos de los
  días (`workout/images`) y como la figura 3D, que es la misma para todos. Los recursos femeninos no se han tocado.

## Con qué ejercicio va cada ficha

Cada ficha se vincula con el ejercicio de la librería que se llama **exactamente igual**: en StrataFit, el nombre es lo que
identifica un ejercicio en el plan, el historial, los récords, las rutinas y la nube. Por eso no ha cambiado el nombre de
siempre de ninguno: los que se vincularon a mano en los lotes 01 a 10 se ven con el nombre de su lote, y los cinco «pull over» (L09-08, L09-09 y L13-01 a L13-03),
con el que pidió el propietario, pero siguen llamándose como siempre ([library/nombres](../../library/nombres/README.md)). Los ejercicios nuevos son tres, los que pidió el propietario: el cruce de poleas
de L08-02 y los pájaros en polea cruzada (L18-01) y con banda (L18-06).

### Los lotes 01 a 10 (16-12-2026)

- **Las 101 se vincularon**, a 101 ejercicios distintos (el 30-12-2026, tres dejaron su sitio a otras: L02-08, L02-10 y L03-02):
  - **90 por su nombre exacto**. Entre ellas, **L05-01B**, la ficha adicional del lote 05 («Curl martillo alterno»), con sus
    propios archivos, y **L10-02** («Jalón agarre neutro»), que reutiliza el vídeo y la portada de L09-10 («Jalón agarre
    estrecho»), por la referencia del manifiesto maestro y su SHA-256: los archivos están una sola vez.
  - **11 confirmadas a mano por el propietario**. Nueve, el 16-12-2026 a las 12:43: es el mismo movimiento con otro nombre en
    la librería (`--vincular`). Las otras dos, a las 21:08: L08-04 con el cruce de poleas de siempre, el de las poleas altas
    (`--anadir`), y L08-02 con el cruce de poleas nuevo, el de las poleas a la altura de los hombros, que hasta entonces
    estaba con el de siempre por su nombre (`--revincular`). En el JSON, `"vinculo": "confirmado por el propietario"`. Todas se
    ven con el nombre de su lote:

| Ficha | Nombre en la entrega (el que se ve) | Ejercicio de la librería (su nombre de siempre) |
| --- | --- | --- |
| L01-02 | Flexiones inclinadas | Flexiones con manos elevadas |
| L01-03 | Flexiones declinadas | Flexiones con pies elevados |
| L01-04 | Press banca con barra | Press banca |
| L01-05 | Press inclinado con barra | Press inclinado barra |
| L01-06 | Press banca con mancuernas | Press banca mancuernas |
| L01-07 | Press inclinado con mancuernas | Press inclinado mancuernas |
| L01-08 | Aperturas con mancuernas | Aperturas mancuernas |
| L02-04 | Remo con mancuerna | Remo mancuerna |
| L08-02 | Cruce de poleas | Cruce de poleas medio (nuevo, solo en la versión de pruebas) |
| L08-04 | Cruce de poleas alto | Cruce de poleas |
| L09-01 | Fondos en paralelas inclinado adelante | Fondos |

- **Ninguna sin vincular.** Hasta el 16-12 a las 21:08 lo estuvo L08-04, sin sus archivos.

### Los lotes 11 a 20 (30-12-2026)

- **Las 100 vinculadas**, a 100 ejercicios distintos y con el mismo material que en la librería:
  - **95 por su nombre exacto**, con ejercicios que hasta entonces se veían con su figura 3D.
  - **3 en lugar de la que tenía su ejercicio.** Se llaman como ejercicios que salieron de la librería por ser el mismo que otro
    (`data/aliases`, `EX_RETIRED`), y ese otro ya tenía una de los lotes 02 y 03. El propietario eligió la nueva (`--en-lugar-de`). La de
    antes sale con sus archivos y queda apuntada en el JSON (`relevadas`). El ejercicio sigue siendo el mismo, con su nombre y su historial:

    | Ficha | Nombre en la entrega | Ejercicio | En lugar de |
    | --- | --- | --- | --- |
    | L12-05 | Remo con mancuernas apoyado en banco inclinado | Remo con apoyo en pecho | L02-08 |
    | L13-01 | Jalón con brazos rectos | Pullover en polea | L02-10 |
    | L20-03 | Prensa 45° | Prensa | L03-02 |
  - **2 con un ejercicio que vuelve a la librería**, en la versión de pruebas y con su nombre de antes: los pájaros en polea cruzada
    (L18-01) y los pájaros con banda (L18-06). La librería los había quitado por ser el mismo que los pájaros en polea y el pull-apart con
    banda, pero su vídeo enseña otro movimiento, con el tronco inclinado ([library/nombres](../../library/nombres/README.md)).
- **Se miró cada una**: que el ejercicio, el material, el agarre, la postura y la variante del vídeo son los de su nombre. Lo que pedía mirar la
  entrega (el lastre de L11-01, las dos poleas de L16-04, los cinco remos al mentón, las cinco prensas, los dos topes de la hack…) está como dice.
- **Diez se hacen en su vídeo de otra forma que la que contaba «Cómo se hace»**: L12-09, L15-09, L16-04, L16-05, L16-07, L16-10, L17-05, L17-09, L19-03 y
  L20-02. En la versión de pruebas, su consejo y cómo se hace cuentan ahora lo que se ve, en español y en inglés (`LOT_HOWTO`, en `library/nombres`).
- **El grupo**, el de la librería. Solo cambia en uno: la entrega pone el pull-apart con banda (L15-01) en Espalda y la app lo tiene en Hombros, donde sigue.
- **Lo que se vio en los vídeos y no se ha tocado**: el remo Meadows (L11-09) se hace de cara al anclaje, y lo habitual es de lado, como dice su texto; el
  remo en Smith (L11-10), con las palmas hacia arriba; el peso muerto con barra hexagonal (L13-04) pinta los cuádriceps y la elevación Y (L18-04), el
  trapecio inferior, que no son los músculos principales que da la app a esos ejercicios.

### El remo alto en máquina (30-12-2026)

Era el último ejercicio de Espalda que se veía con su figura 3D. El propietario entregó su animación, la versión definitiva (V6), en un ZIP de una sola ficha.

- **Va con el ejercicio que ya había**, «Remo alto en máquina», que conserva su nombre, su grupo, sus músculos y su texto, como pidió. En la entrega se llama «Remo alto en máquina
  Hammer» («Hammer Strength Iso-Lateral High Row»), y el buscador de la app ya lo encontraba por «Hammer Strength High row» (`data/aliases`).
- **No trae ID y no se le ha inventado uno**: en el JSON, y en los nombres de sus archivos, se llama como en la entrega, `Remo_Alto_Hammer`.
- **El vídeo va tal cual**: 60 fotogramas en la postura de inicio, 24 de fundido, 60 en la final y 24 de vuelta. Su portada es la postura de inicio, también tal cual, porque es el primer
  fotograma: la de la entrega era la postura final, y la imagen habría saltado al empezar.
- **Los dos discos suben lo mismo**, unos 18 píxeles de los 540 del alto. Hacia atrás se separan: el de delante retrocede unos 56 y el otro, unos 17.

## Los archivos

`tools/animaciones.py` importa la entrega y no toca sus archivos:

```sh
python3 tools/animaciones.py StrataFit_Maestro_Lotes_01_a_10_Pruebas.zip [--vincular "L01-04=Press banca" …] [--informe informe.json]
python3 tools/animaciones.py ENTREGA_MAESTRA --en-lugar-de L20-03=L03-02          # la nueva, en el ejercicio que ya tenía otra
python3 tools/animaciones.py ENTREGA --sustituir MANIFIESTO --ids L01-05,L01-06   # los archivos de unas fichas, por los de una corrección
python3 tools/animaciones.py ENTREGA_MAESTRA --anadir "L08-04=Cruce de poleas"    # una ficha sin vincular, a un ejercicio
python3 tools/animaciones.py ENTREGA --anadir "Remo_Alto_Hammer=Remo alto en máquina"   # lo mismo, de una entrega de una sola ficha
python3 tools/animaciones.py --revincular "L08-02=Cruce de poleas medio"          # una ficha vinculada, a otro ejercicio
python3 tools/animaciones.py --portadas-del-video [--ids L05-07]                 # la portada, del primer fotograma del vídeo
python3 tools/animaciones.py --recomprimir 17 --ids L08-01,L08-02                # el vídeo, comprimido otra vez con ese CRF
python3 tools/animaciones.py --comprobar        # que lo del repositorio cuadra, archivo a archivo
```

Con `--anadir` y `--revincular`, el ejercicio puede ser también uno de los que añade la versión de pruebas
(`library/nombres`, `programs/ondulante`). `--revincular` no copia ni borra nada: la ficha sigue con sus archivos.

Repetir una importación no cambia nada: la ficha que ya tiene su ejercicio se queda con él, y sus archivos son los mismos. Comprobado con la de
los lotes 11 a 20, dos veces: el JSON, el índice y los 591 archivos quedan idénticos.

1. **Lo comprueba todo antes de copiar nada.** Para cada vídeo mira:
   - su SHA-256, contra el del manifiesto;
   - con ffprobe: H.264, 960 × 540, 60 FPS, sus fotogramas y su duración (los del manifiesto);
   - que va sin audio y en yuv420p;
   - que su índice (moov) va al principio, para que empiece a verse sin bajarlo entero.

   Para cada referencia, que su origen y su SHA-256 cuadran. Si algo falla, para.
2. **Copia el vídeo tal cual** a `src/media/ejercicios/m/`, con su huella en el nombre (`L01-01.3c3134e0.mp4`), y **su portada**
   (`L01-01-portada.<huella>.webp`). La de la entrega va también tal cual si es el primer fotograma del vídeo, a 960 × 540, como en
   los lotes 11 a 20. Si una entrega de una sola ficha trae otra, pero una de sus posturas es ese fotograma, va la postura. Si no, se hace
   con ese fotograma, en WebP con calidad 80, como en los lotes 01 a 10 (desde el 17-12-2026). Así la app pasa de la portada al vídeo sin salto. Un archivo que cambie es otro nombre: lo guardado en el móvil nunca se queda viejo.
3. **Hace la miniatura** de cada portada (`L01-01-mini.f3e02f0b.webp`, 216 × 216 px, para las filas de 48, 64 y 72 px hasta
   3×). Es un cuadrado alrededor de la figura, y fondo negro donde la portada no llega. No cambia nada más.
4. **Lo apunta** en `src/media/ejercicios/animaciones.json`: cada ficha, su ejercicio, sus huellas, su duración, de qué
   entrega viene, cuáles no se vincularon y por qué.
5. **Escribe `indice.js`**, lo que lee la app: por cada ejercicio, una cadena corta con la ficha, las huellas y los segundos.
   Ocupa 15 KB con 199 fichas; con las 1102 de todo el catálogo, unos 80.

**Las posturas no se copian.** El vídeo ya las lleva y la app no las usa. Siguen en la entrega, igual que las versiones del
pantalón aclarado de L09-08 a L10-10: la entrega no trae las originales anteriores, que guarda el propietario.

`build.py --pruebas` pone los archivos al lado de la página, en `media/ejercicios/m/`, y los cuenta en la huella de la versión.
La app publicada no los lleva. Son 594 archivos (198 vídeos, 198 portadas y 198 miniaturas) y 45,5 MB: 13,6 de los lotes 01 a 10, 31,6 de los lotes 11 a 20 y 0,2 del remo alto. Los de los lotes 11 a 20 pesan más porque
van tal cual llegaron: sus vídeos vienen con CRF 8 a 14 (220 KB de media; los de los lotes 01 a 10, 125) y sus portadas, con mucha calidad (93 KB; las otras, 12).

El visor, las instrucciones, los manifiestos, las posturas y las herramientas de la entrega no van en la app ni en el repositorio.

## Las correcciones del 16-12

El propietario entregó cuatro ZIP de corrección. `--sustituir` cambia los archivos de las fichas indicadas, por su ID, sin
crear ninguna ni cambiar su ejercicio. Los comprueba igual que los de la entrega maestra y borra los viejos que ya no usa nadie.
Si la entrega llama a una ficha de otra forma que la app, para sin copiar nada: no se inventa la equivalencia (desde el 17-12).

| Fichas | Entrega | Qué |
| --- | --- | --- |
| L01-05, L01-06, L01-07, L01-09 | `StrataFit_Lote_01_Integracion_Claude.zip` (R4, según su `INTEGRACION.json`) | Las cuatro que cambian. Las otras seis del ZIP son idénticas a las instaladas y no se tocan. |
| L09-08 | `StrataFit_L09-08_Pantalon_Blanco_Claude.zip` | El pantalón blanco (V3). |
| L09-09, L09-10 | `StrataFit_Lote_10_V15_Claude.zip` (su carpeta del lote 09, V14) | L10-02 sigue usando los archivos de L09-10. |
| L10-01, L10-03 a L10-10 | `StrataFit_Lote_10_V15_Claude.zip` (V15) | El lote 10 entero, salvo L10-02, que reutiliza los de L09-10. |

El cuarto ZIP, `StrataFit_L09_09_y_10_Pantalon_Blanco_PENDIENTE.zip`, no hizo falta: su L09-09 es idéntico al de la V15 y su
L09-10 (`f1ee59f3`) es una versión anterior a la V14 (`413533f8`). Cada sustitución queda apuntada en el JSON (`entregas`, con
`sustituye`). Los 16 vídeos nuevos cargan y se repiten en bucle sin salto: el primer fotograma y el último difieren menos
que el resto entre sí.

## Los retoques del 17-12

El propietario pidió, tras revisarlas, rehacer aquí tres cosas sin esperar a otra entrega. Ninguna cambia los fotogramas de
los vídeos, su duración ni a qué ejercicio va cada ficha:

| Qué | Cómo | Antes → ahora |
| --- | --- | --- |
| La portada no era el primer fotograma: al empezar el vídeo, la imagen saltaba (en L05-07, «Rueda abdominal», se veía). | `--portadas-del-video`, en las 100: el primer fotograma de su vídeo. | Diferencia media con el primer fotograma (sobre 255): en L05-07, de 10,2 a 0,3; en todas, menos de 1. |
| Portadas de dos tamaños: 22 a 960 × 540 y 78 a 640 × 360. | Las 100, a 960 × 540, en WebP con calidad 80, y su miniatura otra vez. | De 8 – 177 KB a 6 – 20 KB; 2,8 MB → 1,1 MB. |
| El lote 08, exportado con CRF 9: el doble de peso que el resto sin verse mejor. | `--recomprimir 17 --ids L08-01,…,L08-10`: H.264 High, CRF 17, sin audio y con el índice al principio. | De 178 – 361 KB a 89 – 154 KB por vídeo; 2,7 MB → 1,1 MB. |

Lo comprueban `--comprobar` y `tests/animaciones.test.mjs`. Cada retoque queda apuntado en el JSON (`retoques`, y en cada
ficha). Los 10 vídeos del lote 08 se parecen al original un 99,6 – 99,8 % (SSIM), tienen sus 168 fotogramas y siguen en
bucle sin salto. La caja gris detrás de la figura de L08-08 y la figura pequeña de L07-01 a L07-03 llegaron corregidas ese
mismo día (abajo).

## Las correcciones del 17-12

El propietario entregó tres ZIP más, que `--sustituir` integró por ID como los del 16-12. Sus portadas salen del primer
fotograma del vídeo, y los vídeos se copian tal cual: vienen con CRF 17, como pedía la revisión.

| Fichas | Entrega | Qué |
| --- | --- | --- |
| L08-08 | `StrataFit_L08-08_Fondo_Negro_Claude.zip` (R5, fondo negro puro) | Sin la caja gris: los píxeles de gris oscuro bajan de unos 218.000 a unos 18.000 por fotograma, como en el resto. Mismas posturas y encuadre. |
| L07-01, L07-02, L07-03 | `StrataFit_L07_01-03_Encuadre_Claude.zip` | El encuadre corregido: la figura, con el banco y las mancuernas, ocupa el 80 % del alto al inicio y el 89 % al final (antes, del 50 al 74 %). |
| L04-06 | `StrataFit_L04-06_Apertura_V4_Claude.zip` (V4) | Las elevaciones laterales con las dos posturas de la imagen de referencia del propietario; la figura, al 85 % del alto. |

Antes de integrarlas se comprobó que cada ficha se llama igual en la entrega y en la app. Los cinco vídeos tienen sus 168
fotogramas, las pausas quietas y el bucle sin salto; pesan de 139 a 238 KB (124 KB de media, contando todas). Una ficha sustituida
pierde los retoques de sus archivos de antes, y la entrega queda apuntada con cómo se hizo su portada (`portadas`).

## La corrección del 23-12

| Ficha | Entrega | Qué |
| --- | --- | --- |
| L02-04 | `StrataFit_L02-04_Remo_Banco_45_Fundido_Symmetry_Claude.zip` | El remo con mancuerna, en otra variante: de pie, con los dos pies en el suelo y la mano libre en lo alto del respaldo del banco, a 45° (antes, con la rodilla en un banco plano). |

La integró `--sustituir`, por su ID y sin crear ninguna ficha: solo cambian sus tres archivos. El vídeo se copia tal cual (188 KB,
2,8 s, 168 fotogramas, el bucle sin salto) y su portada sale de su primer fotograma. La entrega trae las dos posturas y su
portada, que no se usan.

- **Un manifiesto más corto.** El de esta entrega es de una sola ficha, suelta y con otros nombres (`video`, `loop_seconds`…).
  `tools/animaciones.py` lo lee igual (`delivery_rows`) y lo comprueba como los demás.
- **Lo que dice la ficha.** El consejo y cómo se hace cuentan ahora la variante de pie, con el texto de la entrega, en español y
  en inglés ([library/nombres](../../library/nombres/README.md), `LOT_HOWTO`).

## Cómo funciona por dentro

| Archivo | Qué |
| --- | --- |
| `index.js` | La animación de un ejercicio (`animOf`), su miniatura (`animThumb`) y su sitio en la ficha (`animStage`), y `globalThis.ffPruebas`. |
| `reproductor.js` | El vídeo: cuándo se crea, se para, sigue y se suelta. |
| `videos.js` | El vídeo guardado en el móvil (IndexedDB, base `ffanim`). |
| `indice.js` | Qué animación lleva cada ejercicio (lo escribe `tools/animaciones.py`). |
| `src/css/pruebas/animaciones.css` | El sitio en 16:9 sobre negro, la portada debajo, el vídeo encima y la miniatura en todo su recuadro. |
| `pruebas/animaciones.js` | Lo carga en la versión de pruebas. |

Cinco parches (`pruebas/parches/06-animaciones.json`; [cómo funcionan](../../../../pruebas/README.md#los-parches)) cambian
`extras/pictures` en la copia que compila la versión de pruebas:

- `exPicture` y `exPictureLater` dan la miniatura de la portada si la hay (`animThumb`);
- `exMotion` da el sitio del vídeo si lo hay (`animStage`) y, si no, la figura 3D de siempre;
- tras abrir la app, no se dibujan de antemano las miniaturas 3D de los ejercicios del plan que tienen animación.

### Carga, caché y memoria

- **Nada se carga de antemano.** Una miniatura (unos 4 KB) se descarga al verse su fila; la portada (de 6 a 170 KB), al abrir
  la ficha. El vídeo (170 KB de media; el mayor, 593 KB) se descarga cuando su sitio se ve en la pantalla.
- **El vídeo se descarga una sola vez.** Se guarda en el móvil, en IndexedDB (base `ffanim`), como las miniaturas de las
  figuras 3D (`fffig`). La siguiente vez sale de ahí, sin gastar datos. Se guardan como mucho 150 vídeos, unos 26 MB (33, si son de los que más pesan); los que
  llevan más tiempo sin verse se borran antes. Las miniaturas y las portadas las guarda el navegador, como las fotos. Son
  archivos de la librería, iguales para cualquiera: no se borran al cerrar la sesión. Sin IndexedDB, el vídeo se pide a su
  dirección.
- **El vídeo espera a que la ficha haya entrado** (`arrived`, 01-01-2027). Prepararlo le cuesta al móvil un momento, y a mitad de la entrada la
  frenaba: en el simulador del iPhone, al abrir una ficha la pantalla se quedaba parada 146 ms, y sin el vídeo, 41; en un Android simulado, 766
  y 422. Ahora el tirón más largo es la mitad ([los números](../../../../docs/tecnica/rendimiento.md#al-usarla)). Mientras, se ve la portada, que es
  su primer fotograma. Empieza a medio segundo de tocar, y su primer segundo es esa misma postura.
- **La memoria se libera.** Al cerrar la hoja o cambiar de ejercicio, el vídeo se para, se le quita la fuente y se borra, y
  su dirección `blob:` se suelta. Lo mismo si deja de verse más de 8 s. Nunca hay más de dos a la vez (hoy, uno). Con la app
  en segundo plano, se para.
- **La figura 3D no hace falta** para un ejercicio con animación: ni su motor ni su dibujo.
- **Si no puede moverse solo**, se queda la portada. Pasa con el iPhone en bajo consumo (al tocar la portada, empieza) y sin
  conexión con el vídeo aún sin guardar.

### Lo medido (16-12-2026)

Medido en Chromium, sirviendo la página en local. (Lo que tarda en estar listo. Desde el 01-01-2027 espera además a que la ficha entre.)

| Qué | Sin limitar | CPU ×4 y 4G (150 ms) |
| --- | --- | --- |
| Hasta que el vídeo se mueve, la primera vez | 52 ms | 467 ms |
| Hasta que el vídeo se mueve, desde lo guardado | 33 ms | 107 ms |
| La figura 3D, la primera vez (con su motor) | 115 ms | 483 ms |

- **Memoria**: tras abrir y cerrar 30 hojas seguidas, no queda ningún vídeo en la página y las 30 direcciones `blob:` están
  soltadas. Lo guardado en IndexedDB ocupa 3,47 MB.
- **La página** crece 11 KB, del índice y el código: de 1.983.699 a 1.994.685 bytes.

## Pruebas

- `tests/animaciones.test.mjs`, sin navegador:
  - cada archivo es el del JSON (SHA-256), con su huella en el nombre, y no sobra ni se repite ninguno;
  - las 199 fichas, vinculadas a 199 ejercicios distintos (184 por su nombre exacto, las 12 que confirmó el propietario, cada una con
    el suyo, y 3 por el nombre que tenía antes su ejercicio), y ninguna sin vincular;
  - las 100 de los lotes 11 a 20, con el material de su ejercicio; las 3 que relevaron a otra, y que de la de antes no queda nada;
  - el remo alto en máquina, con sus archivos tal cual y su nombre de siempre; y que en Espalda, Pecho y Hombros no falta ninguno;
  - las 22 sustituidas (16 el 16-12, 5 el 17-12 y 1 el 23-12), con su entrega y su vídeo, y L10-02 con los de L09-10;
  - L05-01B y L10-02 → L09-10; las duraciones;
  - `indice.js` es el que sale del JSON, y la app publicada no lleva nada.
- `tests/animaciones.py`, en el navegador:
  - la app publicada, igual;
  - las miniaturas (con el nombre del lote de cada ejercicio, si lo tiene), y los 594 archivos en la web;
  - los 529 ejercicios de la librería, uno a uno: cada uno con su animación, si la tiene, y los demás, sin ninguna;
  - el vídeo: 16:9, sin sonido, en bucle, sin controles, que se mueve y con las duraciones de la entrega;
  - L10-02 y L05-01B; una de las 9 confirmadas a mano (press banca); una de los lotes 11 a 20 (hack squat); el remo alto en máquina, que empieza en su portada, llega a la otra postura y vuelve sin salto; uno sin animación; que se guarda y la segunda vez no se pide; que se suelta al cerrar; uno a la vez;
    en segundo plano; «Reducir animaciones»;
  - sin conexión, con perfil de mujer y en inglés.

  Con WebKit o Firefox sin códecs H.264 en Linux, lo del vídeo que se mueve se dice y no se prueba.

## Cómo volver atrás

- **Los lotes 11 a 20.** Revertir la fusión de su solicitud (`git revert -m 1 <la fusión>`, en una solicitud nueva) y dejar que GitHub la publique: se van sus archivos, sus vínculos y
  su índice, y esos ejercicios vuelven a su figura 3D; los tres relevados, a la animación de los lotes 02 y 03; y los dos que volvieron a la
  librería salen otra vez de ella (lo que se haya guardado con ellos conserva su nombre). La rama `respaldo-antes-animaciones-11-20` es `main`
  justo antes.
- **El remo alto en máquina.** Revertir la fusión de su solicitud: vuelve a su figura 3D. No sustituyó ningún archivo.
- **Solo una de las tres relevadas.** Sus archivos están en la historia del repositorio (y en esa rama): se vuelven a poner en
  `src/media/ejercicios/m/`, con su ficha en el JSON en lugar de la nueva, y se rehace el índice (`tools/animaciones.py --indice`).
- **Los lotes 01 a 10.** Lo mismo con la suya; su rama es `respaldo-antes-animaciones-01-10`. La app publicada no cambia en ningún caso.
- **Quitar solo las animaciones.** Borrar esta carpeta, `src/media/ejercicios`, `src/css/pruebas/animaciones.css`,
  `pruebas/animaciones.js` y `pruebas/parches/06-animaciones.json`. Los ejercicios vuelven a su figura 3D.
- **Lo guardado en el móvil** (la base `ffanim`) no estorba. Se puede borrar desde el navegador.
- **Los datos de los usuarios no cambian en ningún caso**: ni el plan, ni el historial, ni la nube.

## Para llevarlo a la app publicada

Con autorización:

1. Llevar `index.js`, `reproductor.js` y `videos.js` a `extras/pictures` (o junto a él), con import en vez de
   `globalThis.ffPruebas`, y quitar sus parches.
2. Que `build.py` copie `src/media/ejercicios` al paquete (`dist/app/media/`). No debe ir en la lista de precarga del service
   worker: se descarga al verse.
3. En el service worker (`static/sw.js`), lo que ya hace el de la versión de pruebas desde el 01-01-2027, con los parches de
   [`28-paquete.json`](../../system/paquete/README.md#el-service-worker): los MP4, siempre de la red, porque ya van en `ffanim` y el móvil
   los pide por trozos (`Range`); y las portadas y las miniaturas, que llevan su huella en el nombre y nunca cambian, de su caché y sin
   volver a preguntar por ellas. Con los 198 vídeos de hoy son unos 45 MB como mucho que no se guardan dos veces; con el catálogo
   entero serían unos 190.

Para el catálogo entero (551 masculinas y 551 femeninas, unos 145 MB de vídeo), el índice puede ir aparte y descargarse al
abrir la librería, en vez de dentro de la página.
