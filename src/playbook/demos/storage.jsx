import { useMemo, useState } from 'react';
import { Demo, Slider, Seg, Check, Btn, Stat, Meter, Log } from '../ui.jsx';
import * as M from './models.js';

const pct = (x, d = 0) => `${(x * 100).toFixed(d)}%`;
const COL = ['#4cc9f0', '#ff7a59', '#3ddc84', '#b57bff', '#f5c542', '#ff6fae', '#7aa2ff', '#9be15d'];

/* 48 */
export function PickDbDemo() {
  const [shape, setS] = useState('tables'); const [scale, setC] = useState('normal'); const [atomic, setA] = useState(true); const [flexible, setF] = useState(true);
  const r = M.pickDb({ shape, scale, atomic, flexible }); const top = r[0][0];
  const eg = { Relational: 'PostgreSQL, MySQL', Document: 'MongoDB', 'Key-value': 'DynamoDB, Redis', 'Wide-column': 'Cassandra, Bigtable', Graph: 'Neo4j', 'Time-series': 'TimescaleDB, InfluxDB' };
  return (
    <Demo
      stage={r.map(([k, v]) => <Meter key={k} label={`${k === top ? '🏆 ' : ''}${k} · ${eg[k]}`} right={v} value={v} max={Math.max(12, r[0][1])} tone={k === top ? 'ok' : 'info'} />)}
      controls={<>
        <Seg label="What does the data look like?" value={shape} onChange={setS} options={[{ v: 'tables', l: 'Things that relate' }, { v: 'nested', l: 'Nested objects' }, { v: 'key', l: 'One known key' }, { v: 'deep', l: 'Relationships many steps deep' }, { v: 'time', l: 'Measurements over time' }]} />
        <Seg label="How many writes?" value={scale} onChange={setC} options={[{ v: 'normal', l: 'One machine is enough' }, { v: 'huge', l: 'Millions per second' }]} />
        <Check label="Several records must change together" checked={atomic} onChange={setA} />
        <Check label="New questions will keep coming" checked={flexible} onChange={setF} hint="Reports, filters, admin pages." />
      </>}
      stats={<><Stat label="Good first choice" value={top} tone="ok" sub={eg[top]} /><Stat label="Runner-up" value={r[1][0]} sub={eg[r[1][0]]} /></>}
      note="The scores are a simple rule of thumb, not a benchmark. Try to find answers that make a different family win."
    />
  );
}

/* 49 */
export function NormalizeDemo() {
  const start = [['#1', 'Asha', 'Pune', 20], ['#2', 'Asha', 'Pune', 35], ['#3', 'Ben', 'Oslo', 15]];
  const [mode, setM] = useState('flat'); const [rows, setR] = useState(start); const [city, setC] = useState('Pune'); const [reads, setRd] = useState(20);
  const cities = new Set(rows.filter((r) => r[1] === 'Asha').map((r) => r[2])); const broken = mode === 'flat' && cities.size > 1;
  const w = { flat: reads * 1 + 3, norm: reads * 3 + 1, view: reads * 1 + 5 };
  const th = (h) => <tr>{h.map((x) => <th key={x}>{x}</th>)}</tr>;
  return (
    <Demo
      stage={<>
        {mode === 'flat' ? <table className="pb-table"><thead>{th(['order', 'customer', 'city', 'total'])}</thead><tbody>{rows.map((r) => <tr key={r[0]}>{r.map((c, i) => <td key={i} className={i === 2 && r[1] === 'Asha' && broken ? 'bad' : ''}>{c}</td>)}</tr>)}</tbody></table>
          : <div className="pb-two"><table className="pb-table"><thead>{th(['order', 'customer', 'total'])}</thead><tbody>{start.map((r) => <tr key={r[0]}><td>{r[0]}</td><td>→ {r[1] === 'Asha' ? 'c1' : 'c2'}</td><td>{r[3]}</td></tr>)}</tbody></table><table className="pb-table"><thead>{th(['id', 'name', 'city'])}</thead><tbody><tr><td>c1</td><td>Asha</td><td>{city}</td></tr><tr><td>c2</td><td>Ben</td><td>Oslo</td></tr></tbody></table></div>}
        <div className="pb-row">
          {mode === 'flat' ? <><Btn onClick={() => setR(rows.map((r, i) => (i === 0 ? [r[0], r[1], 'Delhi', r[3]] : r)))}>Asha moves house (update one row)</Btn><Btn onClick={() => setR(rows.map((r) => (r[1] === 'Asha' ? [r[0], r[1], 'Delhi', r[3]] : r)))}>Update every row</Btn></> : <Btn onClick={() => setC('Delhi')}>Asha moves house</Btn>}
          <Btn small onClick={() => { setR(start); setC('Pune'); }}>Reset</Btn>
        </div>
        <p className={`pb-verdict ${broken ? 'bad' : 'ok'}`}>{broken ? 'Contradiction: Asha lives in two cities. Which one is right?' : mode === 'norm' ? 'The city is stored once, so it cannot contradict itself.' : 'Consistent so far.'}</p>
        <h4 className="pb-h4">Work per write cycle ({reads} reads for each write)</h4>
        {[['flat', 'Flat table'], ['norm', 'Normalised (reads join 3 lookups)'], ['view', 'Normalised + pre-computed copy']].map(([k, l]) => <Meter key={k} label={l} right={`${w[k]} units`} value={w[k]} max={Math.max(...Object.values(w))} tone={w[k] === Math.min(w.norm, w.view) ? 'ok' : 'info'} />)}
      </>}
      controls={<>
        <Seg label="Design" value={mode} onChange={setM} options={[{ v: 'flat', l: 'One flat table' }, { v: 'norm', l: 'Normalised' }]} />
        <Slider label="Reads per write" value={reads} min={1} max={100} onChange={setRd} />
      </>}
      stats={<><Stat label="Rows to change when Asha moves" value={mode === 'flat' ? 2 : 1} tone={mode === 'flat' ? 'warn' : 'ok'} /><Stat label="Cheapest safe design" value={w.norm < w.view ? 'Normalised' : 'With a copy'} sub={`at ${reads} reads per write`} /></>}
      note="The flat table looks cheap, but it is the one that can contradict itself. A controlled copy gives you fast reads and one clear source of truth."
    />
  );
}

