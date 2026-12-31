// The home page as one camera shot. Scrolling moves a camera along a path. Nothing here moves the scroll position,
// except to follow links and keyboard focus to the right place.
//
// The layout stays in CSS. Each section is pinned (position: sticky) while the camera travels to and from it, and
// every element is placed in the world so that it stands exactly where CSS put it when the camera reaches its section.
import {clamp, inverseView, mix, multiply, place, projection, smooth, viewOf} from './lens.js';
import {createSpace} from './space.js';

const root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const byId = id => document.getElementById(id);
const quarter = Math.PI / 2;

// Lengths in screen heights. `lead` is how long a section stays pinned before the camera arrives (see scroll.css).
const LENGTHS = {title: 1.25, card: .62, meet: 1, tilt: .85, reveal: 1};

function film() {
  const sections = {
    hero: document.querySelector('.hero'), projects: byId('projects'), about: byId('about'),
    setups: byId('setups'), last: document.querySelector('.all-projects')
  };
  const cards = [...document.querySelectorAll('#grid .card')];
  const title = sections.hero.querySelector('h1');
  const banner = sections.last.querySelector('.banner-link');
  const outer = byId('outer');
  const tracks = {};
  const space = createSpace(innerWidth < 700 ? {gap: 140, across: 24, deep: 26} : {gap: 160, across: 34, deep: 28});
  const events = new AbortController();
  const on = (target, type, handler, options) => target.addEventListener(type, handler, {signal: events.signal, ...options});

  let states = new WeakMap();
  let marks, plates, poses, W, H, focal, phone, now, frame, last = 0, trail = 0;

  // ---------- Layout ----------

  for (const [name, section] of Object.entries(sections)) {
    tracks[name] = document.createElement('div');
    tracks[name].className = `track track-${name}`;
    section.before(tracks[name]);
    tracks[name].append(section);
  }
  root.style.setProperty('--cards', cards.length);
  for (const [name, value] of Object.entries(LENGTHS)) root.style.setProperty(`--${name}`, value);
  root.classList.add('filming');
  if (space) document.body.prepend(space.canvas);

  // The middle of the "o" in "purpose", which the camera flies through.
  function letter() {
    const text = title.querySelector('span').firstChild;
    const at = text.data.lastIndexOf('o');
    const range = document.createRange();
    range.setStart(text, at);
    range.setEnd(text, at + 1);
    const box = range.getBoundingClientRect();
    const pen = document.createElement('canvas').getContext('2d');
    const style = getComputedStyle(title);
    pen.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    const o = pen.measureText('o');
    const spacing = parseFloat(style.letterSpacing) || 0;
    const line = o.fontBoundingBoxAscent + o.fontBoundingBoxDescent;
    const baseline = box.top + (box.height - line) / 2 + o.fontBoundingBoxAscent;
    return [box.left + (box.width - spacing) / 2, baseline - (o.actualBoundingBoxAscent - o.actualBoundingBoxDescent) / 2];
  }

  function measure() {
    W = root.clientWidth;
    H = sections.hero.offsetHeight;
    phone = W < 700;
    focal = phone ? 820 : 1150;
    const all = [...document.querySelectorAll('.shot')];
    all.forEach(element => { element.style.transform = 'none'; });

    states = new WeakMap();

    const height = name => sections[name].offsetHeight;
    const cardAt = index => (LENGTHS.title + index * LENGTHS.card) * H;
    marks = {cards: cards.map((_, index) => cardAt(index))};
    marks.about = marks.cards.at(-1) + LENGTHS.meet * H;
    marks.aboutEnd = marks.about + Math.max(0, height('about') - H);
    marks.setups = marks.aboutEnd + LENGTHS.tilt * H;
    marks.setupsEnd = marks.setups + Math.max(0, height('setups') - H);
    marks.last = marks.setupsEnd + LENGTHS.reveal * H;
    for (const [name, section] of Object.entries(sections)) {
      const slack = parseFloat(getComputedStyle(section).getPropertyValue('--lead')) || 0;
      const start = {hero: 0, projects: 0, last: 0}[name] ?? marks[name] - slack * H;
      tracks[name].style.top = `${start}px`;
      tracks[name].style.setProperty('--before', `${name === 'last' ? marks.last : slack * H}px`);
      section.style.setProperty('--h', `${section.offsetHeight}px`);
    }
    // Where each pinned section lets go of the screen again.
    const until = {hero: marks.cards[0], projects: marks.about, about: marks.setups, setups: marks.last};
    for (const [name, end] of Object.entries(until)) tracks[name].style.height = `${end + H - parseFloat(tracks[name].style.top)}px`;

    path();
    const plate = (name, element, pose, more = {}) => {
      const outside = sections[name].getBoundingClientRect();
      const box = element.getBoundingClientRect();
      element.classList.add('shot');
      const [cx, cy] = [W / 2 + (pose.px || 0), H / 2 + (pose.py || 0)];
      return {name, element, left: box.left, top: box.top - outside.top, width: box.width, height: box.height, cx, cy,
        from: {about: marks.about - 2.4 * H, setups: marks.aboutEnd, last: marks.setupsEnd}[name] ?? -Infinity,
        to: {hero: marks.cards[0], projects: marks.about, about: marks.setups, setups: marks.last}[name] ?? Infinity,
        inverse: inverseView(viewOf(pose).view), distance: 1, near: .42, far: 5, ...more};
    };
    const [opening] = poses;
    const kids = section => [...section.children].filter(child => child.nodeType === 1);
    plates = [
      plate('hero', title, opening.pose, {near: .03, title: true}),
      ...['.lede', '.actions', '.sticker'].map((selector, index) =>
        plate('hero', sections.hero.querySelector(selector), opening.pose, {distance: [.9, .82, .62][index], near: .2})),
      plate('projects', sections.projects.querySelector('.section-title'), stop(0), {far: 3.4, near: .5}),
      ...cards.map((card, index) => plate('projects', card, stop(index), {far: index ? (phone ? 5 : 6.4) : 8})),
      plate('projects', sections.projects.querySelector('.more'), stop(cards.length - 1), {far: 2.6}),
      ...[sections.about.querySelector('figure'), ...kids(sections.about.querySelector('div'))].map((element, index) =>
        plate('about', element, poses.find(({at}) => at === marks.about).pose, {far: index ? 2.1 : 9, late: index})),
      ...kids(sections.setups).map(element => plate('setups', element, poses.find(({at}) => at === marks.setups).pose, {far: 4, fold: true})),
      plate('last', banner, poses.at(-1).pose, {far: 9, near: 0, banner: true})
    ];
    space?.resize();
    window.__film = {marks};
  }

  // ---------- The camera path ----------

  let stops;
  const stop = index => stops[index];

  function path() {
    const [ox, oy] = letter();
    const x = ox - W / 2;
    const y = oy - sections.hero.getBoundingClientRect().top - H / 2;
    const run = focal * (phone ? 4.2 : 4.6);
    const step = focal * (phone ? 1.25 : 1.3);
    stops = cards.map((_, index) => {
      const side = index % 2 ? 1 : -1;
      return phone
        ? {x: x + side * 60, y: y + side * 130, z: run + index * step, yaw: side * .1, pitch: side * -.16}
        : {x: x - side * 120, y: y + side * 24, z: run + index * step, yaw: side * .3, pitch: 0};
    });
    const end = stops.at(-1);
    const meet = {x, y, z: end.z + focal * 1.9};
    const bio = {...meet, y: meet.y + marks.aboutEnd - marks.about};
    // The wall ends where the floor begins: the camera swings around that edge and looks straight down.
    const edge = {y: bio.y + H / 2, z: bio.z + focal};
    const swing = angle => ({
      x, pitch: angle,
      y: edge.y - H / 2 * Math.cos(angle) - focal * Math.sin(angle),
      z: edge.z - focal * Math.cos(angle) - H / 2 * Math.sin(angle)
    });
    const floor = swing(quarter);
    const along = {...floor, z: floor.z - (marks.setupsEnd - marks.setups)};
    const wide = {...along, y: along.y - focal * .62};
    poses = [
      {at: 0, pose: {x, y, z: -focal, px: x, py: y}},
      ...stops.map((pose, index) => ({at: marks.cards[index], pose, ease: index ? 'dwell' : 'dive'})),
      {at: marks.about, pose: meet, ease: 'arrive'},
      {at: marks.aboutEnd, pose: bio, ease: 'even'},
      {at: marks.setups, pose: floor, swing},
      {at: marks.setupsEnd, pose: along, ease: 'even'},
      {at: marks.last, pose: wide, ease: 'arrive'}
    ];
  }

  const eases = {
    even: t => t,
    // Slow at both ends, so that each project is held for a moment without the page ever feeling stuck.
    dwell: t => t - Math.sin(2 * Math.PI * t) / (2 * Math.PI) * .8,
    dive: t => .3 * t + .7 * t * t * (3 - 2 * t),
    arrive: t => 1 - (1 - t) ** 2 * (1 + 2 * t) * 1
  };

  function poseAt(scroll) {
    const past = scroll - marks.last;
    if (past >= 0) return {...poses.at(-1).pose, z: poses.at(-1).pose.z - past};
    let index = 1;
    while (poses[index].at < scroll) index++;
    const [from, to] = [poses[index - 1], poses[index]];
    const raw = to.at === from.at ? 1 : clamp((scroll - from.at) / (to.at - from.at));
    if (to.swing) return to.swing(quarter * eases.dwell(raw));
    const t = eases[to.ease](raw);
    const pose = {};
    for (const key of ['x', 'y', 'z', 'yaw', 'pitch', 'px', 'py']) pose[key] = mix(from.pose[key] || 0, to.pose[key] || 0, t);
    if (to.ease === 'dive') {
      // Stay lined up with the letter until the camera is through it, then turn to the first project.
      const through = smooth(.42, 1, raw);
      const centred = smooth(0, .6, raw);
      for (const key of ['x', 'y', 'yaw', 'pitch']) pose[key] = mix(from.pose[key] || 0, to.pose[key] || 0, through);
      for (const key of ['px', 'py']) pose[key] = mix(from.pose[key], 0, centred);
    }
    return pose;
  }

  // How far a pinned section has scrolled within its own height.
  const offsetOf = (name, scroll) => {
    if (name === 'about') return clamp(scroll - marks.about, 0, marks.aboutEnd - marks.about);
    if (name === 'setups') return clamp(scroll - marks.setups, 0, marks.setupsEnd - marks.setups);
    if (name === 'last') return Math.max(0, scroll - marks.last);
    return 0;
  };

  // ---------- Drawing ----------

  function set(element, transform, opacity) {
    const old = states.get(element) || {};
    if (old.transform !== transform) element.style.transform = transform;
    if (old.opacity !== opacity) {
      element.style.opacity = opacity;
      const reachable = opacity > .5;
      if (old.reachable !== reachable) element.style.pointerEvents = reachable ? 'auto' : 'none';
      states.set(element, {transform, opacity, reachable});
    } else old.transform = transform;
  }

  function render() {
    const pose = poseAt(now);
    const [cx, cy] = [W / 2 + (pose.px || 0), H / 2 + (pose.py || 0)];
    const {view, look} = viewOf(pose);
    const lens = multiply(projection(focal, cx, cy), view);
    const ending = clamp((now - marks.setupsEnd) / (marks.last - marks.setupsEnd));

    for (const plate of plates) {
      const {element, left, top, width, height, name} = plate;
      const shift = offsetOf(name, now);
      let distance = plate.distance;
      let opacity = 1;
      if (plate.late) {
        // The bio's lines are spread out in depth and close up as the camera arrives.
        const away = 1 - smooth(marks.about - H * .55, marks.about - H * .02, now);
        distance += away * plate.late * .16;
      }
      const world = place(plate.inverse, focal, plate.cx, plate.cy, left, top, distance * focal);
      const m = multiply([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -left, shift - top, 0, 1], multiply(lens, world));
      const [ax, ay, aw] = [m[0], m[5], m[15]];
      const depth = m[3] * width / 2 + m[7] * height / 2 + aw;
      const nearest = Math.min(aw, aw + m[3] * width, aw + m[7] * height, aw + m[3] * width + m[7] * height);
      opacity = smooth(plate.near * .45, plate.near, depth) * smooth(plate.far, plate.far * .62, depth);
      if (name === 'projects') opacity *= smooth(H * .08, H * .24, now);
      if (plate.title) opacity = smooth(.012, .05, depth);
      if (plate.fold) opacity = smooth(.0, .22, nearest) * (1 - smooth(.16, .56, ending));
      if (name === 'about' && now > marks.aboutEnd) opacity = 1 - smooth(marks.aboutEnd + H * .3, marks.aboutEnd + H * .62, now);
      if (plate.late) opacity = Math.min(opacity, smooth(marks.about - H * (.5 - plate.late * .03), marks.about - H * .12, now) || 0);
      if (plate.banner) {
        opacity = ending > .02 ? 1 : 0;
        element.style.setProperty('--fill', smooth(.25, .75, ending).toFixed(3));
        element.style.setProperty('--ink-in', smooth(.42, .8, ending).toFixed(3));
      }
      // At rest an element has no transform at all, so its text is as sharp as on any page.
      const still = Math.abs(ax - 1) < .0004 && Math.abs(ay - 1) < .0004 && Math.abs(aw - 1) < .0004 && Math.abs(m[3]) < 1e-6 && Math.abs(m[7]) < 1e-6 && Math.abs(m[12]) < .4 && Math.abs(m[13]) < .4;
      if (now < plate.from || now > plate.to) opacity = 0;
      const gone = opacity <= .003 || depth <= .01;
      // Elements are flat, so their own depth is left out. Dividing by the last number keeps it at 1, the plainest form.
      const unit = Math.abs(aw) || 1;
      const flat = m.map((value, index) => index === 10 ? 1 : index === 2 || index === 6 || index === 14 || (index > 7 && index < 12) ? 0 : +(value / unit).toFixed(8));
      set(element, still || gone ? 'none' : `matrix3d(${flat})`, gone ? 0 : +opacity.toFixed(3));
    }

    if (space) {
      let hole;
      if (ending > 0) {
        const box = banner.getBoundingClientRect();
        hole = [box.left + 1, box.top + 1, box.right - 1, box.bottom - 1];
      }
      const reading = smooth(marks.about - H * .5, marks.about, now) * (1 - smooth(marks.aboutEnd, marks.setups, now))
        + smooth(marks.setups - H * .4, marks.setups, now) * (1 - smooth(marks.setupsEnd, marks.setupsEnd + H * .3, now));
      const speed = Math.min(1, Math.abs(now - trail) / 90);
      const earlier = poseAt(trail);
      space.draw({
        before: viewOf(earlier).view, centreBefore: [W / 2 + (earlier.px || 0), H / 2 + (earlier.py || 0)], speed,
        view, look, at: [pose.x, pose.y, pose.z], centre: [cx, cy], focal, frame: hole, frameAmount: hole ? 1 : 0,
        alpha: smooth(0, H * .3, now) * (1 - .55 * clamp(reading))
      });
    }
    sections.hero.style.setProperty('--grid', (1 - smooth(0, H * .4, now)).toFixed(3));
  }

  // The camera has a little weight: it trails the scroll position by a few frames.
  function tick(time) {
    const goal = clamp(scrollY, 0, 1e7);
    const elapsed = Math.min(50, time - last || 16);
    last = time;
    trail = mix(trail, now, 1 - Math.exp(-elapsed / 45));
    now += (goal - now) * (1 - Math.exp(-elapsed / 65));
    if (Math.abs(goal - now) < .3) now = goal;
    trail = Math.abs(trail - now) < 1 ? now : clamp(trail, now - H * .12, now + H * .12);
    render();
    frame = now === goal && trail === now ? 0 : requestAnimationFrame(tick);
  }
  const wake = () => {
    if (frame) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  };

  // The infrastructure section changes height with its tabs and its 3D view. What is on screen stays where it is.
  function regrow() {
    const [end, at] = [marks.setupsEnd, scrollY];
    measure();
    if (at > end + 2) scrollTo({top: at + marks.setupsEnd - end, behavior: 'instant'});
    wake();
    render();
  }

  // Keep the same scene in view when the window changes size.
  function relayout() {
    const old = marks && {list: Object.values(marks).flat(), at: scrollY};
    measure();
    if (old && old.at > 2) {
      const list = Object.values(marks).flat();
      let index = old.list.findLastIndex(mark => mark <= old.at);
      const from = index < 0 ? [0, 0] : [old.list[index], list[index]];
      const to = index + 1 < list.length ? [old.list[index + 1], list[index + 1]] : null;
      const target = to && to[0] > from[0] ? from[1] + (old.at - from[0]) / (to[0] - from[0]) * (to[1] - from[1]) : from[1] + old.at - from[0];
      if (Math.abs(target - old.at) > 1) scrollTo({top: target, behavior: 'instant'});
    }
    now = trail = scrollY;
    render();
  }

  // ---------- Finding the way ----------

  const targets = () => ({projects: marks.cards[0], about: marks.about, setups: marks.setups});
  const goTo = (hash, behavior) => {
    const top = targets()[hash.slice(1)];
    if (top === undefined) return false;
    scrollTo({top, behavior});
    return true;
  };
  on(document, 'click', event => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey || !goTo(link.hash, 'smooth')) return;
    event.preventDefault();
    if (location.hash !== link.hash) history.pushState(null, '', link.hash);
  });
  on(window, 'hashchange', () => goTo(location.hash, 'instant'));
  // Tabbing to something the camera has not reached, or has passed, takes the camera there.
  on(document, 'focusin', ({target}) => {
    if (!target.matches(':focus-visible')) return;
    const name = Object.keys(sections).find(key => sections[key].contains(target));
    if (!name) return;
    const card = cards.findIndex(item => item.contains(target));
    const ranges = {
      hero: [0, H * .1],
      projects: [marks.cards.at(-1), marks.cards.at(-1) + H * .2],
      about: [marks.about, marks.aboutEnd], setups: [marks.setups, marks.setupsEnd], last: [marks.last, Infinity]
    };
    const [from, to] = card < 0 ? ranges[name] : [marks.cards[card] - H * .12, marks.cards[card] + H * .12];
    if (scrollY >= from - 2 && scrollY <= to + 2) return;
    const box = target.getBoundingClientRect();
    const inside = name === 'about' || name === 'setups' ? clamp(box.top - sections[name].getBoundingClientRect().top - H * .6, 0, to - from) : 0;
    scrollTo({top: card < 0 ? from + inside : marks.cards[card], behavior: 'instant'});
  });

  let wide = innerWidth, tall = innerHeight;
  const sizes = new ResizeObserver(() => {
    if (sections.about.offsetHeight !== parseFloat(sections.about.style.getPropertyValue('--h')) ||
      sections.setups.offsetHeight !== parseFloat(sections.setups.style.getPropertyValue('--h'))) regrow();
  });
  on(window, 'resize', () => {
    space?.resize();
    // A phone's address bar sliding away changes the height only, and must not move anything.
    if (innerWidth === wide && matchMedia('(pointer: coarse)').matches) return wake();
    if (innerWidth === wide && innerHeight === tall) return;
    [wide, tall] = [innerWidth, innerHeight];
    relayout();
  });
  on(window, 'scroll', wake, {passive: true});

  measure();
  now = trail = scrollY;
  render();
  sizes.observe(sections.about);
  sizes.observe(sections.setups);
  document.fonts?.ready.then(() => !events.signal.aborted && relayout());
  if (location.hash && performance.getEntriesByType('navigation')[0]?.type === 'navigate') goTo(location.hash, 'instant');

  // What the camera is looking at, for when it stops.
  const subject = () => {
    const spots = [[0, title], ...marks.cards.map((at, index) => [at, cards[index]]), [marks.about, sections.about],
      [marks.setups, sections.setups], [marks.last, banner]];
    return spots.reduce((best, spot) => Math.abs(spot[0] - scrollY) < Math.abs(best[0] - scrollY) ? spot : best)[1];
  };

  return () => {
    const looking = subject();
    events.abort();
    sizes.disconnect();
    cancelAnimationFrame(frame);
    space?.canvas.remove();
    root.classList.remove('filming');
    for (const {element} of plates) {
      element.classList.remove('shot');
      element.removeAttribute('style');
    }
    for (const [name, section] of Object.entries(sections)) {
      section.removeAttribute('style');
      tracks[name].replaceWith(section);
    }
    return looking;
  };
}

