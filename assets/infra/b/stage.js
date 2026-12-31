// Draws one system and moves the camera, the light and the signals. main.js puts the buttons and panels on top.
import {
  BoxGeometry, BufferAttribute, BufferGeometry, ColorManagement, Group, LinearSRGBColorSpace, Mesh, PerspectiveCamera, Points, Scene, Vector3, WebGLRenderer
} from './vendor/three-0.188.0.min.js';
import {Lines, look, sharedUniforms, skyMaterial, starMaterial} from './gl.js';
import {shapes as plain} from './shapes.js';
import {logos} from './logos.js';
import {scenes} from './scenes.js';

const TAU = Math.PI * 2;
const shapes = {...plain, ...logos};
const COLORS = {ink: [.87, .93, .97], teal: [.376, .878, .851], amber: [1, .769, .42], violet: [.725, .635, 1]};
const FAINT = [.36, .5, .58];
const FOV = 32, HALF = Math.tan(FOV * Math.PI / 360);
// Shapes with many lines close together need less glow each
const DENSE = {claude: .4, openai: .4, books: .6, mind: .3};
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
    this.born = this.time;
    this.orbit.yaw = this.orbit.pitch = this.turn = 0;
    const order = Object.keys(scene.nodes);
    for (const [nodeId, def] of Object.entries(scene.nodes)) this.addNode(nodeId, def, order.indexOf(nodeId));
    for (const [linkId, def] of Object.entries(scene.links)) this.addLink(...linkId.split('>'), def);
    this.addGround(scene);
    this.addBlock(scene.block);
    this.story = scene.story.map(({run, every, wait}) => ({run, every, next: this.time + wait}));
    this.goHome(true);
  }

  place(def) { return this.phone ? def.m : def.p; }

  addNode(id, def, index) {
    const tint = COLORS[def.color || 'teal'], material = look(this.shared, tint, {width: logos[def.shape] ? .8 : 1});
    const node = this.nodes[id] = {
      id, def, tint, material, at: new Vector3(...this.place(def)), home: new Vector3(...this.place(def)), moving: [], bots: [],
      dim: 0, glow: 0, flash: 0, delay: .15 + index * .1, grown: 0, shown: 1, seed: index * 1.7
    };
    node.group = new Group();
    this.trash.push(material);
    if (def.zone) this.addZone(node, material);
    if (def.swarm) {
      for (let i = 0; i < def.swarm; i++) {
        const {group} = buildShape(shapes.bot(), tint, material, this.trash, false);
        node.bots.push({group, at: new Vector3()});
        this.root.add(group);
      }
    } else if (def.shape) {
      const built = buildShape(shapes[def.shape](), tint, material, this.trash);
      node.moving = built.moving;
      node.group.add(built.group);
    }
    this.root.add(node.group);
  }

  // A dashed area that holds other parts. The node itself is only its name, at the top left corner
  addZone({group}, material) {
    const {size: [w, h, d], at: [x, y, z]} = this.phone ? this.scene.zone.phone : this.scene.zone, lines = new Lines(800), {x: ox, y: oy, z: oz} = this.scratch.copy(this.nodes[this.scene.zone.node].at);
    const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]], point = ([u, v], side) => [x + u * w / 2 - ox, y + v * h / 2 - oy, z + side * d / 2 - oz];
    const dashes = (a, b, alpha) => {
      const n = Math.max(1, Math.round(Math.hypot(...a.map((v, i) => b[i] - v)) / .34)), at = k => a.map((v, i) => v + (b[i] - v) * k / n);
      for (let i = 0; i < n; i++) lines.add(...at(i + .2), ...at(i + .8), COLORS.violet, alpha, 1.2);
    };
    corners.forEach((corner, i) => {
      dashes(point(corner, 1), point(corners[(i + 1) % 4], 1), .95);
      dashes(point(corner, -1), point(corners[(i + 1) % 4], -1), .4);
      dashes(point(corner, -1), point(corner, 1), .4);
    });
    lines.commit();
    const pane = new BoxGeometry(w, h, .01), glass = look(this.shared, COLORS.violet), sheet = new Mesh(pane, glass.fill);
    pane.translate(x - ox, y - oy, z - d / 2 - oz);
    glass.fill.depthWrite = false;
    glass.uniforms.uDim.value = .4;
    glass.uniforms.uGlow.value = .35;
    sheet.renderOrder = .5;
    this.trash.push(lines.geometry, pane, glass);
    group.add(lines.mesh(material.line, 2), sheet);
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
    const spot = (t, i) => {
      const u = 1 - t, w0 = u * u * u, w1 = 3 * u * u * t, w2 = 3 * u * t * t, w3 = t * t * t, p = ['x', 'y', 'z'][i], d = b[p] - a[p];
      return w0 * a[p] + w1 * (a[p] + d * .33 + bend[i] * 1.2) + w2 * (b[p] - d * .33 + bend[i] * 1.2) + w3 * b[p];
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

  // What a system stands on: the disc under the apps, or the Kubernetes helm with Kafka's topics round its hub
  addGround({disc, helm}) {
    this.ground = look(this.shared, COLORS.teal);
    this.trash.push(this.ground);
    const lines = new Lines(1400);
    this.floorY = null;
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
    if (helm && !this.phone) {
      const {y, wide, plate, network, topics} = this.scene.helm, at = (r, a) => [Math.cos(a) * r * wide, Math.sin(a) * r];
      const line = ([x, z], [u, w], color, alpha, width, level = y) => lines.add(x, level, z, u, level, w, color, alpha, width);
      const corner = i => at(plate, (i / 7 + .25) * TAU);
      this.floorY = y;
      for (let i = 0; i < 7; i++) {
        const a = corner(i), b = corner(i + 1), inset = p => p.map(v => v * .965);
        line(a, b, COLORS.teal, .85, 1.5); line(inset(a), inset(b), COLORS.teal, .3, .9);
        line(a.map(v => v * .52), a.map(v => v * .965), COLORS.teal, .2, .9);   // The spokes of the helm
      }
      for (let i = 0; i < 180; i++) if (i % 2) line(at(network, i / 180 * TAU), at(network, (i + 1.1) / 180 * TAU), COLORS.ink, .42, 1);
      for (const {r, y: level, color} of topics) for (let i = 0; i < 120; i++) line(at(r, i / 120 * TAU), at(r, (i + 1) / 120 * TAU), COLORS[color], .5, 1, level);
    }
    lines.commit();
    this.trash.push(lines.geometry);
    this.root.add(lines.mesh(this.ground.line, 1));
  }

  // The block that stands for three devices. Each has a frame with its own tab, and the same system inside: drawn in full
  // in the front one, and as an outline in the two behind it
  addBlock(block) {
    this.block = null;
    if (!block) return;
    const {size: [w, h, d], at: [x, y], gap, inside, tab} = this.phone ? block.phone : block, inner = new Set(block.inside);
    const echo = new Lines(900), hex = (node, r, color, sides) => {
      for (let i = 0; i < sides; i++) {
        const a = (i + .5) / sides * TAU, b = (i + 1.5) / sides * TAU, p = node.home;
        echo.add(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r, p.z, p.x + Math.cos(b) * r, p.y + Math.sin(b) * r, p.z, color, .9, .9);
      }
    };
    for (const id of block.inside) {
      const node = this.nodes[id], {def} = node;
      if (!def.swarm) hex(node, def.r, node.tint, 6);
      else for (let i = 0; i < def.swarm; i++) {
        const p = new Vector3(node.home.x + def.r * .35, node.home.y + (i - (def.swarm - 1) / 2) * def.r * .6, node.home.z), from = this.nodes[def.from].home;
        hex({home: p}, def.r * .2, node.tint, 4);
        echo.add(from.x + this.nodes[def.from].def.r, from.y, from.z, p.x - def.r * .2, p.y, p.z, node.tint, .6, .8);
      }
    }
    for (const link of Object.values(this.links)) if (inner.has(link.from.id) && inner.has(link.to.id) && !link.def.bare) {
      for (let i = 0; i < 48; i += 2) echo.add(...link.points.slice(i * 3, i * 3 + 3), ...link.points.slice(i * 3 + 6, i * 3 + 9), COLORS.teal, .6, .8);
    }
    echo.commit();
    this.trash.push(echo.geometry);
    const pane = new BoxGeometry(w, h, .01);
    this.trash.push(pane);
    const left = x - w / 2, right = x + w / 2, top = y + h / 2, bottom = y - h / 2;
    this.block = {gap, inner, box: {left, right, top, bottom, d}, sweep: 0};
    this.block.frames = block.devices.map((id, slot) => {
      const node = this.nodes[id], frame = new Lines(400), edge = (a, b, alpha = 1, width = 1.2) => frame.add(...a, ...b, COLORS.teal, alpha, width);
      const c = .5, tl = node.home.x - tab[0], tr = node.home.x + tab[1], th = top + tab[2];
      for (const [z, alpha, width] of [[d / 2, 1, 1.4], [-d / 2, .4, .9]]) {
        // The outline, with cut corners and a folder tab in the top edge
        const line = [[left, bottom + c], [left, top - c], [left + c, top], [tl - .3, top], [tl, th], [tr, th], [tr + .3, top], [right - c, top], [right, top - c], [right, bottom + c], [right - c, bottom], [left + c, bottom]];
        line.forEach((p, i) => edge([...p, z], [...line[(i + 1) % line.length], z], alpha, width));
      }
      for (const [u, v] of [[left, bottom + c], [left, top - c], [left + c, top], [right - c, top], [right, top - c], [right, bottom + c], [right - c, bottom], [left + c, bottom], [tl, th], [tr, th]]) edge([u, v, -d / 2], [u, v, d / 2], .35, .8);
      frame.commit();
      const outline = look(this.shared, COLORS.teal), inside = look(this.shared, COLORS.teal), glass = look(this.shared, COLORS.teal);
      glass.fill.depthWrite = false;
      glass.fill.side = 0;
      this.trash.push(frame.geometry, outline, inside, glass);
      const group = new Group(), sheet = new Mesh(pane, glass.fill);
      sheet.position.set(x, y, -d / 2);
      const meshes = [sheet, echo.mesh(inside.line), frame.mesh(outline.line)];
      group.add(...meshes);
      this.root.add(group);
      return {id, node, slot, z: -slot * gap, group, meshes, outline, inside, glass};
    });
  }
  // Bring one device to the front. The others keep their order behind it
  bringForward(id) {
    const frames = this.block?.frames, chosen = frames?.find(frame => frame.id === id);
    if (!chosen || !chosen.slot) return;
    for (const frame of frames) if (frame.slot < chosen.slot) frame.slot++;
    chosen.slot = 0;
  }
  updateBlock(t, dt, still) {
    const {block} = this, grown = still ? 1 : ease((this.time - this.born) / 1.4);
    const bright = !this.active || this.active === 'devices' || [...this.litNodes].some(id => block.inner.has(id)) ? 1 : .3;
    block.bright = still ? bright : toward(block.bright ?? 0, bright, 5, dt);
    const compare = this.active === 'devices' || this.hovered === 'devices';
    block.compare = still ? +compare : toward(block.compare ?? 0, +compare, 4, dt);
    const order = [...block.frames].sort((a, b) => a.z - b.z);
    let front = 1;
    for (const frame of block.frames) {
      const goal = -frame.slot * block.gap;
      frame.z = still ? goal : toward(frame.z, goal, 3.4, dt);
      const back = clamp(-frame.z / block.gap, 0, 1), rank = order.indexOf(frame), lift = Math.sin(clamp((goal - frame.z) / block.gap, 0, 1) * Math.PI) * .5;
      if (!frame.slot) front = 1 - back;
      frame.group.position.set(0, lift, frame.z);
      frame.meshes.forEach((mesh, i) => { mesh.renderOrder = -.9 + rank * .3 + i * .1; });
      const power = block.bright * grown;
      frame.outline.uniforms.uDim.value = power * (1 - back * (.62 - .3 * block.compare));
      frame.outline.uniforms.uGlow.value = (1 - back) * .22 * block.compare;
      frame.inside.uniforms.uDim.value = power * back * (.45 + .3 * block.compare);
      frame.glass.uniforms.uDim.value = .5 * grown;
      frame.node.at.set(frame.node.home.x, frame.node.home.y + lift, frame.z + block.box.d / 2);
      frame.node.shown = 1 - back * (.5 - .3 * block.compare);
    }
    // The system takes shape again in whichever frame comes forward
    for (const id of block.inner) this.nodes[id].shown = .3 + .7 * front;
    if (still) return;
    this.sweep(t, dt);
    // The devices behind are at work too
    for (const [k, frame] of block.frames.entries()) {
      const power = frame.inside.uniforms.uDim.value;
      if (power < .05) continue;
      for (let i = 0; i < 2; i++) {
        const lane = (t * .22 + k * .37 + i * .5) % 1, n = Math.floor(t * .22 + k * .37 + i * .5 + k + i) % 3 + 1, link = this.findLink('general', `p${n}`), p = this.linkPoint(link, lane < .5 ? lane * 2 : 2 - lane * 2, this.scratch);
        this.live.add(p.x, p.y, p.z + frame.z, p.x, p.y, p.z + frame.z, COLORS.teal, power * 1.3, 3, 1);
      }
    }
  }
  // Mission Control scans all three, and each part glints as the light passes
  sweep(t, dt) {
    const {block} = this, {left, right, top, bottom, d} = block.box, watching = this.active === 'watch' || this.hovered === 'watch' || this.step?.sweep;
    const period = watching ? 4.5 : 9, before = block.sweep;
    block.sweep = (before + dt / period) % 1;
    const x = left + (right - left) * clamp(block.sweep / .8, 0, 1), fade = ease(block.sweep * 12) * ease((.8 - block.sweep) * 12);
    const power = fade * (watching ? 1 : this.active ? 0 : .45) * block.bright * ease((this.time - this.born) / 2 - 1);
    if (power < .01) return;
    const near = d / 2, far = -d / 2 - block.gap * 2, add = (a, b, alpha, width) => this.live.add(x, ...a, x, ...b, COLORS.teal, alpha * power, width);
    add([bottom, near], [top, near], .9, 1.5); add([top, near], [top, far], .5, 1); add([top, far], [bottom, far], .4, 1); add([bottom, far], [bottom, near], .5, 1);
    const from = this.nodes.watch.at;
    for (const z of [near, far]) this.live.add(from.x, from.y + .5, from.z, x, bottom, z, COLORS.teal, power * .4, .9);
    for (const id of block.inner) {
      const node = this.nodes[id], last = left + (right - left) * clamp(before / .8, 0, 1);
      if (node.at.x > last && node.at.x <= x) node.flash = Math.max(node.flash, .6 * power);
    }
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
    return ids.flatMap(id => {
      if (id !== 'block') return {at: this.nodes[id].home, r: (this.nodes[id].def.room || this.nodes[id].def.r) * grow};
      const {left, right, top, bottom, d} = this.block.box;
      return [[left, top], [right, top], [right, bottom], [left, bottom]].map(([x, y]) => ({at: new Vector3(x, y, d / 2), r: .1}));
    });
  }
  goHome(arrive) {
    const {yaw, pitch} = this.phone ? this.scene.phoneView : this.scene.view, all = this.spheres(Object.keys(this.nodes), 1.05);
    if (!this.phone) for (const [x, y, z, r] of this.scene.bounds || []) all.push({at: new Vector3(x, y, z), r});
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
    if (scene.block && !close) angle = yaw * .55;   // Nearly straight on, so that all three frames read
    this.orbit.yaw = this.orbit.pitch = this.turn = 0;
    if (close) items.forEach(item => { item.r *= this.phone ? 2.5 : 3.1; });
    this.frame(items, this.nearest(angle), pitch * (close ? .75 : 1), close ? 8 : 4);
  }

  // ---- What is lit ----

  neighbours(part) {
    const near = new Set(), links = new Set();
    for (const link of Object.values(this.links)) {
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
    this.signals = [];
    this.litNodes = new Set(Object.values(this.nodes).filter(node => node.def.part === partId).map(node => node.id));
    this.main = nodeId || part.at || [...this.litNodes][0];
    this.bringForward(this.main);
    this.litLinks = new Set();
    for (const id of [...part.frame || [], ...part.also || []]) this.litNodes.add(id);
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
    this.signals = [];
    this.story.forEach((item, i) => { item.next = this.time + .8 + i * .7; });
    this.goHome();
  }
  play(step, demo) {
    this.signals = [];
    this.loops = [];
    this.step = step;
    this.litLinks = new Set();
    this.litNodes = new Set(step.frame || demo.frame);
    for (const run of step.runs || [step.run]) this.light(run);
    this.bringForward(step.front);
    if (step.hold) this.litNodes.add(step.hold);
    this.flyTo(step.frame || demo.frame, false);
    (step.runs || [step.run]).forEach((run, k) => { for (let i = 0; i < (step.burst || 1); i++) this.send(run, 1, .55 + i * .22 + k * .5, i); });
  }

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

    if (this.block) this.updateBlock(t, dt, still);   // Before the nodes: it moves the devices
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
    if (this.step?.lose === node.id) { dim = .1; glow = 0; }
    node.dim = still ? dim : toward(node.dim, dim, 5, dt);
    node.glow = still ? glow : toward(node.glow, glow, 7, dt);
    node.flash = still ? 0 : toward(node.flash, 0, 3.2, dt);
    node.grown = grown;
    u.uDim.value = node.dim * grown * node.shown;
    u.uGlow.value = clamp(node.glow + node.flash * .8, 0, 1.2) * (DENSE[def.shape] || (logos[def.shape] ? .55 : 1));
    node.group.visible = grown > 0;
    const size = def.r * (.55 + .45 * grown) * (1 + node.flash * .05);
    node.group.position.copy(node.at);
    if (!still) node.group.position.y += Math.sin(t * .7 + node.seed) * (def.sign || def.steady ? 0 : .07);
    if (def.sign) return;
    node.group.scale.setScalar(Math.max(.001, size));
    // Shapes with a front turn it to the viewer
    node.group.rotation.y = this.rig.yaw[0] + Math.sin(t * .35 + node.seed) * .16 + (def.p[0] < 0 ? .22 : -.22);
    if (logos[def.shape]) {
      // A logo keeps most of its face to the viewer, also when the scene is turned
      const {yaw, pitch} = this.seen || {yaw: this.rig.yaw[0], pitch: 0};
      node.group.rotation.set(-pitch * .55, this.rig.yaw[0] + (yaw - this.rig.yaw[0]) * .8 + (def.p[0] < 0 ? .1 : -.1), 0, 'YXZ');
    }
    for (const [object, move] of node.moving) move(object, t + node.seed);
    if (def.swarm) this.updateSwarm(node, t, still);
    if (this.floorY !== null && def.shape) {
      const y = this.floorY, {x, z} = node.at, power = node.dim * grown * .22;
      this.live.add(x, node.at.y - def.r * 1.1, z, x, y, z, FAINT, power * .8, .7);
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
    const {material: {uniforms: u}, def, from, to} = link;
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
    if (this.step?.lose && [from.id, to.id].includes(this.step.lose)) { dim = .1; glow = 0; }
    if (def.planned && !this.step?.join) { dim *= this.active && this.litLinks.has(link) ? .8 : .7; glow *= .4; }
    link.dim = still ? dim : toward(link.dim, dim, 5, dt);
    link.glow = still ? glow : toward(link.glow, glow, 6, dt);
    u.uDim.value = link.dim * clamp(Math.min(from.grown, to.grown) * 3, 0, 1);
    u.uGlow.value = link.glow;
    const drawn = still ? 2 : (this.time - this.born - Math.max(from.delay, to.delay) - .25) / .8;
    u.uReveal.value = drawn >= 1 ? 2 : Math.max(0, ease(drawn));
    link.mesh.visible = !def.bare && u.uDim.value > .01;
  }

  updateGround(t, dt, still) {
    const u = this.ground.uniforms, goal = this.active ? .3 : .8;
    this.groundDim = still ? goal : toward(this.groundDim ?? 0, goal, 4, dt);
    u.uDim.value = this.groundDim * ease((this.time - this.born) / 2 + (still ? 1 : 0));
    const {helm} = this.scene;
    if (!helm || this.phone) return;
    // Messages wait their turn on each topic
    const bright = !this.active || this.litNodes.has('kafka') ? 1 : .15;
    this.flow = still ? bright : toward(this.flow ?? 0, bright, 4, dt);
    helm.topics.forEach(({r, y, color}, k) => {
      for (let i = 0; i < 9; i++) {
        const a = i / 9 * TAU + k + t * (.2 - k * .035), spread = .045 + .02 * (i % 3), power = this.flow * u.uDim.value / Math.max(.3, this.groundDim);
        for (let j = 0; j < 3; j++) {
          const p = a - spread * j, q = p - spread;
          this.live.add(Math.cos(p) * r * helm.wide, y, Math.sin(p) * r, Math.cos(q) * r * helm.wide, y, Math.sin(q) * r, COLORS[color], power * (1 - j * .3), 2.6 - j * .6);
        }
      }
    });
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
      if (this.scene.free && !this.phone && !this.active && !this.hovered && !this.resting) this.turn = Math.sin((this.swing = (this.swing || 0) + dt * .11)) * (this.scene.swing || .34);
    }
    const sway = this.reduced ? 0 : Math.sin(this.time * .16) * .05;
    const yaw = rig.yaw[0] + this.orbit.yaw + this.lean.yaw + this.turn + sway, pitch = clamp(rig.pitch[0] + this.orbit.pitch + this.lean.pitch, -.35, 1.25), far = Math.exp(rig.far[0]);
    this.seen = {yaw, pitch};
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
