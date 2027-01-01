"use client";
import Link from "next/link";
import { useState } from "react";
import normsJson from "@/data/norms.json";
import type { Norms } from "@/lib/mdp";
import { lengthsPhrase, SPOTS } from "@/lib/pitch";
import { Pitch, useUpright } from "@/components/Pitch";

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
  const name = SPOTS[group].name.toLowerCase();
  const m0 = (v: number) => Math.round(v).toLocaleString("en-US");
  const key = `${group}-${w}-${metric}`;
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
          </div>
          <div className="space-y-4">
            <div>
              <label htmlFor="clock" className="flex items-baseline justify-between gap-3 font-semibold">
                <span>Match clock: how long a stretch</span><span className="num text-[30px]">{w} min</span>
              </label>
              <input id="clock" type="range" className="clock mt-1" min={0} max={W.length - 1} step={1} value={wi}
                onChange={(e) => setWi(Number(e.target.value))} aria-valuetext={`${w} ${w === 1 ? "minute" : "minutes"}`} />
              <div className="relative h-5 text-[13px] text-chalk-dim" aria-hidden="true">
                {W.map((x, i) => <span key={x} className="fig absolute -translate-x-1/2" style={{ left: `calc(15px + ${(i / (W.length - 1))} * (100% - 30px))` }}>{x}</span>)}
              </div>
            </div>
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
