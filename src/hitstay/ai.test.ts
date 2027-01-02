import { describe, expect, it } from "vitest";
import { chooseAiAction, LEVELS, playBot, type AiView, type Level } from "./ai";
import { GAUGE, POWERS } from "./gauge";
import { applyAction, createGame, legalActions } from "./game";
import { buildAiView } from "./ai";
import { mulberry32 } from "./rng";
import type { Action } from "./types";

/** Two captains in the last betting round: mine against one who shows a single card. */
function facing(over: Omit<Partial<AiView>, "me"> & { hole: number[]; hits?: number[]; theirs?: number[] }): AiView {
  const { hole, hits = [], theirs = [5], ...rest } = over;
  const visibleCounts: Record<number, number> = { [-1]: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0 };
  for (const value of [...hole, ...hits, ...theirs]) visibleCounts[value] += 1;
  return {
    selfId: "me", phase: "bet2", limit: 8, pot: 20, deckCount: 20, currentBet: 11, cap: 30, toAct: "me", offer: null, isWaiting: false, peek: null,
    me: { chips: 29, committed: 1, hole, hits, stayed: true },
    opponents: [{ id: "you", chips: 19, committed: 11, folded: false, stayed: true, publicValues: theirs, hits: [] }],
    visibleCounts, ...rest,
  };
}

const share = (view: AiView, level: Level, wanted: Action["type"]) => {
  const rand = mulberry32(7);
  return Array.from({ length: 60 }, () => chooseAiAction(view, rand, level)).filter((action) => action.type === wanted).length / 60;
};

describe("difficulty levels", () => {
  it.each(["sailor", "captain"] as const)("%s does not pay for a hand over the limit", (level) => {
    expect(share(facing({ hole: [5, 4, 3], theirs: [2] }), level, "fold")).toBeGreaterThan(0.7);
  });

  it.each(["sailor", "captain"] as const)("%s never folds a hand that cannot be beaten on total", (level) => {
    expect(share(facing({ hole: [2, 1, 1], hits: [2, 1, 1] }), level, "fold")).toBe(0);
  });

  it.each(["sailor", "captain"] as const)("%s stays on the limit and draws when far below it", (level) => {
    const turn = { phase: "hitstay", currentBet: 1 } as const;
    expect(share(facing({ hole: [5, 2, 1], ...turn }), level, "stay")).toBeGreaterThan(0.9);
    expect(share(facing({ hole: [1, 1, -1], ...turn }), level, "hit")).toBeGreaterThan(0.9);
  });

  it("does not see a card someone chose before the whole table does", () => {
    const seats = ["a", "b"].map((id) => ({ id, name: id }));
    const chosen = applyAction(createGame(seats), "a", { type: "reveal", index: 0 });
    expect(chosen.phase).toBe("reveal");
    expect(buildAiView(chosen, "b").opponents[0].publicValues).toEqual([]);
    const open = applyAction(chosen, "b", { type: "reveal", index: 0 });
    expect(buildAiView(open, "b").opponents[0].publicValues).toHaveLength(1);
  });

  it("only lets the captain bluff", () => {
    const weak = facing({ hole: [4, 5, 2], currentBet: 1, pot: 4, theirs: [1] });
    const view = { ...weak, opponents: [{ ...weak.opponents[0], committed: 1 }] };
    expect(share(view, "sailor", "raise")).toBe(0);
    expect(share(view, "captain", "raise")).toBeGreaterThan(0);
  });

  it.each(LEVELS)("%s only plays legal actions, from two to six captains", (level) => {
    const rand = mulberry32(11);
    for (const count of [2, 4, 6]) {
      let game = createGame(Array.from({ length: count }, (_, i) => ({ id: `p${i}`, name: `p${i}` })), `${level}-${count}`);
      for (let step = 0; step < 150 && game.phase !== "over"; step++) {
        const id = game.phase === "showdown" ? game.players[0].id : game.toAct ?? game.players.find((p) => !p.eliminated && p.revealIndex === null)!.id;
        const action: Action = game.phase === "showdown" ? { type: "continue" } : chooseAiAction(buildAiView(game, id), rand, level);
        if (action.type !== "continue") expect(legalActions(game, id)).toContain(action.type);
        game = applyAction(game, id, action);
      }
    }
  });

  it.each(LEVELS)("%s uses its power when it helps, keeps it otherwise, and never stays longer for a secret one", (level) => {
    const rand = mulberry32(5);
    const used = new Set<string>();
    for (let seed = 0; seed < 10; seed++) {
      let game = createGame(POWERS.map((power, i) => ({ id: `p${i}`, name: `p${i}`, power })), `powers-${level}-${seed}`);
      game = { ...game, players: game.players.map((p) => ({ ...p, gauge: GAUGE.size })) };
      for (let step = 0; step < 90 && game.phase !== "over"; step++) {
        const id = game.toAct ?? game.players.find((p) => !p.eliminated && p.revealIndex === null)?.id;
        const next: typeof game = game.phase === "showdown" || !id ? applyAction(game, game.firstId, { type: "continue" }) : playBot(game, id, rand, level);
        expect(next.turn).toBe(game.turn + 1);
        game = next;
      }
      game.players.forEach((p) => p.powerUsedAt !== null && used.add(p.power!));
    }
    // A tie that one card decides is rare: that one is tested on its own.
    expect(POWERS.filter((power) => power !== "veteran" && !used.has(power))).toEqual([]);
  }, 20_000);

  it("draws the card it has looked at only if it helps", () => {
    const turn = { phase: "hitstay", currentBet: 1 } as const;
    expect(share(facing({ hole: [2, 2, 2], peek: 2, ...turn }), "sailor", "hit")).toBe(1);
    expect(share(facing({ hole: [2, 2, 2], peek: 3, ...turn }), "sailor", "stay")).toBe(1);
  });
});
