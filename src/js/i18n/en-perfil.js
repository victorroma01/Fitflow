/* ═══ i18n/en-perfil ═══
   Inglés (de Estados Unidos): Perfil y Datos biométricos de la versión de pruebas (profile/perfil). Cada clave es la frase en
   español tal como la busca la app (core/i18n: el texto fijo de una plantilla html, con {0}, {1}… donde van sus valores; un
   say`…`; o un texto suelto) y su valor, la frase en inglés. tools/i18n.js saca las claves del código y comprueba que no falta
   ni sobra ninguna.
*/
import { addEnglish } from '../core/i18n.js';
addEnglish({
  "Aún sin entrenos": "No workouts yet",
  "1 entreno, en {0}": "1 workout, in {0}",
  "{0} entrenos desde {1}": "{0} workouts since {1}",
  "Completa tus datos biométricos": "Complete your body data",
  "Datos biométricos y medidas": "Body data and measurements",
  "Tras tu primer mes de uso": "After your first month of use",
  "Desde el {0}": "From {0}",
  "Se guarda en tu cuenta y solo la ves tú.": "It's saved to your account and only you can see it.",
  "Con ellos se calculan tu gasto diario y tus objetivos de nutrición.": "They're used to calculate your daily expenditure and your nutrition goals.",
  "Rellena edad, altura y peso para calcular tu gasto diario.": "Fill in your age, height, and weight to calculate your daily expenditure.",
  "Gasto diario estimado": "Estimated daily expenditure",
  "Metabolismo basal": "Basal metabolic rate",
  "Con la fórmula Mifflin-St Jeor y tu actividad diaria.": "Using the Mifflin-St Jeor formula and your daily activity.",
  "La última, el {0}": "Latest: {0}",
  "Ajustes, {0}": "Settings, {0}",
  "Soporte": "Support",
  "errores": "errors",
  "Cuéntanos qué ha fallado, qué mejorarías o qué necesitas sobre tus datos. Te contestamos aquí: verás el estado y la respuesta en Ajustes → Fallos y sugerencias.": "Tell us what went wrong, what you'd improve, or what you need regarding your data. We'll answer here: you'll see the status and the reply in Settings → Bugs and suggestions.",
  "Enviado. Te contestaremos en Ajustes → Fallos y sugerencias": "Sent. We'll answer in Settings → Bugs and suggestions",
  "Tus datos se han borrado, pero el servidor no deja eliminar la cuenta desde la app. Pídelo en Ajustes → Fallos y sugerencias, con el tipo «Privacidad y datos».": "Your data has been deleted, but the server doesn't allow deleting the account from the app. Request it in Settings → Bugs and suggestions, with the type “Privacy and data”.",
  "Esa cuenta ya no es la de este móvil. Cierra la sesión en Perfil y vuelve a entrar.": "That account is no longer the one on this phone. Sign out in Profile and sign in again."
});
