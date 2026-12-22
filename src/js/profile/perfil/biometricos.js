/* ═══ profile/perfil/biometricos ═══
   Versión de pruebas: Perfil → Datos biométricos, en su página (hasta el 22-12-2026, una tarjeta que se desplegaba en Perfil), con
   las medidas dentro, como pidió el propietario el 17-12-2026. Lo cuenta su README.md.
   - El sexo en dos botones; la edad, la altura y el peso en una fila con su unidad; la actividad y el objetivo, con lo que
     significa la elegida; el gasto diario estimado en una barra (el metabolismo basal y lo que suma la actividad); y Medidas, con
     la fecha de la última.
   - Los datos, los de siempre (S.biometrics, S.measures), y su manejo, el de profile/home (C.bioField): lo guardado no cambia y la
     app publicada lo ve igual. Al cambiar uno, la página se pone al día sin moverse.
   Define: bodyHooks, BIO_UNITS, bioNumberField, bioPick, energyBar, lastMeasureLine, bodyPage, repaintBody, alsoPaintPage  · acciones/registros: 2
*/
import { html, raw } from '../../core/html.js';
import { say } from '../../core/i18n.js';
import { A, C } from '../../core/registry.js';
import { S } from '../../core/state.js';
import { icon } from '../../core/icons.js';
import { morph } from '../../core/morph.js';
import { fullPage, pgHead, segmented, sheetDialog } from '../../core/ui.js';
import { $, fmtDateShort, roundInt } from '../../core/util.js';
import { ACTIVITY_LEVELS, GOAL_LABELS, goalName, tdee } from '../../nutrition/diet.js';
import { measureList } from '../../extras/measures.js';
const bodyHooks = globalThis.ffPruebas || (globalThis.ffPruebas = {});
/* edad, altura y peso: [clave en S.biometrics, nombre, unidad] */
const BIO_UNITS = [['age', 'Edad', 'años'], ['h', 'Altura', 'cm'], ['w', 'Peso', 'kg']];
/** Un dato con su unidad dentro del campo; lo guarda C.bioField (profile/home), que comprueba que el valor es posible.
    @param {Record<string, string>} bio
    @param {string[]} unit [clave, nombre, unidad] */
const bioNumberField = (bio, [key, label, unit]) => html`
  <label class="bio-num">
    <span class="bio-num-name">${label}</span>
    <span class="bio-num-box">
      <input type="number" inputmode="decimal" data-c="bioField" data-i="${key}" value="${bio[key] || ''}" aria-label="${label}">
      <i aria-hidden="true">${unit}</i>
    </span>
  </label>`;
/** Una lista del sistema (el selector del móvil, con cada opción completa) bajo una cara que dice la elegida en dos líneas: su
    nombre y lo que significa. La lista va encima, transparente, y es la que se toca.
    @param {string} key la clave en S.biometrics
    @param {string} label
    @param {string} title la opción elegida
    @param {string} note lo que significa ('' si nada)
    @param {any} options */
const bioPick = (key, label, title, note, options) => html`
  <div>
    <span class="bio-pick-name">${label}</span>
    <span class="bio-pick-box">
      <span class="bio-pick-face" aria-hidden="true">
        <span><b>${title}</b>${note ? html`<small>${note}</small>` : ''}</span>
        ${icon('chev', 18)}
      </span>
      <select data-c="bioField" data-i="${key}" aria-label="${label}">${options}</select>
    </span>
  </div>`;
