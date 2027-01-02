import { parseAvatar, type AvatarConfig } from "@/avatar/config";
import { BOTS } from "@/avatar/crew";
import { parseAction } from "@/hitstay/action";
import { playBot } from "@/hitstay/ai";
import { applyAction, autoAction, createGame, publicView } from "@/hitstay/game";
import { parsePower, POWERS, type Power } from "@/hitstay/gauge";
import { offerTo } from "@/hitstay/powers";
import { secureRandom, shuffle } from "@/hitstay/rng";
import type { GameState } from "@/hitstay/types";
import { sql, transaction, type Query } from "@/lib/db";

export const MAX_SEATS = 6;
/** Time a present captain has to play before the table plays for them. */
export const TURN_MS = 60_000;
/** Silence after which a captain counts as disconnected. */
export const ABSENT_MS = 20_000;
/** Pause kept before playing for a disconnected captain. */
const ABSENT_TURN_MS = 4_000;
/** Pause before a bot plays. Longer than it takes every screen to ask again: each move is seen before the next one. */
export const BOT_MS = 1_600;
/** The same after a power was told to the table: its signature has to be seen to the end. */
const BOT_AFTER_POWER_MS = 2_800;
/** Longest wait at showdown for captains who did not press "next round". */
export const SHOWDOWN_MS = 25_000;
/** The whole table waits for one captain to use a power or keep it: that is a short answer. */
export const ANSWER_MS = 20_000;
const PRESENCE_WRITE_MS = 5_000;
const ROOM_VERSION = 2;

type Seat = { id: string; token: string; name: string; avatar: AvatarConfig; lastSeen: number; /** Chosen before the game, never twice at one table. Rooms saved before powers existed have none. */ power?: Power | null };

type Room = {
  version: number;
  code: string;
  hostId: string;
  seats: Seat[];
  game: GameState | null;
  turnStartedAt: number;
  ready: string[];
  /** False or missing: the classic game. */
  hasPowers?: boolean;
  /** How many sit at the table, the crew on the seats people left free. Missing in rooms opened before: people only. */
  size?: number;
};

/** Errors whose message is safe to send to a client. */
export class RoomError extends Error {}

function newCode(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from({ length: 5 }, () => alphabet[Math.floor(secureRandom() * alphabet.length)]).join("");
}

/** Never fewer seats than people already sitting. */
function parseSize(wanted: unknown, seated: number): number {
  if (typeof wanted !== "number" || !Number.isInteger(wanted) || wanted < 2 || wanted > MAX_SEATS) throw new RoomError("bad size");
  return Math.max(wanted, seated);
}

type Captain = Pick<Seat, "power">;

const isTaken = (seats: Captain[], power: Power): boolean => seats.some((seat) => seat.power === power);

/** `power`: the one they would like, if nobody has it yet. */
function newSeat(id: string, name: unknown, avatar: unknown, wanted: unknown, others: Seat[]): Seat {
  const power = parsePower(wanted);
  return { power: power && !isTaken(others, power) ? power : null, id, token: crypto.randomUUID(), name: cleanName(name), avatar: parseAvatar(avatar), lastSeen: Date.now() };
}

function cleanName(name: unknown): string {
  if (typeof name !== "string") return "Captain";
  // Counted in characters: cutting an emoji in half would be refused by the database.
  return [...name.replace(/\p{C}/gu, "").trim()].slice(0, 18).join("").trim() || "Captain";
}

async function load(query: Query, roomCode: string, lock: boolean): Promise<Room> {
  const rows = await query<{ state: Room }>(
    `select state from rooms where code = $1${lock ? " for update" : ""}`,
    [roomCode.toUpperCase()],
  );
  const room = rows[0]?.state;
  if (!room || room.version !== ROOM_VERSION) throw new RoomError("missing");
  return room;
}

