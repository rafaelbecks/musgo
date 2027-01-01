# Agradecimientos

MUSGO se apoya en investigación publicada y en trabajo open source. Esta página lista los algoritmos que implementa cada sistema y el código que adapta.

## Sistemas

### Superficies mínimas mediante grafos esqueléticos (MSSG)

- Prof. Dr. Mania Aghaei Meibodi y el [DART Laboratory](https://dartlab.umich.edu/research-project/minimal-surfaces-through-skeletal-graphs-mssg/) (Taubman College, University of Michigan), con Alireza Bayramvand y Mehrad Mahnia (FabTory) — *Minimal Surfaces through Skeletal Graphs*. Implementaciones de referencia: [DART-Research/MSSG](https://github.com/DART-Research/MSSG) y [DART-Research/BSSG](https://github.com/DART-Research/BSSG). [Video del proyecto](https://www.youtube.com/watch?v=MUWnp1-pv3U).
- Alan H. Schoen, *Infinite periodic minimal surfaces without self-intersections* (NASA TN D-5541, 1970) — el [giroide](https://en.wikipedia.org/wiki/Gyroid) y las superficies F-RD cuyos grafos esqueléticos se usan como presets; H. A. Schwarz por las superficies P y D. Ver también [superficie mínima en Wikipedia](https://en.wikipedia.org/wiki/Minimal_surface).
- William E. Lorensen y Harvey E. Cline, [*Marching cubes*](https://doi.org/10.1145/37402.37422) (SIGGRAPH 1987), con las tablas de aristas y triángulos de [Paul Bourke](https://paulbourke.net/geometry/polygonise/) tal como las incluye three.js. Ver también [marching cubes en Wikipedia](https://en.wikipedia.org/wiki/Marching_cubes).
- Gabriel Taubin, [*A signal processing approach to fair surface design*](https://doi.org/10.1145/218380.218473) (SIGGRAPH 1995) — suavizado de malla λ|μ.
- Per-Erik Danielsson, *Euclidean distance mapping* (Computer Graphics and Image Processing, 1980) — la idea de propagación vectorial detrás de los barridos del campo de distancia.

### Superfórmula de Gielis

- Johan Gielis, [*A generic geometric transformation that unifies a wide range of natural and abstract shapes*](https://doi.org/10.3732/ajb.90.3.333) (American Journal of Botany, 2003). Ver también la [superfórmula en Wikipedia](https://en.wikipedia.org/wiki/Superformula). MUSGO usa el producto esférico de dos superfórmulas 2D.

### Lenia

- Bert Wang-Chak Chan, [*Lenia — Biology of Artificial Life*](https://arxiv.org/abs/1812.05433) (Complex Systems, 2019). Los cascarones del kernel, las funciones de crecimiento, las semillas run-length y los presets de especies vienen de [Chakazul/Lenia](https://github.com/Chakazul/Lenia) (MIT). Ver también [Lenia en Wikipedia](https://en.wikipedia.org/wiki/Lenia).

### L-systems

- Los sistemas de reescritura de Aristid Lindenmayer y la interpretación turtle de Przemysław Prusinkiewicz y Aristid Lindenmayer, [*The Algorithmic Beauty of Plants*](https://algorithmicbotany.org/papers/#abop) (1990). Ver también [L-system en Wikipedia](https://en.wikipedia.org/wiki/L-system) y [Aristid Lindenmayer](https://en.wikipedia.org/wiki/Aristid_Lindenmayer). Los presets de gramática se inspiraron en la [colección de L-systems de metafysica.nl](https://www.metafysica.nl/l_systems.html).

### DLA (musgo / coral)

- T. A. Witten y L. M. Sander, [*Diffusion-limited aggregation, a kinetic critical phenomenon*](https://doi.org/10.1103/PhysRevLett.47.1400) (Physical Review Letters, 1981). Ver también [agregación limitada por difusión en Wikipedia](https://en.wikipedia.org/wiki/Diffusion-limited_aggregation).
- Las notas de DLA 3D de [Softology](https://softologyblog.wordpress.com/2017/05/22/pushing-3d-diffusion-limited-aggregation-even-further/) (esfera de lanzamiento, conteo de vecinos, reglas de adhesión) y el DLA con geometry nodes de [Arts 'n Science](https://artsnscience.eu/diffusion-limited-aggregation/) (sesgo por campo de flujo).

### Catenoides

- El catenoide, la primera superficie mínima hallada después del plano (Leonhard Euler, 1744). Ver [catenoide en Wikipedia](https://en.wikipedia.org/wiki/Catenoid). El modo apilado encadena campanas de catenoide con cuellos de conexión.

### Hoja Baschet

- Las esculturas sonoras de metal plegado de [Bernard y François Baschet](https://en.wikipedia.org/wiki/Baschet_Brothers), que imitan el contorno y el pliegue de la hoja.

## Render y herramientas

- Ken Perlin, [*Improving noise*](https://mrl.cs.nyu.edu/~perlin/noise/) (SIGGRAPH 2002) — el ruido de gradiente con semilla detrás de la deformación por ruido y del drift de MSSG. Ver también [ruido de Perlin en Wikipedia](https://en.wikipedia.org/wiki/Perlin_noise).
- [three.js](https://threejs.org/) — renderer, loaders, exporters y el addon `Water` que usa el entorno submarino.
- Garrett Johnson, [three-edge-projection](https://github.com/gkjohnson/three-edge-projection) (MIT) y [three-mesh-bvh](https://github.com/gkjohnson/three-mesh-bvh) — proyección de aristas con líneas ocultas que usa la exportación SVG del dibujo técnico.
- [achrefelouafi/WaterThreeJS](https://github.com/achrefelouafi/WaterThreeJS) (MIT) — patrón procedural de cáusticas submarinas y la niebla opcional de inmersión en agua plana.
- Evan Wallace, [WebGL Water](https://madebyevan.com/webgl-water/) — referencia para cáusticas submarinas, iluminación sumergida y las ondas de heightfield que siguen a los objetos al cruzar la superficie.
- [ejemplo de sculpt de three.js](https://threejs.org/examples/webgl_sculpt.html) (modelo de pinceles Sculptor) y [marmelab/sculpt-3D](https://github.com/marmelab/sculpt-3D) — pinceles de sculpt (MIT).
- Iconos de pinceles de sculpt de Blender — vistas previas de la barra (CC0; ver [`assets/sculpt-icons/ATTRIBUTION.md`](assets/sculpt-icons/ATTRIBUTION.md)).
- [samwhitford/threejs-ordered-dithering-effect](https://github.com/samwhitford/threejs-ordered-dithering-effect) (MIT) — pase de dithering ordenado, vía Cartografías Imposibles / LENTES; la matriz de dither ordenado de Bryce Bayer.
- [Tweakpane](https://tweakpane.github.io/docs/) y [@0b5vr/tweakpane-plugin-rotation](https://github.com/0b5vr/tweakpane-plugin-rotation) — UI de parámetros.
- Curtis Hu, [tweakpane-latex](https://github.com/curtisjhu/tweakpane-latex) (MIT), con [KaTeX](https://katex.org/) — fórmulas en vivo en el panel de dibujo técnico.
- Modulación LFO y mapeo MIDI CC adaptados de GLOW.
