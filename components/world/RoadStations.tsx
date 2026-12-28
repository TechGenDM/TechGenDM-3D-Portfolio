"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBoxGeometry } from "three-stdlib";
import * as THREE from "three";
import { random, smooth, stagger } from "@/lib/world/formations";
import { CUBE, PIECE, SWARM, stationPoint, swarmShapes } from "@/lib/world/road";
import { live, useWorld } from "@/lib/world/store";
import { palette } from "@/lib/world/palette";
import { draft } from "./draft";
import { metal } from "./metal";

const SHAPES = swarmShapes();
const NETWORK = 2;

/** Lines between neighbouring layers of the 2024 network, with a signal running along each. */
function createWires() {
  const r = random(2024);
  const pos: number[] = [], along: number[] = [], offset: number[] = [];
  const { pos: p } = SHAPES[NETWORK];
  for (let n = 0; n < 260; n++) {
    const layer = Math.floor(r() * 5);
    const a = layer * 40 + Math.floor(r() * 40), b = (layer + 1) * 40 + Math.floor(r() * 40);
    pos.push(...p.subarray(a * 3, a * 3 + 3), ...p.subarray(b * 3, b * 3 + 3));
    along.push(layer, layer + 1);
    const o = r();
    offset.push(o, o);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geometry.setAttribute("aAlong", new THREE.Float32BufferAttribute(along, 1));
  geometry.setAttribute("aOffset", new THREE.Float32BufferAttribute(offset, 1));
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uShow: { value: 0 }, uColor: { value: new THREE.Color(palette.signal) } },
    vertexShader: /* glsl */ `
      attribute float aAlong, aOffset;
      varying float vAlong, vOffset;
      void main() {
        vAlong = aAlong; vOffset = aOffset;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime, uShow;
      uniform vec3 uColor;
      varying float vAlong, vOffset;
      void main() {
        float head = fract(uTime * 0.32 + vOffset) * 6.0;
        float pulse = exp(-pow((vAlong - head) * 3.2, 2.0));
        gl_FragColor = vec4(uColor * (0.16 + pulse * 2.6), uShow);
        #include <colorspace_fragment>
      }`,
  });
  return new THREE.LineSegments(geometry, material);
}

/**
 * 240 small pieces that travel down the road ahead of the visitor and become
 * something else at every stop: a block, a stack, a network, a set of copies.
 */
