/**
 * Ordered dither shader adapted from
 * https://github.com/samwhitford/threejs-ordered-dithering-effect (MIT),
 * as used by Cartografías Imposibles.
 *
 * LENTES extras: amount mix, Rec.709 saturate, and SVG-style table crush
 * (slider v → discrete transfer "v (1 - v)" per channel).
 */
const OrderedDitherShader = {
  name: "OrderedDitherShader",

  uniforms: {
    tDiffuse: { value: null },
    thresholdMapSize: { value: 4 },
    scale: { value: 4 },
    amount: { value: 1 },
    saturate: { value: 1 },
    crush: { value: 0 },
    table: { value: null },
    /** 0 = Bayer ladder (cross grid). 1 = clustered-dot threshold texture. */
    algorithm: { value: 0 },
    thresholdMap: { value: null },
    mapTexSize: { value: 16 },
  },

  vertexShader: /* glsl */ `
    varying vec2 vUv;

    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`,

  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float thresholdMapSize;
    uniform float scale;
    uniform float amount;
    uniform float saturate;
    uniform float crush;
    uniform vec3 table;
    uniform float algorithm;
    uniform sampler2D thresholdMap;
    uniform float mapTexSize;
    varying vec2 vUv;

    float luma(vec3 color) {
      return dot(color, vec3(0.3, 0.6, 0.1));
    }

    float luma(vec4 color) {
      return dot(color.rgb, vec3(0.3, 0.6, 0.2));
    }

    float dither8x8(vec2 position, float brightness) {
      int x = int(mod(position.x, 8.0));
      int y = int(mod(position.y, 8.0));
      int index = x + y * 8;
      float limit = 0.0;

      if (x < 8) {
        if (index == 0) limit = 0.0;
        if (index == 1) limit = 0.515625;
        if (index == 2) limit = 0.140625;
        if (index == 3) limit = 0.640625;
        if (index == 4) limit = 0.046875;
        if (index == 5) limit = 0.546875;
        if (index == 6) limit = 0.171875;
        if (index == 7) limit = 0.671875;
        if (index == 8) limit = 0.765625;
        if (index == 9) limit = 0.265625;
        if (index == 10) limit = 0.890625;
        if (index == 11) limit = 0.390625;
        if (index == 12) limit = 0.796875;
        if (index == 13) limit = 0.296875;
        if (index == 14) limit = 0.921875;
        if (index == 15) limit = 0.421875;
        if (index == 16) limit = 0.203125;
        if (index == 17) limit = 0.703125;
        if (index == 18) limit = 0.078125;
        if (index == 19) limit = 0.578125;
        if (index == 20) limit = 0.234375;
        if (index == 21) limit = 0.734375;
        if (index == 22) limit = 0.109375;
        if (index == 23) limit = 0.609375;
        if (index == 24) limit = 0.953125;
        if (index == 25) limit = 0.453125;
        if (index == 26) limit = 0.828125;
        if (index == 27) limit = 0.328125;
        if (index == 28) limit = 0.984375;
        if (index == 29) limit = 0.484375;
        if (index == 30) limit = 0.859375;
        if (index == 31) limit = 0.359375;
        if (index == 32) limit = 0.0625;
        if (index == 33) limit = 0.5625;
        if (index == 34) limit = 0.1875;
        if (index == 35) limit = 0.6875;
        if (index == 36) limit = 0.03125;
        if (index == 37) limit = 0.53125;
        if (index == 38) limit = 0.15625;
        if (index == 39) limit = 0.65625;
        if (index == 40) limit = 0.8125;
        if (index == 41) limit = 0.3125;
        if (index == 42) limit = 0.9375;
        if (index == 43) limit = 0.4375;
        if (index == 44) limit = 0.78125;
        if (index == 45) limit = 0.28125;
        if (index == 46) limit = 0.90625;
        if (index == 47) limit = 0.40625;
        if (index == 48) limit = 0.25;
        if (index == 49) limit = 0.75;
        if (index == 50) limit = 0.125;
        if (index == 51) limit = 0.625;
        if (index == 52) limit = 0.21875;
        if (index == 53) limit = 0.71875;
        if (index == 54) limit = 0.09375;
        if (index == 55) limit = 0.59375;
        if (index == 56) limit = 1.0;
        if (index == 57) limit = 0.5;
        if (index == 58) limit = 0.875;
        if (index == 59) limit = 0.375;
        if (index == 60) limit = 0.96875;
        if (index == 61) limit = 0.46875;
        if (index == 62) limit = 0.84375;
        if (index == 63) limit = 0.34375;
      }

      return brightness < limit ? 0.0 : 1.0;
    }

    vec4 dither8x8(vec2 position, vec4 color) {
      return vec4(color.rgb * dither8x8(position, luma(color)), 1.0);
    }

    float dither4x4(vec2 position, float brightness) {
      int x = int(mod(position.x, 4.0));
      int y = int(mod(position.y, 4.0));
      int index = x + y * 4;
      float limit = 0.0;

      if (x < 4) {
        if (index == 0) limit = 0.0;
        if (index == 1) limit = 0.5625;
        if (index == 2) limit = 0.1875;
        if (index == 3) limit = 0.6875;
        if (index == 4) limit = 0.8125;
        if (index == 5) limit = 0.3125;
        if (index == 6) limit = 0.9375;
        if (index == 7) limit = 0.4375;
        if (index == 8) limit = 0.25;
        if (index == 9) limit = 0.75;
        if (index == 10) limit = 0.125;
        if (index == 11) limit = 0.625;
        if (index == 12) limit = 1.0;
        if (index == 13) limit = 0.5;
        if (index == 14) limit = 0.875;
        if (index == 15) limit = 0.375;
      }

      return brightness < limit ? 0.0 : 1.0;
    }

    vec4 dither4x4(vec2 position, vec4 color) {
      return vec4(color.rgb * dither4x4(position, luma(color)), 1.0);
    }

    float dither2x2(vec2 position, float brightness) {
      int x = int(mod(position.x, 2.0));
      int y = int(mod(position.y, 2.0));
      int index = x + y * 2;
      float limit = 0.0;

      if (x < 8) {
        if (index == 0) limit = 0.25;
        if (index == 1) limit = 0.75;
        if (index == 2) limit = 1.00;
        if (index == 3) limit = 0.50;
      }

      return brightness < limit ? 0.0 : 1.0;
    }

    vec4 dither2x2(vec2 position, vec4 color) {
      return vec4(color.rgb * dither2x2(position, luma(color)), 1.0);
    }

    float clusteredDot(vec2 position, float brightness) {
      vec2 cell = mod(floor(position), mapTexSize);
      float limit = texture2D(thresholdMap, (cell + 0.5) / mapTexSize).r;
      return brightness < limit ? 0.0 : 1.0;
    }

    void main() {
      float scaleClean = floor(scale / 0.5) * 0.5;
      if (scaleClean < 0.5) scaleClean = 0.5;
      vec4 color = texture2D(tDiffuse, vUv);
      vec2 position = gl_FragCoord.xy / scaleClean;
      vec4 dithered;
      if (algorithm > 0.5) {
        float bit = clusteredDot(position, luma(color));
        dithered = vec4(color.rgb * bit, 1.0) * 3.0;
      } else if (thresholdMapSize == 2.0) {
        dithered = dither2x2(position, color) * 3.0;
      } else if (thresholdMapSize == 4.0) {
        dithered = dither4x4(position, color) * 3.0;
      } else {
        dithered = dither8x8(position, color) * 3.0;
      }
      vec3 rgb = mix(color.rgb, dithered.rgb, clamp(amount, 0.0, 1.0));
      float luma709 = dot(rgb, vec3(0.2126, 0.7152, 0.0722));
      rgb = mix(vec3(luma709), rgb, saturate);
      vec3 crushed = vec3(
        rgb.r < 0.5 ? table.r : 1.0 - table.r,
        rgb.g < 0.5 ? table.g : 1.0 - table.g,
        rgb.b < 0.5 ? table.b : 1.0 - table.b
      );
      rgb = mix(rgb, crushed, clamp(crush, 0.0, 1.0));
      gl_FragColor = vec4(clamp(rgb, 0.0, 1.0), 1.0);
    }`,
};

export { OrderedDitherShader };
