/* The model behind the home page demo. Teaching numbers, not a benchmark. */
export const PER_SERVER = 500; // requests per second one app server handles
export const DB_LIMIT = 2000; // queries per second the database handles
export const HIT_RATE = 0.8; // share of reads the cache answers when it is on

/* One query per request. The app tier takes what it can; the cache (if on) answers most of those,
   and whatever still has to reach the database is capped at what the database can do. */
export function simulate({ traffic, servers, killed, cache }) {
  const alive = Math.max(servers - killed, 0);
  const reachesApp = Math.min(traffic, alive * PER_SERVER);
  const wanted = Math.round(reachesApp * (cache ? 1 - HIT_RATE : 1));
  const dbLoad = Math.min(wanted, DB_LIMIT);
  const served = reachesApp - (wanted - dbLoad);
  const failed = traffic - served;
  const bottleneck = !failed ? null : wanted > DB_LIMIT ? 'database' : 'app';
  return { alive, served, failed, wanted, dbLoad, bottleneck };
}
