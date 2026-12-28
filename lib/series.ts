import { BASE_PATH } from "@/lib/api-client";
export type MatchSeries = { period: number; start: number; v: number[]; det: number[]; acc: number[] };
export type MatchPlayer = { id: number; name: string; short: string; team: string; group: string; acr: string; minutes: number; series: MatchSeries[] };
export type MatchFile = { id: number; date: string; home: string; away: string; score: [number, number]; players: MatchPlayer[] };

const cache = new Map<number, Promise<MatchFile>>();
export function loadMatch(id: number): Promise<MatchFile> {
  if (!cache.has(id)) cache.set(id, fetch(`${BASE_PATH}/data/matches/${id}.json`).then((r) => { if (!r.ok) throw new Error("Match data not found."); return r.json(); }));
  return cache.get(id)!;
}

/** Join a player's periods into one 1 Hz series (m/s), with a 5-minute untracked gap at half-time so no window spans it. */
export async function loadPlayerSeries(matchId: number, playerId: number): Promise<number[]> {
  const m = await loadMatch(matchId);
  const p = m.players.find((x) => x.id === playerId);
  if (!p) throw new Error("Player not found in that match.");
  const out: number[] = [];
  p.series.forEach((s, i) => {
    if (i) for (let k = 0; k < 300; k++) out.push(-1);
    for (const x of s.v) out.push(x < 0 ? -1 : x / 10);
  });
  return out;
}

/** "2nd half, 57:30": the match clock (2nd half from 45:00) at chart second t, from the segment that holds it. */
export function clockAt(segs: { offset: number; half?: string; clock?: number }[], t: number): string {
  const seg = [...segs].reverse().find((s) => t >= s.offset) ?? segs[0];
  if (!seg || seg.clock === undefined) return `Minute ${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
  const c = Math.max(0, seg.clock + (t - seg.offset));
  return `${seg.half ? seg.half + ", " : ""}${Math.floor(c / 60)}:${String(Math.floor(c % 60)).padStart(2, "0")}`;
}
