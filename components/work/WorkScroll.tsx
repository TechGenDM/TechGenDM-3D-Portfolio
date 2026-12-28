"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/dist/ScrollTrigger";
import { wrapIndex } from "@/lib/world/spiral";
import { live, useWorld, type SceneProject } from "@/lib/world/store";

gsap.registerPlugin(ScrollTrigger);

/**
 * Hands the projects to the scene and tells it which one is in front. The
 * articles inside are all the same height, so scroll position is project number.
 */
export default function WorkScroll({ projects, children }: { projects: SceneProject[]; children: ReactNode }) {
  const list = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(-1);
  const n = projects.length;

  useEffect(() => {
    useWorld.getState().set({ projects });
  }, [projects]);

  useEffect(() => {
    const measure = () => {
      const box = list.current?.getBoundingClientRect();
      if (!box) return;
      const f = (window.innerHeight / 2 - box.top) / (box.height / n) - 0.5;
      live.projectTarget = Math.min(n, Math.max(-1, f));
      setActive(f < -0.5 || f > n - 0.5 ? -1 : Math.round(f));
    };
    const ctx = gsap.context(() => {
      ScrollTrigger.create({ start: 0, end: "max", onUpdate: measure, onRefresh: measure });
    });
    measure();
    return () => {
      ctx.revert();
      live.projectTarget = -1;
    };
  }, [n]);

  // Keep the address on the project in view, so it can be copied and shared.
  useEffect(() => {
    const id = setTimeout(() => {
      const hash = active < 0 ? "" : `#${projects[active].slug}`;
      if (window.location.hash !== hash) window.history.replaceState(window.history.state, "", window.location.pathname + hash);
    }, 250);
    return () => clearTimeout(id);
  }, [active, projects]);

  const go = (i: number) => document.getElementById(projects[wrapIndex(i, n)].slug)?.scrollIntoView({ block: "center" });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || (e.target as Element).closest("input, textarea, select")) return;
      if (e.key === "ArrowRight") go(active + 1);
      else if (e.key === "ArrowLeft") go(active < 0 ? n - 1 : active - 1);
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <>
      <div ref={list} className="projects">{children}</div>
      <div className="stepper" data-shown={active >= 0} inert={active < 0 ? ("" as never) : undefined}>
        <button type="button" className="keycap" aria-label="Previous project" onClick={() => go(active - 1)}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
        </button>
        <a href="#all-projects">{Math.max(0, active) + 1} of {n}</a>
        <button type="button" className="keycap" aria-label="Next project" onClick={() => go(active + 1)}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
        </button>
      </div>
    </>
  );
}
