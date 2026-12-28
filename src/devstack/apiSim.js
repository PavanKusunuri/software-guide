/* Pure, deterministic logic behind the REST API interactive labs (no React, no timers, no globals).
   Everything takes explicit inputs (including "now") so it can be unit-tested and replayed. */

/* ---------- tiny seeded RNG (mulberry32) ---------- */
export function rng(seed = 1) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* =====================================================================
   1. HTTP methods: an in-memory orders API
   ===================================================================== */
export const METHOD_FACTS = {
  GET: { safe: true, idempotent: true, cacheable: true, body: false },
  HEAD: { safe: true, idempotent: true, cacheable: true, body: false },
  POST: { safe: false, idempotent: false, cacheable: false, body: true },
  PUT: { safe: false, idempotent: true, cacheable: false, body: true },
  PATCH: { safe: false, idempotent: false, cacheable: false, body: true },
  DELETE: { safe: false, idempotent: true, cacheable: false, body: false },
};

export const freshStore = () => ({
  nextId: 3,
  orders: { 1: { id: 1, item: 'pen', qty: 2 }, 2: { id: 2, item: 'book', qty: 1 } },
});

const validQty = (q) => Number.isInteger(q) && q > 0;
const problem = (status, title, errors) => ({ status, body: { type: 'validation_error', title, status, ...(errors ? { errors } : {}) } });

/* handle(store, {method, path, body}) -> { status, headers, body, store } (never mutates the input store) */
export function handle(store, req) {
  const method = req.method.toUpperCase();
  const path = req.path.replace(/\/+$/, '') || '/';
  const body = req.body || {};
  const ok = (status, payload, headers = {}, next = store) => ({ status, headers, body: payload, store: next });
  const fail = (status, title, errors) => { const p = problem(status, title, errors); return ok(p.status, p.body); };

  if (path === '/orders') {
    if (method === 'GET' || method === 'HEAD') return ok(200, method === 'HEAD' ? null : Object.values(store.orders));
    if (method === 'POST') {
      const errors = {};
      if (!body.item || typeof body.item !== 'string') errors.item = 'required';
      if (!validQty(body.qty)) errors.qty = 'must be a positive integer';
      if (Object.keys(errors).length) return fail(422, 'Validation failed', errors);
      const id = store.nextId;
      const order = { id, item: body.item, qty: body.qty };
      return ok(201, order, { Location: `/orders/${id}` }, { nextId: id + 1, orders: { ...store.orders, [id]: order } });
    }
    return ok(405, { title: 'Method not allowed' }, { Allow: 'GET, HEAD, POST' });
  }

  const m = path.match(/^\/orders\/(\d+)$/);
  if (m) {
    const id = Number(m[1]);
    const cur = store.orders[id];
    if (method === 'GET') return cur ? ok(200, cur) : fail(404, 'Order not found');
    if (method === 'HEAD') return cur ? ok(200, null) : fail(404, 'Order not found');
    if (method === 'PUT') {
      const errors = {};
      if (!body.item || typeof body.item !== 'string') errors.item = 'required (PUT replaces the whole resource)';
      if (!validQty(body.qty)) errors.qty = 'must be a positive integer';
      if (Object.keys(errors).length) return fail(422, 'Validation failed', errors);
      const order = { id, item: body.item, qty: body.qty };
      return ok(cur ? 200 : 201, order, {}, { ...store, nextId: Math.max(store.nextId, id + 1), orders: { ...store.orders, [id]: order } });
    }
    if (method === 'PATCH') {
      if (!cur) return fail(404, 'Order not found');
      if ('qty' in body && !validQty(body.qty)) return fail(422, 'Validation failed', { qty: 'must be a positive integer' });
      const order = { ...cur, ...(body.item ? { item: body.item } : {}), ...('qty' in body ? { qty: body.qty } : {}) };
      return ok(200, order, {}, { ...store, orders: { ...store.orders, [id]: order } });
    }
    if (method === 'DELETE') {
      if (!cur) return fail(404, 'Order not found');
      const orders = { ...store.orders };
      delete orders[id];
      return ok(204, null, {}, { ...store, orders });
    }
    return ok(405, { title: 'Method not allowed' }, { Allow: 'GET, HEAD, PUT, PATCH, DELETE' });
  }
  return fail(404, 'No such route');
}

