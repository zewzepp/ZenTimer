/* Saturn Timer sky: one WebGL canvas (#sat) behind every screen.
   Procedural-lit Saturn: banded atmosphere, Cassini-gapped rings, ring shadow on the planet, planet shadow on the rings, 45 degree roll.
   Cost control: buffer at screen resolution (cap 1080, 720 on lite), textures loaded once, 30 fps cap (60 intro, 12 while a solve runs; lite freezes after the intro),
   paused when hidden / covered by a custom background / reduced motion. Poses (position, scale, opacity) are CSS transforms, so moving
   Saturn between screens never re-renders it. Fallback: sat/still.png (no animation). window.SaturnSky = {pause, resume} */
(() => {
const cv = document.getElementById('sat'); if (!cv) return;
const html = document.documentElement, body = document.body;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const FPS_INTRO = 60, FPS_IDLE = 30, FPS_SOLVE = 12, INTRO = 3.8, INTRO_TURN = .22;
let gl = null, uRot = null, uTime = null, uZoom = null, uPx = null, loc = null, raf = 0, last = 0, ready = false, solving = false, t0 = performance.now(), lost = false, introAt = 0, orbit0 = 0, introSpin = 0, U = {};
const lite = () => html.classList.contains('lite');
/* render at screen resolution, capped for fill-rate */
const size = () => Math.max(256, Math.min(lite() ? 720 : 1080, Math.round(cv.clientWidth * (window.devicePixelRatio || 1))));
function resize(n, zoom) { if (cv.width !== n) cv.width = cv.height = n; gl.viewport(0, 0, n, n); gl.uniform1f(uPx, n * zoom) }
const ease = (a, b, t) => { const x = Math.min(1, Math.max(0, (t - a) / (b - a))); return x * x * (3 - 2 * x) };
/* s = seconds into the intro; Infinity = resting pose */
function pose(s, zoom) {
  const el = (5 + 22 * ease(.35, 3.2, s)) * Math.PI / 180;
  const sweep = ease(.18, 2.7, s);
  const z = zoom * (1.28 + .42 * ease(.15, 1.2, s) - .70 * ease(1.2, INTRO, s));
  gl.uniform1f(U.SE, Math.sin(el)); gl.uniform1f(U.CE, Math.cos(el));
  gl.uniform1f(U.uSun, ease(.3, 1.45, s)); gl.uniform1f(U.uSweep, sweep); gl.uniform1f(uZoom, z);
  return { sweep, z };
}
function paint(rot, time, s, zoom, comet) {
  const q = pose(s, zoom);
  gl.uniform1f(U.uHead, .6 + q.sweep + (isFinite(s) ? Math.max(0, s - 2.3) : time - orbit0) * .22);
  gl.uniform1f(U.uComet, comet); gl.uniform1f(uRot, rot); gl.uniform1f(uTime, time);
  gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3);
}

const VS = 'attribute vec2 a;varying vec2 vP;void main(){vP=a;gl_Position=vec4(a,0.,1.);}';
const FS = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 vP;
uniform sampler2D uPl, uRg;
uniform float uRot, uTime, uZoom, uPx;
uniform float SE, CE;                              /* sin / cos of the view elevation (24 degrees at rest) */
uniform float uSun, uSweep, uHead, uComet;         /* intro: sunrise, ring reveal, orbiting light */
const float R0 = 0.40, RIN = 1.10, ROUT = 2.30;
const float C45 = 0.70710678;                      /* the 45 degree roll */
float sm(float t){ t = clamp(t, 0., 1.); return t * t * (3. - 2. * t); }
float hs(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
vec4 ringTex(float rho){
  float u = clamp((rho - RIN) / (ROUT - RIN), 0., 1.);
  vec4 c = texture2D(uRg, vec2(u * (2047. / 2048.) + .5 / 2048., .5));
  return vec4(c.rgb, c.a * step(RIN, rho) * step(rho, ROUT));
}
void main(){
  /* sun sits behind and above the planet: a thin lit crescent, a dark warm body, backlit rings */
  vec3 L = normalize(vec3(-.07, .5, -.86));
  vec2 p = vP / uZoom;
  float qx = p.x * C45 + p.y * C45, qy = -p.x * C45 + p.y * C45;
  float d2 = qx * qx + qy * qy, dd = sqrt(d2);
  float h = sqrt(max(R0 * R0 - d2, 0.));
  vec3 P = vec3(qx, qy * CE + h * SE, -qy * SE + h * CE);
  vec3 N = P / R0;
  /* ring plane */
  float tr = qy * CE / SE;
  vec3 Rp = vec3(qx, 0., -qy / SE);
  float rho = length(Rp.xz) / R0;
  vec4 rt = ringTex(rho);
  float az = atan(-qy / SE, qx) / 6.2831853;
  float ra = rt.a * sm((uSweep * 1.08 - fract(az - .6)) / .08);   /* rings sweep in behind the light */
  float b = dot(Rp, L), cl = dot(Rp, Rp) - b * b;
  float shd = sm((sqrt(max(cl, 0.)) - R0 * .97) / (R0 * .12));
  float lit = .12 + .88 * (b < 0. ? shd : 1.);
  float fwd = sm((dot(L, vec3(0., -SE, -CE)) + .2));                /* forward scatter: thin dusty rings glow when backlit */
  vec3 ringRGB = rt.rgb * vec3(1., .94, .82) * lit * (.55 + 1.5 * fwd * (1. - .7 * ra));
  /* drifting debris: polar cells, each ring radius orbits at its own speed (Kepler), so the field shears */
  if (ra > .08) {
    float cR = floor(rho / .02);
    float fa = az * 900. + uTime * 48. / pow(cR * .02 + 1., 1.5);
    float id = floor(fa), hh = hs(vec2(id, cR));
    if (hh > .88) {
      vec2 q = vec2(fract(fa) - .5, fract(rho / .02) - .5) * vec2(.8, 1.);
      float sp = sm(1. - length(q) / .42) * (hh - .88) / .12;
      ringRGB += vec3(1., .9, .72) * sp * 1.1 * lit;
    }
  }
  /* planet */
  float lon = atan(N.x, N.z) / 6.2831853 + .5 + uRot * (1. - .10 * N.y * N.y);
  float lat = asin(clamp(N.y, -1., 1.)) / 3.14159265 + .5;
  vec3 tex = texture2D(uPl, vec2(fract(lon), 1. - lat)).rgb;
  float ndl = dot(N, L);
  float cres = sm((ndl - .22) / .22);
  float mu = clamp(N.z * CE - N.y * SE, 0., 1.);
  float rim = pow(1. - mu, 3.);
  float sS = (L.y * P.y < 0.) ? -P.y / L.y : -1.;
  vec3 H = P + sS * L;
  float rhoH = length(H.xz) / R0;
  float aH = ringTex(rhoH).a * step(0., sS) * min(uSweep, 1.);
  float rsh = 1. - .9 * aH;
  vec3 body = tex * vec3(.44, .29, .16) * (.30 + .70 * mu) * (.55 + .45 * sm((ndl + .35) / .8));
  vec3 prgb = body + tex * vec3(1.0, .8, .55) * cres * rsh * (.30 + 1.0 * rim) + vec3(1., .86, .58) * rim * cres * rsh * 1.0;
  prgb *= uSun;
  float aa = 2. / uPx;
  float sphA = 1. - sm((dd - (R0 - aa)) / (2. * aa));
  /* limb glow on the sun side, and a faint blue haze */
  float out_ = max(dd - R0, 0.) / R0;
  vec2 sd = normalize(vec2(L.x, L.y * CE - L.z * SE));
  float sun = clamp(dot(vec2(qx, qy) / max(dd, 1e-4), sd) * .5 + .5, 0., 1.);
  vec3 glow = vec3(1., .78, .45) * (exp(-out_ * 8.) * sun * sun * sun * .55 + exp(-out_ * 2.4) * sun * .10) + vec3(.35, .55, .85) * exp(-out_ * 1.5) * .045;
  glow *= uSun * sm((1. - max(abs(vP.x), abs(vP.y))) / .4);          /* fade out before the canvas edge */
  vec4 o = vec4(glow, clamp(max(glow.r, max(glow.g, glow.b)), 0., 1.));
  vec4 ring = vec4(ringRGB * ra * mix(.35, 1., uSun), ra);
  /* the orbiting light: a bright head with a fading tail just outside the rings */
  float cr = (rho - 2.40) / .045, cf = fract(uHead - az);
  float cm = clamp(uComet * exp(-cr * cr) * (exp(-cf * 7.) + 1.5 * exp(-min(cf, 1. - cf) * 55.)), 0., 1.);
  ring = vec4(vec3(1., .9, .68) * cm, cm) + ring * (1. - cm);
  bool front = tr < -h;
  if (!front) o = ring + o * (1. - ring.a);
  o = vec4(prgb * sphA, sphA) + o * (1. - sphA);
  if (front) o = ring + o * (1. - ring.a);
  gl_FragColor = vec4(min(o.rgb, vec3(o.a)), o.a);
}`;

function sh(type, src) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
function tex(img, wrapS) {
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrapS); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return t;
}
const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });

async function init() {
  gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'low-power', preserveDrawingBuffer: false });
  if (!gl) throw new Error('no webgl');
  const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  gl.useProgram(p);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const a = gl.getAttribLocation(p, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  const [pi, ri] = await Promise.all([load('sat/planet.png'), load('sat/ring.png')]);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex(pi, gl.REPEAT)); gl.uniform1i(gl.getUniformLocation(p, 'uPl'), 0);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tex(ri, gl.CLAMP_TO_EDGE)); gl.uniform1i(gl.getUniformLocation(p, 'uRg'), 1);
  uRot = gl.getUniformLocation(p, 'uRot'); uTime = gl.getUniformLocation(p, 'uTime'); uZoom = gl.getUniformLocation(p, 'uZoom'); uPx = gl.getUniformLocation(p, 'uPx');
  for (const n of ['SE', 'CE', 'uSun', 'uSweep', 'uHead', 'uComet']) U[n] = gl.getUniformLocation(p, n);
  gl.disable(gl.BLEND);
  ready = true; lost = false;
}

function draw(now) {
  if (!ready || lost) return;
  let s = introAt ? (now - introAt) / 1000 : Infinity, live = introAt > 0;
  if (live && s >= INTRO) {
    introSpin += INTRO_TURN; introAt = 0; live = false; s = Infinity;
    if (calm || lite()) { if (raf) cancelAnimationFrame(raf); raf = 0 }
    else sync();
  }
  const rest = !live && (calm || lite());
  resize(size(), live ? pose(s, 1).z : 1);
  const rot = .12 + (now - t0) / 45000 + introSpin + (live ? INTRO_TURN * ease(0, INTRO, s) : 0);
  paint(rot, (now - t0) / 1000, live ? s : Infinity, 1, rest ? 0 : .85 * (lite() ? 1 - ease(2.6, INTRO, s) : 1));   /* one turn in 45 s */
}
function frame(now) {
  raf = requestAnimationFrame(frame);
  if (now - last < 1000 / (introAt ? FPS_INTRO : solving ? FPS_SOLVE : FPS_IDLE) - 2) return;
  last = now; draw(now);
}
const covered = () => body.classList.contains('hasbg') && body.dataset.v === 'timer';
const want = () => ready && !calm && (introAt > 0 || !lite()) && !document.hidden && !covered();
function sync() {
  solving = !!document.querySelector('#vtimer.solving'); html.classList.toggle('sk-run', solving);
  if (want()) { if (!raf) { last = 0; raf = requestAnimationFrame(frame) } }
  else if (raf) { cancelAnimationFrame(raf); raf = 0 }
}
function show() { cv.style.backgroundImage = 'none'; draw(performance.now()); html.classList.add('sky'); sync() }

cv.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; ready = false; sync() });
cv.addEventListener('webglcontextrestored', () => { init().then(show).catch(() => {}) });
document.addEventListener('visibilitychange', sync);
addEventListener('resize', () => draw(performance.now()));
const mo = new MutationObserver(sync);
mo.observe(body, { attributes: true, attributeFilter: ['class', 'data-v'] });
const tv = document.getElementById('vtimer'); if (tv) mo.observe(tv, { attributes: true, attributeFilter: ['class'] });
/* used by tools/make_assets.py: render at any size/zoom and return a PNG, so icons are pixel-identical to the live backdrop */
function snap(size, zoom, t) {
  if (!ready) return null;
  resize(size, zoom || 1);
  paint(.12 + (t || 0) / 45, t || 0, Infinity, zoom || 1, 0);
  const u = cv.toDataURL('image/png');
  draw(performance.now());
  return u;
}
/* resolves once the live planet can draw; lite and reduced-motion cases are handled by want() */
const up = lite() && calm ? Promise.resolve() : init().then(show).catch(() => { cv.style.backgroundImage = '' });
window.SaturnSky = { snap, ready: up, intro() { if (ready && !calm) { introAt = performance.now(); orbit0 = (introAt - t0) / 1000 + 2.3; draw(introAt); sync() } }, pause() { if (raf) { cancelAnimationFrame(raf); raf = 0 } }, resume: sync };
})();

