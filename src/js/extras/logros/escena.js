/* ═══ extras/logros/escena ═══
   Versión de pruebas (pedido el 24-12-2026): la medalla en tres dimensiones, su luz y el confeti, pintados con la tarjeta gráfica (WebGL 2) en un
   solo lienzo. La pide celebracion.js, que pone encima los textos.
   - La medalla es su imagen, con grosor: por delante, la foto; por detrás, el metal con el logo y la fecha grabados; y entre las dos, el canto, que sigue
     su contorno, tenga la forma que tenga. Quieta y de frente es la foto, píxel a píxel; al girar, la luz corre por el relieve, el esmalte y el canto.
   - Todo es función del tiempo (poseAt, lightAt y la fórmula de cada pieza, en BIT_VS): en cada fotograma solo se dice qué hora es. Si uno se retrasa, el
     siguiente está donde toca. A los seis segundos y medio se para, y no vuelve a pintar hasta que se toca la medalla.
   - Se puede girar con el dedo, para verle la otra cara (con un toque, da una vuelta); al soltarla, vuelve de frente.
   - En un móvil al que le cuesta, baja sola la resolución (rough: lo irregulares que van los fotogramas).
   Sin WebGL 2 no hay escena: stageParty devuelve null y queda la medalla quieta (celebracion.js).
   Define: HEAD, STUDIO, BACK_VS, BACK_FS, MEDAL_VS, FRONT_FS, REAR_FS, RIM_FS, BIT_VS, BIT_FS, THICK, HIT, END, ease, poseAt, lightAt, spinMatrix, makeProgram, makeTexture, alphaMap, soften, bodyTexture, outline, spotArray, bitArrays, nextTurn, makeStage, keptStage, stageFree, makeScene, stageParty
*/
import { bitSheet } from './confeti.js';
/* (el cuadrado, aparte: `pow` de un número negativo no vale en todas las tarjetas; ni `smoothstep` de mayor a menor) */
const HEAD = `#version 300 es
precision highp float;
float sq(float x) {
  return x * x;
}
`;
/* lo que hay alrededor de la medalla y se refleja en ella: una luz alta, dos tiras a los lados y el resto en penumbra */
const STUDIO = `
float studio(vec3 d) {
  float a = atan(d.x, d.z);
  float e = asin(clamp(d.y, -1., 1.));
  float s = .3 + .45 * smoothstep(-.3, 1.1, e);
  s += 1.7 * exp(-sq((a - .62) / .15)) * smoothstep(-1.1, -.3, e);
  s += 1.05 * exp(-sq((a + .74) / .24));
  s += 1.1 * exp(-sq((e - .8) / .22));
  s += .8 * exp(-sq((abs(a) - 2.2) / .5));
  return s;
}
`;
/* el fondo: la penumbra del color del día, la luz de detrás, los rayos, el fogonazo y las dos ondas */
const BACK_VS = `
void main() {
  gl_Position = vec4(vec2((gl_VertexID << 1) & 2, gl_VertexID & 2) * 2. - 1., 0., 1.);
}
`;
const BACK_FS = `
uniform vec4 at;
uniform vec3 day;
uniform vec4 light;
uniform vec4 rings;
uniform float spin;
out vec4 o;
float wave(float a, float n, float p) {
  return .5 + .5 * sin(a * n + p);
}
void main() {
  vec2 d = (gl_FragCoord.xy - at.xy) / at.z;
  float r = length(d);
  float a = atan(d.y, d.x);
  vec3 pale = mix(day, vec3(1.), .5);
  vec3 deep = day * day * 1.2;
  vec3 c = deep * (.22 * exp(-r * r * .42) + .04) * light.x;
  c += light.y * (day * .62 * exp(-r * r * 1.35) + mix(deep, day, exp(-r)) * .3 * exp(-r * 1.5));
  c += pale * light.y * .34 * exp(-r * r * 4.2);
  float ray = pow(wave(a, 9., spin + 1.4 * sin(a * 2. + spin * .7)), 3.) * .62 + pow(wave(a, 14., 1.7 - spin * 1.6 + 1.1 * sin(a * 3.)), 5.) * .55;
  c += mix(pale, vec3(1., .94, .82), .35) * ray * light.z * smoothstep(.36, .62, r) * .36 * exp(-max(r - .5, 0.) * 1.55);
  c += mix(pale, vec3(1.), .55) * light.w * (.95 * exp(-r * r * 1.5) + .35 * exp(-r * .9));
  vec2 ring = (vec2(r) - rings.xz) / (.012 + .03 * (rings.xz - .4));
  ring = exp(-ring * ring) * rings.yw;
  c += pale * (ring.x + ring.y);
  c += mix(pale, vec3(1.), .6) * light.w * .8 * exp(-abs(d.y) * 26.) * exp(-abs(d.x) * 1.1);
  float over = max(max(c.r, c.g), c.b);
  if (over > 1.)
    c = mix(c / over, vec3(1.), 1. - 1. / over);
  float top = clamp((at.w - gl_FragCoord.y) / at.z / .6, 0., 1.);
  c *= 1. - (1. - top) * (1. - top);
  float grain = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
  o = vec4(c + (grain - .5) / 255., 1.);
}
`;
/* la medalla: un cuadro con su foto a cada lado y, entre los dos, la pared que sigue su contorno (outline). spot: el sitio en la foto, de 0 a 1, y, en la
   pared, si es del lado de delante (1) o de detrás (-1); shape: en los cuadros, su lado (en la pared, 0), y el grosor */
