"use client";

import { useEffect, useRef, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/dist/ScrollTrigger";
import { live } from "@/lib/world/store";

gsap.registerPlugin(ScrollTrigger);

/** Tells the scene how far down the Home page the visitor is. */
export default function HomeScroll({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: root.current,
        start: "top top",
        end: "bottom bottom",
        onUpdate: (self) => { live.scroll = self.progress; },
        onRefresh: (self) => { live.scroll = self.progress; },
      });
      // Lines that cross the cube fade out before they reach it.
      gsap.utils.toArray<HTMLElement>("[data-pass]", root.current).forEach((el) => {
        gsap.timeline({ scrollTrigger: { trigger: el, start: "top 96%", end: "top 52%", scrub: true } })
          .fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.3, ease: "none" })
          .to(el, { opacity: 0, duration: 0.3, ease: "none" }, 0.7);
      });
      const fade = (selector: string, from: number, start: string, end: string) =>
        gsap.utils.toArray<HTMLElement>(selector, root.current).forEach((el) => {
          gsap.fromTo(el, { opacity: from }, {
            opacity: 1 - from, ease: "none", immediateRender: from === 0,
            scrollTrigger: { trigger: el.parentElement, start, end, scrub: true },
          });
        });
      // Pinned text leaves as its section runs out; the closing text waits for the cube to step aside.
      fade("[data-leave]", 1, "bottom 118%", "bottom 92%");
      fade("[data-enter]", 0, "top 62%", "top 22%");
    });
    return () => {
      ctx.revert();
      live.scroll = 0;
    };
  }, []);

  return <div ref={root}>{children}</div>;
}
