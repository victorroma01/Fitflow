/* ═══ profile/perfil/medidas ═══
   Versión de pruebas (pedido el 23-12-2026): Perfil → Medidas, rehecha. Al entrar se ven ya todas las partes del cuerpo, sobre el
   modelo del propietario: la cinta donde se mide cada una, su última medida y cuánto ha cambiado, o «Añadir» si no tiene. Lo cuenta su
   README.md.
   - Cada parte abre su página: la medida de ahora, su gráfica, dónde va la cinta (el modelo por sus tres lados) y sus registros.
   - «Nuevo registro»: todas las partes en una lista, con su foto y la medida anterior al lado y, en la que se toca, cómo se mide. Se
     guarda solo lo que se rellena.
   - Los registros, debajo: cada uno se abre para cambiarlo o borrarlo.
   Los datos, los de siempre (S.measures: { d, v: { clave: cm } }), con las mismas claves (extras/measures, MEASURES): la app
   publicada los ve igual.
   Define: measHooks, BODY_VIEWS, BODY_H, BODY_PARTS, MAP_W, MAP_H, MAP_K, MAP_X, MAP_Y, partOf, cmNum, cmText, valuesOf, partNow, dayText, changeText, bodyImage, tapeOf, onBody, armOver, closeUp, partTag, leadOf, bodyMap, partHow, recordLine, recordRows, mainBack, measuresMain, chartTicks, partChart, pickPoint, partPage, formState, partOpen, beforeText, recordForm, readForm, saveRecord, bodyPhoto, askBodyPhoto  · acciones/registros: 8
*/
import { html } from '../../core/html.js';
import { say, tr } from '../../core/i18n.js';
import { A, C } from '../../core/registry.js';
import { S, saveState } from '../../core/state.js';
import { MEDIA } from '../../data/media.js';
import { icon } from '../../core/icons.js';
import { toast } from '../../core/toast.js';
import { confirmDialog, fullPage, pgHead } from '../../core/ui.js';
import { $, LOCALE, dayKey, fmtDateShort, typedNum } from '../../core/util.js';
import { measureList } from '../../extras/measures.js';
import { checkAchievements } from '../../extras/achievements.js';
const measHooks = globalThis.ffPruebas || (globalThis.ffPruebas = {});
/* el modelo (src/img/cuerpo, MEDIA.cuerpo; cómo se prepararon las fotos, en README.md), a la misma escala por sus tres lados: cómo se llama
   cada una, su ancho y su rótulo. Todas miden BODY_H de alto, y las cintas van en esos mismos píxeles */
const BODY_VIEWS = { f: ['frente', 410, 'De frente'], s: ['lado', 178, 'De lado'], b: ['espalda', 394, 'De espaldas'] };
const BODY_H = 938;
/* las partes, de arriba abajo del cuerpo: su clave y su nombre (extras/measures, MEASURES); a qué lado de la figura va su etiqueta y a qué
   altura (y); la cinta en cada foto (f, s y b): dónde empieza, dónde acaba y lo que se curva, [x1, y1, x2, y2, curva]; qué extremos
   suyos quedan contra otra parte del cuerpo (inner: l, el de la izquierda; r, el de la derecha), y en la foto de lado, qué trozo tapa
   el brazo (hide), [desde, hasta]; de cerca (near), el ancho del recorte y su centro en cada foto; lo que varía de una vez a otra sin
   que haya cambiado nada (err, en cm), y cómo se mide */