/* 50 */
export function IsolationDemo() {
  const [sc, setSc] = useState('lost'); const [mode, setM] = useState('rc'); const [i, setI] = useState(0);
  const S = M.ISOLATION[sc]; const run = S[mode]; const end = i >= run.steps.length; const reset = () => setI(0);
  return (
    <Demo
      stage={<>
        <p className="pb-hintline"><b>{S.title}</b></p>
        <div className="pb-two">{['A', 'B'].map((who) => <div key={who} className="pb-card slim"><b>Transaction {who}</b><ul className="pb-log">{run.steps.slice(0, i).map(([w, t], k) => (w === who ? <li key={k} className={t.includes('✗') || t.includes('⏳') ? 'warn' : t.includes('✓') ? 'ok' : ''}>{k + 1}. {t}</li> : <li key={k} style={{ opacity: 0.15 }}>{k + 1}.</li>))}</ul></div>)}</div>
        <div className="pb-row"><Btn tone="primary" onClick={() => setI(i + 1)} disabled={end}>Next step</Btn><Btn small onClick={reset}>Restart</Btn></div>
        {end && <p className={`pb-verdict ${run.bad ? 'bad' : 'ok'}`}>{run.bad ? `💥 ${run.bad}` : `✅ Correct: ${S.ok}.`}</p>}
      </>}
      controls={<>
        <Seg label="Story" value={sc} onChange={(v) => { setSc(v); reset(); }} options={[{ v: 'lost', l: 'Lost update' }, { v: 'skew', l: 'Write skew' }]} />
        <Seg label="Protection" value={mode} onChange={(v) => { setM(v); reset(); }} options={[{ v: 'rc', l: 'Read committed' }, { v: 'snap', l: 'Snapshot' }, { v: 'lock', l: 'FOR UPDATE' }, { v: 'ser', l: 'Serializable' }]} />
      </>}
      stats={<><Stat label="Step" value={`${i} / ${run.steps.length}`} /><Stat label="Result" value={!end ? '…' : run.bad ? 'broken' : 'correct'} tone={!end ? '' : run.bad ? 'bad' : 'ok'} /></>}
      note="This follows PostgreSQL, where “snapshot” is called repeatable read. Other databases may differ in the details."
    />
  );
}

