// The dots behind the page: one endless lattice, seen by the same camera that moves the page's elements.
// Plain WebGL, two draw calls, nothing drawn unless the camera moves. While it moves, each dot also leaves a short
// streak towards where it was a moment ago, like film exposed for longer.

const VERTEX = `
attribute vec4 cell;
uniform mat4 view, before;
uniform vec2 centreBefore;
uniform vec3 base;
uniform float gap, focal, far, dpr, size;
uniform vec2 screen, centre;
varying float light;
varying float tint;
void main() {
  vec4 world = vec4(base + cell.xyz * gap, 1.);
  vec3 p = (view * world).xyz;
  vec2 middle = centre;
  if (cell.w > .5) {
    p = (before * world).xyz;
    middle = centreBefore;
  }
  float near = max(p.z, 1.);
  vec2 at = middle + focal * p.xy / near;
  gl_Position = vec4(at.x / screen.x * 2. - 1., 1. - at.y / screen.y * 2., 0., 1.);
  if (p.z < 40.) gl_Position = vec4(9., 9., 0., 1.);
  float wide = size * focal / near;
  gl_PointSize = clamp(wide, 1.5, 9.) * dpr;
  light = (1. - smoothstep(far * .25, far, p.z)) * smoothstep(40., 420., p.z) * min(1., wide / 1.5 + .25);
  tint = 1. - smoothstep(0., far * .6, p.z);
}`;

const FRAGMENT = `
precision mediump float;
varying float light;
varying float tint;
uniform float alpha, soft, streak;
uniform highp float dpr;
uniform vec4 window_;
uniform highp float height;
void main() {
  float a = light * alpha;
  if (streak < .5) a *= 1. - smoothstep(.55, 1., length(gl_PointCoord - .5) * 2.);
  highp vec2 at = vec2(gl_FragCoord.x, height - gl_FragCoord.y) / dpr;
  vec2 edge = min(at - window_.xy, window_.zw - at);
  a *= smoothstep(0., 1., min(edge.x, edge.y) + .5) * (1. - soft) + soft;
  gl_FragColor = vec4(mix(vec3(.17, .35, .45), vec3(.38, .88, .85), tint) * a, a);
}`;

export function createSpace({gap = 210, across = 26, deep = 20} = {}) {
  const canvas = document.createElement('canvas');
  canvas.className = 'space';
  canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl', {alpha: true, antialias: false, powerPreference: 'low-power'});
  if (!gl) return null;

  let program, uniforms, count, cell;
  const setup = () => {
    program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.warn(gl.getProgramInfoLog(program));
      return false;
    }
    gl.useProgram(program);
    uniforms = Object.fromEntries(['view', 'base', 'gap', 'focal', 'far', 'dpr', 'size', 'screen', 'centre', 'alpha', 'soft', 'window_', 'height', 'before', 'centreBefore', 'streak']
      .map(name => [name, gl.getUniformLocation(program, name)]));
    // A cube of cells around the camera works for every direction it can look in.
    const cells = [];
    const half = across / 2;
    for (let x = -half; x < half; x++) for (let y = -half; y < half; y++) for (let z = -half; z < half; z++) cells.push([x, y, z]);
    count = cells.length;
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(cells.flatMap(at => [...at, 0, ...at, 1])), gl.STATIC_DRAW);
    cell = gl.getAttribLocation(program, 'cell');
    gl.enableVertexAttribArray(cell);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    return true;
  };
  if (!setup()) return null;

  let width = 0, height = 0, dpr = 1, lost = false;
  canvas.addEventListener('webglcontextlost', event => { event.preventDefault(); lost = true; });
  canvas.addEventListener('webglcontextrestored', () => { lost = !setup(); width = 0; });

  return {
    canvas,
    resize() {
      const ratio = Math.min(devicePixelRatio || 1, 2);
      const {clientWidth, clientHeight} = canvas;
      if (clientWidth === width && clientHeight === height && ratio === dpr) return;
      [width, height, dpr] = [clientWidth, clientHeight, ratio];
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
    },
    // `at` is the camera's position, `look` the direction it faces, `frame` an optional rectangle that holds the dots.
    draw({view, at, look, centre, focal, alpha = 1, frame, frameAmount = 0, before, centreBefore, speed = 0}) {
      if (lost || !width) return;
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      if (alpha <= .004) return;
      const reach = gap * deep / 2;
      const base = at.map((value, axis) => Math.floor((value + look[axis] * reach * .8) / gap) * gap + gap / 2);
      gl.uniformMatrix4fv(uniforms.view, false, view);
      gl.uniform3fv(uniforms.base, base);
      gl.uniform1f(uniforms.gap, gap);
      gl.uniform1f(uniforms.focal, focal);
      gl.uniform1f(uniforms.far, gap * deep);
      gl.uniform1f(uniforms.dpr, dpr);
      gl.uniform1f(uniforms.size, 3.4);
      gl.uniform2f(uniforms.screen, width, height);
      gl.uniform2fv(uniforms.centre, centre);
      gl.uniform1f(uniforms.alpha, alpha);
      gl.uniform1f(uniforms.soft, 1 - frameAmount);
      gl.uniform4fv(uniforms.window_, frame || [0, 0, width, height]);
      gl.uniform1f(uniforms.height, canvas.height);
      gl.uniform1f(uniforms.streak, 0);
      gl.vertexAttribPointer(cell, 4, gl.FLOAT, false, 32, 0);
      gl.drawArrays(gl.POINTS, 0, count);
      if (!before || speed < .02) return;
      gl.uniformMatrix4fv(uniforms.before, false, before);
      gl.uniform2fv(uniforms.centreBefore, centreBefore);
      gl.uniform1f(uniforms.streak, 1);
      gl.uniform1f(uniforms.alpha, alpha * Math.min(.45, speed));
      gl.vertexAttribPointer(cell, 4, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.LINES, 0, count * 2);
    }
  };
}
