import type { CSSProperties } from "react";
import type { AvatarConfig } from "./config";
import { avatarLayers } from "./layers";

/** The same component draws the editor, the table and the close-ups. */
export function PirateAvatar({ look, label, className = "" }: { look: AvatarConfig; label: string; className?: string }) {
  return (
    <div className={`avatar ${className}`} role="img" aria-label={label}>
      {avatarLayers(look).map(({ slot, file, mask }) => {
        const style: CSSProperties | undefined = mask ? { maskImage: `url(${mask})`, WebkitMaskImage: `url(${mask})` } : undefined;
        // eslint-disable-next-line @next/next/no-img-element -- fixed-size stacked layers, already optimised
        return <img key={slot} src={file} alt="" width={1024} height={1024} draggable={false} style={style} />;
      })}
    </div>
  );
}
