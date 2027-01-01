/**
 * Primitive picker: Shapes / Systems tabs over a grid of pre-rendered
 * thumbnails (assets/primitives/<id>.webp), plus an Import tab for models.
 */
import { SHAPE_CATEGORY, SHAPE_LABELS, shapesInCategory } from "../morphogenesis/morphParams.js";
import { MODEL_FORMATS, isModelFile, pickModelFile } from "./modelFilePicker.js";
import { subscribeLocale, t } from "../i18n.js";

const THUMB_BASE = "./assets/primitives/";
const COLLECTION_KEY = "musgo.modelCollection";

const TABS = [
  { id: "shapes", labelKey: "primitives.shapes" },
  { id: "systems", labelKey: "primitives.systems" },
  { id: "import", labelKey: "primitives.import" },
];

const CLOSE_ICON_SVG = `
<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
  <line x1="18" y1="6" x2="6" y2="18" />
  <line x1="6" y1="6" x2="18" y2="18" />
</svg>
`.trim();

const UPLOAD_ICON_SVG = `
<svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">
  <path d="M12 16V4" />
  <path d="M7 9l5-5 5 5" />
  <path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" />
</svg>
`.trim();

function readCollectionFlag() {
  try {
    return localStorage.getItem(COLLECTION_KEY) === "1";
  } catch {
    return false;
  }
}

export function createPrimitiveWizard({ onSelect, onImport } = {}) {
  const modal = document.createElement("div");
  modal.className = "help-modal primitive-wizard";
  modal.setAttribute("role", "dialog");
  modal.setAttribute("aria-modal", "true");
  modal.setAttribute("aria-labelledby", "primitive-wizard-title");
  modal.hidden = true;
  modal.innerHTML = `
    <div class="help-modal__content primitive-wizard__content">
      <header class="help-modal__header">
        <h2 id="primitive-wizard-title">${t("primitives.title")}</h2>
        <button type="button" class="help-modal__close" title="${t("close")}" aria-label="${t("close")}">
          ${CLOSE_ICON_SVG}
        </button>
      </header>
      <nav class="primitive-wizard__tabs" role="tablist">
        ${TABS.map(
          (tab) =>
            `<button type="button" class="primitive-wizard__tab" role="tab" data-tab="${tab.id}">${t(tab.labelKey)}</button>`
        ).join("")}
      </nav>
      <div class="help-modal__body primitive-wizard__body">
        <div class="primitive-wizard__grid" role="tabpanel"></div>
        <div class="primitive-wizard__import" role="tabpanel" hidden>
          <div class="primitive-wizard__drop">
            ${UPLOAD_ICON_SVG}
            <span class="primitive-wizard__drop-title">${t("primitives.drop")}</span>
            <span class="primitive-wizard__drop-formats">${Object.values(MODEL_FORMATS)
              .map((f) => f.extension)
              .join(" · ")}</span>
            <button type="button" class="primitive-wizard__browse">${t("primitives.choose")}</button>
          </div>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(modal);

  const closeBtn = modal.querySelector(".help-modal__close");
  const grid = modal.querySelector(".primitive-wizard__grid");
  const importPanel = modal.querySelector(".primitive-wizard__import");
  const dropZone = modal.querySelector(".primitive-wizard__drop");
  const browseBtn = modal.querySelector(".primitive-wizard__browse");
  const tabButtons = [...modal.querySelectorAll(".primitive-wizard__tab")];
  let activeTab = "systems";
  let isOpen = false;
  let currentId = null;
  let showCollection = readCollectionFlag();

  function card(id) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "primitive-wizard__card";
    btn.classList.toggle("is-current", id === currentId);
    const label = SHAPE_LABELS[id] ?? id;
    btn.innerHTML = `
      <span class="primitive-wizard__thumb">
        <img src="${THUMB_BASE}${id}.webp" alt="" loading="lazy" />
      </span>
      <span class="primitive-wizard__label">${label}</span>
    `;
    btn.querySelector("img").addEventListener("error", (ev) => ev.target.remove());
    btn.addEventListener("click", () => {
      hide();
      onSelect?.(id);
    });
    return btn;
  }

  function renderTab(tabId) {
    activeTab = tabId;
    for (const btn of tabButtons) {
      const active = btn.dataset.tab === tabId;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", String(active));
    }
    const importing = tabId === "import";
    importPanel.hidden = !importing;
    grid.classList.toggle("is-concealed", importing);
    if (importing && grid.childElementCount) return;
    const gridTab = importing ? "systems" : tabId;
    const ids = shapesInCategory(gridTab).filter((id) => showCollection || id !== "model");
    grid.replaceChildren(...ids.map(card));
  }

  function show(current = null) {
    currentId = current;
    if (current && SHAPE_CATEGORY[current]) activeTab = SHAPE_CATEGORY[current];
    isOpen = true;
    modal.hidden = false;
    modal.classList.add("is-open");
    renderTab(activeTab);
  }

  function hide() {
    isOpen = false;
    modal.classList.remove("is-open");
    modal.hidden = true;
  }

  async function importFile(file) {
    if (!isModelFile(file)) {
      window.alert(t("primitives.chooseModel"));
      return;
    }
    hide();
    try {
      await onImport?.(file);
    } catch (err) {
      console.error("[primitives] model import failed", err);
      window.alert(err?.message || t("alert.importModel"));
    }
  }

  function toggleCollection() {
    showCollection = !showCollection;
    try {
      localStorage.setItem(COLLECTION_KEY, showCollection ? "1" : "0");
    } catch {
      /* storage unavailable */
    }
    if (isOpen) renderTab(activeTab);
    return showCollection;
  }

  function onKeyDown(ev) {
    if (isOpen && ev.key === "Escape") {
      ev.preventDefault();
      hide();
    }
  }

  for (const btn of tabButtons) {
    btn.addEventListener("click", () => renderTab(btn.dataset.tab));
  }
  closeBtn.addEventListener("click", hide);
  modal.addEventListener("click", (ev) => {
    if (ev.target === modal) hide();
  });
  browseBtn.addEventListener("click", async () => {
    try {
      await importFile(await pickModelFile());
    } catch (err) {
      if (err?.message !== "File picker cancelled." && err?.message !== "No file selected.") {
        window.alert(err?.message || t("alert.importModel"));
      }
    }
  });
  dropZone.addEventListener("dragover", (ev) => {
    ev.preventDefault();
    dropZone.classList.add("is-over");
  });
  dropZone.addEventListener("dragleave", () => dropZone.classList.remove("is-over"));
  dropZone.addEventListener("drop", (ev) => {
    ev.preventDefault();
    dropZone.classList.remove("is-over");
    const file = ev.dataTransfer?.files?.[0];
    if (file) void importFile(file);
  });
  window.addEventListener("keydown", onKeyDown);

  function relabel() {
    const title = modal.querySelector("#primitive-wizard-title");
    if (title) title.textContent = t("primitives.title");
    closeBtn.title = t("close");
    closeBtn.setAttribute("aria-label", t("close"));
    for (const btn of tabButtons) {
      const tab = TABS.find((entry) => entry.id === btn.dataset.tab);
      if (tab) btn.textContent = t(tab.labelKey);
    }
    const dropTitle = modal.querySelector(".primitive-wizard__drop-title");
    if (dropTitle) dropTitle.textContent = t("primitives.drop");
    browseBtn.textContent = t("primitives.choose");
  }

  subscribeLocale(relabel);

  return { open: show, close: hide, isOpen: () => isOpen, toggleCollection };
}
