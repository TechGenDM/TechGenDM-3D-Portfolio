import test from "node:test";
import assert from "node:assert/strict";
import { createShiftKey } from "./shift.ts";

const press = (key: string, target: unknown = null, repeat = false) => ({ key, repeat, target }) as never;
const run = (steps: [("down" | "up" | "click"), string, unknown?][]) => {
  let toggles = 0;
  const k = createShiftKey(() => { toggles++; });
  for (const [kind, key, target] of steps) kind === "down" ? k.down(press(key, target)) : kind === "up" ? k.up(press(key, target)) : k.cancel();
  return toggles;
};
const field = { closest: (q: string) => (q.includes("input") ? {} : null) };

test("Shift on its own switches the view, once per press", () => {
  assert.equal(run([["down", "Shift"], ["up", "Shift"]]), 1);
  assert.equal(run([["down", "Shift"], ["down", "Shift"], ["up", "Shift"]]), 1);
});
test("Shift+Tab and capital letters do not", () => {
  assert.equal(run([["down", "Shift"], ["down", "Tab"], ["up", "Tab"], ["up", "Shift"]]), 0);
  assert.equal(run([["down", "Shift"], ["down", "A"], ["up", "Shift"]]), 0);
});
test("Shift held for a click does not", () => assert.equal(run([["down", "Shift"], ["click", ""], ["up", "Shift"]]), 0));
test("typing in a field does not", () => assert.equal(run([["down", "Shift", field], ["up", "Shift", field]]), 0));
