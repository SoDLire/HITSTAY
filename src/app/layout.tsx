import type { Metadata } from "next";
import { Alegreya, Alegreya_SC, IBM_Plex_Mono, Zen_Kaku_Gothic_New } from "next/font/google";
import "./globals.css";
import "./effects.css";
import "./scene.css";
import "./phone.css";
import "./deep.css";
import "./allin.css";
import "./powers.css";
import "./home.css";
import "./tutorial.css";

/* Cut like the lettering of the reference picture: sharp serifs, and small capitals for what is said at the table. */
const display = Alegreya({ variable: "--font-display", subsets: ["latin"], weight: ["500", "700"] });
const capitals = Alegreya_SC({ variable: "--font-capitals", subsets: ["latin"], weight: ["500", "700"] });

const ui = Zen_Kaku_Gothic_New({
  variable: "--font-ui",
  subsets: ["latin"],
  weight: ["400", "500", "700"],
});

const mono = IBM_Plex_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
});

export const metadata: Metadata = {
  title: "KUROSHIO · HIT, STAY",
  description: "A Japanese pirate card game by @SoDLire. Built with Grok. Fictional chips only.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <head>
        <meta property="og:title" content="KUROSHIO · HIT, STAY" />
        <meta property="og:image" content="/og.jpg" />
        <meta property="og:image:type" content="image/jpeg" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta name="twitter:card" content="summary_large_image" />
      </head>
      <body className={`${display.variable} ${capitals.variable} ${ui.variable} ${mono.variable}`}>{children}</body>
    </html>
  );
}
