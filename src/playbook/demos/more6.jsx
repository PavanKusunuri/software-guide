import { useRef, useState } from 'react';
import { Demo, Slider, Seg, Check, Btn, Stat, Meter, Log, LineChart, useTick, sum } from '../ui.jsx';

/* 59 · Event sourcing */
export function EventSourcingDemo() {
  const [events, setEvents] = useState([{ type: 'Deposited', amount: 100 }]);
  const [cursor, setCursor] = useState(null);
  const [snap, setSnap] = useState(5);
  const [note, setNote] = useState('');
  const at = cursor === null ? events.length : Math.min(cursor, events.length);
  const fold = (n) => events.slice(0, n).reduce((b, e) => (e.type === 'Deposited' ? b + e.amount : b - e.amount), 0);
  const balance = fold(at);
  const lastSnap = snap ? Math.floor(at / snap) * snap : 0;
  const append = (type, amount) => {
    if (cursor !== null) { setNote('Go back to the latest event before appending — history is immutable.'); return; }
    if (type === 'Withdrawn' && fold(events.length) < amount) { setNote(`Command rejected: balance ${fold(events.length)} < ${amount}. No event written.`); return; }
    setNote(''); setEvents([...events, { type, amount }]);
  };
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">The <b>log</b> is the truth. Balance is <i>derived</i> by folding events — nothing is ever updated or deleted.</p>
        <div className="pb-row"><Btn onClick={() => append('Deposited', 50)}>＋ Deposit 50</Btn><Btn onClick={() => append('Withdrawn', 30)}>－ Withdraw 30</Btn><Btn onClick={() => append('Withdrawn', 500)}>－ Withdraw 500</Btn><Btn small onClick={() => { setEvents([{ type: 'Deposited', amount: 100 }]); setCursor(null); setNote(''); }}>↺ Reset</Btn></div>
        <div className="pb-ledger">{events.map((e, i) => (
          <span key={i} style={{ opacity: i < at ? 1 : 0.3 }}>{String(i + 1).padStart(2, '0')} · {e.type}({e.amount}){i + 1 === lastSnap && snap ? '  📸 snapshot' : ''}</span>
        ))}</div>
        {note && <p className="pb-note" style={{ color: '#f5c542' }}>{note}</p>}
      </>}
      controls={<>
        <Slider label="Replay up to event" value={at} min={0} max={events.length} onChange={(v) => setCursor(v === events.length ? null : v)} fmt={(v) => (v === events.length ? `${v} (latest)` : v)} hint="Time travel: state as of that moment." />
        <Slider label="Snapshot every N events" value={snap} min={0} max={10} onChange={setSnap} fmt={(v) => (v ? v : 'never')} />
      </>}
      stats={<>
        <Stat label={at === events.length ? 'Current balance' : `Balance at event ${at}`} value={`$${balance}`} tone={at === events.length ? 'ok' : 'warn'} />
        <Stat label="Events stored" value={events.length} />
        <Stat label="Events replayed to read" value={at - lastSnap} sub={snap ? 'from last snapshot' : 'from the start'} />
      </>}
      note="You can answer “what was the balance then?”, rebuild any read model by replaying, and audit every change. Corrections are new events — never edits."
    />
  );
}

