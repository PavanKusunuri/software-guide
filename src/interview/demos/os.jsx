import { useMemo, useState } from 'react';
import { Demo, Seg, Check, Btn, Stat, Slider, Meter, Log } from '../../playbook/ui.jsx';
import { Say, Pre, StepBar, Box, Chips } from './kit.jsx';
import { raceStart, raceStep, raceDone, raceMany, PROG, dlStart, dlStep, dlProg, isDeadlock, OBJS, baseEdges, edges, reachable, refCountKeeps, runLoop, SNIPPETS, pool } from '../logic/os.js';

/* 13 · Processes and threads */
export function ProcessDemo() {
  const [kind, setKind] = useState('thread');
  const [n, setN] = useState(8);
  const [cores, setCores] = useState(4);
  const [io, setIo] = useState(false);
  const [crash, setCrash] = useState(null);
  const r = pool({ kind, n, cores, io });
  const dead = (i) => crash !== null && (kind === 'thread' || i === crash);
  const alive = crash === null ? n : kind === 'thread' ? 0 : n - 1;
  const cells = Array.from({ length: n }, (_, i) => <span key={i} className={dead(i) ? 'bad' : 'ok'}>{dead(i) ? '💀' : '⚙️'} {kind === 'thread' ? 'T' : 'P'}{i + 1}</span>);
  return (
    <Demo
      stage={<>
        <Seg label="Workers are" value={kind} onChange={(v) => { setKind(v); setCrash(null); }} options={[{ v: 'thread', l: 'Threads in one process' }, { v: 'proc', l: 'Separate processes' }]} />
        {kind === 'thread' ? <Box title="One process, one shared heap" tone={crash === null ? 'on' : 'bad'}><div className="iv-chips">{cells}</div></Box> : <div className="iv-chips">{cells}</div>}
        <div className="pb-row"><Btn tone="danger" onClick={() => setCrash(1)} disabled={crash !== null}>💥 Crash worker 2</Btn><Btn onClick={() => setCrash(null)}>Restart all</Btn></div>
        {crash !== null && <Say tone={kind === 'thread' ? 'bad' : 'ok'}>{kind === 'thread' ? 'A memory fault in one thread ends the **whole process**, and all threads with it.' : `Only that process is gone. The other ${n - 1} have their own memory and carry on.`}</Say>}
        <Meter label="CPU in use" right={`${Math.round(r.cpu * 100)}%`} value={r.cpu} tone="info" />
      </>}
      controls={<>
        <Slider label="Workers" value={n} min={2} max={32} onChange={(v) => { setN(v); setCrash(null); }} />
        <Slider label="CPU cores" value={cores} min={1} max={16} onChange={setCores} />
        <Seg label="The work is" value={io ? 'io' : 'cpu'} onChange={(v) => setIo(v === 'io')} options={[{ v: 'cpu', l: 'CPU-bound' }, { v: 'io', l: 'I/O-bound (90% waiting)' }]} />
      </>}
      stats={<>
        <Stat label="Speed, compared with 1 worker" value={`${+r.speed.toFixed(1)}×`} tone={r.speed >= n ? 'ok' : 'warn'} sub={r.speed < n ? `${+r.idle.toFixed(1)} workers’ worth of capacity is only waiting for a core` : 'every worker helps'} />
        <Stat label="Memory" value={`${r.mem} MB`} sub={kind === 'proc' ? 'each has its own copy' : 'the heap is shared'} />
        <Stat label="Workers alive" value={alive} tone={alive === n ? 'ok' : alive ? 'warn' : 'bad'} />
      </>}
      note="Teaching numbers: 40 MB per process and 2 MB per thread. A caught exception normally ends only its own thread; a segmentation fault or running out of memory takes the process down."
    />
  );
}

/* 14 · Races */
export function RaceDemo() {
  const [s, setS] = useState(raceStart(false));
  const [many, setMany] = useState(null);
  const prog = PROG[s.lock ? 'on' : 'off'];
  const reset = (lock) => { setS(raceStart(lock)); setMany(null); };
  const done = raceDone(s);
  return (
    <Demo
      stage={<>
        <div className="iv-three">
          {[0, 1].map((i) => (
            <Box key={i} title={`Thread ${i + 1}: count++`} tone={s.owner === i ? 'on' : ''}>
              <div className="iv-chips">{prog.map((p, k) => <span key={p} className={k < s.t[i].pc ? 'ok' : k === s.t[i].pc ? 'warn' : ''}>{p}</span>)}</div>
              <small>own register: {s.t[i].reg ?? '–'}</small>
              <Btn small tone="primary" onClick={() => setS(raceStep(s, i))} disabled={s.t[i].pc >= prog.length}>Step T{i + 1}</Btn>
            </Box>
          ))}
          <Box title="Shared memory" tone={done ? (s.count === 2 ? 'ok' : 'bad') : ''}><strong className="iv-big">count = {s.count}</strong><small>it should end at 2</small></Box>
        </div>
        {done && <Say tone={s.count === 2 ? 'ok' : 'bad'}>{s.count === 2 ? 'Correct this time.' : 'Two increments, but the count is 1. One update was **lost**.'}</Say>}
        <Log items={s.log} max={6} />
      </>}
      controls={<>
        <Check label="Use a mutex" checked={s.lock} onChange={reset} hint="lock → critical section → unlock" />
        <div className="pb-col"><Btn onClick={() => reset(s.lock)}>Reset</Btn><Btn tone="primary" onClick={() => setMany(raceMany(s.lock, 1000))}>Run 1,000 times at random</Btn></div>
        {many !== null && <Say tone={many ? 'bad' : 'ok'}>{many ? `Wrong in ${many} of 1,000 runs. On a real machine it may be 1 in a million, which is worse: you will never catch it in a test.` : '0 wrong results in 1,000 runs.'}</Say>}
      </>}
    />
  );
}

