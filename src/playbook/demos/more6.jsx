import { useState } from 'react';
import { Demo, Slider, Seg, Check, Btn, Stat, Meter, useTick, rng } from '../ui.jsx';

/* 61 · Secrets */
export function SecretsDemo() {
  const [store, setStore] = useState('git');
  const [life, setLife] = useState(24);
  const [leaked, setLeaked] = useState(false);
  const dyn = store === 'dynamic';
  const exposure = store === 'git' ? 'forever (in Git history)' : dyn ? `${life} min` : 'until someone rotates it';
  const found = store === 'git' ? 'minutes, if the repo is public' : store === 'env' ? 'anyone who can read a server' : 'needs an allowed identity';
  const safe = leaked && dyn ? life : null;
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">Where does the database password live? <b>{store === 'git' ? 'config.js in the repo' : store === 'env' ? 'a shared .env file on servers' : store === 'vault' ? 'a secrets manager, fetched by identity' : 'a secrets manager issuing short-lived credentials'}</b>.</p>
        <Btn onClick={() => setLeaked(true)} tone="primary">Simulate a leak</Btn> <Btn onClick={() => setLeaked(false)}>Reset</Btn>
        {leaked && <p className="pb-note" style={{ color: dyn ? '#5fe39a' : '#ff8a93' }}>{dyn ? `Credential dies on its own within ${safe} minutes.` : store === 'git' ? '💥 Anyone with repo access, forks or bot scans keeps it. Rotate it, then clean the history.' : store === 'env' ? '💥 Valid until someone rotates it, and every server then needs the new file.' : '💥 Valid until rotated. The manager can rotate it without a redeploy, and its audit log shows who read it.'}</p>}
      </>}
      controls={<>
        <Seg label="Storage" value={store} onChange={(v) => { setStore(v); setLeaked(false); }} options={[{ v: 'git', l: 'In code' }, { v: 'env', l: '.env file' }, { v: 'vault', l: 'Vault' }, { v: 'dynamic', l: 'Dynamic' }]} />
        {dyn && <Slider label="Credential lifetime" value={life} min={5} max={120} step={5} onChange={setLife} fmt={(v) => `${v} min`} />}
      </>}
      stats={<>
        <Stat label="Exposure if leaked" value={exposure} tone={dyn ? 'ok' : 'bad'} />
        <Stat label="Discovery risk" value={found} tone={store === 'git' ? 'bad' : store === 'env' ? 'warn' : 'ok'} />
        <Stat label="Audit log" value={store === 'vault' || dyn ? 'every read' : 'none'} tone={store === 'vault' || dyn ? 'ok' : 'bad'} />
      </>}
      note="Central storage gives access control and audit; dynamic secrets add self-expiry. Whatever you use, a leak means rotate first, investigate second."
    />
  );
}

/* 62 · DR */
const STRATS = [
  { id: 'backup', n: 'Backup & restore', rpo: 360, rto: 480, cost: 1 },
  { id: 'pilot', n: 'Pilot light', rpo: 15, rto: 60, cost: 2.5 },
  { id: 'warm', n: 'Warm standby', rpo: 5, rto: 15, cost: 5 },
  { id: 'active', n: 'Active-active', rpo: 0, rto: 1, cost: 10 },
];
export function DrDemo() {
  const [rpo, setRpo] = useState(60);
  const [rto, setRto] = useState(120);
  const [dis, setDis] = useState('region');
  const fit = STRATS.find((s) => s.rpo <= rpo && s.rto <= rto) || STRATS[3];
  const saved = (s) => (dis === 'delete' ? s.id !== 'active' && s.id !== 'warm' && s.id !== 'pilot' ? true : false : true);
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">Business needs: lose at most <b>{rpo} min</b> of data, be back within <b>{rto} min</b>. Disaster: <b>{dis === 'region' ? 'region outage' : 'accidental DROP TABLE'}</b>.</p>
        {STRATS.map((s) => <Meter key={s.id} value={s.cost} max={10} tone={s.id === fit.id ? 'ok' : s.rpo <= rpo && s.rto <= rto ? 'warn' : 'bad'} label={`${s.id === fit.id ? '✅ ' : ''}${s.n}: RPO ${s.rpo} min · RTO ${s.rto} min`} right={`${s.cost}× cost`} />)}
        <p className="pb-note">{dis === 'delete' ? 'Replication copies the deletion within seconds: only point-in-time backups can recover the data.' : 'Replicated data survives the region loss; backups in the same region would not.'}</p>
      </>}
      controls={<>
        <Slider label="Max data loss (RPO)" value={rpo} min={0} max={480} step={5} onChange={setRpo} fmt={(v) => `${v} min`} />
        <Slider label="Max downtime (RTO)" value={rto} min={1} max={480} step={5} onChange={setRto} fmt={(v) => `${v} min`} />
        <Seg label="Disaster" value={dis} onChange={setDis} options={[{ v: 'region', l: 'Region outage' }, { v: 'delete', l: 'Bad delete' }]} />
      </>}
      stats={<>
        <Stat label="Cheapest fit" value={fit.n} tone="ok" />
        <Stat label="Relative cost" value={`${fit.cost}×`} tone={fit.cost > 4 ? 'warn' : 'ok'} />
        <Stat label="Also needs" value={dis === 'delete' ? 'PITR backups' : 'cross-region copy'} />
      </>}
      note="Tighter targets cost exponentially more. Replication handles hardware and region loss; immutable point-in-time backups handle mistakes and attacks. Test both."
    />
  );
}

