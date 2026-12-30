import { useRef, useState } from 'react';
import { Demo, Slider, Seg, Check, Btn, Stat, Meter, Log, useTick, sum } from '../ui.jsx';

/* 91 · Optimistic vs pessimistic locking */
export function LockingDemo() {
  const [mode, setMode] = useState('opt');
  const [p, setP] = useState(30);
  const [res, setRes] = useState(null);
  const run = () => {
    const N = 500; const c = p / 100; let lost = 0; let retries = 0; let failed = 0; let time = 0;
    for (let i = 0; i < N; i += 1) {
      const conflict = Math.random() < c;
      if (mode === 'none') { if (conflict) lost += 1; time += 50; }
      else if (mode === 'opt') { let r = 0; let hit = conflict; while (hit && r < 8) { r += 1; hit = Math.random() < c; } if (hit) failed += 1; retries += r; time += 50 * (1 + r); }
      else { time += 55 + (conflict ? 60 + Math.random() * 120 : 0); }
    }
    setRes({ lost, retries, failed, avg: Math.round(time / N) });
  };
  const text = { none: 'No concurrency control: last write wins.', opt: 'UPDATE … WHERE version = ? — conflicts are detected and retried.', pess: 'SELECT … FOR UPDATE — others queue behind the lock.' }[mode];
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">500 updates hit the same kind of row. <b>{p}%</b> of the time another writer overlaps. {text}</p>
        <Btn tone="primary" onClick={run}>Run 500 updates</Btn>
        {res && <>
          <Meter value={res.avg} max={400} label="Average time per update" right={`${res.avg} ms`} />
          <p className="pb-dim small">Teaching model: 50 ms of work; pessimistic adds a lock + wait cost; optimistic repeats the work after each conflict.</p>
        </>}
      </>}
      controls={<>
        <Seg label="Strategy" value={mode} onChange={(v) => { setMode(v); setRes(null); }} options={[{ v: 'none', l: 'None' }, { v: 'opt', l: 'Optimistic' }, { v: 'pess', l: 'Pessimistic' }]} />
        <Slider label="Contention" value={p} min={0} max={90} onChange={(v) => { setP(v); setRes(null); }} fmt={(v) => `${v}%`} hint="Chance another writer overlaps." />
      </>}
      stats={<>
        <Stat label="Lost updates" value={res ? res.lost : '—'} tone={res ? (res.lost ? 'bad' : 'ok') : ''} />
        <Stat label="Retries" value={res ? res.retries : '—'} tone={res && res.retries > 200 ? 'warn' : ''} sub="wasted work" />
        <Stat label="Gave up" value={res ? res.failed : '—'} tone={res && res.failed ? 'bad' : ''} />
        <Stat label="Avg time" value={res ? `${res.avg} ms` : '—'} />
      </>}
      note="Low contention: optimistic is cheaper (no locks). High contention: retries pile up and pessimistic (or an atomic update) wins. Always check how many rows your UPDATE affected."
    />
  );
}

