import { useRef, useState } from 'react';
import { Demo, Slider, Seg, Check, Btn, Stat, Meter, Log, useTick, fmtN, money } from '../ui.jsx';
import * as M from './models.js';

let uid = 0; const line = (text, tone = '') => ({ id: (uid += 1), text, tone });

/* 76 */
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

/* 77 */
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

/* 78 */
export function ContainersDemo() {
  const [n, setN] = useState(6); const [cpu, setC] = useState(0.5); const [alive, setA] = useState([true, true, true]); const [vm, setV] = useState('ct'); const per = cpu + (vm === 'vm' ? 0.5 : 0); const r = M.placePods(n, per, alive); const max = Math.floor(4 / per + 1e-9) * alive.filter(Boolean).length; const used = r.nodes.reduce((a, x) => a + x.pods.length * cpu, 0); const total = alive.filter(Boolean).length * 4;
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">You asked for <b>{n} copies</b>. Click a machine’s button to break or repair it.</p>
        <div className="pb-cons" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', alignItems: 'start' }}>{r.nodes.map((x, i) => <div key={i} className={`pb-card slim ${x.up ? '' : 'danger'}`}><b>{x.up ? '🖥️' : '💥'} Machine {i + 1}</b><Meter label="CPU reserved" right={`${x.used.toFixed(1)} of 4`} value={x.used} max={4} tone={x.used > 3.6 ? 'warn' : 'ok'} /><div className="pb-row tight" style={{ minHeight: 60, alignContent: 'flex-start' }}>{x.pods.map((p) => <span key={p} style={{ padding: '3px 8px', borderRadius: 6, fontSize: 12, fontWeight: 700, background: vm === 'vm' ? '#b57bff' : '#4cc9f0', color: '#0a0c16' }}>{vm === 'vm' ? `OS+${p}` : p}</span>)}</div><Btn small tone={x.up ? 'danger' : ''} onClick={() => setA(alive.map((v, k) => (k === i ? !v : v)))}>{x.up ? 'Kill' : 'Repair'}</Btn></div>)}</div>
        <p className={`pb-verdict ${r.pending ? 'bad' : 'ok'}`}>{r.pending ? `${r.pending} pending: no machine has ${per.toFixed(1)} CPU free. Add a machine or ask for less.` : 'Wanted = running. The controller has nothing to do.'}</p>
      </>}
      controls={<>
        <Slider label="Copies wanted" value={n} min={1} max={30} onChange={setN} />
        <Slider label="CPU request per copy" value={cpu} min={0.2} max={2} step={0.1} onChange={setC} fmt={(v) => v.toFixed(1)} />
        <Seg label="Packed as" value={vm} onChange={setV} options={[{ v: 'ct', l: 'Containers' }, { v: 'vm', l: 'One VM each' }]} />
      </>}
      stats={<><Stat label="Running" value={`${n - r.pending} of ${n}`} tone={r.pending ? 'bad' : 'ok'} /><Stat label="Room for at most" value={`${max} copies`} /><Stat label="CPU doing your work" value={total ? `${Math.round((used / total) * 100)}%` : '0%'} sub={vm === 'vm' ? 'each VM spends 0.5 CPU on its own system' : 'nearly no overhead'} /></>}
      note="In a real cluster the replacement takes a moment: noticing a dead machine (often about 40 seconds, then a waiting period before its pods are replaced), then starting the pod. The VM overhead here is a round example."
    />
  );
}

