import type { Effect } from "@/lib/images";

/** Shared by every shader below. `p` runs from the top left (0,0) to the bottom right (1,1). */
export const COMMON = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 p;
uniform sampler2D tex, toonTex;
uniform vec2 res, img, mouse;
uniform vec3 crop, main1, main2;
uniform float t;

float luma(vec3 c) { return dot(c, vec3(.299, .587, .114)); }
float hash(vec2 v) { return fract(sin(dot(mod(v, 289.), vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 v) {
  vec2 i = floor(v), f = fract(v);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + 1.), f.x), f.y);
}
float fbm(vec2 v) { return noise(v) * .5 + noise(v * 2.1 + 7.) * .3 + noise(v * 4.3 + 3.) * .2; }

// Same framing as CSS object-fit: cover, zoomed in on the chosen part.
vec2 frame(vec2 q) {
  float ca = res.x / res.y, ia = img.x / img.y;
  vec2 s = (ca > ia ? vec2(1., ia / ca) : vec2(ca / ia, 1.)) / crop.x;
  return clamp(crop.yz * (1. - s) + q * s, .001, .999);
}
vec3 photo(vec2 q) { return texture2D(tex, frame(q)).rgb; }
// The picture flattened into clean areas of color, with its outlines in alpha.
vec4 toon(vec2 q) { return texture2D(toonTex, frame(q)); }

// Leaves room at the edges for looks that move the picture.
vec2 inset(vec2 q, float k) { return (q - .5) * k + .5; }
// Square units, so shapes aren't stretched by the frame.
vec2 square(vec2 q) { return q * vec2(res.x / res.y, 1.); }
vec3 vivid(vec3 c, float k) { return max(mix(vec3(luma(c)), c, k), 0.); }
// Repaints a color at a new brightness without letting its hue drift when it gets bright.
vec3 relight(vec3 c, float l, float k) {
  c = vivid(c / max(luma(c), .03) * l, k);
  return c / max(1., max(c.r, max(c.g, c.b)));
}
// Brightness with fine detail brought forward, for the gritty looks.
float gritty(vec2 q, float k) {
  float l = luma(photo(q));
  return clamp(l + clamp(l - luma(toon(q).rgb), -.1, .1) * k, 0., 1.);
}
// Flat steps of light, like cel paint.
float steps(float l, float n) { return (floor(l * n) + smoothstep(.38, .62, fract(l * n))) / n; }
float grain(float fps) { return hash(floor(p * res) + floor(t * fps) * 13.7) - .5; }
// Hand-drawn motion: everything holds still, then hops, a few times a second.
vec2 boil(float fps, float size) {
  float k = floor(t * fps) * 19.;
  return (vec2(noise(p * 34. + k), noise(p * 34. - k)) - .5) * size;
}
// One drifting speck per cell; returns its glow.
float specks(vec2 v, float size, float amount) {
  vec2 id = floor(v), f = fract(v) - .5;
  float h = hash(id);
  vec2 at = (vec2(hash(id + 5.), hash(id + 9.)) - .5) * .6;
  return step(1. - amount, h) * smoothstep(size, 0., length(f - at)) * (.55 + .45 * sin(t * 2.5 + h * 40.));
}
`;

const SMOOTH = `
vec4 smooth4(vec2 q) {
  vec2 e = max(img.x, img.y) / 1100. / img;
  vec3 best = vec3(0.);
  float least = 1e3;
  for (int k = 0; k < 4; k++) {
    vec2 dir = vec2(k == 0 || k == 2 ? 1. : -1., k < 2 ? 1. : -1.);
    vec3 sum = vec3(0.), sq = vec3(0.);
    for (int x = 0; x < 5; x++) for (int y = 0; y < 5; y++) {
      vec3 c = texture2D(tex, q + dir * vec2(float(x), float(y)) * e).rgb;
      sum += c; sq += c * c;
    }
    sum /= 25.;
    float spread = dot(sq / 25. - sum * sum, vec3(1.));
    if (spread < least) { least = spread; best = sum; }
  }
  return vec4(best, 1.);
}`;

/**
 * Two passes that prepare `toonTex`, run once per picture. The first smooths
 * it like brush strokes (Kuwahara filter: each point takes the calmest of its
 * four corners); the second does so again and finds the outlines.
 */
export const PREPARE = [
  `${SMOOTH}
