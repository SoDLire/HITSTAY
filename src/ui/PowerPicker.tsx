import { POWERS, type Power } from "@/hitstay/gauge";
import type { Lang } from "@/hitstay/types";
import { COPY } from "@/i18n/hitstay";
import { POWER_COPY } from "@/i18n/powers";
import { Emblem } from "./PowerMark";

/** With powers, or the classic game. */
export function PowerMode({ lang, hasPowers, onChange }: { lang: Lang; hasPowers: boolean; onChange: (hasPowers: boolean) => void }) {
  const c = POWER_COPY[lang];
  return (
    <div className="numbers power-mode" role="group" aria-label={c.title}>
      {[true, false].map((isWith) => <button key={String(isWith)} type="button" aria-pressed={hasPowers === isWith} onClick={() => onChange(isWith)}><b>{isWith ? c.with : c.without}</b></button>)}
    </div>
  );
}

type Props = {
  lang: Lang; label: string; value: Power | null;
  /** Who has each of the others. */
  owners?: Partial<Record<Power, string>>;
  /** One that somebody has cannot be taken from them. */
  isLocked?: boolean;
  onPick: (power: Power) => void;
};

/** The six powers, and what the chosen one does. */
export function PowerPicker({ lang, label, value, owners = {}, isLocked = false, onPick }: Props) {
  const rule = value && POWER_COPY[lang].rules[value];
  return (
    <div className="power-picker">
      <p id="power">{label}</p>
      <div role="group" aria-labelledby="power">
        {POWERS.map((power) => {
          const owner = power === value ? undefined : owners[power];
          return <button key={power} type="button" aria-pressed={power === value} disabled={isLocked && owner !== undefined} onClick={() => onPick(power)}><Emblem power={power} /><b>{COPY[lang].powers[power]}</b>{owner && <small>{owner}</small>}</button>;
        })}
      </div>
      <p className="about" aria-live="polite">{rule ? <><em>{rule.when}</em> {rule.effect}</> : POWER_COPY[lang].dealt}</p>
    </div>
  );
}
