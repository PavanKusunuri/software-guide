import { useRef, useState } from 'react';
import { Demo, Slider, Seg, Btn, Stat, Meter, Check, useTick, LineChart, Legend, fmtN, rng } from '../playbook/ui.jsx';
import { JOBS, schedule, newRace, raceStep, raceMany, newDead, deadStep, isDead, paging, HEAP, ROOTS, collect } from './logic.js';

const COL = { A: '#4cc9f0', B: '#ff7a59', C: '#3ddc84', D: '#b57bff', sw: '#3a4055' };
export const Lines = ({ items, empty = 'Nothing yet. Use the buttons.' }) => <ul className="pb-log" aria-live="polite">{items.map((l) => <li key={l.id} className={l.tone}>{l.text}</li>)}{!items.length && <li className="dim">{empty}</li>}</ul>;
export function useLines(max = 6) { const [l, setL] = useState([]); const id = useRef(0); return [l, (text, tone) => setL((x) => [{ id: id.current++, text, tone }, ...x].slice(0, max)), () => setL([])]; }

/* 1 */
export function SchedulerDemo() {
  const [algo, setAlgo] = useState('fcfs'); const [q, setQ] = useState(3); const [cost, setCost] = useState(0.2);
  const r = schedule(algo, q, cost); const T = Math.max(r.end, 22);
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">Four jobs arrive together and share <b>one core</b>. A needs 10 ms, B 3, C 6 and D 2.</p>
        <svg className="pb-svg" viewBox="0 0 640 200" role="img" aria-label="Gantt chart of the CPU schedule">
          {JOBS.map((j, i) => <g key={j.n}><text x="10" y={36 + i * 38} className="cs-t">{j.n} · {j.len} ms</text><line x1="80" x2="630" y1={32 + i * 38} y2={32 + i * 38} stroke="rgba(255,255,255,.07)" /></g>)}
          {r.slices.map((s, i) => { const x = 80 + (s.a / T) * 550; const w = ((s.b - s.a) / T) * 550; return s.n === 'sw' ? <rect key={i} x={x} y="14" width={Math.max(1, w)} height="150" fill="#ff3b4e" opacity=".5" /> : <rect key={i} x={x} y={20 + JOBS.findIndex((j) => j.n === s.n) * 38} width={Math.max(1, w - 0.5)} height="24" rx="4" fill={COL[s.n]} />; })}
          {[0, 5, 10, 15, 20, 25, 30].filter((t) => t <= T).map((t) => <text key={t} x={80 + (t / T) * 550} y="188" textAnchor="middle" className="tick">{t}</text>)}
        </svg>
        <Legend items={[{ label: 'context switch (no useful work)', color: '#ff3b4e' }]} />
      </>}
      controls={<>
        <Seg label="Scheduler" value={algo} onChange={setAlgo} options={[{ v: 'fcfs', l: 'First come' }, { v: 'sjf', l: 'Shortest first' }, { v: 'rr', l: 'Round robin' }]} />
        <Slider label="Time slice" value={q} min={1} max={20} onChange={setQ} fmt={(v) => `${v} ms`} disabled={algo !== 'rr'} />
        <Slider label="Cost of one switch" value={cost} min={0} max={1} step={0.1} onChange={setCost} fmt={(v) => `${v.toFixed(1)} ms`} hint="Exaggerated so you can see it. In reality it is microseconds." />
      </>}
      stats={<>
        <Stat label="Average waiting" value={`${r.wait.toFixed(1)} ms`} sub="ready but not running" />
        <Stat label="Average first response" value={`${r.response.toFixed(1)} ms`} sub="how responsive it feels" />
        <Stat label="CPU time wasted" value={`${((r.wasted / r.end) * 100).toFixed(0)}%`} tone={r.wasted / r.end > 0.15 ? 'bad' : 'ok'} sub={`${r.switches} switches`} />
      </>}
      note="Shortest-first gives the lowest average wait, but real systems do not know job lengths and long jobs could starve. Round robin trades some total time for quick responses."
    />
  );
}

