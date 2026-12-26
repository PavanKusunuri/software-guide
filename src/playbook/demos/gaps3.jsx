/* Simulators for stream windows, MapReduce, vector search, LLM serving and recommendations. */
import { useMemo, useState } from 'react';
import { Demo, Slider, Seg, Check, Btn, Stat, Meter, LineChart, Legend, fmtMs, fmtN } from '../ui.jsx';
import * as M from './gapModels.js';

const COL = ['#4cc9f0', '#ff7a59', '#3ddc84', '#b57bff', '#f5c542', '#ff6fae'];

export function StreamDemo() {
  const [by, setB] = useState('proc'); const [late, setL] = useState(30); const [wait, setW] = useState(0); const [fix, setF] = useState(false); const evs = useMemo(() => M.lateEvents(late), [late]); const w = M.windows(evs, { by, wait, fix }); const drop = w.reduce((a, x) => a + x.dropped, 0); const wrong = w.filter((x) => x.n + x.fixed !== x.truth).length;
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">Orders per minute. Exactly the same number really happened in every minute. Dashed line = <b>truth</b>.</p>
        <svg className="pb-svg" viewBox="0 0 560 190" role="img" aria-label="Orders per window compared with the true number">
          {w.map((x, i) => <g key={i}><rect x={20 + i * 66} y={160 - x.n * 8} width="46" height={x.n * 8} rx="4" fill={x.n === x.truth ? '#3ddc84' : '#f5c542'} /><rect x={20 + i * 66} y={160 - (x.n + x.fixed) * 8} width="46" height={x.fixed * 8} rx="4" fill="#b57bff" /><line x1={14 + i * 66} x2={72 + i * 66} y1={160 - x.truth * 8} y2={160 - x.truth * 8} stroke="#fff" strokeDasharray="4 3" /><text x={43 + i * 66} y="178" textAnchor="middle" className="cdn-s">12:0{i}</text><text x={43 + i * 66} y={152 - (x.n + x.fixed) * 8} textAnchor="middle" className="cdn-t">{x.n + x.fixed}</text></g>)}
        </svg>
        <Legend items={[{ label: 'correct', color: '#3ddc84' }, { label: 'wrong', color: '#f5c542' }, ...(fix ? [{ label: 'added later as a correction', color: '#b57bff' }] : [])]} />
      </>}
      controls={<>
        <Seg label="Count by" value={by} onChange={setB} options={[{ v: 'proc', l: 'Arrival time' }, { v: 'event', l: 'Event time' }]} />
        <Slider label="Events that arrive late" value={late} min={0} max={60} step={5} onChange={setL} fmt={(v) => `${v}%`} hint="Up to two minutes late." />
        <Slider label="Wait for stragglers" value={wait} min={0} max={120} step={10} onChange={setW} fmt={(v) => `${v} s`} disabled={by === 'proc'} />
        {by === 'event' && <Check label="Publish early, correct later" checked={fix} onChange={setF} />}
      </>}
      stats={<><Stat label="Wrong minutes" value={`${wrong} of 8`} tone={wrong ? 'bad' : 'ok'} /><Stat label="Events dropped" value={drop} tone={drop ? 'bad' : 'ok'} /><Stat label="First result after" value={by === 'proc' ? 'at once' : `${wait} s`} sub="after the minute has ended" tone={wait > 60 ? 'warn' : 'ok'} /></>}
      note="The late events belong to the minute in which they happened. Counting them when they arrive moves them into the wrong bar."
    />
  );
}

