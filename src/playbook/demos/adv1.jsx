import { useMemo, useRef, useState } from 'react';
import { Demo, Slider, Seg, Btn, Stat, Meter, Log, Check, useTick, LineChart, Legend } from '../ui.jsx';
import { hash32, buildRing, ownerOf, HUES } from './adv.js';

/* =====================================================================
   41 · Consistent hashing
   ===================================================================== */
const KEYS = Array.from({ length: 2000 }, (_, i) => hash32(`user:${i}`));
const polar = (h, r) => { const a = (h / 2 ** 32) * Math.PI * 2 - Math.PI / 2; return [150 + r * Math.cos(a), 150 + r * Math.sin(a)]; };
const assign = (servers, vn) => { const ring = buildRing(servers, vn); return KEYS.map((k) => ownerOf(ring, k)); };

export function ConsistentHashDemo() {
  const [servers, setServers] = useState([1, 2, 3, 4]);
  const [vn, setVn] = useState(100);
  const [last, setLast] = useState(null);
  const ring = useMemo(() => buildRing(servers, vn), [servers, vn]);
  const load = useMemo(() => {
    const c = Object.fromEntries(servers.map((s) => [s, 0]));
    KEYS.forEach((k) => { c[ownerOf(ring, k)] += 1; });
    return c;
  }, [ring, servers]);
  const change = (next, what) => {
    const a = assign(servers, vn); const b = assign(next, vn);
    const gained = {};
    a.forEach((s, i) => { if (s !== b[i]) gained[b[i]] = (gained[b[i]] || 0) + 1; });
    const ringMoved = a.filter((s, i) => s !== b[i]).length;
    const modMoved = KEYS.filter((k) => servers[k % servers.length] !== next[k % next.length]).length;
    setLast({ what, ring: ringMoved / KEYS.length, mod: modMoved / KEYS.length, gained });
    setServers(next);
  };
  const free = [1, 2, 3, 4, 5, 6, 7, 8].find((s) => !servers.includes(s));
  const avg = KEYS.length / servers.length;
  const max = Math.max(...Object.values(load));
  return (
    <Demo
      stage={
        <div className="adv-ring">
          <svg viewBox="0 0 300 300" role="img" aria-label={`Hash ring with ${servers.length} servers`}>
            {ring.map((p, i) => {
              const prev = ring[(i - 1 + ring.length) % ring.length];
              const from = i === 0 ? prev.at - 2 ** 32 : prev.at;
              const [x1, y1] = polar(from, 118); const [x2, y2] = polar(p.at, 118);
              return <path key={i} d={`M${x1},${y1}A118,118 0 ${p.at - from > 2 ** 31 ? 1 : 0} 1 ${x2},${y2}`} stroke={HUES[p.server - 1]} strokeWidth="22" fill="none" />;
            })}
            {vn <= 10 && ring.map((p, i) => { const [x, y] = polar(p.at, 118); return <circle key={i} cx={x} cy={y} r="5" fill="#07080f" stroke="#fff" strokeWidth="2" />; })}
            {KEYS.slice(0, 60).map((k, i) => { const [x, y] = polar(k, 92); return <circle key={i} cx={x} cy={y} r="3" fill={HUES[ownerOf(ring, k) - 1]} />; })}
            <text x="150" y="146" textAnchor="middle" className="adv-big">{servers.length} servers</text>
            <text x="150" y="168" textAnchor="middle" className="tick">{ring.length} points on the ring</text>
          </svg>
          <div className="pb-col">
            {servers.map((s) => (
              <div key={s} className="adv-srv">
                <i style={{ background: HUES[s - 1] }} />
                <Meter value={load[s]} max={avg * 2.5} tone={load[s] > avg * 1.4 ? 'bad' : load[s] > avg * 1.15 ? 'warn' : 'ok'} label={`Server ${s}`} right={`${load[s]} keys${last?.gained[s] ? ` (+${last.gained[s]} just moved here)` : ''}`} />
                <Btn small disabled={servers.length <= 2} onClick={() => change(servers.filter((x) => x !== s), `Removed server ${s}`)} title={`Remove server ${s}`}>✕</Btn>
              </div>
            ))}
          </div>
        </div>
      }
      controls={<>
        <Btn tone="primary" disabled={!free} onClick={() => change([...servers, free], `Added server ${free}`)}>＋ Add a server</Btn>
        <Slider label="Virtual nodes per server" value={vn} min={1} max={200} onChange={(v) => { setVn(v); setLast(null); }} hint="Points each server owns on the ring." />
        <p className="pb-dim small">2,000 real keys are hashed. 60 of them are drawn as dots.</p>
      </>}
      stats={<>
        <Stat label="Last change" value={last ? last.what : '—'} />
        <Stat label="Moved with the ring" value={last ? `${(last.ring * 100).toFixed(0)}%` : '—'} tone={last ? 'ok' : ''} sub="of 2,000 keys" />
        <Stat label="Moved with hash % N" value={last ? `${(last.mod * 100).toFixed(0)}%` : '—'} tone={last ? 'bad' : ''} sub="same change" />
        <Stat label="Busiest server" value={`${(max / avg).toFixed(2)}×`} tone={max / avg > 1.4 ? 'bad' : max / avg > 1.15 ? 'warn' : 'ok'} sub="of a fair share" />
      </>}
      note="Every number here is computed from real hashes. With 1 virtual node, remove a server and all of its keys land on one neighbour. With 100, they are shared out."
    />
  );
}

