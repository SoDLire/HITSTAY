import { RuleError } from "@/hitstay/types";
import { RoomError } from "./rooms";

const MAX_BODY = 4096;
const STATUS: Record<string, number> = { missing: 404, auth: 401, stale: 409 };

export async function readJson(request: Request): Promise<Record<string, unknown>> {
  const text = await readShort(request);
  try {
    const body: unknown = JSON.parse(text);
    return typeof body === "object" && body !== null ? (body as Record<string, unknown>) : {};
  } catch {
    throw new RoomError("bad json");
  }
}

/** Stops reading as soon as the body is too long, instead of loading it whole first. */
async function readShort(request: Request): Promise<string> {
  const reader = request.body?.getReader();
  if (!reader) return "";
  const decoder = new TextDecoder();
  let text = "";
  for (let part = await reader.read(); !part.done; part = await reader.read()) {
    text += decoder.decode(part.value, { stream: true });
    if (text.length > MAX_BODY) {
      await reader.cancel();
      throw new RoomError("too large");
    }
  }
  return text + decoder.decode();
}

/** Runs a room request and never lets an internal error message reach the client. */
export async function respond(work: () => Promise<unknown>): Promise<Response> {
  const headers = { "cache-control": "no-store" };
  try {
    return Response.json(await work(), { headers });
  } catch (error) {
    if (error instanceof RoomError || error instanceof RuleError) return Response.json({ error: error.message }, { status: STATUS[error.message] ?? 400, headers });
    console.error("room request failed", error);
    return Response.json({ error: "unavailable" }, { status: 500, headers });
  }
}
