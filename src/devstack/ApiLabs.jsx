import { useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { rich } from '../playbook/kit.jsx';
import {
  METHOD_FACTS, freshStore, handle, sendTwice,
  makeFeed, addNewest, fetchPage,
  createLimiter,
  RETRY_STRATEGIES, simulateRetries,
  cachedRequest, BODY_BYTES,
  makeToken, decodeToken, encodePart, authorizeRequest, USERS,
  pollStats, receiveWebhook, signEvent, deliveries,
  corsCheck,
  DRILL, scoreDrill,
} from './apiSim.js';
import { shuffled } from '../shuffled.js';
import './apiLabs.css';

const Btn = ({ on, className = '', ...p }) => <button type="button" className={`al-btn ${on ? 'on' : ''} ${className}`} {...p} />;
const klass = (s) => (s >= 500 ? 'bad' : s >= 400 ? 'warn' : 'ok');
const Json = ({ v }) => <pre className="al-json">{v == null ? '(no body)' : JSON.stringify(v, null, 2)}</pre>;
const Panel = ({ title, children, className = '' }) => <div className={`al-panel ${className}`}>{title && <h4>{title}</h4>}{children}</div>;
const Hint = ({ children }) => <p className="al-hint">{children}</p>;

/* =====================================================================
   1. HTTP methods console
   ===================================================================== */
const PRESETS = [
  { label: 'GET /orders', method: 'GET', path: '/orders', body: '' },
  { label: 'POST a new order', method: 'POST', path: '/orders', body: '{"item":"cup","qty":1}' },
  { label: 'PUT replace #1', method: 'PUT', path: '/orders/1', body: '{"item":"pen","qty":9}' },
  { label: 'PATCH #1 qty', method: 'PATCH', path: '/orders/1', body: '{"qty":5}' },
  { label: 'DELETE #2', method: 'DELETE', path: '/orders/2', body: '' },
  { label: 'POST with qty -1', method: 'POST', path: '/orders', body: '{"item":"cup","qty":-1}' },
];

function MethodsLab() {
  const [store, setStore] = useState(freshStore);
  const [form, setForm] = useState(PRESETS[1]);
  const [log, setLog] = useState([]);
  const [verdict, setVerdict] = useState(null);

  const send = (twice) => {
    let body = {};
    if (form.body.trim()) {
      try { body = JSON.parse(form.body); } catch {
        setLog((l) => [{ req: form, res: { status: 400, body: { title: 'Malformed JSON body' }, headers: {} } }, ...l].slice(0, 8));
        return;
      }
    }
    const req = { method: form.method, path: form.path, body };
    if (twice) {
      const r = sendTwice(store, req);
      setStore(r.second.store);
      setLog((l) => [{ req, res: r.second, retry: true }, { req, res: r.first }, ...l].slice(0, 8));
      setVerdict(!r.changedByFirst ? 'safe' : r.sameStateAfterRetry ? 'idem' : 'danger');
    } else {
      const r = handle(store, req);
      setStore(r.store);
      setLog((l) => [{ req, res: r }, ...l].slice(0, 8));
      setVerdict(null);
    }
  };
  const orders = Object.values(store.orders);
  const facts = METHOD_FACTS[form.method];
  return (
    <div className="al-grid2">
      <div>
        <Panel title="1 · Build a request">
          <div className="al-chips">{PRESETS.map((p) => <Btn key={p.label} on={p.label === form.label} onClick={() => { setForm(p); setVerdict(null); }}>{p.label}</Btn>)}</div>
          <div className="al-row">
            <select className="al-in" value={form.method} onChange={(e) => setForm({ ...form, label: '', method: e.target.value })} aria-label="Method">{Object.keys(METHOD_FACTS).map((m) => <option key={m}>{m}</option>)}</select>
            <input className="al-in grow" value={form.path} onChange={(e) => setForm({ ...form, label: '', path: e.target.value })} aria-label="Path" />
          </div>
          <textarea className="al-in" rows={2} value={form.body} placeholder="JSON body (optional)" onChange={(e) => setForm({ ...form, label: '', body: e.target.value })} aria-label="Body" />
          <div className="al-row">
            <Btn className="primary" onClick={() => send(false)}>Send</Btn>
            <Btn className="accent" onClick={() => send(true)}>Send it twice (simulate a retry)</Btn>
            <Btn onClick={() => { setStore(freshStore()); setLog([]); setVerdict(null); }}>Reset data</Btn>
          </div>
          <AnimatePresence>
            {verdict && (
              <motion.p key={verdict} className={`al-verdict ${verdict}`} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
                {verdict === 'safe' && <>🟢 <b>Safe.</b> Nothing changed on the server. Retry or prefetch it freely.</>}
                {verdict === 'idem' && <>🟡 <b>Idempotent in effect.</b> The second call left the data exactly as the first did. The status code may differ (try DELETE).</>}
                {verdict === 'danger' && <>🔴 <b>Not idempotent.</b> The retry changed the data again. A timeout-and-retry here creates duplicates.</>}
              </motion.p>
            )}
          </AnimatePresence>
        </Panel>
        <Panel title="Server state (orders table)">
          <div className="al-orders">
            <AnimatePresence initial={false}>
              {orders.map((o) => (
                <motion.div key={`${o.id}-${o.item}-${o.qty}`} layout initial={{ opacity: 0, x: -14, background: 'rgba(76,201,240,.35)' }} animate={{ opacity: 1, x: 0, background: 'rgba(255,255,255,.05)' }} exit={{ opacity: 0, x: 20 }} className="al-order">
                  <b>#{o.id}</b><span>{o.item}</span><em>qty {o.qty}</em>
                </motion.div>
              ))}
            </AnimatePresence>
            {!orders.length && <Hint>No orders. POST one.</Hint>}
          </div>
        </Panel>
      </div>
      <div>
        <Panel title="2 · What came back">
          {!log.length && <Hint>Send something. Each response shows the status, headers and body.</Hint>}
          <div className="al-log">
            <AnimatePresence initial={false}>
              {log.map((e, i) => (
                <motion.div key={`${log.length - i}`} layout initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="al-entry">
                  <div className="al-req"><code>{e.req.method} {e.req.path}</code>{e.retry && <span className="al-tag">retry</span>}</div>
                  <div className={`al-status ${klass(e.res.status)}`}>{e.res.status}{Object.entries(e.res.headers || {}).map(([k, v]) => <i key={k}> · {k}: {v}</i>)}</div>
                  {e.res.body != null && <Json v={e.res.body} />}
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </Panel>
        <Panel title={`3 · Rules for ${form.method}`}>
          <table className="al-table"><thead><tr><th>Method</th><th>Safe</th><th>Idempotent</th><th>Cacheable</th></tr></thead>
            <tbody>{Object.entries(METHOD_FACTS).map(([m, f]) => (
              <tr key={m} className={m === form.method ? 'hl' : ''}><td><b>{m}</b></td><td>{f.safe ? '✅' : '—'}</td><td>{f.idempotent ? '✅' : '—'}</td><td>{f.cacheable ? '✅' : '—'}</td></tr>
            ))}</tbody></table>
          <Hint>{facts.safe ? 'Safe methods never change data, so crawlers, prefetchers and caches may call them.' : facts.idempotent ? 'Idempotent: repeating it has the same effect as once, so retries are safe.' : 'Neither safe nor idempotent: a retry can repeat the side effect. Protect it with an Idempotency-Key.'}</Hint>
        </Panel>
      </div>
    </div>
  );
}

/* =====================================================================
   2. Pagination: offset vs cursor
   ===================================================================== */
const LIMIT = 4;
const initFeed = () => ({ items: makeFeed(14), page: {}, pages: [], seen: [], done: false });

function PaginationLab() {
  const [mode, setMode] = useState('offset');
  const [s, setS] = useState(initFeed);
  const [deep, setDeep] = useState(3);

  const next = () => setS((c) => {
    if (c.done) return c;
    const r = fetchPage(c.items, mode, c.page, LIMIT);
    return { ...c, page: r.next, done: r.done, pages: [...c.pages, { rows: r.rows, dup: r.rows.filter((x) => c.seen.includes(x.id)).map((x) => x.id), scanned: r.scanned }], seen: [...c.seen, ...r.rows.map((x) => x.id)] };
  });
  const insert = () => setS((c) => ({ ...c, items: addNewest(c.items) }));
  const removeSeen = () => setS((c) => { const id = c.seen.find((x) => c.items.some((i) => i.id === x)); return id == null ? c : { ...c, items: c.items.filter((i) => i.id !== id) }; });
  const switchMode = (m) => { setMode(m); setS(initFeed()); };

  const where = {};
  s.pages.forEach((p, n) => p.rows.forEach((r) => { (where[r.id] ||= []).push(n + 1); }));
  const dupes = s.pages.reduce((a, p) => a + p.dup.length, 0);
  const skipped = mode === 'offset' ? s.items.filter((it, idx) => !s.seen.includes(it.id) && idx < (s.page.offset || 0)) : [];
  const pg = 10 ** deep;
  const offRows = pg * 20, curRows = 20, ms = (n) => Math.max(0.05, n / 2000);

  return (
    <div>
      <div className="al-row wrap">
        <Btn on={mode === 'offset'} onClick={() => switchMode('offset')}>OFFSET · <code>?page=2&amp;size=4</code></Btn>
        <Btn on={mode === 'cursor'} onClick={() => switchMode('cursor')}>CURSOR · <code>?cursor=…&amp;limit=4</code></Btn>
      </div>
      <div className="al-grid2">
        <Panel title="The server's feed (newest first)">
          <div className="al-feed">
            <AnimatePresence initial={false}>
              {s.items.map((it) => (
                <motion.div layout key={it.id} initial={{ opacity: 0, scale: 0.9, background: 'rgba(46,204,113,.4)' }} animate={{ opacity: 1, scale: 1, background: 'rgba(255,255,255,.05)' }} exit={{ opacity: 0, height: 0 }} className={`al-post ${where[it.id] ? 'seen' : ''}`}>
                  <b>#{it.id}</b><span>{it.title}</span>
                  {where[it.id] && <em>{where[it.id].map((n) => `page ${n}`).join(', ')}</em>}
                  {skipped.includes(it) && <em className="bad">will be skipped</em>}
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </Panel>
        <Panel title="What the client has received">
          <div className="al-row wrap">
            <Btn className="primary" onClick={next} disabled={s.done}>Fetch next page ({LIMIT})</Btn>
            <Btn className="accent" onClick={insert}>📮 New post arrives</Btn>
            <Btn onClick={removeSeen}>🗑 Delete a post already seen</Btn>
            <Btn onClick={() => setS(initFeed())}>Reset</Btn>
          </div>
          <Hint>Fetch page 1, then make the feed change, then fetch page 2. This is what happens in production while someone scrolls.</Hint>
          <div className="al-pages">
            {s.pages.map((p, n) => (
              <motion.div key={n} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="al-pg">
                <small>page {n + 1} · DB scanned {p.scanned} rows</small>
                <div>{p.rows.map((r) => <span key={r.id} className={`al-id ${p.dup.includes(r.id) ? 'dup' : ''}`}>#{r.id}{p.dup.includes(r.id) ? ' dup!' : ''}</span>)}</div>
              </motion.div>
            ))}
            {s.done && <Hint>End of feed.</Hint>}
          </div>
          <div className="al-stats">
            <div className={dupes ? 'bad' : ''}><b>{dupes}</b><span>duplicates shown</span></div>
            <div className={skipped.length ? 'bad' : ''}><b>{skipped.length}</b><span>posts skipped</span></div>
          </div>
        </Panel>
      </div>
      <Panel title="Cost at depth: a table with 10 million rows, page size 20">
        <label className="al-slider">Page number: <b>{pg.toLocaleString()}</b>
          <input type="range" min={0} max={5} value={deep} onChange={(e) => setDeep(+e.target.value)} aria-label="Page depth" /></label>
        <div className="al-bars">
          <div><span>OFFSET scans &amp; discards</span><div className="al-bar"><i className="bad" style={{ width: `${Math.max(1, (offRows / 2000000) * 100)}%` }} /></div><em>{offRows.toLocaleString()} rows · ~{ms(offRows).toFixed(ms(offRows) < 1 ? 2 : 0)} ms</em></div>
          <div><span>CURSOR (index seek)</span><div className="al-bar"><i className="ok" style={{ width: `${Math.max(1, (curRows / 2000000) * 100)}%` }} /></div><em>{curRows} rows · ~{ms(curRows).toFixed(2)} ms</em></div>
        </div>
      </Panel>
    </div>
  );
}

/* =====================================================================
   3. Rate limiting: three algorithms on the same traffic
   ===================================================================== */
const RL_CFG = { limit: 5, windowMs: 2000 };
const RL_KINDS = [
  ['fixed', 'Fixed window', '5 per fixed 2 s block'],
  ['sliding', 'Sliding window', '5 in any 2 s'],
  ['token', 'Token bucket', 'holds 5, refills 2.5 / s'],
];
const SPAN = 8000;

function newRl() {
  return { now: 0, limiters: Object.fromEntries(RL_KINDS.map(([k]) => [k, createLimiter(k, RL_CFG)])), ev: Object.fromEntries(RL_KINDS.map(([k]) => [k, []])), tot: Object.fromEntries(RL_KINDS.map(([k]) => [k, { ok: 0, no: 0 }])), last: {}, queue: [], autoNext: 0 };
}

function RateLimitLab() {
  const sim = useRef(null);
  if (!sim.current) sim.current = newRl();
  const [, bump] = useReducer((x) => x + 1, 0);
  const [running, setRunning] = useState(true);
  const [auto, setAuto] = useState(false);
  const [msg, setMsg] = useState('');
  const autoRef = useRef(false);

  const fire = (t) => {
    const S = sim.current;
    RL_KINDS.forEach(([k]) => {
      const r = S.limiters[k].try(t);
      S.ev[k].push({ t, ok: r.ok });
      S.ev[k] = S.ev[k].filter((e) => e.t > t - SPAN * 2);
      S.tot[k][r.ok ? 'ok' : 'no']++;
      S.last[k] = r;
    });
  };
  useEffect(() => {
    if (!running) return undefined;
    const id = setInterval(() => {
      const S = sim.current;
      S.now += 100;
      const due = [];
      while (S.queue.length && S.queue[0] <= S.now) due.push(S.queue.shift());
      if (autoRef.current) while (S.autoNext <= S.now) { due.push(S.autoNext); S.autoNext += 1000 / 3; }
      due.sort((a, b) => a - b).forEach(fire);
      bump();
    }, 100);
    return () => clearInterval(id);
  }, [running]);

  const S = sim.current;
  const now = S.now;
  const burst = (n) => { for (let i = 0; i < n; i++) S.queue.push(S.now + i * 30); S.queue.sort((a, b) => a - b); setMsg(`Sending ${n} requests in about ${n * 30} ms…`); bump(); };
  const boundary = () => {
    let b = (Math.floor(S.now / RL_CFG.windowMs) + 1) * RL_CFG.windowMs;
    if (b - S.now < 400) b += RL_CFG.windowMs;
    for (let i = 0; i < 5; i++) S.queue.push(b - 250 + i * 20, b + 30 + i * 20);
    S.queue.sort((a, b2) => a - b2);
    setMsg(`Attack queued: 5 requests just before the window boundary at ${(b / 1000).toFixed(1)} s, 5 just after. Watch the fixed window.`);
    bump();
  };
  const toggleAuto = () => { autoRef.current = !auto; S.autoNext = S.now; setAuto(!auto); };
  const x = (t) => ((t - (now - SPAN)) / SPAN) * 300;

  return (
    <div>
      <div className="al-row wrap">
        <Btn className="primary" onClick={() => burst(1)}>Send 1 request</Btn>
        <Btn onClick={() => burst(10)}>Burst ×10</Btn>
        <Btn className="accent" onClick={boundary}>⚔️ Boundary attack</Btn>
        <Btn on={auto} onClick={toggleAuto}>{auto ? '⏸ Steady 3 req/s' : '▶ Steady 3 req/s'}</Btn>
        <Btn on={!running} onClick={() => setRunning(!running)}>{running ? 'Pause clock' : 'Resume clock'}</Btn>
        <Btn onClick={() => { sim.current = newRl(); autoRef.current = false; setAuto(false); setMsg(''); bump(); }}>Reset</Btn>
        <span className="al-clock">t = {(now / 1000).toFixed(1)} s</span>
      </div>
      {msg && <Hint>{msg}</Hint>}
      <div className="al-grid3">
        {RL_KINDS.map(([k, name, rule]) => {
          const v = S.limiters[k].view(now);
          const last = S.last[k];
          const pct = k === 'token' ? (v.tokens / v.capacity) * 100 : (v.used / v.limit) * 100;
          return (
            <Panel key={k} title={name} className="al-rl">
              <small>{rule}</small>
              <div className="al-meter"><i className={k === 'token' ? 'tok' : pct >= 100 ? 'bad' : ''} style={{ width: `${Math.min(100, pct)}%` }} /><span>{k === 'token' ? `${v.tokens.toFixed(1)} / ${v.capacity} tokens` : `${v.used} / ${v.limit} used`}</span></div>
              <svg viewBox="0 0 300 64" className="al-tl" role="img" aria-label={`${name} request timeline`}>
                {k === 'fixed' && Array.from({ length: 6 }, (_, i) => Math.floor((now - SPAN) / RL_CFG.windowMs) * RL_CFG.windowMs + (i + 1) * RL_CFG.windowMs).filter((b) => b <= now && x(b) >= 0).map((b) => <line key={b} x1={x(b)} x2={x(b)} y1="2" y2="62" className="al-win" />)}
                {k === 'sliding' && <rect x={Math.max(0, x(now - RL_CFG.windowMs))} y="2" width={300 - Math.max(0, x(now - RL_CFG.windowMs))} height="60" className="al-slide" />}
                {S.ev[k].filter((e) => e.t > now - SPAN).map((e, i) => <circle key={`${e.t}-${i}`} cx={x(e.t)} cy={14 + (i % 5) * 9} r="3.6" className={e.ok ? 'okc' : 'noc'} />)}
              </svg>
              <div className="al-stats">
                <div><b>{S.tot[k].ok}</b><span>allowed</span></div>
                <div className={S.tot[k].no ? 'bad' : ''}><b>{S.tot[k].no}</b><span>blocked (429)</span></div>
              </div>
              <p className={`al-last ${last ? (last.ok ? 'ok' : 'bad') : ''}`}>{last ? (last.ok ? `200 OK · X-RateLimit-Remaining: ${last.remaining}` : `429 Too Many Requests · Retry-After: ${Math.ceil(last.retryAfterMs / 1000 * 10) / 10}s`) : 'no requests yet'}</p>
            </Panel>
          );
        })}
      </div>
      <Hint>Dashed lines are the fixed window boundaries. The attack sends 10 requests in about 300 ms, all “allowed” by the fixed window because the counter resets in the middle of the burst. The sliding window and token bucket cap the same traffic at 5.</Hint>
    </div>
  );
}

/* =====================================================================
   4. Retries, backoff and jitter
   ===================================================================== */
function RetryLab() {
  const [strategy, setStrategy] = useState('exp');
  const [clients, setClients] = useState(200);
  const [outage, setOutage] = useState(20);
  const [seed, setSeed] = useState(7);
  const r = useMemo(() => simulateRetries({ strategy, clients, outageTicks: outage, seed }), [strategy, clients, outage, seed]);
  const all = useMemo(() => Object.keys(RETRY_STRATEGIES).map((k) => [k, simulateRetries({ strategy: k, clients, outageTicks: outage, seed })]), [clients, outage, seed]);
  const [t, setT] = useState(0);
  useEffect(() => {
    setT(0);
    const id = setInterval(() => setT((v) => (v >= 160 ? v : v + 2)), 35);
    return () => clearInterval(id);
  }, [r]);
  const W = 640, H = 190, n = r.load.length, bw = W / n;
  const max = Math.max(r.peak, r.capacity * 2, 40);
  const y = (v) => H - 18 - (v / max) * (H - 30);
  const shown = Math.min(t, n);
  return (
    <div>
      <div className="al-chips">{Object.entries(RETRY_STRATEGIES).map(([k, s]) => <Btn key={k} on={k === strategy} onClick={() => setStrategy(k)}>{s.label}</Btn>)}</div>
      <Hint>{RETRY_STRATEGIES[strategy].hint}</Hint>
      <div className="al-row wrap">
        <label className="al-slider">Clients: <b>{clients}</b><input type="range" min={50} max={400} step={50} value={clients} onChange={(e) => setClients(+e.target.value)} /></label>
        <label className="al-slider">Outage: <b>{(outage / 10).toFixed(1)} s</b><input type="range" min={0} max={40} step={5} value={outage} onChange={(e) => setOutage(+e.target.value)} /></label>
        <Btn onClick={() => setSeed((s) => s + 1)}>🎲 New random seed</Btn>
        <Btn onClick={() => setT(0)}>⟲ Replay</Btn>
      </div>
      <Panel>
        <svg viewBox={`0 0 ${W} ${H}`} className="al-chart" role="img" aria-label="Requests arriving at the server per 100 ms tick">
          <rect x="0" y="0" width={outage * bw} height={H - 18} className="al-outage" />
          {outage > 0 && <text x="6" y="14" className="al-lbl">server down</text>}
          {r.load.slice(0, shown).map((v, i) => (
            <g key={i}>
              <rect x={i * bw} y={y(v)} width={Math.max(1, bw - 0.6)} height={Math.max(0, H - 18 - y(v))} className="al-rej" />
              <rect x={i * bw} y={y(r.served[i])} width={Math.max(1, bw - 0.6)} height={Math.max(0, H - 18 - y(r.served[i]))} className="al-srv" />
            </g>
          ))}
          <line x1="0" x2={W} y1={y(r.capacity)} y2={y(r.capacity)} className="al-cap" />
          <text x={W - 4} y={y(r.capacity) - 4} textAnchor="end" className="al-lbl">capacity {r.capacity} / tick</text>
          <text x="2" y={H - 4} className="al-lbl">0</text><text x={W - 2} y={H - 4} textAnchor="end" className="al-lbl">{n / 10} s</text>
        </svg>
        <div className="al-legend"><span><i className="srv" /> served</span><span><i className="rej" /> rejected, will retry</span></div>
      </Panel>
      <div className="al-stats">
        <div className={r.success < 0.9 ? 'bad' : 'ok'}><b>{Math.round(r.success * 100)}%</b><span>clients eventually served</span></div>
        <div><b>{r.amplification.toFixed(1)}×</b><span>requests sent per client</span></div>
        <div className={r.recoveryPeak > r.capacity * 3 ? 'bad' : ''}><b>{r.recoveryPeak}</b><span>peak load after recovery</span></div>
        <div><b>{r.gaveUp}</b><span>gave up</span></div>
      </div>
      <Panel title="Same outage, every strategy (click a row)">
        <table className="al-table"><thead><tr><th>Strategy</th><th>Served</th><th>Requests / client</th><th>Post-outage peak</th></tr></thead>
          <tbody>{all.map(([k, a]) => <tr key={k} className={`${k === strategy ? 'hl' : ''} click`} onClick={() => setStrategy(k)}><td><b>{RETRY_STRATEGIES[k].label}</b></td><td>{Math.round(a.success * 100)}%</td><td>{a.amplification.toFixed(1)}×</td><td>{a.recoveryPeak}</td></tr>)}</tbody></table>
      </Panel>
    </div>
  );
}

/* =====================================================================
   5. HTTP caching
   ===================================================================== */
const initCache = () => ({ version: 1, now: 0, caches: { browser: null, cdn: null }, log: [], last: null, originHits: 0, bytes: 0, stale: 0 });

function CacheLab() {
  const [cfg, setCfg] = useState({ mode: 'max-age', maxAge: 30, etag: true, scope: 'public' });
  const [s, setS] = useState(initCache);
  const change = (patch) => { setCfg((c) => ({ ...c, ...patch })); setS(initCache()); };
  const record = (st, r, who) => ({
    ...st, last: r, log: [{ t: st.now, who, status: r.status, served: r.served, bytes: r.bytes, stale: r.stale, v: r.version }, ...st.log].slice(0, 9),
    originHits: st.originHits + (r.originHit ? 1 : 0), bytes: st.bytes + r.bytes, stale: st.stale + (r.stale ? 1 : 0),
  });
  const reload = () => setS((st) => { const r = cachedRequest({ cfg, origin: { version: st.version }, caches: st.caches, now: st.now }); return { ...record(st, r, 'you'), caches: r.caches }; });
  const visitor = () => setS((st) => { const r = cachedRequest({ cfg, origin: { version: st.version }, caches: { browser: null, cdn: st.caches.cdn }, now: st.now }); return { ...record(st, r, 'other visitor'), caches: { browser: st.caches.browser, cdn: r.caches.cdn } }; });
  const lit = (name) => s.last?.hops.some((h) => h.at === name);
  const node = (title, e) => (
    <motion.div className={`al-node ${lit(title) ? 'lit' : ''}`} animate={{ scale: lit(title) ? 1.04 : 1 }} key={`${title}-${s.log.length}`} initial={{ scale: 0.96 }}>
      <b>{title}</b>
      {title === 'Origin' ? <span>v{s.version}</span> : e ? <span>v{e.version} · age {s.now - e.storedAt}s</span> : <span className="muted">empty</span>}
    </motion.div>
  );
  return (
    <div>
      <Panel title="Response headers your API sends">
        <div className="al-row wrap">
          {[['no-store', 'no-store'], ['no-cache', 'no-cache'], ['max-age', 'max-age']].map(([m, l]) => <Btn key={m} on={cfg.mode === m} onClick={() => change({ mode: m })}>Cache-Control: {l}{m === 'max-age' ? `=${cfg.maxAge}` : ''}</Btn>)}
          {cfg.mode === 'max-age' && <select className="al-in" value={cfg.maxAge} onChange={(e) => change({ maxAge: +e.target.value })} aria-label="max-age"><option value={30}>30 s</option><option value={300}>300 s</option></select>}
          <Btn on={cfg.scope === 'public'} onClick={() => change({ scope: cfg.scope === 'public' ? 'private' : 'public' })}>{cfg.scope}</Btn>
          <Btn on={cfg.etag} onClick={() => change({ etag: !cfg.etag })}>ETag {cfg.etag ? 'on' : 'off'}</Btn>
        </div>
      </Panel>
      <div className="al-row wrap">
        <Btn className="primary" onClick={reload}>🔄 Reload (you)</Btn>
        <Btn onClick={visitor}>👤 Another visitor loads it</Btn>
        <Btn onClick={() => setS((st) => ({ ...st, now: st.now + 10 }))}>⏩ +10 s</Btn>
        <Btn onClick={() => setS((st) => ({ ...st, now: st.now + 60 }))}>⏩ +60 s</Btn>
        <Btn className="accent" onClick={() => setS((st) => ({ ...st, version: st.version + 1 }))}>✏️ Edit the resource at origin</Btn>
        <Btn onClick={() => setS(initCache())}>Reset</Btn>
        <span className="al-clock">t = {s.now}s</span>
      </div>
      <div className="al-flow">{node('Browser', s.caches.browser)}<span>→</span>{node('CDN', s.caches.cdn)}<span>→</span>{node('Origin', true)}</div>
      {s.last && (
        <Panel title={`Last request: ${s.last.status}${s.last.stale ? ' · ⚠️ STALE (origin has a newer version)' : ''}`}>
          <ol className="al-hops">{s.last.hops.map((h, i) => <li key={i} className={h.kind}><b>{h.at}</b> {h.text}</li>)}</ol>
        </Panel>
      )}
      <div className="al-stats">
        <div><b>{s.originHits}</b><span>origin hits</span></div>
        <div><b>{(s.bytes / 1000).toFixed(0)} KB</b><span>transferred</span></div>
        <div className={s.stale ? 'bad' : ''}><b>{s.stale}</b><span>stale responses</span></div>
      </div>
      <Panel title="Request log">
        {!s.log.length && <Hint>Reload a few times, jump the clock, then edit the resource and reload again.</Hint>}
        <table className="al-table"><tbody>{s.log.map((e, i) => <tr key={i} className={e.stale ? 'bad' : ''}><td>t={e.t}s</td><td>{e.who}</td><td><b>{e.status}</b></td><td>from {e.served}</td><td>{e.bytes ? `${e.bytes === BODY_BYTES ? '48 KB' : '0.4 KB'}` : '0 KB'}</td><td>v{e.v}{e.stale ? ' ⚠️ stale' : ''}</td></tr>)}</tbody></table>
      </Panel>
    </div>
  );
}

/* =====================================================================
   6. Auth: tokens, 401 vs 403, IDOR
   ===================================================================== */
const SECRET = 'k3y-s3cret';
const NOW = 1000;
const ROUTES = ['GET /me', 'GET /orders/101', 'GET /orders/102', 'GET /orders/103', 'GET /admin/users'];
const NOTE = { 'GET /orders/101': "Alice's order", 'GET /orders/102': "Bob's order", 'GET /orders/103': "Alice's order", 'GET /admin/users': 'admin only', 'GET /me': 'who am I' };

function AuthLab() {
  const [token, setToken] = useState(null);
  const [flags, setFlags] = useState({ ownership: false, acceptNone: false });
  const [route, setRoute] = useState('GET /orders/102');
  const [res, setRes] = useState(null);
  const dec = token ? decodeToken(token) : null;
  const login = (sub) => { setToken(makeToken({ sub, role: USERS[sub].role, iat: NOW, exp: NOW + 600 }, SECRET)); setRes(null); };
  const base = dec?.payload || { sub: 'alice', role: 'user' };
  const attack = {
    role: () => { if (!token) return; const [h, , s] = token.split('.'); setToken(`${h}.${encodePart(JSON.stringify({ ...base, role: 'admin' }))}.${s}`); },
    none: () => setToken(makeToken({ sub: 'root', role: 'admin', exp: NOW + 600 }, SECRET, { alg: 'none', sign: false })),
    expire: () => setToken(makeToken({ ...base, exp: NOW - 1 }, SECRET)),
    drop: () => setToken(null),
  };
  const send = () => setRes(authorizeRequest({ token, secret: SECRET, now: NOW, route, flags }));
  const parts = token ? token.split('.') : [];
  const names = ['Authenticate', 'Authorise', 'Ownership'];
  return (
    <div className="al-grid2">
      <div>
        <Panel title="1 · Log in (the server issues a signed token)">
          <div className="al-row wrap">{Object.keys(USERS).map((u) => <Btn key={u} on={dec?.payload.sub === u && dec.signature} onClick={() => login(u)}>{u} <small>({USERS[u].role})</small></Btn>)}</div>
          <div className="al-token" aria-label="JWT">{token ? <><span className="h">{parts[0]}</span>.<span className="p">{parts[1]}</span>.<span className="s">{parts[2] || '(no signature)'}</span></> : <em>no token</em>}</div>
          {dec && <div className="al-dec"><Json v={dec.header} /><Json v={dec.payload} /></div>}
          <Hint>Toy signature for the demo (real JWTs use HMAC-SHA256 or RS256). The idea is identical: editing the payload invalidates the signature unless you know the server secret.</Hint>
        </Panel>
        <Panel title="2 · Attack it">
          <div className="al-row wrap">
            <Btn onClick={attack.role} disabled={!token}>✏️ Change role to admin (keep old signature)</Btn>
            <Btn onClick={attack.none}>🕳️ alg=none, drop the signature</Btn>
            <Btn onClick={attack.expire}>⏰ Use an expired token</Btn>
            <Btn onClick={attack.drop}>🗑 No token</Btn>
          </div>
        </Panel>
        <Panel title="Server settings">
          <label className="al-check"><input type="checkbox" checked={flags.ownership} onChange={(e) => setFlags({ ...flags, ownership: e.target.checked })} /> Check that the caller <b>owns</b> the order</label>
          <label className="al-check"><input type="checkbox" checked={flags.acceptNone} onChange={(e) => setFlags({ ...flags, acceptNone: e.target.checked })} /> Accept <code>alg: none</code> tokens <em>(vulnerable)</em></label>
        </Panel>
      </div>
      <div>
        <Panel title="3 · Call the API">
          <div className="al-chips">{ROUTES.map((r) => <Btn key={r} on={r === route} onClick={() => setRoute(r)}>{r}<small> · {NOTE[r]}</small></Btn>)}</div>
          <Btn className="primary" onClick={send}>Send request</Btn>
        </Panel>
        <AnimatePresence mode="wait">
          {res && (
            <motion.div key={JSON.stringify(res.stages) + res.status} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
              <Panel title="The three gates">
                <div className="al-gates">
                  {names.map((n, i) => {
                    const st = res.stages.find((x) => x.name === n);
                    return <motion.div key={n} className={`al-gate ${st ? (st.ok ? 'ok' : 'bad') : 'off'}`} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.15 }}><b>{st ? (st.ok ? '✔' : '✘') : '·'} {n}</b><span>{st ? st.why : 'not reached'}</span></motion.div>;
                  })}
                </div>
                <div className={`al-status ${klass(res.status)}`}>{res.status} {res.status === 401 ? 'Unauthorized (who are you?)' : res.status === 403 ? 'Forbidden (you may not)' : res.status === 404 ? 'Not Found' : 'OK'}</div>
                <Json v={res.body} />
                {res.leaked && <p className="al-verdict danger">🔴 <b>IDOR.</b> Alice just read Bob's data by editing an id in the URL. Authenticated is not the same as allowed.</p>}
              </Panel>
            </motion.div>
          )}
        </AnimatePresence>
        {!res && <Hint>Log in as Alice, request <code>/orders/102</code> (Bob's). With ownership checking off it succeeds. That is the most common real-world API vulnerability.</Hint>}
      </div>
    </div>
  );
}

/* =====================================================================
   7. Async jobs, polling vs webhooks, and webhook safety
   ===================================================================== */
const JOB_MS = 10000;
const WH_SECRET = 'whsec_demo';

function AsyncLab() {
  const [interval, setInterval_] = useState(3000);
  const [vt, setVt] = useState(null);
  useEffect(() => {
    if (vt == null || vt > Math.max(JOB_MS, Math.ceil(JOB_MS / interval) * interval) + 500) return undefined;
    const id = setTimeout(() => setVt((v) => v + 250), 50);
    return () => clearTimeout(id);
  }, [vt, interval]);
  const st = pollStats(JOB_MS, interval);
  const finishPoll = st.polls * interval;
  const span = Math.max(JOB_MS, finishPoll);
  const pollsSoFar = vt == null ? 0 : Math.min(st.polls, Math.floor(vt / interval));
  const doneAt = (limit) => vt != null && vt >= limit;
  const ax = (ms) => 10 + (ms / span) * 620;

  const [wh, setWh] = useState({ verify: true, dedupe: true, ackLost: true });
  const [rx, setRx] = useState({ processed: [], credited: 0, rejected: 0 });
  const [lines, setLines] = useState([]);
  const [evtN, setEvtN] = useState(1);
  const push = (l) => setLines((x) => [...l, ...x].slice(0, 10));
  const sendReal = () => {
    const ev = signEvent(`evt_${evtN}`, 50, WH_SECRET);
    setEvtN((n) => n + 1);
    let cur = rx; const out = [];
    deliveries({ ackLostFirst: wh.ackLost }).forEach((d) => {
      const r = receiveWebhook(cur, ev, { secret: WH_SECRET, verify: wh.verify, dedupe: wh.dedupe });
      cur = r.state;
      out.unshift({ k: d.ackLost ? 'warn' : 'ok', t: `attempt ${d.attempt}${d.delayS ? ` (+${d.delayS}s backoff)` : ''}: POST ${ev.id} → receiver: ${r.result}${d.ackLost ? ' · but the 200 was lost in transit, so the sender cannot know' : ''}` });
    });
    setRx(cur); push(out);
  };
  const sendFake = () => {
    const ev = { id: 'evt_fake', amount: 9999, type: 'payment.succeeded', sig: 'forged' };
    const r = receiveWebhook(rx, ev, { secret: WH_SECRET, verify: wh.verify, dedupe: wh.dedupe });
    setRx(r.state); push([{ k: r.state.credited > rx.credited ? 'bad' : 'ok', t: `attacker POSTs a forged evt_fake ($9,999) → receiver: ${r.result}` }]);
  };

  return (
    <div>
      <Panel title="A · The job takes 10 seconds. How does the client find out?">
        <Hint><code>POST /exports</code> → <b>202 Accepted</b> · <code>Location: /jobs/42</code> · <code>Retry-After: 2</code></Hint>
        <div className="al-row wrap">
          <label className="al-slider">Poll every: <b>{(interval / 1000).toFixed(1)} s</b><input type="range" min={500} max={4000} step={500} value={interval} onChange={(e) => { setInterval_(+e.target.value); setVt(null); }} /></label>
          <Btn className="primary" onClick={() => setVt(0)}>▶ Start the job</Btn>
        </div>
        <svg viewBox="0 0 640 100" className="al-chart" role="img" aria-label="Job timeline">
          <rect x="10" y="18" width="620" height="14" className="al-track" />
          <rect x="10" y="18" width={vt == null ? 0 : Math.max(0, ax(Math.min(vt, JOB_MS)) - 10)} height="14" className="al-prog" />
          <text x="10" y="12" className="al-lbl">job running for 10 s</text>
          {Array.from({ length: pollsSoFar }, (_, i) => <line key={i} x1={ax((i + 1) * interval)} x2={ax((i + 1) * interval)} y1="42" y2="64" className="al-poll" />)}
          <text x="10" y="80" className="al-lbl">{`polling: ${pollsSoFar} of ${st.polls} requests${doneAt(finishPoll) ? ` · result seen at ${(finishPoll / 1000).toFixed(1)} s` : ''}`}</text>
          {doneAt(JOB_MS) && <><line x1={ax(JOB_MS)} x2={ax(JOB_MS)} y1="18" y2="92" className="al-hook" /><text x={Math.min(ax(JOB_MS) - 4, 630)} y="96" textAnchor="end" className="al-lbl hook">webhook: 1 call at 10.0 s</text></>}
        </svg>
        <div className="al-stats">
          <div><b>{st.polls}</b><span>polling requests ({st.wasted} wasted)</span></div>
          <div className={st.detectDelayMs > 1000 ? 'bad' : ''}><b>{(st.detectDelayMs / 1000).toFixed(1)} s</b><span>polling detection delay</span></div>
          <div className="ok"><b>1</b><span>webhook request, 0 s delay</span></div>
        </div>
        <Hint>Shorter polling interval = faster result but more load. A webhook costs one request, but it brings new problems (below). With 10,000 clients polling every second you add 10,000 req/s of pure noise.</Hint>
      </Panel>
      <Panel title="B · Webhooks are at-least-once and public. Make the receiver safe.">
        <div className="al-row wrap">
          <label className="al-check"><input type="checkbox" checked={wh.verify} onChange={(e) => setWh({ ...wh, verify: e.target.checked })} /> Verify HMAC signature</label>
          <label className="al-check"><input type="checkbox" checked={wh.dedupe} onChange={(e) => setWh({ ...wh, dedupe: e.target.checked })} /> Dedupe by event id</label>
          <label className="al-check"><input type="checkbox" checked={wh.ackLost} onChange={(e) => setWh({ ...wh, ackLost: e.target.checked })} /> Network drops the first ack</label>
        </div>
        <div className="al-row wrap">
          <Btn className="primary" onClick={sendReal}>Server sends payment.succeeded ($50)</Btn>
          <Btn className="accent" onClick={sendFake}>Attacker POSTs a fake $9,999 event</Btn>
          <Btn onClick={() => { setRx({ processed: [], credited: 0, rejected: 0 }); setLines([]); setEvtN(1); }}>Reset</Btn>
        </div>
        <div className="al-stats">
          <div className={rx.credited === (evtN - 1) * 50 ? 'ok' : 'bad'}><b>${rx.credited}</b><span>credited to the customer (should be ${(evtN - 1) * 50})</span></div>
          <div><b>{rx.processed.length}</b><span>events processed</span></div>
          <div><b>{rx.rejected}</b><span>rejected by signature</span></div>
        </div>
        <div className="al-lines">{lines.map((l, i) => <p key={i} className={l.k}>{l.t}</p>)}{!lines.length && <Hint>Turn dedupe off, keep “drops the ack” on, and send an event: the customer is credited twice.</Hint>}</div>
      </Panel>
    </div>
  );
}

/* =====================================================================
   8. CORS and preflight
   ===================================================================== */
const API = 'https://api.example.com';
const APP = 'https://app.example.com';
const CORS_PRESETS = [
  { label: 'JSON + Authorization (blocked)', req: { pageOrigin: APP, method: 'POST', json: true, authHeader: true, credentials: false }, srv: { allowOrigin: APP, allowMethods: 'GET, POST', allowHeaders: 'content-type', allowCredentials: false } },
  { label: 'Fix: allow the header', req: { pageOrigin: APP, method: 'POST', json: true, authHeader: true, credentials: false }, srv: { allowOrigin: APP, allowMethods: 'GET, POST', allowHeaders: 'content-type, authorization', allowCredentials: false } },
  { label: 'Evil site tries to read', req: { pageOrigin: 'https://evil.example.net', method: 'POST', json: false, authHeader: false, credentials: true }, srv: { allowOrigin: APP, allowMethods: 'GET, POST', allowHeaders: 'content-type', allowCredentials: true } },
  { label: 'Cookies + wildcard "*"', req: { pageOrigin: APP, method: 'GET', json: false, authHeader: false, credentials: true }, srv: { allowOrigin: '*', allowMethods: 'GET', allowHeaders: '', allowCredentials: true } },
];

function CorsLab() {
  const [req, setReq] = useState(CORS_PRESETS[0].req);
  const [srv, setSrv] = useState(CORS_PRESETS[0].srv);
  const [pick, setPick] = useState(0);
  const r = corsCheck({ ...req, apiOrigin: API }, srv);
  const acao = srv.allowOrigin === 'reflect' ? req.pageOrigin : srv.allowOrigin;
  const set = (p) => { setReq({ ...req, ...p }); setPick(-1); };
  const sset = (p) => { setSrv({ ...srv, ...p }); setPick(-1); };
  return (
    <div>
      <div className="al-chips">{CORS_PRESETS.map((p, i) => <Btn key={p.label} on={pick === i} onClick={() => { setReq(p.req); setSrv(p.srv); setPick(i); }}>{p.label}</Btn>)}</div>
      <div className="al-grid2">
        <div>
          <Panel title={`Browser: a page on… calls ${API}`}>
            <div className="al-row wrap">
              <select className="al-in" value={req.pageOrigin} onChange={(e) => set({ pageOrigin: e.target.value })} aria-label="Page origin"><option>{APP}</option><option>https://evil.example.net</option><option>{API}</option></select>
              <select className="al-in" value={req.method} onChange={(e) => set({ method: e.target.value })} aria-label="Method">{['GET', 'POST', 'PUT', 'DELETE'].map((m) => <option key={m}>{m}</option>)}</select>
            </div>
            <label className="al-check"><input type="checkbox" checked={req.json} onChange={(e) => set({ json: e.target.checked })} /> <code>Content-Type: application/json</code></label>
            <label className="al-check"><input type="checkbox" checked={req.authHeader} onChange={(e) => set({ authHeader: e.target.checked })} /> <code>Authorization: Bearer …</code></label>
            <label className="al-check"><input type="checkbox" checked={req.credentials} onChange={(e) => set({ credentials: e.target.checked })} /> send cookies (<code>credentials: 'include'</code>)</label>
          </Panel>
          <Panel title="Server: CORS response headers">
            <label className="al-field">Access-Control-Allow-Origin<select className="al-in" value={srv.allowOrigin} onChange={(e) => sset({ allowOrigin: e.target.value })}><option value="">(not sent)</option><option value="*">*</option><option value={APP}>{APP}</option><option value="reflect">reflect whatever Origin was sent</option></select></label>
            <label className="al-field">Access-Control-Allow-Methods<input className="al-in" value={srv.allowMethods} onChange={(e) => sset({ allowMethods: e.target.value })} /></label>
            <label className="al-field">Access-Control-Allow-Headers<input className="al-in" value={srv.allowHeaders} onChange={(e) => sset({ allowHeaders: e.target.value })} /></label>
            <label className="al-check"><input type="checkbox" checked={srv.allowCredentials} onChange={(e) => sset({ allowCredentials: e.target.checked })} /> Access-Control-Allow-Credentials: true</label>
          </Panel>
        </div>
        <div>
          <Panel title="What the browser does">
            <ol className="al-steps">
              {r.steps.map((s, i) => <motion.li key={`${pick}-${i}-${s.text}`} className={s.ok ? 'ok' : 'bad'} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.12 }}>{s.ok ? '✔' : '✘'} {s.text}</motion.li>)}
            </ol>
            {r.error && <pre className="al-console">{`Access to fetch at '${API}/bookings' from origin '${req.pageOrigin}' has been blocked by CORS policy: ${r.preflight && !r.sent ? 'Response to preflight request doesn\'t pass access control check' : 'The response is not shared with this origin'}: ${r.error}.`}</pre>}
            {r.sent && !r.readable && <p className="al-verdict danger">⚠️ The request <b>was sent and executed</b>. CORS only stops the page reading the reply. It is not server security. Authenticate and authorise every request anyway.</p>}
            {!r.preflight && r.sent && <Hint>Simple requests skip the preflight, so a POST from any website still reaches your server.</Hint>}
          </Panel>
          <Panel title="Response headers (what you configure)">
            <pre className="al-json">{`Access-Control-Allow-Origin: ${acao || '(absent)'}\nAccess-Control-Allow-Methods: ${srv.allowMethods || '(absent)'}\nAccess-Control-Allow-Headers: ${srv.allowHeaders || '(absent)'}\nAccess-Control-Allow-Credentials: ${srv.allowCredentials ? 'true' : '(absent)'}`}</pre>
          </Panel>
        </div>
      </div>
    </div>
  );
}

/* =====================================================================
   9. Design drill
   ===================================================================== */
const drillOrder = () => DRILL.map((d) => shuffled(d.options.length));

function DrillLab() {
  const [i, setI] = useState(0);
  const [picks, setPicks] = useState([]);
  const [orders, setOrders] = useState(drillOrder);
  const q = DRILL[i];
  const pick = picks[i];
  const finished = picks.length === DRILL.length && i >= DRILL.length;
  const choose = (k) => { if (pick == null) setPicks((p) => { const n = [...p]; n[i] = k; return n; }); };
  if (finished) {
    const sc = scoreDrill(picks);
    return (
      <div>
        <div className={`al-score ${sc.pct >= 70 ? 'ok' : 'bad'}`}><b>{sc.right} / {sc.total}</b><span>{sc.level}</span></div>
        <Panel title="The API you just designed (model answer)">
          <table className="al-table"><tbody>{DRILL.map((d, k) => <tr key={d.id} className={picks[k] === d.answer ? '' : 'bad'}><td>{picks[k] === d.answer ? '✅' : '❌'}</td><td>{rich(d.need)}</td><td><code>{d.line}</code></td></tr>)}</tbody></table>
        </Panel>
        <Hint>Say these out loud in an interview, with the reason. “POST /bookings, 201, Location, Idempotency-Key, 409 on conflict” beats “I'd use REST”.</Hint>
        <Btn className="primary" onClick={() => { setI(0); setPicks([]); setOrders(drillOrder()); }}>Try again</Btn>
      </div>
    );
  }
  return (
    <div>
      <div className="al-prog"><i style={{ width: `${(i / DRILL.length) * 100}%` }} /><span>Requirement {i + 1} of {DRILL.length} · Design: a cinema booking API</span></div>
      <Panel title="Requirement"><p className="al-need">{rich(q.need)}</p></Panel>
      <div className="al-opts">
        {orders[i].map((k, pos) => {
          const o = q.options[k];
          const st = pick == null ? '' : k === q.answer ? 'right' : k === pick ? 'wrong' : 'dim';
          return (
            <motion.button type="button" key={`${q.id}-${k}`} className={`al-opt ${st}`} onClick={() => choose(k)} whileHover={pick == null ? { x: 4 } : {}} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: pos * 0.05 }}>
              <span>{'ABCD'[pos]}</span><i>{rich(o.t)}{pick != null && (k === q.answer || k === pick) && <small>{rich(o.why)}</small>}</i>
            </motion.button>
          );
        })}
      </div>
      {pick != null && (
        <div className="al-row">
          <Btn className="primary" onClick={() => setI(i + 1)}>{i + 1 === DRILL.length ? 'See my score' : 'Next requirement →'}</Btn>
          <span className={pick === q.answer ? 'al-ok' : 'al-no'}>{pick === q.answer ? '✅ Good call' : '❌ Not the best fit. The right answer is highlighted.'}</span>
        </div>
      )}
    </div>
  );
}

/* lesson id -> interactive lab */
export const API_LABS = {
  'api-methods-lab': { title: 'Send real-looking requests, then retry them', Lab: MethodsLab },
  'api-pagination-lab': { title: 'Scroll a live feed while it changes', Lab: PaginationLab },
  'api-http-caching': { title: 'Browser → CDN → origin, with a clock you control', Lab: CacheLab },
  'api-rate-limiting': { title: 'Same traffic, three limiters, one attack', Lab: RateLimitLab },
  'api-retries-backoff': { title: 'Make a thousand clients retry after an outage', Lab: RetryLab },
  'api-auth-idor-jwt': { title: 'Forge tokens and steal another user\'s order', Lab: AuthLab },
  'api-async-webhooks': { title: 'Poll vs webhook, and a receiver under attack', Lab: AsyncLab },
  'api-cors-preflight': { title: 'Toggle headers until the browser stops blocking you', Lab: CorsLab },
  'api-design-drill': { title: 'Design a booking API under interview pressure', Lab: DrillLab },
};

export function ApiLab({ id }) {
  const def = API_LABS[id];
  if (!def) return null;
  const { Lab } = def;
  return <div className="al-lab"><Lab key={id} /></div>;
}
