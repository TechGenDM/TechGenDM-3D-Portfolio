import { useEffect } from "react";
import gsap from "gsap";
import * as THREE from "three";
import { random } from "@/lib/world/formations";
import { live, useWorld } from "@/lib/world/store";

const SEEN = "greeted";
const LINES = ["Hey,", "Namaste!"];

/** Spots inside the letters, one unit wide in total, centred on zero. */
function sampleText(family: string, count: number) {
  const w = 1100, h = 460;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext("2d", { willReadFrequently: true })!;
  g.font = `700 190px ${family}`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  const wide = Math.max(...LINES.map((l) => g.measureText(l).width));
  g.font = `700 ${Math.floor((190 * w * 0.98) / wide)}px ${family}`;
  LINES.forEach((l, i) => g.fillText(l, w / 2, h * (0.27 + i * 0.5)));
  const { data } = g.getImageData(0, 0, w, h);
  const inside: number[] = [];
  for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) if (data[(y * w + x) * 4 + 3] > 128) inside.push(x, y);
  if (!inside.length) return null;

  const r = random(7), out = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) {
    const k = Math.floor((r() * inside.length) / 2) * 2;
    out[i * 2] = (inside[k] + r() * 2) / w - 0.5;
    out[i * 2 + 1] = (h / 2 - inside[k + 1] - r() * 2) / w;
  }
  return out;
}

/**
 * On the first visit to Home in a session the particles spell a greeting, then
 * let go and become the cloud. Any input lets go at once.
 */
export function useGreeting(points: THREE.Points, count: number) {
  useEffect(() => {
    const { stage, reduced } = useWorld.getState();
    let seen = true;
    try { seen = sessionStorage.getItem(SEEN) !== null; } catch { /* storage blocked: skip the greeting */ }
    if (seen || reduced || stage !== "home" || window.location.pathname !== "/" || window.scrollY > 10) return;

    const family = getComputedStyle(document.documentElement).getPropertyValue("--font-orbitron") || "sans-serif";
    let stopped = false;
    let timeline: gsap.core.Timeline | null = null;
    const release = () => {
      if (!timeline || timeline.time() >= 1.75) return;
      timeline.kill();
      timeline = null;
      gsap.to(live, { greeting: 0, duration: 0.7, ease: "power1.inOut" });
    };
    const inputs = ["pointerdown", "keydown", "wheel", "touchstart"] as const;

    document.fonts.load(`700 100px ${family}`).catch(() => {}).then(() => {
      const spots = stopped ? null : sampleText(family, count);
      if (!spots) return;
      const text = points.geometry.getAttribute("aText") as THREE.BufferAttribute;
      text.copyArray(spots);
      text.needsUpdate = true;
      sessionStorage.setItem(SEEN, "1");
      timeline = gsap.timeline()
        .set(live, { greeting: 1 })
        .to(live, { greeting: 0, duration: 0.9, ease: "power1.inOut" }, 1.75);
      inputs.forEach((i) => window.addEventListener(i, release, { passive: true, once: true }));
    });
    return () => {
      stopped = true;
      timeline?.kill();
      live.greeting = 0;
      inputs.forEach((i) => window.removeEventListener(i, release));
    };
  }, [points, count]);
}
