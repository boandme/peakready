"use client";
import { BASE_PATH } from "@/lib/api-client";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import normsJson from "@/data/norms.json";
import { peak, type Norms, type Pcts } from "@/lib/mdp";
import { loadMatch, type MatchFile } from "@/lib/series";
import { TimeStrip, type Highlight } from "@/components/TimeStrip";

const norms = normsJson as unknown as Norms;
type IndexMatch = { id: number; home: string; away: string; date: string; score: [number, number]; players: { id: number; short: string; name: string; group: string; team: string; minutes: number; det: number }[] };

/** Rough percentile of a value within a group's P10..P90. */
function pctRank(v: number, p: Pcts): string {
  const pts: [number, number][] = [[p.p10, 10], [p.p25, 25], [p.p50, 50], [p.p75, 75], [p.p90, 90]];
  if (v < p.p10) return "below the 10th percentile";
  if (v >= p.p90) return "at or above the 90th percentile";
  for (let i = 1; i < pts.length; i++) if (v < pts[i][0]) {
    const [a, pa] = pts[i - 1], [b, pb] = pts[i];
    return `about the ${Math.round(pa + ((v - a) / Math.max(1e-9, b - a)) * (pb - pa))}th percentile`;
  }
  return "";
}

/** This match's peak against the position's worst case, as a bar to scale on the tactics board; the words beside it say the same. */
function Gauge({ v, typ, worst }: { v: number; typ: number; worst: number }) {
  const top = Math.max(v, worst) * 1.3, x = (n: number) => 4 + (n / top) * 292;
  return (
    <svg viewBox="0 0 300 33" className="mt-1 block h-auto w-full max-w-md" aria-hidden="true">
      <rect x={4} y={9} width={292} height={10} fill="#e3ece5" />
      <rect x={4} y={9} width={x(v) - 4} height={10} fill="#1d5e2f" />
      <line x1={x(typ)} x2={x(typ)} y1={5} y2={23} stroke="#0f3a1d" strokeWidth={1.5} strokeDasharray="2 2" />
      <line x1={x(worst)} x2={x(worst)} y1={3} y2={25} stroke="#0f3a1d" strokeWidth={2.5} />
      <text x={x(worst) + 3} y={29} fontSize={9} fill="#0f3a1d">worst case</text>
      <text x={x(typ) - 3} y={29} fontSize={9} fill="#0f3a1d" textAnchor="end">typical</text>
    </svg>
  );
}

