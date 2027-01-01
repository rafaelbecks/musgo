/**
 * Keyboard shortcuts reference.
 */

import { subscribeLocale, t } from "../i18n.js";

const CLOSE_ICON_SVG = `
<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
  <line x1="18" y1="6" x2="6" y2="18" />
  <line x1="6" y1="6" x2="18" y2="18" />
</svg>
`.trim();

const ROWS = [
  ["Space", "shortcuts.space"],
  ["⌘N", "shortcuts.new"],
  ["⌘O", "shortcuts.open"],
  ["⌘S", "shortcuts.save"],
  ["⌘Z / ⇧⌘Z", "shortcuts.undo"],
  ["⌃I", "shortcuts.showcase"],
  ["T", "shortcuts.technicalDrawing"],
  ["L", "shortcuts.waterLight"],
  ["[ / ]", "shortcuts.brushSize"],
  ["Shift + [ / ]", "shortcuts.brushStrength"],
  ["Option + [ / ]", "shortcuts.brushDetail"],
  ["X / Y / Z", "shortcuts.symmetry"],
  ["Shift", "shortcuts.negative"],
];

function rowsHtml() {
  return ROWS.map(
    ([keys, key]) =>
      `<div class="shortcuts-modal__row"><dt>${keys}</dt><dd>${t(key)}</dd></div>`
  ).join("");
}

export function createShortcutsModal() {
  const modal = document.createElement("div");
  modal.id = "shortcuts-modal";
  modal.className = "help-modal shortcuts-modal";
  modal.setAttribute("role", "dialog");
  modal.setAttribute("aria-modal", "true");
  modal.setAttribute("aria-labelledby", "shortcuts-modal-title");
  modal.hidden = true;
  modal.innerHTML = `
    <div class="help-modal__content shortcuts-modal__content">
      <header class="help-modal__header">
        <h2 id="shortcuts-modal-title">${t("shortcuts.title")}</h2>
        <button type="button" class="help-modal__close" title="${t("close")}" aria-label="${t("close")}">
          ${CLOSE_ICON_SVG}
        </button>
      </header>
      <div class="help-modal__body">
        <dl class="shortcuts-modal__list">
          ${rowsHtml()}
        </dl>
      </div>
    </div>
  `;
  document.body.appendChild(modal);

  const closeBtn = modal.querySelector(".help-modal__close");
  let open = false;

  function show() {
    open = true;
    modal.hidden = false;
    modal.classList.add("is-open");
    document.body.classList.add("help-modal-open");
    closeBtn.focus();
  }

  function hide() {
    open = false;
    modal.classList.remove("is-open");
    modal.hidden = true;
    document.body.classList.remove("help-modal-open");
  }

  function onKeyDown(ev) {
    if (!open) return;
    if (ev.key === "Escape") {
      ev.preventDefault();
      hide();
    }
  }

  closeBtn.addEventListener("click", hide);
  modal.addEventListener("click", (ev) => {
    if (ev.target === modal) hide();
  });
  window.addEventListener("keydown", onKeyDown);

  function relabel() {
    const title = modal.querySelector("#shortcuts-modal-title");
    if (title) title.textContent = t("shortcuts.title");
    closeBtn.title = t("close");
    closeBtn.setAttribute("aria-label", t("close"));
    const list = modal.querySelector(".shortcuts-modal__list");
    if (list) list.innerHTML = rowsHtml();
  }

  const unsubscribe = subscribeLocale(relabel);

  return {
    open: show,
    close: hide,
    destroy() {
      unsubscribe();
      window.removeEventListener("keydown", onKeyDown);
      modal.remove();
    },
  };
}