/* 63 · SQL vs NoSQL */
const STORES = [
  { n: 'PostgreSQL (SQL)', f: (w) => w.tx * 2 + w.join * 2 + (3 - w.writes) + 1 },
  { n: 'DynamoDB / key-value', f: (w) => w.writes * 2 + (3 - w.join) * 2 + (3 - w.tx) },
  { n: 'MongoDB (document)', f: (w) => (3 - w.join) + w.writes + (3 - w.tx) + 2 },
  { n: 'Cassandra (wide-column)', f: (w) => w.writes * 3 + (3 - w.join) * 2 + (3 - w.tx) * 2 - 1 },
  { n: 'Neo4j (graph)', f: (w) => w.graph * 4 + w.join + (3 - w.writes) },
];
export function StoreDemo() {
  const [w, setW] = useState({ tx: 2, join: 2, writes: 1, graph: 0 });
  const set = (k) => (v) => setW({ ...w, [k]: v });
  const ranked = STORES.map((s) => ({ ...s, score: s.f(w) })).sort((a, b) => b.score - a.score);
  const top = ranked[0].score;
  const lv = (k, label) => <Seg label={label} value={w[k]} onChange={set(k)} options={[{ v: 0, l: 'None' }, { v: 1, l: 'Low' }, { v: 2, l: 'Mid' }, { v: 3, l: 'High' }]} />;
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">Describe the workload; the best-fit stores rise to the top.</p>
        {ranked.map((s, i) => <Meter key={s.n} value={Math.max(0, s.score)} max={Math.max(top, 1)} tone={i === 0 ? 'ok' : i === 1 ? 'warn' : 'bad'} label={`${i === 0 ? '🏆 ' : ''}${s.n}`} right={`${Math.max(0, s.score)}`} />)}
      </>}
      controls={<>{lv('tx', 'Need for multi-row transactions')}{lv('join', 'Ad-hoc joins and reporting')}{lv('writes', 'Write volume')}{lv('graph', 'Relationship traversals')}</>}
      stats={<>
        <Stat label="Best fit" value={ranked[0].n.split(' ')[0]} tone="ok" />
        <Stat label="Runner-up" value={ranked[1].n.split(' ')[0]} />
      </>}
      note="No database wins everywhere. Most systems keep SQL as the source of truth and add specialised stores for scale, search or relationships."
    />
  );
}