const BODY_PARTS = [
  {
    k: 'cu', n: 'Cuello', side: 'r', y: 62, f: [175, 131, 239, 131, 5], s: [55, 121, 115, 138, 2], b: [167, 124, 231, 124, 4],
    near: [180, [207, 112], [94, 112], [199, 112]], err: .5, how: 'Justo por debajo de la nuez, con la cabeza recta y los hombros sueltos.'
  },
  {
    k: 'ho', n: 'Hombros', side: 'l', y: 97, f: [72, 213, 336, 213, 10], s: [12, 213, 147, 213, 8], b: [66, 213, 330, 213, 8],
    near: [300, [205, 205], [84, 205], [198, 205]], err: 1, how: 'Por lo más ancho de los hombros y por fuera de los brazos, que cuelgan sueltos.'
  },
  {
    k: 'pe', n: 'Pecho', side: 'r', y: 118, f: [117, 246, 296, 246, 9], s: [12, 246, 152, 246, 7], hide: [31, 103], b: [105, 246, 292, 246, 8],
    inner: { f: 'lr', b: 'lr' },
    near: [270, [206, 240], [84, 240], [198, 240]], err: 1, how: 'A la altura de los pezones y por debajo de las axilas, al acabar de soltar el aire.'
  },
  {
    k: 'br', n: 'Brazo', side: 'l', y: 156, f: [60, 268, 114, 276, 4], s: [37, 270, 101, 270, 4], b: [289, 276, 341, 268, 4],
    inner: { f: 'r', s: 'lr', b: 'l' },
    near: [190, [96, 262], [72, 262], [306, 262]], err: .5, how: 'Con el brazo suelto, a media altura entre el hombro y el codo, y siempre el mismo. Si prefieres medirlo con el bíceps apretado, hazlo así todas las veces.'
  },
  {
    k: 'ci', n: 'Cintura', side: 'r', y: 174, f: [134, 345, 277, 345, 8], s: [41, 345, 147, 345, 6], hide: [48, 97], b: [126, 345, 270, 345, 7],
    near: [250, [206, 335], [92, 335], [198, 335]], err: 1, how: 'A medio camino entre la última costilla y el hueso de la cadera, al acabar de soltar el aire y sin meter tripa.'
  },
  {
    k: 'ca', n: 'Cadera', side: 'l', y: 212, f: [111, 452, 301, 452, 10], s: [13, 452, 150, 452, 7], hide: [82, 114], b: [102, 452, 293, 452, 9],
    near: [270, [206, 450], [84, 450], [198, 450]], err: 1, how: 'Por la parte más ancha de los glúteos, con los pies juntos.'
  },
  {
    k: 'mu', n: 'Muslo', side: 'r', y: 276, f: [221, 574, 308, 574, 6], s: [32, 574, 133, 574, 6], b: [98, 574, 185, 574, 6],
    near: [204, [249, 575], [83, 575], [150, 575]], err: 1, how: 'A media altura entre la ingle y la rodilla, de pie, con el peso en las dos piernas y siempre la misma.'
  },
  {
    k: 'ge', n: 'Gemelo', side: 'l', y: 353, f: [94, 738, 166, 738, 5], s: [12, 738, 84, 738, 5], b: [238, 738, 310, 738, 5],
    near: [190, [130, 742], [52, 742], [274, 742]], err: .5, how: 'Por la parte más ancha, de pie, con el peso en las dos piernas y siempre la misma.'
  }
];
/* la figura entera con sus etiquetas: lo que mide el dibujo, y la foto dentro de él, su escala y dónde empieza */
const MAP_W = 340;
const MAP_H = 450;
const MAP_K = .47;
const MAP_X = 73.4;
const MAP_Y = 5;
const partOf = (/** @type {string} */ k) => BODY_PARTS.find(p => p.k == k);
const cmNum = (/** @type {number} */ v) => (Math.round(v * 10) / 10).toLocaleString(LOCALE, { maximumFractionDigits: 1 });
/** «+1,5», «−0,8» o «igual». @param {number} d */
const cmText = d => d == 0 ? 'igual' : (d > 0 ? '+' : '−') + cmNum(Math.abs(d));
/** Los registros de una parte, del más antiguo al más nuevo. @param {string} k */
const valuesOf = k => measureList().filter(m => +m.v[k] > 0).map(m => ({ d: m.d, y: +m.v[k] }));
/** La última medida de una parte, lo que ha cambiado desde la anterior y desde la primera, o null. @param {string} k */
const partNow = k => {
  const all = valuesOf(k);
  const last = all[all.length - 1];
  if (!last)
    return null;
  const prev = all[all.length - 2];
  const diff = (/** @type {{ y: number }} */ p) => Math.round((last.y - p.y) * 10) / 10;
  return { v: last.y, d: last.d, prev, change: prev ? diff(prev) : null, first: all[0], total: diff(all[0]), n: all.length };
};
const dayText = (/** @type {string} */ d) => fmtDateShort(d, d.slice(0, 4) == dayKey(new Date()).slice(0, 4) ? { day: 'numeric', month: 'long' } : { day: 'numeric', month: 'long', year: 'numeric' });
/** «1,5 cm menos que el 17 de noviembre». @param {number} c @param {string} d */
const changeText = (c, d) => c == 0 ? say `Igual que el ${dayText(d)}` : c > 0 ? say `${cmNum(c)} cm más que el ${dayText(d)}` : say `${cmNum(-c)} cm menos que el ${dayText(d)}`;
/* ── el modelo, con las cintas ── */
const bodyImage = (/** @type {string} */ view) => {
  const [name, w] = BODY_VIEWS[view];
  return html`<image href="${ /** @type {any} */(MEDIA).cuerpo[name]}" width="${w}" height="${BODY_H}"></image>`;
};
/** La cinta de una parte en una de las fotos: una banda blanca y lisa, con su sombra debajo. La corta la silueta del modelo (una máscara con la
    propia foto), así que acaba justo donde acaba el cuerpo, como si le diera la vuelta: cada extremo que da al aire se alarga un poco,
    y el que queda contra otra parte del cuerpo acaba ahí. `px`, cuántos píxeles de la foto son uno de la pantalla: su grosor es
    siempre el mismo.
    @param {any} p @param {string} view @param {number} px @param {boolean} [on] si tiene medida */