export const storeFingerprint = (store) => JSON.stringify(Object.values(store.orders));

/* Send the same request twice and report whether the SERVER STATE after the 2nd call equals the state after the 1st. */
export function sendTwice(store, req) {
  const a = handle(store, req);
  const b = handle(a.store, req);
  return {
    first: a, second: b,
    sameStateAfterRetry: storeFingerprint(a.store) === storeFingerprint(b.store),
    changedByFirst: storeFingerprint(store) !== storeFingerprint(a.store),
  };
}

/* =====================================================================
   2. Pagination: offset vs cursor
   ===================================================================== */
export function makeFeed(n) {
  return Array.from({ length: n }, (_, i) => ({ id: n - i, title: `Post #${n - i}` })); // newest first
}
export const addNewest = (items) => [{ id: (items[0]?.id || 0) + 1, title: `Post #${(items[0]?.id || 0) + 1}` }, ...items];

/* state = { offset } for mode 'offset', { cursor } (last seen id) for mode 'cursor'. Returns rows, next state and rows scanned by the DB. */
export function fetchPage(items, mode, state, limit) {
  if (mode === 'offset') {
    const offset = state.offset || 0;
    const rows = items.slice(offset, offset + limit);
    return { rows, next: { offset: offset + limit }, scanned: Math.min(items.length, offset + limit), done: offset + limit >= items.length };
  }
  const cursor = state.cursor ?? Infinity;
  const rows = [];
  for (const it of items) { if (it.id < cursor) { rows.push(it); if (rows.length === limit) break; } }
  const last = rows[rows.length - 1];
  return { rows, next: { cursor: last ? last.id : cursor }, scanned: rows.length, done: rows.length < limit || !items.some((i) => i.id < (last ? last.id : cursor)) };
}

/* Walk every page, running optional mutations after given page numbers. Returns seen ids, duplicates and missed ids. */
export function walkPages({ total = 20, limit = 5, mode, events = {} }) {
  let items = makeFeed(total);
  const initial = items.map((i) => i.id);
  let state = {};
  const seen = [];
  for (let page = 1; page <= 50; page++) {
    const r = fetchPage(items, mode, state, limit);
    seen.push(...r.rows.map((x) => x.id));
    state = r.next;
    const ev = events[page];
    if (ev === 'insert') items = addNewest(items);
    if (ev === 'delete-seen') items = items.filter((i) => i.id !== seen[0]);
    if (r.done) break;
  }
  const dupes = seen.filter((id, i) => seen.indexOf(id) !== i);
  const missed = initial.filter((id) => !seen.includes(id) && items.some((i) => i.id === id));
  return { seen, dupes, missed };
}

/* =====================================================================
   3. Rate limiters
   ===================================================================== */
/* kind: 'fixed' | 'sliding' | 'token'. cfg: { limit, windowMs }. try(now) -> { ok, remaining, retryAfterMs } */
export function createLimiter(kind, cfg) {
  const { limit, windowMs } = cfg;
  if (kind === 'fixed') {
    let start = 0, count = 0;
    return {
      kind,
      try(now) {
        const w = Math.floor(now / windowMs) * windowMs;
        if (w !== start) { start = w; count = 0; }
        if (count < limit) { count++; return { ok: true, remaining: limit - count, retryAfterMs: 0 }; }
        return { ok: false, remaining: 0, retryAfterMs: start + windowMs - now };
      },
      view(now) { const w = Math.floor(now / windowMs) * windowMs; return { used: w === start ? count : 0, windowStart: w, windowMs, limit }; },
    };
  }
  if (kind === 'sliding') {
    let log = [];
    return {
      kind,
      try(now) {
        log = log.filter((t) => t > now - windowMs);
        if (log.length < limit) { log.push(now); return { ok: true, remaining: limit - log.length, retryAfterMs: 0 }; }
        return { ok: false, remaining: 0, retryAfterMs: log[0] + windowMs - now };
      },
      view(now) { return { used: log.filter((t) => t > now - windowMs).length, log: log.filter((t) => t > now - windowMs), windowMs, limit }; },
    };
  }
  const rate = limit / windowMs; // tokens per ms
  let tokens = limit, last = 0;
  const refill = (now) => { tokens = Math.min(limit, tokens + Math.max(0, now - last) * rate); last = Math.max(last, now); };
  return {
    kind,
    try(now) {
      refill(now);
      if (tokens >= 1) { tokens -= 1; return { ok: true, remaining: Math.floor(tokens), retryAfterMs: 0 }; }
      return { ok: false, remaining: 0, retryAfterMs: Math.ceil((1 - tokens) / rate) };
    },
    view(now) { refill(now); return { tokens, capacity: limit, windowMs, limit }; },
  };
}

