import Link from "next/link";
import normsJson from "@/data/norms.json";
import validation from "@/data/validation.json";
import type { Norms } from "@/lib/mdp";
import { PitchHome } from "@/components/PitchHome";

const norms = normsJson as unknown as Norms;
const GROUPS = ["Central Defender", "Full Back", "Midfield", "Wide Attacker", "Center Forward"] as const;

export default function Home() {
  const ratios = Object.values(validation.peakToAverage1min);
  const hsrLo = Math.min(...ratios.map((r) => r.hsr)), hsrHi = Math.max(...ratios.map((r) => r.hsr));
  const distLo = Math.min(...ratios.map((r) => r.dist)), distHi = Math.max(...ratios.map((r) => r.dist));
  const facts: [string, string][] = [
    [`${hsrLo.toFixed(0)}–${hsrHi.toFixed(0)}×`, "the match-average rate of high-speed running, reached in a typical player's hardest minute (medians by position)."],
    [`${distLo.toFixed(1)}–${distHi.toFixed(1)}×`, "the match-average distance per minute, in that same hardest minute."],
    [`${validation.outfieldFull}`, `outfield player-matches (60+ tracked minutes) from ${validation.players} players behind the targets.`],
    [`${Math.abs(validation.lateDecline.Midfield.change).toFixed(0)}%`, "less distance per minute for midfielders in the last 15 minutes than the first 15."],
  ];
  const parts: [string, string, string][] = [
    ["Position demands", "/demands", "Pick a position and a drill length. See the typical peak and the worst case (90th percentile) for distance, high-speed running, sprinting and accelerations, from real matches."],
    ["Next session", "/plan", "Turn a target into metres for a drill of a given length, with how sure the target is and whether one session is enough to tell: yes for distance, a second session for high-speed running, never for sprinting alone."],
    ["Readiness check", "/check", "Upload a GPS or tracking export from a rehab or conditioning session. PeakReady finds its hardest windows and shows, metric by metric, whether it reached match worst case, and by how much it fell short."],
    ["Match explorer", "/explorer", "Scrub through any outfield player's match: their speed second by second, their hardest windows, and how much of it the broadcast camera saw."],
    ["Method", "/method", "Every number shows its sample size and spread. The method page reports where the data is weak: broadcast cameras miss about half of each player's frames, and sprint peaks vary a lot from match to match."],
  ];
  return (
    <div>
      <PitchHome matches={validation.matches} />

      {/* tactics-board paper */}
      <section aria-labelledby="facts-h" className="px-4 pb-4 pt-10 sm:px-8">
        <h2 id="facts-h" className="text-[26px] sm:text-[30px]">What the data says</h2>
        <dl className="mt-5 grid gap-y-6 sm:grid-cols-2 xl:grid-cols-4">
          {facts.map(([n, t], i) => (
            <div key={t} className={`pr-6 xl:pl-6 ${i ? "xl:border-l-2 xl:border-grass" : "xl:pl-0"}`}>
              <dt className="num text-[64px] text-grass">{n}</dt>
              <dd className="mt-2 max-w-xs text-[16px]">{t}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="tgt-h" className="px-4 py-10 sm:px-8">
        <h2 id="tgt-h" className="text-[26px] sm:text-[30px]">Worst-case targets at a glance</h2>
        <p className="mt-2 max-w-3xl text-muted">90th-percentile peak rates over a 3-minute window (m/min). High-speed is above 19.8 km/h, sprint above 25.2 km/h. A conditioning game that lasts 3 minutes should reach these numbers before a player is exposed to a full match.</p>
        <div className="mt-5 overflow-x-auto" tabIndex={0} role="region" aria-label="Worst-case targets table">
          <table className="w-full text-left tabular">
            <caption className="sr-only">Worst-case 3-minute peak rates by position</caption>
            <thead><tr className="border-b-2 border-grass text-[15px]"><th className="py-2 pr-4 font-semibold">Position</th><th className="pr-3 text-right font-semibold sm:pr-4">Distance</th><th className="pr-3 text-right font-semibold sm:pr-4">High-speed<span className="hidden font-normal sm:inline"> (&gt;19.8 km/h)</span></th><th className="pr-3 text-right font-semibold sm:pr-4">Sprint<span className="hidden font-normal sm:inline"> (&gt;25.2 km/h)</span></th><th className="hidden text-right font-semibold sm:table-cell">Player-matches</th></tr></thead>
            <tbody>
              {GROUPS.map((g) => {
                const m = norms.groups[g].metrics;
                return <tr key={g} className="border-b border-line"><td className="py-2.5 pr-3 font-semibold sm:pr-4">{g}<span className="block text-[14px] font-normal text-muted sm:hidden">{norms.groups[g].n} player-matches</span></td><td className="fig pr-3 text-right text-[21px] sm:pr-4 sm:text-[24px]">{m.dist["3"].p90.toFixed(0)}</td><td className="fig pr-3 text-right text-[21px] sm:pr-4 sm:text-[24px]">{m.hsr["3"].p90.toFixed(1)}</td><td className="fig pr-3 text-right text-[21px] sm:pr-4 sm:text-[24px]">{m.spr["3"].p90.toFixed(1)}</td><td className="hidden text-right text-muted sm:table-cell">{norms.groups[g].n}</td></tr>;
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="parts-h" className="border-t-2 border-grass bg-board px-4 py-10 sm:px-8">
        <h2 id="parts-h" className="text-[26px] sm:text-[30px]">The rest of the squad sheet</h2>
        <ol className="mt-4 max-w-5xl">
          {parts.map(([h, href, p], i) => (
            <li key={h} className="grid grid-cols-[3rem_1fr] gap-x-3 border-b border-line py-4">
              <span className="num text-[40px] text-grass" aria-hidden="true">{i + 2}</span>
              <div><Link className="text-[19px] font-bold underline hover:decoration-2" href={href}>{h}</Link><p className="mt-1">{p}</p></div>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