const MEDAL_VS = `
layout(location = 0) in vec3 spot;
uniform mat3 turn;
uniform vec3 view;
uniform vec4 place;
uniform vec2 shape;
out vec2 uv;
out vec3 p;
out vec3 rest;
out float z;
void main() {
  uv = spot.xy;
  z = shape.x != 0. ? shape.x : spot.z;
  rest = vec3(uv.x - .5, .5 - uv.y, z * .5 * shape.y) * place.w;
  p = turn * rest * place.z + vec3(0., place.y, -.5 * shape.y * place.w);
  /* la perspectiva la hace la tarjeta (w): si se divide aquí, estira la foto por la diagonal del cuadro y la medalla se dobla al girar */
  float w = 1. - p.z / 1000.;
  gl_Position = vec4(view.x * w + p.x * view.z, view.y * w + p.y * view.z * place.x, -p.z / 1000. * w, w);
}
`;
const FRONT_FS = STUDIO + `
in vec2 uv;
in vec3 p;
in vec3 rest;
uniform sampler2D face;
uniform sampler2D body;
uniform mat3 turn;
uniform vec3 sweep;
uniform vec3 day;
out vec4 o;
float luma(vec3 c) {
  return dot(c, vec3(.32, .56, .12));
}
void main() {
  vec4 c = texture(face, uv);
  if (c.a < .004)
    discard;
  vec3 base = c.rgb / c.a;
  vec4 near = textureLod(face, uv, 1.6);
  vec4 far = textureLod(face, uv, 4.5);
  vec2 d = uv - .5;
  float up = luma(near.rgb) / max(near.a, .05) - luma(far.rgb) / max(far.a, .05);
  vec3 n = normalize(vec3(vec2(-.72, .69) * up * .8 + d * vec2(.5, -.5), 1.));
  vec3 eye = normalize(vec3(0., 0., 1000.) - p);
  vec3 eye0 = normalize(vec3(0., 0., 1000.) - rest);
  float s = studio(reflect(-eye, turn * n)) - studio(reflect(-eye0, n));
  s += sweep.x * exp(-sq((d.x + d.y * .35 + up * .2 - sweep.y) / .085));
  float l = luma(base);
  float even = 1. - smoothstep(.03, .14, abs(up));
  vec3 tint = mix(vec3(1.), base / max(max(base.r, base.g), max(base.b, .25)), .5);
  float shine = max(s, 0.);
  vec3 lit = base * (1. + clamp(s * .4, -.3, .16)) + tint * shine * l * l * .95 + vec3(1., .97, .93) * shine * even * .075;
  lit += mix(day, vec3(1.), .4) * sweep.z * (1.18 - smoothstep(.72, 1., texture(body, uv).r)) * (.25 + l);
  o = vec4(lit, 1.) * c.a;
}
`;
const REAR_FS = STUDIO + `
in vec2 uv;
in vec3 p;
in vec3 rest;
uniform sampler2D face;
uniform sampler2D body;
uniform sampler2D crest;
uniform mat3 turn;
uniform vec3 rim[3];
out vec4 o;
void main() {
  float cut = texture(face, uv).a;
  if (cut < .004)
    discard;
  vec2 d = uv - .5;
  float r = length(d);
  vec2 m = vec2(1. - uv.x, uv.y);
  float deep = texture(crest, m).a;
  float edge = texture(body, uv).r;
  float lip = 1. - smoothstep(.8, .95, edge);
  float groove = exp(-sq((edge - .94) / .018));
  vec3 eye = normalize(vec3(0., 0., 1000.) - p);
  float fine = 1. - smoothstep(.9, 2.6, fwidth(r) * 900.);
  float line = sin(r * 900.) * .035 * fine + sin(r * 377. + 1.3) * .03;
  vec3 n = normalize(vec3(normalize(d * vec2(1., -1.) + 1e-4) * (line + lip * .55), -1.));
  vec3 flow = reflect(-eye, turn * n);
  vec3 plane = turn * vec3(0., 0., -1.);
  float along = abs(dot(normalize(d + 1e-4), normalize(plane.xy + vec2(.35, .2))));
  float s = studio(flow) * .62 + pow(along, 6.) * .75 * (1. - lip);
  float wall = texture(crest, m + vec2(.0035)).a - texture(crest, m - vec2(.0035)).a;
  vec3 c = mix(rim[2], rim[1], .55 + .3 * lip) * (.42 + s);
  c = mix(c, rim[2] * (.32 + .3 * s), deep * .85) + rim[0] * wall * .4 * (.4 + s);
  c *= 1. - groove * .55;
  o = vec4(c, 1.) * cut;
}
`;
const RIM_FS = STUDIO + `
in vec2 uv;
in vec3 p;
in vec3 rest;
in float z;
uniform sampler2D face;
uniform sampler2D body;
uniform mat3 turn;
uniform vec2 shape;
uniform vec3 rim[3];
out vec4 o;
void main() {
  /* la pared; o la silueta del fondo, que le deja el borde suave (lo de dentro lo tapa la cara) */
  bool wall = shape.x == 0.;
  float cut = wall ? 1. : texture(face, uv).a;
  if (cut < .01 || !wall && texture(body, uv).r > .93)
    discard;
  float e = .012;
  vec2 g = vec2(textureLod(face, uv - vec2(e, 0.), 2.5).a - textureLod(face, uv + vec2(e, 0.), 2.5).a, textureLod(face, uv + vec2(0., e), 2.5).a - textureLod(face, uv - vec2(0., e), 2.5).a);
  vec3 n = normalize(vec3(g + 1e-4, z * .35 * smoothstep(.55, 1., abs(z))));
  vec3 eye = normalize(vec3(0., 0., 1000.) - p);
  float s = studio(reflect(-eye, turn * n));
  float line = 1. - .3 * exp(-sq(abs(z) - .58) / .004);
  o = vec4(mix(rim[2], rim[1], .5) * (.3 + s) * line + rim[0] * smoothstep(1.1, 2., s) * .5, 1.) * cut;
}
`;
/* una pieza: dónde está a esta hora, según de dónde sale, a qué velocidad, lo que pesa y lo que la frena el aire (confeti.js, newBit) */
const BIT_VS = `
layout(location = 0) in vec4 from;
layout(location = 1) in vec4 fly;
layout(location = 2) in vec4 kind;
layout(location = 3) in vec4 tone;
layout(location = 4) in vec2 whirl;
uniform vec3 view;
uniform vec4 words;
uniform float ratio;
uniform float now;
uniform float side;
uniform float front;
uniform float cells;
out vec2 uv;
out vec2 at01;
out vec4 ink;
flat out vec4 look;
void main() {
  vec2 q = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)) * 2. - 1.;
  float t = now - from.w;
  float k = kind.w;
  float e = exp(-k * t);
  float w = (1. - e) / k;
  vec3 v = vec3(fly.xy * e - vec2(0., kind.z / k * (1. - e)), fly.z * e);
  vec3 c = from.xyz + fly.xyz * w - vec3(0., kind.z * (t - w) / k, 0.);
  bool spark = kind.y == 2.;
  bool bat = kind.y == 8.;
  bool glint = kind.y == 9.;
  float seed = tone.w * 6.283;
  c.x += (glint || spark && kind.z >= 0. ? 0. : 13.) * (1. - e) * sin(t * (1.6 + tone.w * 1.4) + seed);
  if (t <= 0. || t >= fly.w || (c.z >= 0.) != (side > 0.) || c.z > 880.) {
    gl_Position = vec4(2., 2., 2., 1.);
    return;
  }
  float s = 1000. / (1000. - c.z);
  float blur = spark || glint ? 0. : clamp(abs(c.z) * s - 70., 0., 900.) * .016;
  float size = kind.x / .4;
  float flip = seed * 3. + whirl.y * t;
  float turn = bat ? sin(seed + t * 2.) * .35 : seed + whirl.x * t;
  vec2 at = q * size;
  float facing = cos(flip);
  if (spark) {
    float fast = length(v.xy) * .09;
    at = vec2(q.x * (size + fast) - fast * .8, q.y * size);
    turn = atan(v.y, v.x);
  }
  else if (glint) {
    at *= sin(3.1416 * t / fly.w) * front;
    turn = .3 * (t / fly.w - .5);
  }
  else if (bat)
    at.x *= .62 + .38 * cos(t * 17. + seed);
  else if (whirl.y != 0.)
    at.y *= abs(facing) < .1 ? .1 : facing;
  at = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * at;
  ink = vec4(tone.rgb, 1.);
  if (!glint) {
    vec2 near = abs(c.xy * s - words.xy) / words.zw;
    float over = (1. - smoothstep(.85, 1.45, max(near.x, near.y))) * smoothstep(.1, .5, now);
    ink.a = min(1., (fly.w - t) / .6) * smoothstep(0., .05, t) / (1. + blur * .13) * (1. - .74 * over);
    if (spark)
      ink.a *= .72 + .28 * sin(t * 21. + seed * 5.);
  }
  look = vec4(log2(1. + blur * .55), spark || glint ? 1. : 0., flip, spark && kind.x < 9. ? -1. : whirl.y == 0. || kind.y == 7. ? 0. : .5 + tone.w);
  uv = vec2((kind.y + .5 + q.x * .5) / cells, .5 + q.y * .5);
  at01 = q / .4;
  vec2 b = (c.xy + at) * s * view.z;
  gl_Position = vec4(view.x + b.x, view.y + b.y * ratio, 0., 1.);
}
`;
const BIT_FS = `
in vec2 uv;
in vec2 at01;
in vec4 ink;
flat in vec4 look;
uniform sampler2D sheet;
out vec4 o;
void main() {
  float a = texture(sheet, uv, look.x).a * ink.a;
  vec3 c = ink.rgb;
  if (look.w > 0.) {
    float bend = look.z + at01.x * look.w * .42;
    float facing = cos(bend);
    float lit = facing < 0. ? .3 - .2 * facing : .56 + .5 * facing;
    c *= mix(c * .7, vec3(1.), lit);
    c = mix(c, vec3(1.), .8 * pow(max(0., cos(bend - .7)), 22.));
  }
  if (look.w < 0.)
    a *= .12 + .88 * smoothstep(-1.6, 1., at01.x);
  o = vec4(c * a, a * (1. - look.y));
}
`;
/* el grosor, en partes de lo que mide */
const THICK = .075;
/* a los cuántos segundos llega y salta todo, y a los cuántos se queda quieta */
const HIT = .92;
const END = 6.5;
/** De 0 a 1 entre a y b, sin esquinas. @param {number} a @param {number} b @param {number} x */
const ease = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** Dónde está la medalla: a qué altura (en puntos, hacia arriba), a qué escala y cuánto ha girado, se inclina y se ladea (en grados). Sube dando dos
    vueltas, se pasa un poco y vuelve; después se mece cada vez menos. @param {number} t segundos @param {number} h el alto de la pantalla */
