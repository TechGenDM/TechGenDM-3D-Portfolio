import test from "node:test";
import assert from "node:assert/strict";
import { COUNT, SIZE, createFormation } from "./formations.ts";
import { openness, spiralBlocks, spiralPoint, wrapIndex, workPose } from "./spiral.ts";

test("previous from the first project is the last, next from the last is the first", () => {
  assert.equal(wrapIndex(-1, 52), 51);
  assert.equal(wrapIndex(52, 52), 0);
  assert.equal(wrapIndex(7, 52), 7);
  assert.equal(wrapIndex(0, 0), 0);
});

test("the spiral is finite and its blocks never touch, for any number of projects", () => {
  for (const n of [1, 2, 52, 64, 90]) for (const f of [-1, 0, 0.5, 3, n]) {
    const out = createFormation();
    spiralBlocks(out, f, n);
    assert.ok(out.pos.every(Number.isFinite) && out.quat.every(Number.isFinite) && out.scale.every(Number.isFinite));
    const m = Math.min(n, COUNT);
    for (let i = 0; i < m; i++) for (let j = i + 1; j < m; j++) {
      const d = Math.hypot(...[0, 1, 2].map((k) => out.pos[i * 3 + k] - out.pos[j * 3 + k]));
      assert.ok(d > SIZE * 1.2, `n=${n} f=${f}: blocks ${i} and ${j} are ${d} apart`);
    }
  }
});

test("the newest project is at the top", () => {
  assert.ok(spiralPoint(0, 52)[1] > spiralPoint(51, 52)[1]);
});

test("only the project in front is open", () => {
  assert.equal(openness(4, 4), 1);
  assert.equal(openness(4.5, 4), 0);
  assert.equal(openness(4.5, 5), 0);
  assert.equal(openness(-1, 0), 0);
});

test("the camera path has no jumps and stays above the floor", () => {
  for (const narrow of [false, true]) {
    let prev = workPose(-1, 52, narrow);
    for (let f = -1; f <= 52; f += 0.01) {
      const cur = workPose(f, 52, narrow);
      assert.ok(Math.hypot(...cur.look.map((v, k) => v - prev.look[k])) < 0.35, `look jumps at ${f}`);
      assert.ok(Math.abs(cur.az - prev.az) < 3 && Math.abs(cur.dist - prev.dist) < 0.4);
      assert.ok(cur.look[1] + Math.sin((cur.el * Math.PI) / 180) * cur.dist > -1.4);
      prev = cur;
    }
  }
});