export function MapReduceDemo() {
  const [kind, setK] = useState('even'); const [comb, setC] = useState(false); const [step, setS] = useState(0); const [dead, setD] = useState(false); const r = M.mapReduce(kind, comb); const raw = M.mapReduce(kind, false).sent; const max = Math.max(...r.load);
  const pills = (a, i) => a.map(([w, n], k) => <span key={`${i}${k}`} style={{ background: COL[M.hash32(w) % 3], color: '#0a0c16', borderRadius: 6, padding: '1px 7px', fontSize: 12, fontWeight: 700 }}>{w}:{n}</span>);
  return (
    <Demo
      stage={<>
        <div className="pb-stages">{['1 Split', '2 Map', '3 Shuffle', '4 Reduce'].map((x, i) => <span key={x} className={i <= step ? 'lit' : ''}>{x}</span>)}</div>
        <div className="pb-servers three">{r.maps.map((m, i) => <div key={i} className={`pb-server ${dead && i === 1 ? 'dead' : ''}`}><b>Mapper {i + 1}{dead && i === 1 ? ' 💥' : ''}</b><small className="pb-dim">“{M.TEXTS[kind][i]}”</small>{step >= 1 && !(dead && i === 1) && <div className="pb-row tight">{pills(m, i)}</div>}</div>)}</div>
        {dead && <p className="pb-flag warn">Mapper 2 died. Only its piece of the text is given to another machine; mappers 1 and 3 keep their results. <Btn small onClick={() => setD(false)}>Run its piece elsewhere</Btn></p>}
        {step >= 2 && !dead && <p className="pb-hintline">The colour shows which reducer receives the word. <b>{r.sent}</b> pairs cross the network.</p>}
        {step >= 2 && !dead && <div className="pb-servers three">{r.red.map((x, i) => <div key={i} className={`pb-server ${r.load[i] === max && max > r.sent / 2 ? 'hot' : ''}`}><b style={{ color: COL[i] }}>Reducer {i + 1}</b><small>{r.load[i]} pairs received</small>{step >= 3 && <div className="pb-kv">{Object.entries(x).map(([w, n]) => [<span key={w}>{w}</span>, <b key={`${w}n`}>{n}</b>])}</div>}</div>)}</div>}
      </>}
      controls={<>
        <Btn tone="primary" onClick={() => setS(Math.min(3, step + 1))} disabled={step === 3 || dead}>Next step</Btn><Btn small onClick={() => { setS(0); setD(false); }}>Start again</Btn>
        <Check label="Combiner: add up locally first" checked={comb} onChange={setC} />
        <Seg label="Text" value={kind} onChange={setK} options={[{ v: 'even', l: 'Normal' }, { v: 'skew', l: 'Skewed' }]} />
        <Btn tone="danger" onClick={() => setD(true)} disabled={step < 1 || dead}>💥 Kill mapper 2</Btn>
      </>}
      stats={<><Stat label="Pairs over the network" value={r.sent} sub={comb ? `instead of ${raw}` : 'try the combiner'} tone={comb ? 'ok' : ''} /><Stat label="Busiest reducer" value={`${Math.round((max / r.sent) * 100)}%`} sub="of all pairs (33% is fair)" tone={max / r.sent > 0.6 ? 'bad' : 'ok'} /></>}
      note="A combiner also softens skew, because a million times “go” becomes one pair per mapper. It works for sums and counts, but not directly for averages."
    />
  );
}