const poseAt = (t, h) => {
  const v = 1 - Math.min(t / HIT, 1);
  const s = Math.max(t - HIT, 0);
  const idle = ease(.7, 2.4, s) * (1 - ease(3.2, END, t));
  return {
    y: -h * .64 * v ** 2.6,
    scale: v ? .32 + .78 * (1 - v ** 2.1) : 1 + .1 * Math.exp(-7.5 * s) * Math.cos(13 * s),
    turn: v ? -596 * v ** 2.5 - 124 * v : 24 * Math.exp(-2.1 * s) * Math.sin(5.6 * s) + 8 * Math.sin(1.7 * s + 2.6) * idle,
    tilt: v ? -30 * v ** 1.5 : -8 * Math.exp(-2.4 * s) * Math.sin(6.4 * s) + 4 * Math.sin(1.25 * s) * idle,
    roll: v ? -14 * v ** 1.4 : 3 * Math.exp(-3 * s) * Math.sin(7 * s)
  };
};
/** La luz: la penumbra, la de detrás, los rayos y el fogonazo; las dos ondas (radio y fuerza); lo que han girado los rayos; y el reflejo que cruza la
    medalla (fuerza y sitio), con lo que le da el fogonazo. @param {number} t */
const lightAt = t => {
  const s = t - HIT;
  const on = s > 0 ? 1 : 0;
  const cross = (s - 1.15) / .85;
  return {
    light: [ease(0, .6, t), .16 * ease(.1, HIT, t) + on * (.84 * (1 - Math.exp(-16 * s)) + .7 * Math.exp(-4.2 * s)), on * (1 - Math.exp(-4 * s)) * (1 + .5 * Math.exp(-2.5 * s)), on * Math.exp(-9 * s)],
    rings: on ? [.42 + 1.9 * (1 - Math.exp(-3.1 * s)), .8 * Math.exp(-3.8 * s), .3 + 2.3 * (1 - Math.exp(-2.1 * s)), .4 * Math.exp(-3.1 * s)] : [.4, 0, .4, 0],
    spin: .75 * (1 - Math.exp(-.5 * t)),
    sweep: [cross > 0 && cross < 1 ? 1.5 * Math.sin(Math.PI * cross) : 0, -.85 + 1.7 * cross, on * Math.exp(-6 * s)]
  };
};
/** Giro (y), inclinación (x) y ladeo (z), en grados → matriz por columnas. @param {number} turn @param {number} tilt @param {number} roll */
const spinMatrix = (turn, tilt, roll) => {
  const [y, x, z] = [turn, tilt, roll].map(a => a * Math.PI / 180);
  const [cy, sy, cx, sx, cz, sz] = [Math.cos(y), Math.sin(y), Math.cos(x), Math.sin(x), Math.cos(z), Math.sin(z)];
  return [cy * cz + sy * sx * sz, cx * sz, -sy * cz + cy * sx * sz, -cy * sz + sy * sx * cz, cx * cz, sy * sz + cy * sx * cz, sy * cx, -sx, cy * cx];
};
/** Un programa y dónde va cada uno de sus datos. @param {WebGL2RenderingContext} gl @param {string} vs @param {string} fs */
const makeProgram = (gl, vs, fs) => {
  const p = gl.createProgram();
  [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(([type, code]) => {
    const s = gl.createShader(/** @type {number} */ (type));
    gl.shaderSource(s, HEAD + code);
    gl.compileShader(s);
    gl.attachShader(p, s);
  });
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS))
    throw new Error('escena: ' + (gl.getProgramInfoLog(p) || gl.getAttachedShaders(p).map(s => gl.getShaderInfoLog(s)).join(' ')));
  /** @type {Record<string, WebGLUniformLocation>} */
  const at = {};
  for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
    const { name } = gl.getActiveUniform(p, i);
    at[name.replace('[0]', '')] = gl.getUniformLocation(p, name);
  }
  return { p, at };
};
/** Una textura, con sus versiones reducidas, para que se vea limpia también pequeña o de canto. @param {WebGL2RenderingContext} gl @param {HTMLCanvasElement} c */
const makeTexture = (gl, c) => {
  const t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const sharp = gl.getExtension('EXT_texture_filter_anisotropic');
  if (sharp)
    gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 8);
  return t;
};
/** La transparencia de la medalla, en una cuadrícula de n por n, de 0 a 1. @param {HTMLCanvasElement} face @param {number} n */
const alphaMap = (face, n) => {
  const c = document.createElement('canvas');
  c.width = c.height = n;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.imageSmoothingQuality = 'high';
  g.drawImage(face, 0, 0, n, n);
  const { data } = g.getImageData(0, 0, n, n);
  return Float32Array.from({ length: n * n }, (_, i) => data[i * 4 + 3] / 255);
};
/** La desenfoca, en una dirección y en la otra: `near`, lo que pesa cada vecino. @param {Float32Array} map @param {number} n @param {number[]} near */
const soften = (map, n, near) => {
  const sum = near.reduce((a, b) => a + b);
  const half = near.length >> 1;
  [1, n].forEach(way => {
    const from = map.slice();
    for (let i = 0; i < n * n; i++) {
      let all = 0;
      for (let j = 0; j < near.length; j++)
        all += near[j] * (from[i + (j - half) * way] || 0);
      map[i] = all / sum;
    }
  });
  return map;
};
/** Cuánto hay de medalla alrededor de cada punto, en una textura de un solo dato: 1, dentro; baja al acercarse a su borde, sin las muescas que tenga. Es
    para el reborde y la ranura de detrás. @param {WebGL2RenderingContext} gl @param {HTMLCanvasElement} face */
