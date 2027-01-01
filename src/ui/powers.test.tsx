import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { applyAction, createGame, publicView } from "@/hitstay/game";
import { GAUGE, POWERS, type Power } from "@/hitstay/gauge";
import { offerTo } from "@/hitstay/powers";
import type { Action, GameState } from "@/hitstay/types";
import { POWER_COPY } from "@/i18n/powers";
import { explain } from "./explain";
import { gestureOf, moveAfter, NO_MOVE } from "./motion";
import { Table } from "./Table";
import { Told } from "./Told";

const IDS = ["a", "b", "c"];

/** `a` speaks first and holds `power`, ready. `top`: the next cards of the deck. */
function table(power: Power, hands: number[][], top: number[] = []): GameState {
  const others = POWERS.filter((other) => other !== power);
  const game = createGame(IDS.map((id, i) => ({ id, name: `Cap-${id}`, power: i === 0 ? power : others[i - 1] })), "screen");
  const open = IDS.reduce((state, id) => applyAction(state, id, { type: "reveal", index: 0 }), { ...game, firstId: "a" });
  const cards = (owner: string, values: number[]) => values.map((value, n) => ({ id: `${owner}${n}`, value }));
  return { ...open, limit: 9, deck: [...cards("top", top), ...open.deck], players: open.players.map((p, i) => ({ ...p, hole: cards(p.id, hands[i]), gauge: i === 0 ? GAUGE.size : 0 })) };
}
const play = (state: GameState, ...moves: [string, Action["type"]][]) => moves.reduce((now, [id, type]) => applyAction(now, id, { type } as Action), state);
const all = (type: "check" | "stay"): [string, Action["type"]][] => IDS.map((id) => [id, type]);
const use: Action = { type: "power" };
const LOW = [[2, 3, 1], [2, 3, 2], [3, 3, 1]];
const PAIR = [[2, 4, 4], ...LOW.slice(1)];
const TIE = [[3, 4, 1], [2, 5, 1], [1, 1, 1]];

const screen = (state: GameState, viewer: string) => renderToStaticMarkup(<Table lang="fr" view={publicView(state, viewer)} calm onAct={() => undefined} onHistory={() => undefined} />);

describe("what the screen offers", () => {
  it("says exactly what the power would do, to its owner alone", () => {
    const pair = table("falseDeal", PAIR, [1]);
    expect(screen(pair, "a")).toContain("Échanger un 4 contre la pioche, en secret");
    expect(screen(pair, "b")).not.toMatch(/class="offer/);
    // Nothing tells them that there is a pair: the same screen, whatever the two hidden cards are.
    expect(screen(pair, "b")).toBe(screen(table("falseDeal", [[2, 4, 5], ...LOW.slice(1)], [1]), "b"));
  });

  it("names the outcome before the payment, with the choice to keep the power", () => {
    const tie = play(table("veteran", TIE), ...all("check"), ...all("stay"), ...all("check"));
    const html = screen(tie, "a");
    expect(html).toContain("Gagner seul au lieu de partager");
    expect(html).toContain(">Garder</button>");
    expect(screen(tie, "b")).toContain("Cap-a peut changer le départage…");
    expect(screen(tie, "b")).not.toMatch(/class="offer/);
  });

  it("shows the card seen by the Lookout to nobody else", () => {
    const seen = applyAction(play(table("lookout", LOW, [7]), ...all("check")), "a", use);
    expect(screen(seen, "a")).toContain("La prochaine carte est un 7");
    for (const viewer of ["b", "c"]) expect(screen(seen, viewer)).not.toContain("prochaine carte");
  });

  it("only leaves the last word and the choice to keep it, once the bets are closed", () => {
    const closed = play(table("lastWord", LOW), ...all("check"), ...all("stay"), ...all("check"));
    const html = screen(closed, "a");
    expect(html).toContain("Relancer de 1");
    expect(html).not.toContain("Coucher");
    expect(screen(closed, "b")).toContain("Cap-a peut rouvrir les mises…");
  });

  it.each(["fr", "en"] as const)("has words for every offer (%s)", (lang) => {
    for (const power of POWERS) expect(POWER_COPY[lang].rules[power].when && POWER_COPY[lang].rules[power].effect).toBeTruthy();
  });
});

describe("what the others read", () => {
  it("does not take a power for a card refused", () => {
    const before = play(table("lookout", LOW, [7]), ...all("check"));
    const after = applyAction(before, "a", use);
    expect(gestureOf(publicView(before, "b"), publicView(after, "b"))).toEqual({ id: "a", act: "POWER", amount: null });
  });

  it("reads nothing at all when a power is used in secret", () => {
    const before = table("falseDeal", PAIR, [1]);
    const after = applyAction(before, "a", use);
    for (const viewer of ["a", "b"]) expect(moveAfter(NO_MOVE, publicView(before, viewer), publicView(after, viewer))).toBe(NO_MOVE);
  });

  it("is told in words too, for whoever cannot see the effects", () => {
    const reading = (state: GameState, viewer: string, since: number) => renderToStaticMarkup(<Told lang="fr" view={publicView(state, viewer)} since={since} />);
    const closed = play(table("lastWord", LOW), ...all("check"), ...all("stay"), ...all("check"));
    const allIn = applyAction(closed, "a", { type: "power", by: 29 });
    expect(reading(closed, "b", closed.turn)).toBe('<p class="told" role="status"></p>');
    expect(reading(allIn, "b", closed.turn)).toContain("Cap-a, Dernier mot. Cap-a, Tapis.");
    expect(reading(allIn, "b", allIn.turn)).toBe('<p class="told" role="status"></p>');
    expect(reading(applyAction(table("falseDeal", PAIR, [1]), "a", use), "b", 0)).toBe('<p class="told" role="status"></p>');
  });

  it("explains a tie broken by the Veteran, alone or shared", () => {
    const tie = play(table("veteran", TIE), ...all("check"), ...all("stay"), ...all("check"));
    expect(offerTo(tie, "a")).not.toBeNull();
    expect(explain("fr", publicView(applyAction(tie, "a", use), "b")).reason).toBe("8 sur 9 comme Cap-b, mais le Vétéran compte une carte de plus.");
    expect(explain("fr", publicView(applyAction(tie, "a", { type: "keep" }), "b")).reason).toBe("Même total et même nombre de cartes : le pot est partagé.");
  });
});
