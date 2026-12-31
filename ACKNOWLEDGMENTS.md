# Acknowledgments

MUSGO stands on published research and open-source work. This page lists the algorithms each system implements and the code it adapts.

## Systems

### Minimal surfaces through skeletal graphs (MSSG)

- Prof. Dr. Mania Aghaei Meibodi and the [DART Laboratory](https://dartlab.umich.edu/research-project/minimal-surfaces-through-skeletal-graphs-mssg/) (Taubman College, University of Michigan), with Alireza Bayramvand and Mehrad Mahnia (FabTory) — *Minimal Surfaces through Skeletal Graphs*. Reference implementations: [DART-Research/MSSG](https://github.com/DART-Research/MSSG) and [DART-Research/BSSG](https://github.com/DART-Research/BSSG). [Project video](https://www.youtube.com/watch?v=MUWnp1-pv3U).
- Alan H. Schoen, *Infinite periodic minimal surfaces without self-intersections* (NASA TN D-5541, 1970) — the [gyroid](https://en.wikipedia.org/wiki/Gyroid) and F-RD surfaces whose skeletal graphs are used as presets; H. A. Schwarz for the P and D surfaces. See also [minimal surface on Wikipedia](https://en.wikipedia.org/wiki/Minimal_surface).
- William E. Lorensen and Harvey E. Cline, [*Marching cubes*](https://doi.org/10.1145/37402.37422) (SIGGRAPH 1987), with the edge and triangle tables from [Paul Bourke](https://paulbourke.net/geometry/polygonise/) as shipped in three.js. See also [marching cubes on Wikipedia](https://en.wikipedia.org/wiki/Marching_cubes).
- Gabriel Taubin, [*A signal processing approach to fair surface design*](https://doi.org/10.1145/218380.218473) (SIGGRAPH 1995) — λ|μ mesh smoothing.
- Per-Erik Danielsson, *Euclidean distance mapping* (Computer Graphics and Image Processing, 1980) — the vector-propagation idea behind the distance field sweeps.

### Gielis superformula

- Johan Gielis, [*A generic geometric transformation that unifies a wide range of natural and abstract shapes*](https://doi.org/10.3732/ajb.90.3.333) (American Journal of Botany, 2003). See also the [superformula on Wikipedia](https://en.wikipedia.org/wiki/Superformula). MUSGO uses the spherical product of two 2D superformulas.

### Lenia

- Bert Wang-Chak Chan, [*Lenia — Biology of Artificial Life*](https://arxiv.org/abs/1812.05433) (Complex Systems, 2019). Kernel shells, growth functions, run-length-encoded seeds and the species presets come from [Chakazul/Lenia](https://github.com/Chakazul/Lenia) (MIT). See also [Lenia on Wikipedia](https://en.wikipedia.org/wiki/Lenia).

### L-systems

- Aristid Lindenmayer's rewriting systems and the turtle interpretation from Przemysław Prusinkiewicz and Aristid Lindenmayer, [*The Algorithmic Beauty of Plants*](https://algorithmicbotany.org/papers/#abop) (1990). See also [L-system on Wikipedia](https://en.wikipedia.org/wiki/L-system) and [Aristid Lindenmayer](https://en.wikipedia.org/wiki/Aristid_Lindenmayer). Grammar presets were inspired by [metafysica.nl's L-system collection](https://www.metafysica.nl/l_systems.html).

### DLA (moss / coral)

- T. A. Witten and L. M. Sander, [*Diffusion-limited aggregation, a kinetic critical phenomenon*](https://doi.org/10.1103/PhysRevLett.47.1400) (Physical Review Letters, 1981). See also [diffusion-limited aggregation on Wikipedia](https://en.wikipedia.org/wiki/Diffusion-limited_aggregation).
- [Softology](https://softologyblog.wordpress.com/2017/05/22/pushing-3d-diffusion-limited-aggregation-even-further/)'s 3D DLA notes (launch sphere, neighbour counts, stick rules) and [Arts 'n Science](https://artsnscience.eu/diffusion-limited-aggregation/)'s geometry-nodes DLA (flow-field bias).

### Catenoids

- The catenoid, the first minimal surface found after the plane (Leonhard Euler, 1744). See [catenoid on Wikipedia](https://en.wikipedia.org/wiki/Catenoid). The stacked mode chains catenoid bells with connecting necks.

### Baschet leaf

- The folded-metal sound sculptures of [Bernard and François Baschet](https://en.wikipedia.org/wiki/Baschet_Brothers), which the leaf outline and fold imitate.

## Rendering and tools

- Ken Perlin, [*Improving noise*](https://mrl.cs.nyu.edu/~perlin/noise/) (SIGGRAPH 2002) — the seeded gradient noise behind noise deformation and MSSG drift. See also [Perlin noise on Wikipedia](https://en.wikipedia.org/wiki/Perlin_noise).
- [three.js](https://threejs.org/) — renderer, loaders, exporters, and the `Water` addon used by the underwater environment.
- Garrett Johnson, [three-edge-projection](https://github.com/gkjohnson/three-edge-projection) (MIT) and [three-mesh-bvh](https://github.com/gkjohnson/three-mesh-bvh) — hidden-line edge projection used by technical-drawing SVG export.
- [achrefelouafi/WaterThreeJS](https://github.com/achrefelouafi/WaterThreeJS) (MIT) — procedural underwater caustic pattern and the optional plane-water immersion fog.
- Evan Wallace, [WebGL Water](https://madebyevan.com/webgl-water/) — reference for underwater caustics, submerged lighting, and the heightfield ripples that follow objects moving through the surface.
- [three.js sculpt example](https://threejs.org/examples/webgl_sculpt.html) (Sculptor brush model) and [marmelab/sculpt-3D](https://github.com/marmelab/sculpt-3D) — sculpt brushes (MIT).
- Blender sculpt brush icons — toolbar previews (CC0; see [`assets/sculpt-icons/ATTRIBUTION.md`](assets/sculpt-icons/ATTRIBUTION.md)).
- [samwhitford/threejs-ordered-dithering-effect](https://github.com/samwhitford/threejs-ordered-dithering-effect) (MIT) — ordered dithering pass, via Cartografías Imposibles / LENTES; Bryce Bayer's ordered dither matrix.
- [Tweakpane](https://tweakpane.github.io/docs/) and [@0b5vr/tweakpane-plugin-rotation](https://github.com/0b5vr/tweakpane-plugin-rotation) — parameter UI.
- Curtis Hu, [tweakpane-latex](https://github.com/curtisjhu/tweakpane-latex) (MIT), with [KaTeX](https://katex.org/) — live formulae in the technical-drawing panel.
- LFO modulation and MIDI CC mapping adapted from GLOW.
