import { useRef, useState } from 'react';
import { Demo, Slider, Seg, Check, Btn, Stat, Meter, useTick, rng, money, clamp } from '../ui.jsx';

/* 31 · Service mesh */
export function MeshDemo() {
  const [mesh, setMesh] = useState(false);
  const [fail, setFail] = useState(30);
  const [res, setRes] = useState(null);
  const send = () => {
    const N = 300; let ok = 0; let att = 0;
    for (let i = 0; i < N; i += 1) {
      for (let t = 0; t < (mesh ? 3 : 1); t += 1) { att += 1; if (Math.random() * 100 >= fail) { ok += 1; break; } }
    }
    setRes({ ok: Math.round((ok / N) * 100), att: (att / N).toFixed(2) });
  };
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">Service <b>Orders</b> calls <b>Payments</b>, which fails <b>{fail}%</b> of the time. {mesh ? 'Sidecar proxies now handle the networking.' : 'Each service handles retries, TLS and metrics itself (or forgets to).'}</p>
        <div className="pb-stages">
          <span className="lit">Orders app</span><span className={mesh ? 'lit' : 'off'}>sidecar proxy</span><span className={mesh ? 'lit' : 'off'}>mTLS tunnel 🔒</span><span className={mesh ? 'lit' : 'off'}>sidecar proxy</span><span className="lit">Payments app</span>
        </div>
        <Btn onClick={send} tone="primary">Send 300 requests</Btn>
        {res && <Meter value={res.ok} max={100} label="Requests that succeeded" right={`${res.ok}%`} />}
      </>}
      controls={<>
        <Check label="Service mesh (sidecars)" checked={mesh} onChange={(v) => { setMesh(v); setRes(null); }} hint="Up to 3 attempts, mTLS and metrics with no app code." />
        <Slider label="Payments failure rate" value={fail} min={0} max={80} onChange={(v) => { setFail(v); setRes(null); }} fmt={(v) => `${v}%`} />
      </>}
      stats={<>
        <Stat label="Success" value={res ? `${res.ok}%` : '—'} tone={res && res.ok > 95 ? 'ok' : 'warn'} />
        <Stat label="Attempts / request" value={res ? res.att : '—'} sub="retries add load" />
        <Stat label="Traffic encrypted" value={mesh ? 'mTLS ✔' : 'plain ✘'} tone={mesh ? 'ok' : 'bad'} />
        <Stat label="Per-call metrics" value={mesh ? 'automatic' : 'DIY'} tone={mesh ? 'ok' : 'warn'} />
      </>}
      note="A mesh moves retries, encryption, timeouts and telemetry out of every codebase and into a uniform proxy layer. The price: extra hops, extra CPU/memory per pod, and a control plane to operate. Automatic retries are only safe for calls that can be repeated; a payment needs an idempotency key first."
    />
  );
}

