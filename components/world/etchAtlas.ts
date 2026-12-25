import * as THREE from "three";

export const ATLAS = 8;

/**
 * Draws up to 64 names into one 8x8 sheet. Each block looks up its own cell,
 * so 64 differently engraved blocks still cost a single draw call.
 */
export function createEtchAtlas(names: string[], size: number, font: string) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const g = canvas.getContext("2d")!;
  const cell = size / ATLAS;
  const texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = 8;

  const draw = () => {
    g.fillStyle = "#000";
    g.fillRect(0, 0, size, size);
    g.fillStyle = "#fff";
    g.strokeStyle = "#fff";
    g.textBaseline = "middle";

    names.slice(0, ATLAS * ATLAS).forEach((name, i) => {
      const x = (i % ATLAS) * cell, y = Math.floor(i / ATLAS) * cell;
      const pad = cell * 0.13, width = cell - pad * 2;
      // A long name goes on several lines, one word each unless two fit together.
      const lines: string[] = [];
      let px = cell * 0.17;
      const words = name.split(/[\s-]+/);
      for (; px > 6; px -= 1) {
        g.font = `600 ${px}px ${font}`;
        lines.length = 0;
        for (const w of words) {
          const joined = lines.length ? `${lines[lines.length - 1]} ${w}` : w;
          if (lines.length && g.measureText(joined).width <= width) lines[lines.length - 1] = joined;
          else lines.push(w);
        }
        if (lines.every((l) => g.measureText(l).width <= width) && lines.length * px * 1.1 < width) break;
      }
      lines.forEach((l, n) => g.fillText(l, x + pad, y + cell - pad - (lines.length - n - 0.5) * px * 1.1));
      g.lineWidth = Math.max(1, cell * 0.008);
      g.beginPath();
      g.moveTo(x + pad, y + pad);
      g.lineTo(x + pad + cell * 0.12, y + pad);
      g.stroke();
    });
    texture.needsUpdate = true;
  };

  draw();
  return { texture, draw };
}
