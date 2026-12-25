# El nombre nuevo de la app (versión de pruebas)

Solo en la versión de pruebas (<https://victorroma01.github.io/Fitflow/pruebas/>), desde el 24-12-2026. El propietario decidió que la app se
llame **STRATAFIT Training & Nutrition**. El logo, y donde sale la versión, siguen con «StrataFit». La app publicada no cambia.

## Dónde va cada nombre

| Con el nombre completo | Con «StrataFit» |
| --- | --- |
| El título de la página, y el nombre con el que se instala | Lo que se lee debajo del icono, que no da para más |
| Los textos legales, en español y en inglés: el Aviso legal, la Política de privacidad y el consentimiento para los datos de salud. En el título o la primera frase, y donde identifican la app; después, «StrataFit», que cada uno presenta como su abreviatura | El logo, también en el inicio de sesión, en el PDF y en la imagen de un entreno |
| Las casillas y los avisos de la cuenta: crearla, aceptar las condiciones, retirar el consentimiento y eliminarla | Donde sale la versión: al final de Perfil, en el pie del PDF y en el diagnóstico |
| La bienvenida y el recorrido | Las frases sueltas de la app: «una copia de StrataFit», «El idioma de StrataFit» |
| Lo que se comparte: el PDF del análisis mensual (su título), la imagen de un entreno, un programa y el recordatorio de pesaje | Los nombres de los archivos (`StrataFit-copia.json`…) y lo que lleva dentro una copia de seguridad, por lo que la app la reconoce |

## Los textos legales

Cambian el nombre y nada más, por eso lo aceptado sigue valiendo y no se vuelve a pedir (`cloud/consent`, `valid`):

| Texto | Versión | Fecha |
| --- | --- | --- |
| Aviso legal y condiciones de uso | 1.0.4 | 24-12-2026 |
| Política de privacidad | 1.0.5 | 24-12-2026 |
| Consentimiento para los datos de salud | 1.0.2 | 24-12-2026 |

Siguen siendo borradores, como todos los de la versión de pruebas ([account/privacidad](../../account/privacidad/README.md)). Al día siguiente, los dos
primeros subieron otra vez, a la 1.0.5 y la 1.0.6, por [Contacto](../contacto/README.md#los-textos-legales).

## Cómo funciona por dentro

| Archivo | Qué |
| --- | --- |
| `index.js` | Deja en `globalThis.ffPruebas` el nombre (`appName`) y los textos de la app que lo llevan (`nameText`). |
| `src/js/i18n/en-nombre.js` | Esos textos, en inglés. El nombre no se traduce. |
| `pruebas/nombre.js` | La entrada de la versión de pruebas. |
| `pruebas/parches/17-nombre.json` | Los cambios en los textos legales (`data/legal`, `i18n/en-legal`, `cloud/consent`) y en los nueve módulos que dicen el nombre. |
| `build.py` (`PRUEBAS_NAME`) | El título de la página y el aviso de que no ha podido arrancar. |

El recorrido (`system/recorrido`) y las casillas (`account/privacidad`) son solo de la versión de pruebas y lo llevan en su propio texto.

## Pruebas

`tests/nombre.py`, en el navegador: la app publicada, igual; aquí, el título de la página, los tres textos legales con su versión y su fecha,
en español y en inglés, lo aceptado que sigue valiendo, la bienvenida, lo que se comparte, y el logo y la versión con «StrataFit».

## Cómo volver atrás

Borrar esta carpeta, `src/js/i18n/en-nombre.js`, `pruebas/nombre.js` y `pruebas/parches/17-nombre.json`, y poner «StrataFit» en `PRUEBAS_NAME`
(`build.py`), en `system/recorrido` y en `account/privacidad`, con su inglés.

## Para llevarlo a la app publicada

Con autorización: lo que dicen los parches, en sus módulos, y sus textos en `i18n/en-ui`; en `static/manifest.webmanifest`, `name` (el
`short_name` se queda); en `src/index.html`, el título y el aviso de arranque; y la versión de los textos legales, en `cloud/consent`.
