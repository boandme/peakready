"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

/** The squad sheet: every page is a numbered row. Desktop: a tab rail down the left. Phones: a bar along the bottom. */
export const TABS: { href: string; long: string; short: string }[] = [
  { href: "/", long: "The pitch", short: "Pitch" },
  { href: "/demands", long: "Position demands", short: "Demands" },
  { href: "/plan", long: "Next session", short: "Plan" },
  { href: "/check", long: "Readiness check", short: "Check" },
  { href: "/explorer", long: "Match explorer", short: "Matches" },
  { href: "/method", long: "Method", short: "Method" },
];

function useCurrent() {
  const path = usePathname();
  return (h: string) => (path === h || path === `${h}/` ? "page" : undefined);
}

export function Rail() {
  const cur = useCurrent();
  return (
    <ul className="rail mt-2">
      {TABS.map((t, i) => (
        <li key={t.href}><Link href={t.href} aria-current={cur(t.href)}><span className="sq" aria-hidden="true">{i + 1}</span><span className="font-semibold leading-tight">{t.long}</span></Link></li>
      ))}
    </ul>
  );
}

export function Bar() {
  const cur = useCurrent();
  return (
    <ul className="bar grid grid-cols-6">
      {TABS.map((t, i) => (
        <li key={t.href}><Link href={t.href} aria-current={cur(t.href)} style={{ fontStretch: "85%" }}><span className="sq" aria-hidden="true">{i + 1}</span>{t.short}</Link></li>
      ))}
    </ul>
  );
}
