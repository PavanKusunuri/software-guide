import { useMemo, useState } from 'react';
import { Demo, Slider, Seg, Check, Btn, Stat, Meter, Log, LineChart, useTick } from '../ui.jsx';

/* =====================================================================
   41 · Consistent hashing
   ===================================================================== */
const mix = (x) => { let h = x | 0; h = Math.imul(h ^ (h >>> 16), 0x45d9f3b); h = Math.imul(h ^ (h >>> 16), 0x45d9f3b); return (h ^ (h >>> 16)) >>> 0; };
const NODE_COLORS = ['#ff7a59', '#4cc9f0', '#3ddc84', '#f5c542', '#b57bff', '#ff5fa2', '#7ee0d0', '#9aa4b8'];
const KEYS = Array.from({ length: 300 }, (_, i) => mix(i * 31 + 7));
const FULL = 2 ** 32;
const buildRing = (ids, v) => ids.flatMap((s) => Array.from({ length: v }, (_, i) => ({ h: mix(s * 7919 + i * 104729 + 13), s }))).sort((a, b) => a.h - b.h);
const ownerOf = (ring, h) => {
  let lo = 0; let hi = ring.length;
  while (lo < hi) { const m = (lo + hi) >> 1; if (ring[m].h < h) lo = m + 1; else hi = m; }
  return ring[lo % ring.length].s;
};
const shareOf = (ring) => {
  const out = {};
  ring.forEach((p, i) => { const prev = ring[(i - 1 + ring.length) % ring.length].h; out[p.s] = (out[p.s] || 0) + ((p.h - prev + FULL) % FULL) / FULL; });
  return out;
};
const at = (h, r) => { const a = (h / FULL) * Math.PI * 2 - Math.PI / 2; return [150 + r * Math.cos(a), 150 + r * Math.sin(a)]; };
const letter = (s) => String.fromCharCode(65 + s);

export function ConsistentHashDemo() {
  const [ids, setIds] = useState([0, 1, 2, 3]);
  const [v, setV] = useState(1);
  const [last, setLast] = useState(null);
  const ring = useMemo(() => buildRing(ids, v), [ids, v]);
  const share = shareOf(ring);
  const busiest = Math.max(...ids.map((s) => share[s] || 0)) * ids.length;

  const change = (next, what) => {
    const newRing = buildRing(next, v);
    const ringMoved = KEYS.filter((h) => ownerOf(ring, h) !== ownerOf(newRing, h)).length / KEYS.length;
    const modMoved = KEYS.filter((h) => ids[h % ids.length] !== next[h % next.length]).length / KEYS.length;
    setIds(next);
    setLast({ what, ringMoved, modMoved });
  };
  const add = () => { const s = [0, 1, 2, 3, 4, 5, 6, 7].find((x) => !ids.includes(x)); change([...ids, s].sort((a, b) => a - b), `added ${letter(s)}`); };

  return (
    <Demo
      stage={<>
        <p className="pb-hintline">The circle is the hash space. Outer marks are <b>servers</b>, inner dots are <b>300 keys</b>. A key belongs to the next server mark clockwise.</p>
        <svg viewBox="0 0 300 300" className="pb-ring" role="img" aria-label="hash ring with servers and keys">
          <circle cx="150" cy="150" r="126" fill="none" stroke="rgba(255,255,255,.18)" strokeWidth="1.5" />
          {KEYS.map((h, i) => { const [x, y] = at(h, 110); return <circle key={i} cx={x} cy={y} r="2.2" fill={NODE_COLORS[ownerOf(ring, h)]} />; })}
          {ring.map((p, i) => { const [x1, y1] = at(p.h, 120); const [x2, y2] = at(p.h, v === 1 ? 138 : 134); return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={NODE_COLORS[p.s]} strokeWidth={v === 1 ? 5 : v === 10 ? 2.5 : 1} />; })}
        </svg>
        <div className="pb-shards">
          {ids.map((s) => (
            <div key={s} className="pb-shard">
              <b style={{ color: NODE_COLORS[s] }}>Server {letter(s)}</b>
              <Meter value={share[s] || 0} max={2 / ids.length} tone="info" right={`${Math.round((share[s] || 0) * 100)}% of ring`} />
              <Btn small disabled={ids.length <= 2} onClick={() => change(ids.filter((x) => x !== s), `removed ${letter(s)}`)}>Remove</Btn>
            </div>
          ))}
        </div>
      </>}
      controls={<>
        <Seg label="Virtual nodes per server" value={v} onChange={(x) => { setV(x); setLast(null); }} options={[{ v: 1, l: '1' }, { v: 10, l: '10' }, { v: 100, l: '100' }]} />
        <Btn tone="primary" onClick={add} disabled={ids.length >= 8}>➕ Add a server</Btn>
      </>}
      stats={<>
        <Stat label="Busiest share ÷ average" value={`${busiest.toFixed(2)}×`} tone={busiest > 1.5 ? 'bad' : busiest > 1.2 ? 'warn' : 'ok'} />
        <Stat label="Moved with the ring" value={last ? `${Math.round(last.ringMoved * 100)}%` : '—'} tone="ok" sub={last ? last.what : 'add or remove a server'} />
        <Stat label="Moved with hash % N" value={last ? `${Math.round(last.modMoved * 100)}%` : '—'} tone="bad" sub="same change" />
      </>}
      note="With one mark per server the arcs, and so the load, are lopsided. Many virtual nodes even them out, and when a server leaves, its keys are shared among many survivors."
    />
  );
}

