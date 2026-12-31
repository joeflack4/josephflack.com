// Version A of the 3D "Setups & Infra" view: layered glass architecture.
//   import {mount} from './main.js';  const view = mount(element, {scene: 'agentic'});  view.setScene('scale');  view.destroy();
// Throws if WebGL is missing, so that the page can keep its diagram.
import {WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, Vector3, Raycaster, Vector2, BoxGeometry, MeshBasicMaterial, LinearSRGBColorSpace, Color} from './vendor/three.min.js';
import {shared, Plate, Wire, buildPart, atmosphere, glassJar, clearIcons, lineMaterial, lines, THICK} from './model.js';
import scenes from './scenes.js';
import css from './style.js';

const el = (tag, className, props = {}) => Object.assign(document.createElement(tag), {className, ...props});
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const near = (a, b, rate, dt) => { const v = a + (b - a) * (1 - Math.exp(-rate * dt)); return Math.abs(v - b) < .0004 ? b : v; };
const ease = t => t < .5 ? 4 * t * t * t : 1 - (2 - 2 * t) ** 3 / 2;
const PLAY = '<svg viewBox="0 0 10 11" aria-hidden="true"><path d="M0 0l10 5.5L0 11z"/></svg>';
const ROUND = 72;   // segments in the rings of a round frame
let styles = 0;

export function mount(container, {scene = 'agentic', links = {}} = {}) {
  const probe = document.createElement('canvas').getContext('webgl2');
  if (!probe) throw new Error('WebGL is not available');
  probe.getExtension('WEBGL_lose_context')?.loseContext();
  const view = new View(container, links);
  view.setScene(scene);
  return {setScene: id => view.setScene(id), destroy: () => view.destroy()};
}

class View {
  constructor(container, links) {
    this.links = links;   // {scene id: [{label, href, icon}]}, shown beside the walks
    this.calm = matchMedia('(prefers-reduced-motion: reduce)');
    this.root = el('div', 'infra-a');
    this.canvas = el('canvas', '', {tabIndex: 0});
    this.canvas.setAttribute('role', 'img');
    this.renderer = new WebGLRenderer({canvas: this.canvas, antialias: true, alpha: true, powerPreference: 'high-performance'});
    this.renderer.outputColorSpace = LinearSRGBColorSpace;
    this.renderer.setClearColor(0, 0);
    this.style = document.getElementById('infra-a-style') || document.head.appendChild(el('style', '', {id: 'infra-a-style', textContent: css}));
    styles++;

    this.labels = el('div', 'labels');
    this.labels.setAttribute('role', 'group');
    this.about = el('p', 'sr');
    this.bar = el('div', 'bar');
    this.say = el('div', 'say', {hidden: true});
    this.tip = el('span', 'tip');
    this.panel = el('aside', 'panel');
    this.panel.setAttribute('role', 'dialog');
    this.panel.setAttribute('aria-labelledby', 'infra-a-title');
    this.root.append(this.canvas, this.about, this.labels, this.bar, this.panel);
    container.append(this.root);

    this.sh = shared();
    this.stage = new Scene();
    this.camera = new PerspectiveCamera(26, 1, .5, 120);
    this.air = atmosphere(this.sh);
    this.stage.add(this.air.group);
    this.ray = new Raycaster();
    this.hitMaterial = new MeshBasicMaterial();
    this.look = {yaw: .5, pitch: .35, yawTo: .5, pitchTo: .35, dist: 26, target: new Vector3(), shiftX: 0, shiftY: 0};
    this.time = 0; this.quality = 1; this.slow = 0;
    this.on = new AbortController();
    this.listen();
    this.resize();
  }

  // ------------------------------------------------------------ Scenes

  setScene(id) {
    if (!scenes[id]) throw new Error(`Unknown scene: ${id}`);
    if (this.id === id) return;
    this.id = id;
    this.stopWalk(); this.close(true);
    if (this.world) this.dropWorld();
    this.resize();
    this.build(scenes[id]);
    this.wake();
  }

  dropWorld() {
    this.stage.remove(this.world);
    this.world.traverse(o => { o.geometry?.dispose(); o.material?.dispose?.(); });
    this.world = null;
    this.labels.textContent = '';
  }

  build(def) {
    this.def = def;
    this.world = new Group();
    this.stage.add(this.world);
    this.layers = new Map(); this.parts = new Map(); this.wires = []; this.frames = [];
    const phone = this.compact;
    this.builtFor = phone;
    const levelOf = d => phone ? d.phoneLevel ?? d.level : d.level;
    const levels = Math.max(...def.layers.map(levelOf));
    const heights = [0];
    for (let i = 0; i < levels; i++) heights.push(heights[i] - ((phone && def.phoneGaps || def.gaps)?.[i] ?? def.gap * (phone && def.tall || 1)));
    const middle = heights[levels] / 2;
    for (const d of def.layers) {
      const size = d.disc ? [d.disc * 2, d.disc * 2] : (phone && d.phoneSize) || (phone && d.group ? [2.9, 2.7] : [d.w, d.d]);
      const plate = new Plate(this.sh, d, size), at = (phone && d.phone) || d.at || [0, 0];
      const layer = {def: d, level: levelOf(d), plate, size, at, y: heights[levelOf(d)] - middle, off: 0, show: 0, hot: 0, dim: 0, parts: []};
      plate.group.position.set(at[0], layer.y, at[1]);
      this.hitBox(plate.group, size[0], .5, size[1], 0, {layer});
      this.world.add(plate.group);
      this.layers.set(d.id, layer);
    }
    for (const d of def.parts) {
      const layer = this.layers.get(d.layer);
      const spec = phone && d.phone ? {...d, at: d.phone} : d;
      const part = {def: d, layer, ...buildPart(this.sh, spec, () => this.wake()), off: 0, show: 0, links: new Set()};
      part.spots = Array.isArray(spec.at[0]) ? spec.at : [spec.at];
      const shrink = part.shrink = ((phone && layer.def.group) ? .82 : 1) * (phone ? 1 : def.size || 1) * (d.scale || 1);
      const spread = part.spread = phone && layer.def.group ? .82 : 1;
      part.copies.forEach(({group: g}, i) => {
        g.position.set(part.spots[i][0] * spread, 0, part.spots[i][1] * spread);
        layer.plate.group.add(g);
        this.hitBox(g, part.radius * 2 + .1, part.height, Math.min(part.radius * 2 + .1, 1.5), part.height / 2, d.figure ? {layer} : {part});
      });
      layer.parts.push(part);
      this.parts.set(d.id, part);
    }
    for (const f of def.frames || []) {
      const material = lineMaterial(this.sh, f.color, {width: 1.1, alpha: 0});
      const frame = {def: f, material, mesh: lines(new Array((f.round ? ROUND * 2 + 6 : 28) * 6).fill(0), material), layers: f.layers.map(id => this.layers.get(id))};
      if (f.round) this.world.add(frame.jar = glassJar(this.sh, f.color));
      this.world.add(frame.mesh); this.frames.push(frame);
    }
    // A wire ends at a part ('id', or 'id:copy') or at a frame ('@id')
    const end = key => { const [id, n = 0] = key.split(':'); return {key, n: +n, part: this.parts.get(id), frame: this.frames.find(f => f.def.id === id)}; };
    const linked = ({part, frame}) => part ? [part] : frame.layers.filter(l => l.def.name);
    def.wires.forEach(([a, b, o = {}], i) => {
      const from = end(a), to = end(b), wire = new Wire(this.sh, o.color || '#60e0d9', {...o, seed: (i * .381966) % 1});
      Object.assign(wire, {from, to, o, show: 0, hot: 0, dim: 0, pack: null, layers: [...linked(from), ...linked(to)].map(x => x.layer || x)});
      for (const x of linked(to)) from.part?.links.add(x);
      for (const x of linked(from)) to.part?.links.add(x);
      this.world.add(wire.mesh); this.wires.push(wire);
    });
    this.air.floor.position.y = middle - 1.1;
    this.sh.uCursorOn.value = 0;
    this.buildLabels(def);
    this.buildControls(def);
    Object.assign(this.look, {yaw: def.yaw + (this.calm.matches ? 0 : .55), yawTo: def.yaw, pitch: def.pitch, pitchTo: def.pitch});
    this.selected = this.hovered = null;
    this.born = this.time; this.fitted = false; this.dirty = true;
    for (const l of this.layers.values()) this.light(l);
  }

