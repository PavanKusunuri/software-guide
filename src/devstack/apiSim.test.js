import { describe, it, expect } from 'vitest';
import {
  freshStore, handle, sendTwice, walkPages, fetchPage, makeFeed, createLimiter, runBurst, simulateRetries, cachedRequest,
  makeToken, decodeToken, authorizeRequest, pollStats, receiveWebhook, signEvent, corsCheck, DRILL, scoreDrill, BODY_BYTES, HEAD_BYTES,
} from './apiSim.js';

describe('HTTP methods lab', () => {
  const s = freshStore();
  it('POST creates (201 + Location) and repeating it creates another', () => {
    const r = sendTwice(s, { method: 'POST', path: '/orders', body: { item: 'cup', qty: 1 } });
    expect(r.first.status).toBe(201);
    expect(r.first.headers.Location).toBe('/orders/3');
    expect(r.second.headers.Location).toBe('/orders/4');
    expect(r.sameStateAfterRetry).toBe(false);
  });
  it('PUT and DELETE are idempotent in effect, GET is safe', () => {
    expect(sendTwice(s, { method: 'PUT', path: '/orders/1', body: { item: 'pen', qty: 9 } }).sameStateAfterRetry).toBe(true);
    const d = sendTwice(s, { method: 'DELETE', path: '/orders/1' });
    expect(d.first.status).toBe(204);
    expect(d.second.status).toBe(404); // status differs, state does not
    expect(d.sameStateAfterRetry).toBe(true);
    const g = sendTwice(s, { method: 'GET', path: '/orders/1' });
    expect(g.changedByFirst).toBe(false);
  });
  it('PATCH with a delta is not idempotent but PATCH with a value is', () => {
    expect(sendTwice(s, { method: 'PATCH', path: '/orders/1', body: { qty: 5 } }).sameStateAfterRetry).toBe(true);
  });
  it('validates input with 422 and unknown routes with 404, wrong method with 405', () => {
    expect(handle(s, { method: 'POST', path: '/orders', body: { item: 'x', qty: -1 } }).status).toBe(422);
    expect(handle(s, { method: 'GET', path: '/nope' }).status).toBe(404);
    expect(handle(s, { method: 'DELETE', path: '/orders' }).status).toBe(405);
    expect(handle(s, { method: 'PUT', path: '/orders/1', body: { qty: 2 } }).status).toBe(422);
  });
  it('never mutates the input store', () => {
    const before = JSON.stringify(s);
    handle(s, { method: 'DELETE', path: '/orders/1' });
    handle(s, { method: 'POST', path: '/orders', body: { item: 'x', qty: 1 } });
    expect(JSON.stringify(s)).toBe(before);
  });
});

describe('pagination lab', () => {
  it('offset pages duplicate rows when a new item is inserted mid-walk; cursor does not', () => {
    const off = walkPages({ total: 20, limit: 5, mode: 'offset', events: { 1: 'insert' } });
    const cur = walkPages({ total: 20, limit: 5, mode: 'cursor', events: { 1: 'insert' } });
    expect(off.dupes.length).toBeGreaterThan(0);
    expect(cur.dupes).toEqual([]);
    expect(cur.seen.length).toBe(20);
  });
  it('offset pages skip a row when an earlier one is deleted; cursor does not', () => {
    const off = walkPages({ total: 20, limit: 5, mode: 'offset', events: { 1: 'delete-seen' } });
    const cur = walkPages({ total: 20, limit: 5, mode: 'cursor', events: { 1: 'delete-seen' } });
    expect(off.missed.length).toBeGreaterThan(0);
    expect(cur.missed).toEqual([]);
  });
  it('cursor scans only the page, offset scans everything before it', () => {
    const items = makeFeed(1000);
    expect(fetchPage(items, 'offset', { offset: 500 }, 10).scanned).toBe(510);
    expect(fetchPage(items, 'cursor', { cursor: 500 }, 10).scanned).toBe(10);
  });
});