void main() { gl_FragColor = smooth4(vec2(p.x, 1. - p.y)); }`,
  `${SMOOTH}
void main() {
  vec2 q = vec2(p.x, 1. - p.y), e = max(img.x, img.y) / 1100. / img;
  float near = 0., far = 0., wn = 0., wf = 0.;
  for (int x = -4; x <= 4; x++) for (int y = -4; y <= 4; y++) {
    vec2 o = vec2(float(x), float(y));
    float l = luma(texture2D(tex, q + o * e).rgb), d = dot(o, o);
    float a = exp(-d / 2.4), b = exp(-d / 9.);
    near += l * a; wn += a; far += l * b; wf += b;
  }
  float line = smoothstep(.012, .045, far / wf - near / wn);
  gl_FragColor = vec4(smooth4(q).rgb, line);
}`,
];

/** Each look is a function from a point on the picture to its color. */
export const LOOKS: Record<Effect, string> = {
  living: `
vec3 look() {
  vec2 q = inset(p, .95 - .02 * sin(t * .3));
  float near = 1. - smoothstep(0., .7, length((p - vec2(.5, .55)) * vec2(1.1, .85)));
  vec2 drift = vec2(sin(t * .4), cos(t * .31)) * .008 + mouse * .012;
  vec3 c = photo(q + drift * (near * 1.7 - .6));
  float d = p.x + p.y * .45 - fract(t / 9.) * 3. + .7;
  return c + (main1 * .8 + .2) * exp(-d * d * 60.) * .22;
}`,
  cinematic: `
vec3 look() {
  vec2 q = inset(p, .94 - .035 * sin(t * .16)) + mouse * .008;
  vec3 c = photo(q);
  float l = luma(c);
  c = mix(c, c * c * (3. - 2. * c), .6);
  c = mix(c, c * mix(vec3(.55, .95, 1.2), vec3(1.2, 1., .74), smoothstep(.1, .7, l)), .7);
  vec2 v = square(p);
  float dust = specks(v * 7. + vec2(t * .12, -t * .08), .07, .4) * .5 + specks(v * 3.2 + vec2(-t * .07, -t * .05), .16, .4) * .3;
  float leak = smoothstep(.75, 0., length(p - vec2(1. + .15 * sin(t * .3), .1 + .2 * cos(t * .23))));
  c += vec3(1., .78, .5) * dust + vec3(1., .42, .14) * leak * leak * .5;
  return c * (1.05 - dot(p - .5, p - .5)) + grain(12.) * .05;
}`,
  flag: `
vec3 look() {
  float hold = smoothstep(0., .35, p.x) * .8 + .2;
  float a = p.x * 9. + p.y * 1.5 - t * 1.9, b = p.x * 16. - p.y * 5. - t * 2.7;
  // Calmer near the top, so the wave doesn't cut off the head.
  float loose = smoothstep(0., .4, p.y) * .75 + .25;
  vec2 q = vec2(inset(p, .96).x, p.y * .955 + .01);
  q += vec2(cos(a) * .008, (sin(a) * .026 + sin(b) * .009) * loose) * hold;
  float fold = cos(a) * .7 + cos(b) * .3;
  return photo(q) * (.96 + fold * .42 * hold) + pow(max(fold, 0.), 6.) * .06 * hold;
}`,

  cartoon: `
vec3 look() {
  // A slow breath and a sway of the head.
  vec2 q = inset(p, .95);
  q.y += (1. - p.y) * .012 * sin(t * 1.8);
  q.x += (1. - p.y) * .012 * sin(t * .9);
  vec4 a = toon(q);
  float l = pow(luma(a.rgb), .8);
  vec3 c = relight(a.rgb, steps(l, 5.), 1.25);
  float line = toon(q + boil(7., .005)).a;
  return mix(c * 1.06 + .02, vec3(.05, .03, .08), line * .95);
}`,
  comic: `