export default function RoadStations({ shadows }: { shadows: boolean }) {
  const mesh = useRef<THREE.InstancedMesh>(null!);
  const wires = useMemo(createWires, []);

  const { geometry, material, loose } = useMemo(() => {
    const geometry = new RoundedBoxGeometry(PIECE, PIECE, PIECE, 2, 0.018);
    geometry.setAttribute("aGlow", new THREE.InstancedBufferAttribute(new Float32Array(SWARM), 1));
    const material = new THREE.MeshPhysicalMaterial(metal);
    const glow = { value: new THREE.Color(palette.signal).multiplyScalar(2.2) };
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uGlow = glow;
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nattribute float aGlow;\nvarying float vGlow;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvGlow = aGlow;");
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", "#include <common>\nuniform vec3 uGlow;\nvarying float vGlow;")
        .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += uGlow * vGlow;");
      draft(shader, { ink: "hatch = max(hatch, vGlow * 0.55);" });
    };
    const r = random(240);
    const loose = Array.from({ length: SWARM }, () => ({
      delay: r(), x: (r() - 0.5) * 9, y: (r() - 0.25) * 5, z: (r() - 0.5) * 9, arc: 0.6 + r() * 1.8, turn: (r() - 0.5) * 9,
    }));
    return { geometry, material, loose };
  }, []);

  useEffect(() => () => {
    geometry.dispose();
    material.dispose();
    wires.geometry.dispose();
    (wires.material as THREE.Material).dispose();
  }, [geometry, material, wires]);

  const s = useMemo(() => ({
    m: new THREE.Matrix4(), q: new THREE.Quaternion(), e: new THREE.Euler(), v: new THREE.Vector3(), size: new THREE.Vector3(),
  }), []);

  useFrame(({ clock }) => {
    const shown = live.about;
    mesh.current.visible = shown > 0.01 && live.aboutNow.road < 4.98;
    const lines = (wires.material as THREE.ShaderMaterial).uniforms;
    wires.visible = false;
    if (!mesh.current.visible) return;

    material.roughness = live.roughness;
    const t = useWorld.getState().reduced ? 2 : clock.elapsedTime;
    const road = live.aboutNow.road;
    const i = Math.min(3, Math.max(0, Math.floor(road - 1)));
    const travelling = road < 1 ? smooth(road, 0.3, 0.92) : smooth(road - 1 - i, 0.3, 0.85);
    const { m, q, e, v, size } = s;
    const glow = geometry.getAttribute("aGlow") as THREE.InstancedBufferAttribute;
    const [ax, ay, az] = stationPoint(i);
    const next = i < 3 ? stationPoint(i + 1) : CUBE;
    const from = SHAPES[i], to = SHAPES[Math.min(3, i + 1)];
    const sway = Math.sin(t * 0.4) * 0.28 + 0.35;
    const cos = Math.cos(sway), sin = Math.sin(sway);

    for (let n = 0; n < SWARM; n++) {
      const l = loose[n], p = n * 3;
      const k = smooth(stagger(travelling, l.delay, 0.55), 0, 1);
      const turned = (shape: typeof from, axis: 0 | 2) => {
        const x = shape.pos[p], z = shape.pos[p + 2];
        return axis === 0 ? x * cos + z * sin : z * cos - x * sin;
      };
      let scale: number;
      if (road < 1) {
        // Before the first stop the pieces are only drifting.
        v.set(ax + turned(from, 0) + l.x * (1 - k), ay + from.pos[p + 1] + l.y * (1 - k), az + turned(from, 2) + l.z * (1 - k));
        scale = from.scale[n];
      } else {
        const last = i === 3;
        v.set(
          THREE.MathUtils.lerp(ax + turned(from, 0), last ? next[0] : next[0] + turned(to, 0), k),
          THREE.MathUtils.lerp(ay + from.pos[p + 1], last ? next[1] : next[1] + to.pos[p + 1], k) + Math.sin(k * Math.PI) * l.arc,
          THREE.MathUtils.lerp(az + turned(from, 2), last ? next[2] : next[2] + turned(to, 2), k),
        );
        scale = THREE.MathUtils.lerp(from.scale[n], last ? 0 : to.scale[n], k);
      }
      const moving = road < 1 ? 1 - k : Math.sin(k * Math.PI);
      q.setFromEuler(e.set(l.turn * moving, sway + l.turn * moving * 0.7, 0));
      mesh.current.setMatrixAt(n, m.compose(v, q, size.setScalar(scale * smooth(shown, 0.3, 1))));

      const shape = k > 0.5 && road >= 1 ? Math.min(3, i + 1) : i;
      const part = SHAPES[shape].part[n];
      let g = 0;
      if (shape === 0) g = part ? 0.8 : 0;
      // A request running down the stack and back.
      else if (shape === 1) g = 0.75 * Math.max(0, 1 - Math.abs(((t * 1.6) % 6) - (((t * 1.6) % 12) < 6 ? 3 - part : part)) * 1.1);
      else if (shape === 2) g = 0.12 + 1.3 * Math.max(0, 1 - Math.abs(((t * 1.9 + l.delay * 0.8) % 6) - part) * 1.6);
      // One copy changes, then the news reaches the others.
      else g = part === 8 ? 0.9 : 0.85 * Math.max(0, 1 - Math.abs(((t * 2.4) % 11) - Math.min(part, 8 - part) * 1.5) * 0.7);
      glow.setX(n, g * (1 - moving * 0.6));
    }
    glow.needsUpdate = true;
    mesh.current.instanceMatrix.needsUpdate = true;

    const net = 1 - smooth(Math.abs(road - 3), 0.1, 0.32);
    wires.visible = net > 0.01;
    wires.position.set(...stationPoint(NETWORK));
    wires.rotation.y = sway;
    lines.uTime.value = t;
    lines.uShow.value = net * shown;
  });

  return (
    <>
      <instancedMesh
        ref={mesh}
        args={[geometry, material, SWARM]}
        frustumCulled={false}
        castShadow={shadows}
        receiveShadow={shadows}
        raycast={() => null}
      />
      <primitive object={wires} />
    </>
  );
}
