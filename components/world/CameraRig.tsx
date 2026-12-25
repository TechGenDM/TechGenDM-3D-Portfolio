"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { FOV } from "@/lib/world/constants";
import { NARROW_BELOW, fitShot, homePose, mixPose, shotPosition, type Pose } from "@/lib/world/camera";
import { smooth } from "@/lib/world/formations";
import { aboutPose } from "@/lib/world/road";
import { workPose } from "@/lib/world/spiral";
import { draftUniforms } from "./draft";
import { live, useWorld, type Stage } from "@/lib/world/store";

const FLIGHT = 1.7; // seconds between pages

/** Reduced motion: Home holds one of three poses instead of following the scroll. */
const still = (p: number) => (p < 0.25 ? 0 : p < 0.75 ? 0.5 : 1);

/** Runs first in every frame: eases all scroll values, then places the camera. */
export default function CameraRig() {
  const look = useRef({ x: 0, y: 0 });
  const flight = useRef<{ stage: Stage; from: Pose | null; t: number; pose: Pose | null }>({
    stage: "home", from: null, t: 1, pose: null,
  });

  useFrame(({ camera, size, gl }, dt) => {
    live.calls = gl.info.render.calls;
    live.triangles = gl.info.render.triangles;
    gl.info.reset();

    if (dt > 0) live.fps += (1 / dt - live.fps) * 0.05;

    const { stage, reduced, projects, shift } = useWorld.getState();
    const step = Math.min(dt, 0.05);
    const ease = (from: number, to: number, speed: number) => (reduced ? to : THREE.MathUtils.damp(from, to, speed, step));

    live.home = ease(live.home, stage === "home" ? 1 : 0, 3.2);
    live.work = ease(live.work, stage === "work" ? 1 : 0, 3.2);
    live.about = ease(live.about, stage === "about" ? 1 : 0, 3.2);
    live.p = ease(live.p, reduced ? still(live.scroll) : live.scroll, 5.5);
    live.project = ease(live.project, reduced ? Math.round(live.projectTarget) : live.projectTarget, 5);
    const now = live.aboutNow, goal = live.aboutTarget;
    now.road = ease(now.road, reduced ? Math.round(goal.road) : goal.road, 4.5);
    now.skill = ease(now.skill, goal.skill, 4);
    now.layer = ease(now.layer, goal.layer, 4);
    now.contact = ease(now.contact, goal.contact, 3.5);
    live.wipe = ease(live.wipe, shift ? live.split : 0, 4.2);
    if (Math.abs(live.wipe - (shift ? live.split : 0)) < 0.001) live.wipe = shift ? live.split : 0;
    draftUniforms.uWipe.value = live.wipe;
    live.panel = ease(live.panel, shift ? 1 : 0, 4);
    if (!reduced) {
      look.current.x = ease(look.current.x, live.pointerX, 3);
      look.current.y = ease(look.current.y, live.pointerY, 3);
    }

    const aspect = size.width / size.height;
    const narrow = aspect < NARROW_BELOW;
    const target = fitShot(
      stage === "work" ? workPose(live.project, projects.length || 1, narrow)
        : stage === "about" ? aboutPose(now, narrow)
        : homePose(live.p, narrow),
      aspect,
    );
    if (!narrow) {
      target.dist *= 1 + live.panel * 0.14;
      target.shiftX -= live.panel * 0.95;
    }

    const f = flight.current;
    if (f.stage !== stage) {
      f.stage = stage;
      f.from = f.pose;
      f.t = reduced ? 1 : 0;
    }
    f.t = Math.min(1, f.t + step / FLIGHT);
    const pose = f.from && f.t < 1 ? mixPose(f.from, target, smooth(f.t, 0, 1)) : target;
    f.pose = pose;
    live.az = ((pose.az % 360) + 360) % 360;
    live.el = pose.el;
    live.focus = pose.look;

    const [x, y, z] = shotPosition({
      az: pose.az + look.current.x * 7, el: Math.max(1.5, pose.el + look.current.y * 3.5), dist: pose.dist,
    });
    camera.position.set(pose.look[0] + x, pose.look[1] + y, pose.look[2] + z);
    camera.lookAt(...pose.look);

    // Sideways, the camera itself moves: a lopsided picture would be mirrored the
    // wrong way round in the floor. Up and down, only the picture slides, because
    // moving the camera down would push it through the floor.
    camera.translateX(-pose.shiftX);
    const perUnit = size.height / (2 * pose.dist * Math.tan((FOV * Math.PI) / 360));
    (camera as THREE.PerspectiveCamera).setViewOffset(
      size.width, size.height, 0, pose.shiftY * perUnit, size.width, size.height,
    );
  }, -100);

  return null;
}
