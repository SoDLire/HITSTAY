"use client";

import dynamic from "next/dynamic";
import { Component, useEffect, useState, type ReactNode } from "react";
import type { AvatarConfig } from "@/avatar/config";
import { status } from "./link";

// WebGL only exists in the browser, and nobody waits for it on the first screen.
const World = dynamic(() => import("./World").then((module) => module.World), { ssr: false });

/** Whatever goes wrong in the scene, the painted table is there. */
class Net extends Component<{ children: ReactNode }, { hasFailed: boolean }> {
  state = { hasFailed: false };
  static getDerivedStateFromError() { return { hasFailed: true }; }
  componentDidCatch(error: unknown) {
    console.error("The painted table takes over:", error);
    status.set("failed");
  }
  render() { return this.state.hasFailed ? null : this.props.children; }
}

/** The first menu is drawn before anything else is asked for. */
const MENU_FIRST_MS = 800;

/** Gets the scene ready behind the menus, then keeps it for the next games. */
export function Curtain({ isOn, looks }: { isOn: boolean; looks: AvatarConfig[] | null }) {
  const [isNeeded, setIsNeeded] = useState(false);
  const isAwaited = isOn || looks !== null;
  useEffect(() => {
    if (!isAwaited) return;
    const id = window.setTimeout(() => setIsNeeded(true), MENU_FIRST_MS);
    return () => window.clearTimeout(id);
  }, [isAwaited]);
  return isNeeded ? <Net><World isOn={isOn} looks={looks} /></Net> : null;
}
