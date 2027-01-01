import type { Metadata } from "next";
import v from "@/data/validation.json";
import normsJson from "@/data/norms.json";
import type { Norms } from "@/lib/mdp";

export const metadata: Metadata = { title: "Method and validation · PeakReady" };
const norms = normsJson as unknown as Norms;
import { lengthsPhrase } from "@/lib/pitch";

const GROUPS = ["Central Defender", "Full Back", "Midfield", "Wide Attacker", "Center Forward"] as const;

function Stat({ n, t }: { n: string; t: string }) {
  return <div className="border-t border-white/30 py-4"><p className="num text-[44px] text-white">{n}</p><p className="mt-1 text-[15px] text-chalk-dim">{t}</p></div>;
}

export default function Method() {
  const late = v.lateDecline as Record<string, { n: number; first15: number; last15: number; change: number; hsrFirst15: number; hsrLast15: number }>;
  // one minute of running at each rate, to scale; a narrower drawing on phones so its words stay readable
  const lateFig = (VW: number, cls: string) => (
        <svg key={VW} viewBox={`0 0 ${VW} 236`} className={`block h-auto w-full ${cls}`} role="img" aria-label={`One minute of running at the first-15 and last-15 rates, to scale against a 105 m pitch length. ${GROUPS.filter((g) => late[g]).map((g) => `${g}: ${Number(late[g].first15).toFixed(0)} m, then ${Number(late[g].last15).toFixed(0)} m`).join("; ")}.`}>
          {(() => {
            const X0 = VW < 500 ? 126 : 132, k = (VW - X0 - 48) / 160; // metres to drawing units, 0 to 160 m
            const rows = GROUPS.filter((g) => late[g]);
            return (
              <g>
                <line x1={X0 + 105 * k} x2={X0 + 105 * k} y1={14} y2={rows.length * 42 + 10} stroke="#fff" strokeWidth={1.2} strokeDasharray="4 4" />
                <text x={X0 + 105 * k} y={10} textAnchor="middle" fontSize={12} fill="#fff">one pitch length, 105 m</text>
                {rows.map((g, i) => {
                  const y = 30 + i * 42, a = Number(late[g].first15), b = Number(late[g].last15);
                  return (
                    <g key={g}>
                      <text x={X0 - 10} y={y + 9} textAnchor="end" fontSize={VW < 500 ? 12.5 : 14} fontWeight={700} fill="#fff">{g}</text>
                      <rect x={X0} y={y} width={a * k} height={6} fill="#fff" />
                      <rect x={X0} y={y + 10} width={b * k} height={4} fill="#a9d6b3" />
                      <text x={X0 + a * k + 6} y={y + 7} fontSize={13} fill="#fff" style={{ fontFamily: "var(--font-num)" }}>{a.toFixed(0)} m</text>
                      <text x={X0 + b * k + 6} y={y + 17} fontSize={13} fill="#d6eedc" style={{ fontFamily: "var(--font-num)" }}>{b.toFixed(0)} m</text>
                    </g>
                  );
                })}
              </g>
            );
          })()}
        </svg>
  );
  return (
    <div>
      <section className="bg-grass-deep px-4 pb-6 pt-5 text-white sm:px-6">
        <h1 className="text-[30px] sm:text-[40px]">Method and validation</h1>
        <p className="mt-2 max-w-3xl text-[17px] text-chalk-dim">Everything here can be rebuilt from the public data with two scripts in the repository. Numbers on this page are read from the pipeline&apos;s output, not typed in.</p>
      </section>
      <div className="max-w-4xl px-4 pb-12 sm:px-6">

      <h2 className="mt-10 border-t-2 border-grass pt-5 text-[24px]">Data</h2>
      <p className="mt-2">SkillCorner Open Data (MIT licence): broadcast tracking at 10 frames per second for {v.matches} A-League 2024/25 matches, {v.playerMatches} player-match records. Positions are estimated from the TV picture; when a player is off screen SkillCorner extrapolates their position and marks the frame as not detected. The broadcast tracks a player for about {Math.round(v.trackedShareMedian * 100)}% of their time on the pitch (replays and close-ups cut away). The norms use outfield player-matches with at least {norms.minMinutes} tracked minutes, roughly 80 minutes played: <strong>{v.outfieldFull}</strong> from <strong>{v.players}</strong> players. Goalkeepers are excluded.</p>

      <h2 className="mt-10 border-t-2 border-grass pt-5 text-[24px]">Pipeline</h2>
      <ol className="mt-2 list-decimal space-y-2 pl-5">
        <li><strong>Speed.</strong> Positions are smoothed with a centred 0.5-second moving average inside each continuous run of frames, differentiated, smoothed again over 0.5 s and capped at 11 m/s. Each second keeps its mean speed and how many of its 10 frames were on camera.</li>
        <li><strong>Thresholds.</strong> High-speed running above 19.8 km/h (5.5 m/s), sprinting above 25.2 km/h (7.0 m/s), accelerations above 3 m/s² held for at least 0.5 s.</li>
        <li><strong>Most demanding passages.</strong> For windows of 1, 2, 3, 4, 5, 6, 8 and 10 minutes, a window slides second by second through each half and the highest rate is kept. Broadcasts cut away for replays and close-ups, so a window counts only if at least 75% of its seconds were tracked, and its rate is taken over the tracked seconds.</li>
        <li><strong>Norms.</strong> For each position group and window: 10th, 25th, 50th, 75th and 90th percentiles across player-matches. &quot;Worst case&quot; is the 90th percentile. Per-match power-law fits (peak = a·t<sup>b</sup>, Delaney et al. 2018) summarise the curve.</li>
        <li><strong>Readiness check.</strong> An uploaded session is resampled to 1-second mean speeds and run through the same peak-window code (TypeScript, tested against the Python output to 0.1 m/min).</li>
      </ol>

      <h2 className="mt-10 border-t-2 border-grass pt-5 text-[24px]">Validation</h2>
      <div className="mt-4 grid gap-x-8 bg-grass px-5 py-3 sm:grid-cols-2">
        <Stat n={`r = ${v.vsSkillCornerSeason.dist.r}`} t={`Our distance per minute vs SkillCorner's own season aggregates for the same ${v.vsSkillCornerSeason.players} players (different processing, whole season). High-speed r = ${v.vsSkillCornerSeason.hi.r}, sprint r = ${v.vsSkillCornerSeason.spr.r}.`} />
        <Stat n={`${Math.round((v.vsSkillCornerSeason.dist.medianRatio - 1) * 100)}% / ${Math.round((v.vsSkillCornerSeason.hi.medianRatio - 1) * 100)}% higher`} t="Our distance and high-speed totals run higher than SkillCorner's, likely because rates are taken over tracked seconds, smoothing differs and our threshold is 19.8 rather than 20 km/h. Treat absolute numbers as specific to this pipeline." />
        <Stat n={`R² ${v.powerlawR2Median}`} t={`Median fit of the power law to a player-match's distance curve (10th percentile ${v.powerlawR2P10}). Leaving the 4-minute window out and predicting it from the rest misses by ${v.predict4minMAPE}% on average.`} />
        <Stat n={`${v.reliability.hsr_3.withinCV}% vs ${v.reliability.hsr_3.betweenCV}%`} t={`Same player, different matches: variation in the 3-minute high-speed peak (${v.reliability.hsr_3.players} players with 2+ matches) against variation between players. For 3-minute distance: ${v.reliability.dist_3.withinCV}% vs ${v.reliability.dist_3.betweenCV}%.`} />
      </div>

      <h2 className="mt-10 border-t-2 border-grass pt-5 text-[24px]">Where it does badly</h2>
      <ul className="mt-2 list-disc space-y-2 pl-5">
        <li><strong>Sprint peaks are noisy.</strong> A player&apos;s 1-minute sprint peak varies {v.reliability.spr_1.withinCV}% from match to match, almost as much as it varies between players ({v.reliability.spr_1.betweenCV}%). One match says little about a player&apos;s sprint ceiling; use the position range.</li>
        <li><strong>The camera misses players.</strong> The median player is on screen for {Math.round(v.detectedShareMedian * 100)}% of their time on the pitch; the {Math.round(v.trackedShareMedian * 100)}% tracked above includes the extrapolated frames. Off-camera seconds are far less often at high speed ({v.hsrShareExtrapolated}% of seconds) than on-camera seconds ({v.hsrShareDetected}%). Part of that is real (off-camera players are usually away from the ball) and part is likely extrapolation smoothing, so high-speed peaks may be underestimated.</li>
        <li><strong>The 75% coverage rule matters.</strong> Requiring 90% coverage instead lowers the median 3-minute distance peak by {Math.round((1 - v.coverage90vs75.dist3Ratio) * 100)}% and the 3-minute high-speed peak by {Math.round((1 - v.coverage90vs75.hsr3Ratio) * 100)}%: the hardest passages often include a stoppage the broadcast cut away from.</li>
        <li><strong>One league, {v.matches} matches.</strong> Wide attackers ({norms.groups["Wide Attacker"].n}) and centre forwards ({norms.groups["Center Forward"].n}) have the smallest samples; their 90th percentiles rest on a handful of matches.</li>
        <li><strong>GPS is not broadcast tracking.</strong> Team GPS units sample faster and filter differently, so a session can read high or low against these norms. Use them for the shape and the gaps, and a player&apos;s own pre-injury matches for absolute targets when available.</li>
        <li><strong>No injury outcomes.</strong> The data has no injury records, so PeakReady makes no injury-risk predictions. It gives exposure targets.</li>
      </ul>

      <h2 className="mt-10 border-t-2 border-grass pt-5 text-[24px]">Also in the data: the last 15 minutes</h2>
      <p className="mt-2">Players who played both full halves, distance and high-speed running per minute in the first 15 minutes against the last 15 of regular time:</p>
      {/* one minute of running at each rate, drawn to scale against a pitch length; the table below has the same numbers */}
      <figure className="mt-4 bg-grass px-4 py-4 text-white">
        {[[640, "max-sm:hidden"], [360, "sm:hidden"]].map(([VW, cls]) => lateFig(VW as number, cls as string))}
        <figcaption className="mt-2 text-[15px]">One minute of running, drawn to scale: white, the first 15 minutes; pale green, the last 15. {(() => {
          const loss = GROUPS.filter((g) => late[g]).map((g) => [g, Number(late[g].first15) - Number(late[g].last15)] as const).sort((x, y) => x[1] - y[1]);
          const lo = loss[0], hi = loss[loss.length - 1];
          return `A late minute is ${lo[1].toFixed(0)} m shorter for a ${lo[0].toLowerCase()} and ${hi[1].toFixed(0)} m shorter for a ${hi[0].toLowerCase()}: ${lengthsPhrase(hi[1])}.`;
        })()}</figcaption>
      </figure>
      <table className="mt-3 w-full text-left text-[15px] tabular max-sm:text-[14px]">
        <caption className="sr-only">First 15 vs last 15 minutes</caption>
        <thead><tr className="border-b border-line align-bottom text-muted"><th className="py-2 pr-2 font-semibold">Position</th><th className="pr-3 text-right font-semibold max-sm:hidden">n</th><th className="pr-2 text-right font-semibold">Distance<span className="block text-[13px] font-normal">m/min</span></th><th className="pr-2 text-right font-semibold">Change</th><th className="text-right font-semibold">High-speed<span className="block text-[13px] font-normal">m/min</span></th></tr></thead>
        <tbody>{GROUPS.map((g) => late[g] && <tr key={g} className="border-b border-line/60"><td className="py-1.5 pr-2 leading-tight">{g}<span className="block text-[13px] text-muted sm:hidden">{late[g].n} player-matches</span></td><td className="pr-3 text-right max-sm:hidden">{late[g].n}</td><td className="whitespace-nowrap pr-2 text-right tabular">{Number(late[g].first15).toFixed(1)} → {Number(late[g].last15).toFixed(1)}</td><td className="whitespace-nowrap pr-2 text-right tabular">{Number(late[g].change) < 0 ? "−" : "+"}{Math.abs(Number(late[g].change)).toFixed(1)}%</td><td className="whitespace-nowrap text-right tabular">{Number(late[g].hsrFirst15).toFixed(1)} → {Number(late[g].hsrLast15).toFixed(1)}</td></tr>)}</tbody>
      </table>
      <p className="mt-2 text-[15px] text-muted">Late-match output also reflects game state and tactics, not only fatigue. For return to play it means the worst-case targets should be met again late in a long session, not only when fresh.</p>

      <h2 className="mt-10 border-t-2 border-grass pt-5 text-[24px]">Reproduce</h2>
      {/* wrapped lines get a hanging indent, so a continuation never reads as its own command */}
      <pre tabIndex={0} aria-label="Commands to rebuild the data" className="mt-2 overflow-x-auto whitespace-pre-wrap break-words bg-grass-deep p-4 text-[15px] text-white">{[
        "# for each match id in SkillCorner/opendata data/matches",
        "python3 scripts/process_tracking.py <id>_tracking_extrapolated.jsonl <id>_match.json m<id>.json",
        "python3 scripts/analyze.py <folder with m*.json> aus1league_physicalaggregates_20242025.csv",
      ].map((l) => <span key={l} className="block" style={{ paddingLeft: "2ch", textIndent: "-2ch" }}>{l}</span>)}</pre>

      <h2 className="mt-10 border-t-2 border-grass pt-5 text-[24px]">References</h2>
      <ol className="mt-2 list-decimal space-y-2 pl-5 text-[15px]">
        <li>SkillCorner Open Data. <a className="break-all text-grass underline" href="https://github.com/SkillCorner/opendata">https://github.com/SkillCorner/opendata</a></li>
        <li>Delaney JA, Thornton HR, Rowell AE, Dascombe BJ, Aughey RJ, Duthie GM (2018). Modelling the decrement in running intensity within professional soccer players. Science and Medicine in Football 2(2):86–92. <a className="break-all text-grass underline" href="https://doi.org/10.1080/24733938.2017.1383623">doi:10.1080/24733938.2017.1383623</a></li>
        <li>Taberner M, Allen T, Cohen DD (2019). Progressing rehabilitation after injury: consider the &apos;control-chaos continuum&apos;. British Journal of Sports Medicine 53(18):1132–1136. <a className="break-all text-grass underline" href="https://pmc.ncbi.nlm.nih.gov/articles/PMC6818668/">PMC6818668</a></li>
      </ol>
      </div>
    </div>
  );
}
