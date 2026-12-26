import { useRef, useState } from 'react';
import { Demo, Slider, Seg, Check, Btn, Stat, Meter, Log, useTick } from '../ui.jsx';
import * as M from './models.js';

let uid = 0; const line = (text, tone = '') => ({ id: (uid += 1), text, tone });
const btnReset = { font: 'inherit', color: 'inherit', cursor: 'pointer' };

/* 57 */
export function ConsistencyDemo() {
  const [mode, setM] = useState('eventual'); const [lag, setLag] = useState(4); const [v, setV] = useState({ p: 0, r: [0, 0, 0] }); const [log, setLog] = useState([]); const last = useRef(null); const q = useRef([]);
  useTick(() => { const now = Date.now(); const due = q.current.filter((x) => x.at <= now); if (!due.length) return; q.current = q.current.filter((x) => x.at > now); setV((s) => ({ ...s, r: s.r.map((x, i) => Math.max(x, ...due.filter((d) => d.i === i).map((d) => d.v))) })); }, 150);
  const post = () => { const n = v.p + 1; setV({ ...v, p: n }); [0.4, 1, 1.6].forEach((f, i) => q.current.push({ i, v: n, at: Date.now() + lag * 1000 * f })); last.current = n; setLog([line(`You posted comment #${n}`, 'ok'), ...log]); };
  const read = () => {
    let i = Math.floor(Math.random() * 3); let got; let ms = 5; let from;
    if (mode === 'strong') { got = v.p; ms = 90; from = 'the leader (another region)'; } else if (mode === 'ryw') { const fresh = v.r.findIndex((x) => x >= (last.current || 0)); if (fresh >= 0) { i = fresh; got = v.r[i]; from = `replica ${i + 1}, which is up to date`; } else { got = v.p; ms = 90; from = 'the leader, because no replica has your comment yet'; } } else { got = v.r[i]; from = `replica ${i + 1}`; }
    setLog([line(got >= v.p ? `Read in ${ms} ms from ${from}: comment #${got || '–'} is there` : `Read in ${ms} ms from ${from}: only up to #${got}. Your newest comment is missing!`, got >= v.p ? 'ok' : 'bad'), ...log]);
  };
  return (
    <Demo
      stage={<>
        <div className="pb-repl"><div className="pb-rnode primary"><b>👑 Leader</b><span className="ver">#{v.p}</span></div>{v.r.map((x, i) => <div key={i} className="pb-rnode replica"><b>Replica {i + 1}</b><span className="ver">#{x}</span>{x < v.p && <em className="behind">{v.p - x} behind</em>}</div>)}</div>
        <div className="pb-row"><Btn tone="primary" onClick={post}>💬 Post a comment</Btn><Btn onClick={read}>🔄 Reload the page</Btn></div>
        <Log items={log} />
      </>}
      controls={<>
        <Seg label="Promise" value={mode} onChange={setM} options={[{ v: 'eventual', l: 'Eventual' }, { v: 'ryw', l: 'Read your writes' }, { v: 'strong', l: 'Strong' }]} />
        <Slider label="Time to copy" value={lag} min={1} max={8} onChange={setLag} fmt={(x) => `~${x} s`} hint="Exaggerated so that you can see it." />
      </>}
      stats={<><Stat label="Can a reload lose your comment?" value={mode === 'eventual' ? 'yes' : 'no'} tone={mode === 'eventual' ? 'bad' : 'ok'} /><Stat label="Read time" value={mode === 'strong' ? '90 ms' : mode === 'ryw' ? '5 ms, sometimes 90' : '5 ms'} tone={mode === 'strong' ? 'warn' : 'ok'} /><Stat label="Other people" value={mode === 'strong' ? 'see it at once' : 'see it a bit later'} /></>}
      note="“Read your writes” feels like strong consistency to the person who wrote, and costs almost nothing."
    />
  );
}