export function runBurst(kind, cfg, times) {
  const l = createLimiter(kind, cfg);
  return times.map((t) => l.try(t).ok);
}

/* =====================================================================
   4. Retries: backoff and jitter against an outage + capacity limit
   ===================================================================== */
export const RETRY_STRATEGIES = {
  none: { label: 'No retry', hint: 'One attempt. Fails during the outage and never recovers.' },
  immediate: { label: 'Retry immediately', hint: 'Hammers the server every tick. Makes recovery harder.' },
  fixed: { label: 'Fixed delay', hint: 'Waits the same time each retry, so every client stays in lock-step.' },
  exp: { label: 'Exponential backoff', hint: 'Delays double, but clients that failed together retry together.' },
  jitter: { label: 'Exponential + full jitter', hint: 'Delays double and are randomised, spreading the herd out.' },
};

function retryDelay(strategy, failures, rand) {
  const cap = 64;
  if (strategy === 'immediate') return 1;
  if (strategy === 'fixed') return 8;
  const ceiling = Math.min(cap, 2 ** failures); // 2,4,8,16,...
  if (strategy === 'exp') return ceiling;
  return 1 + Math.floor(rand() * ceiling); // full jitter
}

/* One tick = 100 ms. Server is down for ticks [0, outageTicks) then accepts `capacity` requests per tick (the rest are rejected). */
export function simulateRetries({ strategy = 'jitter', clients = 200, capacity = 20, outageTicks = 20, maxAttempts = 7, ticks = 160, seed = 7 } = {}) {
  const rand = rng(seed);
  const attempts = strategy === 'none' ? 1 : maxAttempts;
  const due = Array.from({ length: ticks + 70 }, () => []);
  for (let c = 0; c < clients; c++) due[Math.floor(rand() * 2)].push({ c, n: 0 }); // everyone arrives in the first 2 ticks
  const load = new Array(ticks).fill(0);
  const served = new Array(ticks).fill(0);
  let ok = 0, gaveUp = 0, sent = 0;
  for (let t = 0; t < ticks; t++) {
    const batch = due[t];
    load[t] = batch.length;
    sent += batch.length;
    const cap = t < outageTicks ? 0 : capacity;
    batch.forEach((req, i) => {
      if (i < cap) { ok++; served[t]++; return; }
      const failures = req.n + 1;
      if (failures >= attempts) { gaveUp++; return; }
      const at = t + retryDelay(strategy, failures, rand);
      if (at < due.length) due[at].push({ c: req.c, n: failures });
      else gaveUp++;
    });
  }
  return { load, served, ok, gaveUp, sent, peak: Math.max(...load), recoveryPeak: Math.max(...load.slice(outageTicks)), success: ok / clients, amplification: sent / clients, capacity, outageTicks, clients };
}

/* =====================================================================
   5. HTTP caching: browser -> CDN -> origin with Cache-Control and ETag
   ===================================================================== */
export const BODY_BYTES = 48000;
export const HEAD_BYTES = 400;

/* cfg: { mode: 'no-store'|'no-cache'|'max-age', maxAge (s), etag: bool, scope: 'public'|'private' }
   origin: { version }. caches: { browser, cdn } each null or { version, etag, storedAt }. now in seconds. */
