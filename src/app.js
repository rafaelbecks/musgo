import { params } from "./config.js";
import { createSceneSystem } from "./scene.js";
import { createInputSystem } from "./input.js";
import { createMorphSystem } from "./morphogenesis/morphSystem.js";
import { createAcousticPanel } from "./acoustics/acousticPanel.js";
import { createChamberPicker } from "./acoustics/chamberPicker.js";
import { createChamberGraph3d } from "./acoustics/chamberGraph3d.js";
import { createExternalBridge } from "./bridge/externalBridge.js";
import { toBridgePayload } from "./bridge/bridgePayload.js";
import { copyTextToClipboard } from "./bridge/copyJson.js";
import { createLoading } from "./ui/loading.js";
import { createAnalysisLoading } from "./ui/analysisLoading.js";
import { createToolsPanel } from "./ui/toolsPanel.js";
import { initPanelResize } from "./ui/panelResize.js";
import { createCameraFocus } from "./scene/cameraFocus.js";
import { morphParams } from "./morphogenesis/morphParams.js";
import {
  applyOrganismState,
  ensureOrganismDraftId,
  markOrganismBaseline,
  setOrganismSculptHooks,
  setOrganismSensorHooks,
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
import { midiNoteToPitchMultiplier } from "./midi/notePitch.js";
import { updateMidiSmoothing } from "./midi/midiCamera.js";
import { createHelpModal } from "./ui/helpModal.js";
import { createExamplesModal } from "./ui/examplesModal.js";
import { createFotogrametriasModal } from "./ui/fotogrametriasModal.js";
import { createAppMenu } from "./ui/appMenu.js";
import { createHistoryModal } from "./ui/historyModal.js";
import { createFpsGraph } from "./ui/fpsGraph.js";
import { createSculptToolbar } from "./ui/sculptToolbar.js";
import { createUnderwaterSystem } from "./underwater/underwaterSystem.js";
import { modulationSystem } from "./modulation/modulationSystem.js";
import { resolveModParam } from "./modulation/modulationTargets.js";
import { fetchImportSource, isFetchableSrc } from "./musgoLink.js";
import { createSensorClient } from "./sensor/sensorClient.js";
import { createSensorController } from "./sensor/sensorController.js";
import {
  applySensorSettings,
  resetSensorSettings,
  sensorParams,
  serializeSensorSettings,
} from "./sensor/sensorConfig.js";

export async function bootApp({
  pendingOrganismFile = null,
  pendingOrganismHandle = null,
  pendingModelFile = null,
  pendingImportSrc = null,
  pendingImportPrompt = false,
  pendingSrtFile = null,
} = {}) {
  const loading = createLoading();
  const analysisLoading = createAnalysisLoading();
  const analysisLoadingEl = document.getElementById("analysis-loading");
  const mount = document.getElementById("viewer-mount");
  const helpModal = createHelpModal({ showButton: false });

  // Filled after morphSystem exists; VR framing reads the live mesh.
  const focusHooks = { getMesh: () => null };

  const sceneSystem = createSceneSystem({
    mount,
    loading,
    getFocusMesh: () => focusHooks.getMesh(),
  });
  const input = createInputSystem(sceneSystem.camera, sceneSystem.controls);

  const morphUiHooks = { refreshViewer: () => {} };
  const morphSystem = createMorphSystem({
    scene: sceneSystem.scene,
    params,
    loading,
    onViewerChange: () => morphUiHooks.refreshViewer(),
  });
  focusHooks.getMesh = () => morphSystem.getAnalysisMesh();

  setOrganismSculptHooks({
    getRevision: () => morphSystem.getSculptRevision(),
    capture: () => morphSystem.captureSculptSnapshot(),
    getForSave: () => morphSystem.getSculptForSave(),
    apply: (snapshot) => morphSystem.applySculptSnapshot(snapshot),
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

  let analysisTimer = null;
  let analysisJob = 0;
  let analysisQueued = false;

  const cameraFocus = createCameraFocus({
    camera: sceneSystem.camera,
    controls: sceneSystem.controls,
  });

  let toolsPanel = null;
  let chamberPicker = null;
  let chamberGraph3d = null;

  function getActiveMesh() {
    return morphSystem.getAnalysisMesh();
  }

  function syncChamberGraph(model) {
    chamberGraph3d?.update(model ?? acousticPanel.getModel(), {
      enabled: params.showChamberGraph,
      selectedChamberId: acousticPanel.getSelectedChamberId(),
    });
  }

  function focusOnChamber(chamberId) {
    const analysis = acousticPanel.getAnalysis();
    const chamber = analysis?.chambers?.find((c) => c.id === chamberId);
    if (!chamber?.position) return;

    const mesh = getActiveMesh();
    let distance = params.chamberFocusDistance * 2;
    if (mesh?.geometry?.boundingSphere) {
      if (!mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere();
      distance = Math.max(
        1,
        mesh.geometry.boundingSphere.radius * params.chamberFocusDistance
      );
    }

    cameraFocus.focusOnPoint(chamber.position, { distance });
  }

  const acousticPanel = createAcousticPanel({
    networkEl: document.getElementById("acoustics-network"),
    detailEl: document.getElementById("acoustics-chamber-detail"),
    summaryEl: document.getElementById("acoustics-summary"),
    statusEl: document.getElementById("acoustics-status"),
    onChamberSelect: (id, { skipPicker = false, skipFocus = false } = {}) => {
      if (!skipPicker) {
        chamberPicker?.highlightChamber(id, acousticPanel.getAnalysis());
      }
      syncChamberGraph();
      if (!skipFocus) focusOnChamber(id);
    },
    onChamberMixChange: (model) => {
      syncChamberGraph(model);
      sendModelIfConnected(model);
    },
  });

  chamberGraph3d = createChamberGraph3d({ scene: sceneSystem.scene });

  chamberPicker = createChamberPicker({
    camera: sceneSystem.camera,
    domElement: mount,
    scene: sceneSystem.scene,
    getMesh: getActiveMesh,
    getAnalysis: () => acousticPanel.getAnalysis(),
    onSelect: (id) => acousticPanel.selectChamber(id, { skipPicker: true }),
    isInteractive: () => params.showChamberGraph,
  });

  const underwaterSystem = createUnderwaterSystem({
    sceneSystem,
    morphSystem,
  });

  let sensorController;
  const sensorClient = createSensorClient({
    onState: (state) => sensorController.handleState(state),
  });
  sensorController = createSensorController({
    getModel: () => morphSystem.getAnalysisMesh(),
    controls: sceneSystem.controls,
    input,
    setExternalTransform: (flags) => morphSystem.setExternalTransform(flags),
    onReleaseModel: () => morphSystem.applyTransform(),
  });

  const panelResize = initPanelResize({
    onResize: () => {
      sceneSystem.resize();
      acousticPanel.onResize();
      underwaterSystem.onResize();
    },
  });

  window.addEventListener("keydown", (ev) => {
    const mod = ev.metaKey || ev.ctrlKey;
    if (!mod || (ev.key !== "k" && ev.key !== "K")) return;
    // Acoustics panel on hold — no toggle target
    if (!document.getElementById("acoustics-panel")) return;
    // Don't steal browser search when typing in fields
    const tag = ev.target?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || ev.target?.isContentEditable) {
      return;
    }
    ev.preventDefault();
    panelResize.toggleAcousticsPanel();
  });

  const externalBridge = createExternalBridge();

  function playbackOptions() {
    return {
      playMode: params.playMode,
      envAttack: params.envAttack,
      envDecay: params.envDecay,
      envSustain: params.envSustain,
      envRelease: params.envRelease,
    };
  }

  function sendModelIfConnected(model) {
    if (toolsPanel?.bridgeParams?.autoSend && externalBridge.isConnected() && model) {
      externalBridge.sendAcousticModel(model);
    }
  }

  function sendTriggerIfConnected(action, note, velocity) {
    if (!externalBridge.isConnected()) return;
    if (params.playMode !== "trigger") return;
    externalBridge.sendNoteTrigger({ action, note, velocity });
  }

  externalBridge.on((event) => {
    if (event !== "connected") return;
    if (!toolsPanel?.bridgeParams?.autoSend) return;
    const model = acousticPanel.getModel();
    if (model && externalBridge.isConnected()) {
      externalBridge.sendAcousticModel(model);
    }
  });

  function runAnalysisSync() {
    const mesh = getActiveMesh();
    if (!mesh) return null;

    const noiseMix = morphParams.noiseEnabled
      ? (morphSystem.getNoiseMix?.() ?? 1)
      : 0;
    const model = acousticPanel.analyze(mesh, {
      noiseMix,
      noiseEnabled: morphParams.noiseEnabled,
      shape: morphParams.shape,
      pitchMultiplier: params.pitchMultiplier,
      ...playbackOptions(),
    });

    chamberPicker.updateFromAnalysis(acousticPanel.getAnalysis());
    const selected = acousticPanel.getSelectedChamberId();
    if (selected != null) {
      chamberPicker.highlightChamber(selected, acousticPanel.getAnalysis());
    }
    syncChamberGraph(model);

    if (toolsPanel?.bridgeParams?.autoSend && externalBridge.isConnected()) {
      sendModelIfConnected(model);
    }

    return model;
  }

  async function runAnalysis() {
    analysisQueued = true;
    const job = ++analysisJob;

    await new Promise((resolve) => requestAnimationFrame(resolve));
    if (job !== analysisJob) return null;

    analysisQueued = false;
    analysisLoading.show();
    analysisLoadingEl?.setAttribute("aria-busy", "true");

    await new Promise((resolve) => requestAnimationFrame(resolve));
    if (job !== analysisJob) {
      analysisLoading.hide();
      analysisLoadingEl?.setAttribute("aria-busy", "false");
      return null;
    }

    try {
      return runAnalysisSync();
    } finally {
      analysisLoading.hide();
      analysisLoadingEl?.setAttribute("aria-busy", "false");
      if (analysisQueued) runAnalysis();
    }
  }

  function copyModelForSuperCollider() {
    console.log("[SC copy] --- Copy model JSON ---");

    let model = acousticPanel.getModel();
    if (!model) {
      console.log("[SC copy] no cached model, running analysis now...");
      model = runAnalysisSync();
    }

    if (!model) {
      console.warn("[SC copy] ABORT: no shape to analyze (is the torus loaded?)");
      return;
    }

    const payload = toBridgePayload(model);
    if (!payload?.superCollider) {
      console.warn("[SC copy] ABORT: payload missing superCollider block", payload);
      return;
    }

    const json = JSON.stringify(payload, null, 2);
    const chambers = payload.superCollider.chambers?.length ?? 0;
    const freq = payload.superCollider.freq;

    console.log(
      `[SC copy] model shape=${payload.shape} chambers=${chambers} f0=${freq}Hz bytes=${json.length}`
    );

    const copied = copyTextToClipboard(json);
    if (copied) {
      console.log("[SC copy] OK — JSON is on the clipboard. Paste in SC GUI -> Apply JSON.");
    } else {
      console.error("[SC copy] clipboard failed — copy manually from below:");
      console.log(json);
    }
  }

  function scheduleAnalysis() {
    if (!params.autoAnalyze) return;
    if (analysisTimer != null) clearTimeout(analysisTimer);
    analysisTimer = setTimeout(() => {
      analysisTimer = null;
      runAnalysis();
    }, 150);
  }

  function applyPitchMultiplier(pitchMultiplier = params.pitchMultiplier) {
    const model = acousticPanel.rebuildModel({
      pitchMultiplier,
      ...playbackOptions(),
    });
    syncChamberGraph(model);
    sendModelIfConnected(model);
    return model;
  }

  function applyPlaybackSettings() {
    return applyPitchMultiplier(params.pitchMultiplier);
  }

  function handleMidiNoteOn({ note, velocity }) {
    if (!toolsPanel?.midiParams?.enabled) return;

    const multiplier = midiNoteToPitchMultiplier(note);
    params.pitchMultiplier = multiplier;
    toolsPanel.refreshPitch?.();

    const model = applyPitchMultiplier(multiplier);
    sendTriggerIfConnected("noteOn", note, velocity);
    return model;
  }

  function handleMidiNoteOff({ note, velocity }) {
    if (!toolsPanel?.midiParams?.enabled) return;
    sendTriggerIfConnected("noteOff", note, velocity);
  }

  toolsPanel = createToolsPanel({
    container: document.getElementById("tools-scroll"),
    morphSystem,
    sceneSystem,
    morphUiHooks,
    externalBridge,
    onAnalyze: () => runAnalysis(),
    onPitchChange: () => applyPitchMultiplier(),
    onPlaybackChange: () => applyPlaybackSettings(),
    onMidiNoteOn: handleMidiNoteOn,
    onMidiNoteOff: handleMidiNoteOff,
    onCopyForSuperCollider: () => copyModelForSuperCollider(),
    onEnvironmentChange: async () => {
      await toolsPanel.applyEnvironment();
    },
    onRefresh: async () => {
      await morphSystem.sync();
      scheduleAnalysis();
      underwaterSystem?.refreshFromMorph();
    },
    onChamberGraphChange: () => {
      syncChamberGraph();
      chamberPicker?.setEnabled(params.showChamberGraph);
    },
    underwaterSystem,
    sensorClient,
    sensorController,
  });
  sensorClient.connect(sensorParams.url);

  setOrganismSensorHooks({
    serialize: serializeSensorSettings,
    apply(sensor) {
      const previousUrl = sensorParams.url;
      const wasConnected = sensorParams.connected;
      applySensorSettings(sensor);
      sensorController.setActive(Boolean(sensorParams.enabled));
      if (wasConnected && sensorParams.url !== previousUrl) {
        sensorClient.connect(sensorParams.url);
      }
      toolsPanel.pane?.refresh();
    },
    reset() {
      resetSensorSettings();
      sensorController.setActive(false);
      toolsPanel.pane?.refresh();
    },
  });

  const presentationBtn = document.getElementById("output-window-btn");

  function syncPresentationLayout() {
    requestAnimationFrame(() => sceneSystem.resize());
  }

  function exitPresentation() {
    document.body.classList.remove("is-presentation");
    presentationBtn?.setAttribute("aria-pressed", "false");
    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    }
    syncPresentationLayout();
  }

  async function enterPresentation() {
    document.body.classList.add("is-presentation");
    presentationBtn?.setAttribute("aria-pressed", "true");
    try {
      await document.documentElement.requestFullscreen();
    } catch {
      // The canvas still fills the window if fullscreen is declined.
    }
    syncPresentationLayout();
  }

  presentationBtn?.addEventListener("click", () => {
    if (document.body.classList.contains("is-presentation")) exitPresentation();
    else enterPresentation();
  });

  window.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    if (!document.body.classList.contains("is-presentation")) return;
    if (document.fullscreenElement) return;
    exitPresentation();
  });

  document.addEventListener("fullscreenchange", () => {
    if (document.fullscreenElement) return;
    if (!document.body.classList.contains("is-presentation")) return;
    document.body.classList.remove("is-presentation");
    presentationBtn?.setAttribute("aria-pressed", "false");
    syncPresentationLayout();
  });

  await toolsPanel.ready;
  await toolsPanel.applyEnvironment();

  const examplesModal = createExamplesModal({
    showButton: false,
    onSelectExample: async (file) => {
      try {
        await toolsPanel.loadOrganismFile(file);
        await morphSystem.sync();
        scheduleAnalysis();
        underwaterSystem?.refreshFromMorph();
      } catch (err) {
        console.error("[examples] load failed", err);
        window.alert(err?.message || "Failed to load example.");
      }
    },
  });

  const fotogrametriasModal = createFotogrametriasModal({
    loading,
    onSelectModel: async (file) => {
      try {
        await Promise.all([
          toolsPanel.setEnvironment("qwantani_sunset"),
          toolsPanel.importModel(file),
        ]);
        await morphSystem.sync();
        scheduleAnalysis();
        underwaterSystem?.refreshFromMorph();
      } catch (err) {
        console.error("[fotogrametrias] load failed", err);
        window.alert(err?.message || "No se pudo cargar el modelo.");
      }
    },
  });

  const fpsGraph = createFpsGraph(mount);
  const historyModal = createHistoryModal();

  const appMenu = createAppMenu({
    actions: {
      new: () => toolsPanel.newOrganism(),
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
      importSrt: () => toolsPanel.loadSrtFile(),
      exportGlb: () => morphSystem.exportMorphGlb(),
      exportObj: () => morphSystem.exportMorphObj(),
      exportStl: () => morphSystem.exportMorphStl(),
      exportJson: () => morphSystem.exportMorphJson(),
      examples: () => examplesModal.open(),
      fotogrametrias: () => fotogrametriasModal.open(),
      about: () => helpModal.open(),
      isWireframe: () => params.wireframe,
      isGrid: () => params.showGrid,
      isAxes: () => params.showAxes,
      isFps: () => fpsGraph.isVisible(),
      isSculptToolbar: () => sculptToolbar.isVisible(),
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
      sculptToolbar: () => sculptToolbar.toggle(),
    },
  });

  subscribeOrganismHistory(() => appMenu.refresh());

  window.addEventListener("keydown", (ev) => {
    const mod = ev.metaKey || ev.ctrlKey;
    if (!mod) return;
    const tag = ev.target?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || ev.target?.isContentEditable) return;

    if (ev.key === "o" || ev.key === "O") {
      ev.preventDefault();
      toolsPanel.openOrganism().catch((err) => {
        if (err?.message === "File picker cancelled." || err?.message === "No file selected.") return;
        console.error("[organism] open failed", err);
        window.alert(err?.message || "Failed to open organism file.");
      });
      return;
    }

    if (ev.key === "n" || ev.key === "N") {
      ev.preventDefault();
      toolsPanel.newOrganism().catch((err) => {
        console.error("[organism] new failed", err);
        window.alert(err?.message || "Failed to create new specimen.");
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
    scheduleAnalysis();
    underwaterSystem?.refreshFromMorph();
  }

  if (pendingOrganismFile) {
    try {
      await toolsPanel.loadOrganismFile(pendingOrganismFile, {
        fileHandle: pendingOrganismHandle,
      });
    } catch (err) {
      console.error("[organism] splash load failed", err);
      window.alert(err?.message || "Failed to load organism file.");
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
        window.alert(err?.message || "No se pudo importar el modelo.");
      }
    }
  }

  await morphSystem.sync();
  await toolsPanel.refreshModelTexture?.();
  if (!pendingOrganismFile) {
    if (!pendingSrtFile) {
      try {
        await toolsPanel.loadManifesto();
      } catch (err) {
        console.error("[srt] manifesto load failed", err);
      }
    }
    ensureOrganismDraftId();
    markOrganismBaseline();
  }

  if (pendingSrtFile) {
    try {
      await toolsPanel.loadSrtFile(pendingSrtFile);
    } catch (err) {
      console.error("[srt] splash load failed", err);
      window.alert(err?.message || "Failed to load SRT file.");
    }
  }
  if (!isOrganismHistoryReady()) anchorOrganismHistory("Inicio");
  if (params.autoAnalyze) {
    await runAnalysis();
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

      const restoreMorphMod = modulationSystem.applyToParams(
        morphParams,
        resolveModParam
      );
      const restoreViewerMod = modulationSystem.applyToParams(params, resolveModParam);
      const modulating = Boolean(restoreMorphMod || restoreViewerMod);

      const inVr = sceneSystem.vr?.isPresenting?.() ?? false;
      if (!inVr) {
        input.applyWalkMovement(delta);
        cameraFocus.update();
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
      toolsPanel.tickSubtitles?.(delta);
      if (!inVr) sensorController.update(delta);
      underwaterSystem.update(delta);

      sceneSystem.render();

      restoreMorphMod?.();
      restoreViewerMod?.();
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
      underwaterSystem?.refreshFromMorph?.();
    },
    async openOrganismExternal(file, fileHandle = null) {
      try {
        await toolsPanel.loadOrganismFile(file, {
          fileHandle,
          confirmDiscard: true,
        });
        await morphSystem.sync();
        scheduleAnalysis();
        underwaterSystem?.refreshFromMorph();
      } catch (err) {
        if (err?.message === "Cancelled.") return;
        console.error("[organism] external open failed", err);
        window.alert(err?.message || "Failed to open organism file.");
      }
    },
    async importModelExternal(file = null, { src = null, promptPicker = false } = {}) {
      try {
        await importModelFromExternal(file, { src, promptPicker });
      } catch (err) {
        if (err?.message === "File picker cancelled.") return;
        console.error("[import] external import failed", err);
        window.alert(err?.message || "No se pudo importar el modelo.");
      }
    },
    async loadSrtExternal(file) {
      try {
        await toolsPanel.loadSrtFile(file);
      } catch (err) {
        if (err?.message === "File picker cancelled." || err?.message === "No file selected.") {
          return;
        }
        console.error("[srt] external load failed", err);
        window.alert(err?.message || "Failed to load SRT file.");
      }
    },
  };
}
