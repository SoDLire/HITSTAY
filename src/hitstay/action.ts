import { RuleError, type Action } from "./types";

const SIMPLE = ["check", "call", "fold", "hit", "stay", "keep", "continue"] as const;

/** Trust boundary: turns an untrusted payload into a well-formed action, or throws. */
export function parseAction(input: unknown): Action {
  const raw = (typeof input === "object" && input !== null ? input : {}) as Record<string, unknown>;
  if (raw.type === "reveal") {
    if (raw.index !== 0 && raw.index !== 1 && raw.index !== 2) throw new RuleError("bad card");
    return { type: "reveal", index: raw.index };
  }
  if (raw.type === "raise") {
    if (typeof raw.by !== "number" || !Number.isSafeInteger(raw.by) || raw.by < 1) throw new RuleError("bad raise");
    return { type: "raise", by: raw.by };
  }
  if (raw.type === "power") {
    if (raw.by === undefined) return { type: "power" };
    if (typeof raw.by !== "number" || !Number.isSafeInteger(raw.by) || raw.by < 1) throw new RuleError("bad raise");
    return { type: "power", by: raw.by };
  }
  const simple = SIMPLE.find((type) => type === raw.type);
  if (!simple) throw new RuleError("unknown action");
  return { type: simple };
}
