# La protección de datos al día (versión de pruebas)

Solo en la versión de pruebas (<https://victorroma01.github.io/Fitflow/pruebas/>), pedido por el propietario el 16-12-2026:
revisar la Política de privacidad con todo lo que hace la versión de pruebas y pedir el consentimiento para los datos de salud
de forma expresa y bien detallada, como hacen otras apps de entrenamiento (por ejemplo, Hevy). Los cambios se le enseñaron antes
de hacerlos. **Los textos siguen siendo borradores**: faltan los datos identificativos del titular, el contrato de encargado de
Supabase (DPA), la revisión RGPD y las comprobaciones finales. La app publicada no cambia hasta que lo autorice.

## Qué cambia

- **La casilla del consentimiento** (al crear la cuenta y en la pantalla de la aceptación) dice qué abarca y que se puede
  retirar: «Doy mi consentimiento explícito para que StrataFit trate mis datos de salud (entrenamientos, alimentación, peso,
  medidas y lo que se calcula con ellos) solo para mi seguimiento, según el Consentimiento informado. Puedo retirarlo cuando
  quiera.» Sigue apareciendo sin marcar, aparte de la de las condiciones, y su enlace abre el consentimiento sin marcarla.
- **El consentimiento informado 1.0.1** (16-12-2026), con diez apartados en lugar de nueve. Lo nuevo:
  - es un consentimiento aparte: aceptar las condiciones o leer la política no equivale a darlo;
  - vale para una sola finalidad, y cualquier otro uso pediría otro consentimiento, que se podría negar;
  - qué datos son, al detalle: los programas, el nivel, los días de entreno y de descanso, los tiempos y las rondas de los
    EMOM y AMRAP; la fibra, la sal y los demás nutrientes, los platos guardados, la plantilla, los elegidos de la Librería y
    las referencias de las etiquetas que se confirman; y las gráficas;
  - qué no pide la app: lesiones, frecuencia cardiaca, datos de otros dispositivos o aplicaciones;
  - un apartado nuevo, «Para qué no los usamos»: ni venderlos, ni publicidad, ni enseñarlos a otros usuarios, ni entrenadores,
    inteligencia artificial u otras apps, ni investigación, ni decisiones automatizadas;
  - qué va a la Librería de alimentos (solo las consultas) y que retirarlo es tan sencillo como darlo;
  - la reclamación ante la Agencia Española de Protección de Datos.
- **Se vuelve a pedir.** Solo vale el 1.0.1 (`cloud/consent`, `valid`). Quien dio el 1.0 ve, al abrir la versión de pruebas,
  la pantalla de la aceptación con el aviso de que se ha ampliado y las casillas sin marcar. Hasta que lo acepta, la app no usa
  ni sincroniza sus datos, como siempre que falta. Al aceptarlo, se anotan el 1.0.1 y las condiciones vigentes (1.0.1).
- **La versión 1.0.1, y no 1.1, a propósito.** La app publicada da por bueno el 1.0.1 porque es posterior a su 1.0, así que
  quien lo acepta aquí no tiene que aceptar nada allí. El borrador de los textos para Nutrición V5 (PR #104 y #112) lleva su
  propio consentimiento 1.1, distinto. Con el 1.0.1, quien acepte este lo verá pedido otra vez cuando se publique aquel. Las
  reglas de Firestore admiten cualquier versión, así que no cambian.
- **La Política de privacidad 1.0.2** (16-12-2026; el Aviso legal sigue en la 1.0.1):
  - 2: los datos de entrenamiento, nutrición y progreso, al detalle, y el consentimiento, aparte de las condiciones. Un
    párrafo nuevo, el del borrador 1.1: las confirmaciones de las etiquetas, los elegidos de la Librería y lo pendiente de
    comprobar, que guarda Nutrición V5;
  - 4: a qué se aplica el consentimiento explícito, y que el interés legítimo cubre también los límites de la Librería;
  - 8: la Librería de alimentos, alojada en Supabase. Explica qué se envía (lo buscado, la categoría, el código, y los códigos
    de los productos que se comprueban al copiar lo anotado o al poner al día los elegidos), con el testigo de la sesión de
    Firebase y lo que lleva. Los contadores guardan huellas y no el identificador ni la IP, y se borran como mucho 25 horas
    después de la última consulta. StrataFit no guarda lo buscado ni los códigos. A Supabase no va el resto de los registros.
    Si se busca en internet, la consulta va a Open Food Facts;
  - 11: las animaciones de los ejercicios guardadas en el dispositivo;
  - 12: Supabase, como encargado del tratamiento (Irlanda), y Open Food Facts, como origen de los datos;
  - 13: las transferencias de Supabase, a Estados Unidos y Singapur, con cláusulas contractuales tipo;
  - 15: cuánto se guarda lo de la Librería. Los contadores, como mucho 25 horas. La huella de una cuenta bloqueada, hasta que se
    desbloquea. Los totales diarios, 400 días. Los registros técnicos de Supabase, lo que fija el proveedor (hoy, 1 día);
  - dos tarjetas del resumen: «Tus datos de salud, protegidos» y «Búsquedas sin rastro», en lugar de «Información protegida» y
    «Escáner privado».
- **En inglés**, lo mismo (los textos legales, con los mismos apartados y en el mismo orden; la casilla y el aviso).

Lo que dicen los textos de la Librería se comprobó el 16-12-2026 en el código de la app (`nutrition/v5`: qué consultas hace y
con qué) y en Supabase, solo con metadatos y sin leer datos de nadie: la región, qué guardan los contadores, cuándo los borra
la tarea programada, los totales diarios y lo que conservan los registros del plan Free.

## Dónde está

| Archivo | Qué |
| --- | --- |
| `index.js` | La casilla (`healthConsentLabel`) y el aviso de que el consentimiento se ha ampliado (`consentNote`, solo si se había dado uno que ya no vale), en `globalThis.ffPruebas`. |
| `pruebas/privacidad.js` | Lo carga en la versión de pruebas. |
| `src/js/i18n/en-privacidad.js` | El inglés de la casilla y del aviso. |

Los parches ([pruebas/README.md](../../../../pruebas/README.md#los-parches)), veinticuatro, cambian cuatro módulos en la copia
que compila la versión de pruebas:

- `data/legal` (diez) y `i18n/en-legal` (diez): el consentimiento entero; en la política, los apartados 2, 4, 8, 11, 12, 13 y 15;
  y las dos tarjetas. Buscan el texto de la app publicada, que no toca ningún parche anterior;
- `cloud/consent` (dos): la versión de la política (1.0.2, sobre el parche del correo, que la dejó en 1.0.1) y la del
  consentimiento (1.0.1, que es la única que vale);
- `account/login` (dos): la casilla (`healthConsentLabel`) y, en la pantalla de la aceptación, el aviso (`consentNote`).

## Pruebas

`tests/privacidad.py`, con el Firebase de prueba (`tests/fakefb.py`), comprueba:

- la app publicada, igual;
- aquí, la casilla, el consentimiento 1.0.1 (sus diez apartados y lo nuevo de cada uno) y la Política de privacidad 1.0.2 (lo
  nuevo de cada apartado, lo que ya no dice y las tarjetas);
- que se vuelve a pedir, con una cuenta creada en la app publicada: el aviso y las casillas sin marcar, que sin la segunda no
  se entra, el 1.0.1 en el dispositivo y en la nube, «Tus datos» y que la app publicada no lo vuelve a pedir;
- que sin nada aceptado, o con el consentimiento retirado, la pantalla dice lo de siempre;
- el inglés, sin nada por traducir, y sin errores de página.

La sesión de las pruebas (`tests/init.js`) lleva el consentimiento 1.0.1, que valen las dos apps; `tests/legal.test.mjs`
comprueba que sus versiones son las vigentes o posteriores. `tests/cuenta_correo.py` espera la política 1.0.2 y el
consentimiento 1.0.1. `tests/enganches.test.mjs` comprueba los dos enganches.

## Para llevarlo a la app publicada

Con autorización, y cuando los textos dejen de ser borradores: unir estos textos con los del borrador 1.1 (PR #104 y #112),
que ya llevan la Librería y su propia casilla. Lo nuevo de aquí que no tiene el borrador es «Para qué no los usamos», el
detalle de los datos, la AEPD, los códigos que se comprueban y las tarjetas. Hay que fijarse en la edad mínima: aquí sigue en
16 años y en el borrador 1.1 son 18. Después, publicar el consentimiento con la versión del borrador (1.1), que lo pedirá a
todos. Hacer en `account/login` lo que hacen los dos parches; borrar esta carpeta, `pruebas/privacidad.js`, su parte de
`pruebas/parches.json` y `src/js/i18n/en-privacidad.js`; pasar `tests/privacidad.py` a la batería de la app; y dejar en
`tests/init.js` las versiones publicadas.
