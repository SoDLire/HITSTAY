import { parseAvatar, type AvatarConfig } from "@/avatar/config";
import { CREW } from "@/avatar/crew";
import { LEVELS, type Level } from "@/hitstay/ai";
import { parsePower, POWERS, type Power } from "@/hitstay/gauge";
import type { Lang } from "@/hitstay/types";

export type Captain = { name: string; look: AvatarConfig; /** Never twice on this device. */ power: Power };
/** `mates`: the captains who play on this device after its owner, as each of them made theirs. */
export type Profile = Captain & { mates: Captain[]; lang: Lang; calm: boolean; muted: boolean; level: Level; /** False: the classic game. */ hasPowers: boolean };
export type RoomSession = { code: string; token: string };

/** Where each one starts from: a different captain to make their own. */
const MATES: Captain[] = [CREW.akane, CREW.genzo, CREW.mori, CREW.suzu, CREW.renji].map(({ look }, i) => ({ name: "", look, power: POWERS[i + 1] }));

export const DEFAULT_PROFILE: Profile = { name: "", look: CREW.kaito.look, power: POWERS[0], mates: MATES, lang: "fr", calm: false, muted: false, level: "sailor", hasPowers: true };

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
    const { name, look, power } = entry as Record<string, unknown>;
    return { name: readName(name), look: parseAvatar(look), power: parsePower(power) ?? mate.power };
  });
}

/** Whoever had it takes, in exchange, the one it replaces. `seat` 0: the owner of this device. */
export function withPower(profile: Profile, seat: number, power: Power): Profile {
  const own = seat === 0 ? profile.power : profile.mates[seat - 1].power;
  const swap = (held: Power): Power => (held === power ? own : held === own ? power : held);
  return { ...profile, power: swap(profile.power), mates: profile.mates.map((mate) => ({ ...mate, power: swap(mate.power) })) };
}

/** Saved before powers existed, or changed by hand: everyone goes back to their first one. */
function withEachTheirOwn(profile: Profile): Profile {
  const isUnique = new Set([profile.power, ...profile.mates.map(({ power }) => power)]).size === profile.mates.length + 1;
  return isUnique ? profile : { ...profile, power: DEFAULT_PROFILE.power, mates: profile.mates.map((mate, i) => ({ ...mate, power: MATES[i].power })) };
}

export function loadProfile(): Profile {
  const saved = read(PROFILE_KEY);
  if (!saved) return DEFAULT_PROFILE;
  return withEachTheirOwn({
    name: readName(saved.name),
    look: parseAvatar(saved.look),
    power: parsePower(saved.power) ?? DEFAULT_PROFILE.power,
    mates: readMates(saved.mates),
    lang: saved.lang === "en" ? "en" : "fr",
    calm: saved.calm === true,
    muted: saved.muted === true,
    level: LEVELS.find((level) => level === saved.level) ?? DEFAULT_PROFILE.level,
    hasPowers: saved.hasPowers !== false,
  });
}

export const saveProfile = (profile: Profile) => write(PROFILE_KEY, profile);

export function loadSession(): RoomSession | null {
  const saved = read(ROOM_KEY);
  return typeof saved?.code === "string" && typeof saved.token === "string" ? { code: saved.code, token: saved.token } : null;
}

export const saveSession = (session: RoomSession | null) => write(ROOM_KEY, session);
