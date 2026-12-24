"use client";

import { ModularPirateBust, modularLayerFiles, OPPONENT_LOOKS, type ModularLook } from "./ModularPirateBust";

export function PrototypeLab({
  look,
  guides,
  onChange,
  onGuides,
  onBack,
}: {
  look: ModularLook;
  guides: boolean;
  onChange: (look: ModularLook) => void;
  onGuides: (guides: boolean) => void;
  onBack: () => void;
}) {
  const files = modularLayerFiles(look);
  return (
    <main className="lab">
      <section className="lab-stage">
        <ModularPirateBust look={look} size={280} guides={guides} label="Prototype pirate" />
        <label className="guide-toggle">
          <input type="checkbox" checked={guides} onChange={(event) => onGuides(event.target.checked)} />
          Afficher les repères d&apos;ancrage
        </label>
      </section>
      <section className="lab-controls">
        <h2>Prototype Modulaire PNG</h2>
        <ModularChoices look={look} onChange={onChange} />
        <div>
          <small>Pile de calques PNG actifs</small>
          <ol className="layer-stack">
            {files.map((file) => <li key={file}>{file}</li>)}
          </ol>
        </div>
        <div>
          <small>Tester à la table (taille réelle)</small>
          <div className="table-strip">
            <figure>
              <ModularPirateBust look={look} size={88} label="Vous" />
              <figcaption>Vous</figcaption>
            </figure>
            {OPPONENT_LOOKS.slice(0, 3).map((opponent, index) => (
              <figure key={index}>
                <ModularPirateBust look={opponent} size={88} label={`Adversaire ${index + 1}`} />
                <figcaption>Siège {index + 2}</figcaption>
              </figure>
            ))}
          </div>
        </div>
        <button type="button" onClick={onBack}>Retour</button>
      </section>
    </main>
  );
}

export function ModularCreatorControls({ look, onChange }: { look: ModularLook; onChange: (look: ModularLook) => void }) {
  return (
    <div className="creator-modular">
      <ModularPirateBust look={look} size={160} label="Pirate modulaire" />
      <ModularChoices look={look} onChange={onChange} />
    </div>
  );
}

function ModularChoices({ look, onChange }: { look: ModularLook; onChange: (look: ModularLook) => void }) {
  return (
    <>
      <Choice label="Teinte de peau" value={look.skin} options={[["warm", "Claire"], ["deep", "Foncée"]]} onPick={(skin) => onChange({ ...look, skin })} />
      <Choice label="Coiffure" value={look.hair} options={[["spiky", "Masse épique"], ["bandana", "Bandana pirate"]]} onPick={(hair) => onChange({ ...look, hair })} />
      <Choice label="Tenue" value={look.outfit} options={[["noragi", "Noragi rapiécé"], ["captain", "Manteau de capitaine"]]} onPick={(outfit) => onChange({ ...look, outfit })} />
      <Choice label="Cicatrices" value={look.scars} options={[["none", "Aucune"], ["cheek", "Balafre joue"], ["eyebrow", "Cicatrice sourcil"], ["both", "Les deux"]]} onPick={(scars) => onChange({ ...look, scars })} />
      <Choice label="Accessoire" value={look.accessory} options={[["none", "Aucun"], ["eyepatch", "Cache-œil"]]} onPick={(accessory) => onChange({ ...look, accessory })} />
    </>
  );
}

function Choice<T extends string>({
  label,
  value,
  options,
  onPick,
}: {
  label: string;
  value: T;
  options: [T, string][];
  onPick: (value: T) => void;
}) {
  return (
    <div>
      <small>{label}</small>
      <div className="row">
        {options.map(([id, text]) => (
          <button key={id} type="button" className={value === id ? "on" : ""} onClick={() => onPick(id)}>{text}</button>
        ))}
      </div>
    </div>
  );
}