/* =====================================================================
   42 · Two-phase commit and distributed locks
   ===================================================================== */
const PARTS = ['Orders DB', 'Payments DB', 'Inventory DB'];

export function TwoPhaseDemo() {
  const [tab, setTab] = useState('2pc');
  const [no, setNo] = useState(-1);
  const [crash, setCrash] = useState(false);
  const [phase, setPhase] = useState('idle');
  const [held, setHeld] = useState(0);
  const [pause, setPause] = useState(45);
  const [fence, setFence] = useState(false);
  const commit = no < 0 && phase !== 'aborted';

  useTick(() => {
    if (phase === 'prepare') setPhase('voted');
    else if (phase === 'voted') setPhase(crash ? 'stuck' : 'done');
    else if (phase === 'stuck') setHeld((h) => h + 1);
  }, 1000, ['prepare', 'voted', 'stuck'].includes(phase));

  const reset = () => { setPhase('idle'); setHeld(0); };
  const stateOf = (i) => {
    if (phase === 'idle') return ['⚪', 'idle', ''];
    if (phase === 'prepare') return ['⏳', 'preparing', ''];
    if (i === no) return ['❌', 'voted no, rolled back', 'stop'];
    if (phase === 'voted' || phase === 'stuck') return ['🔒', 'prepared, holding locks', 'wait'];
    return commit ? ['✅', 'committed', 'lit'] : ['↩️', 'aborted', 'stop'];
  };
  const locks = PARTS.filter((_, i) => stateOf(i)[2] === 'wait').length;
  const coord = {
    idle: 'Ready.', prepare: 'Phase 1: “Can you commit?”', voted: 'Votes are in…',
    stuck: '💥 Coordinator crashed before recording a decision. Participants cannot decide alone.',
    done: commit ? 'Phase 2: all said yes, so “Commit!”' : 'Phase 2: someone said no, so “Abort!”',
    aborted: 'Recovered: no decision in its log, so it tells everyone to abort.',
  }[phase];

  // lock timeline: a 30 s lease
  const late = pause > 30;
  const events = [{ text: 't=0s  Worker A takes the lock (token 33, lease 30 s)' }, { text: `t=1s  Worker A freezes for ${pause}s (long garbage-collection pause)`, tone: 'warn' }];
  if (late) {
    events.push({ text: 't=30s  The lease expires', tone: 'warn' }, { text: 't=31s  Worker B takes the lock (token 34)' }, { text: 't=32s  B writes its result with token 34', tone: 'ok' });
    events.push(fence
      ? { text: `t=${pause + 1}s  A wakes and writes with token 33: rejected, the storage has already seen 34`, tone: 'ok' }
      : { text: `t=${pause + 1}s  A wakes, still believes it holds the lock, and overwrites B’s result`, tone: 'bad' });
  } else {
    events.push({ text: `t=${pause + 1}s  A wakes inside its lease, writes with token 33 and releases`, tone: 'ok' }, { text: 'then  Worker B takes the lock (token 34) and writes', tone: 'ok' });
  }
  const corrupted = late && !fence;

  return (
    <Demo
      stage={<>
        <Seg value={tab} onChange={setTab} options={[{ v: '2pc', l: 'Two-phase commit' }, { v: 'lock', l: 'Distributed lock' }]} />
        {tab === '2pc' ? <>
          <p className="pb-flag">🧑‍⚖️ <b>Coordinator:</b> {coord}</p>
          <div className="pb-dnsmap">
            {PARTS.map((p, i) => { const [ic, text, cls] = stateOf(i); return <div key={p} className={`pb-region ${cls === 'lit' ? 'hit' : cls === 'stop' ? 'dead' : ''}`}><b>{ic} {p}</b><small>{text}</small></div>; })}
          </div>
          <div className="pb-row">
            <Btn tone="primary" onClick={() => { setHeld(0); setPhase('prepare'); }} disabled={['prepare', 'voted', 'stuck'].includes(phase)}>Run the transaction</Btn>
            {phase === 'stuck' && <Btn onClick={() => setPhase('aborted')}>🔧 Recover the coordinator</Btn>}
          </div>
        </> : <Log max={8} items={events.map((e, i) => ({ ...e, id: i }))} />}
      </>}
      controls={tab === '2pc' ? <>
        <Seg label="Who votes no?" value={no} onChange={(x) => { setNo(x); reset(); }} options={[{ v: -1, l: 'Nobody' }, { v: 1, l: 'Payments' }, { v: 2, l: 'Inventory' }]} />
        <Check label="Coordinator crashes after the votes" checked={crash} onChange={(x) => { setCrash(x); reset(); }} />
      </> : <>
        <Slider label="How long worker A freezes" value={pause} min={5} max={60} step={5} onChange={setPause} fmt={(x) => `${x}s`} hint="The lease lasts 30 s." />
        <Check label="Storage checks fencing tokens" checked={fence} onChange={setFence} />
      </>}
      stats={tab === '2pc' ? <>
        <Stat label="Participants holding locks" value={locks} tone={phase === 'stuck' && locks ? 'bad' : 'ok'} />
        <Stat label="Seconds stuck" value={held} tone={held ? 'bad' : 'ok'} sub="others wait behind those locks" />
      </> : <>
        <Stat label="Final data" value={corrupted ? 'corrupted' : 'correct'} tone={corrupted ? 'bad' : 'ok'} />
        <Stat label="Lease" value={late ? 'expired' : 'held'} sub="A cannot tell while frozen" />
      </>}
      note={tab === '2pc' ? 'Two-phase commit is all-or-nothing, but a yes vote is a promise the participant cannot take back. If the coordinator vanishes, it must wait.' : 'A lease stops a dead worker blocking everyone, but cannot stop a slow one. Only the storage, checking the token, can.'}
    />
  );
}