vec3 look() {
  vec2 q = inset(p, .96) + boil(6., .003);
  vec4 a = toon(q);
  float l = pow(luma(a.rgb), .75);
  vec3 c = relight(a.rgb, .3 + .7 * steps(l, 3.), 1.35);
  vec2 g = mat2(.707, .707, -.707, .707) * (p * res) / max(res.y / 120., 5.);
  float dots = 1. - smoothstep(-.1, .1, length(fract(g) - .5) - .48 * smoothstep(.75, .2, l));
  c = mix(c, c * vec3(.5, .42, .62), dots * .85);
  vec2 v = square(p - vec2(.5, .42));
  float ray = floor(atan(v.y, v.x) * 26.), n = hash(vec2(ray, floor(t * 7.)));
  float speed = step(.62, n) * smoothstep(.5, .85, length(v) + n * .16);
  c = mix(c, vec3(1., .98, .9), speed);
  return mix(c, vec3(.03, .02, .06), clamp(a.a * 1.3, 0., 1.) * (1. - speed));
}`,
  anime: `
vec3 look() {
  vec2 q = inset(p, .95) + vec2(sin(t * .5) * .006, cos(t * .7) * .004) + mouse * .006;
  vec4 a = toon(q);
  float l = pow(luma(a.rgb), .72);
  vec3 c = relight(a.rgb, mix(l, steps(l, 3.), .5), 1.15);
  c = mix(c + vec3(.10, .07, .24) * (1. - l), c * vec3(1.08, 1.03, .98) + .05, smoothstep(.2, .6, l));
  c = mix(c, vec3(.2, .1, .22), a.a * .75);
  vec2 v = square(p);
  float beam = noise(vec2((v.x + v.y * .7) * 5. - t * .15, 1.)) * smoothstep(1.1, 0., p.y);
  c += vec3(1., .86, .72) * beam * beam * .32;
  // Petals tumbling down.
  for (int i = 0; i < 2; i++) {
    float k = float(i);
    vec2 w = v * (6. + k * 4.) + vec2(sin(t * .8 + v.y * 5. + k) * .5 + t * .35, -t * (.75 + k * .3));
    vec2 id = floor(w), f = fract(w) - .5;
    float h = hash(id + k * 31.), r = t * (1. + h) + h * 6.;
    f = mat2(cos(r), sin(r), -sin(r), cos(r)) * f;
    float petal = step(.72, h) * smoothstep(1., .8, length(f * vec2(7., 13.)));
    c = mix(c, vec3(1., .72, .82) + .1 * sin(r), petal * .95);
  }
  return c;
}`,
  sketch: `
vec3 look() {
  vec2 j = boil(5., .006), q = inset(p, .97) + j;
  vec4 a = toon(q);
  float l = pow(luma(a.rgb), .7);
  vec2 v = (p + j * .6) * res / max(res.y / 860., .8);
  float ink = 0.;
  ink += smoothstep(.62, .42, l) * smoothstep(.45, .95, sin((v.x + v.y) * .95) * .5 + .5) * .5;
  ink += smoothstep(.42, .24, l) * smoothstep(.45, .95, sin((v.x - v.y) * .95) * .5 + .5) * .6;
  ink += smoothstep(.27, .1, l) * smoothstep(.3, .9, sin(v.y * 1.2) * .5 + .5) * .7;
  ink *= .75 + .5 * noise(v * .12);
  ink = clamp(ink + a.a * 1.1, 0., 1.);
  vec3 paper = vec3(.95, .93, .88) - .06 * noise(p * res * .5) - .08 * noise(p * 6.);
  return mix(paper, vec3(.13, .13, .17), ink);
}`,

  savage: `
