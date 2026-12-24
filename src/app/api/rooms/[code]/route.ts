import { actRoom, viewRoom } from "@/server/rooms";

export async function GET(request: Request, context: { params: Promise<{ code: string }> }) {
  try {
    const { code } = await context.params;
    const token = request.headers.get("x-player-token");
    return Response.json(await viewRoom(code, token), { headers: { "cache-control": "no-store" } });
  } catch {
    return Response.json({ error: "missing" }, { status: 404 });
  }
}

export async function POST(request: Request, context: { params: Promise<{ code: string }> }) {
  try {
    const { code } = await context.params;
    const token = request.headers.get("x-player-token") ?? "";
    const body = await request.json();
    return Response.json(await actRoom(code, token, body));
  } catch (error) {
    const message = error instanceof Error ? error.message : "error";
    return Response.json({ error: message }, { status: 400 });
  }
}
