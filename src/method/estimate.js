/* Back-of-the-envelope maths, rounded the way you would on a whiteboard. */
export const DAY = 100000; // 86,400 s, rounded up so you can divide in your head
function cache(dayRead, monthNew, hot) {
  const month = monthNew < dayRead;
  return { cacheFrom: month ? monthNew : dayRead, cacheWhat: month ? 'last month’s data' : 'one day of reads', cacheGB: ((month ? monthNew : dayRead) * hot) / 100 };
}
export function estimate({ dau, reads, writes, kb, years, copies, peak, hot, perServer }) {
  const w = (dau * writes) / DAY; const r = (dau * reads) / DAY;
  const dayGB = (dau * writes * kb) / 1e6; const totalTB = (dayGB * 365 * years * copies) / 1000;
  return {
    w, r, wPeak: w * peak, rPeak: r * peak, dayGB, totalTB,
    outGbit: (r * peak * kb * 8) / 1e6,
    // Users read the same items again and again, so count each item once: at most one month of new data.
    ...cache((dau * reads * kb) / 1e6, dayGB * 30, hot),
    servers: Math.max(2, Math.ceil(((r + w) * peak) / perServer)),
  };
}
export const PRESETS = {
  feed: { l: 'Social feed', dau: 200e6, reads: 50, writes: 0.5, kb: 1, years: 5, copies: 3, peak: 3, hot: 20, perServer: 1000 },
  chat: { l: 'Chat', dau: 500e6, reads: 40, writes: 40, kb: 0.2, years: 1, copies: 3, peak: 3, hot: 5, perServer: 2000 },
  photo: { l: 'Photo sharing', dau: 100e6, reads: 30, writes: 0.2, kb: 500, years: 5, copies: 3, peak: 2, hot: 10, perServer: 1000 },
  small: { l: 'A normal startup', dau: 50e3, reads: 30, writes: 5, kb: 2, years: 3, copies: 2, peak: 5, hot: 20, perServer: 300 },
};
export function verdicts(e, kb) {
  const out = [];
  out.push(e.wPeak < 5000 ? ['ok', 'Writes', 'One well-tuned SQL primary can usually take this. Do not shard yet, and say so.'] : e.wPeak < 50000 ? ['warn', 'Writes', 'Too much for one ordinary primary. Shard by a key, or put a queue in front.'] : ['bad', 'Writes', 'Needs many shards or a write-optimised store (LSM), plus a log such as Kafka to absorb peaks.']);
  out.push(e.rPeak < 10000 ? ['ok', 'Reads', 'A primary with one or two replicas is enough. A cache is optional.'] : e.rPeak < 200000 ? ['warn', 'Reads', 'Cache in front, replicas behind it.'] : ['bad', 'Reads', 'A cluster of caches, precomputed results, and a CDN for anything static.']);
  out.push(e.totalTB < 2 ? ['ok', 'Storage', 'Fits on one machine. Replicate for safety, not for size.'] : e.totalTB < 100 ? ['warn', 'Storage', 'Partition the data, and move old rows to cheaper storage.'] : ['bad', 'Storage', kb >= 50 ? 'Large files belong in object storage. Keep only metadata in the database.' : 'Shard over many nodes from the start, and move old rows to cheaper storage.']);
  out.push(e.outGbit < 5 ? ['ok', 'Bandwidth', 'A few servers can send this.'] : ['bad', 'Bandwidth', 'Serve it from a CDN. Your own servers should not carry this traffic.']);
  return out;
}