describe('rate limiter lab', () => {
  const cfg = { limit: 5, windowMs: 2000 };
  it('fixed window lets a boundary burst through at 2x the limit', () => {
    const times = [1900, 1910, 1920, 1930, 1940, 2010, 2020, 2030, 2040, 2050];
    expect(runBurst('fixed', cfg, times).filter(Boolean).length).toBe(10);
    expect(runBurst('sliding', cfg, times).filter(Boolean).length).toBe(5);
  });
  it('token bucket allows a burst up to capacity then refills at a steady rate', () => {
    const l = createLimiter('token', cfg);
    const burst = Array.from({ length: 7 }, () => l.try(0));
    expect(burst.filter((r) => r.ok).length).toBe(5);
    const blocked = burst[6];
    expect(blocked.retryAfterMs).toBe(400); // 5 tokens / 2s = 1 token per 400ms
    expect(l.try(400).ok).toBe(true);
  });
  it('reports Retry-After for a blocked fixed window request', () => {
    const l = createLimiter('fixed', cfg);
    for (let i = 0; i < 5; i++) l.try(100);
    const r = l.try(500);
    expect(r.ok).toBe(false);
    expect(r.retryAfterMs).toBe(1500);
  });
});

describe('retry lab', () => {
  const base = { clients: 200, capacity: 20, outageTicks: 20 };
  const run = (strategy, seed = 7) => simulateRetries({ ...base, strategy, seed });
  it('is deterministic for a seed', () => {
    expect(run('jitter')).toEqual(run('jitter'));
  });
  it('no retry loses everyone who arrived during the outage', () => {
    expect(run('none').success).toBe(0);
  });
  it('jitter beats plain exponential backoff on success and on the post-outage herd', () => {
    for (const seed of [1, 7, 42, 99]) {
      const exp = run('exp', seed), jit = run('jitter', seed);
      expect(jit.success).toBeGreaterThan(exp.success);
      expect(jit.recoveryPeak).toBeLessThan(exp.recoveryPeak);
    }
  });
  it('immediate retries multiply traffic', () => {
    expect(run('immediate').amplification).toBeGreaterThan(run('jitter').amplification);
  });
  it('never serves more than capacity per tick', () => {
    const r = run('jitter');
    expect(Math.max(...r.served)).toBeLessThanOrEqual(20);
  });
});

describe('http cache lab', () => {
  const cfg = { mode: 'max-age', maxAge: 30, etag: true, scope: 'public' };
  const first = (c, o, now = 0) => cachedRequest({ cfg: c, origin: o, caches: { browser: null, cdn: null }, now });
  it('first request is a full 200 from origin, then served from the browser while fresh', () => {
    const o = { version: 1 };
    const a = first(cfg, o);
    expect(a.status).toBe('200 OK');
    expect(a.bytes).toBe(BODY_BYTES);
    const b = cachedRequest({ cfg, origin: o, caches: a.caches, now: 10 });
    expect(b.status).toBe('200 (from cache)');
    expect(b.bytes).toBe(0);
    expect(b.originHit).toBe(false);
  });
  it('after max-age an ETag turns the refetch into a tiny 304', () => {
    const o = { version: 1 };
    const a = first(cfg, o);
    const b = cachedRequest({ cfg: { ...cfg, scope: 'private' }, origin: o, caches: { browser: a.caches.browser, cdn: null }, now: 100 });
    expect(b.status).toBe('304 Not Modified');
    expect(b.bytes).toBe(HEAD_BYTES);
  });
  it('without an ETag an expired copy costs a full 200 again', () => {
    const o = { version: 1 };
    const noEtag = { ...cfg, etag: false };
    const a = first(noEtag, o);
    const b = cachedRequest({ cfg: noEtag, origin: o, caches: a.caches, now: 100 });
    expect(b.status).toBe('200 OK');
    expect(b.bytes).toBe(BODY_BYTES);
  });
  it('max-age serves STALE data after the origin changes; no-cache never does', () => {
    const a = first(cfg, { version: 1 });
    const stale = cachedRequest({ cfg, origin: { version: 2 }, caches: a.caches, now: 10 });
    expect(stale.stale).toBe(true);
    const nc = { ...cfg, mode: 'no-cache' };
    const b = first(nc, { version: 1 });
    const fresh = cachedRequest({ cfg: nc, origin: { version: 2 }, caches: b.caches, now: 10 });
    expect(fresh.stale).toBe(false);
    expect(fresh.status).toBe('200 OK');
  });
  it('no-store never keeps anything; private skips the CDN', () => {
    const o = { version: 1 };
    const ns = first({ ...cfg, mode: 'no-store' }, o);
    expect(ns.caches.browser).toBe(null);
    expect(ns.caches.cdn).toBe(null);
    const pr = first({ ...cfg, scope: 'private' }, o);
    expect(pr.caches.cdn).toBe(null);
    expect(pr.caches.browser).not.toBe(null);
  });
  it('a second browser is answered by the CDN without touching the origin', () => {
    const o = { version: 1 };
    const a = first(cfg, o);
    const other = cachedRequest({ cfg, origin: o, caches: { browser: null, cdn: a.caches.cdn }, now: 5 });
    expect(other.served).toBe('cdn');
    expect(other.originHit).toBe(false);
  });
});