/** Reads, changes and saves a room under a row lock, so that simultaneous actions queue up. */
async function changeRoom(roomCode: string, change: (room: Room) => Room): Promise<Room> {
  return transaction(async (query) => {
    const room = change(await load(query, roomCode, true));
    await query("update rooms set state = $2::jsonb, updated_at = now() where code = $1", [room.code, JSON.stringify(room)]);
    return room;
  });
}

function findSeat(room: Room, token: string | null): Seat | undefined {
  return token ? room.seats.find((seat) => seat.token === token) : undefined;
}

function touch(room: Room, seatId: string, now: number): Room {
  return { ...room, seats: room.seats.map((seat) => (seat.id === seatId ? { ...seat, lastSeen: now } : seat)) };
}

function isAbsent(room: Room, seatId: string, now: number): boolean {
  const seat = room.seats.find((s) => s.id === seatId);
  return !seat || now - seat.lastSeen > ABSENT_MS;
}

function pendingIds(game: GameState): string[] {
  if (game.phase === "reveal") return game.players.filter((p) => !p.eliminated && p.revealIndex == null).map((p) => p.id);
  return game.toAct ? [game.toAct] : [];
}

function withGame(room: Room, game: GameState, now: number): Room {
  const samePhase = room.game?.phase === "reveal" && game.phase === "reveal" && room.game.round === game.round;
  return { ...room, game, ready: [], turnStartedAt: samePhase ? room.turnStartedAt : now };
}

/** The bots the table is waiting for. */
function awaitedBots(game: GameState): string[] {
  return pendingIds(game).filter((id) => game.players.some((p) => p.id === id && p.isBot));
}

/** Bots show their first card together; then each plays one move, in turn. */
function playBots(room: Room, game: GameState, bots: string[], now: number): Room {
  const pause = game.players.some((p) => p.powerToldAt === game.turn) ? BOT_AFTER_POWER_MS : BOT_MS;
  if (now - room.turnStartedAt < pause) return room;
  return withGame(room, bots.reduce((state, id) => playBot(state, id, secureRandom, "sailor"), game), now);
}

/** How long the table waits before it goes on alone. */
function patienceOf(game: GameState): number {
  if (game.phase === "showdown") return SHOWDOWN_MS;
  return game.isLastCall || game.phase === "tiebreak" ? ANSWER_MS : TURN_MS;
}

/** Plays what the clock allows: bots, expired turns, then the next round once everyone present is ready. */
function tick(room: Room, now: number): Room {
  const { game } = room;
  if (!game || game.phase === "over") return room;
  const elapsed = now - room.turnStartedAt;
  if (game.phase === "showdown") {
    // Bots have no seat in the room: nobody waits for them.
    const awaited = game.players.filter((p) => !p.eliminated && !room.ready.includes(p.id) && !isAbsent(room, p.id, now));
    const everyoneReady = awaited.length === 0 && room.ready.length > 0;
    if (!everyoneReady && elapsed < patienceOf(game)) return room;
    return withGame(room, applyAction(game, game.firstId, { type: "continue" }), now);
  }
  // Before absences: a bot has no seat in the room, so it would count as gone.
  const bots = awaitedBots(game);
  if (bots.length) return playBots(room, game, bots, now);
  const expired = pendingIds(game).filter((id) => elapsed > (isAbsent(room, id, now) ? ABSENT_TURN_MS : patienceOf(game)));
  if (!expired.length) return room;
  return withGame(room, expired.reduce((state, id) => applyAction(state, id, autoAction(state, id), true), game), now);
}

function roomView(room: Room, viewerId: string | null, now = Date.now()) {
  return {
    code: room.code,
    hostId: room.hostId,
    you: viewerId,
    hasPowers: room.hasPowers ?? false,
    size: room.size ?? null,
    seats: room.seats.map(({ id, name, avatar, power }) => ({ id, name, avatar, power: power ?? null })),
    absent: room.seats.filter((seat) => isAbsent(room, seat.id, now)).map((seat) => seat.id),
    ready: room.ready,
    remainingMs: room.game && !(room.game.toAct && awaitedBots(room.game).length) ? Math.max(0, patienceOf(room.game) - (now - room.turnStartedAt)) : null,
    game: room.game ? publicView(room.game, viewerId) : null,
  };
}

