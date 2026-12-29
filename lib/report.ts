import { compare, COVER, curve, pctOfWorst, totals, powerLaw, WINDOWS, type GroupNorms, type Row } from "./mdp";

export type Report = {
  minutes: number; curve: ReturnType<typeof curve>; rows: Row[]; totals: ReturnType<typeof totals>;
  counts: { worst: number; typical: number; below: number; gap: number; na: number };
  gaps: { metric: "dist" | "hsr" | "spr"; window: number; value: number; p90: number; pct: number }[];
  fit: { a: number; b: number; r2: number } | null; headline: string; next: string | null; notes: string[];
  /** per metric, the first window whose session value is only a lower bound (tracking gaps) */
  lowerFrom: Partial<Record<"dist" | "hsr" | "spr", number>>;
};

const NAME = { dist: "total distance", hsr: "high-speed running", spr: "sprinting" } as const;

export function buildReport(v: number[], g: GroupNorms, group: string): Report {
  const c = curve(v);
  const rows = compare(c, g);
  const t = totals(v);
  const notes: string[] = [];
  const cut: Partial<Record<"dist" | "hsr" | "spr", number>> = {}; // windows from here on are lower bounds
  for (const m of ["dist", "hsr", "spr"] as const) {
    // With full tracking, the best window of a longer length holds at least the metres of the best shorter one.
    // A clear drop in metres means the busiest stretch sits next to untracked seconds.
    const i = WINDOWS.findIndex((w, k) => k > 0 && c[m][k] !== null && c[m][k - 1] !== null
      && (c[m][k] as number) * w < 0.9 * (c[m][k - 1] as number) * WINDOWS[k - 1]);
    if (i < 0) continue;
    cut[m] = WINDOWS[i];
    const before = Math.round((c[m][i - 1] as number) * WINDOWS[i - 1]), after = Math.round((c[m][i] as number) * WINDOWS[i]);
    notes.push(`${NAME[m][0].toUpperCase()}${NAME[m].slice(1)} drops from ${before} m in the best ${WINDOWS[i - 1]} minutes to ${after} m in the best ${WINDOWS[i]}. A window counts only where at least ${Math.round(COVER * 100)}% of it was tracked, and the busiest stretch sits next to untracked seconds or the end of the data, so ${NAME[m]} from ${WINDOWS[i]} minutes on is a lower bound, left out of the biggest gap: the player may have done more.`);
  }
  // A lower bound that reaches worst case has reached it; below that, the true value could be higher, so its level is not known.
  for (const r of rows) if (r.value !== null && r.window >= (cut[r.metric] ?? Infinity) && r.status !== "worst-case") r.status = "gap";
  const counts = { worst: 0, typical: 0, below: 0, gap: 0, na: 0 };
  for (const r of rows) counts[r.status === "worst-case" ? "worst" : r.status === "typical" ? "typical" : r.status === "below" ? "below" : r.status === "gap" ? "gap" : "na"]++;
  const gaps = (["dist", "hsr", "spr"] as const).map((m) => {
    const rs = rows.filter((r) => r.metric === m && r.value !== null && r.window < (cut[m] ?? Infinity));
    if (!rs.length) return null;
    const worst = rs.reduce((a, b) => ((a.ofP90 ?? 9) <= (b.ofP90 ?? 9) ? a : b));
    return { metric: m, window: worst.window, value: worst.value!, p90: worst.p90, pct: pctOfWorst(worst.ofP90 ?? 0) };
  }).filter((x): x is NonNullable<typeof x> => !!x);
  if (t.minutes < 10) notes.push("This session is shorter than 10 minutes, so the 10-minute window can't be checked.");
  const judged = rows.length - counts.na;
  let headline: string;
  let next: string | null = null;
  if (!judged) headline = "Not enough tracked data to compare. A session needs at least one full minute of speeds.";
  else if (counts.worst === judged) {
    headline = `This session reached the ${group.toLowerCase()} worst case in every window and metric it covers.`;
    next = "On these numbers the player has met match worst case in training. Whether they play is the medical team's decision.";
  }
  else {
    const g0 = [...gaps].sort((a, b) => a.pct - b.pct)[0];
    headline = `Biggest gap: the ${g0.window}-minute peak of ${NAME[g0.metric]} was ${g0.value.toFixed(1)} m/min, ${g0.pct}% of the ${group.toLowerCase()} worst case (${g0.p90.toFixed(1)}).`;
    next = `What to work on: a ${g0.window}-minute block of ${NAME[g0.metric]} at about ${g0.p90.toFixed(1)} m/min (this session: ${g0.value.toFixed(1)}), then check again before full-match minutes.`;
  }
  return { minutes: t.minutes, curve: c, rows, totals: t, counts, gaps, fit: powerLaw(WINDOWS, c.dist), headline, next, notes, lowerFrom: cut };
}
