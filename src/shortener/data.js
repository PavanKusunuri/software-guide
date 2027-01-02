import { CAP, MODEL, TIERS } from './sim.js';

export const EVIDENCE = {
  documented: { label: 'Published source', icon: '✅', hint: 'From a standard, paper or the company’s own post' },
  general: { label: 'Reference design', icon: '📘', hint: 'Standard practice. Not a claim about any particular service' },
  model: { label: 'Teaching model', icon: '🧪', hint: 'Simplified for this simulator' },
};

export const SRC = {
  rfc: { label: 'RFC 9110: HTTP Semantics (which status codes a cache may keep)', url: 'https://www.rfc-editor.org/rfc/rfc9110.html' },
  googl: { label: 'Google Developers Blog: goo.gl links will no longer be available', url: 'https://developers.googleblog.com/en/google-url-shortener-links-will-no-longer-be-available/' },
  googlNew: { label: 'Google (Aug 2025): updated plans for goo.gl links', url: 'https://blog.google/technology/developers/googl-link-shortening-update/' },
  flickr: { label: 'Flickr (2010): Ticket servers for unique IDs', url: 'https://code.flickr.net/2010/02/08/ticket-servers-distributed-unique-primary-keys-on-the-cheap/' },
  dynamo: { label: 'All Things Distributed (2007): Amazon’s Dynamo', url: 'https://www.allthingsdistributed.com/2007/10/amazons_dynamo.html' },
};

export const PROMISES = [
  { icon: '🔗', title: 'A link keeps working', text: 'It is printed on posters and pasted into old emails. Losing it breaks something you cannot see.' },
  { icon: '⚡', title: 'The redirect is instant', text: 'It is a step in front of the real page, so every millisecond is extra waiting.' },
  { icon: '🔤', title: 'The code is short and unique', text: 'One code must never lead two people to two different places.' },
  { icon: '📊', title: 'Clicks are counted', text: 'Useful and often paid for, but never worth failing a redirect over.' },
  { icon: '🛡️', title: 'It is not a weapon', text: 'A short link hides where it goes, so abuse has to be detected and switched off.' },
];

export const STRATEGIES = {
  hash: {
    label: '#️⃣ Hash and cut',
    idea: 'Hash the long URL and keep 7 base62 characters.',
    good: 'No coordination between servers. The same URL gives the same code.',
    bad: 'Two URLs can produce the same code, so you must check before saving. Sharing one code also mixes two people’s click counts.',
  },
  random: {
    label: '🎲 Random',
    idea: 'Pick 7 random base62 characters, then insert only if the code is free.',
    good: 'Simple, and hard to guess. No shared counter.',
    bad: 'Every create needs a uniqueness check. Retries rise as the code space fills.',
  },
  counter: {
    label: '🔢 Counter',
    idea: 'Take the next number from one counter and write it in base62.',
    good: 'Never collides. Codes stay short.',
    bad: 'One counter limits writes and is a single point of failure. Anyone can guess the neighbouring links.',
  },
  ranges: {
    label: '🎟️ ID ranges + scramble',
    idea: 'A key service hands each app server a block of numbers. The server scrambles each number before encoding it.',
    good: 'No collisions and no check. Creating survives a short key-service outage.',
    bad: 'Unused numbers in a block are lost when a server restarts. Scrambling hides the order but is not access control.',
  },
};