/* =====================================================================
   42 · Distributed locks & fencing
   ===================================================================== */
export function LockDemo() {
  const [lease, setLease] = useState(10);
  const [pause, setPause] = useState(15);
  const [fence, setFence] = useState(false);
  const START = 3; const WORK = 3; const T = 40;
  const wakes = START + pause; const writeA = wakes + 1;
  const expires = lease;
  const lost = expires < writeA;
  const bGets = lost ? expires + 1 : writeA + 2;
  const writeB = bGets + WORK;
  const order = [{ who: 'A', t: writeA, token: 33 }, { who: 'B', t: writeB, token: 34 }].sort((a, b) => a.t - b.t);
  let seen = 0; let value = null;
  const out = order.map((w) => {
    const ok = !fence || w.token > seen;
    if (ok) { seen = Math.max(seen, w.token); value = w.who; }
    return { ...w, ok };
  });
  const overlap = lost && writeA > bGets;
  const corrupt = overlap && !fence;
  const X = (t) => 70 + (t / T) * 550;
  const Bar = ({ y, a, b, c, label, dash }) => <g><rect x={X(a)} y={y} width={Math.max(2, X(b) - X(a))} height="24" rx="6" fill={c} fillOpacity={dash ? 0.12 : 0.35} stroke={c} strokeDasharray={dash ? '5 4' : undefined} />{X(b) - X(a) > label.length * 6 && <text x={(X(a) + X(b)) / 2} y={y + 16} textAnchor="middle" className="adv-t">{label}</text>}</g>;
  return (
    <Demo
      stage={<>
        <svg className="pb-svg" viewBox="0 0 640 210" role="img" aria-label="Timeline of two workers and one lock">
          {[0, 10, 20, 30, 40].map((t) => <g key={t}><line x1={X(t)} x2={X(t)} y1="14" y2="186" stroke="rgba(255,255,255,.08)" /><text x={X(t)} y="202" textAnchor="middle" className="tick">{t} s</text></g>)}
          <text x="8" y="40" className="adv-t">Worker A</text><text x="8" y="100" className="adv-t">Worker B</text><text x="8" y="160" className="adv-t">Storage</text>
          <Bar y={24} a={0} b={Math.min(expires, writeA)} c="#4cc9f0" label="holds lock" />
          <Bar y={50} a={START} b={wakes} c="#f5c542" label="frozen (GC pause)" dash />
          {lost && <Bar y={24} a={expires} b={writeA} c="#ff3b4e" label="only thinks it does" dash />}
          <Bar y={84} a={bGets} b={writeB} c="#b57bff" label="holds lock" />
          {out.map((w) => (
            <g key={w.who}>
              <line x1={X(w.t)} x2={X(w.t)} y1={w.who === 'A' ? 48 : 108} y2="142" stroke={w.ok ? '#2ecc71' : '#ff3b4e'} strokeWidth="2" />
              <circle cx={X(w.t)} cy="154" r="11" fill={w.ok ? '#2ecc71' : '#ff3b4e'} />
              <text x={X(w.t)} y="158" textAnchor="middle" className="adv-dot">{w.ok ? w.who : '✕'}</text>
              <text x={X(w.t)} y="180" textAnchor="middle" className="tick">token {w.token}</text>
            </g>
          ))}
        </svg>
        <p className={`pb-flag ${corrupt ? 'bad' : ''}`}>
          {!lost ? '✅ A finished inside its lease. B simply waited.'
            : corrupt ? `💥 A woke up after its lease ended and wrote anyway. Final value: ${value}'s. ${value === 'A' ? 'B’s newer work was overwritten.' : 'A wrote while B held the lock.'}`
              : fence ? '🛡️ A woke up late and tried to write with token 33. Storage had already seen 34, or accepted A only because B had not written yet. Order is preserved.'
                : 'A wrote late, but B had not taken the lock yet. That was luck, not safety.'}
        </p>
      </>}
      controls={<>
        <Slider label="Lock lease" value={lease} min={5} max={30} onChange={setLease} fmt={(v) => `${v} s`} hint={`If A really crashes, others wait up to ${lease} s.`} />
        <Slider label="How long A freezes" value={pause} min={1} max={20} onChange={setPause} fmt={(v) => `${v} s`} />
        <Check label="Storage checks fencing tokens" checked={fence} onChange={setFence} hint="Reject any token lower than the highest seen." />
      </>}
      stats={<>
        <Stat label="A’s write" value={out.find((w) => w.who === 'A').ok ? 'accepted' : 'rejected'} tone={corrupt ? 'bad' : 'ok'} />
        <Stat label="Final value from" value={`Worker ${value}`} tone={corrupt ? 'bad' : 'ok'} />
        <Stat label="Recovery after a crash" value={`${lease} s`} tone={lease > 20 ? 'warn' : 'ok'} sub="worst case" />
      </>}
      note="A longer lease makes this rarer but never impossible, and every real crash then blocks others for longer. Only the check inside storage closes the gap."
    />
  );
}