const bodyTexture = (gl, face) => {
  const n = 128;
  const map = soften(alphaMap(face, n), n, Array.from({ length: 23 }, (_, i) => Math.exp(-((i - 11) ** 2) / 32)));
  const t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, n, n, 0, gl.RED, gl.FLOAT, map);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return t;
};
/** La pared del canto: el contorno de la medalla, tenga la forma que tenga, levantado de un lado al otro. Mira cada cuadro de la cuadrícula: por donde lo
    cruza el borde, un trozo de pared (dos triángulos). Va un pelo por dentro, y así su filo no asoma. @param {HTMLCanvasElement} face @returns {number[]} */
const outline = face => {
  const n = 256;
  const map = soften(alphaMap(face, n), n, [1, 2, 1]);
  const level = .66;
  /** @type {number[]} */
  const wall = [];
  for (let y = 0; y < n - 1; y++) {
    for (let x = 0; x < n - 1; x++) {
      const [a, b, c, d] = [y * n + x, y * n + x + 1, (y + 1) * n + x + 1, (y + 1) * n + x].map(i => map[i] - level);
      if (a > 0 == b > 0 && b > 0 == c > 0 && c > 0 == d > 0)
        continue;
      /** @type {number[][]} */
      const cuts = [];
      if (a > 0 != b > 0)
        cuts.push([x + a / (a - b), y]);
      if (b > 0 != c > 0)
        cuts.push([x + 1, y + b / (b - c)]);
      if (d > 0 != c > 0)
        cuts.push([x + d / (d - c), y + 1]);
      if (a > 0 != d > 0)
        cuts.push([x, y + a / (a - d)]);
      for (let i = 0; i < cuts.length; i += 2) {
        const [l, t, r, u] = [...cuts[i], ...cuts[i + 1]].map(v => (v + .5) / n);
        wall.push(l, t, -1, r, u, -1, l, t, 1, l, t, 1, r, u, -1, r, u, 1);
      }
    }
  }
  return wall;
};
/** Una lista de puntos (de tres números) en la memoria de la tarjeta. @param {WebGL2RenderingContext} gl @param {number[]} spots */
const spotArray = (gl, spots) => {
  const vao = gl.createVertexArray();
  const memory = gl.createBuffer();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, memory);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(spots), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
  return { vao, memory };
};
/** El sitio de las piezas en la memoria de la tarjeta: 18 números cada una, en el orden de confeti.js (newBit). Devuelve la lista y su memoria.
    @param {WebGL2RenderingContext} gl */
