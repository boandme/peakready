/** PeakReady mark: a pitch from above in chalk, with one orange run along it. */
export function Logo({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={Math.round(size * 0.68)} viewBox="0 0 44 30" aria-hidden="true">
      <rect x="1" y="1" width="42" height="28" fill="none" stroke="#fff" strokeWidth="2" />
      <path d="M22 1v28" stroke="#fff" strokeWidth="1.5" />
      <circle cx="22" cy="15" r="5" fill="none" stroke="#fff" strokeWidth="1.5" />
      <path d="M5 22h34" stroke="#ff7a1a" strokeWidth="3" />
    </svg>
  );
}