export function cachedRequest({ cfg, origin, caches, now }) {
  const etagOf = (v) => `"v${v}"`;
  const fresh = (e) => e && cfg.mode === 'max-age' && now - e.storedAt < cfg.maxAge;
  const hops = [];
  let browser = caches.browser, cdn = caches.cdn;
  const storable = cfg.mode !== 'no-store';
  const cdnStorable = storable && cfg.scope === 'public';
  const out = { bytes: 0, originHit: false, cdnHit: false };

  const finish = (version, status, served) => ({
    status, served, hops, version, stale: version < origin.version,
    bytes: out.bytes, originHit: out.originHit, caches: { browser, cdn },
  });

  if (storable && fresh(browser)) {
    hops.push({ at: 'Browser', text: `fresh (age ${now - browser.storedAt}s < max-age ${cfg.maxAge}s) → served from disk cache, no network`, kind: 'hit' });
    return finish(browser.version, '200 (from cache)', 'browser');
  }
  if (browser) hops.push({ at: 'Browser', text: cfg.mode === 'max-age' ? 'stale → must revalidate' : 'must revalidate (no-cache)', kind: 'info' });
  else hops.push({ at: 'Browser', text: 'nothing cached → request goes out', kind: 'info' });

  const inm = cfg.etag && browser ? browser.etag : null;
  if (cdnStorable && fresh(cdn)) {
    hops.push({ at: 'CDN', text: `fresh in shared cache (age ${now - cdn.storedAt}s) → answered at the edge`, kind: 'hit' });
    out.cdnHit = true;
    if (inm && inm === cdn.etag) {
      out.bytes = HEAD_BYTES;
      browser = { ...browser, storedAt: now };
      return finish(browser.version, '304 Not Modified', 'cdn');
    }
    out.bytes = BODY_BYTES;
    if (storable) browser = { version: cdn.version, etag: cdn.etag, storedAt: now };
    return finish(cdn.version, '200 OK', 'cdn');
  }
  hops.push({ at: 'CDN', text: cdnStorable ? (cdn ? 'stale → forwards a conditional request' : 'miss → forwards to origin') : 'not cacheable here (private or no-store) → passes through', kind: 'info' });

  out.originHit = true;
  const cur = etagOf(origin.version);
  const probe = cfg.etag ? (cdnStorable && cdn ? cdn.etag : inm) : null;
  if (probe && probe === cur) {
    hops.push({ at: 'Origin', text: `If-None-Match ${probe} matches → 304, no body`, kind: 'ok' });
    if (cdnStorable) cdn = { ...cdn, storedAt: now };
    if (inm && inm === cur) {
      out.bytes = HEAD_BYTES;
      if (storable) browser = { ...browser, storedAt: now };
      return finish(origin.version, '304 Not Modified', 'origin');
    }
    out.bytes = BODY_BYTES; // CDN revalidated but the browser's copy is different/absent: CDN sends its body
    if (storable) browser = { version: origin.version, etag: cur, storedAt: now };
    return finish(origin.version, '200 OK', 'origin');
  }
  hops.push({ at: 'Origin', text: `${probe ? `ETag changed (${probe} → ${cur})` : 'no validator sent'} → full 200 with body`, kind: 'ok' });
  out.bytes = BODY_BYTES;
  if (cdnStorable) cdn = { version: origin.version, etag: cur, storedAt: now };
  if (storable) browser = { version: origin.version, etag: cur, storedAt: now };
  return finish(origin.version, '200 OK', 'origin');
}

/* =====================================================================
   6. Auth: toy JWT, authentication vs authorisation vs ownership (IDOR)
   ===================================================================== */
/* NOTE: toy signature (53-bit string hash). Real HS256 is HMAC-SHA256. The lab labels this clearly. */
function hash53(str, seed = 0) {
  let h1 = 0xdeadbeef ^ seed, h2 = 0x41c6ce57 ^ seed;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}
const b64 = (s) => btoa(s).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
const unb64 = (s) => atob(s.replace(/-/g, '+').replace(/_/g, '/'));
export const encodePart = b64;
export const toySign = (data, secret) => hash53(`${secret}.${data}`);

