"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import normsJson from "@/data/norms.json";
import { METRIC_LABEL, METRIC_UNIT, type Metric, type Norms } from "@/lib/mdp";
import { CurveChart } from "@/components/CurveChart";
import { Pitch } from "@/components/Pitch";
import { Clock } from "@/components/Clock";
import { lengthsPhrase, SPOTS } from "@/lib/pitch";

const norms = normsJson as unknown as Norms;
const GROUPS = ["Central Defender", "Full Back", "Midfield", "Wide Attacker", "Center Forward", "All outfield"];
const METRICS: Metric[] = ["dist", "hsr", "spr", "acc"];

/** Two columns (lg and up): the chart card is as tall as the targets table beside it, so the chart gets that height. */
function useWide() {
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const m = window.matchMedia("(min-width: 1024px)");
    const on = () => setWide(m.matches);
    on();
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);
  return wide;
}

export default function Demands() {
  const wide = useWide();
  const [group, setGroup] = useState("Full Back");
  const [metric, setMetric] = useState<Metric>("hsr");
  const g = norms.groups[group];
  const band = norms.windows.map((w) => g.metrics[metric][String(w)]);
  const fmt = (v: number) => (metric === "acc" ? v.toFixed(2) : v.toFixed(1));
  const avg = g.per90[metric].p50 / 90;
  const [wi, setWi] = useState(2);
  const w = norms.windows[wi];
  const onPitch = metric !== "acc";
  const worstM = band[wi].p90 * w, typM = band[wi].p50 * w;
  const pos = SPOTS[group]?.person ?? group.toLowerCase();
  const m0 = (v: number) => Math.round(v).toLocaleString("en-US");
  return (
    <div>
      <section aria-labelledby="dem-h" className="bg-grass-deep px-4 pb-5 pt-5 text-white sm:px-6">
        <h1 id="dem-h" className="text-[30px] sm:text-[40px]">Position demands</h1>
        <p className="mt-1 max-w-3xl text-[16px] text-chalk-dim">The hardest window of each match, for every window length from 1 to 10 minutes. Pick a position on the pitch, or from the list.</p>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="sm:hidden"><label htmlFor="dpos" className="sr-only">Position</label>
            <select id="dpos" value={group} onChange={(e) => setGroup(e.target.value)} className="field w-full text-ink">{GROUPS.map((x) => <option key={x}>{x}</option>)}</select></div>
          <div className="max-sm:hidden"><div className="seg-chalk" role="group" aria-label="Position">
            {GROUPS.map((x) => <button key={x} aria-pressed={x === group} onClick={() => setGroup(x)}>{x}</button>)}
          </div></div>
          <div className="seg-chalk" role="group" aria-label="Metric">
            {METRICS.map((m) => <button key={m} aria-pressed={m === metric} onClick={() => setMetric(m)}>{METRIC_LABEL[m].split(" (")[0]}</button>)}
          </div>
        </div>
      </section>

      {onPitch ? (
        <section aria-label="The demand on the pitch" className="bg-grass text-white">
          <div className="grid items-center gap-x-8 gap-y-4 px-2 py-4 sm:px-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
            <Pitch group={group === "All outfield" ? undefined : group} onPick={setGroup} drawKey={`${group}-${metric}-${w}`} maxH="min(60svh, 520px)"
              label={`Pitch drawn to scale: the ${pos} worst case for ${METRIC_LABEL[metric].toLowerCase()} in the hardest ${w} minutes is ${m0(worstM)} m; typical ${m0(typM)} m.`}
              runs={[{ metres: worstM, color: "#ffffff", width: 1.5, offset: 0, label: `${m0(worstM)} m` }, { metres: typM, color: "#a9d6b3", width: 0.9, offset: 1.75 }]} />
            <div className="space-y-4 px-2" aria-live="polite">
              <p><span className="num text-[72px]">{m0(worstM)}<span className="text-[0.5em]"> m</span></span></p>
              <p className="text-[18px] font-semibold">{METRIC_LABEL[metric]} in the hardest {w === 1 ? "minute" : `${w} minutes`}, worst case for {group === "All outfield" ? "all outfield players" : `a ${pos}`}: {lengthsPhrase(worstM)}.</p>
              <p className="text-[16px] text-chalk-dim">Pale green: the typical match, {m0(typM)} m. Lines are distances to scale in lengths of a 105 m pitch, not the routes run.</p>
              <Clock id="dclock" windows={norms.windows} index={wi} onChange={setWi} label="Window length" />
            </div>
          </div>
        </section>
      ) : (
        <p className="bg-grass px-4 py-4 text-white sm:px-6">Accelerations are counts, not distances, so they are not drawn on the pitch. The chart and table below show them.</p>
      )}

      <div className="grid gap-8 px-4 py-8 sm:px-6 xl:grid-cols-[1.5fr_1fr]">
        <section className="min-w-0 border-t-2 border-grass pt-5">
          <h2 className="text-[22px]">{group}: {METRIC_LABEL[metric]}</h2>
          <p className="text-[15px] text-muted">{g.n} player-matches with 60+ tracked minutes from {g.players} players · peak {METRIC_UNIT[metric]} in the hardest window. The shaded green band is the middle half of player-matches, the solid line the typical peak (median) and the dashed line the worst case (90th percentile).</p>
          <CurveChart windows={norms.windows} band={band} unit={METRIC_UNIT[metric]} title={`${group} ${METRIC_LABEL[metric]} peak by window length`} height={wide ? 400 : 300} />
          {metric === "acc" && <p className="mt-2 bg-warn-soft px-3 py-2 text-[15px] text-warn">Accelerations are rare events (about one every few minutes), so short-window values move in steps and are less reliable than the running metrics.</p>}
        </section>
        <div className="space-y-8">
          <section className="border-t-2 border-grass pt-5">
            <h2 className="text-[22px]">Targets table</h2>
            <p className="mt-1 text-[15px] text-muted">For a drill of a given length, aim for the worst-case figure before a full match. Rates are {metric === "acc" ? "efforts" : "metres"} per minute. Typical is what most matches ask. &ldquo;In the drill&rdquo; is the worst case times the minutes{metric === "acc" ? " (efforts)" : ""}; the <Link className="underline" href={`/plan?group=${encodeURIComponent(group)}`}>next-session plan</Link> adds how sure each figure is.</p>
            <table className="mt-2 w-full text-left text-[15px] tabular">
              <caption className="sr-only">Peak rate by window</caption>
              <thead><tr className="border-b-2 border-grass"><th className="py-1.5 font-semibold">Window</th><th className="font-semibold">Middle half</th><th className="font-semibold">Typical</th><th className="font-semibold">Worst case</th><th className="font-semibold">In the drill</th></tr></thead>
              <tbody>
                {norms.windows.map((x, i) => (
                  <tr key={x} className={`border-b border-line ${i === wi && onPitch ? "bg-brand-soft" : ""}`}><td className="fig py-1.5 text-[18px]">{x} min</td><td>{fmt(band[i].p25)}–{fmt(band[i].p75)}</td><td>{fmt(band[i].p50)}</td><td className="fig text-[18px]">{fmt(band[i].p90)}</td><td>{metric === "acc" ? `${(band[i].p90 * x).toFixed(1)}` : `${Math.round(band[i].p90 * x)} m`}</td></tr>
                ))}
              </tbody>
            </table>
          </section>
          <section className="border-t-2 border-grass pt-5 text-[15px]">
            <h2 className="text-[22px]">Against the match average</h2>
            <p className="mt-1 text-muted">Typical match average: <strong className="text-ink">{fmt(avg)} {METRIC_UNIT[metric]}</strong> ({Number(g.per90[metric].p50.toFixed(metric === "acc" ? 1 : 0)).toLocaleString("en-US")} {metric === "acc" ? "efforts" : "m"} per 90 minutes).</p>
            <p className="mt-1 text-muted">The typical 1-minute peak is <strong className="text-ink">{avg > 0 ? (band[0].p50 / avg).toFixed(1) : "–"}×</strong> the average; the 10-minute peak is <strong className="text-ink">{avg > 0 ? (band[band.length - 1].p50 / avg).toFixed(1) : "–"}×</strong>.</p>
            {metric === "dist" && <p className="mt-1 text-muted">Power law fit (Delaney et al. 2018): peak ≈ {g.powerlaw.a} × minutes<sup>{g.powerlaw.b}</sup> m/min (median of per-match fits).</p>}
          </section>
        </div>
      </div>
    </div>
  );
}
