/* Simulators for quorums, Merkle trees, service discovery and the strangler fig. */
import { useRef, useState } from 'react';
import { Demo, Slider, Seg, Check, Btn, Stat, Log, useTick } from '../ui.jsx';
import * as M from './gapModels.js';


let uid = 0; const line = (text, tone = '') => ({ id: (uid += 1), text, tone });
const btnReset = { font: 'inherit', color: 'inherit', cursor: 'pointer' };

const freshCopies = (n) => Array.from({ length: n }, () => ({ v: 1, up: true, next: 0 }));
export function QuorumDemo() {
  const [N, setN] = useState(3); const [W, setW] = useState(2); const [R, setR] = useState(2); const [nodes, setNodes] = useState(() => freshCopies(3)); const [log, setLog] = useState([]); const [asked, setA] = useState([]);
  const newest = Math.max(...nodes.map((n) => Math.max(n.v, n.next))); const good = W + R > N; const say = (t, c) => setLog([line(t, c), ...log]);
  const resize = (n) => { setN(n); setNodes(freshCopies(n)); setW(Math.min(W, n)); setR(Math.min(R, n)); setLog([]); setA([]); };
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
      note="Try to find old data with W + R > N. For writes made with those settings you will not: the group that wrote and the group you ask always share a machine."
    />
  );
}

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

const fresh = () => [1, 2, 3].map((n) => ({ n, ip: `10.0.${n}.17`, up: true }));
export function DiscoveryDemo() {
  const [mode, setMode] = useState('fixed'); const [ttl, setT] = useState(6); const [inst, setI] = useState(fresh); const [list, setL] = useState(() => fresh().map((x) => ({ ip: x.ip, left: 0 }))); const [calls, setC] = useState([]); const [log, setLog] = useState([]); const n = useRef(0); const ip = useRef(40);
  const say = (t, c) => setLog((l) => [line(t, c), ...l]); const reset = (m) => { setMode(m); const f = fresh(); setI(f); setL(f.map((x) => ({ ip: x.ip, left: 0 }))); setC([]); setLog([]); };
  useTick(() => {
    n.current += 1; if (list.length) { const e = list[n.current % list.length]; const ok = inst.some((x) => x.up && x.ip === e.ip); setC((c) => [...c.slice(-39), ok]); }
    if (mode === 'reg') { const live = new Set(inst.filter((x) => x.up).map((x) => x.ip)); setL((l) => { const kept = l.map((e) => (live.has(e.ip) ? { ...e, left: 0 } : { ...e, left: e.left + 0.5 })).filter((e) => e.left < ttl); live.forEach((a) => { if (!kept.some((e) => e.ip === a)) kept.push({ ip: a, left: 0 }); }); return kept; }); }
  }, 500);
  const move = (i) => { ip.current += 1; const a = `10.0.${i.n}.${ip.current}`; setI(inst.map((x) => (x.n === i.n ? { ...x, ip: a, up: true } : x))); if (mode === 'reg') setL(list.filter((e) => e.ip !== i.ip)); say(`Instance ${i.n} moved cleanly to ${a}.${mode === 'reg' ? ' It signed off first.' : ' The callers do not know.'}`, mode === 'reg' ? 'ok' : 'bad'); };
  const crash = (i) => { setI(inst.map((x) => (x.n === i.n ? { ...x, up: false } : x))); say(`Instance ${i.n} crashed without a word.`, 'bad'); };
  const bad = calls.filter((x) => !x).length;
  return (
    <Demo
      stage={<>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 270px), 1fr))', gap: 12 }}>
          <div className="pb-card slim"><b>📇 {mode === 'reg' ? 'Registry' : 'Configuration file'}</b>{list.map((e) => <small key={e.ip} style={{ display: 'block', color: e.left ? '#f5c542' : undefined }}>payments → {e.ip}{e.left ? ` (silent ${e.left.toFixed(1)} s)` : ''}</small>)}{!list.length && <small>empty</small>}</div>
          <div className="pb-card slim"><b>💳 Real instances</b>{inst.map((i) => <div key={i.n} className="pb-row tight"><small style={{ flex: '1 0 86px', color: i.up ? '#3ddc84' : '#ff3b4e' }}>{i.up ? '●' : '✕'} {i.up ? i.ip : 'down'}</small><Btn small onClick={() => move(i)}>{i.up ? 'Move' : 'Restart'}</Btn><Btn small tone="danger" disabled={!i.up} onClick={() => crash(i)}>Crash</Btn></div>)}</div>
        </div>
        <p className="pb-dim small">The last 40 calls:</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 3, minHeight: 26 }}>{calls.map((ok, i) => <i key={i} title={ok ? 'answered' : 'failed'} style={{ width: 11, height: 11, borderRadius: 3, background: ok ? '#3ddc84' : '#ff3b4e' }} />)}</div>
        <Log items={log} max={4} />
      </>}
      controls={<>
        <Seg label="How callers find payments" value={mode} onChange={reset} options={[{ v: 'fixed', l: 'Fixed addresses' }, { v: 'reg', l: 'Registry' }]} />
        <Slider label="Remove silent entries after" value={ttl} min={1} max={15} onChange={setT} fmt={(v) => `${v} s`} disabled={mode !== 'reg'} />
        <Btn small onClick={() => reset(mode)}>Reset</Btn>
      </>}
      stats={<><Stat label="Failed calls" value={`${bad} of ${calls.length}`} tone={bad ? 'bad' : 'ok'} sub="last 40" /><Stat label="Healthy instances" value={`${inst.filter((x) => x.up).length} of 3`} /><Stat label="Wrong entries" value={list.filter((e) => !inst.some((x) => x.up && x.ip === e.ip)).length} tone={list.some((e) => !inst.some((x) => x.up && x.ip === e.ip)) ? 'warn' : 'ok'} /></>}
      note="A clean shutdown costs nothing. A crash costs you the time limit. Real clients also retry on another instance, which hides most of these failures."
    />
  );
}

