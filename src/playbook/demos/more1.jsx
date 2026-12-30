import { useRef, useState } from 'react';
import { Demo, Slider, Seg, Btn, Stat, Meter, Log, Check, useTick, sum } from '../ui.jsx';

function useLog(max = 7) {
  const [l, setL] = useState([]);
  const id = useRef(0);
  return [l, (text, tone) => setL((x) => [{ id: id.current++, text, tone }, ...x].slice(0, max)), () => setL([])];
}

/* =====================================================================
   21 · DNS & GeoDNS
   ===================================================================== */
const REG = { use: 'US-East', euw: 'EU-West', apn: 'Asia-Pacific' };
const LAT = { ny: { use: 20, euw: 80, apn: 170 }, ldn: { use: 80, euw: 15, apn: 200 }, tyo: { use: 170, euw: 220, apn: 20 } };
const ORDER = { ny: ['use', 'euw', 'apn'], ldn: ['euw', 'use', 'apn'], tyo: ['apn', 'use', 'euw'] };
const CITY = { ny: 'New York', ldn: 'London', tyo: 'Tokyo' };

export function DnsDemo() {
  const [city, setCity] = useState('tyo');
  const [mode, setMode] = useState('simple');
  const [down, setDown] = useState('none');
  const [ttl, setTtl] = useState(60);
  const [logs, add, clear] = useLog();
  const [last, setLast] = useState(null);
  const [, force] = useState(0);
  const S = useRef({ now: 0, cache: {} });
  useTick(() => { S.current.now += 1; force((x) => x + 1); }, 250);

  const resolve = () => {
    const s = S.current;
    const c = s.cache[city];
    let reg; let dns;
    if (c && c.exp > s.now) { reg = c.reg; dns = 0; add(`💾 Cached answer (${c.exp - s.now}s of TTL left) → ${REG[reg]}  · lookup 0 ms`, 'warn'); }
    else {
      reg = mode === 'simple' ? 'use' : mode === 'geo' ? ORDER[city][0] : ORDER[city].find((r) => r !== down);
      dns = 105;
      add(`🔎 browser asks resolver (10), which asks root (25), .com (30) and the authoritative server (40) = ${dns} ms → ${REG[reg]}`, '');
      s.cache[city] = { reg, exp: s.now + ttl };
    }
    const dead = reg === down;
    const lat = LAT[city][reg];
    add(dead ? `❌ Connecting to ${REG[reg]} failed — that region is down. User sees an error.` : `✅ Connected to ${REG[reg]} in ${lat} ms`, dead ? 'bad' : 'ok');
    setLast({ dns, lat, dead, reg });
  };
  const cached = S.current.cache[city];
  const live = cached && cached.exp > S.current.now;
  return (
    <Demo
      stage={
        <>
          <div className="pb-dnsmap">
            {Object.entries(REG).map(([k, n]) => (
              <div key={k} className={`pb-region ${down === k ? 'dead' : ''} ${last?.reg === k ? 'hit' : ''}`}><b>{down === k ? '☠️' : '🏢'} {n}</b><small>{down === k ? 'outage' : `${LAT[city][k]} ms from ${CITY[city]}`}</small></div>
            ))}
          </div>
          <div className="pb-ctl-head"><span>Resolver cache for {CITY[city]}</span><b>{live ? `${REG[cached.reg]} · ${cached.exp - S.current.now}s left` : 'empty'}</b></div>
          <Meter value={live ? cached.exp - S.current.now : 0} max={ttl} tone="info" />
          <Log items={logs} />
        </>
      }
      controls={
        <>
          <Seg label="User is in…" value={city} onChange={setCity} options={Object.entries(CITY).map(([v, l]) => ({ v, l }))} />
          <Seg label="DNS answers with…" value={mode} onChange={(v) => { setMode(v); S.current.cache = {}; clear(); }} options={[{ v: 'simple', l: 'One fixed IP' }, { v: 'geo', l: 'GeoDNS (nearest)' }, { v: 'health', l: 'Geo + health checks' }]} />
          <Seg label="Region outage" value={down} onChange={setDown} options={[{ v: 'none', l: 'None' }, { v: 'use', l: 'US' }, { v: 'euw', l: 'EU' }, { v: 'apn', l: 'Asia' }]} />
          <Slider label="Record TTL" value={ttl} min={5} max={300} step={5} onChange={setTtl} fmt={(v) => `${v}s`} hint="How long resolvers may reuse the answer." />
          <div className="pb-col"><Btn tone="primary" onClick={resolve}>🌐 Open shop.example.com</Btn><Btn small onClick={() => { S.current.cache = {}; clear(); }}>🧹 Flush DNS cache</Btn></div>
        </>
      }
      stats={<>
        <Stat label="DNS lookup" value={last ? `${last.dns} ms` : '—'} sub={last?.dns === 0 ? 'from cache' : 'full resolution'} />
        <Stat label="Connection latency" value={last ? (last.dead ? 'FAILED' : `${last.lat} ms`) : '—'} tone={last ? (last.dead ? 'bad' : last.lat < 50 ? 'ok' : 'warn') : ''} />
      </>}
      note="Try: Tokyo + One fixed IP (slow, 170 ms). Switch to GeoDNS (20 ms). Now take down Asia: plain GeoDNS keeps sending Tokyo there; adding health checks reroutes — but a cached answer keeps pointing at the dead region until its TTL expires."
    />
  );
}

