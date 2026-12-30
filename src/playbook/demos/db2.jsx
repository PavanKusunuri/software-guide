import { useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Demo, Slider, Seg, Btn, Stat, Meter, Check, LineChart, Legend, clamp, sum, fmtN, fmtMs, fmtH } from '../ui.jsx';

/* =====================================================================
   12 · Sharding
   ===================================================================== */
const K = 240;
const COLORS = ['#ff7a59', '#4cc9f0', '#3ddc84', '#f5c542', '#b57bff', '#ff5fa2', '#7ee0d0', '#9aa4b8'];
const hash = (x) => { let h = x | 0; h = Math.imul(h ^ (h >>> 16), 0x45d9f3b); h = Math.imul(h ^ (h >>> 16), 0x45d9f3b); return (h ^ (h >>> 16)) >>> 0; };
const ringFor = (n) => { const pts = []; for (let s = 0; s < n; s++) for (let v = 0; v < 24; v++) pts.push({ h: hash(s * 7919 + v * 104729 + 13), s }); return pts.sort((a, b) => a.h - b.h); };
function assignAll(strategy, n) {
  const ring = strategy === 'ring' ? ringFor(n) : null;
  return Array.from({ length: K }, (_, i) => {
    const id = i + 1;
    if (strategy === 'range') return Math.min(n - 1, Math.floor((id - 1) / (K / n)));
    if (strategy === 'mod') return hash(id) % n;
    const h = hash(id * 31 + 7);
    return (ring.find((p) => p.h >= h) || ring[0]).s;
  });
}
const weights = (recent, celeb) => {
  const w = Array.from({ length: K }, (_, i) => (recent ? 1 + 8 * ((i + 1) / K) ** 3 : 1));
  if (celeb) w[76] = sum(w) * 0.5;
  return w;
};
const STRATS = [
  { v: 'range', l: 'Range', t: 'ids 1–30 → shard A, 31–60 → shard B…' },
  { v: 'mod', l: 'Hash mod N', t: 'shard = hash(id) % N' },
  { v: 'ring', l: 'Consistent hashing', t: 'keys and shards share a hash ring' },
];