/* 32 · Saga */
const STEPS = ['Create order', 'Charge card', 'Reserve stock', 'Ship parcel'];
export function SagaDemo() {
  const [failAt, setFailAt] = useState(3);
  const [comp, setComp] = useState(true);
  const [ev, setEv] = useState([]);
  const [shown, setShown] = useState(0);
  const run = () => {
    const e = []; const done = [];
    for (let i = 0; i < 4; i += 1) { if (i + 1 === failAt) { e.push({ i, s: 'fail' }); break; } e.push({ i, s: 'ok' }); done.push(i); }
    if (failAt && comp) done.slice().reverse().forEach((i) => e.push({ i, s: 'undo' }));
    setEv(e); setShown(0);
  };
  useTick(() => setShown((s) => Math.min(s + 1, ev.length)), 650, shown < ev.length);
  const st = STEPS.map(() => 'idle');
  ev.slice(0, shown).forEach((x) => { st[x.i] = x.s; });
  const finished = ev.length > 0 && shown >= ev.length;
  const left = STEPS.filter((_, i) => st[i] === 'ok');
  const icon = { idle: '⚪', ok: '✅', fail: '❌', undo: '↩️' };
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">No distributed transaction: each service commits locally. If a later step fails, earlier ones are <b>compensated</b> (undone) by new actions.</p>
        <div className="pb-stages">{STEPS.map((s, i) => <span key={s} className={st[i] === 'ok' || st[i] === 'undo' ? 'lit' : st[i] === 'fail' ? 'stop' : ''}>{icon[st[i]]} {s}</span>)}</div>
        <Btn onClick={run} tone="primary">Place order</Btn>
        {finished && <p className="pb-note" style={{ color: left.length ? '#ff8a93' : '#5fe39a' }}>{left.length ? `Inconsistent! Still committed: ${left.join(', ')}.` : failAt ? 'Consistent: everything rolled back via compensations.' : 'All steps succeeded.'}</p>}
      </>}
      controls={<>
        <Seg label="Which step fails?" value={failAt} onChange={setFailAt} options={[{ v: 0, l: 'None' }, { v: 2, l: 'Payment' }, { v: 3, l: 'Stock' }, { v: 4, l: 'Shipping' }]} />
        <Check label="Run compensating actions" checked={comp} onChange={setComp} hint="Refund the card, release stock, cancel the order." />
      </>}
      stats={<>
        <Stat label="Steps done" value={`${st.filter((x) => x === 'ok').length}/4`} />
        <Stat label="Compensated" value={st.filter((x) => x === 'undo').length} tone="ok" />
      </>}
      note="Sagas trade atomicity for availability: the system is briefly inconsistent while compensations run. Compensations must be idempotent and retried until they succeed. Orchestration (a coordinator) is easier to reason about than choreography (events only)."
    />
  );
}

/* 33 · Leader election */
export function LeaderDemo() {
  const [alive, setAlive] = useState([1, 1, 1, 1, 1]);
  const [part, setPart] = useState(false);
  const [quorum, setQuorum] = useState(true);
  const [v, setV] = useState({ leaders: {}, term: 1 });
  const S = useRef({ leaders: {}, term: 1, timers: {} });
  const P = useRef({}); P.current = { alive, part, quorum };
  useTick(() => {
    const s = S.current; const p = P.current;
    const sides = p.part ? [[0, 1], [2, 3, 4]] : [[0, 1, 2, 3, 4]];
    const nl = {};
    sides.forEach((side, k) => {
      // whoever already leads on this side; after a heal, the one elected during the split comes first
      const cur = Object.values(s.leaders).reverse().find((i) => side.includes(i) && p.alive[i]);
      const liveN = side.filter((i) => p.alive[i]);
      const eligible = p.quorum ? liveN.length >= 3 : liveN.length >= 1;
      // a leader that cannot reach enough nodes cannot renew its lease
      if (!eligible) { s.timers[k] = 0; return; }
      if (cur !== undefined) { nl[k] = cur; s.timers[k] = 0; return; }
      s.timers[k] = (s.timers[k] || 0) + 1;
      if (s.timers[k] >= 12) { nl[k] = liveN[0]; s.term += 1; s.timers[k] = 0; }
    });
    s.leaders = nl;
    setV({ leaders: { ...nl }, term: s.term, t: { ...s.timers } });
  }, 120);
  const L = Object.values(v.leaders);
  const toggle = (i) => setAlive((a) => a.map((x, j) => (j === i ? 1 - x : x)));
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">Click a node to crash or revive it. Leaders keep a <b>lease</b>; when it expires, followers hold an <b>election</b>.</p>
        <div className="pb-dnsmap" style={{ gridTemplateColumns: 'repeat(5,minmax(0,1fr))' }}>
          {alive.map((a, i) => (
            <button key={i} className={`pb-region ${!a ? 'dead' : L.includes(i) ? 'hit' : ''}`} onClick={() => toggle(i)} style={{ font: 'inherit', color: 'inherit', cursor: 'pointer' }}>
              <b>N{i + 1}</b><small>{!a ? 'crashed' : L.includes(i) ? '👑 leader' : 'follower'}</small>
            </button>
          ))}
        </div>
        {part && <p className="pb-hintline">Network partition between <b>N2 | N3</b>.</p>}
      </>}
      controls={<>
        <Check label="Network partition (N1-N2 | N3-N5)" checked={part} onChange={setPart} />
        <Check label="Require majority quorum (3 of 5)" checked={quorum} onChange={setQuorum} hint="Off = naive: any isolated node elects itself." />
        <Btn onClick={() => { const l = L[0]; if (l !== undefined) toggle(l); }}>Kill a leader</Btn>
      </>}
      stats={<>
        <Stat label="Leaders" value={L.length} tone={L.length === 1 ? 'ok' : 'bad'} sub={L.length > 1 ? 'SPLIT BRAIN' : L.length === 0 ? 'electing / no quorum' : 'healthy'} />
        <Stat label="Term" value={v.term} sub="bumps each election" />
      </>}
      note="With a majority quorum, the minority side of a partition cannot elect a leader, and a leader stuck there must step down. A stale leader can still act briefly, so writes also carry a term or fencing token. Without it, two leaders accept conflicting writes (split brain). Raft, Paxos, etcd and ZooKeeper implement this."
    />
  );
}

