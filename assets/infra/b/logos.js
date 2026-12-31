// Solid models of the logos and tools: a dark or tinted body with thin outlines, about one unit in radius.
// The outlines in marks.js are cut out with some depth. The rest is built by hand from the look of the logo.
import {BufferAttribute, CylinderGeometry, ExtrudeGeometry, IcosahedronGeometry, Path, Shape as Outline} from './vendor/three-0.188.0.min.js';
import {marks} from './marks.js';
import {accent, shape, TAU} from './shapes.js';

const INK = 2;   // A tone above 1 is white instead of the part's own color
const flat = {width: .9};
// The logos' own colors, a little softer. Everything else takes the color of its part
const BRAND = {
  airflow: [[.05, .5, .9], [.1, .68, .36], [.88, .3, .22], [.08, .74, .8]], dbt: [1, .45, .32], mongodb: [.15, .74, .4], postgres: [.25, .48, .68], kubernetes: [.24, .46, .9],
  terraform: [.52, .32, .82], actions: [.18, .54, .98], huggingface: [1, .82, .2], s3: [.4, .68, .28], balancing: [.56, .36, .95], bedrock: [.08, .7, .6], dark: [.05, .08, .13]
};

// ---- Building ----

function toned(geometry, tone, paint) {
  const count = geometry.attributes.position.count;
  if (paint) geometry.setAttribute('aPaint', new BufferAttribute(new Float32Array(count * 3).map((_, i) => paint[i % 3]), 3));
  geometry.setAttribute('aTone', new BufferAttribute(new Float32Array(count).fill(tone), 1));
  return geometry;
}
// Pairs of numbers from marks.js, as outlines of [x, y]
function trace(name, scale = 1) {
  return marks[name].map(line => {
    const points = [];
    for (let i = 0; i < line.length; i += 2) points.push([line[i] / 1200 * scale, line[i + 1] / 1200 * scale]);
    return points;
  });
}
function within([x, y], outline) {
  let inside = false;
  for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
    const [a, b] = outline[i], [c, d] = outline[j];
    if (b > y !== d > y && x < (c - a) * (y - b) / (d - b) + a) inside = !inside;
  }
  return inside;
}
// Cut outlines out of a plate. An outline inside another is a hole, and one inside a hole is solid again.
// `bend` gives each point some depth of its own.
function cut(s, outlines, depth, {tone = 0, paint, bend = () => 0, at = [0, 0, 0], lines = true, corner = .5, ...options} = {}) {
  const level = outlines.map(a => outlines.filter(b => a !== b && within(a[0], b)).length);
  outlines.forEach((outline, i) => {
    if (level[i] % 2) return;
    const face = new Outline();
    outline.forEach(([x, y], k) => k ? face.lineTo(x, y) : face.moveTo(x, y));
    outlines.forEach((hole, j) => {
      if (level[j] !== level[i] + 1 || !within(hole[0], outline)) return;
      const path = new Path();
      hole.forEach(([x, y], k) => k ? path.lineTo(x, y) : path.moveTo(x, y));
      face.holes.push(path);
    });
    const geometry = new ExtrudeGeometry(face, {depth, bevelEnabled: false}), p = geometry.attributes.position.array;
    for (let k = 0; k < p.length; k += 3) { p[k + 2] += bend(p[k], p[k + 1]) - depth / 2 + at[2]; p[k] += at[0]; p[k + 1] += at[1]; }
    geometry.computeVertexNormals();
    s.body(toned(geometry, tone, paint));
  });
  if (lines) for (const outline of outlines) {
    const place = side => outline.map(([x, y]) => [x + at[0], y + at[1], bend(x, y) + at[2] + side * depth / 2]), front = place(1), back = place(-1), n = outline.length;
    s.path(front, options, true).path(back, {...options, alpha: (options.alpha ?? 1) * .45}, true);
    outline.forEach(([x, y], k) => {
      const [a, b] = outline[(k + n - 1) % n], [c, d] = outline[(k + 1) % n], turn = Math.atan2(d - y, c - x) - Math.atan2(y - b, x - a);
      if (Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) > corner) s.line(front[k], back[k], {...options, alpha: (options.alpha ?? 1) * .5});
    });
  }
  return s;
}
const round = (r, n = 40, [x, y] = [0, 0], ry = r) => Array.from({length: n}, (_, i) => [x + Math.cos(i / n * TAU) * r, y + Math.sin(i / n * TAU) * ry]);
const disc = (s, r, depth, options) => cut(s, [round(r)], depth, {corner: 9, ...options});
const hoop = (s, r, inner, depth, options) => cut(s, [round(r), round(inner)], depth, {corner: 9, ...options});
const rect = (w, h, [x, y] = [0, 0]) => [[x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2]];
const rounded = (w, h, r, [x, y] = [0, 0]) => [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]].flatMap(([u, v, q]) => Array.from({length: 6}, (_, i) => {
  const a = (q + i / 5) * TAU / 4;
  return [x + u * (w / 2 - r) + Math.cos(a) * r, y + v * (h / 2 - r) + Math.sin(a) * r];
}));
// A copy in dashes, without bodies: for what is only planned
function ghost(from) {
  const s = shape();
  for (const {a, b, ...options} of from.lines) {
    const length = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(1, Math.round(length / .15)), at = k => a.map((v, i) => v + (b[i] - v) * k / n);
    if (length < .1) s.line(a, b, options); else for (let i = 0; i < n; i++) s.line(at(i + .15), at(i + .7), options);
  }
  for (const {shape: child, at, move} of from.parts) s.part(ghost(child), at, move);
  return s;
}
const sway = (much = .3, rate = .45) => (o, t) => { o.rotation.y = Math.sin(t * rate) * much; };
const blink = (t, rate, i, n) => Math.max(.001, .35 + .65 * Math.max(0, Math.sin((t * rate - i / n) * TAU)));