vec3 look() {
  // Restless hits: a short shake as the claws land.
  float k = fract(t / 5. + .3), hit = smoothstep(.12, 0., abs(k - .06)), jolt = floor(t * 24.);
  vec2 q = inset(p, .94) + (vec2(hash(vec2(jolt, 1.)), hash(vec2(jolt, 2.))) - .5) * .02 * hit;
  float l = smoothstep(.1, .78, gritty(q, 1.4));
  l = l * (.86 + .28 * fbm(p * vec2(9., 14.))) + grain(10.) * .14;
  vec3 c = mix(vec3(.015, .015, .025), vec3(.97, .96, .94), clamp(l, 0., 1.));
  c = mix(c, c * mix(main2, main1, l) * 1.7, smoothstep(.35, 1., p.y) * .6);
  vec2 off = p - vec2(.5, .42);
  c *= 1.15 - 1.1 * dot(off, off);
  // Three claw marks, torn open in the accent color.
  vec2 v = square(p - vec2(.52, .5)), dir = normalize(vec2(-.55, 1.)), side = vec2(dir.y, -dir.x);
  float along = dot(v, dir), shown = step(along, k * 14. - .6) * smoothstep(.98, .82, k);
  for (int i = 0; i < 3; i++) {
    float o = float(i) - 1., len = .56 - .1 * abs(o);
    float across = abs(dot(v, side) - o * .17 - .03 * sin(along * 5. + o) + (noise(vec2(along * 26., o * 9.)) - .5) * .014);
    float reach = min(abs(along - o * .05) / len, 1.), wide = .02 * (1. - reach * reach);
    float open = step(.0005, wide) * shown;
    float cut = (1. - smoothstep(wide * .55, wide + .0001, across)) * open;
    c *= 1. - .6 * (1. - smoothstep(wide, wide + .012, across)) * (1. - cut) * open;
    c = mix(c, main1 * (.8 + .5 * noise(v * 40.)) + .08, cut);
  }
  return c;
}`,
  glitch: `
vec3 look() {
  float k = floor(t * 9.), burst = smoothstep(.5, .72, noise(vec2(t * .9, 4.)));
  float row = floor(p.y * 26.), h = hash(vec2(row, k));
  vec2 q = inset(p, .95);
  q.x += step(.8, h) * (hash(vec2(row, k + 3.)) - .5) * .16 * burst;
  float split = .005 + .016 * burst + .002 * sin(t * 2.);
  vec3 c = vec3(photo(q + vec2(split, 0.)).r, photo(q).g, photo(q - vec2(split, 0.)).b);
  c = mix(c, c * c * (3. - 2. * c), .7);
  vec2 block = floor(p * vec2(9., 22.));
  float on = step(.965, hash(block + k)) * burst;
  c = mix(c, mix(main1, main2, hash(block)) * (.4 + luma(c)), on * .85);
  float roll = smoothstep(.09, 0., abs(p.y - fract(t * .13) * 1.3 + .15));
  c += main1 * roll * .1;
  return c * (.88 + .12 * sin(p.y * res.y * 1.4)) + grain(14.) * .07;
}`,
  inferno: `
vec3 look() {
  float up = 1. - p.y;
  vec2 v = square(p), q = inset(p, .96);
  q += (vec2(noise(v * 9. + vec2(0., t * 2.4)), noise(v * 9. + vec2(5., t * 2.))) - .5) * .014 * p.y;
  vec3 raw = photo(q);
  float l = luma(raw);
  vec3 c = mix(raw, vec3(l), .45);
  c = c * c * (3. - 2. * c) * mix(vec3(.75, .3, .22), vec3(1.15, .85, .62), l);
  // Tongues: tall noise, bent sideways by more noise as it climbs.
  float bend = (noise(vec2(v.x * 5., v.y * 4. + t * 1.6)) - .5) * .22;
  float n = fbm(vec2((v.x + bend) * 8., v.y * 2.6 + t * 1.5)) + .3 * noise(vec2((v.x + bend) * 22., v.y * 6. + t * 3.));
  float heat = clamp(n * 1.7 - up * 1.7 - .3, 0., 1.);
  vec3 fire = mix(vec3(.75, .08, .01), vec3(1., .42, .05), smoothstep(.05, .3, heat));
  fire = mix(fire, vec3(1., .76, .3), smoothstep(.3, .75, heat));
  c = mix(c, fire, smoothstep(0., .16, heat) * .88);
  c += vec3(.55, .15, .02) * smoothstep(.75, 0., up) * .5 * (.85 + .15 * noise(vec2(t * 3., 0.)));
  vec2 rise = vec2(sin(v.y * 6. + t) * .25, t * .9);
  float ember = specks(v * 8. + rise, .11, .28) + specks(v * 14. + rise * 1.7, .13, .2) * .8;
  return c + vec3(1.5, .5, .12) * ember * smoothstep(1.05, .2, up);
}`,
  storm: `