/* 58 */
const fresh = (n) => Array.from({ length: n }, () => ({ v: 1, up: true, next: 0 }));
export function QuorumDemo() {
  const [N, setN] = useState(3); const [W, setW] = useState(2); const [R, setR] = useState(2); const [nodes, setNodes] = useState(() => fresh(3)); const [log, setLog] = useState([]); const [asked, setA] = useState([]);
  const newest = Math.max(...nodes.map((n) => Math.max(n.v, n.next))); const good = W + R > N; const say = (t, c) => setLog([line(t, c), ...log]);
  const resize = (n) => { setN(n); setNodes(fresh(n)); setW(Math.min(W, n)); setR(Math.min(R, n)); setLog([]); setA([]); };
  const write = () => { const x = M.quorumWrite(nodes, W); setA([]); if (!x) return say(`Write failed: it needs ${W} confirmations, but only ${nodes.filter((n) => n.up).length} machines are up.`, 'bad'); setNodes(x); return say(`Wrote v${Math.max(...x.map((n) => n.v))}: confirmed by ${W}, the others get it later.`, 'ok'); };
  const read = () => { const x = M.quorumRead(nodes, R); if (!x) { setA([]); return say(`Read failed: it needs ${R} answers.`, 'bad'); } setA(x.asked); setNodes(x.nodes); return say(`Asked ${x.asked.map((i) => i + 1).join(', ')} → v${x.v}${x.v < newest ? `, but v${newest} exists: old data!` : ''}${x.repaired.length ? ` (repaired machine ${x.repaired.map((i) => i + 1).join(', ')})` : ''}`, x.v < newest ? 'bad' : 'ok'); };
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">Click a machine to switch it off or on.</p>
        <div className="pb-cons" style={{ gridTemplateColumns: `repeat(${N}, minmax(0,1fr))` }}>{nodes.map((n, i) => <button key={i} style={btnReset} className={`pb-region ${!n.up ? 'dead' : asked.includes(i) ? 'hit' : ''}`} onClick={() => setNodes(nodes.map((x, k) => (k === i ? { ...x, up: !x.up } : x)))}><b>M{i + 1}</b><span style={{ fontSize: 24, fontWeight: 800 }}>v{n.v}</span><small>{!n.up ? 'off' : n.v < newest ? 'old' : 'newest'}</small></button>)}</div>
        <div className="pb-row"><Btn tone="primary" onClick={write}>Write</Btn><Btn onClick={read}>Read</Btn><Btn small onClick={() => setNodes(nodes.map((n) => (n.up && n.next ? { ...n, v: n.next, next: 0 } : n)))}>Let late copies arrive</Btn></div>
        <Log items={log} />
      </>}
      controls={<><Seg label="Copies (N)" value={N} onChange={resize} options={[3, 5].map((v) => ({ v, l: v }))} /><Slider label="Write confirmations (W)" value={W} min={1} max={N} onChange={setW} /><Slider label="Read answers (R)" value={R} min={1} max={N} onChange={setR} /></>}
      stats={<><Stat label="W + R > N ?" value={`${W} + ${R} ${good ? '>' : '≤'} ${N}`} tone={good ? 'ok' : 'bad'} sub={good ? 'always meets the newest write' : 'may read old data'} /><Stat label="Writes survive" value={`${N - W} broken`} /><Stat label="Reads survive" value={`${N - R} broken`} /></>}
      note="Try to find old data with W + R > N. You will not: the group that wrote and the group you ask always share a machine."
    />
  );
}

