# El token de App Check, guardado (versión de pruebas)

Solo en la versión de pruebas (<https://victorroma01.github.io/Fitflow/pruebas/>), desde el 22-12-2026. Sale de la revisión general
que pidió el propietario («revisa las conexiones con Supabase y Firebase y optimiza sin perder funcionalidades»). La app
publicada no cambia.

## Qué cambia

Firebase solo atiende a la app si cada petición lleva un token de App Check ([qué es](../../../../docs/tecnica/backend.md#seguridad),
`cloud/appcheck`). Para conseguirlo hay que cargar reCAPTCHA, que está en otro servidor y trae bastante código, y cambiar su
respuesta por el token, que vale una hora.

- **La app publicada** lo tiene solo en memoria: cada vez que se abre, repite todo eso antes de sincronizar.
- **La versión de pruebas** lo guarda en el móvil. Si se vuelve a abrir y al token le quedan más de 5 minutos, usa ese: no
  carga reCAPTCHA y la sincronización empieza antes. Es lo que hace la biblioteca oficial de Firebase.

También se gastan menos evaluaciones de reCAPTCHA Enterprise, que tienen un cupo gratuito al mes.

## Qué se guarda y qué no

En `ffac` (`core/store`, el almacenamiento del navegador): el token, cuándo caduca, cuándo se guardó y para qué app de App Check se
dio. **No es la sesión** ni sirve para entrar en una cuenta: solo dice que la petición sale de la app, y no lleva nada de quien la
usa. Es del móvil, así que no se sincroniza, no va en la copia de seguridad y sigue ahí al cerrar la sesión.

## Si el guardado no sirve

- **Caducado, de otra app de App Check, estropeado o con el reloj del móvil atrasado** desde que se guardó: se borra y se pide
  otro, como siempre.
- **Firebase lo rechaza** (401 o 403): se borra, se pide otro y la petición se repite una vez. Firebase no hizo nada con la
  primera, así que repetirla no duplica nada. Solo pasa una vez en cada apertura y solo con el token guardado: con uno recién
  pedido, el rechazo sigue el camino de siempre.

## Dónde está

| Archivo | Qué |
| --- | --- |
| `index.js` | Leerlo, guardarlo, borrarlo y pedir otro si lo rechazan. Lo deja en `globalThis.ffPruebas` (`checkSave`, `checkKept`, `checkAgain`). |
| `pruebas/appcheck.js` | La entrada de la versión de pruebas. |
| `pruebas/parches/14-appcheck.json` | Los cambios en `cloud/appcheck` (tres) y en `cloud/net` (uno, al rechazar Firebase una petición). |
| `tests/appcheck_guardado.py` | La prueba, con App Check exigido como en el proyecto de verdad y sin salir a internet. |

## Cuánto dura el token

Una hora, lo que pone Firebase si no se cambia. Se puede subir en la consola (*App Check → Apps* → la app → *reCAPTCHA Enterprise* →
*Duración del token*, de 30 minutos a 7 días): más duración son menos evaluaciones, y también más tiempo en el que valdría un
token copiado. Con una hora ya se nota al abrir y cerrar la app durante un entreno.

## Para llevarlo a la app publicada

Con autorización: hacer en `cloud/appcheck` y `cloud/net` lo que dicen los parches, con `import`; pasar `index.js` a
`cloud/appcheck` (o dejarlo como módulo suyo); poner `ffac` en `Store.K`; borrar `pruebas/appcheck.js` y
`pruebas/parches/14-appcheck.json`; y pasar la prueba a la batería de la app.

Para quitarlo sin más: borrar esta carpeta, su módulo de `pruebas/`, sus parches y su prueba. Lo guardado caduca solo.
