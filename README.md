<div align="center">

<img src="static/icon-192.png" width="96" height="96" alt="Icono de STRATAFIT Training &amp; Nutrition">

# STRATAFIT Training & Nutrition

**Entrenamiento y nutrición en una sola app, que se instala desde el navegador del móvil y funciona sin conexión.**

[![Pruebas](https://github.com/victorroma01/Fitflow/actions/workflows/pruebas.yml/badge.svg)](https://github.com/victorroma01/Fitflow/actions/workflows/pruebas.yml)
![Plataforma](https://img.shields.io/badge/plataforma-iPhone%20%C2%B7%20Android%20%C2%B7%20web%20instalable-111111)
![Sin conexión](https://img.shields.io/badge/funciona-sin%20conexi%C3%B3n-14804a)
![Idiomas](https://img.shields.io/badge/idiomas-espa%C3%B1ol%20%C2%B7%20ingl%C3%A9s-1565ff)
![Licencia](https://img.shields.io/badge/licencia-uso%20personal-7a45ee)

[Abrir la app](https://victorroma01.github.io/Fitflow/) · [Novedades](CHANGELOG.md) · [Qué hace](#qué-hace) · [Cómo está hecha](#cómo-está-hecha) · [Ponerla en marcha](#ponerla-en-marcha) · [Licencia](#licencia-y-créditos)

</div>

<p align="center">
  <img src="docs/img/workout.webp" width="160" alt="La pestaña Workout, con el entreno del día">
  <img src="docs/img/entreno.webp" width="160" alt="Un entreno en curso, con el descanso en marcha">
  <img src="docs/img/figura.webp" width="160" alt="Cómo se hace la sentadilla, con la figura en 3D y los músculos en color">
  <img src="docs/img/nutricion.webp" width="160" alt="La pestaña Nutrición, con los macros, el agua y el desayuno">
  <img src="docs/img/dashboard.webp" width="160" alt="El Dashboard, con la semana, las rachas y el volumen">
</p>

Este documento lo cuenta todo, de lo general al detalle. La **primera parte** es para cualquiera: qué hace la app y cómo se instala. La
**segunda** es para quien vaya a programarla: cómo está hecha, cómo funciona por dentro, cómo se cambia, se prueba y se publica. Cada
apartado se entiende solo y enlaza el documento que lo desarrolla.

Las capturas son de la versión publicada, con datos inventados.

## Índice

**La app**

1. [Estado](#estado)
2. [Qué hace](#qué-hace): [Entrenar](#entrenar) · [Nutrición](#nutrición) · [Progreso](#progreso) · [Perfil y Ajustes](#perfil-y-ajustes) · [La cuenta](#la-cuenta) · [En el móvil](#en-el-móvil)
3. [Instalarla](#instalarla)

**Por dentro**

4. [Cómo está hecha](#cómo-está-hecha): [tecnologías](#tecnologías) · [las piezas](#las-piezas) · [decisiones](#decisiones-y-por-qué)
5. [Cómo funciona por dentro](#cómo-funciona-por-dentro): [abrir](#abrir-la-app) · [un toque](#un-toque-de-principio-a-fin) · [pintar](#pintar-una-pantalla) · [moverse](#moverse-por-la-app) · [guardar](#guardar) · [entrar](#entrar-y-la-sesión) · [sincronizar](#sincronizar) · [un entreno en curso](#un-entreno-en-curso) · [los cálculos](#los-cálculos) · [sin conexión y versiones nuevas](#sin-conexión-y-versiones-nuevas) · [idiomas](#los-dos-idiomas) · [imágenes y figuras](#imágenes-y-figuras) · [estilos](#estilos) · [errores](#cuando-algo-falla)
6. [El repositorio](#el-repositorio)
7. [Los datos](#los-datos)
8. [Servicios externos](#servicios-externos)

**Trabajar en ella**

9. [Ponerla en marcha](#ponerla-en-marcha)
10. [Hacer un cambio](#hacer-un-cambio): [un ejemplo entero](#un-ejemplo-de-principio-a-fin) · [recetas](#recetas) · [reglas del código](#reglas-del-código)
11. [Pruebas](#pruebas)
12. [Publicar](#publicar)
13. [La versión de pruebas](#la-versión-de-pruebas)
14. [Administrar la app](#administrar-la-app)

**Referencia**

15. [Seguridad y privacidad](#seguridad-y-privacidad)
16. [Rendimiento y accesibilidad](#rendimiento-y-accesibilidad)
17. [Problemas frecuentes](#problemas-frecuentes)
18. [Lo que queda por hacer](#lo-que-queda-por-hacer)
19. [Toda la documentación](#toda-la-documentación)
20. [Glosario](#glosario)
21. [Licencia y créditos](#licencia-y-créditos)

---

## Estado

| Qué | Cómo está hoy |
| --- | --- |
| **Versión publicada** | La **V1.0.4.3**, del 25 de diciembre de 2026 ([novedades](CHANGELOG.md)). Solo cambia con la autorización del propietario. |
| **Versión de pruebas** | La app de siempre con lo que aún no se ha aprobado: Nutrición con su catálogo de alimentos, el correo en las cuentas, las animaciones de los ejercicios… Se abre [aquí](https://victorroma01.github.io/Fitflow/pruebas/) con la misma cuenta ([qué lleva hoy](pruebas/README.md#qué-lleva-hoy)). |
| **Fase** | De pruebas: gratis, sin pagos y con el riesgo de perder datos que eso tiene. |
| **Nombre** | Desde el 24 de diciembre de 2026 la app se llama **STRATAFIT Training & Nutrition**. «StrataFit» es su abreviatura, y lo que llevan el logo y el número de versión. La app publicada aún dice «StrataFit» en todas partes: el nombre nuevo está, por ahora, en la versión de pruebas ([dónde sale cada uno](src/js/system/nombre/README.md)). Nació como FitFlow, y la dirección y el repositorio lo conservan. |
| **Dónde funciona** | iPhone (Safari) y Android (Chrome), instalada o en el navegador. En una tableta o un ordenador también se abre, en una columna centrada. |
| **Idiomas** | Español e inglés, según el del móvil. |

Cómo se ha llegado hasta aquí, versión a versión: [Historia del proyecto](docs/tecnica/historia.md).

## Qué hace

Cuatro pestañas: **Workout** para entrenar, **Nutrición** para comer, **Dashboard** para ver el progreso y **Perfil** para lo demás. Aquí va lo
principal; pantalla a pantalla, está en la [documentación funcional](docs/funcional/README.md).

### Entrenar

<p align="center">
  <img src="docs/img/programas.webp" width="165" alt="Programas, cada uno en su tarjeta con foto">
  <img src="docs/img/overview.webp" width="165" alt="Los ejercicios de un día antes de empezarlo">
  <img src="docs/img/libreria.webp" width="165" alt="La librería de ejercicios, por grupos musculares">
  <img src="docs/img/ficha.webp" width="165" alt="La ficha de un ejercicio, con su mapa muscular">
</p>

- **Programas.** Siete listos para empezar (Bro Split, Push Pull Leg, Torso / Pierna, Full Body, Glúteo y pierna, Híbrido y Hyrox / CrossFit).
  Cada uno va en tres niveles, que cambian las series, las repeticiones, los descansos y las técnicas. Según el sexo, unos salen arriba como
  recomendados.
- **Programas propios.** Con un asistente que pregunta dónde, cuántos días y para qué entrenas; con tus propios workouts; o con un código que te
  pasa otra persona.
- **La semana.** Siete días, con su entreno o su descanso. Al terminar uno, queda elegido el siguiente. Un programa puede ser también un ciclo de
  otra longitud (el Push Pull Leg dura diez días), que sigue donde se quedó la semana anterior.
- **El entreno, serie a serie.** Cronómetro, calentamiento, repeticiones, peso y ✓. Al marcar una serie empieza su descanso, con sonido. A mano
  quedan las notas, el historial, los discos de la barra, el tempo y cambiar un ejercicio por otro. Si cierras la app a medias, lo reanudas.
- **Superseries y técnicas.** Superseries, triseries y circuitos, por rondas, y nueve técnicas de intensidad (drop set, rest-pause, myo-reps…): la app
  sabe qué cambia en cada una y lo explica al tocar su etiqueta.
- **Progresar.** Según lo que hiciste la última vez, propone el peso de hoy. Cada pocas semanas ofrece una **semana de descarga** y **rotar los
  ejercicios** accesorios. Y avisa de los récords, y de cuándo te has estancado.
- **La librería.** 529 ejercicios con filtros por músculo y por material. Cada uno tiene su figura en 3D haciéndolo, los músculos que trabaja,
  un consejo propio y cómo se hace paso a paso. También puedes crear los tuyos.
- **Entrenar sin programa.** Diez **entrenos a la carta**; el **entreno rápido**, que monta uno con el tiempo que tienes y los músculos que
  eliges; un **temporizador WOD** (AMRAP, EMOM, Tabata y For time) y el **cardio**.

<p align="center">
  <img src="docs/img/rapido.webp" width="165" alt="Entreno rápido: el tiempo, los músculos y el reparto">
  <img src="docs/img/carta.webp" width="165" alt="Entrenos a la carta, con su nivel y sus grupos">
  <img src="docs/img/wod.webp" width="165" alt="El temporizador WOD, listo para un AMRAP de 12 minutos">
  <img src="docs/img/registros.webp" width="165" alt="Registros: todos los entrenos hechos">
</p>

Código: `src/js/workout`, `programs`, `routines` y `library`. Al detalle: [Entrenamiento](docs/funcional/entrenamiento.md).

### Nutrición

<p align="center">
  <img src="docs/img/mi-nutricion.webp" width="165" alt="Mi nutrición: las kcal y los macros del día">
  <img src="docs/img/comidas.webp" width="165" alt="Las comidas del día, con sus gramos">
  <img src="docs/img/alimentos.webp" width="165" alt="Añadir un alimento: los habituales, el buscador y la lista">
  <img src="docs/img/semana.webp" width="165" alt="La semana de Nutrición, en barras">
</p>

- **Tus objetivos.** Las kcal y los macros salen de tus datos (sexo, edad, altura, peso, actividad y objetivo) o los pones a mano. Hay cinco tipos de
  dieta, de *mini cut* a hipercalórica.
- **El día.** La app sabe si hoy toca entrenar o descansar, según tu programa. Arriba se ve lo que llevas de hidratos, proteínas, grasas y kcal;
  debajo, el agua y las comidas, de 2 a 8.
- **Añadir alimentos.** Hay 495 alimentos dentro de la app, un buscador en internet y un escáner de códigos de barras (Open Food Facts), con su
  Nutri-Score. Lo que buscas o escaneas se queda en «Mis alimentos».
- **Menos escribir.** Tus alimentos habituales de un toque, con sus gramos de siempre; comidas guardadas como platos; plantillas de un día entero, y
  «Repetir comida de ayer».
- **La semana.** Las kcal de cada día frente a tu objetivo, la media de kcal y de proteína, y cuántos días lo has cumplido.

Código: `src/js/nutrition`. Al detalle: [Nutrición](docs/funcional/nutricion.md).

### Progreso

<p align="center">
  <img src="docs/img/progreso.webp" width="165" alt="La evolución de un ejercicio y la línea de récords">
  <img src="docs/img/logros.webp" width="165" alt="Los logros, con sus medallas">
  <img src="docs/img/medidas.webp" width="165" alt="Las medidas del cuerpo y su evolución">
  <img src="docs/img/analisis.webp" width="165" alt="El análisis de un mes, con sus cifras y su gráfica">
</p>

- **Dashboard.** Entrenos, volumen, la semana, las rachas, la media de kcal y proteína, y un calendario con todos los entrenos hechos.
- **Cada ejercicio.** Su evolución en una gráfica (el 1RM estimado, el peso máximo o el volumen) y la línea de récords.
- **El peso.** Su gráfica, el IMC y un recordatorio de pesaje, que se puede llevar al calendario del móvil.
- **Medidas.** Cintura, pecho, brazo y otras, cada una con su gráfica y su historial.
- **Logros.** 25 logros con su medalla. La forma dice de qué es, y el metal, lo difícil que es.
- **Análisis mensual.** Cada mes resumido y comparado con el anterior: entreno, récords, peso y alimentación, con una conclusión. Se descarga en
  PDF.

Código: `src/js/dashboard`, `src/js/extras` y `src/js/profile/analysis.js`. Al detalle: [Dashboard](docs/funcional/dashboard.md) y
[Análisis mensual](docs/funcional/perfil-y-ajustes.md#análisis-mensual).

### Perfil y Ajustes

<p align="center">
  <img src="docs/img/perfil.webp" width="165" alt="La pestaña Perfil, con el plan, las medidas y los logros">
  <img src="docs/img/ajustes.webp" width="165" alt="Ajustes, ordenados por secciones">
  <img src="docs/img/acento.webp" width="165" alt="El color de la app, con su vista previa">
  <img src="docs/img/copia.webp" width="165" alt="La copia de seguridad, en la nube y en un archivo">
</p>

- **A tu gusto.** Tema claro, oscuro o el del móvil; estilo Cristal o Clásico; once colores o uno propio; kilos o libras; sonidos, y con qué pestaña
  se abre. Va con la cuenta, así que sale igual en todos tus móviles.
- **Tus datos, tuyos.** Una copia de seguridad en la nube, que se hace sola cada semana, y otra en un archivo. Todo se exporta a CSV, para una hoja de
  cálculo.
- **Si algo falla.** «Informar de un fallo» envía un mensaje al administrador, que contesta dentro de la app. «Diagnóstico» enseña la versión,
  el espacio usado y los últimos errores.

Código: `src/js/profile` y `src/js/system`. Al detalle: [Perfil y Ajustes](docs/funcional/perfil-y-ajustes.md).

### La cuenta

<p align="center">
  <img src="docs/img/entrar.webp" width="165" alt="El inicio de sesión, con usuario y contraseña">
  <img src="docs/img/privacidad.webp" width="165" alt="La Política de privacidad, dentro de la app">
</p>

- **Un usuario y una contraseña.** Sin nombre, correo ni teléfono.
- **En varios móviles.** Todo se guarda en el móvil y, con internet, también en la cuenta. Sin cobertura se sigue usando igual, y lo hecho se
  sube solo al volver la red.
- **Con tu permiso.** Al crear la cuenta se aceptan las condiciones de uso y, aparte, el tratamiento de los datos de salud, que se puede retirar.
- **Y te puedes ir.** Desde Privacidad se exportan los datos, se borran todos o se elimina la cuenta.

Código: `src/js/account` y `src/js/cloud`. Al detalle: [Cuenta](docs/funcional/cuenta.md) y
[Datos y privacidad](docs/funcional/datos-y-privacidad.md).

### En el móvil

- **La primera vez**, una bienvenida pide lo necesario para calcular los objetivos, y un recorrido corto enseña lo principal.
- **Con los dedos.** Se desliza para volver, se baja una ventana para cerrarla y se arrastra la burbuja de las pestañas. En Android, el botón «atrás»
  cierra lo que haya abierto.
- **Sin miedo a tocar.** Lo que se quita de un toque trae «Deshacer» durante unos segundos. Lo que no tiene vuelta atrás pregunta antes.
- **Desde el icono**, en Android: accesos directos a lo más usado.
- **En español y en inglés**, según el móvil o lo que elijas.

Al detalle: [En el móvil](docs/funcional/experiencia.md).

## Instalarla

1. Abre [la app](https://victorroma01.github.io/Fitflow/) en el móvil: en un **iPhone**, con Safari; en **Android**, con Chrome.
2. **iPhone:** toca **Compartir** → **Añadir a pantalla de inicio**. **Android:** toca **Instalar app**.
3. Ábrela desde el icono, crea tu cuenta y sigue la bienvenida.

Desde el icono ocupa toda la pantalla y funciona sin conexión. Se actualiza sola: cuando hay una versión nueva, sale un aviso con lo que trae.

---

## Cómo está hecha

¿Es tu primera vez aquí? [Empezar a programar en StrataFit](docs/tecnica/empezar.md) es la versión corta de todo lo que sigue, en veinte minutos.

StrataFit (así se abrevia en el código y en la documentación) es una **aplicación web instalable** (PWA) escrita en **JavaScript, sin frameworks
ni librerías**: lo que se publica es solo código de este repositorio. Se compila en unos segundos, pesa unos 230 KB comprimidos la primera vez
que se abre (sin contar las fotos) y funciona entera sin conexión.

Tres ideas la explican casi toda:

1. **El móvil manda.** La app lee y escribe siempre en el móvil. La nube es una copia, y el sitio donde se encuentran los móviles de una misma
   cuenta.
2. **Un solo estado y un solo pintado.** Lo que la app recuerda está en un objeto, `S`. Una acción lo cambia, lo guarda y llama a `R()`, que
   pinta la pantalla.
3. **Nada sobra.** Las comprobaciones fallan si queda código, una acción, un icono o una clase CSS sin usar.

### Tecnologías

| Pieza | Con qué | Para qué |
| --- | --- | --- |
| Lenguaje | JavaScript, en módulos ES | Toda la app. Los tipos van en comentarios y los comprueba TypeScript, que no compila nada. |
| Pantallas | Plantillas propias (``html`…` ``) y CSS | En lugar de React, Vue o parecidos. |
| Datos en el móvil | `localStorage` e IndexedDB | El estado, repartido en partes para guardar solo lo que cambia. |
| Sin conexión | Un service worker (`static/sw.js`) | Guarda la app en el móvil y la abre desde ahí. |
| Cuentas y nube | Firebase Authentication y Firestore, por su API REST | Entrar y sincronizar. Sin su SDK. |
| Protección del servidor | Firebase App Check con reCAPTCHA Enterprise | Que solo la app pueda usar el servidor. |
| Alimentos de internet | Open Food Facts | El buscador y los códigos de barras. |
| Catálogo de alimentos | Supabase (PostgreSQL) | Solo en la versión de pruebas. |
| Figuras de los ejercicios | Un motor 3D propio que dibuja en SVG (`src/fig3d`) | El modelo haciendo cada ejercicio. |
| Compilar | `build.py` (Python, sin paquetes) y esbuild | Une y comprime el código, y prepara lo que se publica. |
| Pruebas | Playwright y las pruebas de Node | La app entera, en Chrome, Safari y Firefox. |
| Publicar | GitHub Actions y GitHub Pages | Cada cambio en `main` se prueba y, si todo va bien, se publica. |

### Las piezas

```mermaid
flowchart TB
  subgraph movil["El móvil"]
    UI["Pantallas<br/>workout · nutrition · dashboard · profile"]
    ACC["Acciones<br/>core/events · A, C, U"]
    S["Estado<br/>S y W"]
    G["Guardado<br/>core/persist"]
    SY["Sincronización<br/>cloud/sync"]
    SW["Service worker<br/>static/sw.js"]
    UI -->|"un toque"| ACC -->|"cambia"| S
    S -->|"R()"| UI
    S --> G -->|"avisa de lo que cambia"| SY
  end
  SY <-->|"cuentas y copia de los datos"| FB[("Firebase")]
  UI -->|"buscar o escanear un alimento"| OFF[("Open Food Facts")]
  GH["GitHub<br/>pruebas y publicación"] -->|"app nueva"| SW
```

### Decisiones y por qué

| Decisión | Por qué |
| --- | --- |
| Sin frameworks ni librerías | Pesa poco, arranca rápido y no hay que seguir las versiones de nadie. En una app con datos de salud, además, conviene que no entre código de otros: el único es reCAPTCHA, de Google, que protege el servidor. |
| Primero el móvil, después la nube | Se usa en gimnasios, donde a menudo no hay cobertura. |
| La API REST de Firebase, sin su SDK | Es más ligera, la política de seguridad solo tiene que abrir unas pocas direcciones y se puede probar entera sin internet. |
| Los datos guardados llevan claves cortas (`sel`) y el código, nombres claros (`selectedDay`) | Las claves están en los datos de cada persona desde el principio. `core/schema` traduce, y así el código se puede mejorar sin tocar los datos. |
| Lo que se guarda va siempre en español | El inglés se pone al pintar. Cambiar de idioma no cambia los datos. |
| Todo se escapa al pintar | Un nombre escrito por alguien, o un alimento de internet, nunca se convierte en código. |
| Lo nuevo va antes a una versión de pruebas | La app publicada solo cambia cuando el propietario lo aprueba. |

Más: [Arquitectura y convenciones](docs/tecnica/README.md).

## Cómo funciona por dentro

Unas pocas letras salen en todas partes. Son las únicas abreviaturas que hay que aprenderse:

| Nombre | Qué es | Dónde |
| --- | --- | --- |
| `S` | El **estado**: todo lo que la app recuerda (el plan, los entrenos, las comidas, los ajustes). | `core/state` |
| `W` | El **entreno en curso**, o `null`. | `core/state` |
| `R()` | **Pinta** la pantalla que toca. | `core/render` |
| `A`, `C`, `U` | Las **acciones**: al tocar (`data-a`), al cambiar un campo (`data-c`) y al escribir (`data-u`). | `core/registry` |
| ``html`…` ``, ``say`…` `` | Una plantilla de HTML segura y una frase traducible con valores. | `core/html`, `core/i18n` |

### Abrir la app

1. El **service worker** entrega la página guardada al momento, sin esperar a la red, y mira por detrás si hay una versión nueva.
2. `src/index.html` es casi una página en blanco: los estilos, dos huecos (`#app` y `#sh`) y un vigilante. Si el código no llega o falla, enseña la
   pantalla «StrataFit no ha podido iniciarse», desde la que se pueden rescatar los datos.
3. `src/js/main.js` carga los módulos en orden. Al cargarse, casi todos se limitan a definir funciones y a registrar sus acciones. Hay dos
   cosas que no pueden esperar: `core/util` decide el idioma, y `cloud/session` borra los datos del móvil si son de otra cuenta.
4. El último, `core/boot`, arranca: lee los datos, los deja válidos (`core/repair`), recupera un entreno a medias, pinta y, con la sesión abierta,
   empieza a sincronizar.

Lo que se usa poco (el temporizador WOD, el análisis mensual, el escáner, los textos legales, el motor de las figuras…) va en archivos aparte que
se descargan la primera vez que hacen falta (`core/lazy`).

### Un toque, de principio a fin

El agua de Nutrición (`src/js/nutrition/water.js`) son cuarenta líneas y enseña el patrón de toda la app:

```js
// 1. La pantalla es una función que devuelve HTML. El botón lleva el nombre de su acción y su dato
html`<button data-a="addWater" data-i="250">+250 ml</button>`

// 2. La acción se escribe en el mismo archivo: cambia el estado, guarda y pinta
A.addWater = i => {
  S.water = S.water || {};
  const k = dayKey(nutriDate());   // el día que se está viendo: '2026-12-25'
  S.water[k] = Math.max(0, (S.water[k] || 0) + i);
  saveState('core');
  R();
};
```

```mermaid
sequenceDiagram
  participant U as Quien usa la app
  participant E as core/events
  participant A as A.addWater
  participant P as core/persist
  participant R as core/render
  participant C as cloud/sync
  U->>E: toca «+250 ml»
  E->>A: lee data-a y llama a la acción
  A->>P: cambia S y llama a saveState()
  A->>R: llama a R()
  R-->>U: cambia en la página solo lo que es distinto
  P-->>C: avisa de qué parte ha cambiado
  C-->>C: la sube a Firebase, como mucho 30 s después
```

Un solo sitio escucha todos los toques. Por eso en el HTML no hay ningún `onclick`, y una acción nueva no se apunta en ninguna lista.

### Pintar una pantalla

- Cada pantalla es una función que devuelve HTML con la plantilla ``html`…` ``, que **escapa cada valor** que se inserta. Lo que no se escapa va
  marcado con `raw(…)`, así que está a la vista.
- `R()` hace el HTML de la pestaña entera, y `core/morph` lo compara con lo que hay y cambia solo lo distinto. Se conservan el foco, lo escrito y la
  posición: no hay que pensar en actualizar trozos.
- Lo que se abre encima va aparte: `sheet(html)` para una ventana que sube desde abajo, `fullPage(html)` para una página y `dialog(…)` para una
  pregunta, todos en `core/ui`.
- No hay estilos en línea, porque la política de seguridad los bloquea. Lo que depende de un dato (el ancho de una barra) va en `data-style`, que
  aplica `core/dynstyle`.

### Moverse por la app

```mermaid
flowchart BT
  T["Una pestaña<br/>#app"] --- P["Una página o una hoja<br/>#sh"] --- D["Una pregunta o un aviso<br/>#dg"]
```

- Hay **cuatro pestañas** y ninguna dirección propia: `S.tab` dice cuál toca y `R()` la pinta. Son `workout/day`, `nutrition/home`, `dashboard/home` y
  `profile/home`.
- **Encima se abren capas**, cada una en su contenedor. Una página recuerda la anterior: al volver, está donde se dejó.
- **«Atrás» lo decide un solo sitio**, `core/back`: qué es lo de más arriba y cómo se cierra. Lo usan la flecha, deslizar con el dedo
  (`core/swipe`) y el botón de Android. Si añades algo que se abre encima, díselo.
- **Antes de las pestañas puede salir otra cosa**: sin sesión, la entrada; sin las condiciones aceptadas, la pantalla que las pide; y con una cuenta
  nueva, la bienvenida, que pregunta lo necesario para calcular los objetivos.

### Guardar

```mermaid
flowchart LR
  S["S, en memoria"] -->|"saveState()"| P["core/persist"]
  P -->|"ajustes, plan, peso…"| L[("localStorage")]
  P -->|"entrenos, historial y comidas"| I[("IndexedDB")]
  P -->|"qué ha cambiado"| Y["cloud/sync"]
```

- El estado se guarda **por partes**: el núcleo, los entrenos, el historial de cada ejercicio y las comidas de cada mes. Un toque solo escribe
  la parte que cambia.
- `core/schema` cambia los nombres del código por las claves guardadas, y al revés al leer.
- `core/repair` deja el estado válido al arrancar y tras cada sincronización: unos datos dañados o manipulados no llegan a las pantallas.
- Si el móvil no puede guardar, la app lo dice. Si no puede **leer** lo guardado, no guarda ni sincroniza nada hasta conseguirlo: con la mitad de
  los datos, la nube creería que se borró el resto.
- Con la app abierta en dos ventanas, guarda una sola; la otra se recarga con lo último.

Clave a clave: [Estado y datos](docs/tecnica/estado.md).

### Entrar y la sesión

- Firebase solo entiende de correos, y la app publicada no los pide. Por eso `cloud/auth` convierte cada usuario en un correo **técnico**
  (`usuario@` y el dominio del proyecto), que nadie ve y al que nunca se escribe.
- La sesión son dos claves: una dura una hora y la otra la renueva sola. Se guardan en el móvil, aparte de los datos, y no salen en ninguna copia.
- **Lo que hay en el móvil es de una sola cuenta.** Si entra otra, se borra lo de la anterior y se baja lo suyo.
- **Sin aceptar las condiciones no hay datos**: ni se bajan, ni se suben, ni se enseñan (`cloud/consent`).
- Tras cinco contraseñas mal, hay que esperar, y cada vez más.
- Ser **administrador** no es un dato de la app: va firmado en la clave de la sesión y solo se cambia desde GitHub.

### Sincronizar

```mermaid
sequenceDiagram
  participant M as El móvil
  participant F as Firestore
  M->>F: lee el índice (la versión de cada parte)
  F-->>M: qué ha cambiado en la nube desde la última vez
  M->>M: baja esas partes y las junta con las suyas (cloud/merge)
  M->>F: sube lo que cambió en el móvil, si el índice sigue igual
  Note over M,F: si otro móvil subió algo entretanto, vuelve a empezar
```

- Se sincroniza al abrir la app, al salir de ella, al volver la red y, como mucho, 30 segundos después de un cambio.
- **Se junta pieza a pieza**: un entreno, un día de comidas, el historial de un ejercicio, un ajuste. Si una cambió en un solo sitio, gana ese. Si
  cambió en los dos, el día de comidas y el historial se juntan; en lo demás, vale lo más reciente.
- El móvil recuerda qué tenía sincronizado con una huella de cada pieza, no con una copia. Así distingue «esto se ha borrado» de «esto nunca lo he
  tenido».

Es la parte más delicada de la app. Antes de tocarla, lee [Servidor: Firebase](docs/tecnica/backend.md#sincronización-cloudsync) y pasa las
[pruebas al azar](docs/tecnica/pruebas.md#pruebas-al-azar-del-guardado-y-la-sincronización).

### Un entreno en curso

Mientras se entrena existe `W`: cuándo empezó, las series con sus repeticiones y su peso, y cuándo acaba el descanso. Va aparte de `S` y se guarda
con cada cambio, así que si el móvil cierra la app se puede reanudar durante 24 horas. Al terminar, `workout/finish` lo pasa a los registros, al
historial de cada ejercicio y a los récords.

### Los cálculos

Casi todos están en `core/calc`, que no toca ni el estado ni la pantalla: recibe datos, devuelve números y se prueba suelto
(`tests/calc.test.mjs`).

| Qué | Cómo se calcula |
| --- | --- |
| **Metabolismo basal** | Mifflin-St Jeor: 10 × kg + 6,25 × cm − 5 × años, y + 5 en un hombre o − 161 en una mujer. |
| **Gasto del día** | El metabolismo por 1,2, 1,375, 1,55, 1,725 o 1,9, según la actividad. |
| **Objetivo de kcal** | El gasto por lo que diga la dieta (de 0,75 en un *mini cut* a 1,12 en hipercalórica), y nunca menos de 800. |
| **Macros** | Proteínas y grasas, en gramos por kilo según la dieta. Los hidratos, lo que queda. |
| **Día en objetivo** | Si las kcal no se alejan más de un 10 %. Un día sin anotar no cuenta para la media. |
| **1RM estimado** | Epley: peso × (1 + repeticiones ÷ 30). Hasta 30 repeticiones, y sin contar las series extra de un drop set o un rest-pause. De ahí salen los récords. |
| **Qué peso toca** | Doble progresión: si todas las series llegaron al tope de repeticiones, sube 2,5 kg (5 en los básicos de pierna), salvo que costaran demasiado. Si ninguna llegó al mínimo, baja un 8 %. Si no, el mismo. |
| **Semana de descarga** | Un 65 % del peso y dos repeticiones menos. Toca cada 6, 5 o 4 semanas, según el nivel (`workout/deload`). |
| **Lo que dura un entreno** | 5 minutos y, por cada serie, 3 segundos por repetición, 12 más y su descanso (`workout/targets`). |

### Sin conexión y versiones nuevas

- La app instalada se abre **desde el móvil**. El service worker pide a la vez la página publicada y, si ha cambiado, la guarda **con todo su
  código** antes de avisar: nunca queda una versión a medias.
- El aviso «Nueva versión disponible» sale de `version.json`, que lleva el número y las novedades. `build.py` lo escribe a partir del
  [CHANGELOG](CHANGELOG.md).
- Durante un entreno no interrumpe. Quien cierra el aviso recibe la versión nueva la próxima vez que abre la app.

<p align="center"><img src="docs/img/aviso.webp" width="165" alt="El aviso de versión nueva, con sus novedades"></p>

### Los dos idiomas

El código, los datos y la documentación están en español, y **el español es la clave de la traducción**. En inglés, la plantilla busca cada frase en
`src/js/i18n` antes de pintarla; si falta, sale en español. `node tools/i18n.js --check` dice qué falta. Lo que escribe cada persona no se traduce, y
lo que se guarda va siempre en español. Más: [Idiomas](docs/tecnica/idiomas.md).

### Imágenes y figuras

- **Las figuras de los ejercicios no son fotos: son código.** `src/fig3d` tiene el modelo, el material y las familias de movimiento, y
  `src/js/data/figposes.js` dice cuál lleva cada ejercicio. Las pequeñas se dibujan una vez y se guardan en el móvil; la grande se mueve. Más:
  [Figuras de ejercicio](docs/tecnica/figuras.md).
- **Las fotos** de los días, el logo y los dibujos de la librería están en `src/img`. `build.py` los mete en la app.
- **Los iconos** son trazos SVG escritos en `core/icons`. La interfaz no lleva emojis.

### Estilos

El CSS está en `src/css`, en trozos numerados que se aplican por orden (`00-base`, `10-components`… `99-utilities`): si dos reglas chocan, manda la de
número más alto. Los colores son variables CSS, y el de acento lo calcula `profile/appearance`. Para lo suelto hay clases de una sola
propiedad (`mt-12`, `w-full`) en `99-utilities`. Más: [Clases CSS](docs/tecnica/clases.md).

### Cuando algo falla

- Todo error inesperado pasa por `logError()`: queda apuntado en el móvil (los 30 últimos) y se ve en Ajustes → Diagnóstico. Hoy no sale de ahí
  si la persona no lo envía.
- Quien usa la app ve «Algo ha fallado», una vez cada medio minuto como mucho.
- Si los datos están dañados, se apartan para poder recuperarlos y lo que falta se vuelve a bajar de la cuenta.
- Cada día se guarda una copia automática en el móvil. Quedan las siete últimas.

## El repositorio

```
├── src/               el código de la app
│   ├── index.html     la plantilla de la página y la pantalla de error de arranque
│   ├── js/            los módulos, por áreas; main.js es la entrada
│   ├── css/           los estilos, en trozos numerados
│   ├── fig3d/         el motor de las figuras 3D
│   ├── img/           fotos de los días, logo, material y dibujos de la librería
│   ├── assets/        las medallas de los logros (solo la versión de pruebas)
│   ├── media/         las animaciones de los ejercicios (solo la versión de pruebas)
│   └── types/         los tipos del estado, para el comprobador
├── static/            el service worker, el manifiesto y los iconos de la app
├── pruebas/           la versión de pruebas: sus entradas y sus parches
├── tests/             las pruebas; run.sh las pasa todas
├── tools/             comprobaciones, formato, imágenes, y admin/ para las cuentas
├── docs/              la documentación: funcional/, tecnica/ e img/
├── .github/workflows/ lo que GitHub hace solo
├── firestore.rules    quién puede leer y escribir en la nube
├── CHANGELOG.md       qué cambia en cada versión (y CHANGELOG.en.md, en inglés)
└── build.py           la compilación; deja el resultado en dist/, fuera de git
```

Los módulos de `src/js`, por áreas:

| Carpeta | Qué hay | Para empezar a leer |
| --- | --- | --- |
| `core/` | La base: estado, guardado, pintado, eventos, ventanas, gestos, iconos, idioma y arranque. | `state.js`, `render.js`, `ui.js`, `boot.js` |
| `data/` | Datos sin lógica: ejercicios, programas, alimentos, técnicas, textos legales. | `library.js`, `foods.js` |
| `workout/` | La pestaña Workout y el entreno en curso: series, descansos, progresión, discos, descarga. | `day.js`, `session.js` |
| `programs/` | Programas: niveles, crear, rotar y compartir. | `manager.js`, `levels.js` |
| `routines/` | Workouts propios, entrenos a la carta y entreno rápido. | `builder.js`, `fast.js` |
| `library/` | La librería de ejercicios: buscar, filtrar, cambiar uno por otro y cómo se hace. | `model.js`, `browse.js` |
| `nutrition/` | Comidas, objetivos, agua, plantillas y la semana. `v5/` es la de la versión de pruebas. | `home.js`, `goals.js` |
| `dashboard/` | Resumen, registros y calendario, progreso y peso. | `home.js`, `progress.js` |
| `profile/` | Perfil, Ajustes, apariencia, unidades, textos legales y análisis mensual. | `home.js`, `settings.js` |
| `account/` | Entrar, crear la cuenta, la contraseña, la privacidad y Administración. | `login.js`, `account.js` |
| `cloud/` | Todo lo de Firebase: peticiones, sesión, sincronización, fusión, copia y borrado. | `sync.js`, `merge.js`, `docs.js` |
| `system/` | Lo que toca el móvil: archivos, copias, actualizaciones, avisos, diagnóstico y recorrido. | `updates.js`, `backup.js` |
| `extras/` | Funciones sueltas (WOD, cardio, medidas, logros, alimentos de internet, CSV) y el dibujo de las figuras. | `wod.js`, `pictures.js` |
| `i18n/` | El inglés. | `en-ui.js` |

Las carpetas con su propio README dentro de estas áreas (`profile/perfil`, `extras/logros`, `nutrition/v5`…) son de la versión de pruebas.

**Para encontrar algo**, lo más rápido es el [mapa de módulos](docs/tecnica/modulos.md): una línea por módulo, con lo que hace y lo que declara. Sale
solo de la cabecera de cada archivo. También vale buscar en `src/js` un texto que se vea en la pantalla.

## Los datos

| Dónde | Qué guarda |
| --- | --- |
| `localStorage`, clave `ff` | El núcleo del estado: el plan, los ajustes, el peso, las medidas, los programas propios… |
| IndexedDB, base `ffdata` | Los entrenos (`ff:logs`), el historial por ejercicio (`ff:hist`) y las comidas, por meses (`ff:meals:2026-12`). |
| IndexedDB, base `ffsnap` | Las siete copias automáticas. |
| `localStorage`, otras claves `ff…` | Lo que es de ese móvil y no de la cuenta: la sesión, el entreno a medias, el idioma, los últimos errores. |
| Firestore, `users/{uid}` | El perfil: usuario, preferencias, sexo, tipo de móvil y lo que se aceptó. De los datos de la cuenta, es lo único que ve el administrador. |
| Firestore, debajo de cada perfil | Los datos, en `data`, `logs`, `hist`, `meals`, `private` (la foto) y `backup` (la copia semanal). Solo los lee su dueño. |
| Firestore, `reports` y `adminInbox` | Los fallos y sugerencias, que ven quien los envió y el administrador, y las contraseñas temporales, que solo ve el administrador. |
| Firestore, `chats` | El chat de Contacto, que ven su cuenta y el administrador. **Solo en la versión de pruebas.** |

**Si añades un dato nuevo:** ponle nombre y clave en `core/schema`, su tipo en `src/types/state.d.ts`, su comprobación en `core/repair` y su línea en
[Estado y datos](docs/tecnica/estado.md). Si va a un documento nuevo de Firestore, también en `firestore.rules` y en su prueba.

**Si cambias algo ya guardado:** una clave no se renombra nunca. Un cambio en los datos va en `MIGRATIONS`, de `core/repair`, y se hace una sola vez por
cuenta ([cómo](docs/tecnica/desarrollo.md#cambios-de-datos-de-una-versión-a-otra)).

## Servicios externos

| Servicio | Para qué | Plan y límites | Código |
| --- | --- | --- | --- |
| **Firebase** (Google) | Las cuentas y la copia de los datos. La base de datos está en Madrid. | Spark, gratis: 50.000 lecturas y 20.000 escrituras al día y 1 GiB, entre todas las cuentas ([cuánto da de sí](docs/tecnica/backend.md#lo-que-da-de-sí)). | `src/js/cloud` |
| **reCAPTCHA Enterprise** (Google) | Demostrar que quien llama es la app (App Check). | Gratis hasta 10.000 comprobaciones al mes. | `cloud/appcheck.js` |
| **Open Food Facts** | Buscar alimentos y leer códigos de barras. | Abierto y gratis. | `extras/foods-online.js` |
| **Supabase** | El catálogo de alimentos, solo de lectura. **Solo en la versión de pruebas.** | Free, 500 MB. | `nutrition/v5` |
| **GitHub** | El código, las pruebas y la publicación. | Gratis, por ser público. | `.github/workflows` |

Las claves no están en el repositorio. Hay tres secretos en GitHub: `FIREBASE_API_KEY` (la clave web, para compilar lo que se publica),
`FIREBASE_SERVICE_ACCOUNT` (la de administración, para los flujos que tocan las cuentas y las reglas) y `ERRORES_TOKEN` (para mandar los fallos de la
app al repositorio privado donde se juntan: [cómo llegan](src/js/system/errores/README.md)).
[Por qué y cómo se cambian](docs/tecnica/backend.md#la-clave-web-de-firebase).

---

## Ponerla en marcha

Hacen falta **Python 3.10** y **Node 18**, o posteriores, y, para las pruebas y las capturas, los navegadores de Playwright.

```bash
git clone https://github.com/victorroma01/Fitflow.git && cd Fitflow
npm install
pip install -r tests/requirements.txt
python3 -m playwright install chromium webkit

python3 tools/abrir.py              # la app, en http://localhost:8123
python3 tools/abrir.py --pruebas    # la versión de pruebas
```

`tools/abrir.py` abre la app con una cuenta de prueba y datos inventados. **No hace falta ninguna clave** y no toca ningún dato de verdad, porque
no habla con Firebase ni con Supabase. Edita un archivo, recarga la página y se compila sola. Ábrela en una ventana estrecha, de unos 390 px, o con
las herramientas de móvil del navegador.

| Orden | Para qué |
| --- | --- |
| `python3 build.py` | Compila la app: `dist/app/` (lo que se publica) y `dist/stratafit.html` (todo en un archivo, para las pruebas). |
| `python3 build.py --pruebas` | Compila la versión de pruebas, en `dist/pruebas/`. |
| `python3 build.py --check` | Compila y pasa las [reglas del código](#reglas-del-código). |
| `npm run format` | Da formato al código y pone al día las cabeceras y el [mapa de módulos](docs/tecnica/modulos.md). |
| `npm run types` | Comprueba los tipos. |
| `node tools/i18n.js --check` | Dice qué frases faltan en inglés. |
| `python3 tests/smoke.py dist/stratafit.html` | Una prueba suelta. Todas se lanzan así. |
| `bash tests/run.sh` | Todas las comprobaciones y pruebas: alrededor de una hora en un ordenador normal. Con `SF_PARTE=app` o `SF_PARTE=pruebas`, la mitad. |
| `python3 tools/capturas.py` | Rehace las capturas de este documento con la versión actual. |

Para probar las cuentas y la nube en el propio ordenador está el emulador de Firebase: `python3 build.py --emulador`
([cómo](docs/tecnica/desarrollo.md#comandos)). Todas las órdenes: [Desarrollo](docs/tecnica/desarrollo.md#comandos).

## Hacer un cambio

Una rama nueva, el cambio, sus comprobaciones, su prueba, su documentación y una solicitud de fusión. GitHub la prueba entera antes de dejarla
pasar.

Lo que se vea nuevo no va directo a la app publicada: primero, a la [versión de pruebas](#la-versión-de-pruebas).

### Un ejemplo, de principio a fin

Un botón de **+750 ml** en el agua de Nutrición. Es pequeño, pero pasa por todos los pasos.

1. **Encuéntralo.** Busca «+500 ml» en `src/js`: está en `nutrition/water.js`.
2. **Cámbialo.** Añade el botón. La acción `addWater` ya existe y suma lo que diga `data-i`, y la fila pasa de tres columnas a cuatro:

   ```js
   <div class="grid-2 cols-4">
     …
     <button data-a="addWater" data-i="750">+750 ml</button>
   </div>
   ```

3. **Míralo** con `python3 tools/abrir.py`, en español y en inglés (Ajustes → Idiomas).
4. **Comprueba.** `npm run format` y `python3 build.py --check`. Después, `node tools/i18n.js --check`, que avisa:
   `sin traducir (nutrition/water.js:19): "+750 ml"`.
5. **Tradúcelo.** `node tools/i18n.js --todo` deja la frase numerada en `/tmp/i18n/todo.txt`. En otro archivo, escribe su número, un tabulador y
   la traducción (o `=` si en inglés es igual) y ponla con `node tools/i18n.js --apply archivo ui`.
6. **Escribe la prueba** que lo habría visto fallar y apúntala en `tests/run.sh`:

   ```python
   page.goto(app_url(FILE))                   # abre la app y espera a que arranque
   page.click('nav button:nth-child(2)')      # Nutrición
   page.click('[data-a=addWater][data-i="750"]')
   check('suma 750 ml', '0.75 / ' in page.inner_text('#app'))
   page.reload()                              # espera a que lo guardado quede escrito
   page.click('nav button:nth-child(2)')
   check('y sigue al volver a abrir', '0.75 / ' in page.inner_text('#app'))
   ```

   El resto del archivo (abrir el navegador, la sesión de prueba, `check`) se copia de una corta, como `tests/render.py`.
7. **Documenta.** La línea del agua en `docs/funcional/nutricion.md`, y una en el `CHANGELOG.md`.
8. **Pide la fusión.** GitHub pasa todo en Chrome, Safari y Firefox, y compara la app con la anterior.

### Recetas

| Quiero… | Empieza por |
| --- | --- |
| cambiar **un texto** | Buscarlo en `src/js`. Es la clave de su traducción, así que después hay que traducirlo ([Idiomas](docs/tecnica/idiomas.md#añadir-o-cambiar-una-frase)). |
| cambiar **algo de una pantalla** | El [mapa de módulos](docs/tecnica/modulos.md), o buscar en `src/js` un texto que se vea en ella. |
| añadir **una función** | [Añadir una función](docs/tecnica/desarrollo.md#añadir-una-función), paso a paso. |
| añadir **un ejercicio** | Su línea en `data/library`, su consejo en `data/exinfo` y su figura en `data/figposes` ([Figuras](docs/tecnica/figuras.md#añadir-un-ejercicio-o-una-variante)). Las pruebas dicen qué falta. |
| añadir **un programa** | [Programas, técnicas y catálogo](docs/tecnica/desarrollo.md#programas-técnicas-y-catálogo-de-ejercicios). |
| añadir **un alimento** | `data/foods`: nombre, kcal, hidratos, proteínas, grasas, fibra y sal por 100 g. Y su nombre en inglés, en `i18n/en-foods`. |
| añadir **un ajuste** | `profile/settings` y su clave en [Estado y datos](docs/tecnica/estado.md). Si va con la cuenta, también `PREF_KEYS` (`cloud/docs`) y `firestore.rules`. |
| guardar **un dato nuevo** | [Los datos](#los-datos). |
| cambiar **un estilo** | `src/css`, en el trozo que toque ([Clases CSS](docs/tecnica/clases.md)). |
| cambiar **una foto, un icono o el logo** | [Fotos](docs/tecnica/desarrollo.md#fotos) y [Logo e iconos](docs/tecnica/desarrollo.md#logo-e-iconos). |
| cambiar **un texto legal** | `data/legal`, `i18n/en-legal` y su versión en `cloud/consent`. Solo con la autorización del propietario. |
| **ordenar código** que ya funciona | [Qué se puede mejorar](docs/tecnica/mejoras.md), con cómo comprobarlo sin riesgo. |

### Reglas del código

`tools/check.js` las comprueba y dice cuál se ha incumplido y dónde ([todas](docs/tecnica/desarrollo.md#reglas-de-calidad)). Las que más sorprenden:

- **Los nombres son únicos en toda la app**, no solo en su módulo. Buscar uno lleva a un solo sitio.
- **Nada sin usar**: ni funciones, ni acciones, ni iconos, ni clases CSS.
- **Dentro de ``html`…` ``, un salto de línea no es un espacio.** Solo ordena el código.
- **Sin estilos en línea.** Para lo fijo hay clases; para lo que depende de un dato, `data-style`.
- **Un módulo no cambia una variable de otro.** El otro exporta un `setX()`.
- **Lo que toca el sistema va en un solo módulo por cosa** (guardar, compartir, avisos, cámara…). Es lo que permitirá llevar la app a las tiendas
  ([Llevarla a iOS y Android](docs/tecnica/movil.md)).
- **Cada módulo empieza con una cabecera** que dice qué hace. De ahí sale el mapa de módulos.
- **Un `catch` vacío lleva un comentario** que explica por qué ese fallo es normal.

El código, los comentarios, la documentación y los textos están en español. Los nombres de funciones y variables, en inglés.

## Pruebas

Las pruebas abren la app de verdad en un navegador, tocan los botones y miran lo que se ve. Ninguna sale a internet: Firebase, Supabase y Open Food
Facts son de mentira.

| Tipo | Qué comprueba | Ejemplos |
| --- | --- | --- |
| Reglas y formato | Que el código cumple las reglas, los tipos cuadran y no falta ninguna traducción | `tools/check.js`, `tools/types.js`, `tools/i18n.js` |
| Lógica suelta | Cálculos, fusión de datos, librería, programas; sin navegador | `tests/calc.test.mjs`, `tests/merge.test.mjs` |
| Pantallas | Cada parte de la app, tocándola | `tests/session.py`, `tests/dashboard.py` |
| Datos y nube | Guardar, fallar, sincronizar dos móviles, borrar | `tests/storage.py`, `tests/cloud.py`, `tests/syncfuzz.py` |
| Aspecto | Que nada se sale ni se corta en seis tamaños, contraste, zonas táctiles | `tests/layout.py`, `tests/contrast.py`, `tests/a11y.py` |
| Seguridad | Que un texto con código dentro no se ejecuta, y las reglas de la base de datos | `tests/security.py`, `tests/rules.test.mjs` |
| Publicación | El service worker, actualizarse y abrir sin conexión | `tests/deploy.py` |

```bash
# una, sobre la app publicada
python3 build.py && python3 tests/session.py dist/stratafit.html

# una de la versión de pruebas: mira también que la app publicada sigue igual
python3 build.py && python3 build.py --pruebas
python3 tests/perfil.py dist/pruebas/index.html dist/stratafit.html

# con el motor de Safari, con la letra de GitHub (más ancha) o como si hoy fuera dentro de tres días
SF_BROWSER=webkit python3 tests/smoke.py dist/stratafit.html
SF_FONT="DejaVu Sans" python3 tests/layout.py dist/stratafit.html
SF_DAYS=3 python3 tests/session.py dist/stratafit.html
```

- **Si arreglas un fallo, añade la comprobación que lo habría visto**, y asegúrate de que falla sin el arreglo.
- **Si un cambio no debe notarse**, demuéstralo: `bash tests/compare.sh vieja.html nueva.html` compara el comportamiento y la imagen de dos
  compilaciones.
- **En GitHub** se pasa todo en cada solicitud de fusión, en Chrome, Safari y Firefox, y además las reglas y la nube contra el emulador de Firebase.
  Firefox solo informa: no detiene la publicación.

Qué mira cada una: [Pruebas](docs/tecnica/pruebas.md).

## Publicar

**La app publicada solo cambia con la autorización expresa del propietario.** Publicar es fusionar en `main`: lo demás lo hace GitHub.

```mermaid
flowchart TB
  M["Fusión en main"] --> T["Todas las pruebas<br/>Chrome, Safari y emulador"]
  T -->|"si algo falla"| X["No se publica nada"]
  T -->|"si todo pasa"| E["Etiqueta vX.Y.Z<br/>con sus notas"]
  E --> R["Reglas de Firestore, si han cambiado"]
  R --> P["GitHub Pages:<br/>la app y /pruebas/"]
  P --> A["Los móviles avisan de la versión nueva"]
```

**Para sacar una versión:**

1. Sube el número en `src/js/core/util.js` (`APPV`). `1.1.0` es una versión; con una cuarta cifra, `1.1.0.1`, una revisión que solo arregla.
2. Escribe su entrada en `CHANGELOG.md` y en `CHANGELOG.en.md`. De ahí sale el aviso que ven los móviles. La compilación se para si falta una o si no
   dicen lo mismo.
3. Pon al día este documento: la versión, en [Estado](#estado), y las capturas, con `python3 tools/capturas.py`. `tests/readme.test.mjs` falla si se
   olvida.
4. `npm run format` y `bash tests/run.sh`.
5. Solicitud de fusión, pruebas en verde y fusionar.

Un cambio que **no toca el código de la app** (documentación, pruebas, la versión de pruebas) publica lo mismo, byte a byte: los móviles no notan
nada.

**Para volver atrás** no se borra nada: se deshace el cambio (`git revert`) y se publica como una revisión nueva, con un número mayor. Así el aviso
llega a todos los móviles.

Los flujos de `.github/workflows`:

| Flujo | Cuándo | Qué hace |
| --- | --- | --- |
| **Pruebas** (`pruebas.yml`) | En cada solicitud de fusión y en `main` | Prueba y, en `main`, etiqueta y publica. |
| **Desplegar reglas** (`firebase-reglas.yml`) | Al publicar, si cambian; o a mano | Pone en Firebase las reglas de `firestore.rules`, antes que la app que las necesita. |
| **Comprobar Firebase** (`firebase-comprobar.yml`) | A mano, y al cambiar las herramientas | Mira, sin tocar nada, que las cuentas, la base de datos y las reglas están bien. |
| **Restablecer contraseña** (`admin-contrasena.yml`) | A mano | Crea una contraseña temporal para quien olvidó la suya. |
| **Asignar rol** (`admin-rol.yml`) | A mano | Hace administrador a una cuenta, o deja de hacerlo. |
| **Limpieza de cuentas** (`admin-limpieza.yml`) | El día 3 de cada mes, y a mano | Elimina las cuentas con dos años sin uso. |
| **Supabase activo** (`supabase-activo.yml`) | Cada día | Una llamada mínima para que el catálogo de alimentos no se pare. |
| **Fallos de la app** (`errores.yml`) | Cada día, y a mano | Recoge los fallos que dejan los móviles de quien lo permite y los manda, sin decir de quién son, al repositorio privado del que sale el correo de los lunes. |

Al detalle: [Publicar una versión](docs/tecnica/desarrollo.md#publicar-una-versión) y [cómo llega al
móvil](docs/tecnica/desarrollo.md#cómo-llega-una-versión-al-móvil-service-worker).

## La versión de pruebas

Lo nuevo se prueba en un móvil de verdad, con los datos de siempre, antes de llegar a la app publicada. Vive en la misma web, en
[/pruebas/](https://victorroma01.github.io/Fitflow/pruebas/), y es la app publicada más cuatro cosas:

- **Módulos nuevos**, cada uno en su carpeta de `src/js` y con su README (`profile/perfil`, `extras/logros`, `nutrition/v5`…).
- **Entradas** (`pruebas/*.js`), que los cargan.
- **Estilos** (`src/css/pruebas`).
- **Parches** (`pruebas/parches/*.json`): cambios pequeños en módulos de la app, que solo se aplican a la copia que compila la versión de pruebas.

Desde el 01-01-2027 sale en el mismo formato que la app publicada: el código partido en archivos y con su propio service worker, que la abre al momento y
también sin conexión ([cómo](src/js/system/paquete/README.md)). Así lo que se prueba se descarga, se guarda y se pone al día como en la app de verdad.

**La app publicada no lleva nada de eso.** Lo garantiza una comprobación sencilla: tras un cambio en la versión de pruebas, `dist/stratafit.html` y
`dist/app/` tienen que salir iguales, byte a byte.

`node tools/parches.js` dice qué módulos de la app cambia cada cosa. Qué lleva hoy, cómo se añade algo y cómo se pasa a la app publicada:
[La versión de pruebas](pruebas/README.md).

## Administrar la app

| Tarea | Dónde |
| --- | --- |
| Leer y contestar **fallos y sugerencias** | En la app: Perfil → Administración |
| Contestar el **chat** de Contacto | En la versión de pruebas, la única que lo tiene: Perfil → Administración → Mensajes |
| Dar una **contraseña temporal** | GitHub → Actions → *Restablecer contraseña*, con el usuario. Sale en Perfil → Administración durante 24 horas. |
| Hacer **administrador** a alguien | GitHub → Actions → *Asignar rol* |
| Comprobar que **Firebase** está bien | GitHub → Actions → *Comprobar Firebase* |
| Ver el **uso y los límites** de Firebase | Su consola, en Uso y facturación |

- El administrador ve el usuario, el sexo, las preferencias, el tipo de móvil y lo que ha aceptado cada cuenta. **No ve** sus entrenos, comidas,
  medidas ni foto.
- El repositorio es público, y los registros de estos flujos también. Por eso no escriben nunca un nombre de usuario.
- Un usuario con una @ delante es una cuenta de correo, que solo existe en la versión de pruebas. Recupera su contraseña ella misma, con su correo.

Al detalle: [Administración desde GitHub](docs/tecnica/backend.md#administración-desde-github).

---

## Seguridad y privacidad

- **Solo su propio código.** Una política de seguridad (CSP) impide que la página ejecute código de fuera, salvo el de reCAPTCHA, y que se conecte
  a otros sitios que no sean Firebase y Open Food Facts.
- **Cada cuenta, lo suyo.** Las reglas de `firestore.rules` no dejan leer ni escribir los datos de otra, y ponen un tope a lo que ocupa cada una.
- **Solo la app usa el servidor.** Con App Check, una petición que no venga de ella se rechaza.
- **Todo se escapa al pintar** y lo que llega de fuera (la nube, una copia, un alimento) se valida antes.
- **Pocos datos.** Ni nombre, ni correo, ni teléfono. Sin publicidad, sin analítica y sin cookies de seguimiento.
- **Los datos de salud, con permiso expreso**, que se puede retirar. Exportarlos, borrarlos y eliminar la cuenta se hace desde la app.
- **Nada privado en el repositorio**, que es público: ni claves, ni datos de usuarios, ni informes. `tests/claves.test.mjs` vigila las claves.

Más: [Seguridad](docs/tecnica/backend.md#seguridad) y [Datos y privacidad](docs/funcional/datos-y-privacidad.md).

## Rendimiento y accesibilidad

- **Rápida con años de datos.** Con unos 700 entrenos y tres años de comidas, en un ordenador, la app se ve en una o dos décimas de segundo y
  cada pestaña se pinta en menos de diez milésimas. En un móvil, varias veces más.
- **Se mide, no se supone.** `python3 tests/perf.py A.html B.html` compara dos compilaciones con los mismos datos
  ([Rendimiento](docs/tecnica/rendimiento.md)).
- **Se lee bien.** Todo texto tiene el contraste que pide la norma WCAG AA, con cualquier tema y color.
- **Se toca bien.** Durante el entreno, cada control responde en 44 × 44 px o más.
- **Se maneja con VoiceOver y con teclado.** Cada botón dice qué es y cada ventana se anuncia.
- **Respeta «Reducir movimiento»** del móvil.

## Problemas frecuentes

| Qué pasa | Por qué, y qué hacer |
| --- | --- |
| He cambiado algo y no lo veo | Con `tools/abrir.py`, recarga. En la app instalada, la primera vez sale la versión guardada: toca **Actualizar**, o ciérrala y ábrela otra vez. |
| La compilación se para en el `CHANGELOG` | La versión de `APPV` necesita su entrada en `CHANGELOG.md` y en `CHANGELOG.en.md`, con los mismos apartados. |
| La compilación dice que un salto de línea no vale | Dentro de ``html`…` `` no cuenta como espacio. Pon el espacio en la misma línea ([Plantillas](docs/tecnica/desarrollo.md#plantillas-html)). |
| `check.js` dice que algo no se usa, y sí se usa | Un nombre hecho a trozos (`'an' + i`) no se ve. Escríbelo entero. |
| El mapa de módulos o una cabecera no están al día | `npm run format`. |
| Un parche no encaja | Has cambiado un módulo que la versión de pruebas también cambia. El error dice cuál: pon al día su `busca` en `pruebas/parches`. |
| Una prueba falla en GitHub y aquí no | Suele ser la letra (`SF_FONT="DejaVu Sans"`), el día de la semana (`SF_DAYS=1`…`6`) o el navegador (`SF_BROWSER=webkit`). |
| No puedo entrar con mi cuenta en local | La clave de Firebase solo vale desde la dirección de la app. En local se usa la cuenta de prueba o el emulador. |
| «Missing or insufficient permissions» al sincronizar | Escribes un campo o un documento que `firestore.rules` no conoce. Añádelo ahí y en `tests/rules.test.mjs`. |
| Una prueba de este documento falla al subir la versión | Faltan la versión nueva en [Estado](#estado) o las capturas: `python3 tools/capturas.py`. |

## Lo que queda por hacer

- **Pasar a la app publicada lo que está en la versión de pruebas**, cuando el propietario lo apruebe ([qué es](pruebas/README.md#qué-lleva-hoy)).
- **Los textos legales nuevos**, que siguen en borrador.
- **Las tiendas.** La app está preparada para meterla en una app de iOS y de Android, pero no hay ningún proyecto hecho
  ([Llevarla a iOS y Android](docs/tecnica/movil.md)).
- **La prueba completa en un Android de verdad.** En iPhone la ha hecho el propietario; en Android, hasta ahora, solo en navegadores de
  ordenador ([lista de comprobación](docs/tecnica/pruebas.md#en-los-móviles-de-verdad-t-06)).
- **Código que se puede ordenar**, con lo que haría en cada sitio: [Qué se puede mejorar](docs/tecnica/mejoras.md).

## Toda la documentación

| Para saber… | Lee |
| --- | --- |
| **qué hace la app**, pantalla a pantalla | [Documentación funcional](docs/funcional/README.md): [Entrenamiento](docs/funcional/entrenamiento.md), [Nutrición](docs/funcional/nutricion.md), [Dashboard](docs/funcional/dashboard.md), [Perfil y Ajustes](docs/funcional/perfil-y-ajustes.md), [Cuenta](docs/funcional/cuenta.md), [En el móvil](docs/funcional/experiencia.md), [Datos y privacidad](docs/funcional/datos-y-privacidad.md) |
| **por dónde empezar** a programar | [Empezar a programar en StrataFit](docs/tecnica/empezar.md), en veinte minutos |
| **cómo está hecha** | [Arquitectura y convenciones](docs/tecnica/README.md) · [Mapa de módulos](docs/tecnica/modulos.md) |
| **qué guarda** y dónde | [Estado y datos](docs/tecnica/estado.md) · [Servidor: Firebase](docs/tecnica/backend.md) |
| **cómo se trabaja** en ella | [Desarrollo](docs/tecnica/desarrollo.md) · [Pruebas](docs/tecnica/pruebas.md) · [Tipos](docs/tecnica/tipos.md) · [Clases CSS](docs/tecnica/clases.md) · [Idiomas](docs/tecnica/idiomas.md) |
| **lo que tiene de especial** | [Figuras de ejercicio](docs/tecnica/figuras.md) · [Rendimiento](docs/tecnica/rendimiento.md) · [Llevarla a iOS y Android](docs/tecnica/movil.md) |
| **qué hay en la versión de pruebas** | [La versión de pruebas](pruebas/README.md) |
| **qué ha cambiado** y por qué | [CHANGELOG](CHANGELOG.md) · [Historia del proyecto](docs/tecnica/historia.md) · [Auditoría de la V1.0.3](docs/tecnica/auditoria-1.0.3.md) · [Revisión de la V1.0.4](docs/tecnica/revision-1.0.4.md) |

## Glosario

| Palabra | Qué quiere decir aquí |
| --- | --- |
| **acción** | Una función de `A`, `C` o `U`, que se lanza desde el HTML con `data-a`, `data-c` o `data-u`. |
| **parte** | Un trozo del estado que se guarda aparte: los entrenos, el historial o las comidas de un mes. |
| **hoja**, **página** | Lo que se abre sobre una pestaña. La hoja sube desde abajo; la página lo tapa todo. |
| **plan**, **programa** | El programa es el catálogo, o uno propio. El plan es la copia de sus días que cada persona sigue y puede cambiar. |
| **Overview** | La vista de un día antes de empezarlo, donde también se edita. |
| **swap** | Cambiar un ejercicio por otro parecido. |
| **RIR**, **RPE** | Repeticiones que quedaban en reserva, y esfuerzo de una serie del 6 al 10. |
| **1RM** | El peso máximo estimado para una repetición. De ahí salen los récords. |
| **AMRAP**, **EMOM** | Tantas repeticiones o rondas como puedas; una tarea al empezar cada minuto. |
| **parche**, **enganche** | En la versión de pruebas: un cambio en un módulo de la app, y la función a la que llama ese cambio. |
| **revisión** | Una versión que solo arregla otra: lleva una cuarta cifra (1.0.4.3). |

## Licencia y créditos

© 2026 V. M. Rodriguez Mazuelas — STRATAFIT Training & Nutrition. Todos los derechos reservados.

Uso personal y gratuito durante la fase de pruebas, tal como se ofrece en su dirección oficial. Durante la fase de pruebas existe
el riesgo de pérdida total o parcial de datos. No se permite copiar, modificar, redistribuir ni explotar comercialmente el código,
los textos, los diseños ni las imágenes sin autorización. Condiciones completas en [`LICENSE`](LICENSE).

Los alimentos que se buscan en internet y los códigos de barras son de [Open Food Facts](https://world.openfoodfacts.org/), con licencia
[ODbL](https://opendatacommons.org/licenses/odbl/1-0/).

Los consejos de entrenamiento y nutrición son orientativos y no sustituyen el consejo de un profesional sanitario.