float rain(vec2 v, float n, float speed) {
  vec2 w = vec2((v.x + v.y * .16) * n, v.y * n * .06 - t * speed);
  w.y += hash(vec2(floor(w.x), 3.)) * 9.;
  float across = max(0., 1. - abs(fract(w.x) - .5) * 5.);
  return step(.5, hash(floor(w) + 1.)) * across * smoothstep(0., .9, fract(w.y)) * step(fract(w.y), .92);
}
vec3 look() {
  vec2 q = inset(p, .95) + mouse * .006;
  vec3 raw = photo(q);
  float l = gritty(q, 1.1);
  vec3 c = mix(vec3(l), raw, .22) * vec3(.52, .72, 1.);
  c = c * c * 1.25 + c * .12;
  // One soft flash every few seconds; never a strobe.
  float f = fract(t / 7.) * 7., flash = smoothstep(0., .12, f) * exp(-f * 1.7);
  c += c * flash * 1.5 + vec3(.25, .32, .45) * flash * smoothstep(.8, 0., p.y) * .6;
  vec2 v = square(p);
  c += vec3(.62, .78, 1.) * (rain(v, 90., 2.6) * .2 + rain(v + 3., 46., 3.4) * .24);
  c += vec3(.3, .4, .55) * fbm(v * 2.5 + vec2(t * .16, 0.)) * smoothstep(.45, 1., p.y) * .3;
  return c * (1.12 - .9 * dot(p - .5, p - .5));
}`,

  painting: `
vec3 look() {
  vec2 v = square(p) * 13.;
  float a = noise(v * .5 + t * .1) * 6.28 + t * .15;
  vec2 q = inset(p, .96) + vec2(cos(a), sin(a)) * .0035 * (.6 + .4 * noise(v * 2.));
  vec2 e = 2.2 / res;
  float ridge = luma(toon(q + e).rgb) - luma(toon(q - e).rgb);
  float bristle = noise(mat2(.8, .6, -.6, .8) * (square(p) + q * .3) * vec2(28., 190.)) - .5;
  return vivid(toon(q).rgb, 1.25) * (1.04 + bristle * .2) + ridge * .55;
}`,
  popart: `
vec3 ink(float i) { return .55 + .45 * cos(6.283 * (vec3(0., .33, .67) + i * .23)); }
vec3 look() {
  vec2 q = inset(p, .97);
  vec4 a = toon(q);
  float l = pow(luma(a.rgb), .8);
  // Bands of ink colors sliding across the print.
  float band = (p.x + p.y * .35) * 2.6 - t * .22, i = floor(band);
  vec3 hot = mix(ink(i), ink(i + 1.), smoothstep(.985, 1., fract(band))), cool = 1.05 - hot;
  vec3 c = mix(vec3(.07, .04, .16), cool * .75, smoothstep(.2, .23, l));
  c = mix(c, hot, smoothstep(.4, .43, l));
  c = mix(c, vec3(1., .96, .82), smoothstep(.66, .69, l));
  return mix(c, vec3(.05, .02, .1), a.a);
}`,
  poster: `
