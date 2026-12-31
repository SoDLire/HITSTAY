import type { CSSProperties } from "react";
import type { AvatarConfig } from "./config";
import { avatarLayers, type AvatarLayer } from "./layers";

/** Laid over each other, all in the same square. */
export function Layers({ layers }: { layers: AvatarLayer[] }) {
  return layers.map(({ slot, file, mask }) => {
    const style: CSSProperties | undefined = mask ? { maskImage: `url(${mask})`, WebkitMaskImage: `url(${mask})` } : undefined;
    // eslint-disable-next-line @next/next/no-img-element -- fixed-size stacked layers, already optimised
    return <img key={slot} data-slot={slot} src={file} alt="" width={1024} height={1024} draggable={false} style={style} />;
  });
}

/** The same component draws the editor, the lobby and the table. */
export function PirateAvatar({ look, label, className = "", isLit = false }: { look: AvatarConfig; label: string; className?: string; /** Takes the light of the place it stands in. */ isLit?: boolean }) {
  const layers = avatarLayers(look);
  // The light only falls on the drawing: hair cut by a hat is left out, since the hat covers it.
  const outline = layers.filter(({ slot, mask }) => ["body", "face", "beard", "headwear"].includes(slot) || (slot === "hair" && !mask)).map(({ file }) => `url(${file})`).join(", ");
  // An edge is the silhouette minus itself, moved away from the light.
  const edge = `linear-gradient(#000 0 0), ${outline}`;
  return (
    <div className={`avatar ${className}`} role="img" aria-label={label}>
      <Layers layers={layers} />
      {isLit && (
        <>
          <span className="light" style={{ maskImage: outline, WebkitMaskImage: outline }} />
          {["cold", "warm"].map((tone) => <span key={tone} className={`rim ${tone}`} style={{ maskImage: outline, WebkitMaskImage: outline }}><i style={{ maskImage: edge }} /></span>)}
        </>
      )}
    </div>
  );
}
