import { parseAction } from "./action";
import { DEFAULT_AVATAR, type AvatarConfig } from "@/avatar/config";
import { anteForRound, rollDie, shuffledDeck } from "./deck";
import { hashSeed, mulberry32, secureRandom } from "./rng";
import { orderFrom, potsOf, resolveShowdown } from "./showdown";
import { RuleError, type Action, type GameState, type Player, type PublicState, type RoundRecord } from "./types";

export const STARTING_CHIPS = 30;

/** Seeded games are reproducible for tests; real games draw every value from the secure generator. */
function randOf(state: GameState): () => number {
  if (state.seed === null) return secureRandom;
  const rand = mulberry32(state.rngState);
  return () => {
    const value = rand();
    state.rngState = (state.rngState + 0x9e3779b9) >>> 0;
    return value;
  };
}

function clone(state: GameState): GameState {
  return structuredClone(state);
}

function active(state: GameState): Player[] {
  return state.players.filter((p) => !p.eliminated);
}

function live(state: GameState): Player[] {
  return state.players.filter((p) => !p.eliminated && !p.folded);
}

function byId(state: GameState, id: string): Player {
  const player = state.players.find((p) => p.id === id);
  if (!player) throw new RuleError("unknown player");
  return player;
}

function seatOrder(state: GameState): string[] {
  return state.players.slice().sort((a, b) => a.seat - b.seat).map((p) => p.id);
}

function seatsMap(state: GameState): Record<string, number> {
  return Object.fromEntries(state.players.map((p) => [p.id, p.seat]));
}

function nextLive(state: GameState, fromId: string, pred: (p: Player) => boolean): string | null {
  const order = seatOrder(state);
  const start = order.indexOf(fromId);
  for (let step = 1; step <= order.length; step++) {
    const id = order[(start + step) % order.length];
    const player = byId(state, id);
    if (!player.eliminated && !player.folded && pred(player)) return id;
  }
  return null;
}

/** How high a captain can bet in total: everything left, but no more than one rival could match. */
export function reachOf(state: GameState, playerId: string): number {
  const player = byId(state, playerId);
  const rivals = live(state).filter((p) => p.id !== playerId).map((p) => p.chips + p.committed);
  return Math.min(player.chips + player.committed, Math.max(0, ...rivals));
}

function pay(state: GameState, player: Player, amount: number) {
  const paid = Math.max(0, Math.min(amount, player.chips));
  player.chips -= paid;
  player.committed += paid;
  state.pot += paid;
  if (player.chips === 0) {
    player.allIn = true;
    player.badge = "ALL-IN";
  }
}

/** Rooms are saved and sent whole: what is kept for display has to stay short. */
const LOG_KEPT = 30;
const HISTORY_KEPT = 10;

function log(state: GameState, line: string) {
  state.log = [...state.log, line].slice(-LOG_KEPT);
}

function remember(state: GameState, record: RoundRecord) {
  state.history = [...state.history, record].slice(-HISTORY_KEPT);
}

export function handCards(player: Player): number[] {
  return [...player.hole, ...player.hits].map((c) => c.value);
}

export function handSum(player: Player): number {
  return handCards(player).reduce((a, b) => a + b, 0);
}

function bettingDone(state: GameState): boolean {
  const contenders = live(state);
  if (contenders.length <= 1) return true;
  const isAlone = contenders.filter((p) => p.chips > 0).length <= 1;
  return contenders.every((p) => p.chips === 0 || ((p.acted || isAlone) && p.committed === state.currentBet));
}

/** A bet needs someone to answer it. Captains without chips stay in, but no longer stop the others. */
function canAnyoneBet(state: GameState): boolean {
  return live(state).filter((p) => p.chips > 0).length >= 2;
}

/** What nobody matched was never at stake: it goes back to the bettor. */
function returnUnmatched(state: GameState) {
  const highest = live(state).reduce((top, p) => (p.committed > top.committed ? p : top));
  const matched = Math.max(0, ...state.players.filter((p) => p.id !== highest.id).map((p) => p.committed));
  const excess = highest.committed - matched;
  if (excess <= 0) return;
  highest.chips += excess;
  highest.committed -= excess;
  highest.allIn = false;
  if (highest.badge === "ALL-IN") highest.badge = "RAISE";
  state.pot -= excess;
  state.currentBet = highest.committed;
}

function beginBetting(state: GameState, phase: "bet1" | "bet2") {
  state.phase = phase;
  state.currentBet = Math.max(0, ...live(state).map((p) => p.committed));
  for (const player of state.players) player.acted = false;
  if (!canAnyoneBet(state)) {
    if (phase === "bet1") beginHitStay(state);
    else beginShowdown(state);
    return;
  }
  const first = byId(state, state.firstId);
  state.toAct = !first.eliminated && !first.folded && first.chips > 0 ? first.id : nextLive(state, state.firstId, (p) => p.chips > 0);
  log(state, phase === "bet1" ? "Betting opens." : "Final betting opens.");
}

