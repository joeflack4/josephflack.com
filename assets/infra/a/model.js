// Materials, wires, glass plates and the small machines that stand on them. Everything is drawn in code: no textures or model files.
import {
  Group, Mesh, BufferGeometry, BufferAttribute, InstancedBufferGeometry, InstancedBufferAttribute, ShaderMaterial, Vector2, Vector3, Vector4,
  Color, Matrix4, Euler, Shape, ExtrudeGeometry, CylinderGeometry, SphereGeometry, IcosahedronGeometry, OctahedronGeometry,
  BoxGeometry, PlaneGeometry, EdgesGeometry, CanvasTexture, CustomBlending, ZeroFactor, OneFactor, SrcAlphaFactor, DoubleSide, ColorManagement, Points,
} from './vendor/three.min.js';
import icons from './icons.js';

ColorManagement.enabled = false;

// Adds light and leaves the canvas's own alpha alone, so that the page shows through around it
const ADD = {blending: CustomBlending, blendSrc: SrcAlphaFactor, blendDst: OneFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor};

/** Uniforms that every material shares. */
export const shared = () => ({
  uTime: {value: 0}, uRes: {value: new Vector2(1, 1)}, uPx: {value: 1}, uNear: {value: 10}, uFar: {value: 30},
  uBg: {value: new Color('#0c131e')}, uCursor: {value: new Vector3(0, 99, 0)}, uCursorOn: {value: 0},
});

// A made-up photo studio: one soft box above, two strips at the sides. It moves over the glass as you orbit.
const STUDIO = `
vec3 studio(vec3 d){
  float top=smoothstep(.45,1.,d.y);
  float s1=smoothstep(.16,.0,abs(d.x*.8+d.z*.6-.42))*smoothstep(-.15,.4,d.y);
  float s2=smoothstep(.07,.0,abs(d.x*.8-d.z*.5+.55))*smoothstep(-.3,.3,d.y);
  return vec3(.62,.8,.95)*top*.55+vec3(.85,.95,1.)*s1*.8+vec3(.6,.72,1.)*s2*.7;
}`;

const LIT_VERT = `
varying vec3 vN;varying vec3 vP;varying vec3 vL;varying vec2 vUv;
void main(){vL=position;vUv=uv;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`;

const partUniforms = (sh, color) => ({
  ...sh, uColor: {value: new Color(color)}, uHot: {value: 0}, uDim: {value: 0}, uOff: {value: 0}, uGhost: {value: 0}, uAlpha: {value: 1},
});

const bodyMaterial = (u, ghost) => new ShaderMaterial({
  uniforms: u, vertexShader: LIT_VERT, transparent: ghost, depthWrite: !ghost, polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 2,
  fragmentShader: `
uniform vec3 uColor,uBg;uniform float uHot,uDim,uOff,uGhost,uAlpha;varying vec3 vN,vP,vL;${STUDIO}
void main(){
  vec3 V=normalize(cameraPosition-vP),N=normalize(vN);
  float f=pow(1.-max(dot(N,V),0.),3.),live=1.-uOff*.85;
  vec3 c=mix(vec3(.040,.075,.115),vec3(.085,.15,.21),smoothstep(-.4,1.,N.y));
  c+=studio(reflect(-V,N))*(.07+.5*f);
  c+=uColor*live*(f*.2+.035+exp(-max(vL.y,0.)*4.5)*.2);
  c+=uColor*uHot*live*(.10+.4*f);
  c=mix(c,uBg,uDim*.78);
  gl_FragColor=vec4(c,mix(1.,.28,uGhost)*uAlpha);
}`});

/** Thin lines of constant width on screen, dimmer with distance. One instanced quad for each segment. */
export function lineMaterial(sh, color, {width = 1.2, alpha = .8, dash = 0} = {}) {
  return new ShaderMaterial({
    uniforms: {...sh, uColor: {value: new Color(color)}, uWidth: {value: width}, uAlpha: {value: alpha}, uDash: {value: dash}, uGlow: {value: 0}},
    transparent: true, depthWrite: false, ...ADD,
    vertexShader: `
attribute vec3 a,b;uniform vec2 uRes;uniform float uWidth,uPx,uNear,uFar;varying float vS,vD,vT;
void main(){
  vec4 A=projectionMatrix*modelViewMatrix*vec4(a,1.),B=projectionMatrix*modelViewMatrix*vec4(b,1.);
  vec2 d=(B.xy/B.w-A.xy/A.w)*uRes;float len=max(length(d),.001);d/=len;vec2 n=vec2(-d.y,d.x);
  float r=(uWidth*.5+1.4)*uPx;vec4 P=mix(A,B,position.x);
  P.xy+=n*position.y*r*2./uRes*P.w;
  vS=position.y*r;vT=distance(a,b)*position.x;vD=1.-smoothstep(uNear,uFar,P.w)*.68;gl_Position=P;
}`,
    fragmentShader: `
uniform vec3 uColor;uniform float uWidth,uPx,uAlpha,uDash,uGlow;varying float vS,vD,vT;
void main(){
  float w=uWidth*.5*uPx,k=1.-smoothstep(w-.5*uPx,w+.5*uPx,abs(vS));
  k+=exp(-abs(vS)/uPx*1.1)*uGlow*.35;
  if(uDash>0.)k*=smoothstep(.0,.12,abs(fract(vT/uDash)-.5)*2.-.42);
  gl_FragColor=vec4(uColor,k*uAlpha*vD);
}`});
}

export function lineGeometry(points) {
  const g = new InstancedBufferGeometry(), n = points.length / 6;
  g.setAttribute('position', new BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0]), 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  const a = new Float32Array(n * 3), b = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { a[i * 3 + k] = points[i * 6 + k]; b[i * 3 + k] = points[i * 6 + 3 + k]; }
  g.setAttribute('a', new InstancedBufferAttribute(a, 3));
  g.setAttribute('b', new InstancedBufferAttribute(b, 3));
  g.instanceCount = n;
  return g;
}
export const lines = (points, material) => {
  const mesh = new Mesh(lineGeometry(points), material);
  mesh.frustumCulled = false; mesh.renderOrder = 5;
  return mesh;
};

// ---------------------------------------------------------------- Wires

