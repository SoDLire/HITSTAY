import type { CSSProperties } from "react";
import { PirateAvatar } from "@/avatar/PirateAvatar";
import type { Lang, PublicPlayer, PublicState } from "@/hitstay/types";
import { COPY } from "@/i18n/hitstay";
import { isTurnedOver, sideOf } from "@/table3d/layout";
import { isLastStanding } from "./explain";
import { HitCard } from "./HitCard";
import type { Gesture } from "./motion";

/** Outer edge of the painted rail, every thirteenth of its width, in percent of its height (measured by tools/table-art/scene.py). */
const RAIL = [52.3, 49.1, 47.1, 44.8, 42.9, 41.6, 40.9, 40.6, 40.8, 42, 43.8, 46.4, 49.5, 54.5];
/** How wide the seats spread over that rail: `.seat` in scene.css uses the same share. */
const RAIL_SPREAD = 0.944;
/** A painted degree is a little less on the cards, which lie flatter than the rail. */
const LEAN = 0.8;

/** From there on, what a captain says goes towards the middle of the table; before, towards its end, where heads are lower. */
const END = 0.6;

function railAt(x: number): number {
  const step = Math.min(RAIL.length - 2, Math.floor(x * (RAIL.length - 1)));
  return RAIL[step] + (RAIL[step + 1] - RAIL[step]) * (x * (RAIL.length - 1) - step);
}

/**
 * Spreads all captains along the rail in playing order, the same for everyone. Wide screens follow the painted rail
 * (`--edge`, `--tilt`), phones an ellipse as wide as the table (`--drop` is how far it falls below its top there).
 */
function place(index: number, count: number): CSSProperties {
  const side = sideOf(index, count);
  const drop = 1 - Math.sqrt(1 - side ** 2);
  const x = 0.5 + (side * RAIL_SPREAD) / 2;
  const slope = (railAt(x + 0.04) - railAt(x - 0.04)) / 8 / 1.793;
  return { "--x": `${50 + side * 50}%`, "--drop": drop.toFixed(3), "--order": index, "--side": side.toFixed(3), "--away": (-side).toFixed(3), "--lamp": side < 0 ? 1 : -1, "--speaks": (side < 0) === (Math.abs(side) >= END) ? 1 : -1, "--edge": railAt(x).toFixed(2), "--tilt": `${(Math.atan(slope) * (180 / Math.PI) * LEAN).toFixed(1)}deg` } as CSSProperties;
}

/** On a phone, a long hand widens its rows instead of growing down onto the die. */
const cardsLayout = (count: number) => ({ "--cards": Math.max(count, 4), "--row": count < 5 ? 2 : count < 10 ? 3 : 4 }) as CSSProperties;

/** A seat shows what the whole table sees: your private cards stay in the hand below. */
export function Seat({ lang, view, player, index, spots, isAbsent, isPaid, tied, raisedBy, gesture }: { lang: Lang; view: PublicState; player: PublicPlayer; index: number; /** Where the scene in three dimensions wants its words. */ spots?: CSSProperties; isAbsent: boolean; /** False while the pot is on its way to the winners. */ isPaid: boolean; /** Hands with the winning total, told apart by their number of cards. */ tied: PublicPlayer[]; /** What this captain just added to the bet everyone has to answer. */ raisedBy: number | null; /** What this captain just did: they stand forward until the next one acts. */ gesture: Gesture | null }) {
  const c = COPY[lang];
  const isActive = view.toAct === player.id || (view.phase === "reveal" && !player.revealed && !player.eliminated);
  const isOut = player.folded || player.eliminated;
  const payout = view.phase === "showdown" ? view.lastPayouts[player.id] ?? 0 : 0;
  const isHandOpen = player.shown.length > 0 && player.shown.every((card) => card !== null);
  const total = isHandOpen && !player.eliminated ? player.sum : null;
  const isTied = tied.some((p) => p.id === player.id);
  // The cards that made the difference: those beyond the longest hand beaten.
  const beaten = isTied && payout ? tied.filter((p) => p.count < player.count).map((p) => p.count) : [];
  const isExtra = (card: number) => beaten.length > 0 && card >= Math.max(...beaten);
  // Dealt like at a real table: one card each, then the next one.
  const rank = (card: number) => card * view.players.length + index;
  const states = { active: isActive, dim: isOut, winner: payout > 0 || isLastStanding(view, player.id), raiser: raisedBy !== null, acting: gesture !== null, mirrored: isTurnedOver(index, view.players.length) };
  return (
    <article data-seat={player.id} className={["seat", ...Object.entries(states).filter(([, isOn]) => isOn).map(([name]) => name)].join(" ")} style={{ ...place(index, view.players.length), ...spots }}>
      <PirateAvatar look={player.avatar} label={player.name} isLit />
      {gesture && gesture.act !== "REVEAL" && <Shout key={view.turn} lang={lang} name={player.name} gesture={gesture} />}
      <div className="spot">
        <div className="plate">
          <b>{player.name}</b>
          {player.id === view.you && <small className="you">{c.you}</small>}
          <span className="chips" title={c.chips}>{player.chips - (isPaid ? 0 : payout)}</span>
          {payout && isPaid ? <em className="won">+{payout}</em> : player.badge && view.phase !== "over" && <em key={`${player.badge}-${player.committed}`} data-act={player.badge} className={raisedBy ? "raise" : undefined}><span>{c.badges[player.badge]}</span>{raisedBy && <b>+{raisedBy}</b>}</em>}
          {isAbsent && <small>{c.absent}</small>}
        </div>
        {!player.eliminated && (
          <div className="mini" style={cardsLayout(player.shown.length + player.hits.length)}>
            {player.shown.map((card, i) => <HitCard key={`${view.round}-${i}`} value={card?.value} dealt={rank(i)} />)}
            {player.hits.map((card, i) => <HitCard key={card.id} value={card.value} dealt={0} isExtra={isExtra(player.shown.length + i)} />)}
          </div>
        )}
        {total !== null
          ? <span className={total > view.limit ? "total over" : "total"} title={c.sum}>{total}<small>/{view.limit}{isTied && ` · ${c.cardCount(player.count)}`}</small></span>
          : player.committed > 0 && !player.eliminated && <span className="stake" key={player.committed}>{player.committed}</span>}
      </div>
    </article>
  );
}

/** Said once, in ink, beside the captain: red when chips are at stake. The name plate says it to screen readers. */
function Shout({ lang, name, gesture: { act, amount } }: { lang: Lang; name: string; gesture: Gesture }) {
  return (
    <p className={amount ? "shout" : "shout plain"} aria-hidden="true">
      <span>{name}</span><b>{COPY[lang].badges[act]}</b>{amount !== null && <strong>{act === "RAISE" ? `+${amount}` : amount}</strong>}
    </p>
  );
}
