/**
 * Procedural underwater caustics, adapted from the MIT-licensed
 * WaterThreeJS caustic (itself a tileable layered-ripple pattern).
 * Evaluated in the fragment shader so it stays cheap and asset-free.
 */
export const CAUSTIC_GLSL = /* glsl */ `
float uwCausticPattern(vec2 uv, float t) {
  vec2 p = mod(uv * 6.2831853, 6.2831853) - 250.0;
  vec2 i = p;
  float c = 1.0;
  float inten = 0.0045;
  for (int n = 0; n < 3; n++) {
    float tt = t * (1.0 - (3.5 / float(n + 1)));
    i = p + vec2(cos(tt - i.x) + sin(tt + i.y), sin(tt - i.y) + cos(tt + i.x));
    c += 1.0 / length(vec2(p.x / (sin(i.x + tt) / inten), p.y / (cos(i.y + tt) / inten)));
  }
  c /= 3.0;
  c = 1.17 - pow(c, 1.4);
  return clamp(pow(abs(c), 8.0), 0.0, 1.0);
}

float uwCausticField(vec2 uv, float t, vec2 flow) {
  float c1 = uwCausticPattern(uv + flow, t);
  float c2 = uwCausticPattern(uv * 1.37 - flow * 0.7 + 15.0, t * 1.3);
  return min(c1, c2) + 0.35 * c1 * c2;
}
`;
