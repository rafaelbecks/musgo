import { params } from "./config.js";
import { createSceneSystem } from "./scene.js";
import { createInputSystem } from "./input.js";
import { createMorphSystem } from "./morphogenesis/morphSystem.js";
import { createLoading } from "./ui/loading.js";
import { createToolsPanel } from "./ui/toolsPanel.js";
import { initPanelResize } from "./ui/panelResize.js";
import { morphParams } from "./morphogenesis/morphParams.js";
import { loadFeatures, isExperimental, setExperimental, subscribeFeatures } from "./features.js";
import {
  applyOrganismState,
  ensureOrganismDraftId,
  markOrganismBaseline,
  setOrganismSculptHooks,
  setOrganismLeniaFieldHooks,
  syncOrganismDirty,
} from "./morphogenesis/organismState.js";
import {
  anchorOrganismHistory,
  canRedoOrganism,
  canUndoOrganism,
  isOrganismHistoryReady,
  redoOrganism,
  subscribeOrganismHistory,
  undoOrganism,
} from "./morphogenesis/organismHistory.js";
import { updateMidiSmoothing } from "./midi/midiCamera.js";
import { createHelpModal, createAboutModal } from "./ui/helpModal.js";
import { createExamplesModal } from "./ui/examplesModal.js";
import { createPrimitiveWizard } from "./ui/primitiveWizard.js";
import { createFotogrametriasModal } from "./ui/fotogrametriasModal.js";
import { createAppMenu } from "./ui/appMenu.js";
import { createHistoryModal } from "./ui/historyModal.js";
import { createFpsGraph } from "./ui/fpsGraph.js";
import { createSculptToolbar } from "./ui/sculptToolbar.js";
import { createOrganismList } from "./ui/organismList.js";
import { createOutputWindow } from "./ui/outputWindow.js";
import { createUnderwaterSystem } from "./underwater/underwaterSystem.js";
import { createTechnicalDrawing } from "./scene/technicalDrawing.js";
import { createTechnicalDrawingPanel } from "./ui/technicalDrawingPanel.js";
import { modulationSystem } from "./modulation/modulationSystem.js";
import { resolveModParam } from "./modulation/modulationTargets.js";
import { fetchImportSource, isFetchableSrc } from "./musgoLink.js";
import { createToolsRail } from "./ui/toolsRail.js";
import { createViewportToolbar } from "./ui/viewportToolbar.js";
import { createStatusBar } from "./ui/statusBar.js";
import { createExternalSystemsModal } from "./ui/externalSystemsModal.js";
import { createShortcutsModal } from "./ui/shortcutsModal.js";
import { hasUnsavedOrganismChanges } from "./morphogenesis/organismState.js";
import { setLocale, subscribeLocale, t } from "./i18n.js";

