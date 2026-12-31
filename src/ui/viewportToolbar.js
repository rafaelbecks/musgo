/**
 * Compact viewport toolbar: select / sculpt modes and display toggles.
 */

import { iconSvg } from "./icons.js";

function iconButton({ id, label, icon, pressed = false }) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "viewport-toolbar__btn";
  btn.dataset.tool = id;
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
  if (!root) return { refresh() {} };

  root.replaceChildren();

  const selectBtn = iconButton({
    id: "select",
    label: "Select",
    icon: "select",
    pressed: true,
  });
  const sculptBtn = iconButton({
    id: "sculpt",
    label: "Sculpt",
    icon: "sculpt",
  });
  const wireBtn = iconButton({
    id: "wireframe",
    label: "Wireframe",
    icon: "wireframe",
  });
  const gridBtn = iconButton({
    id: "grid",
    label: "Grid",
    icon: "grid",
  });
  const axesBtn = iconButton({
    id: "axes",
    label: "Axes",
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
  return { refresh };
}
