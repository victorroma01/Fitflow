# Administración: cuántas cuentas hay, sin decir quién es quién

Versión de pruebas, desde el 31-12-2026, a petición del propietario: *«déjame solo ver qué cantidad de hombres o mujeres hay y qué cantidad de usuarios usan Android o iOS»*.

En Perfil → Administración, donde estaba la lista de cuentas (usuario, sexo, móvil y fecha de alta), salen solo totales:

- cuántas cuentas hay;
- cuántos hombres y cuántas mujeres;
- cuántas usan iPhone y cuántas Android.

Si hay alguna que no es ninguna de las dos cosas (sin sexo indicado, o que entra desde un ordenador), sale aparte, para que la suma cuadre. El sexo y el móvil no se cruzan nunca.

## Cómo se cuentan

Los números los da Firestore, con consultas de recuento (`countDocs`, en `cloud/firestore` con el parche `27-cuentas.json`): cinco preguntas, cinco respuestas de un número. **Al móvil del administrador no llega el
perfil de nadie**, y cuesta menos: antes se leía entero el de cada cuenta.

## Lo que queda para cuando se publique

El sexo y el sistema del móvil siguen guardados en el perfil de cada cuenta, y las reglas de Firebase dejan que un administrador lo lea, porque la app publicada enseña todavía la lista. Al publicar esto:

- las reglas dejarán el perfil solo para su dueño, y las cantidades saldrán de unos contadores sin nombre;
- la Política de privacidad, que cuenta lo que puede ver un administrador, dirá que solo ve cantidades.

Va con el cifrado de los datos, que está pendiente.

| Archivo | Qué |
| --- | --- |
| `index.js` | Pedir las cantidades y pintarlas. |
| `src/js/i18n/en-cuentas.js` | Su inglés. |
| `pruebas/cuentas.js`, `pruebas/parches/27-cuentas.json` | La entrada de la versión de pruebas y lo que cambia en `account/admin` y `cloud/firestore`. |

**Pruebas:** `tests/cuentas_totales.py`, y en `tests/rules.test.mjs`, quién puede contar.
