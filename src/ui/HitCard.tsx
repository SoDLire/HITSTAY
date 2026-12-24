"use client";

export function HitCard({
  value,
  hidden,
  onClick,
  selected,
}: {
  value?: number | null;
  hidden?: boolean;
  onClick?: () => void;
  selected?: boolean;
}) {
  if (hidden || value == null) {
    return (
      <button type="button" className={`hit-card back${selected ? " on" : ""}`} onClick={onClick} aria-label="Hidden card">
        <span>錨</span>
      </button>
    );
  }
  const minus = value < 0;
  return (
    <button type="button" className={`hit-card${minus ? " minus" : ""}${selected ? " on" : ""}`} onClick={onClick}>
      <strong>{value}</strong>
    </button>
  );
}
