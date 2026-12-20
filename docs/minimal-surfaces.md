# Minimal surfaces through skeletal graphs

The MSSG system is a browser port of **Minimal Surfaces through Skeletal Graphs** by Prof. Dr. Mania Aghaei Meibodi and the [DART Laboratory](https://dartlab.umich.edu/research-project/minimal-surfaces-through-skeletal-graphs-mssg/) (Taubman College, University of Michigan), with Alireza Bayramvand and Mehrad Mahnia (FabTory). The surface is the set of points equidistant to two curve families A and B, the zero level set of `dist(p, A) − dist(p, B)`, extracted with marching cubes. The reference implementations are [DART-Research/MSSG](https://github.com/DART-Research/MSSG) (paper pipeline and Grasshopper component) and [DART-Research/BSSG](https://github.com/DART-Research/BSSG) (Grasshopper plugin); watch the [MSSG video](https://www.youtube.com/watch?v=MUWnp1-pv3U).

| | |
|:---:|:---:|
| <img src="../screenshots/mssg-chrome-crystals.jpg" alt="Chrome MSSG solids" width="100%" /> | <img src="../screenshots/mssg-double-helix.jpg" alt="Double-helix MSSG shell with its skeleton" width="100%" /> |

## What the port keeps

Schwarz P and Schoen F-RD skeletal graphs, iso offset τ, the normalized field `(dA − dB)/(dA + dB)`, Gaussian field smoothing, boundary-pinned mesh smoothing, and BSSG’s labyrinth solids.

## What it adds

- More skeletons: Schwarz D (diamond nets), gyroid (srs nets), skew-line tower, double helix, rings with an axis, and a torus knot with its core
- Skeleton motion: shift or rotate set B against A, twist, counter-waves, and noise drift, animated by **flow** — topology changes as the curves pass each other. **Still skeleton** pauses all motion without losing the settings.
- Thick shell mode, sphere or cylinder domains for closed solids, and a B weight (`dA − w·dB`)
- Every numeric control is MIDI- and LFO-modulable; the curve overlay uses BSSG’s colours (A red, B cyan)

Distances are exact point-to-segment values found by sweeping nearest-segment ids through the grid, so the field rebuilds within a frame or two at the default resolution. The code lives in [`src/morphogenesis/mssg/`](../src/morphogenesis/mssg/).

Further credits are in [ACKNOWLEDGMENTS.md](../ACKNOWLEDGMENTS.md).