/* 59 */
export function ClocksDemo() {
  const [evs, setE] = useState([]); const [sel, setS] = useState([]); const names = ['A', 'B', 'C']; const col = ['#4cc9f0', '#ff7a59', '#3ddc84'];
  const X = (id) => 50 + id * 52; const Y = (p) => 30 + p * 55;
  const send = (a, b) => { const src = [...evs].reverse().find((e) => e.p === a); const list = src ? evs : M.clockEvent(evs, a); const from = src ? src.id : list.length - 1; setE(M.clockEvent(list, b, from)); };
  const pick = (id) => setS(sel.includes(id) ? sel.filter((x) => x !== id) : [...sel, id].slice(-2)); const [a, b] = [...sel].sort((x, y) => x - y).map((i) => evs[i]); const cmp = a && b ? M.clockCompare(a, b) : null; const full = evs.length >= 10;
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">Create events, then <b>click two of them</b> to compare.</p>
        <svg className="pb-svg" viewBox="0 0 580 175" role="img" aria-label="Events on three machines">
          {names.map((n, p) => <g key={n}><line x1="34" x2="570" y1={Y(p)} y2={Y(p)} stroke="rgba(255,255,255,.2)" /><text x="10" y={Y(p) + 5} className="cdn-t">{n}</text></g>)}
          {evs.filter((e) => e.from !== null).map((e) => <line key={e.id} x1={X(e.from)} y1={Y(evs[e.from].p)} x2={X(e.id)} y2={Y(e.p)} stroke="#f5c542" strokeDasharray="4 3" />)}
          {evs.map((e) => <g key={e.id} onClick={() => pick(e.id)} style={{ cursor: 'pointer' }}><circle cx={X(e.id)} cy={Y(e.p)} r="12" fill={col[e.p]} stroke={sel.includes(e.id) ? '#fff' : 'none'} strokeWidth="3" /><text x={X(e.id)} y={Y(e.p) + 4} textAnchor="middle" fontSize="11" fontWeight="800" fill="#0a0c16">{e.lam}</text><text x={X(e.id)} y={Y(e.p) + 25} textAnchor="middle" className="cdn-s">[{e.vec.join(',')}]</text></g>)}
        </svg>
        {cmp ? <p className={`pb-verdict ${cmp === 'concurrent' ? 'warn' : 'ok'}`}>[{a.vec.join(',')}] and [{b.vec.join(',')}]: {cmp === 'before' ? 'the first happened before the second.' : cmp === 'after' ? 'the second happened before the first.' : `concurrent. Neither knew about the other.${a.lam !== b.lam ? ` The Lamport numbers ${a.lam} and ${b.lam} suggest an order that does not exist.` : ''}`}</p> : <p className="pb-dim small">Number in the circle: Lamport clock. Below: vector clock [A,B,C].</p>}
      </>}
      controls={<>
        <div className="pb-ctl"><div className="pb-ctl-head"><span>Something happens on</span></div><div className="pb-row">{names.map((n, p) => <Btn small key={n} disabled={full} onClick={() => setE(M.clockEvent(evs, p))}>{n}</Btn>)}</div></div>
        <div className="pb-ctl"><div className="pb-ctl-head"><span>Send a message</span></div><div className="pb-row">{[[0, 1], [1, 2], [2, 0], [1, 0]].map(([x, y]) => <Btn small key={`${x}${y}`} disabled={evs.length > 8} onClick={() => send(x, y)}>{names[x]} → {names[y]}</Btn>)}</div></div>
        <Btn small onClick={() => { setE([]); setS([]); }}>Clear</Btn>
      </>}
      stats={<><Stat label="Events" value={`${evs.length} / 10`} /><Stat label="Verdict" value={cmp || '—'} tone={cmp === 'concurrent' ? 'warn' : cmp ? 'ok' : ''} /></>}
      note="The position on the screen is only the order in which you clicked. The machines themselves cannot know it, and that is the whole point."
    />
  );
}

/* 60 */
const start60 = () => Array.from({ length: 100 }, (_, i) => i === 44);
export function GossipDemo() {
  const [k, setK] = useState(start60); const [fan, setF] = useState(1); const [loss, setL] = useState(0); const [r, setR] = useState(0); const [msgs, setMs] = useState(0); const [auto, setAuto] = useState(false);
  const n = k.filter(Boolean).length; const step = () => { const g = M.gossipRound(k, fan, loss / 100); setK(g.known); setR(r + 1); setMs(msgs + g.msgs); if (g.known.every(Boolean)) setAuto(false); }; useTick(step, 450, auto);
  const reset = () => { setK(start60()); setR(0); setMs(0); setAuto(false); };
  return (
    <Demo
      stage={<><p className="pb-hintline">100 machines. One of them has news. <b>Orange</b> machines have heard it.</p>
        <div className="pb-dots" style={{ gridTemplateColumns: 'repeat(20, 1fr)' }}>{k.map((x, i) => <i key={i} style={{ background: x ? '#ff9f43' : 'rgba(255,255,255,.12)' }} />)}</div>
        <div className="pb-row"><Btn tone="primary" onClick={step} disabled={n === 100}>One round</Btn><Btn onClick={() => setAuto(!auto)} disabled={n === 100}>{auto ? 'Pause' : 'Run'}</Btn><Btn small onClick={reset}>New rumour</Btn></div>
        <Meter label="Informed" right={`${n}%`} value={n} max={100} tone="ok" /></>}
      controls={<><Slider label="Partners per round" value={fan} min={1} max={4} onChange={setF} /><Slider label="Messages lost" value={loss} min={0} max={60} step={10} onChange={setL} fmt={(v) => `${v}%`} /></>}
      stats={<><Stat label="Rounds" value={r} tone={n === 100 ? 'ok' : ''} sub={n === 100 ? 'everybody knows' : ''} /><Stat label="Messages each machine sends" value={`${fan} per round`} sub="the same for 100 or 10,000 machines" /><Stat label="Everybody tells everybody" value="9,900 per round" tone="bad" sub={`gossip so far: ${msgs} in total`} /></>}
      note="The last few machines take the longest, because random partners often know already. Real systems add an occasional full comparison to reach them."
    />
  );
}