function wheel(s, z = 0) {
  // The helm: a rim, a hub and seven spokes with handles
  hoop(s, .56, .43, .2, {tone: INK, at: [0, 0, z], ...flat});
  disc(s, .15, .26, {tone: INK, at: [0, 0, z], ...flat});
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * TAU + TAU / 4, turn = ([x, y]) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
    cut(s, [[[.12, -.028], [.62, -.028], [.66, -.06], [.84, -.05], [.84, .05], [.66, .06], [.62, .028], [.12, .028]].map(turn)], .13, {tone: INK, at: [0, 0, z], ...flat});
  }
  return s;
}
function elephant() {
  const outlines = trace('postgres', 1.1), s = shape();
  // The head, and in front of it the white lines of the logo
  cut(s, [outlines[0]], .42, {tone: .8, paint: BRAND.postgres, bend: x => -.42 * x * x});
  cut(s, outlines, .07, {tone: INK, bend: x => -.42 * x * x, at: [0, 0, .26], lines: false});
  return s;
}

// ---- The logos ----

export const logos = {
  // Kafka: five linked rings. Messages leave the big ring for the small ones
  kafka() {
    const s = cut(shape(), trace('kafka', 1.15), .34, {tone: .62, corner: 9});
    const from = [-.27, 0];
    [[-.27, .87], [.44, .43], [.44, -.43], [-.27, -.87]].forEach(([x, y], i) => {
      const drop = disc(shape(), .075, .1, {tone: INK, ...flat});
      s.part(drop, [0, 0, 0], (o, t) => {
        const k = (t * .55 + i * .25) % 1;
        o.position.set(from[0] + (x - from[0]) * k, y * k, .2);
        o.scale.setScalar(Math.max(.001, Math.sin(k * Math.PI) * 1.3));
      });
    });
    return shape().part(s, [0, 0, 0], sway(.35));
  },
  // Airflow: a paper pinwheel with four folded sails
  airflow() {
    const s = shape();
    const sail = [[0, 0], [.06, .11], [.13, .29], [.165, .45], [.16, .57], [.13, .66], [.06, .76], [-.06, .85], [-.25, .92], [-.5, .96], [-.75, .98], [-.98, .985], [-.78, .77], [-.4, .42], [-.33, .41], [-.24, .34], [-.12, .2]];
    const fold = [[0, 0], [.06, .11], [.13, .29], [.165, .45], [.16, .57], [.13, .66], [.41, .4], [.42, .35], [.36, .27], [.24, .16], [.1, .06]];
    for (let i = 0; i < 4; i++) {
      const a = i * TAU / 4, turn = ([x, y]) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
      cut(s, [sail.map(turn)], .05, {tone: .85, paint: BRAND.airflow[i], bend: (x, y) => .3 * Math.hypot(x, y) ** 1.5, corner: 1});
      cut(s, [fold.map(turn)], .05, {tone: .5, paint: BRAND.airflow[i], bend: (x, y) => .12 + .1 * Math.hypot(x, y), corner: 1});
    }
    disc(s, .09, .3, {tone: INK, at: [0, 0, .16], ...flat});
    return shape().part(s, [0, 0, 0], (o, t) => { o.rotation.z = -t * .45; });
  },
  // Temporal: two crossed ellipses. A spark keeps its place on each
  temporal() {
    const s = shape(), band = (rx, ry) => [round(rx, 64, [0, 0], ry), round(rx - .1, 64, [0, 0], ry - .1)];
    const spark = (rx, ry, rate) => [disc(shape(), .075, .16, {tone: INK, ...flat}), [0, 0, 0], (o, t) => o.position.set(Math.cos(t * rate) * (rx - .05), Math.sin(t * rate) * (ry - .05), 0)];
    s.part(cut(shape(), band(.4, 1.05), .15, {tone: 1, corner: 9}).part(...spark(.4, 1.05, 1.1)), [0, 0, 0], o => { o.rotation.y = -.3; });
    s.part(cut(shape(), band(1.05, .4), .15, {tone: .8, corner: 9}).part(...spark(1.05, .4, -.9)), [0, 0, 0], o => { o.rotation.x = -.62; });
    return shape().part(s, [0, 0, 0], sway(.25));
  },
  // dbt: the X, folded so that two corners come forward
  dbt() {
    const s = cut(shape(), trace('dbt'), .2, {tone: .9, paint: BRAND.dbt, bend: (x, y) => -.26 * x * y, corner: 1});
    s.part(hoop(shape(), .16, .1, .1, {tone: INK, ...flat}), [0, 0, .12], (o, t) => { o.scale.setScalar(1 + Math.sin(t * 2) * .16); });
    return shape().part(s, [0, 0, 0], sway(.35));
  },
  // MongoDB: a leaf in two halves, folded along its rib
  mongodb() {
    const [leaf] = trace('mongodb', 1.12), s = shape();
    for (const side of [-1, 1]) {
      const half = leaf.filter(([x]) => x * side > .015).sort((a, b) => b[1] - a[1]), top = Math.max(...leaf.map(p => p[1]));
      cut(s, [[[0, top], ...half, [0, half.at(-1)[1]]]], .1, {tone: side < 0 ? .95 : .6, paint: BRAND.mongodb, bend: x => -.75 * Math.abs(x), corner: 1.2});
    }
    s.line([0, .62, .07], [0, -1.12, .07], {width: 1.6});
    for (const y of [.25, -.05, -.35]) for (const side of [-1, 1]) s.line([0, y - .12, .07], [side * .26, y + .12, -.12], {alpha: .55});
    return shape().part(s, [0, 0, 0], (o, t) => o.rotation.set(0, Math.sin(t * .5) * .4, Math.sin(t * .8) * .05));
  },
  // Postgres: the elephant, on its own or on a database drum
  postgres() { return shape().part(elephant(), [0, 0, 0], sway(.28)); },
  drum() {
    const s = shape();
    for (const y of [-.72, -1.02]) s.solid(new CylinderGeometry(.82, .82, .24, 40), {at: [0, y, 0], angle: 30, tone: .4}).arc(.83, .5, 1.5, {plane: 'y', at: [0, y, 0], steps: 14, accent: 1, width: 1.4});
    return s.part(elephant(), [0, .28, 0], sway(.28));
  },
  // Kubernetes: the helm on its seven-sided plate
  helm() {
    const plate = Array.from({length: 7}, (_, i) => [Math.cos(i / 7 * TAU + TAU / 4) * 1.06, Math.sin(i / 7 * TAU + TAU / 4) * 1.06]);
    return shape().part(cut(shape(), [plate], .2, {tone: .8, paint: BRAND.kubernetes}).part(wheel(shape()), [0, 0, .16], (o, t) => { o.rotation.z = Math.sin(t * .35) * .9; }), [0, 0, 0], sway(.25));
  },
  // Terraform: four blocks, set one after the other
  terraform() {
    const s = shape();
    trace('terraform', 1.12).forEach((block, i) => s.part(cut(shape(), [block], .42, {tone: [1, .85, .65, .85][i], paint: BRAND.terraform}), [0, 0, 0], (o, t) => { o.position.y = Math.max(0, Math.sin((t * .22 - i * .09) * TAU) - .8) * .8; }));
    return shape().part(s, [0, 0, 0], sway(.3));
  },
  // GitHub Actions: a start and the steps that follow it. The checks light up in order
  actions() {
    const s = shape(), steps = [[-.2, -.02], [.72, -.02], [-.2, -.72], [.72, -.72]];
    const pipe = (points, z = 0) => points.slice(1).forEach(([x, y], i) => { const [a, b] = points[i]; cut(s, [rect(Math.max(.1, Math.abs(x - a) + .1), Math.max(.1, Math.abs(y - b) + .1), [(x + a) / 2, (y + b) / 2])], .12, {tone: .7, paint: BRAND.actions, at: [0, 0, z], ...flat}); });
    pipe([[-.62, .3], [-.62, -.72], [-.44, -.72]]); pipe([[-.62, -.02], [-.44, -.02]]); pipe([[.04, -.02], [.48, -.02]]); pipe([[.04, -.72], [.48, -.72]]);
    const start = disc(shape(), .44, .3, {tone: .95, paint: BRAND.actions});
    cut(start, [[[-.13, -.21], [.23, 0], [-.13, .21]]], .1, {tone: INK, at: [0, 0, .2], ...flat});
    s.part(start, [-.58, .58, 0]);
    steps.forEach(([x, y], i) => {
      disc(s, .27, .26, {tone: .7, paint: BRAND.actions, at: [x, y, 0]});
      const check = cut(shape(), [[[-.14, .01], [-.09, .06], [-.03, 0], [.1, .13], [.15, .08], [-.03, -.1]]], .08, {tone: INK, ...flat});
      s.part(check, [x, y, .18], (o, t) => { o.scale.setScalar(Math.max(.001, Math.min(1, Math.max(0, (t * .3 % 1.5 - i * .22) * 6)))); });
    });
    return shape().part(s, [0, 0, 0], sway(.25));
  },
  // Hugging Face: the face with its hands, waving a little
  huggingface() {
    const outlines = trace('huggingface', 1.12), s = shape();
    cut(s, [outlines[0]], .4, {tone: 1, paint: BRAND.huggingface, bend: x => -.2 * x * x});
    cut(s, outlines, .08, {tone: 1, paint: BRAND.dark, bend: x => -.2 * x * x, at: [0, 0, .21], lines: false});
    return shape().part(s, [0, 0, 0], (o, t) => o.rotation.set(0, Math.sin(t * .5) * .3, Math.sin(t * 1.1) * .05));
  },

  // ---- AWS ----

  // S3: a bucket, with the handle from the icon
  bucket() {
    const s = shape().body(toned(new CylinderGeometry(.9, .66, 1.6, 40, 1, true).translate(0, -.08, 0), .8, BRAND.s3));
    s.ring(.9, {plane: 'y', at: [0, .72, 0], width: 1.4}).ring(.8, {plane: 'y', at: [0, .7, 0], alpha: .7}).ring(.66, {plane: 'y', at: [0, -.88, 0]});
    for (const x of [-1, 1]) s.line([x * .9, .72, 0], [x * .66, -.88, 0]);
    s.part(disc(shape(), .1, .1, {tone: INK, ...flat}), [-.05, .05, .84]);
    return s.path([[-.05, .05, .88], [.35, -.1, .82], [.75, -.2, .55], [1, -.2, .3], [1.08, -.1, .1], [.98, .08, .1]], {width: 2.2});
  },
  // CloudFront: a globe with places close to visitors. Dashed, as it was only designed
  edge() {
    const s = shape();
    for (let i = 0; i < 4; i++) {
      const a = i / 4 * Math.PI, points = [];
      for (let j = 0; j <= 36; j++) { const b = j / 36 * TAU; points.push([Math.cos(b) * Math.cos(a) * .95, Math.sin(b) * .95, Math.cos(b) * Math.sin(a) * .95]); }
      points.slice(1).forEach((p, j) => { if (j % 3) s.line(points[j], p, {alpha: .8}); });
    }
    for (const y of [-.45, 0, .45]) for (let j = 0; j < 40; j++) if (j % 3) s.arc(Math.sqrt(.9 - y * y), j / 40 * TAU, (j + 1) / 40 * TAU, {plane: 'y', at: [0, y, 0], steps: 1, alpha: .8});
    [[.25, .86, .25], [-.62, .1, .72], [.6, -.35, .62], [-.3, -.75, -.5], [.8, .3, -.45]].forEach(([x, y, z]) => s.solid(new IcosahedronGeometry(.13, 0), {at: [x, y, z], accent: 1, tone: .4}));
    return shape().part(s, [0, 0, 0], (o, t) => o.rotation.set(.3, t * .2, 0));
  },
  // Load balancing: one circle that hands on to several, in turn
  balancer() {
    const s = shape(), ends = [[.78, .72], [.86, 0], [.78, -.72]];
    ends.forEach(([x, y]) => { const a = Math.atan2(y, x + .38), c = Math.cos(a), d = Math.sin(a), at = (r, w) => [-.38 + c * r - d * w, d * r + c * w], far = Math.hypot(x + .38, y) - .22; cut(s, [[at(.6, .045), at(far, .045), at(far, -.045), at(.6, -.045)]], .1, {tone: .7, paint: BRAND.balancing, ...flat}); });
    hoop(s, .62, .5, .3, {tone: .95, paint: BRAND.balancing, at: [-.38, 0, 0]});
    disc(s, .5, .08, {tone: .12, at: [-.38, 0, 0], lines: false});
    ends.forEach(([x, y]) => { hoop(s, .24, .14, .3, {tone: .95, paint: BRAND.balancing, at: [x, y, 0]}); disc(s, .14, .08, {tone: .12, at: [x, y, 0], lines: false}); });
    s.part(disc(shape(), .09, .14, {tone: INK, ...flat}), [0, 0, .12], (o, t) => {
      const turn = Math.floor(t / 1.1), k = t / 1.1 - turn, [x, y] = ends[turn % 3];
      o.position.set(-.38 + (x + .38) * k, y * k, .14);
    });
    return shape().part(s, [0, 0, 0], sway(.3));
  },
  // Bedrock: a layered hexagon of rock with circuits that end in nodes
  bedrock() {
    const s = shape(), hex = (r, y) => Array.from({length: 6}, (_, i) => [Math.cos(i / 6 * TAU + TAU / 12) * r, Math.sin(i / 6 * TAU + TAU / 12) * r * 1.02 + y]);
    cut(s, [hex(1.05, 0), hex(.93, 0)], .5, {tone: .9, paint: BRAND.bedrock});
    cut(s, [hex(.93, 0)], .1, {tone: .1, at: [0, 0, -.12], lines: false});
    const lit = [[0, 0], [0, .52], [.45, .26], [.45, -.26], [0, -.52], [-.45, -.26], [-.45, .26]];
    [[0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [0, 6], [1, 2], [3, 4], [5, 6]].forEach(([a, b]) => s.line([...lit[a], .06], [...lit[b], .06], {accent: 1, width: 1.7}));
    lit.forEach(([x, y], i) => s.part(disc(shape(), i ? .1 : .19, .18, {tone: INK, ...flat}), [x, y, .06], (o, t) => { o.scale.setScalar(.75 + .5 * blink(t, .4, i, 7)); }));
    return shape().part(s, [0, 0, 0], sway(.35));
  },
  // The image registry: shipping containers
  freight() {
    const s = shape();
    for (const [x, y, tone] of [[-.56, -.42, .5], [.56, -.42, .3], [-.1, .32, .65]]) {
      s.box(1.05, .66, .8, {at: [x, y, 0], tone});
      for (let i = -3; i <= 3; i++) s.line([x + i * .14, y - .26, .41], [x + i * .14, y + .26, .41], {alpha: .7});
    }
    return shape().part(s, [0, 0, 0], sway(.4, .35));
  },
  // Secrets: a padlock that opens and closes
  padlock() {
    const s = cut(shape(), [rounded(1.25, 1, .16, [0, -.38])], .5, {tone: .5, corner: 9});
    disc(s, .15, .08, {tone: INK, at: [0, -.3, .28], ...flat});
    cut(s, [[[-.055, -.36], [.055, -.36], [.09, -.68], [-.09, -.68]]], .08, {tone: INK, at: [0, 0, .28], ...flat});
    const bow = [], arc = (r, from, to) => { for (let i = 0; i <= 16; i++) { const a = from + (to - from) * i / 16; bow.push([Math.cos(a) * r, .38 + Math.sin(a) * r]); } };
    bow.push([.45, -.05]); arc(.45, 0, Math.PI); bow.push([-.45, -.05], [-.31, -.05]); arc(.31, Math.PI, 0); bow.push([.31, -.05]);
    s.part(cut(shape(), [bow], .16, {tone: INK, ...flat}), [0, 0, 0], (o, t) => { o.position.y = Math.max(0, Math.sin(t * .8) - .6) * .45; });
    return shape().part(s, [0, 0, 0], sway(.35));
  },
  // The audit log: a scroll of lines, with a magnifier over it
  audit() {
    const s = cut(shape(), [rounded(1.35, 1.75, .08)], .1, {tone: .16, corner: 9});
    [.8, .55, .9, .45, .75, .6].forEach((w, i) => s.line([-.5, .62 - i * .24, .07], [-.5 + w, .62 - i * .24, .07], accent));
    const glass = hoop(shape(), .34, .27, .1, {tone: INK, ...flat});
    cut(glass, [[[.2, -.26], [.26, -.2], [.56, -.5], [.5, -.56]]], .1, {tone: INK, ...flat});
    return shape().part(s.part(glass, [.2, 0, .22], (o, t) => { o.position.y = Math.sin(t * .6) * .5; }), [0, 0, 0], sway(.25));
  },

  // ---- Parts without a logo ----

  // The browser: a page with a heartbeat, and a pointer
  browser() {
    const s = cut(shape(), [rounded(2.3, 1.6, .12)], .12, {tone: .1, corner: 9});
    s.line([-1.15, .48, .07], [1.15, .48, .07]);
    for (const x of [-.95, -.78, -.61]) disc(s, .055, .04, {tone: INK, at: [x, .64, .07], lines: false});
    s.path([[-.9, -.15], [-.45, -.15], [-.32, .02], [-.2, -.15], [-.08, -.15], [.03, .3], [.18, -.55], [.3, -.15], [.9, -.15]].map(([x, y]) => [x, y, .08]), {accent: 1, width: 1.8});
    const arrow = cut(shape(), [[[0, 0], [0, -.62], [.15, -.48], [.26, -.72], [.37, -.67], [.26, -.44], [.46, -.42]]], .1, {tone: INK, ...flat});
    return s.part(arrow, [0, 0, 0], (o, t) => o.position.set(.45 + Math.sin(t * .7) * .25, -.15 + Math.sin(t * 1.1) * .12, .26));
  },
  // The chat: two speech bubbles, the front one being typed
  chat() {
    const front = shape(), body = rounded(1.5, .95, .24);
    const talk = side => { const i = 17; return [...body.slice(0, i + 1), ...(side < 0 ? [[-.42, -.475], [-.55, -.85], [-.1, -.475]] : [[.1, -.475], [.55, -.85], [.42, -.475]]), ...body.slice(i + 1)]; };
    cut(front, [talk(-1)], .24, {tone: .6, corner: 9});
    for (let i = 0; i < 3; i++) front.part(disc(shape(), .11, .1, {tone: INK, ...flat}), [(i - 1) * .36, 0, .16], (o, t) => { o.position.y = Math.max(0, Math.sin((t * .9 - i * .14) * TAU)) * .13; });
    const back = cut(shape(), [talk(1)], .2, {tone: .18, corner: 9});
    return shape().part(shape().part(back, [.38, .4, -.3]).part(front, [-.2, -.12, .1]), [0, 0, 0], sway(.25));
  },
  // The Data API: a patient's chart on a clipboard
  chart() {
    const s = cut(shape(), [rounded(1.5, 1.95, .14, [0, -.08])], .16, {tone: .5, corner: 9});
    cut(s, [rect(1.22, 1.55, [0, -.18])], .04, {tone: .05, at: [0, 0, .11], ...flat});
    cut(s, [rounded(.7, .28, .1, [0, .88])], .2, {tone: INK, at: [0, 0, .1], corner: 9, ...flat});
    s.path([[-.5, .22], [-.22, .22], [-.13, .36], [-.04, .22], [.04, .5], [.15, -.02], [.23, .22], [.5, .22]].map(([x, y]) => [x, y, .15]), {accent: 1, width: 2});
    [.8, .55, .7].forEach((w, i) => s.line([-.28, -.28 - i * .24, .15], [-.28 + w, -.28 - i * .24, .15], {alpha: .85}));
    for (let i = 0; i < 3; i++) s.part(disc(shape(), .06, .05, {tone: 1, ...flat}), [-.44, -.28 - i * .24, .15], (o, t) => { o.scale.setScalar(.6 + .7 * blink(t, .35, i, 3)); });
    return shape().part(s, [0, 0, 0], sway(.3));
  },
  // The Agent API: a robot's head that listens
  robot() {
    const s = cut(shape(), [rounded(1.5, 1.1, .26, [0, -.12])], .7, {tone: .8, corner: 9});
    cut(s, [rounded(1.12, .62, .2, [0, -.08])], .06, {tone: .02, at: [0, 0, .38], corner: 9, ...flat});
    for (const x of [-.28, .28]) s.part(disc(shape(), .13, .08, {tone: INK, ...flat}), [x, -.06, .43], (o, t) => { o.scale.y = t * .25 % 1 > .96 ? .15 : 1; });
    for (const x of [-.87, .87]) s.box(.2, .42, .3, {at: [x, -.12, 0], tone: .6});
    s.line([0, .43, 0], [0, .78, 0], {width: 1.8});
    return shape().part(s.part(shape().solid(new IcosahedronGeometry(.13, 1), {tone: INK, alpha: .5}), [0, .86, 0], (o, t) => { o.scale.setScalar(.8 + .6 * blink(t, .5, 0, 1)); }), [0, 0, 0], sway(.35));
  },
  // The worker: a turning gear and a wrench
  gear() {
    const teeth = [], n = 10;
    for (let i = 0; i < n; i++) for (const [k, r] of [[-.3, .74], [-.18, .98], [.18, .98], [.3, .74]]) { const a = (i + k) / n * TAU; teeth.push([Math.cos(a) * r, Math.sin(a) * r]); }
    const s = shape().part(cut(shape(), [teeth, round(.34)], .3, {tone: .85, corner: .7}), [0, 0, 0], (o, t) => { o.rotation.z = t * .5; });
    const tool = [], arc = (from, to) => { for (let i = 0; i <= 9; i++) { const a = (from + (to - from) * i / 9) / 360 * TAU; tool.push([Math.cos(a) * .34, .72 + Math.sin(a) * .34]); } };
    arc(115, 246); tool.push([-.13, -.85], [-.06, -.95], [.06, -.95], [.13, -.85]); arc(-66, 65); tool.push([.13, .76], [0, .68], [-.13, .76]);
    return shape().part(s.part(cut(shape(), [tool], .16, {tone: INK, ...flat}), [0, 0, .32], (o, t) => { o.rotation.z = -.75 + Math.sin(t * 1.2) * .16; }), [0, 0, 0], sway(.25));
  },
  // The Hub API: files drop into a tray
  intake() {
    const s = cut(shape(), [[[-1.05, -.15], [-.62, -.15], [-.45, -.45], [.45, -.45], [.62, -.15], [1.05, -.15], [1.05, -.95], [-1.05, -.95]]], .95, {tone: .5});
    for (let i = 0; i < 3; i++) {
      const sheet = cut(shape(), [[[-.36, -.42], [.36, -.42], [.36, .24], [.16, .44], [-.36, .44]]], .05, {tone: .12});
      sheet.path([[.16, .44, .03], [.16, .24, .03], [.36, .24, .03]], flat);
      [.5, .35, .45].forEach((w, k) => sheet.line([-.24, .12 - k * .17, .04], [-.24 + w, .12 - k * .17, .04], accent));
      s.part(sheet, [0, 0, 0], (o, t) => {
        const k = (t * .22 + i / 3) % 1;
        o.position.set((i - 1) * .24, .95 - k * 1.5, (i - 1) * .22);
        o.rotation.z = (i - 1) * -.16 * (1 - k);
        o.scale.setScalar(Math.max(.001, Math.min(1, k * 8, (1 - k) * 5)));
      });
    }
    return shape().part(s, [0, 0, 0], sway(.25));
  },
  // The three topics: a test tube, a member's card and a claim
  flask() {
    const s = cut(shape(), [[[-.26, .9], [.26, .9], [.26, .78], [.2, .78], [.2, .2], [.72, -.72], [.6, -.92], [-.6, -.92], [-.72, -.72], [-.2, .2], [-.2, .78], [-.26, .78]]], .26, {tone: .12});
    cut(s, [[[-.42, -.2], [.42, -.2], [.64, -.7], [.55, -.84], [-.55, -.84], [-.64, -.7]]], .2, {tone: .8, lines: false, at: [0, 0, .06]});
    for (let i = 0; i < 3; i++) s.part(disc(shape(), .07, .06, {tone: INK, ...flat}), [0, 0, 0], (o, t) => { const k = (t * .4 + i / 3) % 1; o.position.set((i - 1) * .2, -.7 + k * .7, .2); o.scale.setScalar(Math.max(.001, 1 - k)); });
    return shape().part(s, [0, 0, 0], sway(.3));
  },
  card() {
    const s = cut(shape(), [rounded(1.9, 1.25, .14)], .1, {tone: .25, corner: 9});
    disc(s, .19, .06, {tone: INK, at: [-.52, .16, .08], ...flat});
    cut(s, [[[-.82, -.36], [-.78, -.16], [-.62, -.06], [-.42, -.06], [-.26, -.16], [-.22, -.36]]], .06, {tone: INK, at: [0, 0, .08], ...flat});
    [.7, .5, .6].forEach((w, i) => s.line([.02, .28 - i * .24, .07], [.02 + w, .28 - i * .24, .07], {accent: 1, width: 1.6}));
    return shape().part(s, [0, 0, 0], sway(.35));
  },
  claim() {
    const s = cut(shape(), [[[-.62, .95], [.62, .95], [.62, -.8], [.41, -.95], [.21, -.8], [0, -.95], [-.21, -.8], [-.41, -.95], [-.62, -.8]]], .1, {tone: .25});
    [.75, .5, .65].forEach((w, i) => s.line([-.4, .68 - i * .22, .07], [-.4 + w, .68 - i * .22, .07], accent));
    s.line([0, .04, .07], [0, -.68, .07], {width: 1.7}).path([[.2, -.12], [.08, -.06], [-.12, -.08], [-.19, -.2], [-.1, -.3], [.12, -.35], [.2, -.46], [.12, -.58], [-.08, -.6], [-.21, -.52]].map(([x, y]) => [x, y, .07]), {accent: 1, width: 2});
    return shape().part(s, [0, 0, 0], sway(.35));
  },
  // A service that doesn't exist yet: a dashed box with a plus
  future() {
    const s = ghost(shape().box(1.5, 1.5, 1.5, {body: false}));
    const plus = shape().line([-.3, 0, 0], [.3, 0, 0], {width: 2}).line([0, -.3, 0], [0, .3, 0], {width: 2});
    return shape().part(s, [0, 0, 0], (o, t) => o.rotation.set(.3, .5 + t * .15, 0)).part(plus, [0, 0, 0]);
  }
};
