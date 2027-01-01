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
 * and stays on the drawing. Falls back to the first spot. Drawing units throughout.
 */
export function placeLabel(X: number, Y: number, w: number, fs: number, prefer: { end: boolean; below: boolean }, avoid: Box[], view: Box) {
  const h = fs * 1.12;
  const spot = (end: boolean, dy: number) => {
    const tx = X + (end ? -1.8 : 1.8), ty = Y + dy;
    const box = { x1: end ? tx - w + 0.6 : tx - 0.6, y1: ty - fs * 0.86, x2: end ? tx + 0.6 : tx + w - 0.6, y2: ty - fs * 0.86 + h };
    return { tx, ty, end, box };
  };
  const up = -fs * 0.45, down = fs * 1.2;
  const dys = prefer.below ? [down, up, down + h, up - h, down + 2 * h, up - 2 * h] : [up, down, up - h, down + h, up - 2 * h, down + 2 * h];
  const cands = [prefer.end, !prefer.end].flatMap((e) => dys.map((dy) => spot(e, dy)));
  const inside = (b: Box) => b.x1 >= view.x1 && b.x2 <= view.x2 && b.y1 >= view.y1 && b.y2 <= view.y2;
  return cands.find((c) => inside(c.box) && !avoid.some((a) => hits(a, c.box))) ?? cands.find((c) => inside(c.box)) ?? cands[0];
}
