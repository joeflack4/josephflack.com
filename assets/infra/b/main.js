// "Setups & Infra" as living networks. mount(container, {scene}) returns {setScene(id), destroy()}.
import {Stage} from './stage.js';
import {scenes} from './scenes.js';
import {css} from './styles.js';

const icon = path => `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="${path}"/></svg>`;
const ICONS = {close: icon('M4 4l8 8M12 4l-8 8'), back: icon('M10 3L5 8l5 5'), next: icon('M6 3l5 5-5 5')};

// How far a shape goes beyond its radius, so that its name clears it
const REACH = {mind: 1.4, hourglass: 1.28, planner: 1.12, tesseract: 1.32, laptop: .8, charts: .92, pulse: .92, voxels: .92, pages: 1.25, lanes: .9, neurons: 1.05, blocks: 1.05, gauge: .95};

function make(tag, className, parent) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  parent?.append(element);
  return element;
}

export function mount(container, {scene = 'agentic'} = {}) {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const stage = new Stage({reduced: motion.matches});   // Throws without WebGL, before anything is added to the page
  const root = make('div', 'infra-b');
  const style = make('style', '', root);
  style.textContent = css;
  stage.canvas.setAttribute('aria-hidden', 'true');
  root.append(stage.canvas);
  const summary = make('p', 'sr', root);
  const spots = make('ul', 'spots', root);
  const foot = make('div', 'foot', root);
  const panel = make('div', 'panel', root);
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-labelledby', 'infra-b-title');
  const spoken = make('p', 'sr', root);
  spoken.setAttribute('aria-live', 'polite');
  container.append(root);

  const events = new AbortController(), on = (target, name, run, options) => target.addEventListener(name, run, {signal: events.signal, ...options});
  let id, order, buttons, open = null, returnTo = null, phone = false, frame = 0, last = 0, seen = true, dead = false, pending = null, swap = 0;
  let step = -1, drag = null, dragged = false, dirty = true, slow = 0, rest = 0;
  const data = () => scenes[id];

  // ---- The parts, as buttons ----

  function build(next) {
    id = next;
    open = null;
    root.classList.remove('open');
    stage.load(id, phone);
    summary.textContent = data().summary;
    order = data().order || Object.keys(data().parts);
    foot.textContent = (phone && data().phoneNote) || data().note || (phone ? 'Tap a part to look closer. Swipe sideways to turn.' : 'Choose a part to look closer. Drag to look around.');
    spots.replaceChildren();
    buttons = [];
    for (const partId of order) {
      const part = data().parts[partId], item = make('li', '', spots);
      const nodes = Object.entries(data().nodes).filter(([, node]) => node.part === partId);
      const main = part.at || nodes[0]?.[0];
      nodes.sort(([a], [b]) => (b === main) - (a === main));
      if (!nodes.length) nodes.push([null, {name: part.title, color: 'teal'}]);
      for (const [nodeId, node] of nodes) {
        const button = make('button', `spot${node.big ? ' big' : ''}${nodeId ? '' : ' zone'}${node.up ? ' above' : ''}`, item);
        button.type = 'button';
        button.dataset.color = node.color || 'teal';
        const label = make('span', 'label', button);
        const name = make('span', 'name', label);
        name.textContent = nodeId ? node.short || node.name : 'Kubernetes (EKS)';
        if (node.tag) make('em', '', label).textContent = node.tag;
        make('span', 'hint', label).textContent = part.hint;
        const first = nodeId === main || !nodeId;
        if (first) {
          button.setAttribute('aria-label', `${part.title}. ${part.hint}`);
          button.setAttribute('aria-expanded', 'false');
        } else {
          button.tabIndex = -1;
          button.setAttribute('aria-hidden', 'true');
        }
        on(button, 'click', event => { if (!dragged) show(partId, nodeId, event.detail === 0); });
        on(button, 'pointerenter', event => { if (event.pointerType === 'mouse' && !drag) hover(partId, button); });
        on(button, 'pointerleave', () => hover(null));
        on(button, 'focus', () => { if (button.matches(':focus-visible')) hover(partId, button); });
        on(button, 'blur', () => hover(null));
        buttons.push({button, name, partId, nodeId, node, first, hidden: false});
      }
    }
    for (const {on: link, at, text} of data().tag || []) {
      const tag = make('li', 'tag', spots);
      tag.setAttribute('aria-hidden', 'true');
      tag.textContent = text;
      buttons.push({tag, link, at});
    }
    dirty = true;
  }

  function hover(partId, button) {
    stage.setHover(partId);
    for (const spot of buttons) if (spot.button) {
      spot.button.classList.toggle('hot', !!partId && spot.partId === partId);
      spot.button.classList.toggle('lead', !!partId && spot.button === button && !open);
    }
    dirty = true;
  }

  function show(partId, nodeId, byKeyboard) {
    const part = data().parts[partId], color = data().nodes[nodeId || part.at || Object.keys(data().nodes).find(key => data().nodes[key].part === partId)]?.color || 'teal';
    if (!open) returnTo = document.activeElement;
    open = partId;
    step = -1;
    panel.dataset.color = color;
    panel.innerHTML = `<button type="button" class="shut" aria-label="Close">${ICONS.close}</button><p class="kicker">${part.kicker}</p><h3 id="infra-b-title" tabindex="-1">${part.title}</h3>
      ${part.text.map(text => `<p>${text}</p>`).join('')}
      ${part.demo ? `<div class="demo"><b>${part.demo.title}<span class="dots">${part.demo.steps.map(() => '<i></i>').join('')}</span></b><p aria-live="polite"></p><button type="button" class="go">${part.demo.steps[0].button}</button></div>` : ''}
      <dl>${part.facts.map(([term, value]) => `<div><dt>${term}</dt><dd>${value}</dd></div>`).join('')}</dl>
      <div class="steps"><button type="button" class="back" aria-label="Previous part">${ICONS.back}</button><span>${order.indexOf(partId) + 1} / ${order.length}</span><button type="button" class="next" aria-label="Next part">${ICONS.next}</button></div>`;
    panel.scrollTop = 0;
    root.classList.add('open');
    for (const spot of buttons) if (spot.first) spot.button.setAttribute('aria-expanded', String(spot.partId === partId));
    hover(null);
    setInsets();
    stage.open(partId, nodeId);
    panel.querySelector('h3').focus({preventScroll: true});
    dirty = true;
  }
  function close(refocus) {
    if (!open) return;
    const button = buttons.find(spot => spot.first && spot.partId === open)?.button;
    open = null;
    root.classList.remove('open');
    for (const spot of buttons) if (spot.first) spot.button.setAttribute('aria-expanded', 'false');
    setInsets();
    stage.close();
    if (refocus) (button || returnTo)?.focus({preventScroll: true});
    dirty = true;
  }
  function advance() {
    if (!open) return;
    const {demo} = data().parts[open], {steps} = demo;
    step++;
    if (step >= steps.length) step = demo.loop ? 0 : -1;
    const box = panel.querySelector('.demo');
    box.querySelectorAll('.dots i').forEach((dot, i) => dot.classList.toggle('done', i <= step));
    if (step < 0) {
      box.querySelector('p').textContent = '';
      stage.open(open);
    } else {
      box.querySelector('p').textContent = steps[step].say;
      stage.play(steps[step], demo);
    }
    const next = steps[step + 1] || (demo.loop && steps[0]);
    box.querySelector('.go').textContent = next ? next.button : 'Start over';
    if (phone) box.scrollIntoView({block: 'nearest', behavior: 'instant'});
    dirty = true;
  }
  function setInsets() {
    const [w, h] = [root.clientWidth, root.clientHeight];
    stage.insets = open
      ? phone ? {left: 26, right: 26, top: 34, bottom: h * .54 + 40} : {left: 40, right: Math.min(396, w * .5), top: 50, bottom: 64}
      : phone ? {left: 14, right: 14, top: 26, bottom: 52} : {left: 44, right: 44, top: 52, bottom: 66};
  }

  on(panel, 'click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.classList.contains('shut')) close(true);
    else if (button.classList.contains('go')) advance();
    else show(order[(order.indexOf(open) + (button.classList.contains('next') ? 1 : -1) + order.length) % order.length], null);
  });
  on(root, 'keydown', event => {
    if (event.key === 'Escape' && open) { event.stopPropagation(); close(true); }
  });

  // ---- Looking around. The wheel and vertical swipes stay with the page ----

  on(root, 'pointerdown', event => {
    if (event.button || panel.contains(event.target)) return;
    drag = {id: event.pointerId, x: event.clientX, y: event.clientY, yaw: stage.orbit.yaw, pitch: stage.orbit.pitch, touch: event.pointerType !== 'mouse'};
    dragged = false;
  });
  on(root, 'pointermove', event => {
    if (event.pointerType === 'mouse' && !drag && !stage.reduced) {
      const box = root.getBoundingClientRect();
      stage.leanTo = [((event.clientX - box.left) / box.width - .5) * -.09, ((event.clientY - box.top) / box.height - .5) * .06];
      rest = 1;
    }
    if (!drag || drag.id !== event.pointerId) return;
    const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
    if (!dragged && Math.hypot(dx, dy) > 6) {
      dragged = true;
      root.setPointerCapture(event.pointerId);
      root.classList.add('dragging');
      hover(null);
    }
    if (!dragged) return;
    const limit = data().free ? Infinity : 1.35;
    stage.orbit.yaw = Math.max(-limit, Math.min(limit, drag.yaw - dx * (drag.touch ? .008 : .0055)));
    if (!drag.touch) stage.orbit.pitch = Math.max(-.6, Math.min(.85, drag.pitch + dy * .004));
    dirty = true;
  });
  const drop = event => {
    if (!drag || drag.id !== event.pointerId) return;
    drag = null;
    root.classList.remove('dragging');
    setTimeout(() => { dragged = false; });   // After the click that ends a drag
  };
  on(root, 'pointerup', drop);
  on(root, 'pointercancel', drop);
  on(root, 'pointerleave', () => { stage.leanTo = [0, 0]; rest = 0; });
  on(root, 'click', event => {
    if (dragged) return;
    if (open && !event.target.closest('.spot') && !panel.contains(event.target)) close(false);
  });

  // ---- Frames ----

  function layout() {
    const [w, h] = stage.size, folded = stage.fold[0];
    for (const spot of buttons) {
      const element = spot.button || spot.tag;
      let at, r = 0, alpha = 1;
      if (spot.tag) {
        const link = stage.links[spot.link], k = Math.round(spot.at * 48) * 3;
        at = {x: link.points[k], y: link.points[k + 1], z: link.points[k + 2]};
        alpha = Math.max(.12, Math.min(1, link.dim * 1.6)) * Math.min(link.from.grown, link.to.grown);
        if (stage.active && alpha < .5) alpha = 0;
      } else if (spot.nodeId) {
        const node = stage.nodes[spot.nodeId], picked = spot.partId === stage.active || spot.partId === stage.hovered;
        at = node.at;
        r = spot.node.r * (REACH[spot.node.shape] || 1) * Math.max(.3, node.size);
        if (spot.node.swarm) r *= .9;
        const near = stage.active && stage.litNodes.has(spot.nodeId);
        const named = folded > .5 ? data().fold[spot.nodeId]?.name || (['browser', 'terraform'].includes(spot.nodeId) ? spot.node.name : '') : spot.node.name;
        const text = folded > .5 ? named : spot.node.short && !near ? spot.node.short : spot.node.name;
        if (spot.name.textContent !== text && text) spot.name.textContent = text;
        const quiet = (spot.node.quiet || spot.node.minor) && !(spot.node.minor && picked) && !(near && !spot.node.quiet) && !(stage.main === spot.nodeId);
        spot.button.classList.toggle('quiet', !!quiet || (folded > .5 && !named));
        alpha = (stage.active ? near ? 1 : .16 : stage.hovered ? stage.hoverSet.near.has(spot.nodeId) || picked ? 1 : .35 : 1) * node.grown * Math.min(1, node.size * 1.5) * (1 - node.lost * .5);
      } else {
        const {label, phoneLabel} = data().cluster;
        at = phone ? {x: phoneLabel[0], y: phoneLabel[1], z: phoneLabel[2]} : {x: label[0], y: stage.floorY, z: label[1]};
        alpha = (stage.active && stage.active !== 'cluster' ? 0 : 1) * (1 - folded) * Math.min(1, stage.nodes.data.grown);
      }
      const place = stage.spot(at, r), width = spot.nodeId ? Math.max(phone ? 40 : 34, place.r * 2.1) : 0;
      if (spot.nodeId) {
        const size = `${Math.round(width)}px`;
        if (spot.size !== size) element.style.width = element.style.height = spot.size = size;
      }
      const inside = place.front && place.x > -60 && place.x < w + 60 && place.y > -40 && place.y < h + 60;
      const x = spot.nodeId ? place.x - width / 2 : place.x, y = spot.nodeId ? place.y - width / 2 : place.y;
      element.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)${spot.nodeId ? '' : ' translate(-50%,-50%)'}`;
      element.style.opacity = inside ? alpha.toFixed(2) : 0;
      if (spot.nodeId && inside) {
        // Keep names inside the frame
        if (spot.measured !== spot.name.textContent + phone) {
          spot.measured = spot.name.textContent + phone;
          spot.half = spot.name.offsetWidth / 2 + 6;
        }
        const shift = Math.round(Math.max(spot.half - place.x, Math.min(0, w - spot.half - place.x)));
        if (spot.shift !== shift) {
          spot.shift = shift;
          element.style.setProperty('--shift', `${shift}px`);
        }
      }
      element.style.zIndex = Math.round(500 - place.depth * 4);
      element.style.pointerEvents = inside && alpha > .1 && spot.button ? 'auto' : 'none';
    }
  }

  function tick(now) {
    frame = 0;
    if (dead || !seen || document.hidden) return;
    const dt = Math.min(.05, (now - last) / 1000 || .016), raw = now - last;
    last = now;
    if (pending) {
      // The old system falls away before the next one assembles
      swap = stage.reduced ? 1 : swap + dt / .32;
      stage.canvas.style.opacity = spots.style.opacity = Math.max(0, 1 - swap);
      if (swap >= 1) {
        build(pending);
        pending = null;
        setInsets();
        stage.goHome(true);
        stage.canvas.style.opacity = spots.style.opacity = '';
      }
      dirty = true;
    }
    if (!stage.reduced || dirty) {
      dirty = false;
      stage.resting = !!drag || rest;
      if (stage.leanTo) for (const [i, key] of ['yaw', 'pitch'].entries()) stage.lean[key] += (stage.leanTo[i] - stage.lean[key]) * Math.min(1, dt * 2.5);
      stage.update(dt);
      stage.draw();
      layout();
      judge(raw);
    }
    if (!stage.reduced || pending) wake();
    else frame = requestAnimationFrame(tick);
  }
  // If frames keep coming late, draw fewer pixels
  function judge(raw) {
    if (stage.reduced || raw > 200) return;
    slow = Math.max(0, slow + (raw > 24 ? 1 : -.6));
    if (slow > 45 && stage.quality > .5) {
      slow = 0;
      stage.quality -= .2;
      stage.resize(root.clientWidth, root.clientHeight, phone);
    }
  }
  function wake() { if (!frame && !dead) frame = requestAnimationFrame(tick); }

  function resize() {
    const w = container.clientWidth;
    if (!w) return;
    const narrow = w < 700;
    root.classList.toggle('phone', narrow);
    const changed = narrow !== phone;
    phone = narrow;
    stage.resize(root.clientWidth, root.clientHeight, phone);
    setInsets();
    if (!id) return;
    if (changed) { open = null; build(id); setInsets(); stage.goHome(true); }
    else if (open && !stage.step) stage.open(open, stage.main);
    else if (!open) stage.goHome();
    dirty = true;
    if (seen && !document.hidden) { last = performance.now(); stage.update(0); stage.draw(); layout(); }
  }

  phone = container.clientWidth > 0 && container.clientWidth < 700;
  root.classList.toggle('phone', phone);
  stage.resize(root.clientWidth || 1, root.clientHeight || 1, phone);
  setInsets();
  build(scenes[scene] ? scene : 'agentic');
  const sizes = new ResizeObserver(resize);
  sizes.observe(root);
  const sight = new IntersectionObserver(([entry]) => {
    seen = entry.isIntersecting;
    if (seen) { last = performance.now(); dirty = true; wake(); }
  });
  sight.observe(root);
  on(document, 'visibilitychange', () => { last = performance.now(); dirty = true; if (!document.hidden) wake(); });
  on(motion, 'change', () => { stage.reduced = motion.matches; dirty = true; wake(); });
  on(stage.canvas, 'webglcontextlost', event => event.preventDefault());
  wake();

  return {
    setScene(next) {
      if (!scenes[next] || dead || next === (pending || id)) return;
      if (open) close(false);
      pending = next === id ? null : next;
      if (!pending) stage.canvas.style.opacity = spots.style.opacity = '';
      swap = 0;
      dirty = true;
      wake();
    },
    destroy() {
      if (dead) return;
      dead = true;
      cancelAnimationFrame(frame);
      events.abort();
      sizes.disconnect();
      sight.disconnect();
      stage.destroy();
      root.remove();
    }
  };
}
