import test from "node:test";
import assert from "node:assert/strict";
import { skillCategories } from "../../content/skills.ts";
import { COUNT, createFormation } from "./formations.ts";
import { END, ROW, SWARM, aboutPose, categoryBlocks, layerBlocks, openBlocks, roadAt, roadBlocks, roadPoint, swarmShapes } from "./road.ts";

const ok = (f: { pos: Float32Array; quat: Float32Array; scale: Float32Array }) =>
  f.pos.every(Number.isFinite) && f.quat.every(Number.isFinite) && f.scale.every((s) => Number.isFinite(s) && s >= 0);

test("the road is always whole around the visitor", () => {
  const out = createFormation();
  for (let s = 6; s < END - 14; s += 0.7) {
    roadBlocks(out, s);
    assert.ok(ok(out));
    // Every slab position from just behind to just ahead of the visitor is filled once per lane.
    const filled = new Set<number>();
    for (let i = 0; i < COUNT; i++) if (out.scale[i] > 0.5) filled.add(Math.round(-out.pos[i * 3 + 2] / ROW));
    for (let k = Math.ceil((s - 5) / ROW); k <= Math.floor((s + 5) / ROW); k++) assert.ok(filled.has(k), `gap at ${k}, s=${s}`);
  }
});

test("blocks jump from the back of the road to the front only while invisible", () => {
  const a = createFormation(), b = createFormation();
  for (let s = 4; s < END - 14; s += 0.05) {
    roadBlocks(a, s);
    roadBlocks(b, s + 0.05);
    for (let i = 0; i < COUNT; i++) {
      const moved = Math.hypot(...[0, 1, 2].map((k) => a.pos[i * 3 + k] - b.pos[i * 3 + k]));
      if (moved > 1) assert.ok(a.scale[i] < 0.02 && b.scale[i] < 0.02, `block ${i} teleports at ${s}`);
    }
  }
});

test("progress maps to stations in order and ends at the cube", () => {
  let prev = -Infinity;
  for (let r = 0; r <= 5; r += 0.05) { const s = roadAt(r); assert.ok(s >= prev); prev = s; }
  assert.equal(roadAt(5), END);
});

test("each category puts exactly its own blocks on show, apart from each other", () => {
  let first = 0;
  skillCategories.forEach((c, k) => {
    const out = createFormation(), dim = new Float32Array(COUNT);
    categoryBlocks(out, dim, k);
    assert.ok(ok(out));
    const shown = [...dim.keys()].filter((i) => dim[i] === 1);
    assert.deepEqual(shown, c.skills.map((_, n) => first + n));
    for (const i of shown) for (const j of shown) if (i < j) {
      assert.ok(Math.hypot(...[0, 1, 2].map((n) => out.pos[i * 3 + n] - out.pos[j * 3 + n])) > 0.7);
    }
    first += c.skills.length;
  });
});

test("layers and the open cube are finite, and one layer is lit at a time", () => {
  for (let k = 0; k < 4; k++) {
    const out = createFormation(), dim = new Float32Array(COUNT);
    layerBlocks(out, dim, k);
    assert.ok(ok(out));
    assert.equal(dim.filter((v) => v === 1).length, 16);
  }
  const out = createFormation();
  openBlocks(out);
  assert.ok(ok(out));
});

test("every swarm shape places all pieces", () => {
  const shapes = swarmShapes();
  assert.equal(shapes.length, 4);
  for (const s of shapes) {
    assert.equal(s.pos.length, SWARM * 3);
    assert.ok(s.pos.every(Number.isFinite) && s.scale.every((v) => v > 0));
  }
});

test("the About camera moves without jumps", () => {
  for (const narrow of [false, true]) {
    let prev = aboutPose({ road: 0, skill: -1, layer: -1, contact: 0 }, narrow);
    for (let r = 0; r <= 5; r += 0.01) {
      const cur = aboutPose({ road: r, skill: -1, layer: -1, contact: 0 }, narrow);
      assert.ok(Math.hypot(...cur.look.map((v, k) => v - prev.look[k])) < 0.6, `jump at ${r}`);
      prev = cur;
    }
  }
  assert.ok(Math.abs(roadPoint(10)[2] + 10) < 1e-9);
});
