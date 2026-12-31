// One bundle of strands that travels the page with the scroll and takes the shape of what is there.
// The page is complete without this file: the `signal` class, which hides what the strands reveal, is added
// only once they can be drawn.
import {createRenderer} from './gl.js';
import {board, clamp, frame, ribbon, rope, staff, waves} from './forms.js';

const root = document.documentElement;
const main = document.getElementById('canvas');
const $ = selector => main.querySelector(selector);
const $$ = selector => [...main.querySelectorAll(selector)];
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const MARGIN = .22;   // the canvas is taller than the window by this much on each side, so a fast scroll can't outrun it

// Where an element is laid out on the page, whatever transform it has right now.
function box(element) {
  let x = 0, y = 0;
  for (let node = element; node; node = node.offsetParent) {
    x += node.offsetLeft + (node === element ? 0 : node.clientLeft);
    y += node.offsetTop + (node === element ? 0 : node.clientTop);
  }
  return {x, y, w: element.offsetWidth, h: element.offsetHeight};
}

function start(still) {
  const small = matchMedia('(max-width: 700px)').matches;
  const strands = small ? 48 : 72;
  const points = small ? 144 : 200;
  const canvas = document.createElement('canvas');
  canvas.className = 'signal-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  const renderer = createRenderer(canvas, strands, points);
  if (!renderer) return;
  if (!still) main.prepend(canvas);

  const home = Boolean($('.hero'));
  const journeys = Array.from({length: strands}, (_, i) => ({at: undefined, rate: 4.2 + (i * 7 % 11) * .42, stops: []}));
  const state = new Float32Array(strands * 8);
  let reveals = [];
  let page = {};
  let stills = [];
  let quality = Math.min(devicePixelRatio || 1, 2);

  function measure() {
    const width = main.clientWidth;
    const view = root.clientHeight;
    const end = Math.max(1, root.scrollHeight - view);
    page = {width, view, end, height: canvas.clientHeight || view};
    page.lead = (page.height - view) / 2;
    renderer.resize(width, page.height, quality);

    const rows = [];
    const plans = Array.from({length: strands}, () => []);
    // Sends strands to a form. They leave when page position `y` is `from` window heights down, and are there at `to`.
    const visit = (form, members, y, from, to, {style = 0, lit = 1.35} = {}) => members.forEach((strand, index) => {
      const plan = plans[strand];
      const before = plan[plan.length - 1];
      let begin = y - view * from, finish = y - view * to;
      if (finish > end - 4) [begin, finish] = [Math.min(begin, end - view * .3), end - 4];
      if (before) {
        begin = Math.max(begin, 24);
        if (begin < before.finish) before.finish = Math.max(before.begin + 1, Math.min(before.finish, begin));
        begin = Math.max(begin, before.finish);
        finish = Math.max(finish, begin + 120);
      }
      plan.push({row: rows.length, begin, finish, style, lit});
      rows.push(form(index, members.length, points));
    });
    const all = [...plans.keys()];
    const members = (part, parts) => all.filter(i => i % parts === part);

    reveals = [];
    stills = [];
    const reveal = (element, from = 1, to = .82, y = element && box(element).y) => {
      if (!element) return;
      let begin = y - view * from, finish = y - view * to;
      if (finish > end - 4) [begin, finish] = [Math.min(begin, end - view * .24), end - 4];
      if (y < view * .92) [begin, finish] = [-2, -1];   // already in the first view
      element.classList.add('signal-reveal');
      const old = element.signal;
      reveals.push(element.signal = {element, begin, finish, at: old?.at, shown: old?.shown});
    };
    // Frames boxes one after the other: together when they share a row, and in turns when they are stacked.
    const frameAll = (boxes, options, from, to) => {
      const stacked = boxes.length < 2 || boxes[1].y > boxes[0].y + boxes[0].h / 2;
      const teams = stacked ? Math.min(2, boxes.length) : boxes.length;
      boxes.forEach((target, k) => visit(frame(target, options), members(k % teams, teams), target.y, from, to));
    };

    if (home) {
      const hero = box($('.hero'));
      const sticker = box($('.sticker'));
      const [sx, sy] = [sticker.x + sticker.w / 2, sticker.y + sticker.h / 2];
      const at = (x, y) => [width * x, hero.y + hero.h * y];
      const knots = small
        ? [at(-.12, .66), at(.12, .74), at(.3, .8), [sx - sticker.w * .3, sy + sticker.h * .1], [sx + sticker.w * .3, sy - sticker.h * .2], at(1.06, .5), at(1.2, .7)]
        : [at(-.05, .94), at(.14, .86), at(.34, .97), at(.55, .8), [sx - sticker.w * .1, sy + sticker.h * .12], [sx + sticker.w * .7, sy - sticker.h * .42], at(1.06, .5)];
      visit(ribbon(knots, {spread: small ? 120 : 230, noise: small ? 34 : 62}), all, 0, 0, 0);

      stills.push([0, 0, hero.y + hero.h + 90]);

      const cards = $$('.card');
      frameAll(cards.map(box), {radius: 12, step: small ? .8 : 1}, 1.02, .56);
      cards.forEach(card => reveal(card, .9, .5));

      const more = box($('#projects .more'));
      const photo = box($('.about-photo img'));
      const actions = box($('#about .actions'));
      visit(rope({x: width / 2, top: more.y + more.h + 16, bottom: photo.y - 6, width: small ? 13 : 20}), all, more.y, .82, .42);
      visit(waves({x: photo.x, y: photo.y, size: photo.w, gap: small ? 7 : 9, quietBelow: photo.y + photo.h}), all, photo.y, .72, .3, {style: 1});
      stills.push([plans[0].length - 1, more.y + more.h, photo.y + photo.h * 2.2]);
      reveal($('.about-photo'), .72, .34, photo.y);

      const panel = box($('#setup-panel'));
      const setups = box($('#setups'));
      const banner = box($('.banner-link'));
      const room = Math.min(150, (width - panel.w) / 2 - 8);
      visit(board({x: width / 2, top: actions.y + actions.h + 20, upper: box($('#setups > h2')).y - 22, lower: panel.y + panel.h + 34,
        bottom: banner.y - 40, outer: panel.w / 2 + room + (small ? 4 : 0), room, light: small ? .8 : 1}),
      all, setups.y, .84, .36, {lit: .3});
      stills.push([plans[0].length - 1, actions.y + actions.h, banner.y - 30]);

      const links = $$('.social-links a').map(box);
      const footers = members(0, 3);
      visit(staff(banner, {width, reach: small ? 190 : 330}), all.filter(i => i % 3), banner.y, 1, .62, {lit: .55});
      links.forEach((link, k) => visit(frame(link, {radius: 9, step: 1.2, light: .8}), footers.filter((_, j) => j % links.length === k), link.y, 1.12, .93));

      stills.push([plans[0].length - 1, banner.y - 130, links[0].y + links[0].h + 26]);

      $$('#projects h2, #projects .more, #about h2, #about p, #about .actions, #setups > h2, .setup-controls, .all-projects .banner-link').forEach(element => reveal(element));
      reveal($('#setup-panel'), .95, .55);
    } else {
      const title = box($('.catalog h1'));
      const shots = $$('.project-video, .project-overview > img').map(box);
      const y = title.y + title.h / 2;
      const side = small ? .8 : .62;
      visit(ribbon([[width * (side - .35), -60], [width * side, y - 50], [width * (side + .2), y + 20], [width * 1.06, y - 30], [width * 1.2, y]],
        {spread: small ? 60 : 110, noise: 26, light: small ? .45 : .8}), all, 0, 0, 0);
      stills.push([0, 0, y + 200]);
      frameAll(shots, {radius: 12, step: 1.1, light: .8}, .9, .5);
      const banner = $('.banner-link');
      if (banner) {
        visit(staff(box(banner), {width, reach: small ? 150 : 240, light: .8}), all, box(banner).y, 1, .7);
        reveal(banner);
      }
      $$('.detail').slice(1).forEach(detail => {
        reveal(detail.querySelector('h2'));
        reveal(detail.querySelector('.project-overview'), .95, .6);
        reveal(detail.querySelector('.project-description'));
      });
    }

    const data = new Float32Array(rows.length * points * 4);
    rows.forEach((row, r) => row.forEach((point, j) => data.set(point, (r * points + j) * 4)));
    renderer.load(data);
    journeys.forEach((journey, i) => { journey.stops = plans[i]; });
  }

  // Everything follows from the scroll position. The easing only makes strands catch up at their own pace.
  function move(scroll, dt) {
    journeys.forEach((journey, i) => {
      const {stops} = journey;
      let goal = 0;
      for (let k = 1; k < stops.length; k++) goal += clamp((scroll - stops[k].begin) / (stops[k].finish - stops[k].begin));
      journey.at = journey.at === undefined ? goal : goal + (journey.at - goal) * Math.exp(-journey.rate * dt);
      if (Math.abs(journey.at - goal) < .0005) journey.at = goal;
      const from = Math.min(Math.floor(journey.at), stops.length - 1);
      const to = Math.min(from + 1, stops.length - 1);
      const part = journey.at - from;
      state.set([stops[from].row, stops[to].row, part, stops[from].style + (stops[to].style - stops[from].style) * part], i * 4);
      state[(strands + i) * 4] = stops[to].lit;
    });
    for (const item of reveals) {
      const goal = clamp((scroll - item.begin) / (item.finish - item.begin));
      item.at = item.at === undefined ? goal : goal + (item.at - goal) * Math.exp(-9 * dt);
      if (Math.abs(item.at - goal) < .002) item.at = goal;
      if (item.shown === item.at) continue;
      item.shown = item.at;
      item.element.style.setProperty('--p', item.at.toFixed(3));
      item.element.classList.toggle('signal-done', item.at === 1);
    }
  }

  root.classList.add(still ? 'signal-calm' : 'signal');
  if (still) return drawStills();

  // For visitors who ask for less motion: the same forms, drawn once in place behind the page.
  function drawStills() {
    let pictures = [];
    let width, height;
    const draw = () => {
      if (main.clientWidth === width && main.offsetHeight === height) return;
      [width, height] = [main.clientWidth, main.offsetHeight];
      for (const picture of pictures) main.removeChild(picture);
      measure();
      pictures = stills.map(([stop, top, bottom]) => {
        journeys.forEach(({stops}, i) => {
          const {row, style} = stops[Math.min(stop, stops.length - 1)];
          state.set([row, row, 0, style], i * 4);
        });
        renderer.resize(width, bottom - top, quality);
        renderer.draw({state, top, time: 12});
        const picture = document.createElement('canvas');
        picture.className = 'signal-still';
        picture.setAttribute('aria-hidden', 'true');
        [picture.width, picture.height] = [canvas.width, canvas.height];
        picture.style.top = `${top}px`;
        picture.style.height = `${bottom - top}px`;
        picture.getContext('2d').drawImage(canvas, 0, 0);
        return picture;
      });
      main.prepend(...pictures);
    };
    draw();
    new ResizeObserver(draw).observe(main);
  }

  let last = 0, lastScroll = scrollY, energy = 0, fade = 0, stale = false, moved = 0, slow = 0, skip = false, out = -1;
  const hero = $('.hero');
  function tick(now) {
    requestAnimationFrame(tick);
    const scroll = scrollY;
    if (scroll !== lastScroll || stale) moved = now;
    // The strands keep breathing while the page is still, at half the frames.
    skip = now - moved > 1500 && !skip;
    if (skip) return;
    const gap = last ? now - last : 16;
    const dt = Math.min(gap / 1000, .05);
    last = now;
    if (stale) { stale = false; measure(); }
    energy += (clamp(Math.abs(scroll - lastScroll) / dt / 3500) - energy) * (1 - Math.exp(-6 * dt));
    lastScroll = scroll;
    fade = Math.min(1, fade + dt * 1.6);
    move(scroll, dt);
    if (hero) {
      const gone = clamp(scroll / (hero.offsetHeight * .9)).toFixed(3);
      if (gone !== out) hero.style.setProperty('--out', out = gone);
    }
    const top = Math.round((scroll - page.lead) * quality) / quality;
    canvas.style.transform = `translate3d(0,${top}px,0)`;
    renderer.draw({state, top, time: now / 1000, energy, fade});
    // A computer that can't keep up gets fewer pixels.
    slow = now - moved < 200 && gap > 24 && gap < 200 ? slow + 1 : Math.max(0, slow - .25);
    if (slow > 40 && quality > 1) {
      quality = Math.max(1, quality * .75);
      slow = 0;
      stale = true;
    }
  }

  try {
    if (!still) {
      measure();
      move(scrollY, 0);
    }
  } catch (error) {
    canvas.remove();
    throw error;
  }
  requestAnimationFrame(tick);
  // A phone's address bar changes the window but not these sizes, so it never moves the strands.
  const size = () => [main.clientWidth, main.offsetHeight, root.clientHeight].join();
  let known = size();
  const check = () => {
    if (known !== (known = size())) stale = true;
  };
  new ResizeObserver(check).observe(main);
  addEventListener('resize', check);
  const stop = () => {
    root.classList.remove('signal');
    canvas.remove();
  };
  canvas.addEventListener('webglcontextlost', stop);
}

calm.addEventListener('change', () => location.reload());
if (main) start(calm.matches);
