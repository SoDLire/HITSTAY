"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import { CREW } from "@/avatar/crew";
import { PirateAvatar } from "@/avatar/PirateAvatar";
import { CARD_COUNTS, DIE_FACES } from "@/hitstay/deck";
import { GAUGE, type Power } from "@/hitstay/gauge";
import type { Offer } from "@/hitstay/powers";
import { resolveShowdown } from "@/hitstay/showdown";
import type { Badge, Lang } from "@/hitstay/types";
import { COPY } from "@/i18n/hitstay";
import { POWER_COPY } from "@/i18n/powers";
import { TUTORIAL_COPY, type Page } from "@/i18n/tutorial";
import { HitCard } from "./HitCard";
import { Emblem, PowerMark } from "./PowerMark";
import { SIGNATURES } from "./signatures";

/** A card of an example: hidden, or a −1 that a power makes count +1. */
export type Face = number | null | "+1";
type Hand = readonly Face[];
type Sitter = { who: keyof typeof CREW; hand: Hand };

const worth = (face: Face): number => (face === "+1" ? 1 : face ?? 0);
export const sumOf = (hand: Hand): number => hand.reduce<number>((sum, face) => sum + worth(face), 0);

/** Every hand shown, for the tests to hold them against the rules. */
export const EXAMPLES = {
  limit: 9,
  goal: [{ who: "mori", hand: [5, 2, 1] }, { who: "genzo", hand: [4, 1, 1] }],
  deal: [4, 1, 6],
  draw: { hand: [4, 3, 1], deck: [2, -1] },
  showdown: [{ who: "suzu", hand: [4, 3, 1, 1] }, { who: "akane", hand: [5, 3, 1] }],
  minus: { before: [5, 4, 1], after: [5, 4, 1, -1] },
  seven: [7],
  turned: { before: [5, 2, -1], after: [5, 2, "+1"] },
  secondWind: { before: [4, 3, 1, 6], after: [4, 3, 1] },
  falseDeal: { before: [5, 5, 1], after: [5, null, 1] },
  veteran: [{ who: "kaito", hand: [5, 3, 1] }, { who: "akane", hand: [4, 3, 2] }],
  lookout: { before: [null], after: [-1] },
} as const satisfies Record<string, number | Hand | readonly Sitter[] | { before: Hand; after: Hand } | { hand: Hand; deck: readonly number[] }>;

const { limit: LIMIT } = EXAMPLES;
/** The limit a 7 goes over by itself. */
const LOW_LIMIT = DIE_FACES[0];

function Cards({ hand, tag }: { hand: Hand; /** Written on the first card: the whole table sees it. */ tag?: string }) {
  return (
    <span className="cards">
      {hand.map((face, i) => <HitCard key={i} value={face === "+1" ? 1 : face} isTurned={face === "+1"} tag={i === 0 ? tag : undefined} />)}
    </span>
  );
}

function Total({ hand, limit = LIMIT }: { hand: Hand; limit?: number }) {
  const sum = sumOf(hand);
  return <span className={sum > limit ? "sum over" : "sum"}><b>{sum < 0 ? `−${-sum}` : sum}</b> / {limit}</span>;
}

/** Two hands that meet: the winner is found by the rules of the game, never written here. */
function Duel({ sitters, bonus, children }: { sitters: readonly Sitter[]; bonus?: { who: Sitter["who"]; says: string }; children?: ReactNode }) {
  const hands = sitters.map(({ who, hand }, seat) => ({ id: who, seat, cards: hand.map(worth) }));
  const { winners } = resolveShowdown(LIMIT, hands, 0, hands.map(({ id }) => id), bonus?.who);
  return (
    <div className="duel">
      {sitters.map(({ who, hand }) => (
        <div key={who} className={winners.includes(who) ? "sitter winner" : "sitter"}>
          <PirateAvatar look={CREW[who].look} label="" className="face" />
          <Cards hand={hand} />
          <Total hand={hand} />
          {bonus?.who === who && <small>{bonus.says}</small>}
        </div>
      ))}
      {children}
    </div>
  );
}

function Swap({ lang, before, after, power, says, hasTotal = true }: { lang: Lang; before: Hand; after: Hand; power?: Power; /** What the button of the game says. */ says?: string; hasTotal?: boolean }) {
  const copy = TUTORIAL_COPY[lang];
  return (
    <div className="swap">
      <div><small>{copy.before}</small><Cards hand={before} />{hasTotal && <Total hand={before} />}</div>
      {power ? <Says power={power}>{says}</Says> : <i className="down" aria-hidden="true" />}
      <div><small>{copy.after}</small><Cards hand={after} />{hasTotal && !after.includes(null) && <Total hand={after} />}</div>
    </div>
  );
}

/** A power, as its button shows it during a game. */
function Says({ power, children }: { power: Power; children?: ReactNode }) {
  return <p className="says" style={{ "--power": SIGNATURES[power].colour } as CSSProperties}><Emblem power={power} /><span>{children}</span></p>;
}

const Die = ({ value }: { value: number }) => <span className="tuto-die"><b>{value}</b></span>;