const tapeOf = (p, view, px, on = true) => {
  const [x1, y1, x2, y2, sag] = p[view];
  const inner = p.inner && p.inner[view] || '';
  const more = 9 / (x2 - x1);
  const from = inner.includes('l') ? 0 : -more;
  const to = inner.includes('r') ? 1 : 1 + more;
  /* un punto de la curva, o el de control de su trozo entre u y v */
  const at = (/** @type {number} */ u, /** @type {number} */ v) => [
    x1 + (x2 - x1) * (u + v) / 2, y1 + (y2 - y1) * (u + v) / 2 + 4 * sag * ((u + v) / 2 - u * v)
  ].map(n => n.toFixed(1)).join(' ');
  const d = `M${at(from, from)}Q${at(from, to)} ${at(to, to)}`;
  const wide = (/** @type {number} */ n) => (n * px).toFixed(1);
  return html`
    <g class="ms-tape${on ? '' : ' ms-off'}">
      <path class="ms-shade" d="${d}" stroke-width="${wide(5)}" transform="translate(0 ${wide(1.4)})"></path>
      <path class="ms-band" d="${d}" stroke-width="${wide(4.6)}"></path>
    </g>`;
};
/** Lo que se pinta solo sobre el cuerpo de una foto. `id`, el de su máscara. @param {string} view @param {string} id @param {any} inside */
const onBody = (view, id, inside) => html`
  <mask id="${id}" class="ms-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="${BODY_VIEWS[view][1]}" height="${BODY_H}">
    ${bodyImage(view)}
  </mask>
  <g mask="url(#${id})">${inside}</g>`;
