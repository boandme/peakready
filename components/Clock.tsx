"use client";
/** The match clock: a slider over the window lengths (1, 2, 3, 4, 5, 6, 8, 10 minutes), on grass. */
export function Clock({ windows, index, onChange, id = "clock", label = "Match clock: how long a stretch" }: {
  windows: number[]; index: number; onChange: (i: number) => void; id?: string; label?: string;
}) {
  const w = windows[index];
  return (
    <div>
      <label htmlFor={id} className="flex items-baseline justify-between gap-3 font-semibold">
        <span>{label}</span><span className="num text-[30px]">{w} min</span>
      </label>
      <input id={id} type="range" className="clock mt-1" min={0} max={windows.length - 1} step={1} value={index}
        onChange={(e) => onChange(Number(e.target.value))} aria-valuetext={`${w} ${w === 1 ? "minute" : "minutes"}`} />
      <div className="relative h-5 text-[13px] text-chalk-dim" aria-hidden="true">
        {windows.map((x, i) => <span key={x} className="fig absolute -translate-x-1/2" style={{ left: `calc(15px + ${i / (windows.length - 1)} * (100% - 30px))` }}>{x}</span>)}
      </div>
    </div>
  );
}
