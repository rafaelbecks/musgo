/**
 * Bottom status strip: specimen, save state, FPS. No MIDI.
 */

import { t } from "../i18n.js";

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
    const raw = String(getSpecimenLabel() || "")
      .replace(/^specimen:\s*/i, "")
      .replace(/^espécimen:\s*/i, "");
    const dirty = Boolean(isDirty()) || raw.endsWith("*");
    const untitled = raw.replace(/\*$/, "").replace(/^no name$/i, "").replace(/^sin nombre$/i, "");
    const name = untitled && untitled.toLowerCase() !== "untitled" ? untitled : t("untitled");
    if (specimenEl) specimenEl.textContent = `${t("specimen")}: ${name}`;
    if (saveEl) {
      saveEl.textContent = dirty ? t("unsaved") : t("saved");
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
      if (fpsEl) fpsEl.textContent = `${fps} ${t("fps")}`;
      refreshMeta();
    }
  }

  refreshMeta();
  return { tick, refresh: refreshMeta };
}
