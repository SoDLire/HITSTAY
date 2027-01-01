import { describe, expect, it } from "vitest";
import { applyAction, autoAction, createGame, legalActions, publicView } from "./game";
import { GAUGE, POWERS, type Power } from "./gauge";
import { offerTo } from "./powers";
import type { Action, Card, GameState } from "./types";

const IDS = ["a", "b", "c"];
const LIMIT = 9;
const cards = (owner: string, values: number[]): Card[] => values.map((value, n) => ({ id: `${owner}${n}`, value }));

/** Three captains whose first card is shown, `a` speaks first. `a` holds `power`, ready. Hands and the top of the deck are given. */
function table(power: Power, hands: number[][], deck: number[] = [], chips = 29): GameState {
  const others = POWERS.filter((other) => other !== power);
  const game = createGame(IDS.map((id, i) => ({ id, name: id, power: i === 0 ? power : others[i - 1] })), "powers");
  const open = IDS.reduce((state, id) => applyAction(state, id, { type: "reveal", index: 0 }), { ...game, firstId: "a" });
  return {
    ...open, limit: LIMIT, deck: [...cards("top", deck), ...open.deck],
    players: open.players.map((p, i) => ({ ...p, chips, hole: cards(p.id, hands[i]), gauge: i === 0 ? GAUGE.size : 0 })),
  };
}
const play = (state: GameState, ...moves: [string, Action["type"]][]) => moves.reduce((now, [id, type]) => applyAction(now, id, { type } as Action), state);
const all = (type: "check" | "stay"): [string, Action["type"]][] => IDS.map((id) => [id, type]);
const use: Action = { type: "power" };
const usedAt = (state: GameState, viewer: string | null, id = "a") => publicView(state, viewer).players.find((p) => p.id === id)!.special!.usedAt;
const handOf = (state: GameState, id = "a") => { const p = state.players.find((q) => q.id === id)!; return [...p.hole, ...p.hits].map(({ value }) => value); };
const total = (state: GameState) => state.pot + state.players.reduce((sum, p) => sum + p.chips, 0);
const LOW = [[2, 3, 1], [2, 3, 2], [3, 3, 1]];

describe("a power", () => {
  it("is locked until the six notches are there, and never used by itself", () => {
    const ready = play(table("lookout", LOW), ...all("check"));
    expect(offerTo(ready, "a")).toEqual({ power: "lookout" });
    const almost = { ...ready, players: ready.players.map((p) => ({ ...p, gauge: GAUGE.size - 1 })) };
    expect(offerTo(almost, "a")).toBeNull();
    expect(() => applyAction(almost, "a", use)).toThrow("no power");
    expect(autoAction(ready, "a")).toEqual({ type: "stay" });
  });

  it("costs nothing when it is kept, refused or played by the table", () => {
    const ready = play(table("lookout", LOW), ...all("check"));
    expect(play(ready, ["a", "stay"]).players[0]).toMatchObject({ powerUsedAt: null, gauge: GAUGE.size });
    expect(() => applyAction(ready, "b", use)).toThrow();
    expect(ready.players[0].powerUsedAt).toBeNull();
  });

  it("is used once for the whole game, whatever comes next", () => {
    const used = applyAction(play(table("lookout", LOW), ...all("check")), "a", use);
    expect(() => applyAction(used, "a", use)).toThrow("no power");
    const next = play(used, ...all("stay"), ...all("check"), ["a", "continue"]);
    expect(next.round).toBe(2);
    expect(usedAt(JSON.parse(JSON.stringify(next)) as GameState, null)).toBe(used.turn);
    const later = play({ ...next, firstId: "a", phase: "hitstay", toAct: "a" });
    expect(offerTo(later, "a")).toBeNull();
  });

  it("does not exist in a classic game", () => {
    const classic = createGame(IDS.map((id) => ({ id, name: id })), "powers");
    const open = IDS.reduce((state, id) => applyAction(state, id, { type: "reveal", index: 0 }), classic);
    expect(legalActions(open, open.toAct!)).not.toContain("power");
    expect(() => applyAction(open, open.toAct!, use)).toThrow("no power");
  });
});