const SAMPLES = 44;
/** A wire is a ribbon that faces the camera: a hair line, light running along it, and room for a bright packet. */
export class Wire {
  constructor(sh, color, {dash, ghost, seed = 0}) {
    this.points = Array.from({length: SAMPLES + 1}, () => new Vector3());
    const g = this.geometry = new BufferGeometry(), n = (SAMPLES + 1) * 2, index = [];
    const side = new Float32Array(n * 2);
    for (let i = 0; i <= SAMPLES; i++) {
      side.set([-1, i / SAMPLES, 1, i / SAMPLES], i * 4);
      if (i < SAMPLES) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    g.setAttribute('position', new BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('ahead', new BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('side', new BufferAttribute(side, 2));
    g.setIndex(index);
    this.u = {...sh, uColor: {value: new Color(color)}, uLen: {value: 1}, uHot: {value: 0}, uDim: {value: 0}, uPack: {value: -9}, uShow: {value: 0},
      uDash: {value: dash ? 1 : 0}, uGhost: {value: ghost ? 1 : 0}, uSeed: {value: seed}, uDir: {value: 1}};
    this.mesh = new Mesh(g, new ShaderMaterial({
      uniforms: this.u, transparent: true, depthWrite: false, ...ADD, side: DoubleSide,
      vertexShader: `
attribute vec3 ahead;attribute vec2 side;uniform vec2 uRes;uniform float uPx,uNear,uFar;varying float vS,vU,vD;
void main(){
  vec4 A=projectionMatrix*modelViewMatrix*vec4(position,1.),B=projectionMatrix*modelViewMatrix*vec4(position+ahead,1.);
  vec2 d=normalize((B.xy/B.w-A.xy/A.w)*uRes+1e-5);float r=13.*uPx;
  A.xy+=vec2(-d.y,d.x)*side.x*r*2./uRes*A.w;vS=side.x*13.;vU=side.y;vD=1.-smoothstep(uNear,uFar,A.w)*.6;gl_Position=A;
}`,
      fragmentShader: `
uniform vec3 uColor;uniform float uTime,uLen,uHot,uDim,uPack,uShow,uDash,uGhost,uSeed,uDir;varying float vS,vU,vD;
float comet(float x,float s,float r,float tail){return exp(-s*s/(r*r))*(x>0.?exp(-x/tail):exp(-x*x*90.));}
void main(){
  float s=abs(vS),x=vU*uLen,show=1.-smoothstep(uShow*1.15-.15,uShow*1.15,vU);
  float line=1.-smoothstep(.35,1.15+uHot*.5,s);
  if(uDash>.5)line*=smoothstep(.1,.3,abs(fract(x*3.1-uTime*.55*(1.-uGhost))-.5)*2.-.1);
  float k=line*(.42+uHot*.55);
  if(uGhost<.5){
    float n=max(1.,floor(uLen/3.2)),h=fract(uTime*.95/uLen*n/n+uSeed);
    for(float i=0.;i<4.;i++){if(i>=n)break;float p=fract(h+i/n)*(uLen+1.2);float t=smoothstep(0.,.4,p);
      k+=(comet(p-x,s,1.5,.34)*1.05+comet(p-x,s,4.5,.16)*.3)*t*(.75+uHot*.5);}
  }
  k*=1.-uDim*.86;
  vec3 c=uColor*k;
  if(uPack>-1.){float p=(uPack-vU)*uLen*uDir;float ends=smoothstep(-.02,.06,uPack)*smoothstep(1.02,.94,uPack);
    c+=(vec3(1.)*comet(p,s,2.4,.3)*1.4+uColor*(comet(p,s,7.,.55)*.85+comet(p,s,2.,1.3)*.9))*max(ends,.35);}
  gl_FragColor=vec4(c*show*vD*(1.-uGhost*.45),1.);
}`}));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 6;
  }
  /** Cubic curve through four control points. */
  set(a, b, c, d) {
    const position = this.geometry.attributes.position, ahead = this.geometry.attributes.ahead;
    let length = 0;
    for (let i = 0; i <= SAMPLES; i++) {
      const t = i / SAMPLES, m = 1 - t, p = this.points[i];
      const w = [m * m * m, 3 * m * m * t, 3 * m * t * t, t * t * t];
      p.set(a.x * w[0] + b.x * w[1] + c.x * w[2] + d.x * w[3], a.y * w[0] + b.y * w[1] + c.y * w[2] + d.y * w[3], a.z * w[0] + b.z * w[1] + c.z * w[2] + d.z * w[3]);
      if (i) length += p.distanceTo(this.points[i - 1]);
    }
    for (let i = 0; i <= SAMPLES; i++) {
      const p = this.points[i], q = this.points[Math.min(i + 1, SAMPLES)], o = this.points[Math.max(i - 1, 0)];
      for (const j of [i * 2, i * 2 + 1]) { position.setXYZ(j, p.x, p.y, p.z); ahead.setXYZ(j, (q.x - o.x) * .5, (q.y - o.y) * .5, (q.z - o.z) * .5); }
    }
    position.needsUpdate = ahead.needsUpdate = true;
    this.u.uLen.value = Math.max(length, .2);
  }
}

// ---------------------------------------------------------------- Glass plates

function roundedRect(w, d, r) {
  const s = new Shape(), x = w / 2, y = d / 2;
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2);
  s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5);
  return s;
}
const extrude = (shape, h, segments) => new ExtrudeGeometry(shape, {depth: h, bevelEnabled: false, curveSegments: segments}).rotateX(-Math.PI / 2);

function ringPoints(r, y, n = 96) {
  const out = [];
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, b = (i + 1) / n * Math.PI * 2; out.push(Math.cos(a) * r, y, Math.sin(a) * r, Math.cos(b) * r, y, Math.sin(b) * r); }
  return out;
}

const MAX_SPOTS = 10;
export const THICK = .13;
/** An edge-lit acrylic plate. The machines on it cast their light into it (`spots`), and so does the pointer. */
export class Plate {
  constructor(sh, def, size) {
    this.group = new Group();
    this.size = size;
    const [w, d] = size, t = THICK;
    let geometry, outline;
    if (def.disc) {
      const shape = new Shape(); shape.absarc(0, 0, def.disc, 0, Math.PI * 2);
      geometry = extrude(shape, t, 72);
      outline = [...ringPoints(def.disc, t), ...ringPoints(def.disc, 0)];
    } else {
      geometry = extrude(roundedRect(w, d, Math.min(.42, w * .16)), t, 8);
      outline = [...new EdgesGeometry(geometry, 30).attributes.position.array];
    }
    geometry.translate(0, -t, 0);
    outline = outline.map((v, i) => i % 3 === 1 ? v - t : v);
    this.u = {...sh, uColor: {value: new Color(def.color)}, uHot: {value: 0}, uDim: {value: 0}, uShow: {value: 0}, uGhost: {value: def.ghost ? 1 : 0},
      uSpots: {value: Array.from({length: MAX_SPOTS}, () => new Vector4(0, 0, 1, 0))}, uSpotColor: {value: Array.from({length: MAX_SPOTS}, () => new Color())}};
    this.mesh = new Mesh(geometry, new ShaderMaterial({
      uniforms: this.u, transparent: true, premultipliedAlpha: true, depthWrite: false, side: DoubleSide, forceSinglePass: false, vertexShader: LIT_VERT,
      fragmentShader: `
#define S ${MAX_SPOTS}
uniform vec3 uColor,uBg,uCursor;uniform vec4 uSpots[S];uniform vec3 uSpotColor[S];uniform float uHot,uDim,uShow,uGhost,uCursorOn;varying vec3 vN,vP,vL;${STUDIO}
void main(){
  vec3 V=normalize(cameraPosition-vP),N=normalize(vN);float back=dot(N,V)<0.?1.:0.;if(back>.5)N=-N;
  float f=pow(1.-max(dot(N,V),0.),4.),flat_=step(.5,abs(N.y));
  vec3 light=vec3(0.);float a;
  if(flat_>.5){
    a=.30;
    vec3 glow=vec3(0.);
    for(int i=0;i<S;i++){vec2 q=vL.xz-uSpots[i].xy;float r=length(q)/uSpots[i].z;glow+=uSpotColor[i]*uSpots[i].w*(exp(-r*r*2.2)*.55+exp(-r*1.5)*.13);}
    vec2 g=abs(fract(vL.xz*2.5)-.5),w=fwidth(vL.xz*2.5);
    float dot_=smoothstep(.1+max(w.x,w.y),.1,length(.5-g));
    float c=exp(-dot(vP-uCursor,vP-uCursor)*.55)*uCursorOn;
    light=uColor*(.028+uHot*.05)+glow*(1.-back*.6)+uColor*dot_*(.05+.5*c+uHot*.06+.5*dot(glow,vec3(.33)))+uColor*c*.12;
    light+=studio(reflect(-V,N))*(.035+.32*f)*(1.-back);
  }else{
    a=.5;float y=clamp(-vL.y/${THICK.toFixed(3)},0.,1.);
    light=uColor*(.16+.30*(1.-y)+uHot*.4)+studio(reflect(-V,N))*.12;
  }
  float k=(1.-uDim*.8)*(1.-uGhost*.55);
  gl_FragColor=vec4((mix(uBg,vec3(.05,.095,.14),.6)*a+light*k)*uShow,a*uShow*mix(1.,.55,uGhost));
}`}));
    this.edge = lineMaterial(sh, new Color(def.color).lerp(new Color('#ffffff'), .5), {width: 1.15, alpha: .8, dash: def.ghost || def.dashed ? .22 : 0});
    this.edges = lines(outline, this.edge);
    this.group.add(this.mesh, this.edges);
  }
  spots(list) {
    list.slice(0, MAX_SPOTS).forEach(([x, z, r, color, k], i) => { this.u.uSpots.value[i].set(x, z, r, k); this.u.uSpotColor.value[i].set(color); });
  }
}