/* 60 · Transactional outbox */
export function OutboxDemo() {
  const [mode, setMode] = useState('dual');
  const [crash, setCrash] = useState(20);
  const [fail, setFail] = useState(20);
  const [res, setRes] = useState(null);
  const run = () => {
    const N = 100; let lost = 0; let dup = 0;
    for (let i = 0; i < N; i += 1) {
      if (mode === 'dual') { if (Math.random() * 100 < crash) lost += 1; }
      else if (Math.random() * 100 < fail) dup += 1;
    }
    setRes({ saved: N, published: N - lost + dup, lost, dup });
  };
  return (
    <Demo
      stage={<>
        <div className="pb-flow">
          {mode === 'dual'
            ? <><span className="c">INSERT order</span><i>→ commit →</i><span className="d">💥 crash window</span><i>→</i><span className="c">publish event</span></>
            : <><span className="c">INSERT order + INSERT outbox row <small>one transaction</small></span><i>→</i><span className="c">relay publishes</span><i>→</i><span className="c">mark sent</span></>}
        </div>
        <p className="pb-hintline">{mode === 'dual' ? <>Two separate writes: the app can die <b>between</b> them, leaving an order nobody hears about.</> : <>One atomic write. The relay may repeat a publish after a crash — duplicates, never losses.</>}</p>
        <Btn tone="primary" onClick={run}>Place 100 orders</Btn>
        {res && <Meter value={res.lost} max={100} tone={res.lost ? 'bad' : 'ok'} label="Orders whose event was LOST" right={`${res.lost}`} />}
      </>}
      controls={<>
        <Seg label="Approach" value={mode} onChange={(v) => { setMode(v); setRes(null); }} options={[{ v: 'dual', l: 'Dual write' }, { v: 'outbox', l: 'Outbox' }]} />
        <Slider label="Crash between DB and broker" value={crash} min={0} max={50} onChange={(v) => { setCrash(v); setRes(null); }} fmt={(v) => `${v}%`} disabled={mode !== 'dual'} />
        <Slider label="Relay crash before “mark sent”" value={fail} min={0} max={50} onChange={(v) => { setFail(v); setRes(null); }} fmt={(v) => `${v}%`} disabled={mode !== 'outbox'} />
      </>}
      stats={<>
        <Stat label="Orders saved" value={res ? res.saved : '—'} />
        <Stat label="Events published" value={res ? res.published : '—'} />
        <Stat label="Lost events" value={res ? res.lost : '—'} tone={res ? (res.lost ? 'bad' : 'ok') : ''} />
        <Stat label="Duplicates" value={res ? res.dup : '—'} tone={res && res.dup ? 'warn' : ''} sub="consumers must dedupe" />
      </>}
      note="The outbox trades a possible duplicate (which an idempotent consumer absorbs) for a guaranteed no-loss — far better than silently losing events."
    />
  );
}

/* 61 · CDC */
const seedDb = () => ({ 1: { name: 'Mug', price: 10 }, 2: { name: 'Lamp', price: 25 }, 3: { name: 'Desk', price: 120 }, 4: { name: 'Chair', price: 80 } });
const fresh61 = () => ({ db: seedDb(), search: seedDb(), cache: seedDb(), log: [], n: 5 });
export function CdcDemo() {
  const [mode, setMode] = useState('app');
  const [s, setS] = useState(fresh61);
  const lid = useRef(0);
  const sync = (st, id, kind) => {
    ['search', 'cache'].forEach((t) => {
      if (mode === 'cdc' || Math.random() > 0.25) { if (kind === 'delete') delete st[t][id]; else st[t][id] = { ...st.db[id] }; }
    });
  };
  const act = (kind) => setS((prev) => {
    const st = { db: { ...prev.db }, search: { ...prev.search }, cache: { ...prev.cache }, log: prev.log, n: prev.n };
    const ids = Object.keys(st.db);
    let id; let txt;
    if (kind === 'insert') { id = st.n; st.n += 1; st.db[id] = { name: `Item ${id}`, price: 15 }; txt = `INSERT id=${id}`; }
    else {
      if (!ids.length) return prev;
      id = ids[Math.floor(Math.random() * ids.length)];
      if (kind === 'update') { st.db[id] = { ...st.db[id], price: st.db[id].price + 5 }; txt = `UPDATE id=${id} price→${st.db[id].price}`; } else { delete st.db[id]; txt = `DELETE id=${id}`; }
    }
    sync(st, id, kind);
    lid.current += 1; st.log = [{ id: lid.current, text: `binlog: ${txt}`, tone: 'ok' }, ...prev.log].slice(0, 5);
    return st;
  });
  const resync = () => setS((p) => ({ ...p, search: { ...p.db }, cache: { ...p.db } }));
  const ids = [...new Set([...Object.keys(s.db), ...Object.keys(s.search), ...Object.keys(s.cache)])].sort((a, b) => a - b);
  const cell = (t, id) => { const v = s[t][id]; const truth = s.db[id]; const bad = JSON.stringify(v) !== JSON.stringify(truth); return <td style={{ color: bad ? '#ff8a93' : undefined, fontWeight: bad ? 700 : 400 }}>{v ? `$${v.price}` : '—'}{bad ? ' ⚠' : ''}</td>; };
  const drift = ids.filter((id) => ['search', 'cache'].some((t) => JSON.stringify(s[t][id]) !== JSON.stringify(s.db[id]))).length;
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">{mode === 'app' ? 'The application updates the DB, then separately updates search and cache. Each extra write fails 25% of the time.' : 'The app only writes the DB. A connector tails the transaction log and replays every change downstream.'}</p>
        <table className="pb-table"><thead><tr><th>id</th><th>Item</th><th>Database 🗄️</th><th>Search 🔎</th><th>Cache ⚡</th></tr></thead>
          <tbody>{ids.map((id) => <tr key={id}><td>{id}</td><td>{s.db[id]?.name ?? <i className="pb-dim">deleted</i>}</td><td>{s.db[id] ? `$${s.db[id].price}` : '—'}</td>{cell('search', id)}{cell('cache', id)}</tr>)}</tbody></table>
        <div className="pb-row"><Btn onClick={() => act('update')}>✏️ Update a row</Btn><Btn onClick={() => act('insert')}>➕ Insert</Btn><Btn onClick={() => act('delete')}>🗑 Delete</Btn>{mode === 'app' && <Btn small onClick={resync}>🧯 Manual resync</Btn>}<Btn small onClick={() => setS(fresh61())}>↺ Reset</Btn></div>
        {mode === 'cdc' && <Log items={s.log} max={5} />}
      </>}
      controls={<Seg label="How copies stay in sync" value={mode} onChange={(v) => { setMode(v); setS(fresh61()); }} options={[{ v: 'app', l: 'App writes each copy' }, { v: 'cdc', l: 'CDC from the log' }]} />}
      stats={<>
        <Stat label="Out-of-sync rows" value={drift} tone={drift ? 'bad' : 'ok'} />
        <Stat label="App code to maintain" value={mode === 'app' ? '3 writes' : '1 write'} tone={mode === 'app' ? 'warn' : 'ok'} />
      </>}
      note="The transaction log is already the authoritative, ordered record of every committed change. Reading it removes the whole class of “forgot to update the index” bugs."
    />
  );
}

