/** The About page: a road that builds itself, four stations, then the cube again. */
import { skillCategories } from "../../content/skills.ts";
import { COUNT, cellOf, clamp01, cube, random, smooth, type Formation } from "./formations.ts";
import { mixPose, type Pose, type Vec3 } from "./camera.ts";

export const ROW = 1.15;
const ROWS = COUNT / 2;
const LANE = 0.56;
const SLAB = 1.55;
/** How much road is kept behind the visitor before a block is reused in front. */
const BEHIND = 11;

/** Distance along the road of the start, the four years, and the cube at the end. */
export const STOPS = [3, 12, 25, 38, 51, 66];
export const END = STOPS[5];
export const CUBE: Vec3 = [0, 0.12, -END];

export function roadPoint(s: number): Vec3 {
  return [1.5 * Math.sin(s * 0.14), -0.85 + 0.25 * Math.sin(s * 0.2), -s];
}
/** Direction of travel, as the angle a camera needs to sit behind the visitor. */
const heading = (s: number) => Math.atan2(-1.5 * 0.14 * Math.cos(s * 0.14), 1);

/** Scroll progress (0 the start, 1 to 4 the years, 5 the cube) to distance. Slows down at each stop. */
export function roadAt(r: number) {
  const t = Math.min(5, Math.max(0, r));
  const i = Math.min(4, Math.floor(t));
  const k = t - i;
  return STOPS[i] + (STOPS[i + 1] - STOPS[i]) * k * k * (3 - 2 * k);
}

const loose = (() => {
  const r = random(1964);
  return Array.from({ length: COUNT }, () => ({ x: (r() - 0.5) * 7, y: (r() - 0.35) * 7, spin: (r() - 0.5) * 5 }));
})();

export function roadBlocks(out: Formation, s: number) {
  const back = (s - BEHIND) / ROW;
  for (let i = 0; i < COUNT; i++) {
    const row = i >> 1;
    // The same 32 rows leapfrog forward for ever.
    const k = row + ROWS * Math.ceil((back - row) / ROWS);
    const at = k * ROW, ahead = at - s;
    const [x, y, z] = roadPoint(at);
    const h = heading(at), side = i % 2 ? LANE : -LANE;
    const flying = smooth(ahead, 9, 23);
    const l = loose[i];
    out.pos.set([x + Math.cos(h) * side + l.x * flying, y + l.y * flying, z - Math.sin(h) * side], i * 3);
    const spin = h + l.spin * flying;
    out.quat.set([0, Math.sin(spin / 2), 0, Math.cos(spin / 2)], i * 4);
    out.scale[i] = SLAB * smooth(ahead, -BEHIND, -BEHIND + 3) * (1 - smooth(ahead, 15, 25))
      * smooth(at, -4, -2) * (1 - smooth(at, END - 7, END - 5));
  }
}

const WHOLE = cube();
const APART = cube(1.5, 0.45);
const rad = (deg: number) => (deg * Math.PI) / 180;

export function cubeBlocks(out: Formation, dim: Float32Array) {
  for (let i = 0; i < COUNT; i++) {
    for (let n = 0; n < 3; n++) out.pos[i * 3 + n] = WHOLE.pos[i * 3 + n] + CUBE[n];
    out.quat.set([0, 0, 0, 1], i * 4);
    out.scale[i] = 1;
    dim[i] = 0.8;
  }
}

const SHOW_AZ = -22;
const firstOf = skillCategories.map((_, k) => skillCategories.slice(0, k).reduce((n, c) => n + c.skills.length, 0));

/** The blocks of one category line up in front of the cube, facing the visitor. */
export function categoryBlocks(out: Formation, dim: Float32Array, k: number) {
  cubeBlocks(out, dim);
  const n = skillCategories[k].skills.length;
  const cols = n > 9 ? 4 : 3, rows = Math.ceil(n / cols), gap = 0.86;
  const a = rad(SHOW_AZ), s = Math.sin(a), c = Math.cos(a);
  for (let i = 0; i < COUNT; i++) {
    const slot = i - firstOf[k];
    if (slot < 0 || slot >= n) {
      out.pos[i * 3] -= s * 1.7;
      out.pos[i * 3 + 2] -= c * 1.7;
      dim[i] = 0.16;
      continue;
    }
    const across = ((slot % cols) - (cols - 1) / 2) * gap;
    const up = ((rows - 1) / 2 - Math.floor(slot / cols)) * gap;
    out.pos.set([CUBE[0] + s * 2.2 + c * across, CUBE[1] + 0.2 + up, CUBE[2] + c * 2.2 - s * across], i * 3);
    out.quat.set([0, Math.sin(a / 2), 0, Math.cos(a / 2)], i * 4);
    out.scale[i] = 1.25;
    dim[i] = 1;
  }
}

const LAYER_AZ = 26;

/** One layer slides out of the cube, the ones above it lift clear. Layer 0 is the top. */
export function layerBlocks(out: Formation, dim: Float32Array, k: number) {
  cubeBlocks(out, dim);
  const active = 3 - k, a = rad(LAYER_AZ), turn = rad(18);
  for (let i = 0; i < COUNT; i++) {
    const layer = cellOf(i)[1], p = i * 3;
    if (layer > active) out.pos[p + 1] += 0.95;
    if (layer === active) {
      const x = WHOLE.pos[p], z = WHOLE.pos[p + 2];
      out.pos[p] = CUBE[0] + x * Math.cos(turn) + z * Math.sin(turn) + Math.sin(a) * 1.35;
      out.pos[p + 2] = CUBE[2] - x * Math.sin(turn) + z * Math.cos(turn) + Math.cos(a) * 1.35;
      out.pos[p + 1] += 0.48;
      out.quat.set([0, Math.sin(turn / 2), 0, Math.cos(turn / 2)], i * 4);
      dim[i] = 1;
    } else dim[i] = 0.3;
  }
}

