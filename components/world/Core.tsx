"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { GRID, HALF, PITCH, SIZE, smooth } from "@/lib/world/formations";
import { draftFlat } from "./draft";
import { live, useWorld } from "@/lib/world/store";
import { palette } from "@/lib/world/palette";
import { CUBE, stationPoint } from "@/lib/world/road";
import { openness, projectPose } from "@/lib/world/spiral";

const GAP = PITCH - SIZE;

/**
 * The idea inside the cube. A spark while everything is loose, then the light
 * that escapes through the seams once the blocks have locked. On the other pages
 * it leads the way: over the open project, and from stop to stop along the road.
 */
export default function Core() {
  const spark = useRef<THREE.Mesh>(null!);
  const light = useRef<THREE.PointLight>(null!);
  const seams = useRef<THREE.Group>(null!);
  const ember = useMemo(() => new THREE.Color(palette.ember), []);

  const [sparkMat, seamMat] = useMemo(
    () => [
      draftFlat(new THREE.MeshBasicMaterial({ toneMapped: false }), 1),
      draftFlat(new THREE.MeshBasicMaterial({ toneMapped: false }), 0),
    ],
    [],
  );

  const slabs = useMemo(() => {
    const reach = HALF * 2 - 0.05;
    return [0, 1, 2].flatMap((axis) =>
      Array.from({ length: GRID - 1 }, (_, n) => {
        const size: [number, number, number] = [reach, reach, reach];
        const position: [number, number, number] = [0, 0, 0];
        size[axis] = GAP * 0.7;
        position[axis] = (n - (GRID - 2) / 2) * PITCH;
        return { size, position, key: `${axis}-${n}` };
      }),
    );
  }, []);

  const goal = useMemo(() => new THREE.Vector3(), []);

  useFrame(({ clock }, dt) => {
    const { reduced, stage, projects } = useWorld.getState();
    const t = reduced ? 0 : clock.elapsedTime;
    const p = live.p;
    const seal = smooth(p, 0.73, 0.84) * smooth(live.home, 0.8, 1);

    let strength = 1;
    goal.set(0, 0, 0);
    if (stage === "work") {
      const n = Math.max(1, projects.length);
      const i = Math.min(n - 1, Math.max(0, Math.round(live.project)));
      const open = openness(live.project, i);
      goal.set(...projectPose(i, live.project, n).position);
      // Always above the reach of the lid, which swings up as the box opens.
      goal.y += 1.75;
      strength = 0.5 + open;
    } else if (stage === "about") {
      const road = live.aboutNow.road;
      if (road > 4.4) {
        goal.set(...CUBE);
        strength = 0.7 + live.aboutNow.contact * 1.8;
      } else {
        const at = Math.min(3, Math.max(0, Math.round(road - 1)));
        goal.set(...stationPoint(at));
        strength = 0.8;
      }
    }
    const follow = reduced || (stage === "home" && live.home > 0.98) ? 1 : 1 - Math.exp(-Math.min(dt, 0.05) * 6);
    spark.current.position.lerp(goal, follow);
    light.current.position.copy(spark.current.position);
    const breathe = 1 + Math.sin(t * 1.4) * 0.12;
    const flicker = 1 + Math.sin(t * 7.3) * 0.05 + Math.sin(t * 3.1) * 0.08;

    sparkMat.color.copy(ember).multiplyScalar(4.5 * flicker);
    const idea = (0.8 + smooth(p, 0.1, 0.5) * 0.5) * (1 - seal * 0.4);
    spark.current.scale.setScalar(idea * live.home + (1 - live.home) * (0.55 + live.aboutNow.contact * live.about * 0.9));
    spark.current.rotation.set(t * 0.5, t * 0.7, 0);

    seams.current.visible = seal > 0.01;
    seams.current.visible &&= live.explode < 0.02;
    seamMat.color.copy(ember).multiplyScalar(seal * 3.4 * breathe);
    const atHome = (9 + smooth(p, 0.2, 0.5) * 16) * (1 - seal) * flicker + seal * 10 * breathe;
    spark.current.scale.multiplyScalar(1 - live.greeting);
    light.current.intensity = live.light * atHome * live.home + live.light * 15 * strength * flicker * (1 - live.home);
  });

  return (
    <>
      <mesh ref={spark} material={sparkMat}>
        <icosahedronGeometry args={[0.13, 1]} />
      </mesh>
      <pointLight ref={light} color={palette.ember} distance={9} decay={1.8} />
      <group ref={seams}>
        {slabs.map((s) => (
          <mesh key={s.key} position={s.position} material={seamMat}>
            <boxGeometry args={s.size} />
          </mesh>
        ))}
      </group>
    </>
  );
}
