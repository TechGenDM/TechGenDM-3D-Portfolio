import { create } from "zustand";
import type { LanguageShare } from "../github.ts";
import type { Vec3 } from "./camera";
import type { Tier } from "./quality";

export type Stage = "home" | "work" | "about";
export const stageOf = (pathname: string): Stage =>
  pathname.startsWith("/work") ? "work" : pathname.startsWith("/about") ? "about" : "home";

/** What the scene needs to know about a project. */
export type SceneProject = { slug: string; title: string; languages: LanguageShare[] };

/** Things that change rarely and that React should redraw for. */
type WorldState = {
  stage: Stage;
  tier: Tier | null;
  reduced: boolean;
  /** Index of the block under the pointer, or -1. */
  hovered: number;
  projects: SceneProject[];
  /** The blueprint view. */
  shift: boolean;
  /** The Contact section of About is on screen. The navbar treats it as its own page. */
  atContact: boolean;
  set: (s: Partial<Omit<WorldState, "set">>) => void;
};

export const useWorld = create<WorldState>((set) => ({
  stage: "home",
  tier: null,
  reduced: false,
  hovered: -1,
  projects: [],
  shift: false,
  atContact: false,
  set,
}));

/**
 * Things that change every frame. Written by scroll and pointer listeners, read
 * inside useFrame. Deliberately not React state: nothing here causes a render.
 */
export const live = {
  /** Where the Home scroll is, and where the scene has caught up to. Both 0..1. */
  scroll: 0,
  p: 0,
  pointerX: 0,
  pointerY: 0,
  /** How much of each page's scene is showing. One is 1 and the rest 0, eased while travelling. */
  home: 1,
  work: 0,
  about: 0,
  /** Work scroll in projects: -1 the overview, 0 the first project. Target, then eased. */
  projectTarget: -1,
  project: -1,
  /** About scroll. `skill` and `layer` are whole numbers, -1 when not in that section. */
  aboutTarget: { road: 0, skill: -1, layer: -1, contact: 0 },
  aboutNow: { road: 0, skill: -1, layer: -1, contact: 0 },
  /** The point the camera is looking at. Lights and floor follow it. */
  focus: [0, 0, 0] as Vec3,
  /** The sliders of the blueprint panel. */
  split: 1,
  explode: 0,
  roughness: 0.27,
  light: 1,
  /** 1 while the blueprint panel is open: the picture makes room for it. */
  panel: 0,
  /** Where the blueprint line is now, 0 to 1 across the screen. */
  wipe: 0,
  /** 1 while the particles spell the greeting, easing to 0. */
  greeting: 0,
  /** Measured, for the panel. */
  fps: 60,
  calls: 0,
  triangles: 0,
  az: 0,
  el: 0,
};
