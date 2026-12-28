/** The Work page: one block per project on a tall spiral, newest at the top. */
import { COUNT, clamp01, random, smooth, type Formation } from "./formations.ts";
import { mixPose, type Pose, type Vec3 } from "./camera.ts";

const TURN = 40; // degrees between neighbours
const DROP = 0.52;
const RADIUS = 3.4;
const BOTTOM = 0.35;
/** The project in front steps out of the spiral and grows. */
const STEP_OUT = 2;
export const OPEN_SCALE = 1.65;
const BLOCK_SCALE = 1.15;

export const wrapIndex = (i: number, n: number) => (n > 0 ? ((i % n) + n) % n : 0);

const rad = (deg: number) => (deg * Math.PI) / 180;
const height = (i: number, n: number) => BOTTOM + (n - 1 - i) * DROP;

export function spiralPoint(i: number, n: number, out = 0): Vec3 {
  const a = rad(i * TURN), r = RADIUS + out;
  return [Math.sin(a) * r, height(i, n), Math.cos(a) * r];
}

/** 1 while project `i` is right in front, 0 once the scroll is nearer to another. */
export const openness = (f: number, i: number) => 1 - smooth(Math.abs(f - i), 0.14, 0.44);
const nearness = (f: number, i: number) => 1 - smooth(Math.abs(f - i), 0.3, 0.8);

/** Where project `i` is while the scroll is at `f`. */
export function projectPose(i: number, f: number, n: number) {
  const near = nearness(f, i);
  return {
    position: spiralPoint(i, n, STEP_OUT * near),
    turn: rad(i * TURN),
    scale: BLOCK_SCALE + (OPEN_SCALE - BLOCK_SCALE) * near,
  };
}

const spare = (() => {
  const r = random(52);
  return Array.from({ length: COUNT }, () => ({ a: r() * 6.283, d: 0.3 + r() * 1.3, h: r(), s: 0.16 + r() * 0.24 }));
})();

export function spiralBlocks(out: Formation, f: number, n: number) {
  for (let i = 0; i < COUNT; i++) {
    const p = i * 3, q = i * 4;
    if (i < n) {
      const { position, turn, scale } = projectPose(i, f, n);
      out.pos.set(position, p);
      out.quat.set([0, Math.sin(turn / 2), 0, Math.cos(turn / 2)], q);
      out.scale[i] = scale;
    } else {
      // Blocks without a project drift down the middle.
      const { a, d, h, s } = spare[i];
      out.pos.set([Math.sin(a) * d, BOTTOM + h * Math.max(1, n - 1) * DROP, Math.cos(a) * d], p);
      out.quat.set([Math.sin(a / 2), 0, 0, Math.cos(a / 2)], q);
      out.scale[i] = s;
    }
  }
}

function projectShot(f: number, n: number, narrow: boolean): Pose {
  const [x, y, z] = spiralPoint(f, n, STEP_OUT);
  const back = narrow ? 0 : 0.35;
  const a = rad(f * TURN);
  return {
    az: f * TURN, el: narrow ? 27 : 23, dist: narrow ? 14.5 : 9.2,
    shiftX: narrow ? 0 : 1.75, shiftY: narrow ? 1.75 : 0.1,
    look: [x - Math.sin(a) * back, y + 0.1, z - Math.cos(a) * back],
  };
}

/**
 * `f` is the scroll in projects: -1 looks down the whole spiral, 0 to n-1 are
 * the projects, n is the view back up from the floor.
 */
export function workPose(f: number, n: number, narrow: boolean): Pose {
  const last = Math.max(0, n - 1);
  if (f < 0) {
    const top: Pose = {
      az: -38, el: 36, dist: narrow ? 26 : 17,
      shiftX: narrow ? 0 : 2.6, shiftY: narrow ? 3.2 : 0.4, look: [0, height(0, n) - 2.4, 0],
    };
    const k = clamp01(f + 1);
    return mixPose(top, projectShot(0, n, narrow), k * k * (3 - 2 * k));
  }
  if (f > last) {
    const end: Pose = {
      az: last * TURN + 34, el: 4, dist: narrow ? 21 : 15,
      shiftX: narrow ? 0 : 2.6, shiftY: narrow ? 1.5 : 0, look: [0, 2.6, 0],
    };
    const k = clamp01(f - last);
    return mixPose(projectShot(last, n, narrow), end, k * k * (3 - 2 * k));
  }
  return projectShot(f, n, narrow);
}