/* =====================================================================
   22 · API gateway
   ===================================================================== */
const REQS = [
  { l: 'GET /users/1 (valid token)', path: '/users/1', token: true, get: true, svc: 'users' },
  { l: 'GET /orders (no token)', path: '/orders', token: false, get: true, svc: 'orders' },
  { l: 'GET /search?q=shoes (token)', path: '/search', token: true, get: true, svc: 'search' },
  { l: 'POST /orders (token)', path: '/orders', token: true, get: false, svc: 'orders' },
];
const STAGES = ['TLS', 'Auth', 'Rate limit', 'Cache', 'Route'];

export function GatewayDemo() {
  const [on, setOn] = useState({ auth: true, rl: true, cache: true });
  const [logs, add] = useLog(6);
  const [lit, setLit] = useState({ upto: -1, stop: null });
  const [, force] = useState(0);
  const S = useRef({ hits: [], cache: {}, be: { users: 0, orders: 0, search: 0 }, blocked: 0, served: 0 });

  const send = (r) => {
    const s = S.current; const now = Date.now();
    s.hits = s.hits.filter((t) => now - t < 8000);
    let stop = null; let msg;
    if (on.auth && !r.token) { stop = 1; msg = '401 Unauthorized — rejected at the gateway, backend never saw it'; s.blocked += 1; }
    else {
      if (on.rl) { s.hits.push(now); if (s.hits.length > 5) { stop = 2; msg = '429 Too Many Requests — limit is 5 per 8 s'; s.blocked += 1; } }
      if (stop == null && on.cache && r.get && s.cache[r.path] && now - s.cache[r.path] < 8000) { stop = 3; msg = '200 served from the gateway cache (0 backend calls)'; s.served += 1; }
      if (stop == null) { s.be[r.svc] += 1; s.served += 1; if (on.cache && r.get) s.cache[r.path] = now; msg = `200 routed to the ${r.svc} service${!on.auth && !r.token ? ' — ⚠ with NO authentication!' : ''}`; }
    }
    add(`${r.l} → ${msg}`, stop === 1 || stop === 2 ? 'bad' : stop === 3 ? 'ok' : !on.auth && !r.token ? 'warn' : 'ok');
    setLit({ upto: stop ?? 4, stop }); force((x) => x + 1);
  };
  const s = S.current;
  return (
    <Demo
      stage={
        <>
          <div className="pb-pipe">
            <div className="pb-qbox"><b>📱 Clients</b><small>mobile · web · partners</small></div>
            <i>→</i>
            <div className="pb-stages">
              {STAGES.map((n, i) => {
                const off = (i === 1 && !on.auth) || (i === 2 && !on.rl) || (i === 3 && !on.cache);
                return <span key={n} className={`${off ? 'off' : ''} ${lit.upto >= i ? 'lit' : ''} ${lit.stop === i ? 'stop' : ''}`}>{n}</span>;
              })}
            </div>
            <i>→</i>
            <div className="pb-qbox"><b>⚙️ Services</b><small>users {s.be.users} · orders {s.be.orders} · search {s.be.search}</small></div>
          </div>
          <div className="pb-col">{REQS.map((r) => <Btn key={r.l} onClick={() => send(r)}>{r.l}</Btn>)}</div>
          <Log items={logs} />
        </>
      }
      controls={
        <>
          <p className="pb-ctl-head"><span>Gateway features</span></p>
          <Check label="Authentication" checked={on.auth} onChange={(v) => setOn({ ...on, auth: v })} hint="Validate tokens once, at the edge." />
          <Check label="Rate limiting" checked={on.rl} onChange={(v) => setOn({ ...on, rl: v })} hint="5 requests / 8 s per client." />
          <Check label="Response caching" checked={on.cache} onChange={(v) => setOn({ ...on, cache: v })} hint="GETs cached for 8 s." />
          <Btn small onClick={() => { S.current = { hits: [], cache: {}, be: { users: 0, orders: 0, search: 0 }, blocked: 0, served: 0 }; setLit({ upto: -1, stop: null }); force((x) => x + 1); }}>↺ Reset</Btn>
        </>
      }
      stats={<>
        <Stat label="Backend calls" value={s.be.users + s.be.orders + s.be.search} tone="ok" sub="work your services actually did" />
        <Stat label="Stopped at the gateway" value={s.blocked} sub="auth + rate-limit rejections" tone={s.blocked ? 'warn' : ''} />
      </>}
      note="The gateway is the single front door: every cross-cutting concern (auth, limits, caching, logging, TLS) is done once here instead of in every service (each service still checks what the caller may do). Turn Authentication off and send the unauthenticated request — it reaches the backend."
    />
  );
}

