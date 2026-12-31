// Materials and line batches. Every line is a camera-facing quad whose core, glow and depth-of-field blur are
// worked out in the fragment shader, so there is no post-processing pass.
import {
  AddEquation, BufferAttribute, CustomBlending, DoubleSide, DynamicDrawUsage, GreaterDepth, InstancedBufferAttribute,
  InstancedBufferGeometry, LessEqualDepth, Mesh, OneFactor, ShaderMaterial, Vector2, Vector3
} from './vendor/three-0.188.0.min.js';

const LINE_VERTEX = `
attribute vec3 iA; attribute vec3 iB; attribute vec4 iC; attribute vec4 iP;
uniform vec2 uRes; uniform vec2 uFog; uniform float uPx, uFocus, uBlur, uWidth, uGlow;
varying vec4 vC; varying vec2 vD; varying float vHalf, vS, vR, vH, vT, vCap, vFog;
void main() {
  vec4 a = modelViewMatrix * vec4(iA, 1.), b = modelViewMatrix * vec4(iB, 1.);
  float n = -.3;
  if (a.z > n && b.z > n) { gl_Position = vec4(2., 2., 2., 1.); return; }
  if (a.z > n) a = mix(b, a, (n - b.z) / (a.z - b.z));
  else if (b.z > n) b = mix(a, b, (n - a.z) / (b.z - a.z));
  vec4 ca = projectionMatrix * a, cb = projectionMatrix * b;
  vec3 na = ca.xyz / ca.w, nb = cb.xyz / cb.w;
  vec2 sa = na.xy * uRes * .5, sb = nb.xy * uRes * .5, d = sb - sa;
  float len = length(d);
  vec2 dir = len > 1e-3 ? d / len : vec2(1., 0.), nrm = vec2(-dir.y, dir.x);
  float end = position.x, depth = -mix(a.z, b.z, end);
  float near = clamp(uFocus / depth, .6, 1.35);
  float coc = min(abs(depth - uFocus) / depth * uBlur, 3.6) * uPx;
  vR = .36 * iP.x * uWidth * uPx * near;
  vS = sqrt(vR * vR + coc * coc);
  vH = (2.5 + 9. * uGlow) * uPx * max(1., iP.x * .35) * near;
  float reach = max(vS * 2.6, vH * 1.6);
  float along = mix(0., len, end) + (end * 2. - 1.) * reach * iP.y;
  vec2 p = sa + dir * along + nrm * position.y * reach;
  vD = vec2(along - len * .5, position.y * reach);
  vHalf = len * .5; vCap = iP.y; vT = mix(iP.z, iP.w, end); vC = iC;
  vFog = mix(1., .3, smoothstep(uFog.x, uFog.y, depth));
  gl_Position = vec4(p / (uRes * .5), mix(na.z, nb.z, end) - .00004, 1.);
}`;
const LINE_FRAGMENT = `
precision highp float;
uniform float uDim, uGlow, uAlpha, uReveal, uDash, uTime, uLit; uniform vec3 uTint;
varying vec4 vC; varying vec2 vD; varying float vHalf, vS, vR, vH, vT, vCap, vFog;
void main() {
  if (vT > uReveal) discard;
  float x = max(abs(vD.x) - vHalf, 0.) * vCap, d = length(vec2(x, vD.y));
  float core = exp(-d * d / (2. * vS * vS)) * vR / vS * 1.6;
  float halo = exp(-d / (vH * .42)) * (.1 + .5 * uGlow);
  float edge = max(0., 1. - d / max(vS * 2.6, vH * 1.6));
  float dash = uDash > 0. ? .12 + .88 * smoothstep(.42, .5, abs(fract(vT * uDash - uTime * .5) - .5) * 2.) : 1.;
  float tip = uReveal < 1. ? 1. + 3. * smoothstep(uReveal - .08, uReveal, vT) : 1.;
  vec3 color = mix(vC.rgb, uTint, uLit);
  vec3 light = mix(color, vec3(1.), core * .25 * uGlow) * core + color * halo;
  gl_FragColor = vec4(light * edge * vC.a * uAlpha * uDim * vFog * dash * tip * (1. + uGlow * .7), 1.);
}`;
const FILL_VERTEX = `
attribute float aTone; attribute vec3 aPaint; varying vec3 vN, vV, vPaint; varying float vTone;
void main() {
  vTone = aTone; vPaint = aPaint;
  vec4 p = modelViewMatrix * vec4(position, 1.);
  vN = normalMatrix * normal; vV = -p.xyz;
  gl_Position = projectionMatrix * p;
}`;
const FILL_FRAGMENT = `
precision highp float;
uniform vec3 uTint; uniform float uDim, uGlow;
varying vec3 vN, vV, vPaint; varying float vTone;
void main() {
  vec3 n = normalize(vN), v = normalize(vV);
  float rim = pow(1. - abs(dot(n, v)), 2.4), top = .5 + .5 * n.y;
  vec3 color = mix(vec3(.038, .066, .104), vec3(.058, .098, .145), top);
  color += uTint * (rim * (.10 + .30 * uGlow) + .035 * top + .06 * uGlow);
  // A body with a tone is painted: in a color of its own or in the tint, or in white above 1
  if (dot(n, v) < 0.) n = -n;
  float light = .62 + .5 * max(0., dot(n, normalize(vec3(-.4, .6, .75))));
  color = mix(color, (vTone > 1. ? vec3(.9, .95, .98) : dot(vPaint, vPaint) > 0. ? vPaint : uTint) * light, min(vTone, 1.) * (vTone > 1. ? .95 : .8));
  gl_FragColor = vec4(color, smoothstep(.02, .75, uDim));
}`;
const additive = {
  transparent: true, depthWrite: false, blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneFactor,
  side: DoubleSide
};

