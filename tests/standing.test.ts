import { describe, expect, it } from "vitest";
import normsJson from "@/data/norms.json";
import type { Norms } from "@/lib/mdp";
import { standing } from "@/lib/pitch";

const norms = normsJson as unknown as Norms;
const p = { p10: 10, p25: 20, p50: 30, p75: 40, p90: 50 };

describe("where a session stands among the match peaks", () => {
  it("reads the band between the stored percentiles", () => {
    expect(standing(5, p)?.words).toBe("fewer than 10 in 100");
    expect(standing(10, p)?.words).toBe("10 to 25 in 100");
    expect(standing(29.9, p)?.words).toBe("25 to 50 in 100");
    expect(standing(35, p)?.words).toBe("50 to 75 in 100");
    expect(standing(45, p)?.words).toBe("75 to 90 in 100");
    expect(standing(50, p)?.words).toBe("at least 90 in 100");
    expect(standing(null, p)).toBeNull();
  });
  it("a full back's typical 3-minute peak of running sits at 50 to 75", () => {
    const d = norms.groups["Full Back"].metrics.dist["3"];
    expect(standing(d.p50, d)).toMatchObject({ from: 50, to: 75 });
    expect(standing(d.p90, d)?.from).toBe(90);
  });
});