/* 79 */
const ROWS = [['A', 'Alpine Ltd', 120], ['B', 'Bakery Bros', 80], ['A', 'Alpine Ltd', 340], ['C', 'Colossus Inc', 99000], ['B', 'Bakery Bros', 45], ['C', 'Colossus Inc', 52000]];
export function TenancyDemo() {
  const [rls, setR] = useState(false); const [q, setQ] = useState(null); const [imp, setI] = useState(false); const [lim, setL] = useState(false); const [n, setN] = useState(500); const see = q === null ? [] : ROWS.filter(([t]) => (q === 'ok' || rls ? t === 'A' : true)); const leak = see.some(([t]) => t !== 'A');
  const load = 0.35 + (imp ? (lim ? 0.15 : 0.62) : 0); const wait = Math.round(40 / (1 - load)); const cost = [['Pool (shared tables)', 400 + n * 0.5], ['Bridge (a database each)', 400 + n * 8], ['Silo (own servers each)', n * 90]];
  return (
    <Demo
      stage={<>
        <h4 className="pb-h4">Signed in as customer A: “show my invoices”</h4>
        <div className="pb-row"><Btn onClick={() => setQ('ok')}>Correct query</Btn><Btn tone="danger" onClick={() => setQ('bug')}>Developer forgets the filter</Btn></div>
        {q !== null && <><div className="pb-cons" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))' }}>{see.map(([t, name, v], i) => <div key={i} className="pb-region" style={{ borderColor: t === 'A' ? '#2ecc71' : '#ff3b4e' }}><small>{name}</small><b>{money(v)}</b></div>)}</div><p className={`pb-verdict ${leak ? 'bad' : 'ok'}`}>{leak ? 'Data leak! Customer A sees the invoices of two others.' : q === 'bug' ? 'The filter was forgotten, but the database added it. Nobody noticed anything.' : 'Only their own invoices.'}</p></>}
        <h4 className="pb-h4">How long do customers A and B wait?</h4>
        <Meter label={`Database load ${Math.round(load * 100)}%`} right={`${wait} ms`} value={load} tone={load > 0.9 ? 'bad' : load > 0.6 ? 'warn' : 'ok'} />
        <h4 className="pb-h4">Cost per month for {n} small customers</h4>
        {cost.map(([l, c]) => <Meter key={l} label={l} right={money(c)} value={c} max={cost[2][1]} tone="ok" />)}
      </>}
      controls={<>
        <Check label="Row-level security" checked={rls} onChange={setR} hint="The database adds the filter to every query." />
        <Check label="Customer C starts a giant import" checked={imp} onChange={setI} />
        <Check label="Limits for each customer" checked={lim} onChange={setL} />
        <Slider label="Customers" value={n} min={10} max={2000} step={10} onChange={setN} />
      </>}
      stats={<><Stat label="Separation" value={leak ? 'broken' : rls ? 'enforced' : 'by discipline'} tone={leak ? 'bad' : rls ? 'ok' : 'warn'} /><Stat label="Waiting time A and B" value={`${wait} ms`} tone={wait > 300 ? 'bad' : wait > 100 ? 'warn' : 'ok'} /><Stat label="Import of C" value={imp ? (lim ? 'slower, but runs' : 'full speed') : '—'} /></>}
      note="Prices are examples. Pool becomes cheaper per customer as you grow; silo never does."
    />
  );
}

/* 80 */
export function FeedDemo() {
  const [mode, setM] = useState('pull'); const [e, setE] = useState(5); const [evt, setV] = useState(null); const limit = 10 ** e; const c = M.feedCost({ mode, limit }); const all = [['pull', 'Pull'], ['push', 'Push'], ['hybrid', 'Hybrid']].map(([m, l]) => [m, l, M.feedCost({ mode: m, limit })]); const max = Math.max(...all.map((x) => x[2].total));
  const post = (f, who) => { const push = mode === 'push' || (mode === 'hybrid' && f < limit); setV(`${who} with ${fmtN(f)} followers posts: ${push ? `${fmtN(f)} writes, one for every follower.` : '1 write. Followers fetch it when they look.'}`); };
  return (
    <Demo
      stage={<>
        <div className="pb-row"><Btn onClick={() => post(100, 'A friend')}>A friend posts (100)</Btn><Btn tone="danger" onClick={() => post(10000000, 'A star')}>⭐ A star posts (10M)</Btn></div>
        {evt && <p className={`pb-verdict ${evt.includes('10M writes') ? 'bad' : 'ok'}`}>{evt}</p>}
        <h4 className="pb-h4">Work for the whole network per day</h4>
        {all.map(([m, l, x]) => <div key={m} className="pb-card slim" style={{ borderColor: m === mode ? '#4cc9f0' : undefined }}><div className="pb-meter-head"><span>{l}{m === mode ? ' ← selected' : ''}</span><span>{fmtN(x.total)} operations</span></div><div style={{ display: 'flex', height: 14, borderRadius: 7, overflow: 'hidden', background: 'rgba(255,255,255,.06)' }}><i style={{ width: `${(x.writes / max) * 100}%`, background: '#ff7a59' }} /><i style={{ width: `${(x.reads / max) * 100}%`, background: '#4cc9f0' }} /></div></div>)}
        <p className="pb-dim small">Orange = writes when posting. Blue = lookups when opening the feed.</p>
      </>}
      controls={<>
        <Seg label="Method" value={mode} onChange={(v) => { setM(v); setV(null); }} options={[{ v: 'pull', l: 'Pull' }, { v: 'push', l: 'Push' }, { v: 'hybrid', l: 'Hybrid' }]} />
        <Slider label="A star has at least" value={e} min={2} max={8} onChange={(v) => { setE(v); setV(null); }} fmt={(v) => `${fmtN(10 ** v)} followers`} disabled={mode !== 'hybrid'} />
      </>}
      stats={<><Stat label="Lookups to open a feed" value={mode === 'push' ? 1 : mode === 'pull' ? 300 : limit <= 100 ? 300 : 'about 1 + a few'} sub="someone following 300 people" tone={mode === 'pull' || (mode === 'hybrid' && limit <= 1000) ? 'warn' : 'ok'} /><Stat label="Biggest wave of writes" value={fmtN(c.burst)} sub="for one post" tone={c.burst > 100000 ? 'bad' : 'ok'} /><Stat label="Operations per day" value={fmtN(c.total)} /></>}
      note="Assumptions: a million people post, the famous ones more often, 20% of all followers open their feed five times a day. Change these and the best limit moves, so measure your own."
    />
  );
}

