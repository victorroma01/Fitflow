/* ═══ profile/cristal/lienzo ═══
   Solo en la versión de pruebas (README.md, «La gota»): el dibujo de la gota de la barra de pestañas, con la tarjeta gráfica (WebGL). gota.js
   dice cómo está en cada fotograma, y aquí se pinta, en un lienzo encima de la barra: la marca, los iconos y los nombres, y la gota con su
   canto, donde la luz se dobla y se separa en colores. Los iconos y los nombres se sacan de la propia barra: sus trazos, su letra y sus colores.
   Define: DROP_PAD, DROP_RIM, DROP_VERT, DROP_FRAG, dropBar, dropCanvas, dropGl, dropBox, dropReady, colorOf, dropMeasure, dropShapes, dropDraw
*/
import { $ } from '../../core/util.js';
/* lo que el lienzo sobresale de la barra por cada lado (px; también en css/pruebas/cristal): la gota es más alta que ella y, en la primera y en
   la última pestaña, se sale por el lado */
const DROP_PAD = 18;
/* el ancho del canto de la gota, donde se dobla la luz (px) */
const DROP_RIM = 15;
const DROP_VERT = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
/* El dibujo, punto a punto. Las medidas van en px de la barra, desde su esquina de arriba a la izquierda:
   uB: la barra (ancho, alto), dónde empieza la primera pestaña y cuánto mide cada una; uG: la gota (centro, medio ancho y medio alto);
   uS: cuánto es gota (0, la marca quieta; 1, gota del todo), dónde está el dedo y su luz; uM: la marca (color y opacidad);
   uI, uA, uF: el color de los iconos, el de acento y el del fondo; uT: los iconos y los nombres, solo su forma. */