/* 51 */
export function LsmDemo() {
  const [s, setS] = useState(M.lsmNew); const [msg, setMsg] = useState(null); const say = (text, tone) => setMsg([{ id: Date.now(), text, tone }]);
  const entries = Object.keys(s.mem).length + s.files.reduce((a, f) => a + Object.keys(f).length, 0); const live = new Set([...Object.keys(s.mem), ...s.files.flatMap((f) => Object.keys(f))]).size;
  const put = (k) => { const n = M.lsmPut(s, k); setS(n); say(n.files.length > s.files.length ? `Wrote ${k}=${n.v}. Memtable full: flushed to disk as a sorted file.` : `Wrote ${k}=${n.v}: one append to the log, one update in memory.`, 'ok'); };
  const get = (k) => { const g = M.lsmGet(s, k); say(g.v ? `Read ${k} → ${g.v}, found in ${g.where} after checking ${g.checked} place${g.checked > 1 ? 's' : ''}.` : `${k} does not exist; all ${g.checked} places were checked.`, g.checked > 3 ? 'warn' : 'ok'); };
  const show = (o) => Object.keys(o).sort().map((k) => <span key={k} className="pb-pill">{k}={o[k]}</span>);
  return (
    <Demo
      stage={<>
        <div className="pb-card slim"><b>📜 Log on disk (WAL)</b><div className="pb-row tight">{s.wal.length ? s.wal.map(([k, v], i) => <span key={i} className="pb-pill">{k}={v}</span>) : <small className="pb-dim">empty</small>}</div></div>
        <div className="pb-card slim"><b>⚡ Memtable (memory, max {M.LSM_LIMIT})</b><div className="pb-row tight">{Object.keys(s.mem).length ? show(s.mem) : <small className="pb-dim">empty</small>}</div></div>
        {s.files.map((f, i) => <div key={i} className="pb-card slim"><b>💽 SSTable {s.files.length - i}{i === 0 && s.files.length > 1 ? ' (newest)' : ''}</b><div className="pb-row tight">{show(f)}</div></div>)}
        <Log items={msg || []} />
      </>}
      controls={<>
        <div className="pb-ctl"><div className="pb-ctl-head"><span>Write a new value for</span></div><div className="pb-row">{['a', 'b', 'c', 'd', 'e', 'f'].map((k) => <Btn small key={k} onClick={() => put(k)}>{k}</Btn>)}</div></div>
        <div className="pb-ctl"><div className="pb-ctl-head"><span>Read</span></div><div className="pb-row">{['a', 'b', 'c', 'd', 'e', 'f'].map((k) => <Btn small key={k} onClick={() => get(k)}>{k}</Btn>)}</div></div>
        <Btn onClick={() => { setS(M.lsmCompact(s)); say('Compacted: one sorted file, old versions removed.', 'ok'); }} disabled={s.files.length < 2}>Compact</Btn>
        <Btn tone="danger" onClick={() => { setS(M.lsmCrash(s)); say(`Crash! Memory was wiped, then rebuilt from ${s.wal.length} log entries. Nothing lost.`, 'ok'); }}>💥 Crash and restart</Btn>
        <Btn small onClick={() => { setS(M.lsmNew()); setMsg(null); }}>Reset</Btn>
      </>}
      stats={<><Stat label="Files a read may check" value={s.files.length + 1} tone={s.files.length > 2 ? 'warn' : 'ok'} /><Stat label="Outdated versions stored" value={entries - live} tone={entries - live > 2 ? 'warn' : 'ok'} /><Stat label="Random disk writes" value="0" tone="ok" sub="everything is appended" /></>}
      note="A B-tree would change one page in place for each write: no cleaning up and fast reads, but a random disk write every time."
    />
  );
}

/* 52 */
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

