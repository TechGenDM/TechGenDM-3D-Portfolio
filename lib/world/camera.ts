/**
 * The camera orbits a target. A shot is that orbit at one point of the scroll;
 * angles are in degrees so the list below can be read and tuned by hand.
 */
export type Shot = {
  p: number;
  /** Orbit angle around the cube. 0 looks from the front. */
  az: number;
  /** Height angle. Positive looks down on the cube. */
  el: number;
  dist: number;
  /** Slides the picture: positive x moves the cube right, positive y moves it up. */
  shiftX: number;
  shiftY: number;
};

export type Vec3 = [number, number, number];
/** A shot plus the point in the world it looks at. */
export type Pose = Omit<Shot, "p"> & { look: Vec3 };

const WIDE: Shot[] = [
  { p: 0,    az: -18, el: 7,  dist: 10.4, shiftX: 2.3,  shiftY: 0.1 },
  { p: 0.2,  az: 4,   el: 5,  dist: 9.6,  shiftX: 0,    shiftY: 0 },
  { p: 0.47, az: 36,  el: 13, dist: 13.6, shiftX: 1.5,  shiftY: -1.15 },
  { p: 0.68, az: 64,  el: 15, dist: 10.6, shiftX: 1.7,  shiftY: -0.2 },
  { p: 0.86, az: 112, el: 4,  dist: 9.6,  shiftX: 0,    shiftY: -0.65 },
  { p: 1,    az: 128, el: 7,  dist: 10.2, shiftX: -2.3, shiftY: 0.1 },
];

const NARROW: Shot[] = [
  { p: 0,    az: -18, el: 7,  dist: 15.5, shiftX: 0, shiftY: 2.1 },
  { p: 0.2,  az: 4,   el: 5,  dist: 14.5, shiftX: 0, shiftY: 0.6 },
  { p: 0.47, az: 36,  el: 17, dist: 23,   shiftX: 0, shiftY: 1.6 },
  { p: 0.68, az: 64,  el: 15, dist: 20,   shiftX: 0, shiftY: 1.7 },
  { p: 0.86, az: 112, el: 4,  dist: 15,   shiftX: 0, shiftY: 0.3 },
  { p: 1,    az: 128, el: 8,  dist: 17,   shiftX: 0, shiftY: 2.35 },
];

/** Below this width-to-height ratio the page uses its stacked layout and shots. */
export const NARROW_BELOW = 0.85;
/** The shape of window the wide shots were composed for. */
const COMPOSED_FOR = 1.6;

export const homeShots = (narrow: boolean) => (narrow ? NARROW : WIDE);

/** Step back on squarer windows, so the cube is never cropped at the sides. */
export const fitShot = <T extends { dist: number }>(shot: T, aspect: number): T =>
  aspect < NARROW_BELOW || aspect >= COMPOSED_FOR ? { ...shot } : { ...shot, dist: (shot.dist * COMPOSED_FOR) / aspect };

export function sampleShot(shots: Shot[], p: number): Shot {
  const t = Math.min(1, Math.max(0, p));
  let i = 0;
  while (i < shots.length - 2 && t > shots[i + 1].p) i++;
  const a = shots[i], b = shots[i + 1];
  const raw = Math.min(1, Math.max(0, (t - a.p) / (b.p - a.p)));
  const k = raw * raw * (3 - 2 * raw);
  const mix = (x: number, y: number) => x + (y - x) * k;
  return {
    p: t,
    az: mix(a.az, b.az), el: mix(a.el, b.el), dist: mix(a.dist, b.dist),
    shiftX: mix(a.shiftX, b.shiftX), shiftY: mix(a.shiftY, b.shiftY),
  };
}

export function shotPosition({ az, el, dist }: Pick<Shot, "az" | "el" | "dist">): Vec3 {
  const a = (az * Math.PI) / 180, e = (el * Math.PI) / 180;
  return [Math.sin(a) * Math.cos(e) * dist, Math.sin(e) * dist, Math.cos(a) * Math.cos(e) * dist];
}

export const homePose = (p: number, narrow: boolean): Pose => ({ ...sampleShot(homeShots(narrow), p), look: [0, 0, 0] });

/** Halfway between two poses, turning the short way round. */
export function mixPose(a: Pose, b: Pose, k: number): Pose {
  const mix = (x: number, y: number) => x + (y - x) * k;
  const from = a.az + Math.round((b.az - a.az) / 360) * 360;
  return {
    az: mix(from, b.az), el: mix(a.el, b.el), dist: mix(a.dist, b.dist),
    shiftX: mix(a.shiftX, b.shiftX), shiftY: mix(a.shiftY, b.shiftY),
    look: [mix(a.look[0], b.look[0]), mix(a.look[1], b.look[1]), mix(a.look[2], b.look[2])],
  };
}
