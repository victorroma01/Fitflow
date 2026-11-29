# Versión de pruebas (temporal)

Una copia de la app con lo que hay en esta carpeta, para probar cosas sin tocar la app publicada. Hoy lleva dos cosas, pedidas
por el propietario el 29-11-2026:

- el **diagnóstico de la integración entre Firebase Authentication y Supabase** (la biblioteca de alimentos: `supabase.js`);
- **Nutrición V5** (`nutricion.js`): el rediseño de Nutrición con el botón +, la hoja «Añadir alimento» de cuatro pestañas y la
  **Librería** de alimentos de Supabase, para revisarlo aquí antes de llevarlo a la app. Su código está en
  [src/js/nutrition/v5](../src/js/nutrition/v5/README.md), que dice qué hace, qué pide a Supabase y qué queda por decidir.

Lo que se anota en Nutrición con la versión de pruebas va a la misma cuenta que la app: se ve también en la app publicada (lo
de la Librería, con sus valores; lo que no tiene dato, como 0, que es como la app cuenta siempre lo que falta).

- **Dónde:** <https://victorroma01.github.io/Fitflow/pruebas/>, en la misma web que la app. Por eso entra con la misma cuenta,
  App Check y la restricción de la clave de Firebase (`https://victorroma01.github.io/*`) la dejan pasar igual, y no hay que
  tocar nada de eso. En el iPhone, Safari no comparte la sesión con la app instalada en la pantalla de inicio: se entra con el
  usuario y la contraseña de siempre.
- **Qué es:** el archivo único de la app (sin service worker) con los módulos de aquí dentro, una cinta «Versión de pruebas»
  sobre la barra de pestañas y, en su CSP, la dirección de Supabase. No sale en los buscadores (`noindex`).
- **Quién:** cualquiera que abra la dirección ve la app de siempre con la cinta. Con la sesión iniciada, la cinta es el botón
  «Pruebas · Supabase», que abre el diagnóstico. Hasta el 29-11-2026 solo se abría con la cuenta de admin; desde entonces, con
  cualquier cuenta, para validar también una normal mientras duren las pruebas. No da permisos de admin a nadie, no abre nada
  más de la app y no cambia los claims de ninguna cuenta.

## El diagnóstico de Supabase (`supabase.js`, `supabase.css`)

Cada ronda son siete llamadas, una detrás de otra, a `https://geczdfrycywzziphetfk.supabase.co/rest/v1/rpc/<función>` (POST),
con las cabeceras `apikey` (la clave publicable), `Authorization: Bearer` y el token de Firebase de la sesión, `Content-Type:
application/json` y `Content-Profile: stratafit_api`. La séptima va sin `Authorization`, como la haría alguien que no ha entrado:

| # | Función | Parámetros | Tiene que dar |
| --- | --- | --- | --- |
| 1 | `search_foods_v1` | `p_query: atun`, `p_lang: es` | una lista de alimentos |
| 2 | `search_foods_v1` | `p_query: almond`, `p_lang: en` | una lista de alimentos |
| 3 | `lookup_food_v1` | `p_code: 8410090051363` | su ficha (estado `pass`) |
| 4 | `lookup_food_v1` | `p_code: 00000000050968` | su ficha (estado `pass`; lleva a otro código, el canónico) |
| 5 | `lookup_food_v1` | `p_code: 00000000002820` | estado `hold`, sin ficha nutricional |
| 6 | `search_foods` | `p_query: atun` | acceso denegado (401 o 403) |
| 7 | `search_foods_v1`, sin sesión | `p_query: atun`, `p_lang: es` | acceso denegado (401: `require_firebase` pide una sesión de Firebase) |

De cada una enseña el estado HTTP, el tiempo de respuesta, cuántos resultados (una búsqueda: las filas; un código: 1 si trae
la ficha) y el error de Supabase si lo hay, y si **pasa**, **falla** o queda **sin decidir** (un error distinto del que se
espera, o el límite de llamadas). Lo que tienen que dar las pruebas 3 a 5 sale de la biblioteca (`off_2m.scan_quality`,
consultada el 29-11-2026).

- **Rondas y tiempos:** «Hacer las 7 pruebas» hace una ronda; «Medir en caliente», cinco seguidas; «Renovar el token y
  repetir», una con un token nuevo. Una ronda es **en frío** si es la primera de la página o llega tras más de 5 minutos sin
  llamadas (conexión nueva y, si ha pasado rato, quizá Supabase ya sin nada en caché); si no, **en caliente**. La tabla de tiempos da,
  de cada prueba, la mediana en frío y en caliente. Cada ronda gasta 5 de las 60 llamadas por minuto que Supabase deja a cada
  cuenta (`stratafit_api.check_rate_limit`; la 6 se deniega antes de llegar a la función y la 7 no lleva cuenta): «Medir», 25.
