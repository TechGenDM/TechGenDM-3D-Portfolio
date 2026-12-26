"use client";

import { useEffect, useState } from "react";

const PAD = 10; // inset from the edge of the window
const CHAMFER = { width: 200, height: 55 }; // the cut corner, top right
const NOTCH = 24; // the folded corner, bottom left
const ROUND = 14;

/** The border of the blueprint sheet. */
export default function ViewportFrame() {
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);

  useEffect(() => {
    const update = () => setSize({ w: window.innerWidth, h: window.innerHeight });
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);
  if (!size) return null;

  const W = size.w - PAD, H = size.h - PAD;
  const d = [
    `M ${PAD + ROUND} ${PAD}`, `L ${W - CHAMFER.width} ${PAD}`, `L ${W} ${PAD + CHAMFER.height}`,
    `L ${W} ${H - ROUND}`, `Q ${W} ${H} ${W - ROUND} ${H}`, `L ${PAD + NOTCH} ${H}`, `L ${PAD} ${H - NOTCH}`,
    `L ${PAD} ${PAD + ROUND}`, `Q ${PAD} ${PAD} ${PAD + ROUND} ${PAD}`, "Z",
  ].join(" ");

  return (
    <svg className="sheet-frame" aria-hidden="true">
      <path d={d} fill="none" stroke="#dce6ff" strokeOpacity="0.55" />
    </svg>
  );
}