/* 61 */
export function RaftDemo() {
  const [s, setS] = useState(M.raftNew); const [old, setOld] = useState(null); const L = s.leader; const Lcut = L !== null && s.nodes[L].cut; const upN = s.nodes.filter((n) => n.up && !n.cut).length;
  const elect = () => { const t = M.raftElect(s); if (Lcut && t.leader !== L) setOld(L); setS(t); };
  const all = Math.max(1, ...s.nodes.map((n) => n.log.length));
  const needElect = L === null || Lcut;
  return (
    <Demo
      stage={<>
        <p className="pb-hintline"><b>Green</b> = committed for ever. <b>Yellow</b> = written, but not yet safe.</p>
        {s.nodes.map((n, i) => (
          <div key={i} className="pb-row" style={{ flexWrap: 'nowrap', opacity: n.up ? 1 : 0.4 }}>
            <span className="pb-pill" style={{ width: 128, flex: 'none', borderStyle: n.cut ? 'dashed' : 'solid' }}>{i === L ? '👑' : i === old && n.cut ? '👻' : '🖥️'} M{i + 1} {n.cut ? 'cut off' : n.up ? '' : 'down'}</span>
            <div style={{ display: 'grid', gridTemplateColumns: `repeat(${Math.max(8, all)}, minmax(0,1fr))`, gap: 4, flex: 1 }}>{n.log.map((e, k) => <span key={k} className="pb-tnode" style={{ background: s.committed[k] === e ? 'rgba(46,204,113,.3)' : 'rgba(245,197,66,.3)' }}>x={e}</span>)}</div>
            <Btn small onClick={() => setS(M.raftSet(s, i, { up: !n.up }))}>{n.up ? 'Crash' : 'Start'}</Btn>
          </div>))}
        <p className={`pb-verdict ${L === null ? 'bad' : Lcut ? 'warn' : upN >= 3 ? 'ok' : 'warn'}`}>{L === null ? 'No leader. Start an election.' : Lcut ? 'The leader is cut off. The others notice the silence and hold an election.' : upN >= 3 ? `Healthy: ${upN} of 5 machines can talk to each other, so writes commit.` : `Only ${upN} of 5 machines are reachable. Writes stay yellow until a majority is back.`}</p>
      </>}
      controls={<>
        <Btn tone="primary" onClick={() => setS(M.raftWrite(s))} disabled={L === null || s.n > 11}>Write to the leader</Btn>
        {old !== null && s.nodes[old].cut && <Btn onClick={() => setS(M.raftWrite(s, old))} disabled={s.n > 11}>Write to the old, cut-off leader</Btn>}
        <Btn onClick={() => setS(M.raftSet(s, L, { cut: true }))} disabled={L === null || Lcut}>✂️ Cut the leader off</Btn>
        <Btn onClick={elect} disabled={!needElect}>🗳️ Hold an election</Btn>
        <Btn onClick={() => { let t = s; s.nodes.forEach((n, i) => { if (n.cut) t = M.raftSet(t, i, { cut: false }); }); setS(t); setOld(null); }} disabled={!s.nodes.some((n) => n.cut)}>🔌 Reconnect</Btn>
        <Btn small onClick={() => { setS(M.raftNew()); setOld(null); }}>Reset</Btn>
      </>}
      stats={<><Stat label="Term" value={s.term} /><Stat label="Committed entries" value={s.committed.length} tone="ok" /><Stat label="Reachable" value={`${upN} / 5`} tone={upN >= 3 ? 'ok' : 'bad'} sub="3 needed for a majority" /></>}
      note="Simplified: messages arrive instantly and elections happen when you press the button. The safety rule is the real one."
    />
  );
}