/* 92 · Eventual consistency */
const ITEMS = ['milk', 'eggs', 'bread', 'apples', 'rice'];
export function EventualDemo() {
  const fresh = () => ({ phone: { items: [], ts: 0 }, laptop: { items: [], ts: 0 }, clock: 0, added: [], synced: false });
  const [mode, setMode] = useState('lww');
  const [s, setS] = useState(fresh);
  const add = (who) => setS((st) => {
    const item = ITEMS[st.added.length % ITEMS.length];
    const clock = st.clock + 1;
    return { ...st, clock, [who]: { items: [...st[who].items, item], ts: clock }, added: [...st.added, item], synced: false };
  });
  const sync = () => setS((st) => {
    let items;
    if (mode === 'lww') items = (st.phone.ts >= st.laptop.ts ? st.phone : st.laptop).items;
    else items = [...new Set([...st.phone.items, ...st.laptop.items])];
    return { ...st, phone: { ...st.phone, items }, laptop: { ...st.laptop, items }, synced: true };
  });
  const same = JSON.stringify(s.phone.items) === JSON.stringify(s.laptop.items);
  const lost = s.synced ? s.added.filter((x) => !s.phone.items.includes(x)).length : 0;
  const cart = (name, items) => <div className="pb-card slim"><b>{name}</b><div className="pb-stages">{items.length ? items.map((i, k) => <span key={k} className="lit">{i}</span>) : <span className="off">empty</span>}</div></div>;
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">Two replicas of one shopping cart, temporarily unable to talk. Add items on each, then sync.</p>
        <div className="pb-two">{cart('📱 Phone replica', s.phone.items)}{cart('💻 Laptop replica', s.laptop.items)}</div>
        <div className="pb-row"><Btn onClick={() => add('phone')}>➕ Add item on phone</Btn><Btn onClick={() => add('laptop')}>➕ Add item on laptop</Btn><Btn tone="primary" onClick={sync}>🔄 Sync replicas</Btn><Btn small onClick={() => setS(fresh())}>↺ Reset</Btn></div>
      </>}
      controls={<Seg label="Conflict resolution" value={mode} onChange={(v) => { setMode(v); setS(fresh()); }} options={[{ v: 'lww', l: 'Last-write-wins' }, { v: 'crdt', l: 'Merge (CRDT set)' }]} />}
      stats={<>
        <Stat label="Replicas agree" value={same ? 'yes' : 'not yet'} tone={same ? 'ok' : 'warn'} />
        <Stat label="Items lost" value={s.synced ? lost : '—'} tone={s.synced ? (lost ? 'bad' : 'ok') : ''} />
      </>}
      note="Replicas converge either way — but last-write-wins converges by throwing one side’s work away. A mergeable data type (here: set union) keeps everything and still converges."
    />
  );
}

/* 93 · Dead letter queue */
const mkQ = () => Array.from({ length: 14 }, (_, i) => ({ id: i + 1, poison: i === 3 || i === 9, att: 0 }));
export function DlqDemo() {
  const [dlqOn, setDlqOn] = useState(false);
  const [max, setMax] = useState(3);
  const [v, setV] = useState({ q: mkQ(), dlq: [], done: 0, wasted: 0 });
  const S = useRef({ q: mkQ(), dlq: [], done: 0, wasted: 0 });
  const P = useRef({}); P.current = { dlqOn, max };
  const reset = () => { S.current = { q: mkQ(), dlq: [], done: 0, wasted: 0 }; setV({ ...S.current, q: S.current.q.slice() }); };
  useTick(() => {
    const s = S.current; const p = P.current;
    const m = s.q[0];
    if (m) {
      if (!m.poison) { s.q.shift(); s.done += 1; }
      else { m.att += 1; s.wasted += 1; if (p.dlqOn && m.att >= p.max) { s.q.shift(); s.dlq.push(m); } }
    }
    setV({ q: s.q.slice(), dlq: s.dlq.slice(), done: s.done, wasted: s.wasted });
  }, 500);
  const redrive = () => { const s = S.current; s.q.push(...s.dlq.map((m) => ({ ...m, poison: false, att: 0 }))); s.dlq = []; };
  const stuck = v.q.length > 0 && v.q[0].poison && !dlqOn;
  const chip = (m, i) => <span key={m.id} className={i === 0 && m.poison ? 'stop' : m.poison ? 'off' : 'lit'} style={{ minWidth: 38, textAlign: 'center' }}>{m.poison ? '☠️' : '✉️'}{m.id}</span>;
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">A consumer processes the head of the queue every 0.5 s. Messages marked ☠️ are <b>poison</b> — they always fail.</p>
        <div className="pb-card slim"><b>Main queue ({v.q.length})</b><div className="pb-stages">{v.q.length ? v.q.map(chip) : <span className="off">empty</span>}</div></div>
        <div className="pb-card slim"><b>Dead letter queue ({v.dlq.length})</b><div className="pb-stages">{v.dlq.length ? v.dlq.map(chip) : <span className="off">empty</span>}</div></div>
        {stuck && <p className="pb-note" style={{ color: '#ff8a93' }}>🚧 Head-of-line blocking: the poison message is retried forever and nothing behind it is processed.</p>}
        <div className="pb-row"><Btn onClick={redrive} disabled={!v.dlq.length}>🔧 Fix the bug &amp; redrive DLQ</Btn><Btn small onClick={reset}>↺ Restart</Btn></div>
      </>}
      controls={<>
        <Check label="Dead letter queue" checked={dlqOn} onChange={setDlqOn} hint="Park a message after N failed attempts." />
        <Slider label="Max attempts" value={max} min={1} max={6} onChange={setMax} disabled={!dlqOn} />
      </>}
      stats={<>
        <Stat label="Processed" value={v.done} tone="ok" />
        <Stat label="Waiting" value={v.q.length} tone={stuck ? 'bad' : ''} />
        <Stat label="In DLQ" value={v.dlq.length} tone={v.dlq.length ? 'warn' : ''} />
        <Stat label="Wasted attempts" value={v.wasted} tone={v.wasted > 6 ? 'bad' : ''} />
      </>}
      note="Without a DLQ one bad message halts the pipeline. With it, healthy traffic keeps flowing and the poison message waits for a human — then gets redriven after the fix."
    />
  );
}

