"use client";

import { useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { SIZE, smooth } from "@/lib/world/formations";
import { openness, projectPose } from "@/lib/world/spiral";
import { live, useWorld } from "@/lib/world/store";
import { shareColors } from "@/lib/world/palette";
import { withDraft } from "./draft";
import { metal } from "./metal";

const T = 0.035; // thickness of a wall, in cube widths
const TALLEST = 1.35;

/**
 * The block of the project in front, built from six hinged walls. It opens like
 * a paper cube, and inside stands one column per language, as tall as its share
 * of the code.
 */
export default function ProjectNet({ shadows }: { shadows: boolean }) {
  const root = useRef<THREE.Group>(null!);
  const front = useRef<THREE.Group>(null!);
  const back = useRef<THREE.Group>(null!);
  const left = useRef<THREE.Group>(null!);
  const right = useRef<THREE.Group>(null!);
  const lid = useRef<THREE.Group>(null!);
  const columns = useRef<(THREE.Mesh | null)[]>([]);

  const wall = useMemo(() => withDraft(new THREE.MeshPhysicalMaterial(metal)), []);
  const bars = useMemo(() => shareColors.map((c) => withDraft(new THREE.MeshPhysicalMaterial({
    color: c, emissive: c, emissiveIntensity: 0.55, metalness: 0.1, roughness: 0.35, clearcoat: 0.6,
  }), { tint: 0.7 })), []);

  useFrame(() => {
    const { projects, stage } = useWorld.getState();
    const i = Math.min(Math.max(0, Math.round(live.project)), projects.length - 1);
    const open = projects.length && stage === "work"
      ? openness(live.project, i) * smooth(live.work, 0.9, 0.99) : 0;
    root.current.visible = open > 0.001;
    if (!root.current.visible) return;

    wall.roughness = live.roughness;
    const { position, turn, scale } = projectPose(i, live.project, projects.length);
    root.current.position.set(...position);
    root.current.rotation.y = turn;
    root.current.scale.setScalar(SIZE * scale);

    const quarter = Math.PI / 2;
    const lidOpen = smooth(open, 0, 0.55) * quarter;
    const wallOpen = smooth(open, 0.2, 0.85) * quarter;
    front.current.rotation.x = wallOpen;
    back.current.rotation.x = -wallOpen;
    right.current.rotation.z = -wallOpen;
    left.current.rotation.z = wallOpen;
    lid.current.rotation.x = -lidOpen;

    const languages = projects[i].languages;
    const rise = smooth(open, 0.5, 1);
    columns.current.forEach((c, n) => {
      if (!c) return;
      const share = languages[n]?.share ?? 0;
      c.visible = share > 0;
      const h = Math.max(0.001, (0.06 + share * TALLEST) * rise);
      c.scale.y = h;
      c.position.set((n - (languages.length - 1) / 2) * 0.185, -0.5 + T + h / 2, 0);
    });
  });

  const hinge = (ref: RefObject<THREE.Group>, at: [number, number, number], size: [number, number, number]) => (
    <group ref={ref} position={at}>
      <mesh position={[0, 0.5, 0]} material={wall} castShadow={shadows} receiveShadow={shadows}>
        <boxGeometry args={size} />
      </mesh>
      {ref === back && (
        <group ref={lid} position={[0, 1, 0]}>
          <mesh position={[0, 0, 0.5]} material={wall} castShadow={shadows} receiveShadow={shadows}>
            <boxGeometry args={[0.985, T, 0.985]} />
          </mesh>
        </group>
      )}
    </group>
  );

  return (
    <group ref={root} visible={false}>
      <mesh position={[0, -0.5, 0]} material={wall} receiveShadow={shadows}>
        <boxGeometry args={[0.985, T, 0.985]} />
      </mesh>
      {hinge(front, [0, -0.5, 0.5], [0.985, 0.985, T])}
      {hinge(back, [0, -0.5, -0.5], [0.985, 0.985, T])}
      {hinge(right, [0.5, -0.5, 0], [T, 0.985, 0.985])}
      {hinge(left, [-0.5, -0.5, 0], [T, 0.985, 0.985])}
      {bars.map((m, n) => (
        <mesh key={n} ref={(el) => { columns.current[n] = el; }} material={m} castShadow={shadows}>
          <boxGeometry args={[0.13, 1, 0.13]} />
        </mesh>
      ))}
    </group>
  );
}