export function ShardingDemo() {
  const [strat, setStrat] = useState('range');
  const [n, setN] = useState(4);
  const [recent, setRecent] = useState(true);
  const [celeb, setCeleb] = useState(false);
  const [moved, setMoved] = useState(null);
  const timer = useRef(null);

  const A = useMemo(() => assignAll(strat, n), [strat, n]);
  const W = useMemo(() => weights(recent, celeb), [recent, celeb]);
  const stat = (a, nn) => {
    const keys = Array(nn).fill(0); const load = Array(nn).fill(0);
    a.forEach((s, i) => { keys[s] += 1; load[s] += W[i]; });
    const avg = sum(load) / nn;
    return { keys, load, imb: Math.max(...load) / avg, tot: sum(load) };
  };
  const cur = stat(A, n);
  const compare = STRATS.map((s) => {
    const a = assignAll(s.v, n); const b = assignAll(s.v, n + 1);
    return { ...s, movedPct: (a.filter((x, i) => x !== b[i]).length / K) * 100, imb: stat(a, n).imb };
  });

  const addShard = () => {
    if (n >= 8) return;
    const b = assignAll(strat, n + 1);
    setMoved(new Set(A.map((x, i) => (x !== b[i] ? i : -1)).filter((i) => i >= 0)));
    setN(n + 1);
    clearTimeout(timer.current); timer.current = setTimeout(() => setMoved(null), 2600);
  };

  return (
    <Demo
      stage={
        <>
          <Seg label="How do we decide which shard owns a user?" value={strat} onChange={(v) => { setStrat(v); setMoved(null); }} options={STRATS} />
          <div className="pb-dots" aria-label="user ids coloured by owning shard">
            {A.map((s, i) => <i key={i} className={moved?.has(i) ? 'moved' : ''} style={{ background: COLORS[s] }} title={`user #${i + 1} → shard ${String.fromCharCode(65 + s)}`} />)}
          </div>
          <p className="pb-hintline">240 users (id 1 → 240, oldest → newest). Each dot is coloured by the shard that stores it.{moved && <b> ✨ {moved.size} users ({Math.round((moved.size / K) * 100)}%) had to move to a new shard.</b>}</p>
          <div className="pb-shards">
            {cur.keys.map((k, s) => (
              <div key={s} className="pb-shard">
                <b style={{ color: COLORS[s] }}>Shard {String.fromCharCode(65 + s)}</b>
                <Meter value={k} max={K / n * 2} tone="info" right={`${k} users`} />
                <Meter value={cur.load[s]} max={(cur.tot / n) * 2} tone={cur.load[s] > (cur.tot / n) * 1.6 ? 'bad' : cur.load[s] > (cur.tot / n) * 1.25 ? 'warn' : 'ok'} right={`${Math.round((cur.load[s] / cur.tot) * 100)}% of traffic`} />
              </div>
            ))}
          </div>
          <table className="pb-table">
            <thead><tr><th>Strategy</th><th>Hot-spot (busiest ÷ average)</th><th>Users moved if you add shard #{n + 1}</th></tr></thead>
            <tbody>{compare.map((c) => <tr key={c.v} className={c.v === strat ? 'on' : ''}><td>{c.l}</td><td className={c.imb > 1.5 ? 'bad' : 'ok'}>{c.imb.toFixed(2)}×</td><td className={c.movedPct > 50 ? 'bad' : 'ok'}>{Math.round(c.movedPct)}%</td></tr>)}</tbody>
          </table>
        </>
      }
      controls={
        <>
          <Slider label="Number of shards" value={n} min={2} max={8} onChange={(v) => { setN(v); setMoved(null); }} />
          <Btn tone="primary" onClick={addShard} disabled={n >= 8}>➕ Add a shard (and see who moves)</Btn>
          <Check label="Recent users are the most active" checked={recent} onChange={setRecent} hint="Typical: new accounts generate most traffic." />
          <Check label="One celebrity account (#77)" checked={celeb} onChange={setCeleb} hint="Half of all traffic hits a single key." />
        </>
      }
      stats={
        <>
          <Stat label="Busiest shard" value={`${cur.imb.toFixed(2)}× average`} tone={cur.imb > 1.6 ? 'bad' : cur.imb > 1.25 ? 'warn' : 'ok'} sub={cur.imb > 1.6 ? 'a hot shard limits the whole system' : 'well balanced'} />
          <Stat label="Re-shard cost (this strategy)" value={`${Math.round(compare.find((c) => c.v === strat).movedPct)}% moves`} tone={compare.find((c) => c.v === strat).movedPct > 50 ? 'bad' : 'ok'} sub="when adding one shard" />
        </>
      }
      note="Range sharding keeps neighbours together (great for range scans) but piles new traffic on the newest shard. Hash mod N spreads evenly but reshuffles almost everything when N changes. Consistent hashing moves only ≈1/N of keys. And no scheme fixes one celebrity key — that needs caching or splitting the key."
    />
  );
}

/* =====================================================================
   13 · Pagination + limits
   ===================================================================== */
const bytes = (b) => (b >= 1e9 ? `${(b / 1e9).toFixed(1)} GB` : b >= 1e6 ? `${(b / 1e6).toFixed(1)} MB` : `${Math.round(b / 1e3)} KB`);
const PAGE = 4;