/* 34 · Bloom filter */
const hashes = (w, m, k) => { const r = []; let h1 = 5381; let h2 = 7; for (const ch of w) { h1 = ((h1 * 33) ^ ch.charCodeAt(0)) >>> 0; h2 = ((h2 * 131) + ch.charCodeAt(0)) >>> 0; } for (let i = 0; i < k; i += 1) r.push((h1 + i * h2) % m); return r; };
export function BloomDemo() {
  const [m, setM] = useState(64); const [k, setK] = useState(3);
  const [items, setItems] = useState(['alice', 'bob']);
  const [q, setQ] = useState(''); const [fp, setFp] = useState(null);
  const bits = new Set(); items.forEach((w) => hashes(w, m, k).forEach((b) => bits.add(b)));
  const qh = q ? hashes(q, m, k) : []; const maybe = q && qh.every((b) => bits.has(b)); const real = items.includes(q);
  const theo = Math.pow(1 - Math.exp((-k * items.length) / m), k);
  const test = () => { let c = 0; for (let i = 0; i < 2000; i += 1) if (hashes(`zz${i}x${i * 7}`, m, k).every((b) => bits.has(b))) c += 1; setFp(c / 20); };
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">Add items, then check membership. “No” is always right; “maybe” can be wrong.</p>
        <div className="pb-strip" style={{ flexWrap: 'wrap' }}>{Array.from({ length: m }, (_, i) => <i key={i} style={{ flex: '0 0 11px', height: 14, background: qh.includes(i) ? (bits.has(i) ? '#f5c542' : '#ff3b4e') : bits.has(i) ? '#4cc9f0' : 'rgba(255,255,255,.1)' }} />)}</div>
        <div className="pb-two"><input className="pb-input" value={q} placeholder="type a word…" onChange={(e) => setQ(e.target.value.toLowerCase())} style={{ padding: 10, borderRadius: 10, border: '1px solid var(--line)', background: 'rgba(255,255,255,.05)', color: 'inherit' }} />
          <div style={{ display: 'flex', gap: 8 }}><Btn small onClick={() => q && !items.includes(q) && setItems([...items, q])}>Add</Btn><Btn small onClick={() => { setItems([]); setFp(null); }}>Clear</Btn></div></div>
        {q && <p className="pb-note" style={{ color: !maybe ? '#5fe39a' : real ? '#5fe39a' : '#ff8a93' }}>{!maybe ? 'Definitely NOT in the set (a bit is 0).' : real ? 'Maybe present — and it really is.' : 'Maybe present — but it was never added: a FALSE POSITIVE.'}</p>}
        <p className="pb-hintline">Items: {items.join(', ') || '—'}</p>
      </>}
      controls={<>
        <Slider label="Bits (m)" value={m} min={16} max={256} step={8} onChange={(x) => { setM(x); setFp(null); }} />
        <Slider label="Hash functions (k)" value={k} min={1} max={8} onChange={(x) => { setK(x); setFp(null); }} />
        <Btn onClick={() => { const a = [...items]; for (let i = 0; i < 20; i += 1) a.push(`user${a.length}`); setItems(a); setFp(null); }}>+20 items</Btn>
        <Btn onClick={test}>Test 2000 unseen words</Btn>
      </>}
      stats={<>
        <Stat label="Bits set" value={`${Math.round((bits.size / m) * 100)}%`} tone={bits.size / m > 0.6 ? 'warn' : 'ok'} />
        <Stat label="Predicted false positives" value={`${(theo * 100).toFixed(1)}%`} />
        <Stat label="Measured" value={fp === null ? '—' : `${fp.toFixed(1)}%`} />
        <Stat label="Memory" value={`${m} bits`} sub={`vs ${items.join('').length * 8}+ bits to store the words`} />
      </>}
      note="A Bloom filter answers “have I seen this?” in tiny memory with no false negatives. Use it in front of expensive lookups (cache/DB) to skip guaranteed misses. Too many items for the bit count and false positives climb."
    />
  );
}

