import type { Lang } from "@/hitstay/types";
import { COPY } from "@/i18n/hitstay";

/** One notch per point up to the limit, then one red notch per point over it. */
export function Gauge({ lang, sum, limit }: { lang: Lang; sum: number; limit: number }) {
  const over = Math.max(0, sum - limit);
  const state = over ? " over" : sum === limit ? " exact" : "";
  return (
    <div className={`gauge${state}`} role="meter" aria-label={COPY[lang].sum} aria-valuemin={Math.min(0, sum)} aria-valuemax={Math.max(limit, sum)} aria-valuenow={sum} aria-valuetext={`${sum} / ${limit}`}>
      <small>{COPY[lang].total}</small>
      <b key={sum}>{sum}</b><span>/ {limit}</span>
      {over > 0 && <small className="excess">{COPY[lang].overBy(over)}</small>}
      <div className="notches">
        {Array.from({ length: limit + over }, (_, i) => <i key={i} className={i >= limit ? "red" : i < sum ? "full" : ""} style={{ transitionDelay: `${i * 30}ms` }} />)}
      </div>
    </div>
  );
}
