import { describe, expect, it } from "vitest";
import normsJson from "@/data/norms.json";
import type { Norms } from "@/lib/mdp";
import { quietest } from "@/lib/pitch";

const norms = normsJson as unknown as Norms;
const POS = ["Central Defender", "Full Back", "Midfield", "Wide Attacker", "Center Forward"];

describe("the quietest 1 in 10 matches against the worst case", () => {
  it("reads the stored percentiles: a full back's hardest 3 minutes of running", () => {
    const q = quietest(norms.groups["Full Back"].metrics.dist["3"], 3);
    expect(Math.round(q.worst)).toBe(520); // the number on the home page
    expect(Math.round(q.low)).toBe(447);
    expect(q.share).toBe(86);
    expect(q.steady).toBe(true);
  });
  it("finds distance close to the worst case in nearly every match, sprinting not, for every position and clock", () => {
    for (const p of POS) for (const w of norms.windows) {
      expect(quietest(norms.groups[p].metrics.dist[String(w)], w).steady).toBe(true);
      expect(quietest(norms.groups[p].metrics.spr[String(w)], w).steady).toBe(false);
      expect(quietest(norms.groups[p].metrics.hsr[String(w)], w).steady).toBe(false);
    }
  });
  it("never reports a share above 100 or for nothing", () => {
    expect(quietest({ p10: 0, p50: 0, p90: 0 }, 3).share).toBe(0);
    for (const p of POS) for (const w of norms.windows) expect(quietest(norms.groups[p].metrics.dist[String(w)], w).share).toBeLessThanOrEqual(100);
  });
});
