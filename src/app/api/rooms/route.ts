import { DEFAULT_AVATAR } from "@/hitstay/game";
import type { Avatar } from "@/hitstay/types";
import { createRoom, joinRoom } from "@/server/rooms";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { action?: string; name?: string; code?: string; avatar?: Avatar };
    const avatar = body.avatar ?? DEFAULT_AVATAR;
    if (body.action === "join") {
      return Response.json(await joinRoom(String(body.code ?? ""), String(body.name ?? "Captain"), avatar));
    }
    return Response.json(await createRoom(String(body.name ?? "Captain"), avatar));
  } catch (error) {
    const message = error instanceof Error ? error.message : "error";
    return Response.json({ error: message }, { status: 400 });
  }
}