/* 81 */
export function SchedulerDemo() {
  const [two, setTwo] = useState(false); const [claim, setC] = useState(false); const [up, setUp] = useState([true, true]); const [jobs, setJ] = useState([]); const [on, setOn] = useState(false); const [log, setL] = useState([]); const [boom, setB] = useState(false); const t = useRef(0);
  const say = (x, c) => setL((l) => [line(x, c), ...l]); const reset = () => { setJ([]); t.current = 0; setL([]); setUp([true, true]); setOn(false); setB(false); };
  useTick(() => {
    t.current += 1; const now = t.current; const live = [0, 1].filter((i) => up[i] && (i === 0 || two)); let crashed = false;
    const next = jobs.map((j) => (j.lease && now >= j.lease && live.length ? { ...j, lease: null, runs: j.runs + 1, by: `${j.by}→${'AB'[live[0]]}` } : j));
    next.filter((j, i) => jobs[i].lease && !j.lease).forEach((j) => say(`Job ${j.n}: the lease ended. It runs again and finishes.`, 'ok'));
    if (now % 2 === 0 && next.length < 24) { const n = next.length + 1; if (!live.length) next.push({ n, runs: 0, by: '—' }); else if (boom) { crashed = true; next.push({ n, runs: 1, lease: claim ? now + 6 : null, half: !claim, by: 'AB'[live[0]] }); say(`Job ${n}: the worker died in the middle.${claim ? ' Its lease ends in 3 s.' : ' Without a lease nobody notices.'}`, 'bad'); } else next.push({ n, runs: claim ? 1 : live.length, by: claim ? 'AB'[live[n % live.length]] : live.map((i) => 'AB'[i]).join('+') }); }
    if (crashed) setB(false); setJ(next); if (next.length >= 24 && !next.some((j) => j.lease)) setOn(false);
  }, 500, on);
  const miss = jobs.filter((j) => !j.runs || j.half).length; const dup = jobs.filter((j) => j.runs > 1 && !j.by.includes('→')).length; const re = jobs.filter((j) => j.by.includes('→')).length;
  return (
    <Demo
      stage={<>
        <div className="pb-row">{(two ? [0, 1] : [0]).map((i) => <Btn key={i} tone={up[i] ? 'danger' : ''} onClick={() => { setUp(up.map((v, k) => (k === i ? !v : v))); say(`Scheduler ${'AB'[i]} ${up[i] ? 'died' : 'is back'}.`, up[i] ? 'bad' : 'ok'); }}>{up[i] ? `Kill scheduler ${'AB'[i]}` : `Repair ${'AB'[i]}`}</Btn>)}<Btn disabled={!on || boom} onClick={() => setB(true)}>Kill a worker mid-job</Btn></div>
        <div className="pb-cons" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(62px, 1fr))', gap: 6 }}>{Array.from({ length: 24 }, (_, i) => { const j = jobs[i]; return <div key={i} className="pb-region" style={{ padding: 6, borderColor: !j ? undefined : j.lease ? '#f5c542' : !j.runs || j.half || (j.runs > 1 && !j.by.includes('→')) ? '#ff3b4e' : '#2ecc71' }}><small>#{i + 1} {j ? j.by : ''}</small><b>{!j ? '·' : j.lease ? '⏳' : j.half ? 'half' : !j.runs ? 'missed' : `${j.runs}×`}</b></div>; })}</div>
        <div className="pb-row"><Btn tone="primary" disabled={jobs.length >= 24} onClick={() => setOn(!on)}>{on ? 'Pause' : jobs.length ? 'Continue' : 'Start the clock'}</Btn><Btn onClick={reset}>Reset</Btn></div>
        <Log items={log} max={4} />
      </>}
      controls={<>
        <Check label="Second scheduler" checked={two} onChange={(v) => { setTwo(v); reset(); }} />
        <Check label="Claim jobs in the database" checked={claim} onChange={(v) => { setC(v); reset(); }} hint="FOR UPDATE SKIP LOCKED, with a lease." />
      </>}
      stats={<><Stat label="Missed or half done" value={miss} tone={miss ? 'bad' : 'ok'} /><Stat label="Run twice by mistake" value={dup} tone={dup ? 'bad' : 'ok'} /><Stat label="Repeated after a crash" value={re} tone={re ? 'warn' : 'ok'} sub="fine, if the job is idempotent" /></>}
      note="A job is due every second. In this simple version missed jobs stay missed. If jobs live in the database, a repaired scheduler can also catch up on them."
    />
  );
}
