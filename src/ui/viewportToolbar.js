/**
 * Compact viewport toolbar: select / sculpt modes and display toggles.
 */

import { iconSvg } from "./icons.js";
import { t } from "../i18n.js";

function iconButton({ id, labelKey, icon, pressed = false }) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "viewport-toolbar__btn";
  btn.dataset.tool = id;
  btn.dataset.labelKey = labelKey;
  const label = t(labelKey);
  btn.title = label;
  btn.setAttribute("aria-label", label);
  btn.setAttribute("aria-pressed", pressed ? "true" : "false");
  btn.innerHTML = iconSvg(icon);
  return btn;
}

export function createViewportToolbar({
  root = document.getElementById("viewport-toolbar"),
  actions = {},
} = {}) {
  if (!root) return { refresh() {}, relabel() {} };

  root.replaceChildren();

  const selectBtn = iconButton({
    id: "select",
    labelKey: "tool.select",
    icon: "select",
    pressed: true,
  });
  const sculptBtn = iconButton({
    id: "sculpt",
    labelKey: "tool.sculpt",
    icon: "sculpt",
  });
  const wireBtn = iconButton({
    id: "wireframe",
    labelKey: "tool.wireframe",
    icon: "wireframe",
  });
  const gridBtn = iconButton({
    id: "grid",
    labelKey: "tool.grid",
    icon: "grid",
  });
  const axesBtn = iconButton({
    id: "axes",
    labelKey: "tool.axes",
    icon: "axes",
  });

  const modeGroup = document.createElement("div");
  modeGroup.className = "viewport-toolbar__group";
  modeGroup.append(selectBtn, sculptBtn);

  const displayGroup = document.createElement("div");
  displayGroup.className = "viewport-toolbar__group";
  displayGroup.append(wireBtn, gridBtn, axesBtn);

  root.append(modeGroup, displayGroup);

  function setPressed(btn, on) {
    btn.classList.toggle("is-active", Boolean(on));
    btn.setAttribute("aria-pressed", on ? "true" : "false");
  }

  function refresh() {
    const sculpting = Boolean(actions.isSculpting?.());
    setPressed(selectBtn, !sculpting);
    setPressed(sculptBtn, sculpting);
    setPressed(wireBtn, Boolean(actions.isWireframe?.()));
    setPressed(gridBtn, Boolean(actions.isGrid?.()));
    setPressed(axesBtn, Boolean(actions.isAxes?.()));
  }

  function relabel() {
    root.querySelectorAll("[data-label-key]").forEach((btn) => {
      const label = t(btn.dataset.labelKey);
      btn.title = label;
      btn.setAttribute("aria-label", label);
    });
  }

  selectBtn.addEventListener("click", () => {
    actions.select?.();
    refresh();
  });
  sculptBtn.addEventListener("click", () => {
    actions.sculpt?.();
    refresh();
  });
  wireBtn.addEventListener("click", () => {
    actions.wireframe?.();
    refresh();
  });
  gridBtn.addEventListener("click", () => {
    actions.grid?.();
    refresh();
  });
  axesBtn.addEventListener("click", () => {
    actions.axes?.();
    refresh();
  });

  refresh();
  return { refresh, relabel };
}
