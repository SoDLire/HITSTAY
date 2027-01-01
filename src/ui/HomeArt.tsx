/** The line drawings of the way in, all with the same weight. The cover of the front card hides the one behind it. */
const DRAWINGS = {
  ship: { size: 56, art: <><path d="M27 5v32M10 15l16-5 17 2M29 5q6-5 14 0-5 6-14 3M5 34c13 4 29 4 46-3l-9 12H15Z" /><path d="M21 15Q19 27 9 30q6 3 12 3ZM32 15l1 17q8-1 13-4-7-2-14-13ZM8 40l4-3M5 48q6 4 12 0t12 0 12 0 11 0M16 40h1m6 0h1m6-1h1m6-1h1" /></> },
  anchor: { size: 56, art: <><path d="M27 15v31M16 22h22M13 30h8m13 0h8M18 45h18M10 25c-7 1-9 7-6 10l4-4c1 10 11 16 19 19 9-3 19-9 20-19l4 4c3-3 1-9-6-10M17 38q3 3 6 4m8 0q3-1 6-4" /><circle cx="27" cy="10" r="5" /><path d="M24 7q3-2 6 0M23 18h8" /></> },
  cards: { size: 56, art: <><g transform="rotate(-16 19 27)"><rect x="7" y="12" width="25" height="36" rx="2.6" /><path d="M12 17h3m-3 4v-3m1 18 5-11 3 6" /></g><g transform="rotate(13 35 28)"><rect x="22" y="8" width="27" height="39" rx="2.6" fill="var(--cover)" /><path d="m35.5 18 7 9.5-7 9.5-7-9.5zM27 14h1m15 27h1" /></g></> },
  quill: { size: 32, art: <path d="m3 29 17-17M8 24C9 10 19 4 29 3c0 3-1 6-3 9l-5 2 3 1c-4 6-8 8-16 9ZM9 29h17" /> },
  wave: { size: 32, art: <path d="M3 23c7 0 6-14 16-14 6 0 8 6 4 9 0-6-5-6-6-1-1 4 3 7 12 6M2 26c7 2 10-3 12-6 0 5 6 9 16 6M7 14c2-7 10-11 16-8M4 19l1-2" /> },
  globe: { size: 24, art: <><circle cx="12" cy="12" r="9.5" /><ellipse cx="12" cy="12" rx="4" ry="9.5" /><path d="M3 9h18M3 15h18" /></> },
  volume: { size: 24, art: <path d="M3 9h4l5-5v16l-5-5H3zM15 9q3 3 0 6M18 5q7 7 0 14" /> },
  muted: { size: 24, art: <path d="M3 9h4l5-5v16l-5-5H3zM16 9l6 6M22 9l-6 6" /> },
  book: { size: 24, art: <path d="M12 6C8 3 6 4 2 4v15q5-1 10 1 5-2 10-1V4c-4 0-6-1-10 2v14M5 8l4 .5M5 12l4 .5M15 8.5l4-.5M15 12.5l4-.5" /> },
  cog: { size: 24, art: <><path d="m9 2 6 0 .45 2.45 2.2 1.3 2.4-.8 2.7 4.7-1.9 1.5v2l1.9 1.5-2.7 4.7-2.4-.8-2.2 1.3L15 22H9l-.45-2.15-2.2-1.3-2.4.8-2.7-4.7 1.9-1.5v-2l-1.9-1.5 2.7-4.7 2.4.8 2.2-1.3z" /><circle cx="12" cy="12" r="3.7" /></> },
};

/** Each way to play keeps its drawing, from the menu to its own screen. */
export const MODE_ICONS = { solo: "ship", online: "anchor", local: "cards" } as const;

export function Icon({ name }: { name: keyof typeof DRAWINGS }) {
  const { size, art } = DRAWINGS[name];
  return <svg viewBox={`0 0 ${size} ${size}`} aria-hidden="true">{art}</svg>;
}

export const Arrow = () => <svg className="arrow" viewBox="0 0 28 24" aria-hidden="true"><path d="M2 12h23M16 4l9 8-9 8" /></svg>;

/** The name of the game, in curves: worn ivory letters and a comma painted in red. */
export function Logo({ title }: { title: string }) {
  return (
    <svg className="logo" viewBox="0 0 734 131" role="img" aria-label={title}>
      <defs>
        <linearGradient id="logo-paper" x2="0" y2="1"><stop stopColor="#fff8d9" /><stop offset=".46" stopColor="#fff3d4" /><stop offset="1" stopColor="#e7c992" /></linearGradient>
        <filter id="logo-grain" x="0%" y="0%" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency=".45 .68" numOctaves="3" seed="41" result="dust" />
          <feColorMatrix in="dust" type="matrix" values="0 0 0 0 0.08  0 0 0 0 0.037  0 0 0 0 0.015   0 0 0 8 -4.92" result="grain" />
          <feComposite in="grain" in2="SourceGraphic" operator="in" result="speckle" />
          <feBlend in="SourceGraphic" in2="speckle" mode="multiply" />
        </filter>
      </defs>
      <g transform="translate(2,7) skewX(-4)" fill="url(#logo-paper)" filter="url(#logo-grain)" fillRule="evenodd">
        <path d="M7 0H63L62 4Q48 5 48 13V44L90 41V12Q89 4 77 4L76 0H132L131 4Q119 5 118 12V89Q118 98 132 100L131 104H75L76 99Q90 97 90 89V52L48 55V90Q49 99 62 100V104H6V100Q19 99 20 90V13Q19 5 7 4Z" />
        <path d="M139 0H197V4Q182 5 182 14V89Q182 98 197 100V104H139V100Q153 98 153 89V14Q153 5 139 4Z" />
        <path d="M204 0Q250 2 305 0L305 31H301Q295 8 270 9L268 89Q268 98 284 100V104H222V100Q239 98 239 89L240 9Q215 7 207 31H203Z" />
        <path d="M419 3L420 32H416C410 11 397 5 384 7C372 8 366 20 379 30L408 48C447 73 418 115 376 105L354 101L351 69H355C362 88 372 98 389 97C403 96 410 81 396 72L370 56C330 30 359 -10 400 0L412 3L417 0Z" />
        <path d="M431 0Q478 2 529 0L530 31H526Q521 9 495 9L493 89Q493 98 508 100V104H448V100Q465 98 465 89L466 9Q440 7 433 31H429Z" />
        <path transform="translate(9)" d="M559 -1L567 -1L612 90Q617 98 628 100V104H569V100Q585 99 581 89L574 73H534L529 87Q523 98 541 100V104H501V100Q511 99 518 85ZM554 27L538 64H570Z" />
        <path transform="translate(32)" d="M580 0H641V4Q628 6 632 14L652 50L672 15Q677 5 662 4V0H701V4Q690 6 684 17L657 63V88Q658 98 673 100V104H611V100Q628 98 628 89V65L595 14Q591 6 580 4Z" />
      </g>
      <path d="M299 125Q318 113 312 103Q301 91 316 81Q333 71 338 86Q344 108 299 128L304 123Z" fill="#ec5035" />
    </svg>
  );
}
