import { Pane } from "tweakpane";
import * as TweakpaneLatexPlugin from "tweakpane-latex";
import { morphParams } from "../morphogenesis/morphParams.js";
import {
  buildTechnicalDrawingFormula,
  formulaStamp,
} from "../scene/technicalDrawingFormula.js";
import { t } from "../i18n.js";

export function createTechnicalDrawingPanel({
  container,
  drawing,
  morphSystem,
} = {}) {
  if (!container || !drawing) {
    return { setVisible() {}, refresh() {}, refreshFormula() {}, destroy() {} };
  }

  const pane = new Pane({ container, title: "Technical drawing" });
  pane.registerPlugin(TweakpaneLatexPlugin);
  const state = drawing.params;

  pane.addBinding(state, "background", { label: "background" }).on("change", (ev) => {
    drawing.setParam("background", ev.value);
  });
  pane.addBinding(state, "lineColor", { label: "line colour" }).on("change", (ev) => {
    drawing.setParam("lineColor", ev.value);
  });
  pane.addBinding(state, "drawThrough", { label: "draw through" }).on("change", (ev) => {
    drawing.setParam("drawThrough", ev.value);
    hiddenBinding.hidden = !ev.value;
  });
  const hiddenBinding = pane.addBinding(state, "hiddenColor", { label: "hidden colour" }).on("change", (ev) => {
    drawing.setParam("hiddenColor", ev.value);
  });
  hiddenBinding.hidden = !state.drawThrough;

  pane.addBinding(state, "edges", {
    label: "edges",
    options: { Mesh: "mesh", Crease: "crease" },
  }).on("change", (ev) => {
    drawing.setParam("edges", ev.value);
    creaseBinding.hidden = ev.value !== "crease";
  });
  const creaseBinding = pane.addBinding(state, "creaseAngle", {
    label: "crease angle",
    min: 1,
    max: 80,
    step: 1,
  }).on("change", (ev) => {
    drawing.setParam("creaseAngle", ev.value);
  });
  creaseBinding.hidden = state.edges !== "crease";

  pane.addBinding(state, "includeIntersections", { label: "intersections" }).on("change", (ev) => {
    drawing.setParam("includeIntersections", ev.value);
  });

  const exportButton = pane.addButton({ title: "Export SVG" });
  exportButton.on("click", () => {
    if (drawing.isExporting?.()) return;
    exportButton.disabled = true;
    drawing
      .exportSvg()
      .catch((err) => {
        console.error("[technical-drawing] SVG export failed", err);
        window.alert(err?.message || t("alert.svgExport"));
      })
      .finally(() => {
        exportButton.disabled = false;
      });
  });

  const formulaFolder = pane.addFolder({ title: "Formula", expanded: true });
  let formulaBlade = null;
  let lastStamp = "";

  const copyButton = formulaFolder.addButton({ title: "Copy LaTeX" });
  copyButton.on("click", () => {
    const text = currentFormula().latex;
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.left = "-9999px";
    document.body.appendChild(area);
    area.select();
    const copied = document.execCommand("copy");
    area.remove();
    const markCopied = () => {
      copyButton.title = "Copied";
      window.setTimeout(() => {
        copyButton.title = "Copy LaTeX";
      }, 1200);
    };
    if (copied) {
      markCopied();
      return;
    }
    navigator.clipboard?.writeText(text).then(markCopied).catch((err) => {
      console.error("[technical-drawing] copy LaTeX failed", err);
    });
  });

  function currentFormula() {
    return buildTechnicalDrawingFormula({
      params: morphParams,
      noiseMix: morphSystem?.getNoiseMix?.() ?? 0,
      sculptRevision: morphSystem?.getSculptRevision?.() ?? 0,
    });
  }

  function renderFormula(force = false) {
    const stamp = formulaStamp({
      params: morphParams,
      noiseMix: morphSystem?.getNoiseMix?.() ?? 0,
      sculptRevision: morphSystem?.getSculptRevision?.() ?? 0,
    });
    if (!force && stamp === lastStamp && formulaBlade) return;
    lastStamp = stamp;
    const formula = currentFormula();
    formulaBlade?.dispose();
    formulaBlade = formulaFolder.addBlade({
      view: "latex",
      markdown: true,
      border: true,
      content: formula.markdown,
      latexSettings: { throwOnError: false, strict: false },
    });
  }

  renderFormula(true);

  function setVisible(visible) {
    container.closest("#techdraw-panel")?.toggleAttribute("hidden", !visible);
    document.getElementById("app")?.classList.toggle("has-techdraw", Boolean(visible));
    if (visible) renderFormula(true);
  }

  setVisible(false);

  return {
    setVisible,
    refresh() {
      pane.refresh();
      hiddenBinding.hidden = !state.drawThrough;
      creaseBinding.hidden = state.edges !== "crease";
      renderFormula();
    },
    refreshFormula() {
      renderFormula();
    },
    destroy() {
      pane.dispose();
    },
  };
}
