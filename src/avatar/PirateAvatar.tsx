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

/**
 * The light of the place, as curves from ink to white: black stays black, white stays white, and a mid grey takes this colour.
 * That is what "overlay" does, but a blend mode has the graphics card read back what it just painted, and on some of them
 * the drawing was wiped out: nothing but the light was left of the captain.
 */
const LIGHTS = { night: [0.435, 0.478, 0.565], sky: [0.435, 0.659, 0.851], lamp: [1, 0.698, 0.341] };

/** Once per page: effects.css and home.css ask for them by name. */
export function Lights() {
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
      {Object.entries(LIGHTS).map(([name, [red, green, blue]]) => (
        <filter key={name} id={`light-${name}`} colorInterpolationFilters="sRGB">
          <feComponentTransfer>
            <feFuncR type="table" tableValues={`0 ${red} 1`} />
            <feFuncG type="table" tableValues={`0 ${green} 1`} />
            <feFuncB type="table" tableValues={`0 ${blue} 1`} />
          </feComponentTransfer>
        </filter>
      ))}
    </svg>
  );
}

/** The whole silhouette, as a mask: hair cut by a hat is left out, since the hat covers it. */
const outlineOf = (layers: AvatarLayer[]): string => layers.filter(({ slot, mask }) => ["body", "face", "beard", "headwear"].includes(slot) || (slot === "hair" && !mask)).map(({ file }) => `url(${file})`).join(", ");
export const silhouetteOf = (look: AvatarConfig): string => outlineOf(avatarLayers(look));

/** The same component draws the editor, the lobby and the table. */
export function PirateAvatar({ look, label, className = "", isLit = false }: { look: AvatarConfig; label: string; className?: string; /** Takes the light of the place it stands in. */ isLit?: boolean }) {
  const layers = useLayers(look);
  // The light only falls on the drawing.
  const outline = outlineOf(layers);
  // An edge is the silhouette minus itself, moved away from the light.
  const edge = `linear-gradient(#000 0 0), ${outline}`;
  const drawing = layers.map((layer) => <Layer key={layer.slot} {...layer} />);
  return (
    <div className={`avatar ${className}`} role="img" aria-label={label}>
      {drawing}
      {isLit && layers.length > 0 && (
        <>
          {/* Over the drawing, never mixed with it: whatever happens to the light, the captain stays. */}
          <span className="light" style={{ maskImage: outline, WebkitMaskImage: outline }}><span className="night">{drawing}</span><span className="lamp">{drawing}</span></span>
          {["cold", "warm"].map((tone) => <span key={tone} className={`rim ${tone}`} style={{ maskImage: outline, WebkitMaskImage: outline }}><i style={{ maskImage: edge, WebkitMaskImage: edge }} /></span>)}
        </>
      )}
    </div>
  );
}