const ROUTES = ['/invoices', '/search', '/login', '/orders'];
const STYLES = [['mono', '🧱 Monolith'], ['modular', '🧩 Modular monolith'], ['micro', '🕸️ Microservices']];
export function MonolithDemo() {
  const [teams, setT] = useState(1); const [own, setO] = useState(true); const [moved, setM] = useState(0);
  const rows = STYLES.map(([id, label]) => { const dist = id === 'micro' && !own; return { id, label: dist ? '🕸️ Distributed monolith' : label, ...M.featureDays(dist ? 'distributed' : id, teams) }; }); const best = [...rows].sort((a, b) => a.total - b.total)[0];
  return (
    <Demo
      stage={<>
        <h4 className="pb-h4">Days until one feature is live</h4>
        {rows.map((r) => <div key={r.id} className="pb-card slim"><div className="pb-meter-head"><span>{r.label}{r.id === best.id ? ' ← fastest' : ''}</span><span>{r.total.toFixed(1)} days</span></div><div style={{ display: 'flex', height: 14, borderRadius: 7, overflow: 'hidden', background: 'rgba(255,255,255,.06)' }}><i style={{ width: `${(r.work / 18) * 100}%`, background: '#4cc9f0' }} /><i style={{ width: `${(r.wait / 18) * 100}%`, background: '#ff7a59' }} /></div></div>)}
        <p className="pb-dim small">Blue = building it (network plumbing included). Orange = waiting for other teams.</p>
        <h4 className="pb-h4">Strangler fig: who answers which route?</h4>
        <div className="pb-cons" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))' }}>{ROUTES.map((r, i) => <div key={r} className="pb-region" style={{ borderColor: i < moved ? '#3ddc84' : undefined }}><small>{r}</small><b>{i < moved ? '✨ new service' : '🏛️ old monolith'}</b></div>)}</div>
        <div className="pb-row"><Btn tone="primary" disabled={moved === ROUTES.length} onClick={() => setM(moved + 1)}>Move the next route</Btn><Btn disabled={!moved} onClick={() => setM(moved - 1)}>Roll one back</Btn></div>
        {moved === ROUTES.length && <p className="pb-verdict ok">Nothing uses the monolith any more. Now you can delete it.</p>}
      </>}
      controls={<>
        <Slider label="Teams changing the code" value={teams} min={1} max={14} onChange={setT} />
        <Check label="Each service owns its data" checked={own} onChange={setO} hint="Unticked: all services share one database." />
      </>}
      stats={<><Stat label="Fastest here" value={best.label.replace(/^\S+ /, '')} tone="ok" /><Stat label="One request crosses" value={`${own ? 4 : 5} network calls`} sub="with microservices; 1 with a monolith" /><Stat label="Routes moved" value={`${moved} of 4`} /></>}
      note="The numbers of days are invented; the shape is what matters. Microservices have a high fixed price and almost no price per extra team."
    />
  );
}