/* =====================================================================
   23 · CAP theorem
   ===================================================================== */
export function CapDemo() {
  const [mode, setMode] = useState('cp');
  const [part, setPart] = useState(false);
  const [n, setN] = useState({ A: { v: 1, t: 0 }, B: { v: 1, t: 0 } });
  const [logs, add] = useLog(7);
  const clock = useRef(1);
  const wrote = useRef({});
  // t marks the last write a node has seen, so two nodes agree only if their t matches.
  const same = n.A.t === n.B.t;

  const write = (id) => {
    if (part && mode === 'cp' && id === 'B') return add(`✍️ Write on ${id}: ❌ REJECTED — ${id} cannot reach a quorum (assume a tie-breaker node sits with A), so it is consistent but unavailable`, 'bad');
    const v = Math.max(n.A.v, n.B.v) + 1; clock.current += 1;
    const nv = part ? n[id].v + 1 : v;
    if (part) wrote.current[id] = true;
    setN((s) => ({ ...s, [id]: { v: nv, t: clock.current }, ...(part ? {} : { [id === 'A' ? 'B' : 'A']: { v: nv, t: clock.current } }) }));
    add(`✍️ Write on ${id}: x = ${nv} ${part ? '(only this side knows!)' : '(replicated to both)'}`, part ? 'warn' : 'ok');
  };
  const read = (id) => {
    if (part && mode === 'cp' && id === 'B') return add('📖 Read on B: ❌ ERROR — "cannot confirm latest value during partition" (consistent, unavailable)', 'bad');
    const other = id === 'A' ? 'B' : 'A';
    const stale = !same;
    add(`📖 Read on ${id}: x = ${n[id].v}${stale ? ' ⚠ may be stale: ' + other + ' has x = ' + n[other].v : ' ✓'}`, stale ? 'warn' : 'ok');
  };
  const heal = () => {
    setPart(false);
    if (!same) {
      const w = n.A.t >= n.B.t ? n.A : n.B;
      const both = wrote.current.A && wrote.current.B;
      setN({ A: { ...w }, B: { ...w } });
      add(both ? `🩹 Partition healed. Both sides had written; last-write-wins keeps x = ${w.v} from ${w === n.A ? 'A' : 'B'} — the other side's writes are silently LOST` : `🩹 Partition healed. The side that missed writes catches up to x = ${w.v}. Nothing lost.`, both ? 'bad' : 'ok');
    } else add('🩹 Partition healed. Nodes agree.', 'ok');
    wrote.current = {};
  };
  return (
    <Demo
      stage={
        <>
          <div className="pb-cap">
            <div className="pb-rnode primary"><small>Node A</small><b>x = {n.A.v}</b></div>
            <div className={`pb-link ${part ? 'cut' : ''}`}>{part ? '✂️ network partition' : '⇄ replication'}</div>
            <div className="pb-rnode replica"><small>Node B</small><b>x = {n.B.v}</b></div>
          </div>
          <Log items={logs} />
        </>
      }
      controls={
        <>
          <Seg label="When the network splits, choose…" value={mode} onChange={(v) => { setMode(v); }} options={[{ v: 'cp', l: 'CP — consistency', t: 'refuse requests that might be wrong' }, { v: 'ap', l: 'AP — availability', t: 'always answer, maybe stale' }]} />
          <div className="pb-col">
            <Btn tone={part ? '' : 'danger'} onClick={() => (part ? heal() : (setPart(true), add('✂️ Network partition! A and B cannot talk to each other.', 'bad')))}>{part ? '🩹 Heal the partition' : '✂️ Cut the network between A and B'}</Btn>
            <div className="pb-row"><Btn onClick={() => write('A')}>✍️ Write on A</Btn><Btn onClick={() => write('B')}>✍️ Write on B</Btn></div>
            <div className="pb-row"><Btn onClick={() => read('A')}>📖 Read A</Btn><Btn onClick={() => read('B')}>📖 Read B</Btn></div>
            <Btn small onClick={() => { setN({ A: { v: 1, t: 0 }, B: { v: 1, t: 0 } }); setPart(false); wrote.current = {}; }}>↺ Reset</Btn>
          </div>
        </>
      }
      stats={<>
        <Stat label="Replicas agree?" value={same ? 'Yes' : 'DIVERGED'} tone={same ? 'ok' : 'bad'} />
        <Stat label="Your choice" value={mode === 'cp' ? 'Consistent, may refuse' : 'Available, may be stale'} tone="warn" />
      </>}
      note="Partitions happen, so the real choice is C or A during a partition. Cut the network, then write on both sides: CP refuses the side without a quorum; AP accepts both and must reconcile later. With last-write-wins, someone's write is lost."
    />
  );
}

