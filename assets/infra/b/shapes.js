// Wireframe shapes, about one unit in radius. A shape is a list of lines and dark bodies, with moving parts inside it.
import {BoxGeometry, CylinderGeometry, DodecahedronGeometry, EdgesGeometry, IcosahedronGeometry, OctahedronGeometry} from './vendor/three-0.188.0.min.js';
import {marks} from './marks.js';

const TAU = Math.PI * 2;

class Shape {
  constructor() {
    this.lines = [];   // {a, b, accent, alpha, width}
    this.bodies = [];
    this.parts = [];   // {shape, at, move}
  }
  line(a, b, {accent = 0, alpha = 1, width = 1} = {}) {
    this.lines.push({a, b, accent, alpha, width});
    return this;
  }
  path(points, options, closed = false) {
    for (let i = 1; i < points.length; i++) this.line(points[i - 1], points[i], options);
    if (closed) this.line(points[points.length - 1], points[0], options);
    return this;
  }
  // An arc in the plane that faces +z ('z'), +y ('y') or +x ('x')
  arc(radius, from, to, {plane = 'z', at = [0, 0, 0], steps = 48, ...options} = {}) {
    const points = [];
    for (let i = 0; i <= steps; i++) {
      const angle = from + (to - from) * i / steps, u = Math.cos(angle) * radius, v = Math.sin(angle) * radius;
      points.push(plane === 'z' ? [at[0] + u, at[1] + v, at[2]] : plane === 'y' ? [at[0] + u, at[1], at[2] + v] : [at[0], at[1] + v, at[2] + u]);
    }
    return this.path(points, options);
  }
  ring(radius, options) { return this.arc(radius, 0, TAU, options); }
  solid(geometry, {at = [0, 0, 0], tilt = 0, body = true, angle = 1, ...options} = {}) {
    if (tilt) geometry.rotateX(tilt);
    geometry.translate(...at);
    const edges = new EdgesGeometry(geometry, angle), p = edges.attributes.position.array;
    for (let i = 0; i < p.length; i += 6) this.line([p[i], p[i + 1], p[i + 2]], [p[i + 3], p[i + 4], p[i + 5]], options);
    edges.dispose();
    if (body) this.bodies.push(geometry); else geometry.dispose();
    return this;
  }
  box(w, h, d, options) { return this.solid(new BoxGeometry(w, h, d), options); }
  part(shape, at, move) {
    this.parts.push({shape, at, move});
    return this;
  }
}

const accent = {accent: 1};
const soft = {accent: 1, alpha: .5};
const shape = () => new Shape();

function slab(w, h, z = .05) {
  return shape().box(w, h, z * 2).path([[-w / 2 + .07, -h / 2 + .07, z + .012], [w / 2 - .07, -h / 2 + .07, z + .012], [w / 2 - .07, h / 2 - .07, z + .012], [-w / 2 + .07, h / 2 - .07, z + .012]], soft, true);
}
function windowFrame() {
  const s = shape().box(2.3, 1.6, .1), z = .07;
  s.line([-1.15, .52, z], [1.15, .52, z], {alpha: .7});
  for (const x of [-1, -.86, -.72]) s.ring(.035, {at: [x, .66, z], steps: 8, ...accent});
  return s;
}
function disks(count, r, gap, h) {
  const s = shape();
  for (let i = 0; i < count; i++) {
    const y = (i - (count - 1) / 2) * gap;
    s.solid(new CylinderGeometry(r, r, h, 40, 1), {at: [0, y, 0], angle: 30});
    s.arc(r + .01, .15, 1.1, {plane: 'y', at: [0, y, 0], steps: 14, accent: 1, width: 1.4});
  }
  return s;
}
function tiles(count, w, h, gap) {
  const s = shape();
  for (let i = 0; i < count; i++) {
    const y = ((count - 1) / 2 - i) * gap;
    s.box(w, h, w, {at: [0, y, 0]});
    s.line([-w * .36, y, w / 2 + .01], [w * .05, y, w / 2 + .01], accent);
    s.line([w * .3, y, w / 2 + .01], [w * .36, y, w / 2 + .01], {accent: 1, width: 2});
  }
  return s;
}
// A flat outline with some thickness. `ribs` joins the front to the back at every so many corners
function plate(points, depth, {ribs = 1, ...options} = {}) {
  const s = shape(), at = z => points.map(([x, y]) => [x, y, z]), front = at(depth / 2), back = at(-depth / 2);
  s.path(front, options, true).path(back, {...options, alpha: .45}, true);
  points.forEach((_, i) => { if (i % ribs === 0) s.line(front[i], back[i], {...options, alpha: .4}); });
  return s;
}
// A logo, inside a ring unless `bare`
function coin(name, {scale = .62, bare = false, depth = .12, ribs = 1} = {}) {
  const s = shape();
  for (const line of marks[name]) {
    const points = [];
    for (let i = 0; i < line.length; i += 2) points.push([line[i] / 120 * scale, line[i + 1] / 120 * scale]);
    if (bare) s.part(plate(points, depth, {accent: 1, ribs}), [0, 0, 0]);
    else s.path(points.map(([x, y]) => [x, y, .08]), {accent: 1});
  }
  if (!bare) s.solid(new CylinderGeometry(1, 1, .12, 40), {tilt: Math.PI / 2, angle: 30});
  return s;
}
const spin = (rate, axis = 'y') => (object, t) => { object.rotation[axis] = t * rate; };

