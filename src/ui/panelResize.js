const STORAGE_KEY = "resonant-torus-panel-sizes-v2";

const LIMITS = {
  toolsWidth: { min: 300, max: 720 },
  outlinerWidth: { min: 180, max: 720 },
};

function loadSaved() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}");
  } catch {
    return {};
  }
}

function saveSizes(sizes) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sizes));
  } catch {
    // ignore quota / private mode
  }
}

function readPxVar(name) {
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return parseFloat(value) || 0;
}

function setPxVar(name, px) {
  document.documentElement.style.setProperty(name, `${Math.round(px)}px`);
}

function beginDrag({ cursor, onMove, onEnd }) {
  const prevCursor = document.body.style.cursor;
  const prevSelect = document.body.style.userSelect;
  document.body.style.cursor = cursor;
  document.body.style.userSelect = "none";

  const move = (ev) => onMove(ev);
  const end = (ev) => {
    document.body.style.cursor = prevCursor;
    document.body.style.userSelect = prevSelect;
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", end);
    window.removeEventListener("pointercancel", end);
    onEnd?.(ev);
  };

  window.addEventListener("pointermove", move);
  window.addEventListener("pointerup", end);
  window.addEventListener("pointercancel", end);
}

function setupWidthResize(handle, {
  cssVar = "--tools-width",
  limits = LIMITS.toolsWidth,
  direction = "leading",
  storageKey = "toolsWidth",
  onResize,
} = {}) {
  const { min, max } = limits;

  handle.addEventListener("pointerdown", (ev) => {
    if (ev.button !== 0) return;
    ev.preventDefault();
    try {
      handle.setPointerCapture(ev.pointerId);
    } catch {
      // Pointer capture needs a real pointer; the drag still tracks window moves.
    }
    handle.classList.add("is-dragging");

    const startX = ev.clientX;
    const startWidth = readPxVar(cssVar);

    beginDrag({
      cursor: "ew-resize",
      onMove: (moveEv) => {
        const delta = direction === "trailing" ? moveEv.clientX - startX : startX - moveEv.clientX;
        const next = Math.min(max, Math.max(min, startWidth + delta));
        setPxVar(cssVar, next);
        onResize?.();
      },
      onEnd: () => {
        handle.classList.remove("is-dragging");
        try {
          handle.releasePointerCapture(ev.pointerId);
        } catch {
          // Capture was never taken.
        }
        saveSizes({ ...loadSaved(), [storageKey]: readPxVar(cssVar) });
      },
    });
  });
}

export function initPanelResize({ onResize } = {}) {
  const saved = loadSaved();
  if (saved.toolsWidth) {
    setPxVar("--tools-width", Math.min(LIMITS.toolsWidth.max, Math.max(LIMITS.toolsWidth.min, saved.toolsWidth)));
  }
  if (saved.outlinerWidth) {
    setPxVar(
      "--outliner-width",
      Math.min(LIMITS.outlinerWidth.max, Math.max(LIMITS.outlinerWidth.min, saved.outlinerWidth))
    );
  }

  const toolsHandle = document.getElementById("tools-resize-handle");
  if (toolsHandle) setupWidthResize(toolsHandle, { onResize });
  const outlinerHandle = document.getElementById("outliner-resize-handle");
  if (outlinerHandle) {
    setupWidthResize(outlinerHandle, {
      cssVar: "--outliner-width",
      limits: LIMITS.outlinerWidth,
      direction: "trailing",
      storageKey: "outlinerWidth",
      onResize,
    });
  }

  window.addEventListener("resize", () => onResize?.());
}