// ---------------------------------------------------------------- Machines

const iconCache = new Map();
/** An icon as a white texture. SVG images load on their own time, so `ready` asks for another frame. */
function iconTexture(name, ready) {
  if (iconCache.has(name)) return iconCache.get(name);
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 128;
  const texture = new CanvasTexture(canvas), image = new Image();
  const paint = name.startsWith('lu-') ? 'fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"' : 'fill="#fff"';
  image.onload = () => { canvas.getContext('2d').drawImage(image, 8, 8, 112, 112); texture.needsUpdate = true; ready(); };
  image.src = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="112" height="112" viewBox="0 0 24 24" ${paint}>${icons[name]}</svg>`);
  iconCache.set(name, texture);
  return texture;
}
export const clearIcons = () => { iconCache.forEach(t => t.dispose()); iconCache.clear(); };

// Small screens, drawn by the shader. 1 rack lights, 2 lines of text, 3 chart, 4 heartbeat, 5 chat, 6 dashboard, 7 phone
const screenMaterial = (u, mode, aspect) => new ShaderMaterial({
  uniforms: {...u, uMode: {value: mode}, uAspect: {value: aspect}, uShuffle: u.uShuffle},
  polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, vertexShader: LIT_VERT,
  fragmentShader: `
uniform vec3 uColor,uBg;uniform float uTime,uHot,uDim,uOff,uMode,uAspect,uShuffle;varying vec2 vUv;
float h(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*43758.5);}
float box(vec2 p,vec2 a,vec2 b){vec2 w=fwidth(p)*.7,s=smoothstep(a-w,a+w,p)*(1.-smoothstep(b-w,b+w,p));return s.x*s.y;}
void main(){
  vec2 p=vUv;float k=0.,w=0.;
  if(uMode<1.5){vec2 n=vec2(7.,3.),c=floor(p*n),q=fract(p*n);float on=step(.45,h(c+floor(uTime*1.6+h(c)*9.)));k=box(q,vec2(.2,.3),vec2(.8,.7))*(.22+on*.8);}
  else if(uMode<2.5){float n=6.,y=p.y*n-floor(uTime*.0),r=floor(y);float l=.35+.55*h(vec2(r,3.));k=box(vec2(p.x,fract(y)),vec2(.1,.3),vec2(.1+l*.85,.62))*(.45+.4*step(.7,h(vec2(r,8.))));w=box(vec2(p.x,fract(y)),vec2(.02,.3),vec2(.055,.62));}
  else if(uMode<3.5){float n=9.,c=floor(p.x*n);float a=.25+.65*h(vec2(c,floor(uShuffle)));float b=.25+.65*h(vec2(c,floor(uShuffle)+1.));float v=mix(a,b,smoothstep(0.,1.,fract(uShuffle)))+.03*sin(uTime*1.3+c);
    k=box(vec2(fract(p.x*n),p.y),vec2(.18,.08),vec2(.82,.08+v*.8))*(.35+.65*p.y);w=box(p,vec2(.02,.05),vec2(.98,.062));}
  else if(uMode<4.5){float x=p.x*2.6-uTime*.45,q=fract(x);float y=.42+.36*exp(-pow((q-.5)*26.,2.))-.16*exp(-pow((q-.57)*24.,2.))+.06*exp(-pow((q-.3)*13.,2.));
    float d=abs(p.y-y)/max(fwidth(p.y-y),.004);k=(1.-smoothstep(.5,1.7,d))+exp(-d*.22)*.3;w=(step(.96,fract(p.x*12.))+step(.93,fract(p.y*7.)))*.05;}
  else if(uMode<5.5){float y=p.y*4.,r=floor(y),m=mod(r,2.),l=.35+.3*h(vec2(r,1.));vec2 q=vec2(m<.5?p.x:1.-p.x,fract(y));float b=box(q,vec2(.08,.2),vec2(.08+l,.78));k=m<.5?b*.8:0.;w=m<.5?0.:b*.42;}
  else if(uMode<6.5){float y=.3+.16*sin(p.x*7.+uTime*.7)+.09*sin(p.x*17.-uTime*.4);float top=box(p,vec2(.06,.72),vec2(.32,.9))*.8+box(p,vec2(.37,.72),vec2(.63,.9))*.4+box(p,vec2(.68,.72),vec2(.94,.9))*.4;
    float in_=box(p,vec2(.06,.08),vec2(.94,.62));float d=abs(p.y-y)/max(fwidth(p.y),.002);k=top+in_*((1.-smoothstep(.6,1.6,d))+step(p.y,y)*.2);}
  else{w=box(p,vec2(.38,.94),vec2(.62,.955))*.6;for(float i=0.;i<4.;i++){float y=.75-i*.17;k+=box(p,vec2(.12,y),vec2(.12+.5+.24*h(vec2(i,floor(uTime*.4))),y+.09))*(i<1.?.9:.35);}}
  float edge=smoothstep(0.,.03,min(min(p.x,1.-p.x)*uAspect,min(p.y,1.-p.y)));
  float live=(1.-uOff*.92);
  vec3 c=vec3(.02,.045,.07)+uColor*.06*(1.-p.y)*live+(uColor*k+vec3(.8,.95,1.)*w)*(.85+uHot*.5)*edge*live;
  gl_FragColor=vec4(mix(c,uBg,uDim*.75),1.);
}`});

const iconMaterial = (u, texture) => new ShaderMaterial({
  uniforms: {...u, uMap: {value: texture}}, transparent: true, depthWrite: false, ...ADD, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  vertexShader: LIT_VERT,
  fragmentShader: `uniform sampler2D uMap;uniform vec3 uColor;uniform float uHot,uDim,uOff,uGhost;varying vec2 vUv;
void main(){float a=texture2D(uMap,vUv).a;gl_FragColor=vec4(mix(uColor,vec3(1.),.25+uHot*.5),a*(.8+uHot*.3)*(1.-uDim*.8)*(1.-uOff*.8)*(1.-uGhost*.4));}`});

/** Soft light around a core. Always faces the camera. */
const haloMaterial = (u, strength) => new ShaderMaterial({
  uniforms: {...u, uStrength: {value: strength}}, transparent: true, depthWrite: false, ...ADD,
  vertexShader: `varying vec2 vQ;void main(){vQ=position.xy;vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.);float s=length(modelMatrix[0].xyz);gl_Position=projectionMatrix*(c+vec4(position.xy*s,0.,0.));}`,
  fragmentShader: `uniform vec3 uColor;uniform float uHot,uDim,uOff,uTime,uStrength;varying vec2 vQ;
