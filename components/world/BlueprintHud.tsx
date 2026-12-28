"use client";

import { useEffect, useRef, useState } from "react";
import ViewportFrame from "@/components/ViewportFrame";
import { createShiftKey } from "@/lib/world/shift";
import { live, useWorld, type Stage } from "@/lib/world/store";

const DRAWING: Record<Stage, string> = { home: "The cube", work: "The spiral", about: "The road" };

const SLIDERS = [
  { key: "split", label: "Blueprint", min: 0, max: 1, step: 0.01 },
  { key: "explode", label: "Explode", min: 0, max: 1, step: 0.01 },
  { key: "roughness", label: "Roughness", min: 0.05, max: 0.9, step: 0.01 },
  { key: "light", label: "Light", min: 0, max: 2, step: 0.01 },
] as const;
const START = { split: 1, explode: 0, roughness: 0.27, light: 1 };

const parts = (stage: Stage, projects: number) =>
  stage === "home" ? "64 blocks, one instanced mesh" : stage === "work" ? `64 blocks, ${Math.min(64, projects)} of them projects` : "64 blocks and 240 pieces";

/**
 * The SHIFT key and what it switches on: the scene as a technical drawing, with
 * its real numbers and a few controls.
 */
export default function BlueprintHud() {
  const shift = useWorld((s) => s.shift);
  const tier = useWorld((s) => s.tier);
  const stage = useWorld((s) => s.stage);
  const projects = useWorld((s) => s.projects);
  const set = useWorld((s) => s.set);
  const [values, setValues] = useState(START);
  const sweep = useRef<HTMLDivElement>(null);
  const numbers = useRef<Record<string, HTMLElement | null>>({});
  const available = tier !== null && tier !== "off";

  useEffect(() => {
    if (!available) return;
    const key = createShiftKey(() => set({ shift: !useWorld.getState().shift }));
    window.addEventListener("keydown", key.down);
    window.addEventListener("keyup", key.up);
    window.addEventListener("pointerdown", key.cancel);
    window.addEventListener("blur", key.cancel);
    return () => {
      window.removeEventListener("keydown", key.down);
      window.removeEventListener("keyup", key.up);
      window.removeEventListener("pointerdown", key.cancel);
      window.removeEventListener("blur", key.cancel);
    };
  }, [available, set]);

  useEffect(() => {
    document.documentElement.dataset.shift = shift ? "on" : "off";
    // Leaving the blueprint puts everything back.
    if (!shift) {
      Object.assign(live, START);
      setValues(START);
    }
  }, [shift]);

  useEffect(() => {
    if (!available) return;
    let frame = 0, last = 0;
    const tick = (t: number) => {
      frame = requestAnimationFrame(tick);
      if (sweep.current) {
        const on = live.wipe > 0.001 && live.wipe < 0.999;
        sweep.current.style.opacity = on ? "1" : "0";
        sweep.current.style.transform = `translateX(${live.wipe * window.innerWidth}px)`;
      }
      if (t - last < 250 || !useWorld.getState().shift) return;
      last = t;
      const write = (k: string, v: string) => { const el = numbers.current[k]; if (el) el.textContent = v; };
      write("fps", String(Math.round(live.fps)));
      write("calls", String(live.calls));
      write("triangles", live.triangles.toLocaleString("en-US"));
      write("camera", `${Math.round(live.az)}° around, ${Math.round(live.el)}° up`);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [available]);

  if (!available) return null;

  const change = (key: keyof typeof START, value: number) => {
    const next = { ...values, [key]: value };
    // Metal and light are invisible on paper, so make room to see them change.
    if ((key === "roughness" || key === "light") && next.split > 0.6) next.split = 0.45;
    Object.assign(live, next);
    setValues(next);
  };

  return (
    <>
      <div ref={sweep} className="sweep" aria-hidden="true" />
      {shift && <ViewportFrame />}
      <aside className="shift" aria-label="Scene inspector">
        {shift && (
          <div className="sheet">
            <h2>{DRAWING[stage]}</h2>
            <p>{parts(stage, projects.length)}</p>
            <dl>
              {[["fps", "Frames a second"], ["calls", "Draw calls"], ["triangles", "Triangles"], ["camera", "Camera"]].map(([k, label]) => (
                <div key={k} data-row={k}>
                  <dt>{label}</dt>
                  <dd ref={(el) => { numbers.current[k] = el; }}>-</dd>
                </div>
              ))}
            </dl>
            {SLIDERS.map((s) => (
              <label key={s.key} data-row={s.key}>
                {s.label}
                <input
                  type="range" min={s.min} max={s.max} step={s.step} value={values[s.key]}
                  onChange={(e) => change(s.key, Number(e.target.value))}
                />
              </label>
            ))}
          </div>
        )}
        <button
          type="button" className="keycap shift-key" aria-pressed={shift}
          title="Show how the scene is built (Shift)"
          onClick={() => set({ shift: !shift })}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 4l8 9h-4.5v6h-7v-6H4z" />
          </svg>
          <span>Shift</span>
        </button>
      </aside>
    </>
  );
}
