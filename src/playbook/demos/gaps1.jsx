/* Simulators for tail latency, availability, cache policies and storage types. */
import { useMemo, useState } from 'react';
import { Demo, Slider, Seg, Check, Btn, Stat, Meter, Log } from '../ui.jsx';
import * as M from './gapModels.js';

const pct = (x, d = 0) => `${(x * 100).toFixed(d)}%`;

const LADDER = [['CPU cache (L1)', 0.5], ['Main memory', 100], ['Send 1 KB over 1 Gbps', 10e3], ['Read from SSD (random)', 100e3], ['Round trip in a data centre', 500e3], ['Read 1 MB from SSD', 1e6], ['Hard disk seek', 10e6], ['Round trip Europe ↔ California', 150e6]];
const nice = (ns) => (ns < 1e3 ? `${ns} ns` : ns < 1e6 ? `${ns / 1e3} µs` : `${ns / 1e6} ms`);
const human = (ns) => { const s = ns * 2; return s < 60 ? `${s} s` : s < 3600 ? `${Math.round(s / 60)} min` : s < 86400 ? `${Math.round(s / 3600)} h` : s < 86400 * 365 ? `${Math.round(s / 86400)} days` : `${(s / 86400 / 365).toFixed(1)} years`; };
export function LatencyDemo() {
  const [n, setN] = useState(60); const [p, setP] = useState(1); const [hedge, setHedge] = useState(false); const [hum, setHum] = useState(false);
  const slow = M.slowPages(p, n, hedge);
  return (
    <Demo
      stage={<>
        <h4 className="pb-h4">The speed ladder {hum && <span className="pb-dim small">if a CPU cache read took one second</span>}</h4>
        {LADDER.map(([l, ns]) => <Meter key={l} label={l} right={hum ? human(ns) : nice(ns)} value={Math.log10(ns * 4)} max={Math.log10(150e6 * 4)} tone={ns < 1e4 ? 'ok' : ns < 1e6 ? 'info' : ns < 1e8 ? 'warn' : 'bad'} />)}
        <Btn small onClick={() => setHum(!hum)}>{hum ? 'Show real time' : 'Show in human time'}</Btn>
        <h4 className="pb-h4">100 page views, each waiting for {n} parallel {n === 1 ? 'call' : 'calls'}</h4>
        <div className="pb-dots">{Array.from({ length: 100 }, (_, i) => <i key={i} style={{ background: i < Math.round(slow * 100) ? '#ff3b4e' : '#2ecc71' }} />)}</div>
      </>}
      controls={<>
        <Slider label="Parallel calls per page" value={n} min={1} max={100} onChange={setN} />
        <Slider label="Calls that are slow" value={p} min={0.1} max={5} step={0.1} onChange={setP} fmt={(v) => `${v}%`} />
        <Check label="Hedged requests" checked={hedge} onChange={setHedge} hint="Send a second copy when the first is late. Both must be slow to lose." />
      </>}
      stats={<>
        <Stat label="One call is slow" value={`${p}%`} />
        <Stat label="A page is slow" value={pct(slow, 1)} tone={slow > 0.3 ? 'bad' : slow > 0.05 ? 'warn' : 'ok'} />
        <Stat label="Extra traffic" value={hedge ? '≈ 5%' : '0%'} sub="if you hedge after the p95 time" />
      </>}
      note="The bars use a logarithmic scale: each step to the right is many times slower, not a little slower."
    />
  );
}