export async function createRoom(name: unknown, avatar: unknown, power?: unknown, size?: unknown) {
  const seats = size === undefined ? {} : { size: parseSize(size, 1) };
  await sql("delete from rooms where updated_at < now() - interval '8 hours'");
  const seat = newSeat("p0", name, avatar, power, []);
  for (let attempt = 0; attempt < 8; attempt++) {
    const room: Room = { version: ROOM_VERSION, code: newCode(), hostId: seat.id, seats: [seat], game: null, turnStartedAt: Date.now(), ready: [], hasPowers: true, ...seats };
    const saved = await sql("insert into rooms (code, state) values ($1, $2::jsonb) on conflict (code) do nothing returning code", [room.code, JSON.stringify(room)]);
    if (saved.length) return { token: seat.token, playerId: seat.id, room: roomView(room, seat.id) };
  }
  throw new RoomError("busy");
}

export async function joinRoom(roomCode: string, name: unknown, avatar: unknown, power?: unknown) {
  let seat: Seat | null = null;
  const room = await changeRoom(roomCode, (current) => {
    if (current.game) throw new RoomError("started");
    if (current.seats.length >= (current.size ?? MAX_SEATS)) throw new RoomError("full");
    seat = newSeat(`p${current.seats.length}`, name, avatar, power, current.seats);
    return { ...current, seats: [...current.seats, seat] };
  });
  const { token, id } = seat!;
  return { token, playerId: id, room: roomView(room, id) };
}

export async function viewRoom(roomCode: string, token: string | null, now = Date.now()) {
  const room = await load(sql, roomCode, false);
  const seat = findSeat(room, token);
  if (token && !seat) throw new RoomError("auth");
  if (!seat) return roomView(room, null, now);
  const stale = now - seat.lastSeen > PRESENCE_WRITE_MS;
  if (!stale && tick(room, now) === room) return roomView(room, seat.id, now);
  const fresh = await changeRoom(roomCode, (current) => {
    // Seats may have been numbered again since the read above: only the token says who is asking.
    const own = findSeat(current, token);
    if (!own) throw new RoomError("auth");
    return tick(touch(current, own.id, now), now);
  });
  return roomView(fresh, findSeat(fresh, token)?.id ?? null, now);
}

function renumber(seats: Seat[]): Seat[] {
  return seats.map((seat, index) => ({ ...seat, id: `p${index}` }));
}

/** Before the game the seat is freed; during it, the captain counts as absent at once. */
function leaveRoom(room: Room, seat: Seat): Room {
  if (!room.game) return { ...room, hostId: "p0", seats: renumber(room.seats.filter((s) => s.id !== seat.id)) };
  return touch(room, seat.id, 0);
}

/** Before the game: each captain picks a power nobody has; the host says whether there are any, and how many sit down. */
function prepare(room: Room, seat: Seat, body: Record<string, unknown>): Room {
  if (room.game) throw new RoomError("started");
  if (body.type === "mode" || body.type === "size") {
    if (seat.id !== room.hostId) throw new RoomError("host only");
    return body.type === "size" ? { ...room, size: parseSize(body.size, room.seats.length) } : { ...room, hasPowers: body.hasPowers === true };
  }
  const power = parsePower(body.power);
  if (power && isTaken(room.seats.filter(({ id }) => id !== seat.id), power)) throw new RoomError("taken");
  return { ...room, seats: room.seats.map((other) => (other.id === seat.id ? { ...other, power } : other)) };
}