export const TRACES = {
  create: {
    label: '✂️ Create a link',
    steps: [
      { title: 'A long URL arrives', text: 'The app server checks that it is a real http or https address, that this client is not over its limit, and that the destination is not on a block list.', level: 'general', nodes: ['users', 'lb', 'api'], edges: ['us-lb', 'us-api'] },
      { title: 'Take an ID nobody else has', text: 'Usually from a block the server already holds in memory, so the key service is asked only when the block runs low.', level: 'general', nodes: ['api', 'keys'], edges: ['us-keys'] },
      { title: 'Save code → long URL', text: 'One row, written once. The code is the primary key, so a duplicate can never be stored silently.', level: 'general', nodes: ['api', 'db'], edges: ['us-db'] },
      { title: 'Put it in the cache', text: 'A new link is often clicked within minutes, so warming the cache now saves a database read.', level: 'general', nodes: ['api', 'cache'], edges: ['us-cache'] },
    ],
  },
  hit: {
    label: '⚡ Click: cache hit',
    steps: [
      { title: 'Someone clicks sho.rt/x7Gp2Qa', text: 'The browser asks the shortener what that code means.', level: 'general', nodes: ['users', 'lb', 'api'], edges: ['us-lb', 'us-api'] },
      { title: 'Found in memory', text: 'The cache answers with the long URL in about a millisecond. The database is not touched.', level: 'model', nodes: ['api', 'cache'], edges: ['us-cache'] },
      { title: 'Send the browser onwards', text: 'The reply is a redirect status with a Location header. The browser then loads the real page from its own server.', level: 'general', nodes: ['api', 'lb', 'users'], edges: ['us-api', 'us-lb'] },
    ],
  },
  miss: {
    label: '🐢 Click: cache miss',
    steps: [
      { title: 'An old or rare link is clicked', text: 'The app server asks the cache first.', level: 'general', nodes: ['users', 'lb', 'api', 'cache'], edges: ['us-lb', 'us-api', 'us-cache'] },
      { title: 'Read the database', text: 'A lookup by primary key on the one shard that owns this code.', level: 'general', nodes: ['api', 'db'], edges: ['us-db'] },
      { title: 'Remember it for next time', text: 'The answer goes into the cache with an expiry time. Unknown codes are worth remembering briefly too, so guessing cannot hammer the database.', level: 'general', nodes: ['api', 'cache'], edges: ['us-cache'] },
    ],
  },
  count: {
    label: '📊 Count the click',
    steps: [
      { title: 'Drop an event and move on', text: 'The redirect is sent first. A small event (code, time, coarse location) goes to a queue without waiting.', level: 'general', nodes: ['api', 'queue'], edges: ['us-queue'] },
      { title: 'Workers add them up', text: 'Workers read events in batches, so a thousand clicks on one link become one update.', level: 'general', nodes: ['queue', 'worker'], edges: ['us-worker'] },
      { title: 'Dashboards read the totals', text: 'Numbers are a little behind, which is an acceptable price. Redirects never depend on this path.', level: 'general', nodes: ['worker', 'store'], edges: ['us-store'] },
    ],
  },
};

export const DRILLS = [
  { id: 'viral', icon: '🔥', title: 'A link goes viral', watch: 'One cache node overheats while the rest idle.' },
  { id: 'counterDies', icon: '🔢', title: 'The only counter dies', watch: 'Creating stops. Redirecting does not.' },
  { id: 'rangesDie', icon: '🎟️', title: 'Key service outage', watch: 'Servers spend their reserved blocks.' },
  { id: 'primaryDies', icon: '👑', title: 'Database primary dies', watch: 'A short write outage, then a replica takes over.' },
  { id: 'noReplica', icon: '💀', title: 'Same, with no replica', watch: 'It does not heal by itself.' },
  { id: 'cacheLoss', icon: '⚡', title: 'A cache node dies', watch: 'Database load jumps, then settles.' },
  { id: 'spam', icon: '🤖', title: 'A bot floods creation', watch: 'Real users’ links start failing.' },
  { id: 'workers', icon: '📊', title: 'Click workers die', watch: 'Counts go stale. Nothing else changes.' },
  { id: 'inline', icon: '🐌', title: 'Count clicks inline', watch: 'Reads turn into writes and the database sinks.' },
  { id: 'dns', icon: '📵', title: 'The domain stops resolving', watch: 'All green, and no link works.' },
];