const PTS = M.vecPoints(); const GRAPH = M.vecGraph(PTS); const K = 5;
const avgCache = {};
const average = (w) => { if (!avgCache[w]) { const R = M.rng(7); let r = 0; let c = 0; for (let i = 0; i < 60; i += 1) { const q = [R() * 100, R() * 100]; const e = M.vecExact(PTS, q, K); const s = M.vecSearch(PTS, GRAPH, q, K, w); r += s.found.filter((x) => e.includes(x)).length / K; c += s.compared; } avgCache[w] = { recall: r / 60, compared: c / 60 }; } return avgCache[w]; };
export function VectorDemo() {
  const [q, setQ] = useState([62, 40]); const [w, setW] = useState(5); const [mode, setM] = useState('graph'); const exact = useMemo(() => M.vecExact(PTS, q, K), [q]); const s = useMemo(() => M.vecSearch(PTS, GRAPH, q, K, w), [q, w]); const avg = useMemo(() => average(w), [w]); const g = mode === 'graph'; const found = g ? s.found : exact; const hit = found.filter((x) => exact.includes(x)).length; const seen = new Set(g ? s.path : []);
  const click = (e) => { const r = e.currentTarget.getBoundingClientRect(); setQ([((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100]); };
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">400 products on a map of meaning. <b>Click anywhere</b> to search there.</p>
        <svg className="pb-svg" viewBox="0 0 100 100" style={{ cursor: 'crosshair', maxHeight: 440, touchAction: 'manipulation' }} onClick={click} role="img" aria-label="Map of 400 points with the search path">
          <rect width="100" height="100" fill="rgba(255,255,255,.03)" rx="2" />
          {g && GRAPH.map((l, i) => l.filter((j) => j > i).map((j) => <line key={`${i}-${j}`} x1={PTS[i][0]} y1={PTS[i][1]} x2={PTS[j][0]} y2={PTS[j][1]} stroke="rgba(255,255,255,.09)" strokeWidth=".15" />))}
          {g && <polyline points={s.path.map((i) => PTS[i].join(',')).join(' ')} fill="none" stroke="#f5c542" strokeWidth=".35" opacity=".8" />}
          {PTS.map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r={found.includes(i) ? 1.3 : exact.includes(i) ? 1.3 : 0.6} fill={found.includes(i) ? '#3ddc84' : exact.includes(i) ? '#ff3b4e' : seen.has(i) ? '#f5c542' : '#7f8bb0'} />)}
          <path d={`M${q[0] - 2},${q[1]}h4M${q[0]},${q[1] - 2}v4`} stroke="#fff" strokeWidth=".6" />
        </svg>
        <Legend items={[{ label: 'found', color: '#3ddc84' }, { label: 'missed', color: '#ff3b4e' }, ...(g ? [{ label: 'path through the graph', color: '#f5c542' }] : [])]} />
      </>}
      controls={<>
        <Seg label="Method" value={mode} onChange={setM} options={[{ v: 'exact', l: 'Compare all' }, { v: 'graph', l: 'Graph (HNSW idea)' }]} />
        <Slider label="Search width" value={w} min={5} max={40} onChange={setW} disabled={!g} hint="How many good candidates are kept while walking (ef_search)." />
        <Btn small onClick={() => setQ([Math.random() * 100, Math.random() * 100])}>Random search</Btn>
      </>}
      stats={<><Stat label="Found of the true 5" value={`${hit} of 5`} tone={hit === 5 ? 'ok' : hit > 2 ? 'warn' : 'bad'} /><Stat label="Points compared" value={`${g ? s.compared : 400} of 400`} tone={g ? 'ok' : 'warn'} /><Stat label="Recall over 60 searches" value={`${Math.round((g ? avg.recall : 1) * 100)}%`} sub={g ? `${Math.round(avg.compared)} comparisons on average` : 'always exact'} /></>}
      note="Two dimensions, 400 points and a single layer, so that you can see it. Real vectors have hundreds of dimensions, and HNSW adds upper layers for the long jumps."
    />
  );
}

export function LlmDemo() {
  const [mode, setM] = useState('one'); const [ans, setA] = useState(500); const fit = Math.max(1, M.kvFit({ answer: ans })); const slots = Math.min(8, fit); const r = M.llmRun({ mode, slots: 8, scale: 1 }); const real = M.llmRun({ mode, slots, scale: 1 }); const show = mode === 'one' ? r : real; const rows = mode === 'one' ? 1 : slots; const w = Math.max(show.steps, 1); const use = show.tokens / (show.steps * 8);
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">24 requests of different length. Each row is a <b>place in the batch</b>, time runs to the right.</p>
        <svg className="pb-svg" viewBox="0 0 560 190" role="img" aria-label="Which request uses which place over time">
          {Array.from({ length: 8 }, (_, i) => <g key={i}><rect x="60" y={6 + i * 22} width="490" height="18" rx="3" fill={i < rows ? 'rgba(255,255,255,.06)' : 'rgba(255,59,78,.08)'} /><text x="54" y={19 + i * 22} textAnchor="end" className="cdn-s">{i < rows ? `place ${i + 1}` : mode === 'one' ? 'unused' : 'no memory'}</text></g>)}
          {show.jobs.map((j) => <g key={j.i}><rect x={60 + (j.from / w) * 490} y={6 + j.slot * 22} width={Math.max(2, ((j.to - j.from) / w) * 490 - 1)} height="18" rx="3" fill={COL[j.i % 6]} /></g>)}
        </svg>
        <Meter label="GPU capacity used" right={`${Math.round(use * 100)}%`} value={use} tone={use > 0.7 ? 'ok' : use > 0.35 ? 'warn' : 'bad'} />
        <Meter label="Memory for the KV cache" right={`${fit} requests fit`} value={rows / fit} tone={rows >= fit ? 'warn' : 'ok'} />
      </>}
      controls={<>
        <Seg label="Batching" value={mode} onChange={setM} options={[{ v: 'one', l: 'One at a time' }, { v: 'static', l: 'Simple' }, { v: 'continuous', l: 'Continuous' }]} />
        <Slider label="Longest answer allowed" value={ans} min={500} max={12000} step={500} onChange={setA} fmt={(v) => `${fmtN(v)} tokens`} hint="Memory is reserved for it, in addition to a prompt of 2,000 tokens." />
      </>}
      stats={<><Stat label="All 24 finished after" value={`${show.steps} steps`} tone={show.steps < 120 ? 'ok' : show.steps < 250 ? 'warn' : 'bad'} /><Stat label="Average wait to start" value={`${Math.round(show.wait)} steps`} /><Stat label="Tokens per step" value={(show.tokens / show.steps).toFixed(1)} sub="of 8 possible" /></>}
      note="Example: a 24 GB card, 16 GB of it used by the model, 0.2 MB per token in the cache. The picture shows only the first 8 places. Modern servers hand out this memory in small pages as answers grow, instead of reserving the maximum."
    />
  );
}