/* 15 · Deadlock */
export function DeadlockDemo() {
  const [s, setS] = useState(dlStart(false));
  const dead = isDeadlock(s); const prog = dlProg(s.ordered);
  const fin = s.pc.every((p) => p > 2);
  const color = (i) => (i === 0 ? '#4cc9f0' : '#b57bff');
  const T = [[70, 110], [430, 110]]; const L = { A: [250, 50], B: [250, 170] };
  return (
    <Demo
      stage={<>
        <svg className="iv-graph" viewBox="0 0 500 220" role="img" aria-label="Who holds and who waits for each lock">
          {['A', 'B'].map((k) => s.held[k] !== null && <line key={k} x1={L[k][0]} y1={L[k][1]} x2={T[s.held[k]][0]} y2={T[s.held[k]][1]} stroke={color(s.held[k])} strokeWidth="4" />)}
          {[0, 1].map((i) => s.wait[i] && <line key={i} x1={T[i][0]} y1={T[i][1]} x2={L[s.wait[i]][0]} y2={L[s.wait[i]][1]} stroke="#ff3b4e" strokeWidth="3" strokeDasharray="7 6" />)}
          {['A', 'B'].map((k) => <g key={k}><rect x={L[k][0] - 52} y={L[k][1] - 20} width="104" height="40" rx="10" fill={s.held[k] !== null ? '#1c2a3a' : '#151827'} stroke={s.held[k] !== null ? color(s.held[k]) : '#555'} strokeWidth="2" /><text x={L[k][0]} y={L[k][1]}>{s.held[k] !== null ? '🔒' : '🔓'} {k === 'A' ? 'Alice' : 'Bob'}</text></g>)}
          {[0, 1].map((i) => <g key={i}><circle cx={T[i][0]} cy={T[i][1]} r="32" fill="#151827" stroke={dead ? '#ff3b4e' : color(i)} strokeWidth="3" /><text x={T[i][0]} y={T[i][1]}>T{i + 1}</text></g>)}
        </svg>
        <p className="pb-hintline">Solid line: holds the lock. Dashed red line: waiting for it.</p>
        <div className="pb-row"><Btn tone="primary" onClick={() => setS(dlStep(s, 0))} disabled={dead || s.pc[0] > 2}>Step T1</Btn><Btn tone="primary" onClick={() => setS(dlStep(s, 1))} disabled={dead || s.pc[1] > 2}>Step T2</Btn><Btn onClick={() => setS(dlStart(s.ordered))}>Reset</Btn></div>
        {dead && <Say tone="bad">**Deadlock.** T1 holds Alice and wants Bob. T2 holds Bob and wants Alice. Neither will ever move again.</Say>}
        {fin && <Say tone="ok">Both transfers finished.</Say>}
        <Log items={s.log.map((l) => ({ ...l, text: l.text.replace(/\bA\b/, 'Alice').replace(/\bB\b/, 'Bob') }))} max={6} />
      </>}
      controls={<>
        <Check label="Lock ordering" checked={s.ordered} onChange={(v) => setS(dlStart(v))} hint="Everybody locks Alice before Bob" />
        {[0, 1].map((i) => <Box key={i} title={`T${i + 1}: ${i ? 'Bob → Alice' : 'Alice → Bob'}`}><small>locks {prog[i].map((k) => (k === 'A' ? 'Alice' : 'Bob')).join(', then ')}</small></Box>)}
      </>}
    />
  );
}