void main(){float r=length(vQ)*2.;float k=pow(max(0.,1.-r),2.6);gl_FragColor=vec4(uColor,k*uStrength*(.8+.12*sin(uTime*1.7)+uHot*.7)*(1.-uDim*.85)*(1.-uOff));}`});

/** Solid light, for cores and small moving things. */
const coreMaterial = u => new ShaderMaterial({
  uniforms: u, vertexShader: LIT_VERT,
  fragmentShader: `uniform vec3 uColor,uBg;uniform float uHot,uDim,uOff;varying vec3 vN,vP;
void main(){vec3 V=normalize(cameraPosition-vP);float d=max(dot(normalize(vN),V),0.);vec3 c=mix(uColor*.62,mix(uColor,vec3(1.),.55),d*d)*(.92+uHot*.3);gl_FragColor=vec4(mix(mix(c,vec3(.09,.13,.17),uOff*.9),uBg,uDim*.78),1.);}`});

class Kit {
  constructor(u, ctx, root = new Group()) { Object.assign(this, {u, ctx, group: root, solids: [], cores: [], edge: [], ticks: ctx.ticks}); }
  put(geometry, x = 0, y = 0, z = 0, {rot = [0, 0, 0], edges = 28, core = false, solid = true} = {}) {
    const m = new Matrix4().makeRotationFromEuler(new Euler(...rot)).setPosition(x, y, z);
    if (edges) {
      const e = new EdgesGeometry(geometry, edges).applyMatrix4(m).attributes.position.array;
      for (const v of e) this.edge.push(v);
    }
    if (solid) (core ? this.cores : this.solids).push((geometry.index ? geometry.toNonIndexed() : geometry).applyMatrix4(m));
    return this;
  }
  /** Rounded block standing at y. */
  block(w, h, d, x = 0, y = 0, z = 0, r = .12, o) { if (r < .03) return this.put(new BoxGeometry(w, h, d).translate(0, h / 2, 0), x, y, z, o); return this.put(extrude(roundedRect(w, d, r), h, 5), x, y, z, o); }
  /** Rounded sheet that stands upright and faces +z. */
  sheet(w, h, t, x = 0, y = 0, z = 0, r = .07, o) { return this.put(new ExtrudeGeometry(roundedRect(w, h, r), {depth: t, bevelEnabled: false, curveSegments: 4}).translate(0, h / 2, -t), x, y, z, o); }
  rod(r1, r2, h, x = 0, y = 0, z = 0, n = 40, o) { return this.put(new CylinderGeometry(r1, r2, h, n), x, y + h / 2, z, o); }
  ring(r, y, axis = 'y', n = 64) {
    for (let i = 0; i < n; i++) for (const a of [i / n * Math.PI * 2, (i + 1) / n * Math.PI * 2]) {
      const c = Math.cos(a) * r, s = Math.sin(a) * r;
      this.edge.push(...(axis === 'y' ? [c, y, s] : axis === 'z' ? [c, y + s, 0] : [0, y + c, s]));
    }
    return this;
  }
  /** Continue in another colour. It lights up and dims with the rest of the part. */
  tint(color, build) {
    const u = {...this.u, uColor: {value: new Color(color)}}, {ctx} = this;
    const edge = lineMaterial(this.u, new Color(color).lerp(new Color('#ffffff'), .5), {width: 1.05}); edge.uniforms.uAlpha = ctx.edge.uniforms.uAlpha; edge.uniforms.uGlow = ctx.edge.uniforms.uGlow;
    const kit = new Kit(u, {...ctx, body: bodyMaterial(u, false), core: coreMaterial(u), edge});
    build(kit); kit.finish(); this.group.add(kit.group); return this;
  }
  /** A column of light that fades away downwards. */
  beam(r, h, x, y, z) {
    const mesh = new Mesh(new CylinderGeometry(r, r, h, 24, 1, true).translate(0, -h / 2, 0), new ShaderMaterial({
      uniforms: this.u, transparent: true, depthWrite: false, ...ADD, vertexShader: LIT_VERT,
      fragmentShader: `uniform vec3 uColor;uniform float uDim,uHot,uTime;varying vec3 vN,vP;varying vec2 vUv;
