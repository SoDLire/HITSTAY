import type { Lang, Phase, PublicPlayer, PublicState } from "@/hitstay/types";
import { COPY } from "@/i18n/hitstay";
import { POWER_COPY } from "@/i18n/powers";

/** Who takes the pot, why, and what the viewer was missing. Only reads what the viewer already sees. */
export function explain(lang: Lang, view: PublicState): { title: string; reason: string; mine: string | null } {
  const c = COPY[lang];
  const namesOf = (ids: string[]) => view.players.filter((p) => ids.includes(p.id)).map((p) => p.name).join(", ");
  const [main, ...sides] = view.pots;
  const mainWinners = main?.winners ?? view.winners;
  const isSplitUnevenly = sides.some((pot) => pot.winners.join() !== mainWinners.join());
  const winners = view.players.filter((p) => mainWinners.includes(p.id));
  const title = isSplitUnevenly
    ? view.winners.map((id) => `${namesOf([id])} +${view.lastPayouts[id]}`).join(" · ")
    : winners.length > 1 ? `${c.split} : ${namesOf(mainWinners)}` : `${namesOf(mainWinners)} ${c.takes} ${view.lastPayouts[mainWinners[0]] ?? 0}`;
  if (view.uncontested) return { title, reason: c.foldWin, mine: null };

  const hands = view.players.filter((p) => !p.folded && !p.eliminated);
  // Alone on the main pot, a captain wins every pot up to the chips they had: the others share what lies above.
  const others = view.winners.filter((id) => !mainWinners.includes(id));
  const shares = mainWinners.length === 1 && others.length ? ` ${c.why.capped(namesOf(mainWinners), view.lastPayouts[mainWinners[0]], namesOf(others))}` : "";
  return { title, reason: (bonusOf(lang, view, winners, hands) ?? reasonOf(lang, view.limit, winners, hands)) + shares, mine: missing(lang, view) };
}

/** The game is over and this captain still has chips. */
export const isLastStanding = (view: PublicState, id: string): boolean => view.phase === "over" && Boolean(view.standings[0]?.includes(id));

/** The hands that reached the winning total when the number of cards had to choose between them; empty otherwise. */
export function tiedHands(view: PublicState): PublicPlayer[] {
  if (view.phase !== "showdown" || view.uncontested) return [];
  const winners = view.pots[0]?.winners ?? view.winners;
  const sum = view.players.find((p) => p.id === winners[0])?.sum;
  if (sum == null || sum > view.limit) return [];
  const level = view.players.filter((p) => !p.folded && !p.eliminated && p.sum === sum);
  return level.length > winners.length ? level : [];
}

/** One more card in the count broke the tie for the main pot. */
function bonusOf(lang: Lang, { limit, bonusId }: PublicState, winners: PublicPlayer[], hands: PublicPlayer[]): string | null {
  const veteran = winners.find((p) => p.id === bonusId);
  if (!veteran) return null;
  const c = POWER_COPY[lang];
  const sum = veteran.sum ?? 0;
  const tied = hands.filter((p) => p.sum === sum && p.id !== veteran.id).map((p) => p.name).join(", ");
  return winners.length > 1 ? c.tieShared(sum, limit, veteran.name) : c.tieAlone(sum, limit, tied);
}

function reasonOf(lang: Lang, limit: number, winners: PublicPlayer[], hands: PublicPlayer[]): string {
  const { why } = COPY[lang];
  const sum = winners[0]?.sum ?? 0;
  const valid = hands.filter((p) => (p.sum ?? 0) <= limit);
  if (valid.length === 0) return COPY[lang].allOver;
  if (winners.length > 1) return why.same;
  if (valid.length === 1 && hands.length > 1) return why.alone(sum, limit);
  const beaten = valid.filter((p) => p.sum === sum && p.id !== winners[0].id);
  if (beaten.length) return why.moreCards(sum, limit, beaten.map((p) => p.name).join(", "), winners[0].count, Math.max(...beaten.map((p) => p.count)));
  return sum === limit ? why.exact(sum, limit) : why.closest(sum, limit);
}

function missing(lang: Lang, view: PublicState): string | null {
  const me = view.players.find((p) => p.id === view.you);
  if (!me || me.folded || me.eliminated || me.sum === null || view.winners.includes(me.id)) return null;
  const gap = view.limit - me.sum;
  const isTie = view.players.some((p) => view.winners.includes(p.id) && p.sum === me.sum); // lost by cards, not by points
  if (gap === 0 || isTie) return null;
  return gap < 0 ? COPY[lang].why.youOver(-gap) : COPY[lang].why.youShort(gap);
}

/** What staying in costs: never more than the chips left. */
export const dueOf = (view: PublicState, me: PublicPlayer): number => Math.min(view.currentBet - me.committed, me.chips);

/** One sentence telling a newcomer what the current decision is about. */
export function advise(lang: Lang, view: PublicState, me: PublicPlayer): string {
  const { advice } = COPY[lang];
  if (view.phase === "reveal") return advice.reveal;
  if (view.phase === "hitstay") {
    const gap = view.limit - (me.sum ?? 0);
    return gap > 0 ? advice.under(gap) : gap === 0 ? advice.exact : advice.over(-gap);
  }
  const due = dueOf(view, me);
  if (due > 0) return due === me.chips ? advice.last(due, me.committed + due < view.currentBet) : advice.pay(due);
  return advice.open;
}

/** A bet needs two captains with chips left. */
const isClosed = (view: PublicState) => view.players.filter((p) => !p.eliminated && !p.folded && p.chips - (view.lastPayouts[p.id] ?? 0) > 0).length < 2;

/** Why the viewer cannot raise, or why there is no more betting; null while bets are open. */
export function betLock(lang: Lang, view: PublicState): string | null {
  const { locked } = COPY[lang];
  if (view.phase === "hitstay") return isClosed(view) ? locked.drawing : null;
  const isBetting = view.phase === "bet1" || (view.phase === "bet2" && !view.isLastCall);
  const me = view.players.find((p) => p.id === view.you);
  if (!isBetting || !me || view.toAct !== me.id || view.raise || dueOf(view, me) === me.chips) return null;
  return locked.betting;
}

/** The rounds of betting left out for lack of chips, so that they are never skipped in silence. */
export function skippedSteps(view: PublicState): Phase[] {
  if (!isClosed(view) || (view.phase !== "hitstay" && view.phase !== "showdown")) return [];
  // Without a bet nor a fold, the first betting never opened.
  const isAnteOnly = view.currentBet === view.ante && !view.players.some((p) => p.folded && !p.eliminated);
  if (isAnteOnly) return ["bet1", "bet2"];
  return view.phase === "hitstay" ? ["bet2"] : [];
}
