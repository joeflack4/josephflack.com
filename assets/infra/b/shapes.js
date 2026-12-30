// Wireframe shapes, about one unit in radius. A shape is a list of lines and dark bodies, with moving parts inside it.
import {BoxGeometry, CylinderGeometry, DodecahedronGeometry, EdgesGeometry, IcosahedronGeometry, OctahedronGeometry} from './vendor/three-0.188.0.min.js';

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
  // The knowledge base: an outline, page behind page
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
  globe() {
    const s = shape();
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI, points = [];
      for (let j = 0; j <= 40; j++) { const b = j / 40 * TAU; points.push([Math.cos(b) * Math.cos(a), Math.sin(b), Math.cos(b) * Math.sin(a)]); }
      s.path(points, {alpha: .7});
    }
    for (const y of [-.6, 0, .6]) s.ring(Math.sqrt(1 - y * y), {plane: 'y', at: [0, y, 0], accent: y ? 0 : 1, alpha: .8});
    s.solid(new IcosahedronGeometry(.93, 2), {alpha: 0, angle: 90});
    return shape().part(s, [0, 0, 0], (o, t) => o.rotation.set(.25, t * .2, 0));
  },
  // The designed front door: outlines only, because it never ran
  gate() {
    const s = shape();
    const hex = (r, z, options) => {
      for (let i = 0; i < 6; i++) for (let k = 0; k < 4; k++) {
        const a = (i + k / 4 + .03) / 6 * TAU, b = (i + (k + .6) / 4 + .03) / 6 * TAU;
        const corner = angle => { const edge = r * Math.cos(Math.PI / 6) / Math.cos((angle % (TAU / 6)) - Math.PI / 6); return [z, Math.sin(angle) * edge, Math.cos(angle) * edge]; };
        s.line(corner(a), corner(b), options);
      }
    };
    hex(1.15, -.25, {alpha: .8}); hex(1.15, .25, {alpha: .8}); hex(.7, 0, soft);
    return shape().part(s, [0, 0, 0], object => { object.rotation.y = -.85; });
  },
  splitter() {
    const s = shape();
    s.solid(new CylinderGeometry(.95, .95, .34, 8), {tilt: Math.PI / 2});
    for (const [y, z] of [[.42, .19], [-.42, .19], [0, .19]]) s.path([[-.55, 0, z], [-.1, 0, z], [.25, y, z], [.6, y, z]], {accent: 1, width: 1.3});
    return s;
  },
  bubble() {
    const s = shape().box(1.8, 1.15, .28, {at: [0, .12, 0]});
    s.path([[-.45, -.455, .14], [-.62, -.9, .14], [-.05, -.455, .14]], {});
    [[-.62, .38, 1.1], [-.62, .14, .8], [-.62, -.1, .95]].forEach(([x, y, w]) => s.line([x, y, .16], [x + w, y, .16], accent));
    return s;
  },
  // The Data API, where every request meets: a cube within a cube
  tesseract() {
    const outer = shape(), inner = shape().box(.82, .82, .82, {accent: 1, width: 1.3}), a = .95, b = .41;
    outer.box(a * 2, a * 2, a * 2, {body: false});
    for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) outer.line([x * a, y * a, z * a], [x * b, y * b, z * b], {alpha: .55});
    outer.part(inner, [0, 0, 0]);
    return shape().part(outer, [0, 0, 0], (o, t) => o.rotation.set(.3 + Math.sin(t * .2) * .12, t * .15, 0));
  },
  // Temporal: an hourglass that keeps its place
  hourglass() {
    const glass = shape().solid(new CylinderGeometry(.72, .06, .85, 24), {at: [0, .43, 0], angle: 30}).solid(new CylinderGeometry(.06, .72, .85, 24), {at: [0, -.43, 0], angle: 30});
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; glass.path([[Math.cos(a) * .72, .855, Math.sin(a) * .72], [Math.cos(a) * .06, 0, Math.sin(a) * .06], [Math.cos(a) * .72, -.855, Math.sin(a) * .72]], {alpha: .55}); }
    const dial = shape().ring(1.3, {steps: 72, alpha: .8});
    for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, r = i % 6 ? 1.2 : 1.1; dial.line([Math.cos(a) * r, Math.sin(a) * r, 0], [Math.cos(a) * 1.3, Math.sin(a) * 1.3, 0], {accent: i % 6 ? 0 : 1, alpha: .8}); }
    dial.part(shape().arc(1.3, 0, .9, {steps: 18, accent: 1, width: 2.4}), [0, 0, 0], (o, t) => { o.rotation.z = -t * .4; });
    return shape().part(dial, [0, 0, -.1]).part(glass, [0, 0, 0], (o, t) => {
      const turn = Math.floor(t / 7), k = Math.min(1, (t / 7 - turn) * 6);
      o.rotation.set(.18, t * .1, (turn + k * k * (3 - 2 * k)) * Math.PI, 'ZXY');
    });
  },
  chip() {
    const s = shape().box(1.3, .28, 1.3).box(.66, .1, .66, {at: [0, .19, 0], ...accent});
    for (let i = -2; i <= 2; i++) for (const side of [-1, 1]) {
      s.path([[i * .24, 0, side * .65], [i * .24, 0, side * .92], [i * .24, -.2, side * 1]], {accent: 1, alpha: .8});
      s.path([[side * .65, 0, i * .24], [side * .92, 0, i * .24], [side * 1, -.2, i * .24]], {accent: 1, alpha: .8});
    }
    return shape().part(s, [0, 0, 0], (o, t) => o.rotation.set(.45, t * .22, 0));
  },
  // Kafka: three lanes of messages
  lanes() {
    const s = shape();
    for (const y of [-.5, 0, .5]) {
      s.box(2.3, .28, .4, {at: [0, y, 0], alpha: .85});
      const row = shape();
      for (let i = 0; i < 6; i++) row.line([i * .34 - .85, -.1, .21], [i * .34 - .85, .1, .21], {accent: 1, width: 1.8});
      s.part(row, [0, y, 0], (o, t) => { o.position.x = ((t * .3 + y) % .34 + .34) % .34 - .15; });
    }
    return s;
  },
  pinwheel() {
    const s = shape();
    for (let i = 0; i < 4; i++) {
      const a = i / 4 * TAU, at = (r, d, z) => [Math.cos(a + d) * r, Math.sin(a + d) * r, z];
      s.path([[0, 0, 0], at(1.15, .12, .16), at(1.05, .75, -.1)], {}, true);
      s.line([0, 0, 0], at(1.08, .42, .03), accent);
    }
    s.solid(new IcosahedronGeometry(.16, 0), accent);
    return shape().part(s, [0, 0, 0], spin(-.5, 'z')).ring(1.32, {steps: 60, alpha: .4});
  },
  // dbt: raw rows, then views, then tested tables
  layers() {
    const s = shape();
    [[1.7, -.6], [1.25, 0], [.8, .6]].forEach(([w, y], i) => {
      s.box(w, .1, w, {at: [0, y, 0]});
      for (let k = 1; k < 4; k++) s.line([-w / 2 + w * k / 4, y + .06, -w / 2], [-w / 2 + w * k / 4, y + .06, w / 2], {accent: 1, alpha: .4 + i * .3});
      if (i) for (const x of [-1, 1]) for (const z of [-1, 1]) s.line([x * w / 2, y, z * w / 2], [x * (w + .45) / 2, y - .6, z * (w + .45) / 2], {alpha: .4});
    });
    return shape().part(s, [0, 0, 0], (o, t) => o.rotation.set(.25, t * .15, 0));
  },
  blocks() {
    const s = shape(), size = .58;
    for (const [x, y, z] of [[0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]]) s.box(size, size, size, {at: [(x - .4) * .7, (y - .4) * .7, (z - .4) * .7], accent: x + y + z ? 0 : 1});
    return shape().part(s, [0, 0, 0], (o, t) => { o.rotation.y = .7 + Math.sin(t * .3) * .4; });
  },
  containers() {
    const s = shape();
    for (const [x, y] of [[-.5, -.35], [.5, -.35], [0, .3]]) {
      s.box(.9, .55, .7, {at: [x, y, 0]});
      for (let i = -1; i <= 1; i++) s.line([x + i * .22, y - .2, .36], [x + i * .22, y + .2, .36], soft);
    }
    return s;
  },
  key() {
    const s = shape().ring(.42, {at: [-.55, 0, 0], steps: 32}).ring(.24, {at: [-.55, 0, 0], steps: 24, ...accent});
    s.path([[-.13, .08, 0], [1, .08, 0], [1, -.3, 0], [.82, -.3, 0], [.82, -.08, 0], [.6, -.08, 0], [.6, -.24, 0], [.44, -.24, 0], [.44, -.08, 0], [-.13, -.08, 0]], {});
    return shape().part(s, [0, 0, 0], (o, t) => { o.rotation.y = Math.sin(t * .5) * .6; });
  },
  logs() {
    const s = slab(1.3, 1.5, .04);
    [.8, .55, .9, .4, .7].forEach((w, i) => s.line([-.48, .48 - i * .24, .06], [-.48 + w, .48 - i * .24, .06], accent));
    return s;
  }
};