const BETTORS: readonly { who: keyof typeof CREW; badge: NonNullable<Badge>; adds?: string }[] = [
  { who: "akane", badge: "CALL" }, { who: "suzu", badge: "RAISE", adds: "+3" }, { who: "mori", badge: "ALL-IN" }, { who: "renji", badge: "FOLD" },
];
function Bettors({ lang, only }: { lang: Lang; only?: readonly string[] }) {
  return (
    <div className="bettors">
      {BETTORS.filter(({ who }) => !only || only.includes(who)).map(({ who, badge, adds }) => (
        <span key={who} data-act={badge}><PirateAvatar look={CREW[who].look} label="" className="face" /><em>{COPY[lang].badges[badge]} {adds}</em></span>
      ))}
    </div>
  );
}

/** The one thing to try: going over, and coming back. */
function Draw({ lang }: { lang: Lang }) {
  const c = COPY[lang];
  const { hand: dealt, deck } = EXAMPLES.draw;
  const [drawn, setDrawn] = useState(0);
  const hand = [...dealt, ...deck.slice(0, drawn)];
  const gap = LIMIT - sumOf(hand);
  const isOver = drawn === deck.length;
  return (
    <div className="draw">
      <Cards hand={hand} />
      <Total hand={hand} />
      <p role="status">{gap > 0 ? c.advice.under(gap) : gap === 0 ? c.advice.exact : c.advice.over(-gap)}</p>
      <button type="button" className="brush" onClick={() => setDrawn(isOver ? 0 : drawn + 1)}>{isOver ? TUTORIAL_COPY[lang].again : c.hit}</button>
    </div>
  );
}

const swapOf = (lang: Lang, offer: Offer, { before, after }: { before: Hand; after: Hand }, hasTotal?: boolean) => <Swap lang={lang} before={before} after={after} power={offer.power} says={POWER_COPY[lang].offer(offer)} hasTotal={hasTotal} />;

/** The picture of each page. */
const ART: Record<Page, (lang: Lang) => ReactNode> = {
  goal: () => <Duel sitters={EXAMPLES.goal} />,
  limit: () => <div className="limits"><Die value={LIMIT} /><span>{DIE_FACES.map((face) => <b key={face} className={face === LIMIT ? "drawn" : undefined}>{face}</b>)}</span></div>,
  deal: (lang) => (
    <div className="swap">
      <div><small>{TUTORIAL_COPY[lang].you}</small><Cards hand={EXAMPLES.deal} tag={COPY[lang].visible} /></div>
      <div><small>{TUTORIAL_COPY[lang].others}</small><Cards hand={EXAMPLES.deal.map((face, i) => (i === 0 ? face : null))} tag={COPY[lang].visible} /></div>
    </div>
  ),
  bets: (lang) => <Bettors lang={lang} />,
  draw: (lang) => <Draw lang={lang} />,
  showdown: () => <Duel sitters={EXAMPLES.showdown} />,
  deck: () => <div className="counts">{Object.entries(CARD_COUNTS).sort(([a], [b]) => Number(a) - Number(b)).map(([value, count]) => <span key={value}><HitCard value={Number(value)} /><b>×{count}</b></span>)}</div>,
  minus: (lang) => <Swap lang={lang} {...EXAMPLES.minus} />,
  seven: () => <div className="lone"><Cards hand={EXAMPLES.seven} /><Total hand={EXAMPLES.seven} limit={LOW_LIMIT} /></div>,
  turned: (lang) => <Swap lang={lang} {...EXAMPLES.turned} />,
  gauge: (lang) => <div className="gauges">{[GAUGE.size - 2, GAUGE.size].map((gauge) => <PowerMark key={gauge} lang={lang} special={{ power: "lookout", gauge, usedAt: null, isLasting: false }} />)}</div>,
  secondWind: (lang) => swapOf(lang, { power: "secondWind", card: worth(EXAMPLES.secondWind.before[3]), sum: sumOf(EXAMPLES.secondWind.after) }, EXAMPLES.secondWind),
  falseDeal: (lang) => swapOf(lang, { power: "falseDeal", card: worth(EXAMPLES.falseDeal.before[1]), isSecret: true }, EXAMPLES.falseDeal),
  veteran: (lang) => <Duel sitters={EXAMPLES.veteran} bonus={{ who: "kaito", says: POWER_COPY[lang].bonus }}><Says power="veteran">{POWER_COPY[lang].offer({ power: "veteran", gain: "alone" })}</Says></Duel>,
  lastWord: (lang) => <div className="swap"><Bettors lang={lang} only={["akane", "suzu"]} /><Says power="lastWord">{POWER_COPY[lang].offer({ power: "lastWord", max: 3 })}</Says></div>,
  lookout: (lang) => swapOf(lang, { power: "lookout" }, EXAMPLES.lookout, false),
  countercurrent: (lang) => swapOf(lang, { power: "countercurrent", sum: sumOf(EXAMPLES.turned.after), isSecret: false }, EXAMPLES.turned),
};

export const Art = ({ lang, page }: { lang: Lang; page: Page }) => <div className="art">{ART[page](lang)}</div>;
