import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Logo } from "@/components/Logo";
import { Bar, Rail } from "@/components/Nav";
import "@fontsource-variable/archivo/wdth.css";
import "@fontsource/big-shoulders-display/800.css";
import "./globals.css";

const TITLE = "PeakReady: return-to-play targets from the hardest minutes of real matches";
const DESCRIPTION = "Position-specific worst-case running demands from open broadcast tracking of 20 A-League matches, and a readiness check for rehab and training sessions.";
// absolute links for link previews (chat apps and email show the title, the description and a picture of the landing page)
export const metadata: Metadata = {
  metadataBase: new URL("https://boandme.github.io/peakready/"),
  title: TITLE,
  description: DESCRIPTION,
  openGraph: { title: TITLE, description: DESCRIPTION, type: "website", url: "./", images: [{ url: "og.png", width: 1200, height: 630, alt: "The PeakReady home page" }] },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION, images: ["og.png"] },
};
export const viewport: Viewport = { themeColor: "#0f3a1d", width: "device-width", initialScale: 1 };

function Credit({ className = "" }: { className?: string }) {
  return (
    <div className={`space-y-2 text-[13.5px] leading-snug text-chalk-dim ${className}`}>
      <p>Data: <a className="text-white underline" href="https://github.com/SkillCorner/opendata">SkillCorner Open Data</a> (MIT licence), broadcast tracking of 20 A-League 2024/25 matches. Thanks to SkillCorner for releasing it.</p>
      <p className="text-white">PeakReady gives conditioning targets. Clearance to play is a decision for the medical team.</p>
    </div>
  );
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-paper">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 z-50 bg-white px-3 py-2">Skip to content</a>
        <div className="shell md:grid md:grid-cols-[14rem_minmax(0,1fr)]">
          <nav aria-label="Main" className="hidden bg-grass-deep print:!hidden md:sticky md:top-0 md:flex md:h-screen md:flex-col md:overflow-y-auto">
            <Link href="/" className="flex items-center gap-3 px-4 pb-3 pt-5 text-white" aria-label="PeakReady home"><Logo /><span className="wide text-[19px]">PeakReady</span></Link>
            <p className="px-4 text-[13.5px] leading-snug text-chalk-dim">Return-to-play running targets from real matches</p>
            <Rail />
            <Credit className="mt-auto border-t border-white/25 px-4 py-5" />
          </nav>
          <div className="min-w-0">
            <header className="flex items-center gap-3 bg-grass-deep px-4 py-2.5 md:hidden print:hidden">
              <Link href="/" className="flex items-center gap-3 text-white" aria-label="PeakReady home"><Logo size={26} /><span className="wide text-[17px]">PeakReady</span></Link>
            </header>
            <main id="main" className="pb-20 md:pb-0">{children}</main>
            <footer className="bg-grass-deep px-4 pb-24 pt-6 md:hidden"><Credit /></footer>
          </div>
        </div>
        <nav aria-label="Main (phone)" className="fixed inset-x-0 bottom-0 z-40 border-t-2 border-white bg-grass-deep md:hidden print:hidden"><Bar /></nav>
      </body>
    </html>
  );
}
