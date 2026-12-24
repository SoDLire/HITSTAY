import { parseAvatar, type AvatarConfig } from "@/avatar/config";
import { parseAction } from "@/hitstay/action";
import { applyAction, autoAction, createGame, publicView } from "@/hitstay/game";
import { secureRandom } from "@/hitstay/rng";
import type { GameState } from "@/hitstay/types";
import { sql, transaction, type Query } from "@/lib/db";

export const MAX_SEATS = 6;
/** Time a present captain has to play before the table plays for them. */
export const TURN_MS = 60_000;
/** Silence after which a captain counts as disconnected. */
export const ABSENT_MS = 20_000;
/** Pause kept before playing for a disconnected captain. */
const ABSENT_TURN_MS = 4_000;
/** Longest wait at showdown for captains who did not press "next round". */
const SHOWDOWN_MS = 25_000;
const PRESENCE_WRITE_MS = 5_000;
const ROOM_VERSION = 2;

type Seat = { id: string; token: string; name: string; avatar: AvatarConfig; lastSeen: number };

type Room = {
  version: number;
  code: string;
  hostId: string;
  seats: Seat[];
  game: GameState | null;
  turnStartedAt: number;
  ready: string[];
};

/** Errors whose message is safe to send to a client. */
export class RoomError extends Error {}

function newCode(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from({ length: 5 }, () => alphabet[Math.floor(secureRandom() * alphabet.length)]).join("");
}

function newSeat(id: string, name: unknown, avatar: unknown): Seat {
  return { id, token: crypto.randomUUID(), name: cleanName(name), avatar: parseAvatar(avatar), lastSeen: Date.now() };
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

/** Plays what the clock allows: expired turns, then the next round once everyone present is ready. */
function tick(room: Room, now: number): Room {
  const { game } = room;
  if (!game || game.phase === "over") return room;
  const elapsed = now - room.turnStartedAt;
  if (game.phase === "showdown") {
    const awaited = game.players.filter((p) => !p.eliminated && !room.ready.includes(p.id) && !isAbsent(room, p.id, now));
    const everyoneReady = awaited.length === 0 && room.ready.length > 0;
    if (!everyoneReady && elapsed < SHOWDOWN_MS) return room;
    return withGame(room, applyAction(game, game.firstId, { type: "continue" }), now);
  }
  const expired = pendingIds(game).filter((id) => elapsed > (isAbsent(room, id, now) ? ABSENT_TURN_MS : TURN_MS));
  if (!expired.length) return room;
  return withGame(room, expired.reduce((state, id) => applyAction(state, id, autoAction(state, id)), game), now);
}

function roomView(room: Room, viewerId: string | null, now = Date.now()) {
  const limit = room.game?.phase === "showdown" ? SHOWDOWN_MS : TURN_MS;
  return {
    code: room.code,
    hostId: room.hostId,
    you: viewerId,
    seats: room.seats.map(({ id, name, avatar }) => ({ id, name, avatar })),
    absent: room.seats.filter((seat) => isAbsent(room, seat.id, now)).map((seat) => seat.id),
    ready: room.ready,
    remainingMs: room.game ? Math.max(0, limit - (now - room.turnStartedAt)) : null,
    game: room.game ? publicView(room.game, viewerId) : null,
  };
}

export async function createRoom(name: unknown, avatar: unknown) {
  await sql("delete from rooms where updated_at < now() - interval '8 hours'");
  const seat = newSeat("p0", name, avatar);
  for (let attempt = 0; attempt < 8; attempt++) {
    const room: Room = { version: ROOM_VERSION, code: newCode(), hostId: seat.id, seats: [seat], game: null, turnStartedAt: Date.now(), ready: [] };
    const saved = await sql("insert into rooms (code, state) values ($1, $2::jsonb) on conflict (code) do nothing returning code", [room.code, JSON.stringify(room)]);
    if (saved.length) return { token: seat.token, playerId: seat.id, room: roomView(room, seat.id) };
  }
  throw new RoomError("busy");
}

export async function joinRoom(roomCode: string, name: unknown, avatar: unknown) {
  let seat: Seat | null = null;
  const room = await changeRoom(roomCode, (current) => {
    if (current.game) throw new RoomError("started");
    if (current.seats.length >= MAX_SEATS) throw new RoomError("full");
    seat = newSeat(`p${current.seats.length}`, name, avatar);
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

function startGame(room: Room, seat: Seat, now: number): Room {
  if (room.game && room.game.phase !== "over") throw new RoomError("started");
  if (seat.id !== room.hostId && !isAbsent(room, room.hostId, now)) throw new RoomError("host only");
  if (room.seats.length < 2) throw new RoomError("alone");
  // For another game, only those still here are dealt in. Seats are numbered again from the host.
  const seats = room.game ? renumber(room.seats.filter((s) => !isAbsent(room, s.id, now))) : room.seats;
  if (seats.length < 2) throw new RoomError("alone");
  const game = createGame(seats.map(({ id, name, avatar }) => ({ id, name, avatar })));
  return { ...room, seats, hostId: seats[0].id, game, ready: [], turnStartedAt: now };
}

function play(room: Room, seat: Seat, body: Record<string, unknown>, now: number): Room {
  if (!room.game) throw new RoomError("not started");
  const action = parseAction(body.action);
  // A reveal is simultaneous: other captains may move the turn counter meanwhile, but not the round.
  const isStale = action.type === "reveal" ? body.round !== room.game.round : body.turn !== room.game.turn;
  if (isStale) throw new RoomError("stale");
  if (action.type === "continue") {
    if (room.game.phase !== "showdown") throw new RoomError("stale");
    return tick({ ...room, ready: [...new Set([...room.ready, seat.id])] }, now);
  }
  return withGame(room, applyAction(room.game, seat.id, action), now);
}

export async function actRoom(roomCode: string, token: string, input: unknown) {
  const body = (typeof input === "object" && input !== null ? input : {}) as Record<string, unknown>;
  const now = Date.now();
  const room = await changeRoom(roomCode, (current) => {
    const seat = findSeat(current, token);
    if (!seat) throw new RoomError("auth");
    if (body.type === "leave") return leaveRoom(current, seat);
    const present = tick(touch(current, seat.id, now), now);
    if (body.type === "start") return startGame(present, seat, now);
    if (body.type === "act") return play(present, seat, body, now);
    throw new RoomError("unknown request");
  });
  return roomView(room, findSeat(room, token)?.id ?? null, now);
}

export type RoomView = ReturnType<typeof roomView>;