/* 62 · WAL */
export function WalDemo() {
  const fresh = () => ({ mem: {}, disk: {}, log: [], acked: {}, n: 0, msg: null });
  const [wal, setWal] = useState(false);
  const [s, setS] = useState(fresh);
  const write = () => setS((p) => {
    const k = ['a', 'b', 'c'][p.n % 3]; const v = p.n + 1;
    return { ...p, n: p.n + 1, mem: { ...p.mem, [k]: v }, acked: { ...p.acked, [k]: v }, log: wal ? [...p.log, `SET ${k}=${v}`] : p.log, msg: null };
  });
  const checkpoint = () => setS((p) => ({ ...p, disk: { ...p.mem }, log: [], msg: 'Checkpoint: dirty pages flushed to disk, log truncated.' }));
  const crash = () => setS((p) => {
    let mem = { ...p.disk }; let replayed = 0;
    if (wal) p.log.forEach((l) => { const [, k, v] = l.match(/SET (\w)=(\d+)/); mem[k] = Number(v); replayed += 1; });
    const lost = Object.keys(p.acked).filter((k) => mem[k] !== p.acked[k]).length;
    return { ...p, mem, msg: lost ? `💥 Crashed and recovered: ${lost} acknowledged write(s) LOST — they only lived in memory.` : `💥 Crashed and recovered: replayed ${replayed} log record(s). Nothing lost ✔` };
  });
  const box = (title, obj) => <div className="pb-card slim"><b>{title}</b><div className="pb-stages">{Object.keys(obj).length ? Object.keys(obj).map((k) => <span key={k} className="lit">{k}={obj[k]}</span>) : <span className="off">empty</span>}</div></div>;
  const lost = Object.keys(s.acked).filter((k) => s.mem[k] !== s.acked[k]).length;
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">Every write is acknowledged immediately. Memory is fast but volatile; disk pages are flushed lazily.</p>
        <div className="pb-two">{box('🧠 Memory (buffer pool)', s.mem)}{box('💽 Data pages on disk', s.disk)}</div>
        <div className="pb-card slim"><b>📜 Write-ahead log {wal ? '(durable, sequential)' : '(disabled)'}</b><div className="pb-stages">{s.log.length ? s.log.map((l, i) => <span key={i} className="lit">{l}</span>) : <span className="off">{wal ? 'empty' : '—'}</span>}</div></div>
        <div className="pb-row"><Btn tone="primary" onClick={write}>✍️ Write a key</Btn><Btn onClick={checkpoint}>💾 Checkpoint</Btn><Btn onClick={crash}>⚡ Crash &amp; recover</Btn><Btn small onClick={() => setS(fresh())}>↺ Reset</Btn></div>
        {s.msg && <p className="pb-note" style={{ color: s.msg.includes('LOST') ? '#ff8a93' : '#5fe39a' }}>{s.msg}</p>}
      </>}
      controls={<Check label="Write-ahead logging" checked={wal} onChange={(v) => { setWal(v); setS(fresh()); }} hint="Append to the log before acknowledging." />}
      stats={<>
        <Stat label="Acknowledged writes" value={s.n} />
        <Stat label="Log records" value={s.log.length} sub="to replay on recovery" />
        <Stat label="Unsafe right now" value={lost} tone={lost ? 'bad' : 'ok'} sub="acked but not durable" />
      </>}
      note="Try: write 3 keys, crash with WAL off (lost), then with WAL on (recovered). Checkpoint flushes pages and empties the log, so recovery stays short."
    />
  );
}

