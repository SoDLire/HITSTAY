import type { Metadata } from "next";
import { Trial } from "@/essai3d/Trial";

export const metadata: Metadata = { title: "KUROSHIO · essai 3D", robots: { index: false } };

export default function Page() {
  return <Trial />;
}
