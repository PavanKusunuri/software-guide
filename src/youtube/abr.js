// A simple adaptive-bitrate player. YouTube's real selection logic is not published.
export const LADDER = [
  ['144p', 0.1], ['240p', 0.25], ['360p', 0.6], ['480p', 1.1], ['720p', 2.5], ['1080p', 4.5], ['1440p', 9], ['2160p', 18],
];
const MAX_BUFFER = 30;
const FIXED = 5; // 1080p

export const createPlayer = () => ({ buffer: 0, estimate: 1, rung: 2, playing: false, stalls: 0, stalledFor: 0, played: 0, bits: 0, net: [], pick: [] });

export function choose(player) {
  const budget = player.estimate * 0.75;
  let rung = 0;
  LADDER.forEach(([, mbps], i) => { if (mbps <= budget) rung = i; });
  if (player.buffer < 6 && rung > 0) rung -= 1; // nearly empty: be careful
  return Math.min(rung, player.rung + 1); // step up gently, drop at once
}

// advance one second of wall-clock time with `mbps` of network available
export function step(player, mbps, adaptive) {
  const p = { ...player };
  p.rung = adaptive ? choose(p) : FIXED;
  const bitrate = LADDER[p.rung][1];
  if (p.buffer < MAX_BUFFER) p.buffer = Math.min(MAX_BUFFER, p.buffer + mbps / bitrate);
  p.estimate = p.estimate * 0.6 + mbps * 0.4;

  const need = p.playing ? 1 : 2; // wait for two seconds of video before (re)starting
  if (p.buffer >= need) {
    p.playing = true;
    p.buffer -= 1;
    p.played += 1;
    p.bits += bitrate;
  } else {
    if (p.playing) p.stalls += 1;
    p.playing = false;
    if (p.played > 0) p.stalledFor += 1;
  }
  p.net = [...p.net.slice(-59), mbps];
  p.pick = [...p.pick.slice(-59), bitrate];
  return p;
}
