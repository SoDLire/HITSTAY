import { DEFAULT_AVATAR, parseAvatar, type AvatarConfig } from "@/avatar/config";
import type { Lang } from "@/hitstay/types";

export type Profile = { name: string; look: AvatarConfig; lang: Lang; calm: boolean; muted: boolean };
export type RoomSession = { code: string; token: string };

export const DEFAULT_PROFILE: Profile = { name: "", look: DEFAULT_AVATAR, lang: "fr", calm: false, muted: false };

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

export function loadProfile(): Profile {
  const saved = read(PROFILE_KEY);
  if (!saved) return DEFAULT_PROFILE;
  return {
    name: typeof saved.name === "string" ? saved.name.slice(0, 18) : "",
    look: parseAvatar(saved.look),
    lang: saved.lang === "en" ? "en" : "fr",
    calm: saved.calm === true,
    muted: saved.muted === true,
  };
}

export const saveProfile = (profile: Profile) => write(PROFILE_KEY, profile);

export function loadSession(): RoomSession | null {
  const saved = read(ROOM_KEY);
  return typeof saved?.code === "string" && typeof saved.token === "string" ? { code: saved.code, token: saved.token } : null;
}

export const saveSession = (session: RoomSession | null) => write(ROOM_KEY, session);
