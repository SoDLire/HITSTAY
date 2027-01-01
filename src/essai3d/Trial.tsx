"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { SEATS } from "./cast";
import "./trial.css";

// WebGL only exists in the browser.
const Scene = dynamic(() => import("./Scene").then((module) => module.Scene), { ssr: false });
const LIMITS = [8, 11, 6, 12, 9, 5];
/** Who bets at each click: from one side of the table to the other. */
const TURNS = [2, 4, 0, 5, 1, 3];

/** How long a captain stays over the table, in milliseconds. */
const GESTURE = 2300;

/** Throwaway page: it plays no game, it shows what the betting scene would be in 3D. */
export function Trial() {
  const [bets, setBets] = useState(0);
  const [rolls, setRolls] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [isModelled, setIsModelled] = useState(false);
  const [rested, setRested] = useState(0);
  // Standing forward is a gesture: once the chip is thrown, everyone sits back.
  useEffect(() => {
    const timer = setTimeout(() => setRested(bets), GESTURE);
    return () => clearTimeout(timer);
  }, [bets]);
  const acting = bets === rested ? null : TURNS[(bets - 1) % SEATS.length];
  return (
    <main className="trial">
      <Scene bets={bets} acting={acting} roll={rolls} limit={LIMITS[rolls % LIMITS.length]} isOpen={isOpen} isModelled={isModelled} />
      <header><strong>KUROSHIO</strong><span>Essai 3D · glisse pour tourner autour de la table</span></header>
      <nav>
        <button type="button" className="primary" onClick={() => setBets(bets + 1)}>Miser</button>
        <button type="button" onClick={() => setRolls(rolls + 1)}>Lancer le dé</button>
        <button type="button" aria-pressed={isOpen} onClick={() => setIsOpen(!isOpen)}>Abattre les cartes</button>
        <button type="button" aria-pressed={isModelled} onClick={() => setIsModelled(!isModelled)}>Pirates en 3D</button>
      </nav>
    </main>
  );
}
