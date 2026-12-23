/* ═══ library/nombres/datos ═══
   Versión de pruebas (pedido el 16-12-2026): los nombres de los lotes de las animaciones en la librería. Solo datos, sin
   importar nada: los leen también tools/animaciones.py (los ejercicios que añade la versión de pruebas) y
   tools/pruebas_figuras.js (los encuadres de la figura del ejercicio nuevo). Los usa library/nombres (README.md).
   - LOT_NAMES: los ejercicios que, en español, se enseñan con el nombre de su lote (el de su animación), y ese nombre. Su nombre
     de siempre no cambia: es lo que lo identifica en lo guardado (su historial, sus récords, las rutinas y los programas que
     lo llevan) y el que sigue enseñando la app publicada. En inglés, el suyo de i18n/en-library, cambiado con un parche donde
     el del lote dice más (pruebas/parches/08-nombres.json).
   - LOT_EXERCISES: el ejercicio nuevo del lote 08 (L08-02), el cruce de poleas con las poleas a la altura de los hombros, que
     la librería no tenía. Se enseña como «Cruce de poleas»; el de siempre con ese nombre es el de las poleas altas (L08-04) y
     se enseña como «Cruce de poleas alto». Como los de programs/ondulante/ejercicios: nombre, categoría, grupo y tipo (como en
     data/library), músculos principales y secundarios (los códigos de MUSCLES), material, su puesto en la lista (k: junto a
     los otros cruces), su figura (como en data/figposes), otros nombres con los que se encuentra al buscarlo (data/aliases) y
     su consejo y cómo se hace (como en data/exinfo). En inglés, en i18n/en-nombres.
   - LOT_HOWTO: los ejercicios de siempre cuya animación enseña otra variante que la que cuenta la librería, con su consejo y
     cómo se hace (el texto, el de la entrega del propietario). El remo con mancuerna (L02-04, corregida el 23-12-2026): de pie,
     con la mano en el respaldo del banco a 45°, y no con la rodilla en un banco plano, que es lo que sigue diciendo (y
     enseñando) la app publicada.
   Define: LOT_NAMES, LOT_EXERCISES, LOT_HOWTO
*/
/** nombre de siempre → el nombre de su lote, con el que se enseña en español */
export const LOT_NAMES = {
  'Flexiones con manos elevadas': 'Flexiones inclinadas',
  'Flexiones con pies elevados': 'Flexiones declinadas',
  'Press banca': 'Press banca con barra',
  'Press inclinado barra': 'Press inclinado con barra',
  'Press banca mancuernas': 'Press banca con mancuernas',
  'Press inclinado mancuernas': 'Press inclinado con mancuernas',
  'Aperturas mancuernas': 'Aperturas con mancuernas',
  'Remo mancuerna': 'Remo con mancuerna',
  'Fondos': 'Fondos en paralelas inclinado adelante',
  'Cruce de poleas': 'Cruce de poleas alto',
  'Cruce de poleas medio': 'Cruce de poleas'
};
export const LOT_EXERCISES = [
  {
    n: 'Cruce de poleas medio', c: 'Culturismo', g: 'Pecho', t: 'Aperturas y cruces', p: 'pe', s: 'dA,bi', q: 'Polea', k: 31.5,
    fig: 'cross mid cable',
    alias: 'Cruce de poleas a media altura Cruce de poleas a la altura de los hombros',
    es: ['Sube las poleas a la altura de los hombros y junta las manos delante del esternón: aprieta un segundo antes de volver.',
      'Con las poleas a la altura de los hombros, coge un agarre en cada mano y da un paso al frente con una pierna adelantada. Desde los brazos abiertos en cruz, con los codos algo flexionados, ciérralos en arco hasta que las manos se toquen delante del pecho, a su misma altura, y ábrelos despacio hasta notar el estiramiento.']
  }
];
/** nombre de siempre → [consejo, cómo se hace] de la variante que enseña su animación */
export const LOT_HOWTO = {
  'Remo mancuerna': ['Apoya la mano libre en lo alto del respaldo y tira del codo hacia la cadera, como si arrancaras un cortacésped.',
    'Coloca ambos pies en el suelo, flexiona ligeramente las rodillas e inclina el tronco desde la cadera. Apoya la mano libre en el extremo superior del respaldo del banco ajustado a 45°. Deja colgar la mancuerna debajo del hombro con agarre neutro y la muñeca recta. Lleva el codo hacia la cadera para subir la mancuerna hacia las costillas bajas, sin girar el tronco. Baja con control.']
};