/* 64 · Clocks */
export function ClocksDemo() {
  const [skew, setSkew] = useState(80);
  const [mode, setMode] = useState('wall');
  // A edits at true t=100ms (later), B edits at true t=40ms but its clock is ahead by skew
  const aTs = 100; const bTs = 40 + skew;
  const bothSaw = false;
  const wallWinner = bTs > aTs ? 'B' : 'A';
  const trueWinner = 'A';
  const result = mode === 'wall' ? wallWinner : mode === 'vector' ? 'conflict' : trueWinner;
  const bad = mode === 'wall' && wallWinner !== trueWinner;
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">Two replicas edit the same field without seeing each other. <b>A</b> edits at real time 100 ms; <b>B</b> edits earlier (40 ms) but its clock runs <b>{skew} ms</b> fast.</p>
        <div className="pb-stages"><span className="lit">A stamps {aTs}</span><span className={bad ? 'stop' : 'lit'}>B stamps {bTs}</span><span className="lit">{mode === 'wall' ? 'last-write-wins' : mode === 'vector' ? 'vector clocks' : 'consensus order'}</span></div>
        <p className="pb-note" style={{ color: bad ? '#ff8a93' : '#5fe39a' }}>{mode === 'vector' ? 'Vectors [A:1,B:0] and [A:0,B:1] are concurrent: surface the conflict, merge, or ask the user. Nothing silently lost.' : bad ? '💥 B’s older edit wins because of clock skew; A’s newer change is silently lost.' : mode === 'seq' ? 'The sequencer orders writes as they reach it, so every replica agrees on one order. A arrived last, so A wins.' : `Result: ${result === 'A' ? 'A’s newer edit' : 'B'} wins — correct.`}</p>
      </>}
      controls={<>
        <Seg label="Ordering method" value={mode} onChange={setMode} options={[{ v: 'wall', l: 'Wall clock LWW' }, { v: 'vector', l: 'Vector clocks' }, { v: 'seq', l: 'Single sequencer' }]} />
        <Slider label="Clock skew of B" value={skew} min={0} max={200} step={5} onChange={setSkew} fmt={(v) => `${v} ms`} />
      </>}
      stats={<>
        <Stat label="Outcome" value={result === 'conflict' ? 'conflict found' : `${result} wins`} tone={bad ? 'bad' : 'ok'} />
        <Stat label="Data lost" value={bad ? 'yes' : 'no'} tone={bad ? 'bad' : 'ok'} />
        <Stat label="Skew breaks LWW above" value="60 ms" sub="here: 100 − 40" />
      </>}
      note="Wall clocks only agree to within their skew. Use logical clocks to detect concurrency, or a single ordering authority when everyone must agree on one order."
    />
  );
}

/* 65 · Observability */
const CULPRITS = ['payments', 'inventory', 'search'];
export function ObservabilityDemo() {
  const [signals, setSignals] = useState('metrics');
  const [card, setCard] = useState(10);
  const [sample, setSample] = useState(10);
  const [bad] = useState(() => CULPRITS[Math.floor(Math.random() * 3)]);
  const [guess, setGuess] = useState(null);
  const series = Math.round(card ** 2.2);
  const cost = Math.round(series * 0.04);
  const clue = signals === 'metrics' ? 'Latency is up overall. CPU is normal everywhere. Which service?' : signals === 'logs' ? `Thousands of lines… ${bad} logs “slow upstream” intermittently, but there is no way to link it to one request.` : `Trace for a slow checkout: gateway 12ms → ${bad} 1840ms → db 20ms. Culprit: ${bad}.`;
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">Checkout is slow. With only <b>{signals}</b>, can you find the cause?</p>
        <p className="pb-note">{clue}</p>
        <div className="pb-stages">{CULPRITS.map((c) => <span key={c} className={guess === c ? (c === bad ? 'lit' : 'stop') : ''} style={{ cursor: 'pointer' }} onClick={() => setGuess(c)}>{c}</span>)}</div>
        {guess && <p className="pb-note" style={{ color: guess === bad ? '#5fe39a' : '#ff8a93' }}>{guess === bad ? `Correct: ${bad}. ${signals === 'traces' ? 'Found in seconds.' : 'You got lucky — evidence was thin.'}` : `Wrong. ${signals === 'traces' ? '' : 'The data could not tell you.'}`}</p>}
      </>}
      controls={<>
        <Seg label="Signals available" value={signals} onChange={(v) => { setSignals(v); setGuess(null); }} options={[{ v: 'metrics', l: 'Metrics' }, { v: 'logs', l: '+ Logs' }, { v: 'traces', l: '+ Traces' }]} />
        <Slider label="Distinct values per metric label" value={card} min={2} max={1000} onChange={setCard} hint="user id as a label = disaster" />
        <Slider label="Trace sampling" value={sample} min={1} max={100} onChange={setSample} fmt={(v) => `${v}%`} />
      </>}
      stats={<>
        <Stat label="Time series" value={series.toLocaleString()} tone={series > 20000 ? 'bad' : 'ok'} />
        <Stat label="Metric bill" value={`$${cost.toLocaleString()}/mo`} tone={cost > 800 ? 'bad' : 'ok'} />
        <Stat label="Trace coverage" value={`${sample}%`} sub="keeping every error needs tail sampling" />
      </>}
      note="Metrics say something is wrong, logs say what happened, traces say where. Keep metric labels bounded and put high-cardinality detail in events and traces."
    />
  );
}

