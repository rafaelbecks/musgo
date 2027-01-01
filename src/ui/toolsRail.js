/**
 * Vertical icon rail for the inspector. Drives the hidden Tweakpane tabs.
 */

import { iconSvg } from "./icons.js";
import { t } from "../i18n.js";

export const INSPECTOR_SECTIONS = [
  { id: "morphogenesis", icon: "morphogenesis" },
  { id: "material", icon: "material" },
  { id: "deform", icon: "deform" },
  { id: "modulate", icon: "modulate" },
  { id: "world", icon: "world" },
  { id: "render", icon: "render" },
];

export function sectionLabel(section) {
  return t(`section.${section.id}`);
}

export function createToolsRail({
  root = document.getElementById("tools-rail"),
  paneRoot = document.getElementById("tools-scroll"),
  sections = INSPECTOR_SECTIONS,
} = {}) {
  if (!root) return { refresh() {}, select() {}, relabel() {} };

  root.replaceChildren();
  const buttons = [];

  function tabButtons() {
    if (!paneRoot) return [];
    const buttons = [
      ...paneRoot.querySelectorAll(
        ".tp-tabv_t .tp-tbiv_b, .tp-tabv_t > button, .tp-tbiv_t > button, .tp-tabv_ti, .tp-tbiv_ti"
      ),
    ];
    if (buttons.length) return buttons;
    return [...paneRoot.querySelectorAll(".tp-tabv_t button, .tp-tbiv_b")];
  }

  function selectedIndex() {
    const tabs = tabButtons();
    const i = tabs.findIndex((btn) => {
      const item = btn.closest(".tp-tbiv, .tp-tabv_t");
      return (
        btn.getAttribute("aria-selected") === "true" ||
        btn.classList.contains("tp-v-sel") ||
        item?.classList.contains("tp-tbiv-sel")
      );
    });
    return i < 0 ? 0 : i;
  }

  function refresh() {
    const active = selectedIndex();
    buttons.forEach((btn, i) => {
      const on = i === active;
      btn.classList.toggle("is-active", on);
      btn.setAttribute("aria-selected", on ? "true" : "false");
    });
  }

  function select(index) {
    const tabs = tabButtons();
    tabs[index]?.click();
    refresh();
  }

  function relabel() {
    buttons.forEach((btn, i) => {
      const label = sectionLabel(sections[i]);
      btn.title = label;
      btn.setAttribute("aria-label", label);
      const labelEl = btn.querySelector(".tools-rail__label");
      if (labelEl) labelEl.textContent = label;
    });
  }

  sections.forEach((section, index) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "tools-rail__btn";
    btn.dataset.section = section.id;
    const label = sectionLabel(section);
    btn.title = label;
    btn.setAttribute("aria-label", label);
    btn.setAttribute("role", "tab");
    btn.innerHTML = `
      ${iconSvg(section.icon)}
      <span class="tools-rail__label">${label}</span>
    `;
    btn.addEventListener("click", () => select(index));
    root.appendChild(btn);
    buttons.push(btn);
  });

  refresh();
  return { refresh, select, relabel };
}
