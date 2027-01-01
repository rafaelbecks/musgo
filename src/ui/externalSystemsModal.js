/**
 * External systems modal: MIDI now, with placeholders for future I/O.
 */

import { subscribeLocale, t } from "../i18n.js";

const CLOSE_ICON_SVG = `
<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
  <line x1="18" y1="6" x2="6" y2="18" />
  <line x1="6" y1="6" x2="18" y2="18" />
</svg>
`.trim();

const TABS = [
  { id: "midi", label: "MIDI" },
  { id: "osc", label: "OSC" },
  { id: "syphon", label: "Syphon" },
  { id: "websocket", label: "WebSocket" },
];

const PLACEHOLDER_KEYS = {
  osc: "external.osc",
  syphon: "external.syphon",
  websocket: "external.websocket",
};

export function createExternalSystemsModal() {
  const modal = document.createElement("div");
  modal.id = "external-systems-modal";
  modal.className = "help-modal external-systems-modal";
  modal.setAttribute("role", "dialog");
  modal.setAttribute("aria-modal", "true");
  modal.setAttribute("aria-labelledby", "external-systems-title");
  modal.hidden = true;
  modal.innerHTML = `
    <div class="help-modal__content external-systems-modal__content">
      <header class="help-modal__header">
        <h2 id="external-systems-title">${t("external.title")}</h2>
        <button type="button" class="help-modal__close" title="${t("close")}" aria-label="${t("close")}">
          ${CLOSE_ICON_SVG}
        </button>
      </header>
      <nav class="external-systems-modal__tabs" role="tablist">
        ${TABS.map(
          (tab, i) =>
            `<button type="button" class="external-systems-modal__tab${i === 0 ? " is-active" : ""}" role="tab" data-tab="${tab.id}" aria-selected="${i === 0 ? "true" : "false"}">${tab.label}</button>`
        ).join("")}
      </nav>
      <div class="help-modal__body external-systems-modal__body">
        <div class="external-systems-modal__panel" data-panel="midi">
          <div id="external-midi-host"></div>
        </div>
        ${TABS.filter((tab) => tab.id !== "midi")
          .map(
            (tab) => `
          <div class="external-systems-modal__panel" data-panel="${tab.id}" hidden>
            <p class="external-systems-modal__soon">${t(PLACEHOLDER_KEYS[tab.id])}</p>
          </div>`
          )
          .join("")}
      </div>
    </div>
  `;
  document.body.appendChild(modal);

  const closeBtn = modal.querySelector(".help-modal__close");
  const tabs = [...modal.querySelectorAll(".external-systems-modal__tab")];
  const panels = [...modal.querySelectorAll(".external-systems-modal__panel")];
  let open = false;

  function showTab(id) {
    tabs.forEach((tab) => {
      const on = tab.dataset.tab === id;
      tab.classList.toggle("is-active", on);
      tab.setAttribute("aria-selected", on ? "true" : "false");
    });
    panels.forEach((panel) => {
      panel.hidden = panel.dataset.panel !== id;
    });
  }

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

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => showTab(tab.dataset.tab));
  });
  closeBtn.addEventListener("click", hide);
  modal.addEventListener("click", (ev) => {
    if (ev.target === modal) hide();
  });
  window.addEventListener("keydown", onKeyDown);

  function relabel() {
    const title = modal.querySelector("#external-systems-title");
    if (title) title.textContent = t("external.title");
    closeBtn.title = t("close");
    closeBtn.setAttribute("aria-label", t("close"));
    for (const [id, key] of Object.entries(PLACEHOLDER_KEYS)) {
      const el = modal.querySelector(`[data-panel="${id}"] .external-systems-modal__soon`);
      if (el) el.textContent = t(key);
    }
  }

  const unsubscribe = subscribeLocale(relabel);

  return {
    open: show,
    close: hide,
    midiHost: modal.querySelector("#external-midi-host"),
    destroy() {
      unsubscribe();
      window.removeEventListener("keydown", onKeyDown);
      modal.remove();
      document.body.classList.remove("help-modal-open");
    },
  };
}