/* =====================================================================
   43 · Two-phase commit
   ===================================================================== */
const TPC_P = ['💳 Payments DB', '📦 Inventory DB', '🧾 Orders DB'];
const TPC_SC = {
  happy: { l: 'All fine', votes: [1, 1, 1] },
  no: { l: 'Inventory votes no', votes: [1, 0, 1] },
  crash: { l: 'Coordinator dies after deciding', votes: [1, 1, 1], crash: true },
};
export function TwoPhaseDemo() {
  const [sc, setSc] = useState('happy');
  const [step, setStep] = useState(0);
  const [back, setBack] = useState(false);
  const S = TPC_SC[sc]; const yes = S.votes.every(Boolean);
  const reset = (v = sc) => { setSc(v); setStep(0); setBack(false); };
  const down = S.crash && step >= 2 && !back;
  const max = 4;
  const states = TPC_P.map((_, i) => {
    if (step === 0) return ['idle', ''];
    if (step === 1) return ['prepared, locks held', 'warn'];
    if (step === 2 || down) return S.votes[i] ? [down ? 'IN DOUBT, locks held' : 'voted YES, locks held', down ? 'bad' : 'warn'] : ['voted NO, rolled back', 'bad'];
    if (step === 3) return S.votes[i] ? [yes ? 'told to commit' : 'told to abort', 'warn'] : ['already rolled back', 'bad'];
    return yes ? ['committed, locks freed', 'ok'] : ['aborted, locks freed', 'ok'];
  });
  const TEXT = [
    'The client wants one transaction across three databases.',
    'Phase 1: “Prepare.” Each database does the work, writes it to disk and keeps the rows locked.',
    down ? 'All voted yes. The coordinator wrote COMMIT to its log, then crashed before telling anyone. Nobody may commit or abort alone, so the rows stay locked.' : `The votes are in: ${S.votes.map((v) => (v ? 'yes' : 'no')).join(', ')}.`,
    yes ? 'Phase 2: the decision COMMIT is written to the coordinator’s log, then sent out.' : 'Phase 2: one “no” is enough. The decision is ABORT.',
    yes ? 'Everyone confirmed. The transaction is visible everywhere.' : 'Everyone rolled back. No partial result exists.',
  ];
  const locked = states.filter((s) => s[0].includes('locks held')).length + (step === 3 ? S.votes.filter(Boolean).length : 0);
  const msgs = [0, 3, 6, 9, 12][step];
  return (
    <Demo
      stage={<>
        <div className={`pb-card ${down ? 'danger' : ''}`}><b>{down ? '☠️ Coordinator (crashed)' : '🧑‍⚖️ Coordinator'}</b><small className="pb-dim">{TEXT[step]}</small></div>
        <div className="pb-servers three">
          {TPC_P.map((p, i) => <div key={p} className="pb-server"><b>{p}</b><span className={`pb-badge ${states[i][1] || 'ok'}`}>{states[i][0]}</span></div>)}
        </div>
        <div className="pb-row">
          <Btn tone="primary" disabled={step >= max || down} onClick={() => setStep(step + 1)}>Next step ▶</Btn>
          {S.crash && step >= 2 && !back && <Btn onClick={() => { setBack(true); setStep(3); }}>🔌 Restart the coordinator</Btn>}
          <Btn onClick={() => reset()}>↺ Reset</Btn>
        </div>
      </>}
      controls={<Seg label="Scenario" value={sc} onChange={reset} options={Object.entries(TPC_SC).map(([v, o]) => ({ v, l: o.l }))} />}
      stats={<>
        <Stat label="Messages so far" value={msgs} sub="12 for a full commit" />
        <Stat label="Databases holding locks" value={locked} tone={down ? 'bad' : locked ? 'warn' : 'ok'} />
        <Stat label="Result" value={step === 4 ? (yes ? 'COMMIT' : 'ABORT') : down ? 'BLOCKED' : 'pending'} tone={step === 4 ? 'ok' : down ? 'bad' : ''} />
      </>}
      note="On restart the coordinator reads COMMIT from its own log and finishes the job. If it had crashed before writing a decision, it would abort. Either way, every participant hears the same answer."
    />
  );
}