vec3 look() {
  vec2 q = inset(p, .97) + mouse * .006;
  vec4 a = toon(q);
  float l = pow(luma(a.rgb), .85);
  vec3 dark = main2 * .22, cream = mix(vec3(.98, .95, .86), main1, .12);
  float stripe = smoothstep(.35, .5, abs(fract(p.y * 62. - t * .5) - .5) * 1.6);
  vec3 c = mix(dark, main2, smoothstep(.17, .19, l));
  c = mix(c, mix(main2, main1, stripe), smoothstep(.33, .35, l));
  c = mix(c, main1, smoothstep(.46, .48, l));
  c = mix(c, cream, smoothstep(.64, .66, l));
  return mix(c, dark, a.a * .8) * (.97 + .06 * noise(p * res * .4));
}`,
  halftone: `
vec3 look() {
  float cell = max(res.y / 145., 3.);
  mat2 r = mat2(.866, .5, -.5, .866);
  vec2 g = r * (p * res) / cell;
  vec2 center = ((floor(g) + .5) * cell) * r / res;
  float l = smoothstep(.04, .95, luma(photo(center)));
  float pulse = 1. + .16 * sin(length(center - vec2(.5, .4)) * 14. - t * 1.8);
  float dot1 = 1. - smoothstep(-.09, .09, length(fract(g) - .5) - sqrt(l) * .68 * pulse);
  vec3 ink = mix(main2, main1, smoothstep(.1, .6, l));
  return mix(main2 * .16, mix(ink, vec3(1.), smoothstep(.72, 1., l) * .6), dot1);
}`,
  pixels: `
vec3 look() {
  float cell = res.y / 34.;
  vec2 id = floor(p * res / cell), mid = (id + .5) * cell / res;
  float d = mid.x * .8 + mid.y * .35 + hash(id) * .16 - fract(t / 7.) * 2.2 + .45;
  float w = smoothstep(.24, .0, abs(d));
  vec2 lift = vec2(0., -.03 * w * hash(id + 3.));
  vec3 block = photo(inset(mid, .97) + lift);
  vec2 f = abs(fract(p * res / cell) - .5);
  float tile = 1. - smoothstep(.40, .47, max(f.x, f.y)) * .55;
  vec3 tinted = mix(block, mix(main2, main1, luma(block)) * 1.25, .55) * tile;
  return mix(photo(inset(p, .97)), tinted, smoothstep(.15, .55, w));
}`,
  neon: `
vec3 look() {
  vec2 q = inset(p, .96);
  float band = step(.985, hash(vec2(floor(p.y * 22.), floor(t * 3.))));
  q.x += band * .025 * sin(t * 5.);
  vec2 e = 1.6 / res;
  float l = luma(photo(q));
  float edge = length(vec2(luma(photo(q + vec2(e.x, 0.))) - luma(photo(q - vec2(e.x, 0.))),
                           luma(photo(q + vec2(0., e.y))) - luma(photo(q - vec2(0., e.y)))));
  float s = clamp(l + .08 * sin(p.y * 5. - t * 1.1 + p.x * 3.), 0., 1.);
  vec3 c = mix(main2 * .12, main2, smoothstep(.0, .45, s));
  c = mix(c, main1, smoothstep(.35, .75, s));
  c = mix(c, vec3(1.), smoothstep(.8, 1.05, s));
  c += main1 * edge * (1.6 + .7 * sin(t * 1.4 + p.x * 6.));
  return c * (.93 + .07 * sin(p.y * res.y * 1.6));
}`,
  hologram: `
vec3 look() {
  vec2 q = inset(p, .95) + mouse * .01;
  float near = smoothstep(.1, 0., abs(p.y - fract(t * .16) * 1.4 + .2));
  q.x += near * .012 * sin(p.y * 90. + t * 8.) + .002 * sin(p.y * 24. + t * 1.6);
  float l = luma(photo(q));
  vec3 c = main1 * (l * l * 1.15 + .04) + main2 * .22 + l * l * l * .45;
  c += mix(main1, vec3(1.), .35) * toon(q).a * .55;
  c *= .72 + .28 * smoothstep(-.4, .5, sin(p.y * res.y * .9 - t * 5.));
  vec2 g = abs(fract(square(p) * 16.) - .5);
  c += main1 * smoothstep(.485, .5, max(g.x, g.y)) * .12;
  return c + main1 * near * .3;
}`,
};
