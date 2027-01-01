import { describe, expect, it } from "vitest";
import { lanes, lengthsPhrase, PITCH } from "@/lib/pitch";

describe("distance laid on the pitch", () => {
  it("lays a distance out in whole lengths, the last one partial, and keeps every metre", () => {
    const ls = lanes(250);
    expect(ls.map((l) => l.len)).toEqual([105, 105, 40]);
    expect(ls.reduce((s, l) => s + l.len, 0)).toBeCloseTo(250, 9);
    // back and forth: the second length runs from the far goal line
    expect(ls[1].x1).toBe(PITCH.L);
    expect(ls[2]).toMatchObject({ x1: 0, x2: 40 });
  });
  it("draws nothing for no distance", () => {
    expect(lanes(0)).toEqual([]);
  });
  it("fits the longest 10-minute worst case (about 1,670 m) inside the pitch width", () => {
    const ls = lanes(1670, 1.6);
    expect(ls.length).toBe(16);
    expect(ls[ls.length - 1].y).toBeLessThan(PITCH.W);
  });
  it("says it in lengths of the pitch", () => {
    expect(lengthsPhrase(210.48)).toBe("two full lengths");
    expect(lengthsPhrase(105)).toBe("one full length");
    expect(lengthsPhrase(516)).toBe("almost five lengths");
    expect(lengthsPhrase(366)).toBe("three and a half lengths");
    expect(lengthsPhrase(52)).toBe("half a length");
    expect(lengthsPhrase(57)).toBe("just over half a length");
    expect(lengthsPhrase(395)).toBe("three and three quarter lengths");
    expect(lengthsPhrase(5)).toBe("less than an eighth of a length");
    expect(lengthsPhrase(131)).toBe("one and a quarter lengths");
  });
});

import { pitchGap } from "@/lib/pitch";
describe("session against target on the pitch", () => {
  it("gives the gap between the two line ends in metres and lengths", () => {
    const g = pitchGap(137.3, 173.3, 3);
    expect(g.target).toBeCloseTo(519.9, 6);
    expect(g.session).toBeCloseTo(411.9, 6);
    expect(g.words).toBe("108 m short: one full length");
  });
  it("says when the target is reached or passed", () => {
    expect(pitchGap(180, 173.3, 3).words).toBe("reached the target, 20 m past it");
    expect(pitchGap(173.3, 173.3, 3).words).toBe("reached the target");
  });
  it("has no line for a window the session could not fill", () => {
    expect(pitchGap(null, 100, 10)).toMatchObject({ session: null, short: null });
  });
});
