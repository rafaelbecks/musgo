import { Pane } from "tweakpane";
import * as TweakpaneRotationInputPlugin from "@0b5vr/tweakpane-plugin-rotation";
import {
  params,
  ENV_CATEGORIES,
  getEnvOptions,
  getEnvPath,
  getEnvFormat,
  pickRandomHdrEnvironment,
} from "../config.js";
import { morphParams } from "../morphogenesis/morphParams.js";
import { setupMorphUI } from "../morphogenesis/morphUI.js";
import { setupModulationUI } from "../modulation/modulationUI.js";
import { createWebMidiController } from "../midi/webMidi.js";
import { midiNoteName } from "../midi/notePitch.js";
import { MidiCCMapper, loadMidiMapping } from "../midi/midiCCMapper.js";
import { MIDI_CAMERA_ZOOM, MIDI_SMOOTHING, getMidiXyzMode, setMidiXyzMode } from "../midi/midiCamera.js";
import { createMidiLegend } from "../midi/midiLegend.js";
import {
  MIDI_SECTION_LABELS,
  getMaxShapeParamCount,
} from "../midi/morphMidiParams.js";
import {
  setOrganismMidiHooks,
  setOrganismEnvAssetHooks,
  syncOrganismDirty,
} from "../morphogenesis/organismState.js";
import { pickImageFile } from "./imageFilePicker.js";
import { randomDistinctDitherRgb } from "../scene/postprocessing/ditherTableValues.js";
import { DITHER_PATTERN_OPTIONS } from "../scene/postprocessing/ditherPatterns.js";
import { bindPoint3 } from "./pointBindings.js";
import { INSPECTOR_SECTIONS, sectionLabel } from "./toolsRail.js";
import { t } from "../i18n.js";
import { iconSvg } from "./icons.js";

const MIDI_MAPPING_PRESETS = {
  "Arturia KeyLab Essential 49 mk3":
    "./midi-mappings/arturia-keylab-essential-49-mk3.json",
  "Example (generic)": "./midi-mappings/example-mapping.json",
};

function decorateToolsTabs(rootEl, tabs) {
  if (!rootEl) return;
  let buttons = [
    ...rootEl.querySelectorAll(".tp-tabv_t .tp-tbiv_b, .tp-tabv_t > button, .tp-tbiv_t > button, .tp-tabv_ti, .tp-tbiv_ti"),
  ];
  if (!buttons.length) {
    buttons = [...rootEl.querySelectorAll("button")].filter((btn) =>
      tabs.some((tab) => btn.textContent?.trim() === sectionLabel(tab))
    );
  }
  tabs.forEach((tab, i) => {
    const btn = buttons[i];
    if (!btn) return;
    btn.classList.add("tools-tab");
    const label = sectionLabel(tab);
    btn.setAttribute("title", label);
    btn.innerHTML = `
      ${iconSvg(tab.icon, { className: "ui-icon tools-tab__icon" })}
      <span class="tools-tab__label">${label}</span>
    `;
  });
}