void main(){float f=max(dot(normalize(vN),normalize(cameraPosition-vP)),0.);float k=pow(f,2.5)*pow(vUv.y,1.4);gl_FragColor=vec4(uColor,k*(.34+.12*sin(vUv.y*26.+uTime*3.)+uHot*.25)*(1.-uDim*.85));}`}));
    mesh.position.set(x, y, z); mesh.renderOrder = 3; this.group.add(mesh); return this;
  }
  screen(mode, w, h, x, y, z, rot = [0, 0, 0]) {
    const mesh = new Mesh(new PlaneGeometry(w, h), screenMaterial(this.u, mode, w / h));
    mesh.position.set(x, y, z); mesh.rotation.set(...rot); this.group.add(mesh); return this;
  }
  icon(name, s, x, y, z, rot = [-Math.PI / 2, 0, 0]) {
    if (!name) return this;
    const mesh = new Mesh(new PlaneGeometry(s, s), iconMaterial(this.u, iconTexture(name, this.ctx.redraw)));
    mesh.position.set(x, y, z); mesh.rotation.set(...rot); mesh.renderOrder = 4; this.group.add(mesh); return this;
  }
  halo(s, x, y, z, strength = .5) {
    const mesh = new Mesh(new PlaneGeometry(1, 1), haloMaterial(this.u, strength));
    mesh.position.set(x, y, z); mesh.scale.setScalar(s); mesh.renderOrder = 7; mesh.frustumCulled = false; this.group.add(mesh); return this;
  }
  /** A nested piece that moves on its own. */
  sub(x, y, z, build, tick) {
    const kit = new Kit(this.u, this.ctx); kit.group.position.set(x, y, z); build(kit); kit.finish(); this.group.add(kit.group);
    if (tick) this.ticks.push(t => tick(kit.group, t));
    return this;
  }
  finish() {
    const {body, core, edge} = this.ctx;
    for (const [list, material] of [[this.solids, body], [this.cores, core]]) if (list.length) this.group.add(new Mesh(merge(list), material));
    if (this.edge.length) this.group.add(lines(this.edge, edge));
    return this;
  }
}

function merge(list) {
  const out = new BufferGeometry();
  for (const [name, size] of [['position', 3], ['normal', 3], ['uv', 2]]) {
    const array = new Float32Array(list.reduce((n, g) => n + g.attributes.position.count * size, 0));
    let at = 0;
    for (const g of list) { if (g.attributes[name]) array.set(g.attributes[name].array, at); at += g.attributes.position.count * size; }
    out.setAttribute(name, new BufferAttribute(array, size));
  }
  return out;
}

const hexagon = r => { const s = new Shape(); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + Math.PI / 6; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } s.closePath(); return s; };
const {sin, cos, PI} = Math;
const SIDE = [0, PI / 2, 0];

// Each returns [height, radius], for labels, wires and light.
const kinds = {
  box(k, d) {
    const s = d.big || 1;
    k.block(1.06 * s, .1, 1.06 * s, 0, 0, 0, .15).block(.98 * s, .56 * s, .98 * s, 0, .14, 0, .14);
    const h = .14 + .56 * s, y = .14 + .28 * s;
    k.screen(d.screen || 1, .72 * s, .34 * s, 0, y, .492 * s).screen(d.screen || 1, .72 * s, .34 * s, .492 * s, y, 0, SIDE).icon(d.icon, .56 * s, 0, h + .012, 0);
    return [h, .56 * s];
  },
  disks(k, d) {
    for (let i = 0; i < 3; i++) k.rod(.52, .52, .2, 0, i * .27, 0, 48);
    k.rod(.4, .4, .72, 0, .02, 0, 32, {edges: 0, core: true}).icon(d.icon, .56, 0, .752, 0).halo(1.9, 0, .4, 0, .16);
    return [.76, .54];
  },
  phone(k, d) {
    k.sub(0, .06, 0, p => p.sheet(.6, 1.16, .07, 0, 0, 0, .1).screen(7, .52, 1.06, 0, .58, .006), g => { g.rotation.x = -.16; g.rotation.y = .22; });
    k.block(.5, .06, .34, 0, 0, 0, .1);
    d.marks.forEach((icon, i) => k.sub(i ? .74 : -.7, .5, .12, c => c.rod(.24, .24, .07, 0, -.035, 0, 40, {rot: [PI / 2, 0, 0]}).icon(icon, .3, 0, 0, .05, [0, 0, 0]),
      (g, t) => { g.position.y = .42 + sin(t * 1.2 + i * 2) * .05; g.rotation.y = .2; }));
    return [1.2, .5];
  },
  laptop(k) {
    k.block(1.36, .06, .9, 0, 0, .1, .09).block(1.1, .008, .42, 0, .06, -.02, .04);
    k.sub(0, .06, -.34, p => p.sheet(1.36, .86, .045, 0, 0, 0, .06).screen(2, 1.24, .74, 0, .43, .006), g => { g.rotation.x = -.26; });
    return [.95, .66];
  },
  desktop(k) {
    k.block(.62, .05, .36, -.15, 0, 0, .1).rod(.045, .045, .3, -.15, .05, -.03, 12, {edges: 0});
    k.sub(-.15, .3, 0, p => p.sheet(1.42, .86, .05, 0, 0, 0, .05).screen(6, 1.32, .76, 0, .43, .006));
    k.block(.3, .8, .62, .86, 0, 0, .06).screen(1, .16, .4, .86, .5, .312);
    return [1.18, .75];
  },
  core(k) {
    k.rod(.55, .72, .16, 0, 0, 0, 48).halo(4.2, 0, 1.05, 0, .55).beam(.2, 2.6, 0, 0, 0);
    k.sub(0, 1.05, 0, c => c.put(new IcosahedronGeometry(.36, 0), 0, 0, 0, {core: true, edges: 0}), (g, t) => { g.rotation.set(t * .5, t * .7, 0); g.position.y = 1.05 + sin(t * 1.1) * .04; });
    k.sub(0, 1.05, 0, c => c.put(new IcosahedronGeometry(.62, 0), 0, 0, 0, {solid: false}), (g, t) => { g.rotation.set(-t * .22, t * .3, 0); g.position.y = 1.05 + sin(t * 1.1) * .04; });
    for (const [r, a, s] of [[.82, 1.2, .42], [.94, .5, -.3]]) k.sub(0, 1.05, 0, c => { c.ring(r, 0); c.put(new SphereGeometry(.05, 12, 8), r, 0, 0, {core: true, edges: 0}); }, (g, t) => { g.rotation.set(a, 0, t * .1); g.rotateY(t * s); });
    return [2, .74];
  },
  hex(k, d) {
    k.put(extrude(hexagon(.68), .16, 1)).put(extrude(hexagon(.56), .42, 1), 0, .2, 0).icon(d.icon, .62, 0, .632, 0).halo(1.9, 0, .5, 0, .15);
    k.sub(0, .8, 0, c => c.ring(.5, 0), (g, t) => { g.position.y = .72 + sin(t * 1.3) * .06; });
    return [.9, .66];
  },
  bot(k, d, i) {
    k.rod(.2, .25, .06, 0, 0, 0, 32);
    k.sub(0, .4, 0, c => c.put(new OctahedronGeometry(.23, 0), 0, 0, 0).put(new OctahedronGeometry(.11, 0), 0, .0, 0, {core: true, edges: 0}).put(new SphereGeometry(.045, 10, 8), 0, .3, 0, {core: true, edges: 0}).ring(.3, 0),
      (g, t) => { g.position.y = .42 + sin(t * 1.6 + i * 1.7) * .06; g.rotation.y = t * .6 + i; });
    k.halo(1.1, 0, .42, 0, .22);
    return [.8, .3];
  },
  library(k) {
    k.block(1.05, .07, .62, 0, 0, 0, .08);
    [.78, .9, .7, .95, .82, .74].forEach((h, i) => k.block(.1, h, .46, -.4 + i * .145, .08, 0, .02, {rot: [0, 0, i === 5 ? -.17 : 0]}));
    k.halo(2, 0, .5, 0, .2);
    return [1.06, .56];
  },
  cards(k, d) {
    for (let i = 0; i < 4; i++) k.sub(0, 0, 0, c => { c.sheet(.52, .62, .03, 0, 0, 0, .05); if (i) c.screen(2, .42, .5, 0, .31, .006); else c.icon(d.icon, .36, 0, .31, .008, [0, 0, 0]); }, (g, t) => { g.position.set(-.1 + i * .09, .1 + i * .08 + sin(t * 1.2 + i) * .015, .2 - i * .15); g.rotation.x = -.15; });
    k.block(.76, .05, .72, 0, 0, 0, .08);
    return [.98, .42];
  },
  socket(k, d) {
    // A hub with four services plugged in
    k.block(.62, .34, .62, 0, 0, 0, .1).icon(d.icon, .42, 0, .352, 0).halo(1.8, 0, .4, 0, .2);
    [[-.5, -.42], [.5, -.42], [-.5, .42], [.5, .42]].forEach(([x, z], i) => {
      k.edge.push(x * .6, .16, z * .6, x, .16, z);
      k.sub(x, .16, z, c => c.block(.22, .22, .22, 0, -.11, 0, .04, {core: i === 1}), (g, t) => { const p = Math.max(0, sin(t * .8 + i * 1.6)); g.position.x = x * (1 + p * .14); g.position.z = z * (1 + p * .14); });
    });
    return [.62, .56];
  },
  lens(k) {
    // A magnifier that passes over tiles of text
    k.block(1.1, .06, .8, 0, 0, 0, .1);
    for (let i = 0; i < 6; i++) k.block(.24, .05, .24, -.34 + (i % 3) * .34, .06, -.18 + Math.floor(i / 3) * .36, .04, {core: i === 4});
    k.sub(0, .62, 0, c => {
      const s = new Shape(); s.absarc(0, 0, .34, 0, PI * 2); const hole = new Shape(); hole.absarc(0, 0, .27, 0, PI * 2, true); s.holes.push(hole);
      c.put(new ExtrudeGeometry(s, {depth: .07, bevelEnabled: false, curveSegments: 28})).rod(.04, .05, .36, .36, -.54, .035, 14, {rot: [0, 0, PI / 4]}).halo(1, 0, 0, 0, .35);
    }, (g, t) => { g.position.set(sin(t * .7) * .2, .62 + cos(t * .9) * .03, .04); });
    return [1.02, .5];
  },
  clock(k, d) {
    k.block(.8, .08, .5, 0, 0, 0, .12).halo(1.9, 0, .68, 0, .16);
    k.rod(.56, .56, .14, 0, .6, 0, 56, {rot: [PI / 2, 0, 0]});
    k.sub(0, .67, .075, c => { c.ring(.46, 0, 'z'); for (let i = 0; i < 12; i++) { const a = i * PI / 6; c.edge.push(cos(a) * .4, sin(a) * .4, 0, cos(a) * .45, sin(a) * .45, 0); } c.put(new SphereGeometry(.04, 12, 8), 0, 0, 0, {core: true, edges: 0}); });
    for (const [length, speed, w] of [[.36, .9, .03], [.24, .075, .045]]) k.sub(0, .67, .09, c => c.put(new BoxGeometry(w, length, .02).translate(0, length / 2, 0), 0, 0, 0, {core: true, edges: 0}), (g, t) => { g.rotation.z = .8 - t * speed; });
    k.icon(d.icon, .3, 0, .09, .15);
    return [1.26, .56];
  },
  cloud(k) {
    const s = new Shape(); s.moveTo(-.62, 0); s.lineTo(.6, 0); s.absarc(.6, .27, .27, -PI / 2, PI * .42); s.absarc(.2, .6, .36, -PI * .02, PI * .86); s.absarc(-.3, .46, .24, PI * .42, PI * .98); s.absarc(-.62, .24, .24, PI * .62, PI * 1.5);
    k.block(1.1, .06, .5, 0, 0, 0, .12).halo(2.4, 0, .6, 0, .16);
    k.sub(0, .2, -.1, c => c.put(new ExtrudeGeometry(s, {depth: .24, bevelEnabled: false, curveSegments: 14}), 0, 0, 0, {edges: 40}).screen(1, .8, .2, 0, .24, .246), (g, t) => { g.position.y = .2 + sin(t * 1.1) * .03; });
    return [1.25, .72];
  },
  kanban(k) {
    // Three columns. One card moves along them
    k.block(2.3, .1, .8, 0, 0, 0, .12).halo(2.6, 0, .5, .1, .13);
    k.sub(0, .12, -.05, c => {
      c.sheet(2.1, 1.02, .05, 0, 0, 0, .06);
      for (let i = 0; i < 3; i++) {
        const x = -.66 + i * .66;
        c.sheet(.58, .86, .012, x, .08, .014, .04, {solid: false}).block(.3, .035, .02, x - .1, .85, .02, 0, {core: true, edges: 0});
        for (let j = 0; j < [3, 1, 2][i]; j++) c.block(.46, .13, .035, x, .63 - j * .19, .025, 0);
      }
      c.sub(0, 0, .04, m => m.block(.46, .13, .05, 0, 0, 0, 0, {core: true}), (g, t) => { const p = t * .22 % 2, q = Math.min(1, Math.max(0, (p % 1 - .55) / .3)), e = q * q * (3 - 2 * q); g.position.set(-.66 + (Math.floor(p) + e) * .66, (p < 1 ? .06 + e * .38 : .44 - e * .19) + .0, .05 + sin(e * PI) * .12); });
    }, g => { g.rotation.x = -.1; });
    return [1.12, .95];
  },
  pipeline(k, d) {
    // Three stages, with a build running through
    k.block(1.9, .14, .95, 0, 0, 0, .16).sub(0, .14, -.3, c => c.sheet(.78, .78, .06, 0, 0, 0, .1).icon(d.icon, .56, 0, .39, .008, [0, 0, 0]));
    k.edge.push(-.6, .2, .22, .6, .2, .22);
    for (let i = 0; i < 3; i++) k.rod(.16, .16, .1, -.62 + i * .62, .14, .22, 32);
    k.sub(0, .3, .22, c => c.put(new SphereGeometry(.09, 16, 12), 0, 0, 0, {core: true, edges: 0}).halo(.9, 0, 0, 0, .8), (g, t) => { const p = t * .45 % 3, q = Math.min(1, (p % 1) / .45), e = q * q * (3 - 2 * q); g.position.x = -.62 + Math.min(2, Math.floor(p) - 1 + e) * .62; g.scale.setScalar(p < 1 ? Math.max(.001, e) : 1); if (p < 1) g.position.x = -.62; });
    k.halo(2.2, 0, .5, 0, .16);
    return [1, .85];
  },
  rack(k) {
    // CarePath's own scene, in miniature
    for (const [i, color] of ['#60e0d9', '#ffc46b', '#b9a2ff'].entries()) k.tint(color, c => {
      const y = .92 - i * .42;
      c.block(1.3, .04, .7, 0, y, 0, .1);
      for (let j = 0; j < 3; j++) c.block(.2, .16, .2, -.4 + j * .4, y + .04, 0, .03, {core: j === i});
    });
    for (const x of [-.75, .75]) for (const z of [-.45, .45]) k.edge.push(x, 0, z, x, 1.3, z);
    for (const y of [0, 1.3]) for (const s of [-1, 1]) k.edge.push(-.75, y, s * .45, .75, y, s * .45, s * .75, y, -.45, s * .75, y, .45);
    k.halo(2.2, 0, .6, 0, .12);
    return [1.34, .8];
  },
  people(k) {
    for (const [x, z, s] of [[-.46, -.12, .82], [.46, -.12, .82], [0, .2, 1]]) k.rod(.12 * s, .27 * s, .5 * s, x, 0, z, 32).put(new SphereGeometry(.16 * s, 24, 16), x, .7 * s, z, {edges: 0, core: true});
    k.halo(2, 0, .5, 0, .13);
    return [.95, .62];
  },
  console(k) {
    k.block(2.5, .1, .8, 0, 0, 0, .12);
    for (const [x, a, m] of [[-.84, .42, 1], [0, 0, 6], [.84, -.42, 2]]) k.sub(x, .12, a ? .1 : -.05, c => c.sheet(.8, .62, .05, 0, 0, 0, .05).screen(m, .72, .54, 0, .31, .006), g => { g.rotation.set(-.12, a, 0, 'YXZ'); });
    k.halo(2.6, 0, .4, .1, .13);
    return [.82, 1];
  },
  chart(k) {
    k.block(2.5, .08, .7, 0, 0, .1, .12);
    k.sub(0, .1, -.05, c => c.sheet(2.3, 1.22, .06, 0, 0, 0, .08).tint('#60e0d9', t => t.screen(3, 2.14, 1.06, 0, .61, .006)), g => { g.rotation.x = -.1; });
    return [1.4, 1];
  },
  pulse(k) {
    k.block(2.5, .08, .7, 0, 0, .1, .12);
    k.sub(0, .1, -.05, c => c.sheet(2.3, 1.22, .06, 0, 0, 0, .08).tint('#60e0d9', t => t.screen(4, 2.14, 1.06, 0, .61, .006)), g => { g.rotation.x = -.1; });
    return [1.4, 1];
  },
  voxels(k) {
    const s = .29, map = ['22211000', '32221100', '22211111', '22111121', '12111222', '11001122'];
    map.forEach((row, j) => [...row].forEach((c, i) => { const h = +c * .15 + .05; if (+c) k.block(s, h, s, (i - 3.5) * s, 0, (j - 2.5) * s, 0, {edges: +c > 1 ? 28 : 0}); }));
    k.put(new BoxGeometry(s * 8, .06, s * 6).translate(0, .03, 0), 0, 0, 0);
    // The house that Pip built, a tree, and Pip
    k.tint('#dcebf5', h => h.block(.6, .36, .5, .12, .2, .02, 0).put(new CylinderGeometry(0, .5, .32, 4), .12, .72, .02, {rot: [0, PI / 4, 0]}));
    k.tint('#ffc46b', h => h.screen(1, .14, .17, -.02, .37, .273).screen(1, .14, .17, .26, .37, .273));
    k.block(.08, .3, .08, -.72, .5, -.3, 0).block(.62, .22, .62, -.72, .72, -.3, 0).block(.38, .2, .38, -.72, .94, -.3, 0);
    k.sub(.8, 1, .5, c => c.tint('#ffc46b', p => p.put(new SphereGeometry(.13, 20, 14), 0, 0, 0, {core: true, edges: 0}).block(.3, .04, .3, 0, -.2, 0, .1).block(.22, .04, .22, 0, .15, 0, .1).halo(1.5, 0, 0, 0, .75)), (g, t) => { g.position.y = .98 + sin(t * 1.4) * .07; g.position.x = .8 + sin(t * .6) * .08; });
    return [1.35, 1];
  },
  node(k, d) {
    k.put(extrude(hexagon(.86), .1, 1)).put(extrude(hexagon(.74), .5, 1), 0, .14, 0).icon(d.icon, .78, 0, .655, 0).halo(2.5, 0, .5, 0, .22);
    k.sub(0, .4, 0, c => { c.ring(.95, 0); for (let i = 0; i < 3; i++) c.put(new SphereGeometry(.05, 12, 8), cos(i * 2.094) * .95, 0, sin(i * 2.094) * .95, {core: true, edges: 0}); }, (g, t) => { g.rotation.y = t * .5; });
    return [.72, .8];
  },
  dash(k) {
    k.block(.7, .06, .42, 0, 0, 0, .1).sub(0, .08, 0, c => c.sheet(.82, .66, .05, 0, 0, 0, .05).screen(6, .74, .58, 0, .33, .006), g => { g.rotation.x = -.14; });
    return [.8, .42];
  },
  splitter(k) {
    k.rod(.5, .62, .12, 0, 0, 0, 48).halo(2.4, 0, .62, 0, .3);
    k.sub(0, .66, 0, c => c.put(new OctahedronGeometry(.4, 0), 0, 0, 0, {edges: 10}).put(new OctahedronGeometry(.18, 0), 0, 0, 0, {core: true, edges: 0}), (g, t) => { g.rotation.y = t * .5; });
    for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; k.put(new SphereGeometry(.07, 14, 10), cos(a) * .52, .2, sin(a) * .52, {core: i === 0, edges: 0}); }
    return [1.16, .6];
  },
  orb(k) {
    k.rod(.48, .62, .14, 0, 0, 0, 48).halo(3.4, 0, .86, 0, .5);
    k.sub(0, .86, 0, c => c.put(new IcosahedronGeometry(.5, 1), 0, 0, 0, {edges: 5}), (g, t) => { g.rotation.set(t * .13, t * .2, 0); });
    k.sub(0, .86, 0, c => { c.ring(.72, 0); c.put(new SphereGeometry(.055, 12, 8), .72, 0, 0, {core: true, edges: 0}); }, (g, t) => { g.rotation.set(.45, 0, .2); g.rotateY(t * .8); });
    return [1.45, .62];
  },
  globe(k) {
    k.rod(.3, .4, .06, 0, 0, 0, 40);
    k.sub(0, .62, 0, c => { c.put(new SphereGeometry(.44, 32, 20), 0, 0, 0, {edges: 0}).ring(.45, 0).ring(.45, 0, 'z').ring(.45, 0, 'x'); for (const y of [-.24, .24]) c.ring(.385, y); }, (g, t) => { g.rotation.y = t * .3; });
    return [1.1, .45];
  },
  cdn(k) {
    k.rod(.62, .7, .08, 0, 0, 0, 48);
    k.sub(0, .5, 0, c => { c.put(extrude(hexagon(.3), .3, 1), 0, -.15, 0); for (let i = 0; i < 6; i++) { const a = i * PI / 3; c.block(.2, .2, .2, cos(a) * .66, -.1, sin(a) * .66, .04); c.edge.push(cos(a) * .3, 0, sin(a) * .3, cos(a) * .56, 0, sin(a) * .56); } }, (g, t) => { g.rotation.y = t * .16; });
    return [.8, .7];
  },
  bucket(k, d) { k.rod(.5, .36, .7, 0, 0, 0, 48).ring(.44, .7).icon(d.icon, .5, 0, .712, 0); return [.74, .46]; },
  balancer(k) {
    k.block(1.05, .1, 1.05, 0, 0, 0, .15).put(new CylinderGeometry(.5, .5, .5, 3), 0, .4, 0, {rot: [0, PI / 2, 0]}).halo(1.6, 0, .5, 0, .2);
    for (const [x, z, c] of [[-.38, 0, 1], [.36, .34, 1], [.36, -.34, 1]]) k.put(new SphereGeometry(.075, 14, 10), x, .72, z, {core: !!c, edges: 0});
    k.edge.push(-.38, .72, 0, .36, .72, .34, -.38, .72, 0, .36, .72, -.34);
    return [.85, .56];
  },
  temporal(k) {
    // A ring of saved steps with a gate. A lit step runs around it, and stops at the gate while a person decides
    k.block(1.7, .1, .8, 0, 0, 0, .2).halo(2.8, 0, .95, 0, .2);
    const R = .68, y = .98;
    k.sub(0, y, 0, c => {
      const s = new Shape(); s.absarc(0, 0, R + .14, 0, PI * 2);
      const hole = new Shape(); hole.absarc(0, 0, R - .14, 0, PI * 2, true); s.holes.push(hole);
      c.put(new ExtrudeGeometry(s, {depth: .1, bevelEnabled: false, curveSegments: 40}).translate(0, 0, -.13));
      for (let i = 0; i < 12; i++) { const a = i * PI / 6 + PI / 12; c.put(new SphereGeometry(.055, 12, 8), cos(a) * R, sin(a) * R, 0, {edges: 0, core: true}); }
      c.block(.05, .46, .3, .13, R - .2, 0, .02).block(.05, .46, .3, -.13, R - .2, 0, .02);
    });
    k.sub(0, y, 0, c => c.put(new SphereGeometry(.11, 18, 12), 0, 0, 0, {core: true, edges: 0}).halo(1.2, 0, 0, 0, .9), (g, t) => {
      const held = k.ctx.state.held, a = held ? PI / 2 : PI / 2 - t * .9; g.position.set(cos(a) * R, y + sin(a) * R, 0); g.scale.setScalar(held ? 1.15 + sin(t * 4) * .2 : 1);
    });
    k.icon('si-temporal', .5, 0, y, .02, [0, 0, 0]);
    return [1.95, .85];
  },
  chip(k) {
    k.block(1.2, .1, 1.2, 0, 0, 0, .12).block(.86, .2, .86, 0, .14, 0, .08);
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const p = -.3 + i * .15; k.block(.05, .05, .16, p, .16, s * .52, .01, {edges: 0}).block(.16, .05, .05, s * .52, .16, p, .01, {edges: 0}); }
    k.sub(0, .72, 0, c => c.put(new BoxGeometry(.34, .34, .34)).put(new BoxGeometry(.17, .17, .17), 0, 0, 0, {core: true, edges: 0}), (g, t) => { if (!k.ctx.state.off) g.rotation.set(t * .7, t * .9, 0); g.position.y = k.ctx.state.off ? .54 : .74 + sin(t * 1.5) * .04; });
    k.halo(1.9, 0, .7, 0, .35);
    return [1.02, .62];
  },
  kafka(k, d) {
    // Three topics as rails, with messages moving along
    k.block(1.75, .1, 1.3, 0, 0, 0, .16);
    for (let j = 0; j < 3; j++) {
      const z = -.4 + j * .4;
      k.block(1.6, .04, .3, 0, .12, z, .06, {edges: 0}); k.edge.push(-.8, .165, z + .15, .8, .165, z + .15);
      for (let i = 0; i < 5; i++) k.sub(0, .19, z, c => c.block(.2, .16, .2, 0, 0, 0, .03, {core: (i + j) % 3 === 0, edges: (i + j) % 3 ? 28 : 0}), (g, t) => { const p = (t * (.09 + j * .025) + i / 5) % 1; g.position.x = -.68 + p * 1.36; g.scale.setScalar(Math.min(1, p * 9, (1 - p) * 9) || .001); });
    }
    return [.8, .82];
  },
  airflow(k) {
    k.block(.95, .1, .8, 0, 0, 0, .16).rod(.035, .05, .95, 0, .1, -.12, 12, {edges: 0}).halo(1.9, 0, 1, 0, .2);
    k.sub(0, 1.05, 0, c => {
      for (let i = 0; i < 4; i++) {
        const s = new Shape(); s.moveTo(0, 0); s.quadraticCurveTo(.1, .42, .56, .5); s.quadraticCurveTo(.5, .12, 0, 0);
        c.put(new ExtrudeGeometry(s, {depth: .05, bevelEnabled: false, curveSegments: 8}), 0, 0, 0, {rot: [0, 0, i * PI / 2], edges: 40});
      }
      c.put(new SphereGeometry(.09, 16, 12), 0, 0, .03, {core: true, edges: 0});
    }, (g, t) => { g.rotation.z = -t * .9; });
    return [1.75, .55];
  },
  tiles(k, d) {
    for (let i = 0; i < 4; i++) k.sub(0, .04 + i * .2, 0, c => c.block(.96 - i * .07, .09, .96 - i * .07, 0, 0, 0, .1), (g, t) => { g.position.y = .02 + i * (.19 + .012 * sin(t * 1.2)); g.rotation.y = i * .0; });
    k.sub(0, .72, 0, c => c.icon(d.icon, .5, 0, 0, 0), (g, t) => { g.position.y = .125 + 3 * (.19 + .012 * sin(t * 1.2)); });
    k.halo(1.7, 0, .4, 0, .18);
    return [.8, .52];
  },
  switches(k, d) {
    k.block(2, .26, .95, 0, 0, 0, .14).icon(d.icon, .46, -.68, .272, 0);
    for (let i = 0; i < 3; i++) {
      const x = -.14 + i * .4;
      k.block(.2, .02, .58, x, .27, 0, .09);
      k.sub(x, .3, 0, c => c.block(.17, .13, .22, 0, 0, 0, .05, {core: true}), g => { g.position.z = -.16; });
    }
    return [.5, .9];
  },
  crates(k) {
    for (const [x, y, z] of [[-.3, 0, .1], [.3, 0, .1], [0, 0, -.4], [0, .47, -.08]]) k.block(.5, .42, .5, x, y, z, .04).screen(1, .32, .14, x, y + .21, z + .253);
    return [.92, .6];
  },
  vault(k, d) {
    k.block(1, .62, .86, 0, 0, 0, .14).icon(d.icon, .5, 0, .632, 0);
    k.sub(0, .32, .432, c => c.ring(.2, 0, 'z').ring(.13, 0, 'z').put(new SphereGeometry(.05, 12, 8), 0, 0, 0, {core: true, edges: 0}));
    return [.66, .55];
  },
  sheets(k, d) {
    k.block(1.05, .08, .7, 0, 0, 0, .12);
    for (let i = 0; i < 3; i++) k.sub(0, 0, 0, c => { c.sheet(.8, .72, .03, 0, 0, 0, .05); if (d.icon && !i) c.icon(d.icon, .48, 0, .36, .008, [0, 0, 0]); else c.screen(2, .7, .62, 0, .36, .006); }, g => { g.position.set(-.1 + i * .1, .1, .2 - i * .19); g.rotation.x = -.12; });
    return [.86, .52];
  },
};

/** One part, with a copy of its machine at each of its positions. */
export function buildPart(sh, def, redraw) {
  const u = partUniforms(sh, def.color);
  u.uGhost.value = def.ghost ? 1 : 0; u.uShuffle = {value: 0};
  const state = {held: false, off: false}, ticks = [];
  const spots = Array.isArray(def.at[0]) ? def.at : [def.at];
  let height = 1, radius = .5;
  // The copies share everything but their heat, so that one of them can light up alone
  const copies = spots.map((at, i) => {
    const own = {...u, uHot: {value: 0}, uDim: {value: 0}};
    const edge = lineMaterial(sh, new Color(def.color).lerp(new Color('#ffffff'), .62), {width: 1.05, alpha: .85, dash: def.ghost ? .13 : 0});
    const kit = new Kit(own, {body: bodyMaterial(own, !!def.ghost), core: coreMaterial(own), edge, ticks, state, redraw});
    [height, radius] = kinds[def.kind](kit, def, i);
    kit.finish();
    return {group: kit.group, u: own, edge: edge.uniforms, hot: 0, dim: 0};
  });
  return {u, copies, height, radius, ticks, state};
}

/** The glass wall of a round frame: one unit wide and high, bright only where it curves away. */
export const glassJar = (sh, color) => {
  const mesh = new Mesh(new CylinderGeometry(1, 1, 1, 72, 1, true).translate(0, .5, 0), new ShaderMaterial({
    uniforms: {...sh, uColor: {value: new Color(color)}, uAlpha: {value: 0}}, transparent: true, depthWrite: false, side: DoubleSide, ...ADD, vertexShader: LIT_VERT,
    fragmentShader: `uniform vec3 uColor;uniform float uAlpha;varying vec3 vN,vP;varying vec2 vUv;
