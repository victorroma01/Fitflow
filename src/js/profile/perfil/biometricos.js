/* ═══ profile/perfil/biometricos ═══
   Versión de pruebas: Perfil → Datos biométricos, en su página (hasta el 22-12-2026, una tarjeta que se desplegaba en Perfil), con
   las medidas dentro, como pidió el propietario el 17-12-2026, y rehecha el 23-12-2026. Lo cuenta su README.md.
   - Primero, el gasto diario estimado, con su barra: el metabolismo basal y lo que suma la actividad. Debajo, lo que se cambia: el
     sexo, la edad, la altura y el peso, una fila cada uno; la actividad, en cinco barras de menos a más, con lo que significa la
     elegida; y el objetivo, los cuatro a la vista. Al final, Medidas, con la fecha de la última.
   - Los datos, los de siempre (S.biometrics, S.measures), y su manejo, el de profile/home (C.bioField): lo guardado no cambia y la
     app publicada lo ve igual. Al cambiar uno, la página se pone al día sin moverse.
   Define: BIO_UNITS, bioText, bioNumberField, bioSteps, GOAL_NOTES, bioGoals, kcalText, energyBar, lastMeasureLine, bodyPage, repaintBody, alsoPaintPage  · acciones/registros: 4
*/
import { html } from '../../core/html.js';
import { say } from '../../core/i18n.js';
import { A, C } from '../../core/registry.js';
import { S } from '../../core/state.js';
import { icon } from '../../core/icons.js';
import { morph } from '../../core/morph.js';
import { fullPage, pgHead, segmented, sheetDialog } from '../../core/ui.js';
import { $, LOCALE, fmtDateShort, roundInt } from '../../core/util.js';
import { ACTIVITY_LEVELS, GOAL_LABELS, goalName, tdee } from '../../nutrition/diet.js';
import { spendNote } from '../../nutrition/quincena/index.js';
import { measureList } from '../../extras/measures.js';
/* edad, altura y peso: [clave en S.biometrics, nombre, unidad] */
const BIO_UNITS = [['age', 'Edad', 'años'], ['h', 'Altura', 'cm'], ['w', 'Peso', 'kg']];
/** Un dato como se escribe en el idioma de la app («79,5»), o '' si no está. @param {any} v */
export const bioText = v => +v > 0 ? (+v).toLocaleString(LOCALE, { maximumFractionDigits: 2, useGrouping: false }) : '';
/** Un dato, en su fila: el nombre y, a la derecha, el número con su unidad; lo guarda C.bioField (profile/home), que comprueba que
    el valor es posible.
    @param {Record<string, string>} bio
    @param {string[]} unit [clave, nombre, unidad] */
const bioNumberField = (bio, [key, label, unit]) => html`
  <label class="setting-row bio-num">
    <span class="setting-label pf-label">${label}</span>
    <input type="text" inputmode="decimal" autocomplete="off" maxlength="6" data-c="bioField" data-i="${key}" value="${bioText(bio[key])}"
        aria-label="${label}">
    <i aria-hidden="true">${unit}</i>
  </label>`;
/** La actividad: cinco barras, de menos a más; debajo, cómo se llama la elegida y qué significa. @param {number} act */
const bioSteps = act => html`
  <div class="card bio-act">
    <div class="bio-steps" role="radiogroup" aria-label="Actividad diaria">
      ${ACTIVITY_LEVELS.map((a, i) => html`
        <button class="${i <= act ? 'on' : ''}" data-a="bioAct" data-v="${i}" role="radio" aria-checked="${i == act}"
            aria-label="${a[0]}: ${a[1]}">
          <i></i>
        </button>`)}
    </div>
    <b>${ACTIVITY_LEVELS[act][0]}</b>
    <small>${ACTIVITY_LEVELS[act][1]}</small>
  </div>`;
/* lo que busca cada objetivo, en el orden de GOAL_LABELS */
const GOAL_NOTES = ['Perder grasa', 'Seguir como estás', 'Ganar músculo', 'Las dos cosas a la vez'];
/** El objetivo: los cuatro, a la vista. @param {number} goal */
const bioGoals = goal => html`
  <div class="bio-goals" role="radiogroup" aria-label="Objetivo físico">
    ${GOAL_LABELS.map((g, i) => html`
      <button class="card${i == goal ? ' on' : ''}" data-a="bioGoal" data-v="${i}" role="radio" aria-checked="${i == goal}">
        <b>${goalName(i)}</b>
        <small>${GOAL_NOTES[i]}</small>
      </button>`)}
  </div>`;
const kcalText = (/** @type {number} */ v) => v.toLocaleString(LOCALE, { useGrouping: true });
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
      <span class="bio-energy-name">Gasto diario estimado</span>
      <div class="bio-energy-total"><b>${kcalText(total)}<i>kcal</i></b></div>
      <div class="bio-energy-bar" aria-hidden="true"><i data-style="width:${share}%"></i></div>
      <div class="bio-energy-parts">
        <span><b>${kcalText(basal)}</b><i class="bio-dot"></i>Metabolismo basal</span>
        <span><b>${kcalText(active)}</b><i class="bio-dot bio-dot-act"></i>Actividad</span>
      </div>
    </div>`;
};
/** Bajo «Medidas»: la fecha de la última o, si no hay ninguna, qué se apunta. */
const lastMeasureLine = () => {
  const list = measureList();
  const last = list[list.length - 1];
  return last ? say `La última, el ${fmtDateShort(last.d, { day: 'numeric', month: 'long' })}` : 'Cintura, brazo, pecho… y cómo cambian';
};
/** La página: lo que gastas, quién eres, cómo es tu día, qué buscas y tus medidas. */
const bodyPage = () => {
  const bio = S.biometrics;
  const act = bio.act == null ? 1 : +bio.act;
  const goal = bio.goal == null ? 1 : +bio.goal;
  return html`
    <div id="bodyp">
      ${pgHead('Datos biométricos')}
      ${energyBar()}
      <p class="muted fs-13 bio-why">
        Se calcula con la fórmula Mifflin-St Jeor y lo que pongas aquí. De ahí salen tus objetivos de nutrición.${spendNote(kcalText)}
      </p>
      <div class="card setting-group">
        <div class="setting-row bio-sex">
          <span class="setting-label pf-label">Sexo</span>
          ${segmented('bioSex', bio.sex, [['M', 'Hombre'], ['F', 'Mujer']])}
        </div>
        ${BIO_UNITS.map(u => bioNumberField(bio, u))}
      </div>
      <div class="section-label">Actividad diaria</div>
      ${bioSteps(ACTIVITY_LEVELS[act] ? act : 1)}
      <div class="section-label">Objetivo físico</div>
      ${bioGoals(goal)}
      <div class="card setting-group bio-more">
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
A.bioAct = (/** @type {number} */ i, /** @type {HTMLElement} */ b) => C.bioField({ dataset: { i: 'act' }, value: b.dataset.v });
A.bioGoal = (/** @type {number} */ i, /** @type {HTMLElement} */ b) => C.bioField({ dataset: { i: 'goal' }, value: b.dataset.v });
