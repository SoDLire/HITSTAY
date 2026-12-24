"use client";

export type ModularSkin = "warm" | "deep";
export type ModularHair = "spiky" | "bandana";
export type ModularOutfit = "noragi" | "captain";
export type ModularScars = "none" | "cheek" | "eyebrow" | "both";
export type ModularAccessory = "none" | "eyepatch";

export type ModularLook = {
  skin: ModularSkin;
  hair: ModularHair;
  outfit: ModularOutfit;
  scars: ModularScars;
  accessory: ModularAccessory;
};

export const DEFAULT_MODULAR_LOOK: ModularLook = {
  skin: "warm",
  hair: "spiky",
  outfit: "noragi",
  scars: "none",
  accessory: "none",
};

export const OPPONENT_LOOKS: ModularLook[] = [
  { skin: "deep", hair: "spiky", outfit: "noragi", scars: "eyebrow", accessory: "none" },
  { skin: "warm", hair: "bandana", outfit: "noragi", scars: "cheek", accessory: "none" },
  { skin: "deep", hair: "spiky", outfit: "captain", scars: "both", accessory: "none" },
  { skin: "warm", hair: "spiky", outfit: "captain", scars: "cheek", accessory: "eyepatch" },
];

const ROOT = "/assets/pirate-poc";

export function modularLayerFiles(look: ModularLook): string[] {
  const files = [
    `hair-back-${look.hair}.png`,
    look.skin === "warm" ? "skin-warm-ivory.png" : "skin-deep-bronze.png",
    "face-neutral.png",
  ];
  if (look.scars === "cheek" || look.scars === "both") files.push("scar-cheek.png");
  if (look.scars === "eyebrow" || look.scars === "both") files.push("scar-eyebrow.png");
  files.push(look.outfit === "noragi" ? "outfit-noragi.png" : "outfit-captain-coat.png");
  if (look.accessory === "eyepatch") files.push("accessory-eyepatch.png");
  files.push(`hair-front-${look.hair}.png`);
  return files;
}

const Z: Record<string, number> = {
  "hair-back-spiky.png": 10,
  "hair-back-bandana.png": 10,
  "skin-warm-ivory.png": 20,
  "skin-deep-bronze.png": 20,
  "face-neutral.png": 30,
  "scar-cheek.png": 40,
  "scar-eyebrow.png": 40,
  "outfit-noragi.png": 50,
  "outfit-captain-coat.png": 50,
  "accessory-eyepatch.png": 60,
  "hair-front-spiky.png": 70,
  "hair-front-bandana.png": 70,
};

export function ModularPirateBust({
  look,
  size = 160,
  guides = false,
  label,
}: {
  look: ModularLook;
  size?: number;
  guides?: boolean;
  label?: string;
}) {
  const files = modularLayerFiles(look);
  return (
    <div className="modular-bust" style={{ width: size, height: size }} role="img" aria-label={label ?? "Modular pirate bust"}>
      {files.map((file) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={file} src={`${ROOT}/${file}`} alt="" width={512} height={512} style={{ zIndex: Z[file] }} />
      ))}
      {guides && (
        <svg className="modular-guides" viewBox="0 0 512 512" aria-hidden="true">
          <line x1="24" y1="76" x2="488" y2="76" />
          <line x1="24" y1="188" x2="488" y2="188" />
          <line x1="24" y1="268" x2="488" y2="268" />
          <line x1="24" y1="338" x2="488" y2="338" />
          <text x="28" y="70">crâne</text>
          <text x="28" y="182">yeux</text>
          <text x="28" y="262">menton</text>
          <text x="28" y="332">épaules</text>
        </svg>
      )}
    </div>
  );
}
