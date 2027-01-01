/**
 * Operator popup for the `?surface=output` viewer. The output page keeps
 * rendering; this only opens, closes, and reflects that window.
 */

import { t } from "../i18n.js";

const POPUP_NAME = "musgo-output";
const POPUP_FEATURES = "popup=yes,width=1280,height=720";

export function createOutputWindow({
  button = document.getElementById("output-pop"),
  onChange = () => {},
} = {}) {
  const icon = button?.querySelector(".ui-icon");
  let outputWindow = null;
  let poll = 0;

  function isOpen() {
    return Boolean(outputWindow && !outputWindow.closed);
  }

  function sync() {
    const open = isOpen();
    if (button) {
      button.setAttribute("aria-pressed", open ? "true" : "false");
      button.title = open ? t("closeOutputWindow") : t("openOutputWindow");
      button.setAttribute(
        "aria-label",
        open ? t("closeOutputWindow") : t("openOutputWindow")
      );
    }
    icon?.classList.toggle("is-filled", open);
    onChange(open);
  }

  function toggle() {
    if (isOpen()) {
      outputWindow.close();
      outputWindow = null;
      sync();
      return;
    }
    const url = new URL(window.location.href);
    url.search = "?surface=output";
    url.hash = "";
    outputWindow = window.open(url.href, POPUP_NAME, POPUP_FEATURES);
    if (!outputWindow) {
      window.alert(t("allowPopups"));
      sync();
      return;
    }
    sync();
  }

  button?.addEventListener("click", (event) => {
    event.stopPropagation();
    toggle();
  });

  poll = window.setInterval(() => {
    if (outputWindow && outputWindow.closed) {
      outputWindow = null;
      sync();
    }
  }, 800);

  sync();

  return {
    toggle,
    isOpen,
    sync,
    destroy() {
      window.clearInterval(poll);
    },
  };
}
