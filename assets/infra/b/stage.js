// Draws one system and moves the camera, the light and the signals. main.js puts the buttons and panels on top.
import {
  BufferAttribute, BufferGeometry, ColorManagement, Group, LinearSRGBColorSpace, Mesh, PerspectiveCamera, Points, Scene, Vector3, WebGLRenderer
} from './vendor/three-0.188.0.min.js';
import {Lines, look, sharedUniforms, skyMaterial, starMaterial} from './gl.js';
import {shapes} from './shapes.js';
import {scenes} from './scenes.js';

const TAU = Math.PI * 2;
const COLORS = {ink: [.87, .93, .97], teal: [.376, .878, .851], amber: [1, .769, .42], violet: [.725, .635, 1]};
const FAINT = [.36, .5, .58];
const FOV = 32, HALF = Math.tan(FOV * Math.PI / 360);
// Shapes with many lines close together need less glow each
const DENSE = {mind: .3, neurons: .4, chip: .7, globe: .6};
const clamp = (x, low, high) => Math.min(high, Math.max(low, x));
const ease = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const toward = (value, goal, rate, dt) => goal + (value - goal) * Math.exp(-rate * dt);

function buildShape(shape, tint, material, dispose, ghost = true) {
  const group = new Group(), moving = [];
  if (shape.lines.length) {
    const lines = new Lines(shape.lines.length);
    for (const {a, b, accent, alpha, width} of shape.lines) if (alpha) lines.add(...a, ...b, accent ? tint : COLORS.ink, alpha, width);
    lines.commit();
    dispose.push(lines.geometry);
    group.add(lines.mesh(material.line, 3));
    if (ghost) group.add(lines.mesh(material.ghost, 2));
  }
  for (const body of shape.bodies) {
    const mesh = new Mesh(body, material.fill);
    mesh.renderOrder = 1;
    dispose.push(body);
    group.add(mesh);
  }
  for (const {shape: child, at, move} of shape.parts) {
    const built = buildShape(child, tint, material, dispose, ghost);
    built.group.position.set(...at);
    if (move) moving.push([built.group, move]);
    moving.push(...built.moving);
    group.add(built.group);
  }
  return {group, moving};
}

export class Stage {
  constructor({reduced, onLayout, onQuality}) {
    ColorManagement.enabled = false;
    this.renderer = new WebGLRenderer({antialias: true, powerPreference: 'high-performance'});
    this.renderer.outputColorSpace = LinearSRGBColorSpace;
    this.canvas = this.renderer.domElement;
    this.reduced = reduced;
    this.onLayout = onLayout;
    this.onQuality = onQuality;
    this.world = new Scene();
    this.camera = new PerspectiveCamera(FOV, 1, .3, 400);
    this.shared = sharedUniforms();
    this.time = 0;
    this.size = [1, 1];
    this.quality = 1;
    this.insets = {left: 0, right: 0, top: 0, bottom: 0};
    this.orbit = {yaw: 0, pitch: 0};
    this.lean = {yaw: 0, pitch: 0};
    this.turn = 0;
    this.rig = {};   // name: [value, speed, goal]
    this.veil = 0;
    this.scratch = new Vector3();
    this.addSky();
  }