describe("Second wind", () => {
  const drawn = () => play(table("secondWind", LOW, [7]), ...all("check"), ["a", "hit"], ["b", "stay"], ["c", "stay"]);

  it("gives back the card that went over the limit, and stays there", () => {
    const over = drawn();
    expect(handOf(over)).toEqual([2, 3, 1, 7]);
    expect(offerTo(over, "a")).toEqual({ power: "secondWind", card: 7, sum: 6 });
    const back = applyAction(over, "a", use);
    expect(handOf(back)).toEqual([2, 3, 1]);
    expect(back.players[0].stayed).toBe(true);
    expect(back.phase).toBe("bet2");
    expect(back.deck).toHaveLength(over.deck.length + 1);
    expect(back.deck.at(-1)!.value).toBe(7);
    expect(usedAt(back, "b")).toBe(back.turn);
  });

  it("is not there for a hand that was already over, nor for one that still fits", () => {
    expect(offerTo(play(table("secondWind", LOW, [3]), ...all("check"), ["a", "hit"], ["b", "stay"], ["c", "stay"]), "a")).toBeNull();
    expect(offerTo(play(table("secondWind", [[5, 4, 2], ...LOW.slice(1)], [3]), ...all("check"), ["a", "hit"], ["b", "stay"], ["c", "stay"]), "a")).toBeNull();
  });
});

describe("False deal", () => {
  it("changes one card of a pair for one of the deck, and the table sees nothing at all", () => {
    const before = table("falseDeal", [[2, 4, 4], ...LOW.slice(1)], [6, 1]);
    expect(offerTo(before, "a")).toEqual({ power: "falseDeal", card: 4, isSecret: true });
    const after = applyAction(before, "a", use);
    expect(handOf(after)).toEqual([2, 1, 4]);
    for (const viewer of ["b", "c", null]) expect(publicView(after, viewer)).toEqual(publicView(before, viewer));
    expect(usedAt(after, "a")).toBeGreaterThan(before.turn);
    expect(after.toAct).toBe("a");
  });

  it("leaves the next card where it is: a Lookout who saw it must not find it gone", () => {
    const before = table("falseDeal", [[2, 4, 4], ...LOW.slice(1)], [6, 1]);
    expect(applyAction(before, "a", use).deck[0]).toEqual(before.deck[0]);
    expect(offerTo({ ...before, deck: before.deck.slice(0, 1) }, "a")).toBeNull();
  });

  it("is told when the hands are shown", () => {
    const used = applyAction(table("falseDeal", [[2, 4, 4], ...LOW.slice(1)], [1]), "a", use);
    const shown = play(used, ...all("check"), ...all("stay"), ...all("check"));
    expect(shown.phase).toBe("showdown");
    for (const viewer of ["a", "b"]) expect(usedAt(shown, viewer)).toBe(shown.turn);
  });

  it("is never told when the hand stays hidden: the table would learn what it held", () => {
    const used = applyAction(table("falseDeal", [[2, 4, 4], ...LOW.slice(1)], [1]), "a", use);
    const folded = play(used, ["a", "fold"], ["b", "check"], ["c", "check"], ["b", "stay"], ["c", "stay"], ["b", "check"], ["c", "check"]);
    expect(folded.phase).toBe("showdown");
    expect(usedAt(folded, "b")).toBeNull();
    let later = play(folded, ["a", "continue"]);
    while (later.phase !== "showdown") {
      const id = later.players.find((p) => later.phase === "reveal" && p.revealIndex === null)?.id ?? later.toAct!;
      later = applyAction(later, id, autoAction(later, id));
    }
    expect(usedAt(later, "b")).toBeNull();
    expect(usedAt(later, "a")).toBe(used.players[0].powerUsedAt);
  });

  it("is told at once when both cards of the pair are already on the table", () => {
    const pair = play(table("falseDeal", LOW, [2, 1]), ...all("check"), ["a", "hit"], ["b", "stay"], ["c", "stay"]);
    const after = applyAction(pair, "a", use);
    expect(after.turn).toBe(pair.turn + 1);
    expect(usedAt(after, "b")).toBe(after.turn);
  });
});