/* 63 · MVCC */
const freshM = () => ({ vers: [{ val: 100, xmin: 1, xmax: null }], tx: 1, readers: [], rid: 0, msg: '' });
export function MvccDemo() {
  const [lock, setLock] = useState(false);
  const [s, setS] = useState(freshM);
  const visible = (v, snap) => v.xmin <= snap && (v.xmax === null || v.xmax > snap);
  const readerSees = (r) => (s.vers.find((v) => visible(v, r.snap)) || {}).val;
  const write = () => setS((p) => {
    if (lock && p.readers.length) return { ...p, msg: '⛔ Writer BLOCKED by a reader’s lock (no MVCC). It waits until the reader commits.' };
    const tx = p.tx + 1; const cur = p.vers.find((v) => v.xmax === null);
    const vers = p.vers.map((v) => (v === cur ? { ...v, xmax: tx } : v)).concat({ val: cur.val - 10, xmin: tx, xmax: null });
    return { ...p, tx, vers, msg: `Writer commits tx ${tx}: new row version (val ${cur.val - 10}); old one stamped xmax=${tx}.` };
  });
  const startReader = () => setS((p) => ({ ...p, rid: p.rid + 1, readers: [...p.readers, { id: p.rid + 1, snap: p.tx }], msg: `Reader R${p.rid + 1} takes a snapshot at tx ${p.tx}.` }));
  const commitReader = (id) => setS((p) => ({ ...p, readers: p.readers.filter((r) => r.id !== id), msg: `Reader R${id} finished.` }));
  const vacuum = () => setS((p) => {
    const keep = p.vers.filter((v) => v.xmax === null || p.readers.some((r) => visible(v, r.snap)));
    return { ...p, vers: keep, msg: `VACUUM removed ${p.vers.length - keep.length} dead version(s)${keep.some((v) => v.xmax !== null) ? ' — others are still needed by an open reader (bloat).' : '.'}` };
  });
  const dead = s.vers.filter((v) => v.xmax !== null).length;
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">One row, many versions. Each reader sees the newest version committed <i>before its snapshot</i>.</p>
        <table className="pb-table"><thead><tr><th>value</th><th>xmin (created)</th><th>xmax (expired)</th><th>status</th></tr></thead>
          <tbody>{s.vers.map((v, i) => <tr key={i}><td><b>{v.val}</b></td><td>{v.xmin}</td><td>{v.xmax ?? '—'}</td><td>{v.xmax === null ? <span className="pb-badge ok">live</span> : <span className="pb-badge warn">old version</span>}</td></tr>)}</tbody></table>
        <div className="pb-row"><Btn tone="primary" onClick={startReader}>👁 Start reader</Btn><Btn onClick={write}>✍️ Writer: UPDATE</Btn><Btn onClick={vacuum}>🧹 VACUUM</Btn><Btn small onClick={() => setS(freshM())}>↺ Reset</Btn></div>
        <div className="pb-stages">{s.readers.length ? s.readers.map((r) => <span key={r.id} className="lit" style={{ cursor: 'pointer' }} onClick={() => commitReader(r.id)} title="click to finish">R{r.id} (snapshot tx {r.snap}) sees <b>{readerSees(r)}</b> ✕</span>) : <span className="off">no open readers</span>}</div>
        {s.msg && <p className="pb-note">{s.msg}</p>}
      </>}
      controls={<Check label="Locking instead of MVCC" checked={lock} onChange={(v) => { setLock(v); setS(freshM()); }} hint="Readers hold locks, so writers must wait." />}
      stats={<>
        <Stat label="Row versions" value={s.vers.length} />
        <Stat label="Dead versions" value={dead} tone={dead > 2 ? 'warn' : 'ok'} sub="await cleanup" />
        <Stat label="Open readers" value={s.readers.length} />
      </>}
      note="Start a reader, run two updates: the reader still sees its old value while writers never wait. Then VACUUM: the old reader pins versions it can still see (table bloat) — click it to finish."
    />
  );
}

