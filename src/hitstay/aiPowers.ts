import type { AiView } from "./ai";
import type { Action } from "./types";

/** The value of an average card. */
const AVERAGE = 3;
/** Close enough to the limit to be proud of it. */
const CLOSE = 1;
/** Further below, a card seldom goes over: no need to look at it first. */
const DOUBT = 5;

/** Uses a power when the hand gets better for it, or keeps it. Null: nothing to decide. Only reads what this captain may know. */
export function powerMove(view: AiView, rand: () => number): Action | null {
  const { offer } = view;
  const keep: Action | null = view.isWaiting ? { type: "keep" } : null;
  if (!offer) return keep;
  const sum = [...view.me.hole, ...view.me.hits].reduce((total, value) => total + value, 0);
  const use: Action = { type: "power" };
  switch (offer.power) {
    case "secondWind":
      return view.limit - offer.sum <= AVERAGE || rand() < 0.5 ? use : null;
    case "falseDeal": {
      const isSaved = sum > view.limit && sum - offer.card + AVERAGE <= view.limit;
      const isRaised = view.phase !== "bet1" && offer.card < AVERAGE && sum - offer.card + AVERAGE + 1 < view.limit;
      return isSaved || isRaised ? use : null;
    }
    case "veteran":
      return use;
    case "lastWord":
      return sum <= view.limit && view.limit - sum <= CLOSE ? { type: "power", by: Math.max(1, Math.min(offer.max, Math.round(view.pot * (0.3 + 0.3 * rand())))) } : keep;
    case "lookout":
      return sum < view.limit && view.limit - sum <= DOUBT ? use : null;
    case "countercurrent":
      return offer.sum <= view.limit && (view.limit - offer.sum <= CLOSE || view.phase === "bet2") ? use : null;
  }
}

/** The next card is known: draws it only if it helps. */
export function drawKnown(view: AiView, next: number): Action {
  const sum = [...view.me.hole, ...view.me.hits].reduce((total, value) => total + value, 0);
  return { type: sum > view.limit ? (next < 0 ? "hit" : "stay") : next > 0 && sum + next <= view.limit ? "hit" : "stay" };
}