export function sharedUniforms() {
  return {
    uRes: {value: new Vector2(1, 1)}, uFog: {value: new Vector2(30, 80)}, uPx: {value: 1}, uFocus: {value: 30},
    uBlur: {value: 5}, uTime: {value: 0}
  };
}

// The look of one part or one connection. The caller changes dim, glow and the rest through `uniforms`.
export function look(shared, tint, options = {}) {
  const uniforms = {
    ...shared, uTint: {value: new Vector3(...tint)}, uDim: {value: 1}, uGlow: {value: 0}, uReveal: {value: 2}, uLit: {value: 0},
    uDash: {value: options.dash || 0}, uWidth: {value: options.width || 1}, uAlpha: {value: options.alpha ?? 1}
  };
  const line = new ShaderMaterial({uniforms, vertexShader: LINE_VERTEX, fragmentShader: LINE_FRAGMENT, ...additive, depthFunc: LessEqualDepth});
  const ghost = new ShaderMaterial({
    uniforms: {...uniforms, uAlpha: {value: .13}}, vertexShader: LINE_VERTEX, fragmentShader: LINE_FRAGMENT, ...additive, depthFunc: GreaterDepth
  });
  const fill = new ShaderMaterial({
    uniforms, vertexShader: FILL_VERTEX, fragmentShader: FILL_FRAGMENT, transparent: true, polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 2, side: DoubleSide
  });
  return {uniforms, line, ghost, fill, dispose() { line.dispose(); ghost.dispose(); fill.dispose(); }};
}

const CORNERS = new Float32Array([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0]);