/* 66 · CRDT */
export function CrdtDemo() {
  const [mode, setMode] = useState('lww');
  const [a, setA] = useState(['milk']);
  const [b, setB] = useState(['milk']);
  const [online, setOnline] = useState(true);
  const [ca, setCa] = useState(0);
  const [cb, setCb] = useState(0);
  const [last, setLast] = useState('a');
  const [lost, setLost] = useState([]);
  const put = (item) => (x) => (x.includes(item) ? x : [...x, item]);
  // connected phones sync each edit at once; offline edits stay on the phone that made them
  const addA = () => { setA(put('eggs')); if (online) setB(put('eggs')); setLast('a'); setCa((c) => c + 1); };
  const addB = () => { setB(put('bread')); if (online) setA(put('bread')); setLast('b'); setCb((c) => c + 1); };
  const connect = (on) => {
    setOnline(on);
    if (!on) return;
    const union = [...new Set([...a, ...b])];
    const merged = mode === 'crdt' ? union : last === 'a' ? a : b;
    setA(merged); setB(merged); setLost(union.filter((i) => !merged.includes(i)));
  };
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">Two phones edit a shopping list. {online ? 'Online: they sync.' : 'Offline: edits queue locally.'}</p>
        <div className="pb-stages"><span className="lit">📱 A: {a.join(', ')}</span><span className="lit">📱 B: {b.join(', ')}</span></div>
        <Btn onClick={addA}>A adds “eggs”</Btn> <Btn onClick={addB}>B adds “bread”</Btn> <Btn onClick={() => { setA(['milk']); setB(['milk']); setCa(0); setCb(0); setLost([]); setOnline(true); }}>Reset</Btn>
        {lost.length > 0 && <p className="pb-note" style={{ color: '#ff8a93' }}>💥 Last-write-wins discarded: {lost.join(', ')}</p>}
        {online && mode === 'crdt' && a.length + b.length > 2 && <p className="pb-note" style={{ color: '#5fe39a' }}>Merged by set union: nothing lost, order irrelevant.</p>}
        <p className="pb-note">Counter (G-counter): A+{ca} · B+{cb} → merged total <b>{ca + cb}</b></p>
      </>}
      controls={<>
        <Seg label="Merge strategy" value={mode} onChange={(v) => { setMode(v); setLost([]); }} options={[{ v: 'lww', l: 'Last write wins' }, { v: 'crdt', l: 'CRDT (OR-set)' }]} />
        <Check label="Network connected" checked={online} onChange={connect} hint="Turn off, edit on both, then turn on." />
      </>}
      stats={<>
        <Stat label="Edits lost" value={lost.length} tone={lost.length ? 'bad' : 'ok'} />
        <Stat label="Converges" value="yes" tone="ok" />
        <Stat label="Coordination needed" value={mode === 'crdt' ? 'none' : 'a winner rule'} />
      </>}
      note="CRDT merges are order-independent and repeatable, so replicas converge without a referee. The cost is extra metadata and data types that fit mergeable rules."
    />
  );
}