export const FAILURES = [
  { part: 'Cache node', see: 'Slightly slower redirects', guard: 'Several nodes, consistent hashing, database with spare read capacity', back: 'Replace it; it refills from misses' },
  { part: 'Database primary', see: 'New links fail for one shard', guard: 'Replicas with automatic promotion; redirects served from cache and copies', back: 'Promote, then rebuild the old node' },
  { part: 'Key service', see: 'Nothing at first', guard: 'More than one instance, and blocks held by app servers', back: 'Restart; never reissue a block already given out' },
  { part: 'Click queue', see: 'Redirects work, counts are lost', guard: 'Send events without waiting; buffer locally if counts are billed', back: 'Replay any local buffer' },
  { part: 'Hot link', see: 'Errors on the most popular link', guard: 'Edge cache, or a small in-memory cache on each app server', back: 'Traffic falls away on its own' },
  { part: 'Abusive bot', see: 'Slow or failing creation', guard: 'Rate limits per key and per address, block lists', back: 'Delete or disable what it made' },
  { part: 'Domain / DNS', see: 'Every link is dead', guard: 'Careful domain ownership, more than one DNS provider', back: 'Restore records; cached answers expire slowly' },
];

export const COMPONENTS = {
  edge: {
    icon: '🌍', title: 'Edge cache', real: 'A CDN or edge workers',
    what: 'Answers redirects from a location near the person clicking.',
    why: 'Cuts the round trip and absorbs a viral link before it reaches your servers.',
    how: { level: 'general', text: 'The edge keeps code → URL for a short time. Because clicks answered there never reach your app, the edge has to report them or they go uncounted (this model assumes it does).' },
    scale: 'More locations. A single popular code is cached in every one of them.',
    tradeoff: 'Disabling a bad link now means purging it everywhere, or waiting for it to expire.',
    sources: [],
  },
  lb: {
    icon: '🚦', title: 'Load balancer', real: 'The front door',
    what: 'Spreads requests over healthy app servers and can enforce rate limits.',
    why: 'One server is both too small and a single point of failure.',
    how: { level: 'general', text: 'Health checks remove a dead server. Limits are usually counted per API key and per client address.' },
    scale: 'Run several, behind DNS or an anycast address.',
    tradeoff: 'Strict limits can block real users who share one address.',
    sources: [],
  },
  api: {
    icon: '🖥️', title: 'App servers', real: 'Stateless redirect and create service',
    what: 'Validates long URLs, creates codes and answers redirects.',
    why: 'Keeping them stateless means you can add or remove them freely.',
    how: { level: 'general', text: 'The only state worth holding is a reserved block of IDs and, optionally, the few hottest codes.' },
    scale: 'Add more. Redirecting is cheap work, mostly waiting on the network.',
    tradeoff: 'Anything cached inside a server can be stale until it expires.',
    sources: [],
  },
  keys: {
    icon: '🔢', title: 'Key service', real: 'Counter or ID range allocator',
    what: 'Makes sure no two links ever get the same ID.',
    why: 'Uniqueness needs one place of truth. Handing out blocks means it is asked rarely.',
    how: { level: 'documented', text: 'One published variant: Flickr used two database “ticket servers”, one issuing odd numbers and the other even, so either could fail without duplicates.' },
    scale: 'Give out bigger blocks, or split the number space between instances.',
    tradeoff: 'Bigger blocks survive longer outages but waste more numbers on a restart.',
    sources: ['flickr'],
  },
  cache: {
    icon: '⚡', title: 'Redirect cache', real: 'Redis or Memcached',
    what: 'Holds popular code → URL pairs in memory.',
    why: 'Reads outnumber writes heavily and a link almost never changes.',
    how: { level: 'general', text: 'Cache-aside: look in memory, on a miss read the database and store the answer with an expiry. Least recently used entries are dropped when memory is full.' },
    scale: 'Spread codes over nodes with consistent hashing.',
    tradeoff: 'A disabled or edited link must be removed from the cache, and one very hot code still lands on one node.',
    sources: [],
  },
  db: {
    icon: '🗄️', title: 'Link database', real: 'Key-value store, or SQL with the code as primary key',
    what: 'The permanent record of every code and where it goes.',
    why: 'Losing it breaks links that are already out in the world.',
    how: { level: 'general', text: 'Every lookup is by code, so the data splits cleanly into shards by a hash of the code. Replicas allow reads to continue and a new primary to be promoted.' },
    scale: 'Add shards. Consistent hashing limits how much data has to move.',
    tradeoff: 'Questions that are not by code, such as “all links of one user”, need a second index.',
    sources: ['dynamo'],
  },
  queue: {
    icon: '📨', title: 'Click queue', real: 'Kafka or a similar log',
    what: 'Takes click events off the redirect path.',
    why: 'Counting is slower and less important than redirecting.',
    how: { level: 'general', text: 'The app publishes without waiting for a reply from consumers. Events wait on disk until a worker reads them.' },
    scale: 'Partition by code and add brokers.',
    tradeoff: 'Counts are behind, and an event can be delivered twice, so exact billing needs deduplication.',
    sources: [],
  },
  worker: {
    icon: '📊', title: 'Click workers', real: 'Stream or batch consumers',
    what: 'Group click events and write totals.',
    why: 'Adding up in batches is far cheaper than one database update per click.',
    how: { level: 'general', text: 'Read a batch, total it per link and time bucket, write the totals, then mark the batch as done.' },
    scale: 'Add workers, up to the number of queue partitions.',
    tradeoff: 'Bigger batches are cheaper and staler.',
    sources: [],
  },
};