describe("Veteran", () => {
  const open = (hands: number[][], hits: number[] = [], power: Power = "veteran") => {
    const draws: [string, Action["type"]][] = hits.length ? [["a", "stay"], ["b", "hit"], ["c", "stay"], ["b", "stay"]] : all("stay");
    return play(table(power, hands, hits), ...all("check"), ...draws, ...all("check"));
  };

  it("is offered before the payment, and wins alone what would be shared", () => {
    const tie = open([[3, 4, 1], [2, 5, 1], [1, 1, 1]]);
    expect(tie).toMatchObject({ phase: "tiebreak", toAct: "a", pot: 3 });
    expect(offerTo(tie, "a")).toEqual({ power: "veteran", gain: "alone" });
    expect(publicView(tie, "b").players[0].hole.map((card) => card?.value)).toEqual([3, 4, 1]);
    const won = applyAction(tie, "a", use);
    expect(won).toMatchObject({ phase: "showdown", winners: ["a"], lastPayouts: { a: 3 }, bonusId: "a", pot: 0 });
    expect(total(won)).toBe(total(tie));
    const shared = applyAction(tie, "a", { type: "keep" });
    expect(shared.winners).toEqual(["a", "b"]);
    expect(shared.players[0].powerUsedAt).toBeNull();
    expect(total(shared)).toBe(total(tie));
  });

  it("shares a pot that one card was about to lose", () => {
    const short = open([[3, 4, 1], [2, 4, 1], [1, 1, 1]], [1]);
    expect(offerTo(short, "a")).toEqual({ power: "veteran", gain: "shared" });
    expect(applyAction(short, "a", use).winners).toEqual(["a", "b"]);
  });

  it("does not stop the game when it would change nothing", () => {
    for (const hands of [[[3, 4, 2], [2, 5, 1], [1, 1, 1]], [[1, 1, 1], [2, 5, 1], [3, 4, 1]], [[7, 7, 7], [7, 7, 6], [7, 7, 5]]]) expect(open(hands).phase).toBe("showdown");
  });

  it("only counts on the main pot", () => {
    const start = table("veteran", [[3, 4, 1], [2, 5, 1], [4, 3, 1]]);
    const short = { ...start, players: start.players.map((p) => (p.id === "c" ? { ...p, chips: 2 } : p)) };
    const bet = applyAction(short, "a", { type: "raise", by: 6 });
    const tie = play(bet, ["b", "call"], ["c", "call"], ...all("stay"), ["a", "check"], ["b", "check"]);
    expect(tie.phase).toBe("tiebreak");
    const won = applyAction(tie, "a", use);
    expect(won.pots.map(({ winners }) => winners)).toEqual([["a"], ["a", "b"]]);
    expect(total(won)).toBe(total(short));
  });
});

describe("Last word", () => {
  const closed = (chips = 29) => play(table("lastWord", LOW, [], chips), ...all("check"), ...all("stay"), ...all("check"));

  it("reopens the last bets with a raise, which the others have to answer", () => {
    const call = closed();
    expect(call).toMatchObject({ phase: "bet2", toAct: "a" });
    expect(offerTo(call, "a")).toEqual({ power: "lastWord", max: 29 });
    expect(legalActions(call, "a")).toEqual(["power", "keep"]);
    expect(() => applyAction(call, "a", { type: "check" })).toThrow();
    expect(() => applyAction(call, "a", use)).toThrow();
    expect(() => applyAction(call, "a", { type: "power", by: 30 })).toThrow();
    const raised = applyAction(call, "a", { type: "power", by: 4 });
    expect(raised).toMatchObject({ phase: "bet2", toAct: "b", currentBet: 5, pot: 7 });
    const end = play(raised, ["b", "call"], ["c", "fold"]);
    expect(end.phase).toBe("showdown");
    expect(total(end)).toBe(total(call));
  });

  it("closes them for good when it is kept, and comes back the next round", () => {
    const kept = applyAction(closed(), "a", { type: "keep" });
    expect(kept.phase).toBe("showdown");
    expect(kept.players[0].powerUsedAt).toBeNull();
  });

  it("is not offered when nobody could answer", () => {
    const start = table("lastWord", LOW);
    const poor = { ...start, players: start.players.map((p) => (p.id === "a" ? p : { ...p, chips: 5 })) };
    const allIn = play(applyAction(poor, "a", { type: "raise", by: 5 }), ["b", "call"], ["c", "call"], ...all("stay"));
    expect(allIn.phase).toBe("showdown");
  });

  it("can be an all-in, told once as such", () => {
    const raised = applyAction(closed(), "a", { type: "power", by: 29 });
    expect(raised.players[0]).toMatchObject({ allIn: true, allInAt: raised.turn, powerUsedAt: raised.turn });
  });
});