/* =====================================================================
   43 · Kafka
   ===================================================================== */
const KEYNAMES = ['A', 'B', 'C', 'D'];
const partOf = (k) => k.charCodeAt(0) % 3;
const STAGES = ['created', 'paid', 'packed', 'shipped'];
const append = (s, key, val) => {
  const p = partOf(key);
  return { ...s, parts: s.parts.map((r, i) => (i === p ? [...r, { off: s.next[i], key, val }] : r)), next: s.next.map((n, i) => (i === p ? n + 1 : n)) };
};
const START = ['A', 'B', 'C', 'A'].reduce((s, k, i) => append(s, k, i === 3 ? 'paid' : 'created'), { parts: [[], [], []], next: [0, 0, 0], pos: [0, 0, 0] });

export function KafkaDemo() {
  const [s, setS] = useState(START);
  const [n, setN] = useState(2);
  const lag = s.parts.map((r, p) => r.filter((x) => x.off >= s.pos[p]).length);
  const total = lag.reduce((a, b) => a + b, 0);
  const stored = s.parts.reduce((a, r) => a + r.length, 0);

  const send = (k) => setS((c) => append(c, k, STAGES[c.parts[partOf(k)].filter((x) => x.key === k && x.val).length % STAGES.length]));
  const poll = () => setS((c) => {
    const pos = [...c.pos];
    const left = c.parts.map((r, p) => r.filter((x) => x.off >= pos[p]).length);
    for (let w = 0; w < n; w += 1) {
      const mine = [0, 1, 2].filter((p) => p % n === w && left[p] > 0).sort((a, b) => left[b] - left[a]);
      if (mine.length) pos[mine[0]] = c.parts[mine[0]].find((x) => x.off >= pos[mine[0]]).off + 1;
    }
    return { ...c, pos };
  });
  const compact = () => setS((c) => ({
    ...c,
    parts: c.parts.map((r) => r
      .filter((x, i) => !r.slice(i + 1).some((y) => y.key === x.key))
      .filter((x) => !(x.val === null && x.kept))
      .map((x) => (x.val === null ? { ...x, kept: true } : x))),
  }));

  return (
    <Demo
      stage={<>
        <p className="pb-hintline">Topic <b>orders</b>, 3 partitions. The key picks the partition. Faded records have been read by this consumer group, but are <b>still stored</b>.</p>
        {s.parts.map((r, p) => (
          <div key={p} className="pb-partition">
            <div><b>Partition {p}</b><small>consumer {(p % n) + 1} · lag {lag[p]}</small></div>
            <div className="pb-records">
              {r.map((x) => <span key={x.off} className={`${x.off < s.pos[p] ? 'read' : ''} ${x.val === null ? 'tomb' : ''}`}><i>{x.off}</i>{x.key}: {x.val ?? '🪦'}</span>)}
              {!r.length && <small>empty</small>}
            </div>
          </div>
        ))}
        <div className="pb-row">{KEYNAMES.map((k) => <Btn key={k} small onClick={() => send(k)}>Send order {k}</Btn>)}</div>
        <div className="pb-row">{KEYNAMES.map((k) => <Btn key={k} small tone="danger" onClick={() => setS((c) => append(c, k, null))}>Delete {k}</Btn>)}</div>
      </>}
      controls={<>
        <Slider label="Consumers in the group" value={n} min={1} max={4} onChange={setN} />
        <Btn tone="primary" onClick={poll} disabled={!total}>Poll: each consumer takes one</Btn>
        <Btn onClick={() => setS((c) => ({ ...c, pos: [0, 0, 0] }))}>⏪ Rewind to the start</Btn>
        <Btn onClick={compact}>🧹 Compact the log</Btn>
      </>}
      stats={<>
        <Stat label="Lag" value={total} tone={total > 6 ? 'bad' : total ? 'warn' : 'ok'} sub="records not yet read" />
        <Stat label="Records stored" value={stored} />
        <Stat label="Idle consumers" value={Math.max(0, n - 3)} tone={n > 3 ? 'warn' : 'ok'} sub="only 3 partitions" />
      </>}
      note="Compaction keeps the newest record for each key and never renumbers offsets. A delete marker survives one pass, so readers can see it, then goes too. (Real Kafka compacts older segments in the background.)"
    />
  );
}