/* 62 */
export function LockDemo() {
  const [mode, setM] = useState('lease'); const [lease, setL] = useState(10); const [pause, setP] = useState(15); const [fencing, setF] = useState(false); const [ver, setVer] = useState({ v: 7, log: [] });
  const s = M.lockStory({ lease, pause, fencing }); const max = Math.max(s.w1, s.w2, lease) + 2; const bar = (a, b, c, t) => <div style={{ position: 'absolute', left: `${(a / max) * 100}%`, width: `${((b - a) / max) * 100}%`, height: 22, borderRadius: 6, background: c, fontSize: 11, padding: '3px 6px', overflow: 'hidden', whiteSpace: 'nowrap', color: '#0a0c16', fontWeight: 700 }}>{t}</div>;
  const row = (l, ch) => <div><small className="pb-dim">{l}</small><div style={{ position: 'relative', height: 24, background: 'rgba(255,255,255,.05)', borderRadius: 6 }}>{ch}</div></div>;
  if (mode === 'opt') {
    const save = (who, seen) => setVer((x) => (seen === x.v ? { v: x.v + 1, log: [line(`${who} saved: version ${x.v} → ${x.v + 1}`, 'ok'), ...x.log] } : { ...x, log: [line(`${who} had read version ${seen}, but it is now ${x.v}. Rejected: “please reload”.`, 'warn'), ...x.log] }));
    return <Demo stage={<><p className="pb-hintline">Asha and Ben both opened version <b>7</b> of a document. Now both press Save.</p><div className="pb-row"><Btn onClick={() => save('Asha', 7)}>Asha saves</Btn><Btn onClick={() => save('Ben', 7)}>Ben saves</Btn><Btn small onClick={() => setVer({ v: 7, log: [] })}>Again</Btn></div><Log items={ver.log} /></>} controls={<Seg label="Method" value={mode} onChange={setM} options={[{ v: 'lease', l: 'Lock with a lease' }, { v: 'opt', l: 'Optimistic' }]} />} stats={<><Stat label="Version now" value={ver.v} /><Stat label="Waiting time" value="none" tone="ok" /></>} note="Nobody ever waits. The price is that the slower person must redo the work, so use it where conflicts are rare." />;
  }
  return (
    <Demo
      stage={<>
        {row('Lock belongs to', <>{bar(0, s.t2, '#4cc9f0', 'worker 1 · token 33')}{bar(s.t2, s.w2, '#b57bff', 'worker 2 · token 34')}</>)}
        {row('Worker 1', <>{bar(0, 2, '#2ecc71', 'work')}{pause > 0 && bar(1, 1 + pause, '#8c95aa', '😴 frozen')}{bar(s.w1 - 0.6, s.w1, s.expired ? '#ff3b4e' : '#2ecc71', '✍')}</>)}
        {row('Worker 2', <>{bar(s.t2, s.w2, '#b57bff', 'work')}{bar(s.w2 - 0.6, s.w2, '#2ecc71', '✍')}</>)}
        <p className={`pb-verdict ${s.damaged ? 'bad' : 'ok'}`}>{s.damaged ? `💥 The lease ended after ${lease} s, but worker 1 still wrote at ${s.w1} s. Two owners wrote to the same file.` : s.rejected ? '🛡️ Worker 1 wrote late with token 33. The storage had already seen 34 and rejected it.' : s.early ? '🛡️ Worker 1 wrote with token 33 before token 34 was seen. Worker 2 then wrote with 34, so the newest owner wins and the order stays correct.' : 'Worker 1 finished in time. Worker 2 started afterwards.'}</p>
      </>}
      controls={<>
        <Seg label="Method" value={mode} onChange={setM} options={[{ v: 'lease', l: 'Lock with a lease' }, { v: 'opt', l: 'Optimistic' }]} />
        <Slider label="Lease time" value={lease} min={3} max={30} onChange={setL} fmt={(v) => `${v} s`} />
        <Slider label="Worker 1 freezes for" value={pause} min={0} max={30} onChange={setP} fmt={(v) => `${v} s`} />
        <Check label="Fencing tokens" checked={fencing} onChange={setF} hint="The storage refuses a lower number than it has already seen." />
      </>}
      stats={<><Stat label="Lock expired while in use" value={s.expired ? 'yes' : 'no'} tone={s.expired ? 'warn' : 'ok'} /><Stat label="File" value={s.damaged ? 'damaged' : 'safe'} tone={s.damaged ? 'bad' : 'ok'} /></>}
      note="A longer lease makes the problem rarer, not impossible, and it makes everybody wait longer after a real crash."
    />
  );
}

