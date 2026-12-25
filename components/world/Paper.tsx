"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { FLOOR_Y } from "@/lib/world/palette";
import { live } from "@/lib/world/store";
import { draftFragmentHead, draftUniforms, draftVertexHead } from "./draft";

/** The ruled floor of the blueprint. It lies on the real one and shows only on the drawn side. */
export default function Paper() {
  const mesh = useRef<THREE.Mesh>(null!);
  const material = useMemo(() => new THREE.ShaderMaterial({
    uniforms: draftUniforms,
    vertexShader: /* glsl */ `${draftVertexHead}
      varying vec3 vWorld;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vWorld = w.xyz;
        vDraftUv = uv;
        gl_Position = projectionMatrix * viewMatrix * w;
        vDraftClip = gl_Position;
      }`,
    fragmentShader: /* glsl */ `${draftFragmentHead}
      varying vec3 vWorld;
      float rule(float size) {
        vec2 at = vWorld.xz / size, w = fwidth(at);
        vec2 d = abs(fract(at - 0.5) - 0.5) / w;
        return (1.0 - min(min(d.x, d.y), 1.0)) * clamp(0.35 / max(w.x, w.y), 0.0, 1.0);
      }
      void main() {
        if (drafted() < 0.5) discard;
        float fade = exp(-distance(cameraPosition, vWorld) * 0.045);
        float lines = max(rule(0.64) * 0.22, rule(3.2) * 0.6) * fade;
        gl_FragColor = vec4(mix(uPaper * 0.72, uInkLine, lines), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }), []);

  useFrame(() => {
    mesh.current.visible = draftUniforms.uWipe.value > 0.0005;
    mesh.current.position.set(live.focus[0], FLOOR_Y + 0.02, live.focus[2]);
  });

  return (
    <mesh ref={mesh} material={material} rotation-x={-Math.PI / 2} raycast={() => null}>
      <planeGeometry args={[120, 120]} />
    </mesh>
  );
}
