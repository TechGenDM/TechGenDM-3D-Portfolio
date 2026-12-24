/**
 * Where the 64 blocks are. Everything here is pure maths over flat arrays, so
 * the choreography can be tested without a GPU. `Blocks.tsx` only plays it back.
 */

export const GRID = 4;
export const COUNT = GRID ** 3;
export const SIZE = 0.6;
export const PITCH = 0.64;
/** Distance from the centre of the assembled cube to one of its faces. */
export const HALF = (PITCH * (GRID - 1) + SIZE) / 2;

export type Formation = { pos: Float32Array; quat: Float32Array; scale: Float32Array };

export const createFormation = (): Formation => ({
  pos: new Float32Array(COUNT * 3),
  quat: new Float32Array(COUNT * 4),
  scale: new Float32Array(COUNT),
});

export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const smooth = (v: number, from: number, to: number) => {
  const t = clamp01((v - from) / (to - from));
  return t * t * (3 - 2 * t);
};
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

/** Small seeded generator (mulberry32), so a formation is the same on every visit. */
export function random(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Grid cell of a block. Blocks fill the cube one layer at a time, bottom first. */
export const cellOf = (i: number): [number, number, number] => [
  i % GRID,
  Math.floor(i / (GRID * GRID)),
  Math.floor(i / GRID) % GRID,
];

/** The cube itself. A spread above 1 pulls the blocks apart: the exploded view. `lift` raises it. */
export function cube(spread = 1, lift = 0): Formation {
  const f = createFormation();
  const mid = (GRID - 1) / 2;
  for (let i = 0; i < COUNT; i++) {
    cellOf(i).forEach((c, axis) => { f.pos[i * 3 + axis] = (c - mid) * PITCH * spread + (axis === 1 ? lift : 0); });
    f.quat[i * 4 + 3] = 1;
    f.scale[i] = 1;
  }
  return f;
}

/** Loose, tumbling blocks: dense near the centre with a few strays further out. */
export function scatter(seed: number): Formation {
  const f = createFormation();
  const r = random(seed);
  for (let i = 0; i < COUNT; i++) {
    const theta = r() * Math.PI * 2;
    const phi = Math.acos(2 * r() - 1);
    const dist = 1.5 + 3.1 * r() ** 1.6;
    f.pos[i * 3] = dist * Math.sin(phi) * Math.cos(theta) * 1.1;
    f.pos[i * 3 + 1] = dist * Math.cos(phi) * 0.72;
    f.pos[i * 3 + 2] = dist * Math.sin(phi) * Math.sin(theta);
    const q = [r() - 0.5, r() - 0.5, r() - 0.5, r() - 0.5];
    const len = Math.hypot(...q) || 1;
    q.forEach((v, k) => { f.quat[i * 4 + k] = v / len; });
    f.scale[i] = 0.22 + 0.5 * r() ** 2;
  }
  return f;
}

/** Each layer waits for the one below it. */
export const layerDelay = (i: number) => cellOf(i)[1] / (GRID - 1);
const shuffled = (() => { const r = random(64); return Float32Array.from({ length: COUNT }, () => r()); })();
export const randomDelay = (i: number) => shuffled[i];

/**
 * One block's own progress inside a shared 0..1 move. `span` is how much of the
 * move a single block uses; the rest is spent waiting for its turn.
 */
export const stagger = (t: number, delay: number, span: number) => clamp01((t - delay * (1 - span)) / span);

/** Mix two formations into `out` without allocating. */
export function blend(
  out: Formation, a: Formation, b: Formation, t: number, delay: (i: number) => number, span: number,
) {
  for (let i = 0; i < COUNT; i++) {
    const k = easeInOut(stagger(t, delay(i), span));
    const p = i * 3, q = i * 4;
    for (let n = 0; n < 3; n++) out.pos[p + n] = a.pos[p + n] + (b.pos[p + n] - a.pos[p + n]) * k;
    let dot = 0;
    for (let n = 0; n < 4; n++) dot += a.quat[q + n] * b.quat[q + n];
    const sign = dot < 0 ? -1 : 1;
    let len = 0;
    for (let n = 0; n < 4; n++) {
      const v = a.quat[q + n] * (1 - k) + b.quat[q + n] * sign * k;
      out.quat[q + n] = v;
      len += v * v;
    }
    len = Math.sqrt(len) || 1;
    for (let n = 0; n < 4; n++) out.quat[q + n] /= len;
    out.scale[i] = a.scale[i] + (b.scale[i] - a.scale[i]) * k;
  }
}

/**
 * Turn whole layers about the vertical axis like a puzzle cube. At progress 0 a
 * layer is a quarter turn away, at 1 it is home. Neighbours turn opposite ways.
 */
export function twistLayers(f: Formation, progress: (layer: number) => number) {
  for (let i = 0; i < COUNT; i++) {
    const layer = cellOf(i)[1];
    const angle = (1 - easeInOut(clamp01(progress(layer)))) * (Math.PI / 2) * (layer % 2 ? -1 : 1);
    if (angle === 0) continue;
    const c = Math.cos(angle), s = Math.sin(angle);
    const p = i * 3, q = i * 4;
    const x = f.pos[p], z = f.pos[p + 2];
    f.pos[p] = x * c + z * s;
    f.pos[p + 2] = -x * s + z * c;
    const hs = Math.sin(angle / 2), hc = Math.cos(angle / 2);
    const [qx, qy, qz, qw] = f.quat.subarray(q, q + 4);
    f.quat[q] = hc * qx + hs * qz;
    f.quat[q + 1] = hc * qy + hs * qw;
    f.quat[q + 2] = hc * qz - hs * qx;
    f.quat[q + 3] = hc * qw - hs * qy;
  }
}
