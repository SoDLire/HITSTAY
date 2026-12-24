import { mkdir, writeFile } from "node:fs/promises";
import { Resvg } from "@resvg/resvg-js";

const OUT = new URL("../public/assets/pirate-poc/", import.meta.url);
const INK = "#0C0D12";
const INDIGO = "#182038";
const IVORY = "#F0EAD8";
const VERMILION = "#B91C30";
const TURQUOISE = "#00D9C8";
const GOLD = "#C29E56";

// Shared 512 canvas. Crown 76, eyes 188, chin 268, shoulders 338, crop 512.
const HEAD = "M256 76 L314 94 L344 142 L348 198 L330 246 L294 268 L256 274 L218 268 L182 246 L164 198 L168 142 L198 94 Z";
const NECK = "M226 258 L218 352 L294 352 L286 258 Z";
const EAR = "M344 174 L368 184 L370 222 L350 234 L340 214 Z";
const CHEST = "M206 292 L188 360 L324 360 L306 292 Z";

function svg(body) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">${body}</svg>`;
}

function hatch(x, y, w, h, step = 7) {
  let lines = "";
  for (let i = -h; i < w + h; i += step) {
    lines += `<line x1="${x + i}" y1="${y}" x2="${x + i - h}" y2="${y + h}" />`;
  }
  return `<g stroke="${INK}" stroke-width="1.15" opacity="0.5">${lines}</g>`;
}

function skin(base, shade, deep) {
  return svg(`
    <path d="${CHEST}" fill="${base}"/>
    <path d="M256 292 L256 360 L324 360 L306 292 Z" fill="${shade}"/>
    <path d="${NECK}" fill="${base}"/>
    <path d="M256 258 L256 352 L294 352 L286 258 Z" fill="${shade}"/>
    <path d="${EAR}" fill="${base}"/>
    <path d="M352 190 L364 196 L362 216 L350 212 Z" fill="${deep}"/>
    <path d="${HEAD}" fill="${base}"/>
    <path d="M256 76 L314 94 L344 142 L348 198 L330 246 L294 268 L256 274 Z" fill="${shade}"/>
    <path d="M300 214 L348 198 L330 246 L294 268 L268 250 Z" fill="${deep}" opacity="0.55"/>
  `);
}

