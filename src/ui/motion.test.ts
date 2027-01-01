import { describe, expect, it } from "vitest";
import { applyAction, createGame, publicView } from "@/hitstay/game";
import type { GameState, PublicState } from "@/hitstay/types";
import { ALL_IN, CHIPS_LAND_MS, flightsOf, freshAllIn, gestureOf, holdOf, isFresh, landingOf, moveAfter, payTimeOf, proofTimeOf, raiserOf } from "./motion";

const seats = ["p0", "p1", "p2"].map((id) => ({ id, name: id }));
const betting = (): GameState => seats.reduce((state, { id }) => applyAction(state, id, { type: "reveal", index: 0 }), createGame(seats, "motion"));
const seen = (state: GameState) => publicView(state, "p0");

describe("who just raised", () => {
  it("names the captain whose bet the others must now match", () => {
    const before = betting();
    const after = applyAction(before, before.toAct!, { type: "raise", by: 4 });
    expect(raiserOf(seen(before), seen(after))?.id).toBe(before.toAct);
    const called = applyAction(after, after.toAct!, { type: "call" });
    expect(raiserOf(seen(after), seen(called))).toBeNull();
  });
  it("names the raiser, not the caller, when both reach an online screen at once", () => {
    let before = betting();
    for (let turn = 0; turn < seats.length; turn++) {
      const raised = applyAction(before, before.toAct!, { type: "raise", by: 4 });
      const called = applyAction(raised, raised.toAct!, { type: "call" });
      expect(raiserOf(seen(before), seen(called))?.id).toBe(before.toAct);
      before = applyAction(before, before.toAct!, { type: "check" });
    }
  });
  it("stays silent on the first view, on the same view again, and on a new round", () => {
    const before = betting();
    const after = seen(applyAction(before, before.toAct!, { type: "raise", by: 4 }));
    expect(raiserOf(null, after)).toBeNull();
    expect(raiserOf(after, after)).toBeNull();
    expect(raiserOf(seen(before), { ...after, round: after.round + 1 })).toBeNull();
  });
});

describe("what the last move leaves on the table", () => {
  const START = { raise: null, hasPaid: false, gesture: null };
  it("keeps the amount of the raise in front of the raiser until someone raises again", () => {
    const before = betting();
    const raised = applyAction(before, before.toAct!, { type: "raise", by: 4 });
    const first = moveAfter(START, seen(before), seen(raised));
    expect(first).toEqual({ raise: { id: before.toAct, by: 4 }, hasPaid: true, gesture: { id: before.toAct, act: "RAISE", amount: 4 } });
    const called = applyAction(raised, raised.toAct!, { type: "call" });
    const second = moveAfter(first, seen(raised), seen(called));
    expect(second).toEqual({ ...first, gesture: { id: raised.toAct, act: "CALL", amount: 4 } });
    const again = applyAction(called, called.toAct!, { type: "raise", by: 2 });
    expect(moveAfter(second, seen(called), seen(again)).raise).toEqual({ id: called.toAct, by: 2 });
  });
  it("does not wait for chips when nobody paid, and forgets the raise in the next phase", () => {
    const before = betting();
    const checked = applyAction(before, before.toAct!, { type: "check" });
    expect(moveAfter(START, seen(before), seen(checked)).hasPaid).toBe(false);
    const raised = seen(applyAction(before, before.toAct!, { type: "raise", by: 4 }));
    const move = moveAfter(START, seen(before), raised);
    expect(moveAfter(move, raised, raised)).toBe(move);
    expect(moveAfter(move, raised, { ...raised, turn: raised.turn + 1, phase: "hitstay" }).raise).toBeNull();
    // Online, a raise and its last answer can reach the screen together: the bets are closed, there is nothing left to match.
    expect(moveAfter(START, seen(before), { ...raised, turn: raised.turn + 1, phase: "hitstay" }).raise).toBeNull();
  });
  it("sees a captain pay even when the pot gives an unmatched bet back at the same time", () => {
    const before = seen(betting());
    const [a, b, ...others] = before.players;
    const now = { ...before, turn: before.turn + 1, players: [{ ...a, chips: a.chips - 3 }, { ...b, chips: b.chips + 3 }, ...others] };
    expect(moveAfter(START, before, now).hasPaid).toBe(true);
  });
});

