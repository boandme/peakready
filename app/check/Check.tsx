"use client";
import { apiFetch, BASE_PATH } from "@/lib/api-client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { METRIC_LABEL, pctOfWorst, type Pcts, type Row } from "@/lib/mdp";
import type { Report } from "@/lib/report";
import { CurveChart } from "@/components/CurveChart";
import { Pitch, useUpright } from "@/components/Pitch";
import { Clock } from "@/components/Clock";
import { pitchGap, quietest, SPOTS, standing } from "@/lib/pitch";
import { loadPlayerSeries } from "@/lib/series";

const GROUPS = ["Central Defender", "Full Back", "Midfield", "Wide Attacker", "Center Forward"];
type IndexPlayer = { id: number; short: string; name: string; team: string; group: string; minutes: number };
type IndexMatch = { id: number; home: string; away: string; date: string; players: IndexPlayer[] };
type Result = { group: string; meta: { unit?: string; hz?: number; rows?: number; warnings: string[] }; report: Report; per90: Record<string, Pcts>; metrics: Record<string, Record<string, Pcts>>; windows: number[]; n: number };
type Example = { key: string; label: string; matchId: number; playerId: number; group: string; kind?: "sub" | "full" };

const STATUS: Record<Row["status"], { short: string; tiny: string; cls: string; fill: number }> = {
  "worst-case": { short: "Worst case reached", tiny: "Worst case", cls: "text-good", fill: 1 },
  typical: { short: "Typical, not worst case", tiny: "Typical", cls: "text-warn", fill: 0.5 },
  below: { short: "Below typical", tiny: "Below", cls: "text-bad", fill: 0 },
  gap: { short: "Not known: tracking gap", tiny: "Not known", cls: "text-muted", fill: -1 },
  "n/a": { short: "Session too short", tiny: "Too short", cls: "text-muted", fill: -1 },
};

/** A small bar that fills to how far the window got: full = worst case, half = typical, empty = below typical. */
function Mark({ fill, cls }: { fill: number; cls: string }) {
  return (
    <svg width="26" height="12" viewBox="0 0 26 12" aria-hidden="true" className={`shrink-0 ${cls}`}>
      <rect x="1" y="1" width="24" height="10" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray={fill < 0 ? "2 2" : undefined} />
      {fill > 0 && <rect x="1" y="1" width={24 * fill} height="10" fill="currentColor" />}
    </svg>
  );
}

