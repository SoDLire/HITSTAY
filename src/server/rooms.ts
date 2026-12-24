import { applyAction, autoAction, createGame, legalActions, publicView } from "@/hitstay/game";
import type { Action, Avatar, GameState, PublicState } from "@/hitstay/types";
import { DEFAULT_AVATAR } from "@/hitstay/game";
import { sql } from "@/lib/db";

type Seat = {
  id: string;
  token: string;
  name: string;
  avatar: Avatar;
  lastSeen: number;
};

type Room = {
  code: string;
  hostId: string;
  seats: Seat[];
  game: GameState | null;
  updatedAt: number;
};

function code(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < 5; i++) out += alphabet[Math.floor(Math.random() * alphabet.length)];
  return out;
}

function token(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

async function save(room: Room) {
  room.updatedAt = Date.now();
  await sql(
    `insert into rooms (code, state, updated_at) values ($1, $2::jsonb, now())
     on conflict (code) do update set state = excluded.state, updated_at = now()`,
    [room.code, JSON.stringify(room)],
  );
}

async function load(roomCode: string): Promise<Room | null> {
  const rows = await sql<{ state: Room }>("select state from rooms where code = $1", [roomCode.toUpperCase()]);
  return rows[0]?.state ?? null;
}

function lobbyView(room: Room, viewerId: string | null) {
  return {
    code: room.code,
    hostId: room.hostId,
    phase: room.game?.phase ?? "lobby",
    seats: room.seats.map((seat) => ({ id: seat.id, name: seat.name, avatar: seat.avatar })),
    game: room.game ? publicView(room.game, viewerId) : null,
  };
}

export async function createRoom(name: string, avatar: Avatar) {
  await sql("delete from rooms where updated_at < now() - interval '8 hours'");
  let roomCode = code();
  for (let i = 0; i < 6; i++) {
    if (!(await load(roomCode))) break;
    roomCode = code();
  }
  const seat: Seat = {
    id: "p0",
    token: token(),
    name: name.slice(0, 18) || "Captain",
    avatar: avatar ?? DEFAULT_AVATAR,
    lastSeen: Date.now(),
  };
  const room: Room = { code: roomCode, hostId: seat.id, seats: [seat], game: null, updatedAt: Date.now() };
  await save(room);
  return { token: seat.token, playerId: seat.id, room: lobbyView(room, seat.id) };
}

export async function joinRoom(roomCode: string, name: string, avatar: Avatar) {
  const room = await load(roomCode);
  if (!room) throw new Error("missing");
  if (room.game) throw new Error("started");
  if (room.seats.length >= 5) throw new Error("full");
  const seat: Seat = {
    id: `p${room.seats.length}`,
    token: token(),
    name: name.slice(0, 18) || "Captain",
    avatar: avatar ?? DEFAULT_AVATAR,
    lastSeen: Date.now(),
  };
  room.seats.push(seat);
  await save(room);
  return { token: seat.token, playerId: seat.id, room: lobbyView(room, seat.id) };
}

export async function viewRoom(roomCode: string, playerToken: string | null) {
  const room = await load(roomCode);
  if (!room) throw new Error("missing");
  const seat = playerToken ? room.seats.find((s) => s.token === playerToken) : undefined;
  if (seat) seat.lastSeen = Date.now();
  return lobbyView(room, seat?.id ?? null);
}

export async function actRoom(
  roomCode: string,
  playerToken: string,
  body: { type?: string; action?: Action; avatar?: Avatar; name?: string },
) {
  const room = await load(roomCode);
  if (!room) throw new Error("missing");
  const seat = room.seats.find((s) => s.token === playerToken);
  if (!seat) throw new Error("auth");
  seat.lastSeen = Date.now();
  if (body.avatar) seat.avatar = body.avatar;
  if (body.name) seat.name = body.name.slice(0, 18);
  if (body.type === "start" && seat.id === room.hostId && !room.game && room.seats.length >= 2) {
    room.game = createGame(
      room.seats.map((s) => ({ id: s.id, name: s.name, avatar: s.avatar })),
      `room-${room.code}-${Date.now()}`,
    );
  } else if (body.type === "act" && room.game && body.action) {
    const action = body.action;
    if (action.type === "continue") {
      if (room.game.phase === "showdown" || room.game.phase === "between") {
        room.game = applyAction(room.game, seat.id, action);
      }
    } else if (legalActions(room.game, seat.id).includes(action.type) || (room.game.phase === "reveal" && action.type === "reveal")) {
      room.game = applyAction(room.game, seat.id, action);
    }
  } else if (body.type === "timeout" && room.game && room.game.toAct) {
    const actor = room.game.toAct;
    const action = autoAction(room.game, actor);
    if (action.type !== "continue") room.game = applyAction(room.game, actor, action);
  }
  await save(room);
  return lobbyView(room, seat.id);
}

export type RoomView = ReturnType<typeof lobbyView>;
export type { PublicState };
