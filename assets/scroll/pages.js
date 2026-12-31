// The project pages in the same space as the home page, more quietly: the page scrolls as usual, the dots pass behind
// it at their own depth, and each block comes forward out of the distance and falls back as it leaves.
import {clamp, mix, smooth, viewOf} from './lens.js';
import {createSpace} from './space.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const root = document.documentElement;

function drift() {
  const space = createSpace(innerWidth < 700 ? {gap: 140, across: 24, deep: 26} : {gap: 160, across: 34, deep: 28});
  const listing = document.querySelector('[data-page=projects]');
  const blocks = [...document.querySelectorAll(listing ? '.detail, .banner-link' : '.project-overview, .project-description p, .detail > .actions')];
  const events = new AbortController();
  let spots = [], frame = 0, now = scrollY, trail = now, last = 0;

  if (space) document.body.prepend(space.canvas);
  root.classList.add('drifting');

  const measure = () => {
    blocks.forEach(block => { block.style.transform = ''; });
    spots = blocks.map(block => {
      const {top, height} = block.getBoundingClientRect();
      return {block, top: top + scrollY, height, old: ''};
    });
    space?.resize();
  };

  const render = () => {
    const H = innerHeight;
    const end = root.scrollHeight - H;
    for (const spot of spots) {
      const {block, top, height} = spot;
      const above = top - now;
      // Whatever the first screen shows, or the page's end cannot bring further up, is at rest from the start.
      const begin = Math.max(H * 1.02, 0);
      const rest = Math.max(H * .62, top - end);
      const coming = top < H * .9 || rest >= begin ? 0 : smooth(rest, begin, above);
      const leaving = smooth(H * .3, -H * .05, above + height);
      const scale = 1 - coming * .26 - leaving * .1;
      const next = coming < .001 && leaving < .001 ? '' :
        `perspective(1100px) translate3d(0, ${(coming * 60 + leaving * 40).toFixed(1)}px, 0) rotateX(${(leaving * 10 - coming * 16).toFixed(2)}deg) scale(${scale.toFixed(4)})`;
      if (next === spot.old) continue;
      spot.old = next;
      block.style.transform = next;
      block.style.opacity = next ? (1 - coming * .85 - leaving * .7).toFixed(3) : '';
    }
    if (!space) return;
    const pose = {x: 0, y: now, z: now * .8};
    const before = {x: 0, y: trail, z: trail * .8};
    const {view, look} = viewOf(pose);
    const centre = [innerWidth / 2, H / 2];
    space.draw({view, look, at: [0, pose.y, pose.z], centre, focal: 1150, alpha: innerWidth < 700 ? .32 : .42,
      before: viewOf(before).view, centreBefore: centre, speed: clamp(Math.abs(now - trail) / 120) * .7});
  };

  const tick = time => {
    const elapsed = Math.min(50, time - last || 16);
    last = time;
    trail = mix(trail, now, 1 - Math.exp(-elapsed / 45));
    now = scrollY;
    trail = Math.abs(trail - now) < 1 ? now : clamp(trail, now - 120, now + 120);
    render();
    frame = trail === now ? 0 : requestAnimationFrame(tick);
  };
  const wake = () => {
    if (frame) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  };
  const on = (target, type, handler, options) => target.addEventListener(type, handler, {signal: events.signal, ...options});
  const relayout = () => { measure(); wake(); };
  on(window, 'scroll', wake, {passive: true});
  on(window, 'resize', () => (space?.resize(), relayout()));
  const sizes = new ResizeObserver(relayout);
  sizes.observe(document.getElementById('grid'));
  measure();
  render();

  return () => {
    events.abort();
    sizes.disconnect();
    cancelAnimationFrame(frame);
    space?.canvas.remove();
    root.classList.remove('drifting');
    blocks.forEach(block => block.removeAttribute('style'));
  };
}

let stop;
const start = () => { stop ||= calm.matches ? undefined : drift(); };
const halt = () => { stop?.(); stop = undefined; };
start();
calm.addEventListener('change', () => calm.matches ? halt() : start());
addEventListener('beforeprint', halt);
addEventListener('afterprint', start);