export function createToolsPanel({
  container,
  midiContainer = null,
  morphSystem,
  sceneSystem,
  morphUiHooks,
  onRefresh,
  onEnvironmentChange,
  onPickPrimitive,
  underwaterSystem,
}) {
  const pane = new Pane({ container });
  pane.registerPlugin(TweakpaneRotationInputPlugin);
  const midiPane = midiContainer ? new Pane({ container: midiContainer }) : pane;
  if (midiContainer) midiPane.registerPlugin(TweakpaneRotationInputPlugin);

  const tab = pane.addTab({
    pages: INSPECTOR_SECTIONS.map((section) => ({ title: sectionLabel(section) })),
  });

  decorateToolsTabs(container ?? pane.element, INSPECTOR_SECTIONS);

  const morphTab = tab.pages[0];
  const materialTab = tab.pages[1];
  const deformTab = tab.pages[2];
  const modulateTab = tab.pages[3];
  const worldTab = tab.pages[4];
  const renderTab = tab.pages[5];

  const modulationUi = setupModulationUI(modulateTab, { pane });

  const viewFolder = worldTab.addFolder({ title: "Viewer", expanded: true });

  viewFolder.addBinding(params, "gridSize", {
    label: "Grid size",
    min: 5,
    max: 100,
    step: 1,
  }).on("change", () => sceneSystem.rebuildGrid());

  viewFolder.addBinding(params, "autoRotate", { label: "Auto rotate" }).on("change", (ev) => {
    sceneSystem.controls.autoRotate = ev.value;
  });
  viewFolder.addBinding(params, "rotateSpeed", {
    label: "Rotate speed",
    min: 0.1,
    max: 3,
    step: 0.1,
  }).on("change", (ev) => {
    sceneSystem.controls.autoRotateSpeed = ev.value;
  });

  viewFolder.addBinding(params, "fpMove", { label: "WASD walk" });
  viewFolder.addBinding(params, "moveSpeed", {
    label: "WASD sensitivity",
    min: 0.05,
    max: 40,
    step: 0.05,
  });

  if (morphUiHooks) {
    morphUiHooks.refreshViewer = () => {
      morphSystem.applyMaterial();
    };
  }

  const renderFolder = renderTab.addFolder({ title: "Camera", expanded: true });
  renderFolder.addBinding(params, "exposure", {
    label: "Exposure",
    min: 0.2,
    max: 2,
    step: 0.05,
  }).on("change", (ev) => {
    sceneSystem.renderer.toneMappingExposure = ev.value;
  });

  const bloomFolder = renderFolder.addFolder({ title: "Bloom", expanded: false });
  const bloomBindings = [];

  bloomFolder.addBinding(params, "bloomEnabled", { label: "Enabled" });
  bloomBindings.push(
    bloomFolder.addBinding(params, "bloomStrength", {
      label: "Strength",
      min: 0,
      max: 3,
      step: 0.01,
    })
  );
  bloomBindings.push(
    bloomFolder.addBinding(params, "bloomRadius", {
      label: "Radius",
      min: 0,
      max: 1,
      step: 0.01,
    })
  );
  bloomBindings.push(
    bloomFolder.addBinding(params, "bloomThreshold", {
      label: "Threshold",
      min: 0,
      max: 1,
      step: 0.01,
    })
  );

  const syncBloomFolder = () => {
    const show = params.bloomEnabled;
    for (const binding of bloomBindings) {
      binding.hidden = !show;
    }
  };
  bloomFolder.on("change", syncBloomFolder);
  syncBloomFolder();

  const ditherFolder = renderFolder.addFolder({ title: "Dither", expanded: false });
  const ditherBindings = [];

  ditherFolder.addBinding(params, "ditherEnabled", { label: "Enabled" });
  ditherBindings.push(
    ditherFolder.addBinding(params, "ditherPattern", {
      label: "Pattern",
      options: DITHER_PATTERN_OPTIONS,
    })
  );
  const ditherMapBinding = ditherFolder.addBinding(params, "ditherMapSize", {
    label: "Map",
    options: { "2×2": 2, "4×4": 4, "8×8": 8 },
  });
  ditherBindings.push(ditherMapBinding);
  ditherBindings.push(
    ditherFolder.addBinding(params, "ditherScale", {
      label: "Scale",
      min: 0.5,
      max: 16,
      step: 0.5,
    })
  );
  ditherBindings.push(
    ditherFolder.addBinding(params, "ditherAmount", {
      label: "Amount",
      min: 0,
      max: 1,
      step: 0.01,
    })
  );
  ditherBindings.push(
    ditherFolder.addBinding(params, "ditherSaturate", {
      label: "Saturate",
      min: 0,
      max: 1,
      step: 0.01,
    })
  );
  ditherBindings.push(
    ditherFolder.addBinding(params, "ditherCrush", {
      label: "Table crush",
      min: 0,
      max: 1,
      step: 0.01,
    })
  );
  ditherBindings.push(
    ditherFolder.addBinding(params, "ditherTableR", {
      label: "Red table",
      min: 0,
      max: 1,
      step: 0.01,
    })
  );
  ditherBindings.push(
    ditherFolder.addBinding(params, "ditherTableG", {
      label: "Green table",
      min: 0,
      max: 1,
      step: 0.01,
    })
  );
  ditherBindings.push(
    ditherFolder.addBinding(params, "ditherTableB", {
      label: "Blue table",
      min: 0,
      max: 1,
      step: 0.01,
    })
  );
  const randomTablesBtn = ditherFolder.addButton({ title: "Random tables" });
  ditherBindings.push(randomTablesBtn);
  randomTablesBtn.on("click", () => {
    const tables = randomDistinctDitherRgb();
    params.ditherTableR = tables.tableValuesR;
    params.ditherTableG = tables.tableValuesG;
    params.ditherTableB = tables.tableValuesB;
    params.ditherCrush = 1;
    params.ditherEnabled = true;
    pane.refresh();
    midiPane.refresh();
    syncDitherFolder();
  });

  const syncDitherFolder = () => {
    const show = params.ditherEnabled;
    for (const binding of ditherBindings) {
      binding.hidden = !show;
    }
    if (show) ditherMapBinding.hidden = params.ditherPattern !== "bayer";
  };
  ditherFolder.on("change", syncDitherFolder);
  syncDitherFolder();

  const colorFolder = renderFolder.addFolder({ title: "Color", expanded: false });
  for (const [key, label] of [
    ["colorBrightness", "Brightness"],
    ["colorContrast", "Contrast"],
    ["colorSaturation", "Saturation"],
  ]) {
    colorFolder.addBinding(params, key, { label, min: 0, max: 200, step: 1 });
  }
  colorFolder.addBinding(params, "colorThreshold", { label: "Threshold", min: 0, max: 1, step: 0.01 });
  colorFolder.addBinding(params, "colorPosterize", { label: "Posterize", min: 0, max: 16, step: 1 });
  colorFolder.addButton({ title: "Reset color" }).on("click", () => {
    Object.assign(params, {
      colorBrightness: 100,
      colorContrast: 100,
      colorSaturation: 100,
      colorThreshold: 0,
      colorPosterize: 0,
    });
    colorFolder.refresh();
  });

  const lightsFolder = worldTab.addFolder({ title: "Lights", expanded: false });
  lightsFolder.addBinding(params, "lightIntensity", { label: "Key light", min: 0, max: 5, step: 0.05 });
  lightsFolder.addBinding(params, "lightColor", { label: "Key color" });
  const keyLightPos = bindPoint3(
    lightsFolder,
    params,
    { x: "lightX", y: "lightY", z: "lightZ" },
    {
      label: "Key position",
      x: { min: -15, max: 15, step: 0.1 },
      y: { min: -15, max: 15, step: 0.1 },
      z: { min: -15, max: 15, step: 0.1 },
    }
  );
  lightsFolder.addBinding(params, "fillIntensity", { label: "Fill light", min: 0, max: 3, step: 0.05 });
  lightsFolder.addBinding(params, "fillColor", { label: "Fill color" });
  const fillLightPos = bindPoint3(
    lightsFolder,
    params,
    { x: "fillX", y: "fillY", z: "fillZ" },
    {
      label: "Fill position",
      x: { min: -15, max: 15, step: 0.1 },
      y: { min: -15, max: 15, step: 0.1 },
      z: { min: -15, max: 15, step: 0.1 },
    }
  );
  lightsFolder.addBinding(params, "ambient", { label: "Ambient", min: 0, max: 3, step: 0.05 });
  lightsFolder.addBinding(params, "ambientColor", { label: "Ambient color" });
  lightsFolder.addBinding(params, "showLightHelpers", { label: "Show lights" });

  let morphUi = null;
  let envBinding = null;
  let customEnvFile = null;
  let customEnvFileBinding = null;
  let syncUwShapeUi = () => {};
  let syncUwTransformUi = () => {};
  const morphUiReady = setupMorphUI(morphTab, morphSystem, async () => {
    await onRefresh?.();
    morphUi?.refreshModelTexture?.();
  }, {
    pane,
    materialTab,
    deformTab,
    onPickPrimitive,
    onGlassEnable: () => {
      if (params.wireframe) {
        params.wireframe = false;
        morphSystem.applyMaterial();
      }
      // Only pick a random HDR if nothing is selected yet
      if (!params.environment || params.environment === "none") {
        params.environment = pickRandomHdrEnvironment();
        envBinding?.refresh();
        onEnvironmentChange?.();
      }
    },
    refreshPane: () => {
      syncUwTransformUi();
      pane.refresh();
      midiPane.refresh();
    },
    onOrganismLoaded: async (
      state,
      { resetMissingAssets = false, afterMorph = false } = {}
    ) => {
      // Final pass once morph geometry (+ sculpt) is ready.
      if (afterMorph) {
        underwaterSystem?.applyParams();
        syncUwShapeUi();
        syncUwTransformUi();
        return;
      }

      morphSystem.reconcileModelTextureAndWireframe();
      morphUi?.refreshModelTexture?.();
      // Rebuild so the loaded env appears even if outside the active category filter
      rebuildEnvBinding();
      sceneSystem.renderer.toneMappingExposure = params.exposure;
      sceneSystem.scene.backgroundBlurriness = params.bgBlur;
      sceneSystem.controls.autoRotate = params.autoRotate;
      sceneSystem.controls.autoRotateSpeed = params.rotateSpeed;
      sceneSystem.rebuildGrid();
      sceneSystem.rebuildAxes();

      let envAlreadyApplied = false;
      if (state?.envAsset) {
        try {
          customEnvFile = await sceneSystem.loadEnvAssetFromOrganism(state.envAsset);
          params.customEnvEnabled = true;
          params.customEnvFileName =
            state.envAsset.fileName || customEnvFile?.name || "image";
          customEnvFileBinding?.refresh();
          envAlreadyApplied = true;
        } catch (err) {
          console.error("[organism] failed to load embedded environment", err);
          customEnvFile = null;
          window.alert(
            err?.message || t("alert.embeddedEnv")
          );
        }
      } else if (resetMissingAssets) {
        customEnvFile = null;
      } else if (!params.customEnvEnabled) {
        customEnvFile = null;
      }

      syncCustomEnvFolder();
      syncBloomFolder();
      if (envAlreadyApplied) {
        sceneSystem.scene.backgroundBlurriness = params.bgBlur;
      } else {
        await onEnvironmentChange?.();
      }
      modulationUi.refresh();
      pane.refresh();
      midiPane.refresh();
      keyLightPos.sync();
      fillLightPos.sync();
      waterPos?.sync();
      waterSize?.sync();
      syncUwShapeUi();
      syncUwTransformUi();
    },
  }).then((api) => {
    morphUi = api;
    return api;
  });
  const envFolder = worldTab.addFolder({ title: "Environment", expanded: true });
  const onEnvChange = () => {
    params.customEnvEnabled = false;
    customEnvFile = null;
    customEnvFileBinding?.refresh();
    if (getEnvFormat(params.environment) === "exr") {
      params.bgBlur = 0.15;
      bgBlurBinding.refresh();
    }
    onEnvironmentChange?.();
  };
  function rebuildEnvBinding() {
    const index = envBinding?.index ?? 1;
    envBinding?.dispose();
    envBinding = envFolder.addBinding(params, "environment", {
      label: "HDR",
      options: getEnvOptions(params.envCategory, params.environment),
      index,
    });
    envBinding.on("change", onEnvChange);
  }
  envFolder
    .addBinding(params, "envCategory", {
      label: "Category",
      options: ENV_CATEGORIES,
    })
    .on("change", () => {
      rebuildEnvBinding();
    });
  envBinding = envFolder.addBinding(params, "environment", {
    label: "HDR",
    options: getEnvOptions(params.envCategory, params.environment),
  });
  envBinding.on("change", onEnvChange);
  const bgBlurBinding = envFolder
    .addBinding(params, "bgBlur", {
      label: "Background blur",
      min: 0,
      max: 1,
      step: 0.01,
    })
    .on("change", (ev) => {
      sceneSystem.scene.backgroundBlurriness = ev.value;
    });
  const customEnvFolder = envFolder.addFolder({
    title: "Image environment",
    expanded: false,
  });
  const customEnvBindings = [];

  customEnvFolder.addButton({ title: "Load image…" }).on("click", async () => {
    try {
      const file = await pickImageFile();
      customEnvFile = file;
      params.customEnvEnabled = true;
      params.customEnvFileName = file.name || "image";
      customEnvFileBinding?.refresh();
      syncCustomEnvFolder();
      await onEnvironmentChange?.();
    } catch (err) {
      if (err?.message !== "File picker cancelled.") {
        console.error(err);
      }
    }
  });

  customEnvFolder.addButton({ title: "Clear image" }).on("click", async () => {
    customEnvFile = null;
    params.customEnvEnabled = false;
    params.customEnvFileName = "";
    customEnvFileBinding?.refresh();
    syncCustomEnvFolder();
    await onEnvironmentChange?.();
  });

  customEnvFileBinding = customEnvFolder.addBinding(params, "customEnvFileName", {
    label: "File",
    readonly: true,
  });

  customEnvBindings.push(
    customEnvFolder
      .addBinding(params, "customEnvRotation", {
        label: "Rotation °",
        min: 0,
        max: 360,
        step: 1,
      })
      .on("change", () => {
        sceneSystem.refreshCustomEnvironment();
      })
  );
  customEnvBindings.push(
    customEnvFolder
      .addBinding(params, "customEnvIntensity", {
        label: "Intensity",
        min: 0,
        max: 3,
        step: 0.05,
      })
      .on("change", () => {
        sceneSystem.refreshCustomEnvironment();
      })
  );
  customEnvBindings.push(
    customEnvFolder
      .addBinding(params, "customEnvOffset", {
        label: "Horizontal offset",
        min: 0,
        max: 1,
        step: 0.01,
      })
      .on("change", async () => {
        if (params.customEnvEnabled && customEnvFile) {
          await onEnvironmentChange?.();
        }
      })
  );

  function syncCustomEnvFolder() {
    const show = params.customEnvEnabled;
    for (const binding of customEnvBindings) {
      binding.hidden = !show;
    }
    customEnvFileBinding.hidden = !show;
  }
  syncCustomEnvFolder();

  const uwFolder = worldTab.addFolder({ title: "Water", expanded: false });
  let waterPos = null;
  let waterSize = null;
  const uwFlatBindings = [];
  const uwVolumeBindings = [];
  const uwSphereBindings = [];
  const uwBoxBindings = [];
  const uwOvalBindings = [];
  const waterRotation = {
    euler: {
      x: params.uwRotX,
      y: params.uwRotY,
      z: params.uwRotZ,
    },
  };
  let waterRotationInput = null;
  syncUwTransformUi = () => {
    waterRotation.euler.x = params.uwRotX;
    waterRotation.euler.y = params.uwRotY;
    waterRotation.euler.z = params.uwRotZ;
    waterRotationInput?.refresh();
    waterPos?.sync();
    waterSize?.sync();
  };
  syncUwShapeUi = () => {
    const flat = underwaterSystem?.isFlatShape?.(params.uwShape) ?? false;
    for (const binding of uwFlatBindings) binding.hidden = !flat;
    for (const binding of uwVolumeBindings) binding.hidden = flat;
    for (const binding of uwSphereBindings) {
      binding.hidden = flat || params.uwShape === "box";
    }
    for (const binding of uwBoxBindings) {
      binding.hidden = params.uwShape !== "box";
    }
    for (const binding of uwOvalBindings) {
      binding.hidden = params.uwShape !== "oval";
    }
  };
  const onUwChange = () => {
    underwaterSystem?.applyParams();
    syncOrganismDirty();
  };
  uwFolder
    .addBinding(params, "uwEnabled", { label: "Enable" })
    .on("change", (ev) => {
      underwaterSystem?.setEnabled(ev.value);
      syncOrganismDirty();
    });
  uwFolder
    .addBinding(params, "uwShape", {
      label: "Shape",
      options: underwaterSystem?.SHAPE_OPTIONS ?? {
        Sphere: "sphere",
        Cube: "box",
        Plane: "plane",
        Circle: "circle",
        Oval: "oval",
      },
    })
    .on("change", () => {
      onUwChange();
      syncUwShapeUi();
    });
  uwSphereBindings.push(
    uwFolder
      .addBinding(params, "uwSize", {
        label: "Size",
        min: 1,
        max: 24,
        step: 0.05,
      })
      .on("change", onUwChange)
  );
  waterSize = bindPoint3(
    uwFolder,
    params,
    { x: "uwSizeX", y: "uwSizeY", z: "uwSizeZ" },
    {
      label: "Size",
      x: { min: 1, max: 24, step: 0.05 },
      y: { min: 1, max: 24, step: 0.05 },
      z: { min: 1, max: 24, step: 0.05 },
    },
    onUwChange
  );
  uwBoxBindings.push(waterSize.binding);
  uwFlatBindings.push(
    uwFolder
      .addBinding(params, "uwPlaneSize", {
        label: "Size",
        min: 1,
        max: 24,
        step: 0.05,
      })
      .on("change", onUwChange)
  );
  uwFlatBindings.push(
    uwFolder
      .addBinding(params, "uwHeight", {
        label: "Height",
        min: -20,
        max: 20,
        step: 0.05,
      })
      .on("change", onUwChange)
  );
  uwOvalBindings.push(
    uwFolder
      .addBinding(params, "uwOvalRatio", {
        label: "Oval ratio",
        min: 0.25,
        max: 4,
        step: 0.05,
      })
      .on("change", onUwChange)
  );
  uwVolumeBindings.push(
    uwFolder
      .addBinding(params, "uwSide", {
        label: "Faces",
        options: { Outside: "outside", Inside: "inside", Double: "double" },
      })
      .on("change", onUwChange)
  );
  waterPos = bindPoint3(
    uwFolder,
    params,
    { x: "uwPosX", y: "uwPosY", z: "uwPosZ" },
    {
      label: "Position",
      x: { min: -40, max: 40, step: 0.05 },
      y: { min: -40, max: 40, step: 0.05 },
      z: { min: -40, max: 40, step: 0.05 },
    },
    onUwChange
  );
  waterRotationInput = uwFolder.addBinding(waterRotation, "euler", {
    label: "Rotation",
    view: "rotation",
    rotationMode: "euler",
    order: "XYZ",
    unit: "rad",
    picker: "inline",
    expanded: true,
  });
  let syncingWaterRotation = false;
  waterRotationInput.on("change", () => {
    if (syncingWaterRotation) return;
    params.uwRotX = waterRotation.euler.x;
    params.uwRotY = waterRotation.euler.y;
    params.uwRotZ = waterRotation.euler.z;
    onUwChange();
  });
  const syncWaterRotationFromParams = syncUwTransformUi;
  syncUwTransformUi = () => {
    syncingWaterRotation = true;
    try {
      syncWaterRotationFromParams();
    } finally {
      syncingWaterRotation = false;
    }
  };
  uwFolder
    .addBinding(params, "uwWaterColor", { label: "Water color" })
    .on("change", onUwChange);
  uwFolder
    .addBinding(params, "uwSunColor", { label: "Sun color" })
    .on("change", onUwChange);
  uwFolder
    .addBinding(params, "uwSunElevation", {
      label: "Sun elevation",
      min: 0,
      max: 90,
      step: 0.1,
    })
    .on("change", onUwChange);
  uwFolder
    .addBinding(params, "uwSunAzimuth", {
      label: "Sun azimuth",
      min: -180,
      max: 180,
      step: 0.1,
    })
    .on("change", onUwChange);
  uwFolder
    .addBinding(params, "uwDistortion", {
      label: "Distortion",
      min: 0.5,
      max: 8,
      step: 0.1,
    })
    .on("change", onUwChange);
  uwFolder
    .addBinding(params, "uwWaveSize", {
      label: "Wave size",
      min: 0.2,
      max: 4,
      step: 0.05,
    })
    .on("change", onUwChange);
  uwFolder
    .addBinding(params, "uwWaveSpeed", {
      label: "Wave speed",
      min: 0,
      max: 2,
      step: 0.05,
    })
    .on("change", onUwChange);
  uwFolder
    .addBinding(params, "uwAlpha", {
      label: "Opacity",
      min: 0.15,
      max: 1,
      step: 0.01,
    })
    .on("change", onUwChange);
  uwFolder
    .addBinding(params, "uwLightFollow", { label: "Light follows cam" })
    .on("change", onUwChange);
  uwFlatBindings.push(
    uwFolder
      .addBinding(params, "uwUnderwaterLook", { label: "Underwater look" })
      .on("change", onUwChange)
  );
  uwFlatBindings.push(
    uwFolder
      .addBinding(params, "uwCaustics", { label: "Caustics" })
      .on("change", onUwChange)
  );
  uwFlatBindings.push(
    uwFolder
      .addBinding(params, "uwCausticStrength", {
        label: "Caustic strength",
        min: 0,
        max: 2,
        step: 0.05,
      })
      .on("change", onUwChange)
  );
  uwFlatBindings.push(
    uwFolder
      .addBinding(params, "uwCausticScale", {
        label: "Caustic scale",
        min: 0.05,
        max: 2,
        step: 0.01,
      })
      .on("change", onUwChange)
  );
  uwFlatBindings.push(
    uwFolder
      .addBinding(params, "uwCausticSpeed", {
        label: "Caustic speed",
        min: 0,
        max: 3,
        step: 0.05,
      })
      .on("change", onUwChange)
  );
  uwFlatBindings.push(
    uwFolder
      .addBinding(params, "uwFogDensity", {
        label: "Underwater fog",
        min: 0,
        max: 0.4,
        step: 0.005,
      })
      .on("change", onUwChange)
  );
  uwFlatBindings.push(
    uwFolder
      .addBinding(params, "uwDisturbance", {
        label: "Disturbance",
        min: 0,
        max: 2,
        step: 0.05,
      })
      .on("change", onUwChange)
  );
  uwFolder
    .addButton({ title: "Set light from camera (L)" })
    .on("click", () => {
      underwaterSystem?.setLightFromCamera();
      uwFolder.refresh();
      syncOrganismDirty();
    });
  syncUwShapeUi();

  // --- Settings: WebMIDI + CC mapping ---
  const midiFolder = midiPane.addFolder({ title: "MIDI", expanded: true });
  const midiParams = {
    enabled: false,
    deviceId: "",
    lastNote: "—",
    status: "requesting access…",
  };

  const mappingFolder = midiPane.addFolder({ title: "MIDI CC mapping", expanded: true });
  const mappingUi = {
    enabled: true,
    showLegend: true,
    xyzMode: "model",
    preset: Object.keys(MIDI_MAPPING_PRESETS)[0],
    section: "—",
    lastCc: "—",
    status: "loading mapping…",
  };

  const viewerMount = document.getElementById("viewer-mount");
  const midiLegend = createMidiLegend(viewerMount ?? document.body);
  let showLegendBinding = null;
  /** Log raw MIDI to console (helps diagnose silent knobs / wrong port). */
  let midiDebug = true;

  function applyLegendEnabled() {
    midiLegend.setEnabled(mappingUi.showLegend && mappingUi.enabled);
  }

  /** Turn legend on by default when WebMIDI + mapping become active. */
  function enableLegendForWiredMidi() {
    if (!midiParams.enabled || !mappingUi.enabled) {
      applyLegendEnabled();
      return;
    }
    mappingUi.showLegend = true;
    showLegendBinding?.refresh();
    applyLegendEnabled();
  }

  const ccMapper = new MidiCCMapper({
    getCamera: () => sceneSystem.camera,
    getControls: () => sceneSystem.controls,
    onParamChange: (detail) => {
      // Smoothed rotation/zoom/orbit advance in the app render loop
      if (detail?.smoothed) {
        if (detail.kind === "xyzMode") {
          mappingUi.xyzMode = detail.value;
          xyzModeBinding?.refresh();
        }
        return;
      }

      if (detail?.key === "glassEnabled" && morphParams.glassEnabled) {
        if (params.wireframe) {
          params.wireframe = false;
          morphSystem.applyMaterial();
        }
        // Mirror morph UI glass-enable side effects
        if (!params.environment || params.environment === "none") {
          params.environment = pickRandomHdrEnvironment();
          envBinding?.refresh();
          onEnvironmentChange?.();
        }
      }
      morphUi?.refreshLocal?.();
      pane.refresh();
      midiPane.refresh();
      onRefresh?.();
      syncMappingSectionDisplay();
    },
    onStatus: (message) => {
      mappingUi.status = message;
      mappingStatusBinding?.refresh();
      syncMappingSectionDisplay();
      midiLegend.show(message);
    },
  });

  function syncMappingSectionDisplay() {
    const section = ccMapper.currentSection;
    mappingUi.section = section
      ? MIDI_SECTION_LABELS[section] ?? section
      : "— none —";
    mappingSectionBinding?.refresh();
  }

  async function applyMappingPreset(presetName) {
    const url = MIDI_MAPPING_PRESETS[presetName];
    if (!url) {
      mappingUi.status = "unknown preset";
      mappingStatusBinding?.refresh();
      return;
    }
    try {
      const mapping = await loadMidiMapping(url);
      // Keep UI toggle in sync with file, then apply current toggle
      if (typeof mapping.enabled === "boolean") {
        mappingUi.enabled = mapping.enabled;
        mappingEnabledBinding?.refresh();
      }
      ccMapper.loadMapping(mapping);
      ccMapper.setEnabled(mappingUi.enabled);
      const maxParams = getMaxShapeParamCount();
      const range = mapping.sectionParameters;
      const span =
        range != null ? `${range.start}–${range.max}` : "—";
      const toggleCc = ccMapper.mapping?.xyzModeToggle?.cc;
      mappingUi.status = `loaded · params CC ${span} · xyz toggle CC ${toggleCc}`;
      syncMappingSectionDisplay();
      mappingUi.xyzMode = getMidiXyzMode();
      xyzModeBinding?.refresh();
      // Prefer the mapping's device once ports are known
      maybeAutoWireMidi(mapping.device?.name);
    } catch (err) {
      console.warn("[MIDI CC] load failed:", err);
      mappingUi.status = err.message || "mapping load failed";
    }
    mappingStatusBinding?.refresh();
  }

  const ALL_INPUTS_ID = "*";

  const webMidi = createWebMidiController({
    onNoteOn: (ev) => {
      midiParams.lastNote = `${midiNoteName(ev.note)} (${ev.note})`;
      midiParams.status = `note on · vel ${ev.velocity}`;
      midiStatusBinding?.refresh();
      midiNoteBinding?.refresh();
    },
    onNoteOff: (ev) => {
      midiParams.status = `note off · ${midiNoteName(ev.note)}`;
      midiStatusBinding?.refresh();
    },
    onMessage: (ev) => {
      if (!midiDebug) return;
      const cmdHex = ev.status.toString(16).padStart(2, "0");
      const kind =
        ev.cmd === 0xb0
          ? `CC ${ev.data1}=${ev.data2}`
          : ev.cmd === 0x90
            ? `NoteOn ${ev.data1}`
            : ev.cmd === 0x80
              ? `NoteOff ${ev.data1}`
              : `cmd=0x${cmdHex}`;
      console.log(
        `[MIDI raw] ${ev.deviceName || ev.deviceId || "?"} ch${ev.channel + 1} ${kind}`,
        ev.raw
      );
    },
    onCC: (ev) => {
      mappingUi.lastCc = `CC ${ev.cc} = ${ev.value}`;
      mappingLastCcBinding?.refresh();
      if (!mappingUi.enabled) {
        mappingUi.status = "CC received · mapping disabled";
        mappingStatusBinding?.refresh();
        return;
      }
      if (!ccMapper.mapping) {
        mappingUi.status = "no mapping loaded";
        mappingStatusBinding?.refresh();
        return;
      }
      ccMapper.handleCC(ev.cc, ev.value, ev.deviceId, ev.deviceName, {
        trustSelected: true,
      });
    },
    onStateChange: (devices) => {
      refreshMidiDevices(devices);
      if (midiParams.enabled) connectMidiInput();
    },
  });

  let midiDeviceBinding = null;
  let midiStatusBinding = null;
  let midiNoteBinding = null;
  let mappingEnabledBinding = null;
  let mappingSectionBinding = null;
  let mappingLastCcBinding = null;
  let mappingStatusBinding = null;
  let xyzModeBinding = null;
  let midiDevices = [];

  function buildDeviceOptions(devices) {
    const options = {
      "— select device —": "",
      "All inputs": ALL_INPUTS_ID,
    };
    devices.forEach((d, i) => {
      const label =
        devices.filter((x) => x.name === d.name).length > 1
          ? `${d.name} (${i + 1})`
          : d.name;
      options[label] = d.id;
    });
    return options;
  }

  function relatedInputIds(preferredName) {
    if (!midiDevices.length) return [];
    if (!preferredName) return midiDevices.map((d) => d.id);
    return midiDevices
      .filter((d) => MidiCCMapper.namesLooselyMatch(d.name, preferredName))
      .map((d) => d.id);
  }

  function onMidiDeviceChange() {
    // Selecting a port implies the user wants to listen
    if (midiParams.deviceId && !midiParams.enabled) {
      midiParams.enabled = true;
    }
    if (midiParams.enabled) {
      connectMidiInput();
      enableLegendForWiredMidi();
    } else {
      const dev = midiDevices.find((d) => d.id === midiParams.deviceId);
      midiParams.status = dev ? `ready · ${dev.name}` : "ready";
    }
    midiStatusBinding?.refresh();
  }

  function rebuildMidiDeviceBinding() {
    if (midiDeviceBinding) {
      midiDeviceBinding.dispose();
      midiDeviceBinding = null;
    }
    const options = buildDeviceOptions(midiDevices);
    if (
      midiParams.deviceId &&
      midiParams.deviceId !== ALL_INPUTS_ID &&
      !midiDevices.some((d) => d.id === midiParams.deviceId)
    ) {
      midiParams.deviceId = "";
    }
    if (!midiParams.deviceId) {
      // Prefer Arturia MIDI port, else all inputs when several ports exist
      const preferred =
        findMidiDeviceByName(ccMapper.deviceName)?.id ??
        (midiDevices.length === 1 ? midiDevices[0].id : "");
      midiParams.deviceId = preferred || (midiDevices.length > 1 ? ALL_INPUTS_ID : "");
    }
    midiDeviceBinding = midiFolder.addBinding(midiParams, "deviceId", {
      label: "Input",
      options,
    });
    midiDeviceBinding.on("change", onMidiDeviceChange);
  }

  function refreshMidiDevices(devices = webMidi.listInputs()) {
    midiDevices = devices;
    rebuildMidiDeviceBinding();
  }

  function connectMidiInput() {
    if (!midiParams.enabled) {
      webMidi.disconnect();
      return false;
    }

    let ok = false;
    if (midiParams.deviceId === ALL_INPUTS_ID || !midiParams.deviceId) {
      ok = webMidi.selectDevice("*", { listenAll: true });
      midiParams.status = ok
        ? `listening · all inputs (${webMidi.getAttachedCount()})`
        : "no MIDI inputs found";
    } else {
      // Also attach sibling ports (MIDI + DAW) that share the controller name
      const selected = midiDevices.find((d) => d.id === midiParams.deviceId);
      const siblings = selected
        ? relatedInputIds(selected.name)
        : [midiParams.deviceId];
      const ids = siblings.length ? siblings : [midiParams.deviceId];
      ok = webMidi.selectDevice(ids);
      midiParams.status = ok
        ? `listening · ${selected?.name ?? "device"}${
            ids.length > 1 ? ` (+${ids.length - 1} ports)` : ""
          }`
        : "device unavailable";
    }

    if (ok) {
      console.info(
        `[WebMIDI] listening on ${webMidi.getAttachedCount()} port(s)`,
        webMidi.listInputs().filter((d) =>
          midiParams.deviceId === ALL_INPUTS_ID
            ? true
            : relatedInputIds(
                midiDevices.find((x) => x.id === midiParams.deviceId)?.name
              ).includes(d.id)
        )
      );
    }
    return ok;
  }

  /** After mapping/devices known: pick port + enable so knobs just work. */
  function maybeAutoWireMidi(preferredName) {
    if (!midiDevices.length) return;
    if (!midiParams.deviceId || midiParams.deviceId === "") {
      const match = findMidiDeviceByName(preferredName || ccMapper.deviceName);
      if (match) midiParams.deviceId = match.id;
      else if (midiDevices.length > 1) midiParams.deviceId = ALL_INPUTS_ID;
      else midiParams.deviceId = midiDevices[0].id;
      midiDeviceBinding?.refresh();
    }
    if (!midiParams.enabled && midiParams.deviceId) {
      midiParams.enabled = true;
    }
    if (midiParams.enabled) {
      connectMidiInput();
      enableLegendForWiredMidi();
      midiStatusBinding?.refresh();
    }
  }

  async function initMidiDevices() {
    if (!webMidi.isSupported()) {
      midiParams.status = "WebMIDI not supported";
      midiStatusBinding?.refresh();
      return;
    }
    try {
      const devices = await webMidi.requestAccess();
      refreshMidiDevices(devices);
      maybeAutoWireMidi(ccMapper.deviceName);
      if (!midiParams.enabled) {
        midiParams.status = devices.length
          ? devices.length === 1
            ? `ready · ${devices[0].name}`
            : "ready · select a device (or All inputs)"
          : "no MIDI inputs found";
      }
    } catch (err) {
      console.warn("[WebMIDI] access failed:", err);
      midiParams.status =
        err?.name === "SecurityError"
          ? "click Refresh to allow MIDI access"
          : err.message || "MIDI access denied";
    }
    midiStatusBinding?.refresh();
  }

  midiFolder.addBinding(midiParams, "enabled", { label: "Enable" }).on("change", (ev) => {
    if (!ev.value) {
      webMidi.disconnect();
      const dev = midiDevices.find((d) => d.id === midiParams.deviceId);
      midiParams.status = dev ? `ready · ${dev.name}` : "ready";
      applyLegendEnabled();
    } else {
      if (!midiParams.deviceId && midiDevices.length) {
        midiParams.deviceId =
          findMidiDeviceByName(ccMapper.deviceName)?.id ??
          (midiDevices.length > 1 ? ALL_INPUTS_ID : midiDevices[0].id);
        midiDeviceBinding?.refresh();
      }
      connectMidiInput();
      enableLegendForWiredMidi();
    }
    midiStatusBinding?.refresh();
  });

  midiFolder.addButton({ title: "Refresh MIDI devices" }).on("click", async () => {
    if (!webMidi.isSupported()) {
      midiParams.status = "WebMIDI not supported";
      midiStatusBinding?.refresh();
      return;
    }
    midiParams.status = "requesting access…";
    midiStatusBinding?.refresh();
    try {
      const devices = await webMidi.requestAccess();
      refreshMidiDevices(devices);
      maybeAutoWireMidi(ccMapper.deviceName);
      if (!midiParams.enabled) {
        midiParams.status = devices.length
          ? `${devices.length} device(s) found`
          : "no MIDI inputs found";
      }
    } catch (err) {
      console.warn("[WebMIDI] refresh failed:", err);
      refreshMidiDevices([]);
      midiParams.status = err.message || "MIDI access denied";
    }
    midiStatusBinding?.refresh();
  });

  midiNoteBinding = midiFolder.addBinding(midiParams, "lastNote", {
    label: "Last note",
    readonly: true,
  });
  midiStatusBinding = midiFolder.addBinding(midiParams, "status", {
    label: "Status",
    readonly: true,
  });

  mappingEnabledBinding = mappingFolder
    .addBinding(mappingUi, "enabled", { label: "Enable mapping" })
    .on("change", (ev) => {
      ccMapper.setEnabled(ev.value);
      mappingUi.status = ev.value ? "mapping on" : "mapping off";
      mappingStatusBinding?.refresh();
      if (ev.value) enableLegendForWiredMidi();
      else applyLegendEnabled();
    });

  showLegendBinding = mappingFolder
    .addBinding(mappingUi, "showLegend", { label: "Show legend" })
    .on("change", () => {
      applyLegendEnabled();
    });

  xyzModeBinding = mappingFolder
    .addBinding(mappingUi, "xyzMode", {
      label: "Xyz target",
      options: {
        "model rotation": "model",
        "orbit camera": "orbit",
      },
    })
    .on("change", (ev) => {
      setMidiXyzMode(ev.value);
      mappingUi.status =
        ev.value === "orbit" ? "xyz: orbit camera" : "xyz: model rotation";
      mappingStatusBinding?.refresh();
    });

  mappingFolder
    .addBinding(MIDI_CAMERA_ZOOM, "minDistance", {
      label: "Zoom min (close)",
      min: 0.01,
      max: 20,
      step: 0.01,
    })
    .on("change", () => {
      if (MIDI_CAMERA_ZOOM.minDistance >= MIDI_CAMERA_ZOOM.maxDistance) {
        MIDI_CAMERA_ZOOM.minDistance = Math.max(
          0.01,
          MIDI_CAMERA_ZOOM.maxDistance - 0.01
        );
      }
    });
  mappingFolder
    .addBinding(MIDI_CAMERA_ZOOM, "maxDistance", {
      label: "Zoom max (far)",
      min: 0.5,
      max: 120,
      step: 0.5,
    })
    .on("change", () => {
      if (MIDI_CAMERA_ZOOM.maxDistance <= MIDI_CAMERA_ZOOM.minDistance) {
        MIDI_CAMERA_ZOOM.maxDistance = MIDI_CAMERA_ZOOM.minDistance + 0.5;
      }
    });

  mappingFolder.addBinding(MIDI_SMOOTHING, "rotationLambda", {
    label: "Rotation smooth",
    min: 1,
    max: 40,
    step: 0.5,
  });
  mappingFolder.addBinding(MIDI_SMOOTHING, "orbitLambda", {
    label: "Orbit smooth",
    min: 1,
    max: 40,
    step: 0.5,
  });
  mappingFolder.addBinding(MIDI_SMOOTHING, "zoomLambda", {
    label: "Zoom smooth",
    min: 1,
    max: 40,
    step: 0.5,
  });

  mappingFolder
    .addBinding(mappingUi, "preset", {
      label: "Preset",
      options: Object.fromEntries(
        Object.keys(MIDI_MAPPING_PRESETS).map((name) => [name, name])
      ),
    })
    .on("change", (ev) => {
      applyMappingPreset(ev.value);
    });

  mappingFolder.addButton({ title: "Reload mapping" }).on("click", () => {
    applyMappingPreset(mappingUi.preset);
  });

  mappingSectionBinding = mappingFolder.addBinding(mappingUi, "section", {
    label: "Active section",
    readonly: true,
  });
  mappingLastCcBinding = mappingFolder.addBinding(mappingUi, "lastCc", {
    label: "Last CC",
    readonly: true,
  });
  mappingStatusBinding = mappingFolder.addBinding(mappingUi, "status", {
    label: "Status",
    readonly: true,
  });

  rebuildMidiDeviceBinding();
  initMidiDevices();
  applyMappingPreset(mappingUi.preset);
  applyLegendEnabled();

  function resolveMidiDeviceName() {
    return (
      webMidi.getSelectedDevice()?.name ??
      midiDevices.find((d) => d.id === midiParams.deviceId)?.name ??
      ccMapper.deviceName ??
      null
    );
  }

  function findMidiDeviceByName(name) {
    if (!name || !midiDevices.length) return null;
    const want = name.toLowerCase();
    const scored = midiDevices
      .map((d) => {
        const n = d.name.toLowerCase();
        let score = 0;
        if (n === want) score = 100;
        else if (MidiCCMapper.namesLooselyMatch(d.name, name)) score = 50;
        else if (n.includes(want) || want.includes(n)) score = 20;
        // Prefer the MIDI port over DAW/MCU when both match
        if (score > 0 && /\bmidi\b/i.test(d.name) && !/\bdaw\b/i.test(d.name)) {
          score += 10;
        }
        if (/\bdaw\b/i.test(d.name)) score -= 5;
        return { d, score };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score);
    return scored[0]?.d ?? null;
  }

  function serializeMidiForOrganism() {
    const mapping = ccMapper.mapping
      ? JSON.parse(JSON.stringify(ccMapper.mapping))
      : null;
    return {
      version: 1,
      webMidiEnabled: Boolean(midiParams.enabled),
      deviceName: resolveMidiDeviceName(),
      mappingEnabled: Boolean(mappingUi.enabled),
      showLegend: Boolean(mappingUi.showLegend),
      xyzMode: getMidiXyzMode(),
      preset: mappingUi.preset || null,
      zoom: {
        minDistance: MIDI_CAMERA_ZOOM.minDistance,
        maxDistance: MIDI_CAMERA_ZOOM.maxDistance,
      },
      smoothing: {
        rotationLambda: MIDI_SMOOTHING.rotationLambda,
        zoomLambda: MIDI_SMOOTHING.zoomLambda,
        orbitLambda: MIDI_SMOOTHING.orbitLambda,
      },
      mapping,
    };
  }

  async function applyMidiFromOrganism(midi) {
    if (!midi || typeof midi !== "object") return;

    if (midi.zoom && typeof midi.zoom === "object") {
      if (Number.isFinite(midi.zoom.minDistance)) {
        MIDI_CAMERA_ZOOM.minDistance = midi.zoom.minDistance;
      }
      if (Number.isFinite(midi.zoom.maxDistance)) {
        MIDI_CAMERA_ZOOM.maxDistance = midi.zoom.maxDistance;
      }
      if (MIDI_CAMERA_ZOOM.minDistance >= MIDI_CAMERA_ZOOM.maxDistance) {
        MIDI_CAMERA_ZOOM.maxDistance = MIDI_CAMERA_ZOOM.minDistance + 0.5;
      }
    }

    if (midi.smoothing && typeof midi.smoothing === "object") {
      if (Number.isFinite(midi.smoothing.rotationLambda)) {
        MIDI_SMOOTHING.rotationLambda = midi.smoothing.rotationLambda;
      }
      if (Number.isFinite(midi.smoothing.zoomLambda)) {
        MIDI_SMOOTHING.zoomLambda = midi.smoothing.zoomLambda;
      }
      if (Number.isFinite(midi.smoothing.orbitLambda)) {
        MIDI_SMOOTHING.orbitLambda = midi.smoothing.orbitLambda;
      }
    }

    if (midi.xyzMode === "orbit" || midi.xyzMode === "model") {
      setMidiXyzMode(midi.xyzMode);
      mappingUi.xyzMode = midi.xyzMode;
      xyzModeBinding?.refresh();
    }

    if (typeof midi.showLegend === "boolean") {
      mappingUi.showLegend = midi.showLegend;
      showLegendBinding?.refresh();
    }
    if (typeof midi.mappingEnabled === "boolean") {
      mappingUi.enabled = midi.mappingEnabled;
      mappingEnabledBinding?.refresh();
    }
    if (midi.preset && MIDI_MAPPING_PRESETS[midi.preset]) {
      mappingUi.preset = midi.preset;
    }

    if (midi.mapping && typeof midi.mapping === "object") {
      const mapping = JSON.parse(JSON.stringify(midi.mapping));
      ccMapper.loadMapping(mapping);
      ccMapper.setEnabled(mappingUi.enabled);
      const maxParams = getMaxShapeParamCount();
      const range = mapping.sectionParameters;
      const span = range != null ? `${range.start}–${range.max}` : "—";
      mappingUi.status = `organism mapping · CC ${span} (need ≥${maxParams})`;
      syncMappingSectionDisplay();
      mappingStatusBinding?.refresh();
    } else if (midi.preset && MIDI_MAPPING_PRESETS[midi.preset]) {
      await applyMappingPreset(midi.preset);
      ccMapper.setEnabled(mappingUi.enabled);
    } else {
      ccMapper.setEnabled(mappingUi.enabled);
    }

    // Ensure we have a fresh device list before matching
    if (webMidi.isSupported()) {
      try {
        if (!midiDevices.length) {
          const devices = await webMidi.requestAccess();
          refreshMidiDevices(devices);
        } else {
          refreshMidiDevices(webMidi.listInputs());
        }
      } catch (err) {
        console.warn("[MIDI] organism restore — access failed:", err);
      }
    }

    const savedName = midi.deviceName || midi.mapping?.device?.name || null;
    const matched = findMidiDeviceByName(savedName);

    if (matched) {
      midiParams.deviceId = matched.id;
      rebuildMidiDeviceBinding();
      if (midi.webMidiEnabled) {
        midiParams.enabled = true;
        connectMidiInput();
        enableLegendForWiredMidi();
        midiParams.status = `listening · ${matched.name}`;
      } else {
        midiParams.enabled = false;
        webMidi.disconnect();
        midiParams.status = `ready · ${matched.name}`;
        applyLegendEnabled();
      }
    } else {
      // Mapping/calibration still applied; device just isn't here
      midiParams.enabled = false;
      webMidi.disconnect();
      applyLegendEnabled();
      midiParams.status = savedName
        ? `device offline · ${savedName}`
        : midiDevices.length
          ? "ready · select a device"
          : "no MIDI inputs found";
      if (savedName) {
        mappingUi.status = `mapping loaded · waiting for ${savedName}`;
        mappingStatusBinding?.refresh();
      }
    }

    midiStatusBinding?.refresh();
    showLegendBinding?.refresh();
    mappingEnabledBinding?.refresh();
    pane.refresh();
    midiPane.refresh();
    syncOrganismDirty();
  }

  async function resetMidiToDefaults() {
    MIDI_CAMERA_ZOOM.minDistance = 0.15;
    MIDI_CAMERA_ZOOM.maxDistance = 12;
    MIDI_SMOOTHING.rotationLambda = 12;
    MIDI_SMOOTHING.zoomLambda = 12;
    MIDI_SMOOTHING.orbitLambda = 12;
    setMidiXyzMode("model");
    mappingUi.xyzMode = "model";
    mappingUi.enabled = true;
    mappingUi.showLegend = true;
    mappingUi.preset = Object.keys(MIDI_MAPPING_PRESETS)[0];
    xyzModeBinding?.refresh();
    showLegendBinding?.refresh();
    mappingEnabledBinding?.refresh();
    await applyMappingPreset(mappingUi.preset);
    ccMapper.setEnabled(mappingUi.enabled);
    midiParams.enabled = false;
    webMidi.disconnect();
    midiParams.status = midiDevices.length
      ? "ready · select a device"
      : webMidi.isSupported()
        ? "no MIDI inputs found"
        : "WebMIDI not supported";
    midiStatusBinding?.refresh();
    applyLegendEnabled();
    pane.refresh();
    midiPane.refresh();
  }

  setOrganismMidiHooks({
    serialize: serializeMidiForOrganism,
    apply: applyMidiFromOrganism,
    reset: resetMidiToDefaults,
  });
  setOrganismEnvAssetHooks({
    getForSave: () => sceneSystem.getEnvAssetForSave?.() ?? null,
  });

  async function applyEnvironment() {
    if (params.customEnvEnabled && customEnvFile) {
      await sceneSystem.loadEnvironmentFromFile(customEnvFile);
      sceneSystem.scene.backgroundBlurriness = params.bgBlur;
      return;
    }
    const path = getEnvPath(params.environment);
    if (!path) {
      sceneSystem.clearEnvironment();
      return;
    }
    await sceneSystem.loadEnvironment(path, {
      format: getEnvFormat(params.environment),
    });
    sceneSystem.scene.backgroundBlurriness = params.bgBlur;
  }

  async function setEnvironment(envId) {
    if (!envId) return;
    params.customEnvEnabled = false;
    customEnvFile = null;
    customEnvFileBinding?.refresh();
    params.environment = envId;
    if (getEnvFormat(envId) === "exr") {
      params.bgBlur = 0.15;
      bgBlurBinding?.refresh();
    }
    envBinding?.refresh();
    await applyEnvironment();
  }

  return {
    pane,
    midiParams,
    ready: morphUiReady,
    refreshModulation: () => modulationUi.refresh(),
    refreshModelTexture: async () => {
      await morphUiReady;
      morphUi?.refreshModelTexture?.();
    },
    applyEnvironment,
    setEnvironment,
    applyFeatureFlag: () => morphUi?.applyFeatureFlag?.(),
    relabel() {
      decorateToolsTabs(container ?? pane.element, INSPECTOR_SECTIONS);
    },
    async loadOrganismFile(file, opts = {}) {
      await morphUiReady;
      return morphUi.loadOrganismFile(file, opts);
    },
    async openOrganism() {
      await morphUiReady;
      return morphUi.openOrganism();
    },
    async newOrganism() {
      await morphUiReady;
      return morphUi.newOrganism();
    },
    async selectShape(shape) {
      await morphUiReady;
      return morphUi.selectShape(shape);
    },
    async saveOrganism() {
      await morphUiReady;
      return morphUi.saveOrganism();
    },
    async saveOrganismAs() {
      await morphUiReady;
      return morphUi.saveOrganismAs();
    },
    async importModel(file = null, format = null) {
      await morphUiReady;
      return morphUi.importModel(file, format);
    },
  };
}
