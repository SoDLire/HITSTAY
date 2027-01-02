import { readJson, respond } from "@/server/http";
import { createRoom, joinRoom } from "@/server/rooms";

export async function POST(request: Request) {
  return respond(async () => {
    const body = await readJson(request);
    if (body.action === "join") return joinRoom(String(body.code ?? ""), body.name, body.avatar, body.power);
    return createRoom(body.name, body.avatar, body.power, body.size);
  });
}
