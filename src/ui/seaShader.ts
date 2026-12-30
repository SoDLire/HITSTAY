export const VERTEX = `#version 300 es
in vec2 corner; out vec2 uv;
void main() { uv = vec2(corner.x, -corner.y) * 0.5 + 0.5; gl_Position = vec4(corner, 0.0, 1.0); }`;

/**
 * The painted storm, brought to life: its waves roll, its clouds drift, its lightning only lives for an instant.
 * `uv` runs from the top left of the cabin picture, so that horizon and moon sit in the panes where they were painted.
 */
export const FRAGMENT = `#version 300 es
precision highp float;
in vec2 uv; out vec4 ink;
uniform sampler2D storm;
uniform float time, swell, flash;

const float ASPECT = 1.7931;
/** In the cabin picture, then in the storm picture. */
const float HORIZON = 0.265, SEA = 0.492;
const vec2 MOON = vec2(0.577, 0.128), DRAWN_MOON = vec2(0.5, 0.182);
const vec2 BOLT = vec2(0.402, 0.2), DRAWN_BOLT = vec2(0.215, 0.34);
/** The breaking wave of the picture rolls behind the wide pane. */
const float SWEEP = 0.33;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
vec3 paint(vec2 p) { return texture(storm, p).rgb; }

/** One sheet of slanted strokes, each at its own height and pace. */
float rain(vec2 p, float scale, float pace) {
  p = vec2(p.x * ASPECT + p.y * 0.16, p.y) * scale;
  float column = floor(p.x);
  float fall = p.y * 0.16 - time * pace * (0.8 + 0.4 * hash(vec2(column, 1.0))) + hash(vec2(column, 7.0)) * 9.0;
  float inside = step(abs(fract(p.x) - 0.5), 0.055);
  return inside * step(0.42, hash(vec2(column, floor(fall)))) * smoothstep(0.0, 0.25, fract(fall)) * step(fract(fall), 0.42);
}

void main() {
  float roll = (0.004 + 0.014 * swell) * sin(time * 0.55);
  float y = uv.y + (uv.x - 0.5) * roll + (0.002 + 0.010 * swell) * sin(time * 0.8 + 1.0);
  vec2 p = vec2(uv.x - MOON.x + DRAWN_MOON.x, SEA + (y - HORIZON) * (y > HORIZON ? 1.35 : 1.12));

  float depth = p.y - SEA;
  vec3 tone;
  if (depth > 0.0) {
    float reach = min(depth, 0.35) * (1.0 + 1.3 * swell);
    p.x += SWEEP + reach * 0.07 * sin(depth * 18.0 - time * 1.3 + p.x * 5.0);
    p.y += reach * 0.09 * sin(p.x * 11.0 + time * 0.9 + depth * 9.0) * smoothstep(0.0, 0.05, depth);
    tone = paint(vec2(p.x, max(p.y, SEA + 0.002)));
    tone *= mix(0.6, 1.0, smoothstep(0.2, 0.8, tone.b));
  } else {
    vec2 sky = vec2(p.x + 0.03 * sin(time * 0.045), p.y);
    tone = paint(sky);
    // The drawn bolt leaves the sky to the clouds beside it, and strikes in the pane between two captains.
    float drawn = smoothstep(0.13, 0.05, abs(sky.x - DRAWN_BOLT.x)) * smoothstep(0.36, 0.14, abs(sky.y - DRAWN_BOLT.y));
    tone = mix(tone, paint(vec2(sky.x + 0.17, sky.y)), drawn);
    vec2 toBolt = uv - BOLT;
    float strike = smoothstep(0.075, 0.05, abs(toBolt.x)) * smoothstep(0.12, 0.09, abs(toBolt.y));
    tone = mix(tone, paint(DRAWN_BOLT + toBolt * 1.45), strike * clamp(flash * 1.6, 0.0, 1.0));
    // Night falls on the painting: its blues deepen, its lights stay.
    tone *= mix(0.42, 1.0, smoothstep(0.25, 0.85, tone.b));
    vec2 toMoon = (uv - MOON) * vec2(ASPECT, 1.0);
    float far = length(toMoon);
    tone += vec3(0.16, 0.27, 0.36) * exp(-far * 13.0);
    tone = mix(tone, paint(DRAWN_MOON + toMoon / vec2(ASPECT, 1.0) * 1.55), smoothstep(0.0335, 0.0315, far));
  }
  tone += flash * (tone * 0.7 + vec3(0.02, 0.04, 0.06));
  float drops = rain(uv, 120.0, 2.3) * 0.42 + rain(uv + 0.37, 74.0, 2.9) * 0.5;
  tone += drops * vec3(0.55, 0.72, 0.84) * (0.65 + 0.5 * swell);
  ink = vec4(tone, 1.0);
}`;