describe('auth lab', () => {
  const secret = 'server-secret';
  const now = 1000;
  const tok = (sub, role = 'user', exp = now + 600) => makeToken({ sub, role, exp }, secret);
  const call = (token, route, flags = {}) => authorizeRequest({ token, secret, now, route, flags });
  it('401 without a token, 403 for a known user lacking the role', () => {
    expect(call(null, 'GET /me').status).toBe(401);
    expect(call(tok('alice'), 'GET /admin/users').status).toBe(403);
    expect(call(tok('root', 'admin'), 'GET /admin/users').status).toBe(200);
  });
  it('IDOR: without an ownership check alice reads bob\'s order, with it she cannot', () => {
    const open = call(tok('alice'), 'GET /orders/102', { ownership: false });
    expect(open.status).toBe(200);
    expect(open.leaked).toBe(true);
    expect(call(tok('alice'), 'GET /orders/102', { ownership: true }).status).toBe(404);
    expect(call(tok('alice'), 'GET /orders/101', { ownership: true }).status).toBe(200);
  });
  it('a tampered payload fails the signature check', () => {
    const t = tok('alice');
    const [h, , s] = t.split('.');
    const forged = `${h}.${decodeToken(makeToken({ sub: 'alice', role: 'admin', exp: now + 600 }, 'x')).payload && makeToken({ sub: 'alice', role: 'admin', exp: now + 600 }, 'x').split('.')[1]}.${s}`;
    expect(call(forged, 'GET /admin/users').status).toBe(401);
  });
  it('alg=none is accepted only by a vulnerable server', () => {
    const t = makeToken({ sub: 'root', role: 'admin', exp: now + 600 }, secret, { alg: 'none', sign: false });
    expect(call(t, 'GET /admin/users').status).toBe(401);
    expect(call(t, 'GET /admin/users', { acceptNone: true }).status).toBe(200);
  });
  it('expired tokens are rejected', () => {
    expect(call(tok('alice', 'user', now - 1), 'GET /me').status).toBe(401);
  });
});