- **Sesión y token:** cada ronda apunta si es la cuenta de admin o una normal (por el claim `role`), la sesión (cambia si
  cambia la hora en que se entró, `auth_time`: al volver a entrar, o con otra cuenta) y si el token se renovó: a petición, o
  lo hizo la app, que lo renueva al empezar a sincronizar tras abrirse y cuando le quedan menos de 5 minutos (cambia su `iat`).
- **Dónde se guardan:** en `sessionStorage` de la pestaña (`ffpruebas-supabase`, como mucho 40 rondas). Siguen al recargar,
  al cerrar la sesión y al volver a entrar, y se van al cerrar la pestaña. No llevan el token, ni el uid, ni el usuario, ni el
  correo: de la cuenta, solo si es la de admin y las horas de su sesión y de su token.
- **El informe:** «Copiar el informe» (también se ve en «Ver el informe») da en texto las comprobaciones (cuenta de admin,
  cuenta normal, sin sesión, renovación del token, volver a entrar, en frío y en caliente), los tiempos y cada ronda con sus
  siete pruebas, sin tokens, contraseñas ni datos personales. «Borrar los resultados» los quita.
- **El token:** sale de `cloud/auth` (`idToken`, el `getIdToken()` de la app: lo renueva si le quedan menos de 5 minutos;
  «Renovar el token» lo pide nuevo aunque no toque) y solo va en la cabecera `Authorization`. No se enseña, no se guarda y no
  se escribe en ningún registro; un error que lo repita sale con `[token]`. Del token solo se leen, en memoria, los datos que
  mira Supabase (si es de este proyecto, por el emisor y la audiencia, como exige `stratafit_api.require_firebase`; el
  proveedor y el claim `role`) y sus horas: `auth_time`, `iat` y `exp`.
- **El claim `role`:** Supabase lo usa como rol de Postgres; sin él, `anon`. Las cuentas normales no lo llevan. La de admin
  lleva `role: admin` (así la reconoce la app, y las reglas de Firestore), así que en Supabase hay un rol de Postgres `admin`,
  creado por el propietario el 29-11-2026: sin privilegios administrativos, sin heredar de otros roles y con permiso solo para
  `search_foods_v1` y `lookup_food_v1` (comprobado ese día en el catálogo de Postgres, como que las funciones privadas y las
  tablas siguen cerradas). Sin ese rol, Supabase rechazaría las llamadas de esa cuenta; el diagnóstico enseña el claim y lo
  recuerda.
- **No cambia nada:** ni App Check, ni la restricción de las claves, ni la entrada, ni las reglas de Firestore, ni los permisos
  de Supabase, ni los datos de los usuarios. En Supabase, cada llamada a las funciones `_v1` cuenta para su límite. Firebase
  sigue en el plan Spark y Supabase en el Free.

Lo prueba `tests/supabase_pruebas.py` (en la batería: `tests/run.sh`), con un Supabase y una renovación del token de prueba
que contestan como los de verdad, y también que la app publicada no lleva nada de esto.

## La validación con una cuenta normal

En la misma pestaña de principio a fin (las rondas se guardan en ella):

1. Entrar con la cuenta normal de pruebas, tocar «Pruebas · Supabase» y «Hacer las 7 pruebas»: la ronda en frío.
2. «Medir en caliente: 5 rondas seguidas».
3. «Renovar el token y repetir».
4. Cerrar la sesión (Perfil → Ajustes → «Cerrar sesión», al final), volver a entrar y hacer otra ronda.
5. Si se quiere otra medida en frío: esperar más de 5 minutos sin llamadas y hacer otra ronda.
6. «Copiar el informe» y mandarlo.

## Cómo quitarla

0. Nutrición V5, si no ha pasado a la app: lo que dice su [README](../src/js/nutrition/v5/README.md#cómo-quitarla).
1. Borrar esta carpeta (`pruebas/`) y `tests/supabase_pruebas.py`.
2. En `build.py`, la opción `--pruebas`: su línea de la cabecera, `PRUEBAS_DIR` y `PRUEBAS_CONNECT`, el parámetro `pruebas` de
   `stage` (y su bloque) y el de `main`. El parámetro `connect` de `csp_meta` y `page` puede quedarse.
3. En `tests/run.sh`, las líneas de la versión de pruebas; en `.github/workflows/pruebas.yml`, el paso «Versión de pruebas».
4. En `docs/tecnica/pruebas.md`, su fila. Con la siguiente publicación, `/pruebas/` deja de estar en la web.