  /** Each machine throws its colour into the glass that it stands on. */
  light(layer) {
    const spots = [];
    for (const p of layer.parts) p.spots.forEach(([x, z], i) =>
      spots.push([x * p.spread, z * p.spread, p.radius * p.shrink * 1.75, p.def.color, (.34 + p.copies[i].hot * .75) * (1 - p.off * .95) * (p.def.ghost ? .3 : 1) * p.show]));
    layer.plate.spots(spots);
  }

  hitBox(parent, w, h, d, y, data) {
    const mesh = new Mesh(new BoxGeometry(w, h, d), this.hitMaterial);
    mesh.position.y = y; mesh.visible = false; Object.assign(mesh.userData, data); parent.add(mesh);
    (this.hits = this.hits?.world === this.world ? this.hits : Object.assign([], {world: this.world})).push(mesh);
    return mesh;
  }

  // ------------------------------------------------------------ Interface

  buildLabels(def) {
    this.tags = [];
    this.canvas.setAttribute('aria-label', `${def.title}, as a 3D model. Left and right arrow keys turn it. The parts follow as buttons.`);
    this.labels.setAttribute('aria-label', `Parts of ${def.title}`);
    this.about.textContent = def.summary;
    const add = (item, className, name, hint, color) => {
      const b = el('button', `label ${className}`, {type: 'button'});
      b.style.setProperty('--c', color);
      b.append(name);
      if (hint) b.append(el('span', 'hint', {textContent: hint}));
      b.setAttribute('aria-label', hint ? `${name}. ${hint}` : name);
      b.addEventListener('click', e => { e.stopPropagation(); this.select(item, e.detail === 0 ? b : null); });
      b.addEventListener('focus', () => { if (b.matches(':focus-visible')) this.hover(item); });
      b.addEventListener('blur', () => { if (this.hovered === item) this.hover(null); });
      b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') this.hover(item); });
      b.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && this.hovered === item) this.hover(null); });
      this.labels.append(b);
      const tag = {item, b, x: 0, y: 0, on: false}; item.tag = tag; this.tags.push(tag);
      return tag;
    };
    for (const layer of this.layers.values()) {
      const d = layer.def;
      if (!d.quiet) {
        const tag = add(layer, d.big ? 'plate big' : 'plate', d.name, '', d.color);
        if (d.tag) tag.b.append(el('small', '', {textContent: d.tag}));
        tag.b.setAttribute('aria-label', `${d.name}${d.tag ? `, ${d.tag.toLowerCase()}` : ''}. Open this layer`);
      }
      const group = d.group && [...this.layers.values()].find(l => l.def.group === d.group && l.def.name);
      for (const part of layer.parts) if (!part.def.figure) {
        const tag = add(part, 'part', part.def.name, part.def.hint, part.def.color);
        const place = group?.def.name || (part.def.twin && d.name);
        if (place) tag.b.setAttribute('aria-label', `${place}: ${part.def.name}. ${part.def.hint}`);
      }
    }
    const plain = (item, className, text) => {
      const b = el('span', `label ${className}`, {textContent: text}); b.setAttribute('aria-hidden', 'true');
      this.labels.append(b); this.tags.push({item, b, on: false});
    };
    for (const frame of this.frames) { plain(frame, 'frame', frame.def.name); this.tags.at(-1).b.style.setProperty('--c', frame.def.color); }
    for (const wire of this.wires) if (wire.o.label) plain({wire, def: {}}, 'wire', wire.o.label);
  }

  buildControls(def) {
    this.bar.textContent = '';
    this.plays = def.walks.map(walk => {
      const b = el('button', 'pill', {type: 'button', innerHTML: PLAY, onclick: () => this.walk(walk, b)});
      b.append(walk.name); return b;
    });
    const links = (this.links[this.id] || []).map(({label, href, icon = ''}) => el('a', 'pill', {innerHTML: label + icon, href}));
    this.say.hidden = true;
    this.tip.textContent = this.used ? '' : this.compact ? 'Swipe to turn. Tap elements to see more.' : 'Drag to turn. Click elements to see more.';
    this.bar.append(...links, ...this.plays, this.say, this.tip);
  }

  hover(item) {
    if (this.hovered === item) return;
    this.hovered = item;
    this.root.classList.toggle('over', !!item);
    this.wake();
  }

  select(item, opener) {
    if (this.walking) this.stopWalk();
    this.used = true; this.tip.textContent = '';
    this.selected = item; this.opener = opener; this.hovered = null; this.looked = false;
    const layer = item.layer || item, d = item.def, panel = this.panel;
    panel.textContent = ''; panel.scrollTop = 0;
    panel.style.setProperty('--c', d.color);
    const title = el('h3', '', {id: 'infra-a-title', textContent: d.name, tabIndex: -1});
    panel.append(title, el('p', 'where', {textContent: item.layer ? `${d.hint}` : d.tag || (d.group ? 'App' : d.name === 'Context engineering' ? 'What the agents know' : this.frames.some(f => f.def.id && f.layers.includes(item)) ? 'Runs the same setup as the other two' : 'Layer')}), el('p', '', {textContent: d.text}));
    if (d.facts) {
      const dl = el('dl');
      for (const [k, v] of d.facts) { const row = el('div'); row.append(el('dt', '', {textContent: k}), el('dd', '', {textContent: v})); dl.append(row); }
      panel.append(dl);
    }
    const links = item.layer ? [...item.links] : [...this.layers.values()].filter(l => d.group ? l.def.group === d.group : l === item).flatMap(l => l.parts).filter(p => !p.def.figure);
    if (links.length) {
      const row = el('div', 'links');
      for (const p of links) row.append(el('button', '', {type: 'button', textContent: this.nameOf(p, layer), onclick: e => this.select(p, e.detail === 0 ? opener || p.tag.b : null)}));
      panel.append(el('h4', '', {textContent: item.layer ? 'Connected to' : 'In it'}), row);
    }
    const close = el('button', 'close', {type: 'button', textContent: '×', onclick: () => this.close()});
    close.setAttribute('aria-label', 'Close');
    panel.append(close);
    panel.classList.add('open'); this.root.classList.add('reading');
    for (const t of this.tags) if (t.item === item) t.b.setAttribute('aria-expanded', 'true'); else t.b.removeAttribute('aria-expanded');
    if (opener) title.focus({preventScroll: true});
    this.arrange(); this.wake();
  }

  nameOf(part, layer) {
    if (!part.layer) return part.def.name;
    const group = part.layer.def.group;
    if (!group || group === layer.def.group) return part.def.name;
    return `${[...this.layers.values()].find(l => l.def.group === group && l.def.name).def.name}: ${part.def.name}`;
  }

  close(quiet) {
    if (!this.selected) return;
    const opener = this.opener;
    this.selected = this.opener = null;
    this.panel.classList.remove('open'); this.root.classList.remove('reading');
    for (const t of this.tags) t.b.removeAttribute('aria-expanded');
    if (!quiet) { if (opener?.isConnected) opener.focus({preventScroll: true}); this.arrange(); this.wake(); }
  }

  /** Where the plates go: the chosen level stays, and the others move away from it. */
  arrange() {
    const layer = this.walking ? this.walking.close : this.selected && (this.selected.layer || this.selected), visited = this.walking && !layer && [...this.walking.layers].map(l => l.level);
    for (const l of this.layers.values()) {
      let to = 0;
      if (visited) to = ((Math.min(...visited) + Math.max(...visited)) / 2 - l.level) * this.def.open * (this.def.gaps ? .1 : .6);
      if (layer && !layer.def.still) {
        const steps = layer.level - l.level;
        if (layer.def.group) to = l.def.group === layer.def.group ? (1 - l.level) * .75 : l.def.group ? 0 : -.75;
        else to = Math.sign(steps) * this.def.open;
      }
      l.offTo = to;
    }
    this.dirty = true;
  }

  // ------------------------------------------------------------ Walk-throughs

  async walk(walk, button) {
    this.close(true); this.stopWalk();
    // '*' in a step stands for the device that the visitor picks
    let device = '';
    const own = id => id.replace('*', device), pairs = s => (Array.isArray(s.go[0]) ? s.go : [s.go]).map(pair => pair.map(own));
    const parts = new Set(walk.steps.flatMap(s => s.go ? s.go.flat() : s.at).map(id => this.parts.get(id.split(':')[0])).filter(Boolean));
    const run = this.walking = {walk, button, on: new Set(), copies: new Map(), wires: new Set(), waits: [], parts, whole: walk.steps.some(s => s.pick), layers: new Set([...parts].map(p => p.layer))};
    this.arrange();
    const live = () => this.walking === run;
    const pause = seconds => new Promise(done => run.waits.push({until: this.time + seconds, done}));
    const focused = document.activeElement === button;
    for (const b of this.plays) b.hidden = true;
    this.tip.textContent = '';
    this.say.hidden = false; this.say.textContent = '';
    const count = el('span', 'count'), text = el('p'), stop = el('button', 'stop', {type: 'button', textContent: 'Stop', onclick: () => { this.stopWalk(); button.focus({preventScroll: true}); }});
    text.setAttribute('aria-live', 'polite');
    this.say.append(count, text, stop);
    if (focused) stop.focus({preventScroll: true});   // the button that started this is hidden now
    this.wake();
    const choose = options => new Promise(done => {
      const buttons = options.map(([name, main], i) => el('button', main ? 'pill main' : 'pill', {type: 'button', textContent: name, onclick: () => { buttons.forEach(b => b.remove()); done(i); }}));
      stop.before(...buttons);
    });
    const travel = async list => {
      run.on.clear(); run.wires.clear(); run.copies.clear();
      if (run.close) for (const x of [run.close, this.parts.get(`${device}-figure`)]) run.on.add(x);
      const moves = list.map(([a, b]) => {
        const wire = this.wires.find(w => (w.from.key === a && w.to.key === b) || (w.from.key === b && w.to.key === a));
        const back = wire.from.key !== a, ends = back ? [wire.to, wire.from] : [wire.from, wire.to];
        const [from, to] = ends.map(({part, frame}) => part ? [part] : frame.layers.filter(l => l.def.name));
        for (const {part, n} of ends) if (part?.copies.length > 1) run.copies.set(part, (run.copies.get(part) || new Set()).add(n));
        return {wire, back, from, to};
      });
      moves.forEach(m => { m.from.forEach(x => run.on.add(x)); run.wires.add(m.wire); });
      await pause(this.calm.matches ? .1 : .3);
      const length = Math.max(...moves.map(m => m.wire.u.uLen.value)), seconds = this.calm.matches ? 0 : clamp(length / 4.2, .8, 1.7);
      moves.forEach(m => { m.wire.pack = {t0: this.time, seconds, back: m.back}; });
      await pause(seconds);
      moves.forEach(m => { m.wire.pack = null; m.to.forEach(x => run.on.add(x)); });
    };
    const steps = walk.steps;
    for (let i = 0; i < steps.length && live(); i++) {
      const s = steps[i];
      count.textContent = `${i + 1}/${steps.length}`; text.textContent = s.say;
      const began = this.time, close = [s.go].flat(2).some(id => id?.startsWith('*')) ? this.layers.get(device) : null;
      if (close !== run.close) { run.close = close; this.arrange(); if (!this.calm.matches) await pause(.7); if (!live()) return; }
      if (s.go) await travel(pairs(s));
      else { run.on.clear(); run.wires.clear(); run.copies.clear(); for (const id of [s.at].flat()) run.on.add(this.parts.get(id)); }
      if (!live()) return;
      if (s.act === 'reshuffle') this.shuffle = Math.floor(this.shuffle || 0) + 1;
      if (s.pick) {
        device = s.pick[await choose(s.pick.map(([name]) => [name]))]?.[1];
        if (!live()) return;
        run.on = new Set([this.layers.get(device), this.parts.get(`${device}-figure`)]);
        await pause(.6);
        continue;
      }
      if (s.wait) {
        const temporal = this.parts.get('temporal'), worker = this.parts.get('worker');
        temporal.state.held = true;
        const choice = await choose([['Approve the change', true], ['Take the worker away', false]]);
        if (!live()) return;
        if (choice === 1) {
          worker.state.off = true; run.on.add(worker);
          text.textContent = 'The worker is gone, and the case still waits. Temporal has kept every step in Postgres.';
          await choose([['Approve, and bring a worker back', true]]);
          if (!live()) return;
          worker.state.off = false;
        }
        temporal.state.held = false;
        text.textContent = 'Approved.';
        await pause(.5);
        continue;
      }
      const reading = 1.1 + s.say.length * .034;
      await pause(Math.max(.7, reading - (this.time - began)));
    }
    if (live()) { const had = this.say.contains(document.activeElement); await pause(1.2); if (live()) { this.stopWalk(); if (had) button.focus({preventScroll: true}); } }
  }

  stopWalk() {
    if (!this.walking) return;
    const run = this.walking;
    this.walking = null;
    for (const w of this.wires) w.pack = null;
    for (const p of this.parts.values()) p.state.held = p.state.off = false;
    run.waits.forEach(w => w.done());
    for (const b of this.plays) b.hidden = false;
    this.say.hidden = true;
    this.arrange(); this.wake();
  }

  // ------------------------------------------------------------ Input

  listen() {
    const signal = this.on.signal, c = this.canvas, look = this.look;
    const at = e => { const r = c.getBoundingClientRect(); return new Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); };
    let drag = null;
    c.addEventListener('pointerdown', e => { if (e.button) return; drag = {x: e.clientX, y: e.clientY, yaw: look.yawTo, pitch: look.pitchTo, far: 0, touch: e.pointerType !== 'mouse'}; c.setPointerCapture(e.pointerId); }, {signal});
    c.addEventListener('pointermove', e => {
      if (drag) {
        const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        drag.far = Math.max(drag.far, Math.hypot(dx, dy));
        if (drag.far > 5) {
          look.yawTo = drag.yaw - dx * (this.compact ? .009 : .0055);
          if (!drag.touch) look.pitchTo = clamp(drag.pitch + dy * .004, .08, 1.15);
          this.looked = true; this.hover(null); this.wake();
        }
      } else if (e.pointerType === 'mouse') { this.pointer = at(e); this.wake(); }
    }, {signal});
    c.addEventListener('pointerup', e => {
      if (drag && drag.far <= 6) { const hit = this.pick(at(e)); if (hit) this.select(hit); else this.close(); }
      drag = null;
    }, {signal});
    c.addEventListener('pointercancel', () => { drag = null; }, {signal});
    c.addEventListener('pointerleave', () => { this.pointer = null; if (!drag) this.hover(null); this.wake(); }, {signal});
    c.addEventListener('keydown', e => {
      const turn = {ArrowLeft: -1, ArrowRight: 1}[e.key];
      if (turn) { look.yawTo += turn * .22; this.looked = true; e.preventDefault(); this.wake(); }
    }, {signal});
    document.addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (this.selected) this.close(); else this.stopWalk(); }, {signal});
    document.addEventListener('pointerdown', e => { if (this.selected && !this.root.contains(e.target)) this.close(true), this.arrange(), this.wake(); }, {signal});
    document.addEventListener('visibilitychange', () => this.wake(), {signal});
    this.calm.addEventListener('change', () => this.wake(), {signal});
    c.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; }, {signal});
    c.addEventListener('webglcontextrestored', () => { this.lost = false; this.wake(); }, {signal});
    this.sizer = new ResizeObserver(() => this.resize()); this.sizer.observe(this.root);
    this.watcher = new IntersectionObserver(([entry]) => { this.seen = entry.isIntersecting; this.wake(); }, {rootMargin: '40px'}); this.watcher.observe(this.root);
  }

  /** A machine wins over the glass in front of it. */
  pick(ndc) {
    this.ray.setFromCamera(ndc, this.camera);
    const hits = this.ray.intersectObjects(this.hits, false);
    const part = hits.find(h => h.object.userData.part);
    const plate = hits.find(h => h.object.userData.layer);
    if (plate) this.sh.uCursor.value.copy(plate.point);
    this.overPlate = !!plate;
    if (part) return part.object.userData.part;
    if (!plate) return null;
    const layer = plate.object.userData.layer;
    if (!layer.def.quiet) return layer;
    return layer.def.group ? [...this.layers.values()].find(l => l.def.group === layer.def.group && l.def.name) : layer.parts[0];
  }

  resize() {
    const width = this.root.clientWidth;
    if (!width) return;
    this.compact = width < 700;
    this.root.classList.toggle('compact', this.compact);
    const height = Math.round(this.compact ? clamp(width * (scenes[this.id]?.phoneHeight || 1.62), 540, 760) : clamp(width * .61, 520, 740));
    this.root.style.height = `${height}px`;
    this.width = width; this.height = height;
    this.setRatio();
    this.fitted = false; this.dirty = true;
    if (this.world && this.builtFor !== this.compact) { this.stopWalk(); this.close(true); this.dropWorld(); this.build(scenes[this.id]); }
    this.tags?.forEach(t => { t.w = 0; });
    this.wake();
  }

  setRatio() {
    const ratio = Math.min(devicePixelRatio || 1, this.compact ? 1.5 : 2) * this.quality;
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(this.width, this.height, false);
    this.sh.uRes.value.set(this.width * ratio, this.height * ratio);
    this.sh.uPx.value = ratio;
  }

  // ------------------------------------------------------------ Frames

  wake() {
    this.settle = 0;
    if (this.frame || this.dead) return;
    this.last = 0;
    this.frame = requestAnimationFrame(t => this.tick(t));
  }

  tick(now) {
    this.frame = 0;
    if (this.dead || this.lost || !this.world || document.hidden || this.seen === false) return;
    const real = this.last ? (now - this.last) / 1000 : 1 / 60, dt = Math.min(real, .05);
    this.last = now; this.time += dt;
    const calm = this.calm.matches;
    if (!calm) this.sh.uTime.value += dt;
    this.advance(dt, calm);
    this.renderer.render(this.stage, this.camera);
    this.place();
    // Slow computer: draw fewer pixels
    if (real < .2) { this.slow = this.slow * .97 + (real > .024 ? .03 : 0); if (this.slow > .7 && this.quality > .55) { this.quality -= .15; this.slow = 0; this.setRatio(); } }
    this.settle = this.moving ? 0 : (this.settle || 0) + 1;
    // With reduced motion nothing moves by itself, so draw only until things have settled
    if (!calm || this.walking || this.settle < 12) this.frame = requestAnimationFrame(t => this.tick(t));
    else this.last = 0;
  }

  advance(dt, calm) {
    this.moving = false;
    const go = (a, b, rate) => { if (calm) { if (a !== b) this.moving = true; return b; } const v = near(a, b, rate, dt); if (v !== b) this.moving = true; return v; };
    if (this.pointer) { this.hover(this.pick(this.pointer)); this.pointer = null; }
    const {selected, hovered, walking: run} = this;

    // What is lit, and what steps back
    const focus = hovered || selected, chosen = selected && (selected.layer || selected);
    const inGroup = l => chosen && (l === chosen || (chosen.def.group && l.def.group === chosen.def.group) || (!chosen.def.group && !chosen.def.still && l.level === chosen.level));
    const age = this.time - this.born;
    for (const part of this.parts.values()) {
      let hot = 0, dim = 0;
      if (run) { hot = run.on.has(part) ? 1 : 0; dim = hot ? 0 : run.close && part.layer !== run.close ? .85 : run.layers.has(part.layer) ? .45 : .8; }
      else if (focus) {
        const linked = focus.layer && (part === focus || focus.links.has(part)), inside = !focus.layer && (part.layer === focus || (focus.def.group && part.layer.def.group === focus.def.group));
        const twin = focus.def.twin && part.def.twin === focus.def.twin, there = focus.links && [...focus.links].some(x => !x.layer && (x === part.layer || (x.def.group && x.def.group === part.layer.def.group)));
        hot = part === focus ? 1 : twin ? .7 : linked ? .5 : inside || there ? .35 : 0;
        dim = hot ? 0 : hovered && !selected ? .45 : inGroup(part.layer) ? .6 : .85;
      }
      const wasShow = part.show, wasOff = part.off;
      part.off = go(part.off, part.state.off ? 1 : 0, 5);
      const i = part.layer.level, start = .35 + i * .13 + part.spots[0][0] * .015;
      part.show = calm ? 1 : ease(clamp((age - start) / .6, 0, 1));
      if (part.show < 1) this.moving = true;
      let changed = wasShow !== part.show || wasOff !== part.off;
      part.u.uOff.value = part.off;
      const some = run?.copies.get(part);   // in a walk, only the copies that take part
      part.copies.forEach((c, n) => {
        const out = some && !some.has(n), wasHot = c.hot;
        c.hot = go(c.hot, out ? 0 : hot, 9); c.dim = go(c.dim, out ? .35 : dim, 7);
        c.u.uHot.value = c.hot; c.u.uDim.value = c.dim;
        c.edge.uAlpha.value = (.8 + c.hot * .2) * (1 - c.dim * .72) * (1 - part.off * .6) * (part.def.ghost ? .75 : 1);
        c.edge.uGlow.value = c.hot;
        c.group.scale.setScalar(Math.max(part.show, .001) * part.shrink); c.group.position.y = c.hot * .07;
        changed ||= wasHot !== c.hot;
      });
      if (!calm || this.settle < 2) for (const t of part.ticks) t(this.sh.uTime.value);
      if (changed) part.layer.relight = true;
    }
    if (this.shuffle !== undefined) { const u = this.parts.get('viz-front')?.u.uShuffle; if (u) u.value = Math.min(u.value + dt * 1.2, this.shuffle); }

    for (const l of this.layers.values()) {
      const isFocus = focus && (l === focus || (focus.def.group && !focus.layer && l.def.group === focus.def.group));
      const hot = run?.on.has(l) ? .8 : isFocus ? 1 : focus?.layer === l || focus?.links?.has(l) ? .4 : 0;
      const dim = run ? (run.close ? (l === run.close ? 0 : .7) : run.layers.has(l) ? .15 : .75) : chosen ? (inGroup(l) ? 0 : .7) : 0;
      l.hot = go(l.hot, hot, 8); l.dim = go(l.dim, dim, 6);
      const off = go(l.off, l.offTo || 0, 6.5);
      const show = calm ? 1 : ease(clamp((age - (l.level * .13)) / .8, 0, 1));
      if (off !== l.off || show !== l.show) { l.off = off; l.show = show; this.dirty = true; }
      const u = l.plate.u; u.uHot.value = l.hot; u.uDim.value = l.dim; u.uShow.value = l.show;
      l.plate.edge.uniforms.uAlpha.value = (.62 + l.hot * .38) * (1 - l.dim * .72) * l.show * (l.def.ghost ? .8 : 1);
      l.plate.edge.uniforms.uGlow.value = l.hot * .8;
      // Plates arrive from above and settle
      l.now = l.y + l.off + (1 - l.show) * 1.6;
      l.plate.group.position.y = l.now;
      if (l.relight) { this.light(l); l.relight = false; }
    }
    if (this.dirty) { for (const f of this.frames) this.stretch(f); for (const w of this.wires) this.route(w); this.dirty = false; }

    for (const w of this.wires) {
      const a = w.from.part, b = w.to.part;
      let hot = 0, dim = 0;
      if (run) { hot = run.wires.has(w) ? .6 : 0; dim = hot ? 0 : .8; }
      else if (focus) {
        hot = focus.layer ? (a === focus || b === focus ? 1 : 0) : (w.layers.includes(focus) || (focus.def.group && a?.layer.def.group === focus.def.group)) ? .4 : 0;
        dim = hot ? 0 : selected ? .9 : .7;
      }
      w.hot = go(w.hot, hot, 9); w.dim = go(w.dim, dim, 8);
      const from = .9 + Math.max(...w.layers.map(l => l.level)) * .13;
      w.show = calm ? 1 : clamp((age - from) / .7, 0, 1);
      if (w.show < 1) this.moving = true;
      const u = w.u; u.uHot.value = w.hot; u.uDim.value = w.dim; u.uShow.value = w.show;
      if (w.pack) { const p = w.pack.seconds ? clamp((this.time - w.pack.t0) / w.pack.seconds, 0, 1) : 1, q = p * p * (3 - 2 * p); u.uPack.value = w.pack.back ? 1 - q : q; u.uDir.value = w.pack.back ? -1 : 1; }
      else u.uPack.value = -9;
    }
    for (const f of this.frames) {
      const lit = run ? [...run.wires].some(w => w.from.frame === f || w.to.frame === f) : focus?.layer && f.def.id && this.wires.some(w => (w.from.frame === f && w.to.part === focus) || (w.to.frame === f && w.from.part === focus));
      const u = f.material.uniforms.uAlpha; u.value = go(u.value, lit ? 1 : focus || run ? .24 : f.jar ? .8 : .5, 5);
      if (f.jar) f.jar.material.uniforms.uAlpha.value = u.value;
    }
    if (run) { const due = run.waits.filter(w => w.until <= this.time); run.waits = run.waits.filter(w => w.until > this.time); due.forEach(w => w.done()); }
    this.sh.uCursorOn.value = go(this.sh.uCursorOn.value, this.overPlate && this.root.matches(':hover') ? 1 : 0, 6);
    this.aim(dt, calm, go);
  }

  /** From the foot of one machine to another: along the glass on one level, and falling through it between levels. */
  route(w) {
    if (w.from.frame || w.to.frame) return this.routeToFrame(w);
    const at = end => { const {part, n} = end, l = part.layer, [x, z] = part.spots[n]; return new Vector3(l.at[0] + x * part.spread, l.now, l.at[1] + z * part.spread); };
    const a = at(w.from), b = at(w.to), ra = w.from.part.radius * w.from.part.shrink, rb = w.to.part.radius * w.to.part.shrink;
    if (Math.abs(a.y - b.y) < .3) {
      const d = new Vector3().subVectors(b, a).setY(0).normalize();
      a.addScaledVector(d, ra); b.addScaledVector(d, -rb); a.y += .07; b.y += .07;
      if (w.o.side !== undefined) {
        const s = w.o.side * 1.25;
        w.set(a, new Vector3(a.x + (b.x - a.x) * .3, a.y, a.z + s), new Vector3(a.x + (b.x - a.x) * .7, b.y, b.z + s), b);
      } else {
        const m = (b.x - a.x) * .5; w.set(a, new Vector3(a.x + m, a.y, a.z), new Vector3(b.x - m, b.y, b.z), b);
      }
      return;
    }
    const down = a.y > b.y, top = down ? a : b, low = down ? b : a, lowPart = down ? w.to.part : w.from.part, lowR = down ? rb : ra;
    const topR = down ? ra : rb, dir = new Vector3(low.x - top.x, 0, low.z - top.z), far = Math.min(dir.length(), 1);
    if (far > .01) dir.normalize();
    const start = top.clone().addScaledVector(dir, topR * .55 * far); start.y += .02;
    const end = low.clone().addScaledVector(dir, -lowR * .35 * far); end.y += lowPart.height * lowPart.shrink * .92;
    const drop = (start.y - end.y) * .55;
    const p = [start, new Vector3(start.x, start.y - drop, start.z), new Vector3(end.x, end.y + drop, end.z), end];
    if (!down) p.reverse();
    w.set(...p);
  }

  /** To the nearest side of a frame. What stands above it comes together at the middle of its top. */
  routeToFrame(w) {
    const {jar, box: {x0, x1, y0, y1, z0, z1}} = w.from.frame || w.to.frame, {part} = w.from.part ? w.from : w.to, l = part.layer;
    const [x, z] = part.spots[0], a = new Vector3(l.at[0] + x * part.spread, l.now, l.at[1] + z * part.spread), r = part.radius * part.shrink;
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, p = [a];
    if (a.y > y1) {
      // Far to the side: down along the corner of the frame
      const wide = l.def.phoneLevel === 0, b = new Vector3(wide ? clamp(a.x, x0 * .72, x1 * .72) : cx, y1, wide ? z1 * (Math.abs(a.x) > 1 ? .69 : 1) : cz), drop = (a.y - y1) * .6;
      p.push(new Vector3(a.x, a.y - drop, a.z), new Vector3(b.x, b.y + drop, b.z), b);
    } else if (a.y < y0) {
      a.y += part.height * part.shrink * .92;
      p.push(a, new Vector3(a.x, y0, a.z), new Vector3(a.x, y0, a.z));
    } else {
      const left = a.x < cx, b = new Vector3(left ? x0 : x1, a.y + .07, clamp(a.z, z0, z1)); if (jar) b.x = Math.sqrt(x1 * x1 - b.z * b.z) * (left ? -1 : 1);
      a.x += left ? r : -r; a.y += .07;
      p.push(a.clone().lerp(b, .33), a.clone().lerp(b, .66), b);
    }
    if (w.from.frame) p.reverse();
    w.set(...p);
  }

  /** Corner brackets around a group of plates. */
  stretch(frame) {
    let x0 = 9e9, x1 = -9e9, y0 = 9e9, y1 = -9e9, z0 = 9e9, z1 = -9e9;
    const {pad, padZ = pad, low, high} = frame.def;
    for (const l of frame.layers) {
      const [w, d] = l.size, [x, z] = l.at;
      x0 = Math.min(x0, x - w / 2 - pad); x1 = Math.max(x1, x + w / 2 + pad); z0 = Math.min(z0, z - d / 2 - padZ); z1 = Math.max(z1, z + d / 2 + padZ);
      y0 = Math.min(y0, l.now - low); y1 = Math.max(y1, l.now + high);
    }
    const {a, b} = frame.mesh.geometry.attributes, r = .55; let i = 0;
    frame.box = {x0, x1, y0, y1, z0, z1};
    if (frame.jar) {
      const R = (x1 - x0) / 2, at = k => { const t = k / ROUND * Math.PI * 2; return [Math.cos(t) * R, Math.sin(t) * R]; };
      for (const y of [y0, y1]) for (let k = 0; k < ROUND; k++) { const [px, pz] = at(k), [qx, qz] = at(k + 1); a.setXYZ(i, px, y, pz); b.setXYZ(i++, qx, y, qz); }
      for (let k = 0; k < 6; k++) { const [px, pz] = at((k + .5) * ROUND / 6); a.setXYZ(i, px, y0, pz); b.setXYZ(i++, px, y1, pz); }
      a.needsUpdate = b.needsUpdate = true;
      frame.jar.scale.set(R, y1 - y0, R); frame.jar.position.y = y0;
      frame.corner = [1, -1].map(s => new Vector3(Math.cos(this.def.yaw) * R * s, y1, -Math.sin(this.def.yaw) * R * s));
      return;
    }
    for (const x of [x0, x1]) for (const y of [y0, y1]) for (const z of [z0, z1]) for (const [dx, dy, dz] of [[x === x0 ? r : -r, 0, 0], [0, y === y0 ? r : -r, 0], [0, 0, z === z0 ? r : -r]]) { a.setXYZ(i, x, y, z); b.setXYZ(i++, x + dx, y + dy, z + dz); }
    for (const x of [x0, x1]) for (const z of [z0, z1]) { a.setXYZ(i, x, y0 + r, z); b.setXYZ(i++, x, y1 - r, z); }
    a.needsUpdate = b.needsUpdate = true;
    const y = frame.def.foot ? y0 : y1;
    frame.corner = [new Vector3(x0, y, z1), new Vector3(x1, y, z1), new Vector3(x1, y, z0), new Vector3(x0, y, z0)];
  }

  // ------------------------------------------------------------ Camera

  aim(dt, calm, go) {
    const look = this.look, c = this.camera, {width: W, height: H, compact} = this;
    const open = !!this.selected, turn = open && !this.looked ? 0 : 1;
    look.pitch = go(look.pitch, look.pitchTo, 7); look.yaw = go(look.yaw, look.yawTo, calm ? 99 : this.time - this.born < 2.2 ? 2.6 : 8);
    const sway = calm ? 0 : Math.sin(this.sh.uTime.value * .16) * .1 * turn;
    const yaw = look.yaw + sway, pitch = look.pitch;
    const panel = this.panel, side = open && !compact ? 356 : 0, under = open && compact ? Math.min(panel.offsetHeight, H * .56) : this.walking ? this.say.offsetHeight + 4 : 0;
    const free = {left: compact ? 12 : 40, right: (compact ? 12 : 40) + side, top: compact ? 20 : 44, bottom: Math.max(compact ? this.bar.offsetHeight + 12 : 58, under + 8)};
    const back = new Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
    const right = new Vector3(Math.cos(yaw), 0, -Math.sin(yaw)), up = new Vector3().crossVectors(back, right);
    const tan = Math.tan(c.fov * Math.PI / 360);

    // Everything that has to be in view, at its final place
    const points = this.framePoints();
    const spanX = (W - free.left - free.right) / H, spanY = (H - free.top - free.bottom) / H;
    let target = look.goal || (look.goal = new Vector3());
    // Two passes find the middle of what is seen, and then how far away the camera must be
    target.set(0, 0, 0); for (const p of points) target.addScaledVector(p, 1 / points.length);
    let dist = 30;
    for (let pass = 0; pass < 4; pass++) {
      let x0 = 9e9, x1 = -9e9, y0 = 9e9, y1 = -9e9;
      for (const p of points) {
        const dx = p.x - target.x, dy = p.y - target.y, dz = p.z - target.z;
        const depth = Math.max(dist - (dx * back.x + dy * back.y + dz * back.z), 2);
        const x = (dx * right.x + dz * right.z) / depth, y = (dx * up.x + dy * up.y + dz * up.z) / depth;
        x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      }
      target.addScaledVector(right, (x0 + x1) / 2 * dist).addScaledVector(up, (y0 + y1) / 2 * dist);
      dist *= Math.max((x1 - x0) / (2 * tan * spanX), (y1 - y0) / (2 * tan * spanY));
    }
    dist = Math.max(dist, 8);
    const shiftX = (free.right - free.left) / 2, shiftY = (free.bottom - free.top) / 2;
    if (!this.fitted || calm) { look.target.copy(target); look.dist = dist * (this.fitted || calm ? 1 : 1.12); look.shiftX = shiftX; look.shiftY = shiftY; this.fitted = true; }
    const rate = 4.6;
    look.target.set(go(look.target.x, target.x, rate), go(look.target.y, target.y, rate), go(look.target.z, target.z, rate));
    look.dist = go(look.dist, dist, rate); look.shiftX = go(look.shiftX, shiftX, rate); look.shiftY = go(look.shiftY, shiftY, rate);
    c.aspect = W / H;
    c.position.copy(look.target).addScaledVector(back, look.dist);
    c.up.set(0, 1, 0); c.lookAt(look.target);
    c.setViewOffset(W, H, look.shiftX, look.shiftY, W, H);
    c.updateMatrixWorld();
    this.sh.uNear.value = look.dist - 5; this.sh.uFar.value = look.dist + 11;
  }

  framePoints() {
    const s = this.selected, out = [];
    const chosen = s && (s.layer || s), group = chosen?.def.group;
    const visited = this.walking?.layers, still = chosen?.def.still;
    // For a part that stands beside a frame: what it reaches is in view as well
    const near = new Set(still && [...s.links].flatMap(x => x.layer || this.frames.find(f => f.layers.includes(x)).layers));
    for (const l of this.layers.values()) {
      const y = l.y + (l.offTo || 0), [x, z] = l.at, w = l.size[0] / 2, d = l.size[1] / 2;
      if (s && chosen.def.still) { if (l !== chosen && (this.compact || !near.has(l))) continue; }
      else if (s) { if (group ? l.def.group !== group : l !== chosen && !(l.level === chosen.level && !this.compact)) continue; }
      if (this.walking?.close ? l !== this.walking.close : visited && !visited.has(l) && !this.walking.whole) continue;
      if (visited && l.size[0] > 8 && !l.def.group && this.def.layers[0].group) {
        // A plate that several apps share: only the part that this walk visits
        for (const p of l.parts) if (this.walking.parts.has(p)) for (const e of [-1, 1]) out.push(new Vector3(x + p.spots[0][0] + e, y, z + e), new Vector3(x + p.spots[0][0] + e, y + p.height, z - e));
        continue;
      }
      const k = l.def.disc ? .8 : 1, top = Math.max(.5, ...l.parts.map(p => p.height * p.shrink));
      for (const dx of [-w * k, w * k]) for (const dz of [-d * k, d * k]) out.push(new Vector3(x + dx, y - .15, z + dz), new Vector3(x + dx * .8, y + top, z + dz * .8));
      if (l.def.disc) for (const e of [-1, 1]) out.push(new Vector3(x + w * e, y, z), new Vector3(x, y, z + d * e));
    }
    if (s || this.walking?.close) {
      // Keep some of the surroundings in view, and lean towards the chosen part
      const c = new Vector3(); out.forEach(p => c.addScaledVector(p, 1 / out.length));
      const more = this.compact ? (still ? 1.9 : .8) : 1.5;
      out.push(new Vector3(c.x, c.y + more + .4, c.z), new Vector3(c.x, c.y - more, c.z));
    }
    return out;
  }

  // ------------------------------------------------------------ Labels

  place() {
    const {width: W, height: H, camera, selected, hovered, walking, compact} = this, v = new Vector3();
    const project = (x, y, z) => { v.set(x, y, z).project(camera); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; };
    const focus = hovered || selected, chosen = selected && (selected.layer || selected), settled = this.time - this.born > (this.calm.matches ? -1 : 1.1);
    const wide = W - (selected && !compact ? 350 : 0), taken = [];
    for (const t of this.tags) {
      const item = t.item, d = item.def;
      let x, y, ax = -.5, ay = -1, rank = 0;
      if (item.wire) {
        const p = item.wire.points[Math.floor(item.wire.points.length * (compact ? .22 : .5))];
        [x, y] = project(p.x, p.y, p.z); ay = -.5; rank = selected || walking ? 0 : 8;
      } else if (item.layers) {
        const c = item.corner.map(p => project(p.x, p.y, p.z)).sort((p, q) => q[0] - p[0])[0];
        [x, y] = c; ax = 0; ay = 0; x += 6; y -= d.foot ? 18 : 4; rank = selected || walking ? 0 : compact ? (item.def.always ? 3 : 0) : 3;
      } else if (item.layer) {
        const l = item.layer, spot = d.label || item.spots[0];
        [x, y] = project(l.at[0] + spot[0] * item.spread, l.now + item.height * item.shrink + .12, l.at[1] + spot[1] * item.spread);
        const same = chosen && (l === chosen || chosen.def.still ? l === chosen : (chosen.def.group ? l.def.group === chosen.def.group : l.level === chosen.level));
        if (item === focus || item === selected) rank = 9;
        else if (walking) rank = walking.on.has(item) ? 8 : 0;
        else if (focus?.layer && focus.links.has(item)) rank = 6;
        else if (same) rank = 5;
        else if (!selected && d.main && (!compact || d.always)) rank = 4;
        if (d.beside && !selected && !walking) { const [bx, by] = project(l.at[0] + spot[0] * item.spread, l.now + item.height * item.shrink * .55, l.at[1] + spot[1] * item.spread); const reach = (item.radius * item.shrink + .22 * d.beside) * H / (2 * Math.tan(camera.fov * Math.PI / 360) * this.look.dist); x = bx + reach; y = by; ax = 0; ay = -.5; }
      } else {
        const [w, dd] = item.size, k = d.disc ? .7071 : 1;
        if (d.big) { [x, y] = project(item.at[0], item.now + 1.62 * (compact ? .85 : 1), item.at[1]); rank = 7; }
        else {
          const corners = [[-1, -1], [-1, 1], [1, 1], [1, -1]].map(([a, b]) => project(item.at[0] + a * w / 2 * k, item.now - THICK, item.at[1] + b * dd / 2 * k));
          if (d.disc) corners.push(...[[-1, 0], [0, 1], [1, 0], [0, -1]].map(([a, b]) => project(item.at[0] + a * w / 2, item.now - THICK, item.at[1] + b * dd / 2)));
          corners.sort((p, q) => p[0] - q[0]);
          [x, y] = corners[d.right ? corners.length - 1 : 0];
          if (d.right) { ax = compact ? -1 : 0; ay = compact ? .5 : -.5; x += compact ? 0 : 8; } else if (x > (t.w || 90) + 14 && !compact) { ax = -1; ay = -.5; x -= 8; } else { ax = 0; ay = .15; x = Math.max(x, 4); y += 2; }
          rank = 7;
        }
        if (selected && item !== selected && !(chosen === item)) rank = compact ? 0 : 2;
        if (item === selected) rank = 9;
        if (walking) rank = item === walking.close ? 7 : compact || walking.close ? 0 : walking.layers.has(item) ? 3 : 0;
      }
      if (!t.w) { t.w = t.b.offsetWidth; t.h = t.b.offsetHeight; }
      t.hot = item === hovered || (item === focus && item.layer && !selected);
      t.rank = settled ? rank : 0; t.x = x; t.y = y; t.ax = ax; t.ay = ay;
    }
    for (const t of [...this.tags].sort((a, b) => b.rank - a.rank)) {
      const w = t.hot ? t.b.offsetWidth : t.w, h = t.hot ? t.b.offsetHeight : t.h;
      let left = t.x + t.ax * w, top = t.y + t.ay * h, on = t.rank > 0;
      const held = document.activeElement === t.b;
      if (on || held) { left = clamp(left, 2, Math.max(2, wide - w - 2)); top = clamp(top, 2, H - h - 2); }
      const m = t.on ? 0 : 4;
      if (on && t.rank < 9 && taken.some(r => left + 6 < r[2] + m && left + w - 6 > r[0] - m && top + 3 < r[3] + m && top + h - 3 > r[1] - m)) on = false;
      if (on && t.rank < 9 && t.item.layer && Math.abs(left - (t.x + t.ax * w)) + Math.abs(top - (t.y + t.ay * h)) > 34) on = false;
      if (on && t.rank < 9 && !t.item.layer && (Math.abs(left - (t.x + t.ax * w)) + Math.abs(top - (t.y + t.ay * h)) > (t.rank === 2 ? 1 : 60))) on = false;
      if (on) taken.push([left + 6, top + 3, left + w - 6, top + h - 3]);
      if (on !== t.on) { t.on = on; t.b.classList.toggle('on', on); }
      t.b.classList.toggle('hot', !!t.hot);
      t.b.classList.toggle('faint', on && t.rank === 2);
      if (on || held) t.b.style.transform = `translate(${left.toFixed(1)}px,${top.toFixed(1)}px)`;
    }
  }

  destroy() {
    if (this.dead) return;
    this.dead = true;
    this.stopWalk();
    cancelAnimationFrame(this.frame);
    this.on.abort(); this.sizer.disconnect(); this.watcher.disconnect();
    this.dropWorld();
    this.stage.traverse(o => { o.geometry?.dispose(); o.material?.dispose?.(); });
    this.hitMaterial.dispose(); clearIcons();
    this.renderer.dispose(); this.renderer.forceContextLoss();
    this.root.remove();
    if (!--styles) this.style.remove();
  }
}