/* 67 · Kubernetes */
export function K8sDemo() {
  const [desired, setDesired] = useState(5);
  const [pods, setPods] = useState([0, 0, 1, 1, 2]);
  const [nodes, setNodes] = useState([true, true, true]);
  const [log, setLog] = useState('Desired state and actual state match.');
  const alive = (n) => nodes[n];
  useTick(() => {
    setPods((p) => {
      const live = p.filter(alive);
      if (live.length === desired) return live.length === p.length ? p : live;
      if (live.length > desired) { setLog('Controller: too many pods, deleting one.'); return live.slice(0, desired); }
      const cand = [0, 1, 2].filter(alive);
      if (!cand.length) { setLog('No nodes alive: pods stay Pending.'); return live; }
      const load = cand.map((n) => [n, live.filter((x) => x === n).length]).sort((a, b) => a[1] - b[1]);
      setLog(`Controller creates a pod; scheduler places it on node ${load[0][0] + 1}.`);
      return [...live, load[0][0]];
    });
  }, 1000, true);
  const kill = (i) => { setNodes((n) => n.map((v, j) => (j === i ? !v : v))); setLog(nodes[i] ? `Node ${i + 1} failed: its pods are lost.` : `Node ${i + 1} rejoined.`); };
  const running = pods.filter(alive).length;
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">Desired replicas: <b>{desired}</b>. Click a node to fail or restore it; controllers reconcile every second.</p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
          {[0, 1, 2].map((n) => (
            <div key={n} onClick={() => kill(n)} style={{ cursor: 'pointer', border: '1px solid #555', borderRadius: 8, padding: 8, opacity: nodes[n] ? 1 : 0.4 }}>
              <b>{nodes[n] ? '🖥️' : '💀'} Node {n + 1}</b>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 6 }}>{pods.filter((x) => x === n).map((_, i) => <i key={i} style={{ width: 16, height: 16, borderRadius: 4, background: nodes[n] ? '#3ddc84' : '#ff5c6c' }} />)}</div>
            </div>
          ))}
        </div>
        <p className="pb-note">🔁 {log}</p>
      </>}
      controls={<Slider label="Desired replicas" value={desired} min={1} max={9} onChange={setDesired} />}
      stats={<>
        <Stat label="Running" value={`${running}/${desired}`} tone={running === desired ? 'ok' : 'warn'} />
        <Stat label="Nodes up" value={`${nodes.filter(Boolean).length}/3`} tone={nodes.every(Boolean) ? 'ok' : 'warn'} />
      </>}
      note="Nobody issues a repair command: the control loop notices the gap between desired and actual state and closes it, the same pattern behind autoscalers and operators. Timing is sped up: a real cluster waits a few minutes before replacing pods from a dead node."
    />
  );
}

/* 68 · API design */
export function ApiDemo() {
  const [style, setStyle] = useState('rest');
  const [fields, setFields] = useState(30);
  const [items, setItems] = useState(5);
  const need = 6;
  const reqs = style === 'rest' ? 2 + items : 1;
  const bytes = style === 'rest' ? (fields * 40 * (1 + items)) : style === 'graphql' ? need * 40 * (1 + items) : Math.round(need * 18 * (1 + items));
  const rtt = reqs * 80;
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">A mobile screen needs a user, their last <b>{items}</b> orders and each order’s items — <b>{need}</b> fields per object.</p>
        <Meter value={reqs} max={12} label="Network requests" right={reqs} tone={reqs > 4 ? 'bad' : 'ok'} />
        <Meter value={bytes} max={Math.max(40 * 30 * 11, 1)} label="Payload" right={`${(bytes / 1000).toFixed(1)} kB`} tone={bytes > 20000 ? 'bad' : 'ok'} />
        <Meter value={rtt} max={1000} label="Time on a 80 ms network (sequential)" right={`${rtt} ms`} tone={rtt > 300 ? 'bad' : 'ok'} />
      </>}
      controls={<>
        <Seg label="Style" value={style} onChange={setStyle} options={[{ v: 'rest', l: 'REST' }, { v: 'graphql', l: 'GraphQL' }, { v: 'grpc', l: 'gRPC' }]} />
        <Slider label="Fields per resource (REST returns all)" value={fields} min={6} max={60} onChange={setFields} />
        <Slider label="Orders on screen" value={items} min={1} max={10} onChange={setItems} />
      </>}
      stats={<>
        <Stat label="Requests" value={reqs} tone={reqs > 4 ? 'bad' : 'ok'} />
        <Stat label="Over-fetch" value={style === 'rest' ? `${Math.round(((fields - need) / fields) * 100)}%` : '0%'} tone={style === 'rest' ? 'warn' : 'ok'} />
        <Stat label="Best for" value={style === 'rest' ? 'public APIs' : style === 'graphql' ? 'varied clients' : 'internal calls'} />
      </>}
      note="REST wins on simplicity and caching, GraphQL on client-shaped queries, gRPC on compact typed service calls. Pick by consumer, not fashion. The gRPC figure assumes one method built for this screen; a general message returns all its fields, like REST."
    />
  );
}

