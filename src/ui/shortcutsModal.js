/**
 * Keyboard shortcuts reference.
 */

const CLOSE_ICON_SVG = `
<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
  <line x1="18" y1="6" x2="6" y2="18" />
  <line x1="6" y1="6" x2="18" y2="18" />
</svg>
`.trim();

const ROWS = [
  ["Space", "Enter the editor from the splash screen"],
  ["⌘N", "New organism"],
  ["⌘O", "Open organism"],
  ["⌘S", "Save organism"],
  ["⌘Z / ⇧⌘Z", "Undo / redo"],
  ["⌃I", "Showcase mode"],
  ["L", "Set water light from camera"],
  ["[ / ]", "Sculpt brush size"],
  ["Shift + [ / ]", "Sculpt strength"],
  ["Option + [ / ]", "Sculpt detail"],
  ["X / Y / Z", "Sculpt symmetry"],
  ["Shift", "Negative sculpt stroke"],
];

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
        <h2 id="shortcuts-modal-title">Keyboard shortcuts</h2>
        <button type="button" class="help-modal__close" title="Close" aria-label="Close">
          ${CLOSE_ICON_SVG}
        </button>
      </header>
      <div class="help-modal__body">
        <dl class="shortcuts-modal__list">
          ${ROWS.map(
            ([keys, label]) =>
              `<div class="shortcuts-modal__row"><dt>${keys}</dt><dd>${label}</dd></div>`
          ).join("")}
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

  return {
    open: show,
    close: hide,
    destroy() {
      window.removeEventListener("keydown", onKeyDown);
      modal.remove();
    },
  };
}
