# Historia del proyecto

Cómo ha ido creciendo StrataFit, versión a versión. Los requisitos de cada una se siguen en GitHub, por milestones; los cambios, uno a uno, en
el [CHANGELOG](../../CHANGELOG.md). La serie de prueba anterior a la V1.0.0 está en [Versiones de prueba](versiones-de-prueba.md).

| Milestone | Contenido |
| --- | --- |
| M0 a M6 · V1.0.0 | Análisis, base técnica, cuentas y Firebase, programas, pantalla de entrenamiento, seguimiento y experiencia. Publicado y cerrado. |
| M7 · Imágenes | Hecho: con la V1.0.4 llegan, con imágenes del propietario, el fondo del inicio de sesión (F-33, T-18), las fotos de los días de CrossFit y Hyrox y, con el perfil de mujer, las de una modelo. Cada ejercicio lleva su figura 3D (F-16); la imagen según el sexo (F-17), una idea de la 1.0.0, la descartó el propietario. |
| M8 · Cierre | Publicación de la V1.0.0 ([informe de issues](issues.md)); queda la prueba en un Android de verdad. |
| **V1.0.1 · Correcciones y mejoras** | Lo encontrado al probar la V1.0.0 en el iPhone y las mejoras pedidas: bienvenida y datos de una cuenta nueva, empezar sin programa, logo nuevo, paso al día siguiente, RPE opcional, Nutri-Score, «Mis alimentos», recuento de iPhone y Android. Publicado. |
| **V1.0.2 · Código y técnica** | Código más claro (nombres que se entienden y vistas partidas), datos en IndexedDB con sitio para años de uso y guardado más rápido, aviso de espacio, sin estilos en línea, App Check preparado, VoiceOver, service worker más robusto y aviso del icono nuevo en el iPhone. Publicado; App Check (I-05), pendiente de activarlo en la consola. |
| **V1.0.3 · Auditoría técnica y figuras** | Auditoría completa de la V1.0.2 ([informe](auditoria-1.0.3.md)): 43 errores corregidos (uno crítico: tras abrir un acceso directo del icono, una versión nueva podía dejar la app sin arrancar); el modelo anatómico haciendo cada uno de los 551 ejercicios, en movimiento, en lugar de las fotos ([figuras](figuras.md)); la semana en Nutrición, ejercicios propios, historial de pesajes, «Deshacer», contraste AA en todo el texto, validación de lo que se escribe, código reorganizado y más pruebas, también en WebKit y en Firefox. Publicado, con App Check configurado (aún sin exigir) y probado por el propietario en su iPhone ([resultado](pruebas.md#la-v103-en-el-iphone-del-propietario)). |
| **V1.0.31 · Revisión de la V1.0.3** | Lo que salió de esa prueba: las figuras del remo, el SkiErg, el saco de boxeo, la bici de aire y la comba, rehechas (la palada con su orden, la cuerda que da la vuelta, los golpes desde la guardia) y moviéndose seguido, sin pausa en los extremos. No es otra versión: la app enseña sus arreglos en la misma tarjeta que las novedades de la V1.0.3 ([cómo se numera una revisión](../../CHANGELOG.md)). Publicado y comprobado por el propietario en su iPhone. |
| **V1.0.32 · Segunda revisión de la V1.0.3** | El botón que guarda el entreno se llama «Guardar entreno»: antes ponía «Log out», que suena a cerrar la sesión de la cuenta (pendiente de la auditoría). El inicio de sesión va sobre la imagen de un gimnasio visto desde arriba, en gris y desenfocada (F-33), con menos texto debajo, y el fondo de la app es negro liso, sin los brillos de color que llevaba con Cristal. Los días de CrossFit y Hyrox tienen sus fotos, con un descanso propio, y con el perfil de mujer todas son de una modelo. Por dentro, las cuentas pasan a identificarse con el dominio del propio proyecto de Firebase, conservando las sesiones abiertas para que nadie lo note ([cómo se pasan](backend.md#el-dominio-de-las-cuentas)), y el aviso de versión nueva compara todas las cifras del número: desde la versión siguiente, una revisión lleva una cuarta (1.1.0.1), sin ocupar el número de otra versión ([cómo se numera una revisión](../../CHANGELOG.md)). No llegó a publicarse con ese número: salió como parte de la V1.0.4. |
| **V1.0.4 · Revisión de la aplicación** | Cada ejercicio con su figura en 3D, haciéndolo con su material y sus músculos; entrenos a la carta; la app también en inglés; Aviso legal y Política de privacidad nuevos, con exportar los datos, borrarlos y eliminar la cuenta; la librería revisada ejercicio a ejercicio, y lo que iba a ser la V1.0.32. Publicado el 27-11-2026. |
| **V1.0.4.1 · Corrección de errores** | Lo que salió al usar la V1.0.4. Publicado el 27-11-2026. |
| **V1.0.4.2 · Entreno rápido** | Un entreno a la medida del tiempo que tienes (de 10 a 90 min) y un temporizador WOD más claro. Publicado el 28-11-2026; esa noche el propietario exigió App Check ([cómo](backend.md#activar-app-check)). |
| App móvil · Ideas futuras | Lo que necesita una app de tienda (vibración en iPhone, recordatorio directo al calendario y notificaciones) y las interfaces de entrenador y nutricionista. Sin fecha. |

## El nombre

Nació como FitFlow ([versiones de prueba](versiones-de-prueba.md)), y la dirección de la app y la del repositorio lo conservan. Desde la V1.0.0
es StrataFit, y desde el 24-12-2026, por decisión del propietario, **STRATAFIT Training & Nutrition**, con «StrataFit» como abreviatura: en el
logo y donde sale la versión. La app publicada aún no lo lleva: está en la [versión de pruebas](../../src/js/system/nombre/README.md).

Lo que aún no está publicado se prueba antes en la [versión de pruebas](../../pruebas/README.md#qué-lleva-hoy).