/* 69 · Zero trust */
export function ZeroTrustDemo() {
  const [mtls, setMtls] = useState(false);
  const [policy, setPolicy] = useState(false);
  const [life, setLife] = useState(24);
  const svcs = ['checkout', 'payments', 'inventory', 'users', 'admin'];
  const reach = svcs.filter((s) => (policy ? s === 'inventory' : true));
  const calls = (s) => (policy ? (s === 'inventory' ? 'allowed (policy)' : 'denied (policy)') : mtls ? 'allowed (the pod has a valid certificate)' : 'allowed');
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">A pod in <b>inventory</b> is compromised. What can the attacker reach?</p>
        {svcs.map((s) => <div key={s} className="pb-stages"><span className={calls(s).startsWith('allowed') ? 'stop' : 'lit'}>{s}: {calls(s)}</span></div>)}
        <p className="pb-note" style={{ color: reach.length > 1 ? '#ff8a93' : '#5fe39a' }}>{reach.length > 1 ? `💥 Lateral movement: ${reach.length} services reachable.` : 'Blast radius contained to the compromised service.'}</p>
      </>}
      controls={<>
        <Check label="mTLS: every call proves identity" checked={mtls} onChange={setMtls} hint="Pods without a certificate are rejected. A hijacked pod still has one." />
        <Check label="Authorisation policy: least privilege" checked={policy} onChange={(v) => { setPolicy(v); if (v) setMtls(true); }} hint="Inventory may only call what it needs." />
        <Slider label="Certificate lifetime" value={life} min={1} max={720} onChange={setLife} fmt={(v) => `${v} h`} />
      </>}
      stats={<>
        <Stat label="Services reachable" value={reach.length} tone={reach.length > 1 ? 'bad' : 'ok'} />
        <Stat label="Stolen cert valid for" value={mtls ? `${life} h` : 'n/a'} tone={life > 48 ? 'warn' : 'ok'} />
        <Stat label="Traffic encrypted" value={mtls ? 'yes' : 'no'} tone={mtls ? 'ok' : 'bad'} />
      </>}
      note="Authenticate everywhere, authorise narrowly and keep credentials short-lived, so one stolen workload can do little damage."
    />
  );
}

/* 70 · ML serving */
export function MlServeDemo() {
  const [batch, setBatch] = useState(false);
  const [wait, setWait] = useState(8);
  const [cache, setCache] = useState(false);
  const [fallback, setFallback] = useState(false);
  const [rps, setRps] = useState(300);
  const single = 12; const cost = 30;
  const maxB = batch ? 16 : 1;
  const per = single + (batch ? 18 : 0) / 1;
  const cap = Math.round((maxB / (batch ? per / 1000 : single / 1000)) * 1);
  const hit = cache ? 0.35 : 0;
  const eff = rps * (1 - hit);
  const util = Math.min(eff / cap, 1.5);
  const lat = Math.round((batch ? wait / 2 : 0) + per + (util > 1 ? (util - 1) * 800 : util * 15));
  const timeouts = util > 1 && !fallback ? Math.round((1 - 1 / util) * 100) : 0;
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">A GPU model takes <b>{single} ms</b> for one input; a batch of 16 takes about {single + 18} ms. Traffic: <b>{rps} req/s</b>.</p>
        <Meter value={eff} max={cap} label={`GPU capacity ${cap}/s`} right={`${Math.round(eff)}/s`} />
        <Meter value={lat} max={800} label="p95 latency" right={`${lat} ms`} tone={lat > 300 ? 'bad' : 'ok'} />
        {timeouts > 0 && <p className="pb-note" style={{ color: '#ff8a93' }}>💥 Overloaded: ~{timeouts}% of requests time out.</p>}
        {util > 1 && fallback && <p className="pb-note" style={{ color: '#ffb454' }}>Fallback heuristic answers the overflow: lower quality, but nobody sees an error.</p>}
      </>}
      controls={<>
        <Check label="Dynamic batching" checked={batch} onChange={setBatch} hint="Group concurrent requests per GPU call." />
        {batch && <Slider label="Max wait to fill batch" value={wait} min={1} max={30} onChange={setWait} fmt={(v) => `${v} ms`} />}
        <Check label="Cache repeated inputs (35% hits)" checked={cache} onChange={setCache} />
        <Check label="Fallback heuristic" checked={fallback} onChange={setFallback} />
        <Slider label="Traffic" value={rps} min={50} max={1500} step={50} onChange={setRps} fmt={(v) => `${v}/s`} />
      </>}
      stats={<>
        <Stat label="Capacity" value={`${cap}/s`} tone={cap >= eff ? 'ok' : 'bad'} />
        <Stat label="Timeouts" value={`${fallback ? 0 : timeouts}%`} tone={timeouts && !fallback ? 'bad' : 'ok'} />
        <Stat label="GPU cost" value={`$${cost * Math.ceil(eff / cap)}/h`} sub="enough GPUs for this load, $30/h each" />
      </>}
      note="Batching multiplies throughput for a small latency tax; caching and fallbacks protect the tail. Monitor drift, because model quality decays silently."
    />
  );
}
