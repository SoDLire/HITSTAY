import { beforeAll, describe, expect, it } from "vitest";
import { DEFAULT_AVATAR } from "@/avatar/config";
import { sql } from "@/lib/db";
import { ABSENT_MS, TURN_MS, actRoom, createRoom, joinRoom, viewRoom } from "./rooms";

async function harbor(count: number, start = true) {
  const host = await createRoom("P0", DEFAULT_AVATAR);
  const code = host.room.code;
  const tokens = [host.token];
  for (let i = 1; i < count; i++) tokens.push((await joinRoom(code, `P${i}`, DEFAULT_AVATAR)).token);
  if (start) await actRoom(code, host.token, { type: "start" });
  return { code, tokens };
}

const reveal = { type: "act", round: 1, action: { type: "reveal", index: 0 } };

// The local database takes a few seconds to start: that is not what the first test measures.
beforeAll(async () => { await createRoom("Warm-up", DEFAULT_AVATAR); }, 60_000);

describe("rooms under concurrency", () => {
  it("keeps both cards when two captains reveal at once", async () => {
    const { code, tokens } = await harbor(2);
    await Promise.all(tokens.map((token) => actRoom(code, token, reveal)));
    expect((await viewRoom(code, tokens[0])).game!.phase).not.toBe("reveal");
  });

  it("gives distinct seats to captains joining together and stops at six", async () => {
    const { code } = await harbor(1, false);
    const joins = await Promise.allSettled(Array.from({ length: 7 }, (_, i) => joinRoom(code, `J${i}`, DEFAULT_AVATAR)));
    const seated = joins.flatMap((j) => (j.status === "fulfilled" ? [j.value.playerId] : []));
    expect(new Set(seated).size).toBe(5);
    expect(seated).toHaveLength(5);
    expect((await viewRoom(code, null)).seats).toHaveLength(6);
  });

  it("applies a repeated action only once", async () => {
    const { code, tokens } = await harbor(2);
    for (const token of tokens) await actRoom(code, token, reveal);
    const before = (await viewRoom(code, tokens[0])).game!;
    const actor = tokens[Number(before.toAct!.slice(1))];
    const raise = { type: "act", turn: before.turn, action: { type: "raise", by: 10 } };
    await Promise.allSettled([actRoom(code, actor, raise), actRoom(code, actor, raise)]);
    expect((await viewRoom(code, tokens[0])).game!.pot).toBe(before.pot + 10);
  });
});

describe("rooms against cheating", () => {
  it("does not let anyone force another captain's turn", async () => {
    const { code, tokens } = await harbor(2);
    for (const token of tokens) await actRoom(code, token, reveal);
    const before = (await viewRoom(code, tokens[0])).game!;
    const other = tokens[before.toAct === "p0" ? 1 : 0];
    await actRoom(code, other, { type: "timeout" }).catch(() => undefined);
    expect((await viewRoom(code, tokens[0])).game!.toAct).toBe(before.toAct);
  });

  it("rejects malformed actions and unknown tokens", async () => {
    const { code, tokens } = await harbor(2);
    for (const token of tokens) await actRoom(code, token, reveal);
    const actor = tokens[Number((await viewRoom(code, tokens[0])).game!.toAct!.slice(1))];
    await expect(actRoom(code, actor, { type: "act", action: { type: "raise" } })).rejects.toThrow();
    await expect(actRoom(code, "nope", reveal)).rejects.toThrow("auth");
    expect(JSON.stringify(await viewRoom(code, tokens[0]))).not.toContain(tokens[1]);
  });

  it("stores only a valid avatar and shows it to the others", async () => {
    const look = { ...DEFAULT_AVATAR, base: "female", marks: "cheek", evil: "x".repeat(50) };
    const host = await createRoom("  Zarifa  ", look);
    const guest = await joinRoom(host.room.code, "Ren", { base: "dragon" });
    const seats = (await viewRoom(host.room.code, guest.token)).seats;
    expect(seats[0]).toEqual({ id: "p0", name: "Zarifa", avatar: { ...DEFAULT_AVATAR, base: "female", marks: "cheek" } });
    expect(seats[1].avatar).toEqual(DEFAULT_AVATAR);
  });
});

describe("leaving and names", () => {
  it("frees the seat in the lobby and hands the room over", async () => {
    const { code, tokens } = await harbor(3, false);
    await actRoom(code, tokens[0], { type: "leave" });
    const view = await viewRoom(code, tokens[1]);
    expect(view.seats.map((s) => [s.id, s.name])).toEqual([["p0", "P1"], ["p1", "P2"]]);
    expect(view.you).toBe(view.hostId);
  });

  it("keeps an emoji whole at the length limit", async () => {
    const host = await createRoom(`${"a".repeat(17)}🏴‍☠️`, DEFAULT_AVATAR);
    expect(host.room.seats[0].name).toBe(`${"a".repeat(17)}🏴`);
  });

  it("gives each captain their own view after a rematch without the one who left", async () => {
    const { code, tokens } = await harbor(3);
    await sql("update rooms set state = jsonb_set(state, '{game,phase}', '\"over\"') where code = $1", [code]);
    await actRoom(code, tokens[0], { type: "leave" });
    await actRoom(code, tokens[1], { type: "start" });
    const [one, two] = await Promise.all([viewRoom(code, tokens[1]), viewRoom(code, tokens[2])]);
    expect([one.you, two.you, one.hostId]).toEqual(["p0", "p1", "p0"]);
    expect(two.game!.players.map((p) => p.hole.filter(Boolean).length)).toEqual([0, 3]);
    await expect(viewRoom(code, tokens[0])).rejects.toThrow("auth");
  });

  it("refuses a reveal meant for another round", async () => {
    const { code, tokens } = await harbor(2);
    await expect(actRoom(code, tokens[0], { ...reveal, round: 2 })).rejects.toThrow("stale");
  });
});

describe("absent captains", () => {
  it("plays for a captain only once the turn has expired", async () => {
    const { code, tokens } = await harbor(2);
    const start = Date.now();
    await actRoom(code, tokens[0], reveal);
    expect((await viewRoom(code, tokens[0], start + ABSENT_MS / 2)).game!.phase).toBe("reveal");
    expect((await viewRoom(code, tokens[0], start + TURN_MS + ABSENT_MS)).game!.phase).not.toBe("reveal");
  });
});
