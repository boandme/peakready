/** Keeps the tooltip inside the chart: anchored left near the left edge, right near the right edge, centred between. */
export function tipShift(f: number) {
  return f > 0.65 ? "-100%" : f < 0.35 ? "0%" : "-50%";
}

export function niceStep(raw: number) {
  const p = Math.pow(10, Math.floor(Math.log10(raw)));
  const m = raw / p;
  return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p;
}
