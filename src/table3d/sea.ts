/**
 * The sea behind the panes, drawn over the far water of the painting: rows of breakers, each a flat dark mass,
 * strokes that follow its face, and foam along its lip. They all grow with what is at stake.
 * Needs `uTime`, `uSwell`, `uFlash` and `dice()`. Places are in heights of the painted room.
 */
export const SEA = /* glsl */ `
  float drift(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = dice(i.x + i.y * 57.0), b = dice(i.x + 1.0 + i.y * 57.0), c = dice(i.x + (i.y + 1.0) * 57.0), d = dice(i.x + 1.0 + (i.y + 1.0) * 57.0);
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }
  /** row: where it floats, how high it stands, how far its crests are from each other, how fast it runs. thin: one pixel. */
  vec3 breaker(vec3 behind, vec2 at, vec4 row, float seed, float thin) {
    float high = row.y * (0.55 + 0.95 * uSwell);
    // The higher a crest stands, the further it curls over what is before it.
    float up = clamp((at.y - row.x) / high, 0.0, 1.0);
    float x = at.x / row.z - uTime * row.w + seed + (0.1 + 0.34 * up) * up;
    float own = 0.45 + 0.55 * dice(floor(x + 0.5) + seed * 7.0);
    float crest = own * pow(max(0.0, 1.0 - abs(sin(x * 3.14159))), 1.35);
    float chop = (drift(vec2(x * 9.0, seed)) - 0.5) * 0.2 + (drift(vec2(x * 31.0, seed)) - 0.5) * 0.16 * crest;
    float deep = (row.x + high * (crest + chop) - at.y) / high;
    float soft = thin / high;
    vec2 cell = vec2(at.x * 96.0 + at.y * 31.0 - uTime * 2.0, at.y * 96.0 - at.x * 23.0 - uTime * 1.3);
    float drop = dice(dot(mod(floor(cell), 64.0), vec2(1.0, 57.0)) + seed);
    float spray = step(0.5 + 0.5 * smoothstep(0.0, -0.55, deep), drop) * (1.0 - smoothstep(0.1, 0.19, length(fract(cell) - 0.5 - 0.5 * (vec2(dice(drop * 7.0), dice(drop * 13.0)) - 0.5)) / (0.3 + drop))) * smoothstep(0.3, 0.55, crest) * smoothstep(0.25, 0.45, up) * step(deep, 0.0);
    vec3 foam = vec3(0.5, 0.76, 0.92) * (1.0 + 0.5 * uFlash);
    if (deep < -soft) return mix(behind, foam, spray * 0.85);
    float torn = drift(vec2(x * 13.0, deep * 4.0 + seed)) * 0.6 + drift(vec2(x * 41.0, deep * 13.0 + seed)) * 0.4;
    float lip = 0.035 + 0.75 * crest * torn * torn * 1.6;
    float white = 1.0 - smoothstep(lip - soft, lip + soft, deep);
    float veil = 1.0 - smoothstep(0.0, soft * 2.0, abs(fract(deep * 2.6 + drift(vec2(x * 4.0, deep * 2.0)) * 1.7) - 0.5) - 0.07 * (0.4 + crest));
    vec3 water = mix(vec3(0.011, 0.045, 0.1), vec3(0.003, 0.012, 0.033), smoothstep(0.0, 1.6, deep)) * (1.0 + 1.2 * uFlash);
    water = mix(water, vec3(0.045, 0.15, 0.27) * (1.0 + 0.6 * uFlash), veil * smoothstep(2.0, 0.3, deep));
    // What the last crest left on the water.
    float left = smoothstep(0.0, 0.04, uSwell * 0.08 - 0.66 + drift(vec2(x * 8.0, deep * 9.0)) * 0.7 + drift(vec2(x * 30.0, deep * 24.0)) * 0.3) * smoothstep(1.5, 0.2, deep);
    water = mix(water, vec3(0.13, 0.32, 0.47) * (1.0 + 0.6 * uFlash), left * 0.8);
    water = mix(water, mix(vec3(0.16, 0.38, 0.55), foam, step(deep, lip * 0.62)), white);
    return mix(behind, water, smoothstep(-soft, soft, deep));
  }
  vec3 breakers(vec3 behind, vec2 at, float level, float thin) {
    // No crest nor drop goes that high.
    if (at.y > level + 0.1) return behind;
    float lift = 0.012 * uSwell;
    vec3 colour = breaker(behind, at, vec4(level - 0.018, 0.026, 0.21, 0.05), 3.0, thin);
    colour = breaker(colour, at, vec4(level - 0.062 + lift, 0.046, 0.36, 0.07), 11.0, thin);
    return breaker(colour, at, vec4(level - 0.14 + lift * 2.0, 0.07, 0.58, 0.085), 23.0, thin);
  }`;
