"use client";
import Link from "next/link";
import { useState } from "react";
import normsJson from "@/data/norms.json";
import type { Norms } from "@/lib/mdp";
import { lengthsPhrase, quietest, SPOTS } from "@/lib/pitch";
import { Pitch, useUpright } from "@/components/Pitch";
import { Clock } from "@/components/Clock";

const norms = normsJson as unknown as Norms;
const W = norms.windows; // 1, 2, 3, 4, 5, 6, 8, 10
type M = "dist" | "hsr" | "spr";
const MET: Record<M, { name: string; short: string; of: string }> = {
  dist: { name: "Total distance", short: "Distance", of: "of running" },
  hsr: { name: "High-speed running (above 19.8 km/h)", short: "High-speed", of: "of high-speed running" },
  spr: { name: "Sprinting (above 25.2 km/h)", short: "Sprint", of: "of sprinting" },
};
const mins = (w: number) => (w === 1 ? "minute" : `${w} minutes`);

/** The first screen: pick a position on the pitch, drag the match clock, and the hardest stretch is laid on the grass to scale. */
export function PitchHome({ matches }: { matches: number }) {
  const up = useUpright();
  const [group, setGroup] = useState("Full Back");
  const [wi, setWi] = useState(2); // 3 minutes
  const [metric, setMetric] = useState<M>("dist");
  const w = W[wi];
  const g = norms.groups[group];
  const worst = g.metrics[metric][String(w)].p90 * w;
  const avg = (g.per90[metric].p50 / 90) * w;
  const name = SPOTS[group].person;
  const m0 = (v: number) => Math.round(v).toLocaleString("en-US");
  const key = `${group}-${w}-${metric}`;
  const q = quietest(g.metrics[metric][String(w)], w);
  return (
    <section aria-labelledby="home-h">
      <div className="bg-grass px-2 pt-3 sm:px-4 sm:pt-4">
        <h1 id="home-h" className="px-2 text-center text-[23px] text-white sm:text-[30px]">Train for the hardest minutes, not the average</h1>
        <Pitch group={group} onPick={setGroup} drawKey={key} maxH={up ? "calc(100svh - 430px)" : "calc(100svh - 340px)"}
          label={`Pitch drawn to scale. ${MET[metric].short}: ${m0(worst)} m for a ${name} in the hardest ${mins(w)}, laid out as ${lengthsPhrase(worst)}; a match average ${mins(w)}: ${m0(avg)} m.`}
          runs={[
            { metres: worst, color: "#ffffff", width: 1.5, offset: 0, label: `${m0(worst)} m` },
            { metres: avg, color: "#a9d6b3", width: 0.9, offset: 1.75 },
          ]} />
        <p className="mx-auto max-w-5xl py-2 text-center text-[14px] text-white">Lines are distances to scale, laid in lengths of this 105 m pitch. They are not the routes players ran.</p>
      </div>

      {/* the touchline strip: everything the pitch shows, in words, and the controls */}
      <div className="bg-grass-deep text-white">
        <div className="grid gap-x-10 gap-y-5 px-4 py-5 sm:px-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
          <div aria-live="polite">
            <p className="flex flex-wrap items-end gap-x-4 gap-y-1">
              <span className="num text-[76px] sm:text-[104px]">{m0(worst)}<span className="text-[0.5em]"> m</span></span>
              <span className="pb-2 text-[19px] font-semibold leading-snug sm:text-[21px]">{MET[metric].of} in the hardest {mins(w)} of a {name}&apos;s match: <span className="whitespace-nowrap">{lengthsPhrase(worst)}.</span></span>
            </p>
            <p className="mt-2 flex items-start gap-3 text-[16px]">
              <svg width="30" height="12" viewBox="0 0 30 12" className="mt-1.5 shrink-0" aria-hidden="true"><path d="M0 3h30" stroke="#fff" strokeWidth="4" /><path d="M0 10h30" stroke="#a9d6b3" strokeWidth="2.5" /></svg>
              <span>White: the worst case, reached in only 1 in 10 matches ({g.n} {name} player-matches). Pale green: an average {mins(w)} of the same matches, <strong className="fig text-[19px]">{m0(avg)} m</strong>{avg > 0 && <>, so the hardest stretch asks <strong className="fig text-[19px]">{(worst / avg).toFixed(1)}×</strong> as much</>}.</span>
            </p>
            {/* how hard the quietest matches still were: does every match test this target, or only some? */}
            <div className="mt-4 border-t border-white/25 pt-3">
              <p className="text-[17px] font-semibold">{q.steady ? "Nearly every match asks for it." : "Only some matches ask for it."}</p>
              {/* one scale for all three, 0 at the left; the words below say everything the bars show */}
              <div className="mt-2 max-w-[520px] space-y-1.5" aria-hidden="true">
                {([["Worst case", q.worst, "#ffffff"], ["Quietest 1 in 10", q.low, "#ffffff"], [`Average ${mins(w)}`, avg, "#a9d6b3"]] as const).map(([t, v, c], i) => (
                  <div key={t} className="grid grid-cols-[124px_minmax(0,1fr)] items-center gap-2 text-[14px]">
                    <span>{t}</span>
                    <span className="flex items-center gap-2">
                      <span className="block h-3.5" style={{ width: `${Math.max(1, Math.min(100, (100 * v) / q.worst)) * 0.8}%`, background: c, opacity: i === 1 ? 0.75 : 1 }} />
                      <span className="fig text-[16px]">{m0(v)}</span>
                    </span>
                  </div>
                ))}
              </div>
              <p className="mt-2 text-[16px]">
                Even the quietest 1 in 10 of these {g.n} player-matches had a hardest {mins(w)} of <strong className="fig whitespace-nowrap text-[19px]">{m0(q.low)} m</strong>, {q.share}% of the worst case{q.low > avg ? <>, still {(q.low / avg).toFixed(1)}× the match average</> : null}; the typical match <strong className="fig whitespace-nowrap text-[19px]">{m0(q.typical)} m</strong>.{" "}
                {q.steady
                  ? "So close to this target was asked in almost every match, not only the hard ones."
                  : "How close a match came varied a lot, so a quiet match says little about the worst case."}
              </p>
              <p className="mt-1 text-[14px] text-chalk-dim">Hardest {mins(w)} of each player-match, across different players and matches, not one player&apos;s own.</p>
            </div>
          </div>
          {/* on a phone the clock comes straight under the pitch, so the first thing to do is in sight */}
          <div className="space-y-4 max-sm:order-first">
            <Clock windows={W} index={wi} onChange={setWi} />
            <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
              <div className="seg-chalk" role="group" aria-label="What to measure">
                {(Object.keys(MET) as M[]).map((m) => <button key={m} aria-pressed={m === metric} onClick={() => setMetric(m)}>{MET[m].short}</button>)}
              </div>
              <Link href={`/check`} className="btn btn-bib">Check a session against it</Link>
            </div>
          </div>
        </div>
        <p className="border-t border-white/25 px-4 py-4 text-[16px] text-chalk-dim sm:px-6">For physios and performance staff clearing a footballer to return. PeakReady measures the hardest stretches of {matches} real A-League matches, for each position and every drill length from 1 to 10 minutes, and checks a rehab or training session against them.</p>
      </div>
    </section>
  );
}