/* 64 · Cache invalidation */
export function InvalidationDemo() {
  const [strat, setStrat] = useState('ttl');
  const [ttl, setTtl] = useState(10);
  const [race, setRace] = useState(false);
  const [price, setPrice] = useState(10);
  const [cache, setCache] = useState(null);
  const [log, setLog] = useState([]);
  const lid = useRef(0);
  const L = (text, tone) => { lid.current += 1; setLog((l) => [{ id: lid.current, text, tone }, ...l].slice(0, 6)); };
  useTick(() => setCache((c) => (c ? (c.age + 1 >= ttl ? null : { ...c, age: c.age + 1 }) : c)), 1000);
  const read = () => {
    if (cache) L(`READ → cache HIT $${cache.val}${cache.val !== price ? '  ⚠ STALE (DB says $' + price + ')' : ''}`, cache.val !== price ? 'bad' : 'ok');
    else { setCache({ val: price, age: 0 }); L(`READ → cache MISS, loaded $${price} from DB and cached it`, 'warn'); }
  };
  const update = () => {
    const np = price + 5; const old = price; setPrice(np);
    if (strat === 'ttl') L(`DB updated to $${np}. Nothing touches the cache — wait for TTL.`, 'warn');
    else if (strat === 'through') { setCache({ val: np, age: 0 }); L(`Write-through: DB and cache both set to $${np}.`, 'ok'); }
    else if (race) { setCache({ val: old, age: 0 }); L(`DB updated to $${np}, cache deleted — but a slow reader re-cached the OLD $${old}!`, 'bad'); }
    else { setCache(null); L(`DB updated to $${np}, cache key deleted. Next read repopulates.`, 'ok'); }
  };
  const stale = cache && cache.val !== price;
  return (
    <Demo
      stage={<>
        <div className="pb-two">
          <div className="pb-card slim"><b>🗄️ Database</b><span style={{ fontSize: 26, fontWeight: 800 }}>${price}</span></div>
          <div className="pb-card slim"><b>⚡ Cache</b><span style={{ fontSize: 26, fontWeight: 800, color: stale ? '#ff8a93' : undefined }}>{cache ? `$${cache.val}` : 'empty'}</span>{cache && <small className="pb-dim">age {cache.age}s / TTL {ttl}s</small>}</div>
        </div>
        <div className="pb-row"><Btn tone="primary" onClick={read}>📖 Read price</Btn><Btn onClick={update}>✏️ Update price in DB</Btn><Btn small onClick={() => { setCache(null); setPrice(10); setLog([]); }}>↺ Reset</Btn></div>
        <Log items={log} max={6} />
      </>}
      controls={<>
        <Seg label="Strategy" value={strat} onChange={setStrat} options={[{ v: 'ttl', l: 'TTL only' }, { v: 'inv', l: 'Invalidate on write' }, { v: 'through', l: 'Write-through' }]} />
        <Slider label="TTL (safety net)" value={ttl} min={3} max={30} onChange={setTtl} fmt={(v) => `${v}s`} />
        <Check label="Slow reader races the invalidation" checked={race} onChange={setRace} disabled={strat !== 'inv'} hint="Re-caches the old value right after the delete." />
      </>}
      stats={<>
        <Stat label="Cache is" value={!cache ? 'empty' : stale ? 'STALE' : 'fresh'} tone={!cache ? '' : stale ? 'bad' : 'ok'} />
        <Stat label="Stale for at most" value={strat === 'through' ? '≈ 0' : strat === 'ttl' ? `${ttl}s` : race ? `${ttl}s (race)` : '≈ 0'} />
      </>}
      note="Prefer update-then-invalidate, always keep a TTL as the backstop (it caps the damage from any race), and consider versioned keys or CDC-driven invalidation for critical data."
    />
  );
}

