# Versión de pruebas (temporal)

Una copia de la app con lo que hay en esta carpeta, para probar cosas con la cuenta de admin sin tocar la app publicada. Hoy
lleva una sola cosa: el **diagnóstico de la integración entre Firebase Authentication y Supabase** (la biblioteca de
alimentos), pedido por el propietario el 29-11-2026. No sustituye al buscador de alimentos de la app.

- **Dónde:** <https://victorroma01.github.io/Fitflow/pruebas/>, en la misma web que la app. Por eso entra con la misma cuenta,
  App Check y la restricción de la clave de Firebase (`https://victorroma01.github.io/*`) la dejan pasar igual, y no hay que
  tocar nada de eso. En el iPhone, Safari no comparte la sesión con la app instalada en la pantalla de inicio: se entra con el
  usuario y la contraseña de siempre.
- **Qué es:** el archivo único de la app (sin service worker) con los módulos de aquí dentro, una cinta «Versión de pruebas»
  sobre la barra de pestañas y, en su CSP, la dirección de Supabase. No sale en los buscadores (`noindex`).
- **Quién:** cualquiera que abra la dirección ve la app de siempre con la cinta. Solo con la cuenta con rol de admin la cinta
  es el botón «Pruebas · Supabase», y solo para ella se abre la página y se hacen las llamadas.

## El diagnóstico de Supabase (`supabase.js`, `supabase.css`)

Seis llamadas, una detrás de otra, a `https://geczdfrycywzziphetfk.supabase.co/rest/v1/rpc/<función>` (POST), con las
cabeceras `apikey` (la clave publicable), `Authorization: Bearer` y el token de Firebase de la sesión, `Content-Type:
application/json` y `Content-Profile: stratafit_api`:

| # | Función | Parámetros | Tiene que dar |
| --- | --- | --- | --- |
| 1 | `search_foods_v1` | `p_query: atun`, `p_lang: es` | una lista de alimentos |
| 2 | `search_foods_v1` | `p_query: almond`, `p_lang: en` | una lista de alimentos |
| 3 | `lookup_food_v1` | `p_code: 8410090051363` | su ficha (estado `pass`) |
| 4 | `lookup_food_v1` | `p_code: 00000000050968` | su ficha (estado `pass`; lleva a otro código, el canónico) |
| 5 | `lookup_food_v1` | `p_code: 00000000002820` | estado `hold`, sin ficha nutricional |
| 6 | `search_foods` | `p_query: atun` | acceso denegado (401 o 403) |

De cada una enseña el estado HTTP, el tiempo de respuesta, cuántos resultados (una búsqueda: las filas; un código: 1 si trae
la ficha) y el error de Supabase si lo hay, y si **pasa**, **falla** o queda **sin decidir** (un error distinto del que se
espera). Lo que tienen que dar las pruebas 3 a 5 sale de la biblioteca (`off_2m.scan_quality`, consultada el 29-11-2026).

- **El token:** sale de `cloud/auth` (`idToken`, el `getIdToken()` de la app: lo renueva si le quedan menos de 5 minutos) y
  solo va en la cabecera `Authorization`. No se enseña, no se guarda y no se escribe en ningún registro; un error que lo repita
  sale con `[token]`. Del token solo se leen, en memoria, los datos que mira Supabase: si es de este proyecto (emisor y
  audiencia, como exige `stratafit_api.require_firebase`), el proveedor y el claim `role`.
- **El claim `role`:** Supabase lo usa como rol de Postgres; sin él, `anon`. Las cuentas normales no lo llevan. La de admin
  lleva `role: admin` (así la reconoce la app, y las reglas de Firestore), así que en Supabase hay un rol de Postgres `admin`,
  creado por el propietario el 29-11-2026: sin privilegios administrativos, sin heredar de otros roles y con permiso solo para
  `search_foods_v1` y `lookup_food_v1` (comprobado ese día en el catálogo de Postgres, como que las funciones privadas y las
  tablas siguen cerradas). Sin ese rol, Supabase rechazaría las llamadas de esa cuenta; el diagnóstico enseña el claim y lo
  recuerda.
- **No cambia nada:** ni App Check, ni la restricción de las claves, ni la entrada, ni las reglas de Firestore, ni los datos
  de los usuarios. En Supabase, cada llamada cuenta para su límite (60 por minuto y cuenta: `stratafit_api.check_rate_limit`).
  Firebase sigue en el plan Spark y Supabase en el Free.

Lo prueba `tests/supabase_pruebas.py` (en la batería: `tests/run.sh`), con un Supabase de prueba que contesta como el de
verdad, y también que la app publicada no lleva nada de esto.

## Cómo quitarla

1. Borrar esta carpeta (`pruebas/`) y `tests/supabase_pruebas.py`.
2. En `build.py`, la opción `--pruebas`: su línea de la cabecera, `PRUEBAS_DIR` y `PRUEBAS_CONNECT`, el parámetro `pruebas` de
   `stage` (y su bloque) y el de `main`. El parámetro `connect` de `csp_meta` y `page` puede quedarse.
3. En `tests/run.sh`, las dos líneas de la versión de pruebas; en `.github/workflows/pruebas.yml`, el paso «Versión de pruebas».
4. En `docs/tecnica/pruebas.md`, su fila. Con la siguiente publicación, `/pruebas/` deja de estar en la web.