// ---------- Starting and stopping ----------

let stopFilm;
const able = CSS.supports('overflow', 'clip') && CSS.supports('height', '100svh');

// Without the camera the same page is an ordinary one, so any problem falls back to that.
function start() {
  if (stopFilm || calm.matches || !able) return;
  try {
    stopFilm = film();
  } catch (error) {
    console.error(error);
    root.classList.remove('filming');
    document.querySelectorAll('.shot').forEach(element => element.removeAttribute('style'));
  }
}

// Stops the camera and keeps the element in the middle of the screen where it is.
function halt(action) {
  if (!stopFilm) return;
  const shown = stopFilm();
  stopFilm = null;
  if (action !== 'print' && scrollY > 10) shown.scrollIntoView({block: 'center', behavior: 'instant'});
}

start();
calm.addEventListener('change', () => calm.matches ? halt() : start());

// Find in page needs to see everything at its real place, so the page is a plain one while the search is open.
addEventListener('keydown', event => {
  if ((event.metaKey || event.ctrlKey) && !event.altKey && event.key.toLowerCase() === 'f') halt();
});
addEventListener('beforeprint', () => halt('print'));
addEventListener('afterprint', start);

// The picture of the project being opened travels to its page (see the end of scroll.css).
addEventListener('pageswap', event => {
  const url = event.activation?.entry?.url;
  if (!event.viewTransition || !url) return;
  const picture = [...document.querySelectorAll('#grid .card a')].find(link => link.href === url)?.querySelector('img');
  if (!picture) return;
  picture.style.viewTransitionName = 'shot';
  event.viewTransition.finished.finally(() => { picture.style.viewTransitionName = ''; });
});
