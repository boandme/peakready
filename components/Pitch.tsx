"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { lanes, PITCH, placeLabel, SPOTS, type Box } from "@/lib/pitch";

export type Run = { metres: number; color: string; width: number; offset: number; label?: string; labelColor?: string; below?: boolean };

const M = 5; // run-off around the lines, metres
const GROUPS = ["Central Defender", "Full Back", "Midfield", "Wide Attacker", "Center Forward"];

/** Phones hold the pitch upright (own goal at the bottom), so it fills the screen instead of a thin strip. */
export function useUpright(query = "(max-width: 639px)") {
  const [v, setV] = useState(false);
  useEffect(() => {
    const m = window.matchMedia(query);
    const on = () => setV(m.matches);
    on();
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, [query]);
  return v;
}

/**
 * A football pitch from above, drawn to scale in metres (105 x 68), with distances laid on it as lengths of the pitch.
 * The lines are distances to scale, not the routes players ran.
 */
export function Pitch({ runs, group, onPick, drawKey, label, maxH = "calc(100svh - 250px)" }: {
  runs: Run[]; group?: string; onPick?: (g: string) => void; drawKey: string; label: string; maxH?: string;
}) {
  const up = useUpright();
  const vbW = (up ? PITCH.W : PITCH.L) + 2 * M, vbH = (up ? PITCH.L : PITCH.W) + 2 * M;
  // pitch metres (x along the length, y across) to drawing coordinates
  const P = (x: number, y: number): [number, number] => (up ? [y, PITCH.L - x] : [x, y]);
  const pct = ([X, Y]: [number, number]) => ({ left: `${((X + M) / vbW) * 100}%`, top: `${((Y + M) / vbH) * 100}%` });
  const turn = up ? `translate(0 ${PITCH.L}) rotate(-90)` : undefined;
  const chalk = { fill: "none", stroke: "#fff", strokeWidth: 0.32, opacity: 0.9 } as const;
  const bands = 12;
  // the position buttons, measured in drawing units, so run-end labels can keep clear of them
  const wrap = useRef<HTMLDivElement>(null);
  const [btns, setBtns] = useState<Box[]>([]);
  useLayoutEffect(() => {
    const el = wrap.current;
    if (!el || !onPick) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      if (!r.width) return;
      const k = vbW / r.width;
      setBtns(Array.from(el.querySelectorAll<HTMLElement>("[data-spot]")).map((b) => {
        const q = b.getBoundingClientRect();
        return { x1: (q.left - r.left) * k - M - 0.6, y1: (q.top - r.top) * k - M - 0.6, x2: (q.right - r.left) * k - M + 0.6, y2: (q.bottom - r.top) * k - M + 0.6 };
      }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    document.fonts?.ready.then(measure);
    return () => ro.disconnect();
  }, [onPick, group, up, vbW]);
  // lengths are laid from the far touchline inward, away from where the position buttons stand, so a stretch of up to
  // about eight lengths never runs under a button
  const laid = (r: Run) => lanes(r.metres, r.offset).map((l) => ({ ...l, y: PITCH.W - l.y }));
  // every drawn length, as thin boxes in drawing units, so a label does not sit on a line
  const laneBoxes: Box[] = runs.flatMap((r) => laid(r).map((l) => {
    const a = P(Math.min(l.x1, l.x2), l.y - r.width / 2), b = P(Math.max(l.x1, l.x2), l.y + r.width / 2);
    return { x1: Math.min(a[0], b[0]), y1: Math.min(a[1], b[1]), x2: Math.max(a[0], b[0]), y2: Math.max(a[1], b[1]) };
  }));
  const placed: Box[] = [];
  return (
    // never smaller than a size where the position buttons stand apart (short windows, 200% zoom): the page scrolls instead
    <div ref={wrap} className="relative mx-auto" style={{ width: `min(100%, max(${maxH}, ${up ? 420 : 380}px) * ${vbW / vbH})` }}>
      <svg viewBox={`${-M} ${-M} ${vbW} ${vbH}`} className="block h-auto w-full" role="img" aria-label={label}>
        <g transform={turn}>
          {/* mown bands */}
          {Array.from({ length: bands + 2 }, (_, i) => (
            <rect key={i} x={-M + (i * (PITCH.L + 2 * M)) / (bands + 2)} y={-M} width={(PITCH.L + 2 * M) / (bands + 2) + 0.05} height={PITCH.W + 2 * M} fill={i % 2 ? "#23693a" : "#1d5e2f"} />
          ))}
          {/* markings, to IFAB dimensions */}
          <rect x={0} y={0} width={PITCH.L} height={PITCH.W} {...chalk} />
          <path d={`M${PITCH.L / 2} 0V${PITCH.W}`} {...chalk} />
          <circle cx={PITCH.L / 2} cy={PITCH.W / 2} r={9.15} {...chalk} />
          <circle cx={PITCH.L / 2} cy={PITCH.W / 2} r={0.4} fill="#fff" />
          {[0, 1].map((s) => {
            const gx = s ? PITCH.L : 0, d = s ? -1 : 1, cy = PITCH.W / 2;
            return (
              <g key={s}>
                <rect x={s ? gx - 16.5 : 0} y={cy - 20.16} width={16.5} height={40.32} {...chalk} />
                <rect x={s ? gx - 5.5 : 0} y={cy - 9.16} width={5.5} height={18.32} {...chalk} />
                <circle cx={gx + d * 11} cy={cy} r={0.4} fill="#fff" />
                <path d={`M${gx + d * 16.5} ${cy - 7.31} A9.15 9.15 0 0 ${s ? 0 : 1} ${gx + d * 16.5} ${cy + 7.31}`} {...chalk} />
                <rect x={s ? gx : gx - 2} y={cy - 3.66} width={2} height={7.32} {...chalk} />
              </g>
            );
          })}
          {/* the second player of a pair, drawn only, under the lengths so a line is never broken by a dot */}
          {GROUPS.map((g) => {
            const pr = SPOTS[g].pair;
            return pr ? <circle key={g} cx={pr[0]} cy={pr[1]} r={1.4} fill={g === group ? "#ff7a1a" : "#fff"} opacity={0.9} /> : null;
          })}
          {/* the distances, one length at a time */}
          {runs.map((r, j) => {
            let t = 0;
            return laid(r).map((l, k) => {
              const dur = 0.16 * (l.len / PITCH.L);
              const el = <path key={`${drawKey}-${j}-${k}`} className="len" pathLength={1} d={`M${l.x1} ${l.y}H${l.x2}`} stroke={r.color} strokeWidth={r.width} strokeLinecap="butt" fill="none" style={{ animationDelay: `${t}s`, animationDuration: `${dur}s` }} />;
              t += dur;
              return el;
            });
          })}
        </g>
      </svg>
      {onPick && (
        <div role="group" aria-label="Position: choose one on the pitch">
          {GROUPS.map((g) => {
            const s = SPOTS[g], on = g === group;
            return (
              <button key={g} data-spot={g} type="button" aria-pressed={on} onClick={() => onPick(g)} style={pct(P(...s.at))}
                className={`absolute flex min-h-11 min-w-11 -translate-x-1/2 -translate-y-1/2 items-center gap-2 border-2 px-2 py-1 text-left text-[15px] font-bold leading-none hover:underline max-sm:px-1.5 ${on ? "border-white bg-bib text-[#1a0b00]" : "border-white bg-grass-deep text-white hover:bg-white hover:text-grass-deep"}`}>
                <span className="num text-[22px]" aria-hidden="true">{s.abbr}</span>
                <span className={`${on ? "" : "max-md:sr-only"} whitespace-nowrap`} style={{ fontStretch: "90%" }}>{s.name}</span>
              </button>
            );
          })}
        </div>
      )}
      {/* run ends sit above the position buttons so a label is never hidden */}
      <svg viewBox={`${-M} ${-M} ${vbW} ${vbH}`} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
        {/* where each run ends */}
        {runs.map((r, j) => {
          const ls = laid(r);
          const last = ls[ls.length - 1];
          if (!last) return null;
          const [X, Y] = P(last.x2, last.y);
          const fwd = last.x2 > last.x1;
          const anchorEnd = up ? X > PITCH.W / 2 : !fwd;
          return (
            <g key={`end-${drawKey}-${j}`} className="len-end" style={{ animationDelay: `${0.16 * (r.metres / PITCH.L)}s` }}>
              <circle cx={X} cy={Y} r={1.1} fill={r.color} stroke="#0f3a1d" strokeWidth={0.3} />
              {r.label && (() => {
                const fs = up ? 3.4 : 3;
                const w = r.label.length * fs * 0.4 + 1.2; // condensed figures: about half an em a character
                const at = placeLabel(X, Y, w, fs, { end: anchorEnd, below: !!r.below }, [...btns, ...placed], { x1: -M, y1: -M, x2: vbW - M, y2: vbH - M }, laneBoxes);
                placed.push(at.box);
                const { tx, ty } = at;
                return (
                  <g>
                    {/* a label moved clear of a button keeps a thin leader to its dot */}
                    {(Y < at.box.y1 - 0.5 || Y > at.box.y2 + 0.5) && (
                      <path d={`M${X} ${Y}L${at.end ? at.box.x2 : at.box.x1} ${Y < at.box.y1 ? at.box.y1 : at.box.y2}`} stroke={r.labelColor ?? "#fff"} strokeWidth={0.3} />
                    )}
                    {/* a chip behind the label, so it reads over lines and grass alike */}
                    <rect x={at.box.x1} y={at.box.y1} width={w} height={fs * 1.12} fill="#0f3a1d" opacity={0.95} />
                    <text x={tx} y={ty} textAnchor={at.end ? "end" : "start"} fontSize={fs} fontWeight={800} fill={r.labelColor ?? "#fff"} style={{ fontFamily: "var(--font-num)" }}>{r.label}</text>
                  </g>
                );
              })()}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
