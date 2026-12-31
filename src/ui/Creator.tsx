"use client";

import { useState } from "react";
import { AVATAR_LABELS, AVATAR_OPTIONS, isAvailable, parseAvatar, randomAvatar, type AvatarConfig, type AvatarField } from "@/avatar/config";
import { PirateAvatar } from "@/avatar/PirateAvatar";
import type { Lang } from "@/hitstay/types";
import { COPY } from "@/i18n/hitstay";

const TABS: { id: "body" | "hair" | "outfit" | "marks" | "gear"; fields: AvatarField[] }[] = [
  { id: "body", fields: ["base", "face", "age", "skin"] },
  { id: "hair", fields: ["hair", "hairColor", "beard"] },
  { id: "outfit", fields: ["outfit", "outfitColor"] },
  { id: "marks", fields: ["marks"] },
  { id: "gear", fields: ["headwear", "eyepatch", "implant"] },
];

const SWATCHES: Record<string, string> = {
  "skin.ivory": "#e9c6a3", "skin.warm": "#cf9f76", "skin.bronze": "#9b6844", "skin.ebony": "#5f3d2b",
  "hairColor.ink": "#1d1d24", "hairColor.umber": "#6b4028", "hairColor.ash": "#9a9b9e", "hairColor.gold": "#cfa04a", "hairColor.vermilion": "#b03a2c",
  "outfitColor.indigo": "#2c426c", "outfitColor.vermilion": "#8f2a26", "outfitColor.carbon": "#33363d", "outfitColor.ivory": "#d9ceb0", "outfitColor.teal": "#23656a",
};

type Props = { lang: Lang; look: AvatarConfig; name: string; /** What the captain is called without a name. */ placeholder: string; /** They sit on the left of the table: turned over, to face it. */ isMirrored: boolean; onLook: (look: AvatarConfig) => void; onName: (name: string) => void; onDone: () => void };

/** Everything but the captain itself: "Hero" keeps it where the menu shows it. */
export function Creator({ lang, look, name, placeholder, isMirrored, onLook, onName, onDone }: Props) {
  const c = COPY[lang];
  const labels = AVATAR_LABELS[lang];
  const [tab, setTab] = useState(TABS[0]);

  return (
    <main className="creator">
      <div className={isMirrored ? "creator-seat mirrored" : "creator-seat"}><PirateAvatar look={look} label="" /><span>{c.atTable}</span></div>
      <section className="creator-panel">
        <label className="field">{c.name}<input value={name} maxLength={18} placeholder={placeholder} onChange={(event) => onName(event.target.value)} /></label>
        <div className="tabs" role="tablist">
          {TABS.map((entry) => (
            <button key={entry.id} type="button" role="tab" aria-selected={tab.id === entry.id} onClick={() => setTab(entry)}>{c.tabs[entry.id]}</button>
          ))}
        </div>
        <div className="choices" role="tabpanel">
          {tab.fields.map((field) => (
            <Choices
              key={field} title={labels[field].title} field={field} look={look} names={labels[field].values}
              onPick={(value) => onLook(parseAvatar({ ...look, [field]: value }))}
            />
          ))}
        </div>
        <div className="row">
          <button type="button" onClick={() => onLook(randomAvatar())}>{c.random}</button>
          <button type="button" className="primary" onClick={onDone}>{c.done}</button>
        </div>
      </section>
    </main>
  );
}

/** How close a choice is shown: a whole figure, the head, or the features alone. */
const CROP: Partial<Record<AvatarField, string>> = { base: "", outfit: "", face: "face features", age: "face features" };

function Choices({ title, field, look, names, onPick }: { title: string; field: AvatarField; look: AvatarConfig; names: Record<string, string>; onPick: (value: string) => void }) {
  const values = AVATAR_OPTIONS[field].filter((value) => isAvailable(look, field, value));
  if (values.length < 2) return null;
  return (
    <fieldset>
      <legend>{title}</legend>
      <div className="options">
        {values.map((value) => {
          const swatch = SWATCHES[`${field}.${value}`];
          return (
            <button key={value} type="button" className={swatch ? "option swatch" : "option"} aria-pressed={look[field] === value} onClick={() => onPick(value)}>
              {swatch
                ? <i style={{ background: swatch }} />
                : <PirateAvatar look={parseAvatar({ ...look, ...(CROP[field]?.includes("features") && { headwear: "none", eyepatch: "off" }), [field]: value })} label="" className={CROP[field] ?? "face"} />}
              <span>{names[value]}</span>
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
