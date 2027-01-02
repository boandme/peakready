/** The pitch drawn to scale (IFAB maximum for international matches, the size most stadiums use). */
export const PITCH = { L: 105, W: 68 } as const;

/** Lanes a distance is laid out in: full lengths of the pitch back and forth, the last one partial. Metres throughout. */
export type Lane = { x1: number; x2: number; y: number; len: number };
export const LANE_GAP = 3.9;
export const LANE_Y0 = 4;

export function lanes(distance: number, offset = 0, gap = LANE_GAP, y0 = LANE_Y0): Lane[] {
  const out: Lane[] = [];
  let left = Math.max(0, distance);
  for (let k = 0; left > 1e-6; k++) {
    const len = Math.min(PITCH.L, left);
    const forward = k % 2 === 0;
    out.push({ x1: forward ? 0 : PITCH.L, x2: forward ? len : PITCH.L - len, y: y0 + k * gap + offset, len });
    left -= len;
  }
  return out;
}

const WORDS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty"];

/** 210 m -> "two full lengths"; 516 m -> "almost five lengths". Rounded to the nearest quarter of a length. */
export function lengthsPhrase(metres: number, L: number = PITCH.L): string {
  const n = metres / L;
  const q = Math.round(n * 4) / 4;
  const whole = Math.floor(q), frac = q - whole;
  const w = (k: number) => WORDS[k] ?? String(k);
  if (q === 0) return "less than an eighth of a length";
  // say when the quarter it is rounded to is not quite reached, or passed
  const pre = n < q - 0.04 ? "almost " : n > q + 0.04 ? "just over " : "";
  let s: string;
  if (whole === 0) s = frac === 0.25 ? "a quarter of a length" : frac === 0.5 ? "half a length" : "three quarters of a length";
  else if (frac === 0) s = `${w(whole)}${pre ? "" : " full"} ${whole === 1 ? "length" : "lengths"}`;
  else if (frac === 0.75) s = `${w(whole)} and three quarter lengths`;
  else s = `${w(whole)} and a ${frac === 0.5 ? "half" : "quarter"} lengths`;
  return pre + s;
}

/** Where each position group stands on the drawing (metres, attacking to the right). A second spot is drawn for the pairs. */
export const SPOTS: Record<string, { at: [number, number]; pair?: [number, number]; abbr: string; name: string; person: string }> = {
  "Central Defender": { at: [20, 27], pair: [20, 41], abbr: "CD", name: "Central defender", person: "central defender" },
  "Full Back": { at: [32, 19], pair: [32, 49], abbr: "FB", name: "Full back", person: "full back" },
  Midfield: { at: [50, 34], abbr: "MF", name: "Midfield", person: "midfielder" },
  "Wide Attacker": { at: [74, 19], pair: [74, 49], abbr: "WA", name: "Wide attacker", person: "wide attacker" },
  "Center Forward": { at: [88, 34], abbr: "CF", name: "Centre forward", person: "centre forward" },
};

/** A session against its target for one window, in metres and in lengths: the gap between the ends of the two lines. */
export function pitchGap(sessionRate: number | null, targetRate: number, minutes: number) {
  const target = targetRate * minutes;
  if (sessionRate === null) return { session: null, target, short: null, words: "not enough tracked data for this window" };
  const session = sessionRate * minutes, short = target - session;
  const words = short <= 0.5
    ? `reached the target${short < -0.5 ? `, ${Math.round(-short)} m past it` : ""}`
    : `${Math.round(short)} m short: ${lengthsPhrase(short)}`;
  return { session, target, short, words };
}

export type Box = { x1: number; y1: number; x2: number; y2: number };
const hits = (a: Box, b: Box) => a.x1 < b.x2 && b.x1 < a.x2 && a.y1 < b.y2 && b.y1 < a.y2;

/**
 * Where a run-end label goes: the first of a few spots beside the end dot that covers no position button and no earlier label
 * and stays on the drawing, nor, if it can, any soft box (a drawn line). Falls back to the first spot. Drawing units throughout.
 */
export function placeLabel(X: number, Y: number, w: number, fs: number, prefer: { end: boolean; below: boolean }, avoid: Box[], view: Box, soft: Box[] = []) {
  const h = fs * 1.12;
  const spot = (end: boolean, dy: number) => {
    const tx = X + (end ? -1.8 : 1.8), ty = Y + dy;
    const box = { x1: end ? tx - w + 0.6 : tx - 0.6, y1: ty - fs * 0.86, x2: end ? tx + 0.6 : tx + w - 0.6, y2: ty - fs * 0.86 + h };
    return { tx, ty, end, box };
  };
  const up = -fs * 0.45, down = fs * 1.2;
  // step away from the end dot, a label height at a time, the preferred side first
  const steps = [0, 1, 2, 3, 4, 5, 6];
  const dys = steps.flatMap((k) => (prefer.below ? [down + k * h, up - k * h] : [up - k * h, down + k * h]));
  const cands = [prefer.end, !prefer.end].flatMap((e) => dys.map((dy) => spot(e, dy)));
  const inside = (b: Box) => b.x1 >= view.x1 && b.x2 <= view.x2 && b.y1 >= view.y1 && b.y2 <= view.y2;
  const clear = (c: (typeof cands)[number], bs: Box[]) => inside(c.box) && !bs.some((a) => hits(a, c.box));
  // the nearest spot clear of everything; else clear of buttons and labels only (soft boxes, such as the lines, may be crossed)
  return cands.find((c) => clear(c, [...avoid, ...soft])) ?? cands.find((c) => clear(c, avoid)) ?? cands.find((c) => inside(c.box)) ?? cands[0];
}

/**
 * How hard the quietest matches still were: the hardest stretch of the 1-in-10 lowest player-matches (p10) against
 * the worst case (p90), for one position, measure and window. Totals in metres. A share of 80% or more means nearly
 * every match asks for close to the worst case; below that, how close a match comes depends on the match.
 * Across player-matches (different players and matches), not the same player from match to match.
 */
export function quietest(p: { p10: number; p50: number; p90: number }, minutes: number) {
  const low = p.p10 * minutes, typical = p.p50 * minutes, worst = p.p90 * minutes;
  const share = worst > 0 ? Math.round((100 * low) / worst) : 0;
  return { low, typical, worst, share, steady: share >= 80 };
}

/**
 * Where one session's hardest stretch stands among the match peaks for the same position, measure and window: how many
 * in 100 player-matches had a hardest stretch no harder, read off the stored percentiles (10, 25, 50, 75, 90), so a band
 * such as "50 to 75". `lower` marks a lower bound (tracking gaps): the session did at least this much.
 */
export function standing(rate: number | null, p: { p10: number; p25: number; p50: number; p75: number; p90: number }) {
  if (rate === null) return null;
  const cuts = [[p.p10, 10], [p.p25, 25], [p.p50, 50], [p.p75, 75], [p.p90, 90]] as const;
  let from = 0;
  for (const [v, k] of cuts) if (rate >= v) from = k;
  const to = from === 90 ? 100 : (cuts.find(([, k]) => k > from)?.[1] ?? 10);
  const words = from === 90 ? "at least 90 in 100" : from === 0 ? "fewer than 10 in 100" : `${from} to ${to} in 100`;
  return { from, to, words };
}
