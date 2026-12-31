import { Vector3, type WebGLProgramParametersWithUniforms } from "three";

/** What lights the scene: shared by every material, so that a flash or a swing is one change. */
export const STAGE = {
  uLamp: { value: new Vector3(-1.2, 6.5, 2.2) },
  uGlows: { value: [new Vector3(0, 90, 0), new Vector3(0, 90, 0)] },
  /** From 0 to 1: how much of the lightning comes through the windows. */
  uFlash: { value: 0 },
};

/** Two flat tones, a night-blue shadow, hatching where they meet, pools of light and the moon behind. */
export const CEL = /* glsl */ `
  uniform vec3 uLamp;
  uniform vec3 uGlows[2];
  uniform float uFlash;
  float inkHash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float inkNoise(vec3 p) {
    vec3 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    vec2 e = vec2(0.0, 1.0);
    return mix(
      mix(mix(inkHash(i), inkHash(i + e.yxx), f.x), mix(inkHash(i + e.xyx), inkHash(i + e.yyx), f.x), f.y),
      mix(mix(inkHash(i + e.xxy), inkHash(i + e.yxy), f.x), mix(inkHash(i + e.xyy), inkHash(i + e.yyy), f.x), f.y), f.z);
  }
  /** Pen strokes across a tone from 0 to 1: they swell with it and break here and there. */
  float inkHatch(vec3 at, float tone) {
    float line = dot(at, vec3(15.0, 19.0, 9.0)) + inkNoise(at * 2.6) * 1.3;
    float wide = fwidth(line);
    float swell = tone * (0.35 + 0.65 * smoothstep(0.25, 0.6, inkNoise(at * vec3(3.1, 2.3, 4.7) + 9.0))) * 0.36;
    return (1.0 - smoothstep(swell - wide * 0.6, swell + wide * 0.6, abs(fract(line) - 0.5))) * step(0.03, swell) * (1.0 - smoothstep(0.35, 0.7, wide));
  }
  vec3 cel(vec3 base, vec3 normalInView, vec3 at, float open, float hatched, float rimmed) {
    vec3 n = normalize(normalInView * mat3(viewMatrix));
    float rough = inkNoise(at * 2.3);
    float facing = dot(n, normalize(uLamp - at));
    float lit = smoothstep(0.12, 0.15, facing + (rough - 0.5) * 0.1) * open;
    // Pools of light on the ground, with an uneven edge: the table is in the first one.
    float away = length((at.xz - vec2(0.0, 0.2)) * vec2(0.8, 1.0)) + (rough - 0.5) * 0.5;
    float pool = 1.0 - 0.45 * smoothstep(3.7, 3.74, away) - 0.3 * smoothstep(4.9, 4.95, away);
    vec3 colour = mix(base * vec3(0.2, 0.25, 0.46) + vec3(0.002, 0.005, 0.014), base * vec3(1.14, 0.98, 0.78), lit);
    colour *= mix(vec3(0.3, 0.42, 0.8), vec3(1.0), pool);
    for (int i = 0; i < 2; i++) {
      vec3 to = uGlows[i] - at;
      float near = length(to) + (rough - 0.5) * 0.35;
      float glow = 0.75 * (1.0 - smoothstep(0.95, 0.99, near)) + 0.42 * (1.0 - smoothstep(1.75, 1.79, near)) + 0.2 * (1.0 - smoothstep(2.9, 2.95, near));
      colour += base * vec3(1.5, 0.66, 0.2) * glow * smoothstep(-0.05, 0.05, dot(n, normalize(to)));
    }
    float tone = lit * max(1.0 - smoothstep(0.15, 0.55, facing), 0.8 * smoothstep(3.0, 3.7, away) * step(away, 3.72));
    colour *= 1.0 - 0.8 * hatched * inkHatch(at, tone);
    vec3 moon = normalize(vec3(0.15, 0.5, -1.0));
    float behind = dot(n, moon);
    float rim = smoothstep(0.6, 0.64, 1.0 - max(dot(n, normalize(cameraPosition - at)), 0.0)) * smoothstep(0.0, 0.1, behind) * rimmed;
    colour += (base * 0.5 + 0.1) * vec3(0.3, 0.55, 1.0) * rim * (0.55 + 2.0 * uFlash);
    return colour + base * vec3(0.3, 0.42, 0.75) * uFlash * smoothstep(-0.35, 0.4, behind);
  }`;

type Shader = Pick<WebGLProgramParametersWithUniforms, "uniforms" | "fragmentShader">;

export function withStage(shader: Shader): void {
  Object.assign(shader.uniforms, STAGE);
  shader.fragmentShader = shader.fragmentShader.replace("#include <common>", `#include <common>\n${CEL}`);
}

/** Replaces the last step of three's toon material, which still gives the shadow of the lamp. */
export function celShade(shader: Shader): void {
  withStage(shader);
  shader.fragmentShader = shader.fragmentShader.replace("#include <opaque_fragment>", `
    float direct = dot(reflectedLight.directDiffuse, vec3(1.0)) / max(dot(diffuseColor.rgb, vec3(1.0)), 0.001);
    #ifdef FLAT_CEL
      const float hatched = 0.0, rimmed = 0.0;
    #else
      const float hatched = 1.0, rimmed = 1.0;
    #endif
    outgoingLight = cel(diffuseColor.rgb, normal, cameraPosition - vViewPosition * mat3(viewMatrix), smoothstep(0.3, 0.42, direct), hatched, rimmed);
    #include <opaque_fragment>`);
}
