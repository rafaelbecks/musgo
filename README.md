# MUSGO

<p align="center">
  <img src="./header.png" alt="MUSGO — Morfogénesis de Unidades y Sistemas Generativos Orgánicos" width="100%" />
</p>

Browser playground for **generative 3D organisms**: grow forms from procedural primitives, sculpt the mesh by hand, dress it with materials and HDR environments, and save the whole specimen as a `.organism` file.

Open the app (or press **space**) to enter the editor — or drop a `.organism` to load it.

**Live demo:** [musgo.luminode.studio](http://musgo.luminode.studio/)

| | |
|:---:|:---:|
| <img src="./screenshots/gielis-anemona.png" alt="Gielis superformula anemone" width="100%" /> | <img src="./screenshots/lsystem-anthropod.png" alt="L-system anthropod" width="100%" /> |
| <img src="./screenshots/lsystem-bush.png" alt="L-system bush" width="100%" /> | <img src="./screenshots/gielis-insecto.png" alt="Gielis insect form" width="100%" /> |

## Primitives

- **Torus / torus knot** — classic ring forms
- **Minimal surfaces** — Chen–Gackstätter and López–Ros (catenoid or stacked)
- **Gielis superformula** — spherical product of two 2D superformulas
- **Baschet leaf** — folded-metal leaf lofted into a shell
- **L-system** — rewrite grammars as tapered tubes (shrimp, anthropod, plant, bush, algae, dragon, …)
- **DLA (moss / coral)** — diffusion-limited aggregation into branched clusters
- **Lenia creature (experimental)** — Chan’s continuous cellular automaton as a living 3D body (species presets from the Lenia bestiary; plane omitted)
- **Minimal surface (MSSG)** — quasi-minimal surfaces from two skeletal curve graphs, reshaped live as the curves move (see below)
- **Imported model** — GLB · OBJ · USDZ · STL (can embed in `.organism`)

## Minimal surfaces through skeletal graphs

The MSSG system is a browser port of **Minimal Surfaces through Skeletal Graphs** by Prof. Dr. Mania Aghaei Meibodi and the [DART Laboratory](https://dartlab.umich.edu/research-project/minimal-surfaces-through-skeletal-graphs-mssg/) (Taubman College, University of Michigan), with Alireza Bayramvand and Mehrad Mahnia (FabTory). The surface is the set of points equidistant to two curve families A and B, the zero level set of `dist(p, A) − dist(p, B)`, extracted with marching cubes. The reference implementations are [DART-Research/MSSG](https://github.com/DART-Research/MSSG) (paper pipeline and Grasshopper component) and [DART-Research/BSSG](https://github.com/DART-Research/BSSG) (Grasshopper plugin); watch the [MSSG video](https://www.youtube.com/watch?v=MUWnp1-pv3U).

What the port keeps from the paper: Schwarz P and Schoen F-RD skeletal graphs, iso offset τ, the normalized field `(dA − dB)/(dA + dB)`, Gaussian field smoothing, boundary-pinned mesh smoothing, and BSSG’s labyrinth solids. Additions here:

- More skeletons: Schwarz D (diamond nets), gyroid (srs nets), skew-line tower, double helix, rings with an axis, and a torus knot with its core
- Skeleton motion: shift or rotate set B against A, twist, counter-waves, and noise drift, animated by **flow** — topology changes as the curves pass each other
- Thick shell mode, sphere or cylinder domains for closed solids, and a B weight (`dA − w·dB`)
- Every numeric control is MIDI- and LFO-modulable; the curve overlay uses BSSG’s colours (A red, B cyan)

Distances are exact point-to-segment values found by sweeping nearest-segment ids through the grid, so the field rebuilds within a frame or two at the default resolution.

## Sculpt

Open the brush button (bottom-right of the viewer) for a toolbar of mesh brushes. Tools follow the [three.js sculpt example](https://threejs.org/examples/webgl_sculpt.html) / Sculptor brush model (MIT), with size, strength, detail, and axis symmetry. Toolbar icons are Blender sculpt brushicons (see [`assets/sculpt-icons/ATTRIBUTION.md`](assets/sculpt-icons/ATTRIBUTION.md)).

| Tool | Role |
|---|---|
| Select | Orbit / pick without deforming |
| Clay | Build toward a plane offset along the surface normal |
| Brush | Soft draw along the normal |
| Inflate | Expand or shrink along normals (Shift = negative) |
| Smooth | Relax toward neighbors |
| Flatten | Pull toward the average brush plane |
| Pinch | Pull vertices toward the brush center |
| Crease | Sharper pinch / crease |
| Drag | Move surface with the pointer |
| Scale | Scale the brushed region |


## Desktop (WIP)

A local offline build for **macOS and Windows** is in progress on [`spike/electrobun-desktop`](https://github.com/rafaelbecks/resonant-torus/tree/spike/electrobun-desktop), using [Electrobun](https://framework.blackboard.sh/electrobun/).

## Run

```bash
npm install
npm start
```

Open [http://localhost:9990](http://localhost:9990)

**Meta Quest VR** — WebXR immersive view; see [docs/vr-meta-quest.md](docs/vr-meta-quest.md).

**Stack**
- [Three.js](https://threejs.org/) — 3D viewer
- [WebXR](https://threejs.org/docs/#VRButton) — Meta Quest VR ([docs](docs/vr-meta-quest.md))
- [Tweakpane](https://tweakpane.github.io/docs/) — parameter UI
- [Web MIDI API](https://developer.mozilla.org/en-US/docs/Web/API/Web_MIDI_API) — live control
- File System Access / File Handling — `.organism` load & save (PWA)
- [three.js Sculptor](https://threejs.org/examples/webgl_sculpt.html) / [sculpt-3D](https://github.com/marmelab/sculpt-3D) — sculpt brush models (MIT)
- Blender sculpt brushicons — toolbar previews (CC0; see [`assets/sculpt-icons/ATTRIBUTION.md`](assets/sculpt-icons/ATTRIBUTION.md))

## License

MIT