export function makeToken(payload, secret, { alg = 'HS256', sign = true } = {}) {
  const head = b64(JSON.stringify({ alg, typ: 'JWT' }));
  const body = b64(JSON.stringify(payload));
  return `${head}.${body}.${sign ? toySign(`${head}.${body}`, secret) : ''}`;
}
export function decodeToken(token) {
  try {
    const [h, p, s] = token.split('.');
    return { header: JSON.parse(unb64(h)), payload: JSON.parse(unb64(p)), signature: s || '' };
  } catch { return null; }
}

export const ORDERS = { 101: { id: 101, owner: 'alice', item: 'Laptop' }, 102: { id: 102, owner: 'bob', item: 'Passport copy' }, 103: { id: 103, owner: 'alice', item: 'Monitor' } };
export const USERS = { alice: { role: 'user' }, bob: { role: 'user' }, root: { role: 'admin' } };

/* Every request goes through three gates. Each stage reports pass/fail so the UI can animate the pipeline. */
export function authorizeRequest({ token, secret, now, route, flags = {} }) {
  const stages = [];
  const reject = (status, body, name, why) => { stages.push({ name, ok: false, why }); return { status, body, stages }; };
  if (!token) return reject(401, { title: 'Authentication required' }, 'Authenticate', 'No token. The server does not know who you are.');
  const d = decodeToken(token);
  if (!d) return reject(401, { title: 'Malformed token' }, 'Authenticate', 'Token is not valid base64/JSON.');
  const none = String(d.header.alg).toLowerCase() === 'none';
  if (none && !flags.acceptNone) return reject(401, { title: 'Unsigned token' }, 'Authenticate', 'alg is none. A secure server never accepts unsigned tokens.');
  if (!none && d.signature !== toySign(`${token.split('.')[0]}.${token.split('.')[1]}`, secret)) return reject(401, { title: 'Bad signature' }, 'Authenticate', 'Signature does not match header+payload. The payload was edited, or signed with a different key.');
  if (d.payload.exp != null && d.payload.exp <= now) return reject(401, { title: 'Token expired' }, 'Authenticate', `exp ${d.payload.exp} is in the past (now ${now}). Use the refresh flow.`);
  stages.push({ name: 'Authenticate', ok: true, why: none ? `⚠️ alg=none accepted, so the server trusts "${d.payload.sub}" with no proof` : `Signature valid. You are "${d.payload.sub}" (${d.payload.role}).` });

  const me = d.payload;
  if (route === 'GET /me') return { status: 200, body: { sub: me.sub, role: me.role }, stages };
  if (route === 'GET /admin/users') {
    if (me.role !== 'admin') return reject(403, { title: 'Forbidden' }, 'Authorise', `Role "${me.role}" may not call this. Known identity, not allowed: that is 403, not 401.`);
    stages.push({ name: 'Authorise', ok: true, why: 'Role admin may list users.' });
    return { status: 200, body: Object.keys(USERS), stages };
  }
  const m = route.match(/^GET \/orders\/(\d+)$/);
  if (m) {
    const order = ORDERS[Number(m[1])];
    if (!order) return reject(404, { title: 'Order not found' }, 'Authorise', 'No such order.');
    stages.push({ name: 'Authorise', ok: true, why: 'Role user may read orders.' });
    if (flags.ownership && order.owner !== me.sub && me.role !== 'admin') return reject(404, { title: 'Order not found' }, 'Ownership', `Order ${order.id} belongs to ${order.owner}, not ${me.sub}. Answer 404 so existence is not leaked (403 is also acceptable).`);
    stages.push({ name: 'Ownership', ok: !!flags.ownership, why: flags.ownership ? `You own order ${order.id}.` : `⚠️ No ownership check. ${me.sub} can read ${order.owner}'s order just by changing the id (IDOR).` });
    return { status: 200, body: order, stages, leaked: order.owner !== me.sub && !flags.ownership };
  }
  return reject(404, { title: 'No such route' }, 'Route', 'Unknown route.');
}

/* =====================================================================
   7. Async jobs and webhooks
   ===================================================================== */
