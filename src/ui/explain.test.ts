import { describe, expect, it } from "vitest";
import { applyAction, createGame, legalActions, publicView, raiseBounds } from "@/hitstay/game";
import type { Action, GameState } from "@/hitstay/types";
import { advise, betLock, explain, skippedSteps, tiedHands } from "./explain";

/** Plays the hands to showdown without a bet, the limit being 8. */
function shown(hands: number[][], folded: string[] = []) {
  const ids = hands.map((_, i) => `p${i}`);
  const names = ["Akane", "Mori", "Suzu"];
  let game: GameState = createGame(ids.map((id, i) => ({ id, name: names[i] })), "explain");
  for (const id of ids) game = applyAction(game, id, { type: "reveal", index: 0 });
  game = {
    ...game, phase: "bet2", limit: 8, toAct: game.firstId,
    players: game.players.map((p, i) => ({ ...p, acted: false, hole: hands[i].slice(0, 3).map((value, k) => ({ id: `${i}-${k}`, value })), hits: hands[i].slice(3).map((value, k) => ({ id: `h${i}-${k}`, value })) })),
  };
  while (game.phase === "bet2") {
    const id = game.toAct!;
    const action: Action = folded.includes(id) ? { type: "fold" } : { type: "check" };
    game = applyAction(game, id, action);
  }
  return publicView(game, "p0");
}

describe("why a captain takes the pot", () => {
  it("names the closest hand under the limit", () => {
    expect(explain("fr", shown([[2, 1, 1], [3, 2, 2]])).reason).toBe("7 sur 8 : la main la plus proche de la limite.");
  });
  it("celebrates a hand exactly on the limit", () => {
    expect(explain("fr", shown([[2, 1, 1], [3, 3, 2]])).reason).toBe("8 sur 8 : pile sur la limite.");
  });
  it("tells when only one hand is not over", () => {
    expect(explain("fr", shown([[5, 4, 3], [2, 1, 1]])).reason).toBe("4 sur 8 : la seule main qui ne dépasse pas la limite.");
  });
  it("explains a tie broken by the number of cards", () => {
    expect(explain("fr", shown([[3, 2, 2], [2, 2, 2, 1]])).reason).toBe("7 sur 8 comme Akane, mais avec plus de cartes : 4 contre 3.");
  });
  it("explains a shared pot and hands all over the limit", () => {
    expect(explain("fr", shown([[3, 2, 2], [4, 2, 1]])).reason).toBe("Même total et même nombre de cartes : le pot est partagé.");
    expect(explain("fr", shown([[5, 4, 3], [6, 4, 1]])).reason).toContain("Toutes les mains dépassent");
  });
  it("never tells the total of a hand that stayed secret", () => {
    const { title, reason } = explain("fr", shown([[2, 1, 1], [3, 3, 2]], ["p0"]));
    expect(title).toContain("Mori");
    expect(reason).toBe("Tous les autres se sont couchés. La main reste secrète.");
  });
  it("tells the viewer what was missing", () => {
    expect(explain("fr", shown([[5, 3, 2], [3, 2, 2]])).mine).toBe("Vous dépassiez de 2.");
    expect(explain("fr", shown([[2, 1, 1], [3, 2, 2]])).mine).toBe("Il vous manquait 4.");
    expect(explain("fr", shown([[3, 3, 2], [3, 2, 2]])).mine).toBeNull();
    expect(explain("fr", shown([[3, 2, 2], [2, 2, 2, 1]])).mine).toBeNull();
  });
});

describe("hands level on points", () => {
  const idsOf = (hands: number[][], folded?: string[]) => tiedHands(shown(hands, folded)).map((p) => p.id);
  it("keeps the winner and every hand it beat by its number of cards", () => {
    expect(idsOf([[3, 2, 2], [2, 2, 2, 1], [1, 1, 1]])).toEqual(["p0", "p1"]);
  });
  it("is empty when points, a shared pot or folds decide", () => {
    expect(idsOf([[2, 1, 1], [3, 2, 2]])).toEqual([]);
    expect(idsOf([[3, 2, 2], [4, 2, 1]])).toEqual([]);
    expect(idsOf([[5, 4, 3], [6, 4, 1, 1]])).toEqual([]);
    expect(idsOf([[3, 2, 2], [2, 2, 2, 1]], ["p0"])).toEqual([]);
  });
});

describe("advice while drawing", () => {
  it.each([[[2, 2, 1], "3"], [[4, 3, 1], "Pile"], [[5, 4, 1], "−1"]])("reads the hand %j", (cards, wanted) => {
    const view = shown([cards, [1, 1, 1]]);
    expect(advise("fr", { ...view, phase: "hitstay", toAct: "p0" }, view.players[0])).toContain(wanted);
  });
});

