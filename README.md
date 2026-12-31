# MUSGO

<p align="center">
  <img src="./header.png" alt="MUSGO — Morfogénesis de Unidades y Sistemas Generativos Orgánicos" width="100%" />
</p>

Browser playground for **generative 3D organisms**: grow forms from procedural primitives, sculpt the mesh by hand, dress it with materials and HDR environments, and save the whole specimen as a `.organism` file.

The app is deployed at **[musgo.luminode.studio](https://musgo.luminode.studio/)**. It can be installed as a Chrome app, which also opens `.organism` files on double-click. Press **space** to enter the editor, or drop a `.organism` to load it.

| | |
|:---:|:---:|
| <img src="./screenshots/gielis-anemona.png" alt="Gielis superformula anemone" width="100%" /> | <img src="./screenshots/lsystem-anthropod.png" alt="L-system anthropod" width="100%" /> |
| <img src="./screenshots/lsystem-bush.png" alt="L-system bush" width="100%" /> | <img src="./screenshots/gielis-insecto.png" alt="Gielis insect form" width="100%" /> |
| <img src="./screenshots/mssg-chrome-crystals.jpg" alt="Chrome minimal-surface solids" width="100%" /> | <img src="./screenshots/mssg-double-helix.jpg" alt="Double-helix minimal surface with its skeleton" width="100%" /> |

## Primitives

- **Shapes** — plane, cube, sphere, cylinder, cone, grid, torus, torus knot
- **Catenoids** — a single catenoid or a stacked chain of bells and necks, with deform and twist
- **Gielis superformula** — spherical product of two 2D superformulas
- **Baschet leaf** — folded-metal leaf after the Baschet brothers' sound sculptures
- **L-system** — Lindenmayer grammars as tapered turtle tubes (shrimp, anthropod, plant, bush, algae, dragon, …)
- **DLA (moss / coral)** — Witten–Sander diffusion-limited aggregation into branched clusters
- **Lenia creature (experimental)** — Chan’s continuous cellular automaton as a living 3D body
- **Minimal surface (MSSG)** — surfaces between two skeletal curve graphs, reshaped live as the curves move ([details](docs/minimal-surfaces.md))
- **Imported model** — GLB · OBJ · USDZ · STL (can embed in `.organism`)

## Features

- Several organisms per scene, with undo and history
- Sculpt brushes on any mesh
- Material and image textures, noise deformation, HDR environments
- Bloom and ordered-dither post-processing, and a water object (volume or plane) with underwater caustics, surface opacity, and motion ripples
- LFO modulation and MIDI CC mapping for almost every parameter
- Save and open `.organism` files; export GLB, OBJ, STL, or JSON
- Example specimens and a photogrammetry model collection
- Technical drawing (experimental): hidden-line view with draw-through edges, a live formula, and SVG export
- Output window for a second screen, and a showcase mode
- Meta Quest VR via WebXR (experimental; see [docs/vr-meta-quest.md](docs/vr-meta-quest.md))

## Run locally

```bash
npm install
npm start
```

Open [http://localhost:9990](http://localhost:9990).

**Stack:** [three.js](https://threejs.org/), [Tweakpane](https://tweakpane.github.io/docs/), [Web MIDI](https://developer.mozilla.org/en-US/docs/Web/API/Web_MIDI_API), WebXR, and File System Access / File Handling for `.organism` files.

## Acknowledgments

MUSGO implements published algorithms: the MSSG method from Prof. Dr. Mania Aghaei Meibodi and the DART Laboratory, Gielis’s superformula, Chan’s Lenia, Lindenmayer systems after *The Algorithmic Beauty of Plants*, Witten–Sander DLA, marching cubes, Taubin smoothing, and Perlin noise. Sculpting, dithering, and the UI build on open-source projects. Papers, authors, and links are listed in [ACKNOWLEDGMENTS.md](ACKNOWLEDGMENTS.md). The app lists the same notes under **Help → Research and sources**.

## License

MIT