function beginHitStay(state: GameState) {
  state.phase = "hitstay";
  for (const player of live(state)) player.stayed = false;
  if (state.deck.length === 0) {
    beginBetting(state, "bet2");
    return;
  }
  const first = byId(state, state.firstId);
  state.toAct = !first.eliminated && !first.folded && !first.stayed ? first.id : nextLive(state, state.firstId, (p) => !p.stayed);
  log(state, "Hit or stay.");
}

function advanceHit(state: GameState, fromId: string) {
  if (live(state).every((p) => p.stayed) || state.deck.length === 0) {
    if (state.deck.length === 0) {
      for (const player of live(state)) player.stayed = true;
    }
    beginBetting(state, "bet2");
    return;
  }
  state.toAct = nextLive(state, fromId, (p) => !p.stayed);
}

function beginShowdown(state: GameState) {
  state.phase = "showdown";
  state.toAct = null;
  const contenders = live(state);
  const order = orderFrom(seatOrder(state), seatsMap(state), byId(state, state.firstId).seat);
  const payouts: Record<string, number> = {};
  state.pots = potsOf(state.players).map((pot) => {
    const hands = contenders.filter((p) => pot.players.includes(p.id)).map((p) => ({ id: p.id, seat: p.seat, cards: handCards(p) }));
    const result = resolveShowdown(state.limit, hands, pot.amount, order);
    for (const [id, amount] of Object.entries(result.payouts)) payouts[id] = (payouts[id] ?? 0) + amount;
    return { ...pot, winners: result.winners };
  });
  state.uncontested = false;
  state.winners = [...new Set(state.pots.flatMap((pot) => pot.winners))];
  state.lastPayouts = payouts;
  for (const [id, amount] of Object.entries(payouts)) {
    byId(state, id).chips += amount;
  }
  const record: RoundRecord = {
    round: state.round,
    limit: state.limit,
    ante: state.ante,
    pot: state.pot,
    winners: state.winners,
    payouts,
    players: state.players
      .filter((p) => !p.eliminated)
      .map((p) => ({
        id: p.id,
        name: p.name,
        folded: p.folded,
        cards: p.folded ? [] : handCards(p),
        sum: p.folded ? 0 : handSum(p),
        count: p.folded ? 0 : handCards(p).length,
      })),
  };
  remember(state, record);
  state.pot = 0;
  log(state, `Showdown. ${state.winners.map((id) => byId(state, id).name).join(", ")} take the pot.`);
}

function awardFoldWin(state: GameState) {
  const winner = live(state)[0];
  if (!winner) return;
  state.uncontested = true;
  winner.chips += state.pot;
  state.winners = [winner.id];
  state.pots = [{ amount: state.pot, players: [winner.id], winners: [winner.id] }];
  state.lastPayouts = { [winner.id]: state.pot };
  remember(state, {
    round: state.round,
    limit: state.limit,
    ante: state.ante,
    pot: state.pot,
    winners: [winner.id],
    payouts: { [winner.id]: state.pot },
    players: state.players
      .filter((p) => !p.eliminated)
      .map((p) => ({
        id: p.id,
        name: p.name,
        folded: p.folded,
        cards: [],
        sum: 0,
        count: 0,
      })),
  });
  state.pot = 0;
  state.phase = "showdown";
  state.toAct = null;
  log(state, `${winner.name} takes the pot. Everyone else folded.`);
}

function finishRound(state: GameState) {
  const out: string[] = [];
  for (const player of state.players) {
    if (!player.eliminated && player.chips <= 0) {
      player.eliminated = true;
      player.chips = 0;
      out.push(player.id);
      log(state, `${player.name} is out.`);
    }
  }
  if (out.length) state.standings.unshift(out);
  const survivors = active(state);
  if (survivors.length <= 1) {
    state.phase = "over";
    if (survivors[0]) state.standings.unshift([survivors[0].id]);
    state.toAct = null;
    return;
  }
  state.phase = "between";
  state.toAct = null;
}

function rotateFirst(state: GameState) {
  const order = seatOrder(state);
  const start = order.indexOf(state.firstId);
  for (let step = 1; step <= order.length; step++) {
    const id = order[(start + step) % order.length];
    if (!byId(state, id).eliminated) {
      state.firstId = id;
      return;
    }
  }
}

