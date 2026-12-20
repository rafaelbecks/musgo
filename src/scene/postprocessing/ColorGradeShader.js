/**
 * Color grade from LENTES' Color node (GLOW's CSS-filter levels):
 * brightness, contrast, saturation (1 = unchanged), threshold, posterize.
 * Runs after OutputPass, so it grades display-referred sRGB like a CSS filter.
 */
export const ColorGradeShader = {
  name: "ColorGradeShader",
  uniforms: {
    tDiffuse: { value: null },
    brightness: { value: 1 },
    contrast: { value: 1 },
    saturation: { value: 1 },
    threshold: { value: 0 },
    posterize: { value: 0 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float brightness;
    uniform float contrast;
    uniform float saturation;
    uniform float threshold;
    uniform float posterize;
    varying vec2 vUv;
    const vec3 LUMA = vec3(0.2126, 0.7152, 0.0722);

    void main() {
      vec4 texel = texture2D(tDiffuse, vUv);
      vec3 color = texel.rgb * brightness;
      color = (color - 0.5) * contrast + 0.5;
      color = mix(vec3(dot(color, LUMA)), color, saturation);
      if (threshold > 0.0) color = vec3(step(threshold, dot(color, LUMA)));
      if (posterize >= 2.0) color = floor(clamp(color, 0.0, 1.0) * posterize) / (posterize - 1.0);
      gl_FragColor = vec4(clamp(color, 0.0, 1.0), texel.a);
    }
  `,
};
