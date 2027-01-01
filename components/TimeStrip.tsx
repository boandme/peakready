"use client";
import { useMemo, useRef, useState } from "react";
import { useChartWidth } from "./CurveChart";
import { clockAt } from "@/lib/series";

export type Highlight = { start: number; len: number; label: string; color: string };
type Seg = { label: string; offset: number; v: number[]; det: number[]; half?: string; clock?: number }; // offset = chart second of v[0]; clock = match-clock second of v[0]

const BIN = 5;

/**
 * The match as one full-width strip on grass: speed (5-second means), the two thresholds, the hardest windows and camera coverage.
 * Scrub it by dragging, tapping, or with the slider under it (arrow keys move 5 seconds, Page Up and Down a minute).
 */
export function TimeStrip({ segs, highlights, total, start = 0 }: { segs: Seg[]; highlights: Highlight[]; total: number; start?: number }) {
  const [ref, W] = useChartWidth(1000, 300);
  const narrow = W < 640;
  const H = narrow ? 230 : 280, L = narrow ? 30 : 44, R = 10, T = 30, B = 44;
  const ymax = 36;
  const span = Math.max(1, total - start);
  const x = (s: number) => L + ((s - start) / span) * (W - L - R);
  const y = (kmh: number) => T + (1 - Math.min(kmh, ymax) / ymax) * (H - T - B);
  const { paths, bins } = useMemo(() => {
    const paths: string[] = [];
    const bins: { t: number; v: number | null; det: number }[] = [];
    for (const s of segs) {
      let d = "";
      for (let i = 0; i < s.v.length; i += BIN) {
        const chunk = s.v.slice(i, i + BIN).filter((q) => q >= 0);
        const det = s.det.slice(i, i + BIN);
        const t = s.offset + i;
        const v = chunk.length >= 2 ? (chunk.reduce((a, b) => a + b, 0) / chunk.length) * 3.6 : null;
        bins.push({ t, v, det: det.reduce((a, b) => a + b, 0) / Math.max(1, det.length) / 10 });
        if (v === null) { d += " "; continue; }
        d += `${d.trim() && !d.endsWith(" ") ? "L" : "M"}${x(t).toFixed(1)},${y(v).toFixed(1)}`;
      }
      paths.push(d);
    }
    return { paths, bins };
  }, [segs, W, H]); // eslint-disable-line react-hooks/exhaustive-deps
  const first = bins[0]?.t ?? start;
  const lastT = bins[bins.length - 1]?.t ?? total;
  const [t, setT] = useState<number>(() => highlights[highlights.length - 1]?.start ?? first);
  const near = (q: number) => { let b = bins[0]; for (const c of bins) if (Math.abs(c.t - q) < Math.abs(b.t - q)) b = c; return b; };
  const cur = bins.length ? near(t) : null;
  const inside = highlights.filter((h) => cur && cur.t >= h.start && cur.t < h.start + h.len);
  const svg = useRef<SVGSVGElement>(null);
  const drag = useRef(false);
  const fromPointer = (e: React.PointerEvent) => {
    const r = svg.current!.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    setT(Math.round(Math.min(lastT, Math.max(first, start + ((px - L) / (W - L - R)) * span)) / BIN) * BIN);
  };
  const readout = cur ? `${clockAt(segs, cur.t)} · ${cur.v === null ? "not tracked" : `${cur.v.toFixed(1)} km/h`} · ${Math.round(cur.det * 100)}% on camera` : "";
  const gap = (a: Seg, b: Seg) => (x(b.offset) + x(a.offset + a.v.length)) / 2;
  return (
    <figure ref={ref as React.RefObject<HTMLElement>} className="bg-grass text-white">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-1 px-4 pt-4 sm:px-6" aria-hidden="true">
        <p className="num text-[44px] sm:text-[60px]">{cur ? clockAt(segs, cur.t).replace(/^.*, /, "") : ""}</p>
        <p className="pb-1 text-[17px] font-semibold">{cur ? `${clockAt(segs, cur.t).replace(/, .*$/, "")} · ${cur.v === null ? "not tracked" : `${cur.v.toFixed(1)} km/h`} · ${Math.round(cur.det * 100)}% on camera` : ""}{inside.length ? ` · inside the ${inside.map((h) => h.label.toLowerCase()).join(" and the ")}` : ""}</p>
      </div>
      <svg ref={svg} viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full touch-none select-none" role="img" aria-label="Speed through the match with the hardest windows marked. Use the slider below to move through it."
        onPointerDown={(e) => { drag.current = true; (e.target as Element).setPointerCapture?.(e.pointerId); fromPointer(e); }}
        onPointerMove={(e) => { if (drag.current) fromPointer(e); }} onPointerUp={() => { drag.current = false; }} onPointerCancel={() => { drag.current = false; }}>
        {[0, 10, 20, 30].map((v) => (
          <g key={v}><line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="#fff" strokeOpacity={0.14} /><text x={L - 6} y={y(v) + 4} textAnchor="end" fontSize="13" fill="#cfe3d3">{v}</text></g>
        ))}
        <text x={4} y={T - 12} fontSize="13" fill="#cfe3d3">km/h</text>
        {highlights.map((h, k) => (
          <g key={h.label}>
            <rect x={x(h.start)} y={T} width={Math.max(3, x(h.start + h.len) - x(h.start))} height={H - T - B} fill="#fff" opacity={k ? 0.34 : 0.14} />
            <rect x={x(h.start)} y={T - (k ? 8 : 4)} width={Math.max(3, x(h.start + h.len) - x(h.start))} height={k ? 6 : 3} fill="#fff" />
          </g>
        ))}
        <line x1={L} x2={W - R} y1={y(19.8)} y2={y(19.8)} stroke="#fff" strokeDasharray="5 4" strokeOpacity={0.8} />
        <line x1={L} x2={W - R} y1={y(25.2)} y2={y(25.2)} stroke="#fff" strokeDasharray="2 3" strokeOpacity={0.8} />
        {paths.map((d, i) => <path key={i} d={d} fill="none" stroke="#fff" strokeWidth={1.4} strokeLinejoin="round" />)}
        <text x={W - R - 4} y={y(19.8) - 6} textAnchor="end" fontSize="13" fill="#fff" stroke="#1d5e2f" strokeWidth={4} paintOrder="stroke">19.8 high-speed</text>
        <text x={W - R - 4} y={y(25.2) - 6} textAnchor="end" fontSize="13" fill="#fff" stroke="#1d5e2f" strokeWidth={4} paintOrder="stroke">25.2 sprint</text>
        {/* camera coverage strip */}
        {bins.map((b, i) => <rect key={i} x={x(b.t)} y={H - B + 8} width={Math.max(0.6, x(Math.min(b.t + BIN, total)) - x(b.t))} height={9} fill="#fff" opacity={0.08 + 0.92 * b.det} />)}
        {segs.map((s, i) => <text key={s.label} x={i ? gap(segs[i - 1], s) + 4 : L} y={H - 8} fontSize="13" fill="#cfe3d3">{narrow ? s.half ?? s.label : s.label}</text>)}
        {segs.slice(1).map((s, i) => <line key={s.label} x1={gap(segs[i], s)} x2={gap(segs[i], s)} y1={T - 10} y2={H - B + 18} stroke="#fff" strokeOpacity={0.5} />)}
        {cur && <g><line x1={x(cur.t)} x2={x(cur.t)} y1={T - 12} y2={H - B + 18} stroke="#ff7a1a" strokeWidth={3} />{cur.v !== null && <circle cx={x(cur.t)} cy={y(cur.v)} r={6} fill="#ff7a1a" stroke="#fff" strokeWidth={2} />}</g>}
      </svg>
      <div className="px-4 pb-4 sm:px-6">
        <label htmlFor="scrub" className="sr-only">Move through the match</label>
        <input id="scrub" type="range" className="clock" min={first} max={lastT} step={BIN} value={cur?.t ?? first} onChange={(e) => setT(Number(e.target.value))} aria-valuetext={readout} />
        <figcaption className="text-[14px] text-chalk-dim">
          Drag along the strip or use the slider. Each point is a 5-second mean, so the line peaks below the 1-second top speed. Dashed lines: 19.8 km/h high-speed running and 25.2 km/h sprinting.
          {highlights.length > 0 && ` Light band: ${highlights[0].label.toLowerCase()}. Brighter band with a thick bar: ${highlights[highlights.length - 1].label.toLowerCase()}.`} Strip along the bottom: camera coverage (bright = player on screen, dim = position extrapolated).
        </figcaption>
      </div>
    </figure>
  );
}