const PARTS = ['Load balancer', 'App', 'Cache', 'Database'];
export function AvailabilityDemo() {
  const [a, setA] = useState([99.9, 99.9, 99.9, 99.9]); const [c, setC] = useState([1, 1, 1, 1]); const [shared, setS] = useState(0);
  const each = PARTS.map((_, i) => M.parallel(a[i] / 100, c[i], shared / 100));
  const total = each.reduce((x, y) => x * y, 1); const h = M.downtime(total);
  const set = (arr, f, i, v) => f(arr.map((x, j) => (j === i ? v : x)));
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">A request needs <b>all four</b> parts. Copies of the same part back each other up.</p>
        <div className="pb-servers">
          {PARTS.map((p, i) => (
            <div key={p} className={`pb-server ${each[i] === Math.min(...each) && each[i] < 0.9995 ? 'slow' : ''}`}>
              <b>{p}</b>
              <select aria-label={`${p} availability`} value={a[i]} onChange={(e) => set(a, setA, i, Number(e.target.value))} style={{ font: 'inherit', background: '#12152a', color: 'inherit', borderRadius: 8, padding: 4 }}>{[99, 99.5, 99.9, 99.99].map((v) => <option key={v} value={v}>{v}%</option>)}</select>
              <div className="pb-stepper"><button aria-label={`Fewer ${p} copies`} onClick={() => set(c, setC, i, Math.max(1, c[i] - 1))}>−</button><b>{c[i]}×</b><button aria-label={`More ${p} copies`} onClick={() => set(c, setC, i, Math.min(4, c[i] + 1))}>+</button></div>
              <small>{(each[i] * 100).toFixed(4)}%</small>
            </div>
          ))}
        </div>
        <Meter label="Downtime per year" right={h < 1 ? `${Math.round(h * 60)} min` : `${h.toFixed(1)} h`} value={Math.log10(1 + h * 60)} max={Math.log10(1 + 200 * 60)} tone={h < 1 ? 'ok' : h < 10 ? 'warn' : 'bad'} />
      </>}
      controls={<>
        <Slider label="Failures that hit all copies" value={shared} min={0} max={50} onChange={setS} fmt={(v) => `${v}%`} hint="Bad deploys, power cuts, wrong configuration." />
        <Btn onClick={() => { setA([99.9, 99.9, 99.9, 99.9]); setC([1, 1, 1, 1]); setS(0); }}>Reset</Btn>
      </>}
      stats={<>
        <Stat label="Whole system" value={`${(total * 100).toFixed(3)}%`} tone={total > 0.9999 ? 'ok' : total > 0.999 ? 'warn' : 'bad'} />
        <Stat label="Downtime / year" value={h < 1 ? `${Math.round(h * 60)} min` : `${h.toFixed(1)} h`} />
        <Stat label="Downtime / month" value={`${Math.round((h * 60) / 12)} min`} />
      </>}
      note="A second copy of the weakest part usually buys more than making any single part better."
    />
  );
}

const EVICT = ['lru', 'lfu', 'fifo'];
export function CachePolicyDemo() {
  const [pol, setP] = useState('behind'); const [st, setSt] = useState({ v: 1, cache: 1, db: 1 }); const [log, setLog] = useState([]); const [kind, setK] = useState('scan');
  const rates = useMemo(() => { const w = M.workload(kind); return Object.fromEntries(EVICT.map((p) => [p, M.hitRate(p, w)])); }, [kind]); const best = Math.max(...Object.values(rates));
  const add = (text, tone) => setLog((l) => [{ id: Date.now() + Math.random(), text, tone }, ...l]);
  const cost = { through: 12, behind: 1, around: 10 }[pol];
  const write = () => { const v = st.v + 1; setSt({ v, cache: pol === 'around' ? null : v, db: pol === 'behind' ? st.db : v }); add(`Write v${v} confirmed after ${cost} ms`, 'ok'); };
  const crash = () => { const lost = st.v - st.db; setSt({ v: st.db, cache: null, db: st.db }); add(lost > 0 ? `Cache crashed: ${lost} confirmed write${lost > 1 ? 's' : ''} lost for ever!` : 'Cache crashed: nothing lost, the database has everything.', lost > 0 ? 'bad' : 'ok'); };
  return (
    <Demo
      stage={<>
        <h4 className="pb-h4">1. Writing</h4>
        <div className="pb-cap"><div className="pb-card slim"><b>⚡ Cache</b><small>{st.cache ? `v${st.cache}` : 'empty'}</small></div><div className="pb-link">{pol === 'through' ? 'both at once' : pol === 'behind' ? 'saved later' : 'cache skipped'}</div><div className={`pb-card slim ${st.db < st.v ? 'danger' : ''}`}><b>🗄️ Database</b><small>v{st.db}{st.db < st.v ? ` (behind by ${st.v - st.db})` : ''}</small></div></div>
        <div className="pb-row"><Btn tone="primary" onClick={write}>Write</Btn>{pol === 'behind' && <Btn onClick={() => { setSt({ ...st, db: st.v }); add('Batch saved to the database.', 'ok'); }} disabled={st.db === st.v}>Save the batch now</Btn>}<Btn onClick={() => { add(st.cache ? `Read v${st.cache} from the cache (1 ms)` : `Cache miss: read v${st.db} from the database (10 ms)`, st.cache ? 'ok' : 'warn'); setSt({ ...st, cache: st.cache || st.db }); }}>Read</Btn><Btn tone="danger" onClick={crash}>💥 Cache crashes</Btn></div>
        <Log items={log} max={4} />
        <h4 className="pb-h4">2. Throwing away: hit rate with room for 12 items</h4>
        {EVICT.map((p) => <Meter key={p} label={{ lru: 'LRU: drop the least recently used', lfu: 'LFU: drop the least often used', fifo: 'FIFO: drop the oldest' }[p]} right={pct(rates[p])} value={rates[p]} tone={rates[p] === best ? 'ok' : 'info'} />)}
      </>}
      controls={<>
        <Seg label="Write policy" value={pol} onChange={(v) => { setP(v); setSt({ v: 1, cache: 1, db: 1 }); setLog([]); }} options={[{ v: 'through', l: 'Write-through' }, { v: 'behind', l: 'Write-behind' }, { v: 'around', l: 'Write-around' }]} />
        <Seg label="Traffic for the eviction test" value={kind} onChange={setK} options={[{ v: 'scan', l: 'Favourites + a big scan' }, { v: 'trend', l: 'Trends change' }]} />
      </>}
      stats={<><Stat label="A write takes" value={`${cost} ms`} tone={cost < 5 ? 'ok' : 'warn'} /><Stat label="Can lose confirmed writes" value={pol === 'behind' ? 'yes' : 'no'} tone={pol === 'behind' ? 'bad' : 'ok'} /><Stat label="Best eviction here" value={EVICT.find((p) => rates[p] === best).toUpperCase()} tone="ok" /></>}
      note="There is no best policy, only one that fits your traffic. That is why Redis lets you choose."
    />
  );
}

