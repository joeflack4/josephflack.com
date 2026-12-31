// The motion itself is in editorial.css. This file covers what CSS can't: switching it when the visitor's
// settings change, keyboard focus inside the pinned scenes, and browsers without scroll timelines.
(() => {
  const root = document.documentElement;
  const allowed = matchMedia('(prefers-reduced-motion: no-preference) and (min-height: 500px)');
  const native = CSS.supports('animation-timeline: --a') && CSS.supports('animation-range: contain 1px contain 2px');

  // A card's link is always on screen in the pinned deck, so the browser won't scroll to it by itself.
  document.querySelector('[data-layout=editorial] .grid')?.addEventListener('focusin', ({target}) => {
    const card = target.closest('.card');
    if (!card || !root.classList.contains('motion') || !target.matches(':focus-visible')) return;
    const grid = card.parentElement;
    const rows = getComputedStyle(grid).gridTemplateRows.split(' ').map(parseFloat);
    const index = [...grid.children].indexOf(card);
    const start = rows.slice(0, index).reduce((sum, row) => sum + row, 0);
    scrollTo({top: grid.getBoundingClientRect().top + scrollY + start - parseFloat(getComputedStyle(card).top) + 2});
  });

  if (native) {
    allowed.addEventListener('change', () => root.classList.toggle('motion', allowed.matches));
    return;
  }

  // Fallback: play the same CSS animations, paused, and set how far along each one is.
  let tracks = [];
  let queued = false;

  const property = (element, name) => getComputedStyle(element).getPropertyValue(name).trim();

  // "30%", "12px" or "calc(10% + 12px)" as [fraction, pixels]
  const length = text => {
    const sum = unit => [...text.matchAll(new RegExp(`(-\\s*)?([\\d.e-]+)${unit}`, 'g'))]
      .reduce((total, [, minus, number]) => total + (minus ? -number : +number), 0);
    return [sum('%') / 100, sum('px')];
  };

  const measure = () => {
    root.classList.remove('motion-ready');
    tracks = [];
    if (!root.classList.contains('motion')) return;
    const animated = document.getAnimations().filter(animation => animation.animationName && property(animation.effect.target, '--a') === animation.animationName);
    const boxes = new Map();
    for (const animation of animated) {
      const {target, pseudoElement} = animation.effect;
      if (pseudoElement) continue;
      const timeline = property(target, '--tl');
      let subject = target;
      while (subject && property(subject, '--owns') !== timeline) subject = subject.parentElement;
      if (!subject) continue;
      animation.pause();
      animation.effect.updateTiming({duration: 1000});
      if (!boxes.has(subject)) boxes.set(subject, {top: 0, height: 0});
      tracks.push({animation, subject, box: boxes.get(subject), phase: property(target, '--phase'), from: length(property(target, '--r0')), to: length(property(target, '--r1'))});
    }
    // Sizes ignore transforms. Sticky subjects are measured from where they'd be without sticking.
    boxes.forEach((box, subject) => {
      const {position} = subject.style;
      subject.style.position = 'relative';
      let top = 0;
      for (let node = subject; node; node = node.offsetParent) top += node.offsetTop;
      subject.style.position = position;
      box.top = top;
      box.height = subject.offsetHeight;
    });
    draw();
  };

  const draw = () => {
    queued = false;
    const view = innerHeight;
    const y = scrollY;
    for (const {animation, box, phase, from, to} of tracks) {
      const [start, end] = phase === 'contain' ? [box.top, box.top + box.height - view] : [box.top - view, box.top + box.height];
      const at = ([fraction, pixels]) => start + fraction * (end - start) + pixels;
      const progress = (y - at(from)) / (at(to) - at(from));
      const time = Math.min(1, Math.max(0, progress)) * 999.9;
      if (animation.currentTime !== time) animation.currentTime = time;
    }
  };

  const queue = () => {
    if (!queued) queued = !!requestAnimationFrame(draw);
  };

  addEventListener('scroll', queue, {passive: true});
  new ResizeObserver(measure).observe(document.body);
  allowed.addEventListener('change', () => {
    root.classList.toggle('motion', allowed.matches);
    measure();
  });
})();