/* 35 · WebSockets vs polling */
export function RealtimeDemo() {
  const [mode, setMode] = useState('poll');
  const [every, setEvery] = useState(3);
  const [rate, setRate] = useState(0.3);
  const [v, setV] = useState({ req: 0, empty: 0, lat: 0, n: 0, t: 0 });
  const S = useRef({ q: [], req: 0, empty: 0, latSum: 0, n: 0, t: 0 });
  const P = useRef({}); P.current = { mode, every, rate };
  const reset = () => { S.current = { q: [], req: 0, empty: 0, latSum: 0, n: 0, t: 0 }; };
  useTick(() => {
    const s = S.current; const p = P.current; s.t += 0.1;
    if (Math.random() < p.rate / 10) { if (p.mode === 'ws') { s.n += 1; s.latSum += 0.03; } else s.q.push(s.t); }
    if (p.mode === 'poll' && Math.abs((s.t / p.every) - Math.round(s.t / p.every)) < 0.05 / p.every) {
      s.req += 1; if (!s.q.length) s.empty += 1; s.q.forEach((t0) => { s.n += 1; s.latSum += s.t - t0; }); s.q = [];
    }
    setV({ req: s.req, empty: s.empty, lat: s.n ? s.latSum / s.n : 0, n: s.n, t: s.t });
  }, 100);
  const perMin = v.t ? Math.round((v.req / v.t) * 60) : 0;
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">Server events arrive at random (~{rate}/s). {mode === 'ws' ? 'One persistent WebSocket pushes each event instantly.' : `The client asks “anything new?” every ${every}s.`}</p>
        <div className="pb-cap"><div className="pb-card slim"><b>📱 Client</b><small>received {v.n} events</small></div><div className="pb-link">{mode === 'ws' ? '⇄ open socket' : `GET /updates ×${v.req}`}</div><div className="pb-card slim"><b>🖥️ Server</b><small>{mode === 'ws' ? 'holds the connection' : `${v.empty} empty replies`}</small></div></div>
        <Meter value={v.req ? v.empty : 0} max={Math.max(1, v.req)} tone="warn" label="Wasted (empty) poll requests" right={v.req ? `${Math.round((v.empty / v.req) * 100)}%` : '—'} />
        <Btn small onClick={reset}>Reset counters</Btn>
      </>}
      controls={<>
        <Seg label="Transport" value={mode} onChange={(x) => { setMode(x); reset(); }} options={[{ v: 'poll', l: 'Short polling' }, { v: 'ws', l: 'WebSocket' }]} />
        <Slider label="Poll interval" value={every} min={1} max={10} onChange={setEvery} fmt={(x) => `${x}s`} disabled={mode === 'ws'} />
        <Slider label="Event rate" value={rate} min={0.05} max={2} step={0.05} onChange={setRate} fmt={(x) => `${x}/s`} />
      </>}
      stats={<>
        <Stat label="Avg delivery delay" value={`${v.lat.toFixed(2)} s`} tone={v.lat < 0.5 ? 'ok' : 'warn'} />
        <Stat label="Requests / min" value={mode === 'ws' ? '~0 (idle)' : perMin} />
        <Stat label="Held connections" value={mode === 'ws' ? '1 per user' : '0'} sub="sockets cost memory at scale" />
      </>}
      note="Polling is simple but trades latency against wasted requests. WebSockets push instantly but make connections stateful: you need a load balancer that allows long-lived connections, heartbeats, reconnect-with-backoff, and a pub/sub backplane (Redis, Kafka) to fan messages across servers. Server-Sent Events are a lighter one-way option."
    />
  );
}