export function StorageDemo() {
  const [k, setK] = useState('copies'); const [dead, setD] = useState([]); const s = M.SCHEMES[k]; const alive = s.n - dead.length; const ok = alive >= s.need;
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">Click a disk to break or replace it. {s.need === 1 ? 'Every disk holds a full copy.' : <>Any <b>{s.need}</b> of the {s.n} pieces are enough to rebuild the file.</>}</p>
        <div className="pb-cons" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(96px, 1fr))' }}>{Array.from({ length: s.n }, (_, i) => <button key={i} className={`pb-region ${dead.includes(i) ? 'dead' : 'hit'}`} style={{ font: 'inherit', color: 'inherit', cursor: 'pointer' }} onClick={() => setD(dead.includes(i) ? dead.filter((x) => x !== i) : [...dead, i])}><b>{dead.includes(i) ? '💥' : '💽'} {i + 1}</b><small>{dead.includes(i) ? 'broken' : s.need === 1 ? 'copy' : k === 'raid5' ? 'data + parity' : i < s.need ? 'data' : 'parity'}</small></button>)}</div>
        <p className={`pb-verdict ${ok ? (dead.length ? 'warn' : 'ok') : 'bad'}`}>{!ok ? 'Data lost: too many disks are broken.' : dead.length ? 'Still readable. Repair quickly, before another disk fails.' : 'All healthy.'}</p>
      </>}
      controls={<><Seg label="Protection" value={k} onChange={(v) => { setK(v); setD([]); }} options={Object.entries(M.SCHEMES).map(([v, x]) => ({ v, l: x.label }))} /><Btn small onClick={() => setD([])}>Replace all broken disks</Btn></>}
      stats={<><Stat label="Disk space for 1 TB" value={`${s.over.toFixed(2)} TB`} tone={s.over >= 3 ? 'warn' : 'ok'} /><Stat label="Survives" value={`${s.n - s.need} broken disk${s.n - s.need > 1 ? 's' : ''}`} /><Stat label="Reads needed for a repair" value={s.need === 1 ? '1 copy' : `${s.need} pieces`} sub={s.need > 1 ? 'slower, uses more network' : 'fast'} /></>}
      note="6 + 3 survives one more failure than three copies and needs half the space. The price is more work for every repair, so it suits big, rarely changed files."
    />
  );
}