/* 53 */
export function RingDemo() {
  const [n, setN] = useState(4); const [vn, setV] = useState(1); const [last, setLast] = useState(null);
  const names = (k) => Array.from({ length: k }, (_, i) => `S${i + 1}`);
  const pts = useMemo(() => M.ring(names(n), vn), [n, vn]);
  const load = useMemo(() => { const c = Object.fromEntries(names(n).map((s) => [s, 0])); M.KEYS.forEach((k) => { c[M.ringOwner(pts, k)] += 1; }); return c; }, [pts, n]);
  const change = (d) => { const to = n + d; const np = M.ring(names(to), vn); setLast({ d, ring: M.moved((k) => M.ringOwner(pts, k), (k) => M.ringOwner(np, k)), mod: M.moved((k) => M.hash32(k) % n, (k) => M.hash32(k) % to) }); setN(to); };
  const avg = M.KEYS.length / n; const worst = Math.max(...Object.values(load)) / avg;
  const at = (h, r) => { const a = (h / 2 ** 32) * Math.PI * 2 - Math.PI / 2; return [150 + r * Math.cos(a), 150 + r * Math.sin(a)]; };
  const arcs = pts.map(([h, s], i) => { const from = i ? pts[i - 1][0] : pts[pts.length - 1][0] - 2 ** 32; const big = h - from > 2 ** 31 ? 1 : 0; const [x1, y1] = at(from, 118); const [x2, y2] = at(h, 118); return <path key={i} d={pts.length === 1 ? 'M150,32A118,118 0 1 1 149.9,32' : `M${x1},${y1}A118,118 0 ${big} 1 ${x2},${y2}`} fill="none" stroke={COL[(+s.slice(1) - 1) % 8]} strokeWidth="20" />; });
  return (
    <Demo
      stage={<div className="pb-two">
        <svg className="pb-svg" viewBox="0 0 300 300" role="img" aria-label="Hash ring coloured by owning server">{arcs}{vn <= 10 && pts.map(([h, s], i) => { const [x, y] = at(h, 118); return <circle key={i} cx={x} cy={y} r="6" fill="#0a0c16" stroke={COL[(+s.slice(1) - 1) % 8]} strokeWidth="3" />; })}<text x="150" y="147" textAnchor="middle" className="cdn-t">5,000 keys</text><text x="150" y="163" textAnchor="middle" className="cdn-s">owner = next dot clockwise</text></svg>
        <div className="pb-col">{Object.entries(load).map(([s, c], i) => <div key={s}><div className="pb-meter-head"><span style={{ color: COL[i % 8] }}>■ {s}</span><span>{pct(c / M.KEYS.length)}</span></div><div className="pb-meter-track"><i style={{ width: `${Math.min(100, (c / avg) * 40)}%`, background: COL[i % 8] }} /></div></div>)}</div>
      </div>}
      controls={<>
        <Slider label="Virtual nodes per server" value={vn} min={1} max={200} onChange={(v) => { setV(v); setLast(null); }} />
        <div className="pb-row"><Btn onClick={() => change(1)} disabled={n >= 8}>+ Add server</Btn><Btn onClick={() => change(-1)} disabled={n <= 2}>− Remove S{n}</Btn></div>
      </>}
      stats={<>
        <Stat label="Busiest server" value={`${worst.toFixed(2)}×`} sub="of a fair share" tone={worst > 1.5 ? 'bad' : worst > 1.2 ? 'warn' : 'ok'} />
        <Stat label="Keys moved: ring" value={last ? pct(last.ring, 1) : '—'} tone="ok" sub={last ? 'after the last change' : 'add or remove a server'} />
        <Stat label="Keys moved: hash % N" value={last ? pct(last.mod, 1) : '—'} tone="bad" />
      </>}
      note="Every moved key is a cache miss, or data that must be copied over the network. That is why moving few keys matters so much."
    />
  );
}

/* 54 */
export function GeoDemo() {
  const [u, setU] = useState([25.8, 37]); const [r, setR] = useState(8); const [mode, setM] = useState('hash'); const [nb, setNb] = useState(false);
  const pts = useMemo(() => M.geoPoints(), []); const leaves = useMemo(() => M.quadtree(pts), [pts]);
  const all = M.near(pts, u, r); const q = mode === 'hash' ? M.geoSearch(pts, u, r, nb) : M.quadSearch(leaves, u, r); const miss = all.length - q.found.length;
  const cand = new Set(q.cand); const ok = new Set(q.found); const want = new Set(all);
  const click = (e) => { const b = e.currentTarget.getBoundingClientRect(); setU([((e.clientX - b.left) / b.width) * 100, ((e.clientY - b.top) / b.height) * 100]); };
  const cx = Math.floor(u[0] / M.GRID); const cy = Math.floor(u[1] / M.GRID); const k = nb ? 1 : 0;
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">Click anywhere to move yourself. <b>Green</b> = found, <b>red</b> = missed, white = checked but too far away.</p>
        <svg className="pb-svg" viewBox="0 0 100 100" onClick={click} style={{ cursor: 'crosshair', maxWidth: 520 }} role="img" aria-label="Map with places and search area">
          {mode === 'hash' ? Array.from({ length: 64 }, (_, i) => { const x = i % 8; const y = Math.floor(i / 8); const on = Math.abs(x - cx) <= k && Math.abs(y - cy) <= k; return <rect key={i} x={x * M.GRID} y={y * M.GRID} width={M.GRID} height={M.GRID} fill={on ? 'rgba(76,201,240,.18)' : 'none'} stroke="rgba(255,255,255,.14)" strokeWidth=".2" />; })
            : leaves.map(({ box: [x, y, s] }, i) => <rect key={i} x={x} y={y} width={s} height={s} fill={q.hit.some((h) => h.box[0] === x && h.box[1] === y && h.box[2] === s) ? 'rgba(76,201,240,.18)' : 'none'} stroke="rgba(255,255,255,.2)" strokeWidth=".2" />)}
          <circle cx={u[0]} cy={u[1]} r={r} fill="rgba(245,197,66,.1)" stroke="#f5c542" strokeWidth=".4" />
          {pts.map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r=".8" fill={ok.has(p) ? '#2ecc71' : want.has(p) ? '#ff3b4e' : cand.has(p) ? '#fff' : 'rgba(255,255,255,.28)'} />)}
          <circle cx={u[0]} cy={u[1]} r="1.4" fill="#f5c542" />
        </svg>
      </>}
      controls={<>
        <Seg label="Index" value={mode} onChange={setM} options={[{ v: 'hash', l: 'Geohash boxes' }, { v: 'quad', l: 'Quadtree' }]} />
        {mode === 'hash' && <Check label="Search the 8 neighbours too" checked={nb} onChange={setNb} />}
        <Slider label="Search radius" value={r} min={3} max={12} onChange={setR} />
      </>}
      stats={<>
        <Stat label="Found" value={`${q.found.length} of ${all.length}`} tone={miss ? 'bad' : 'ok'} sub={miss ? `${miss} missed across a border` : 'nothing missed'} />
        <Stat label="Places checked" value={q.cand.length} sub={`a full scan checks ${pts.length}`} tone="ok" />
      </>}
      note="The index only produces candidates. The exact distance is always calculated at the end, for a handful of places."
    />
  );
}

