/** `off` means no usable WebGL: the page then runs on HTML alone. */
export type Tier = "high" | "mid" | "low" | "off";

export const settings = {
  high: { dpr: 1.75, particles: 20000, reflections: true, ao: true, effects: true, shadow: 2048 },
  mid: { dpr: 1.5, particles: 11000, reflections: false, ao: false, effects: true, shadow: 1024 },
  low: { dpr: 1.25, particles: 6000, reflections: false, ao: false, effects: false, shadow: 0 },
} as const;

export const stepDown = (t: Tier): Tier => (t === "high" ? "mid" : t === "mid" ? "low" : t);

export function detectTier(): Tier {
  let gl: WebGL2RenderingContext | null = null;
  try {
    gl = document.createElement("canvas").getContext("webgl2");
  } catch {
    return "off";
  }
  if (!gl) return "off";
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  const gpu = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "";
  gl.getExtension("WEBGL_lose_context")?.loseContext();

  if (/swiftshader|llvmpipe|software/i.test(gpu)) return "low";
  const cores = navigator.hardwareConcurrency ?? 4;
  const touch = window.matchMedia("(pointer: coarse)").matches;
  if (touch || window.innerWidth < 768) return cores >= 6 ? "mid" : "low";
  return cores >= 8 ? "high" : "mid";
}
