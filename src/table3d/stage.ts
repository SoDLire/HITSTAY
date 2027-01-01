import { Vector3, type WebGLProgramParametersWithUniforms } from "three";

/** What lights the scene: shared by every material, so that a flash or a swing is one change. */
export const STAGE = {
  uLamp: { value: new Vector3(-1.2, 6.5, 2.2) },
  uGlows: { value: [new Vector3(0, 90, 0), new Vector3(0, 90, 0)] },
  /** From 0 to 1: how much of the lightning comes through the windows. */
  uFlash: { value: 0 },
  /** From 0 to 1: how far the room goes quiet around whoever takes the pot. */
  uHush: { value: 0 },
};

/** Two flat tones, a night-blue shadow, hatching where they meet, pools of light and the moon behind. */
export const CEL = /* glsl */ `
  #define GLOW_REACH 4.6
  uniform vec3 uLamp;
  uniform vec3 uGlows[2];
  uniform float uFlash, uHush;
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
  /** shade: what is left of a colour where the lamp does not reach. */
  vec3 cel(vec3 base, vec3 normalInView, vec3 at, vec3 shade, float open, float hatched, float rimmed) {
    vec3 n = normalize(normalInView * mat3(viewMatrix));
    float rough = inkNoise(at * 2.3);
    float facing = dot(n, normalize(uLamp - at));
    float lit = smoothstep(0.12, 0.15, facing + (rough - 0.5) * 0.1) * open;
    // Pools of light on the ground, with an uneven edge: the table is in the first one.
    float away = length((at.xz - vec2(0.0, 0.2)) * vec2(0.8, 1.0)) + (rough - 0.5) * 0.5;
    float pool = 1.0 - 0.45 * smoothstep(3.7, 3.74, away);
    // The lamp stops before the walls: back there, only the lanterns and the storm.
    lit *= 1.0 - smoothstep(4.7, 4.74, away);
    vec3 colour = mix(base * shade + vec3(0.002, 0.005, 0.014), base * vec3(1.14, 0.98, 0.78), lit);
    colour *= mix(vec3(0.1, 0.17, 0.4), vec3(1.0), pool);
    float warm = 0.0;
    for (int i = 0; i < 2; i++) {
      vec3 to = uGlows[i] - at;
      float near = length(to) + (rough - 0.5) * 0.35;
      float glow = min(0.6, pow(max(0.0, 1.0 - near / GLOW_REACH), 1.7));
      // It falls in flat steps, as a brush would lay it, over what melts between them.
      glow = mix(glow, (floor(glow * 5.0) + smoothstep(0.0, 0.16, fract(glow * 5.0))) / 5.0, 0.6);
      colour += base * vec3(1.7, 0.74, 0.22) * 1.5 * glow * smoothstep(-0.05, 0.05, dot(n, normalize(to)));
      warm += glow;
    }
    float tone = lit * max(1.0 - smoothstep(0.15, 0.55, facing), 0.8 * smoothstep(3.0, 3.7, away) * step(away, 3.72));
    colour *= 1.0 - 0.8 * hatched * inkHatch(at, tone);
    // By a lantern the moon is lost: blue on orange would turn the wood pink.
    vec3 moon = normalize(vec3(0.15, 0.5, -1.0));
    float behind = dot(n, moon);
    float rim = smoothstep(0.6, 0.64, 1.0 - max(dot(n, normalize(cameraPosition - at)), 0.0)) * smoothstep(0.0, 0.1, behind) * rimmed;
    colour += (base * 0.5 + 0.1) * vec3(0.3, 0.55, 1.0) * rim * (0.55 * (1.0 - min(1.0, 2.5 * warm)) + 2.0 * uFlash);
    return colour * (1.0 - 0.3 * uHush) + base * vec3(0.3, 0.42, 0.75) * uFlash * smoothstep(-0.35, 0.4, behind);
  }`;

/** Brass, as an inker draws it: brown where it reflects the dark, then its own colour, then a sharp light where it reflects the lamp. */
const METAL = /* glsl */ `
  vec3 brassy(vec3 base, vec3 normalInView, vec3 at) {
    vec3 n = normalize(normalInView * mat3(viewMatrix));
    vec3 seen = reflect(normalize(at - cameraPosition), n);
    float sweep = seen.y + 0.3 * seen.x + (inkNoise(at * 5.0) - 0.5) * 0.3;
    vec3 tone = mix(base * vec3(0.3, 0.24, 0.3), base, smoothstep(0.02, 0.08, sweep));
    tone = mix(tone, base * vec3(1.3, 1.24, 1.05) + 0.02, smoothstep(0.58, 0.63, sweep));
    return mix(tone, vec3(1.0, 0.93, 0.72), smoothstep(0.93, 0.96, sweep));
  }`;

type Shader = Pick<WebGLProgramParametersWithUniforms, "uniforms" | "fragmentShader">;

export function withStage(shader: Shader): void {
  Object.assign(shader.uniforms, STAGE);
  shader.fragmentShader = shader.fragmentShader.replace("#include <common>", `#include <common>\n${CEL}\n${METAL}`);
}

/** Replaces the last step of three's toon material, which still gives the shadow of the lamp. */
export function celShade(shader: Shader): void {
  withStage(shader);
  shader.fragmentShader = shader.fragmentShader.replace("#include <opaque_fragment>", `
    float direct = dot(reflectedLight.directDiffuse, vec3(1.0)) / max(dot(diffuseColor.rgb, vec3(1.0)), 0.001);
    #if defined(FLAT_CEL) || defined(METAL_CEL)
      const float hatched = 0.0, rimmed = 0.0;
    #else
      const float hatched = 1.0, rimmed = 1.0;
    #endif
    // Blue on the cloth would glow, and ivory would turn to lead: on flat things, a shadow is only dark.
    #ifdef FLAT_CEL
      const vec3 shade = vec3(0.26, 0.2, 0.17);
    #else
      const vec3 shade = vec3(0.2, 0.25, 0.46);
    #endif
    vec3 inRoom = cameraPosition - vViewPosition * mat3(viewMatrix);
    #ifdef METAL_CEL
      diffuseColor.rgb = brassy(diffuseColor.rgb, normal, inRoom);
    #endif
    outgoingLight = cel(diffuseColor.rgb, normal, inRoom, shade, smoothstep(0.3, 0.42, direct), hatched, rimmed);
    #include <opaque_fragment>`);
}
