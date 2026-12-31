# Productos verificados: los valores que corrigen los usuarios los da por buenos la administración (versión de pruebas)

Solo en la versión de pruebas (<https://victorroma01.github.io/Fitflow/pruebas/>), desde el 30-12-2026. La app publicada no cambia.

Ese mismo día, un usuario ya podía [corregir un valor](../v5/README.md#corregir-un-valor) de un producto de la Librería que no fuera el de su etiqueta, pero solo para su cuenta. El
propietario pidió dos cosas más:

- que la **verificación final** la dé un administrador, y que un producto verificado **ya no lo puedan editar los usuarios**, solo los administradores, a petición de un usuario y tras revisarlo;
- alguna medida contra el **abuso** y contra los **valores irreales**.

## Qué se ve

### El usuario

1. **Corrige** los valores que no son los de su etiqueta, en la ficha del producto, y dice si son por 100 g o por 100 ml. **Le valen desde ese momento** en su cuenta, y a la vez se envían a
   revisar. Debajo de los valores lo pone: «Lo resaltado lo has corregido tú. Lo estamos revisando: cuando esté verificado, saldrá así para todos».
2. Cuando la administración lo verifica, le sale un aviso, y el producto queda **«Verificado»**, con una etiqueta verde en la ficha y en las listas, para todos los usuarios. Al anotarlo ya no hay que
   comprobar nada con la etiqueta.
3. Un producto verificado **no se puede corregir**. En lugar de «Corregir» tiene **«Pedir revisión»**: se ponen los valores de la etiqueta y se envían, pero los del producto no cambian hasta que la
   administración los revise.
4. Si se rechaza, también se le avisa, con lo que haya escrito la administración. Lo que corrigió le sigue valiendo a él, solo en su cuenta. «Volver a los valores de la Librería» lo deshace y retira la
   propuesta.

Lo ya anotado en las comidas no cambia nunca, ni al corregir ni al verificar.

### La administración: Perfil → Administración → Productos por revisar

Con una cuenta que tenga el rol de administrador, y desde la versión de pruebas:

1. **Cuántos hay** lo dicen la fila «Administración» de Perfil y la entrada «Productos por revisar».
2. **La lista** lleva un producto por fila, primero el que más tiempo espera: cuántos valores cambian, quién lo propone (o cuántos usuarios) y desde cuándo. «Mirar bien» señala los que tienen un cambio muy
   grande o unas kcal que no cuadran. «Ya verificado: piden revisarlo» es la petición sobre uno que ya lo estaba.
3. **Al abrir uno** están los valores que propone, en campos, y debajo de cada uno que cambia, el que hay ahora. «Ver su etiqueta en Open Food Facts» abre su página, donde suele haber una foto de la
   etiqueta. Si lo han propuesto varios, arriba se elige cuál se mira.
4. Se cambia lo que haga falta y:
   - **«Verificar»**, que pregunta antes, lo deja así para todos y da por resueltas todas las propuestas de ese producto;
   - **«Rechazar»** deja escribir por qué (es opcional) y se lo dice a quien lo envió. No cambia nada más.
5. **Sin que nadie lo pida**: en la ficha de cualquier producto de la Librería, la administración tiene «Verificar» donde los demás tienen «Corregir». Desde ahí corrige lo que encuentre, cambia lo que ya
   estaba verificado o le quita la verificación, y vuelve a la ficha.

## Contra los valores irreales y contra el abuso

Los límites valen para todos, también para la administración. Se miran los ocho valores de la etiqueta, no solo los que se han cambiado, porque lo que se verifica es la etiqueta entera.

**Lo que no puede ser no se guarda ni se envía** (`labelProblem`, en [v5/label.js](../v5/label.js)). Se dice debajo de su campo:

| Qué | Ejemplo |
| --- | --- |
| Un valor fuera de su tope: de 0 a 900 kcal, y de 0 a 100 g lo demás | 950 kcal |
| Más saturadas que grasas, o más azúcares que hidratos | 17 g de grasas, 18 de ellas saturadas |
| Grasas, hidratos y proteínas que suman más de 100 g (100,5, por los redondeos) | 60 + 30 + 20 |
| Unas kcal que no pueden salir de sus grasas, hidratos y proteínas | 690 con 5 g de grasas, 20 de hidratos y 10 de proteínas, que dan 165: son los kJ |

**Las kcal** se calculan como en una etiqueta: 9 por gramo de grasa, 4 de hidratos y de proteínas, y 2 de fibra. Como una etiqueta de verdad se aparta algo de esa cuenta, hay un mínimo y un máximo
(`energyRange`):

- **por abajo**, 7,65 por gramo de grasa y 3 por gramo de proteína, menos 15. Los hidratos no cuentan, porque los edulcorantes casi no dan kcal;
- **por arriba**, la cuenta entera más lo que pueda dar lo que falta hasta 100 g. En un alimento, casi nada, porque suele ser agua: 0,7 por gramo, más la fibra. En una bebida puede ser todo alcohol: 7 por gramo. A
  eso se le suma un 5 % y 15 kcal, por las etiquetas que van por ración y se pasan a 100 g.

Los márgenes salen de probarlos con la propia Librería (30-12-2026): en una muestra del 6 % del catálogo, 119.206 productos con esos cuatro datos, el 98 % los cumple. Los que no, vistos uno a uno en otra
muestra, eran datos equivocados (los kJ en lugar de las kcal, las de una ración, una coma mal puesta) o redondeos de etiquetas por ración, y por eso está el 5 % de más.

**Lo que puede ser, pero es raro, se pregunta antes de guardarlo** («¿Es lo que pone en tu etiqueta?», `labelDoubts`), y a la administración le sale señalado:

- un valor que cambia mucho respecto al de la Librería: más de un tercio y, además, más de 60 kcal, 1 g de sal u 8 g de lo demás;
- unas kcal que se apartan de la cuenta más de 25 y más de un quinto. Le pasa al 4 % de la Librería.

**El abuso:**

- **Nada de lo que propone un usuario les sale a los demás** hasta que una persona lo verifica.
- **Diez propuestas por cuenta** a la vez, como mucho. La siguiente le vale a él y espera en su móvil a que se resuelva alguna: «Ya tienes diez en revisión: se enviará cuando revisemos alguna».
- **Todo esto lo exigen también las reglas de Firestore**, así que no sirve saltarse la app: cada cuenta escribe solo en sus diez huecos y con su usuario, con valores que puedan ser, y no puede corregir lo
  verificado ni verificar nada.
- La administración ve siempre qué usuario propone cada cosa.

## En la nube

Dos colecciones de Firestore, con reglas nuevas que solo se añaden a las que había (autorizadas por el propietario el 30-12-2026). La Librería, en Supabase, no se toca: la app solo la puede leer.

**`foodReviews/{uid}-{0…9}`**, una propuesta en cada hueco:

| Campo | Qué |
| --- | --- |
| `uid`, `u` | De quién es: su identificador y el usuario con el que firma (`@ana` en una cuenta con correo). |
| `c`, `n`, `b` | El producto: su código, sin los ceros de delante, su nombre y su marca. |
| `g` | `'g'` o `'ml'`: por 100 de qué son los valores. |
| `l`, `p` | Lo que había y lo que pone la etiqueta. Ocho enteros cada uno, en este orden: energía (en décimas de kcal), grasas, saturadas, hidratos, azúcares, fibra, proteínas y sal (en centésimas de gramo). −1, sin dato. |
| `k` | `'c'`, una corrección, o `'r'`, la petición de revisar uno ya verificado. |
| `at` | Cuándo (ms). |
| `st` | `'p'` pendiente, `'v'` verificada o `'n'` rechazada. |
| `rp`, `ra` | Lo que contesta la administración, hasta 300 letras, y cuándo. |

**`foodVerified/index`**, un solo documento con todos los verificados: `p`, una línea por código, y `m`, cuándo cambió. La línea lleva, separados por comas, los ocho valores, 1 (por 100 g) o 2 (por 100 ml) y
cuándo se verificó: `2150,1250,210,0,-1,-1,2400,100,1,1798639687396`. No dice quién lo propuso ni quién lo verificó.

- **Un documento, y no uno por producto**, porque el plan gratuito cuenta las lecturas (50.000 al día, entre todas las cuentas). Así, saber todo lo verificado es **una lectura cada seis horas**, y se guarda en el
  móvil: vale también sin conexión y en las listas, sin preguntar por cada producto.
- **Una línea de texto, y no una lista**, porque Firestore indexa cada elemento de una lista y un documento no admite más de 40.000 índices: con unos tres mil productos se habría llenado. En texto caben los
  **nueve mil** que dejan las reglas. Con esos, el documento ocupa algo más de medio megabyte (el tope es uno). Si algún día se acerca, hay que repartirlo, por ejemplo, por la última cifra del código.

**Lo que dejan hacer las reglas** (`firestore.rules`; una a una, en `tests/rules.test.mjs`):

| | Una cuenta | El admin |
| --- | --- | --- |
| `foodReviews` | Lee, escribe y borra lo de sus diez huecos. Lo que escribe tiene que ser una propuesta suya, pendiente, con valores posibles y de un producto sin verificar (o una petición de revisión) | Las lee todas, cambia solo `st`, `rp` y `ra`, y las borra |
| `foodVerified/index` | La lee | La escribe. No la puede borrar entera |

Los límites de los valores están dos veces, en `v5/label.js` y en `firestore.rules` (`possibleLabel`): **si cambian en un sitio, hay que cambiarlos en el otro**. En las reglas, el margen de las kcal es una más ancho,
para que un redondeo no haga rechazar lo que la app ha dado por bueno. Una de las pruebas compara los dos con 260 etiquetas al azar.

Esos límites son para lo que se propone (`p`), no para lo que había (`l`): la Librería tiene fichas con cifras que no pueden ser, hasta de 1.000 kcal, y son las primeras que hay que poder corregir. Para `l` valen los
topes de la propia Librería (`validValues`).

Lo que la nube no admite no se vuelve a enviar, porque se quedaría delante de las demás propuestas para siempre: al usuario le queda como una corrección solo suya.

**Lo que cuesta**: proponer, unas tres lecturas y una escritura; mirar si se ha resuelto, tantas lecturas como propuestas tenga, y solo si tiene alguna pendiente; la lista de la administración, una lectura por
propuesta; verificar, una escritura, y otra por cada propuesta que se resuelve.

## En el móvil

- **`S.foodLib.x[código]`**, con lo corregido (`v`), va la revisión (`r`), así que la ven todos los dispositivos de la cuenta: `{ s: 'q' }` por enviar, con lo que se enviará en `d` (y `w: 1` si espera a que haya
  hueco); `{ s: 'p', i }` en revisión, en su hueco `i`; o `{ s: 'n', m }` rechazada, con lo que se le dijo. `k`, si era una corrección o una petición.
- **`ffverif`** (localStorage), los productos verificados y cuándo se pidieron. No es de la cuenta: se queda al cerrar la sesión.

**Cuándo se habla con la nube** (`index.js`), después de una sincronización o al volver la conexión:

- se envía lo que esté por enviar;
- cada diez minutos, como mucho, se mira si se ha resuelto alguna propuesta, si hay alguna pendiente. Lo resuelto se dice, se borra de la nube y se traen los verificados;
- cada seis horas, los verificados;
- la administración, cada diez minutos, cuántos esperan.

```mermaid
flowchart LR
  A[El usuario corrige] -->|le vale ya, en su cuenta| B[(foodReviews)]
  B --> C{La administración}
  C -->|Verificar| D[(foodVerified)]
  C -->|Rechazar| E[Aviso al usuario]
  D -->|sale así para todos| F[Producto verificado]
  F -->|Pedir revisión| B
```

## Cómo está hecho

| Módulo | Qué hace |
| --- | --- |
| `index.js` | La entrada: cuándo se habla con la nube y los avisos de lo resuelto. |
| `propuestas.js` | Las propuestas en la nube: los diez huecos, la cola de envío, lo resuelto y, para la administración, verificar y rechazar. |
| `verificados.js` | Los productos verificados: traerlos, guardarlos y ponérselos a una ficha (`withVerified`). |
| `administracion.js` | La lista y la página de cada producto. |
| [`v5/label.js`](../v5/label.js) | Lo puro: los límites, las dudas, y pasar los valores de la app a los de la nube y al revés. Sin pantalla ni red. |
| [`v5/labelform.js`](../v5/labelform.js) | El formulario de los valores, el mismo para el usuario y para la administración. |
| [`v5/fix.js`](../v5/fix.js) | Corregir y pedir una revisión, desde la ficha. |

Los estilos están en `src/css/pruebas/verificar.css` y `nutricion5.css`, y el inglés, en `src/js/i18n/en-verificar.js` y `en-nutricion5.js`.

En la app publicada solo se toca, con `pruebas/parches/24-verificar.json`: `account/admin` (la entrada), `cloud/erase` (lo que se borra), y `data/legal`, `i18n/en-legal` y `cloud/consent` (el texto legal). La nota de la fila
«Administración» de Perfil la suma [system/contacto](../../system/contacto/README.md) (`adminNote`).

**Quién manda, al enseñar un producto** (`v5/fix.js`, `foodNow`): lo verificado; si no lo está, lo que corrigió el usuario; y si no corrigió nada, la Librería. Lo que corrigió no se borra al verificarse: si la
administración quita la verificación, le vuelve a valer.

**Si dos cosas pasan a la vez:**

- *El usuario corrige un producto que se acaba de verificar*, y su móvil aún no lo sabe. Las reglas rechazan la propuesta, la app trae los verificados y sale el valor verificado.
- *El usuario cambia o retira la suya mientras la administración la está mirando.* El producto se verifica igual, pero la que ha cambiado sigue pendiente (se escribe solo si es la misma versión que se ha visto,
  `updateTime`).
- *Dos administradores verifican a la vez*: cada escritura cambia solo la línea de su producto.

## Lo que no hace

- **No avisa con la app cerrada**, ni al usuario ni a la administración: la app no tiene notificaciones.
- **No se puede enviar una foto de la etiqueta.** Para comparar está la de Open Food Facts, si la tiene. Guardar fotos necesitaría Cloud Storage, que no entra en el plan gratuito.
- **No se puede bloquear a un usuario** que envíe propuestas sin sentido. Como mucho puede tener diez a la vez, y solo las ve la administración.
- **No cambia los demás datos del producto**: ni el nombre, ni el Nutri-Score, ni las vitaminas y minerales.
- **Es por código de barras.** El mismo producto con otro código (otro tamaño de envase, por ejemplo) se verifica aparte.

## Los textos legales

Con permiso del propietario (30-12-2026), y en borrador, como los demás: la **Política de privacidad** lleva desde la 1.0.7 (hoy, la 1.0.8), en su apartado 2, un párrafo, «Correcciones de productos», que dice qué se guarda, para qué, quién lo lee y
cuándo se borra. No cambia nada más, ni hay que volver a aceptar nada.

Se borran con «Borrar todos los datos», al retirar el consentimiento y con «Eliminar cuenta». La app publicada no conoce estas propuestas: si alguien elimina su cuenta desde ella, las borra la
[limpieza mensual](../../../../docs/tecnica/backend.md#limpieza-de-cuentas). Lo verificado se queda, porque no dice de quién salió.

**Para la revisión de un profesional**, antes de publicarlo: si hace falta decirlo también en los apartados de para qué se usan los datos (3), con qué base (4), quién los lee (6) y cuánto se guardan (15 y 16).

## Pruebas

- `tests/verificar.py`: con varios móviles y el Firebase de prueba (`tests/fakefb.py`), todo lo de arriba. En la CI, lo principal se pasa además con el emulador de Firebase, que aplica las reglas de verdad
  (`python3 build.py --emulador --pruebas` y `SF_CLOUD=emulador`).
- `tests/rules.test.mjs`: las reglas, una a una, y que la app y las reglas admiten lo mismo.
- `tests/nutricion_v5.test.mjs`: los límites, las dudas y las conversiones, sin navegador.
- `tests/v5_corregir.py`: el formulario, en la ficha.
- `tests/cloud.py`, con el emulador: la limpieza borra las propuestas de una cuenta que ya no existe.
- `tests/layout.py`, `tests/a11y.py` y `tests/contrast.py` recorren también el formulario, la lista y la página de un producto.

## Cómo volver atrás

Borrar esta carpeta, `pruebas/verificar.js`, `pruebas/parches/24-verificar.json`, `src/css/pruebas/verificar.css`, `src/js/i18n/en-verificar.js` y `tests/verificar.py`, y en `nutrition/v5` lo que los llama: `foodNow`, `valuesNote` y
`saveFix` (`fix.js`), `rowNow` (`library.js`) y `kcalNow` (`state.js`). Las reglas y las dos colecciones se pueden quitar después: nadie más las usa. Lo que haya corregido cada usuario sigue en su cuenta.

## Para llevarlo a la app publicada

Con autorización, y a la vez que [Nutrición V5](../v5/README.md), de la que depende: hacer en sus módulos lo que dicen los parches, unir el párrafo de la política con los textos que se publiquen, y poner al día «Datos en
Firestore» y «Borrar», en [backend.md](../../../../docs/tecnica/backend.md). Las reglas ya están desplegadas.