/* 65 · Cache stampede */
const NKEYS = 20; const TTL = 10;
const initKeys = (jit) => Array.from({ length: NKEYS }, () => ({ exp: jit ? TTL * (0.7 + Math.random() * 0.6) : TTL, rec: null }));
export function StampedeDemo() {
  const [strat, setStrat] = useState('none');
  const [rps, setRps] = useState(1000);
  const [rec, setRec] = useState(2);
  const [hist, setHist] = useState([]);
  const S = useRef({ t: 0, keys: initKeys(false), started: [], hist: [] });
  const P = useRef({}); P.current = { strat, rps, rec };
  const reset = (st) => { S.current = { t: 0, keys: initKeys(st === 'jitter'), started: [], hist: [] }; setHist([]); };
  useTick(() => {
    const s = S.current; const p = P.current; s.t += 0.1;
    let q = 0; const perKey = p.rps / NKEYS;
    s.keys.forEach((k) => {
      if (k.rec === null && s.t >= k.exp) { k.rec = s.t + p.rec; q += 1; }
      else if (k.rec !== null) {
        if (p.strat === 'none') q += perKey * 0.1;
        if (s.t >= k.rec) { k.rec = null; k.exp = s.t + TTL * (p.strat === 'jitter' ? 0.7 + Math.random() * 0.6 : 1); }
      }
    });
    s.started.push(q); if (s.started.length > 10) s.started.shift();
    s.hist.push(sum(s.started)); if (s.hist.length > 240) s.hist.shift();
    setHist(s.hist.slice());
  }, 100);
  const peak = Math.max(0, ...hist);
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">{NKEYS} hot keys, TTL {TTL} s, {rps} requests/s in total. Rebuilding a key takes <b>{rec} s</b>. Chart: database queries started per second.</p>
        <LineChart series={[{ label: 'db qps', data: hist, color: '#ff7a59', area: true }]} xMax={240} yMax={Math.max(400, peak * 1.1)} hlines={[{ y: 300, label: 'DB capacity 300/s', color: '#ff3b4e' }]} h={150} />
        <Btn small onClick={() => reset(strat)}>↺ Restart (cold cache)</Btn>
      </>}
      controls={<>
        <Seg label="Strategy" value={strat} onChange={(v) => { setStrat(v); reset(v); }} options={[{ v: 'none', l: 'None' }, { v: 'lock', l: 'Single-flight' }, { v: 'jitter', l: 'Jitter + single-flight' }]} />
        <Slider label="Traffic" value={rps} min={200} max={3000} step={100} onChange={setRps} fmt={(v) => `${v}/s`} />
        <Slider label="Rebuild time" value={rec} min={0.5} max={5} step={0.5} onChange={setRec} fmt={(v) => `${v} s`} />
      </>}
      stats={<>
        <Stat label="Peak DB load" value={`${Math.round(peak)}/s`} tone={peak > 300 ? 'bad' : 'ok'} sub="capacity 300/s" />
        <Stat label="Overloaded" value={peak > 300 ? 'yes' : 'no'} tone={peak > 300 ? 'bad' : 'ok'} />
      </>}
      note="With no protection every request during a rebuild hits the DB. Single-flight collapses them to one per key; jitter stops all keys expiring in the same second."
    />
  );
}

