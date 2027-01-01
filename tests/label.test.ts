import { describe, expect, it } from "vitest";
import { placeLabel, type Box } from "@/lib/pitch";

const view: Box = { x1: -5, y1: -5, x2: 73, y2: 110 };
const hits = (a: Box, b: Box) => a.x1 < b.x2 && b.x1 < a.x2 && a.y1 < b.y2 && b.y1 < a.y2;

describe("run-end labels", () => {
  it("keeps the preferred spot when nothing is in the way", () => {
    const a = placeLabel(10, 50, 15, 3.4, { end: false, below: false }, [], view);
    expect(a.end).toBe(false);
    expect(a.ty).toBeLessThan(50);
  });
  it("moves off a position button", () => {
    const btn: Box = { x1: 14, y1: 40, x2: 26, y2: 52 };
    const a = placeLabel(8, 50, 16, 3.4, { end: false, below: false }, [btn], view);
    expect(hits(a.box, btn)).toBe(false);
  });
  it("keeps clear of an earlier label and stays on the drawing", () => {
    const first = placeLabel(8, 50, 16, 3.4, { end: false, below: false }, [], view);
    const second = placeLabel(8, 50, 16, 3.4, { end: false, below: true }, [first.box], view);
    expect(hits(first.box, second.box)).toBe(false);
    const edge = placeLabel(70, 50, 16, 3.4, { end: false, below: false }, [], view);
    expect(edge.box.x2).toBeLessThanOrEqual(view.x2);
  });
});

describe("run-end labels and lines", () => {
  it("steps off a drawn line when there is room, but never onto a button", () => {
    const line: Box = { x1: 0, y1: 47, x2: 60, y2: 48.5 };
    const a = placeLabel(8, 50, 16, 3.4, { end: false, below: false }, [], view, [line]);
    expect(hits(a.box, line)).toBe(false);
    const btn: Box = { x1: 0, y1: 30, x2: 73, y2: 70 };
    const b = placeLabel(8, 50, 16, 3.4, { end: false, below: false }, [btn], view, [{ x1: 0, y1: 0, x2: 73, y2: 110 }]);
    expect(hits(b.box, btn)).toBe(false);
  });
});