const bitArrays = gl => {
  const vao = gl.createVertexArray();
  const memory = gl.createBuffer();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, memory);
  [4, 4, 4, 4, 2].forEach((n, i) => {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, n, gl.FLOAT, false, 72, i * 16);
    gl.vertexAttribDivisor(i, 1);
  });
  return { vao, memory };
};
/** Dónde va la escena en su lienzo, en puntos desde su esquina: el centro de la medalla, lo que mide y (words) el centro de los textos, desde el de la
    medalla y con la y hacia arriba, y la mitad de su ancho y de su alto: las piezas que pasan por detrás se ven menos, para que se lean.
    @typedef {{ x: number, y: number, size: number, words: number[] }} Place */
/* un momento para la app entre un paso y otro */
const nextTurn = () => new Promise(done => setTimeout(done));
/** El lienzo, con sus programas y la hoja de las piezas: lo que vale para todas las medallas. O null si este navegador no puede. */
const makeStage = async () => {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, stencil: false, powerPreference: 'high-performance' });
  if (!gl)
    return null;
  const programs = [];
  for (const [vs, fs] of [[BACK_VS, BACK_FS], [MEDAL_VS, FRONT_FS], [MEDAL_VS, REAR_FS], [MEDAL_VS, RIM_FS], [BIT_VS, BIT_FS]]) {
    programs.push(makeProgram(gl, vs, fs));
    await nextTurn();
  }
  const [back, front, rear, edge, bit] = programs;
  const [sheet, cells] = bitSheet();
  gl.activeTexture(gl.TEXTURE2);
  makeTexture(gl, sheet);
  /* en qué sitio de la tarjeta va cada imagen: la medalla (0), lo grabado (1), las piezas (2) y la silueta suavizada (3) */
  [front, rear, edge].forEach(({ p, at }) => {
    gl.useProgram(p);
    gl.uniform1i(at.face, 0);
    gl.uniform1i(at.crest || null, 1);
    gl.uniform1i(at.body, 3);
  });
  gl.useProgram(bit.p);
  gl.uniform1f(bit.at.cells, cells);
  gl.uniform1i(bit.at.sheet, 2);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  return { canvas, gl, back, front, rear, edge, bit, none: gl.createVertexArray(), whole: spotArray(gl, [0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0]), bits: bitArrays(gl) };
};
/** Se guarda de una medalla a otra: un navegador solo deja tener unos pocos a la vez, y así la segunda se abre antes.
    @type {Awaited<ReturnType<typeof makeStage>>} */
