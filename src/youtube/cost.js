// Cost of 1,000 uploaded 10-minute videos over a year, split into the three popularity groups
// Google describes. The grouping is published; every number below is a teaching assumption.
export const BUCKETS = [
  { id: 'popular', icon: '🔥', name: 'Very popular', videos: 10, views: 500_000 },
  { id: 'modest', icon: '📺', name: 'Modestly watched', videos: 140, views: 2000 },
  { id: 'tail', icon: '🕸️', name: 'Long tail', videos: 850, views: 20 },
];

export const CODECS = {
  h264: { name: 'H.264 only', encode: 0.02, gb: 0.5, bytes: 1 },
  vp9: { name: '+ VP9', encode: 0.12, gb: 0.35, bytes: 0.7 },
  av1: { name: '+ VP9 + AV1', encode: 0.5, gb: 0.3, bytes: 0.55 },
};
const ORDER = ['h264', 'vp9', 'av1'];

const GB_PER_VIEW = 0.11; // about 5 minutes watched at 3 Mbps
const DELIVERY = 0.005; // $/GB
const STORAGE = 0.02 * 12; // $/GB for a year
const ACCEL = 20;

export function bucketCost(bucket, codec, { accel = false, cold = false } = {}) {
  const added = ORDER.slice(0, ORDER.indexOf(codec) + 1).map((k) => CODECS[k]);
  const encode = bucket.videos * added.reduce((s, c) => s + c.encode, 0) / (accel ? ACCEL : 1);
  const price = STORAGE * (cold && bucket.id === 'tail' ? 0.4 : 1);
  const storage = bucket.videos * added.reduce((s, c) => s + c.gb, 0) * price;
  const delivery = bucket.videos * bucket.views * GB_PER_VIEW * CODECS[codec].bytes * DELIVERY;
  return { encode, storage, delivery, total: encode + storage + delivery };
}

export function totalCost(policy, opts) {
  return BUCKETS.reduce((sum, b) => {
    const c = bucketCost(b, policy[b.id], opts);
    return { encode: sum.encode + c.encode, storage: sum.storage + c.storage, delivery: sum.delivery + c.delivery, total: sum.total + c.total };
  }, { encode: 0, storage: 0, delivery: 0, total: 0 });
}

export function bestPolicy(opts) {
  return Object.fromEntries(BUCKETS.map((b) => [b.id, ORDER.reduce((best, k) => (bucketCost(b, k, opts).total < bucketCost(b, best, opts).total ? k : best), 'h264')]));
}