/* 16 · Garbage collection */
export function GcDemo() {
  const [o, setO] = useState(baseEdges);
  const [algo, setAlgo] = useState('mark');
  const [ran, setRan] = useState(false);
  const live = algo === 'mark' ? reachable(o) : refCountKeeps(o);
  const truly = reachable(o);
  const P = { ...OBJS, root: [45, 70], cache: [465, 28] };
  const up = (k) => (v) => { setO((s) => ({ ...s, [k]: v })); setRan(false); };
  const freed = Object.keys(OBJS).filter((k) => !live.has(k));
  const leaked = Object.keys(OBJS).filter((k) => live.has(k) && !truly.has(k));
  return (
    <Demo
      stage={<>
        <svg className="iv-graph" viewBox="0 0 510 225" role="img" aria-label="Objects and the references between them">
          <defs><marker id="iv-arr" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4L0 8z" fill="#9aa4b8" /></marker></defs>
          {edges(o).map(([a, b], i) => { const [x1, y1] = P[a]; const [x2, y2] = P[b]; const d = Math.hypot(x2 - x1, y2 - y1); const r = 24; const off = (a === 'D' || a === 'E') ? (a === 'D' ? -7 : 7) : 0; return <line key={i} x1={x1 + ((x2 - x1) / d) * r} y1={y1 + ((y2 - y1) / d) * r + off} x2={x2 - ((x2 - x1) / d) * r} y2={y2 - ((y2 - y1) / d) * r + off} stroke="#9aa4b8" strokeWidth="2" markerEnd="url(#iv-arr)" />; })}
          <g><rect x="15" y="52" width="58" height="36" rx="8" fill="#f5c542" /><text x="44" y="70" style={{ fill: '#07080f' }}>root</text></g>
          {o.cacheF && <g><rect x="430" y="10" width="70" height="36" rx="8" fill="#f5c542" /><text x="465" y="28" style={{ fill: '#07080f' }}>cache</text></g>}
          {Object.entries(OBJS).map(([k, [x, y]]) => { const ok = !ran || live.has(k); const bad = ran && leaked.includes(k); return <g key={k} opacity={ok ? 1 : 0.25}><circle cx={x} cy={y} r="21" fill={bad ? '#5a1620' : ran && ok ? '#12402a' : '#151827'} stroke={bad ? '#ff3b4e' : ran && ok ? '#2ecc71' : '#4cc9f0'} strokeWidth="2.5" /><text x={x} y={y}>{k}</text></g>; })}
        </svg>
        <div className="pb-row"><Btn tone="primary" onClick={() => setRan(true)}>🧹 Collect garbage</Btn><Btn onClick={() => setRan(false)}>Undo</Btn></div>
        {ran && <Say tone={leaked.length ? 'bad' : 'ok'}>{`Freed: ${freed.join(', ') || 'nothing'}.${leaked.length ? ` **${leaked.join(' and ')} leaked**: they point at each other, so neither count ever reaches zero.` : ''}`}</Say>}
      </>}
      controls={<>
        <Seg label="Algorithm" value={algo} onChange={(v) => { setAlgo(v); setRan(false); }} options={[{ v: 'mark', l: 'Mark & sweep' }, { v: 'ref', l: 'Reference counting' }]} />
        <Check label="root → A" checked={o.rootA} onChange={up('rootA')} hint="A local variable still uses A" />
        <Check label="Forgotten global cache → F" checked={o.cacheF} onChange={up('cacheF')} hint="A typical leak: nobody needs it, but it is reachable" />
      </>}
      stats={<><Stat label="Objects" value={7} /><Stat label="Kept" value={ran ? live.size : '—'} /><Stat label="Freed" value={ran ? freed.length : '—'} tone={ran && freed.length ? 'ok' : ''} /></>}
    />
  );
}

/* 17 · Event loop */
export function EventLoopDemo() {
  const [k, setK] = useState('classic');
  const [i, setI] = useState(0);
  const frames = useMemo(() => runLoop(SNIPPETS[k].prog), [k]);
  const f = frames[i];
  return (
    <Demo
      stage={<>
        <Seg label="Snippet" value={k} onChange={(v) => { setK(v); setI(0); }} options={Object.entries(SNIPPETS).map(([v, s]) => ({ v, l: s.l }))} />
        <Pre label="What does it print?">{SNIPPETS[k].src}</Pre>
        <div className="iv-three">
          <Box title="Call stack" tone={f.stack.length ? 'on' : ''}><div className="iv-stack">{f.stack.map((x, j) => <span key={j}>{x}</span>)}</div></Box>
          <Box title="Microtasks (all of them first)"><Chips items={f.micro.map((t) => ({ t, tone: 'ok' }))} /></Box>
          <Box title="Macrotasks (one at a time)"><Chips items={f.macro.map((t) => ({ t, tone: 'warn' }))} /></Box>
        </div>
        <Say>{f.note}</Say>
        <Box title="Console"><Chips items={f.out.map((t) => ({ t, tone: 'on' }))} empty="nothing printed yet" /></Box>
        <StepBar i={i} n={frames.length - 1} set={setI} />
      </>}
    />
  );
}