/* 2 */
const OPS = ['read counter', 'add 1', 'write counter'];
export function RaceDemo() {
  const [mode, setMode] = useState('none'); const [s, setS] = useState(newRace); const [log, add, clear] = useLines(7); const [many, setMany] = useState(null);
  const reset = (m = mode) => { setMode(m); setS(newRace()); clear(); setMany(null); };
  const step = (i) => { const r = raceStep(s, i, mode); setS(r.s); if (r.msg) add(`${'AB'[i]} ${r.msg}`, r.blocked ? 'warn' : r.msg.startsWith('writes') || mode === 'atomic' ? 'ok' : ''); };
  const over = s.t.every((x) => x.pc >= 3);
  return (
    <Demo
      stage={<>
        <div className="cs-race">
          {[0, 1].map((i) => (
            <div key={i} className="pb-card slim">
              <b>Thread {'AB'[i]} {s.lock === i && '🔒'}</b>
              <ol className="cs-ops">{(mode === 'atomic' ? ['atomic increment'] : OPS).map((o, k) => <li key={o} className={s.t[i].pc > k ? 'done' : s.t[i].pc === k ? 'now' : ''}>{o}</li>)}</ol>
              <small className="pb-dim">register: {s.t[i].reg ?? '—'}</small>
              <Btn tone="primary" small disabled={s.t[i].pc >= 3} onClick={() => step(i)}>Run next step of {'AB'[i]}</Btn>
            </div>
          ))}
          <div className={`pb-card cs-mem ${over && s.mem !== 2 ? 'danger' : ''}`}><small>shared memory</small><b>{s.mem}</b><small>{over ? (s.mem === 2 ? '✅ correct' : '💥 one update was lost') : 'should end at 2'}</small></div>
        </div>
        <Lines items={log} empty="You are the scheduler. Choose which thread runs next." />
      </>}
      controls={<>
        <Seg label="Protection" value={mode} onChange={reset} options={[{ v: 'none', l: 'None' }, { v: 'mutex', l: 'Mutex' }, { v: 'atomic', l: 'Atomic' }]} />
        <Btn small onClick={() => reset()}>↺ Reset</Btn>
        <Btn small onClick={() => setMany(raceMany(mode, 1000, rng(Date.now())))}>🎲 1,000 random schedules</Btn>
      </>}
      stats={<>
        <Stat label="Counter" value={s.mem} tone={over ? (s.mem === 2 ? 'ok' : 'bad') : ''} />
        <Stat label="Wrong results in 1,000 runs" value={many == null ? '—' : many} tone={many == null ? '' : many ? 'bad' : 'ok'} />
      </>}
      note="The real chance is far smaller, because two threads rarely collide on the same nanosecond. That is why the bug passes your tests and appears in production."
    />
  );
}