/* 36 · Inverted index */
const DOCS = ['red fast car', 'blue slow car', 'fast red bike', 'green bike for kids', 'old blue truck', 'fast blue car race', 'red truck and car', 'kids bike race'];
export function SearchDemo() {
  const [q, setQ] = useState('fast car');
  const [op, setOp] = useState('and');
  const idx = {}; DOCS.forEach((d, i) => new Set(d.split(' ')).forEach((w) => { (idx[w] = idx[w] || []).push(i); }));
  const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
  const lists = terms.map((t) => idx[t] || []);
  let hit = lists[0] ? lists[0] : [];
  lists.slice(1).forEach((l) => { hit = op === 'and' ? hit.filter((x) => l.includes(x)) : [...new Set([...hit, ...l])]; });
  const touched = lists.reduce((a, l) => a + l.length, 0);
  return (
    <Demo
      stage={<>
        <input value={q} onChange={(e) => setQ(e.target.value)} aria-label="search query" style={{ padding: 10, borderRadius: 10, border: '1px solid var(--line)', background: 'rgba(255,255,255,.05)', color: 'inherit' }} />
        <table className="pb-table"><thead><tr><th>Term</th><th>Posting list (doc ids)</th></tr></thead><tbody>{terms.map((t, i) => <tr key={t + i}><td>{t}</td><td>{lists[i].length ? lists[i].join(', ') : '—'}</td></tr>)}</tbody></table>
        <b>Results ({hit.length})</b>
        <div className="pb-ledger">{hit.length ? hit.map((i) => <span key={i}>#{i} · {DOCS[i]}</span>) : <span>no match</span>}</div>
      </>}
      controls={<>
        <Seg label="Combine terms" value={op} onChange={setOp} options={[{ v: 'and', l: 'AND (intersect)' }, { v: 'or', l: 'OR (union)' }]} />
        <p className="pb-dim small">Corpus ({DOCS.length} docs): {DOCS.map((d, i) => `#${i} ${d}`).join(' · ')}</p>
      </>}
      stats={<>
        <Stat label="Docs scanned (naive)" value={DOCS.length} tone="warn" sub="grows with data" />
        <Stat label="Postings touched (index)" value={touched} tone="ok" sub="grows with matches" />
      </>}
      note="Instead of scanning every document, a search engine precomputes term → documents. A query is a few list lookups plus an intersection. Real engines (Lucene) add tokenisation, stemming and relevance scoring (BM25); Elasticsearch, built on Lucene, also shards the index across nodes."
    />
  );
}

/* 37 · Feature flags */
const bucket = (i) => ((i * 2654435761) >>> 0) % 100;
export function FlagDemo() {
  const [pct, setPct] = useState(10); const [bug, setBug] = useState(true); const [kill, setKill] = useState(false); const [beta, setBeta] = useState(false);
  const users = Array.from({ length: 100 }, (_, i) => ({ i, beta: i % 10 === 0, on: !kill && (beta ? i % 10 === 0 || bucket(i) < pct : bucket(i) < pct) }));
  const on = users.filter((u) => u.on).length;
  const err = bug ? users.filter((u) => u.on && bucket(u.i + 7) < 40).length : 0;
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">100 users. The new checkout is <b>deployed to everyone</b> but <b>released</b> only where the flag is on. Hashing the user id keeps each person’s experience stable.</p>
        <div className="pb-strip" style={{ flexWrap: 'wrap', gap: 4 }}>{users.map((u) => <i key={u.i} title={`user ${u.i}${u.beta ? ' (beta)' : ''}`} style={{ flex: '0 0 calc(10% - 4px)', height: 22, background: u.on ? (bug && bucket(u.i + 7) < 40 ? '#ff3b4e' : '#2ecc71') : 'rgba(255,255,255,.1)', outline: u.beta ? '1px solid #f5c542' : 'none' }} />)}</div>
        <p className="pb-legend-line"><i style={{ background: '#2ecc71' }} /> new, working &nbsp; <i style={{ background: '#ff3b4e' }} /> new, erroring &nbsp; <i style={{ background: 'rgba(255,255,255,.15)' }} /> old &nbsp; (yellow outline = beta tester)</p>
      </>}
      controls={<>
        <Slider label="Rollout percentage" value={pct} min={0} max={100} step={5} onChange={setPct} fmt={(x) => `${x}%`} />
        <Check label="Always on for beta testers" checked={beta} onChange={setBeta} />
        <Check label="New code has a bug (40% of its users)" checked={bug} onChange={setBug} />
        <Btn tone="danger" onClick={() => setKill(!kill)}>{kill ? 'Restore flag' : '🛑 Kill switch'}</Btn>
      </>}
      stats={<>
        <Stat label="Seeing new version" value={on} />
        <Stat label="Users hitting the bug" value={err} tone={err ? 'bad' : 'ok'} sub={kill ? 'kill switch: instant, no deploy' : 'limit with a lower %'} />
      </>}
      note="Flags separate deploy from release: ship dark, roll out gradually, target segments, and kill a bad feature in seconds without a redeploy. Clean up old flags — each is a branch in your code and a potential outage."
    />
  );
}