void main(){vec3 V=cameraPosition-vP;V.y=0.;float f=pow(1.-abs(dot(normalize(vN),normalize(V))),3.);gl_FragColor=vec4(uColor,(f*.2+.012)*uAlpha*(.55+.45*vUv.y));}`}));
  mesh.renderOrder = 2; mesh.frustumCulled = false;
  return mesh;
};

/** Slow dust and a dotted floor, for depth. */
export function atmosphere(sh) {
  const group = new Group(), n = 170, p = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) p.set([(Math.random() - .5) * 26, (Math.random() - .5) * 15, (Math.random() - .5) * 18], i * 3);
  const dust = new BufferGeometry(); dust.setAttribute('position', new BufferAttribute(p, 3));
  const points = new Points(dust, new ShaderMaterial({uniforms: sh, transparent: true, depthWrite: false, ...ADD,
    vertexShader: `uniform float uTime,uPx;varying float vA;void main(){vec3 q=position;q.y+=sin(uTime*.13+position.x*3.)*.5;q.x+=cos(uTime*.1+position.z*2.)*.4;vec4 m=modelViewMatrix*vec4(q,1.);gl_Position=projectionMatrix*m;gl_PointSize=(1.2+fract(position.x*7.)*1.6)*uPx;vA=.12+.3*fract(position.z*5.);}`,
    fragmentShader: `varying float vA;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(.6,.85,.95,vA*smoothstep(.5,.1,d));}`}));
  points.frustumCulled = false;
  const floor = new Mesh(new PlaneGeometry(60, 60).rotateX(-PI / 2), new ShaderMaterial({uniforms: {...sh, uReach: {value: 9}}, transparent: true, depthWrite: false, ...ADD,
    vertexShader: `varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform float uReach;varying vec3 vP;void main(){float r=length(vP.xz*vec2(.8,1.))/uReach;vec2 q=vP.xz*1.1,g=abs(fract(q)-.5),w=fwidth(q);float a=max(w.x,w.y);
float d=smoothstep(.045+a,.045,length(.5-g))*.35*(1.-smoothstep(.1,.5,a));float fade=exp(-r*r*2.2);gl_FragColor=vec4(vec3(.38,.75,.85)*(d+.085*exp(-r*r*5.))*fade,1.);}`}));
  floor.renderOrder = -5; points.renderOrder = -4;
  group.add(floor, points);
  return {group, floor};
}
