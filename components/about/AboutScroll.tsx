"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/dist/ScrollTrigger";
import { skillCategories } from "@/content/skills";
import { live, useWorld } from "@/lib/world/store";

gsap.registerPlugin(ScrollTrigger);

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
/** Window heights of scrolling per skill category. Matches `.skills` in globals.css. */
const STEP = 0.5;

type Props = { opening: ReactNode; journey: ReactNode; capabilities: ReactNode; contact: ReactNode };

/** Turns the scroll of the About page into where the scene should be. */
export default function AboutScroll({ opening, journey, capabilities, contact }: Props) {
  const road = useRef<HTMLDivElement>(null);
  const skills = useRef<HTMLElement>(null);
  const layers = useRef<HTMLDivElement>(null);
  const end = useRef<HTMLDivElement>(null);
  const [skill, setSkill] = useState(0);

  useEffect(() => {
    const measure = () => {
      const h = window.innerHeight;
      const box = (el: HTMLElement | null) => el!.getBoundingClientRect();
      if (!road.current || !skills.current || !layers.current || !end.current) return;

      const r = box(road.current);
      const goal = live.aboutTarget;
      // Article centres land on 1, 2, 3 and 4. The start is 0 and the skills section 5.
      const year = (h / 2 - r.top) / (r.height / road.current.children.length) + 0.5;
      goal.road = clamp(window.scrollY <= 0 ? 0 : year, 0, 5);
      const s = box(skills.current);
      if (s.top <= 0) goal.road = 5;

      const step = Math.floor(-s.top / (h * STEP));
      goal.skill = s.top > h * 0.12 ? -1 : clamp(step, 0, skillCategories.length - 1);
      setSkill(Math.max(0, goal.skill));

      const l = box(layers.current);
      const layer = Math.round((h / 2 - l.top) / (l.height / layers.current.children.length) - 0.5);
      goal.layer = l.top > h * 0.6 ? -1 : clamp(layer, 0, 3);
      goal.contact = box(end.current).top < h * 0.55 ? 1 : 0;
      const atContact = goal.contact === 1;
      if (useWorld.getState().atContact !== atContact) useWorld.getState().set({ atContact });
    };
    const ctx = gsap.context(() => {
      ScrollTrigger.create({ start: 0, end: "max", onUpdate: measure, onRefresh: measure });
    });
    measure();
    return () => {
      ctx.revert();
      live.aboutTarget = { road: 0, skill: -1, layer: -1, contact: 0 };
      useWorld.getState().set({ atContact: false });
    };
  }, []);

  const show = (k: number) => {
    const top = skills.current!.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + (k + 0.5) * STEP * window.innerHeight });
  };

  return (
    <>
      {opening}
      <div ref={road}>{journey}</div>

      <section ref={skills} className="act skills" id="skills">
        <div>
          <h2>What I build with</h2>
          <ul>
            {skillCategories.map((c, k) => (
              <li key={c.title} data-active={k === skill}>
                <button type="button" aria-current={k === skill ? "true" : undefined} onClick={() => show(k)}>
                  {c.title}
                </button>
                <div><p>{c.skills.join(", ")}</p></div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <div ref={layers}>{capabilities}</div>
      <div ref={end}>{contact}</div>
    </>
  );
}
