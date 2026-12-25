"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { MeshReflectorMaterial } from "@react-three/drei";
import * as THREE from "three";
import { FLOOR_Y, palette } from "@/lib/world/palette";
import { live } from "@/lib/world/store";

/** Must stay the same array: the material rebuilds its render targets for every new one and never frees them. */
const BLUR: [number, number] = [260, 70];

/** The ring of light that runs outwards when the cube seals. */
function Shockwave() {
  const mesh = useRef<THREE.Mesh>(null!);
  const material = useMemo(() => new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uWave: { value: 0 }, uColor: { value: new THREE.Color(palette.ember) } },
    vertexShader: /* glsl */ `
      varying vec2 vAt;
      void main() {
        vAt = position.xy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uWave;
      uniform vec3 uColor;
      varying vec2 vAt;
      void main() {
        float r = length(vAt), front = uWave * 15.0;
        float edge = exp(-pow((r - front) * 5.0, 2.0));
        float wake = exp(-max(front - r, 0.0) * 0.9) * step(r, front);
        float life = smoothstep(0.0, 0.06, uWave) * (1.0 - smoothstep(0.55, 1.0, uWave));
        gl_FragColor = vec4(uColor * (edge * 3.2 + wake * 0.28) * life, 1.0);
        #include <colorspace_fragment>
      }`,
  }), []);

  useFrame(() => {
    const wave = Math.min(1, Math.max(0, (live.p - 0.79) / 0.21)) * live.home;
    mesh.current.visible = wave > 0 && wave < 1;
    material.uniforms.uWave.value = wave;
  });

  return (
    <mesh ref={mesh} material={material} rotation-x={-Math.PI / 2} position-y={FLOOR_Y + 0.012}>
      <circleGeometry args={[18, 64]} />
    </mesh>
  );
}

export default function Floor({ reflections, shadows }: { reflections: boolean; shadows: boolean }) {
  const plane = useRef<THREE.Mesh>(null!);
  // The floor is plain, so it can slide along under the visitor and seem endless.
  useFrame(() => { plane.current.position.set(live.focus[0], FLOOR_Y, live.focus[2]); });

  return (
    <>
      <mesh ref={plane} rotation-x={-Math.PI / 2} position-y={FLOOR_Y} receiveShadow={shadows}>
        <planeGeometry args={[120, 120]} />
        {reflections ? (
          <MeshReflectorMaterial
            resolution={768}
            mirror={0.55}
            mixBlur={1.1}
            mixStrength={7}
            blur={BLUR}
            depthScale={0.9}
            minDepthThreshold={0.3}
            maxDepthThreshold={1.3}
            color="#1C1F2C"
            metalness={0.4}
            roughness={0.9}
            envMapIntensity={0.25}
          />
        ) : (
          <meshStandardMaterial color="#1C1F2C" metalness={0.1} roughness={0.95} envMapIntensity={0.2} />
        )}
      </mesh>
      <Shockwave />
    </>
  );
}
