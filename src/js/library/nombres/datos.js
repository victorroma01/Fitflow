/* ═══ library/nombres/datos ═══
   Versión de pruebas (pedido el 16-12-2026, el 30-12-2026 y el 31-12-2026): lo que la librería cuenta de otra forma por las animaciones
   de los lotes: los nombres con los que se ven, los ejercicios que no tenía y los textos de los que se hacen de otra manera. Solo datos,
   sin importar nada: los leen también tools/animaciones.py (los ejercicios que añade la versión de pruebas) y
   tools/pruebas_figuras.js (los encuadres de la figura del ejercicio nuevo). Los usa library/nombres (README.md).
   - LOT_NAMES: los ejercicios que, en español, se enseñan con el nombre de su lote (el de su animación), y ese nombre. Su nombre
     de siempre no cambia: es lo que lo identifica en lo guardado (su historial, sus récords, las rutinas y los programas que
     lo llevan) y el que sigue enseñando la app publicada. En inglés, el suyo de i18n/en-library, cambiado con un parche donde
     el del lote dice más (pruebas/parches/08-nombres.json).
     · Los cinco últimos no llevan el de su lote, sino el que pidió el propietario el 31-12-2026: «pull over», separado, y el jalón con
       brazos rectos con cuerda, como uno más de ellos.
   - LOT_ALIASES: otros nombres con los que se encuentran al buscarlos, además de los de data/aliases: los cinco «pull over» salen
     escritos junto o separado, y también como más se dicen («pull over con mancuerna»).
   - LOT_EXERCISES: los ejercicios de los lotes que la librería no tenía. Como los de programs/ondulante/ejercicios: nombre,
     categoría, grupo y tipo (como en data/library), músculos principales y secundarios (los códigos de MUSCLES), material, su
     puesto en la lista (k: junto al que más se le parece), su figura (como en data/figposes), otros nombres con los que se
     encuentra al buscarlo (data/aliases) y su consejo y cómo se hace (como en data/exinfo). En inglés, en i18n/en-nombres.
     · El cruce de poleas con las poleas a la altura de los hombros (L08-02). Se enseña como «Cruce de poleas»; el de siempre con
       ese nombre es el de las poleas altas (L08-04) y se enseña como «Cruce de poleas alto».
     · Los pájaros en polea cruzada (L18-01) y los pájaros con banda (L18-06), pedidos el 30-12-2026. La librería los tuvo y los
       quitó por ser el mismo que otro (data/aliases, EX_RETIRED); su animación enseña que no lo son, y vuelven con su nombre.
   - LOT_HOWTO: los ejercicios de siempre cuya animación enseña otra variante que la que cuenta la librería, con su consejo y
     cómo se hace tal como se ven. El remo con mancuerna (L02-04, corregida el 23-12-2026), con el texto de la entrega del
     propietario; los otros diez, de los lotes 12 a 20 (30-12-2026). La app publicada sigue contando (y enseñando) la suya.
   Define: LOT_NAMES, LOT_ALIASES, LOT_EXERCISES, LOT_HOWTO
*/
/** nombre de siempre → el nombre con el que se enseña en español: el de su lote o, los cinco últimos, el que pidió el propietario */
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
  'Cruce de poleas medio': 'Cruce de poleas',
  'Jalón con brazos rectos con cuerda': 'Pull over con cuerda',
  'Pullover en polea': 'Pull over en polea',
  'Pullover máquina': 'Pull over máquina',
  'Pullover mancuerna': 'Pull over mancuerna',
  'Pullover con barra Z': 'Pull over con barra Z'
};
/** nombre de siempre → otro nombre con el que también se encuentra al buscarlo */
export const LOT_ALIASES = {
  'Jalón con brazos rectos con cuerda': 'Pullover con cuerda',
  'Pullover en polea': 'Pull over en polea alta',
  'Pullover máquina': 'Pull over en máquina Pullover en máquina',
  'Pullover mancuerna': 'Pull over con mancuerna'
};
export const LOT_EXERCISES = [
  {
    n: 'Cruce de poleas medio', c: 'Culturismo', g: 'Pecho', t: 'Aperturas y cruces', p: 'pe', s: 'dA,bi', q: 'Polea', k: 31.5,
    fig: 'cross mid cable',
    alias: 'Cruce de poleas a media altura Cruce de poleas a la altura de los hombros',
    es: ['Sube las poleas a la altura de los hombros y junta las manos delante del esternón: aprieta un segundo antes de volver.',
      'Con las poleas a la altura de los hombros, coge un agarre en cada mano y da un paso al frente con una pierna adelantada. Desde los brazos abiertos en cruz, con los codos algo flexionados, ciérralos en arco hasta que las manos se toquen delante del pecho, a su misma altura, y ábrelos despacio hasta notar el estiramiento.']
  },
  {
    n: 'Pájaros en polea cruzada', c: 'Culturismo', g: 'Hombros', t: 'Deltoides posterior', p: 'dP', s: 'tm,ro', q: 'Polea', k: 144.5,
    fig: 'rearFly cross cable',
    alias: 'Pájaros en poleas cruzadas Pájaros en polea baja',
    es: ['Junta las manos abajo en cada repetición: el deltoides posterior empieza estirado y el cable ya tira de él.',
      'Ponte entre dos poleas bajas y coge el cable de cada lado con la mano contraria. Inclina el tronco desde la cadera, con la espalda recta y las rodillas algo flexionadas, y junta las manos debajo del pecho. Abre los brazos casi estirados hacia los lados hasta la altura de los hombros y vuelve despacio.']
  },
  {
    n: 'Pájaros con banda', c: 'Culturismo', g: 'Hombros', t: 'Deltoides posterior', p: 'dP', s: 'tm,ro', q: 'Banda', k: 146.5,
    fig: 'rearFly band',
    alias: 'Pájaros con goma Pájaros con banda elástica',
    es: ['La banda tira más cuanto más abres los brazos: sube solo hasta la altura de los hombros y sin tirones.',
      'Pisa la banda con los dos pies y coge un extremo con cada mano. Con la espalda recta y las rodillas algo flexionadas, inclina el tronco hacia delante y deja los brazos colgando. Ábrelos en cruz, con los codos casi estirados, hasta que las manos lleguen a la altura de los hombros, junta las escápulas un segundo y baja despacio.']
  }
];
/** nombre de siempre → [consejo, cómo se hace] de la variante que enseña su animación */
export const LOT_HOWTO = {
  'Remo mancuerna': ['Apoya la mano libre en lo alto del respaldo y tira del codo hacia la cadera, como si arrancaras un cortacésped.',
    'Coloca ambos pies en el suelo, flexiona ligeramente las rodillas e inclina el tronco desde la cadera. Apoya la mano libre en el extremo superior del respaldo del banco ajustado a 45°. Deja colgar la mancuerna debajo del hombro con agarre neutro y la muñeca recta. Lleva el codo hacia la cadera para subir la mancuerna hacia las costillas bajas, sin girar el tronco. Baja con control.'],
  'Remo en polea alta': ['Lleva los codos abajo y atrás, cerca del cuerpo, sin echar el tronco hacia atrás para ayudarte.',
    'Siéntate frente a la polea alta, con los pies en la plataforma, y coge el agarre estrecho con las palmas enfrentadas y los brazos estirados. Tira de él en diagonal hasta el pecho con los codos cerca de los costados, junta las escápulas un segundo y vuelve despacio hasta estirar los brazos.'],
  'Press hombro en polea': ['Ponte cerca de la polea, para que el cable tire casi en vertical, y no inclines el tronco hacia el otro lado al empujar.',
    'Coloca la polea abajo y ponte de pie a su lado, con el agarre en la mano más cercana, a la altura del hombro, y el codo debajo de la mano. Empuja hacia arriba hasta casi estirar el brazo junto a la cabeza y baja despacio notando la tensión del cable. Haz todas las repeticiones de un lado y cambia.'],
  'Elevaciones laterales en polea': ['Cada mano coge el cable del otro lado: así la polea ya da tensión abajo, donde la mancuerna no la da.',
    'Ponte de pie entre dos poleas bajas y coge el cable de la derecha con la mano izquierda y el de la izquierda con la derecha, con las manos delante de los muslos. Con los codos un poco flexionados, eleva los dos brazos hacia los lados hasta la altura de los hombros y baja despacio, sin que las placas se apoyen.'],
  'Elevaciones laterales inclinado': ['Con el cuerpo inclinado, el brazo sube más respecto al tronco y el hombro trabaja hasta arriba: usa menos peso que erguido.',
    'Agárrate a un poste con una mano a la altura del hombro, junta los pies cerca de su base y deja caer el cuerpo recto hacia el otro lado hasta estirar ese brazo. Con la mancuerna colgando de la otra mano, eleva el brazo hacia fuera hasta la horizontal y baja con control. Cambia de lado al terminar.'],
  'Elevaciones laterales a una mano en polea': ['Con la mano libre en la cintura notas enseguida si balanceas el tronco: si pasa, baja el peso.',
    'Coloca la polea abajo y ponte de pie de lado a ella, con el agarre en la mano más alejada y el cable por delante de los muslos. Eleva el brazo hacia fuera, con el codo algo flexionado, hasta la altura del hombro, y bájalo despacio hasta dejarlo junto al cuerpo. Termina un lado antes de cambiar.'],
  'Elevaciones laterales tumbado de lado': ['Lo que más cuesta es el principio: arranca despacio y para cuando el brazo quede vertical, porque más allá ya no hay carga.',
    'Inclina el banco unos 30°, túmbate de lado y sujétate a él con la mano de abajo. Con la mancuerna en la mano de arriba, justo por encima del muslo, eleva el brazo hacia el techo con el codo algo flexionado hasta la vertical y baja despacio sin llegar a apoyarla. Cambia de lado al terminar.'],
  'Elevaciones frontales en polea': ['El cable tira desde abajo en todo el recorrido: sube sin impulso y para a la altura del hombro.',
    'Coloca la polea abajo y ponte de pie con ella a un lado. Coge el agarre con la mano más cercana, junto al muslo, y apoya la otra en la cintura. Eleva el brazo al frente, casi estirado, hasta la altura del hombro y bájalo despacio sin que las placas se apoyen. Cambia de brazo al terminar.'],
  'Pájaros en polea': ['Abre el brazo sin girar el tronco ni encoger el hombro: el movimiento sale del deltoides posterior.',
    'Coloca la polea a la altura del hombro y ponte de lado a ella. Coge el agarre con la mano más alejada, con el brazo cruzado por delante del pecho, y apoya la otra en la cintura. Con el codo casi estirado, abre el brazo en horizontal hasta que quede en línea con los hombros y vuelve despacio. Cambia de lado al terminar.'],
  'Sentadilla frontal': ['Los codos, altos y al frente todo el tiempo: si caen, la barra rueda hacia delante y la espalda se redondea.',
    'Apoya la barra en la parte delantera de los hombros, cerca del cuello, y cruza los brazos por encima para sujetarla; si tienes movilidad, también puedes ponerle los dedos debajo. Baja con el tronco muy erguido hasta que los muslos queden paralelos al suelo o algo más abajo y sube empujando con los cuádriceps sin dejar que el pecho caiga.'],
  'Sentadilla con bandas': ['La banda tira más cuanto más subes: termina cada repetición con fuerza y sin bajar las manos.',
    'Pisa la banda con los pies a la anchura de los hombros y sujeta un extremo con cada mano a la altura de los hombros, con los codos flexionados. Baja con el pecho alto hasta que los muslos queden paralelos al suelo y sube empujándolo contra la resistencia, que aumenta al estirarte.']
};
