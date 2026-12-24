"use client";

import type { Avatar } from "@/hitstay/types";

const SKINS = ["#f0d2b4", "#d7a57a", "#a86b45", "#6e4330", "#f6e0c8"];

export function PirateAvatar({ avatar, size = 72 }: { avatar: Avatar; size?: number }) {
  const skin = SKINS[avatar.skin % SKINS.length];
  return (
    <svg width={size} height={size} viewBox="0 0 80 80" aria-hidden="true">
      <circle cx="40" cy="42" r="28" fill="#102028" />
      <ellipse cx="40" cy="46" rx={avatar.face ? 16 : 18} ry="18" fill={skin} />
      {avatar.hat === "tricorne" && <path d="M12 30c10-16 46-16 56 0-8 4-18 2-28 2s-20 2-28-2z" fill="#1a120c" stroke={avatar.accent} />}
      {avatar.hat === "bandana" && <path d="M22 28c6-12 30-12 36 0v8H22z" fill={avatar.accent} />}
      {avatar.hat === "kasa" && <path d="M10 34 L40 16 L70 34 Z" fill="#c8a25a" stroke="#5a4320" />}
      {avatar.hat === "kabuto" && <path d="M18 34c4-18 40-18 44 0H18z" fill="#2a241c" stroke="#c8a25a" />}
      {avatar.hat === "none" && <path d="M24 30c4-10 28-10 32 0" fill="#1a120c" />}
      <circle cx="33" cy="44" r="2" fill="#1a120c" />
      <circle cx="47" cy="44" r="2" fill="#1a120c" />
      {avatar.accessory === "eyepatch" && <path d="M28 40h12v8H28z" fill="#1a120c" />}
      {avatar.accessory === "glasses" && <path d="M28 42h10v6H28zm14 0h10v6H42z" fill="none" stroke="#c8a25a" />}
      {avatar.accessory === "scar" && <path d="M48 38l6 10" stroke="#B91C30" strokeWidth="1.5" />}
      {avatar.accessory === "earring" && <circle cx="58" cy="50" r="2.2" fill="#C8A25A" />}
      {avatar.accessory === "pipe" && <path d="M46 54h12v3H50" stroke="#5a4320" fill="none" />}
      {avatar.beard === "handlebar" && <path d="M28 54c6 2 8-2 12 0 4-2 6 2 12 0" stroke="#1a120c" fill="none" strokeWidth="2" />}
      {avatar.beard === "captain" && <path d="M28 52c2 12 22 12 24 0" fill="#1a120c" />}
      {avatar.beard === "goatee" && <path d="M36 54h8v8h-8z" fill="#1a120c" />}
      {avatar.beard === "stubble" && <path d="M30 54c4 6 16 6 20 0" stroke="#3a2a22" fill="none" />}
      <path d="M22 68c6-8 30-8 36 0" fill={avatar.accent} />
    </svg>
  );
}

export const HATS: Avatar["hat"][] = ["tricorne", "bandana", "kasa", "kabuto", "none"];
export const OUTFITS: Avatar["outfit"][] = ["haori", "leather", "vest", "kimono"];
export const BEARDS: Avatar["beard"][] = ["handlebar", "captain", "goatee", "stubble", "none"];
export const GEAR: Avatar["accessory"][] = ["eyepatch", "earring", "scar", "pipe", "glasses", "none"];
export const ACCENTS = ["#B91C30", "#C8A25A", "#1F6F6A", "#EFE7D6", "#3D4C6B"];

export function randomAvatar(rand = Math.random): Avatar {
  return {
    skin: Math.floor(rand() * SKINS.length),
    face: Math.floor(rand() * 2),
    hat: HATS[Math.floor(rand() * HATS.length)],
    outfit: OUTFITS[Math.floor(rand() * OUTFITS.length)],
    beard: BEARDS[Math.floor(rand() * BEARDS.length)],
    accessory: GEAR[Math.floor(rand() * GEAR.length)],
    accent: ACCENTS[Math.floor(rand() * ACCENTS.length)],
  };
}