/** Everyone reveals; `chips` are what each captain holds after the ante. p0 speaks first. */
function opened(chips: number[]) {
  const names = ["Akane", "Mori", "Suzu", "Renji"];
  let game: GameState = createGame(chips.map((_, i) => ({ id: `p${i}`, name: names[i] })), "lock");
  game = { ...game, firstId: "p0", players: game.players.map((p, i) => ({ ...p, chips: chips[i], allIn: chips[i] === 0 })) };
  return chips.reduce((next, _, i) => applyAction(next, `p${i}`, { type: "reveal", index: 0 }), game);
}

/** The first captain who can bets 10 at most, everyone calls, nobody draws; the limit is 8. */
function shownPots(chips: number[], hands: number[][]) {
  let game = opened(chips);
  game = { ...game, limit: 8, firstId: "p0", players: game.players.map((p, i) => ({ ...p, hole: hands[i].map((value, k) => ({ id: `${i}-${k}`, value })) })) };
  let isRaised = false;
  while (game.phase !== "showdown") {
    const id = game.toAct!;
    const legal = legalActions(game, id);
    const canOpen = !isRaised && game.phase === "bet1" && (raiseBounds(game, id)?.max ?? 0) >= 10;
    if (canOpen) isRaised = true;
    const action: Action = canOpen ? { type: "raise", by: 10 } : { type: legal.includes("stay") ? "stay" : legal.includes("check") ? "check" : "call" };
    game = applyAction(game, id, action);
  }
  return explain("fr", publicView(game, "p0"));
}

describe("captains out of chips", () => {
  it("says nothing while two captains can still bet", () => {
    const view = publicView(opened([20, 0, 20]), "p0");
    expect(view.phase).toBe("bet1");
    expect(betLock("fr", view)).toBeNull();
    expect(skippedSteps(view)).toEqual([]);
  });
  it("tells why both rounds of betting are left out", () => {
    const view = publicView(opened([20, 0]), "p0");
    expect(view.phase).toBe("hitstay");
    expect(betLock("fr", view)).toContain("deux capitaines");
    expect(skippedSteps(view)).toEqual(["bet1", "bet2"]);
  });
  it("tells a short captain what the last chips are worth, then that betting is over", () => {
    let game = applyAction(opened([20, 5, 20]), "p0", { type: "raise", by: 10 });
    const waiting = publicView(game, "p1");
    expect(advise("fr", waiting, waiting.players[1])).toContain("Vos 5 derniers jetons : vous restez en jeu, mais seulement pour votre part");
    game = applyAction(applyAction(game, "p1", { type: "call" }), "p2", { type: "fold" });
    expect(skippedSteps(publicView(game, "p0"))).toEqual(["bet2"]);
  });
  it("tells a rich captain why no raise is possible", () => {
    const game = applyAction(opened([5, 20]), "p0", { type: "raise", by: 5 });
    expect(betLock("fr", publicView(game, "p1"))).toContain("relancer");
    expect(betLock("fr", publicView(game, "p0"))).toBeNull();
  });
  it("keeps the usual advice when the last chips match the whole bet", () => {
    const waiting = publicView(applyAction(opened([20, 5]), "p0", { type: "raise", by: 5 }), "p1");
    expect(advise("fr", waiting, waiting.players[1])).toBe("Vos 5 derniers jetons. Se coucher abandonne la manche.");
  });
  it("names every winner over three pots", () => {
    const { title, reason } = shownPots([5, 1, 20, 20], [[4, 3, 1], [2, 1, 1], [4, 2, 1], [3, 1, 1]]);
    expect(title).toBe("Akane +20 · Suzu +10");
    expect(reason).toContain("Akane ne pouvait gagner que 20 : le reste va à Suzu.");
  });
  it("does not explain a shared main pot with the wrong amount", () => {
    const over = [6, 4, 3];
    const { title, reason } = shownPots([20, 3, 20], [over, over, over]);
    expect(title).toBe("Akane +11 · Mori +4 · Suzu +11");
    expect(reason).toBe("Toutes les mains dépassent la limite : le pot est partagé.");
  });
  it("tells who takes the main pot and who takes the rest", () => {
    const { title, reason } = shownPots([20, 3, 20], [[4, 2, 1], [4, 3, 1], [2, 1, 1]]);
    expect(title).toBe("Mori +12 · Akane +14");
    expect(reason).toBe("8 sur 8 : pile sur la limite. Mori ne pouvait gagner que 12 : le reste va à Akane.");
  });
});