const DROP_FRAG = `precision highp float;
uniform vec2 uR;uniform float uK;uniform vec4 uB,uG,uM;uniform vec3 uS,uI,uA,uF;uniform sampler2D uT;
/* lo que falta (negativo) o sobra (positivo) hasta el borde de una cápsula de medio ancho y medio alto h, y hacia dónde queda */
float cap(vec2 p,vec2 h){float r=min(h.x,h.y);return length(max(abs(p)-(h-r),0.))-r;}
vec2 out2(vec2 p,vec2 h){float r=min(h.x,h.y);vec2 q=sign(p)*max(abs(p)-(h-r),0.);return q/max(length(q),1e-4);}
float ink(vec2 p){vec2 u=p/uB.xy;return u.x<0.||u.x>1.||u.y<0.||u.y>1.?0.:texture2D(uT,u).a;}
/* lo mismo con cada pestaña ampliada desde su centro */
float big(vec2 p,float m){float i=clamp(floor((p.x-uB.z)/uB.w),0.,3.);vec2 c=vec2(uB.z+(i+.5)*uB.w,uB.y*.5);return ink(c+(p-c)/m);}
vec4 put(vec4 b,vec3 c,float a){return vec4(c*a+b.rgb*(1.-a),a+b.a*(1.-a));}
void main(){
  vec2 p=vec2(gl_FragCoord.x,uR.y-gl_FragCoord.y)/uK-${DROP_PAD.toFixed(1)};
  float L=uS.x;vec2 hb=uB.xy*.5,g=p-uG.xy;
  float d=cap(g,uG.zw),m=clamp(.5-d*uK,0.,1.),bar=clamp(.5-cap(p-hb,hb)*uK,0.,1.);
  vec2 n=out2(g,uG.zw);
  vec4 o=vec4(0.);
  /* la luz alrededor del dedo, dentro de la barra */
  vec2 e=(p-vec2(uS.y,hb.y))/vec2(74.,58.);
  o=put(o,vec3(1.),bar*uS.z*.085*exp(-dot(e,e)*.5));
  /* la marca, que se apaga al despegarse */
  o=put(o,uM.rgb,uM.a*m*(1.-smoothstep(0.,.45,L)));
  /* fuera de la gota, los iconos como siempre */
  o=put(o,uI,ink(p)*(1.-m));
  if(m>0.){
    /* (en lo recto de arriba y de abajo no dobla: los nombres se leen enteros) */
    float t=clamp(1.+d/${DROP_RIM.toFixed(1)},0.,1.)*smoothstep(.08,.6,abs(n.x))*step(.001,L),f=1.-sqrt(max(0.,1.-t*t));
    vec4 q=vec4(0.);
    /* el vidrio de la gota, algo más claro; y, visto a través de ella, el borde de la barra, que se mete hacia dentro: en el filo de la gota
       coincide con el de fuera, y de ahí las dos rayitas en diagonal de cada lado. Por fuera de él, el fondo */
    q=put(q,vec3(1.),.03*L);
    float w=cap(p-hb,hb)+3.4*L*smoothstep(0.,4.,-d);
    q=put(q,uF,.88*L*clamp(.5+w*uK*.6,0.,1.));
    vec3 ln=w+vec3(-.3,0.,.3);
    ln=exp(-ln*ln*3.6)*.3*L;
    q=vec4(q.rgb+ln,max(q.a,max(ln.r,max(ln.g,ln.b))));
    /* lo gris de fuera asoma en el canto */
    float z=smoothstep(5.,0.,-d);
    q=put(q,uI,.55*L*z*ink(p+n*(2.+6.*z)));
    /* lo de dentro: ampliado, de color y, en el canto, doblado hacia dentro y separado en colores */
    float k=1.+.16*L;vec3 c=vec3(0.);
    if(t>0.){
      vec2 u=vec2(-n.y,n.x);vec3 sum=vec3(0.);
      for(int i=0;i<11;i++){
        float x=float(i)/5.-1.;
        vec3 b=max(vec3(0.),1.-abs(vec3(x+.62,x,x-.62))*1.5);
        c+=b*big(p-n*13.*L*f*(1.+.42*x)+u*4.5*L*f*x,k);sum+=b;
      }
      c/=sum;
    }else c=vec3(big(p,k));
    vec3 a=mix(uA,vec3(1.),.6*t*L);
    float v=max(c.r,max(c.g,c.b));
    q=vec4(a*c+q.rgb*(1.-c),v+q.a*(1.-v));
    /* el filo: un trazo de luz, más vivo arriba y abajo, y su reflejo por dentro */
    float up=.16+.84*abs(n.y);
    q=put(q,vec3(1.),L*up*(.24*exp(-(d+.9)*(d+.9)*2.6)+.1*exp(d/1.7)));
    o=q*m+o*(1.-m*q.a);
  }
  /* por fuera, un filo oscuro */
  o=put(o,vec3(0.),.55*L*exp(-(d-.45)*(d-.45)*4.5));
  gl_FragColor=o;
}`;
const dropBar = $('nav');
/** El lienzo de la gota, dentro de la barra. Sin la clase go-on de la barra (gota.js) no se ve. */
export const dropCanvas = document.createElement('canvas');
dropCanvas.className = 'cr-gota';
dropCanvas.setAttribute('aria-hidden', 'true');
/* la tarjeta gráfica y dónde va cada valor del dibujo; null si aún no se ha preparado o no se puede */
/** @type {{ gl: WebGLRenderingContext, at: Record<string, WebGLUniformLocation | null> } | null} */
let dropGl = null;
/* la barra: lo que mide (w, h), dónde empieza la primera pestaña y lo que mide cada una (x0, tw), el alto de la marca (bh), los píxeles del
   móvil por cada px (k) y sus colores (ink, acc, page, mark). `key`, de qué depende: si cambia, se mide otra vez */