/* =====================================================================
   44 · Gossip
   ===================================================================== */
const N = 64;
const fresh = () => ({ alive: Array(N).fill(true), know: Array(N).fill(false), round: 0, msgs: 0, hist: [] });

export function GossipDemo() {
  const [s, setS] = useState(fresh);
  const [running, setRunning] = useState(false);
  const [fan, setFan] = useState(2);
  const [loss, setLoss] = useState(0);
  const [mode, setMode] = useState('push');
  const alive = s.alive.filter(Boolean).length;
  const informed = s.know.filter((k, i) => k && s.alive[i]).length;

  useTick(() => {
    const know = [...s.know];
    let { msgs } = s;
    const got = () => Math.random() * 100 >= loss;
    for (let i = 0; i < N; i += 1) {
      if (!s.alive[i] || (mode === 'push' && !s.know[i])) continue;
      const peers = new Set();
      while (peers.size < fan) { const j = Math.floor(Math.random() * N); if (j !== i) peers.add(j); }
      peers.forEach((j) => {
        msgs += 1;
        if (!got() || !s.alive[j]) return;
        if (s.know[i]) know[j] = true;
        if (mode === 'pushpull') { msgs += 1; if (s.know[j] && got()) know[i] = true; }
      });
    }
    const now = know.filter((k, i) => k && s.alive[i]).length;
    setS({ ...s, know, msgs, round: s.round + 1, hist: [...s.hist, now] });
    if (now >= alive || s.round >= 59) setRunning(false);
  }, 450, running);

  const start = () => {
    const know = Array(N).fill(false);
    know[s.alive.indexOf(true)] = true;
    setS({ ...s, know, round: 0, msgs: 0, hist: [1] });
    setRunning(true);
  };
  const crash = () => {
    setRunning(false);
    setS({ ...fresh(), alive: Array.from({ length: N }, () => Math.random() > 0.25) });
  };

  return (
    <Demo
      stage={<>
        <p className="pb-hintline">64 nodes. One hears a piece of news; each round, nodes talk to <b>{fan}</b> random peer{fan > 1 ? 's' : ''}.</p>
        <div className="pb-gossip" aria-label="cluster of 64 nodes">
          {s.know.map((k, i) => <i key={i} className={!s.alive[i] ? 'dead' : k ? 'know' : ''} />)}
        </div>
        <LineChart series={[{ label: 'informed', data: s.hist.length ? s.hist : [0], color: '#3ddc84', area: true }]} yMax={N} h={110} xLabel="rounds →" />
      </>}
      controls={<>
        <Btn tone="primary" onClick={start} disabled={running || !alive}>Start a rumour</Btn>
        <Slider label="Fanout (peers per round)" value={fan} min={1} max={4} onChange={setFan} />
        <Slider label="Messages lost" value={loss} min={0} max={80} step={10} onChange={setLoss} fmt={(x) => `${x}%`} />
        <Seg label="Style" value={mode} onChange={setMode} options={[{ v: 'push', l: 'Push' }, { v: 'pushpull', l: 'Push-pull' }]} />
        <Btn tone="danger" onClick={crash}>💥 Crash about a quarter</Btn>
        <Btn onClick={() => { setRunning(false); setS(fresh()); }}>Revive and reset</Btn>
      </>}
      stats={<>
        <Stat label="Round" value={s.round} />
        <Stat label="Informed" value={`${informed}/${alive}`} tone={informed === alive && s.round ? 'ok' : 'warn'} />
        <Stat label="Messages sent" value={s.msgs} sub="all-to-all: 4,032 every round" />
      </>}
      note="Growth is slow at first, then explosive, then slows again while the last few are found. That S-shaped curve is why gossip reaches big clusters in few rounds."
    />
  );
}