const layers = {
  "hair-back-spiky": svg(`
    <path d="M150 168 L108 132 L142 176 L96 196 L146 214 L112 268 L168 246 L156 318 L214 278 L256 332 L298 278 L356 318 L344 246 L400 268 L366 214 L416 196 L370 176 L404 132 L362 168 L348 108 L312 142 L256 62 L200 142 L164 108 Z" fill="${INK}"/>
    <path d="M168 150 C176 78 336 78 344 150 L336 196 C300 168 212 168 176 196 Z" fill="${INK}"/>
    <path d="M164 176 L132 150 L158 188 L128 204 L168 220 L214 196 L256 228 L298 196 L344 220 L384 204 L354 188 L380 150 L348 176 L328 128 L256 96 L184 128 Z" fill="#16181F"/>
  `),
  "hair-back-bandana": svg(`
    <path d="M148 168 C154 96 358 96 364 168 L372 268 C348 312 310 330 256 334 C202 330 164 312 140 268 Z" fill="${INK}"/>
    <path d="M164 176 C170 118 342 118 348 176 L354 252 C332 288 300 302 256 306 C212 302 180 288 158 252 Z" fill="#1A1D28"/>
    <path d="M322 176 L404 228 L376 248 L418 286 L348 246 Z" fill="${VERMILION}" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>
    <path d="M334 198 L384 228" stroke="${INK}" stroke-width="2"/>
  `),
  "skin-warm-ivory": skin("#E8C4A0", "#D7A882", "#C9926C"),
  "skin-deep-bronze": skin("#9A5E3C", "#7A452C", "#6A3C26"),
  "face-neutral": svg(`
    <path d="${HEAD}" fill="none" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>
    <path d="${NECK}" fill="none" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>
    <path d="${EAR}" fill="none" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M350 190 C362 198 362 216 350 224" fill="none" stroke="${INK}" stroke-width="2.4"/>
    <path d="M188 166 L228 156" stroke="${INK}" stroke-width="6.5" stroke-linecap="square"/>
    <path d="M284 156 L324 166" stroke="${INK}" stroke-width="6.5" stroke-linecap="square"/>
    <path d="M190 188 L228 188 L222 204 L196 204 Z" fill="${IVORY}" stroke="${INK}" stroke-width="3.6" stroke-linejoin="round"/>
    <path d="M284 188 L322 188 L316 204 L290 204 Z" fill="${IVORY}" stroke="${INK}" stroke-width="3.6" stroke-linejoin="round"/>
    <circle cx="210" cy="195" r="4.4" fill="${INK}"/>
    <circle cx="304" cy="195" r="4.4" fill="${INK}"/>
    <path d="M256 196 L246 230 L268 232" fill="none" stroke="${INK}" stroke-width="3.3" stroke-linejoin="round"/>
    <path d="M228 242 L256 248 L284 242" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="square"/>
    <clipPath id="jaw"><path d="M292 210 L348 198 L330 246 L294 268 L256 274 L270 232 Z"/></clipPath>
    <g clip-path="url(#jaw)">${hatch(248, 206, 110, 74, 8)}</g>
  `),
  "scar-cheek": svg(`
    <path d="M188 208 L230 252" stroke="${VERMILION}" stroke-width="5.2" stroke-linecap="square"/>
    <path d="M192 212 L226 248" stroke="${INK}" stroke-width="1.6"/>
    <path d="M202 216 L206 224 M214 228 L218 236" stroke="${INK}" stroke-width="1.8"/>
  `),
  "scar-eyebrow": svg(`
    <path d="M204 148 L212 180" stroke="${VERMILION}" stroke-width="5.2" stroke-linecap="square"/>
    <path d="M206 152 L213 176" stroke="${INK}" stroke-width="1.5"/>
  `),
  "outfit-noragi": svg(`
    <path d="M108 312 L62 512 L450 512 L404 312 L328 286 L286 318 L256 346 L226 318 L184 286 Z" fill="${INDIGO}" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>
    <path d="M256 346 L286 318 L328 286 L404 312 L450 512 L256 512 Z" fill="#10182C"/>
    <path d="M226 318 L256 378 L286 318 L276 338 L256 352 L236 338 Z" fill="${IVORY}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
    <path d="M142 404 L198 394 L208 456 L150 466 Z" fill="${IVORY}" stroke="${INK}" stroke-width="3"/>
    <path d="M152 418 L198 410 M154 436 L200 428 M156 454 L202 446" stroke="${INK}" stroke-width="1.4"/>
    <path d="M304 432 L372 424 L380 476 L312 484 Z" fill="#243056" stroke="${INK}" stroke-width="3"/>
    <path d="M206 478 C232 452 280 452 306 478" fill="none" stroke="#C4B08A" stroke-width="11"/>
    <path d="M206 478 C232 452 280 452 306 478" fill="none" stroke="${INK}" stroke-width="2"/>
    <clipPath id="nori"><path d="M300 372 L404 312 L450 512 L300 512 Z"/></clipPath>
    <g clip-path="url(#nori)">${hatch(300, 360, 160, 160, 9)}</g>
  `),
  "outfit-captain-coat": svg(`
    <path d="M100 308 L54 512 L458 512 L412 308 L330 278 L294 316 L256 348 L218 316 L182 278 Z" fill="${INDIGO}" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>
    <path d="M182 278 L218 324 L194 512 L100 512 L100 308 Z" fill="#12182A"/>
    <path d="M330 278 L294 324 L318 512 L412 512 L412 308 Z" fill="#0E1424"/>
    <path d="M218 324 L256 388 L294 324 L286 512 L226 512 Z" fill="#1A2236" stroke="${INK}" stroke-width="4"/>
    <path d="M182 278 L202 312 L218 324" fill="none" stroke="${VERMILION}" stroke-width="8"/>
    <path d="M330 278 L310 312 L294 324" fill="none" stroke="${VERMILION}" stroke-width="8"/>
    <path d="M156 348 L176 512" stroke="${GOLD}" stroke-width="3"/>
    <path d="M356 348 L336 512" stroke="${GOLD}" stroke-width="3"/>
    <circle cx="236" cy="438" r="7" fill="${GOLD}" stroke="${INK}" stroke-width="2"/>
    <circle cx="236" cy="476" r="7" fill="${GOLD}" stroke="${INK}" stroke-width="2"/>
    <circle cx="276" cy="438" r="7" fill="${GOLD}" stroke="${INK}" stroke-width="2"/>
    <circle cx="276" cy="476" r="7" fill="${GOLD}" stroke="${INK}" stroke-width="2"/>
    <path d="M248 384 L256 404 L264 384" fill="${TURQUOISE}" stroke="${INK}" stroke-width="2"/>
    <clipPath id="coat"><path d="M318 360 L458 512 L318 512 Z"/></clipPath>
    <g clip-path="url(#coat)">${hatch(310, 350, 150, 170, 9)}</g>
  `),
  "accessory-eyepatch": svg(`
    <path d="M150 132 L196 176" stroke="${INK}" stroke-width="8"/>
    <path d="M246 178 L352 128" stroke="${INK}" stroke-width="8"/>
    <path d="M186 168 L246 176 L242 216 L188 210 Z" fill="#14161C" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M194 176 L236 182 L234 206 L196 202 Z" fill="#0C0D12"/>
    <circle cx="206" cy="188" r="3.2" fill="${GOLD}" stroke="${INK}" stroke-width="1.2"/>
  `),
  "hair-front-spiky": svg(`
    <path d="M168 176 L142 96 L182 132 L168 58 L210 114 L228 46 L256 108 L292 42 L308 114 L354 60 L338 132 L382 98 L350 176 L322 136 L294 176 L256 126 L218 176 L192 136 Z" fill="${INK}"/>
    <path d="M176 148 C184 84 328 84 336 148 L324 162 C296 140 216 140 188 162 Z" fill="${INK}"/>
    <path d="M188 118 C196 62 316 62 324 118 L312 132 C292 108 220 108 200 132 Z" fill="${INK}"/>
    <path d="M180 164 L168 112 L200 140 L208 84 L234 130 L256 74 L280 130 L310 86 L320 140 L348 114 L332 164 L304 144 L256 118 L208 144 Z" fill="#1A1C24"/>
    <path d="M210 144 L230 176 L216 154 M286 144 L274 176 L300 154" fill="none" stroke="${INK}" stroke-width="3"/>
  `),
  "hair-front-bandana": svg(`
    <path d="M176 118 L168 86 L198 108 L210 72 L234 104 L256 64 L280 104 L308 74 L320 108 L348 88 L336 124" fill="${INK}"/>
    <path d="M158 128 C166 70 346 70 354 128 L344 176 C300 152 212 152 168 176 Z" fill="${INDIGO}" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>
    <path d="M166 150 C214 134 298 134 346 150" fill="none" stroke="${VERMILION}" stroke-width="7"/>
    <circle cx="256" cy="118" r="8" fill="${GOLD}" stroke="${INK}" stroke-width="2"/>
    <path d="M188 164 L208 186 L198 166 M306 164 L296 186 L324 166" fill="${INK}"/>
  `),
};

await mkdir(OUT, { recursive: true });
for (const [name, markup] of Object.entries(layers)) {
  const png = new Resvg(markup, {
    fitTo: { mode: "width", value: 512 },
    background: "rgba(0,0,0,0)",
  }).render().asPng();
  await writeFile(new URL(`${name}.png`, OUT), png);
  console.log(`wrote ${name}.png ${png.length} bytes`);
}
