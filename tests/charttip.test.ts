import { describe, expect, it } from "vitest";
import { niceStep, tipShift } from "@/lib/chartScale";

describe("curve chart tooltip", () => {
  it("anchors the tooltip so it stays inside the chart", () => {
    expect(tipShift(0.1)).toBe("0%");
    expect(tipShift(0.5)).toBe("-50%");
    expect(tipShift(0.95)).toBe("-100%");
  });
  it("picks round axis steps", () => {
    expect(niceStep(43)).toBe(50);
    expect(niceStep(0.18)).toBe(0.2);
  });
});