/** @type {{ key: string, w: number, h: number, x0: number, tw: number, bh: number, k: number, ink: number[], acc: number[], page: number[], mark: number[] } | null} */
let dropBox = null;
/** Prepara la tarjeta gráfica, si no lo está: unos milisegundos, una vez. false si el navegador no tiene WebGL. */
export const dropReady = () => {
  if (dropGl)
    return true;
  const gl = dropCanvas.getContext('webgl', { alpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' });
  if (!gl || gl.isContextLost())
    return false;
  const pr = /** @type {WebGLProgram} */ (gl.createProgram());
  for (const [type, text] of /** @type {[number, string][]} */ ([[gl.VERTEX_SHADER, DROP_VERT], [gl.FRAGMENT_SHADER, DROP_FRAG]])) {
    const sh = /** @type {WebGLShader} */ (gl.createShader(type));
    gl.shaderSource(sh, text);
    gl.compileShader(sh);
    gl.attachShader(pr, sh);
  }
  gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS))
    return false;
  gl.useProgram(pr);
  /* un triángulo que cubre todo el lienzo */
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const a = gl.getAttribLocation(pr, 'a');
  gl.enableVertexAttribArray(a);
  gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
    gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
  for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
    gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.clearColor(0, 0, 0, 0);
  dropGl = { gl, at: Object.fromEntries(['uR', 'uK', 'uB', 'uG', 'uS', 'uM', 'uI', 'uA', 'uF'].map(n => [n, gl.getUniformLocation(pr, n)])) };
  dropBox = null;
  dropBar.append(dropCanvas);
  return true;
};
/* si el móvil se queda sin memoria gráfica, la suelta: se prepara otra vez cuando haga falta */
dropCanvas.addEventListener('webglcontextlost', e => {
  e.preventDefault();
  dropGl = dropBox = null;
});
/** Un color de CSS, escrito como sea: rojo, verde, azul y opacidad, de 0 a 1. @param {string} c */
const colorOf = c => {
  const k = document.createElement('canvas');
  k.width = k.height = 1;
  const g = /** @type {CanvasRenderingContext2D} */ (k.getContext('2d', { willReadFrequently: true }));
  g.fillStyle = c;
  g.fillRect(0, 0, 1, 1);
  return [...g.getImageData(0, 0, 1, 1).data].map(v => v / 255);
};
/** Mide la barra, quieta, si ha cambiado algo desde la última vez: su tamaño, el idioma, el color de acento o el nivel de Cristal. Devuelve
    dónde empieza la primera pestaña y lo que mide cada una, o null con la barra oculta. */
export const dropMeasure = () => {
  const w = dropBar.offsetWidth;
  if (!w || !dropGl)
    return null;
  const bs = [...dropBar.querySelectorAll('button')];
  const css = (/** @type {Element | undefined} */ e, /** @type {string} */ k = '') => getComputedStyle(e || bs[0], k);
  const ink = css(bs.find(b => !b.classList.contains('on'))).color;
  const acc = css(bs.find(b => b.classList.contains('on'))).color;
  const k = Math.min(3, devicePixelRatio || 1);
  const key = [w, k, ink, acc, dropBar.textContent].join();
  if (!dropBox || dropBox.key != key) {
    const mark = /** @type {HTMLElement} */ (dropBar.querySelector('.nav-bubble'));
    /* (el ancho de una pestaña, con decimales: offsetWidth redondea, y en la última se notaría) */
    const x0 = bs[0].offsetLeft;
    dropBox = { key, w, h: dropBar.offsetHeight, x0, tw: (w - x0 * 2) / bs.length, bh: mark.offsetHeight, k,
      ink: colorOf(ink), acc: colorOf(acc), page: colorOf(css(document.body).backgroundColor), mark: colorOf(css(mark, '::before').backgroundColor) };
    dropShapes(bs, k * 1.3);
  }
  return dropBox;
};
/* los iconos y los nombres de la barra, solo su forma, para la tarjeta gráfica: los mismos trazos y la misma letra, en su sitio. A `k` píxeles
   por px, que son más que los de la pantalla: al ampliarlos siguen nítidos */