/* 94 · WAL */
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

/* 95 · MVCC */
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
    // a dead version can go only once it expired before the oldest open snapshot
    const oldest = Math.min(...p.readers.map((r) => r.snap));
    const keep = p.vers.filter((v) => v.xmax === null || v.xmax > oldest);
    return { ...p, vers: keep, msg: `VACUUM removed ${p.vers.length - keep.length} dead version(s)${keep.some((v) => v.xmax !== null) ? ' — the rest expired after the oldest open snapshot, so they must stay (bloat).' : '.'}` };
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
      note="Start a reader, run two updates: the reader still sees its old value while writers never wait. Then VACUUM: the old reader pins every version that expired after its snapshot (table bloat) — click it to finish."
    />
  );
}

/* 96 · N+1 */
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

/* 97 · Pub/Sub */
const mkSubs = () => [{ name: 'Email', on: true, got: 0, pend: 0 }, { name: 'Inventory', on: true, got: 0, pend: 0 }, { name: 'Analytics', on: true, got: 0, pend: 0 }];
export function PubSubDemo() {
  const [mode, setMode] = useState('fanout');
  const [subs, setSubs] = useState(mkSubs);
  const [pub, setPub] = useState(0);
  const rr = useRef(0);
  const [backlog, setBacklog] = useState(0);
  const publish = () => {
    setPub((x) => x + 1);
    const next = subs.map((x) => ({ ...x }));
    if (mode === 'fanout') next.forEach((x) => { if (x.on) x.got += 1; else x.pend += 1; });
    else {
      const online = next.filter((x) => x.on);
      if (online.length) { online[rr.current % online.length].got += 1; rr.current += 1; }
      else setBacklog((b) => b + 1);
    }
    setSubs(next);
  };
  const toggle = (i) => {
    const waiting = subs[i].on ? 0 : backlog;
    if (waiting) setBacklog(0);
    setSubs((ss) => ss.map((x, k) => (k !== i ? x : x.on ? { ...x, on: false } : { ...x, on: true, got: x.got + x.pend + waiting, pend: 0 })));
  };
  const reset = () => { setSubs(mkSubs()); setPub(0); setBacklog(0); rr.current = 0; };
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
        {backlog > 0 && <p className="pb-note">{backlog} event{backlog > 1 ? 's' : ''} waiting in the queue for a worker.</p>}
        <div className="pb-row"><Btn tone="primary" onClick={publish}>📣 Publish an event</Btn><Btn onClick={() => setSubs((ss) => [...ss, { name: 'Fraud', on: true, got: 0, pend: 0 }])} disabled={hasFraud}>➕ Add “Fraud” subscriber</Btn><Btn small onClick={reset}>↺ Reset</Btn></div>
      </>}
      controls={<Seg label="Delivery model" value={mode} onChange={(v) => { setMode(v); reset(); }} options={[{ v: 'fanout', l: 'Pub/Sub fan-out' }, { v: 'queue', l: 'Work queue' }]} />}
      stats={<>
        <Stat label="Events published" value={pub} />
        <Stat label="Total deliveries" value={sum(subs.map((x) => x.got))} sub={mode === 'fanout' ? 'one per subscriber' : 'one per event'} />
        <Stat label="Publisher changes needed" value="0" tone="ok" sub="to add a subscriber" />
      </>}
      note="Fan-out: every subscription gets its own copy — add or remove consumers without touching the publisher. Work queue: each event goes to just one of the competing workers, to share load. Real systems use both (consumer groups)."
    />
  );
}

/* 98 · Delivery semantics */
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