export function pollStats(durationMs, intervalMs) {
  const polls = Math.ceil(durationMs / intervalMs);
  return { polls, detectDelayMs: polls * intervalMs - durationMs, wasted: polls - 1 };
}

/* Receiver of webhooks. state: { processed: [ids], credited, rejected }. */
export function receiveWebhook(state, event, { secret, verify, dedupe }) {
  if (verify && event.sig !== toySign(`${event.id}.${event.amount}`, secret)) {
    return { state: { ...state, rejected: state.rejected + 1 }, result: '401 bad signature, ignored' };
  }
  if (dedupe && state.processed.includes(event.id)) return { state, result: '200 duplicate, already processed' };
  return { state: { ...state, processed: [...state.processed, event.id], credited: state.credited + event.amount }, result: '200 processed' };
}
export const signEvent = (id, amount, secret) => ({ id, amount, type: 'payment.succeeded', sig: toySign(`${id}.${amount}`, secret) });

/* At-least-once delivery: if the ack is lost the sender cannot tell and sends again. */
export function deliveries({ ackLostFirst, maxAttempts = 5 }) {
  const out = [{ attempt: 1, ackLost: !!ackLostFirst, delayS: 0 }];
  if (ackLostFirst) for (let a = 2; a <= Math.min(maxAttempts, 2); a++) out.push({ attempt: a, ackLost: false, delayS: 2 ** (a - 1) });
  return out;
}

/* =====================================================================
   8. CORS
   ===================================================================== */
const SAFE_METHODS = ['GET', 'HEAD', 'POST'];
const csv = (s) => String(s || '').split(',').map((x) => x.trim().toLowerCase()).filter(Boolean);

/* req: { pageOrigin, apiOrigin, method, json, authHeader, credentials }
   server: { allowOrigin: '' | '*' | origin | 'reflect', allowMethods, allowHeaders, allowCredentials } */
export function corsCheck(req, server) {
  const steps = [];
  const add = (ok, text) => steps.push({ ok, text });
  if (req.pageOrigin === req.apiOrigin) {
    add(true, 'Same origin: the browser does not apply CORS at all.');
    return { steps, sent: true, readable: true, preflight: false };
  }
  const origin = req.pageOrigin;
  const customHeaders = [req.json ? 'content-type' : null, req.authHeader ? 'authorization' : null].filter(Boolean);
  const simple = SAFE_METHODS.includes(req.method) && !req.authHeader && (!req.json);
  const acao = (srv) => (srv.allowOrigin === 'reflect' ? origin : srv.allowOrigin);
  const originOk = (srv) => {
    const v = acao(srv);
    if (!v) return 'no Access-Control-Allow-Origin header';
    if (v === '*' && req.credentials) return 'Access-Control-Allow-Origin "*" is not allowed with credentials';
    if (v !== '*' && v !== origin) return `Access-Control-Allow-Origin is "${v}", not "${origin}"`;
    if (req.credentials && !srv.allowCredentials) return 'credentials requested but Access-Control-Allow-Credentials is not "true"';
    return null;
  };

  let preflight = false;
  if (!simple) {
    preflight = true;
    add(true, `Not a "simple" request (${[!SAFE_METHODS.includes(req.method) && `method ${req.method}`, req.json && 'Content-Type: application/json', req.authHeader && 'Authorization header'].filter(Boolean).join(', ')}), so the browser first sends OPTIONS (the preflight).`);
    const why = originOk(server);
    if (why) { add(false, `Preflight rejected: ${why}.`); add(false, 'The real request is never sent.'); return { steps, sent: false, readable: false, preflight, error: why }; }
    if (!SAFE_METHODS.includes(req.method) && !csv(server.allowMethods).includes(req.method.toLowerCase())) {
      const e = `method ${req.method} not in Access-Control-Allow-Methods`;
      add(false, `Preflight rejected: ${e}.`); add(false, 'The real request is never sent.');
      return { steps, sent: false, readable: false, preflight, error: e };
    }
    const allowed = csv(server.allowHeaders);
    const missing = customHeaders.filter((h) => !allowed.includes(h));
    if (missing.length) {
      const e = `request header "${missing[0]}" not in Access-Control-Allow-Headers`;
      add(false, `Preflight rejected: ${e}.`); add(false, 'The real request is never sent.');
      return { steps, sent: false, readable: false, preflight, error: e };
    }
    add(true, 'Preflight approved: origin, method and headers are all allowed.');
  } else {
    add(true, 'A "simple" request: sent straight away, no preflight.');
  }
  add(true, `${req.method} sent to the API (the server ran it${req.method === 'POST' ? ' and any side effects happened' : ''}).`);
  const why = originOk(server);
  if (why) {
    add(false, `Response blocked from JavaScript: ${why}.`);
    return { steps, sent: true, readable: false, preflight, error: why };
  }
  add(true, 'Response headers allow this origin: your JavaScript can read the result.');
  return { steps, sent: true, readable: true, preflight };
}

