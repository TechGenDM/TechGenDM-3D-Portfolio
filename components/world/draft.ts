import * as THREE from "three";

/**
 * The blueprint. Everything left of a line on the screen is redrawn as a
 * technical drawing: outlines and hatching on blue paper. Each material carries
 * both looks and picks one per pixel, so the line can stop anywhere.
 */
export const draftUniforms = {
  /** Where the line is, as a share of the screen width. 0 is off, 1 covers everything. */
  uWipe: { value: 0 },
  uPaper: { value: new THREE.Color("#4A70B8") },
  uInkLine: { value: new THREE.Color("#F2F6FF") },
};

export const draftVertexHead = /* glsl */ `
  varying vec2 vDraftUv;
  varying vec4 vDraftClip;`;
export const draftFragmentHead = /* glsl */ `
  uniform float uWipe;
  uniform vec3 uPaper, uInkLine;
  varying vec2 vDraftUv;
  varying vec4 vDraftClip;
  float drafted() { return step(vDraftClip.x / vDraftClip.w * 0.5 + 0.5, uWipe) * step(0.0005, uWipe); }`;

type Shader = { uniforms: Record<string, THREE.IUniform>; vertexShader: string; fragmentShader: string };

/** Adds the blueprint look to a built-in material. `ink` is extra GLSL that may brighten `mark`. */
export function draft(shader: Shader, { ink = "", tint = 0 }: { ink?: string; tint?: number } = {}) {
  Object.assign(shader.uniforms, draftUniforms);
  shader.vertexShader = shader.vertexShader
    .replace("#include <common>", `#include <common>\n${draftVertexHead}`)
    .replace("#include <project_vertex>", "#include <project_vertex>\nvDraftUv = uv;\nvDraftClip = gl_Position;");
  shader.fragmentShader = shader.fragmentShader
    .replace("#include <common>", `#include <common>\n${draftFragmentHead}`)
    .replace("#include <opaque_fragment>", /* glsl */ `
      {
        vec2 fw = max(fwidth(vDraftUv), vec2(1e-5));
        vec2 border = min(vDraftUv, 1.0 - vDraftUv) / fw;
        float mark = 1.0 - smoothstep(0.7, 1.9, min(border.x, border.y));
        mark *= clamp(0.22 / max(fw.x, fw.y), 0.0, 1.0);
        float lit = dot(normalize(normal), normalize(vec3(0.35, 0.75, 0.5)));
        float hatch = (1.0 - smoothstep(0.1, 0.22, abs(fract((gl_FragCoord.x + gl_FragCoord.y) / 11.0) - 0.5)))
          * smoothstep(0.25, -0.2, lit) * 0.3;
        ${ink}
        vec3 sheet = mix(uPaper * (0.72 + 0.28 * clamp(lit, 0.0, 1.0)), diffuseColor.rgb, ${tint.toFixed(2)});
        outgoingLight = mix(outgoingLight, mix(sheet, uInkLine, clamp(max(mark, hatch), 0.0, 1.0)), drafted());
      }
      #include <opaque_fragment>`)
    // Distance fades to paper on one side of the line and to the night on the other.
    .replace("#include <fog_fragment>", /* glsl */ `
      #ifdef USE_FOG
        gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(fogColor, uPaper * 0.72, drafted()), smoothstep(fogNear, fogFar, vFogDepth));
      #endif`);
}

/** For things that glow: a flat tone on the drawing. `level` runs from paper (0) to line (1). */
export function draftFlat(material: THREE.MeshBasicMaterial, level: number) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, draftUniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\n${draftVertexHead}`)
      .replace("#include <project_vertex>", "#include <project_vertex>\nvDraftUv = uv;\nvDraftClip = gl_Position;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${draftFragmentHead}`)
      .replace("#include <opaque_fragment>", `
        outgoingLight = mix(outgoingLight, mix(uPaper * 0.5, uInkLine, ${level.toFixed(2)}), drafted());
        #include <opaque_fragment>`);
  };
  return material;
}

/** For simple materials: a version with only the drawing patch applied. */
export function withDraft<T extends THREE.Material>(material: T, options?: Parameters<typeof draft>[1]): T {
  material.onBeforeCompile = (shader) => draft(shader, options);
  return material;
}