export function startRound(state: GameState) {
  const rand = randOf(state);
  state.round += 1;
  state.uncontested = false;
  state.pot = 0;
  state.winners = [];
  state.pots = [];
  state.lastPayouts = {};
  state.log = [];
  state.die = rollDie(rand);
  state.limit = state.die;
  const seated = active(state);
  const minChips = Math.min(...seated.map((p) => p.chips));
  state.ante = Math.min(anteForRound(state.round), minChips);
  state.deck = shuffledDeck(rand);
  for (const player of state.players) {
    player.folded = player.eliminated;
    player.stayed = false;
    player.allIn = false;
    player.committed = 0;
    player.acted = false;
    player.revealIndex = null;
    player.hole = [];
    player.hits = [];
    player.badge = null;
    if (player.eliminated) continue;
    player.chips -= state.ante;
    player.committed = state.ante;
    state.pot += state.ante;
    player.allIn = player.chips === 0;
    player.hole = [state.deck.shift()!, state.deck.shift()!, state.deck.shift()!];
  }
  state.currentBet = state.ante;
  state.phase = "reveal";
  state.toAct = null;
  log(state, `Round ${state.round}. Ante ${state.ante}. Limit ${state.limit}.`);
}

export function createGame(
  seats: { id: string; name: string; avatar?: AvatarConfig; isBot?: boolean }[],
  seed: string | null = null,
): GameState {
  const rand = seed === null ? secureRandom : mulberry32(hashSeed(seed));
  const players: Player[] = seats.map((seat, index) => ({
    id: seat.id,
    name: seat.name,
    avatar: seat.avatar ?? DEFAULT_AVATAR,
    isBot: Boolean(seat.isBot),
    chips: STARTING_CHIPS,
    eliminated: false,
    folded: false,
    stayed: false,
    allIn: false,
    committed: 0,
    acted: false,
    revealIndex: null,
    hole: [],
    hits: [],
    badge: null,
    seat: index,
  }));
  const firstId = players[Math.floor(rand() * players.length)].id;
  const state: GameState = {
    phase: "reveal",
    round: 0,
    ante: 1,
    limit: 8,
    die: null,
    pot: 0,
    deck: [],
    players,
    firstId,
    toAct: null,
    currentBet: 0,
    log: [],
    history: [],
    lastPayouts: {},
    winners: [],
    pots: [],
    standings: [],
    seed,
    rngState: seed === null ? 0 : hashSeed(`${seed}-rng`),
    turn: 0,
    uncontested: false,
  };
  startRound(state);
  return state;
}

function afterBet(state: GameState, actorId: string) {
  if (live(state).length <= 1) {
    awardFoldWin(state);
    return;
  }
  if (bettingDone(state)) {
    returnUnmatched(state);
    if (state.phase === "bet1") beginHitStay(state);
    else beginShowdown(state);
    return;
  }
  state.toAct = nextLive(state, actorId, (p) => p.chips > 0 && (!p.acted || p.committed < state.currentBet));
}

/** Raise amounts on top of the current bet, or null when no raise is possible. */
export function raiseBounds(state: GameState, playerId: string): { min: number; max: number } | null {
  if ((state.phase !== "bet1" && state.phase !== "bet2") || state.toAct !== playerId) return null;
  const max = reachOf(state, playerId) - state.currentBet;
  return max >= 1 ? { min: 1, max } : null;
}

export function applyAction(input: GameState, playerId: string, unsafeAction: Action): GameState {
  const action = parseAction(unsafeAction);
  const state = clone(input);
  state.turn += 1;
  if (action.type === "continue") {
    if (state.phase === "showdown") finishRound(state);
    if (state.phase === "between") {
      rotateFirst(state);
      startRound(state);
    }
    return state;
  }
  const player = byId(state, playerId);
  if (player.eliminated || player.folded) throw new RuleError("not in hand");

  if (state.phase === "reveal") {
    if (action.type !== "reveal") throw new RuleError("reveal first");
    if (player.revealIndex != null) throw new RuleError("already revealed");
    player.revealIndex = action.index;
    player.badge = "REVEAL";
    if (active(state).every((p) => p.revealIndex != null)) {
      for (const seated of active(state)) seated.badge = seated.allIn ? "ALL-IN" : null;
      beginBetting(state, "bet1");
    }
    return state;
  }

  if (state.phase === "bet1" || state.phase === "bet2") {
    if (state.toAct !== playerId) throw new RuleError("not your turn");
    if (action.type === "fold") {
      player.folded = true;
      player.badge = "FOLD";
      player.acted = true;
      log(state, `${player.name} folds.`);
      afterBet(state, playerId);
      return state;
    }
    if (action.type === "check") {
      if (player.committed !== state.currentBet) throw new RuleError("cannot check");
      player.acted = true;
      player.badge = "CHECK";
      log(state, `${player.name} checks.`);
      afterBet(state, playerId);
      return state;
    }
    if (action.type === "call") {
      const need = state.currentBet - player.committed;
      if (need <= 0) throw new RuleError("nothing to call");
      pay(state, player, need);
      player.acted = true;
      if (!player.allIn) player.badge = "CALL";
      log(state, `${player.name} calls.`);
      afterBet(state, playerId);
      return state;
    }
    if (action.type === "raise") {
      const bounds = raiseBounds(state, playerId);
      if (!bounds || action.by > bounds.max) throw new RuleError("nobody can match that");
      pay(state, player, state.currentBet + action.by - player.committed);
      state.currentBet = player.committed;
      player.acted = true;
      player.badge = player.allIn ? "ALL-IN" : "RAISE";
      for (const other of live(state)) {
        if (other.id !== player.id) other.acted = false;
      }
      log(state, `${player.name} raises to ${state.currentBet}.`);
      afterBet(state, playerId);
      return state;
    }
    throw new RuleError("bad bet");
  }

  if (state.phase === "hitstay") {
    if (state.toAct !== playerId) throw new RuleError("not your turn");
    if (player.stayed) throw new RuleError("already stayed");
    if (action.type === "stay") {
      player.stayed = true;
      player.badge = "STAY";
      log(state, `${player.name} stays.`);
      advanceHit(state, playerId);
      return state;
    }
    if (action.type === "hit") {
      if (state.deck.length === 0) throw new RuleError("deck empty");
      const card = state.deck.shift()!;
      player.hits.push(card);
      player.badge = "HIT";
      log(state, `${player.name} hits ${card.value}.`);
      advanceHit(state, playerId);
      return state;
    }
    throw new RuleError("hit or stay");
  }

  throw new RuleError("no action");
}