/* =====================================================================
   45 · Rate-limit algorithms (limit: 10 per 10 seconds)
   ===================================================================== */
const times = (n, from, gap) => Array.from({ length: n }, (_, i) => +(from + i * gap).toFixed(3));
const TRAFFIC = {
  boundary: [...times(10, 9.5, 0.04), ...times(10, 10.05, 0.04)],
  burst: [...times(10, 1, 0.04), ...times(30, 2, 0.8)],
  over: times(45, 0, 0.6),
};
function limit(algo, arrivals) {
  const ok = []; let tokens = 10; let last = 0; let depart = -Infinity; const queue = [];
  const windows = {};
  return arrivals.map((t) => {
    const w = Math.floor(t / 10);
    let allow = false; let out = t;
    if (algo === 'fixed') allow = (windows[w] || 0) < 10;
    if (algo === 'log') allow = ok.filter((x) => x > t - 10).length < 10;
    if (algo === 'counter') allow = (windows[w - 1] || 0) * (1 - (t % 10) / 10) + (windows[w] || 0) + 1 <= 10 + 1e-9;
    if (algo === 'token') { tokens = Math.min(10, tokens + (t - last)); last = t; allow = tokens >= 1; if (allow) tokens -= 1; }
    if (algo === 'leaky') { allow = queue.filter((x) => x > t).length < 10; if (allow) { depart = Math.max(t, depart + 1); out = depart; queue.push(depart); } }
    if (allow) { ok.push(t); windows[w] = (windows[w] || 0) + 1; }
    return { t, allow, out };
  });
}
const X = (t) => 8 + (t / 40) * 624;

