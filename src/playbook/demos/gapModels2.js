/* Pure logic behind gaps4.jsx. No React here, so src/__tests__/gaps.test.js can check what the lessons claim.
   These are teaching models, not measurements. */

/* latency-throughput: an M/M/c queue (random arrivals, c equal workers). */
export function queueModel(rate, workers, ms) {
  const service = ms / 1000; const capacity = workers / service; const load = rate * service; const busy = load / workers;
  if (rate >= capacity) return { capacity, busy, latency: Infinity, inProgress: Infinity };
  let term = 1; let total = 1;
  for (let k = 1; k < workers; k += 1) { term *= load / k; total += term; }
  const last = (term * load) / workers / (1 - busy);
  const pWait = last / (total + last);
  const latency = ms + (pWait / (capacity - rate)) * 1000;
  return { capacity, busy, latency, inProgress: rate * (latency / 1000) };
}

/* ip-addresses */
export const subnetSize = (prefix) => 2 ** (32 - prefix);
export const isPrivate = (ip) => { const [a, b] = ip.split('.').map(Number); return a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168); };
export const prefixFor = (hosts, reserved = 5) => 32 - Math.ceil(Math.log2(hosts + reserved));

/* containers-vms: memory overhead per instance in MB and typical start time. */
export const RUNTIMES = {
  vm: { overhead: 600, start: '30–60 s', shares: 'the hardware' },
  micro: { overhead: 40, start: 'under 1 s', shares: 'the hardware' },
  container: { overhead: 10, start: 'about 1 s', shares: 'the kernel' },
};
export const fitCount = (kind, appMb, hostGb = 64) => Math.floor((hostGb * 1024) / (appMb + RUNTIMES[kind].overhead));

/* failure-detection: heartbeats with random delay and occasional long pauses. */
export function detector({ interval, timeout, jitter, pause }, beats = 2000) {
  let s = 7; const R = () => { s = (s * 48271) % 2147483647; return s / 2147483647; };
  let last = 0; let falseAlarms = 0;
  for (let i = 1; i <= beats; i += 1) {
    const late = R() * jitter + (R() < 0.01 ? pause : 0);
    const at = Math.max(last, i * interval + late);
    if (at - last > timeout) falseAlarms += 1;
    last = at;
  }
  return { falseAlarms, detect: timeout + interval / 2 };
}

/* materialized-views: rows read and written per hour for an aggregate over `rows` rows. */
export function viewCost(mode, { reads, writes, rows, everyMin }) {
  if (mode === 'none') return { work: reads * rows, stale: 'never' };
  if (mode === 'refresh') return { work: (60 / everyMin) * rows + reads, stale: `up to ${everyMin} min` };
  return { work: writes * 2 + reads, stale: 'never' };
}

/* distributed-training: one step = compute / gpus + communication that grows with the group. */
export function trainStep(gpus, computeMs, commMs) {
  const time = computeMs / gpus + (gpus === 1 ? 0 : commMs * Math.log2(gpus));
  const speedup = computeMs / time;
  return { time, speedup, efficiency: speedup / gpus };
}
