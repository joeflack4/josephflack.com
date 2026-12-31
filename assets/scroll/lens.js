// The camera's maths. Column-major 4x4 matrices, x to the right, y down, z ahead.

export const clamp = (value, low = 0, high = 1) => Math.min(high, Math.max(low, value));
export const mix = (from, to, amount) => from + (to - from) * amount;
export const smooth = (from, to, value) => {
  const t = clamp((value - from) / (to - from));
  return t * t * (3 - 2 * t);
};

export function multiply(a, b) {
  const out = new Array(16);
  for (let column = 0; column < 4; column++) for (let row = 0; row < 4; row++) {
    out[column * 4 + row] = a[row] * b[column * 4] + a[row + 4] * b[column * 4 + 1] + a[row + 8] * b[column * 4 + 2] + a[row + 12] * b[column * 4 + 3];
  }
  return out;
}

// A pose is where the camera stands (x, y, z), where it looks (yaw, pitch) and which point of the screen it looks through (px, py from the centre).
export function viewOf({x, y, z, yaw = 0, pitch = 0}) {
  const [cy, sy, cp, sp] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)];
  // Rows are the camera's right, down and forward directions.
  const right = [cy, 0, -sy];
  const down = [-sy * sp, cp, -cy * sp];
  const look = [sy * cp, sp, cy * cp];
  const dot = v => -(v[0] * x + v[1] * y + v[2] * z);
  return {
    look,
    view: [right[0], down[0], look[0], 0, right[1], down[1], look[1], 0, right[2], down[2], look[2], 0, dot(right), dot(down), dot(look), 1]
  };
}

export function inverseView([a, b, c, , d, e, f, , g, h, i, , x, y, z]) {
  return [a, d, g, 0, b, e, h, 0, c, f, i, 0, -(a * x + b * y + c * z), -(d * x + e * y + f * z), -(g * x + h * y + i * z), 1];
}

// Camera space to screen pixels, leaving the plane at the focal distance at its natural size.
export function projection(focal, cx, cy) {
  return [1, 0, 0, 0, 0, 1, 0, 0, cx / focal, cy / focal, 0, 1 / focal, 0, 0, 1, 0];
}

// Places an element's own pixels in the world, so that a camera in the anchor pose sees it exactly where the layout put it.
export function place(anchorInverse, focal, cx, cy, left, top, distance = focal) {
  const k = distance / focal;
  return multiply(anchorInverse, [k, 0, 0, 0, 0, k, 0, 0, 0, 0, 1, 0, (left - cx) * k, (top - cy) * k, distance, 1]);
}

// Leaving for a page without these transitions cancels the one that was starting. That's fine, so it isn't an error.
globalThis.addEventListener?.('pageswap', ({viewTransition}) => {
  for (const step of ['updateCallbackDone', 'ready', 'finished']) viewTransition?.[step].catch(() => {});
});
