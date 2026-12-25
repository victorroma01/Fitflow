<div align="center">

<img src="static/icon-192.png" width="96" height="96" alt="Icono de STRATAFIT Training &amp; Nutrition">

# STRATAFIT Training & Nutrition

**Entrenamiento y nutrición en una sola app, que se instala desde el navegador del móvil y funciona sin conexión.**

[![Pruebas](https://github.com/victorroma01/Fitflow/actions/workflows/pruebas.yml/badge.svg)](https://github.com/victorroma01/Fitflow/actions/workflows/pruebas.yml)
![Plataforma](https://img.shields.io/badge/plataforma-iPhone%20%C2%B7%20Android%20%C2%B7%20web%20instalable-111111)
![Sin conexión](https://img.shields.io/badge/funciona-sin%20conexi%C3%B3n-14804a)
![Licencia](https://img.shields.io/badge/licencia-uso%20personal-7a45ee)

[Abrir la app](https://victorroma01.github.io/Fitflow/) · [Novedades](CHANGELOG.md) · [Documentación funcional](docs/funcional/README.md) · [Documentación técnica](docs/tecnica/README.md) · [Licencia](LICENSE)

</div>

<p align="center">
  <img src="docs/img/workout.jpg" width="160" alt="Pestaña Workout">
  <img src="docs/img/sesion.jpg" width="160" alt="Entreno en curso">
  <img src="docs/img/figura.jpg" width="160" alt="Cómo se hace: la figura del ejercicio">
  <img src="docs/img/nutricion.jpg" width="160" alt="Nutrición">
  <img src="docs/img/dashboard.jpg" width="160" alt="Dashboard">
</p>

---

## Estado

- **Nombre:** desde el 24 de diciembre de 2026 la app se llama **STRATAFIT Training & Nutrition**. «StrataFit» es su abreviatura, y lo que
  llevan el logo y el número de versión. La app publicada aún dice «StrataFit» en todas partes: el nombre nuevo está, por ahora, en la
  versión de pruebas ([dónde sale cada uno](src/js/system/nombre/README.md)).
- **Publicada:** la **V1.0.4.3**, del 25 de diciembre de 2026 ([novedades](CHANGELOG.md)). Solo cambia con la confirmación del
  propietario.
- **En pruebas:** lo siguiente que llegará a ella (Nutrición V5 con su catálogo de alimentos, el correo personal en las cuentas, las
  animaciones de los ejercicios…), en la [versión de pruebas](pruebas/README.md#qué-lleva-hoy), que se abre
  [aquí](https://victorroma01.github.io/Fitflow/pruebas/) con la misma cuenta.
- **Cómo se ha llegado hasta aquí**, versión a versión: [Historia del proyecto](docs/tecnica/historia.md).

## Qué hace

| Área | Funciones |
| --- | --- |
| **Workout** | Programas listos en tres niveles (entre ellos Push Pull Leg y Full Body en ciclo y Glúteo y pierna), recomendados según el sexo; programas propios (guiados o con tus workouts) y compartidos por código; 10 técnicas de intensidad; entreno guiado serie a serie con descansos, tempo, calentamiento, progresión sugerida, discos y RPE opcional; paso solo al día siguiente; semana de descarga y rotación de ejercicios; librería de más de 500 ejercicios, cada uno con su figura haciéndolo, su consejo y su ejecución; entrenos a la carta y entreno rápido (con el tiempo que tienes y los músculos que eliges); WOD y cardio. |
| **Nutrición** | Comidas del día con macros, día de entreno o de descanso según tu rutina, «Mi nutrición» (objetivos según tu gasto o a mano), agua, plantillas, 495 alimentos por grupos, búsqueda en Open Food Facts y escáner de códigos de barras, con Nutri-Score; «Mis alimentos» con lo buscado o escaneado. |
| **Dashboard** | Entrenos, volumen, rachas, récords, progreso por ejercicio, calendario y peso corporal. |
| **Perfil** | Plan, medidas, logros con medallas, exportación a CSV, datos biométricos y Ajustes (cuenta, idioma, apariencia con color propio, unidades, sonido, copia de seguridad, actualizaciones, diagnóstico e informe de fallos); en Privacidad, exportar o borrar tus datos y eliminar la cuenta. |
| **En el móvil** | Bienvenida y datos de una cuenta nueva, recorrido de la primera vez, deslizar para volver, arrastrar la burbuja de las pestañas, «atrás» de Android y accesos directos del icono, cada uno con su icono; logo para tema claro y oscuro. |
| **Cuenta** | Usuario y contraseña, sin datos personales; datos en la nube (Firebase) para usar varios móviles, también sin conexión; roles de administrador y usuario. |

Todo, pantalla a pantalla, en la [documentación funcional](docs/funcional/README.md).

## Instalarla

- **iPhone**: abre [la app](https://victorroma01.github.io/Fitflow/) en Safari → **Compartir** → **Añadir a pantalla de inicio**.
- **Android**: ábrela en Chrome → **Instalar app**.

Desde el icono se abre a pantalla completa y funciona sin conexión. Se actualiza sola: cuando hay versión nueva, aparece un aviso con sus
novedades.

## Para programadores

STRATAFIT Training & Nutrition (aquí y en el código, StrataFit) es una aplicación web instalable (PWA) en **JavaScript, sin frameworks ni
dependencias** en tiempo de ejecución: módulos ES en `src/` que `build.py` compila con esbuild. Las cuentas y los datos en la nube van con
Firebase (Authentication y Firestore), por su API REST. El catálogo de alimentos de la versión de pruebas está en Supabase.

**¿Es tu primera vez aquí?** [Empezar a programar en StrataFit](docs/tecnica/empezar.md) lo cuenta en veinte minutos: cómo está organizado
el código, qué pasa al tocar un botón y cómo se hace cada cambio.

```bash
npm install && pip install -r tests/requirements.txt && python -m playwright install chromium webkit

python3 tools/abrir.py    # abre la app en este ordenador, con una cuenta de prueba y datos inventados
python3 build.py          # compila dist/app/ (lo que se publica) y dist/stratafit.html (un solo archivo)
npm run format            # formato, cabeceras de los módulos y mapa de módulos
bash tests/run.sh         # reglas (también código muerto) y todas las pruebas, en Chrome; SF_BROWSER=webkit para Safari
```

Para ver la app y pasar las pruebas no hace falta ninguna clave. Para publicarla sí: la clave web de Firebase no está en el repositorio
([dónde se pone](docs/tecnica/backend.md#la-clave-web-de-firebase)).

```
src/            el código: js/ (los módulos, por áreas), css/, img/ y media/
pruebas/        la versión de pruebas: qué lleva, sus entradas y sus parches
tests/          las pruebas (run.sh las pasa todas)
tools/          comprobaciones, formato, imágenes y administración
docs/           la documentación, funcional y técnica
build.py        la compilación
```

## Documentación

| Qué hace la app | Cómo está hecha |
| --- | --- |
| [Entrenamiento](docs/funcional/entrenamiento.md) | [Empezar](docs/tecnica/empezar.md) |
| [Nutrición](docs/funcional/nutricion.md) | [Arquitectura y convenciones](docs/tecnica/README.md) |
| [Dashboard](docs/funcional/dashboard.md) | [Mapa de módulos](docs/tecnica/modulos.md) |
| [Perfil y Ajustes](docs/funcional/perfil-y-ajustes.md) | [Estado y datos](docs/tecnica/estado.md) |
| [Cuenta](docs/funcional/cuenta.md) | [Servidor: Firebase](docs/tecnica/backend.md) |
| [En el móvil](docs/funcional/experiencia.md) | [Desarrollo](docs/tecnica/desarrollo.md): comandos, reglas y publicar |
| [Datos y privacidad](docs/funcional/datos-y-privacidad.md) | [Pruebas](docs/tecnica/pruebas.md) |
| | [La versión de pruebas](pruebas/README.md) |

## Licencia

© 2026 V. M. Rodriguez Mazuelas — STRATAFIT Training & Nutrition. Todos los derechos reservados.

Uso personal y gratuito durante la fase de pruebas, tal como se ofrece en su dirección oficial. Durante la fase de pruebas existe
el riesgo de pérdida total o parcial de datos. No se permite copiar, modificar, redistribuir ni explotar comercialmente el código,
los textos, los diseños ni las imágenes sin autorización. Condiciones completas en [`LICENSE`](LICENSE).

Los consejos de entrenamiento y nutrición son orientativos y no sustituyen el consejo de un profesional sanitario.
