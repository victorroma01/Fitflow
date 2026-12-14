/* ═══ data/legal ═══
   Los textos legales de StrataFit, en español: el Aviso legal y condiciones de uso (terms) y la Política de privacidad
   (privacy), con las tarjetas de su resumen (cards), y el consentimiento informado para los datos de salud (consent), que es el
   texto entero de la segunda casilla de crear la cuenta. Es la única fuente de estos textos (en inglés, i18n/en-legal): va en un
   archivo aparte que se descarga al abrirlos (core/lazy) y se lo pasa a profile/legal, que los pinta. Su versión y su fecha
   de vigencia están en cloud/consent (LEGAL), que es también lo que se anota al aceptarlos.
   Cada texto va escrito como un Markdown mínimo, que lee profile/legal: «# » el título, «> » el lema, «## » cada apartado,
   «- » una lista, una línea en blanco entre párrafos, **negrita** y [enlaces](https://…). Los enlaces a otras pantallas de la
   app: (#privacy) la Política de privacidad, (#terms) el Aviso legal, (#consent) el consentimiento y (#contact) el contacto
   (Fallos y sugerencias).
   Las tarjetas, una por línea: «Título|Texto».
   Versión 1.1 (con Nutrición V5 y la Librería de Supabase), sin publicar: lo escrito entre dobles corchetes ([[NOMBRE_LEGAL_COMPLETO]],
   [[CONTACTO_PUBLICO]] y [[DATOS_IDENTIFICATIVOS_APLICABLES]]) son datos que tiene que dar el titular;
   tests/legal.test.mjs y tests/login.py fallan mientras quede alguno, para que no se publique así. La copia de la base (apartado 9
   del aviso) es el repositorio público de StrataFit Food Library, el enlace estable, y su versión publicada, la V1.0 (07-12-2026).
*/
import { setLegal } from '../profile/legal.js';
setLegal({
  terms: `
# Aviso legal y condiciones de uso

## 1. Identificación del titular

StrataFit es una aplicación de entrenamiento, nutrición y seguimiento de la actividad física desarrollada y gestionada por V. M. Rodriguez Mazuelas.

- Titular: [[NOMBRE_LEGAL_COMPLETO]].
- Identificación fiscal y domicilio profesional, cuando sean exigibles: [[DATOS_IDENTIFICATIVOS_APLICABLES]].
- Contacto directo: [[CONTACTO_PUBLICO]].
- Contacto en la aplicación: [Perfil → Fallos y sugerencias](#contact); para lo relativo a datos personales, con el tipo «Privacidad y datos».
- Canal oficial web: https://victorroma01.github.io/Fitflow/.

Puedes utilizar estos canales para consultas, incidencias, reclamaciones y notificaciones de infracciones de derechos. El contacto directo funciona también si no puedes acceder a tu cuenta.

## 2. Objeto y finalidad

StrataFit permite organizar entrenamientos, consultar ejercicios, registrar alimentos, seguir medidas y evolución física y planificar hábitos de actividad y bienestar. Su finalidad es informativa, organizativa y de seguimiento personal; no presta servicios de diagnóstico, tratamiento ni asesoramiento sanitario individualizado ni sustituye la atención profesional.

## 3. Acceso y condiciones de uso

Debes utilizar StrataFit conforme a estas condiciones y a la legislación aplicable. Puedes consultarlas antes de aceptarlas. Para crear una cuenta es necesario tener 18 años o más y aceptar expresamente estas condiciones, con capacidad para aceptarlas. Conservamos la versión aceptada y su fecha y hora.

Durante la fase de pruebas, el servicio es gratuito, para uso personal y no comercial, a través de los canales oficiales. El mero uso no genera obligación de pago. Esta limitación de uso de la aplicación no restringe los derechos sobre la base abierta descritos en el apartado 9. Puedes dejar de utilizar el servicio en cualquier momento, sin perjuicio de tus derechos.

## 4. Fase de pruebas y disponibilidad

El servicio está en desarrollo. Algunas funciones pueden ser experimentales, incompletas o cambiar. Pueden producirse errores, interrupciones, incompatibilidades, problemas de sincronización o pérdidas de datos. No garantizamos disponibilidad ininterrumpida ni ausencia absoluta de errores. Adoptaremos las medidas razonables y legalmente exigibles para mantener la seguridad, corregir incidencias y reducir riesgos.

Te recomendamos exportar copias independientes de tus registros importantes. Podemos realizar mantenimiento y cambios por motivos técnicos, legales, de seguridad o de mejora; comunicaremos los cambios relevantes o el fin de las pruebas con antelación razonable cuando proceda y sea posible. La fase de pruebas no elimina obligaciones legales ni derechos irrenunciables.

## 5. Cuenta y seguridad

Mantén tus credenciales confidenciales y utiliza una contraseña robusta y distinta de las de otros servicios. Si tu cuenta tiene correo, debe ser tuyo y debes tener acceso a él; mantenlo al día en Ajustes → Cuenta: con él entras y recuperas la contraseña. Comunica los accesos sospechosos lo antes posible. Podemos adoptar medidas proporcionadas ante incidentes. Puedes eliminar tu cuenta desde Ajustes → Cuenta → Eliminar cuenta o desde Privacidad. Las cuentas con dos años sin actividad se eliminan automáticamente, como se explica en la [Política de privacidad](#privacy).

## 6. Uso permitido y conductas prohibidas

Utiliza StrataFit de forma lícita y respeta los derechos de terceros. Está prohibido acceder sin autorización a cuentas o datos privados, eludir controles de seguridad, introducir código dañino, suplantar identidades, cometer fraudes o interferir deliberadamente con el servicio. No se permiten las extracciones automatizadas abusivas que comprometan su disponibilidad ni la explotación de elementos protegidos sin autorización, salvo los usos permitidos por la ley o por una licencia.

La API de alimentos requiere autenticación y aplica límites técnicos de consultas, por cuenta, por conexión y en total, para proteger la disponibilidad. Estos límites no restringen la reutilización lícita de la base derivada, que se ofrece por separado conforme a la ODbL. La aplicación puede pedirte que esperes antes de repetir una consulta o limitar temporalmente el acceso ante abusos.

## 7. Propiedad intelectual e industrial

© 2026 V. M. Rodriguez Mazuelas. Todos los derechos reservados sobre los elementos propios de StrataFit. El código, la identidad visual, el diseño, los textos, las ilustraciones, las animaciones y demás contenidos originales están protegidos en la medida en que les sea aplicable la normativa. Los derechos corresponden al titular o a sus respectivos autores y licenciantes.

Se concede una autorización limitada, no exclusiva y no transferible de uso personal y no comercial de la aplicación en pruebas, sin cesión de titularidad. No se autoriza reproducir, transformar, modificar, distribuir, comunicar públicamente, revender o explotar sus elementos protegidos sin autorización, licencia o excepción legal. Un repositorio público no implica por sí mismo una cesión general de derechos; prevalecen las licencias específicas de sus componentes.

Las marcas, bibliotecas, imágenes, tipografías y datos de terceros se rigen por sus propias licencias. No reivindicamos exclusividad sobre materiales de terceros, sobre los datos del usuario ni sobre la Librería abierta del apartado 9.

## 8. Entrenamiento, salud y nutrición

Las rutinas, ejercicios, ilustraciones, animaciones, objetivos, cálculos y recomendaciones son orientativos, pueden contener simplificaciones o errores y no tienen por qué adaptarse a tus circunstancias. Consulta a un profesional cualificado antes de iniciar o modificar un programa, especialmente si tienes lesiones, enfermedades, embarazo, alergias, intolerancias o tratamientos médicos.

Adapta la técnica, la intensidad, la alimentación y los descansos a tu salud y a tu experiencia. Ante dolor anormal, mareo, dificultad respiratoria intensa u otros síntomas preocupantes, interrumpe la actividad y pide ayuda; en una emergencia, llama a los servicios de emergencia. Las estimaciones no son mediciones clínicas ni garantizan resultados físicos. Las referencias visuales no sustituyen la supervisión técnica cuando sea necesaria. No uses StrataFit como única fuente para decisiones que puedan afectar a tu salud.

## 9. Librería de alimentos y Open Food Facts

La Librería contiene una base derivada de [Open Food Facts](https://world.openfoodfacts.org/), elaborada a partir de la revisión publicada el 10 de octubre de 2025 ([revisión de origen](https://huggingface.co/datasets/openfoodfacts/product-database/tree/7f75c003d7ba579cad106e0340fd03a4fe280f3c)). StrataFit ha seleccionado fichas, normalizado campos e identificadores, agrupado códigos alternativos, aplicado controles de calidad y añadido una clasificación orientativa en 16 categorías. La fecha de la revisión no equivale a la de actualización de cada producto.

La base derivada está disponible bajo la [Open Database License 1.0 (ODbL)](https://opendatacommons.org/licenses/odbl/1-0/). Los contenidos individuales de origen están sujetos a la [Database Contents License 1.0 (DbCL)](https://opendatacommons.org/licenses/dbcl/1-0/) y a los derechos de terceros que puedan concurrir. Las imágenes de Open Food Facts, si se utilizan, se rigen por separado por la licencia CC BY-SA aplicable y por otros derechos pertinentes. StrataFit no está afiliada a Open Food Facts ni cuenta con su respaldo.

Puedes descargar gratuitamente, sin iniciar sesión, una copia de la base derivada en formato reutilizable, con su documentación y sus licencias, en su repositorio público: [StrataFit Food Library](https://github.com/victorroma01/stratafit-food-library). En la fecha de estos textos, la versión publicada es la [V1.0](https://github.com/victorroma01/stratafit-food-library/releases/tag/v1.0), del 7 de diciembre de 2026. Los usos, incluida la reutilización comercial, se rigen por la licencia correspondiente; los límites de la API no modifican esas libertades. Este permiso no se extiende al código, a la marca ni a otros elementos propios de StrataFit, ni a los datos privados de los usuarios.

La información colaborativa puede ser incompleta, antigua o incorrecta. Las categorías y las agrupaciones de códigos son orientativas. Una ficha sin alertas no equivale a una certificación. El Nutri-Score, cuando está disponible, es un indicador general: no sustituye la lectura de la etiqueta, no acredita la ausencia de alérgenos ni constituye un consejo individual. Un campo ausente no equivale a cero. La referencia por 100 g o por 100 ml puede no estar verificada: compruébala en el envase. No conviertas masa en volumen sin información fiable de densidad. Las fichas bloqueadas no se ofrecen para el registro nutricional desde la Librería, y las marcadas para revisión requieren una comprobación adicional.

Verifica siempre el producto, los valores, los ingredientes y los alérgenos en el envase o con el fabricante, especialmente si tienes alergias o necesidades dietéticas. Si detectas un error, puedes comunicarlo por el canal de contacto. Si utilizas la búsqueda externa disponible, sus datos tienen las mismas limitaciones y pueden diferir de los de la Librería.

**Fuente:** Open Food Facts — ODbL 1.0. Datos adaptados por StrataFit. [Condiciones de reutilización](https://openfoodfacts.github.io/documentation/docs/Product-Opener/api/tutorials/license-be-on-the-legal-side/).

## 10. Contenidos del usuario

Conservas tus derechos sobre los registros, las fotos y los demás contenidos que aportes. Debes disponer de los permisos necesarios para los materiales de terceros y no aportar contenido ilícito. El uso de estos datos para prestarte el servicio no implica una cesión general de derechos ni su incorporación a la Librería pública. Los datos personales se rigen por la [Política de privacidad](#privacy).

## 11. Servicios y enlaces de terceros

Utilizamos proveedores externos para el alojamiento, la autenticación, la seguridad, la sincronización y la consulta de alimentos. Sus servicios pueden tener condiciones y limitaciones propias. No controlamos necesariamente sus contenidos externos ni garantizamos su disponibilidad o exactitud; ello no excluye nuestras obligaciones por su selección e integración.

## 12. Responsabilidad

Utiliza la aplicación con prudencia y teniendo en cuenta sus limitaciones. En los términos legalmente permitidos, el titular no responde de los perjuicios atribuibles exclusivamente a un uso ilícito o manifiestamente inadecuado, a actuaciones de terceros fuera de su control razonable o a fuerza mayor cuando concurran los requisitos legales. Nada excluye la responsabilidad por dolo, por daños personales imputables cuando la limitación esté prohibida, por incumplimientos en materia de protección de datos ni en otros supuestos legalmente irrenunciables. Se mantienen los derechos y garantías de los consumidores y usuarios.

## 13. Privacidad

La [Política de privacidad](#privacy) describe las finalidades, los datos, los proveedores y los derechos. Aceptar estas condiciones no equivale a consentir el tratamiento de datos de salud ni otras operaciones que requieran consentimiento: se solicitan por separado, como el [consentimiento informado](#consent).

## 14. Suspensión o finalización

Podemos limitar o suspender el acceso por incumplimientos relevantes, incidentes de seguridad, obligaciones legales o protección de derechos ajenos. Las medidas serán proporcionadas y se comunicarán cuando proceda, salvo impedimentos legales o de seguridad. La suspensión no elimina tus derechos sobre los datos ni autoriza su supresión ilícita. El contacto directo sigue disponible para ejercerlos.

## 15. Actualizaciones y evolución comercial

Podemos actualizar estas condiciones por cambios técnicos, funcionales, organizativos o legales. Informaremos de los cambios relevantes, de su fecha y de su versión, y solicitaremos la aceptación cuando sea necesaria. Si en el futuro ofrecemos prestaciones de pago, informaremos del precio total, la duración, la renovación, la cancelación, el desistimiento y el reembolso cuando correspondan, y requeriremos una contratación expresa. Usar la fase gratuita no implica aceptar futuros cobros.

## 16. Legislación, reclamaciones y jurisdicción

Se aplica la legislación española, sin perjuicio de las normas imperativas de protección del lugar de residencia habitual que correspondan. Puedes acudir al contacto directo, a los organismos de consumo y a los tribunales competentes. No imponemos un fuero que prive a los consumidores de sus derechos legales.

© 2026 V. M. Rodriguez Mazuelas — StrataFit. Derechos sobre los elementos propios reservados, sin perjuicio de las licencias y los derechos de terceros.
`,
  privacy: `
# Política de privacidad de StrataFit
> Tu progreso. Tus datos. Tu privacidad.

Esta política explica qué datos tratamos, para qué, cómo los protegemos y qué derechos tienes. Complementa el [Aviso legal](#terms). Durante las pruebas, el servicio es gratuito y para uso personal; no se describen tratamientos de pagos o suscripciones que todavía no existen.

## 1. Responsable del tratamiento

StrataFit, gestionada por V. M. Rodriguez Mazuelas. Responsable: [[NOMBRE_LEGAL_COMPLETO]]. Contacto directo de privacidad: [[CONTACTO_PUBLICO]], disponible aunque no tengas acceso a tu cuenta. También puedes escribir desde [Perfil → Fallos y sugerencias](#contact), con el tipo «Privacidad y datos».

StrataFit no tiene designado un delegado de protección de datos. Se aplican el Reglamento (UE) 2016/679, General de Protección de Datos (RGPD), y la Ley Orgánica 3/2018 (LOPDGDD).

## 2. Información que tratamos

**Cuenta.** Correo electrónico, nombre de usuario, identificador de cuenta y credenciales gestionadas por Firebase Authentication. El correo es obligatorio al crear una cuenta y opcional en las creadas antes de pedirlo, que mantienen un identificador con formato de correo que no es un buzón real hasta que lo añaden. Sirve para entrar, confirmar los cambios de la cuenta y recuperar la contraseña; lo guarda Firebase Authentication, no la base de datos de tus registros. No exigimos nombre real, teléfono, documento de identidad, dirección, ubicación precisa ni datos bancarios. Elige un usuario que no te identifique directamente. La contraseña que eliges no se muestra en el panel de administración. Si la olvidas, puedes elegir otra con un enlace a tu correo. En una cuenta sin correo, si pides restablecerla, la contraseña temporal que genera el administrador puede estar visible para él durante 24 horas y debes cambiarla al entrar.

**Entrenamiento, nutrición y progreso.** Rutinas, ejercicios, series, repeticiones, cargas, esfuerzo, notas, sesiones, marcas, historial, alimentos, cantidades, comidas, calorías, nutrientes, agua, objetivos, peso, medidas, edad, altura, sexo, actividad y estadísticas derivadas, según los datos que aportes. Estos datos pueden revelar información de salud, por eso pedimos tu consentimiento explícito antes de tratarlos. No pedimos diagnósticos, medicación ni enfermedades.

**Confirmaciones nutricionales y elegidos de la Librería.** Cuando confirmas la referencia de una etiqueta (por 100 g o por 100 ml), se guardan en tu cuenta el código del producto, la referencia confirmada, la versión de los datos y su huella, y la fecha. También se guardan los últimos productos que has elegido en la Librería («Elegidos hace poco»: código, nombre, unidad y cantidad) y, si copias una comida sin poder comprobarla, lo pendiente de comprobar. Lo que añades con código de barras desde la búsqueda externa o desde «Mis alimentos» guarda ese código en tu diario y en tus habituales, para volver a comprobarlo en la Librería cuando lo copias o lo añades otra vez. Son datos privados: no se incorporan a la Librería.

**Perfil y preferencias.** Usuario, sexo, foto opcional, apariencia, unidades, sonido, recorrido de bienvenida y otros ajustes. **Aceptaciones y consentimiento:** versiones, fecha y hora de la aceptación y, cuando corresponda, de la retirada.

**Fallos y sugerencias.** Texto, usuario, versión de la app y, si autorizas adjuntarlos, información técnica del navegador y errores recientes. Evita escribir información sanitaria o privada innecesaria en los mensajes y diagnósticos.

**Datos técnicos y consultas.** Categoría del sistema operativo del último dispositivo (iPhone, Android u otro); datos de conexión como la IP, el navegador, los identificadores de sesión y las solicitudes. Las consultas de la Librería y sus contadores se explican en los apartados 8, 10 y 15. El correo es un dato identificativo, y la información vinculada a una cuenta también puede ser personal.

## 3. Finalidades

Gestionar cuentas y accesos; guardar, recuperar y sincronizar registros; personalizar la experiencia; calcular y mostrar el seguimiento deportivo y nutricional; consultar información de productos; recordar confirmaciones nutricionales; atender avisos y solicitudes; enviar los mensajes necesarios de la cuenta (confirmar el correo, cambiarlo y restablecer la contraseña), sin comunicaciones comerciales; proteger la infraestructura, prevenir abusos, mantener la disponibilidad, mejorar la compatibilidad técnica y cumplir obligaciones legales.

No vendemos ni alquilamos datos personales, no comercializamos tus diarios ni los utilizamos para publicidad. Las confirmaciones de unidades no se reutilizan para entrenar modelos ni para actualizar automáticamente la Librería.

## 4. Bases jurídicas

- Artículo 6.1.b del RGPD, ejecución del servicio que solicitas: cuenta, autenticación, consultas ordinarias, almacenamiento, sincronización y funciones necesarias.
- Artículo 6.1.a, consentimiento: la fotografía opcional y el tratamiento de información relativa a la salud para tu seguimiento personal; para estos datos se aplica además el consentimiento explícito del artículo 9.2.a, que se recoge en el [consentimiento informado](#consent). Las consultas que puedan revelar salud solo se tratan en ese marco y para prestar la función que pides.
- Artículo 6.1.f, interés legítimo: seguridad, prevención de abusos, mantenimiento y estadísticas técnicas básicas, con necesidad, minimización y ponderación de derechos. No es por sí solo una excepción del artículo 9 para tratar datos de salud.
- Artículo 6.1.c, obligaciones legales que resulten aplicables.

El usuario, las credenciales y, en las cuentas nuevas, el correo son necesarios para tener una cuenta. Las funciones de seguimiento de StrataFit tratan datos de salud: sin el consentimiento no pueden prestarse. Aun así, leer los textos legales, exportar o borrar tus datos, eliminar la cuenta y usar el contacto directo no dependen de ese consentimiento. Los datos opcionales pueden omitirse. Puedes retirar tu consentimiento en cualquier momento, sin que afecte a la licitud del tratamiento anterior.

## 5. Almacenamiento y sincronización

Combinamos el almacenamiento en el dispositivo y en la nube asociada a la cuenta. La sincronización facilita recuperar los registros y usarlos en dispositivos compatibles, pero no garantiza la recuperación en todos los casos, sobre todo durante las pruebas. Exporta copias y guárdalas de forma segura.

Firebase (Google) gestiona la autenticación, el almacenamiento y la sincronización; la base de datos principal de los registros privados está configurada en Madrid (España). Otros servicios de Firebase pueden operar fuera del Espacio Económico Europeo (EEE). Supabase aloja la Librería de alimentos en Irlanda (UE); el diario y las confirmaciones personales se quedan en el sistema privado de la cuenta. Consulta los apartados 12 y 13.

## 6. Acceso y confidencialidad

Los registros privados no se destinan a otros usuarios. Su acceso ordinario se protege con autenticación y reglas de acceso por cuenta. El panel de administración puede mostrar el usuario, el sexo, la fecha de alta, las preferencias de apariencia, unidades y sonido, el estado del recorrido, la categoría del sistema operativo, la constancia de la aceptación y del consentimiento y los avisos que envíes. El panel no muestra el correo, la contraseña que eliges, los entrenamientos, las comidas, el historial, las medidas, las confirmaciones nutricionales, la copia de seguridad ni la foto.

Pueden existir accesos técnicos privilegiados a la infraestructura y a los registros del servicio; se limitan a lo necesario para la seguridad, la resolución justificada de incidencias o las obligaciones legales, con confidencialidad y control. Los proveedores autorizados pueden intervenir conforme a sus funciones y garantías contractuales.

## 7. Fotografía de perfil

Es opcional y sirve para personalizar tu perfil. Solo se sube a la nube con tu autorización. No se muestra a otros usuarios ni en el panel de administración, y no se utiliza para publicidad, reconocimiento facial, identificación biométrica, difusión pública ni entrenamiento de inteligencia artificial. Puedes retirarla desde Perfil, sin perjuicio de la conservación residual aplicable.

## 8. Búsqueda de alimentos y escáner

La Librería es una copia adaptada de Open Food Facts alojada en Supabase. Al buscar un producto, navegar por categorías, abrir una ficha o escanear un código, se transmiten los parámetros necesarios (texto, categoría, idioma, identificador o código de barras y página), un token de identificación de Firebase y los datos de la conexión. El token contiene el identificador de la cuenta y otros atributos técnicos de autenticación, como el identificador con formato de correo y, si lo tiene, el rol. Sirve para autenticar la consulta y aplicar los límites de uso. Para estas consultas no se envían tu contraseña, el token de renovación, el diario, las medidas ni el historial de entrenamiento.

No guardamos un historial de búsquedas: lo que escribes en el buscador no se conserva en la app ni en la Librería. Los registros técnicos del proveedor pueden contener información de las solicitudes; la consulta asociada a una cuenta puede ser un dato personal y, en ocasiones, revelar información de salud. No la utilizamos para elaborar perfiles comerciales. No escribas diagnósticos, nombres de personas ni otros datos privados en el buscador.

Si utilizas la búsqueda externa en internet, el texto o el código y la información propia de la conexión se transmiten a Open Food Facts; no le enviamos tus credenciales, el token de Firebase, el diario ni las medidas. Antes de añadir desde ella, o desde «Mis alimentos», un producto con código de barras, ese código se comprueba en la Librería, con el token de tu sesión, para no anotar un producto bloqueado. Esa comprobación se repite al copiar o volver a añadir lo anotado con código. Sin una sesión válida no puede hacerse: esos productos no se añaden, y las copias se hacen y se comprueban al volver a entrar. Las imágenes de la cámara para escanear se procesan en el dispositivo y no se transmiten a Supabase ni a Open Food Facts. Puedes retirar el permiso de la cámara desde los ajustes del navegador o del dispositivo.

## 9. Seguridad

Usamos HTTPS, autenticación de Firebase, protección criptográfica de las credenciales, cifrado en reposo en los servicios compatibles, reglas por cuenta, controles de acceso a la API, separación entre la Librería y los registros privados y mecanismos de prevención de abusos. No existe la seguridad absoluta. Usa una contraseña robusta y única, cierra la sesión en dispositivos compartidos y comunica los accesos sospechosos. Gestionaremos los incidentes y, cuando legalmente proceda, las notificaciones a las autoridades y a los afectados.

## 10. Protección frente a accesos automatizados

Firebase App Check y Google reCAPTCHA Enterprise protegen los servicios compatibles y pueden tratar información del dispositivo, del navegador, de la conexión y de las solicitudes para evaluar riesgos. Google trata esa información por cuenta de StrataFit, como encargado del tratamiento.

La API de la Librería comprueba el token de Firebase y limita las consultas: por cuenta, con un contador asociado a una huella del identificador; por conexión, con una huella de la dirección IP calculada con una clave secreta que cambia cada día (la IP no se guarda), y en total, con un tope diario de todas las cuentas que se mide con cifras sin datos de nadie. Una cuenta que abuse puede quedar bloqueada en la Librería con esa misma huella del identificador. Nada de esto equivale a anonimización ni garantiza la ausencia de abusos.

## 11. Publicidad, cookies y almacenamiento local

No mostramos publicidad de terceros ni utilizamos herramientas de seguimiento publicitario o de analítica de comportamiento, como Google Analytics. Usamos el almacenamiento local del dispositivo, una memoria temporal de consultas, identificadores de sesión y los mecanismos necesarios para la autenticación, el funcionamiento, las preferencias y la seguridad. reCAPTCHA puede usar cookies técnicas y tratar información del navegador y de la conexión. Las estadísticas de sistemas operativos son técnicas, no comerciales. Si se incorporan tecnologías no necesarias que requieran consentimiento, lo pediremos antes de activarlas.

## 12. Proveedores y destinatarios

- [Firebase (Google)](https://firebase.google.com/support/privacy?hl=es): autenticación (también el envío de los correos de la cuenta), almacenamiento, sincronización, seguridad y servicios asociados.
- Google reCAPTCHA Enterprise: prevención de abusos, por cuenta de StrataFit, como encargado del tratamiento.
- [GitHub Pages](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement): alojamiento de la web y datos técnicos de acceso.
- [Supabase](https://supabase.com/legal/customer-resources/data-processing-addendum): alojamiento y API de la Librería, con el tratamiento de las consultas, del token y de los datos técnicos, como encargado en el ámbito del servicio contratado. Entidad contractual: Supabase Pte. Ltd. (Singapur).
- [Open Food Facts](https://world.openfoodfacts.org/): fuente de la Librería y destinatario de las consultas externas que pidas.

Limitamos las comunicaciones a las finalidades descritas. Los encargados actúan bajo las garantías contractuales aplicables; cuando un proveedor actúa como responsable independiente, rige su propia política. Podemos comunicar datos por obligación legal o por requerimiento válido de una autoridad competente.

## 13. Transferencias internacionales

Aunque las bases principales están en Madrid y en Irlanda, la autenticación, el soporte, la seguridad, los registros y los subencargados pueden operar fuera del EEE. Firebase Authentication utiliza infraestructura en Estados Unidos. Supabase publica su [lista de subencargados](https://supabase.com/legal/customer-resources/subprocessor-list), con infraestructuras que pueden estar fuera del EEE, como Estados Unidos y Singapur.

Las transferencias se realizan conforme al capítulo V del RGPD. Supabase: cláusulas contractuales tipo de la Comisión Europea (Decisión 2021/914, módulo 2, de responsable a encargado), incorporadas en su contrato de tratamiento. Google (Firebase): las cláusulas contractuales tipo de sus condiciones de tratamiento de datos y la certificación de Google LLC en el Marco de Privacidad de Datos UE-EE. UU. GitHub: cláusulas contractuales tipo de la Comisión Europea, según su declaración de privacidad. Puedes pedir información y copia de las garantías pertinentes por el contacto de privacidad.

## 14. Diagnóstico y copias de seguridad

Los archivos de diagnóstico y las copias exportables no se envían automáticamente al administrador: se comparten cuando tú lo decides. La copia privada en la nube se asocia a tu cuenta y tiene sus mismos controles de acceso. Revisa los archivos antes de compartirlos y guárdalos de forma segura. Las copias que exportes quedan bajo tu control, fuera del control directo de StrataFit.

## 15. Conservación

- Cuenta, registros y confirmaciones nutricionales sincronizadas: mientras sean necesarios para la cuenta y su finalidad. Si pasan dos años sin actividad, la cuenta y todos sus datos se eliminan automáticamente; se considera actividad abrir la app con conexión y con la sesión iniciada.
- Borrado, retirada del consentimiento y eliminación de la cuenta: la eliminación de los registros activos empieza al confirmarlo; los dispositivos desconectados aplican el cambio al volver a conectarse. Una limpieza mensual retira los restos de cuentas eliminadas; no garantiza un borrado instantáneo en todos los soportes.
- Avisos y constancia de la aceptación y del consentimiento: mientras exista la cuenta y, tras su supresión, solo cuando una obligación o una base válida exija conservar una evidencia limitada y con acceso restringido.
- Contraseñas temporales: visibles para el administrador durante 24 horas; después se eliminan en la limpieza.
- Memoria temporal de consultas: solo en la memoria de la app, sin guardarse en el dispositivo. Las búsquedas externas se recuerdan 10 minutos; las listas de la Librería, 30 minutos, y sus fichas, 24 horas. Se borra al cerrar la app, al cerrar la sesión o al cambiar de cuenta, y no guarda lo que escribes en el buscador fuera de esa memoria.
- Librería: los contadores de solicitudes por cuenta y por conexión son seudónimos (huellas, sin la IP) y se borran automáticamente; el plazo objetivo es de hasta 25 horas desde la última consulta si la tarea de limpieza funciona correctamente. Las cifras diarias de uso son totales, sin datos de nadie. La lista de cuentas bloqueadas guarda la huella del identificador, el motivo y las fechas mientras dura el bloqueo. Los registros ordinarios de la API y de la base de datos de Supabase se conservan actualmente un día según el plan contratado, sin perjuicio de otros registros y de la conservación justificada del proveedor; no se garantiza que todos los datos de infraestructura se borren en ese plazo.
- Firebase: su documentación prevé hasta 180 días para eliminar la información de autenticación de los sistemas activos y de las copias tras la solicitud de borrado, y unas semanas para las IP registradas.

Puede existir una conservación residual limitada y justificada por seguridad, copias, obligaciones legales o defensa de derechos, con acceso restringido. No se utiliza para reactivar registros borrados.

## 16. Control y eliminación

**Cerrar sesión.** Elimina la sesión y los datos privados del dispositivo actual; los registros sincronizados se quedan en la cuenta.

**Borrar todos los datos.** Elimina los registros activos del dispositivo y de la cuenta, las confirmaciones nutricionales, la foto, el sexo y la copia privada en la nube, sin eliminar el usuario, el correo, las credenciales, las preferencias, los avisos ni las constancias que deban mantenerse. Se informa antes de confirmar.

**Retirar el consentimiento.** Desde Privacidad → Tus datos → Retirar el consentimiento. Se detiene el tratamiento que depende de él, se eliminan los registros conforme al procedimiento de borrado y se mantiene la cuenta. La exportación previa, el borrado y los derechos no dependen de volver a consentir. Si vuelves a usar el seguimiento, se te pedirá un consentimiento nuevo; no se restauran automáticamente los datos eliminados.

**Eliminar tu cuenta.** Puedes eliminarla tú mismo desde Ajustes → Cuenta → Eliminar cuenta o desde Privacidad; requiere confirmación y, cuando proceda, autenticación. Elimina el acceso y los datos activos, incluidos los registros, las confirmaciones, la foto, el perfil, la copia y los avisos, con las limitaciones residuales del apartado 15. No se puede deshacer. Los archivos que exportaste debes eliminarlos tú. Los dispositivos respetan el borrado y no vuelven a sincronizar datos antiguos.

## 17. Derechos

Puedes ejercer los derechos de acceso, rectificación, supresión, limitación, portabilidad y oposición, y retirar el consentimiento cuando proceda, además de los derechos frente a decisiones basadas únicamente en tratamientos automatizados con efectos jurídicos o significativos similares. Los cálculos de seguimiento descritos no toman ese tipo de decisiones.

Puedes consultar y corregir tus registros, exportar un CSV o una copia reutilizable, retirar el consentimiento y pedir la eliminación desde la app. Para otros derechos, o si no puedes iniciar sesión, utiliza el contacto directo. Verificaremos tu identidad de forma proporcionada y pediremos solo lo necesario. Respondemos normalmente en un mes, ampliable dos meses más si concurren las condiciones del RGPD y te lo decimos dentro del primer mes. Puedes reclamar ante la [Agencia Española de Protección de Datos](https://www.aepd.es/).

## 18. Menores

StrataFit está dirigida a personas de 18 años o más. La edad se declara al registrarse; no se pide documento de identidad ni fecha de nacimiento para comprobarla. Si sabemos que una cuenta corresponde a una persona menor de 18 años, adoptaremos las medidas necesarias para detener el tratamiento y suprimirla conforme a la ley.

## 19. Cambios

Actualizamos la política cuando cambian las funciones, las tecnologías, la seguridad, la normativa o el tratamiento. Informaremos de los cambios relevantes antes de aplicarlos y pediremos un nuevo consentimiento solo cuando sea necesario. La versión vigente está disponible en Privacidad y puede consultarse sin cuenta desde la pantalla de inicio de sesión.

## 20. Nuestro compromiso

Tu información se trata para ayudarte a gestionar tu seguimiento, no para convertirla en un producto comercial. Tu esfuerzo te pertenece. Tu progreso también.

StrataFit — Entrenamiento, nutrición y progreso personal.
`,
  consent: `
# Consentimiento informado para el tratamiento de datos de salud

Es el consentimiento explícito que das al marcar la casilla independiente y sin premarcar «Consiento expresamente el tratamiento de mis datos de salud para el seguimiento físico, deportivo y nutricional descrito en el consentimiento informado de StrataFit. Sé que puedo retirarlo en cualquier momento» al crear tu cuenta o al aceptar las condiciones. Complementa la [Política de privacidad](#privacy) y no forma parte de la aceptación de las condiciones generales. Responsable: [[NOMBRE_LEGAL_COMPLETO]] (StrataFit). Contacto: [[CONTACTO_PUBLICO]].

## 1. Qué consientes

Consientes expresamente el tratamiento de los datos relativos a tu salud que decidas aportar, y de los que se derivan de ellos, para gestionar tu seguimiento físico, deportivo y nutricional personal. No autorizas publicidad, venta de datos ni su incorporación a la Librería pública.

## 2. Qué datos son

- Entrenamiento: rutinas, ejercicios, series, repeticiones, cargas, esfuerzo, notas y marcas.
- Nutrición: comidas, alimentos y cantidades, calorías, nutrientes, agua, objetivos y confirmaciones de la referencia nutricional.
- Cuerpo: peso, medidas, sexo, edad, altura, actividad y objetivo que se utilizan en los cálculos.
- Progreso: historial, récords, logros y estadísticas derivados de los anteriores.
- Consultas de alimentos: el texto o el código vinculado a tu cuenta, en la medida en que pueda revelar información de salud y sea necesario para la consulta que pides.

No se solicitan diagnósticos, enfermedades ni medicación. Evita escribirlos en las notas o en los buscadores.

## 3. Para qué los usamos

Para guardar y mostrar tus registros, calcular estimaciones de calorías, nutrientes, cargas y progresión, mostrar tu evolución y tus marcas, consultar información de alimentos para tus registros, recordar las confirmaciones nutricionales, sincronizar tus dispositivos y mantener tu copia privada. No se utilizan con fines publicitarios ni se venden. Estos cálculos no producen decisiones basadas únicamente en tratamientos automatizados con efectos jurídicos o significativos similares sobre ti.

## 4. Base jurídica

El consentimiento del artículo 6.1.a y el consentimiento explícito del artículo 9.2.a del Reglamento General de Protección de Datos (RGPD), para esta finalidad de seguimiento. Las demás bases, aplicables a la cuenta, la seguridad y las obligaciones legales, están en la [Política de privacidad](#privacy). El consentimiento es voluntario, específico e independiente de las condiciones generales.

## 5. Quién puede verlos y dónde se guardan

Los registros privados se guardan en tu dispositivo y en Firebase, asociados a tu cuenta, con la base principal en Madrid. El acceso ordinario se limita a tu cuenta. El administrador de StrataFit no ve tus entrenamientos, tus comidas, tus medidas ni tu copia de seguridad, ni tus confirmaciones nutricionales; puede ver los datos de perfil descritos en la Política de privacidad, como el sexo. Pueden existir accesos técnicos privilegiados, limitados y sujetos a garantías de confidencialidad.

Las consultas de la Librería transmiten los parámetros necesarios y un token de Firebase a Supabase, con la base principal en Irlanda. Si pides la búsqueda externa, el texto o el código va a Open Food Facts. Para consultar alimentos no se envían a esos proveedores el diario ni las medidas. Las imágenes del escáner se procesan en tu dispositivo. Los proveedores, la conservación y las garantías de las transferencias se explican en la Política de privacidad.

## 6. Si no lo das

Puedes negarte, pero sin tu consentimiento no puedes usar la aplicación con tu cuenta, porque todas sus funciones de seguimiento tratan estos datos. Sin darlo, sí puedes leer los textos legales, exportar o borrar tus datos, eliminar la cuenta y usar el contacto directo. No hace falta consentir el tratamiento de salud para pedir la supresión de una cuenta.

## 7. Cómo retirarlo

En Privacidad → Tus datos → Retirar el consentimiento, en cualquier momento y con la misma facilidad con que lo diste. Se detiene el tratamiento de seguimiento basado en él y se borran los registros privados, incluidas las confirmaciones nutricionales y las copias correspondientes; los dispositivos desconectados aplican el cambio al volver a conectarse. La cuenta se conserva. Pueden existir plazos residuales justificados, descritos en la Política de privacidad. Retirarlo no afecta a la licitud del tratamiento anterior. Si quieres conservar tus datos, exporta antes una copia; si vuelves a consentir, no se restauran automáticamente los datos eliminados.

## 8. Constancia

Conservamos la versión de este texto que aceptaste, la fecha y la hora del consentimiento y, si lo retiras, las de la retirada, vinculadas a tu cuenta y con los plazos descritos en la Política de privacidad. Puedes consultarlas en Privacidad → Tus datos. Si cambian las finalidades o las condiciones de forma que haga falta un nuevo consentimiento, te lo pediremos expresamente antes del nuevo tratamiento.

## 9. Derechos y contacto

Además de retirar el consentimiento, puedes ejercer los derechos de acceso, rectificación, supresión, limitación, portabilidad y oposición cuando correspondan. Utiliza el [contacto de privacidad](#contact) o el contacto directo, también si no tienes acceso a tu cuenta. Puedes reclamar ante la Agencia Española de Protección de Datos. Los plazos, los destinatarios y las garantías están en la Política de privacidad.
`,
  cards: `
Registro con los datos imprescindibles|Correo, usuario y contraseña, sin tu nombre real ni teléfono.
Información protegida|Tus registros están asociados a tu cuenta mediante mecanismos de autenticación y seguridad.
Almacenamiento y sincronización|Tus registros, en una base configurada en Madrid; la Librería de alimentos, en Irlanda (UE). Otros servicios pueden operar fuera de España.
Sin publicidad ni seguimiento comercial|No vendemos tus datos ni los utilizamos para personalizar anuncios.
Escáner privado|Las imágenes utilizadas para escanear alimentos se procesan en tu dispositivo.
Tú tienes el control|Gestiona, exporta o elimina tu información y ejerce tus derechos de privacidad.
`
});