export default function Explorer() {
  const router = useRouter();
  const [idx, setIdx] = useState<IndexMatch[]>([]);
  const [matchId, setMatchId] = useState<number | null>(null);
  const [playerId, setPlayerId] = useState<number | null>(null);
  const [match, setMatch] = useState<MatchFile | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => { fetch(`${BASE_PATH}/data/index.json`).then((r) => r.json()).then((d: IndexMatch[]) => { setIdx(d); setMatchId(d[0]?.id ?? null); }).catch(() => setErr("Couldn't load the match list.")); }, []);
  useEffect(() => {
    if (!matchId) return;
    setMatch(null);
    loadMatch(matchId).then((m) => {
      setMatch(m);
      const outfield = m.players.filter((p) => p.group !== "Other").sort((a, b) => b.minutes - a.minutes);
      setPlayerId((cur) => (m.players.some((p) => p.id === cur) ? cur : outfield.find((p) => p.group === "Full Back")?.id ?? outfield[0]?.id ?? null));
    }).catch((e) => setErr(e.message));
  }, [matchId]);

  const mi = idx.find((m) => m.id === matchId);
  const player = match?.players.find((p) => p.id === playerId);
  const summary = mi?.players.find((p) => p.id === playerId);

  const view = useMemo(() => {
    if (!player) return null;
    let offset = 0;
    const segs = player.series.map((s, k) => {
      const base = k === 0 ? 0 : offset + 120;
      const half = s.period === 1 ? "1st half" : s.period === 2 ? "2nd half" : `Period ${s.period}`;
      // a player who came on late: say from when, since the axis starts at their first second
      // match clock: the 2nd half starts at 45:00, extra time at 90:00 and 105:00
      const clock = ([0, 0, 2700, 5400, 6300][s.period] ?? 0) + s.start;
      const from = k === 0 && s.start >= 60 ? `, from ${Math.floor(clock / 60)}:${String(Math.floor(clock % 60)).padStart(2, "0")}` : "";
      const seg = { label: half + from, half, clock, offset: base + s.start, v: s.v.map((x) => (x < 0 ? -1 : x / 10)), det: s.det };
      offset = base + s.start + s.v.length;
      return seg;
    });
    const total = offset;
    const best = (w: number, m: "dist" | "hsr") => {
      let b: { value: number; at: number } | null = null;
      segs.forEach((s) => { const p = peak(s.v, w, m); if (p && (!b || p.value > b.value)) b = { value: p.value, at: s.offset + p.start }; });
      return b as { value: number; at: number } | null;
    };
    const h1 = best(1, "hsr"), d5 = best(5, "dist"), d3 = best(3, "dist"), h3 = best(3, "hsr");
    const highlights: Highlight[] = [];
    if (d5) highlights.push({ start: d5.at, len: 300, label: "Hardest 5 min (distance)", color: "#59636e" });
    if (h1) highlights.push({ start: h1.at, len: 60, label: "Hardest 1 min (high-speed)", color: "#c2410c" });
    return { segs, total, h1, d5, d3, h3, highlights };
  }, [player]);

  const g = player && norms.groups[player.group];
  const sendToCheck = () => {
    if (!player || !mi) return;
    try { sessionStorage.setItem("peakready.pick", JSON.stringify({ key: `${mi.id}:${player.id}`, label: `${player.name} (${player.group}, ${player.team}) · ${Math.round(player.minutes)} min · ${mi.home} v ${mi.away}`, matchId: mi.id, playerId: player.id, group: player.group })); } catch { /* storage blocked: the check opens with its first example */ }
    router.push("/check");
  };

  const SUM = summary as unknown as { dist: number; hsr: number; spr: number; top: number; tracked: number } | undefined;
  return (
    <div>
      <section aria-labelledby="ex-h" className="bg-grass-deep px-4 pb-5 pt-5 text-white sm:px-6">
        <h1 id="ex-h" className="text-[30px] sm:text-[40px]">Match explorer</h1>
        <p className="mt-1 max-w-3xl text-[16px] text-chalk-dim">Every outfield player in the {idx.length || 20} matches: speed through the match, their hardest windows, and how much of it the broadcast camera actually saw.</p>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="m" className="font-semibold">Match</label>
            <select id="m" value={matchId ?? ""} onChange={(e) => setMatchId(Number(e.target.value))} className="field mt-1 w-full text-ink">
              {idx.map((m) => <option key={m.id} value={m.id}>{new Date(m.date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })} · {m.home} {m.score[0]}–{m.score[1]} {m.away}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="p" className="font-semibold">Player</label>
            <select id="p" value={playerId ?? ""} onChange={(e) => setPlayerId(Number(e.target.value))} className="field mt-1 w-full text-ink">
              {match?.players.filter((p) => p.group !== "Other").sort((a, b) => a.team.localeCompare(b.team) || b.minutes - a.minutes).map((p) => <option key={p.id} value={p.id}>{p.team} · {p.name} ({p.acr}, {Math.round(p.minutes)} min)</option>)}
            </select>
          </div>
        </div>
      </section>
      {err && <p className="mx-4 mt-4 bg-bad-soft px-4 py-3 text-bad sm:mx-6" role="alert">{err}</p>}
      {!player && !err && <p className="px-4 py-10 text-muted sm:px-6">Loading the match…</p>}

      {player && view && summary && SUM && (
        <>
          <section aria-labelledby="pl-h">
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/25 bg-grass px-4 pt-4 text-white sm:px-6">
              <h2 id="pl-h" className="text-[24px] sm:text-[30px]">{player.name} <span className="text-[17px] font-semibold text-chalk-dim" style={{ fontStretch: "100%" }}>{player.group} · {player.team}</span></h2>
              <button className="btn btn-bib" onClick={sendToCheck}>Use as a session in the readiness check</button>
            </div>
            <TimeStrip key={`${mi?.id}-${player.id}`} segs={view.segs} highlights={view.highlights} total={view.total} start={view.segs[0]?.offset ?? 0} />
          </section>

          <div className="px-4 py-8 sm:px-6">
            <dl className="grid grid-cols-2 gap-x-4 gap-y-6 xl:grid-cols-4">
              {[
                ["Distance", `${SUM.dist.toLocaleString()} m`, `${Math.round(player.minutes)} minute${Math.round(player.minutes) === 1 ? "" : "s"} played`],
                ["High-speed running", `${SUM.hsr} m`, `sprinting ${SUM.spr} m`],
                ["Top speed", `${SUM.top} km/h`, "1-second mean, broadcast tracking"],
                ["On camera", `${Math.round(summary.det * 100)}%`, "of frames; the rest are extrapolated"],
              ].map(([a, b, c], i) => <div key={a} className={`flex flex-col pr-6 xl:pl-6 ${i ? "xl:border-l-2 xl:border-grass" : "xl:pl-0"}`}><dt className="order-2 mt-1 font-semibold">{a}</dt><dd className="num order-1 text-[38px] text-grass sm:text-[52px]">{b}</dd><dd className="order-3 text-[15px] text-muted">{c}</dd></div>)}
            </dl>
            {g && (
              <section className="mt-10 border-t-2 border-grass pt-5">
                <h2 className="text-[22px]">Hardest windows against {player.group.toLowerCase()} norms</h2>
                <ul className="mt-3 space-y-4 text-[16px] tabular">
                  {view.d3 && <li>3-minute distance peak: <strong className="fig text-[21px]">{view.d3.value.toFixed(1)} m/min</strong>, {pctRank(view.d3.value, g.metrics.dist["3"])} (typical {g.metrics.dist["3"].p50.toFixed(1)}, worst case {g.metrics.dist["3"].p90.toFixed(1)}).<Gauge v={view.d3.value} typ={g.metrics.dist["3"].p50} worst={g.metrics.dist["3"].p90} /></li>}
                  {view.h3 && <li>3-minute high-speed peak: <strong className="fig text-[21px]">{view.h3.value.toFixed(1)} m/min</strong>, {pctRank(view.h3.value, g.metrics.hsr["3"])} (typical {g.metrics.hsr["3"].p50.toFixed(1)}, worst case {g.metrics.hsr["3"].p90.toFixed(1)}).<Gauge v={view.h3.value} typ={g.metrics.hsr["3"].p50} worst={g.metrics.hsr["3"].p90} /></li>}
                  {view.h1 && <li>1-minute high-speed peak: <strong className="fig text-[21px]">{view.h1.value.toFixed(1)} m/min</strong>, {pctRank(view.h1.value, g.metrics.hsr["1"])} (typical {g.metrics.hsr["1"].p50.toFixed(1)}, worst case {g.metrics.hsr["1"].p90.toFixed(1)}).<Gauge v={view.h1.value} typ={g.metrics.hsr["1"].p50} worst={g.metrics.hsr["1"].p90} /></li>}
                </ul>
                <p className="mt-3 text-[15px] text-muted">Percentiles rank this match&apos;s hardest window among {player.group.toLowerCase()} player-matches with 60+ tracked minutes. Worst case is the 90th percentile: only 1 in 10 of those matches asked more.</p>
                {SUM.tracked < 60 && <p className="mt-2 text-[15px] text-muted">Under 60 tracked minutes, so this match is not part of the norms.</p>}
              </section>
            )}
          </div>
        </>
      )}
    </div>
  );
}