export function legalActions(state: GameState, playerId: string): Action["type"][] {
  const player = state.players.find((p) => p.id === playerId);
  if (!player || player.eliminated || player.folded) return [];
  if (state.phase === "reveal" && player.revealIndex == null) return ["reveal"];
  if ((state.phase === "bet1" || state.phase === "bet2") && state.toAct === playerId) {
    const actions: Action["type"][] = ["fold"];
    if (player.committed === state.currentBet) actions.push("check");
    else actions.push("call");
    if (raiseBounds(state, playerId)) actions.push("raise");
    return actions;
  }
  if (state.phase === "hitstay" && state.toAct === playerId && !player.stayed) {
    return state.deck.length ? ["hit", "stay"] : ["stay"];
  }
  return [];
}

export function publicView(state: GameState, viewerId: string | null): PublicState {
  const showdown = state.phase === "showdown" || state.phase === "between" || state.phase === "over";
  return {
    phase: state.phase,
    turn: state.turn,
    raise: viewerId ? raiseBounds(state, viewerId) : null,
    uncontested: state.uncontested,
    round: state.round,
    ante: state.ante,
    limit: state.limit,
    die: state.die,
    pot: state.pot,
    deckCount: state.deck.length,
    firstId: state.firstId,
    toAct: state.toAct,
    currentBet: state.currentBet,
    log: state.log,
    history: state.history,
    lastPayouts: state.lastPayouts,
    winners: state.winners,
    // Rooms saved before side pots existed have none.
    pots: showdown ? state.pots ?? [] : potsOf(state.players),
    standings: state.standings,
    you: viewerId,
    players: state.players.map((player) => {
      const mine = player.id === viewerId;
      const revealAll = showdown && !state.uncontested && !player.folded;
      const opened = state.phase !== "reveal" && player.revealIndex != null;
      const shown = player.hole.map((card, index) => (revealAll || (opened && player.revealIndex === index) ? card : null));
      const hole = mine ? player.hole : shown;
      const visible = [
        ...hole.filter((card): card is NonNullable<typeof card> => card != null),
        ...player.hits,
      ];
      const known = mine || revealAll;
      return {
        id: player.id,
        name: player.name,
        avatar: player.avatar,
        isBot: player.isBot,
        chips: player.chips,
        eliminated: player.eliminated,
        folded: player.folded,
        stayed: player.stayed,
        allIn: player.allIn,
        committed: player.committed,
        badge: player.badge,
        seat: player.seat,
        hole,
        shown,
        hits: player.hits,
        revealIndex: mine || opened ? player.revealIndex : null,
        revealed: player.revealIndex != null,
        sum: known ? handSum(player) : visible.length ? visible.reduce((a, c) => a + c.value, 0) : null,
        count: player.hole.length + player.hits.length,
      };
    }),
  };
}

/** What the table plays for an absent captain: never spends a chip. */
export function autoAction(state: GameState, playerId: string): Action {
  const legal = legalActions(state, playerId);
  if (legal.includes("reveal")) return { type: "reveal", index: Math.floor(secureRandom() * 3) };
  if (legal.includes("check")) return { type: "check" };
  if (legal.includes("stay")) return { type: "stay" };
  if (legal.includes("fold")) return { type: "fold" };
  return { type: "continue" };
}
