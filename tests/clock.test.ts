import { describe, expect, it } from "vitest";
import { clockAt } from "@/lib/series";

// chart seconds run on through both halves with a 120 s gap; the tooltip gives the match clock
const segs = [
  { label: "1st half", half: "1st half", clock: 0, offset: 0, v: [], det: [] },
  { label: "2nd half", half: "2nd half", clock: 2700, offset: 2891 + 120, v: [], det: [] },
];

describe("clockAt", () => {
  it("reads the first half straight", () => expect(clockAt(segs, 750)).toBe("1st half, 12:30"));
  it("starts the second half at 45:00, not at the chart second", () => {
    expect(clockAt(segs, 3011)).toBe("2nd half, 45:00");
    expect(clockAt(segs, 3011 + 750)).toBe("2nd half, 57:30");
  });
  it("gives a late substitute's clock from the half's start", () => {
    const sub = [{ label: "2nd half, from 55:00", half: "2nd half", clock: 2700 + 600, offset: 600, v: [], det: [] }];
    expect(clockAt(sub, 600)).toBe("2nd half, 55:00");
  });
});
