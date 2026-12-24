"use client";

export function HitCard({ value, onClick, shown, label }: { value?: number | null; onClick?: () => void; shown?: boolean; label?: string }) {
  const hidden = value == null;
  const className = ["hit-card", hidden ? "back" : value < 0 ? "minus" : "", shown ? "shown" : ""].filter(Boolean).join(" ");
  const face = hidden ? null : <strong>{value < 0 ? `−${-value}` : value}</strong>;
  if (!onClick) return <span className={className} role="img" aria-label={hidden ? "?" : String(value)}>{face}</span>;
  return <button type="button" className={className} aria-label={label} onClick={onClick}>{face}</button>;
}