/** De lado, el brazo tapa un trozo de algunas cintas: ese trozo de la foto, otra vez, por encima. @param {any} p */
const armOver = p => {
  const [from, to] = p.hide;
  const box = `${from} ${p.s[1] - 14} ${to - from} 44`;
  const [x, y, w, h] = box.split(' ');
  return html`<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="${box}">${bodyImage('s')}</svg>`;
};
/** El modelo de cerca, por donde se mide una parte, en un dibujo de w × h píxeles. @param {any} p @param {string} view */
const closeUp = (p, view, w, h) => {
  const wide = p.near[0];
  const [x, y] = p.near[1 + Object.keys(BODY_VIEWS).indexOf(view)];
  const tall = wide * h / w;
  return html`
    <svg viewBox="${x - wide / 2} ${(y - tall / 2).toFixed(1)} ${wide} ${tall.toFixed(1)}" aria-hidden="true" focusable="false">
      ${bodyImage(view)}
      ${onBody(view, 'ms-cut-' + view + '-' + p.k, tapeOf(p, view, wide / w))}
      ${view == 's' && p.hide ? armOver(p) : ''}
    </svg>`;
};
const partTag = (/** @type {any} */ p) => {
  const now = partNow(p.k);
  const name = !now ? say `${p.n}: sin medida. Añadir` : now.change == null ? say `${p.n}: ${cmNum(now.v)} cm` : say `${p.n}: ${cmNum(now.v)} cm, ${cmText(now.change)}`;
  return html`
    <button class="ms-tag ${p.side == 'r' ? 'ms-r' : 'ms-l'}${now ? '' : ' ms-none'}"
        data-style="bottom:${(100 * (MAP_H - p.y) / MAP_H).toFixed(2)}%" data-a="${now ? 'msPart' : 'msNew'}" data-v="${p.k}"
        aria-label="${name}">
      <span>${p.n}${now && now.change != null ? html`<small>${cmText(now.change)}</small>` : ''}</span>
      ${now ? html`<b>${cmNum(now.v)}<i>cm</i></b>` : html`<b>Añadir</b>`}
    </button>`;
};
/** La línea de una etiqueta: debajo de ella y hasta su cinta. */
const leadOf = (/** @type {any} */ p) => {
  const right = p.side == 'r';
  const x = MAP_X + MAP_K * p.f[right ? 2 : 0];
  const y = MAP_Y + MAP_K * p.f[right ? 3 : 1];
  const d = `M${right ? MAP_W : 0} ${p.y}H${right ? 262 : 78}L${x.toFixed(1)} ${y.toFixed(1)}`;
  return html`
    <g class="ms-lead${partNow(p.k) ? '' : ' ms-off'}">
      <path d="${d}"></path>
      <path d="${d}"></path>
      <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.4"></circle>
    </g>`;
};
const bodyMap = () => html`
  <div class="card ms-map">
    <div class="ms-in">
      <svg viewBox="0 0 ${MAP_W} ${MAP_H}" aria-hidden="true" focusable="false">
        <g transform="translate(${MAP_X} ${MAP_Y}) scale(${MAP_K})">
          ${bodyImage('f')}
          ${onBody('f', 'ms-cut', BODY_PARTS.map(p => tapeOf(p, 'f', 1 / MAP_K, !!partNow(p.k))))}
        </g>
        ${BODY_PARTS.map(leadOf)}
      </svg>
      ${BODY_PARTS.map(partTag)}
    </div>
  </div>`;
/** Dónde va la cinta de una parte, por los tres lados, y cómo se mide. */
const partHow = (/** @type {any} */ p) => html`
  <div class="card ms-how">
    <div class="ms-views">
      ${Object.keys(BODY_VIEWS).map(v => html`<figure>${closeUp(p, v, 104, 132)}<figcaption>${BODY_VIEWS[v][2]}</figcaption></figure>`)}
    </div>
    <p>${p.how}</p>
    <p class="muted">${say `Es normal que la cinta varíe hasta ${cmNum(p.err)} cm de una vez a otra.`}</p>
  </div>`;