export function RateAlgoDemo() {
  const [algo, setAlgo] = useState('fixed');
  const [traffic, setTraffic] = useState('boundary');
  const res = useMemo(() => limit(algo, TRAFFIC[traffic]), [algo, traffic]);
  const passed = res.filter((r) => r.allow);
  const outs = passed.map((r) => r.out);
  const worst = Math.max(0, ...outs.map((a) => outs.filter((b) => b >= a && b < a + 10).length));
  const bins = {};
  const memory = { fixed: '1 counter', log: 'up to 10 timestamps', counter: '2 counters', token: '2 numbers', leaky: 'a queue of up to 10' }[algo];

  return (
    <Demo
      stage={<>
        <Seg label="Algorithm (limit: 10 per 10 seconds)" value={algo} onChange={setAlgo} options={[{ v: 'fixed', l: 'Fixed window' }, { v: 'log', l: 'Sliding log' }, { v: 'counter', l: 'Sliding counter' }, { v: 'token', l: 'Token bucket' }, { v: 'leaky', l: 'Leaky bucket' }]} />
        <svg viewBox="0 0 640 170" className="pb-chart" role="img" aria-label="requests over time, accepted in green and rejected in red">
          {[0, 10, 20, 30, 40].map((t) => <g key={t}><line x1={X(t)} x2={X(t)} y1="8" y2="150" stroke="rgba(255,255,255,.18)" strokeDasharray="3 4" /><text x={Math.min(X(t), 620)} y="164" textAnchor="middle" className="tick">{t}s</text></g>)}
          <text x="14" y="16" className="tick">requests arriving</text>
          {res.map((r, i) => { const b = Math.floor(r.t * 2); bins[b] = (bins[b] || 0) + 1; return <circle key={i} cx={X(b / 2) + 4} cy={116 - (bins[b] - 1) * 8} r="3.4" fill={r.allow ? '#3ddc84' : '#ff3b4e'} />; })}
          <text x="14" y="134" className="tick">{algo === 'leaky' ? 'processed (one per second)' : 'processed'}</text>
          {passed.map((r, i) => <rect key={i} x={X(r.out)} y="139" width="3" height="10" rx="1" fill="#4cc9f0" />)}
        </svg>
      </>}
      controls={<Seg label="Traffic" value={traffic} onChange={setTraffic} options={[{ v: 'boundary', l: 'Boundary burst' }, { v: 'burst', l: 'Burst then steady' }, { v: 'over', l: 'Steady, over limit' }]} />}
      stats={<>
        <Stat label="Accepted" value={passed.length} tone="ok" />
        <Stat label="Rejected" value={res.length - passed.length} />
        <Stat label="Most processed in any 10 s" value={worst} tone={worst > 11 ? 'bad' : 'ok'} sub="the promise was 10" />
        <Stat label="Memory per caller" value={memory} />
      </>}
      note="A fixed window lets a double helping through at its edges. A token bucket of size B refilling at r per second allows up to B + r × T in T seconds: by design, not by accident. A leaky bucket smooths output by making requests wait."
    />
  );
}
