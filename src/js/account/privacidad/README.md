# La protección de datos al día (versión de pruebas)

Solo en la versión de pruebas (<https://victorroma01.github.io/Fitflow/pruebas/>), pedido por el propietario el 16-12-2026:
revisar la Política de privacidad con todo lo que hace la versión de pruebas y pedir el consentimiento para los datos de salud
de forma expresa y bien detallada, como hacen otras apps de entrenamiento (por ejemplo, Hevy). Los cambios se le enseñaron antes
de hacerlos. Ese mismo día pidió también la edad mínima de 18 años, que había decidido el 05-12-2026 (estaba en el borrador de los
textos de V5, pero no en la versión de pruebas). **Los textos siguen siendo borradores**: faltan los datos identificativos del titular, el contrato de encargado de
Supabase (DPA), la revisión RGPD y las comprobaciones finales. La app publicada no cambia hasta que lo autorice.

## Qué cambia

- **La casilla del consentimiento** (al crear la cuenta y en la pantalla de la aceptación) dice qué abarca y que se puede
  retirar: «Doy mi consentimiento explícito para que STRATAFIT Training & Nutrition trate mis datos de salud (entrenamientos,
  alimentación, peso, medidas y lo que se calcula con ellos) solo para mi seguimiento, según el Consentimiento informado. Puedo
  retirarlo cuando quiera.» Sigue apareciendo sin marcar, aparte de la de las condiciones, y su enlace abre el consentimiento sin marcarla.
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
- **Se vuelve a pedir.** Vale desde el 1.0.1 (`cloud/consent`, `valid`). Quien dio el 1.0 ve, al abrir la versión de pruebas,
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
- **La edad mínima, 18 años** (antes, 16): la casilla de las condiciones («Tengo 18 años o más y acepto las Condiciones de
  uso»), su aviso si falta, las **condiciones de uso 1.0.2** («para crear una cuenta es necesario tener 18 años o más») y la
  **Política de privacidad 1.0.3** (apartado 18, los menores). Las condiciones se vuelven a aceptar: solo vale la 1.0.2, porque
  quien las aceptó con 16 años tiene que confirmar los 18. La app publicada da por buena la 1.0.2 (es posterior a su 1.0) y el
  borrador 1.1 de V5 la pedirá otra vez (es anterior). El aviso de la pantalla de la aceptación dice lo que ha cambiado: las
  condiciones, el consentimiento o los dos.
- **En inglés**, lo mismo (los textos legales, con los mismos apartados y en el mismo orden; las casillas y los avisos).
- **Desde el 23-12-2026, las condiciones van por la 1.0.3 y la política, por la 1.0.4.** Solo cambia dónde dicen que está el contacto,
  con permiso del propietario: Ajustes → Fallos y sugerencias (`pruebas/parches/11-perfil.json`; [por qué](../../profile/perfil/README.md)).
  Haber aceptado las condiciones 1.0.2 sigue valiendo, así que no se piden otra vez.
- **Desde el 24-12-2026, con el nombre nuevo de la app**, STRATAFIT Training & Nutrition: las condiciones van por la 1.0.4, la política, por
  la 1.0.5, y el consentimiento, por el 1.0.2 (`pruebas/parches/17-nombre.json`; [qué cambia](../../system/nombre/README.md#los-textos-legales)).
  Es lo único que cambia, así que las condiciones 1.0.2 y el consentimiento 1.0.1 siguen valiendo y no se pide nada otra vez.
- **Desde el 25-12-2026, con Contacto** (el chat y el correo de la app), las condiciones van por la 1.0.5 y la política, por la 1.0.6
  (`pruebas/parches/20-contacto.json`; [qué cambia](../../system/contacto/README.md#los-textos-legales)). Tampoco se pide nada otra vez.
- **Desde el 30-12-2026, con los productos verificados**, la política va por la 1.0.7: un párrafo más, sobre las correcciones de productos
  (`pruebas/parches/24-verificar.json`; [qué dice](../../nutrition/verificar/README.md#los-textos-legales)). No se pide nada otra vez.
- **Desde el 31-12-2026, con los fallos de la app que llegan solos**, la política va por la 1.0.8: cuatro frases, que aprobó el propietario (`pruebas/parches/26-errores.json`;
  [qué se envía](../../system/errores/README.md)). Enviarlos se pregunta aparte, así que tampoco se pide nada otra vez.
- **Desde el 02-01-2027, que todo son propuestas**, como pidió el propietario: las condiciones van por la 1.0.6 y la política, por la 1.0.9 (`pruebas/parches/29-quincena.json`;
  [qué dicen](../../nutrition/quincena/README.md#en-los-textos-legales)). Lo que propone la app con las kcal y las imágenes de los ejercicios no sustituye a un profesional, y hay que consultar siempre a uno.
  No se pide nada otra vez: cuando estos textos pasen a la app publicada, se aceptarán enteros.

Lo que dicen los textos de la Librería se comprobó el 16-12-2026 en el código de la app (`nutrition/v5`: qué consultas hace y
con qué) y en Supabase, solo con metadatos y sin leer datos de nadie: la región, qué guardan los contadores, cuándo los borra
la tarea programada, los totales diarios y lo que conservan los registros del plan Free.

## Dónde está

| Archivo | Qué |
| --- | --- |
| `index.js` | Las casillas (`healthConsentLabel`, `termsLabel`), el aviso si falta la de las condiciones (`ageProblem`) y el de que han cambiado las condiciones o el consentimiento (`consentNote`, solo si se había aceptado una versión que ya no vale), en `globalThis.ffPruebas`. |
| `pruebas/privacidad.js` | Lo carga en la versión de pruebas. |
| `src/js/i18n/en-privacidad.js` | El inglés de la casilla y del aviso. |

Los parches ([pruebas/README.md](../../../../pruebas/README.md#los-parches)), treinta y dos, cambian cuatro módulos en la copia
que compila la versión de pruebas (veinticuatro de la protección de datos y ocho de la edad):

- `data/legal` (doce) y `i18n/en-legal` (doce): el consentimiento entero; en la política, los apartados 2, 4, 8, 11, 12, 13, 15
  y 18; en las condiciones, la edad; y las dos tarjetas. Buscan el texto de la app publicada, que no toca ningún parche anterior;
- `cloud/consent` (cuatro): la versión de la política (1.0.2 y, con la edad, 1.0.3), la del consentimiento (1.0.1) y la de las
  condiciones (1.0.2), y que las de antes no valen. Las siguientes las ponen después `11-perfil` y `17-nombre`;
- `account/login` (cuatro): las dos casillas (`healthConsentLabel`, `termsLabel`), el aviso si falta la de las condiciones
  (`ageProblem`) y, en la pantalla de la aceptación, el de lo que ha cambiado (`consentNote`).

## Pruebas

`tests/privacidad.py`, con el Firebase de prueba (`tests/fakefb.py`), comprueba:

- la app publicada, igual;
- aquí, las casillas (18 años), el consentimiento 1.0.2 (sus diez apartados y lo nuevo de cada uno), la Política de privacidad
  1.0.9 (lo nuevo de cada apartado, lo que ya no dice, las tarjetas y los 18 años) y las condiciones 1.0.6 (los 18 años);
- que se vuelven a pedir, con una cuenta creada en la app publicada: el aviso y las casillas sin marcar, que sin cualquiera de
  las dos no se entra (el aviso de la primera dice los 18 años), las condiciones 1.0.6 y el consentimiento 1.0.2 en el
  dispositivo y en la nube, «Tus datos» y que la app publicada no los vuelve a pedir; y el aviso cuando solo han cambiado las
  condiciones o solo el consentimiento;
- que sin nada aceptado, o con el consentimiento retirado, la pantalla dice lo de siempre, y que a quien aceptó las condiciones
  1.0.2 y el consentimiento 1.0.1 no se le pide nada;
- el inglés, sin nada por traducir, y sin errores de página.

La sesión de las pruebas (`tests/init.js`) lleva las condiciones 1.0.2 y el consentimiento 1.0.1, que valen las dos apps; `tests/legal.test.mjs`
comprueba que sus versiones son las vigentes o posteriores. `tests/cuenta_correo.py` espera la política 1.0.9, las
condiciones 1.0.6 y el consentimiento 1.0.2. `tests/enganches.test.mjs` comprueba los dos enganches.

## Para llevarlo a la app publicada

Con autorización, y cuando los textos dejen de ser borradores: unir estos textos con los del borrador 1.1 (PR #104 y #112),
que ya llevan la Librería y su propia casilla. Lo nuevo de aquí que no tiene el borrador es «Para qué no los usamos», el
detalle de los datos, la AEPD, los códigos que se comprueban y las tarjetas. La edad mínima ya es la misma en los dos: 18 años.
Después, publicar el consentimiento con la versión del borrador (1.1), que lo pedirá a todos. Hacer en `account/login` lo que hacen
sus cuatro parches; borrar esta carpeta, `pruebas/privacidad.js`, `pruebas/parches/07-privacidad.json` y
`src/js/i18n/en-privacidad.js`; pasar `tests/privacidad.py` a la batería de la app; y dejar en `tests/init.js` las versiones
publicadas.