/** Whoever did not choose gets one of those that are left. `others`: already served. */
function dealPowers<T extends Captain>(seats: T[], others: Captain[] = []): T[] {
  const free = shuffle(POWERS.filter((power) => !isTaken([...others, ...seats], power)), secureRandom);
  return seats.map((seat) => (seat.power ? seat : { ...seat, power: free.pop() }));
}

/** The crew for the seats people left free. People choose first: a bot whose power is taken gets another. */
function crewBeside(people: Seat[], size: number) {
  const crew = BOTS.slice(0, Math.max(0, size - people.length)).map((bot, i) => ({
    ...bot, id: `p${people.length + i}`, isBot: true, power: isTaken(people, bot.power) ? null : bot.power,
  }));
  return dealPowers(crew, people);
}

function startGame(room: Room, seat: Seat, now: number): Room {
  if (room.game && room.game.phase !== "over") throw new RoomError("started");
  if (seat.id !== room.hostId && !isAbsent(room, room.hostId, now)) throw new RoomError("host only");
  // For another game, only those still here are dealt in. Seats are numbered again from the host.
  const present = room.game ? renumber(room.seats.filter((s) => !isAbsent(room, s.id, now))) : room.seats;
  const size = room.size ?? present.length;
  if (size < 2) throw new RoomError("alone");
  const seats = room.hasPowers ? dealPowers(present) : present;
  const captains = [...seats.map((person) => ({ ...person, isBot: false })), ...crewBeside(seats, size)];
  const game = createGame(captains.map(({ id, name, avatar, isBot, power }) => ({ id, name, avatar, isBot, power: (room.hasPowers && power) || undefined })));
  return { ...room, seats, hostId: seats[0].id, game, ready: [], turnStartedAt: now };
}

function play(room: Room, seat: Seat, body: Record<string, unknown>, now: number): Room {
  if (!room.game) throw new RoomError("not started");
  const action = parseAction(body.action);
  // A reveal is simultaneous: other captains may move the turn counter meanwhile, but not the round.
  const isStale = action.type === "reveal" ? body.round !== room.game.round : body.turn !== room.game.turn;
  if (isStale) throw new RoomError("stale");
  // A second click on a power already used in secret: the turn did not move, and nothing must say why.
  if (action.type === "power" && !offerTo(room.game, seat.id)) throw new RoomError("stale");
  if (action.type === "continue") {
    if (room.game.phase !== "showdown") throw new RoomError("stale");
    return tick({ ...room, ready: [...new Set([...room.ready, seat.id])] }, now);
  }
  const game = applyAction(room.game, seat.id, action);
  // Used in secret: the clock the others can read goes on as if nothing had happened.
  return game.turn === room.game.turn ? { ...room, game } : withGame(room, game, now);
}

function answer(room: Room, seat: Seat, body: Record<string, unknown>, now: number): Room {
  if (body.type === "start") return startGame(room, seat, now);
  if (body.type === "choose" || body.type === "mode" || body.type === "size") return prepare(room, seat, body);
  if (body.type === "act") return play(room, seat, body, now);
  throw new RoomError("unknown request");
}

export async function actRoom(roomCode: string, token: string, input: unknown) {
  const body = (typeof input === "object" && input !== null ? input : {}) as Record<string, unknown>;
  const now = Date.now();
  let refusal: unknown = null;
  const room = await changeRoom(roomCode, (current) => {
    const seat = findSeat(current, token);
    if (!seat) throw new RoomError("auth");
    if (body.type === "leave") return leaveRoom(current, seat);
    const present = tick(touch(current, seat.id, now), now);
    try {
      return answer(present, seat, body, now);
    } catch (error) {
      // What the clock played is saved all the same: undone, a bot would choose again until its move suits whoever asks.
      refusal = error;
      return present;
    }
  });
  if (refusal) throw refusal;
  return roomView(room, findSeat(room, token)?.id ?? null, now);
}

export type RoomView = ReturnType<typeof roomView>;