/** El gasto diario estimado: el total y una barra con lo que es metabolismo basal y lo que suma la actividad. */
const energyBar = () => {
  const spend = tdee();
  if (!spend)
    return html`<p class="card bio-energy-empty">Rellena edad, altura y peso para calcular tu gasto diario.</p>`;
  const basal = roundInt(spend.bm);
  const total = roundInt(spend.td);
  const active = Math.max(0, total - basal);
  const share = total > 0 ? Math.round(1000 * basal / total) / 10 : 100;
  return html`
    <div class="card">
      <div class="bio-energy-total"><span>Gasto diario estimado</span><b>${total} kcal</b></div>
      <div class="bio-energy-bar" aria-hidden="true"><i data-style="width:${share}%"></i></div>
      <div class="bio-energy-parts">
        <span><i class="bio-dot"></i>Metabolismo basal <b>${basal} kcal</b></span>
        <span><i class="bio-dot bio-dot-act"></i>Actividad <b>${active} kcal</b></span>
      </div>
      <small class="bio-energy-how">Con la fórmula Mifflin-St Jeor y tu actividad diaria.</small>
    </div>`;
};
/** Bajo «Medidas»: la fecha de la última o, si no hay ninguna, qué se apunta. */
const lastMeasureLine = () => {
  const list = measureList();
  const last = list[list.length - 1];
  return last ? say `La última, el ${fmtDateShort(last.d, { day: 'numeric', month: 'long' })}` : 'Cintura, brazo, pecho… y cómo cambian';
};
/** La página: quién eres, cómo es tu día, lo que gastas y tus medidas. */
const bodyPage = () => {
  const bio = S.biometrics;
  const act = bio.act == null ? 1 : +bio.act;
  const goal = bio.goal == null ? 1 : +bio.goal;
  const level = ACTIVITY_LEVELS[act] || ACTIVITY_LEVELS[1];
  return html`
    <div id="bodyp">
      ${pgHead('Datos biométricos')}
      <p class="muted m-n6-0-10 fs-14">Con ellos se calculan tu gasto diario y tus objetivos de nutrición.</p>
      <div class="card bio-body">
        <div class="bio-sex"><span class="bio-pick-name">Sexo</span>${segmented('bioSex', bio.sex, [['M', 'Hombre'], ['F', 'Mujer']])}</div>
        <div class="bio-nums">${BIO_UNITS.map(u => bioNumberField(bio, u))}</div>
        ${bioPick('act', 'Actividad diaria', level[0], level[1], ACTIVITY_LEVELS.map((a, i) => html`<option value="${i}"${act == i ? ' selected' : ''}>${raw(a[0])} · ${raw(a[1])}</option>`))}
        ${bioPick('goal', 'Objetivo físico', goalName(goal), '', GOAL_LABELS.map((g, i) => html`<option value="${i}"${goal == i ? ' selected' : ''}>${goalName(i)}</option>`))}
      </div>
      ${energyBar()}
      <div class="card setting-group">
        <button class="setting-row" data-a="openMeasures">
          <span class="setting-icon">${icon('ruler', 20)}</span>
          <span class="bio-measures-text"><b>Medidas</b><small>${lastMeasureLine()}</small></span>
          ${icon('chr', 18)}
        </button>
      </div>
      <div class="h-40"></div>
    </div>`;
};
/* tras cambiar un dato, la página se pinta otra vez cambiando solo lo distinto: se conservan el foco y el sitio */
const repaintBody = () => {
  const p = $('#sh .sheet');
  if (!p || !$('#bodyp'))
    return;
  morph(p, bodyPage());
  /* el título recién pintado vuelve a dar nombre a la ventana (su id lo pone core/ui, no la plantilla) */
  sheetDialog(p, 0);
};
/* Medidas (extras/measures) vuelve aquí con su «←» */
bodyHooks.measuresBack = 'openBody';
/* — manejadores (registros A / C / U) — */
A.openBody = () => fullPage(bodyPage());
/* C.bioField guarda el dato y pinta la pestaña (profile/home); con la página abierta, también ella se pone al día */
const alsoPaintPage = (/** @type {string} */ name) => {
  const save = C[name];
  C[name] = e => {
    save(e);
    repaintBody();
  };
};
alsoPaintPage('bioField');
/* el sexo, con los dos botones: lo guarda C.bioField, como la lista de antes */
A.bioSex = (/** @type {number} */ i, /** @type {HTMLElement} */ b) => C.bioField({ dataset: { i: 'sex' }, value: b.dataset.v });
