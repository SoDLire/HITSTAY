import type { CSSProperties } from "react";
import type { Pose } from "@/avatar/crew";
import { LEAN_HEIGHT, LEAN_WIDTH, leanOf, type Lean } from "@/avatar/lean";
import { Layers, PirateAvatar } from "@/avatar/PirateAvatar";
import type { Lang, PublicPlayer, PublicState } from "@/hitstay/types";
import { COPY } from "@/i18n/hitstay";
import { HitCard } from "./HitCard";
import type { Gesture } from "./motion";

/** Share of the table width used by the seats: the lowest ones, at both ends, need room for their cards. */
const SPREAD = 0.96;
/** Outer edge of the painted rail, every thirteenth of its width, in percent of its height (measured by tools/table-art/scene.py). */
const RAIL = [52.3, 49.1, 47.1, 44.8, 42.9, 41.6, 40.9, 40.6, 40.8, 42, 43.8, 46.4, 49.5, 54.5];
/** How wide the seats spread over that rail: `.seat` in scene.css uses the same share. */
const RAIL_SPREAD = 0.944;
/** A painted degree is a little less on the cards, which lie flatter than the rail. */
const LEAN = 0.8;

/** From 0, the left end of the table, to 1. */
const seatAt = (index: number, count: number): number => 0.5 + ((index + 0.5) / count - 0.5) * SPREAD;

function railAt(x: number): number {
  const step = Math.min(RAIL.length - 2, Math.floor(x * (RAIL.length - 1)));
  return RAIL[step] + (RAIL[step + 1] - RAIL[step]) * (x * (RAIL.length - 1) - step);
}

/**
 * Spreads all captains along the rail in playing order, the same for everyone. Wide screens follow the painted rail
 * (`--edge`, `--tilt`), phones an ellipse as wide as the table (`--drop` is how far it falls below its top there).
 */
function place(index: number, count: number): { side: number; style: CSSProperties } {
  const t = seatAt(index, count);
  const side = 2 * t - 1;
  const drop = 1 - Math.sqrt(1 - side ** 2);
  const x = 0.5 + (side * RAIL_SPREAD) / 2;
  const slope = (railAt(x + 0.04) - railAt(x - 0.04)) / 8 / 1.793;
  const style = { "--x": `${t * 100}%`, "--drop": drop.toFixed(3), "--order": index, "--side": side.toFixed(3), "--lamp": t < 0.5 ? 1 : -1, "--edge": railAt(x).toFixed(2), "--tilt": `${(Math.atan(slope) * (180 / Math.PI) * LEAN).toFixed(1)}deg` } as CSSProperties;
  return { side, style };
}

/** On a phone, a long hand widens its rows instead of growing down onto the die. */
const cardsLayout = (count: number) => ({ "--cards": Math.max(count, 4), "--row": count < 5 ? 2 : count < 10 ? 3 : 4 }) as CSSProperties;

/** Chips or a card cross the table: an arm goes with them. Checking, staying or folding only moves the captain. */
const REACHING: Gesture["act"][] = ["REVEAL", "CALL", "RAISE", "ALL-IN", "HIT"];

const poseStyle = ({ head, hand, say }: Pose) => ({ "--head-x": head[0], "--head-y": head[1], "--hand-x": hand[0], "--hand-y": hand[1], "--say-x": say[0], "--say-y": say[1], "--speaks": say[0] > head[0] ? 1 : -1 }) as CSSProperties;

/** The two halves of the leaning captain: the body behind the rail, the arm over it. */
function Leaning({ lean: { body, arm, armMask, head, headBox } }: { lean: Lean }) {
  const mask: CSSProperties | undefined = armMask ? { maskImage: `url(${armMask})`, WebkitMaskImage: `url(${armMask})` } : undefined;
  // On both halves: long hair falls in front of the sleeve.
  const headLayers = headBox && <div className="head" style={{ left: `${headBox[0]}%`, top: `${headBox[1]}%`, width: `${headBox[2]}%` }}><Layers layers={head} /></div>;
  return (
    <>
      <div className="pose body">
        <Drawing files={body} />
        {headLayers}
      </div>
      <div className="pose arm"><div style={mask}><Drawing files={arm} />{headLayers}</div></div>
      <i className="grip" />
    </>
  );
}

function Drawing({ files }: { files: string[] }) {
  // eslint-disable-next-line @next/next/no-img-element -- laid over each other, already optimised
  return files.map((file) => <img key={file} src={file} alt="" width={LEAN_WIDTH} height={LEAN_HEIGHT} draggable={false} />);
}

/** A seat shows what the whole table sees: your private cards stay in the hand below. */
export function Seat({ lang, view, player, index, isAbsent, isPaid, tied, raisedBy, gesture }: { lang: Lang; view: PublicState; player: PublicPlayer; index: number; isAbsent: boolean; /** False while the pot is on its way to the winners. */ isPaid: boolean; /** Hands with the winning total, told apart by their number of cards. */ tied: PublicPlayer[]; /** What this captain just added to the bet everyone has to answer. */ raisedBy: number | null; /** What this captain just did: they stand forward until the next one acts. */ gesture: Gesture | null }) {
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
  const spot = place(index, view.players.length);
  const lean = leanOf(player.avatar, spot.side);
  const isReaching = gesture !== null && REACHING.includes(gesture.act);
  const states = { active: isActive, dim: isOut, winner: payout > 0, raiser: raisedBy !== null, acting: gesture !== null, reaching: isReaching };
  return (
    <article data-seat={player.id} className={["seat", ...Object.entries(states).filter(([, isOn]) => isOn).map(([name]) => name)].join(" ")} style={{ ...spot.style, ...poseStyle(lean.pose) }}>
      <PirateAvatar look={player.avatar} label={player.name} isLit />
      <Leaning lean={lean} />
      {gesture && gesture.act !== "REVEAL" && <Shout key={view.turn} lang={lang} name={player.name} gesture={gesture} />}
      <div className="spot">
        <div className="plate">
          <b>{player.name}</b>
          {player.id === view.you && <small className="you">{c.you}</small>}
          <span className="chips" title={c.chips}>{player.chips - (isPaid ? 0 : payout)}</span>
          {payout && isPaid ? <em className="won">+{payout}</em> : player.badge && <em key={`${player.badge}-${player.committed}`} data-act={player.badge} className={raisedBy ? "raise" : undefined}><span>{c.badges[player.badge]}</span>{raisedBy && <b>+{raisedBy}</b>}</em>}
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
          : player.committed > 0 && <span className="stake" key={player.committed}>{player.committed}</span>}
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
