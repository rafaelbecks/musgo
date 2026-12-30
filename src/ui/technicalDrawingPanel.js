import { Pane } from "tweakpane";

export function createTechnicalDrawingPanel({
  container,
  drawing,
} = {}) {
  if (!container || !drawing) {
    return { setVisible() {}, refresh() {}, destroy() {} };
  }

  const pane = new Pane({ container, title: "Technical drawing" });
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
        window.alert(err?.message || "SVG export failed.");
      })
      .finally(() => {
        exportButton.disabled = false;
      });
  });

  function setVisible(visible) {
    container.closest("#techdraw-panel")?.toggleAttribute("hidden", !visible);
    document.getElementById("app")?.classList.toggle("has-techdraw", Boolean(visible));
  }

  setVisible(false);

  return {
    setVisible,
    refresh() {
      pane.refresh();
      hiddenBinding.hidden = !state.drawThrough;
      creaseBinding.hidden = state.edges !== "crease";
    },
    destroy() {
      pane.dispose();
    },
  };
}
