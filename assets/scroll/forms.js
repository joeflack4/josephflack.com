// The forms the strands take. Each returns the points of one strand as [x, y, wobble, brightness], in page pixels.

const TAU = Math.PI * 2;
const mix = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const each = (count, make) => Array.from({length: count}, (_, j) => make(j / (count - 1), j));

// Spreads points along a line of corners, rounding each corner and putting more points where it turns.
function trace(corners, radius, count) {
  const dense = [corners[0]];
  for (let k = 1; k < corners.length - 1; k++) {
    const [p, c, n] = [corners[k - 1], corners[k], corners[k + 1]];
    const before = Math.hypot(p[0] - c[0], p[1] - c[1]) || 1;
    const after = Math.hypot(n[0] - c[0], n[1] - c[1]) || 1;
    const r = Math.min(radius, before / 2, after / 2);
    const a = [mix(c[0], p[0], r / before), mix(c[1], p[1], r / before)];
    const b = [mix(c[0], n[0], r / after), mix(c[1], n[1], r / after)];
    for (let q = 0; q <= 8; q++) {
      const t = q / 8;
      dense.push([mix(mix(a[0], c[0], t), mix(c[0], b[0], t), t), mix(mix(a[1], c[1], t), mix(c[1], b[1], t), t)]);
    }
  }
  dense.push(corners[corners.length - 1]);
  const cost = [0];
  for (let k = 1; k < dense.length; k++) {
    const [a, b, c] = [dense[k - 1], dense[k], dense[k + 1] || dense[k]];
    const turn = Math.abs(Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]));
    cost.push(cost[k - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]) + (c === b ? 0 : Math.min(turn, TAU - turn) * 45));
  }
  let k = 1;
  return each(count, t => {
    const want = t * cost[cost.length - 1];
    while (k < cost.length - 1 && cost[k] < want) k++;
    const u = clamp((want - cost[k - 1]) / (cost[k] - cost[k - 1] || 1));
    return [mix(dense[k - 1][0], dense[k][0], u), mix(dense[k - 1][1], dense[k][1], u)];
  });
}

// A smooth curve through a few points, with its direction.
function spline(knots) {
  const at = i => knots[clamp(i, 0, knots.length - 1)];
  const curve = t => {
    const f = clamp(t) * (knots.length - 1);
    const i = Math.min(Math.floor(f), knots.length - 2);
    const u = f - i;
    return [0, 1].map(axis => {
      const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)].map(knot => knot[axis]);
      return .5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3);
    });
  };
  return t => {
    const [x, y] = curve(t);
    const [a, b] = [curve(t - .01), curve(t + .01)];
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return {x, y, nx: -(b[1] - a[1]) / length, ny: (b[0] - a[0]) / length};
  };
}

// Noise on the left that becomes a woven ribbon on the right.
export function ribbon(knots, {spread, noise, light = 1}) {
  const path = spline(knots);
  return (i, n, count) => {
    const lane = i / (n - 1) - .5;
    return each(count, t => {
      const {x, y, nx, ny} = path(t);
      const order = smooth(.12, .68, t);
      const fold = Math.cos(t * 7.4 - 1.1 + lane * .9 * order);
      const across = lane * spread * mix(1.5, fold, order);
      return [x + nx * across, y + ny * across, noise * (1 - order) ** 1.4 + 1.5,
        light * mix(.16, .3 + .4 * (1 - Math.abs(fold)), order) * smooth(0, .05, t)];
    });
  };
}

// Several strands run around a box, a little further out each time.
export function frame({x, y, w, h}, {radius = 12, step = 1.5, light = 1} = {}) {
  return (i, n, count) => {
    const out = 1 + i * Math.min(step, 17 / n);
    const r = radius + out;
    const [l, t, right, b] = [x - out, y - out, x + w + out, y + h + out];
    const middle = x + w * (.5 + (i / n - .5) * .5);
    const corners = [[middle, t], [right, t], [right, b], [l, b], [l, t], [middle, t]];
    const bright = light * mix(.95, .12, (i / n) ** .6) * Math.min(1, 12 / n) ** .7;
    return trace(i % 2 ? corners : corners.reverse(), r, count).map(([px, py]) => [px, py, 0, bright]);
  };
}