export function RecommenderDemo() {
  const [cand, setC] = useState(false); const [keep, setK] = useState(400); const [eps, setE] = useState(0); const [rounds, setR] = useState(100); const q = useMemo(() => (cand ? M.funnel(keep) : 1), [cand, keep]); const ms = cand ? 20 + keep * 0.06 : 100e6 * 0.06; const x = useMemo(() => M.explore({ rounds, eps: eps / 100 }), [rounds, eps]); const max = Math.max(...x.shown); const topics = x.shown.filter((n) => n > 0).length;
  return (
    <Demo
      stage={<>
        <h4 className="pb-h4">The funnel</h4>
        <div className="pb-cap"><div className="pb-card slim"><b>🎬 100M</b><small>videos</small></div><div className="pb-link">{cand ? 'rough, 20 ms →' : '→'}</div>{cand && <><div className="pb-card slim"><b>{fmtN(keep)}</b><small>candidates</small></div><div className="pb-link">exact, {fmtMs(keep * 0.06)} →</div></>}<div className={`pb-card slim ${cand ? '' : 'danger'}`}><b>10</b><small>shown</small></div></div>
        <p className={`pb-verdict ${ms < 300 ? 'ok' : 'bad'}`}>{ms < 300 ? `Ready in ${Math.round(ms)} ms. ${Math.round(q * 10)} of the 10 best videos are still in the list.` : `Ready in ${Math.round(ms / 60000)} minutes. The user has left.`}</p>
        <h4 className="pb-h4">What this user was shown ({rounds} videos)</h4>
        {M.TOPICS.map(([t, p], i) => <Meter key={t} label={`${t} — really likes ${Math.round(p * 100)}%`} right={x.shown[i]} value={x.shown[i]} max={max} tone={p === 0.8 ? 'ok' : 'warn'} />)}
        <LineChart series={[{ label: 'liked so far', data: x.hist, color: '#3ddc84', area: true }]} yMax={1} yFmt={(v) => `${Math.round(v * 100)}%`} xLabel="share of liked videos over time" />
      </>}
      controls={<>
        <Check label="Candidate generation" checked={cand} onChange={setC} />
        <Slider label="Candidates to keep" value={keep} min={20} max={2000} step={20} onChange={setK} disabled={!cand} />
        <Slider label="Exploration" value={eps} min={0} max={50} step={5} onChange={setE} fmt={(v) => `${v}%`} hint="Share of videos chosen at random." />
        <Slider label="Videos shown" value={rounds} min={20} max={500} step={20} onChange={setR} />
      </>}
      stats={<><Stat label="Time" value={ms > 60000 ? `${Math.round(ms / 60000)} min` : `${Math.round(ms)} ms`} tone={ms < 300 ? 'ok' : 'bad'} /><Stat label="Topics tried" value={`${topics} of 6`} tone={topics < 3 ? 'bad' : 'ok'} /><Stat label="Videos liked" value={`${Math.round(x.rate * 100)}%`} tone={x.rate > 0.55 ? 'ok' : 'warn'} /></>}
      note="This user loves space, but their first video was about football. Without exploration the system never finds out. The funnel quality is measured on 20,000 simulated videos."
    />
  );
}
