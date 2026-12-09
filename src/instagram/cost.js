// A teaching bill. Every price and size is assumed; only the ratios marked in data.js come from sources.
import { CAP, MODEL, TIERS, HOURS, ERA_2016, sized, evaluate, freshState, copiesOf } from './sim.js';

export const BASELINE = { cdn: true, hit: 90, cache: true, repack: false, warm: 0, precompute: false, efficiency: 0, autoscale: false };
export const OPTIMISED = { cdn: true, hit: 97, cache: true, repack: true, warm: 70, precompute: true, efficiency: 20, autoscale: true };

export const CATEGORIES = [
  ['app', 'App servers'],
  ['workers', 'Media & other workers'],
  ['data', 'Databases & caches'],
  ['ranking', 'Ranking'],
  ['delivery', 'CDN & delivery'],
  ['storage', 'Media storage'],
];

const STORAGE_PER_TB = 4; // $ per physical TB per month
const UPLOAD_MB = 2; // all renditions of one upload
const YEARS = 3;
const ABR_SHARE = 0.4; // assumed share of media-worker time spent on basic adaptive encodes

export function bill(dau, lv) {
  const cfg = sized({ ...ERA_2016, dau, useCache: lv.cache });
  const m = evaluate({ ...cfg, precompute: lv.precompute }, freshState());
  const n = sized({ ...cfg, precompute: lv.precompute }).n;
  const month = (tier, servers) => servers * TIERS[tier].price * HOURS;
  // following the daily curve instead of running peak capacity all day
  const follow = lv.autoscale ? 0.75 : 1;

  const app = (month('api', n.api) * (1 - lv.efficiency / 100) + month('lb', n.lb)) * follow;
  const encode = lv.repack ? 1 - ABR_SHARE * 0.94 : 1;
  const workers = (month('media', n.media) * encode + month('fan', n.fan)) * follow + month('queue', n.queue);
  const data = month('db', n.db * (copiesOf(cfg) + cfg.regions - 1)) + (lv.cache ? month('cache', n.cache) : 0) + month('feed', n.feed);
  const ranking = month('ranker', n.ranker) * follow;

  const gb = (m.gbps / MODEL.peak / 8) * 3600 * HOURS;
  const originServers = Math.max(2, Math.ceil((m.gbps * (lv.cdn ? 1 - lv.hit / 100 : 1)) / (CAP.origin * 0.55)));
  const delivery = gb * (lv.cdn ? 0.004 : 0.02) + month('origin', originServers);

  const logicalTB = (dau * MODEL.uploads * UPLOAD_MB * 365 * YEARS) / 1e6;
  const factor = (lv.warm / 100) * 2.1 + (1 - lv.warm / 100) * 3.6;
  const storage = logicalTB * factor * STORAGE_PER_TB;

  const parts = { app, workers, data, ranking, delivery, storage };
  return { parts, total: Object.values(parts).reduce((a, b) => a + b, 0), logicalTB, factor };
}
