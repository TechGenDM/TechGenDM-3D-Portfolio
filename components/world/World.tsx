"use client";

import { Suspense, memo, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Canvas } from "@react-three/fiber";
import { PerformanceMonitor } from "@react-three/drei";
import * as THREE from "three";
import { FOV } from "@/lib/world/constants";
import { detectTier, settings, stepDown } from "@/lib/world/quality";
import { live, stageOf, useWorld } from "@/lib/world/store";
import Blocks from "./Blocks";
import CameraRig from "./CameraRig";
import Core from "./Core";
import Effects from "./Effects";
import Floor from "./Floor";
import Lighting from "./Lighting";
import Paper from "./Paper";
import Particles from "./Particles";
import ProjectNet from "./ProjectNet";
import RoadStations from "./RoadStations";
import Words from "./Words";
import WorldBoundary from "./WorldBoundary";

/**
 * Tells the scene which page is open. Kept apart so that a page change does not
 * render the canvas again: the effect passes would be rebuilt, and the old ones
 * stay on the graphics card.
 */
function StageSync() {
  const pathname = usePathname();
  const set = useWorld((s) => s.set);
  useEffect(() => set({ stage: stageOf(pathname), hovered: -1 }), [pathname, set]);
  return null;
}

/** The one canvas of the site. Mounted in the layout, it outlives every page change. */
function World() {
  // One value at a time: pointing at blocks changes the store, and must not redraw all this.
  const tier = useWorld((s) => s.tier);
  const reduced = useWorld((s) => s.reduced);
  const set = useWorld((s) => s.set);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onMotion = () => set({ reduced: motion.matches });
    const onPointer = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      live.pointerX = (e.clientX / window.innerWidth) * 2 - 1;
      live.pointerY = (e.clientY / window.innerHeight) * 2 - 1;
    };
    onMotion();
    set({ tier: detectTier() });
    motion.addEventListener("change", onMotion);
    window.addEventListener("pointermove", onPointer, { passive: true });
    return () => {
      motion.removeEventListener("change", onMotion);
      window.removeEventListener("pointermove", onPointer);
    };
  }, [set]);

  // The stylesheet shows the words as plain headings when there is no scene to hold them.
  useEffect(() => {
    if (tier) document.documentElement.dataset.world = tier === "off" ? "off" : "on";
  }, [tier]);

  if (!tier || tier === "off") return null;
  const q = settings[tier];

  return (
    <div className="world" data-shown={shown} aria-hidden="true">
      <StageSync />
      <WorldBoundary onFail={() => set({ tier: "off" })}>
        <Canvas
          eventSource={document.documentElement}
          eventPrefix="client"
          shadows={q.shadow > 0 ? "soft" : false}
          dpr={[1, q.dpr]}
          camera={{ fov: FOV, near: 0.5, far: 90, position: [0, 0, 12] }}
          gl={{ antialias: !q.effects, powerPreference: "high-performance", toneMapping: THREE.ACESFilmicToneMapping }}
          onCreated={({ gl }) => {
            gl.info.autoReset = false;
            gl.domElement.addEventListener("webglcontextlost", () => set({ tier: "off" }), { once: true });
            requestAnimationFrame(() => setShown(true));
          }}
        >
          <PerformanceMonitor
            flipflops={2}
            bounds={() => [42, 200]}
            onDecline={() => set({ tier: stepDown(useWorld.getState().tier ?? "mid") })}
          />
          <CameraRig />
          <Lighting shadow={q.shadow} />
          <Floor reflections={q.reflections} shadows={q.shadow > 0} />
          <Paper />
          <Core />
          <Blocks shadows={q.shadow > 0} atlasSize={tier === "high" ? 2048 : 1024} />
          <ProjectNet shadows={q.shadow > 0} />
          <RoadStations shadows={q.shadow > 0} />
          <Particles count={q.particles} />
          <Suspense fallback={null}>
            <Words />
          </Suspense>
          {q.effects && <Effects ao={q.ao} grain={!reduced} />}
        </Canvas>
      </WorldBoundary>
    </div>
  );
}

export default memo(World);
