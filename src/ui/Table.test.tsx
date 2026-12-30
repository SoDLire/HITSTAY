import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { applyAction, createGame, publicView } from "@/hitstay/game";
import type { Card, GameState, PublicState } from "@/hitstay/types";
import { Table } from "./Table";

const seats = (count: number) => Array.from({ length: count }, (_, i) => ({ id: `p${i}`, name: `Captain-${i}` }));
const cards = (id: string, values: number[]): Card[] => values.map((value, i) => ({ id: `${id}-${i}`, value }));

/** Everyone has revealed their first card. */
function opened(count: number): GameState {
  return seats(count).reduce((state, { id }) => applyAction(state, id, { type: "reveal", index: 0 }), createGame(seats(count), "table"));
}

const render = (view: PublicState) => renderToStaticMarkup(<Table lang="fr" view={view} calm onAct={() => undefined} onHistory={() => undefined} />);
const seatsOf = (html: string) => html.split("<article").slice(1).map((part) => part.split("</article>")[0]);
const facesOf = (seat: string) => [...seat.matchAll(/class="hit-card[^"]*" role="img" aria-label="([^"]+)"/g)].map((match) => match[1]);

describe("seats around the table", () => {
  it.each([2, 3, 4, 5, 6])("seats all %i captains and marks only the viewer", (count) => {
    const drawn = seatsOf(render(publicView(opened(count), "p1")));
    expect(drawn.map((seat) => seat.includes('class="you"'))).toEqual(seats(count).map(({ id }) => id === "p1"));
  });

  it("keeps the viewer's private cards out of their seat until showdown", () => {
    const state = opened(3);
    const hidden = { ...state, players: state.players.map((p) => ({ ...p, hole: cards(p.id, [2, 5, 7]), hits: cards(`${p.id}-hit`, [3]) })) };
    const view = publicView(hidden, "p0");
    expect(view.players[0].hole.map((card) => card?.value)).toEqual([2, 5, 7]);
    expect(seatsOf(render(view)).map(facesOf)).toEqual([["2", "?", "?", "3"], ["2", "?", "?", "3"], ["2", "?", "?", "3"]]);
  });

  it("does not show the viewer's card while the others are still choosing", () => {
    const state = applyAction(createGame(seats(3), "early"), "p0", { type: "reveal", index: 1 });
    expect(facesOf(seatsOf(render(publicView(state, "p0")))[0])).toEqual(["?", "?", "?"]);
  });
});

describe("totals at showdown", () => {
  const atShowdown = (change: Partial<GameState>, folded: string[] = []): GameState => {
    const state = opened(3);
    return { ...state, phase: "showdown", toAct: null, limit: 8, ...change, players: state.players.map((p, i) => ({ ...p, folded: folded.includes(p.id), hole: cards(p.id, [[4, 3, 1], [6, 5, 2], [1, 1, 1]][i]) })) };
  };
  const totalsOf = (view: PublicState) => seatsOf(render(view)).map((seat) => seat.match(/class="(total[^"]*)"[^>]*>(\d+)/)?.slice(1) ?? null);

  it("gives the total of each hand shown and flags those over the limit", () => {
    expect(totalsOf(publicView(atShowdown({}), "p0"))).toEqual([["total", "8"], ["total over", "13"], ["total", "3"]]);
  });

  it("gives no total for a folded hand, even the viewer's own", () => {
    expect(totalsOf(publicView(atShowdown({}, ["p0"]), "p0"))[0]).toBeNull();
  });

  it("gives no total when the winner was not called", () => {
    expect(totalsOf(publicView(atShowdown({ uncontested: true }, ["p1", "p2"]), "p0"))).toEqual([null, null, null]);
  });

  it("shows how many cards settled a tie, and which one made the difference", () => {
    const base = atShowdown({ limit: 7, winners: ["p1"], lastPayouts: { p1: 3 }, pot: 0 });
    const players = base.players.map((p, i) => ({ ...p, hole: cards(p.id, [[3, 2, 2], [2, 2, 2], [1, 1, 1]][i]), hits: i === 1 ? cards("extra", [1]) : [] }));
    const html = seatsOf(render(publicView({ ...base, players }, "p0")));
    expect(html[1]).toContain("4 cartes");
    expect(html[0]).toContain("3 cartes");
    expect(html[2]).not.toContain("cartes");
    expect(html.map((seat) => seat.split("hit-card").filter((part) => part.startsWith(" extra")).length)).toEqual([0, 1, 0]);
  });

  it("gives no total before showdown", () => {
    expect(totalsOf(publicView(opened(3), "p0"))).toEqual([null, null, null]);
  });
});