/* 38 · OAuth & JWT */
const sig = (s) => { let h = 5381; for (const c of s) h = ((h * 33) ^ c.charCodeAt(0)) >>> 0; return h.toString(16).padStart(8, '0'); };
const FLOW = [
  ['App → Auth server', 'Redirect user to /authorize?client_id&scope&state&code_challenge (PKCE)'],
  ['User ↔ Auth server', 'User logs in and consents. The app never sees the password.'],
  ['Auth server → App', 'Redirect back with a short-lived one-time ?code=…'],
  ['App → Auth server', 'Back-channel POST /token with code + code_verifier'],
  ['Auth server → App', 'Returns access_token (JWT, ~15 min) and refresh_token'],
  ['App → API', 'Authorization: Bearer <JWT>. API checks signature, issuer, audience, expiry and scope — no DB lookup.'],
];
export function AuthDemo() {
  const [step, setStep] = useState(0);
  const [role, setRole] = useState('user'); const [tamper, setTamper] = useState(false); const [ttl, setTtl] = useState(15);
  const header = '{"alg":"HS256"}'; const iat = 1800000000; const exp = iat + ttl * 60; // exp is a time in seconds, not a duration
  const payload = `{"sub":"42","role":"${role}","exp":${exp}}`;
  const signed = sig(`${header}.${payload}.secret`);
  const sent = tamper ? { ...{ role: 'admin' } } : { role };
  const sentPayload = `{"sub":"42","role":"${sent.role}","exp":${exp}}`;
  const valid = sig(`${header}.${sentPayload}.secret`) === signed;
  return (
    <Demo
      stage={<>
        <b>Authorization-code flow (with PKCE)</b>
        <div className="pb-wf">{FLOW.map(([a, d], i) => <div key={i} className={`pb-wfrow ${i === step ? 'sel' : ''}`} style={{ gridTemplateColumns: '110px minmax(0,1fr)', opacity: i <= step ? 1 : 0.4 }}><span className="n">{i + 1}. {a}</span><span style={{ whiteSpace: 'normal', textAlign: 'left' }}>{d}</span></div>)}</div>
        <div style={{ display: 'flex', gap: 8 }}><Btn small onClick={() => setStep(Math.min(5, step + 1))}>Next step</Btn><Btn small onClick={() => setStep(0)}>Restart</Btn></div>
        <b>JWT = header . payload . signature</b>
        <div className="pb-ledger"><span>{btoa(header)}</span><span>{btoa(sentPayload).slice(0, 44)}…</span><span>{signed}</span></div>
        <p className="pb-note" style={{ color: valid ? '#5fe39a' : '#ff8a93' }}>{valid ? 'API check: signature valid ✔ — token trusted.' : `API check: signature INVALID ✘ — payload changed to role=${sent.role} but the signature still matches role=${role}. Rejected.`}</p>
      </>}
      controls={<>
        <Seg label="Role issued by server" value={role} onChange={setRole} options={[{ v: 'user', l: 'user' }, { v: 'editor', l: 'editor' }]} />
        <Check label="Attacker edits payload to role=admin" checked={tamper} onChange={setTamper} hint="…without the signing secret." />
        <Slider label="Access token lifetime" value={ttl} min={5} max={1440} step={5} onChange={setTtl} fmt={(x) => `${x} min`} hint="Short = less damage if stolen; use refresh tokens." />
      </>}
      stats={<>
        <Stat label="Token check" value={valid ? 'valid' : 'rejected'} tone={valid ? 'ok' : 'bad'} />
        <Stat label="If stolen, usable for" value={`${ttl} min`} tone={ttl > 60 ? 'warn' : 'ok'} />
      </>}
      note="OAuth 2.0 delegates access without sharing passwords; OIDC adds identity on top. JWTs are signed (not encrypted — anyone can read the payload), so never store secrets in them. Verify signature, expiry, audience and issuer; revoke via short lifetimes plus refresh-token rotation. (Demo uses a toy hash, not real HMAC.)"
    />
  );
}

