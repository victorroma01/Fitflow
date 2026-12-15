/* ═══ programs/ondulante/ejercicios ═══
   Versión de pruebas (pedido el 15-12-2026): los tres ejercicios de la rutina del Híbrido ondulante que la librería no tenía,
   y que hasta ahora se cambiaban por otros parecidos (el high pull de arrancada por el clean pull, el femoral en GHD por el
   curl nórdico y las sentadillas sin peso por la sentadilla con barra). Solo datos, sin importar nada: los lee también
   tools/pruebas_figuras.js, que calcula los encuadres de sus figuras. Los añade a la librería programs/ondulante/libreria.js.
   De cada uno: nombre, categoría, grupo y tipo (como en data/library), músculos principales y secundarios (los códigos de
   MUSCLES), material, su puesto en la lista (k: junto al ejercicio del que es variante), su figura (familia y variantes del
   motor 3D, como en data/figposes), otros nombres con los que se encuentra al buscarlo (data/aliases) y su consejo y cómo se
   hace (como en data/exinfo). Su nombre, su consejo y cómo se hace en inglés, en i18n/en-hibrido-ondulante.
   Define: NEW_EXERCISES
*/
export const NEW_EXERCISES = [
  {
    n: 'Snatch high pull', c: 'CrossFit', g: 'Full', t: 'Halterofilia', p: 'gl,is,ts', s: 'dL,dP,er,cu,ge,an', q: 'Barra', k: 380.5,
    fig: 'oly snatch pull high bar',
    alias: 'High pull de arrancada High pull Tirón alto de arrancada',
    es: ['Tira con las piernas y la cadera, no con los brazos: los codos suben altos y por fuera solo después de la extensión.',
      'Coge la barra con el agarre ancho de la arrancada y súbela del suelo con la espalda recta. Al pasar los muslos, extiende de forma explosiva cadera, rodillas y tobillos y, con la barra pegada al cuerpo, tira de los codos hacia arriba y hacia fuera hasta llevarla a la altura del pecho. Bájala con control a los muslos y al suelo.']
  },
  {
    n: 'Glute-ham raise', c: 'Culturismo', g: 'Isquios y glúteos', t: 'Curl femoral', p: 'is', s: 'gl,ge,er', q: 'Peso corporal', k: 326.5,
    fig: 'legCurl nordic ghd',
    alias: 'GHR Femoral en GHD Curl femoral en GHD',
    es: ['Mantén la cadera estirada y el cuerpo recto de las rodillas a la cabeza: si la doblas, el trabajo pasa al glúteo y a la espalda.',
      'En el GHD, con las rodillas justo detrás del acolchado y los tobillos sujetos entre los rodillos, baja el tronco despacio hasta quedar paralelo al suelo. Desde ahí, empuja los pies contra la plataforma y dobla las rodillas con los isquios hasta volver a quedar erguido, con los brazos cruzados sobre el pecho.']
  },
  {
    n: 'Sentadilla sin peso', c: 'Culturismo', g: 'Cuádriceps', t: 'Sentadilla', p: 'cu,gl', s: 'is,ad,co', q: 'Peso corporal', k: 274.5,
    fig: 'squat air',
    alias: 'Air squat Sentadilla al aire Sentadilla con peso corporal',
    es: ['Baja con el peso en todo el pie y las rodillas en la línea de las puntas; en un WOD, mantén el ritmo sin perder profundidad.',
      'De pie, con los pies a la anchura de los hombros, las puntas algo abiertas y los brazos estirados al frente, lleva la cadera atrás y abajo hasta que quede por debajo de las rodillas, con el pecho alto. Sube estirando del todo la cadera y las rodillas.']
  }
];
