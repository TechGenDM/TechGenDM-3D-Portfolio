"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { skillCategories, skills } from "@/content/skills";
import { useWorld } from "@/lib/world/store";

/** A dot that follows the pointer and names the block underneath it. */
export default function CustomCursor() {
  const root = useRef<HTMLDivElement>(null);
  const dot = useRef<HTMLDivElement>(null);
  const hovered = useWorld((s) => s.hovered);
  const project = useWorld((s) => (s.stage === "work" ? s.projects[s.hovered] : undefined));
  const onWork = useWorld((s) => s.stage === "work");
  const skill = skills[hovered];
  const tag = onWork
    ? project && { name: project.title, note: project.languages[0]?.name }
    : skill && { name: skill.name, note: skillCategories[skill.category].title };

  useEffect(() => {
    if (!window.matchMedia("(pointer: fine)").matches) return;
    gsap.set(root.current, { x: -200, y: -200 });
    const x = gsap.quickTo(root.current, "x", { duration: 0.18, ease: "power3.out" });
    const y = gsap.quickTo(root.current, "y", { duration: 0.18, ease: "power3.out" });
    let over = false;
    const move = (e: PointerEvent) => {
      x(e.clientX);
      y(e.clientY);
      const next = (e.target as Element | null)?.closest?.("a, button") != null;
      if (next !== over) {
        gsap.to(dot.current, { scale: next ? 2.6 : 1, duration: 0.2 });
        dot.current?.toggleAttribute("data-over", next);
      }
      over = next;
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, []);

  return (
    <div ref={root} className="cursor" aria-hidden="true">
      <div ref={dot} className="cursor-dot" />
      {tag && (
        <div className="cursor-tag">
          <strong>{tag.name}</strong>
          {tag.note && <span>{tag.note}</span>}
        </div>
      )}
    </div>
  );
}
