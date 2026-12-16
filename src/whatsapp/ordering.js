// Event-by-event model of one sender talking to one receiver over a bad network.
// Everything is computed from a seed, so "replay" shows exactly the same run.
import { rng } from '../urlshort/logic.js';

export const LEVELS = [
  { id: 0, icon: '📮', label: 'Fire and forget', promise: 'at most once', text: 'Send each message one time and hope. If the network drops it, it is gone, and nobody notices.' },
  { id: 1, icon: '✅', label: '+ Acks & retries', promise: 'at least once', text: 'The receiver replies with an acknowledgement (ack). No ack before the timeout? Send it again. Nothing is lost now, but a lost ack makes the sender resend something that already arrived.' },
  { id: 2, icon: '🪪', label: '+ Message IDs', promise: 'effectively once', text: 'Every message carries a unique ID. The receiver remembers the IDs it has shown and ignores repeats, so retries are safe. Idempotent receiving.' },
  { id: 3, icon: '🔢', label: '+ Sequence numbers', promise: 'in order, exactly once', text: 'Messages in a chat are numbered 1, 2, 3… The receiver shows #n only after #n−1, holding early arrivals in a small buffer until the gap fills.' },
];

const GAP = 380; // ms between the sender’s messages
const TIMEOUT = 1000; // how long the sender waits for an ack
const MAX_TRIES = 6;

export function simulate({ level, loss, reorder, dup, seed, n = 8 }) {
  const r = rng(seed);
  const leg = (t0) => {
    const lost = r() < loss;
    const slow = r() < reorder;
    return { t0, t1: t0 + 220 + (slow ? 250 + r() * 1100 : r() * 60), lost };
  };
  const packets = [];
  const arrivals = [];
  const useAcks = level >= 1;

  for (let i = 0; i < n; i++) {
    let t = i * GAP;
    const ackTimes = [];
    for (let attempt = 1; attempt <= (useAcks ? MAX_TRIES : 1); attempt++) {
      const copies = [{ ...leg(t), kind: attempt === 1 ? 'msg' : 'retry' }];
      if (r() < dup) copies.push({ ...leg(t + 40 + r() * 400), kind: 'copy' });
      copies.forEach((c) => {
        packets.push({ ...c, id: i, type: 'msg' });
        if (c.lost) return;
        arrivals.push({ t: c.t1, id: i });
        if (useAcks) {
          const a = leg(c.t1);
          packets.push({ ...a, id: i, type: 'ack', kind: 'ack' });
          if (!a.lost) ackTimes.push(a.t1);
        }
      });
      const next = t + TIMEOUT;
      if (ackTimes.some((a) => a <= next)) break;
      t = next;
    }
  }
  arrivals.sort((a, b) => a.t - b.t || a.id - b.id);

  // what the receiver does with each arrival
  const events = [];
  const seen = new Set();
  const held = new Set();
  let expected = 0;
  arrivals.forEach(({ t, id }) => {
    if (level < 2) { events.push({ t, id, kind: 'show' }); return; }
    if (seen.has(id) || held.has(id)) { events.push({ t, id, kind: 'ignored' }); return; }
    if (level === 2) { seen.add(id); events.push({ t, id, kind: 'show' }); return; }
    if (id < expected) { events.push({ t, id, kind: 'ignored' }); return; }
    held.add(id);
    if (id !== expected) { events.push({ t, id, kind: 'hold', waiting: expected }); return; }
    while (held.has(expected)) { held.delete(expected); seen.add(expected); events.push({ t, id: expected, kind: 'show' }); expected++; }
  });

  const end = Math.max(1500, ...packets.map((p) => p.t1), ...events.map((e) => e.t)) + 400;
  return { packets, events, end, n };
}

export function summarize(events, n, now) {
  const shown = events.filter((e) => e.kind === 'show' && e.t <= now).map((e) => e.id);
  const unique = new Set(shown);
  let outOfOrder = 0;
  let hi = -1;
  shown.forEach((id) => { if (id < hi) outOfOrder++; hi = Math.max(hi, id); });
  return { shown, delivered: unique.size, dups: shown.length - unique.size, outOfOrder, missing: n - unique.size };
}
