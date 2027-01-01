import { useState, type CSSProperties } from "react";
import type { AvatarConfig } from "./config";
import { avatarLayers, type AvatarLayer } from "./layers";
import { filesOf, useKept } from "./pictures";

function Layer({ slot, file, mask }: AvatarLayer) {
  const style: CSSProperties | undefined = mask ? { maskImage: `url(${mask})`, WebkitMaskImage: `url(${mask})` } : undefined;
  // eslint-disable-next-line @next/next/no-img-element -- fixed-size stacked layers, already optimised
  return <img data-slot={slot} src={file} crossOrigin="anonymous" alt="" width={1024} height={1024} draggable={false} style={style} />;
}

/** What to draw: a captain is there whole, in the last look whose pictures have all come, or not yet. Never in pieces, and never a light without a drawing. */
function useLayers(look: AvatarConfig): AvatarLayer[] {
  const wanted = avatarLayers(look);
  const isHere = useKept(filesOf(wanted));
  const [last, setLast] = useState<AvatarConfig | null>(null);
  if (isHere && last !== look) setLast(look);
  if (isHere) return wanted;
  return last ? avatarLayers(last) : [];
}

/** The same component draws the editor, the lobby and the table. */
export function PirateAvatar({ look, label, className = "", isLit = false }: { look: AvatarConfig; label: string; className?: string; /** Takes the light of the place it stands in. */ isLit?: boolean }) {
  const layers = useLayers(look);
  // The light only falls on the drawing: hair cut by a hat is left out, since the hat covers it.
  const outline = layers.filter(({ slot, mask }) => ["body", "face", "beard", "headwear"].includes(slot) || (slot === "hair" && !mask)).map(({ file }) => `url(${file})`).join(", ");
  // An edge is the silhouette minus itself, moved away from the light.
  const edge = `linear-gradient(#000 0 0), ${outline}`;
  return (
    <div className={`avatar ${className}`} role="img" aria-label={label}>
      {layers.map((layer) => <Layer key={layer.slot} {...layer} />)}
      {isLit && layers.length > 0 && (
        <>
          <span className="light" style={{ maskImage: outline, WebkitMaskImage: outline }} />
          {["cold", "warm"].map((tone) => <span key={tone} className={`rim ${tone}`} style={{ maskImage: outline, WebkitMaskImage: outline }}><i style={{ maskImage: edge }} /></span>)}
        </>
      )}
    </div>
  );
}