// A twisted cable that opens out at both ends.
export function rope({x, top, bottom, width, flare = 3, turns = 1.4, light = 1}) {
  return (i, n, count) => {
    const start = i / n * TAU;
    return each(count, t => {
      const angle = start + t * turns * TAU;
      const open = 1 + flare * (Math.abs(t * 2 - 1) ** 5);
      return [x + Math.sin(angle) * width * open, mix(top, bottom, t), 0,
        light * (.22 + .4 * (.5 + .5 * Math.cos(angle))) * smooth(0, .12, t) * smooth(0, .12, 1 - t)];
    });
  };
}

// Joe's outline in the bio cartoon: the distance from the centre in 72 directions, as a percentage of the image.
const OUTLINE = [44, 43, 41, 42, 42, 41, 40, 46, 54, 60, 60, 57, 54, 53, 51, 49, 48, 48, 47, 47, 48, 49, 50, 53, 54, 55, 54, 47, 42, 38, 36, 36, 36, 34, 32, 30, 29, 30, 31, 31, 31, 31, 34, 35, 34, 34, 36, 37, 36, 37, 39, 39, 39, 41, 43, 43, 43, 44, 43, 44, 44, 43, 44, 44, 43, 43, 44, 44, 44, 44, 44, 44];

// Waves that leave the portrait's outline and turn into circles as they travel.
export function waves({x, y, size, gap, quietBelow, light = 1}) {
  const cx = x + size / 2, cy = y + size / 2;
  return (i, n, count) => {
    const away = 7 + gap * (i * .72 + i * i * .009);
    const round = smooth(20, size * .95, away);
    const blur = 1 + Math.round(round * 9);
    return each(count, t => {
      const f = (t + .25) % 1 * 72;
      let sum = 0;
      for (let k = -blur; k <= blur; k++) {
        const g = f + k * .8 + 144;
        const a = Math.floor(g);
        sum += mix(OUTLINE[a % 72], OUTLINE[(a + 1) % 72], g - a);
      }
      const r = mix(sum / (blur * 2 + 1), 47, round) / 100 * size + away;
      const angle = f / 72 * TAU;
      const py = cy + Math.sin(angle) * r;
      const quiet = mix(1, .16, smooth(quietBelow - 30, quietBelow + 60, py));
      return [cx + Math.cos(angle) * r, py, 0, light * quiet * mix(.85, .1, (i / n) ** .55)];
    });
  };
}

// A bus of wires that splits around a panel and joins again below it. Where the margin has room, the inner wires
// end in short stubs beside the panel instead.
export function board({x, top, upper, lower, bottom, outer, room, light = 1}) {
  return (i, n, count) => {
    const s = i % 2 ? 1 : -1;
    const lane = i >> 1;
    const half = Math.ceil(n / 2);
    const wide = room > 90;
    const lanes = wide ? 14 : Math.max(4, Math.floor(room / 4));
    const pitch = wide ? room * .62 / lanes : room / lanes;
    const stub = lane >= lanes && wide;
    const share = lane % lanes;
    const depth = stub ? lanes * pitch + (lane - lanes) * room * .3 / (half - lanes) : (share + (lane >= lanes ? .5 : 0)) * pitch;
    const total = room * .92;
    const wall = x + s * (outer - depth);
    const y = upper - total + depth;
    const start = x + s * (3 + (total - depth) * (wide ? .8 : 1.6));
    const fade = py => smooth(top, top + 70, py);
    if (!stub) {
      const base = lower + total - depth;
      const bright = lane >= lanes ? .1 : mix(.62, .34, lane / lanes);
      return trace([[start, top], [start, y], [wall, y], [wall, base], [start, base], [start, bottom]], 16, count)
        .map(([px, py]) => [px, py, 0, light * bright * fade(py)]);
    }
    const k = lane - lanes;
    const down = mix(upper + 120, lower - 40, (k + .5) / (half - lanes)) + s * 11;
    return trace([[start, top], [start, y], [wall, y], [wall, down], [x + s * (outer - room - 6), down]], 10, count)
      .map(([px, py], j) => [px, py, 0, light * (j > count - 5 ? .95 : .3) * fade(py)]);
  };
}

// Even lines that cross the whole window and narrow to pass behind a box. Every line moves in the same wave.
export function staff({x, y, w, h}, {width, reach, light = 1}) {
  return (i, n, count) => {
    const lane = (i + .5) / n - .5;
    return each(count, u => {
      const t = i % 2 ? u : 1 - u;
      const px = mix(-20, width + 20, t);
      const gap = Math.max(0, Math.max(x - px, px - x - w));
      const open = smooth(0, Math.max(40, x) * 1.05, gap);
      return [px, y + h / 2 + lane * mix(h * .9, reach, open), -5 * open, light * mix(.75, .3, open)];
    });
  };
}
