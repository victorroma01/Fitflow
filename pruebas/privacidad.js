/* ═══ pruebas/privacidad ═══
   Solo en la versión de pruebas (https://victorroma01.github.io/Fitflow/pruebas/, que compila «python3 build.py --pruebas»;
   la app publicada no lo lleva): la protección de datos al día, pedida por el propietario el 16-12-2026: la Política de
   privacidad 1.0.2 (con la Librería de alimentos en Supabase) y el consentimiento informado para los datos de salud 1.0.1, más
   detallado, que se vuelve a pedir. Su código está en src/js/account/privacidad (README.md); lo que cambia en módulos de la app
   publicada va en parches/07-privacidad.json.
   build.py lo compila dentro del código de la app, en js/pruebas/: por eso el import va a ../account/….
*/
import '../account/privacidad/index.js';
