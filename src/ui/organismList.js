/**
 * Left-hand organism list. Selecting a row selects that scene object and
 * the morph inspector on the right follows the active organism.
 */

import { iconElement } from "./icons.js";
import { subscribeLocale, t } from "../i18n.js";
export function createOrganismList({ morphSystem }) {
  const app = document.getElementById("app");
  const root = document.getElementById("outliner");
  const list = document.getElementById("outliner-list");
  const add = document.getElementById("outliner-add");
  const output = document.body.classList.contains("is-output");
  let editingKey = null;

  function icon(name) {
    return iconElement(name);
  }

  function iconButton(iconName, label) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "outliner__icon-btn";
    button.title = label;
    button.setAttribute("aria-label", label);
    button.append(icon(iconName));
    button.addEventListener("click", (event) => event.stopPropagation());
    return button;
  }

  function startRename(item, row) {
    if (!row || editingKey) return;
    editingKey = item.key;
    morphSystem.selectOutlinerKey?.(item.key);
    const nameEl = row.querySelector(".outliner__name");
    if (!nameEl) {
      editingKey = null;
      return;
    }
    const input = document.createElement("input");
    input.type = "text";
    input.className = "outliner__rename";
    input.value = item.name || "";
    input.maxLength = 80;
    input.setAttribute("aria-label", t("outliner.name"));
    input.spellcheck = false;
    nameEl.replaceWith(input);
    input.focus();
    input.select();

    let closed = false;
    const finish = (commit) => {
      if (closed) return;
      closed = true;
      const next = input.value.trim();
      editingKey = null;
      if (commit && next && next !== item.name) morphSystem.renameOutlinerKey?.(item.key, next);
      else refresh();
    };
    input.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        input.blur();
      } else if (event.key === "Escape") {
        event.preventDefault();
        finish(false);
      }
    });
    input.addEventListener("blur", () => finish(true));
  }

  function refresh() {
    if (!root || !list || output) return;
    if (editingKey) return;
    const state = morphSystem.getOutlinerState?.() ?? { visible: false, items: [] };
    const show = Boolean(state.visible);
    app?.classList.toggle("has-outliner", show);
    root.hidden = !show;
    if (!show) {
      list.replaceChildren();
      return;
    }
    const fragment = document.createDocumentFragment();
    for (const item of state.items) {
      const row = document.createElement("div");
      row.className = "outliner__item";
      if (item.selected) row.classList.add("is-selected");
      row.dataset.key = item.key;
      row.setAttribute("role", "option");
      row.setAttribute("aria-selected", item.selected ? "true" : "false");
      row.tabIndex = -1;

      const label = document.createElement("span");
      label.className = "outliner__name";
      label.textContent = item.name || t("outliner.fallback");
      label.title = item.name || t("outliner.fallback");

      const actions = document.createElement("span");
      actions.className = "outliner__actions";

      const pencil = iconButton("pencil", t("outliner.rename"));
      pencil.addEventListener("click", () => startRename(item, row));

      const move = iconButton("move-3d", t("outliner.move"));
      move.classList.toggle("is-on", Boolean(item.moving));
      move.setAttribute("aria-pressed", item.moving ? "true" : "false");
      move.addEventListener("click", () => morphSystem.toggleMoveForKey?.(item.key));

      const remove = iconButton("trash-2", t("outliner.delete"));
      const canDelete = state.items.length > 1;
      remove.disabled = !canDelete;
      if (!canDelete) remove.title = t("outliner.keepOne");
      remove.addEventListener("click", () => {
        if (!canDelete) return;
        const name = item.name || t("outliner.fallback");
        const ok = window.confirm(t("outliner.confirmDelete", { name }));
        if (!ok) return;
        editingKey = null;
        morphSystem.deleteOutlinerKey?.(item.key);
      });

      actions.append(pencil, move, remove);
      row.append(icon("box"), label, actions);
      row.addEventListener("click", () => morphSystem.selectOutlinerKey?.(item.key));
      fragment.append(row);
    }
    list.replaceChildren(fragment);
  }

  add?.addEventListener("click", () => {
    morphSystem.addComposeInstance?.();
  });

  morphSystem.setOutlinerListener?.(refresh);
  subscribeLocale(() => refresh());
  return { refresh };
}
