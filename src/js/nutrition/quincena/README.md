# La revisión quincenal de las kcal, y su mínimo (versión de pruebas)

Solo en la versión de pruebas (<https://victorroma01.github.io/Fitflow/pruebas/>), desde el 02-01-2027. La app publicada no cambia.

El propietario pidió «reajuste quincenal de kcal, tras comprobación de peso e histórico de esos 15 días (si está consiguiendo su objetivo o no) y si se está cumpliendo con los macros».

Hasta ahora, las kcal salían siempre de una fórmula (Mifflin-St Jeor, por la actividad). Esa cuenta se equivoca en un 10 % o más con mucha gente, y la app no lo notaba: si el peso no iba hacia
el objetivo, seguía dando las mismas.

- [Qué se ve](#qué-se-ve)
- [Cómo decide](#cómo-decide)
- [El mínimo de kcal](#el-mínimo-de-kcal)
- [De dónde sale cada número](#de-dónde-sale-cada-número)
- [Lo que se guarda](#lo-que-se-guarda)
- [En los textos legales](#en-los-textos-legales)
- [Cómo funciona por dentro](#cómo-funciona-por-dentro)
- [Pruebas](#pruebas)
- [Cómo volver atrás](#cómo-volver-atrás)
- [Para llevarlo a la app publicada](#para-llevarlo-a-la-app-publicada)

## Qué se ve

- **En Nutrición**, cada 15 días, una tarjeta debajo del resumen: «Revisión quincenal», con lo que ha salido («Tus kcal necesitan un ajuste», «Ya puedes ver cómo vas», «Pésate para hacerla» o
  «Faltan días anotados») y «Ver». Solo en el día de hoy, y solo si se está anotando: con menos de cinco días de los quince, no sale.
- **En «Mi nutrición»**, siempre, una fila con el día de la próxima. Se puede abrir cualquier día, para ver cómo se va.
- **La página** dice arriba qué hacer con las kcal y por qué, y debajo lo que se ha mirado:
  - **Tu peso**: a qué ritmo va, el que estaba previsto y una gráfica con los dos. Si falta el pesaje de hoy, se apunta ahí mismo.
  - **Kcal y macros**: los quince días, uno a uno, con la línea del objetivo; y la media de kcal, hidratos, proteínas y grasas, con lo que falta o sobra.
  - **Revisiones anteriores**: cuándo fueron y cómo acabaron.
- **Nada cambia solo.** La app propone, y la persona elige «Cambiar a 2190 kcal» o «Seguir con 2329 kcal». Lo ya anotado no se toca nunca.

## Cómo decide

Mira **los últimos 15 días terminados** (hoy no cuenta: está a medio anotar) y hace tres preguntas:

1. **¿Cambia el peso al ritmo previsto?** Lo previsto sale del objetivo: el déficit o el superávit de cada día, pasado a kilos por semana. En una dieta hipocalórica de una persona que gasta 2740 kcal son
   411 menos al día, unos 0,4 kg por semana.
2. **¿Se cumplen las kcal?** De media, a ±10 % del objetivo, como en toda la app.
3. **¿Y los macros?** Hidratos y grasas, a ±15 %; proteínas, que no falten más de un 15 % (de más no es un fallo). No cambian las kcal, pero se dice: «Eso sí, te faltan proteínas y te sobran grasas».

Con eso:

| El peso | Las kcal | Qué hace |
| --- | --- | --- |
| Va como estaba previsto | Da igual | Siguen las mismas: «Vas bien» |
| Por encima de lo previsto | Se cumplen | **Propone menos** |
| Por encima de lo previsto | Come de más | Siguen: primero, cumplirlas |
| Por encima de lo previsto | Anota de menos | Siguen: «Lo anotado no cuadra», que repase si falta algo por apuntar |
| Por debajo de lo previsto | Se cumplen, o come de más | **Propone más** |
| Por debajo de lo previsto | Come de menos | Siguen: primero, llegar a ellas |

**Cuántas.** El gasto de verdad es lo comido menos lo que ha ganado el cuerpo (o más lo que ha perdido). De ese gasto y del mismo objetivo salen unas kcal, y se propone ir hacia ellas **solo la mitad del camino, y
como mucho un 10 %** de las de ahora. Van de diez en diez, y si el cambio es de menos de 50, no se propone. Las proteínas y las grasas siguen igual (van por kilo de peso): lo que sube o baja son los
hidratos. Con las kcal puestas a mano, se cambian ellas y se respetan los porcentajes.

**Cuándo no propone bajar:**

- por debajo del metabolismo basal, ni de **1.200 kcal en una mujer o 1.500 en un hombre**;
- con un IMC de menos de 18,5. Si además el objetivo es perder peso, lo dice aunque vaya al ritmo previsto, y en lugar de animar a seguir ofrece cambiar de objetivo.

**La primera quincena con déficit** se pierde también agua: si se baja más deprisa de lo previsto, pero no más de un 1 % del peso por semana, no propone nada y espera a la siguiente.

**Lo que hace falta:** 10 de los 15 días anotados y dos pesajes separados por diez días o más, el último de hace tres como mucho. Si falta algo, dice qué y cuándo, y se puede saltar. Con un pesaje que no puede
ser (más de un 3 % del peso en una semana) lo dice y lleva a Evolución del peso para borrarlo. Con menos de cuatro pesajes avisa de que es solo una estimación.

**Cuándo empieza la cuenta.** La primera vez, el primer día con algo anotado: quien ya tiene quince días de historial puede hacerla desde el principio. Después, el día en que se acaba la anterior. Y empieza otra
vez si cambia el objetivo, las kcal a mano, la actividad, el sexo o la altura.

## El mínimo de kcal

El mismo día, el propietario pidió que las kcal que calcula la app al elegir el objetivo lleven el mismo mínimo que la revisión. Hasta entonces solo había uno, de 800 kcal (`core/calc`, `dietPlan`): a una mujer de
50 años, 155 cm y 55 kg, con actividad baja, el mini cut le daba 997.

- **Un objetivo para perder peso (mini cut o hipocalórica) no baja de 1.200 kcal en una mujer ni de 1.500 en un hombre.** Lo que sube son los hidratos: las proteínas y las grasas siguen yendo por kilo de peso.
- **Quien ya gasta menos que eso se queda en lo que gasta.** Con 1.200 kcal ganaría peso con un objetivo para perderlo.
- **«Mi nutrición» dice por qué**, junto al gasto diario: «Para perder peso, la app no baja de 1200 kcal: comer menos solo conviene con la supervisión de un profesional».
- Los demás objetivos no restan nada, así que no cambian. **A mano se puede poner lo que se quiera** (desde 800), como siempre.
- La app publicada no lo conoce: si recalcula las kcal en un pesaje, las baja otra vez. Al abrir la versión de pruebas, o al sincronizar, vuelven al mínimo.

**En la revisión.** Con el mínimo puesto se come más de lo que pide el déficit, así que lo previsto es bajar más despacio. Si se baja más deprisa, pero no más de lo que busca el objetivo, también va bien: «Baja a buen
ritmo». Si se baja más que eso, propone más kcal; y si no se baja, lo dice, pero no quita ninguna.

## De dónde sale cada número

| Qué | Por qué |
| --- | --- |
| 7.700 kcal por kilo de peso | La equivalencia de siempre. La cuenta del gasto (lo comido menos lo que cambia el cuerpo) está [comprobada con agua doblemente marcada](https://pmc.ncbi.nlm.nih.gov/articles/PMC5485536/), que es como se mide de verdad. |
| La mitad de la diferencia, y un 10 % como mucho | En 15 días el peso sube y baja por el agua tanto como por la grasa: con pesajes de casa [hacen falta más de 28 días](https://pmc.ncbi.nlm.nih.gov/articles/PMC3127505/) para afinar a menos de 300 kcal. Corregir todo de golpe daría bandazos; corregir la mitad, revisión tras revisión, los suma y se acerca. |
| ±0,25 % del peso por semana de margen (±0,35 % al mantenerse) | Lo que baila el peso. Para quien se mantiene, el margen algo mayor da el mismo resultado con una quinta parte menos de cambios. |
| Más de un 1 % por semana, demasiado deprisa | Lo que se recomienda para perder grasa sin perder músculo es [de 0,5 a 1 %](https://pmc.ncbi.nlm.nih.gov/articles/PMC4033492/); al ganar, [de 0,25 a 0,5 %](https://pmc.ncbi.nlm.nih.gov/articles/PMC6680710/). La hipercalórica de la app busca un 0,35 %; la hipocalórica, algo menos de un 0,5 %; y el mini cut, un 0,75 %. |
| 1.200 y 1.500 kcal, en la revisión y al elegir el objetivo | El mínimo de las dietas sin supervisión en la [guía de obesidad de la AHA, el ACC y la TOS](https://pmc.ncbi.nlm.nih.gov/articles/PMC5819889/) (2013). |
| IMC de 18,5 | Por debajo, la OMS lo llama bajo peso. Es el mismo corte de Evolución del peso. |

Los márgenes y la mitad se eligieron probándolos con miles de personas inventadas: con un gasto que se aparta del de la fórmula, un peso que sube y baja por el agua y comidas sin apuntar. Con la regla de ahora, el
error de las kcal pasa **de 296 a 104** en seis revisiones (`tests/quincena.test.mjs`, 600 personas que se pesan cada tres días). Con solo dos pesajes por quincena se queda en 127, y por eso la página pide pesarse dos o
tres veces por semana.

## Lo que se guarda

Dos cosas, en la cuenta, como el resto de los datos. Se borran con ellos, y van en las copias:

- **`S.nutritionGoals.adj`**: `{ v, s }`. Lo que las revisiones han corregido el gasto diario, en kcal (−163,2, por ejemplo), y con qué sexo, altura y actividad se aprendió (`'M|178|2'`). Con otros datos no vale,
  porque la fórmula ya da otra cosa; si se vuelve a los de antes, vale otra vez.
- **`S.kcalReview`**: `{ from, since, sig, list }`. La quincena en marcha (cuándo empezó, desde cuándo es ese el objetivo y cuál es) y las 24 últimas revisiones: `{ d: día, a: cómo acabó, k: kcal de antes, n: las
  nuevas, r: kilos por semana }`.

**Por qué se corrige el gasto, y no las kcal.** La app recalcula las kcal en cada pesaje y al cambiar de objetivo. Si se guardaran solo las nuevas, el primer pesaje las borraría. Corrigiendo el gasto, todo sale de él: las
kcal siguen al peso con el ajuste puesto, y al pasar de Definir a Mantenimiento lo aprendido sigue valiendo. Lo dicen «Mi nutrición» y Datos biométricos: «Lo han ajustado tus revisiones quincenales: la fórmula da 2740».

**La app publicada** no conoce ninguna de las dos y las conserva sin usarlas. Un pesaje hecho en ella vuelve a dejar las kcal de la fórmula; al abrir la versión de pruebas, o al sincronizar, vuelven a ser las ajustadas.

## En los textos legales

El mismo día, el propietario pidió que los textos legales digan que esto es solo una propuesta y que siempre hay que consultar a un nutricionista o a otro profesional; y lo mismo con las imágenes de los
ejercicios. Está en el borrador de la versión de pruebas, en español y en inglés:

- **Aviso legal 1.0.6, apartado 8.** Todos los contenidos son propuestas de carácter general, y seguirlas es decisión del usuario. Tres párrafos nuevos, cada uno con su título en negrita: «Consultar siempre a un
  profesional» (a quién, para comer y para entrenar, y cuándo es más importante), «Objetivos de calorías y revisión quincenal» (de dónde salen, qué no tienen en cuenta, que no son una dieta ni un consejo médico y que
  nada se aplica sin aceptarlo) e «Imágenes y vídeos de los ejercicios» (son una propuesta de cómo hacerlos, y antes hay que preguntar o informarse con un profesional). El apartado 2 dice además que la app no da
  asesoramiento dietético.
- **Política de privacidad 1.0.9, apartado 2.** Qué se guarda de una revisión: la fecha, las kcal de antes y las nuevas, y cuánto cambió el peso. El consentimiento para los datos de salud ya cubre calcular los objetivos y no cambia.

La página de la revisión lo dice también, al final. Nadie tiene que volver a aceptar nada.

## Cómo funciona por dentro

| Archivo | Qué |
| --- | --- |
| `calculo.js` | Las cuentas, sin estado ni pantalla: `weightPace`, el ritmo del peso (la recta que mejor pasa por los pesajes, para que uno suelto no mande); `kcalCheck`, la revisión entera; y `planSpend`, el mínimo de kcal. |
| `index.js` | Lo que va siempre cargado: cuándo toca (`kcalRecord`), la corrección del gasto (`spendFix`), el mínimo (`kcalPlanSpend`), la tarjeta y la fila. |
| `pagina.js` | La página y sus botones. Se descarga al abrirla. |
| `src/css/pruebas/quincena.css` | Su aspecto. La tarjeta es la del recordatorio de pesaje. |
| `src/js/i18n/en-quincena.js` | El inglés. |
| `pruebas/quincena.js` | La entrada de la versión de pruebas. |

Los parches (`pruebas/parches/29-quincena.json`):

- `nutrition/diet`: `tdee` da el gasto corregido, y de él salen las kcal (`applyDiet`, con su mínimo), «Mi nutrición» y Datos biométricos. Y `cleanGoals`, al abrir la app y tras sincronizar, comprueba que la
  corrección vale y que las kcal no están por debajo del mínimo;
- `nutrition/goals`: la fila de «Mi nutrición» y lo que se dice junto al gasto (la corrección y el mínimo);
- `nutrition/home`: la tarjeta;
- `data/legal`, `i18n/en-legal` y `cloud/consent`: los textos legales, con su versión y su fecha.

## Pruebas

- `tests/quincena.test.mjs`, sin navegador: el ritmo del peso, cada caso de la tabla, los límites, el mínimo de kcal, las kcal a mano, datos rotos y las 600 personas. Cambiando a propósito 39 cosas de `calculo.js`, falla
  con todas.
- `tests/quincena.py`, en el navegador: cuándo sale, lo que propone contra una cuenta hecha aparte, lo que dice en trece casos, aplicar, seguir, saltar y quitar el ajuste, que no se pierda al recargar, al pesarse ni al
  cambiar de objetivo, el mínimo de kcal (al elegir el objetivo, al pesarse, al abrir la app y en la revisión), datos dañados, la app publicada con lo guardado aquí, a 320 px y en inglés; y los textos legales, en los dos idiomas.
- Los tamaños, las zonas táctiles y el contraste, con las demás pantallas (`tests/shots.py`).

En un teléfono de verdad, falta.

## Cómo volver atrás

Borrar esta carpeta, `pruebas/quincena.js`, `pruebas/parches/29-quincena.json`, `src/css/pruebas/quincena.css`, `src/js/i18n/en-quincena.js` (y su línea en `en-pruebas.js`), sus pruebas (con sus líneas en `tests/run.sh` y
`tests/shots.py`), `spendNote` en `profile/perfil/biometricos` y su frase en el recorrido. Lo guardado se queda sin usar; al siguiente pesaje, las kcal vuelven a salir solo de la fórmula, sin el mínimo.

**Solo el mínimo:** quitar el parche de `applyDiet` (`kcalPlanSpend`), `minNote` y lo que `kcalClean` mira de `liftedKcal`.

## Para llevarlo a la app publicada

Con autorización: hacer en `nutrition/diet`, `nutrition/goals` y `nutrition/home` lo que dicen los parches, con `import`; importar `index.js` en `src/js/main.js`; las dos cosas que se guardan, en `core/repair` (ahora se
comprueban al leerlas); que apuntar el peso aquí y en Evolución del peso (`A.weightAdd`) sea la misma función; el estilo, a `src/css`; y contarlo en [Nutrición](../../../../docs/funcional/nutricion.md). Los textos
legales, con los demás borradores ([cómo](../../account/privacidad/README.md#para-llevarlo-a-la-app-publicada)).