/* ── los registros ── */
/** «Pecho 102, cintura 84,5 y 6 más». @param {any} m */
const recordLine = m => {
  const all = BODY_PARTS.filter(p => +m.v[p.k] > 0).map((p, i) => (i ? tr(p.n).toLowerCase() : tr(p.n)) + ' ' + cmNum(+m.v[p.k]));
  return all.length > 3 ? say `${all.slice(0, 2).join(', ')} y ${all.length - 2} más` : all.join(', ');
};
const recordRows = () => {
  const all = measureList();
  if (!all.length)
    return '';
  return html`
    <div class="section-label">Registros</div>
    <div class="card setting-group">
      ${all.map((m, i) => html`
        <button class="setting-row" data-a="msEdit" data-v="${m.d}">
          <span class="setting-label pf-label">${dayText(m.d)}<small>${recordLine(m)}</small></span>
          ${icon('chr', 18)}
        </button>`).reverse()}
    </div>`;
};
/* adónde vuelve la «←» de Medidas: a Datos biométricos, si se abrió desde ahí; si no, a la pestaña (Perfil) */
let mainBack = '';
const measuresMain = () => {
  if ($('#sh #bodyp'))
    mainBack = 'openBody';
  else if (!$('#sh #msp,#sh #msp1,#sh #msf'))
    mainBack = '';
  const all = measureList();
  const last = all[all.length - 1];
  const done = BODY_PARTS.filter(p => partNow(p.k)).length;
  return html`
    <div id="msp">
      ${pgHead('Medidas', mainBack)}
      <p class="muted m-n6-0-10 fs-14">
        ${last ? html`
          La última, el ${dayText(last.d)}. Toca una parte para ver cómo cambia.
        ` : 'Mídete con una cinta, siempre en el mismo sitio. Cada pocas semanas basta para ver cómo cambia tu cuerpo.'}
      </p>
      ${bodyMap()}
      ${done && done < BODY_PARTS.length ? html`
        <p class="muted fs-13 ms-left">
          ${done == 7 ? 'Te falta una parte por medir.' : html`Te faltan ${BODY_PARTS.length - done} partes por medir.`}
        </p>` : ''}
      ${recordRows()}
      <div class="h-90"></div>
      <div class="sticky-btn"><button class="primary w-full p-14" data-a="msNew">Nuevo registro</button></div>
    </div>`;
};
/* ── una parte ── */
/** De dos a cuatro valores redondos entre los que caben todos. @param {number} lo @param {number} hi */
const chartTicks = (lo, hi) => {
  const span = Math.max(1, hi - lo);
  const step = [.5, 1, 2, 5, 10, 20, 50].find(s => span / s <= 3) || 100;
  const out = [];
  for (let v = Math.floor(lo / step) * step; v < hi + step; v += step)
    out.push(Math.round(v * 10) / 10);
  return out;
};
const partChart = (/** @type {any} */ p) => {
  const pts = valuesOf(p.k);
  if (pts.length < 2)
    return html`<p class="muted fs-14 ms-one">Con otra medida verás aquí cómo cambia.</p>`;
  const w = 330;
  const h = 184;
  const day = (/** @type {string} */ d) => Date.parse(d + 'T12:00:00Z') / 864e5;
  const t0 = day(pts[0].d);
  const t1 = day(pts[pts.length - 1].d);
  const ticks = chartTicks(Math.min(...pts.map(q => q.y)), Math.max(...pts.map(q => q.y)));
  const lo = ticks[0];
  const hi = ticks[ticks.length - 1];
  const left = 34;
  const right = 14;
  const top = 34;
  const bottom = 26;
  const xx = (/** @type {string} */ d) => left + (day(d) - t0) / Math.max(1, t1 - t0) * (w - left - right);
  const yy = (/** @type {number} */ v) => top + (hi - v) / (hi - lo) * (h - top - bottom);
  const line = pts.map((q, i) => (i ? 'L' : 'M') + xx(q.d).toFixed(1) + ' ' + yy(q.y).toFixed(1)).join('');
  const last = pts[pts.length - 1];
  const short = (/** @type {string} */ d) => fmtDateShort(d, { day: 'numeric', month: 'short' });
  return html`
    <svg viewBox="0 0 ${w} ${h}" class="ms-chart" role="img" aria-label="${say `${p.n}: de ${cmNum(pts[0].y)} a ${cmNum(last.y)} cm`}">
      ${ticks.map(v => html`
        <path class="ms-grid" d="M${left} ${yy(v).toFixed(1)}H${w - right}"></path>
        <text x="${left - 8}" y="${(yy(v) + 4).toFixed(1)}" text-anchor="end">${cmNum(v)}</text>`)}
      <path class="ms-area" d="${line}V${h - bottom}H${left}z"></path>
      <path class="ms-line" d="${line}"></path>
      <text x="${left}" y="${h - 6}">${short(pts[0].d)}</text>
      <text x="${w - right}" y="${h - 6}" text-anchor="end">${short(last.d)}</text>
      ${pts.map((q, i) => {
        const x = xx(q.d).toFixed(1);
        const y = yy(q.y).toFixed(1);
        return html`
          <g class="ms-pt${i == pts.length - 1 ? ' on' : ''}">
            <path d="M${x} 20V${h - bottom}"></path>
            <circle cx="${x}" cy="${y}" r="4"></circle>
            <text x="${x}" y="13" text-anchor="${+x < left + 44 ? 'start' : +x > w - right - 44 ? 'end' : 'middle'}">
              <tspan>${cmNum(q.y)}</tspan>
              <tspan dx="3">${short(q.d)}</tspan>
            </text>
          </g>`;
      })}
    </svg>`;
};
/* al tocar la gráfica (o al pasar el ratón), el punto más cercano enseña su medida y su día; al abrirla, el último */
const pickPoint = (/** @type {PointerEvent} */ e) => {
  const chart = e.target instanceof Element && (e.type == 'pointerdown' || e.pointerType == 'mouse') && e.target.closest('.ms-chart');
  if (!chart)
    return;
  const points = [...chart.querySelectorAll('.ms-pt')];
  const far = (/** @type {Element} */ g) => {
    const r = g.querySelector('circle').getBoundingClientRect();
    return Math.abs(r.left + r.width / 2 - e.clientX);
  };
  const near = points.reduce((a, b) => far(b) < far(a) ? b : a);
  points.forEach(g => g.classList.toggle('on', g == near));
};
const partPage = (/** @type {string} */ k) => {
  const p = partOf(k);
  const now = partNow(k);
  const all = valuesOf(k);
  return html`
    <div id="msp1" data-v="${p.k}">
      ${pgHead(p.n, 'openMeasures')}
      <div class="ms-now">
        <b>${cmNum(now.v)}<i>cm</i></b>
        <p>
          ${now.prev ? changeText(now.change, now.prev.d) : html`Tu primera medida, el ${dayText(now.d)}`}
          ${now.n > 2 ? html`<br>${changeText(now.total, now.first.d)}` : ''}
        </p>
      </div>
      <div class="card ms-chart-card">${partChart(p)}</div>
      <div class="section-label">Dónde va la cinta</div>
      ${partHow(p)}
      <div class="section-label">Registros</div>
      <div class="card setting-group">
        ${all.map((q, i) => html`
          <button class="setting-row ms-row" data-a="msEdit" data-v="${q.d}">
            <span class="setting-label pf-label">${dayText(q.d)}</span>
            <small>${i ? cmText(Math.round((q.y - all[i - 1].y) * 10) / 10) : 'primera'}</small>
            <b>${cmNum(q.y)}</b>
          </button>`).reverse()}
      </div>
      <div class="h-90"></div>
      <div class="sticky-btn"><button class="primary w-full p-14" data-a="msNew" data-v="${k}">Nuevo registro</button></div>
    </div>`;
};
/* ── un registro: nuevo o de antes ── */
/* el registro que se está cambiando (su fecha; '' en uno nuevo), la parte que se ha tocado para escribirla y la parte desde cuya página se
   ha abierto, a la que se vuelve */