export function PaginationDemo() {
  const [exp, setExp] = useState(6);
  const [size, setSize] = useState(20);
  const [pexp, setPexp] = useState(3);
  const N = 10 ** exp;
  const maxPage = Math.ceil(N / size);
  const page = Math.min(maxPage, Math.round(10 ** pexp));
  const offset = (page - 1) * size;
  const tOff = (o) => (o + size) * 0.0003 + 0.3;
  const tKey = 0.3 + size * 0.002;

  const curve = useMemo(() => {
    const pts = Array.from({ length: 40 }, (_, i) => Math.max(1, Math.round(maxPage ** (i / 39))));
    return { off: pts.map((p) => tOff((p - 1) * size)), key: pts.map(() => tKey) };
  }, [maxPage, size]); // eslint-disable-line

  // feed drift mini-demo
  const [items, setItems] = useState(Array.from({ length: 14 }, (_, i) => 14 - i));
  const [off, setOff] = useState({ pages: [items.slice(0, PAGE)], pg: 0 });
  const [key, setKey] = useState({ pages: [items.slice(0, PAGE)], cur: items[PAGE - 1] });
  const maxId = useRef(14);
  const next = () => {
    const pg = off.pg + 1;
    setOff({ pages: [...off.pages, items.slice(pg * PAGE, pg * PAGE + PAGE)], pg });
    const p = items.filter((i) => i < key.cur).slice(0, PAGE);
    setKey({ pages: [...key.pages, p], cur: p.length ? p[p.length - 1] : key.cur });
  };
  const newPost = () => { maxId.current += 1; setItems((it) => [maxId.current, ...it]); };
  const resetFeed = () => { const it = Array.from({ length: 14 }, (_, i) => 14 - i); maxId.current = 14; setItems(it); setOff({ pages: [it.slice(0, PAGE)], pg: 0 }); setKey({ pages: [it.slice(0, PAGE)], cur: it[PAGE - 1] }); };
  const seen = (pages) => { const c = {}; pages.flat().forEach((x) => { c[x] = (c[x] || 0) + 1; }); return c; };
  const dupO = seen(off.pages); const dupK = seen(key.pages);
  const nDupO = Object.values(dupO).filter((c) => c > 1).length;
  const nDupK = Object.values(dupK).filter((c) => c > 1).length;

  return (
    <Demo
      stage={
        <>
          <h4 className="pb-h4">① What does deep paging cost?</h4>
          <pre className="pb-code sqlcode">{`-- OFFSET: DB reads and throws away ${fmtN(offset)} rows first
SELECT * FROM posts ORDER BY id DESC
LIMIT ${size} OFFSET ${fmtN(offset)};

-- KEYSET: jump straight there using the index
SELECT * FROM posts WHERE id < :last_seen_id
ORDER BY id DESC LIMIT ${size};`}</pre>
          <Legend items={[{ label: 'OFFSET / LIMIT', color: '#ff7a59' }, { label: 'Keyset (cursor)', color: '#3ddc84' }]} />
          <LineChart h={120} xMax={40} yFmt={(v) => fmtMs(v)} series={[{ label: 'off', data: curve.off, color: '#ff7a59', area: true }, { label: 'key', data: curve.key, color: '#3ddc84', width: 2.5 }]} xLabel="page number (log scale) →" />
          <h4 className="pb-h4">② What happens when new data arrives while paging?</h4>
          <div className="pb-feeds">
            {[['OFFSET', off.pages, dupO, nDupO], ['Keyset', key.pages, dupK, nDupK]].map(([name, pages, dup, nd]) => (
              <div key={name} className="pb-feed">
                <b>{name} {nd > 0 ? <em className="bad">· {nd} duplicate{nd > 1 ? 's' : ''}!</em> : <em className="ok">· consistent</em>}</b>
                {pages.map((p, pi) => (
                  <div key={pi} className="pb-page"><small>page {pi + 1}</small>{p.map((id) => <span key={id} className={dup[id] > 1 ? 'dup' : ''}>post #{id}</span>)}</div>
                ))}
              </div>
            ))}
          </div>
          <div className="pb-row"><Btn onClick={next}>📄 Load next page</Btn><Btn onClick={newPost}>✨ New post arrives</Btn><Btn small onClick={resetFeed}>↺ Reset</Btn></div>
        </>
      }
      controls={
        <>
          <Slider label="Table size" value={exp} min={4} max={8} onChange={setExp} fmt={() => `${fmtN(N)} rows`} />
          <Slider label="Page size (LIMIT)" value={size} min={5} max={200} step={5} onChange={setSize} />
          <Slider label="How deep the user scrolls" value={pexp} min={0} max={5} step={0.1} onChange={setPexp} fmt={() => `page ${fmtN(page)}`} />
          <p className="pb-flag">Tip for ②: click <b>Load next page</b> once, then <b>New post arrives</b>, then <b>Load next page</b> again.</p>
        </>
      }
      stats={
        <>
          <Stat label="OFFSET reads" value={`${fmtN(offset + size)} rows`} sub={fmtMs(tOff(offset))} tone={offset > 100000 ? 'bad' : 'ok'} />
          <Stat label="Keyset reads" value={`${size} rows`} sub={fmtMs(tKey)} tone="ok" />
          <Stat label="No LIMIT at all?" value={bytes(N * 500)} sub={`vs ${bytes(size * 500)} with a limit`} tone="bad" />
        </>
      }
      note="Always cap the page size on the server (e.g. max 100) — never trust the client. OFFSET is fine for small tables and 'page 1…10' UIs; use keyset/cursor pagination for feeds, exports and anything that scrolls deep."
    />
  );
}

/* =====================================================================
   14 · Backup + failover
   ===================================================================== */
const STRAT = [
  { v: 'snap', t: '📸 Nightly snapshot only', d: 'One full backup at 02:00' },
  { v: 'pitr', t: '📼 Snapshot + WAL archive (PITR)', d: 'Nightly + transaction log shipped every 5 min' },
  { v: 'standby', t: '🛡️ Hot standby only', d: 'Replica that auto-promotes' },
  { v: 'both', t: '🏆 Standby + PITR backups', d: 'What production systems run' },
];
function evaluate(s, type, tH, size, drill) {
  const restore = size / 250;
  const detect = type === 'hw' ? 0.1 : 0.4;
  const snapAgo = tH >= 2 ? tH - 2 : tH + 22;
  const extra = drill ? 0 : 3;
  const pitr = { loss: type === 'hw' ? 5 / 60 : detect, down: detect + restore + snapAgo * 0.08 + extra };
  if (s === 'snap') return { loss: snapAgo, down: detect + restore + extra };
  if (s === 'pitr') return pitr;
  const sb = { loss: 2 / 3600, down: 1 / 60 };
  if (type === 'hw') return sb;
  return s === 'standby' ? { loss: null, down: null } : pitr;
}
const tm = (h) => `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.round((h % 1) * 60)).padStart(2, '0')}`;

export function BackupDemo() {
  const [type, setType] = useState('hw');
  const [tH, setTH] = useState(14.5);
  const [size, setSize] = useState(500);
  const [drill, setDrill] = useState(true);
  const [sel, setSel] = useState('pitr');
  const res = Object.fromEntries(STRAT.map((s) => [s.v, evaluate(s.v, type, tH, size, drill)]));
  const R = res[sel];
  const X = (h) => 20 + (h / 24) * 680;
  const lossStart = R.loss == null ? 0 : Math.max(0, tH - R.loss);
  const useWal = sel === 'pitr' || sel === 'both';
  // Rewinding to just before a mistake discards what was written after it.
  const after = type === 'human' && useWal;

  return (
    <Demo
      stage={
        <>
          <svg viewBox="0 0 720 120" className="pb-svg" role="img" aria-label="timeline of a day">
            <rect x={20} y={50} width={680} height={22} rx={6} className="tl-bar" />
            {Array.from({ length: 25 }, (_, h) => <g key={h}><line x1={X(h)} x2={X(h)} y1={72} y2={h % 6 === 0 ? 82 : 77} className="tl-tick" />{h % 6 === 0 && <text x={X(h)} y={96} textAnchor="middle" className="tick">{String(h).padStart(2, '0')}:00</text>}</g>)}
            {useWal && Array.from({ length: 96 }, (_, i) => i / 4).filter((h) => h <= tH).map((h) => <line key={h} x1={X(h)} x2={X(h)} y1={52} y2={70} className="tl-wal" />)}
            {R.loss != null && <rect x={after ? X(tH) : X(lossStart)} y={46} width={Math.max(2, after ? X(Math.min(24, tH + R.loss)) - X(tH) : X(tH) - X(lossStart))} height={30} className="tl-loss" />}
            <g><line x1={X(2)} x2={X(2)} y1={28} y2={76} className="tl-snap" /><text x={X(2) + 4} y={26} className="tick" fill="#4cc9f0">📸 02:00 snapshot</text></g>
            <g><line x1={X(tH)} x2={X(tH)} y1={20} y2={80} className="tl-crash" /><text x={X(tH)} y={14} textAnchor="middle" className="tick" fill="#ff3b4e">{type === 'hw' ? '💥 disk dies' : '🧑‍💻 DROP TABLE'} {tm(tH)}</text></g>
          </svg>
          <p className="pb-hintline">{R.loss == null ? '☠️ The replica applied the DROP TABLE within a second, so the table is gone there too. With no backups there is nothing to restore.' : after ? <>Red zone = writes made after the mistake. Rewinding the whole database to just before it loses them: <b>{fmtH(R.loss)}</b> of customer data.</> : <>Red zone = data written since the last recoverable point: <b>{fmtH(R.loss)}</b> of customer data gone for good.</>}</p>
          <div className="pb-strats">
            {STRAT.map((s) => {
              const r = res[s.v];
              return (
                <button key={s.v} className={`pb-strat ${sel === s.v ? 'on' : ''}`} onClick={() => setSel(s.v)}>
                  <b>{s.t}</b><small>{s.d}</small>
                  <div className="pb-kv">
                    <span>Data lost (RPO)</span><b className={r.loss == null || r.loss > 1 ? 'bad' : r.loss > 0.1 ? 'warn' : 'ok'}>{r.loss == null ? 'EVERYTHING' : fmtH(r.loss)}</b>
                    <span>Downtime (RTO)</span><b className={r.down == null || r.down > 2 ? 'bad' : r.down > 0.3 ? 'warn' : 'ok'}>{r.down == null ? 'unrecoverable' : fmtH(r.down)}</b>
                  </div>
                </button>
              );
            })}
          </div>
        </>
      }
      controls={
        <>
          <Seg label="What goes wrong?" value={type} onChange={setType} options={[{ v: 'hw', l: '💽 Hardware dies' }, { v: 'human', l: '🧑‍💻 Human error' }]} />
          <Slider label="When it happens" value={tH} min={0} max={24} step={0.25} onChange={setTH} fmt={tm} />
          <Slider label="Database size" value={size} min={10} max={5000} step={10} onChange={setSize} fmt={(v) => `${fmtN(v)} GB`} hint="Restore speed ≈ 250 GB/hour." />
          <Check label="We rehearse restores regularly" checked={drill} onChange={setDrill} hint="Untested backups often fail when needed: +3 h of firefighting." />
        </>
      }
      stats={
        <>
          <Stat label="RPO — data you can lose" value={R.loss == null ? 'everything' : fmtH(R.loss)} tone={R.loss == null || R.loss > 1 ? 'bad' : 'ok'} sub="Recovery Point Objective" />
          <Stat label="RTO — time to recover" value={R.down == null ? '∞' : fmtH(R.down)} tone={R.down == null || R.down > 2 ? 'bad' : 'ok'} sub="Recovery Time Objective" />
        </>
      }
      note="Replication ≠ backup. A replica protects against hardware failure (fast failover, tiny loss) but faithfully copies your mistakes. Backups with point-in-time recovery protect against mistakes and corruption but restore slowly. Real systems use both — and test the restore."
    />
  );
}