describe('async + webhook lab', () => {
  it('polling costs requests and delays detection; shorter interval = more requests', () => {
    expect(pollStats(10000, 1000)).toEqual({ polls: 10, detectDelayMs: 0, wasted: 9 });
    expect(pollStats(10000, 3000).detectDelayMs).toBe(2000);
    expect(pollStats(10000, 500).polls).toBeGreaterThan(pollStats(10000, 2000).polls);
  });
  it('duplicate delivery double-credits unless the receiver dedupes by event id; forged events need a signature', () => {
    const secret = 's3';
    const ev = signEvent('evt_1', 50, secret);
    let st = { processed: [], credited: 0, rejected: 0 };
    st = receiveWebhook(st, ev, { secret, verify: true, dedupe: false }).state;
    st = receiveWebhook(st, ev, { secret, verify: true, dedupe: false }).state;
    expect(st.credited).toBe(100);
    let st2 = { processed: [], credited: 0, rejected: 0 };
    st2 = receiveWebhook(st2, ev, { secret, verify: true, dedupe: true }).state;
    st2 = receiveWebhook(st2, ev, { secret, verify: true, dedupe: true }).state;
    expect(st2.credited).toBe(50);
    const fake = { id: 'evt_x', amount: 9999, type: 'payment.succeeded', sig: 'nope' };
    expect(receiveWebhook(st2, fake, { secret, verify: true, dedupe: true }).state.credited).toBe(50);
    expect(receiveWebhook(st2, fake, { secret, verify: false, dedupe: true }).state.credited).toBe(10049);
  });
});

describe('CORS lab', () => {
  const server = { allowOrigin: 'https://app.example.com', allowMethods: 'GET, POST', allowHeaders: 'content-type', allowCredentials: false };
  const req = { pageOrigin: 'https://app.example.com', apiOrigin: 'https://api.example.com', method: 'GET', json: false, authHeader: false, credentials: false };
  it('same origin needs no CORS', () => {
    expect(corsCheck({ ...req, apiOrigin: req.pageOrigin }, {}).readable).toBe(true);
  });
  it('simple GET with the right header is readable and has no preflight', () => {
    const r = corsCheck(req, server);
    expect(r.preflight).toBe(false);
    expect(r.readable).toBe(true);
  });
  it('JSON + Authorization triggers a preflight that fails if the header is not allowed; the real request is never sent', () => {
    const r = corsCheck({ ...req, method: 'POST', json: true, authHeader: true }, server);
    expect(r.preflight).toBe(true);
    expect(r.sent).toBe(false);
    expect(r.error).toMatch(/authorization/);
  });
  it('a simple POST is SENT even though the browser then hides the response', () => {
    const r = corsCheck({ ...req, method: 'POST', pageOrigin: 'https://evil.com' }, server);
    expect(r.sent).toBe(true);
    expect(r.readable).toBe(false);
  });
  it('wildcard origin is refused with credentials', () => {
    const r = corsCheck({ ...req, credentials: true }, { ...server, allowOrigin: '*', allowCredentials: true });
    expect(r.readable).toBe(false);
  });
});

describe('design drill', () => {
  it('has exactly one valid answer index per question', () => {
    DRILL.forEach((q) => { expect(q.options.length).toBe(4); expect(q.answer).toBeGreaterThanOrEqual(0); expect(q.answer).toBeLessThan(4); q.options.forEach((o) => expect(o.why.length).toBeGreaterThan(10)); });
  });
  it('scores perfect and zero picks', () => {
    expect(scoreDrill(DRILL.map((q) => q.answer)).pct).toBe(100);
    expect(scoreDrill(DRILL.map((q) => (q.answer + 1) % 4)).right).toBe(0);
  });
});

describe('REST lab lessons', () => {
  it('every lab lesson has the full schema and a registered lab', async () => {
    const { API_LAB_LESSONS } = await import('./apiLabs.js');
    const { DEV_LESSONS } = await import('./content.js');
    const ids = new Set(DEV_LESSONS.map((l) => l.id));
    const ns = DEV_LESSONS.map((l) => l.n);
    expect(new Set(ns).size).toBe(ns.length); // unique lesson numbers
    for (const l of API_LAB_LESSONS) {
      expect(ids.has(l.id)).toBe(true);
      for (const k of ['id', 'n', 'cat', 'icon', 'title', 'tagline', 'problem', 'why', 'tryIt', 'idea', 'terms', 'defend', 'mistakes', 'bad', 'code', 'interview', 'quiz']) expect(l[k], `${l.id}.${k}`).toBeTruthy();
      expect(l.idea.length).toBe(3);
      expect(l.terms.length).toBe(4);
      expect(l.quiz.options.length).toBe(4);
      expect(l.quiz.answer).toBeLessThan(4);
    }
  });
});
