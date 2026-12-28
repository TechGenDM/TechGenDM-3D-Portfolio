import test from "node:test";
import assert from "node:assert/strict";
import {
  COUNT, PITCH, SIZE, blend, cellOf, createFormation, cube, layerDelay, randomDelay, scatter, stagger, twistLayers,
} from "./formations.ts";
import { skills } from "../../content/skills.ts";

const finite = (a: Float32Array) => a.every(Number.isFinite);
const near = (a: number, b: number, eps = 1e-5) => assert.ok(Math.abs(a - b) < eps, `${a} is not close to ${b}`);
const at = (f: { pos: Float32Array }, i: number) => [f.pos[i * 3], f.pos[i * 3 + 1], f.pos[i * 3 + 2]];

test("every formation holds 64 finite transforms with unit rotations", () => {
  for (const f of [cube(), cube(1.9), scatter(7)]) {
    assert.equal(f.pos.length, COUNT * 3);
    assert.equal(f.quat.length, COUNT * 4);
    assert.equal(f.scale.length, COUNT);
    assert.ok(finite(f.pos) && finite(f.quat) && finite(f.scale));
    for (let i = 0; i < COUNT; i++) near(Math.hypot(...f.quat.subarray(i * 4, i * 4 + 4)), 1, 1e-4);
  }
});

test("the cube is centred and no two blocks overlap", () => {
  const f = cube();
  for (let axis = 0; axis < 3; axis++) {
    let sum = 0;
    for (let i = 0; i < COUNT; i++) sum += f.pos[i * 3 + axis];
    near(sum, 0, 1e-4);
  }
  for (let i = 0; i < COUNT; i++) for (let j = i + 1; j < COUNT; j++) {
    const [a, b] = [at(f, i), at(f, j)];
    const gap = Math.max(...a.map((v, k) => Math.abs(v - b[k])));
    assert.ok(gap >= SIZE, `blocks ${i} and ${j} overlap`);
  }
  assert.ok(PITCH > SIZE);
});

test("cells are unique and fill four layers of sixteen", () => {
  const seen = new Set<string>();
  const layers = [0, 0, 0, 0];
  for (let i = 0; i < COUNT; i++) { const c = cellOf(i); seen.add(c.join()); layers[c[1]]++; }
  assert.equal(seen.size, COUNT);
  assert.deepEqual(layers, [16, 16, 16, 16]);
});

test("scatter is repeatable for a seed", () => {
  assert.deepEqual(scatter(3).pos, scatter(3).pos);
  assert.notDeepEqual(scatter(3).pos, scatter(4).pos);
});

test("blend lands exactly on both ends whatever the delay", () => {
  const a = scatter(1), b = cube(), out = createFormation();
  for (const delay of [layerDelay, randomDelay]) {
    blend(out, a, b, 0, delay, 0.4);
    for (let i = 0; i < out.pos.length; i++) near(out.pos[i], a.pos[i]);
    blend(out, a, b, 1, delay, 0.4);
    for (let i = 0; i < out.pos.length; i++) near(out.pos[i], b.pos[i]);
    blend(out, a, b, 0.5, delay, 0.4);
    assert.ok(finite(out.pos) && finite(out.quat));
  }
});

test("stagger stays within 0..1 and finishes lower layers first", () => {
  for (let t = -0.2; t <= 1.2; t += 0.05) for (let i = 0; i < COUNT; i++) {
    const v = stagger(t, layerDelay(i), 0.4);
    assert.ok(v >= 0 && v <= 1);
  }
  assert.ok(stagger(0.5, layerDelay(0), 0.4) > stagger(0.5, layerDelay(63), 0.4));
});

test("a finished twist leaves the cube untouched", () => {
  const f = cube(), before = Float32Array.from(f.pos);
  twistLayers(f, () => 1);
  for (let i = 0; i < before.length; i++) near(f.pos[i], before[i]);
  twistLayers(f, () => 0);
  for (let i = 0; i < COUNT; i++) near(f.pos[i * 3 + 1], before[i * 3 + 1]);
});

test("there are never more skills than blocks", () => {
  assert.ok(skills.length <= COUNT, `${skills.length} skills need more than ${COUNT} blocks`);
  assert.equal(new Set(skills.map((s) => s.name)).size, skills.length);
});