/* =====================================================================
   24 · CQRS
   ===================================================================== */
export function CqrsDemo() {
  const [cqrs, setCqrs] = useState(true);
  const [lag, setLag] = useState(1500);
  const [orders, setOrders] = useState(0);
  const [view, setView] = useState(0);
  const [reads, setReads] = useState([]);
  const timers = useRef([]);
  const place = () => {
    setOrders((o) => o + 1);
    if (cqrs) { const t = setTimeout(() => setView((v) => v + 1), lag); timers.current.push(t); }
  };
  const dash = () => {
    const ms = cqrs ? 3 : 90 + orders * 4;
    const val = cqrs ? view : orders;
    setReads((r) => [{ id: Date.now() + Math.random(), text: `Dashboard query → ${val} orders · ${ms} ms${cqrs && val !== orders ? ' · ⚠ stale (projection still catching up)' : ''}`, tone: cqrs && val !== orders ? 'warn' : 'ok' }, ...r].slice(0, 5));
  };
  const reset = () => { timers.current.forEach(clearTimeout); timers.current = []; setOrders(0); setView(0); setReads([]); };
  return (
    <Demo
      stage={
        <>
          <div className="pb-cqrs">
            <div className="pb-card"><b>✍️ Command side</b><small className="pb-dim">validates & stores orders in a normalised schema</small><div className="pb-bigstat">{orders}</div><small>orders in the write DB</small></div>
            <div className="pb-flowmid">{cqrs ? <>events →<small>{lag} ms</small></> : 'same DB'}</div>
            <div className={`pb-card ${cqrs ? '' : 'off'}`}><b>📖 Query side</b><small className="pb-dim">{cqrs ? 'denormalised view, built for the dashboard' : '3-table JOIN on the write DB'}</small><div className="pb-bigstat">{cqrs ? view : orders}</div><small>orders the dashboard sees</small></div>
          </div>
          <Log items={reads} max={5} />
        </>
      }
      controls={
        <>
          <Check label="Separate read model (CQRS)" checked={cqrs} onChange={(v) => { setCqrs(v); reset(); }} />
          <Slider label="Projection lag" value={lag} min={200} max={4000} step={100} onChange={setLag} fmt={(v) => `${v} ms`} disabled={!cqrs} />
          <div className="pb-col"><Btn tone="primary" onClick={place}>🛒 Place an order (command)</Btn><Btn onClick={dash}>📊 Load dashboard (query)</Btn><Btn small onClick={reset}>↺ Reset</Btn></div>
        </>
      }
      stats={<>
        <Stat label="Dashboard query cost" value={cqrs ? '≈ 3 ms' : `≈ ${90 + orders * 4} ms`} tone={cqrs ? 'ok' : orders > 10 ? 'bad' : 'warn'} sub={cqrs ? 'single-row lookup' : 'grows with data'} />
        <Stat label="Consistency" value={cqrs ? (view === orders ? 'caught up' : 'eventual') : 'immediate'} tone={cqrs && view !== orders ? 'warn' : 'ok'} />
      </>}
      note="CQRS splits 'change data' from 'read data' so each side can use the best shape and scale on its own. The price is eventual consistency: place an order and load the dashboard instantly — it hasn't caught up yet."
    />
  );
}

