"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { RoundedBoxGeometry } from "three-stdlib";
import * as THREE from "three";
import { skills } from "@/content/skills";
import { live, useWorld, type Stage } from "@/lib/world/store";
import { palette } from "@/lib/world/palette";
import { APART_LIFT, APART_SPREAD } from "@/lib/world/constants";
import {
  COUNT, SIZE, blend, cellOf, createFormation, cube, layerDelay, randomDelay, scatter, smooth, stagger, twistLayers,
  type Formation,
} from "@/lib/world/formations";
import { CUBE, categoryBlocks, cubeBlocks, layerBlocks, openBlocks, roadAt, roadBlocks } from "@/lib/world/road";
import { openness, spiralBlocks } from "@/lib/world/spiral";
import { draft } from "./draft";
import { ATLAS, createEtchAtlas } from "./etchAtlas";
import { metal } from "./metal";

/** Interface elements sit above the canvas; a click on them is not a click on a block. */
export const hitsInterface = (e: ThreeEvent<PointerEvent | MouseEvent>) =>
  (e.nativeEvent.target as Element | null)?.closest?.("a, button, input, textarea, iframe, nav, summary, aside") != null;

function createMaterial(skillAtlas: THREE.Texture) {
  const material = new THREE.MeshPhysicalMaterial(metal);
  const uniforms = {
    uAtlas: { value: skillAtlas },
    uProjects: { value: skillAtlas },
    /** Fades every name. The layers on About stand for something else than the skills on them. */
    uNames: { value: 1 },
    /** 0 shows the skill names, 1 the project names, in between neither. */
    uSheet: { value: 0 },
    uEtch: { value: new THREE.Color(palette.ice) },
    uGlow: { value: new THREE.Color(palette.signal).multiplyScalar(2.6) },
  };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>
        attribute vec4 aCell; // sheet column, sheet row, has a skill, has a project
        attribute vec2 aState; // pointed at, brightness
        varying vec2 vEtchUv;
        varying vec4 vCell;
        varying vec2 vState;`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>
        vEtchUv = uv;
        vCell = aCell;
        vState = aState;`);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>
        uniform sampler2D uAtlas, uProjects;
        uniform float uSheet, uNames;
        uniform vec3 uEtch, uGlow;
        varying vec2 vEtchUv;
        varying vec4 vCell;
        varying vec2 vState;
        float etchMask;`)
      .replace("#include <color_fragment>", `#include <color_fragment>
        {
          vec2 cell = vec2(vCell.x, ${(ATLAS - 1).toFixed(1)} - vCell.y);
          vec2 at = (cell + clamp(vEtchUv, 0.004, 0.996)) / ${ATLAS.toFixed(1)};
          etchMask = texture2D(uAtlas, at).r * vCell.z * (1.0 - smoothstep(0.0, 0.45, uSheet))
            + texture2D(uProjects, at).r * vCell.w * smoothstep(0.55, 1.0, uSheet);
          etchMask *= uNames;
          diffuseColor.rgb = mix(diffuseColor.rgb, uEtch, etchMask * 0.85) * vState.y;
        }`)
      .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, 0.75, etchMask);`)
      .replace("#include <metalnessmap_fragment>", `#include <metalnessmap_fragment>
        metalnessFactor = mix(metalnessFactor, 0.15, etchMask);`)
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        totalEmissiveRadiance += uGlow * (etchMask + 0.035) * vState.x;`);
    draft(shader, { ink: "mark = max(mark, etchMask * 0.9) * mix(0.35, 1.0, vState.y); hatch = max(hatch, vState.x * 0.35);" });
  };
  return { material, uniforms };
}

const LOOSE = scatter(11);
const APART = cube(APART_SPREAD, APART_LIFT);
const WHOLE = cube();

function homeBlocks(out: Formation, p: number) {
  const gather = smooth(p, 0.1, 0.4);
  const lock = Math.min(1, Math.max(0, (p - 0.52) / 0.24));
  if (lock <= 0) blend(out, LOOSE, APART, gather, randomDelay, 0.5);
  else blend(out, APART, WHOLE, lock, layerDelay, 0.5);
  twistLayers(out, (layer) => stagger(lock, layer / 3, 0.5));
  return { loose: 1 - gather, apart: (1 - lock) * gather };
}

const copy = (to: Formation, from: Formation) => {
  to.pos.set(from.pos);
  to.quat.set(from.quat);
  to.scale.set(from.scale);
};

const ORIGIN = [0, 0, 0] as const;
const FLIGHT = 1.6; // seconds for the blocks to regroup after a page change

export default function Blocks({ shadows, atlasSize }: { shadows: boolean; atlasSize: number }) {
  const mesh = useRef<THREE.InstancedMesh>(null!);
  const projects = useWorld((s) => s.projects);

  const { geometry, material, uniforms, cells, atlas, family } = useMemo(() => {
    const geometry = new RoundedBoxGeometry(SIZE, SIZE, SIZE, 4, 0.035);
    const cells = new THREE.InstancedBufferAttribute(new Float32Array(COUNT * 4), 4);
    for (let i = 0; i < COUNT; i++) cells.setXYZW(i, i % ATLAS, Math.floor(i / ATLAS), i < skills.length ? 1 : 0, 0);
    geometry.setAttribute("aCell", cells);
    geometry.setAttribute("aState", new THREE.InstancedBufferAttribute(new Float32Array(COUNT * 2).fill(1), 2));
    const family = getComputedStyle(document.documentElement).getPropertyValue("--font-saira") || "sans-serif";
    const { texture: atlas, draw } = createEtchAtlas(skills.map((s) => s.name), atlasSize, family);
    // The web font may still be on its way; draw again once it is here.
    document.fonts.load(`600 40px ${family}`).then(draw, () => {});
    return { geometry, atlas, cells, family, ...createMaterial(atlas) };
  }, [atlasSize]);

  useEffect(() => {
    // Blocks move every frame, so give the raycaster one sphere that always holds them all.
    mesh.current.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 90);
    return () => { geometry.dispose(); material.dispose(); atlas.dispose(); };
  }, [geometry, material, atlas]);

  useEffect(() => {
    if (!projects.length) return;
    const { texture, draw } = createEtchAtlas(projects.map((p) => p.title), atlasSize, family);
    document.fonts.load(`600 40px ${family}`).then(draw, () => {});
    uniforms.uProjects.value = texture;
    for (let i = 0; i < COUNT; i++) cells.setW(i, i < projects.length ? 1 : 0);
    cells.needsUpdate = true;
    return () => texture.dispose();
  }, [projects, atlasSize, family, uniforms, cells]);

  const s = useMemo(() => ({
    target: createFormation(), out: createFormation(), from: createFormation(),
    road: createFormation(), settled: createFormation(), goal: createFormation(),
    dim: new Float32Array(COUNT).fill(1), goalDim: new Float32Array(COUNT).fill(1), hover: new Float32Array(COUNT),
    stage: "home" as Stage, t: 1, ready: false,
    m: new THREE.Matrix4(), q: new THREE.Quaternion(), spin: new THREE.Quaternion(),
    v: new THREE.Vector3(), size: new THREE.Vector3(), e: new THREE.Euler(),
  }), []);

  /** About: the road, then a set of poses the blocks settle into one after another. */
  function aboutBlocks(out: Formation, dt: number, reduced: boolean) {
    const { road, skill, layer, contact } = live.aboutTarget;
    if (contact > 0) { openBlocks(s.goal); s.goalDim.fill(1); }
    else if (layer >= 0) layerBlocks(s.goal, s.goalDim, layer);
    else if (skill >= 0) categoryBlocks(s.goal, s.goalDim, skill);
    else cubeBlocks(s.goal, s.goalDim);
    if (!s.ready || reduced) { copy(s.settled, s.goal); s.ready = true; }
    for (let i = 0; i < COUNT; i++) {
      const k = 1 - Math.exp(-dt * (4.5 + randomDelay(i) * 4));
      for (let n = 0; n < 3; n++) s.settled.pos[i * 3 + n] += (s.goal.pos[i * 3 + n] - s.settled.pos[i * 3 + n]) * k;
      let len = 0;
      for (let n = 0; n < 4; n++) {
        const v = (s.settled.quat[i * 4 + n] += (s.goal.quat[i * 4 + n] - s.settled.quat[i * 4 + n]) * k);
        len += v * v;
      }
      for (let n = 0; n < 4; n++) s.settled.quat[i * 4 + n] /= Math.sqrt(len) || 1;
      s.settled.scale[i] += (s.goal.scale[i] - s.settled.scale[i]) * k;
    }
    if (road < 3.5) s.goalDim.fill(1);
    const arrive = smooth(live.aboutNow.road, 4.05, 4.95);
    if (arrive >= 1) return copy(out, s.settled);
    roadBlocks(s.road, roadAt(live.aboutNow.road));
    blend(out, s.road, s.settled, arrive, randomDelay, 0.55);
  }

  useFrame(({ clock }, delta) => {
    const { reduced, hovered, stage, projects } = useWorld.getState();
    const { target, out, from, m, q, spin, v, size, e } = s;
    const dt = Math.min(delta, 0.05);
    const t = reduced ? 0 : clock.elapsedTime;

    let loose = 0, apart = 0;
    if (stage === "home") ({ loose, apart } = homeBlocks(target, live.p));
    else if (stage === "work") spiralBlocks(target, live.project, projects.length);
    else aboutBlocks(target, dt, reduced);
    if (stage !== "about") s.goalDim.fill(1);

    if (stage !== s.stage) {
      s.stage = stage;
      copy(from, out);
      s.t = reduced ? 1 : 0;
    }
    s.t = Math.min(1, s.t + dt / FLIGHT);
    if (s.t < 1) blend(out, from, target, s.t, randomDelay, 0.6);
    else copy(out, target);
    const names = stage === "about" && live.aboutTarget.layer >= 0 && live.aboutTarget.contact === 0 ? 0 : 1;
    uniforms.uNames.value += (names - uniforms.uNames.value) * (reduced ? 1 : Math.min(1, dt * 5));
    uniforms.uSheet.value = reduced ? (stage === "work" ? 1 : 0) : live.work;

    material.roughness = live.roughness;
    const pull = live.explode;
    const centre = stage === "about" ? CUBE : ORIGIN;
    // Pulling the road apart would leave holes in it; on Work only the spiral widens.
    const spread = pull * (stage === "about" ? smooth(live.aboutNow.road, 4.6, 5) : 1);
    const front = Math.round(live.project);
    const open = openness(live.project, front) * smooth(live.work, 0.9, 0.99);
    const state = geometry.getAttribute("aState") as THREE.InstancedBufferAttribute;
    for (let i = 0; i < COUNT; i++) {
      const h = (s.hover[i] += ((i === hovered ? 1 : 0) - s.hover[i]) * Math.min(1, dt * 12));
      s.dim[i] += (s.goalDim[i] - s.dim[i]) * Math.min(1, dt * 6);
      state.setXY(i, h, s.dim[i]);
      v.fromArray(out.pos, i * 3);
      q.fromArray(out.quat, i * 4);
      if (loose > 0) {
        const k = i * 1.7;
        v.x += Math.sin(t * 0.31 + k) * 0.22 * loose;
        v.y += Math.sin(t * 0.43 + k * 1.3) * 0.26 * loose;
        v.z += Math.cos(t * 0.27 + k * 0.7) * 0.22 * loose;
        spin.setFromEuler(e.set(t * 0.12 * loose, (t * 0.17 + k) * loose, 0));
        q.multiply(spin);
      }
      if (apart > 0) v.y += Math.sin(t * 0.9 + cellOf(i)[0] * 0.8 + cellOf(i)[2] * 0.6) * 0.035 * apart;
      if (spread > 0 && !(stage === "work" && i === front)) {
        v.x = centre[0] + (v.x - centre[0]) * (1 + spread);
        v.z = centre[2] + (v.z - centre[2]) * (1 + spread);
        if (stage !== "work") v.y = centre[1] + (v.y - centre[1]) * (1 + spread) + spread * 0.9;
      }
      if (h > 0.001) {
        // On Home a block slides out along the line from the centre; elsewhere it just lifts.
        if (stage === "home") v.multiplyScalar(1 + (0.16 * h) / Math.max(0.6, v.length()));
        else v.y += 0.1 * h;
      }
      // The open project is drawn by ProjectNet, so its block steps aside.
      const hidden = i === front && open > 0.001 ? 0 : 1;
      m.compose(v, q, size.setScalar(out.scale[i] * (1 + 0.04 * h) * hidden * (1 - live.greeting)));
      mesh.current.setMatrixAt(i, m);
    }
    state.needsUpdate = true;
    mesh.current.instanceMatrix.needsUpdate = true;
  });

  const point = (ev: ThreeEvent<PointerEvent>) => {
    ev.stopPropagation();
    const next = hitsInterface(ev) || ev.instanceId === undefined ? -1 : ev.instanceId;
    if (useWorld.getState().hovered !== next) useWorld.getState().set({ hovered: next });
  };

  const pick = (ev: ThreeEvent<MouseEvent>) => {
    const { stage, projects } = useWorld.getState();
    if (stage !== "work" || hitsInterface(ev) || ev.instanceId === undefined || ev.delta > 6) return;
    ev.stopPropagation();
    document.getElementById(projects[ev.instanceId]?.slug ?? "")?.scrollIntoView({ block: "center" });
  };

  return (
    <instancedMesh
      ref={mesh}
      args={[geometry, material, COUNT]}
      frustumCulled={false}
      castShadow={shadows}
      receiveShadow={shadows}
      onPointerMove={point}
      onPointerOut={() => useWorld.getState().set({ hovered: -1 })}
      onClick={pick}
    />
  );
}