export default function Check() {
  const [group, setGroup] = useState("Full Back");
  const [mode, setMode] = useState<"example" | "upload">("example");
  const [examples, setExamples] = useState<Example[]>([]);
  const [exKey, setExKey] = useState("");
  const [file, setFile] = useState<{ name: string; text: string } | null>(null);
  const [res, setRes] = useState<Result | null>(null);
  const [label, setLabel] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch(`${BASE_PATH}/data/index.json`).then((r) => r.json()).then((idx: IndexMatch[]) => {
      const subs: Example[] = [], full: Example[] = [];
      for (const m of idx) for (const p of m.players) {
        if (!GROUPS.includes(p.group)) continue;
        const ex = { key: `${m.id}:${p.id}`, label: `${p.name} (${p.group}, ${p.team}) · ${Math.round(p.minutes)} min · ${m.home} v ${m.away}`, matchId: m.id, playerId: p.id, group: p.group };
        if (p.minutes >= 18 && p.minutes <= 40) subs.push({ ...ex, kind: "sub" }); else if (p.minutes >= 88) full.push({ ...ex, kind: "full" });
      }
      const pick = [...subs.slice(0, 14), ...full.filter((_, i) => i % 9 === 0).slice(0, 10)];
      setExamples(pick);
      // a session handed over from the match explorer
      let h: Example | null = null;
      try {
        const handed = sessionStorage.getItem("peakready.pick");
        if (handed) { sessionStorage.removeItem("peakready.pick"); h = JSON.parse(handed) as Example; }
      } catch { /* storage blocked or a broken value: open with the first example */ }
      if (h) {
        if (!pick.some((e) => e.key === h.key)) setExamples([h, ...pick]);
        setExKey(h.key); setGroup(h.group); void run({ example: h });
      } else if (subs[0]) {
        // open on a result: check the first real substitute appearance straight away
        setExKey(subs[0].key); setGroup(subs[0].group); void run({ example: subs[0] });
      }
    }).catch(() => setErr("Couldn't load the example sessions."));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // after "Check session" the result can start below the fold on a phone: move focus (and the view) to its heading
  const resH = useRef<HTMLHeadingElement>(null);
  const [toResult, setToResult] = useState(0);
  const ansRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!toResult || !res) return;
    // the answer strip above the pitch when there is one, else the written result
    const t = ansRef.current ?? resH.current;
    t?.scrollIntoView({ block: "start" }); t?.focus({ preventScroll: true });
  }, [toResult, res]);

  const run = async (o: { example?: Example; group?: string } = {}) => {
    setErr(null); setBusy(true);
    try {
      let body: Record<string, unknown>;
      let lab: string;
      const ex = o.example ?? examples.find((e) => e.key === exKey);
      const g = o.group ?? o.example?.group ?? group;
      if (o.example || mode === "example") {
        if (!ex) throw new Error("Choose an example session.");
        body = { group: g, v: await loadPlayerSeries(ex.matchId, ex.playerId) };
        lab = ex.label.split(" · ")[0];
      } else {
        if (!file) throw new Error("Choose a CSV file first.");
        body = { group: g, csv: file.text };
        lab = file.name;
      }
      const r = await apiFetch("/api/check", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? "Something went wrong.");
      setRes(j); setLabel(lab);
      if (!o.example && !o.group) setToResult((n) => n + 1);
    } catch (e) { setErr((e as Error).message); setRes(null); }
    setBusy(false);
  };

  const downloadSample = async () => {
    const ex = examples.find((e) => e.key === exKey) ?? examples[0];
    if (!ex) return;
    const v = await loadPlayerSeries(ex.matchId, ex.playerId);
    const lines = ["time_s,speed_m_s"];
    v.forEach((x, i) => { if (x >= 0) lines.push(`${i},${x.toFixed(2)}`); });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/csv" }));
    a.download = `peakready-sample-${ex.playerId}.csv`; a.click();
  };

  const downloadReport = () => {
    if (!res) return;
    const lines = ["metric,window_min,session_m_per_min,typical_peak,worst_case_p90,percent_of_worst_case,status"];
    for (const r of res.report.rows) lines.push([r.metric, r.window, r.value ?? "", r.p50, r.p90, r.ofP90 === null ? "" : pctOfWorst(r.ofP90), r.status].join(","));
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([`# PeakReady readiness check: ${label.replace(/\u00a0/g, " ")} vs ${res.group}\n` + lines.join("\n")], { type: "text/csv" }));
    a.download = "peakready-report.csv"; a.click();
  };
  const rep = res?.report;
  // a session too short for any window: show the message and totals only, not empty tables
  const judged = !!rep && rep.counts.na < rep.rows.length;
  const byMetric = useMemo(() => {
    if (!rep) return null;
    return (["dist", "hsr", "spr"] as const).map((m) => ({ m, rows: rep.rows.filter((r) => r.metric === m) }));
  }, [rep]);

  // what the pitch shows: one metric and one window; a new result opens on its biggest gap
  const up = useUpright();
  const [pm, setPm] = useState<"dist" | "hsr" | "spr">("dist");
  const [pwi, setPwi] = useState(2);
  useEffect(() => {
    if (!rep || !res) return;
    const g0 = [...rep.gaps].sort((a, b) => a.pct - b.pct)[0];
    if (g0) { setPm(g0.metric); setPwi(Math.max(0, res.windows.indexOf(g0.window))); }
  }, [rep, res]);
  const pick = (g: string) => { setGroup(g); if (res) void run({ group: g }); };
  const pw = res?.windows[pwi] ?? 3;
  const pv = rep ? rep.curve[pm][pwi] ?? null : null;
  const pGap = res && rep ? pitchGap(pv, res.metrics[pm][String(pw)].p90, pw) : null;
  const lower = !!rep && pw >= (rep.lowerFrom[pm] ?? Infinity);
  // where the session stands among the match peaks, and whether nearly every match asks for this measure or only some
  const pP = res ? res.metrics[pm][String(pw)] : null;
  const st = pP ? standing(pv, pP) : null;
  const qq = pP ? quietest(pP, pw) : null;
  const PM = { dist: "Distance", hsr: "High-speed", spr: "Sprint" } as const;
  const RUN = { dist: "running", hsr: "high-speed running", spr: "sprinting" } as const;
  const POS = res ? (SPOTS[res.group]?.person ?? res.group.toLowerCase()) : "";
  const m0 = (v: number) => Math.round(v).toLocaleString("en-US");

  return (
    <div>
      <section aria-labelledby="chk-h" className="bg-grass-deep px-4 pb-5 pt-5 text-white sm:px-6 print:hidden">
        <h1 id="chk-h" className="text-[30px] sm:text-[40px]">Readiness check</h1>
        <p className="mt-1 max-w-3xl text-[16px] text-chalk-dim">Lay a rehab, conditioning or training session on the pitch beside what a match asks of that position in its hardest stretch. Upload your own GPS export, or try a real substitute appearance from the data.</p>
        <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,14rem)_minmax(0,1fr)_auto] lg:items-end">
          <div>
            <label htmlFor="pos" className="font-semibold">Position to compare with</label>
            <select id="pos" value={group} onChange={(e) => setGroup(e.target.value)} className="field mt-1 w-full text-ink">
              {GROUPS.map((g) => <option key={g}>{g}</option>)}
            </select>
          </div>
          <div className="min-w-0">
            <div className="seg-chalk mb-2" role="group" aria-label="Session source">
              <button aria-pressed={mode === "example"} onClick={() => setMode("example")}>Real example</button>
              <button aria-pressed={mode === "upload"} onClick={() => setMode("upload")}>Upload CSV</button>
            </div>
            {mode === "example" ? (
              <>
                <label htmlFor="ex" className="sr-only">Example session</label>
                <select id="ex" value={exKey} onChange={(e) => { setExKey(e.target.value); const ex = examples.find((x) => x.key === e.target.value); if (ex) setGroup(ex.group); }} className="field w-full text-ink">
                  {([[undefined, "From the match explorer"], ["sub", "Substitute appearances (18 to 40 minutes)"], ["full", "Full matches"]] as const).map(([k, name]) => {
                    const list = examples.filter((e) => e.kind === k);
                    return list.length ? <optgroup key={name} label={name}>{list.map((e) => <option key={e.key} value={e.key}>{e.label}</option>)}</optgroup> : null;
                  })}
                </select>
              </>
            ) : (
              <div>
                <label htmlFor="csv" className="font-semibold">GPS or tracking export (.csv)</label>
                <input id="csv" type="file" accept=".csv,text/csv,.txt" className="mt-2 block w-full text-[15px] file:mr-3 file:min-h-11 file:cursor-pointer file:border-2 file:border-solid file:border-white file:bg-white file:px-4 file:font-semibold file:text-grass-deep hover:file:underline"
                  onChange={async (e) => { const f = e.target.files?.[0]; if (f) setFile({ name: f.name, text: await f.text() }); }} />
                <p className="mt-1 text-[15px] text-chalk-dim">Columns: time (seconds, milliseconds, mm:ss or hh:mm:ss) and speed (m/s or km/h; say which in the header, such as speed_kmh), or time, x and y in metres. Commas, semicolons or tabs. Any sampling rate. <button className="min-h-11 text-white underline" onClick={downloadSample}>Download a sample file</button></p>
              </div>
            )}
          </div>
          <button className="btn btn-bib px-6 py-2.5" onClick={() => run()} disabled={busy}>{busy ? "Checking…" : "Check session"}</button>
        </div>
      </section>
      {err && <p className="mx-4 mt-4 bg-bad-soft px-4 py-3 text-bad sm:mx-6" role="alert">{err}</p>}

      {res && rep && byMetric && (
        <div aria-live="polite">
          {judged && pGap && (
            <section aria-label="The session on the pitch" className="print:hidden">
              <div ref={ansRef} tabIndex={-1} className="scroll-mt-2 border-b-2 border-white/25 bg-grass-deep px-4 pb-3 pt-1 text-white focus:outline-none sm:px-6">
                <p className="flex flex-wrap items-end gap-x-4 gap-y-0">
                  <span className="num text-[56px] leading-none sm:text-[80px]">{pGap.short === null ? "–" : pGap.short <= 0.5 ? "Reached" : <>{m0(pGap.short)}<span className="text-[0.5em]"> m</span></>}</span>
                  <span className="pb-1 text-[18px] font-semibold leading-snug sm:text-[20px]">{pGap.short !== null && pGap.short > 0.5 ? "short of the worst case" : ""} in the hardest {pw === 1 ? "minute" : `${pw} minutes`} ({PM[pm].toLowerCase()})</span>
                </p>
                {st && qq && (
                  <p className="mt-1 max-w-4xl text-[15px] leading-snug sm:text-[17px]">
                    {lower ? "At least as" : "As"} hard as the hardest {pw === 1 ? "minute" : `${pw} minutes`} of <strong className="fig whitespace-nowrap text-[19px]">{st.words}</strong> {POS} player-matches.
                    {pGap.short !== null && pGap.short > 0.5 && (qq.steady
                      ? <> Nearly every match asks for close to the worst case of {RUN[pm]} (even the quietest 1 in 10 reached {qq.share}%): this gap matters before any match.</>
                      : <> Only some matches ask for this much {RUN[pm]} (the quietest 1 in 10 reached {qq.share}% of the worst case): this gap matters most before a hard match.</>)}
                  </p>
                )}
              </div>
              <div className="bg-grass px-2 pt-3 sm:px-4">
                <Pitch group={res.group} onPick={pick} drawKey={`${label}-${res.group}-${pm}-${pw}`} maxH={up ? "calc(100svh - 380px)" : "calc(100svh - 340px)"}
                  label={`Pitch drawn to scale. ${PM[pm]} in the hardest ${pw} minutes: the ${POS} worst case is ${m0(pGap.target)} m; this session ${pGap.session === null ? "has no value" : `${lower ? "at least " : ""}${m0(pGap.session)} m`}.`}
                  runs={[
                    { metres: pGap.target, color: "#ffffff", width: 1.5, offset: 0, label: `Target ${m0(pGap.target)} m` },
                    ...(pGap.session !== null ? [{ metres: pGap.session, color: "#ff7a1a", width: 1.5, offset: 1.9, label: `Session ${lower ? "≥ " : ""}${m0(pGap.session)} m`, labelColor: "#ffb27a", below: true }] : []),
                  ]} />
                <p className="mx-auto max-w-5xl py-2 text-center text-[14px] text-white">White: the {POS} worst case. Orange: this session. Lines are distances to scale, laid in lengths of a 105 m pitch, not the routes run. Tap a position to compare with it instead.</p>
              </div>
              <div className="grid gap-x-10 gap-y-4 bg-grass-deep px-4 py-5 text-white sm:px-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
                <div>
                  <p className="text-[17px]">This session: <strong className="fig text-[20px]">{pGap.session === null ? "not enough data" : `${lower ? "at least " : ""}${m0(pGap.session)} m`}</strong>. {res.group} worst case: <strong className="fig text-[20px]">{m0(pGap.target)} m</strong>. {lower && pGap.short !== null && pGap.short > 0.5 ? "A lower bound because of tracking gaps, so the real gap may be smaller." : pGap.short !== null ? `The gap is ${pGap.words.replace(/^\d+ m short: /, "")}.` : ""}</p>
                </div>
                <div className="space-y-4">
                  <Clock id="pclock" windows={res.windows} index={pwi} onChange={setPwi} label="Window on the pitch" />
                  <div className="seg-chalk" role="group" aria-label="What the pitch shows">
                    {(["dist", "hsr", "spr"] as const).map((m) => <button key={m} aria-pressed={m === pm} onClick={() => setPm(m)}>{PM[m]}</button>)}
                  </div>
                </div>
              </div>
            </section>
          )}

          <div className="space-y-8 px-4 py-8 sm:px-6">
          <section className="border-t-2 border-grass pt-5">
            <p className="mb-2 hidden text-[13px] print:block">PeakReady readiness check, printed {new Date().toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" })}. Conditioning targets only; clearance to play is the medical team&apos;s decision.</p>
            <h2 ref={resH} tabIndex={-1} className="scroll-mt-4 text-[17px] font-semibold text-muted focus:outline-none" style={{ fontStretch: "100%" }}>{label} against {res.group.toLowerCase()} match peaks ({res.n} <span className="whitespace-nowrap">player-matches</span>)</h2>
            <p className="mt-2 max-w-5xl text-[26px] font-extrabold leading-tight sm:text-[32px]" style={{ fontStretch: "112%" }}>{rep.headline}</p>
            {rep.next && <p className="mt-2 max-w-4xl text-lg">{rep.next}</p>}
            <p className="no-print mt-2 text-[16px]"><Link className="font-semibold underline" href={`/plan?group=${encodeURIComponent(group)}`}>Plan the next session for a {group.toLowerCase()}</Link>: what each drill length must hold, and how many sessions it takes to trust it.</p>
            {judged && <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-[16px] print:mt-1 print:gap-x-3 print:text-[12px]">
              <li className={`flex items-center gap-2 ${STATUS["worst-case"].cls}`}><Mark fill={1} cls="" /><span><strong className="fig text-[22px]">{rep.counts.worst}</strong> reached worst case</span></li>
              <li className={`flex items-center gap-2 ${STATUS.typical.cls}`}><Mark fill={0.5} cls="" /><span><strong className="fig text-[22px]">{rep.counts.typical}</strong> typical, not worst case</span></li>
              <li className={`flex items-center gap-2 ${STATUS.below.cls}`}><Mark fill={0} cls="" /><span><strong className="fig text-[22px]">{rep.counts.below}</strong> below typical</span></li>
              {rep.counts.gap > 0 && <li className="flex items-center gap-2 text-muted"><Mark fill={-1} cls="" /><span><strong className="fig text-[22px]">{rep.counts.gap}</strong> not known (tracking gaps)</span></li>}
              {rep.counts.na > 0 && <li className="flex items-center gap-2 text-muted"><Mark fill={-1} cls="" /><span><strong className="fig text-[22px]">{rep.counts.na}</strong> too long for this session</span></li>}
            </ul>}
            <p className="mt-3 text-[15px] text-muted tabular">Session: {rep.minutes.toFixed(1)} tracked minutes · {Math.round(rep.totals.dist).toLocaleString("en-US")} m total · {Math.round(rep.totals.hsr).toLocaleString("en-US")} m above 19.8 km/h · {Math.round(rep.totals.spr).toLocaleString("en-US")} m above 25.2 km/h · top speed {rep.totals.topKmh.toFixed(1)} km/h (1-second mean).
              {" "}A typical {res.group.toLowerCase()} match per 90 minutes: {Math.round(res.per90.dist.p50).toLocaleString("en-US")} m total, {Math.round(res.per90.hsr.p50)} m above 19.8 km/h and {Math.round(res.per90.spr.p50)} m above 25.2 km/h.</p>
            {judged && <div className="mt-3 flex flex-wrap gap-2">
              <button className="btn btn-ghost text-[15px]" onClick={downloadReport}>Download results (CSV)</button>
              <button className="btn btn-ghost text-[15px]" onClick={() => window.print()}>Print</button>
            </div>}
            <details className="mt-3 text-[15px] text-muted print:hidden">
              <summary className="min-h-11 cursor-pointer py-2 font-semibold text-ink">How to read this</summary>
              <p className="mt-1">For each window length, PeakReady finds the hardest stretch of the session and divides the metres covered by the minutes, giving metres per minute (m/min). It does the same for every match in the data. <strong>Typical peak</strong> is what the median player-match reached in its hardest window of that length; <strong>worst case</strong> is what the hardest 10% of matches reached. A returning player who has met worst case in training has already done the most intense running a match is likely to ask of them. On the pitch, the same two numbers are multiplied by the minutes and drawn as metres.</p>
            </details>
            {[...res.meta.warnings, ...rep.notes].map((w) => <p key={w} className="mt-2 border-2 border-warn bg-warn-soft px-3 py-2 text-[15px] text-warn print:mt-1 print:px-2 print:py-1 print:text-[12px]">{w}</p>)}
          </section>

          {judged && byMetric.map(({ m, rows }) => (
            <section key={m} className="grid min-w-0 gap-5 border-t-2 border-grass pt-5 xl:grid-cols-[1.25fr_1fr] xl:items-start print:block">
              <div className="min-w-0">
                <h2 className="text-[22px]">{METRIC_LABEL[m]}</h2>
                <div className="print:hidden"><CurveChart windows={res.windows} band={res.windows.map((w) => res.metrics[m][String(w)])} session={rep.curve[m]} lowerFrom={rep.lowerFrom[m]} unit="m/min" title={`${METRIC_LABEL[m]}: session against ${res.group} match peaks`} height={250} /></div>
              </div>
              <div className="min-w-0">
                <table className="w-full text-left text-[15px] max-[359px]:text-[13px]">
                  <caption className="sr-only">{METRIC_LABEL[m]}: session peak against worst case, by window</caption>
                  <thead><tr className="border-b-2 border-grass"><th className="py-1 pr-2 font-semibold">Window</th><th className="whitespace-nowrap py-1 pr-2 text-right font-semibold"><span className="mr-1 inline-block h-[3px] w-4 bg-session align-middle" aria-hidden="true" />Session</th><th className="whitespace-nowrap py-1 pr-2 text-right font-semibold">Worst case</th><th className="py-1 font-semibold">Status</th></tr></thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr key={r.window} className="border-b border-line">
                        <td className="fig py-1.5 pr-2 text-[18px] print:py-0.5">{r.window} min</td>
                        <td className="fig py-1.5 pr-2 text-right text-[18px]">{r.value === null ? "–" : r.window >= (rep.lowerFrom[m] ?? Infinity) ? <><span aria-hidden="true">≥</span><span className="sr-only">at least </span>{r.value.toFixed(1)}</> : r.value.toFixed(1)}</td>
                        <td className="fig py-1.5 pr-2 text-right text-[18px]">{r.p90.toFixed(1)}{r.ofP90 === null ? "" : <span className="ml-1 font-normal text-muted" style={{ fontFamily: "var(--font-sans)", fontSize: 14 }}>({pctOfWorst(r.ofP90)}%)</span>}</td>
                        <td className={`py-1.5 ${STATUS[r.status].cls}`}><span className="flex items-center gap-2"><Mark fill={STATUS[r.status].fill} cls="" /><span className="sm:hidden">{STATUS[r.status].tiny}</span><span className="hidden sm:inline">{STATUS[r.status].short}</span></span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {rep.lowerFrom[m] !== undefined && <p className="mt-1 text-[14px] text-muted">≥ from {rep.lowerFrom[m]} minutes: a lower bound, because of tracking gaps (see the note above). The player may have done more, so below worst case the status is not known.</p>}
              </div>
            </section>
          ))}
          <p className="text-[15px] text-muted">Worst case is the 90th percentile of {res.group.toLowerCase()} match peaks for that window. These are conditioning exposure targets from broadcast tracking; GPS units and systems measure speed differently, so compare with a player&apos;s own pre-injury data when you have it. Clearance to play stays with the medical team.</p>
          </div>
        </div>
      )}
    </div>
  );
}
