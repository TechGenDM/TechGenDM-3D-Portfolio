import test from "node:test";
import assert from "node:assert/strict";
import { fitShot, homeShots, sampleShot, shotPosition } from "./camera.ts";

test("shots are ordered and cover the whole scroll", () => {
  for (const narrow of [false, true]) {
    const s = homeShots(narrow);
    assert.equal(s[0].p, 0);
    assert.equal(s.at(-1)!.p, 1);
    for (let i = 1; i < s.length; i++) assert.ok(s[i].p > s[i - 1].p);
  }
});

test("sampling hits each keyframe and never jumps", () => {
  const s = homeShots(false);
  for (const k of s) assert.ok(Math.abs(sampleShot(s, k.p).dist - k.dist) < 1e-6);
  let prev = shotPosition(sampleShot(s, 0));
  for (let p = 0; p <= 1; p += 0.001) {
    const cur = shotPosition(sampleShot(s, p));
    assert.ok(Math.hypot(cur[0] - prev[0], cur[1] - prev[1], cur[2] - prev[2]) < 0.2);
    prev = cur;
  }
});

test("out of range progress clamps", () => {
  const s = homeShots(false);
  assert.deepEqual(sampleShot(s, -1), sampleShot(s, 0));
  assert.deepEqual(sampleShot(s, 2), sampleShot(s, 1));
});

test("the camera never goes below the floor", () => {
  for (const narrow of [false, true]) for (let p = 0; p <= 1; p += 0.01) {
    assert.ok(shotPosition(sampleShot(homeShots(narrow), p))[1] > -1.6);
  }
});

test("squarer windows step back so the cube takes the same share of the width", () => {
  const shot = sampleShot(homeShots(false), 0.68);
  const share = (aspect: number) => 1 / (fitShot(shot, aspect).dist * aspect);
  assert.deepEqual(fitShot(shot, 1.6), shot);
  assert.deepEqual(fitShot(shot, 2.4), shot);
  assert.ok(Math.abs(share(1.33) - share(1.6)) < 1e-9);
  assert.equal(fitShot(shot, 0.46).dist, shot.dist);
});