const dropShapes = (/** @type {HTMLElement[]} */ bs, /** @type {number} */ k) => {
  const { w, h } = /** @type {{ w: number, h: number }} */ (dropBox);
  const c = document.createElement('canvas');
  c.width = Math.round(w * k);
  c.height = Math.round(h * k);
  const g = /** @type {CanvasRenderingContext2D} */ (c.getContext('2d'));
  const at = dropBar.getBoundingClientRect();
  g.fillStyle = g.strokeStyle = '#fff';
  g.textAlign = 'center';
  for (const b of bs) {
    const svg = /** @type {SVGElement} */ (b.querySelector('svg'));
    const r = svg.getBoundingClientRect();
    const line = getComputedStyle(svg);
    /* (los iconos se dibujan en un cuadro de 24: core/icons) */
    const z = k * r.width / 24;
    g.setTransform(z, 0, 0, z, k * (r.left - at.left), k * (r.top - at.top));
    g.lineCap = /** @type {CanvasLineCap} */ (line.strokeLinecap);
    g.lineJoin = /** @type {CanvasLineJoin} */ (line.strokeLinejoin);
    g.lineWidth = parseFloat(line.strokeWidth);
    for (const e of svg.children) {
      const p = new Path2D(e.getAttribute('d') || '');
      if (e.nodeName == 'circle')
        p.arc(+(e.getAttribute('cx') || 0), +(e.getAttribute('cy') || 0), +(e.getAttribute('r') || 0), 0, 7);
      g.stroke(p);
    }
    /* el nombre va suelto en el botón, detrás del icono */
    const name = document.createRange();
    name.selectNodeContents(/** @type {Node} */ (b.lastChild));
    const t = name.getBoundingClientRect();
    const f = getComputedStyle(b);
    g.setTransform(k, 0, 0, k, 0, 0);
    g.font = `${f.fontStyle} ${f.fontWeight} ${f.fontSize} ${f.fontFamily}`;
    const m = g.measureText('M');
    g.fillText(name.toString().trim(), t.left + t.width / 2 - at.left, t.top - at.top + (t.height + m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2);
  }
  const { gl } = /** @type {{ gl: WebGLRenderingContext }} */ (dropGl);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
};
/** Pinta la barra con la gota así: `x`, su centro (px desde la barra); `L`, cuánto es gota (0, la marca quieta; 1, gota del todo); `st`, cuánto se
    estira; `fx` y `fg`, dónde está el dedo y su luz; y `solo`, si la marca también la pone el lienzo. Con la barra ya medida (dropMeasure).
    @param {{ x: number, L: number, st: number, fx: number, fg: number, solo: number }} s */
export const dropDraw = ({ x, L, st, fx, fg, solo }) => {
  if (!dropGl || !dropBox)
    return;
  const { gl, at } = dropGl;
  const { w, h, x0, tw, bh, k, ink, acc, page, mark } = dropBox;
  const cw = Math.round((w + DROP_PAD * 2) * k);
  const ch = Math.round((h + DROP_PAD * 2) * k);
  if (dropCanvas.width != cw || dropCanvas.height != ch) {
    dropCanvas.width = cw;
    dropCanvas.height = ch;
  }
  gl.viewport(0, 0, cw, ch);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.uniform2f(at.uR, cw, ch);
  gl.uniform1f(at.uK, k);
  gl.uniform4f(at.uB, w, h, x0, tw);
  /* de la marca a la gota: algo más de una pestaña de ancho y más alta que la barra. Al correr se alarga y se aplana */
  gl.uniform4f(at.uG, x, h / 2, tw * (.5 + .11 * L) + 6.5 * st * L, bh / 2 + ((h * 1.155 - bh) / 2 - 3.6 * st) * L);
  gl.uniform3f(at.uS, L, fx, fg);
  gl.uniform4f(at.uM, mark[0], mark[1], mark[2], solo ? mark[3] : 0);
  gl.uniform3f(at.uI, ink[0], ink[1], ink[2]);
  gl.uniform3f(at.uA, acc[0], acc[1], acc[2]);
  gl.uniform3f(at.uF, page[0], page[1], page[2]);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
};