export const shapes = {
  phone() {
    const s = slab(.86, 1.65);
    s.line([-.12, .68, .065], [.12, .68, .065], accent);
    for (const [y, x, w] of [[.38, -.28, .4], [.14, -.05, .33], [-.1, -.28, .45], [-.34, -.05, .33]]) s.box(w, .13, .01, {at: [x + w / 2, y, .07], body: false, ...soft});
    return s;
  },
  laptop() {
    const s = shape().box(1.9, .08, 1.2, {at: [0, -.55, .35]});
    const lid = slab(1.9, 1.2, .035);
    [[-.7, .3, .5], [-.5, .1, .8], [-.5, -.1, .45], [-.7, -.3, .7]].forEach(([x, y, w]) => lid.line([x, y, .05], [x + w, y, .05], accent));
    for (let i = 0; i < 4; i++) s.line([-.75, -.5, 0 + i * .15], [.75, -.5, 0 + i * .15], soft);
    return s.part(lid, [0, .05, -.33], object => { object.rotation.x = -.18; });
  },
  monitor() {
    const s = shape().box(.9, .05, .5, {at: [0, -1, 0]}).box(.12, .4, .08, {at: [0, -.8, -.04]});
    const screen = slab(2.2, 1.35);
    screen.line([-.35, -.6, .06], [-.35, .6, .06], soft);
    [[-.9, .4, .35], [-.9, .2, .25], [-.9, 0, .4], [-.15, .4, .7], [0, .2, .8], [0, 0, .5], [-.15, -.2, .9]].forEach(([x, y, w]) => screen.line([x, y, .06], [x + w, y, .06], accent));
    return s.part(screen, [0, .1, 0]);
  },
  cloud() {
    const points = [], arc = (x, y, r, from, to) => { for (let i = 0; i <= 14; i++) { const a = (from + (to - from) * i / 14) * Math.PI / 180; points.push([(x + Math.cos(a) * r - 12) / 9.5, (y + Math.sin(a) * r - 12) / 9.5]); } };
    arc(9, 12, 7, 270, 16.6);
    arc(17.5, 9.5, 4.5, 90, -90);
    return plate(points, .5, {ribs: 4, accent: 1});
  },
  // Where links from outside meet the block
  port() { return shape().ring(1, {plane: 'x', steps: 28, accent: 1}).ring(.5, {plane: 'x', steps: 20, accent: 1, alpha: .6}); },
  // The general orchestrator: a mind inside three gimbal rings
  mind() {
    const shell = shape().solid(new IcosahedronGeometry(1, 1), {body: false, alpha: .4, width: .8});
    const core = shape().solid(new IcosahedronGeometry(.5, 0), {accent: 1, width: 1.3});
    const s = shape().part(shell, [0, 0, 0], (o, t) => o.rotation.set(t * .07, t * .16, 0)).part(core, [0, 0, 0], (o, t) => o.rotation.set(-t * .3, -t * .22, 0));
    [[1.28, .5, .3], [1.42, -.7, -.24], [1.56, 1.25, .17]].forEach(([r, tilt, rate]) => {
      const ring = shape().ring(r, {plane: 'y', steps: 72, alpha: .8}).arc(r, 0, .8, {plane: 'y', accent: 1, width: 2.2, steps: 16});
      s.part(ring, [0, 0, 0], (o, t) => o.rotation.set(tilt + Math.sin(t * rate) * .25, t * rate * 2, tilt * .5));
    });
    return s;
  },
  planner() {
    return shape()
      .part(shape().solid(new DodecahedronGeometry(.8, 0)), [0, 0, 0], (o, t) => o.rotation.set(.3, t * .2, 0))
      .part(shape().ring(1.18, {plane: 'y', steps: 60, alpha: .7}).arc(1.18, 0, 1.2, {plane: 'y', accent: 1, width: 2, steps: 20}), [0, 0, 0], (o, t) => o.rotation.set(.45, t * .5, 0));
  },
  bot() { return shape().solid(new OctahedronGeometry(1, 0), {accent: 1}); },
  claude() { return coin('claude'); },
  openai() { return coin('openai'); },
  actions() { return coin('actions', {scale: 1.05, bare: true, ribs: 5}); },
  terraform() { return shape().part(coin('terraform', {scale: 1.1, bare: true, depth: .42}), [0, 0, 0], (o, t) => { o.rotation.y = Math.sin(t * .4) * .25; }); },
  calendar() {
    const s = shape().box(1.7, 1.55, .22).line([-.85, .38, .12], [.85, .38, .12], {alpha: .8});
    for (const x of [-.45, .45]) s.box(.1, .32, .1, {at: [x, .8, .06]});
    for (let i = 0; i < 7; i++) s.box(.18, .16, .02, {at: [-.6 + i % 4 * .36, .1 - Math.floor(i / 4) * .36, .13], body: false, ...soft});
    const clock = shape().solid(new CylinderGeometry(.5, .5, .1, 32), {tilt: Math.PI / 2, angle: 30, accent: 1});
    clock.line([0, 0, .07], [.2, .06, .07], accent);
    clock.part(shape().line([0, 0, .07], [0, .36, .07], {accent: 1, width: 1.8}), [0, 0, 0], (o, t) => { o.rotation.z = -t * .9; });
    return s.part(clock, [.62, -.55, .22]);
  },
  // A project board: a card keeps moving to the next column
  kanban() {
    const s = shape().box(2.2, 1.55, .1);
    for (let i = 0; i < 3; i++) {
      const x = -.7 + i * .7;
      s.line([x - .24, .56, .07], [x + .24, .56, .07], {accent: 1, width: 1.8});
      if (i) s.line([x - .35, .66, .07], [x - .35, -.66, .07], {alpha: .45});
      for (let k = 0; k < [2, 1, 2][i]; k++) s.box(.5, .24, .05, {at: [x, .27 - (k + (i === 1)) * .34, .1], alpha: .8});
    }
    return s.part(shape().box(.5, .24, .06, {accent: 1, width: 1.5}), [0, 0, 0], (o, t) => {
      const step = t / 2.2 % 3, column = Math.floor(step), k = Math.min(1, Math.max(0, (step - column - .55) / .45)), slide = column + k * k * (3 - 2 * k);
      o.position.set(-.7 + Math.min(slide, 2) * .7, [-.41, .27, -.41, -.41][column] + ([.27, -.41, -.41][column] - [-.41, .27, -.41][column]) * k, .16 + Math.sin(k * Math.PI) * .25);
      o.scale.setScalar(column === 2 ? Math.max(.01, 1 - k) : 1);
    });
  },
  // Context: books, a wrench, a plug, a lens and pages
  books() {
    const s = shape().box(2, .06, .8, {at: [0, -.86, 0]});
    [[-.72, .3, 1.5], [-.36, .3, 1.25], [0, .3, 1.6]].forEach(([x, w, h]) => {
      s.box(w, h, .7, {at: [x, -.83 + h / 2, 0]});
      s.line([x - .08, -.55, .36], [x + .08, -.55, .36], accent).line([x - .08, -.83 + h - .25, .36], [x + .08, -.83 + h - .25, .36], accent);
    });
    return s.part(shape().box(.3, 1.5, .7, {accent: 1}), [.52, -.12, 0], object => { object.rotation.z = .24; });
  },
  wrench() {
    const points = [], arc = (from, to) => { for (let i = 0; i <= 9; i++) { const a = (from + (to - from) * i / 9) * Math.PI / 180; points.push([Math.cos(a) * .5, .55 + Math.sin(a) * .5]); } };
    arc(112, 248);
    points.push([-.19, -.85], [-.1, -1], [.1, -1], [.19, -.85]);
    arc(-68, 68);
    points.push([.19, .6], [0, .48], [-.19, .6]);
    return shape().part(plate(points, .24, {ribs: 3}).ring(.07, {at: [0, -.8, .13], steps: 10, ...accent}), [0, 0, 0], (o, t) => { o.rotation.set(0, Math.sin(t * .5) * .5, -.6); });
  },
  plug() {
    const s = shape().box(1.15, .62, .5).box(.6, .25, .34, {at: [0, -.43, 0]});
    for (const x of [-.3, .3]) s.box(.12, .5, .16, {at: [x, .56, 0], accent: 1});
    s.path([[0, -.55, 0], [0, -.75, 0], [.05, -.92, .02], [.22, -1.02, .05], [.5, -1.02, .1]], {accent: 1, width: 1.5});
    return shape().part(s, [0, 0, 0], (o, t) => { o.position.y = Math.max(0, Math.sin(t * 1.1)) * .14; o.rotation.set(.1, Math.sin(t * .4) * .5, 0); });
  },
  lens() {
    const s = shape().ring(.66, {at: [-.2, .2, .06]}).ring(.66, {at: [-.2, .2, -.06], alpha: .5}).ring(.55, {at: [-.2, .2, 0], ...soft});
    s.path([[.27, -.27, 0], [.85, -.85, 0]], {width: 3});
    const finds = shape();
    [[-.38, .4], [0, .42], [-.45, .05], [-.05, .1], [-.22, -.15]].forEach(([x, y], i) => finds.ring(.06, {at: [x, y, 0], steps: 8, accent: 1, alpha: i % 2 ? .6 : 1}));
    finds.path([[-.38, .4, 0], [-.05, .1, 0], [-.22, -.15, 0]], soft);
    return s.part(finds, [0, 0, 0]);
  },
  // Documents, page behind page
  pages() {
    const s = shape();
    for (let i = 0; i < 3; i++) {
      const page = shape().box(1.5, 1.9, .03, {alpha: .55 + i * .2});
      if (i === 2) [[0, .7], [1, .47], [1, .24], [2, .01], [0, -.22], [1, -.45], [1, -.68]].forEach(([level, y]) => {
        const x = -.55 + level * .22;
        page.ring(.035, {at: [x, y, .04], steps: 8, accent: 1, width: 1.3}).line([x + .12, y, .04], [.45 + (level * 7 + y * 10) % 3 * .05, y, .04], accent);
      });
      s.part(page, [0, 0, 0], (o, t) => {
        const open = 1 + Math.sin(t * .6) * .12;
        o.position.set((i - 1) * .42 * open, (1 - i) * .2 * open, (i - 1) * .5 * open);
        o.rotation.set(-.08, .42, 0);
      });
    }
    return s;
  },
  // Mission Control: a station that sweeps its ring
  observatory() {
    const s = shape().solid(new CylinderGeometry(.55, .75, .3, 8), {at: [0, -.35, 0]});
    const dish = shape();
    for (const r of [.3, .62, .95]) dish.ring(r, {plane: 'y', at: [0, r * r * .55, 0], steps: 40, alpha: r > .9 ? 1 : .55});
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * TAU;
      dish.path([0, .3, .62, .95].map(r => [Math.cos(a) * r, r * r * .55, Math.sin(a) * r]), {alpha: .5});
    }
    dish.line([0, 0, 0], [0, .85, 0], accent).ring(.07, {at: [0, .9, 0], steps: 10, ...accent});
    return s.part(dish, [0, 0, 0], (o, t) => { o.rotation.set(.65, t * .5, 0, 'YXZ'); });
  },
  people() {
    const s = shape(), spots = [[0, .3, 0, .55], [-1.1, -.5, .4, .34], [1, -.6, -.3, .38], [.7, 1, -.6, .26]];
    spots.forEach(([x, y, z, r], i) => {
      s.part(shape().solid(new IcosahedronGeometry(r, 0)), [x, y, z], (o, t) => o.rotation.set(t * .1, t * (.2 + i * .06), 0));
      if (i) s.line(spots[0].slice(0, 3), [x, y, z], {alpha: .55});
    });
    return s;
  },
  charts() {
    const s = windowFrame();
    [.35, .62, .48, .85, .7].forEach((h, i) => s.box(.15, h, .1, {at: [-.88 + i * .22, -.65 + h / 2, .14], ...accent}));
    s.ring(.36, {at: [.62, -.12, .08], ...accent});
    for (const a of [.4, 1.7, 3.6, 5]) s.line([.62, -.12, .08], [.62 + Math.cos(a) * .36, -.12 + Math.sin(a) * .36, .08], accent);
    return s;
  },
  pulse() {
    const s = windowFrame();
    s.path([[-1, -.1], [-.55, -.1], [-.42, .08], [-.3, -.1], [-.16, -.1], [-.05, .38], [.1, -.5], [.22, -.1], [.42, -.1], [.55, .1], [.7, -.1], [1, -.1]].map(([x, y]) => [x, y, .09]), {accent: 1, width: 1.7});
    return s;
  },
  voxels() {
    const s = windowFrame(), size = .27;
    [1, 2, 3, 2, 1, 1, 2].forEach((h, i) => {
      for (let j = 0; j < h; j++) s.box(size, size, size * .8, {at: [-.86 + i * size, -.62 + j * size, .16], accent: j === h - 1 ? 1 : 0, alpha: j === h - 1 ? 1 : .55});
    });
    return s;
  },
  island() {
    const s = shape(), size = .36, heights = [[1, 1, 2], [1, 3, 2], [2, 2, 1]];
    heights.forEach((row, x) => row.forEach((h, z) => s.box(size, size * h, size, {at: [(x - 1) * size, size * h / 2 - .5, (z - 1) * size], accent: h > 2 ? 1 : 0, alpha: .9})));
    return s;
  },
  server() { return tiles(3, 1.35, .36, .5); },
  store() { return disks(3, .72, .5, .36); },
  // A MultiPaaS node: a crystal behind six rules
  crystal() {
    const gem = shape().solid(new CylinderGeometry(0, .85, 1.05, 6), {at: [0, .53, 0]}).solid(new CylinderGeometry(.85, 0, 1.05, 6), {at: [0, -.53, 0]});
    const guard = shape();
    for (let i = 0; i < 6; i++) guard.arc(1.32, i * TAU / 6 + .12, (i + 1) * TAU / 6 - .12, {plane: 'y', steps: 8, accent: 1, width: 1.8});
    return shape().part(gem, [0, 0, 0], spin(.3)).part(guard, [0, 0, 0], (o, t) => o.rotation.set(.2, -t * .18, 0));
  },
  gauge() {
    const s = shape().arc(1, -.6, Math.PI + .6, {steps: 50}).arc(.78, -.6, 1.2, {steps: 24, accent: 1, width: 2});
    for (let i = 0; i <= 10; i++) {
      const a = -.6 + (Math.PI + 1.2) * i / 10;
      s.line([Math.cos(a) * .88, Math.sin(a) * .88, 0], [Math.cos(a), Math.sin(a), 0], {alpha: .7});
    }
    s.solid(new CylinderGeometry(.97, .97, .06, 40), {tilt: Math.PI / 2, at: [0, 0, -.06], angle: 30, alpha: .35});
    return s.part(shape().line([0, 0, .03], [0, .74, .03], {accent: 1, width: 1.8}).ring(.09, {at: [0, 0, .03], steps: 12, accent: 1}), [0, 0, 0], (o, t) => { o.rotation.z = Math.sin(t * .9) * .5 + Math.sin(t * 2.3) * .12 - .3; });
  },
  // Jev picks one of a few options: a pointer among three gates
  chooser() {
    const s = shape().part(shape().solid(new OctahedronGeometry(.55, 0), {width: 1.2}), [0, 0, 0], spin(.35));
    s.ring(1.25, {plane: 'y', steps: 72, alpha: .5});
    for (let i = 0; i < 3; i++) {
      const a = i / 3 * TAU + .5;
      s.ring(.3, {at: [Math.cos(a) * 1.25, 0, Math.sin(a) * 1.25], steps: 24, ...accent});
    }
    const pointer = shape().line([.6, 0, 0], [1.05, 0, 0], {accent: 1, width: 2.4});
    return s.part(pointer, [0, 0, 0], (o, t) => {
      const step = Math.floor(t / 1.6), ease = Math.min(1, (t / 1.6 - step) * 4), pick = n => (Math.floor(Math.abs(Math.sin(n * 12.9)) * 3) / 3) * TAU + .5;
      o.rotation.y = -(pick(step - 1) + (pick(step) - pick(step - 1)) * ease * ease * (3 - 2 * ease));
    });
  },
  // A language model: a ball of linked points
  neurons() {
    const n = 64, points = [], ball = shape(), used = new Set();
    for (let i = 0; i < n; i++) {
      const y = 1 - 2 * (i + .5) / n, r = Math.sqrt(1 - y * y), a = i * 2.39996;
      points.push([Math.cos(a) * r, y, Math.sin(a) * r]);
    }
    points.forEach((p, i) => points.map((q, j) => [Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]), j]).sort((a, b) => a[0] - b[0]).slice(1, 5).forEach(([, j]) => {
      const key = Math.min(i, j) * 100 + Math.max(i, j);
      if (!used.has(key)) { used.add(key); ball.line(p, points[j], {alpha: .6, accent: (i + j) % 3 ? 0 : 1}); }
    }));
    return shape().part(ball, [0, 0, 0], (o, t) => o.rotation.set(.3, t * .12, 0)).part(shape().solid(new IcosahedronGeometry(.42, 0), {accent: 1, width: 1.3}), [0, 0, 0], (o, t) => {
      o.rotation.set(t * .4, -t * .5, 0);
      o.scale.setScalar(1 + Math.sin(t * 1.7) * .12);
    });
  },
};
