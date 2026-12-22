/* ═══ pruebas/programas ═══
   Solo en la versión de pruebas (https://victorroma01.github.io/Fitflow/pruebas/, que compila «python3 build.py --pruebas»;
   la app publicada no lo lleva): los programas predefinidos, fijos (solo se cambia un ejercicio por otro, el orden de los
   ejercicios de un día y el de los días de la semana en curso), y el aviso antes de que un día de un programa propio se quede
   sin ejercicios, pedidos por el propietario el 14-12-2026 para revisarlos aquí antes de publicarlos; y mover días y
   ejercicios manteniéndolos pulsados y arrastrándolos, en lugar de con flechas, pedido el 16-12-2026. Su código está en
   src/js/programs/fijos y src/js/programs/arrastrar (sus README.md); lo que cambia en módulos de la app publicada va en
   parches/01-fijos.json y parches/05-arrastrar.json, que build.py aplica a la copia de la versión de pruebas.
   build.py lo compila dentro del código de la app, en js/pruebas/: por eso el import va a ../programs/….
*/
import '../programs/fijos/index.js';
import '../programs/arrastrar/index.js';