/* 63 */
export function TwoPcDemo() {
  const [bVote, setB] = useState(true); const [st, setS] = useState({ ph: 0, coord: true, crashed: false }); const names = ['Idle', 'Prepared, votes are in', st.ph === 2 && !bVote ? 'Rolled back' : 'Committed']; const stuck = st.ph === 1 && !st.coord;
  const bank = (n, vote, delta) => <div className={`pb-card slim ${stuck && vote ? 'danger' : ''}`}><b>🏦 Bank {n}</b><small>{st.ph === 0 ? 'balance 500' : st.ph === 1 ? (vote ? `voted YES · row locked 🔒 (${delta} pending)` : 'voted NO') : bVote ? `balance ${500 + Number(delta)} ✓` : 'balance 500, unchanged'}</small></div>;
  return (
    <Demo
      stage={<>
        <div className="pb-lb"><div className="pb-lbnode" style={st.coord ? {} : { opacity: 0.4, borderStyle: 'dashed' }}>🧑‍⚖️ Coordinator<small>{st.coord ? names[st.ph] : '💥 crashed'}</small></div></div>
        <div className="pb-two">{bank('A', true, '-100')}{bank('B', bVote, '+100')}</div>
        <p className={`pb-verdict ${stuck ? 'bad' : st.ph === 2 ? 'ok' : 'warn'}`}>{stuck ? 'Blocked. Whoever voted yes must wait and keeps the row locked, because the decision is unknown.' : st.ph === 0 ? 'Transfer 100 from bank A to bank B.' : st.ph === 1 ? (bVote ? 'Everybody promised. The coordinator can now decide: commit.' : 'One “no” is enough. The coordinator must decide: roll back.') : bVote ? 'Both committed. The money moved exactly once.' : 'Both rolled back. No money was lost.'}{st.ph === 2 && st.crashed ? ' The coordinator read its log after the restart and finished the job.' : ''}</p>
      </>}
      controls={<>
        <Btn tone="primary" disabled={st.ph !== 0} onClick={() => setS({ ...st, ph: 1 })}>1. Prepare: “can you?”</Btn>
        <Btn tone="primary" disabled={st.ph !== 1 || !st.coord} onClick={() => setS({ ...st, ph: 2 })}>2. Decide</Btn>
        <Btn tone="danger" disabled={st.ph !== 1 || !st.coord} onClick={() => setS({ ...st, coord: false, crashed: true })}>💥 Crash the coordinator</Btn>
        <Btn disabled={st.coord} onClick={() => setS({ ...st, coord: true, ph: 2 })}>Bring it back</Btn>
        <Check label="Bank B votes yes" checked={bVote} onChange={(v) => { setB(v); setS({ ph: 0, coord: true, crashed: false }); }} />
        <Btn small onClick={() => setS({ ph: 0, coord: true, crashed: false })}>Start again</Btn>
      </>}
      stats={<><Stat label="Rows locked" value={st.ph === 1 ? (bVote ? 2 : 1) : 0} tone={stuck ? 'bad' : st.ph === 1 ? 'warn' : 'ok'} /><Stat label="All or nothing?" value="always" tone="ok" /><Stat label="Survives a coordinator crash" value="only by waiting" tone="warn" /></>}
      note="Two-phase commit never gives a wrong result. It simply may give no result for a long time."
    />
  );
}

