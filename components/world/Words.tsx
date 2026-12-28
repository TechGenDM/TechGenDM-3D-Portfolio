"use client";

import { useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Text } from "@react-three/drei";
import * as THREE from "three";
import { journey } from "@/content/journey";
import { FOV } from "@/lib/world/constants";
import { NARROW_BELOW, fitShot, homeShots, sampleShot, type Vec3 } from "@/lib/world/camera";
import { smooth } from "@/lib/world/formations";
import { FLOOR_Y, palette } from "@/lib/world/palette";
import { STOPS, aboutPose, roadPoint } from "@/lib/world/road";
import { live } from "@/lib/world/store";

type WordProps = {
  text: string;
  position: Vec3;
  /** Turn about the vertical axis, in radians. */
  turn: number;
  /** How wide the word should be in the world. */
  width: number;
  /** Called every frame: 0 hidden, 1 solid. */
  show: () => number;
};

function Word({ text, position, turn, width, show }: WordProps) {
  const group = useRef<THREE.Group>(null!);
  const mesh = useRef<THREE.Mesh & { fillOpacity: number; strokeOpacity: number }>(null!);
  const [natural, setNatural] = useState(0);

  useFrame(() => {
    const amount = show();
    group.current.visible = amount > 0.004 && natural > 0;
    if (!group.current.visible) return;
    // On the blueprint the letters are only outlined.
    mesh.current.fillOpacity = amount * (1 - live.wipe * 0.9);
    mesh.current.strokeOpacity = amount * live.wipe;
    group.current.scale.setScalar(width / natural);
  });

  return (
    <group ref={group} visible={false} position={position} rotation={[0, turn, 0]}>
      <Text
        ref={mesh as never}
        font="/fonts/orbitron-700.woff"
        fontSize={1}
        letterSpacing={-0.02}
        anchorX="center"
        anchorY="bottom-baseline"
        color={palette.ice}
        strokeColor={palette.ice}
        strokeWidth={0.014}
        strokeOpacity={0}
        material-toneMapped={false}
        material-fog={false}
        raycast={() => null}
        onSync={(t: { textRenderInfo?: { blockBounds: number[] } }) => {
          const b = t.textRenderInfo?.blockBounds;
          if (b) setNatural(b[2] - b[0]);
        }}
      >
        {text}
      </Text>
    </group>
  );
}

/**
 * `at` is the scroll position where the word faces the camera square on.
 * `rise` lifts it off the floor, so a solid cube hides its feet and not its middle.
 */
const ACTS = [
  { text: "IMAGINE", at: 0.2, from: 0.09, to: 0.33, rise: 0 },
  { text: "ENGINEER", at: 0.47, from: 0.37, to: 0.57, rise: 3.5 },
  { text: "IMPACT", at: 0.88, from: 0.77, to: 0.97, rise: 3.15 },
];
const BEHIND = 5;
const rad = (deg: number) => (deg * Math.PI) / 180;

export default function Words() {
  const aspect = useThree((s) => s.size.width / s.size.height);
  const narrow = aspect < NARROW_BELOW;
  const widthAt = (distance: number, share: number) => 2 * distance * Math.tan(rad(FOV / 2)) * aspect * share;

  return (
    <>
      {ACTS.map(({ text, at, from, to, rise }) => {
        const shot = fitShot(sampleShot(homeShots(narrow), at), aspect);
        const a = rad(shot.az);
        // The camera steps aside to make room for text; the word steps with it and stays centred.
        const side = -shot.shiftX;
        return (
          <Word
            key={text}
            text={text}
            turn={a}
            position={[
              -Math.sin(a) * BEHIND + Math.cos(a) * side,
              FLOOR_Y + rise,
              -Math.cos(a) * BEHIND - Math.sin(a) * side,
            ]}
            width={widthAt(shot.dist + BEHIND, narrow ? 0.9 : 0.84)}
            show={() => smooth(live.p, from, from + 0.07) * (1 - smooth(live.p, to - 0.07, to)) * smooth(live.home, 0.5, 1)}
          />
        );
      })}
      {journey.map(({ year }, i) => {
        // Each year stands behind its stop, where the road leads.
        const stop = i + 1;
        const shot = fitShot(aboutPose({ road: stop, skill: -1, layer: -1, contact: 0 }, narrow), aspect);
        const [x, y] = roadPoint(STOPS[stop]);
        const a = rad(shot.az);
        return (
          <Word
            key={year}
            text={year}
            turn={a}
            position={[x - Math.sin(a) * BEHIND, y + (narrow ? 1.7 : 2.45), -STOPS[stop] - Math.cos(a) * BEHIND]}
            width={widthAt(shot.dist + BEHIND, narrow ? 0.72 : 0.44)}
            show={() => (1 - smooth(Math.abs(live.aboutNow.road - stop), 0.22, 0.45)) * smooth(live.about, 0.7, 1)}
          />
        );
      })}
    </>
  );
}