/** The cube opened up, with room for its light to get out. */
export function openBlocks(out: Formation) {
  for (let i = 0; i < COUNT; i++) {
    for (let n = 0; n < 3; n++) out.pos[i * 3 + n] = APART.pos[i * 3 + n] + CUBE[n];
    out.quat.set([0, 0, 0, 1], i * 4);
    out.scale[i] = 1;
  }
}

/* ── The swarm: 240 small pieces that become something else at every stop ── */

export const SWARM = 240;
export const PIECE = 0.19;

export type SwarmShape = {
  pos: Float32Array;
  scale: Float32Array;
  /** Which part of the shape a piece belongs to: a slab, a network layer, a copy. */
  part: Float32Array;
};

export function swarmShapes(): SwarmShape[] {
  const make = (place: (i: number) => { at: Vec3; scale?: number; part: number }): SwarmShape => {
    const shape = { pos: new Float32Array(SWARM * 3), scale: new Float32Array(SWARM), part: new Float32Array(SWARM) };
    for (let i = 0; i < SWARM; i++) {
      const { at, scale = 1, part } = place(i);
      shape.pos.set(at, i * 3);
      shape.scale[i] = scale;
      shape.part[i] = part;
    }
    return shape;
  };
  const extra = (i: number, from: number, radius: number): Vec3 => {
    const a = ((i - from) / (SWARM - from)) * Math.PI * 2;
    return [Math.cos(a) * radius, Math.sin(a * 3) * 0.18, Math.sin(a) * radius];
  };

  // 2022: a single block, made of 6 x 6 x 6 pieces.
  const spark = make((i) =>
    i < 216
      ? { at: [((i % 6) - 2.5) * 0.2, ((Math.floor(i / 6) % 6) - 2.5) * 0.2, (Math.floor(i / 36) - 2.5) * 0.2], part: 0 }
      : { at: extra(i, 216, 1.35), scale: 0.35, part: 1 });

  // 2023: a stack, four slabs of 10 x 6.
  const stack = make((i) => {
    const slab = Math.floor(i / 60), n = i % 60;
    return { at: [((n % 10) - 4.5) * 0.25, (slab - 1.5) * 0.52, (Math.floor(n / 10) - 2.5) * 0.25], part: slab };
  });

  // 2024: a network, six layers of 8 x 5.
  const network = make((i) => {
    const layer = Math.floor(i / 40), n = i % 40;
    return { at: [(layer - 2.5) * 0.62, ((n % 8) - 3.5) * 0.27, (Math.floor(n / 8) - 2) * 0.34], scale: 0.5, part: layer };
  });

  // 2025: eight copies of one small cube, and the messages between them.
  const copies = make((i) => {
    if (i >= 216) return { at: extra(i, 216, 1.5), scale: 0.3, part: 8 };
    const copy = Math.floor(i / 27), n = i % 27;
    const a = (copy / 8) * Math.PI * 2;
    const at = (v: number) => (v - 1) * 0.18;
    return {
      at: [
        Math.cos(a) * 1.5 + at(n % 3), (copy % 2 ? 0.28 : -0.28) + at(Math.floor(n / 3) % 3), Math.sin(a) * 1.1 + at(Math.floor(n / 9)),
      ],
      scale: 0.88, part: copy,
    };
  });

  return [spark, stack, network, copies];
}

/** Centre of station 0 to 3. */
export function stationPoint(i: number): Vec3 {
  const [x, y, z] = roadPoint(STOPS[i + 1]);
  return [x, y + 1.75, z];
}

/* ── Camera ───────────────────────────────────────────────────────────── */

export type AboutScroll = {
  /** 0 the start, 1 to 4 the years, 5 the cube. */
  road: number;
  /** Which skill category, -1 before the first. */
  skill: number;
  /** Which capability, -1 before the first. */
  layer: number;
  contact: number;
};

export function aboutPose({ road, skill, layer, contact }: AboutScroll, narrow: boolean): Pose {
  const s = roadAt(road);
  const [x, y, z] = roadPoint(s);
  const onRoad: Pose = {
    az: (heading(s) * 180) / Math.PI, el: 12, dist: narrow ? 13 : 9.4,
    shiftX: narrow ? 0 : 1.75, shiftY: narrow ? 1.5 : -0.1, look: [x, y + 1.5, z],
  };
  const atCube: Pose = {
    az: SHOW_AZ, el: 10, dist: narrow ? 17 : 12,
    shiftX: narrow ? 0 : 2.3, shiftY: narrow ? 2.2 : 0, look: [CUBE[0], CUBE[1] + 0.15, CUBE[2]],
  };
  const onLayers: Pose = { ...atCube, az: LAYER_AZ, el: 17, dist: narrow ? 17 : 11 };
  const onContact: Pose = { ...atCube, az: 48, el: 8, dist: narrow ? 19 : 13.5, shiftX: narrow ? 0 : 2.6, shiftY: narrow ? 2.6 : 0 };

  let pose = mixPose(onRoad, atCube, smooth(road, 4.1, 5));
  pose = mixPose(pose, { ...atCube, dist: narrow ? 15.5 : 11.4, shiftX: narrow ? 0 : 1.9 }, smooth(skill, -1, 0));
  pose = mixPose(pose, onLayers, smooth(layer, -1, 0));
  return mixPose(pose, onContact, clamp01(contact));
}