/* 39 · Chaos engineering */
export function ChaosDemo() {
  const [down, setDown] = useState({ db: false, cache: false, recs: false, api: false });
  const [fb, setFb] = useState(false); const [opt, setOpt] = useState(false);
  const flip = (k) => setDown((d) => ({ ...d, [k]: !d[k] }));
  let ok = 99.9;
  if (down.api) ok = 0;
  else {
    const dbOk = !down.db ? (down.cache ? 0.97 : 1) : (fb && !down.cache ? 0.7 : 0);
    const recsOk = !down.recs || opt ? 1 : 0;
    ok = 99.9 * dbOk * recsOk;
  }
  ok = Math.round(ok * 10) / 10;
  const held = ok >= 99;
  return (
    <Demo
      stage={<>
        <p className="pb-hintline"><b>Hypothesis:</b> “Users can still check out when any single dependency fails.” Inject a fault and watch the steady-state metric.</p>
        <div className="pb-dnsmap" style={{ gridTemplateColumns: 'repeat(4,1fr)' }}>
          {[['api', '🧩 API'], ['db', '🗄️ Database'], ['cache', '⚡ Cache'], ['recs', '✨ Recs']].map(([k, l]) => <button key={k} onClick={() => flip(k)} className={`pb-region ${down[k] ? 'dead' : 'hit'}`} style={{ font: 'inherit', color: 'inherit', cursor: 'pointer' }}><b>{l}</b><small>{down[k] ? '💥 failed (click to heal)' : 'healthy (click to kill)'}</small></button>)}
        </div>
        <Meter value={ok} max={100} tone={held ? 'ok' : 'bad'} label="Checkout success (steady-state metric)" right={`${ok}%`} />
        <p className="pb-note" style={{ color: held ? '#5fe39a' : '#ff8a93' }}>{held ? 'Hypothesis held — the system absorbed the fault.' : 'Hypothesis falsified — you found a weakness before customers did. Fix it, then re-run.'}</p>
      </>}
      controls={<>
        <Check label="Fallback: serve reads from cache if DB is down" checked={fb} onChange={setFb} />
        <Check label="Treat recommendations as optional (degrade)" checked={opt} onChange={setOpt} />
        <Btn onClick={() => { setDown({ db: false, cache: false, recs: false, api: false }); }}>Stop experiment</Btn>
      </>}
      stats={<>
        <Stat label="Success rate" value={`${ok}%`} tone={held ? 'ok' : 'bad'} />
        <Stat label="Faults injected" value={Object.values(down).filter(Boolean).length} />
      </>}
      note="Chaos engineering: define steady state → hypothesise → inject a real fault in a controlled blast radius → observe → fix. Start in staging, then production with an abort button. Tools: Chaos Monkey, Gremlin, AWS FIS, Litmus."
    />
  );
}

