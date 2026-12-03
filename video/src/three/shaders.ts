// GLSL for the 3D world. Everything time-based is driven by uniforms set from useCurrentFrame().

export const terrainVert = /* glsl */ `
uniform vec2 uCurveC;
uniform float uCurv;
varying vec2 vUv;
varying vec3 vWorld;
varying vec3 vNormal;
varying float vDist;
void main() {
  vUv = uv;
  vec3 p = position;
  float d = distance(p.xz, uCurveC);
  p.y -= d * d * uCurv;
  vWorld = p;
  vNormal = normal;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vDist = -mv.z;
  gl_Position = projectionMatrix * mv;
}
`;

export const terrainFrag = /* glsl */ `
uniform sampler2D uColor;
uniform sampler2D uMasks;
uniform vec3 uSunDir;
uniform vec3 uSunCol;
uniform vec3 uAmb;
uniform float uByz;
uniform float uSas;
uniform float uByzR;
uniform float uSasR;
uniform vec2 uByzC;
uniform vec2 uSasC;
uniform float uNight;
uniform vec2 uSpotPos;
uniform float uSpot;
uniform float uSpotR;
uniform vec3 uFogCol;
uniform float uFogD;
uniform float uTime;
uniform float uSand;
uniform float uFront;
varying vec2 vUv;
varying vec3 vWorld;
varying vec3 vNormal;
varying float vDist;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

void main() {
  vec3 base = texture2D(uColor, vUv).rgb;
  vec3 m = texture2D(uMasks, vUv).rgb;
  vec3 n = normalize(vNormal);
  float lit = max(dot(n, normalize(uSunDir)), 0.0);
  vec3 col = base * (uAmb + uSunCol * lit);

  // empires spread from their capitals as a wave of light
  float db = distance(vWorld.xz, uByzC);
  float ds = distance(vWorld.xz, uSasC);
  float rb = smoothstep(uByzR, uByzR - 90.0, db);
  float rs = smoothstep(uSasR, uSasR - 90.0, ds);
  float b = m.r * uByz * rb;
  float s = m.g * uSas * rs;
  col = mix(col, col * vec3(1.45, 1.08, 0.55) + vec3(0.06, 0.035, 0.0), b * 0.6);
  col = mix(col, col * vec3(1.35, 0.42, 0.45) + vec3(0.05, 0.0, 0.006), s * 0.62);
  // glowing border bands
  float eb = smoothstep(0.08, 0.45, m.r) * (1.0 - smoothstep(0.45, 0.9, m.r));
  float es = smoothstep(0.08, 0.45, m.g) * (1.0 - smoothstep(0.45, 0.9, m.g));
  float shimmer = 0.75 + 0.25 * sin(uTime * 0.05 + vWorld.x * 0.05 + vWorld.z * 0.03);
  col += vec3(1.0, 0.62, 0.18) * eb * uByz * rb * 0.55 * shimmer;
  col += vec3(1.0, 0.18, 0.22) * es * uSas * rs * 0.55 * shimmer;
  // leading edge of the reveal wave
  col += vec3(1.0, 0.75, 0.35) * m.r * uByz * exp(-pow((db - uByzR + 45.0) / 18.0, 2.0)) * 0.9;
  col += vec3(1.0, 0.3, 0.3) * m.g * uSas * exp(-pow((ds - uSasR + 45.0) / 18.0, 2.0)) * 0.9;
  // contested frontier heat
  float fr = m.r * m.g * 4.0;
  col += vec3(1.0, 0.35, 0.08) * clamp(fr, 0.0, 1.0) * uFront * (0.6 + 0.4 * sin(uTime * 0.21 + vWorld.z * 0.2));

  // warm desert grade
  col = mix(col, col * vec3(1.12, 0.98, 0.82), uSand * m.b);

  // night with a single warm light (Mecca)
  float sd = distance(vWorld.xz, uSpotPos);
  float spot = exp(-pow(sd / uSpotR, 2.0)) * uSpot;
  vec3 night = col * vec3(0.16, 0.2, 0.32) + base * vec3(0.012, 0.018, 0.035);
  col = mix(col, night, uNight * (1.0 - spot));
  col += base * vec3(1.0, 0.72, 0.38) * spot * (0.25 + 0.65 * uNight);

  float fog = 1.0 - exp(-pow(vDist * uFogD, 2.0));
  // dissolve the slab edges into the haze
  float edge = smoothstep(0.0, 0.07, vUv.x) * smoothstep(1.0, 0.93, vUv.x) * smoothstep(0.0, 0.1, vUv.y) * smoothstep(1.0, 0.9, vUv.y);
  fog = max(fog, 1.0 - edge);
  col = mix(col, uFogCol, clamp(fog, 0.0, 1.0));
  gl_FragColor = vec4(col, 1.0);
}
`;

export const waterVert = /* glsl */ `
uniform vec2 uCurveC;
uniform float uCurv;
varying vec2 vUv;
varying vec3 vWorld;
varying float vDist;
void main() {
  vUv = uv;
  vec3 p = position;
  float d = distance(p.xz, uCurveC);
  p.y -= d * d * uCurv;
  vWorld = p;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vDist = -mv.z;
  gl_Position = projectionMatrix * mv;
}
`;

