/**
 * Bottom status strip: specimen, save state, FPS. No MIDI.
 */

export function createStatusBar({
  specimenEl = document.getElementById("status-specimen"),
  saveEl = document.getElementById("status-save"),
  fpsEl = document.getElementById("status-fps"),
  getSpecimenLabel = () => document.getElementById("specimen-label")?.textContent || "Untitled",
  isDirty = () => false,
} = {}) {
  let frames = 0;
  let last = performance.now();
  let fps = 0;

  function refreshMeta() {
    const raw = String(getSpecimenLabel() || "").replace(/^specimen:\s*/i, "");
    const dirty = Boolean(isDirty()) || raw.endsWith("*");
    const name = raw.replace(/\*$/, "").replace(/^no name$/i, "Untitled") || "Untitled";
    if (specimenEl) specimenEl.textContent = `specimen: ${name}`;
    if (saveEl) {
      saveEl.textContent = dirty ? "Unsaved" : "Saved";
      saveEl.classList.toggle("is-dirty", dirty);
    }
  }

  function tick(now = performance.now()) {
    frames += 1;
    const elapsed = now - last;
    if (elapsed >= 500) {
      fps = Math.round((frames * 1000) / elapsed);
      frames = 0;
      last = now;
      if (fpsEl) fpsEl.textContent = `${fps} fps`;
      refreshMeta();
    }
  }

  refreshMeta();
  return { tick, refresh: refreshMeta };
}