let keptStage = null;
/** Como el lienzo es uno, la escena siguiente espera a que se cierre la anterior. @type {Promise<unknown>} */
let stageFree = Promise.resolve();
/** La medalla de una escena. face: de frente; crest: lo grabado por detrás; rim: el metal, de la luz a la sombra; day: el color de la luz.
    @typedef {{ face: HTMLCanvasElement, crest: HTMLCanvasElement, rim: string[], day: string }} Medal */
/** Lo que hace stageParty cuando le toca; `release`, para que pase la siguiente. @param {Medal} o @param {() => void} release */
const makeScene = async (o, release) => {
  if (!keptStage || keptStage.gl.isContextLost())
    keptStage = await makeStage();
  if (!keptStage)
    return null;
  const { canvas, gl, back, front, rear, edge, bit, none, whole, bits } = keptStage;
  const rgb = (/** @type {string} */ c) => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255);
  const pictures = [o.face, o.crest].map((c, i) => {
    gl.activeTexture(gl.TEXTURE0 + i);
    return makeTexture(gl, c);
  });
  await nextTurn();
  gl.activeTexture(gl.TEXTURE3);
  pictures.push(bodyTexture(gl, o.face));
  await nextTurn();
  const around = outline(o.face);
  const wall = spotArray(gl, around);
  /* los colores de esta medalla */
  [back, front, rear, edge].forEach(({ p, at }) => {
    gl.useProgram(p);
    gl.uniform3fv(at.day || null, rgb(o.day));
    gl.uniform3fv(at.rim || null, o.rim.flatMap(rgb));
  });
  /* el lienzo, en puntos; cuántos píxeles lleva cada uno; dónde va todo, y cuántas piezas */
  let w = 64;
  let h = 64;
  let k = 1;
  /** @type {Place} */
  let to = { x: 32, y: 32, size: 48, words: [0, 0, 1, 1] };
  let count = 0;
  const fit = () => {
    canvas.width = Math.round(w * k);
    canvas.height = Math.round(h * k);
    gl.viewport(0, 0, canvas.width, canvas.height);
    [front, rear, edge, bit].forEach(({ p, at }) => {
      gl.useProgram(p);
      gl.uniform3f(at.view, to.x / w * 2 - 1, 1 - to.y / h * 2, 2 / w);
    });
    gl.uniform1f(bit.at.ratio, w / h);
    gl.uniform4fv(bit.at.words, to.words);
  };
  const setBits = (/** @type {number[][]} */ list) => {
    count = list.length;
    gl.bindBuffer(gl.ARRAY_BUFFER, bits.memory);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(list.flat()), gl.STATIC_DRAW);
  };
  /* lo que se ha girado con el dedo, en grados */
  let hand = 0;
  const drawBits = (/** @type {number} */ t, /** @type {number} */ side, front = 0) => {
    if (t < HIT)
      return;
    gl.useProgram(bit.p);
    gl.bindVertexArray(bits.vao);
    gl.uniform1f(bit.at.now, t - HIT);
    gl.uniform1f(bit.at.side, side);
    gl.uniform1f(bit.at.front, front);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
  };
  /* la hora que se está viendo */
  let clock = 0;
  const draw = (/** @type {number} */ t) => {
    clock = t;
    const pose = poseAt(t, h);
    const lit = lightAt(t);
    const m = spinMatrix(pose.turn + hand, pose.tilt, pose.roll);
    gl.bindVertexArray(none);
    gl.useProgram(back.p);
    gl.uniform4f(back.at.at, to.x * k, canvas.height - to.y * k, to.size * k, canvas.height);
    gl.uniform4fv(back.at.light, lit.light);
    gl.uniform4fv(back.at.rings, lit.rings);
    gl.uniform1f(back.at.spin, lit.spin);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    drawBits(t, -1);
    /* qué cara se ve desde donde se mira (de lado del todo, ninguna: solo el canto) */
    const half = to.size * THICK * .5;
    const toward = m[8] * (1000 + half) - m[7] * pose.y;
    const seen = toward > half * pose.scale ? 1 : toward < -half * pose.scale ? -1 : 0;
    const medal = (/** @type {{ p: WebGLProgram, at: Record<string, WebGLUniformLocation> }} */ q, /** @type {number} */ side) => {
      gl.useProgram(q.p);
      gl.uniformMatrix3fv(q.at.turn, false, m);
      gl.uniform4f(q.at.place, w / h, pose.y, pose.scale, to.size);
      gl.uniform2f(q.at.shape, side, THICK);
      gl.uniform3fv(q.at.sweep || null, lit.sweep);
      gl.bindVertexArray((side ? whole : wall).vao);
      gl.drawArrays(side ? gl.TRIANGLE_STRIP : gl.TRIANGLES, 0, side ? 4 : around.length / 3);
    };
    /* del fondo hacia delante: la silueta de detrás, el canto (de sus trozos, el que esté más cerca) y, encima, la cara que se ve */
    medal(edge, seen > 0 ? -1 : 1);
    gl.enable(gl.DEPTH_TEST);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    medal(edge, 0);
    gl.disable(gl.DEPTH_TEST);
    if (seen)
      medal(seen > 0 ? front : rear, seen);
    /* los destellos son de la cara: solo con ella de frente */
    drawBits(t, 1, ease(.94, .985, m[8]));
  };
  /* lo primero que hace cada programa cuesta más: por detrás, de canto y con una pieza, antes de que se vea nada */
  fit();
  setBits([Array(18).fill(1)]);
  for (const t of [.42, HIT + .3]) {
    draw(t);
    await nextTurn();
  }
  let from = 0;
  let calm = 0;
  let waited = 0;
  let begun = () => {
  };
  let last = 0;
  let before = 16;
  let rough = 0;
  let speed = 0;
  let held = false;
  let running = false;
  const step = (/** @type {number} */ now) => {
    if (!canvas.isConnected || gl.isContextLost()) {
      running = false;
      return;
    }
    const gone = last ? now - last : 16;
    last = now;
    if (!from) {
      /* abrir la ventana le cuesta al móvil un momento: no empieza hasta que van tres fotogramas seguidos a su hora (o medio segundo) */
      calm = gone < 25 ? calm + 1 : 0;
      waited += gone;
      if (calm < 4 && waited < 500) {
        requestAnimationFrame(step);
        return;
      }
      from = now;
      begun();
    }
    /* si la app se queda parada un momento, la medalla espera: no da un salto */
    if (gone > 120 && before < 60)
      from += gone - 16;
    else
      rough += (Math.abs(gone - before) + Math.max(0, gone - 36) - rough) * .04;
    before = gone;
    /* si va a trompicones o despacio un buen rato, menos resolución. (A 30 por segundo justos es el ahorro de batería: así se queda) */
    if (rough > 10 && k > 1.5) {
      k = k > 2 ? 2 : 1.5;
      rough = 0;
      fit();
    }
    if (!held) {
      /* vuelve de frente: un muelle hacia la vuelta entera más cercana a donde la lleva el impulso */
      const dt = Math.min(gone, 34) / 1000;
      const goal = Math.round((hand + speed * .22) / 360) * 360;
      speed += ((goal - hand) * 28 - speed * 7.4) * dt;
      hand += speed * dt;
    }
    const t = (now - from) / 1000;
    running = t < END || held || Math.abs(speed) > .4 || Math.abs(hand % 360) > .1;
    if (running)
      requestAnimationFrame(step);
    else
      hand = speed = 0;
    draw(Math.min(t, END));
  };
  const wake = () => {
    if (!running) {
      running = true;
      last = 0;
      requestAnimationFrame(step);
    }
  };
  /** @type {ResizeObserver} */
  let sizes = null;
  let lost = () => {
  };
  let px = 0;
  let pt = 0;
  let moved = 0;
  return {
    canvas,
    /** Empieza, con el lienzo ya en la página: con qué piezas (confeti.js, partyBits) y dónde va cada cosa, que se vuelve a preguntar al girar el móvil o
        cambiar la ventana de tamaño. Avisa cuando la medalla echa a andar (`onMove`) y si el móvil se queda sin memoria para ella (`onLost`). Devuelve si
        ha podido. @param {() => Place} where @param {number[][]} list @param {() => void} onMove @param {() => void} onLost */
    start: (where, list, onMove, onLost) => {
      const place = () => {
        [w, h, to] = [canvas.clientWidth, canvas.clientHeight, where()];
        fit();
        draw(clock);
      };
      if (gl.isContextLost())
        return false;
      begun = onMove;
      lost = onLost;
      setBits(list);
      k = Math.min(devicePixelRatio || 1, 3, Math.sqrt(4.2e6 / (canvas.clientWidth * canvas.clientHeight)));
      clock = 0;
      place();
      sizes = new ResizeObserver(() => {
        if (canvas.clientWidth && (canvas.clientWidth != w || canvas.clientHeight != h))
          place();
      });
      sizes.observe(canvas);
      canvas.addEventListener('webglcontextlost', lost);
      /* al volver a la app, que se vuelva a pintar */
      document.addEventListener('visibilitychange', wake);
      wake();
      return true;
    },
    /** El dedo, en `x`: algo más de medio grado por punto. @param {number} x */
    grab: x => {
      held = true;
      speed = moved = 0;
      px = x;
      pt = performance.now();
      wake();
    },
    /** Y el impulso con el que se suelta. @param {number} x */
    drag: x => {
      const now = performance.now();
      const d = (x - px) * .62;
      hand += d;
      moved += Math.abs(d);
      speed = speed * .6 + d / Math.max(now - pt, 8) * 1000 * .4;
      px = x;
      pt = now;
    },
    /* un toque, sin arrastrar: una vuelta entera, y se le ve la otra cara */
    drop: () => {
      if (held && moved < 3)
        speed = 1250;
      held = false;
    },
    /* al cerrarla: suelta la memoria de esta medalla, sin esperar a que lo haga el navegador, y el lienzo se queda en nada */
    end: () => {
      if (sizes)
        sizes.disconnect();
      canvas.removeEventListener('webglcontextlost', lost);
      document.removeEventListener('visibilitychange', wake);
      canvas.remove();
      canvas.width = canvas.height = 1;
      pictures.forEach(t => gl.deleteTexture(t));
      gl.deleteBuffer(wall.memory);
      gl.deleteVertexArray(wall.vao);
      release();
    }
  };
};
/** Prepara la escena, sin prisa y por partes, para que la app siga respondiendo mientras tanto. Devuelve su lienzo y cómo manejarla; o null si este
    navegador no puede. Hay que cerrarla siempre (`end`): hasta entonces no se prepara otra.
    @param {Medal} o */
export const stageParty = async (o) => {
  const turn = stageFree;
  let release = () => {
  };
  stageFree = new Promise(done => {
    release = () => done(0);
  });
  await turn;
  try {
    const scene = await makeScene(o, release);
    if (!scene)
      release();
    return scene;
  }
  catch (e) {
    release();
    throw e;
  }
};
