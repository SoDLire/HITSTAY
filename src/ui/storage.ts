import { parseAvatar, type AvatarConfig } from "@/avatar/config";
import { CREW } from "@/avatar/crew";
import { LEVELS, type Level } from "@/hitstay/ai";
import type { Lang } from "@/hitstay/types";

export type Captain = { name: string; look: AvatarConfig };
/** `mates`: the captains who play on this device after its owner, as each of them made theirs. */
export type Profile = Captain & { mates: Captain[]; lang: Lang; calm: boolean; muted: boolean; level: Level };
export type RoomSession = { code: string; token: string };

/** Where each one starts from: a different captain to make their own. */
const MATES: Captain[] = [CREW.akane, CREW.genzo, CREW.mori, CREW.suzu, CREW.renji].map(({ look }) => ({ name: "", look }));

export const DEFAULT_PROFILE: Profile = { name: "", look: CREW.kaito.look, mates: MATES, lang: "fr", calm: false, muted: false, level: "sailor" };

const PROFILE_KEY = "hitstay.profile";
const ROOM_KEY = "hitstay.room";

/** Storage can be blocked (private browsing): the game then simply forgets between visits. */
function read(key: string): Record<string, unknown> | null {
  try {
    const value: unknown = JSON.parse(window.localStorage.getItem(key) ?? "null");
    return typeof value === "object" && value !== null ? (value as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown) {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* nothing to do: see read() */
  }
}

const readName = (value: unknown) => (typeof value === "string" ? value.slice(0, 18) : "");

function readMates(value: unknown): Captain[] {
  const saved: unknown[] = Array.isArray(value) ? value : [];
  return MATES.map((mate, i) => {
    const entry = saved[i];
    if (typeof entry !== "object" || entry === null) return mate;
    const { name, look } = entry as Record<string, unknown>;
    return { name: readName(name), look: parseAvatar(look) };
  });
}

export function loadProfile(): Profile {
  const saved = read(PROFILE_KEY);
  if (!saved) return DEFAULT_PROFILE;
  return {
    name: readName(saved.name),
    look: parseAvatar(saved.look),
    mates: readMates(saved.mates),
    lang: saved.lang === "en" ? "en" : "fr",
    calm: saved.calm === true,
    muted: saved.muted === true,
    level: LEVELS.find((level) => level === saved.level) ?? DEFAULT_PROFILE.level,
  };
}

export const saveProfile = (profile: Profile) => write(PROFILE_KEY, profile);

export function loadSession(): RoomSession | null {
  const saved = read(ROOM_KEY);
  return typeof saved?.code === "string" && typeof saved.token === "string" ? { code: saved.code, token: saved.token } : null;
}

export const saveSession = (session: RoomSession | null) => write(ROOM_KEY, session);