describe("Lookout", () => {
  it("shows the next card to its owner alone, until they decide", () => {
    const used = applyAction(play(table("lookout", LOW, [3]), ...all("check")), "a", use);
    expect(publicView(used, "a").peek?.value).toBe(3);
    for (const viewer of ["b", "c", null]) {
      expect(publicView(used, viewer).peek).toBeNull();
      expect(JSON.stringify(publicView(used, viewer))).not.toContain("top0");
    }
    expect(used.toAct).toBe("a");
    expect(usedAt(used, "b")).toBe(used.turn);
    expect(publicView(used, "b").players[0].special!.isLasting).toBe(true);
    const drawn = play(used, ["a", "hit"]);
    expect(handOf(drawn)).toEqual([2, 3, 1, 3]);
    expect(publicView(drawn, "a").peek).toBeNull();
    expect(publicView(drawn, "b").players[0].special!.isLasting).toBe(false);
  });
});

describe("Countercurrent", () => {
  it("turns a −1 that everyone sees into +1, in front of everyone", () => {
    const before = table("countercurrent", [[-1, 3, 2], ...LOW.slice(1)]);
    expect(offerTo(before, "a")).toEqual({ power: "countercurrent", sum: 6, isSecret: false });
    const after = applyAction(before, "a", use);
    expect(publicView(after, "b").players[0]).toMatchObject({ sum: 1, special: { usedAt: after.turn, isLasting: true } });
    expect(after.toAct).toBe("a");
  });

  it("says nothing of a −1 that is still hidden", () => {
    const before = table("countercurrent", [[3, -1, 2], ...LOW.slice(1)]);
    const after = applyAction(before, "a", use);
    expect(handOf(after)).toEqual([3, 1, 2]);
    expect(publicView(after, "a").players[0].special!.isLasting).toBe(true);
    for (const viewer of ["b", "c", null]) expect(publicView(after, viewer)).toEqual(publicView(before, viewer));
    const shown = play(after, ...all("check"), ...all("stay"), ...all("check"));
    expect(publicView(shown, "b").players[0]).toMatchObject({ sum: 6, special: { usedAt: shown.turn } });
  });
});

describe("whole games with powers", () => {
  it.each([2, 3, 4, 5, 6])("%i captains: every chip is accounted for, and nobody uses a power twice", (count) => {
    const seats = Array.from({ length: count }, (_, i) => ({ id: `p${i}`, name: `p${i}`, power: POWERS[i] }));
    for (let game = 0; game < 4; game++) {
      let state = createGame(seats, `whole-${count}-${game}`);
      let moves = 0;
      for (; state.phase !== "over" && moves < 6_000; moves++) {
        const id = state.phase === "showdown" ? state.firstId : state.players.find((p) => state.phase === "reveal" && !p.eliminated && p.revealIndex === null)?.id ?? state.toAct!;
        const legal = legalActions(state, id);
        const offer = offerTo(state, id);
        if (legal.includes("power") !== (offer !== null)) throw new Error("what is legal and what is offered differ");
        const before = state.players.find((p) => p.id === id)!.powerUsedAt;
        if (offer) state = applyAction(state, id, { type: "power", by: offer.power === "lastWord" ? 1 + (moves % offer.max) : undefined });
        else if (legal.includes("raise") && moves % 5 === 0) state = applyAction(state, id, { type: "raise", by: 1 });
        else if (legal.includes("call") && moves % 4) state = applyAction(state, id, { type: "call" });
        else if (legal.includes("hit") && moves % 3 === 0) state = applyAction(state, id, { type: "hit" });
        else state = applyAction(state, id, autoAction(state, id));
        if (total(state) !== count * 30) throw new Error(`chips: ${total(state)}`);
        if (before !== null && state.players.find((p) => p.id === id)!.powerUsedAt !== before) throw new Error("used twice");
        const ids = [...state.deck, ...state.players.flatMap((p) => [...p.hole, ...p.hits])].map((card) => card.id);
        if (new Set(ids).size !== ids.length) throw new Error("the same card twice");
      }
      expect(state.phase).toBe("over");
    }
  });
});