// A batch of up to `count` segments, 14 numbers each: from, to, color and alpha, then width, round ends, start and end along the line.
export class Lines {
  constructor(count) {
    this.count = count;
    this.used = 0;
    const geometry = this.geometry = new InstancedBufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(CORNERS, 3));
    geometry.setIndex([0, 1, 2, 0, 2, 3]);
    this.buffers = [['iA', 3], ['iB', 3], ['iC', 4], ['iP', 4]].map(([name, size]) => {
      const attribute = new InstancedBufferAttribute(new Float32Array(count * size), size);
      attribute.setUsage(DynamicDrawUsage);
      geometry.setAttribute(name, attribute);
      return attribute;
    });
    geometry.instanceCount = 0;
  }
  add(ax, ay, az, bx, by, bz, color, alpha = 1, width = 1, cap = 0, from = 0, to = 0) {
    const i = this.used;
    if (i >= this.count) return;
    const [a, b, c, p] = this.buffers.map(buffer => buffer.array);
    a[i * 3] = ax; a[i * 3 + 1] = ay; a[i * 3 + 2] = az;
    b[i * 3] = bx; b[i * 3 + 1] = by; b[i * 3 + 2] = bz;
    c[i * 4] = color[0]; c[i * 4 + 1] = color[1]; c[i * 4 + 2] = color[2]; c[i * 4 + 3] = alpha;
    p[i * 4] = width; p[i * 4 + 1] = cap; p[i * 4 + 2] = from; p[i * 4 + 3] = to;
    this.used++;
  }
  commit() {
    this.geometry.instanceCount = this.used;
    for (const buffer of this.buffers) buffer.needsUpdate = true;
  }
  mesh(material, order = 2) {
    const mesh = new Mesh(this.geometry, material);
    mesh.frustumCulled = false;
    mesh.renderOrder = order;
    return mesh;
  }
}

const SKY_VERTEX = 'varying vec2 vP; void main() { vP = position.xy; gl_Position = vec4(position.xy, 1., 1.); }';
const SKY_FRAGMENT = `
precision highp float;
uniform vec2 uRes; uniform vec3 uBlob[3]; uniform vec3 uBlobColor[3]; uniform float uFade;
varying vec2 vP;
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec3 color = vec3(12., 19., 30.) / 255.;
  float aspect = uRes.x / uRes.y;
  for (int i = 0; i < 3; i++) {
    vec2 d = (vP - uBlob[i].xy) * vec2(aspect, 1.);
    color += uBlobColor[i] * exp(-dot(d, d) / (uBlob[i].z * uBlob[i].z)) * uFade;
  }
  vec2 edge = 1. - smoothstep(vec2(.45), vec2(.98), abs(vP));
  color = mix(vec3(12., 19., 30.) / 255., color, edge.x * edge.y);
  gl_FragColor = vec4(color + (hash(gl_FragCoord.xy) - .5) / 255., 1.);
}`;
export function skyMaterial(shared) {
  return new ShaderMaterial({
    uniforms: {uRes: shared.uRes, uFade: {value: 1}, uBlob: {value: [0, 1, 2].map(() => new Vector3(0, 0, 1))}, uBlobColor: {value: [0, 1, 2].map(() => new Vector3())}},
    vertexShader: SKY_VERTEX, fragmentShader: SKY_FRAGMENT, depthTest: false, depthWrite: false
  });
}

const STAR_VERTEX = `
attribute vec3 aStar; uniform float uPx, uFocus, uTime; varying float vA; varying float vWarm;
void main() {
  vec4 p = modelViewMatrix * vec4(position, 1.);
  float d = -p.z;
  vWarm = aStar.z;
  float close = smoothstep(1., 5., d);
  float soft = 1. + 5. * smoothstep(.55, 1.6, uFocus / max(d, .1));
  gl_PointSize = clamp(aStar.x * soft * 1.25, 1.4, 14.) * uPx;
  vA = 1.5 * close * (.6 + .4 * sin(uTime * aStar.y + aStar.x * 40.)) / (soft * soft) * min(1., aStar.x) * smoothstep(150., 60., d);
  gl_Position = projectionMatrix * p;
}`;
const STAR_FRAGMENT = `
precision highp float; varying float vA; varying float vWarm; uniform float uDim;
void main() {
  float d = length(gl_PointCoord - .5) * 2.;
  vec3 color = mix(vec3(.62, .82, .95), vec3(.8, .72, 1.), vWarm);
  gl_FragColor = vec4(color * smoothstep(1., .1, d) * vA * uDim, 1.);
}`;
export function starMaterial(shared) {
  return new ShaderMaterial({uniforms: {...shared, uDim: {value: .8}}, vertexShader: STAR_VERTEX, fragmentShader: STAR_FRAGMENT, ...additive});
}