export const waterFrag = /* glsl */ `
uniform sampler2D uMasks;
uniform vec3 uSunDir;
uniform vec3 uSunCol;
uniform vec3 uSky;
uniform vec3 uCamPos;
uniform float uTime;
uniform float uNight;
uniform vec3 uFogCol;
uniform float uFogD;
varying vec2 vUv;
varying vec3 vWorld;
varying float vDist;
void main() {
  float land = texture2D(uMasks, vUv).b;
  if (land > 0.5) discard;
  vec2 q = vWorld.xz * 0.35;
  float t = uTime * 0.03;
  vec3 n = normalize(vec3(
    0.06 * (sin(q.x * 1.7 + t) + 0.6 * sin(q.x * 3.1 - q.y * 1.3 + t * 1.7) + 0.3 * sin(q.y * 5.3 + t * 2.3)),
    1.0,
    0.06 * (cos(q.y * 1.9 - t * 1.2) + 0.6 * cos(q.y * 2.7 + q.x * 1.1 + t * 1.4) + 0.3 * cos(q.x * 4.9 - t * 2.1))
  ));
  vec3 v = normalize(uCamPos - vWorld);
  float fres = pow(1.0 - max(dot(n, v), 0.0), 4.0);
  vec3 h = normalize(normalize(uSunDir) + v);
  float spec = pow(max(dot(n, h), 0.0), 180.0);
  vec3 col = uSky * fres * 0.6 + uSunCol * spec * 1.6;
  float a = clamp(fres * 0.55 + spec * 0.9, 0.0, 0.9) * (1.0 - 0.75 * uNight);
  float fog = 1.0 - exp(-pow(vDist * uFogD, 2.0));
  float edge = smoothstep(0.0, 0.07, vUv.x) * smoothstep(1.0, 0.93, vUv.x) * smoothstep(0.0, 0.1, vUv.y) * smoothstep(1.0, 0.9, vUv.y);
  fog = max(fog, 1.0 - edge);
  col = mix(col, uFogCol, fog);
  gl_FragColor = vec4(col, a * (1.0 - fog * 0.6));
}
`;

export const skyVert = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = normalize(position);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;
export const skyFrag = /* glsl */ `
uniform vec3 uTop;
uniform vec3 uHorizon;
uniform vec3 uSunDir;
uniform vec3 uSunCol;
varying vec3 vDir;
void main() {
  float y = clamp(vDir.y, -0.2, 1.0);
  vec3 col = mix(uHorizon, uTop, pow(clamp(y, 0.0, 1.0), 0.45));
  float s = max(dot(normalize(vDir), normalize(uSunDir)), 0.0);
  col += uSunCol * (pow(s, 12.0) * 0.35 + pow(s, 600.0) * 2.0);
  gl_FragColor = vec4(col, 1.0);
}
`;

/** vertical light curtain (frontier fire / walls of light) */
export const curtainVert = /* glsl */ `
attribute float aT;
attribute float aG;
uniform float uH;
uniform vec2 uCurveC;
uniform float uCurv;
varying float vH;
varying float vT;
void main() {
  vH = uv.y;
  vT = aT;
  vec3 p = position;
  float d = distance(p.xz, uCurveC);
  p.y = aG + uv.y * uH - d * d * uCurv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}
`;
export const curtainFrag = /* glsl */ `
uniform vec3 uCol;
uniform vec3 uCol2;
uniform float uAmt;
uniform float uTime;
varying float vH;
varying float vT;
float hash(float n) { return fract(sin(n) * 43758.5453); }
float noise(vec2 x) {
  vec2 p = floor(x); vec2 f = fract(x); f = f * f * (3.0 - 2.0 * f);
  float n = p.x + p.y * 57.0;
  return mix(mix(hash(n), hash(n + 1.0), f.x), mix(hash(n + 57.0), hash(n + 58.0), f.x), f.y);
}
void main() {
  float fl = noise(vec2(vT * 60.0, vH * 3.0 - uTime * 0.12)) * 0.6 + noise(vec2(vT * 140.0 + 7.0, vH * 6.0 - uTime * 0.25)) * 0.4;
  float a = pow(1.0 - vH, 1.6) * (0.35 + 0.9 * fl) * uAmt;
  a *= smoothstep(0.0, 0.05, vT) * smoothstep(1.0, 0.95, vT);
  vec3 col = mix(uCol, uCol2, vH);
  gl_FragColor = vec4(col * a * 1.6, a);
}
`;

/** soft radial glow / ring sprite on the ground */
export const ringFrag = /* glsl */ `
uniform vec3 uCol;
uniform float uAmt;
uniform float uPhase;
varying vec2 vUv;
void main() {
  float r = distance(vUv, vec2(0.5)) * 2.0;
  float glow = exp(-r * r * 9.0) * 0.9;
  float ring = 0.0;
  for (int i = 0; i < 3; i++) {
    float ph = fract(uPhase + float(i) / 3.0);
    ring += exp(-pow((r - ph) / 0.018, 2.0)) * (1.0 - ph);
  }
  float a = (glow + ring * 0.8) * uAmt * smoothstep(1.0, 0.85, r);
  gl_FragColor = vec4(uCol * a * 2.0, a);
}
`;
export const basicUvVert = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

/** vertical light pillar */
export const pillarFrag = /* glsl */ `
uniform vec3 uCol;
uniform float uAmt;
uniform float uTime;
varying vec2 vUv;
void main() {
  float edge = sin(vUv.x * 3.14159 * 2.0) * 0.5 + 0.5;
  float a = pow(1.0 - vUv.y, 1.3) * (0.55 + 0.45 * sin(vUv.y * 30.0 - uTime * 0.15)) * uAmt;
  gl_FragColor = vec4(uCol * a * 2.2, a);
}
`;