/* =====================================================================
   25 · Idempotency keys
   ===================================================================== */
export function IdempotencyDemo() {
  const [keys, setKeys] = useState(false);
  const [lossy, setLossy] = useState(true);
  const [ledger, setLedger] = useState([]);
  const [logs, add] = useLog(7);
  const [intended, setIntended] = useState(0);
  const store = useRef({});
  const key = useRef('pay_' + Math.random().toString(36).slice(2, 7));

  const server = (k) => {
    if (keys && store.current[k]) { add(`🏦 Server: key ${k} already seen → replaying the saved response, NOT charging again`, 'ok'); return; }
    store.current[k] = true;
    setLedger((l) => [...l, { id: Math.random(), k }]);
    add(`🏦 Server: charged $50${keys ? ` (key ${k} saved)` : ''}`, 'warn');
  };
  const pay = () => {
    const k = key.current;
    setIntended((i) => (i === 0 ? 1 : i));
    add(`📱 Client → POST /charge ${keys ? `Idempotency-Key: ${k}` : '(no key)'}`, '');
    server(k);
    if (lossy) {
      add('💥 Response lost in the network — client sees a timeout…', 'bad');
      setTimeout(() => { add('📱 Client retries the same request (safe? let’s see)', ''); server(k); }, 900);
    } else add('✅ Client received 200 OK', 'ok');
  };
  const reset = () => { store.current = {}; setLedger([]); setIntended(0); key.current = 'pay_' + Math.random().toString(36).slice(2, 7); };
  const charged = ledger.length * 50;
  return (
    <Demo
      stage={
        <>
          <div className="pb-ledger"><b>🧾 Customer’s bank statement</b>{ledger.length ? ledger.map((l) => <span key={l.id} className={ledger.length > 1 ? 'dupc' : ''}>−$50 · {l.k}</span>) : <small className="pb-dim">no charges yet</small>}</div>
          <Log items={logs} />
        </>
      }
      controls={
        <>
          <Check label="Send an Idempotency-Key" checked={keys} onChange={(v) => { setKeys(v); reset(); }} hint="Server remembers each key and its result." />
          <Check label="Network drops the response" checked={lossy} onChange={setLossy} hint="Forces the client to retry." />
          <div className="pb-col"><Btn tone="primary" onClick={pay}>💳 Pay $50</Btn><Btn small onClick={reset}>↺ New purchase</Btn></div>
        </>
      }
      stats={<>
        <Stat label="Customer meant to pay" value={intended ? '$50' : '—'} />
        <Stat label="Customer was charged" value={`$${charged}`} tone={charged > 50 ? 'bad' : charged === 50 ? 'ok' : ''} sub={charged > 50 ? 'double charge!' : ''} />
      </>}
      note="Retries are essential (lesson 16), but retrying a POST can repeat its side effect. A client-generated key lets the server say 'I've already done this one' and return the original result."
    />
  );
}
