"use client";

import { useEffect, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { APART_LIFT, APART_SPREAD } from "@/lib/world/constants";
import { COUNT, SIZE, cube, random, smooth } from "@/lib/world/formations";
import { NARROW_BELOW, homeShots } from "@/lib/world/camera";
import { live, useWorld } from "@/lib/world/store";
import { useGreeting } from "./greeting";
import { FLOOR_Y, palette } from "@/lib/world/palette";

const vertex = /* glsl */ `
  uniform float uTime, uGather, uSettle, uWave, uScale, uWork, uAbout, uCount, uGreeting;
  uniform vec4 uGreetingAt; // sine and cosine of its turn, width, height above the centre
  attribute vec3 aBlock;
  attribute vec3 aFloor;
  attribute vec4 aSeed;
  attribute vec2 aText;
  varying float vAlpha;
  varying float vWarm;
  varying float vTint;

  vec3 flow(vec3 p, float t) {
    return vec3(
      sin(p.y * 1.7 + t) + 0.5 * sin(p.z * 3.1 - t * 1.3),
      sin(p.z * 1.5 + t * 0.8) + 0.5 * sin(p.x * 2.9 + t),
      sin(p.x * 1.6 - t * 0.9) + 0.5 * sin(p.y * 3.3 + t * 1.1)
    );
  }

  void main() {
    float t = uTime * 0.28;
    vec3 cloud = position + flow(position * 0.8 + aSeed.x * 2.0, t) * (0.05 + aSeed.y * aSeed.y * 0.2);

    // Each particle leaves at its own moment and swirls in towards its block.
    float g = smoothstep(aSeed.z * 0.55, aSeed.z * 0.55 + 0.45, uGather);
    vec3 pos = mix(cloud, aBlock, g);
    float swirl = sin(g * 3.14159) * (0.9 + aSeed.w);
    float c = cos(swirl), s = sin(swirl);
    pos.xz = mat2(c, -s, s, c) * pos.xz;

    // Once the metal is there they fall and rest on the floor.
    float f = smoothstep(aSeed.w * 0.5, aSeed.w * 0.5 + 0.5, uSettle);
    vec3 dust = aFloor + vec3(0.0, sin(uTime * 0.5 + aSeed.x * 40.0) * 0.03 + 0.03, 0.0);
    float r = length(aFloor.xz);
    float front = uWave * 15.0;
    float ring = exp(-pow((r - front) * 1.1, 2.0)) * step(0.001, uWave);
    dust.y += ring * (0.35 + aSeed.y * 0.9);
    pos = mix(pos, dust, f * f);

    // Work: the thread that the projects hang on.
    float w = smoothstep(aSeed.z * 0.5, aSeed.z * 0.5 + 0.5, uWork);
    float at = aSeed.x * (uCount + 1.0) - 0.5 + uTime * 0.02;
    float turn = at * 0.69813;
    float stray = pow(aSeed.y, 5.0);
    vec3 thread = vec3(sin(turn), 0.0, cos(turn)) * (3.4 + (aSeed.w - 0.5) * (0.24 + stray * 7.0));
    thread.y = 0.35 + (uCount - 1.0 - at) * 0.52 + (aSeed.z - 0.5) * (0.24 + stray * 3.0);
    pos = mix(pos, thread, w);

    // About: dust on both sides of the road.
    float b = smoothstep(aSeed.z * 0.5, aSeed.z * 0.5 + 0.5, uAbout);
    float far = aSeed.x * 84.0 - 6.0;
    float side = (aSeed.w < 0.5 ? -1.0 : 1.0) * (1.25 + pow(aSeed.y, 2.5) * 9.0);
    vec3 verge = vec3(1.5 * sin(far * 0.14) + side, -1.6 + pow(aSeed.z, 4.0) * 5.5, -far);
    verge += flow(verge * 0.4, t) * 0.12;
    pos = mix(pos, verge, b);

    // The greeting: letters facing the visitor, let go one speck at a time.
    float e = smoothstep(aSeed.w * 0.45, aSeed.w * 0.45 + 0.55, uGreeting) * step(-5.0, aText.x);
    vec3 letter = vec3(aText.x * uGreetingAt.y, aText.y + uGreetingAt.w / uGreetingAt.z, -aText.x * uGreetingAt.x) * uGreetingAt.z;
    letter += flow(aSeed.xyz * 9.0, t * 2.0) * 0.012;
    pos = mix(pos, letter, e);

    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = clamp(mix(0.5 + pow(aSeed.y, 6.0) * 1.7, 0.4 + pow(aSeed.y, 8.0) * 0.9, f) * uScale / -mv.z, 0.8, 26.0);

    float solid = g * smoothstep(0.55, 1.0, uGather) * (1.0 - f);
    vAlpha = mix(0.25 + aSeed.w * 0.6, 0.04 + aSeed.w * 0.2 + ring * 0.9, f) * (1.0 - solid * 0.96);
    vAlpha = mix(vAlpha, 0.12 + aSeed.w * 0.5, max(w, b));
    vAlpha *= smoothstep(1.2, 3.4, -mv.z) * (1.0 - smoothstep(26.0, 44.0, -mv.z));
    vAlpha = mix(vAlpha, 0.75, e);
    vWarm = (1.0 - e) * max(exp(-dot(pos, pos) * 0.55) * (1.0 - f), ring * 0.9) * (1.0 - max(w, b));
    vTint = aSeed.x;
  }
`;

const fragment = /* glsl */ `
  uniform vec3 uCold, uIce, uEmber;
  varying float vAlpha;
  varying float vWarm;
  varying float vTint;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.08, d);
    vec3 color = mix(mix(uCold, uIce, vTint * vTint), uEmber * 1.7, clamp(vWarm, 0.0, 1.0));
    gl_FragColor = vec4(color, a * vAlpha);
    #include <colorspace_fragment>
  }
`;

export default function Particles({ count }: { count: number }) {
  const points = useMemo(() => {
    const r = random(2022);
    const cloud = new Float32Array(count * 3), block = new Float32Array(count * 3), floor = new Float32Array(count * 3);
    const seed = new Float32Array(count * 4);
    const blocks = cube(APART_SPREAD, APART_LIFT).pos;
    const gauss = () => (r() + r() + r() + r() - 2) / 2;

    for (let i = 0; i < count; i++) {
      const p = i * 3;
      const kind = r();
      if (kind < 0.86) {
        // The outline of a cube that does not exist yet: mostly edges, some faces.
        const edge = 1.62, fuzz = kind < 0.6 ? 0.07 : 0.2;
        const axis = Math.floor(r() * 3);
        const c = [0, 0, 0].map(() => (r() < 0.5 ? -edge : edge) + gauss() * fuzz);
        c[axis] = (r() * 2 - 1) * edge;
        if (kind > 0.6) c[(axis + 1) % 3] = (r() * 2 - 1) * edge;
        cloud.set(c, p);
      } else {
        const a = r() * Math.PI * 2, d = 2.4 + 5 * r() ** 1.5;
        cloud.set([Math.cos(a) * d, gauss() * (0.5 + d * 0.28), Math.sin(a) * d], p);
      }

      // A point on the surface of one of the 64 blocks.
      const b = Math.floor(r() * COUNT) * 3, side = Math.floor(r() * 3);
      const q = [r() - 0.5, r() - 0.5, r() - 0.5];
      q[side] = r() < 0.5 ? -0.5 : 0.5;
      block.set([blocks[b] + q[0] * SIZE, blocks[b + 1] + q[1] * SIZE, blocks[b + 2] + q[2] * SIZE], p);

      const fa = r() * Math.PI * 2, fd = 0.8 + 13 * Math.sqrt(r());
      floor.set([Math.cos(fa) * fd, FLOOR_Y + 0.01, Math.sin(fa) * fd], p);
      seed.set([r(), r(), r(), r()], i * 4);
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(cloud, 3));
    geometry.setAttribute("aBlock", new THREE.BufferAttribute(block, 3));
    geometry.setAttribute("aFloor", new THREE.BufferAttribute(floor, 3));
    geometry.setAttribute("aSeed", new THREE.BufferAttribute(seed, 4));
    geometry.setAttribute("aText", new THREE.BufferAttribute(new Float32Array(count * 2).fill(-9), 2));
    const material = new THREE.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: fragment,
      uniforms: {
        uTime: { value: 0 }, uGather: { value: 0 }, uSettle: { value: 0 }, uWave: { value: 0 }, uScale: { value: 1 },
        uWork: { value: 0 }, uAbout: { value: 0 }, uCount: { value: 1 }, uGreeting: { value: 0 },
        uGreetingAt: { value: new THREE.Vector4(0, 1, 1, 0) },
        uCold: { value: new THREE.Color(palette.signal) },
        uIce: { value: new THREE.Color(palette.ice) },
        uEmber: { value: new THREE.Color(palette.ember) },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const object = new THREE.Points(geometry, material);
    object.frustumCulled = false;
    return object;
  }, [count]);

  useEffect(() => () => {
    points.geometry.dispose();
    (points.material as THREE.Material).dispose();
  }, [points]);

  useGreeting(points, count);

  useFrame(({ clock, gl, size }) => {
    const u = (points.material as THREE.ShaderMaterial).uniforms;
    const p = live.p;
    const { reduced, projects } = useWorld.getState();
    u.uTime.value = reduced ? 3 : clock.elapsedTime;
    u.uWork.value = live.work;
    u.uAbout.value = live.about;
    u.uCount.value = Math.max(1, projects.length);
    u.uGather.value = smooth(p, 0.06, 0.4);
    u.uSettle.value = smooth(p, 0.46, 0.76);
    u.uWave.value = Math.min(1, Math.max(0, (p - 0.79) / 0.21)) * live.home;
    u.uGreeting.value = live.greeting;
    const narrow = size.width / size.height < NARROW_BELOW;
    const turn = (homeShots(narrow)[0].az * Math.PI) / 180;
    u.uGreetingAt.value.set(Math.sin(turn), Math.cos(turn), narrow ? 3.5 : 4.3, 0.25);
    u.uScale.value = size.height * gl.getPixelRatio() * 0.032;
  });

  return <primitive object={points} />;
}