/* =====================================================================
   9. Design drill: "design the API for a booking system"
   ===================================================================== */
export const DRILL = [
  { id: 'create', need: 'A customer reserves seat 12 for tonight\'s show.', options: [
    { t: '`POST /bookings` → **201 Created** + `Location: /bookings/77`', why: 'Plural noun, POST creates, 201 and a Location header tell the client where it lives.' },
    { t: '`POST /createBooking` → 200', why: 'Verb in the URL, and 200 hides that something was created.' },
    { t: '`GET /bookings/create?seat=12` → 200', why: 'GET must be safe. Crawlers, prefetchers and caches will trigger bookings.' },
    { t: '`PUT /bookings` → 200', why: 'PUT replaces a known resource at a known URL. The server should choose the id here.' },
  ], answer: 0, line: 'POST /bookings → 201 + Location' },
  { id: 'dupe', need: 'Two customers click “book seat 12” at the same moment. Only one can win.', options: [
    { t: 'Both get **200**; the later write overwrites the earlier', why: 'Silent overwrite: two people think they own the seat.' },
    { t: 'The loser gets **409 Conflict** (a unique constraint on show+seat decides the winner)', why: 'The request was fine but conflicts with current state. The database constraint makes it race-proof.' },
    { t: 'The loser gets **500** from a crashed query', why: '500 means a server bug. A business conflict is the client\'s to resolve.' },
    { t: 'The loser gets **404**', why: 'The seat exists; nothing is missing.' },
  ], answer: 1, line: 'Seat taken → 409 Conflict (unique constraint)' },
  { id: 'retry', need: 'The mobile app times out on “book” and retries. The first call had actually worked.', options: [
    { t: 'Tell clients never to retry', why: 'Networks fail. Users will tap again regardless.' },
    { t: 'Client sends an **`Idempotency-Key`**; the server stores the response and replays it', why: 'The retry returns the original 201 instead of booking again.' },
    { t: 'Server generates a fresh key on every request', why: 'A new key each time cannot recognise a retry.' },
    { t: 'Switch the endpoint to GET so it is retry-safe', why: 'GET must not change data.' },
  ], answer: 1, line: 'Idempotency-Key header on POST' },
  { id: 'list', need: 'A power user has 40,000 past bookings and the app lists them.', options: [
    { t: '`GET /bookings` returns everything', why: 'Unbounded: slow, huge, and breaks as data grows.' },
    { t: '`GET /bookings?page=2000&size=20` (offset)', why: 'Deep offsets scan and discard rows, and rows shift when new bookings arrive.' },
    { t: '`GET /bookings?limit=20&cursor=<opaque>` and return `next_cursor`', why: 'Stable under inserts and fast at any depth. The cursor stays opaque so you can change it later.' },
    { t: '`GET /getAllBookings?from=1&to=20`', why: 'Verb in the URL and still offset-style paging.' },
  ], answer: 2, line: 'GET /bookings?limit=&cursor= (cursor pagination)' },
  { id: 'pay', need: 'Payment confirmation takes about 20 seconds.', options: [
    { t: 'Hold the HTTP connection open until it finishes', why: 'Proxies and mobile networks will time out first.' },
    { t: 'Return **202 Accepted** + `Location: /bookings/77/payment`; client polls or gets a webhook', why: 'The request is accepted, not done. A status URL or webhook reports the outcome.' },
    { t: 'Return 200 with `{"success": false}` and ask the client to try later', why: '200 for a not-yet-done job misleads clients and monitoring.' },
    { t: 'Return 201 immediately and hope', why: '201 claims the resource exists and the work succeeded.' },
  ], answer: 1, line: 'Slow work → 202 + status URL / webhook' },
  { id: 'idor', need: 'Bob changes `/bookings/77` to `/bookings/78` in his browser and sees Alice\'s booking.', options: [
    { t: 'Use random-looking UUIDs and call it secure', why: 'Obscurity is not authorisation. Leaked or guessed ids still work.' },
    { t: 'Scope every query by the caller (`WHERE id=78 AND user_id=bob`) and answer **404** (or 403)', why: 'Ownership is checked on every object access, so a foreign id behaves like a missing one.' },
    { t: 'Hide the id in the UI', why: 'The API is the boundary, not the UI.' },
    { t: 'Return 401', why: 'Bob IS authenticated. 401 is for “who are you?”.' },
  ], answer: 1, line: 'Ownership check on every read → 404/403' },
  { id: 'invalid', need: 'A request asks for seat number -5.', options: [
    { t: '**422** (or 400) with one error shape: `type`, `title`, `errors`, `request_id`', why: 'Client error, structured, and the same format as every other failure.' },
    { t: '200 with `{"error": "bad seat"}`', why: 'Clients, caches and dashboards all read this as success.' },
    { t: '500 with the stack trace', why: 'Leaks internals and blames the server for a client mistake.' },
    { t: '404', why: 'The route exists; the value is wrong.' },
  ], answer: 0, line: 'Bad input → 422 + problem-details body' },
  { id: 'cancel', need: 'A customer cancels a booking. You must keep it for refunds and audits.', options: [
    { t: '`DELETE /bookings/77` and remove the row', why: 'Destroys the history you must keep.' },
    { t: '`PATCH /bookings/77` with `{"status":"cancelled"}` → 200 (or `POST /bookings/77/cancellation`)', why: 'Cancelling is a state change on a record you keep.' },
    { t: '`GET /bookings/77/cancel`', why: 'GET must not change state.' },
    { t: '`POST /cancelBooking` → 200', why: 'Verb in the URL, no resource.' },
  ], answer: 1, line: 'Cancel = state change (PATCH status), not DELETE' },
  { id: 'abuse', need: 'A script hits `/bookings` 500 times a second from one API key.', options: [
    { t: 'Do nothing; autoscale', why: 'You pay for abuse and every other tenant suffers.' },
    { t: '**429 Too Many Requests** with `Retry-After` and rate-limit headers (token bucket per key)', why: 'Tells well-behaved clients exactly when to retry.' },
    { t: 'Return 503 to everyone', why: 'Punishes honest users for one bad key.' },
    { t: 'Close the TCP connection silently', why: 'Clients cannot tell what happened and retry harder.' },
  ], answer: 1, line: 'Abuse → 429 + Retry-After' },
  { id: 'lost', need: 'The same booking is edited in two browser tabs. The second save should not silently erase the first.', options: [
    { t: 'Last write wins', why: 'Silent lost update.' },
    { t: 'Return an **ETag** on GET; require **`If-Match`** on PATCH; answer **412 Precondition Failed** on a mismatch', why: 'Optimistic concurrency: the second tab learns its copy is stale.' },
    { t: 'Lock the booking until the user closes the tab', why: 'Locks held by humans leak and block everyone.' },
    { t: 'Reject all edits', why: 'Not a solution.' },
  ], answer: 1, line: 'ETag + If-Match → 412 on stale edit' },
];

export function scoreDrill(picks) {
  let right = 0;
  DRILL.forEach((q, i) => { if (picks[i] === q.answer) right++; });
  const pct = Math.round((right / DRILL.length) * 100);
  const level = pct >= 90 ? 'Interview ready' : pct >= 70 ? 'Solid, tighten the gaps' : pct >= 40 ? 'Needs another pass' : 'Start from lesson 1';
  return { right, total: DRILL.length, pct, level };
}