/* 66 · N+1 */
export function NPlusOneDemo() {
  const [n, setN] = useState(50);
  const [lat, setLat] = useState(5);
  const [view, setView] = useState('n1');
  const q = { n1: 1 + n, join: 1, batch: 2 };
  const time = (k) => q[k] * lat + n * 0.05;
  const sql = {
    n1: ['SELECT * FROM posts LIMIT ' + n, 'SELECT * FROM users WHERE id = 1', 'SELECT * FROM users WHERE id = 2', 'SELECT * FROM users WHERE id = 3', `… ${Math.max(0, n - 3)} more`],
    join: [`SELECT p.*, u.name FROM posts p JOIN users u ON u.id = p.author_id LIMIT ${n}`],
    batch: ['SELECT * FROM posts LIMIT ' + n, 'SELECT * FROM users WHERE id IN (1, 2, 3, … )'],
  };
  const labels = { n1: 'N+1 (lazy loading)', join: 'JOIN / eager load', batch: 'Batch with IN (…)' };
  const max = time('n1');
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">Render {n} posts with their authors. Every query costs one {lat} ms network round trip.</p>
        <Seg value={view} onChange={setView} options={Object.keys(labels).map((k) => ({ v: k, l: labels[k] }))} />
        <Log items={sql[view].map((t, i) => ({ id: i, text: t, tone: view === 'n1' && i > 0 ? 'warn' : 'ok' }))} max={6} />
        {Object.keys(labels).map((k) => <Meter key={k} value={time(k)} max={max} tone={k === 'n1' ? 'bad' : 'ok'} label={labels[k]} right={`${q[k]} quer${q[k] > 1 ? 'ies' : 'y'} · ${time(k).toFixed(0)} ms`} />)}
      </>}
      controls={<>
        <Slider label="Posts on the page" value={n} min={5} max={200} onChange={setN} />
        <Slider label="Round-trip latency" value={lat} min={1} max={20} onChange={setLat} fmt={(v) => `${v} ms`} />
      </>}
      stats={<>
        <Stat label="Queries (N+1)" value={q.n1} tone="bad" />
        <Stat label="Queries (fixed)" value={`${q.join}–${q.batch}`} tone="ok" />
        <Stat label="Speed-up" value={`${(time('n1') / time('batch')).toFixed(0)}×`} tone="ok" />
      </>}
      note="On a laptop with 5 rows N+1 looks fine. In production the cost grows linearly with the list size × network latency — so count queries per request in your tests."
    />
  );
}

/* 67 · Pub/Sub */
const mkSubs = () => [{ name: 'Email', on: true, got: 0, pend: 0 }, { name: 'Inventory', on: true, got: 0, pend: 0 }, { name: 'Analytics', on: true, got: 0, pend: 0 }];
export function PubSubDemo() {
  const [mode, setMode] = useState('fanout');
  const [subs, setSubs] = useState(mkSubs);
  const [pub, setPub] = useState(0);
  const rr = useRef(0);
  const publish = () => {
    setPub((x) => x + 1);
    const next = subs.map((x) => ({ ...x }));
    if (mode === 'fanout') next.forEach((x) => { if (x.on) x.got += 1; else x.pend += 1; });
    else {
      const online = next.filter((x) => x.on);
      if (online.length) { online[rr.current % online.length].got += 1; rr.current += 1; }
    }
    setSubs(next);
  };
  const toggle = (i) => setSubs((ss) => ss.map((x, k) => (k !== i ? x : x.on ? { ...x, on: false } : { ...x, on: true, got: x.got + x.pend, pend: 0 })));
  const reset = () => { setSubs(mkSubs()); setPub(0); rr.current = 0; };
  const hasFraud = subs.some((x) => x.name === 'Fraud');
  return (
    <Demo
      stage={<>
        <div className="pb-flow"><span className="c">🛒 Orders service<small>publishes “OrderPlaced”</small></span><i>→</i><span className="d">📣 topic</span><i>→</i></div>
        <div className="pb-col">{subs.map((x, i) => (
          <div key={x.name} className="pb-row spread pb-card slim" style={{ opacity: x.on ? 1 : 0.55 }}>
            <b>{x.name} {x.on ? '🟢' : '🔴 offline'}</b>
            <span>received <b>{x.got}</b>{x.pend ? <> · <span style={{ color: '#f5c542' }}>{x.pend} waiting</span></> : null}</span>
            <Btn small onClick={() => toggle(i)}>{x.on ? 'Take offline' : 'Bring online'}</Btn>
          </div>))}</div>
        <div className="pb-row"><Btn tone="primary" onClick={publish}>📣 Publish an event</Btn><Btn onClick={() => setSubs((ss) => [...ss, { name: 'Fraud', on: true, got: 0, pend: 0 }])} disabled={hasFraud}>➕ Add “Fraud” subscriber</Btn><Btn small onClick={reset}>↺ Reset</Btn></div>
      </>}
      controls={<Seg label="Delivery model" value={mode} onChange={(v) => { setMode(v); reset(); }} options={[{ v: 'fanout', l: 'Pub/Sub fan-out' }, { v: 'queue', l: 'Work queue' }]} />}
      stats={<>
        <Stat label="Events published" value={pub} />
        <Stat label="Total deliveries" value={sum(subs.map((x) => x.got))} sub={mode === 'fanout' ? 'one per subscriber' : 'one per event'} />
        <Stat label="Publisher changes needed" value="0" tone="ok" sub="to add a subscriber" />
      </>}
      note="Fan-out: every subscription gets its own copy — add or remove consumers without touching the publisher. Work queue: copies are split among competing workers to share load. Real systems use both (consumer groups)."
    />
  );
}