/* 40 · FinOps */
export function CostDemo() {
  const [rps, setRps] = useState(500);
  const [price, setPrice] = useState('od'); const [auto, setAuto] = useState(false); const [cdn, setCdn] = useState(false); const [tier, setTier] = useState(false);
  const peak = rps; const avgUtil = auto ? 0.65 : 0.25;
  const inst = Math.ceil((peak / 50) * (auto ? 0.45 : 1));
  const rate = { od: 0.1, res: 0.062, mix: 0.04 }[price] * 730;
  const compute = inst * rate;
  const egress = rps * 1.4 * (cdn ? 0.35 : 1);
  const db = 900 + rps * 0.8; const storage = 6000 * (tier ? 0.012 : 0.023);
  const parts = [['Compute', compute, '#ff7a59'], ['Network egress', egress, '#4cc9f0'], ['Database', db, '#3ddc84'], ['Storage', storage, '#b57bff']];
  const total = parts.reduce((a, p) => a + p[1], 0);
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">Monthly bill for a service at {rps} requests/s. Cost is an architecture decision: it is a non-functional requirement like latency.</p>
        <div className="pb-split">{parts.map(([n, v, c]) => <i key={n} title={n} style={{ width: `${(v / total) * 100}%`, background: c, color: '#111' }}>{(v / total) > 0.12 ? n : ''}</i>)}</div>
        <table className="pb-table"><tbody>{parts.map(([n, v]) => <tr key={n}><td>{n}</td><td>{money(v)}/mo</td></tr>)}</tbody></table>
      </>}
      controls={<>
        <Slider label="Peak traffic" value={rps} min={50} max={3000} step={50} onChange={setRps} fmt={(x) => `${x} rps`} />
        <Seg label="Compute pricing" value={price} onChange={setPrice} options={[{ v: 'od', l: 'On-demand' }, { v: 'res', l: 'Reserved 1yr' }, { v: 'mix', l: 'Spot mix' }]} />
        <Check label="Autoscale to demand (not peak)" checked={auto} onChange={setAuto} hint={`avg utilisation ~${Math.round(avgUtil * 100)}%`} />
        <Check label="CDN + caching offloads egress" checked={cdn} onChange={setCdn} />
        <Check label="Lifecycle old data to cold storage" checked={tier} onChange={setTier} />
      </>}
      stats={<>
        <Stat label="Monthly total" value={money(total)} tone="warn" />
        <Stat label="Cost per 1M requests" value={`$${(total / (rps * 2.592)).toFixed(2)}`} sub="unit economics" />
        <Stat label="Instances" value={inst} />
      </>}
      note="FinOps basics: right-size, autoscale, commit (reserved/savings plans) for the steady base, use spot for fault-tolerant work, cache to cut egress and DB load, tier cold data, tag everything, and track cost per request or per customer — not just the total."
    />
  );
}
