export const VERTEX = `#version 300 es
void main() {
  // One triangle that covers the screen.
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

export const FRAGMENT = `#version 300 es
precision highp float;

uniform vec2 uSize;
uniform float uTime;
uniform vec2 uPointer;
uniform vec3 uTop, uMid, uLow, uHill, uCloud;
uniform float uStars, uAurora;
out vec4 color;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
             mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) {
    v += a * noise(p);
    p = p * 2.03 + 17.1;
    a *= 0.5;
  }
  return v;
}

void main() {
  vec2 uv = gl_FragCoord.xy / uSize;           // y = 0 at the bottom
  float aspect = uSize.x / uSize.y;
  vec2 p = vec2(uv.x * aspect, uv.y);

  vec3 c = uv.y > 0.5 ? mix(uMid, uTop, smoothstep(0.5, 1.0, uv.y))
                      : mix(uLow, uMid, smoothstep(0.0, 0.5, uv.y));

  // Stars: one candidate per grid cell, twinkling at its own pace.
  vec2 grid = p * 38.0 + uPointer * 0.15;
  vec2 cell = floor(grid);
  float seed = hash(cell);
  vec2 offset = vec2(hash(cell + 3.1), hash(cell + 7.7)) * 0.7 + 0.15;
  float star = smoothstep(0.09, 0.0, length(fract(grid) - offset)) * step(0.82, seed);
  star *= 0.55 + 0.45 * sin(uTime * (0.6 + seed * 2.0) + seed * 40.0);
  c += star * uStars * smoothstep(0.15, 0.55, uv.y);

  // Aurora: slow curtains of light in the upper sky.
  float wave = fbm(vec2(p.x * 1.4 + uTime * 0.03, uTime * 0.02));
  float band = uv.y - (0.62 + 0.22 * wave);
  float curtain = exp(-abs(band) * (band > 0.0 ? 7.0 : 16.0));
  curtain *= 0.35 + 0.65 * fbm(vec2(p.x * 9.0 - uTime * 0.08, uv.y * 1.5));
  c += mix(vec3(0.1, 0.75, 0.55), vec3(0.45, 0.3, 0.9), smoothstep(-0.05, 0.2, band))
       * curtain * uAurora * 0.3;

  // Clouds drift sideways.
  vec2 q = vec2(p.x * 1.6 + uTime * 0.012, p.y * 4.2);
  float cloud = smoothstep(0.48, 0.85, fbm(q + fbm(q * 1.7 - uTime * 0.01)));
  c = mix(c, uCloud, cloud * 0.2 * smoothstep(0.1, 0.4, uv.y));

  // Three ridges, nearer ones darker and more responsive to the pointer.
  for (int i = 0; i < 3; i++) {
    float depth = float(i) / 2.0;
    float x = p.x * (1.3 + depth) + uPointer.x * (0.01 + 0.03 * depth) + float(i) * 11.3;
    float ridge = 0.2 - 0.075 * float(i) + (fbm(vec2(x * 1.5, float(i))) - 0.5) * 0.2;
    float edge = smoothstep(ridge + 0.002, ridge - 0.002, uv.y);
    c = mix(c, mix(mix(uLow, uHill, 0.55), uHill * (1.0 - 0.3 * depth), depth), edge);
  }

  c += (hash(gl_FragCoord.xy) - 0.5) / 160.0;  // dithering removes banding
  color = vec4(c, 1.0);
}`;