/* 68 · Delivery semantics */
export function SemanticsDemo() {
  const [loss, setLoss] = useState(20);
  const [res, setRes] = useState(null);
  const run = () => {
    const N = 100; const p = loss / 100;
    let amoDel = 0; let aloArr = 0; let aloUnique = 0; let aloLost = 0;
    for (let i = 0; i < N; i += 1) {
      if (Math.random() >= p) amoDel += 1;
      let arrivals = 0; let acked = false; let tries = 0;
      while (!acked && tries < 10) {
        tries += 1;
        if (Math.random() >= p) { arrivals += 1; if (Math.random() >= p) acked = true; }
      }
      aloArr += arrivals; if (arrivals > 0) aloUnique += 1; else aloLost += 1;
    }
    setRes({ amo: { eff: amoDel, lost: N - amoDel, dup: 0 }, alo: { eff: aloArr, lost: aloLost, dup: aloArr - aloUnique }, once: { eff: aloUnique, lost: aloLost, dup: 0 } });
  };
  const row = (name, d, goal) => (
    <tr key={name}><td><b>{name}</b></td><td style={{ color: d.lost ? '#ff8a93' : '#5fe39a' }}>{d.lost}</td><td style={{ color: d.dup ? '#f5c542' : '#5fe39a' }}>{d.dup}</td><td style={{ fontWeight: 700, color: d.eff === 100 ? '#5fe39a' : '#ff8a93' }}>{d.eff}</td><td className="pb-dim">{goal}</td></tr>
  );
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">Send 100 “charge $5” messages over a network that drops <b>{loss}%</b> of messages <i>and</i> {loss}% of acknowledgements. The ideal: exactly 100 charges.</p>
        <Btn tone="primary" onClick={run}>Send 100 messages</Btn>
        {res && <table className="pb-table"><thead><tr><th>Semantics</th><th>Lost</th><th>Duplicates</th><th>Charges applied</th><th>How</th></tr></thead>
          <tbody>{row('At-most-once', res.amo, 'send once, no retry')}{row('At-least-once', res.alo, 'retry until acked')}{row('At-least-once + idempotent consumer', res.once, 'retry + dedupe by id')}</tbody></table>}
      </>}
      controls={<Slider label="Network loss rate" value={loss} min={0} max={50} onChange={(v) => { setLoss(v); setRes(null); }} fmt={(v) => `${v}%`} />}
      stats={<>
        <Stat label="At-most-once" value={res ? `${res.amo.eff}` : '—'} tone={res && res.amo.eff < 100 ? 'bad' : ''} sub="may lose" />
        <Stat label="At-least-once" value={res ? `${res.alo.eff}` : '—'} tone={res && res.alo.eff !== 100 ? 'warn' : ''} sub="may duplicate" />
        <Stat label="+ idempotent" value={res ? `${res.once.eff}` : '—'} tone={res && res.once.eff === 100 ? 'ok' : ''} sub="effectively once" />
      </>}
      note="“Exactly-once delivery” can’t exist over an unreliable network. What you build is at-least-once delivery plus an idempotent consumer, giving exactly-once effects."
    />
  );
}
