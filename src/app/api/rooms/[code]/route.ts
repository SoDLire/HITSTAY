import { readJson, respond } from "@/server/http";
import { actRoom, viewRoom } from "@/server/rooms";

type Context = { params: Promise<{ code: string }> };

export async function GET(request: Request, context: Context) {
  return respond(async () => viewRoom((await context.params).code, request.headers.get("x-player-token")));
}

export async function POST(request: Request, context: Context) {
  return respond(async () => actRoom((await context.params).code, request.headers.get("x-player-token") ?? "", await readJson(request)));
}