/* 55 */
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

/* 56 */
const M0 = { old: true, neu: false, writes: 'old', reads: 'old', filled: false };
export function MigrationDemo() {
  const [st, setSt] = useState(M0); const errs = M.migration(st);
  const done = st.neu && !st.old && !errs.length;
  const steps = [['1. Add the new column', { neu: true }, st.neu], ['2. Write to both columns', { writes: 'both' }, st.writes !== 'old'], ['3. Backfill old rows', { filled: true }, st.filled], ['4. Read the new column', { reads: 'new' }, st.reads === 'new'], ['5. Stop writing the old one', { writes: 'new' }, st.writes === 'new'], ['6. Drop the old column', { old: false }, !st.old]];
  return (
    <Demo
      stage={<>
        <div className="pb-cap"><div className="pb-card slim"><b>🖥️ App servers</b><small>read {st.reads === 'old' ? 'full_name' : 'display_name'}</small><small>write {{ old: 'full_name', both: 'both columns', new: 'display_name' }[st.writes]}</small></div><div className="pb-link">{errs.length ? '💥' : '✓'}</div><div className="pb-card slim"><b>🗄️ users table</b><div className="pb-row"><span className={`pb-pill ${st.old ? 'ok' : 'bad'}`}>full_name {st.old ? '' : '(gone)'}</span><span className={`pb-pill ${st.neu ? 'ok' : ''}`}>display_name {st.neu ? (st.filled ? '(filled)' : '(new rows only)') : '(does not exist)'}</span></div></div></div>
        <p className={`pb-verdict ${errs.length ? 'bad' : 'ok'}`}>{errs.length ? errs[0] : done ? '🎉 Finished. No user noticed anything.' : 'Everything works. Users notice nothing.'}</p>
      </>}
      controls={<>
        <div className="pb-col">{steps.map(([l, ch, on]) => <Btn small key={l} disabled={on || (ch.filled && !st.neu)} onClick={() => setSt({ ...st, ...ch })}>{on ? '✓ ' : ''}{l}</Btn>)}</div>
        <Btn tone="danger" onClick={() => setSt({ ...M0, old: false, neu: true, filled: true })}>Rename in one step</Btn>
        <Btn small onClick={() => setSt(M0)}>Start again</Btn>
      </>}
      stats={<><Stat label="Failing requests" value={!errs.length ? '0%' : errs[0].includes('Every request') ? '100%' : errs[0].includes('sign-up') ? 'all sign-ups' : 'wrong data'} tone={errs.length ? 'bad' : 'ok'} /><Stat label="Can you roll back?" value={st.old && st.writes !== 'new' ? 'yes, instantly' : 'not easily'} tone={st.old && st.writes !== 'new' ? 'ok' : 'warn'} /></>}
      note="The order matters more than the commands. Try the steps in a wrong order and see exactly which one hurts."
    />
  );
}
