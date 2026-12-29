/* Pure logic behind the Core CS simulators, so it can be tested without a browser. */

const toIp = (n) => [24, 16, 8, 0].map((s) => Math.floor(n / 2 ** s) % 256).join('.');

/** '10.0.4.0/22' → network facts, or { error }. Works with plain numbers (no signed 32-bit surprises). */
export function subnetInfo(text) {
  const m = /^\s*(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})\/(\d{1,2})\s*$/.exec(text);
  if (!m) return { error: 'Write it like 10.0.4.0/22' };
  const parts = m.slice(1, 5).map(Number); const prefix = Number(m[5]);
  if (parts.some((p) => p > 255)) return { error: 'Each part goes from 0 to 255' };
  if (prefix > 32) return { error: 'The prefix goes from 0 to 32' };
  const ip = parts.reduce((a, p) => a * 256 + p, 0);
  const size = 2 ** (32 - prefix);
  const first = Math.floor(ip / size) * size; const last = first + size - 1;
  const inside = (a, b) => first >= a && last <= b;
  const num = (s) => s.split('.').reduce((a, p) => a * 256 + Number(p), 0);
  const isPrivate = inside(num('10.0.0.0'), num('10.255.255.255')) || inside(num('172.16.0.0'), num('172.31.255.255')) || inside(num('192.168.0.0'), num('192.168.255.255'));
  return {
    prefix, size, first: toIp(first), last: toIp(last), mask: toIp(2 ** 32 - size), firstNum: first, lastNum: last,
    usable: prefix >= 31 ? size : size - 2,
    aws: prefix >= 16 && prefix <= 28 ? size - 5 : null,
    isPrivate, given: toIp(ip), isNetwork: ip === first,
  };
}

/** Is an address inside the block? null when the address is not valid. */
export function contains(info, address) {
  const one = subnetInfo(`${address}/32`);
  if (info.error || one.error) return null;
  return one.firstNum >= info.firstNum && one.firstNum <= info.lastNum;
}

export const overlaps = (a, b) => !a.error && !b.error && a.firstNum <= b.lastNum && b.firstNum <= a.lastNum;

/** Java's ThreadPoolExecutor rule for one submitted task: core thread → queue → extra thread → reject. */
export function submitTask(s, { core, max, queue }) {
  const n = s.next;
  if (s.running.length < core) return { ...s, next: n + 1, running: [...s.running, n], last: { id: n, kind: 'core' } };
  if (s.queued.length < queue) return { ...s, next: n + 1, queued: [...s.queued, n], last: { id: n, kind: 'queue' } };
  if (s.running.length < Math.max(core, max)) return { ...s, next: n + 1, running: [...s.running, n], last: { id: n, kind: 'extra' } };
  return { ...s, next: n + 1, rejected: s.rejected + 1, last: { id: n, kind: 'reject' } };
}

/** The oldest running task ends; its thread takes the oldest queued task. */
export function finishTask(s) {
  if (!s.running.length) return s;
  const [done, ...rest] = s.running; const [head, ...queued] = s.queued;
  return { ...s, running: head === undefined ? rest : [...rest, head], queued, done: s.done + 1, last: { id: done, kind: 'done', started: head } };
}

export const emptyPool = { next: 1, running: [], queued: [], rejected: 0, done: 0, last: null };

/** threads ≈ cores × (1 + wait ÷ compute) */
export const poolSize = (cores, waitMs, computeMs) => Math.round(cores * (1 + waitMs / computeMs));