/* 64 */
export function IdDemo() {
  const [clock, setC] = useState(1000); const [st, setSt] = useState({ last: 0, seq: 0 }); const [ids, setIds] = useState([]); const [guard, setG] = useState(false); const [msg, setMsg] = useState(''); const [kind, setK] = useState('v7'); const machine = 5;
  const gen = (n) => { let s = st; let c = clock; const out = []; let w = 0; for (let i = 0; i < n; i += 1) { let r = M.snowNext(s, c, machine, guard); if (r.wait) { w += r.wait; c += r.wait; r = M.snowNext({ ...s, last: c - 1 }, c, machine, guard); r.seq = s.seq + 1; r.id = M.snow.bits(c, machine, r.seq).toString(); r.st = { last: c, seq: r.seq }; } s = r.st; out.push(r); } setSt(s); setC(c + 1); setIds([...out.reverse(), ...ids].slice(0, 60)); setMsg(w ? `The clock was behind, so the generator waited ${w} ms.` : ''); };
  const dup = ids.filter((x, i) => ids.findIndex((y) => y.id === x.id) !== i).map((x) => x.id); const pages = Array.from({ length: 40 }, (_, i) => (kind === 'v7' ? (i > 37 ? 20 : 0) : M.hash32(`p${i}`) % 3));
  return (
    <Demo
      stage={<>
        <div className="pb-split">{[['time · 41 bits', 41, '#4cc9f0'], ['machine · 10', 14, '#ff7a59'], ['counter · 12', 14, '#3ddc84']].map(([l, w, c]) => <i key={l} style={{ flex: w, background: c, color: '#0a0c16' }}>{l}</i>)}</div>
        <ul className="pb-log">{ids.slice(0, 6).map((x, i) => <li key={i} className={dup.includes(x.id) ? 'bad' : 'ok'}><code>{x.id}</code> = <span style={{ color: '#4cc9f0' }}>{x.t} ms</span> · <span style={{ color: '#ff7a59' }}>machine {machine}</span> · <span style={{ color: '#3ddc84' }}>#{x.seq}</span>{dup.includes(x.id) ? ' ← DUPLICATE' : ''}</li>)}{!ids.length && <li className="dim">Generate some IDs.</li>}</ul>
        {msg && <p className="pb-flag">{msg}</p>}
        <h4 className="pb-h4">Where do 40 new rows land in a sorted index?</h4>
        <div className="pb-strip">{pages.map((p, i) => <i key={i} style={{ height: 26, background: p ? '#ff9f43' : 'rgba(255,255,255,.1)' }} />)}</div>
        <p className="pb-dim small">{kind === 'v7' ? 'Time-ordered: always the last pages, which are already in memory.' : 'Random: pages everywhere must be loaded from disk and changed.'}</p>
      </>}
      controls={<>
        <Btn tone="primary" onClick={() => gen(3)}>Generate 3 IDs</Btn>
        <Btn tone="danger" onClick={() => setC(clock - 5)}>⏪ Clock jumps back 5 ms</Btn>
        <Check label="Refuse to go back in time" checked={guard} onChange={setG} />
        <Seg label="Kind of ID for the index picture" value={kind} onChange={setK} options={[{ v: 'v4', l: 'UUIDv4' }, { v: 'v7', l: 'UUIDv7 / Snowflake' }]} />
        <Btn small onClick={() => { setIds([]); setC(1000); setSt({ last: 0, seq: 0 }); setMsg(''); }}>Reset</Btn>
      </>}
      stats={<><Stat label="Clock" value={`${clock} ms`} /><Stat label="Duplicates" value={dup.length} tone={dup.length ? 'bad' : 'ok'} /><Stat label="Limit per machine" value="4,096 / ms" sub="then it waits for the next ms" /></>}
      note="Each press uses one millisecond, so the three IDs share the time and differ only in the counter."
    />
  );
}

/* 65 */
const WA = ['big', 'blue', 'round']; const WB = ['Dear', 'kind', 'old'];
export function CrdtDemo() {
  const [mode, setM] = useState('lww'); const [a, setA] = useState([]); const [b, setB] = useState([]); const [synced, setSy] = useState(0);
  const local = (ops) => M.crdtText(ops); const ta = !synced ? local(a) : mode === 'lww' ? local(b.length ? b : a) : mode === 'pos' ? M.positionText(a, b) : local([...a, ...b, ...(synced > 1 ? [...a, ...b] : [])]); const tb = !synced ? local(b) : mode === 'lww' ? local(b.length ? b : a) : mode === 'pos' ? M.positionText(b, a) : local([...b, ...a, ...(synced > 1 ? [...b, ...a] : [])]);
  const addA = () => setA([...a, { id: `x${a.length}A`, after: a.length ? a[a.length - 1].id : 'b1', pos: 1 + a.length, w: WA[a.length] }]); const addB = () => setB([...b, { id: `x${b.length}B`, after: b.length ? b[b.length - 1].id : null, pos: b.length, w: WB[b.length] }]);
  const words = [...a, ...b].map((o) => o.w); const lost = synced ? words.filter((w) => !ta.split(' ').includes(w)).length : 0; const same = ta === tb; const reset = () => { setA([]); setB([]); setSy(0); };
  return (
    <Demo
      stage={<>
        <div className="pb-two">{[['🙂 Asha', ta, addA, a, WA], ['🚆 Ben (offline)', tb, addB, b, WB]].map(([n, t, add, l, W]) => <div key={n} className="pb-card slim"><b>{n}</b><p style={{ fontSize: 18, minHeight: 56 }}>{t}</p><Btn small onClick={add} disabled={!!synced || l.length > 2}>Insert “{W[Math.min(2, l.length)]}”</Btn></div>)}</div>
        <div className="pb-row"><Btn tone="primary" onClick={() => setSy(synced + 1)} disabled={!a.length || !b.length}>🔄 Sync{synced ? ' again' : ''}</Btn><Btn small onClick={reset}>Start again</Btn></div>
        {synced > 0 && <p className={`pb-verdict ${!same || lost ? 'bad' : 'ok'}`}>{!same ? 'The copies are different now, and nobody will notice for a while.' : lost ? `Same text, but ${lost} word${lost > 1 ? 's' : ''} from Asha vanished.` : `Identical, and nothing was lost.${synced > 1 ? ' Syncing again changed nothing.' : ''}`}</p>}
      </>}
      controls={<Seg label="How to merge" value={mode} onChange={(v) => { setM(v); setSy(0); }} options={[{ v: 'lww', l: 'Last save wins' }, { v: 'pos', l: 'Positions only' }, { v: 'crdt', l: 'CRDT' }]} />}
      stats={<><Stat label="Copies identical" value={!synced ? '—' : same ? 'yes' : 'no'} tone={!synced ? '' : same ? 'ok' : 'bad'} /><Stat label="Words lost" value={synced ? lost : '—'} tone={lost ? 'bad' : 'ok'} /></>}
      note="The CRDT says “insert after the word with this ID”, so it does not matter what else was inserted in the meantime."
    />
  );
}

/* 66 */
export function MerkleDemo() {
  const [bad, setBad] = useState([5]); const [cmp, setCmp] = useState(null); const r = M.merkleCompare(bad); const levels = [1, 2, 4, 8, 16];
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">Replica B’s tree. Click a block at the bottom to damage or fix it. <b>Red</b> hashes differ from replica A.</p>
        {levels.map((n) => { const size = 16 / n; return <div key={n} style={{ display: 'grid', gridTemplateColumns: `repeat(${n}, minmax(0,1fr))`, gap: 4 }}>{Array.from({ length: n }, (_, i) => { const diff = bad.some((b) => b >= i * size && b < (i + 1) * size); const seen = cmp && cmp.visited.some(([lo, sz]) => lo === i * size && sz === size); const h = M.hash32(`${n}-${i}-${bad.filter((b) => b >= i * size && b < (i + 1) * size)}`).toString(16).slice(0, n > 8 ? 2 : 4); return n === 16 ? <button key={i} style={{ ...btnReset, padding: '8px 0' }} className="pb-tnode" onClick={() => { setBad(diff ? bad.filter((b) => b !== i) : [...bad, i]); setCmp(null); }} aria-label={`Block ${i + 1}`}><span style={{ color: diff ? '#ff7d89' : '#5fe39a', outline: seen ? '2px solid #f5c542' : 'none', borderRadius: 4 }}>{diff ? '✗' : '✓'}</span></button> : <span key={i} className="pb-tnode" style={{ borderColor: diff ? '#ff3b4e' : 'rgba(46,204,113,.5)', color: diff ? '#ff9aa2' : '#9be7bb', outline: seen ? '2px solid #f5c542' : 'none' }}>{n === 1 ? `root ${h}` : h}</span>; })}</div>; })}
        <div className="pb-row"><Btn tone="primary" onClick={() => setCmp(r)}>Compare with replica A</Btn><Btn onClick={() => { setBad([]); setCmp(null); }} disabled={!bad.length}>Repair: copy {bad.length} block{bad.length === 1 ? '' : 's'}</Btn></div>
      </>}
      controls={<><Btn small onClick={() => { setBad([4, 5, 6]); setCmp(null); }}>Damage 3 neighbours</Btn><Btn small onClick={() => { setBad([1, 6, 12]); setCmp(null); }}>Damage 3 far apart</Btn><Btn small onClick={() => { setBad([]); setCmp(null); }}>No damage</Btn></>}
      stats={<><Stat label="Hashes compared" value={cmp ? cmp.count : '—'} tone="ok" sub="outlined in yellow" /><Stat label="Blocks to copy" value={cmp ? bad.length : '—'} /><Stat label="With a million blocks, 1 bad" value="~41 hashes" sub="instead of 1,000,000" /></>}
      note="With only 16 blocks the saving is small. It grows with size: twice the data means only one more level."
    />
  );
}