let formState = { date: '', part: '', from: '' };
const partOpen = () => {
  const e = $('#sh #msp1');
  return e ? e.dataset.v : '';
};
/** Al lado de cada parte, en un registro del día d: lo que ya hay apuntado ese día o, si no, lo que medía antes. */
const beforeText = (/** @type {any} */ p, /** @type {string} */ d) => {
  const all = valuesOf(p.k);
  const same = d != formState.date && all.find(q => q.d == d);
  const before = all.filter(q => q.d < d).pop();
  return same ? say `Ese día, ${cmNum(same.y)}` : before ? say `Antes, ${cmNum(before.y)}` : tr('Sin medida');
};
/* en uno nuevo, los campos empiezan vacíos aunque ese día ya tenga algo: si se cambiara la fecha, lo de un día acabaría en otro */
const recordForm = (/** @type {string} */ d) => {
  const old = formState.date ? measureList().find(m => m.d == d) : null;
  const today = dayKey(new Date());
  return html`
    <div id="msf">
      ${pgHead(old ? 'Registro' : 'Nuevo registro', 'msBack')}
      <p class="muted m-n6-0-10 fs-14">Rellena solo lo que midas, en centímetros.</p>
      <div class="card setting-group">
        <label class="setting-row ms-field">
          <span class="setting-label pf-label">Fecha</span>
          <input id="msd" type="date" value="${d}" max="${today}" data-c="msDate">
        </label>
      </div>
      <div class="card setting-group ms-fields">
        ${BODY_PARTS.map(p => {
          return html`
            <label class="setting-row ms-field">
              <span class="ms-thumb">${closeUp(p, 'f', 52, 52)}</span>
              <span class="setting-label pf-label">${p.n}<small id="msb_${p.k}">${beforeText(p, d)}</small></span>
              <span class="ms-box">
                <input id="msv_${p.k}" type="text" inputmode="decimal" autocomplete="off" maxlength="6"
                    value="${old && +old.v[p.k] > 0 ? cmNum(+old.v[p.k]) : ''}">
                <i aria-hidden="true">cm</i>
              </span>
              <small class="ms-tip">${p.how}</small>
            </label>`;
        })}
      </div>
      ${old ? html`<button class="w-full danger-btn" data-a="msDeleteAsk" data-v="${d}">Borrar registro</button>` : ''}
      <div class="h-90"></div>
      <div class="sticky-btn"><button class="primary w-full p-14" data-a="msSave">Guardar registro</button></div>
    </div>`;
};
/** Lo escrito: { v, bad }, con la primera parte que no vale, si hay alguna. */
const readForm = () => {
  /** @type {Record<string, number>} */
  const v = {};
  let bad = '';
  BODY_PARTS.forEach(p => {
    const e = /** @type {HTMLInputElement | null} */ ($('#msv_' + p.k));
    if (!e || !e.value.trim())
      return;
    const n = typedNum(e.value);
    if (n >= 10 && n <= 300)
      v[p.k] = Math.round(n * 10) / 10;
    else
      bad = bad || p.k;
  });
  return { v, bad };
};
const saveRecord = (/** @type {string} */ d, /** @type {Record<string, number>} */ v) => {
  const was = formState.date;
  const old = measureList().find(m => m.d == d && m.d != was);
  S.measures = measureList().filter(m => m.d != d && m.d != was).concat({ d, v: Object.assign({}, old ? old.v : {}, v) }).sort((a, b) => a.d < b.d ? -1 : 1);
  saveState();
  checkAchievements();
};
/* la foto de frente se pide ya al ver Perfil (index.js): así está cuando se abre la página */
let bodyPhoto = null;
export const askBodyPhoto = () => {
  if (bodyPhoto)
    return;
  bodyPhoto = new Image();
  bodyPhoto.src = /** @type {any} */ (MEDIA).cuerpo.frente;
};
/* la página de Medidas (extras/measures la pide aquí en lugar de la suya) */
measHooks.measuresPage = measuresMain;
document.addEventListener('pointerdown', pickPoint, { passive: true });
document.addEventListener('pointermove', pickPoint, { passive: true });
/* — manejadores (registros A / C / U) — */
/* (sin medidas, a la página de todas: otro móvil puede haber borrado el registro mientras tanto) */
A.msPart = (/** @type {number} */ i, /** @type {HTMLElement} */ b) => partNow(b.dataset.v) ? fullPage(partPage(b.dataset.v)) : A.openMeasures();
A.msNew = (/** @type {number} */ i, /** @type {HTMLElement} */ b) => {
  formState = { date: '', part: b.dataset.v || '', from: partOpen() };
  fullPage(recordForm(dayKey(new Date())));
  const e = formState.part && /** @type {HTMLInputElement | null} */ ($('#msv_' + formState.part));
  if (e)
    e.focus();
};
A.msEdit = (/** @type {number} */ i, /** @type {HTMLElement} */ b) => {
  formState = { date: b.dataset.v, part: '', from: partOpen() };
  fullPage(recordForm(b.dataset.v));
};
A.msBack = () => formState.from && partNow(formState.from) ? fullPage(partPage(formState.from)) : A.openMeasures();
A.msSave = () => {
  const { v, bad } = readForm();
  if (bad) {
    toast(say `Revisa ${tr(partOf(bad).n).toLowerCase()}: escribe entre 10 y 300 cm`);
    $('#msv_' + bad).focus();
    return;
  }
  if (!Object.keys(v).length) {
    toast('Escribe al menos una medida');
    return;
  }
  const d0 = /** @type {HTMLInputElement} */ ($('#msd')).value;
  const today = dayKey(new Date());
  saveRecord(/^\d{4}-\d{2}-\d{2}$/.test(d0) && d0 <= today ? d0 : today, v);
  toast('Registro guardado');
  A.msBack();
};
A.msDeleteAsk = (/** @type {number} */ i, /** @type {HTMLElement} */ b) => confirmDialog('¿Borrar este registro?', dayText(b.dataset.v), 'msDelete', 'Borrar');
A.msDelete = () => {
  S.measures = measureList().filter(m => m.d != formState.date);
  saveState();
  A.msBack();
};
/* al cambiar la fecha de un registro, lo que se dice al lado de cada parte */
C.msDate = (/** @type {HTMLInputElement} */ e) => BODY_PARTS.forEach(p => {
  const small = $('#msb_' + p.k);
  if (small)
    small.textContent = beforeText(p, e.value || dayKey(new Date()));
});