  // Background, stars and the batch that is written again on each frame
  addSky() {
    const triangle = new BufferGeometry();
    triangle.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    this.sky = new Mesh(triangle, skyMaterial(this.shared));
    this.sky.frustumCulled = false;
    this.sky.renderOrder = -2;
    const count = 900, place = new Float32Array(count * 3), kind = new Float32Array(count * 3);
    let seed = 7;
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < count; i++) {
      const near = i < 150, r = near ? 8 + random() * 24 : 45 + random() * 80, a = random() * TAU, y = random() * 2 - 1, flat = Math.sqrt(1 - y * y);
      place.set([Math.cos(a) * flat * r, y * r * (near ? .5 : .8), Math.sin(a) * flat * r], i * 3);
      kind.set([near ? .7 + random() * .7 : .6 + random() ** 4 * 2, .3 + random() * 1.4, random() ** 2], i * 3);
    }
    const stars = new BufferGeometry();
    stars.setAttribute('position', new BufferAttribute(place, 3));
    stars.setAttribute('aStar', new BufferAttribute(kind, 3));
    this.stars = new Points(stars, starMaterial(this.shared));
    this.stars.frustumCulled = false;
    this.stars.renderOrder = -1;
    this.live = new Lines(3000);
    this.liveLook = look(this.shared, COLORS.ink);
    this.liveLook.uniforms.uGlow.value = .55;
    this.world.add(this.sky, this.stars, this.live.mesh(this.liveLook.line, 4));
  }

  load(id, phone) {
    this.clear();
    const scene = this.scene = scenes[id];
    this.id = id;
    this.phone = phone;
    this.trash = [];
    this.root = new Group();
    this.world.add(this.root);
    this.nodes = {};
    this.links = {};
    this.signals = [];
    this.active = null;      // the part whose panel is open
    this.step = null;        // the step of a demo that is showing
    this.hovered = null;
    this.fold = [0, 0];
    this.born = this.time;
    this.orbit.yaw = this.orbit.pitch = this.turn = 0;
    const order = Object.keys(scene.nodes);
    for (const [nodeId, def] of Object.entries(scene.nodes)) this.addNode(nodeId, def, order.indexOf(nodeId));
    for (const [linkId, def] of Object.entries(scene.links)) this.addLink(...linkId.split('>'), def);
    this.foldLinks = (scene.foldLinks || []).map(([a, b]) => this.findLink(a, b) || this.addLink(a, b, {color: scene.nodes[b].color, onlyFolded: true}));
    this.addGround(scene);
    this.story = scene.story.map(({run, every, wait}) => ({run, every, next: this.time + wait}));
    this.goHome(true);
  }

  place(def) { return this.phone ? def.m : def.p; }

  addNode(id, def, index) {
    const tint = COLORS[def.color || 'teal'], material = look(this.shared, tint);
    const node = this.nodes[id] = {
      id, def, tint, material, at: new Vector3(...this.place(def)), home: new Vector3(...this.place(def)), moving: [], bots: [],
      size: 1, dim: 0, glow: 0, flash: 0, lost: 0, delay: .15 + index * (this.id === 'scale' ? .07 : .1), grown: 0, seed: index * 1.7
    };
    const ring = this.scene.ring;
    if (ring?.node === id) {
      const [cx, , cz] = this.phone ? ring.phoneCenter : ring.center;
      node.home.copy(this.ringPoint(Math.atan2(node.home.z - cz, node.home.x - cx)));
      node.at.copy(node.home);
    }
    node.group = new Group();
    this.trash.push(material);
    if (def.swarm) {
      for (let i = 0; i < def.swarm; i++) {
        const {group} = buildShape(shapes.bot(), tint, material, this.trash, false);
        node.bots.push({group, at: new Vector3()});
        this.root.add(group);
      }
    } else {
      const built = buildShape(shapes[def.shape](), tint, material, this.trash);
      node.moving = built.moving;
      node.body = built.group;
      node.group.add(built.group);
      if (def.off) { material.uniforms.uAlpha.value = .8; }
    }
    this.root.add(node.group);
  }

  addLink(from, to, def) {
    const material = look(this.shared, COLORS[def.color || 'ink'], {dash: def.dash || 0, width: .95, alpha: def.faint ? .4 : .8});
    const lines = new Lines(48);
    const link = this.links[`${from}>${to}`] = {from: this.nodes[from], to: this.nodes[to], def, material, lines, dim: 0, glow: 0, length: 1, points: new Float32Array(49 * 3)};
    this.trash.push(material, lines.geometry);
    link.mesh = lines.mesh(material.line, 2);
    link.mesh.visible = !def.bare;
    this.root.add(link.mesh);
    this.shapeLink(link);
    return link;
  }

  shapeLink(link) {
    const {from, to, def, lines, points} = link, a = from.at, b = to.at, bend = (this.phone && def.phoneBend) || def.bend || [0, 0, 0];
    const color = def.color && def.color !== 'ink' ? COLORS[def.color].map((c, i) => c * .7 + FAINT[i] * .3) : COLORS.ink.map(c => c * .75);
    const flat = 1 - this.fold[0] * .8;
    const spot = (t, i) => {
      const u = 1 - t, w0 = u * u * u, w1 = 3 * u * u * t, w2 = 3 * u * t * t, w3 = t * t * t, p = ['x', 'y', 'z'][i], d = b[p] - a[p];
      return w0 * a[p] + w1 * (a[p] + d * .33 + bend[i] * 1.2 * flat) + w2 * (b[p] - d * .33 + bend[i] * 1.2 * flat) + w3 * b[p];
    };
    link.length = 0;
    lines.used = 0;
    for (let s = 0; s <= 48; s++) {
      for (let i = 0; i < 3; i++) points[s * 3 + i] = spot(s / 48, i);
      if (!s) continue;
      const k = s * 3;
      link.length += Math.hypot(points[k] - points[k - 3], points[k + 1] - points[k - 2], points[k + 2] - points[k - 1]);
      lines.add(points[k - 3], points[k - 2], points[k - 1], points[k], points[k + 1], points[k + 2], color, .75, 1, 0, (s - 1) / 48, s / 48);
    }
    lines.commit();
  }

  findLink(a, b) { return this.links[`${a}>${b}`] || this.links[`${b}>${a}`]; }

  ringPoint(angle, out = new Vector3()) {
    const ring = this.scene.ring, r = this.phone ? ring.phoneRadius : ring.radius, [x, y, z] = this.phone ? ring.phoneCenter : ring.center;
    const u = Math.cos(angle) * r, v = Math.sin(angle) * r;
    return out.set(x + u, y - v * Math.sin(ring.tilt * (this.phone ? 2.4 : 4)) , z + v * Math.cos(ring.tilt * (this.phone ? 2.4 : 4)));
  }

  // What each system stands on: Mission Control's ring, the app disc, or the blueprint floor
  addGround({ring, disc, floor, cluster}) {
    this.ground = look(this.shared, COLORS.teal);
    this.trash.push(this.ground);
    const lines = new Lines(1400), p = new Vector3(), q = new Vector3();
    this.floorY = null;
    if (ring) {
      for (let i = 0; i < 180; i++) {
        this.ringPoint(i / 180 * TAU, p); this.ringPoint((i + 1) / 180 * TAU, q);
        lines.add(p.x, p.y, p.z, q.x, q.y, q.z, FAINT, .75, .9);
        if (i % 3) continue;
        const tall = i % 15 ? .12 : .34;
        lines.add(p.x, p.y - tall, p.z, p.x, p.y + tall, p.z, i % 15 ? FAINT : COLORS.teal, .8, .9);
      }
    }
    if (disc && !this.phone) {
      this.floorY = disc.y;
      disc.radii.forEach((r, k) => {
        const n = 60 + k * 30;
        for (let i = 0; i < n; i++) {
          if (k % 2 && i % 2) continue;
          const a = i / n * TAU, b = (i + 1) / n * TAU;
          lines.add(Math.cos(a) * r * 1.22, disc.y, Math.sin(a) * r, Math.cos(b) * r * 1.22, disc.y, Math.sin(b) * r, FAINT, .42, .8);
        }
      });
      for (let i = 0; i < 48; i++) {
        const a = i / 48 * TAU, r = disc.radii.at(-1), long = i % 4 ? .25 : .7;
        lines.add(Math.cos(a) * r * 1.22, disc.y, Math.sin(a) * r, Math.cos(a) * (r + long) * 1.22, disc.y, Math.sin(a) * (r + long), FAINT, .5, .8);
      }
    }
    if (floor && !this.phone) {
      const y = this.floorY = floor.y, step = 1.6;
      const fade = (x, z) => Math.exp(-((x - 1) ** 2 / 170 + z * z / 60)) * .3;
      for (let i = -12; i <= 12; i++) for (let j = -7; j <= 7; j++) {
        const x = i * step, z = j * step;
        lines.add(x, y, z, x + step, y, z, FAINT, fade(x + step / 2, z), .8);
        lines.add(x, y, z, x, y, z + step, FAINT, fade(x, z + step / 2), .8);
      }
      const outline = (shape, color, alpha, width, grow, dashed) => shape.forEach(([x, z], i) => {
        const [u, w] = shape[(i + 1) % shape.length], parts = dashed ? 24 : 1;
        for (let k = 0; k < parts; k++) {
          const s = k / parts, e = (k + (dashed ? .5 : 1)) / parts, g = value => value * grow;
          lines.add(g(x + (u - x) * s) , y + .02, g(z + (w - z) * s), g(x + (u - x) * e), y + .02, g(z + (w - z) * e), color, alpha, width);
        }
      });
      outline(cluster.shape, COLORS.teal, .85, 1.5, 1);
      outline(cluster.shape, COLORS.teal, .3, 1, .97);
      outline(cluster.network, COLORS.ink, .38, 1, 1, true);
    }
    if (floor && this.phone) for (let i = 0; i < 40; i++) lines.add(-5.6 + i * .28, 9.4, 0, -5.46 + i * .28, 9.4, 0, COLORS.teal, .6, 1);
    lines.commit();
    this.trash.push(lines.geometry);
    this.root.add(lines.mesh(this.ground.line, 1));
  }

  // ---- The camera ----

  aim(goals, now) {
    for (const [name, goal] of Object.entries(goals)) {
      const spring = this.rig[name] ||= [goal, 0, goal];
      spring[2] = goal;
      if (now || this.reduced) { spring[0] = goal; spring[1] = 0; }
    }
  }
  // Find the distance and the centre that fit some spheres into the free part of the view
  fit(items, yaw, pitch) {
    const [w, h] = this.size, {left, right, top, bottom} = this.insets;
    const wide = Math.max(80, w - left - right), high = Math.max(80, h - top - bottom);
    const halfX = HALF * w / h * wide / w, halfY = HALF * high / h;
    const sy = Math.sin(yaw), cy = Math.cos(yaw), sp = Math.sin(pitch), cp = Math.cos(pitch);
    const ax = [cy, 0, -sy], ay = [-sy * sp, cp, -cy * sp], az = [sy * cp, sp, cy * cp];
    const dot = (a, p) => a[0] * p.x + a[1] * p.y + a[2] * p.z;
    const seen = items.map(({at, r}) => [dot(ax, at), dot(ay, at), dot(az, at), r]);
    const mid = i => seen.reduce((sum, p) => sum + p[i], 0) / seen.length;
    let ox = mid(0), oy = mid(1), far = 40;
    const oz = mid(2);
    for (let i = 0; i < 40; i++) {
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      for (const [x, y, z, r] of seen) {
        const d = Math.max(1, far - (z - oz));
        x0 = Math.min(x0, (x - ox - r) / d); x1 = Math.max(x1, (x - ox + r) / d);
        y0 = Math.min(y0, (y - oy - r) / d); y1 = Math.max(y1, (y - oy + r) / d);
      }
      ox += far * (x0 + x1) / 2; oy += far * (y0 + y1) / 2;
      const need = Math.max((x1 - x0) / 2 / halfX, (y1 - y0) / 2 / halfY);
      far = clamp(far * (.35 + .65 * need), 5, 140);
    }
    return {
      x: ax[0] * ox + ay[0] * oy + az[0] * oz, y: ay[1] * oy + az[1] * oz, z: ax[2] * ox + ay[2] * oy + az[2] * oz, far,
      cx: (left + wide / 2) / w - .5, cy: (top + high / 2) / h - .5
    };
  }
  frame(items, yaw, pitch, blur, now, grow = 1) {
    const {x, y, z, far, cx, cy} = this.fit(items, yaw, pitch);
    this.aim({x, y, z, far: Math.log(far * grow), cx, cy, yaw, pitch, blur}, now);
  }
  spheres(ids, grow = 1) {
    return ids.map(id => this.nodes[id]).filter(node => node && this.sizeOf(node, this.fold[1]) > 0).map(node => ({at: this.goalOf(node, this.fold[1]), r: node.def.r * grow}));
  }
  baseYaw() { return (this.phone ? this.scene.phoneView : this.scene.view).yaw; }
  goHome(arrive) {
    const {yaw, pitch} = this.phone ? this.scene.phoneView : this.scene.view, all = this.spheres(Object.keys(this.nodes), 1.05);
    if (arrive && !this.reduced) {
      this.frame(all, yaw + .55, pitch + .22, 9, true, 1.75);
    }
    let grow = 1;
    if (this.scene.free && !this.phone) {
      // This one turns, so leave room for its widest side
      const now = this.fit(all, yaw, pitch).far;
      for (let i = 1; i < 6; i++) grow = Math.max(grow, this.fit(all, yaw + (i - 3) * .15, pitch).far / now);
      grow = Math.min(grow, 1.08);
    }
    this.frame(all, this.nearest(yaw), pitch, 2.6, this.reduced, grow);
  }
  nearest(yaw) {
    const from = this.rig.yaw?.[0] ?? yaw;
    return from + ((yaw - from + Math.PI) % TAU + TAU) % TAU - Math.PI;
  }
  flyTo(ids, close) {
    const items = this.spheres(ids, close ? 1 : 1.25), first = items[0].at, scene = this.scene;
    const {yaw, pitch} = this.phone ? scene.phoneView : scene.view;
    let angle = yaw + clamp(first.x * -.022, -.3, .3) + .12;
    if (scene.free && !this.phone && Math.hypot(first.x, first.z) > 3) angle = clamp(Math.atan2(first.x, first.z) * .55, -1.1, 1.1);
    this.orbit.yaw = this.orbit.pitch = this.turn = 0;
    if (close) items.forEach(item => { item.r *= this.phone ? 2.5 : 3.1; });
    this.frame(items, this.nearest(angle), pitch * (close ? .75 : 1), close ? 8 : 4);
  }

  // ---- What is lit ----

  neighbours(part) {
    const near = new Set(), links = new Set();
    for (const link of Object.values(this.links)) {
      if (link.def.onlyFolded) continue;
      if (link.from.def.part === part || link.to.def.part === part) { near.add(link.from.id); near.add(link.to.id); links.add(link); }
    }
    return {near, links};
  }
  setHover(part) {
    if (part === this.hovered) return;
    this.hovered = part;
    this.hoverSet = part ? this.neighbours(part) : null;
  }
  open(partId, nodeId) {
    const part = this.scene.parts[partId];
    this.active = partId;
    this.step = null;
    this.setFold(0);
    this.signals = [];
    this.litNodes = new Set(Object.values(this.nodes).filter(node => node.def.part === partId).map(node => node.id));
    this.main = nodeId || part.at || [...this.litNodes][0];
    this.litLinks = new Set();
    for (const run of part.path) this.light(run);
    this.loops = part.path.map((run, i) => ({run, next: this.time + .7 + i * .45}));
    if (part.frame) this.flyTo(part.frame, false);
    else this.flyTo([this.main], true);
  }
  light(run) {
    run.forEach((id, i) => {
      this.litNodes.add(id);
      const link = i && this.findLink(run[i - 1], id);
      if (link) this.litLinks.add(link);
    });
  }
  close() {
    this.active = this.step = null;
    this.setFold(0);
    this.signals = [];
    this.story.forEach((item, i) => { item.next = this.time + .8 + i * .7; });
    this.goHome();
  }
  play(step, demo) {
    this.signals = [];
    this.loops = [];
    this.step = step;
    this.litLinks = new Set();
    this.litNodes = new Set(demo.frame);
    if (step.fold != null) {
      this.setFold(step.fold);
      Object.values(this.nodes).forEach(node => this.litNodes.add(node.id));
      Object.values(this.links).forEach(link => this.litLinks.add(link));
      if (step.fold) this.loops = [['browser', 'data', 'agent', 'bedrock'], ['browser', 'data', 'hub', 'hubdb']].map((run, i) => ({run, next: this.time + 1.8 + i * .8}));
    }
    this.light(step.run);
    if (step.hold) this.litNodes.add(step.hold);
    this.flyTo(step.frame || demo.frame, false);
    if (step.run.length) for (let i = 0; i < (step.burst || 1); i++) this.send(step.run, 1, .55 + i * .22, i);
  }
  setFold(goal) { this.fold[1] = this.scene.fold ? goal : 0; }
  goalOf(node, fold) {
    const to = fold && this.scene.fold?.[node.id];
    return to ? new Vector3(...this.place(to)) : node.home;
  }
  sizeOf(node, fold) { return fold ? this.scene.fold?.[node.id]?.s ?? 1 : 1; }

  // ---- Signals ----

  send(run, strength = 1, wait = 0, lane = 0) {
    if (this.reduced) return;
    const legs = [];
    for (let i = 1; i < run.length; i++) {
      const link = this.findLink(run[i - 1], run[i]);
      if (link) legs.push({link, back: link.from.id !== run[i - 1], to: this.nodes[run[i]]});
    }
    if (legs.length) this.signals.push({legs, leg: 0, t: -wait * 2, strength, lane});
  }
  duration(run) { return run.slice(1).reduce((sum, id, i) => sum + Math.max(.55, (this.findLink(run[i], id)?.length || 0) / 7.5) + .12, 0); }

  linkPoint(link, t, out, lane) {
    if (link.def.bare) {
      // Out to one of the sub-agents, wherever it is now
      const bot = link.to.bots[lane % link.to.bots.length];
      return out.lerpVectors(link.from.at, bot.at, t);
    }
    const f = clamp(t, 0, 1) * 48, i = Math.min(47, Math.floor(f)), k = f - i, p = link.points;
    return out.set(p[i * 3] + (p[i * 3 + 3] - p[i * 3]) * k, p[i * 3 + 1] + (p[i * 3 + 4] - p[i * 3 + 1]) * k, p[i * 3 + 2] + (p[i * 3 + 5] - p[i * 3 + 2]) * k);
  }
  moveSignals(dt) {
    const a = this.scratch, b = this.other ||= new Vector3();
    this.signals = this.signals.filter(signal => {
      const {link, back, to} = signal.legs[signal.leg];
      const time = Math.max(.55, link.length / 7.5);
      signal.t += signal.t < 0 ? dt * 2 : dt / time;
      if (signal.t < 0) return true;
      const last = signal.leg === signal.legs.length - 1, tint = to.tint, power = signal.strength * clamp(link.dim * 1.3, 0, 1) * link.from.grown * link.to.grown;
      if (power > .02) {
        const head = Math.min(1, signal.t), tail = clamp(2.4 / link.length, .06, .6), steps = 14;
        const at = (t, out) => this.linkPoint(link, back ? 1 - t : t, out, signal.lane);
        at(Math.max(0, head - tail), a);
        for (let k = 1; k <= steps; k++) {
          at(Math.max(0, head - tail + tail * k / steps), b);
          this.live.add(a.x, a.y, a.z, b.x, b.y, b.z, tint, (k / steps) ** 2 * power * 1.2, 1 + 2 * k / steps);
          a.copy(b);
        }
        this.live.add(b.x, b.y, b.z, b.x, b.y, b.z, COLORS.ink, 1.3 * power, 4.6, 1);
      }
      if (signal.t < 1) return true;
      to.flash = Math.max(to.flash, .85 * power);
      signal.lane += link.def.bare && back ? 1 : 0;
      signal.leg++;
      signal.t = -.2;
      return !last;
    });
  }
  schedule() {
    if (this.reduced || this.time - this.born < 1.6) return;
    if (this.active) {
      for (const item of this.loops) if (this.time >= item.next) {
        this.send(item.run, 1, 0, Math.floor(this.time));
        item.next = this.time + Math.max(1.9, this.duration(item.run) * .5);
      }
      return;
    }
    for (const item of this.story) if (this.time >= item.next) {
      this.send(item.run, .95, 0, Math.floor(this.time));
      item.next = this.time + item.every;
    }
  }

  // ---- Each frame ----

  update(dt) {
    this.time += dt;
    const t = this.reduced ? 3.2 : this.time, still = this.reduced;
    this.shared.uTime.value = t;
    this.live.used = 0;
    if (still) for (const node of Object.values(this.nodes)) node.grown = 1;

    if (Math.abs(this.fold[0] - this.fold[1]) > .0005) {
      this.fold[0] = still ? this.fold[1] : toward(this.fold[0], this.fold[1], 2.6, dt);
      if (Math.abs(this.fold[0] - this.fold[1]) < .001) this.fold[0] = this.fold[1];
      const k = this.fold[0];
      for (const node of Object.values(this.nodes)) {
        const to = this.scene.fold[node.id];
        if (!to) continue;
        node.at.set(...this.place(to)).sub(node.home).multiplyScalar(k).add(node.home);
        node.at.y += Math.sin(k * Math.PI) * .8;
        node.size = 1 + (to.s - 1) * k;
      }
      for (const link of Object.values(this.links)) this.shapeLink(link);
    }
    for (const node of Object.values(this.nodes)) this.updateNode(node, t, dt, still);
    for (const link of Object.values(this.links)) this.updateLink(link, dt, still);
    this.updateGround(t, dt, still);
    this.schedule();
    this.moveSignals(still ? 0 : dt);
    if (this.step?.hold && !this.signals.length) this.drawWaiting(this.nodes[this.step.hold], t);
    this.live.commit();
    this.updateCamera(dt);
  }

  updateNode(node, t, dt, still) {
    const {def, material: {uniforms: u}} = node, part = def.part;
    const grown = still ? 1 : ease((this.time - this.born - node.delay) / .9);
    let dim = .95, glow = 0;
    if (this.active) {
      const lit = this.litNodes.has(node.id);
      dim = lit ? 1 : .13;
      glow = this.step ? 0 : part === this.active ? (node.id === this.main ? .36 : .24) : 0;
    }
    if (this.hovered) {
      if (part === this.hovered) { dim = 1; glow = Math.max(glow, .5); }
      else if (!this.active) dim = this.hoverSet.near.has(node.id) ? .95 : .3;
    }
    const lost = this.step?.lose === node.id;
    node.lost = still ? +lost : toward(node.lost, +lost, 4, dt);
    if (lost) { dim = .32; glow = 0; }
    node.dim = still ? dim : toward(node.dim, dim, 5, dt);
    node.glow = still ? glow : toward(node.glow, glow, 7, dt);
    node.flash = still ? 0 : toward(node.flash, 0, 3.2, dt);
    node.grown = grown;
    const gone = node.size < .03;
    u.uDim.value = node.dim * grown * clamp(node.size * 2, 0, 1);
    u.uGlow.value = clamp(node.glow + node.flash * .8, 0, 1.2) * (DENSE[def.shape] || 1);
    node.group.visible = !gone && grown > 0;
    const size = def.r * node.size * (.55 + .45 * grown) * (1 + node.flash * .05 - node.lost * .25);
    node.group.position.copy(node.at);
    if (!still) node.group.position.y += Math.sin(t * .7 + node.seed) * .07;
    node.group.scale.setScalar(Math.max(.001, size));
    // Shapes with a front turn it to the viewer
    node.group.rotation.y = this.rig.yaw[0] + Math.sin(t * .35 + node.seed) * .16 + (def.p[0] < 0 ? .22 : -.22);
    for (const [object, move] of node.moving) move(object, t * (1 - node.lost) + node.seed);
    if (def.swarm) this.updateSwarm(node, t, still);
    if (this.floorY !== null && !gone && def.shape) {
      const y = this.floorY, {x, z} = node.at, power = node.dim * grown * .22 * clamp(node.size, 0, 1);
      this.live.add(x, node.at.y - def.r * 1.1 * node.size, z, x, y, z, FAINT, power * .8, .7);
      this.live.add(x, y, z, x, y, z, node.tint, power * 1.6, 3, 1);
    }
  }

  // Sub-agents leave their orchestrator, work, and come back
  updateSwarm(node, t, still) {
    const from = this.nodes[node.def.from], n = node.bots.length;
    node.bots.forEach(({group, at}, i) => {
      const life = still ? .5 : (t / (11 + i * 1.3) + i / n + node.seed) % 1, out = ease(life / .14) * ease((1 - life) / .12), a = i / n * TAU + t * .32, r = node.def.r * .78;
      at.set(node.at.x + Math.cos(a) * r, node.at.y + Math.sin(a) * r * .82, node.at.z + Math.sin(a * 1 + 1) * r * .9);
      at.lerp(from.at, 1 - out);
      group.position.copy(at);
      group.scale.setScalar(Math.max(.001, .34 * ease(out * 1.6) * node.grown));
      group.rotation.set(t * .5 + i, t * .8 + i, 0);
      group.visible = out > .02;
      const link = this.links[`${from.id}>${node.id}`], power = node.dim * node.grown * out * .5 * (.6 + link.dim * .6);
      this.live.add(from.at.x, from.at.y, from.at.z, at.x, at.y, at.z, node.tint, power * .55, .8);
      // Small answers on their way back
      if (still) return;
      const k = (t * .55 + i * .37) % 1;
      if (k < .5) {
        const s = 1 - k * 2, x = from.at.x + (at.x - from.at.x) * s, y = from.at.y + (at.y - from.at.y) * s, z = from.at.z + (at.z - from.at.z) * s;
        this.live.add(x, y, z, x, y, z, node.tint, power * 1.4, 2.6, 1);
      }
    });
  }

  updateLink(link, dt, still) {
    const {material: {uniforms: u}, def, from, to} = link, folded = this.fold[0];
    let dim = .62, glow = 0;
    if (this.active) {
      const lit = this.litLinks.has(link);
      dim = lit ? 1 : .07;
      glow = lit ? .32 : 0;
    } else if (this.hovered) {
      const lit = this.hoverSet.links.has(link);
      dim = lit ? 1 : .16;
      glow = lit ? .4 : 0;
    }
    if (this.step?.lose && (from.id === this.step.lose || to.id === this.step.lose)) { dim = .12; glow = 0; }
    link.dim = still ? dim : toward(link.dim, dim, 5, dt);
    link.glow = still ? glow : toward(link.glow, glow, 6, dt);
    const stays = this.foldLinks.includes(link), kept = def.onlyFolded ? folded : stays ? 1 : 1 - folded;
    u.uDim.value = link.dim * kept * clamp(Math.min(from.grown, to.grown) * 3, 0, 1);
    u.uGlow.value = link.glow;
    const drawn = still ? 2 : (this.time - this.born - Math.max(from.delay, to.delay) - .25) / .8;
    u.uReveal.value = drawn >= 1 ? 2 : Math.max(0, ease(drawn));
    link.mesh.visible = !def.bare && u.uDim.value > .01;
  }

  updateGround(t, dt, still) {
    const u = this.ground.uniforms, goal = this.active ? (this.scene.parts[this.active].sweep || this.active === 'cluster' ? 1 : .3) : this.hovered === 'cluster' ? 1.3 : .8;
    this.groundDim = still ? goal : toward(this.groundDim ?? 0, goal, 4, dt);
    u.uDim.value = this.groundDim * ease((this.time - this.born) / 2 + (still ? 1 : 0)) * (1 - this.fold[0] * .75);
    if (!this.scene.ring || still) return;
    // Mission Control's sweep, and a glint on each part that it passes
    const angle = t * .5 % TAU, p = this.scratch, q = this.other ||= new Vector3(), power = this.active && !this.scene.parts[this.active].sweep && this.hovered !== 'watch' ? .15 : 1;
    this.ringPoint(angle, p);
    this.live.add(p.x, p.y, p.z, p.x, p.y, p.z, COLORS.ink, power * u.uDim.value, 4, 1);
    for (let i = 0; i < 30; i++) {
      this.ringPoint(angle - i * .022, p); this.ringPoint(angle - (i + 1) * .022, q);
      this.live.add(p.x, p.y, p.z, q.x, q.y, q.z, COLORS.teal, power * (1 - i / 30) ** 2 * u.uDim.value, 1.8);
    }
    const [cx, , cz] = this.phone ? this.scene.ring.phoneCenter : this.scene.ring.center;
    for (const node of Object.values(this.nodes)) {
      if (node.id === 'watch' || node.id === 'others') continue;
      const passed = ((angle - Math.atan2(node.at.z - cz, node.at.x - cx)) % TAU + TAU) % TAU;
      if (passed > .3) continue;
      if (passed < .03) node.flash = Math.max(node.flash, .4 * power);
      this.ringPoint(angle - passed, p);
      const fade = (1 - passed / .3) * power * .5 * node.grown;
      this.live.add(p.x, p.y, p.z, node.at.x, node.at.y, node.at.z, COLORS.teal, fade, 1);
    }
  }

  // A case that waits for a person: one spark that keeps circling
  drawWaiting(node, t) {
    const r = node.def.r * 1.75, p = this.scratch, q = this.other ||= new Vector3(), at = (a, out) => out.set(node.at.x + Math.cos(a) * r, node.at.y + Math.sin(a) * r * .28, node.at.z + Math.sin(a) * r);
    node.flash = Math.max(node.flash, .25 + .2 * Math.sin(t * 3));
    for (let i = 0; i < 24; i++) {
      const a = t * 1.5 - i * .09;
      at(a, p); at(a - .09, q);
      this.live.add(p.x, p.y, p.z, q.x, q.y, q.z, node.tint, (1 - i / 24) ** 2, 2);
    }
    at(t * 1.5, p);
    this.live.add(p.x, p.y, p.z, p.x, p.y, p.z, COLORS.ink, 1.2, 5, 1);
  }

  updateCamera(dt) {
    const rig = this.rig;
    if (!this.reduced) {
      const stiff = 3.1, parts = Math.max(1, Math.ceil(dt / .012)), h = dt / parts;
      for (const spring of Object.values(rig)) for (let i = 0; i < parts; i++) {
        spring[1] += (stiff * stiff * (spring[2] - spring[0]) - 2 * stiff * spring[1]) * h;
        spring[0] += spring[1] * h;
      }
      if (this.scene.free && !this.phone && !this.active && !this.hovered && !this.resting) this.turn = Math.sin((this.swing = (this.swing || 0) + dt * .11)) * .34;
    }
    const sway = this.reduced ? 0 : Math.sin(this.time * .16) * .05;
    const yaw = rig.yaw[0] + this.orbit.yaw + this.lean.yaw + this.turn + sway, pitch = clamp(rig.pitch[0] + this.orbit.pitch + this.lean.pitch, -.35, 1.25), far = Math.exp(rig.far[0]);
    const {camera, size: [w, h]} = this, x = rig.x[0], y = rig.y[0], z = rig.z[0];
    camera.position.set(x + Math.sin(yaw) * Math.cos(pitch) * far, y + Math.sin(pitch) * far, z + Math.cos(yaw) * Math.cos(pitch) * far);
    camera.lookAt(x, y, z);
    camera.setViewOffset(w, h, -rig.cx[0] * w, -rig.cy[0] * h, w, h);
    camera.updateMatrixWorld();
    this.shared.uFocus.value = far;
    this.shared.uBlur.value = rig.blur[0];
    this.shared.uFog.value.set(far * .95, far * 2.1);
    const sky = this.sky.material.uniforms, p = this.scratch;
    this.scene.haze.forEach(([id, color, strength, reach], i) => {
      const node = this.nodes[id];
      p.copy(node.at).project(camera);
      sky.uBlob.value[i].set(clamp(p.x, -2, 2), clamp(p.y, -2, 2), reach * clamp(34 / far, .8, 2.2));
      sky.uBlobColor.value[i].set(...COLORS[color]).multiplyScalar(strength * (.4 + .6 * node.dim) * node.grown);
    });
  }

  // Where each part is on the screen, for the buttons
  spot(at, r = 0) {
    const [w, h] = this.size, p = this.scratch.copy(at), depth = p.distanceTo(this.camera.position);
    p.project(this.camera);
    return {x: (p.x * .5 + .5) * w, y: (.5 - p.y * .5) * h, r: r / (HALF * depth) * h / 2, depth, front: p.z < 1};
  }

  resize(w, h, phone) {
    this.size = [w, h];
    this.ratio = Math.min(window.devicePixelRatio || 1, phone ? 1.5 : 2) * this.quality;
    this.renderer.setPixelRatio(this.ratio);
    this.renderer.setSize(w, h, false);
    this.shared.uRes.value.set(w * this.ratio, h * this.ratio);
    this.shared.uPx.value = this.ratio;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }
  draw() { this.renderer.render(this.world, this.camera); }

  clear() {
    if (!this.root) return;
    this.world.remove(this.root);
    for (const item of this.trash) item.dispose();
    this.root = null;
  }
  destroy() {
    this.clear();
    for (const item of [this.sky.geometry, this.sky.material, this.stars.geometry, this.stars.material, this.live.geometry, this.liveLook]) item.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}
