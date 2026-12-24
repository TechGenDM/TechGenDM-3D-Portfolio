type Key = Pick<KeyboardEvent, "key" | "target">;

/** Calls `toggle` when Shift is pressed and released by itself, never as part of a shortcut or while typing. */
export function createShiftKey(toggle: () => void) {
  let alone = false;
  const typing = (e: Key) => (e.target as Element | null)?.closest?.("input, textarea, select, [contenteditable]") != null;
  return {
    down(e: Key) { alone = e.key === "Shift" && !typing(e); },
    up(e: Key) {
      if (e.key === "Shift" && alone) toggle();
      alone = false;
    },
    cancel() { alone = false; },
  };
}