export async function bootApp({
  pendingOrganismFile = null,
  pendingOrganismHandle = null,
  pendingModelFile = null,
  pendingImportSrc = null,
  pendingImportPrompt = false,
} = {}) {
  await loadFeatures();
  if (!isExperimental() && (morphParams.shape === "lenia" || morphParams.shape === "ribs")) {
    morphParams.shape = "torus";
  }

  const loading = createLoading();
  const mount = document.getElementById("viewer-mount");
  const helpModal = createHelpModal();
  const aboutModal = createAboutModal({ showButton: false });

  // Filled after morphSystem exists; VR framing reads the live mesh.
  const focusHooks = { getMesh: () => null };

  const sceneSystem = createSceneSystem({
    mount,
    loading,
    getFocusMesh: () => focusHooks.getMesh(),
  });
  const input = createInputSystem(sceneSystem.camera, sceneSystem.controls);

  const morphUiHooks = { refreshViewer: () => {} };
  const sculptGate = {
    isSculpting: () => false,
    isVisible: () => false,
  };
  const morphSystem = createMorphSystem({
    scene: sceneSystem.scene,
    params,
    loading,
    camera: sceneSystem.camera,
    domElement: sceneSystem.renderer.domElement,
    controls: sceneSystem.controls,
    sculptGate,
    onViewerChange: () => morphUiHooks.refreshViewer(),
  });
  focusHooks.getMesh = () => morphSystem.getAnalysisMesh();
  createOrganismList({ morphSystem });

  setOrganismSculptHooks({
    getRevision: () => morphSystem.getSculptRevision(),
    capture: () => morphSystem.captureSculptSnapshot(),
    getForSave: () => morphSystem.getSculptForSave(),
    apply: (snapshot) => morphSystem.applySculptSnapshot(snapshot),
  });

  setOrganismLeniaFieldHooks({
    getForSave: () => morphSystem.getLeniaFieldForSave?.() ?? null,
    apply: (block) => morphSystem.applyLeniaFieldFromOrganism?.(block) ?? false,
    reset: () => morphSystem.resetLeniaSession?.(),
  });

  const sculptToolbar = createSculptToolbar({
    mount,
    camera: sceneSystem.camera,
    scene: sceneSystem.scene,
    controls: sceneSystem.controls,
    domElement: sceneSystem.renderer.domElement,
    morphSystem,
    getMesh: () => morphSystem.getAnalysisMesh(),
  });
  sculptGate.isSculpting = () => sculptToolbar.isSculpting();
  sculptGate.isVisible = () => sculptToolbar.isVisible();

  const underwaterSystem = createUnderwaterSystem({
    sceneSystem,
    morphSystem,
  });
  const technicalDrawing = createTechnicalDrawing({
    scene: sceneSystem.scene,
    camera: sceneSystem.camera,
    renderer: sceneSystem.renderer,
    morphSystem,
    loading,
  });
  const technicalDrawingPanel = createTechnicalDrawingPanel({
    container: document.getElementById("techdraw-scroll"),
    drawing: technicalDrawing,
    morphSystem,
  });

  function setTechnicalDrawing(on) {
    const next = Boolean(on) && isExperimental();
    technicalDrawing.setActive(next);
    technicalDrawingPanel.setVisible(next);
    sceneSystem.resize();
    appMenu?.refresh();
  }
  initPanelResize({
    onResize: () => {
      sceneSystem.resize();
      underwaterSystem.onResize();
    },
  });

  const externalSystemsModal = createExternalSystemsModal();
  const shortcutsModal = createShortcutsModal();

  const toolsPanel = createToolsPanel({
    container: document.getElementById("tools-scroll"),
    midiContainer: externalSystemsModal.midiHost,
    morphSystem,
    sceneSystem,
    morphUiHooks,
    onPickPrimitive: () => primitiveWizard.open(morphParams.shape),
    onEnvironmentChange: async () => {
      await toolsPanel.applyEnvironment();
    },
    onRefresh: async () => {
      await morphSystem.sync();
      underwaterSystem?.refreshFromMorph();
    },
    underwaterSystem,
  });

  morphSystem.setModulationListener?.(() => toolsPanel.refreshModulation?.());

  await toolsPanel.ready;
  await toolsPanel.applyEnvironment();
  const toolsRail = createToolsRail();
  toolsRail.refresh();

  const examplesModal = createExamplesModal({
    showButton: false,
    onSelectExample: async (file) => {
      try {
        await toolsPanel.loadOrganismFile(file);
        await morphSystem.sync();
        underwaterSystem?.refreshFromMorph();
      } catch (err) {
        console.error("[examples] load failed", err);
        window.alert(err?.message || t("alert.loadExample"));
      }
    },
  });

  const primitiveWizard = createPrimitiveWizard({
    onSelect: async (shape) => {
      await toolsPanel.selectShape(shape);
      underwaterSystem?.refreshFromMorph();
    },
    onImport: async (file) => {
      await toolsPanel.importModel(file);
      underwaterSystem?.refreshFromMorph();
    },
  });

  async function newOrganism() {
    if (await toolsPanel.newOrganism()) primitiveWizard.open();
  }

  const fotogrametriasModal = createFotogrametriasModal({
    loading,
    onSelectModel: async (file) => {
      try {
        await Promise.all([
          toolsPanel.setEnvironment("qwantani_sunset"),
          toolsPanel.importModel(file),
        ]);
        await morphSystem.sync();
        underwaterSystem?.refreshFromMorph();
      } catch (err) {
        console.error("[fotogrametrias] load failed", err);
        window.alert(err?.message || t("alert.loadModel"));
      }
    },
  });

  const fpsGraph = createFpsGraph(mount);
  const historyModal = createHistoryModal();
  const statusBar = createStatusBar({
    isDirty: () => hasUnsavedOrganismChanges(),
  });

  let appMenu = null;
  let showcaseOn = false;

  function toggleShowcase() {
    showcaseOn = !showcaseOn;
    document.body.classList.toggle("is-showcase", showcaseOn);
    appMenu?.refresh();
    sceneSystem.resize();
  }

  const outputWindow = createOutputWindow({
    onChange: () => appMenu?.refresh(),
  });

  appMenu = createAppMenu({
    actions: {
      new: () => newOrganism(),
      open: () => toolsPanel.openOrganism(),
      save: () => toolsPanel.saveOrganism(),
      saveAs: () => toolsPanel.saveOrganismAs(),
      undo: () => undoOrganism(),
      redo: () => redoOrganism(),
      history: () => historyModal.open(),
      canUndo: () => canUndoOrganism(),
      canRedo: () => canRedoOrganism(),
      importGlb: () => toolsPanel.importModel(null, "glb"),
      importObj: () => toolsPanel.importModel(null, "obj"),
      importUsdz: () => toolsPanel.importModel(null, "usdz"),
      importStl: () => toolsPanel.importModel(null, "stl"),
      exportGlb: () => morphSystem.exportMorphGlb(),
      exportObj: () => morphSystem.exportMorphObj(),
      exportStl: () => morphSystem.exportMorphStl(),
      exportJson: () => morphSystem.exportMorphJson(),
      examples: () => examplesModal.open(),
      fotogrametrias: () => fotogrametriasModal.open(),
      research: () => helpModal.open(),
      about: () => aboutModal.open(),
      shortcuts: () => shortcutsModal.open(),
      externalSystems: () => externalSystemsModal.open(),
      isShowcase: () => showcaseOn,
      isWireframe: () => params.wireframe,
      isTechnicalDrawing: () => technicalDrawing.isActive(),
      isGrid: () => params.showGrid,
      isAxes: () => params.showAxes,
      isFps: () => fpsGraph.isVisible(),
      isSculptToolbar: () => sculptToolbar.isVisible(),
      isExperimental: () => isExperimental(),
      isOutputWindow: () => outputWindow.isOpen(),
      showcase: () => toggleShowcase(),
      technicalDrawing: () => setTechnicalDrawing(!technicalDrawing.isActive()),
      wireframe: () => {
        params.wireframe = !params.wireframe;
        if (params.wireframe) {
          if (morphParams.glassEnabled) morphParams.glassEnabled = false;
          morphSystem.suspendModelTextureForWireframe();
        } else {
          morphSystem.restoreModelTextureAfterWireframe();
        }
        morphUiHooks.refreshViewer?.();
        toolsPanel.refreshModelTexture?.();
        morphSystem.applyMaterial();
        syncOrganismDirty();
      },
      grid: () => {
        params.showGrid = !params.showGrid;
        sceneSystem.rebuildGrid();
        syncOrganismDirty();
      },
      axes: () => {
        params.showAxes = !params.showAxes;
        sceneSystem.rebuildAxes();
        syncOrganismDirty();
      },
      fps: () => fpsGraph.toggle(),
      sculptToolbar: () => {
        const next = !sculptToolbar.isVisible();
        sculptToolbar.setVisible(next);
        if (next && sculptToolbar.getTool() === "select") sculptToolbar.setTool("brush");
        if (!next) sculptToolbar.setTool("select");
        viewportToolbar?.refresh();
      },
      experimental: () => setExperimental(!isExperimental()),
      outputWindow: () => outputWindow.toggle(),
      langEn: () => setLocale("en"),
      langEs: () => setLocale("es"),
    },
  });

  const viewportToolbar = createViewportToolbar({
    actions: {
      isSculpting: () => sculptToolbar.isVisible() && sculptToolbar.isSculpting(),
      isWireframe: () => params.wireframe,
      isGrid: () => params.showGrid,
      isAxes: () => params.showAxes,
      select: () => {
        sculptToolbar.setTool("select");
        sculptToolbar.setVisible(false);
        appMenu?.refresh();
      },
      sculpt: () => {
        sculptToolbar.setVisible(true);
        if (sculptToolbar.getTool() === "select") sculptToolbar.setTool("brush");
        appMenu?.refresh();
      },
      wireframe: () => {
        params.wireframe = !params.wireframe;
        if (params.wireframe) {
          if (morphParams.glassEnabled) morphParams.glassEnabled = false;
          morphSystem.suspendModelTextureForWireframe();
        } else {
          morphSystem.restoreModelTextureAfterWireframe();
        }
        morphUiHooks.refreshViewer?.();
        toolsPanel.refreshModelTexture?.();
        morphSystem.applyMaterial();
        syncOrganismDirty();
        appMenu?.refresh();
      },
      grid: () => {
        params.showGrid = !params.showGrid;
        sceneSystem.rebuildGrid();
        syncOrganismDirty();
        appMenu?.refresh();
      },
      axes: () => {
        params.showAxes = !params.showAxes;
        sceneSystem.rebuildAxes();
        syncOrganismDirty();
        appMenu?.refresh();
      },
    },
  });

  subscribeFeatures(() => {
    if (!isExperimental() && (morphParams.shape === "lenia" || morphParams.shape === "ribs")) {
      morphParams.shape = "torus";
    }
    toolsPanel.applyFeatureFlag?.();
    if (!isExperimental() && technicalDrawing.isActive()) setTechnicalDrawing(false);
    appMenu.refresh();
    void morphSystem.sync();
  });

  subscribeOrganismHistory(() => appMenu.refresh());

  subscribeLocale(() => {
    appMenu.relabel();
    toolsRail.relabel();
    viewportToolbar.relabel();
    toolsPanel.relabel?.();
    statusBar.refresh();
    sculptToolbar.relabel?.();
    outputWindow.sync();
    syncOrganismDirty();
  });

  window.addEventListener("keydown", (ev) => {
    const tag = ev.target?.tagName;
    const typing = tag === "INPUT" || tag === "TEXTAREA" || ev.target?.isContentEditable;

    if (
      ev.code === "KeyT" &&
      !ev.metaKey &&
      !ev.ctrlKey &&
      !ev.altKey &&
      !ev.shiftKey &&
      !ev.repeat
    ) {
      if (typing || !isExperimental()) return;
      ev.preventDefault();
      setTechnicalDrawing(!technicalDrawing.isActive());
      return;
    }

    const mod = ev.metaKey || ev.ctrlKey;
    if (!mod) return;

    if (
      ev.code === "KeyI" &&
      ev.ctrlKey &&
      !ev.metaKey &&
      !ev.altKey &&
      !ev.shiftKey &&
      !ev.repeat
    ) {
      // Leave showcase even if a now-hidden field still has focus.
      if (typing && !showcaseOn) return;
      ev.preventDefault();
      toggleShowcase();
      return;
    }

    if (typing) return;

    if (ev.code === "KeyJ" && ev.ctrlKey && !ev.metaKey && !ev.altKey && !ev.shiftKey) {
      ev.preventDefault();
      primitiveWizard.toggleCollection();
      return;
    }

    if (ev.key === "o" || ev.key === "O") {
      ev.preventDefault();
      toolsPanel.openOrganism().catch((err) => {
        if (err?.message === "File picker cancelled." || err?.message === "No file selected.") return;
        console.error("[organism] open failed", err);
        window.alert(err?.message || t("alert.openOrganism"));
      });
      return;
    }

    if (ev.key === "n" || ev.key === "N") {
      ev.preventDefault();
      newOrganism().catch((err) => {
        console.error("[organism] new failed", err);
        window.alert(err?.message || t("alert.newSpecimen"));
      });
    }
  });

  async function importModelFromExternal(file = null, { src = null, promptPicker = false } = {}) {
    let modelFile = file;
    if (!modelFile && src && isFetchableSrc(src)) {
      modelFile = await fetchImportSource(src);
    }
    if (!modelFile && !promptPicker) {
      throw new Error("No hay un modelo para importar.");
    }
    await Promise.all([
      toolsPanel.setEnvironment?.("qwantani_sunset") ?? Promise.resolve(),
      toolsPanel.importModel(modelFile),
    ]);
    await morphSystem.sync();
    underwaterSystem?.refreshFromMorph();
  }

  if (pendingOrganismFile) {
    try {
      await toolsPanel.loadOrganismFile(pendingOrganismFile, {
        fileHandle: pendingOrganismHandle,
      });
    } catch (err) {
      console.error("[organism] splash load failed", err);
      window.alert(err?.message || t("alert.loadOrganism"));
    }
  } else if (pendingModelFile || pendingImportSrc || pendingImportPrompt) {
    try {
      await importModelFromExternal(pendingModelFile, {
        src: pendingImportSrc,
        promptPicker: pendingImportPrompt || !pendingModelFile,
      });
    } catch (err) {
      if (err?.message !== "File picker cancelled.") {
        console.error("[import] splash import failed", err);
        window.alert(err?.message || t("alert.importModel"));
      }
    }
  }

  await morphSystem.sync();
  await toolsPanel.refreshModelTexture?.();
  if (!pendingOrganismFile) {
    ensureOrganismDraftId();
    markOrganismBaseline();
  }
  if (!isOrganismHistoryReady()) anchorOrganismHistory("Inicio");
  if (!pendingOrganismFile && !pendingModelFile && !pendingImportSrc && !pendingImportPrompt) {
    primitiveWizard.open();
  }

  const clock = { elapsed: 0 };
  let lastShape = morphParams.shape;
  let wasModulating = false;

  function animate() {
    fpsGraph.begin();
    try {
      const delta = Math.min(0.05, clock.elapsed ? (performance.now() - clock.elapsed) / 1000 : 0.016);
      clock.elapsed = performance.now();

      if (morphParams.shape !== lastShape) {
        lastShape = morphParams.shape;
        toolsPanel.refreshModulation?.();
      }

      morphSystem.holdParamBase?.();
      const restoreMorphMod = modulationSystem.applyToParams(
        morphParams,
        resolveModParam
      );
      const restoreViewerMod = modulationSystem.applyToParams(params, resolveModParam);
      const modulating = Boolean(restoreMorphMod || restoreViewerMod);

      const inVr = sceneSystem.vr?.isPresenting?.() ?? false;
      if (!inVr) {
        input.applyWalkMovement(delta);
        // OrbitControls first, then MIDI zoom override (so damping doesn't fight us)
        sceneSystem.controls.update();
        const { rotated } = updateMidiSmoothing(delta, {
          camera: sceneSystem.camera,
          controls: sceneSystem.controls,
        });
        if (rotated || modulating || wasModulating) {
          morphSystem.applyTransform();
        }
      } else {
        sceneSystem.vr.update();
        if (modulating || wasModulating) {
          morphSystem.applyTransform();
        }
      }

      if (modulating || wasModulating) {
        morphSystem.applyLiveState();
      }
      morphSystem.update(delta);
      underwaterSystem.update(delta);

      if (technicalDrawing.isActive()) {
        technicalDrawing.update();
        technicalDrawingPanel.refreshFormula();
        technicalDrawing.render();
      } else {
        sceneSystem.render();
      }

      statusBar.tick();
      viewportToolbar.refresh();
      toolsRail.refresh();

      restoreMorphMod?.();
      restoreViewerMod?.();
      morphSystem.releaseParamBase?.();
      wasModulating = modulating;
    } finally {
      fpsGraph.end();
    }
  }

  // WebXR requires setAnimationLoop (not requestAnimationFrame).
  sceneSystem.setAnimationLoop(animate);

  return {
    async followOrganism(state) {
      applyOrganismState(state);
      await morphSystem.sync();
      sceneSystem.renderer.toneMappingExposure = params.exposure;
      sceneSystem.scene.backgroundBlurriness = params.bgBlur;
      sceneSystem.controls.autoRotate = params.autoRotate;
      sceneSystem.controls.autoRotateSpeed = params.rotateSpeed;
      sceneSystem.rebuildGrid();
      sceneSystem.rebuildAxes();
      await toolsPanel.applyEnvironment();
      underwaterSystem?.applyParams();
    },
    async openOrganismExternal(file, fileHandle = null) {
      try {
        await toolsPanel.loadOrganismFile(file, {
          fileHandle,
          confirmDiscard: true,
        });
        await morphSystem.sync();
        underwaterSystem?.refreshFromMorph();
      } catch (err) {
        if (err?.message === "Cancelled.") return;
        console.error("[organism] external open failed", err);
        window.alert(err?.message || t("alert.openOrganism"));
      }
    },
    async importModelExternal(file = null, { src = null, promptPicker = false } = {}) {
      try {
        await importModelFromExternal(file, { src, promptPicker });
      } catch (err) {
        if (err?.message === "File picker cancelled.") return;
        console.error("[import] external import failed", err);
        window.alert(err?.message || t("alert.importModel"));
      }
    },
  };
}