/* 3 */
export function DeadlockDemo() {
  const [mode, setMode] = useState('none'); const [s, setS] = useState(newDead); const [log, add, clear] = useLines(7);
  const reset = (m = mode) => { setMode(m); setS(newDead()); clear(); };
  const step = (i) => { const r = deadStep(s, i, mode); setS(r.s); if (r.msg) add(`T${i + 1} ${r.msg}`, r.tone); };
  const stuck = mode !== 'timeout' && isDead(s); const over = s.done.every(Boolean);
  const T = [[90, 60], [90, 170]]; const L = { A: [520, 60], B: [520, 170] };
  const arrow = (a, b, c, k, dash) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]); const x = (b[0] - a[0]) / d; const y = (b[1] - a[1]) / d; return <line key={k} x1={a[0] + x * 62} y1={a[1] + y * 40} x2={b[0] - x * 66} y2={b[1] - y * 40} stroke={c} strokeWidth="3" strokeDasharray={dash ? '7 5' : undefined} markerEnd={`url(#cs-${dash ? 'w' : 'o'})`} />; };
  return (
    <Demo
      stage={<>
        <svg className="pb-svg" viewBox="0 0 620 230" role="img" aria-label="Threads, locks and who waits for whom">
          <defs>{[['w', '#ff3b4e'], ['o', '#2ecc71']].map(([i, c]) => <marker key={i} id={`cs-${i}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0,0L10,5L0,10z" fill={c} /></marker>)}</defs>
          {Object.entries(s.own).map(([l, o]) => o != null && arrow(L[l], T[o], '#2ecc71', `o${l}`))}
          {s.wait.map((l, i) => l && arrow(T[i], L[l], '#ff3b4e', `w${i}`, true))}
          {T.map(([x, y], i) => <g key={i}><rect x={x - 55} y={y - 30} width="110" height="60" rx="14" fill="rgba(76,201,240,.12)" stroke={stuck ? '#ff3b4e' : '#4cc9f0'} strokeWidth="2" /><text x={x} y={y - 4} textAnchor="middle" className="cs-t">Thread {i + 1}</text><text x={x} y={y + 14} textAnchor="middle" className="tick">{s.done[i] ? 'done' : s.wait[i] ? `waiting for ${s.wait[i]}` : i ? 'Ravi → Asha' : 'Asha → Ravi'}</text></g>)}
          {Object.entries(L).map(([l, [x, y]]) => <g key={l}><rect x={x - 60} y={y - 30} width="120" height="60" rx="14" fill="rgba(245,197,66,.1)" stroke="#f5c542" strokeWidth="2" /><text x={x} y={y - 4} textAnchor="middle" className="cs-t">🔒 Lock {l}</text><text x={x} y={y + 14} textAnchor="middle" className="tick">{l === 'A' ? 'Asha’s account' : 'Ravi’s account'}</text></g>)}
        </svg>
        <Legend items={[{ label: 'lock is held by', color: '#2ecc71' }, { label: 'is waiting for', color: '#ff3b4e' }]} />
        <div className="pb-row"><Btn tone="primary" disabled={s.done[0]} onClick={() => step(0)}>Step thread 1</Btn><Btn tone="primary" disabled={s.done[1]} onClick={() => step(1)}>Step thread 2</Btn><Btn onClick={() => reset()}>↺ Reset</Btn></div>
        {stuck && <p className="pb-flag bad">💀 Deadlock. Follow the arrows: they form a cycle. No step will ever help.</p>}
        <Lines items={log} />
      </>}
      controls={<Seg label="Prevention" value={mode} onChange={reset} options={[{ v: 'none', l: 'None' }, { v: 'order', l: 'Lock in A→B order' }, { v: 'timeout', l: 'tryLock + timeout' }]} />}
      stats={<>
        <Stat label="State" value={stuck ? 'DEADLOCK' : over ? 'both done' : 'running'} tone={stuck ? 'bad' : over ? 'ok' : ''} />
        <Stat label="Transfers finished" value={`${s.done.filter(Boolean).length} / 2`} tone={over ? 'ok' : ''} />
      </>}
      note="With the timeout option, stepping a waiting thread again makes it give up. If both do this in lockstep they can repeat it forever. That is a livelock, and the cure is a random delay."
    />
  );
}

/* 4 */
export function QueueDemo() {
  const [prod, setProd] = useState(120); const [cons, setCons] = useState(2); const [cap, setCap] = useState(50); const [bounded, setBounded] = useState(true); const [, force] = useState(0);
  const S = useRef({ buf: 0, hist: [], done: 0, blocked: 0, t: 0, dead: false }).current; const PER = 40;
  useTick(() => {
    if (S.dead) return; const dt = 0.2; S.t += 1;
    const out = Math.min(S.buf + prod * dt, cons * PER * dt); const want = prod * dt; const room = bounded ? Math.max(0, cap - S.buf + out) : Infinity; const put = Math.min(want, room);
    S.buf = Math.max(0, S.buf + put - out); S.done += out; S.blocked = want ? 1 - put / want : 0; if (S.buf >= 1000) S.dead = true;
    S.hist = [...S.hist, S.buf].slice(-80); force((x) => x + 1);
  }, 200);
  const reset = () => Object.assign(S, { buf: 0, hist: [], done: 0, blocked: 0, dead: false }); const idle = prod < cons * PER && S.buf < 1;
  return (
    <Demo
      stage={<>
        <div className="cs-pc"><div className="pb-card slim"><b>🏭 Producers</b><small className="pb-dim">{S.blocked > 0.01 ? `💤 waiting ${Math.round(S.blocked * 100)}% of the time` : `making ${prod}/s`}</small></div>
          <div className="pb-card slim"><Meter value={S.buf} max={bounded ? cap : 1000} label={bounded ? 'Bounded buffer' : 'Unlimited list (dies at 1,000)'} right={`${Math.round(S.buf)} items`} /></div>
          <div className="pb-card slim"><b>👷 {cons} consumer{cons > 1 ? 's' : ''}</b><small className="pb-dim">{idle ? '💤 sometimes waiting for work' : `handling ${cons * PER}/s`}</small></div></div>
        <LineChart h={130} xMax={80} yMax={Math.max(bounded ? cap * 1.2 : 120, ...S.hist) * 1.05} series={[{ label: 'buffer', color: S.dead ? '#ff3b4e' : '#ff9f43', data: S.hist, area: true }]} hlines={bounded ? [{ y: cap, label: 'limit' }] : []} />
        {S.dead && <p className="pb-flag bad">💥 Out of memory. The process was killed and every item in the list is gone.</p>}
      </>}
      controls={<>
        <Slider label="Produced per second" value={prod} min={0} max={200} step={10} onChange={setProd} />
        <Slider label="Consumers" value={cons} min={1} max={6} onChange={setCons} hint={`Each handles ${PER}/s.`} />
        <Check label="Limit the buffer" checked={bounded} onChange={(v) => { setBounded(v); reset(); }} />
        <Slider label="Buffer size" value={cap} min={5} max={200} step={5} onChange={setCap} disabled={!bounded} />
        <Btn small onClick={reset}>↺ Restart</Btn>
      </>}
      stats={<>
        <Stat label="Items waiting" value={fmtN(S.buf)} tone={S.dead ? 'bad' : ''} />
        <Stat label="Delay in the buffer" value={`${(S.buf / (cons * PER)).toFixed(1)} s`} tone={S.buf / (cons * PER) > 2 ? 'warn' : 'ok'} />
        <Stat label="Producers blocked" value={`${Math.round(S.blocked * 100)}%`} tone={S.blocked > 0.01 ? 'warn' : 'ok'} sub="this is backpressure" />
      </>}
      note="A larger buffer also means a longer delay for each item. Size it for bursts, then add consumers for steady load."
    />
  );
}

/* 5 */
const REFS = { normal: [7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2], belady: [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5], loop: [1, 2, 3, 4, 1, 2, 3, 4, 1, 2, 3, 4] };
export function PagingDemo() {
  const [algo, setAlgo] = useState('lru'); const [f, setF] = useState(3); const [pat, setPat] = useState('normal');
  const refs = REFS[pat]; const r = paging(refs, f, algo);
  return (
    <Demo
      stage={<>
        <div className="sx-tablewrap"><table className="cs-page"><thead><tr><th>access</th>{refs.map((p, i) => <th key={i}>{p}</th>)}</tr></thead><tbody>
          {Array.from({ length: f }, (_, k) => <tr key={k}><td>slot {k + 1}</td>{r.rows.map((x, i) => <td key={i} className={x.mem[k] === x.p ? (x.hit ? 'hit' : 'miss') : ''}>{x.mem[k] ?? ''}</td>)}</tr>)}
          <tr><td>result</td>{r.rows.map((x, i) => <td key={i} className={x.hit ? 'ok' : 'bad'}>{x.hit ? '✓' : '✗'}</td>)}</tr>
          <tr><td>evicted</td>{r.rows.map((x, i) => <td key={i} className="pb-dim">{x.out ?? ''}</td>)}</tr>
        </tbody></table></div>
        <LineChart h={120} xMax={6} yMax={refs.length} area={false} xLabel="frames 1 … 6" series={['fifo', 'lru', 'opt'].map((a, i) => ({ label: a, color: ['#ff7a59', '#4cc9f0', '#3ddc84'][i], data: [1, 2, 3, 4, 5, 6].map((n) => paging(refs, n, a).faults) }))} vlines={[{ x: f - 1 }]} />
        <Legend items={[{ label: 'FIFO faults', color: '#ff7a59' }, { label: 'LRU faults', color: '#4cc9f0' }, { label: 'OPT faults', color: '#3ddc84' }]} />
      </>}
      controls={<>
        <Seg label="Evict by" value={algo} onChange={setAlgo} options={[{ v: 'fifo', l: 'FIFO' }, { v: 'lru', l: 'LRU' }, { v: 'opt', l: 'OPT' }]} />
        <Slider label="Memory frames" value={f} min={1} max={6} onChange={setF} />
        <Seg label="Access pattern" value={pat} onChange={setPat} options={[{ v: 'normal', l: 'Typical' }, { v: 'belady', l: 'Bélády' }, { v: 'loop', l: 'Loop over 4' }]} />
      </>}
      stats={<>
        <Stat label="Page faults" value={`${r.faults} / ${refs.length}`} tone={r.faults > refs.length * 0.7 ? 'bad' : 'ok'} />
        <Stat label="Best possible (OPT)" value={paging(refs, f, 'opt').faults} sub="needs to know the future" />
        <Stat label="Average access" value={`${((r.faults / refs.length) * 100).toFixed(0)} µs`} sub="hit 0.1 µs, disk 100 µs" />
      </>}
      note="Slots are listed from the next to be evicted (top) to the safest, for FIFO and LRU. Bélády’s anomaly: with FIFO, more memory can cause more faults. LRU never has this problem."
    />
  );
}

/* 6 */
const NAMES = { session: 'session', user: 'user', cache: 'static cache', old1: 'old report', old2: 'old report 2', cycA: 'cycle A', cycB: 'cycle B' };
const POS = { session: [190, 40], user: [380, 40], cache: [190, 115], old1: [380, 95], old2: [380, 145], cycA: [190, 205], cycB: [380, 205] };
export function GcDemo() {
  const [roots, setRoots] = useState(ROOTS); const [alive, setAlive] = useState(Object.keys(HEAP)); const [mode, setMode] = useState('trace'); const [msg, setMsg] = useState('');
  const reach = collect(roots, alive, 'trace'); const garbage = alive.filter((o) => !reach.includes(o));
  const run = () => { const left = collect(roots, alive, mode); const gone = alive.length - left.length; setAlive(left); const stay = left.filter((o) => !reach.includes(o)); setMsg(stay.length ? `Freed ${gone}. Still stuck: ${stay.map((o) => NAMES[o]).join(' and ')}. They keep each other’s count at 1.` : gone ? `Freed ${gone} object${gone > 1 ? 's' : ''}.` : 'Nothing to free. Everything left can still be reached.'); };
  const node = (o) => { const [x, y] = POS[o]; const g = garbage.includes(o); return <g key={o} opacity={alive.includes(o) ? 1 : 0.18}><rect x={x - 62} y={y - 17} width="124" height="34" rx="10" fill={g ? 'rgba(255,59,78,.15)' : 'rgba(61,220,132,.12)'} stroke={g ? '#ff3b4e' : '#3ddc84'} strokeDasharray={alive.includes(o) ? undefined : '4 4'} /><text x={x} y={y + 4} textAnchor="middle" className="cs-t">{NAMES[o]}</text></g>; };
  return (
    <Demo
      stage={<>
        <svg className="pb-svg" viewBox="0 0 470 245" role="img" aria-label="Heap objects and references">
          <defs><marker id="cs-a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0L10,5L0,10z" fill="#9aa4b8" /></marker></defs>
          <rect x="8" y="16" width="70" height="215" rx="12" fill="rgba(76,201,240,.1)" stroke="#4cc9f0" /><text x="43" y="128" textAnchor="middle" className="cs-t">Roots</text>
          {ROOTS.map((o) => roots.includes(o) && alive.includes(o) && <line key={o} x1="78" y1={POS[o][1]} x2={POS[o][0] - 64} y2={POS[o][1]} stroke="#4cc9f0" strokeWidth="2" markerEnd="url(#cs-a)" />)}
          {Object.entries(HEAP).flatMap(([a, bs]) => bs.map((b) => { if (!alive.includes(a) || !alive.includes(b)) return null; const cyc = a.startsWith('cyc'); const [x1, y1] = POS[a]; const [x2, y2] = POS[b]; const back = x2 < x1; const dy = cyc ? (back ? 8 : -8) : 0; return <line key={a + b} x1={x1 + (back ? -62 : 62)} y1={y1 + dy} x2={x2 + (back ? 64 : -64)} y2={y2 + dy} stroke="#9aa4b8" strokeWidth="2" markerEnd="url(#cs-a)" />; }))}
          {Object.keys(HEAP).map(node)}
        </svg>
        <div className="pb-row"><Btn tone="primary" onClick={run}>🧹 Run the collector</Btn><Btn onClick={() => { setRoots(ROOTS); setAlive(Object.keys(HEAP)); setMsg(''); }}>↺ Reset</Btn></div>
        {msg && <p className={`pb-flag ${msg.includes('stuck') ? 'bad' : ''}`}>{msg}</p>}
      </>}
      controls={<>
        <h4 className="pb-h4">References from the roots</h4>
        {ROOTS.map((o) => <Check key={o} label={NAMES[o]} checked={roots.includes(o)} onChange={(v) => { setRoots(v ? [...roots, o] : roots.filter((x) => x !== o)); setMsg(''); }} />)}
        <Seg label="Collector" value={mode} onChange={setMode} options={[{ v: 'trace', l: 'Tracing' }, { v: 'ref', l: 'Ref counting' }]} />
      </>}
      stats={<>
        <Stat label="Objects in memory" value={alive.length} />
        <Stat label="Unreachable" value={garbage.length} tone={garbage.length ? 'warn' : 'ok'} sub="shown in red" />
        <Stat label="Old reports" value={alive.includes('old1') ? (reach.includes('old1') ? 'leaking' : 'garbage') : 'freed'} tone={alive.includes('old1') ? 'warn' : 'ok'} sub="nobody will read them again" />
      </>}
      note="The old reports are useless, yet reachable through the static cache. No collector may remove them. That is what a memory leak looks like in Java, JavaScript or Python."
    />
  );
}

/* 7 */
export function EventLoopDemo() {
  const [conn, setConn] = useState(10000); const [cpu, setCpu] = useState(1); const [io, setIo] = useState(100);
  const CORES = 4; const cap = (CORES * 1000) / cpu; // requests/s the cores allow
  const model = (name, max, memPer, eff) => { const n = Math.min(conn, max); const rps = Math.min((n * 1000) / (cpu + io), cap * eff); const mem = n * memPer; return { name, max, rps, mem, wait: conn > max ? conn - max : 0, lat: Math.max(cpu + io, (conn / rps) * 1000) }; };
  const switchTax = Math.max(0.5, 1 - conn / 60000);
  const M = [model('🧵 One thread per connection', 1e9, 1, switchTax), model('🧰 Pool of 200 threads', 200, 1, 0.98), model('🔁 Event loop × 4 processes', 1e9, 0.02, 0.98)];
  const best = Math.max(...M.map((m) => m.rps));
  return (
    <Demo
      stage={<>
        {M.map((m) => (
          <div key={m.name} className="pb-card slim">
            <div className="pb-row spread"><b>{m.name}</b>{m.rps > best * 0.97 && <span className="pb-badge ok">top throughput</span>}</div>
            <Meter value={m.rps} max={Math.max(best, 1)} tone="info" label="Requests per second" right={fmtN(m.rps)} />
            <Meter value={m.mem} max={16000} label="Memory for stacks and buffers" right={m.mem >= 1000 ? `${(m.mem / 1000).toFixed(1)} GB` : `${Math.round(m.mem)} MB`} />
            <small className="pb-dim">{m.wait ? `⏳ ${fmtN(m.wait)} connections wait for a free thread. ` : ''}Average latency {m.lat >= 1000 ? `${(m.lat / 1000).toFixed(1)} s` : `${Math.round(m.lat)} ms`}.</small>
          </div>
        ))}
      </>}
      controls={<>
        <Slider label="Busy connections" value={conn} min={100} max={20000} step={100} onChange={setConn} fmt={fmtN} />
        <Slider label="CPU work per request" value={cpu} min={1} max={50} onChange={setCpu} fmt={(v) => `${v} ms`} />
        <Slider label="Waiting for I/O" value={io} min={0} max={500} step={10} onChange={setIo} fmt={(v) => `${v} ms`} />
      </>}
      stats={<>
        <Stat label="CPU limit" value={`${fmtN(cap)}/s`} sub="4 cores, whatever the model" />
        <Stat label="Threads the formula suggests" value={fmtN(CORES * (1 + io / cpu))} sub="cores × (1 + wait / compute)" />
        <Stat label="Workload" value={io > cpu * 5 ? 'I/O-bound' : 'CPU-bound'} tone={io > cpu * 5 ? 'ok' : 'warn'} sub={io > cpu * 5 ? 'async shines here' : 'async will not help much'} />
      </>}
      note="A simple model: 1 MB per thread, 20 KB per async connection, and a growing penalty for thousands of threads. Notice that no model gets past the CPU limit."
    />
  );
}
