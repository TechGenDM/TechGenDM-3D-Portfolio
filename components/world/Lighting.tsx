"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Environment, Lightformer, SoftShadows } from "@react-three/drei";
import * as THREE from "three";
import { palette } from "@/lib/world/palette";
import { live } from "@/lib/world/store";
import { draftFragmentHead, draftUniforms, draftVertexHead } from "./draft";

const rad = (deg: number) => (deg * Math.PI) / 180;
/** Wide panels are dim and neutral, narrow ones bright and coloured: the contrast is what reads as metal. */
const PANELS = [
  { angle: 12, width: 2.2, intensity: 1.5, color: "#E4E9F7" },
  { angle: 58, width: 0.7, intensity: 7, color: "#AFC0FF" },
  { angle: 98, width: 2.4, intensity: 1.3, color: "#E4E9F7" },
  { angle: 142, width: 0.7, intensity: 6, color: "#B9A6FF" },
  { angle: 188, width: 2.4, intensity: 1.4, color: "#E4E9F7" },
  { angle: 232, width: 0.7, intensity: 7, color: "#AFC0FF" },
  { angle: 276, width: 2.4, intensity: 1.3, color: "#E4E9F7" },
  { angle: 322, width: 0.8, intensity: 6, color: "#B9A6FF" },
];

/**
 * A photo studio built out of glowing panels. The blocks are mostly mirror, so
 * what you see on them is these shapes. Nothing is downloaded.
 */
function Studio() {
  return (
    <Environment resolution={256} frames={1}>
      <color attach="background" args={["#0D1224"]} />
      {/* Overhead softbox */}
      <Lightformer form="rect" intensity={4.5} color="#D5E0FF" position={[0, 7, 0]} rotation-x={Math.PI / 2} scale={[10, 7, 1]} />
      {/* Tall panels all the way round: the camera circles the cube, so every side needs one */}
      {PANELS.map(({ angle, width, intensity, color }) => (
        <Lightformer
          key={angle}
          form="rect"
          intensity={intensity}
          color={color}
          position={[Math.sin(rad(angle)) * 8, 2.2, Math.cos(rad(angle)) * 8]}
          rotation-y={rad(angle) + Math.PI}
          scale={[width, 7, 1]}
        />
      ))}
      <Lightformer form="rect" intensity={1.6} color={palette.ember} position={[0, -5, 0]} rotation-x={-Math.PI / 2} scale={[7, 7, 1]} />
    </Environment>
  );
}

/**
 * Sky and fog share one colour from eye level down, so the floor has no visible
 * end. It is darker on Work, where the visitor looks down from high above.
 */
const horizon = new THREE.Color("#1D2542");
const HORIZON = horizon.clone();
const DEPTHS = new THREE.Color("#161F3E");

const skyFragment = /* glsl */ `${draftFragmentHead}
  uniform vec3 uInk, uAbyss, uHaze;
  varying vec3 vDir;
  void main() {
    vec3 d = normalize(vDir);
    float up = max(d.y, 0.0);
    vec3 c = mix(uInk, uAbyss, exp(-up * 4.0));
    c = mix(c, uHaze, exp(-up * 9.0));
    c = mix(c, uPaper * 0.72, drafted());
    gl_FragColor = vec4(c, 1.0);
    #include <colorspace_fragment>
  }
`;

function Sky() {
  const material = useMemo(() => new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      ...draftUniforms,
      uInk: { value: new THREE.Color(palette.ink) },
      uAbyss: { value: new THREE.Color(palette.abyss) },
      uHaze: { value: horizon },
    },
    vertexShader: /* glsl */ `${draftVertexHead}
      varying vec3 vDir;
      void main() {
        vDir = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        vDraftUv = uv;
        vDraftClip = gl_Position;
      }`,
    fragmentShader: skyFragment,
  }), []);
  const dome = useRef<THREE.Mesh>(null!);
  useFrame(({ camera, scene }) => {
    dome.current.position.copy(camera.position);
    horizon.lerpColors(HORIZON, DEPTHS, live.work);
    (scene.fog as THREE.Fog | null)?.color.copy(horizon);
  });
  return (
    <mesh ref={dome} material={material} renderOrder={-1}>
      <sphereGeometry args={[60, 32, 24]} />
    </mesh>
  );
}

const KEY = [2.6, 9, 3.4] as const;

export default function Lighting({ shadow }: { shadow: number }) {
  const key = useRef<THREE.DirectionalLight>(null!);
  useFrame(() => {
    const [x, y, z] = live.focus;
    key.current.position.set(x + KEY[0], y + KEY[1], z + KEY[2]);
    key.current.target.position.set(x, y, z);
    key.current.intensity = 2.2 * live.light;
    key.current.target.updateMatrixWorld();
  });

  return (
    <>
      <Sky />
      <fog attach="fog" args={["#1D2542", 14, 40]} />
      <Studio />
      {shadow > 1024 && <SoftShadows size={26} samples={14} focus={0.4} />}
      <ambientLight intensity={0.3} color="#B8C4F0" />
      <directionalLight
        // A new light per shadow size: three.js keeps the old map when only the size changes.
        key={shadow}
        ref={key}
        intensity={2.2}
        color="#EEF1FF"
        castShadow={shadow > 0}
        shadow-mapSize={[shadow || 512, shadow || 512]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
      >
        <orthographicCamera attach="shadow-camera" args={[-7, 7, 7, -7, 0.5, 26]} />
      </directionalLight>
    </>
  );
}
