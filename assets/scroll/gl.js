// Draws the strands. Every form a strand can take is one row of a texture, so a frame costs one draw call
// and the CPU only says, for each strand, which two rows it is between and how far along it is.

const VERTEX = `#version 300 es
precision highp float;
precision highp sampler2D;
uniform sampler2D rows;    // x, y, wobble, brightness for each point of each form
uniform sampler2D state;   // per strand: row A, row B, progress, pulse style, then a second row with the brightness in flight
uniform vec2 view;         // canvas size in CSS pixels
uniform float top;         // page position of the canvas's top edge
uniform float time;
uniform float energy;      // how fast the visitor is scrolling, 0 to 1
uniform float points;
uniform float strands;
uniform float dpr;
out float across;
out float glow;
out float half_px;
out vec4 tint;

float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }

vec4 place(int j, vec4 s, float lit, float h, float h2) {
  float t = float(j) / (points - 1.);
  vec4 a = texelFetch(rows, ivec2(j, int(s.x)), 0);
  vec4 b = texelFetch(rows, ivec2(j, int(s.y)), 0);
  // The head leaves first and the tail follows, so a strand is pulled from one form into the next.
  float q = clamp(s.z * 1.55 - (1. - t) * .55, 0., 1.);
  q = q * q * (3. - 2. * q);
  float fly = 4. * q * (1. - q);
  vec2 way = b.xy - a.xy;
  float far = min(length(way), 900.);
  vec2 side = vec2(-way.y, way.x) / max(length(way), 1.);
  vec2 pos = mix(a.xy, b.xy, q);
  pos += side * fly * far * ((h - .5) * .3 + .1 * sin(t * 5. + h2 * 6.3 + time * .5));
  float wobble = mix(a.z, b.z, q);
  float loose = max(wobble, 0.) * (1. + energy * .9) + fly * 7.;
  pos += loose * vec2(
    sin(t * (6. + h * 8.) + time * (.35 + h2 * .5) + h * 40.) * .4,
    sin(t * (6. + h2 * 11.) - time * (.3 + h * .6) + h2 * 40.));
  // A negative wobble is one wave that every strand shares.
  pos.y += min(wobble, 0.) * sin(t * 18.85 - time * 1.1) * (1. + energy);
  return vec4(pos, mix(a.w, b.w, q) * mix(1., lit, fly), t);
}

void main() {
  int j = gl_VertexID >> 1;
  float edge = float(gl_VertexID & 1) * 2. - 1.;
  float n = float(gl_InstanceID);
  float h = hash(n + 1.), h2 = hash(n + 91.);
  vec4 s = texelFetch(state, ivec2(gl_InstanceID, 0), 0);
  float lit = texelFetch(state, ivec2(gl_InstanceID, 1), 0).x;
  int last = int(points) - 1;
  vec4 here = place(j, s, lit, h, h2);
  vec2 before = place(max(j - 1, 0), s, lit, h, h2).xy;
  vec2 after = place(min(j + 1, last), s, lit, h, h2).xy;
  vec2 dir = after - before;
  float len = length(dir);
  dir = len > .001 ? dir / len : vec2(1., 0.);

  float width = 3.4 + 1.6 * step(.86, h2);
  vec2 pos = here.xy + vec2(-dir.y, dir.x) * edge * width - vec2(0., top);
  gl_Position = vec4(pos.x / view.x * 2. - 1., 1. - pos.y / view.y * 2., 0., 1.);

  float t = here.w;
  float bead = abs(fract(t * 1.5 - time * (.07 + h * .07) + h2) - .5);
  float beads = exp(-bead * bead * 900.) * 1.9;
  float ring = abs(fract(n / strands * 1.6 - time * .22) - .5);
  float rings = exp(-ring * ring * 60.) * 1.5;
  glow = here.z * (1. + mix(beads, rings, s.w) + energy * .35);
  vec3 teal = mix(vec3(.13, .52, .58), vec3(.55, .98, .94), h * h);
  vec3 color = h2 < .11 ? vec3(.73, .64, 1.) : h2 < .2 ? vec3(1., .77, .42) : h2 > .93 ? vec3(.94, .97, 1.) : teal;
  tint = vec4(color, 1.);
  across = edge * width;
  half_px = .5 / dpr;
}`;

const FRAGMENT = `#version 300 es
precision mediump float;
in float across;
in float glow;
in float half_px;
in vec4 tint;
uniform float fade;
out vec4 color;
void main() {
  float d = abs(across);
  float core = 1. - smoothstep(.45 - half_px, .45 + half_px * 2., d);
  float halo = max(0., 1. - d / 3.4);
  color = vec4(tint.rgb * (core * .82 + halo * halo * .2) * glow * fade, 0.);
  color.a = max(color.r, max(color.g, color.b));
}`;

export function createRenderer(canvas, strands, points) {
  const gl = canvas.getContext('webgl2', {alpha: true, antialias: false, depth: false, powerPreference: 'high-performance'});
  if (!gl) return;
  const shader = (type, source) => {
    const made = gl.createShader(type);
    gl.shaderSource(made, source);
    gl.compileShader(made);
    return made;
  };
  const program = gl.createProgram();
  gl.attachShader(program, shader(gl.VERTEX_SHADER, VERTEX));
  gl.attachShader(program, shader(gl.FRAGMENT_SHADER, FRAGMENT));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) || 'The strands could not be drawn');
  gl.useProgram(program);
  const at = Object.fromEntries(['rows', 'state', 'view', 'top', 'time', 'energy', 'points', 'strands', 'dpr', 'fade']
    .map(name => [name, gl.getUniformLocation(program, name)]));
  const texture = unit => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const side of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, side, gl.NEAREST);
  };
  texture(0);
  texture(1);
  gl.bindVertexArray(gl.createVertexArray());
  gl.uniform1i(at.rows, 0);
  gl.uniform1i(at.state, 1);
  gl.uniform1f(at.points, points);
  gl.uniform1f(at.strands, strands);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE);
  gl.clearColor(0, 0, 0, 0);

  return {
    gl,
    resize(width, height, dpr) {
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(at.view, width, height);
      gl.uniform1f(at.dpr, dpr);
    },
    load(data) {
      gl.activeTexture(gl.TEXTURE0);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, points, data.length / points / 4, 0, gl.RGBA, gl.FLOAT, data);
    },
    draw({state, top, time, energy = 0, fade = 1}) {
      gl.activeTexture(gl.TEXTURE1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, strands, 2, 0, gl.RGBA, gl.FLOAT, state);
      gl.uniform1f(at.top, top);
      gl.uniform1f(at.time, time);
      gl.uniform1f(at.energy, energy);
      gl.uniform1f(at.fade, fade);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, points * 2, strands);
    }
  };
}