/* =====================================================================
   44 · Kafka
   ===================================================================== */
const PER = 40; // messages/s one consumer can process
export function KafkaDemo() {
  const [parts, setParts] = useState(4);
  const [cons, setCons] = useState(2);
  const [rate, setRate] = useState(60);
  const [skew, setSkew] = useState(false);
  const [mode, setMode] = useState('after');
  const [, force] = useState(0);
  const [log, setLog] = useState([]);
  const S = useRef({ end: Array(8).fill(0), off: Array(8).fill(0), id: 0, lost: 0, dup: 0, hist: [] }).current;
  const add = (text, tone) => setLog((l) => [{ id: S.id++, text, tone }, ...l].slice(0, 4));
  useTick(() => {
    const dt = 0.25;
    for (let p = 0; p < parts; p++) S.end[p] += rate * dt * (skew ? (p === 0 ? 0.8 : 0.2 / Math.max(1, parts - 1)) : 1 / parts);
    for (let c = 0; c < cons; c++) {
      const mine = Array.from({ length: parts }, (_, p) => p).filter((p) => p % cons === c);
      let budget = PER * dt;
      // share the consumer's time across its partitions, handing unused time on
      mine.sort((a, b) => (S.end[a] - S.off[a]) - (S.end[b] - S.off[b])).forEach((p, i) => {
        const take = Math.min(S.end[p] - S.off[p], budget / (mine.length - i)); S.off[p] += take; budget -= take;
      });
    }
    const lag = S.end.slice(0, parts).reduce((a, e, p) => a + e - S.off[p], 0);
    S.hist = [...S.hist, lag].slice(-60);
    force((x) => x + 1);
  }, 250);
  const lagOf = (p) => Math.max(0, S.end[p] - S.off[p]);
  const lag = S.hist.at(-1) || 0;
  const setP = (n) => { setParts(n); for (let p = n; p < 8; p++) { S.end[p] = 0; S.off[p] = 0; } };
  const crash = () => {
    const n = Math.min(12, Math.max(1, Math.round(rate / 10)));
    if (mode === 'before') { S.lost += n; add(`💥 Crash after commit, before processing: ${n} messages are LOST.`, 'bad'); }
    else { S.dup += n; add(`💥 Crash after processing, before commit: ${n} messages are processed TWICE.`, 'warn'); }
  };
  const idle = Math.max(0, cons - parts);
  return (
    <Demo
      stage={<>
        {Array.from({ length: parts }, (_, p) => (
          <div key={p} className="adv-part">
            <b>P{p}</b>
            <div className="adv-log">{Array.from({ length: 24 }, (_, i) => <i key={i} className={i < Math.min(24, Math.ceil(lagOf(p) / 8)) ? 'wait' : ''} />)}</div>
            <span className="pb-dim small">offset {Math.floor(S.off[p])} / {Math.floor(S.end[p])}</span>
            <span className="pb-pill">C{(p % cons) + 1}</span>
          </div>
        ))}
        <LineChart series={[{ label: 'lag', color: '#ff7a59', data: S.hist, area: true }]} xMax={60} h={110} yMax={Math.max(60, ...S.hist) * 1.1} />
        <Legend items={[{ label: 'Total consumer lag (last 15 s)', color: '#ff7a59' }]} />
        <Log items={log} />
      </>}
      controls={<>
        <Slider label="Produced per second" value={rate} min={10} max={300} step={10} onChange={setRate} />
        <Slider label="Partitions" value={parts} min={1} max={8} onChange={setP} />
        <Slider label="Consumers in the group" value={cons} min={1} max={8} onChange={setCons} hint={`Each handles ${PER} messages/s.`} />
        <Check label="One hot key" checked={skew} onChange={setSkew} hint="80% of messages share one key." />
        <Seg label="Commit the offset…" value={mode} onChange={setMode} options={[{ v: 'before', l: 'before processing' }, { v: 'after', l: 'after processing' }]} />
        <div className="pb-row"><Btn tone="danger" small onClick={crash}>💥 Crash a consumer</Btn><Btn small onClick={() => { S.end.fill(0); S.off.fill(0); S.hist = []; S.lost = 0; S.dup = 0; setLog([]); }}>↺ Reset</Btn></div>
      </>}
      stats={<>
        <Stat label="Total lag" value={Math.round(lag)} tone={lag > 200 ? 'bad' : lag > 60 ? 'warn' : 'ok'} sub="messages waiting" />
        <Stat label="Idle consumers" value={idle} tone={idle ? 'warn' : 'ok'} />
        <Stat label="Lost / repeated" value={`${S.lost} / ${S.dup}`} tone={S.lost ? 'bad' : S.dup ? 'warn' : 'ok'} />
      </>}
      note="With a hot key, adding consumers does not help: one partition belongs to one consumer. You have to change the key or split it."
    />
  );
}
