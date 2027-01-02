# Los fallos de la app, que llegan solos

Versión de pruebas, desde el 31-12-2026, a petición del propietario: que los fallos le lleguen sin que nadie tenga que contárselos. Los lunes, si en la semana ha habido alguno, recibe **un correo** con todos.

## Qué ve la persona

- La primera vez que algo falla, la app lo pregunta: **«¿Nos avisas de los fallos?»**. Una sola vez, tras sincronizar y con la app tranquila (sin un entreno en marcha ni otra ventana abierta). Los dos botones
  pesan lo mismo. Hasta que dice que sí no se envía nada, y cerrar la app sin contestar es que no.
- Lo cambia cuando quiera en **Ajustes → Soporte → «Enviar los fallos de la app»**. Al quitarlo se borra lo que estuviera en la nube sin recoger.
- Lo cuenta la Política de privacidad (desde la 1.0.8, en borrador; las cuatro frases las aprobó el propietario el 31-12-2026).

## Qué se envía

De cada fallo: en qué parte de la app, el mensaje del navegador, por dónde iba el código, la versión, cuántas veces y cuándo. Y una vez por aviso: la compilación, el tipo de dispositivo («iPhone · iOS 26.1 · Safari
26 · instalada»), el idioma y cuándo dio su permiso.

**Nada de la persona.** `limpiar.js` quita de los mensajes las direcciones, los correos, los identificadores y números largos, lo que vaya entre comillas (puede ser algo que haya escrito) y lo que la app sabe que
es suyo: su usuario, su cuenta, su nombre y los nombres de sus rutinas, programas, ejercicios, platos y alimentos. Lo que no es un fallo de la app no se envía, ni da pie a la pregunta: quedarse sin conexión,
lo que la app ya espera y explica (la sesión ya no vale, el usuario ha borrado la conversación) o lo que hace una extensión del navegador.

## Cómo llega

1. **En el móvil.** `core/errors` apunta los últimos 30 fallos (se ven en Ajustes → Diagnóstico). `index.js` manda los nuevos tras sincronizar, como mucho una vez cada 20 horas, juntando los iguales.
2. **En Firestore**, `appErrors/{uid}`: un documento por cuenta. Las reglas solo admiten esa forma, un tamaño y un aviso cada 20 horas entre todos los móviles de la cuenta. Desde la app no lo lee nadie, tampoco
   el admin.
3. **En GitHub**, cada mañana, el flujo «Fallos de la app» (`.github/workflows/errores.yml`, `tools/admin/errores.mjs`): los lee, junta los iguales de todos los móviles **sin decir de qué cuenta son**
   (`tools/admin/fallos.mjs`), los manda al repositorio privado `stratafit-errores` y los borra de Firestore. El registro es público: solo escribe recuentos.
4. **En `stratafit-errores`** se guardan los de la semana y los lunes, si hay alguno, sale el correo. Lo cuenta su README.

Para mandarlos hace falta el secreto `ERRORES_TOKEN`, un token de GitHub que solo vale para ese repositorio (*Contents: Read and write*). Sin él no se manda nada, y lo que lleve más de 30 días en Firestore se borra.
Si caduca o se borra, el flujo falla, GitHub avisa por correo y los fallos se quedan en Firestore hasta que se ponga otro. Para ver que funciona: *Actions → Fallos de la app → Run workflow → «probar»*.

## Lo que se borra

| Cuándo | Qué |
| --- | --- |
| Al quitarlo en Ajustes | El aviso sin recoger |
| «Borrar todos los datos», retirar el consentimiento y «Eliminar cuenta» | Lo mismo (`cloud/erase`, con el parche `26-errores.json`) |
| Al cerrar la sesión | Lo que contestó (`fffails`): con otra cuenta se vuelve a preguntar |
| Cada mañana | Los avisos recogidos |
| La limpieza mensual | Los de cuentas que ya no existen |

## Archivos

| Archivo | Qué |
| --- | --- |
| `index.js` | Preguntar, enviar y la casilla de Ajustes. |
| `limpiar.js` | Qué se envía de cada fallo, sin nada de la persona. Funciones sueltas, que usa también GitHub para juntar los iguales. |
| `src/js/i18n/en-errores.js` | Su inglés. |
| `pruebas/errores.js`, `pruebas/parches/26-errores.json` | La entrada de la versión de pruebas y lo que cambia en otros módulos: `cloud/erase`, `cloud/session` y la Política de privacidad. |

**Pruebas:** `tests/errores.test.mjs` (qué se envía y cómo se junta, sin navegador), `tests/errores.py` (la pregunta, la casilla, el envío y el borrado, en el navegador) y `tests/rules.test.mjs` (las reglas y el
flujo, con el emulador de Firebase).