export const GLOSSARY = [
  { icon: '🔤', term: 'Base62', text: 'Counting with 0-9, a-z and A-Z. Seven characters give about 3.5 trillion codes.' },
  { icon: '💥', term: 'Collision', text: 'Two different links arriving at the same code.' },
  { icon: '🎂', term: 'Birthday paradox', text: 'Collisions start long before the code space is full, so always enforce uniqueness.' },
  { icon: '↪️', term: '301 vs 302', text: 'Moved permanently may be kept by the browser. Found is normally asked again each time.' },
  { icon: '🔥', term: 'Hot key', text: 'One key with so much traffic that spreading keys over servers no longer helps.' },
  { icon: '🧺', term: 'Cache-aside', text: 'The application fills the cache itself after a miss.' },
  { icon: '⭕', term: 'Consistent hashing', text: 'Placing servers and keys on a ring so that adding a server moves only a small share of keys.' },
  { icon: '🛑', term: 'Rate limiting', text: 'Refusing a client that asks too often, before it costs real work.' },
  { icon: '🎣', term: 'Open redirect abuse', text: 'Using a trusted short domain to hide a phishing address.' },
];

const perSec = (n) => `${n.toLocaleString('en-US')}/s`;
export const ASSUMPTIONS = [
  { name: 'Edge node', value: perSec(CAP.edge), note: `redirects; answers ${MODEL.edgeHit * 100}% of ordinary clicks` },
  { name: 'Load balancer', value: perSec(CAP.lb), note: 'requests' },
  { name: 'App server', value: perSec(CAP.api), note: 'requests' },
  { name: 'Cache node', value: perSec(CAP.cache), note: `lookups; ${MODEL.hit * 100}% hit ratio when warm` },
  { name: 'Database primary', value: perSec(CAP.dbWrite), note: 'writes' },
  { name: 'Database copy', value: perSec(CAP.dbRead), note: 'reads' },
  { name: 'Central counter', value: perSec(CAP.counter), note: 'IDs' },
  { name: 'Queue broker', value: perSec(CAP.queue), note: 'click events' },
  { name: 'Click worker', value: perSec(CAP.worker), note: 'click events' },
  { name: 'Busy hour', value: `${MODEL.peak}× average`, note: 'traffic the simulator runs at' },
  { name: 'Repeat clicks', value: `${MODEL.repeat * 100}%`, note: 'never reach the server when the redirect is a 301' },
  { name: 'Viral link', value: `+${MODEL.viralX}× all traffic`, note: 'extra clicks on one code' },
  { name: 'Spam bot', value: `${MODEL.spamX}× normal creation`, note: 'requests to make links' },
  { name: 'Stored data', value: `${MODEL.recordBytes} bytes, ${MODEL.years} years`, note: 'per link' },
  { name: 'Server prices', value: `$${Math.min(...Object.values(TIERS).map((t) => t.price))}–$${Math.max(...Object.values(TIERS).map((t) => t.price))}/hour`, note: 'used only to compare designs' },
];