describe("the captain who comes forward", () => {
  const play = (state: GameState, action: Parameters<typeof applyAction>[2]) => {
    const after = applyAction(state, state.toAct!, action);
    return { after, gesture: gestureOf(seen(state), seen(after)) };
  };
  it("is the one who just acted, with what they did", () => {
    const start = betting();
    const checked = play(start, { type: "check" });
    expect(checked.gesture).toEqual({ id: start.toAct, act: "CHECK", amount: null });
    const raised = play(checked.after, { type: "raise", by: 3 });
    expect(raised.gesture).toEqual({ id: checked.after.toAct, act: "RAISE", amount: 3 });
    expect(play(raised.after, { type: "fold" }).gesture).toEqual({ id: raised.after.toAct, act: "FOLD", amount: null });
  });
  it("is still known when the last answer closes the bets", () => {
    let state = betting();
    for (let i = 1; i < seats.length; i++) state = applyAction(state, state.toAct!, { type: "check" });
    const last = play(state, { type: "check" });
    expect(last.after.phase).toBe("hitstay");
    expect(last.gesture).toEqual({ id: state.toAct, act: "CHECK", amount: null });
    expect(play(last.after, { type: "stay" }).gesture).toEqual({ id: last.after.toAct, act: "STAY", amount: null });
    expect(play(last.after, { type: "hit" }).gesture).toEqual({ id: last.after.toAct, act: "HIT", amount: null });
  });
  it("shows a card being revealed, and says all-in when nothing is left", () => {
    const dealt = createGame(seats, "motion");
    expect(gestureOf(seen(dealt), seen(applyAction(dealt, "p1", { type: "reveal", index: 0 })))).toEqual({ id: "p1", act: "REVEAL", amount: null });
    const before = betting();
    const max = publicView(before, before.toAct).raise!.max;
    expect(play(before, { type: "raise", by: max }).gesture).toEqual({ id: before.toAct, act: "ALL-IN", amount: max });
  });
  it("counts what a short all-in pays, not what it adds", () => {
    const before = betting();
    const raised = play(before, { type: "raise", by: publicView(before, before.toAct).raise!.max }).after;
    const answer = play(raised, { type: "call" });
    const [was, now] = [raised, answer.after].map((state) => state.players.find((p) => p.id === raised.toAct)!);
    expect(answer.gesture).toEqual({ id: was.id, act: "ALL-IN", amount: was.chips - now.chips });
  });
  it("only deals in front of a captain who sits down before the first card is shown", () => {
    const dealt = createGame(seats, "motion");
    expect(isFresh(seen(dealt))).toBe(true);
    expect(isFresh(seen(applyAction(dealt, "p1", { type: "reveal", index: 0 })))).toBe(false);
  });
  it("is nobody once hands are shown, and on a new round", () => {
    const before = seen(betting());
    expect(gestureOf(before, { ...before, turn: before.turn + 1, phase: "showdown" })).toBeNull();
    expect(gestureOf(before, { ...before, turn: before.turn + 1, round: before.round + 1 })).toBeNull();
  });
});

describe("an all-in", () => {
  const all = (state: GameState) => publicView(state, state.toAct).raise!.max;
  const told = (view: PublicState, since: number) => view.players.filter((p) => freshAllIn(p, since) !== null).map(({ id }) => id);

  it("is told for everyone who went all-in, even when several reach an online screen at once", () => {
    const before = betting();
    const first = applyAction(before, before.toAct!, { type: "raise", by: all(before) });
    const second = applyAction(first, first.toAct!, { type: "call" });
    expect(told(seen(second), before.turn).sort()).toEqual([before.toAct, first.toAct].sort());
    expect(flightsOf(seen(before), seen(second)).map(({ isAllIn }) => isAllIn)).toEqual([true, true]);
  });
  it("is never told again to whoever comes back, nor by what the others do next", () => {
    const before = betting();
    const first = applyAction(before, before.toAct!, { type: "raise", by: all(before) });
    expect(told(seen(first), first.turn)).toEqual([]);
    const second = applyAction(first, first.toAct!, { type: "fold" });
    expect(flightsOf(seen(first), seen(second))).toEqual([]);
    expect(landingOf(seen(first))).toBe(ALL_IN.land);
    expect(landingOf(seen(second))).toBe(CHIPS_LAND_MS);
  });
  it("is told before hands turn over when it closes the bets", () => {
    const before = betting();
    const raised = applyAction(before, before.toAct!, { type: "raise", by: 1 });
    const view = seen(raised);
    const closing: PublicState = { ...view, phase: "showdown", uncontested: false, players: view.players.map((p, i) => (i === 0 ? { ...p, allIn: true, allInAt: view.turn } : p)) };
    expect(holdOf(closing)).toBe(ALL_IN.length);
    expect(proofTimeOf(closing) - proofTimeOf({ ...closing, turn: closing.turn + 1 })).toBe(ALL_IN.length);
    expect(holdOf({ ...closing, uncontested: true })).toBe(0);
  });
});

describe("the proof before the payment", () => {
  const settled = (change: Partial<PublicState>, folded: string[] = []): PublicState => {
    const view = seen(betting());
    return { ...view, phase: "showdown", uncontested: false, ...change, players: view.players.map((p) => ({ ...p, folded: folded.includes(p.id) })) };
  };
  it("waits for the last hand shown, then leaves time to read it", () => {
    expect(proofTimeOf(settled({}))).toBe(1_000);
    expect(proofTimeOf(settled({}, ["p2"]))).toBe(850);
    expect(payTimeOf(settled({})) - proofTimeOf(settled({}))).toBeGreaterThanOrEqual(600);
  });
  it("compares nothing when everyone else folded", () => {
    const view = settled({ uncontested: true }, ["p1", "p2"]);
    expect(proofTimeOf(view)).toBe(0);
    expect(payTimeOf(view)).toBeLessThan(400);
  });
});
