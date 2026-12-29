import { useState } from 'react';
import { Demo, Slider, Seg, Check, Btn, Stat, Meter, Log, useTick, fmtMs, fmtN } from '../ui.jsx';

const Bars = ({ rows, max }) => rows.map((r) => (
  <Meter key={r.l} label={r.l} right={r.r ?? fmtMs(r.v)} value={r.v} max={max} tone={r.tone || 'ok'} />
));
const total = (rows) => rows.reduce((a, r) => a + r.v, 0);

/* 112 · API response time */
export function LatencyDemo() {
  const [f, setF] = useState({ index: false, pool: false, queue: false, gzip: false });
  const set = (k) => (v) => setF((s) => ({ ...s, [k]: v }));
  const rows = [
    { l: 'Network round trip', v: 40 },
    { l: 'Wait for a DB connection', v: f.pool ? 2 : 90 },
    { l: 'Database query', v: f.index ? 8 : 420 },
    { l: 'Your code', v: 25 },
    { l: 'Send email before replying', v: f.queue ? 3 : 180 },
    { l: 'Transfer the payload', v: f.gzip ? 20 : 95 },
  ].map((r) => ({ ...r, tone: r.v > 150 ? 'bad' : r.v > 60 ? 'warn' : 'ok' }));
  const t = total(rows);
  return (
    <Demo
      stage={<Bars rows={rows} max={450} />}
      controls={<>
        <Check label="Add the missing index" checked={f.index} onChange={set('index')} />
        <Check label="Size the connection pool properly" checked={f.pool} onChange={set('pool')} />
        <Check label="Send the email from a queue" checked={f.queue} onChange={set('queue')} />
        <Check label="Compress the response" checked={f.gzip} onChange={set('gzip')} />
      </>}
      stats={<>
        <Stat label="Response time" value={fmtMs(t)} tone={t > 400 ? 'bad' : t > 200 ? 'warn' : 'ok'} />
        <Stat label="Saved" value={fmtMs(850 - t)} sub={`${Math.round(((850 - t) / 850) * 100)}% faster than the start`} />
      </>}
      note="Made-up but typical numbers. The lesson is the method: the biggest bar is where the work pays off."
    />
  );
}

/* 113 · Parallel + background */
export function ParallelDemo() {
  const [par, setPar] = useState(false);
  const [bg, setBg] = useState(false);
  const [price, setPrice] = useState(120);
  const reads = [{ l: 'User service', v: 80 }, { l: 'Stock service', v: 100 }, { l: 'Price service', v: price }];
  const chores = [{ l: 'Send receipt email', v: 250 }, { l: 'Update analytics', v: 90 }];
  const readT = par ? Math.max(...reads.map((r) => r.v)) : total(reads);
  const choreT = bg ? 4 : total(chores);
  const t = readT + 20 + choreT;
  let at = 0;
  const bars = [
    ...reads.map((r) => { const s = par ? 0 : at; at += r.v; return { ...r, s }; }),
    { l: 'Save order', v: 20, s: readT },
    ...(bg ? [{ l: 'Publish to queue', v: 4, s: readT + 20 }] : [{ ...chores[0], s: readT + 20 }, { ...chores[1], s: readT + 270 }]),
  ];
  return (
    <Demo
      stage={<>
        {bars.map((b) => (
          <div key={b.l} className="pb-gantt"><span>{b.l}</span><div><i style={{ left: `${(b.s / t) * 100}%`, width: `${(b.v / t) * 100}%` }} /></div><em>{fmtMs(b.v)}</em></div>
        ))}
        {bg && <p className="pb-dim small">A worker sends the email and updates analytics after the user already has the reply.</p>}
      </>}
      controls={<>
        <Check label="Call the three services in parallel" checked={par} onChange={setPar} />
        <Check label="Move email + analytics to a queue" checked={bg} onChange={setBg} />
        <Slider label="Price service latency" value={price} min={20} max={800} step={20} onChange={setPrice} fmt={fmtMs} />
      </>}
      stats={<><Stat label="User waits" value={fmtMs(t)} tone={t > 400 ? 'bad' : t > 200 ? 'warn' : 'ok'} /><Stat label="Waiting on reads" value={fmtMs(readT)} sub={par ? 'the slowest call' : 'the sum of calls'} /></>}
    />
  );
}

/* 114 · Smaller responses */
export function CompressionDemo() {
  const [items, setItems] = useState(500);
  const [mbps, setMbps] = useState(5);
  const [trim, setTrim] = useState(false);
  const [zip, setZip] = useState(false);
  const raw = items * (trim ? 0.4 : 3); // KB
  const wire = zip ? raw * 0.2 : raw;
  const ms = (kb) => (kb * 8) / mbps;
  const t = ms(wire) + (zip ? raw * 0.01 : 0);
  const fmtKB = (kb) => (kb >= 1000 ? `${(kb / 1000).toFixed(1)} MB` : `${Math.round(kb)} KB`);
  return (
    <Demo
      stage={<Bars max={items * 3} rows={[
        { l: 'Original response', v: items * 3, r: fmtKB(items * 3), tone: 'bad' },
        { l: 'On the wire now', v: wire, r: fmtKB(wire), tone: wire < items ? 'ok' : 'warn' },
      ]} />}
      controls={<>
        <Check label="Return only the 4 fields the screen shows" checked={trim} onChange={setTrim} />
        <Check label="Compress (gzip / Brotli)" checked={zip} onChange={setZip} />
        <Slider label="Items returned" value={items} min={10} max={2000} step={10} onChange={setItems} />
        <Slider label="Client bandwidth" value={mbps} min={1} max={200} onChange={setMbps} fmt={(v) => `${v} Mbps`} />
      </>}
      stats={<><Stat label="Transfer time" value={fmtMs(t)} tone={t > 1000 ? 'bad' : t > 200 ? 'warn' : 'ok'} /><Stat label="Bytes saved" value={`${Math.round((1 - wire / (items * 3)) * 100)}%`} /></>}
      note="Assumes about 3 KB per full item and an 80% compression ratio. Real ratios depend on the data."
    />
  );
}

/* 115 · HTTP caching */
export function HttpCacheDemo() {
  const [maxAge, setMaxAge] = useState(0);
  const [s, setS] = useState({ now: 0, server: 1, copy: null, at: 0, log: [], n: 0 });
  useTick(() => setS((x) => ({ ...x, now: x.now + 1 })), 1000);
  const request = () => setS((x) => {
    let { copy, at } = x; let text; let tone = 'ok';
    const age = x.now - at;
    if (copy != null && age < maxAge) {
      text = `Served from the browser cache (age ${age}s) · no request sent · v${copy}${copy !== x.server ? ' — STALE' : ''}`;
      if (copy !== x.server) tone = 'warn';
    } else if (copy === x.server) { at = x.now; text = `GET If-None-Match "v${copy}" → 304 Not Modified · 0.2 KB`; }
    else { copy = x.server; at = x.now; text = `GET → 200 OK with ETag "v${copy}" · 48 KB`; tone = 'bad'; }
    return { ...x, copy, at, n: x.n + 1, log: [{ id: x.n, text, tone }, ...x.log].slice(0, 6) };
  });
  return (
    <Demo
      stage={<Log items={s.log} />}
      controls={<>
        <Slider label="Cache-Control max-age" value={maxAge} min={0} max={60} step={5} onChange={setMaxAge} fmt={(v) => `${v} s`} />
        <div className="pb-col">
          <Btn onClick={request}>📥 Request /categories</Btn>
          <Btn onClick={() => setS((x) => ({ ...x, server: x.server + 1 }))}>✏️ Change the data on the server</Btn>
        </div>
      </>}
      stats={<><Stat label="Server version" value={`v${s.server}`} /><Stat label="Client copy" value={s.copy ? `v${s.copy}` : 'none'} tone={s.copy && s.copy !== s.server ? 'warn' : 'ok'} /></>}
    />
  );
}

/* 116 · Node.js event loop */
export function NodeLoopDemo() {
  const [cpu, setCpu] = useState(300);
  const [rps, setRps] = useState(2);
  const [mode, setMode] = useState('main');
  const main = mode === 'main';
  const busy = main ? (rps * cpu) / 1000 : 0.02;
  const wait = main ? cpu + 5 : 5;
  return (
    <Demo
      stage={<>
        <Meter label="How busy the event loop is" right={`${Math.round(busy * 100)}%`} value={busy} max={1} />
        <Meter label="Worst wait for a tiny request" right={busy >= 1 ? 'keeps growing' : fmtMs(wait)} value={busy >= 1 ? 1000 : wait} max={1000} tone={wait > 100 ? 'bad' : 'ok'} />
        <p className="pb-flag">{busy >= 1 ? '💥 More work arrives than one thread can do, so the queue never empties.' : main ? '⚠️ A tiny request that arrives during a report waits for it to finish.' : '✅ The reports run on other threads and the loop stays free.'}</p>
      </>}
      controls={<>
        <Seg label="Where the report is built" value={mode} onChange={setMode} options={[{ v: 'main', l: 'Main thread' }, { v: 'worker', l: 'Worker threads' }]} />
        <Slider label="CPU time per report" value={cpu} min={10} max={1000} step={10} onChange={setCpu} fmt={fmtMs} />
        <Slider label="Reports per second" value={rps} min={1} max={20} onChange={setRps} />
      </>}
      note="Simplified: one Node process, and enough spare cores for the workers."
    />
  );
}

/* 117 · Django queries */
export function DjangoDemo() {
  const [n, setN] = useState(50);
  const [f, setF] = useState({ author: false, tags: false, count: false });
  const set = (k) => (v) => setF((s) => ({ ...s, [k]: v }));
  const q = 1 + (f.author ? 0 : n) + (f.tags ? 1 : n) + (f.count ? 0 : n);
  return (
    <Demo
      stage={<>
        <pre className="pb-code sqlcode">{`Post.objects${f.author ? "\n  .select_related('author')" : ''}${f.tags ? "\n  .prefetch_related('tags')" : ''}${f.count ? "\n  .annotate(n=Count('comments'))" : ''}\n  [:${n}]`}</pre>
        <Meter label="Queries for one page" right={q} value={q} max={601} tone={q > 10 ? 'bad' : 'ok'} />
      </>}
      controls={<>
        <Check label="select_related the author" checked={f.author} onChange={set('author')} />
        <Check label="prefetch_related the tags" checked={f.tags} onChange={set('tags')} />
        <Check label="annotate the comment count" checked={f.count} onChange={set('count')} />
        <Slider label="Posts on the page" value={n} min={10} max={200} step={10} onChange={setN} />
      </>}
      stats={<><Stat label="Queries" value={q} tone={q > 10 ? 'bad' : 'ok'} /><Stat label="At 2 ms per round trip" value={fmtMs(q * 2)} tone={q * 2 > 200 ? 'bad' : 'ok'} /></>}
    />
  );
}

/* 118 · FastAPI concurrency */
export function FastApiDemo() {
  const [n, setN] = useState(100);
  const [io, setIo] = useState(100);
  const [mode, setMode] = useState('blocking');
  const last = { blocking: n * io, def: Math.ceil(n / 40) * io, await: io }[mode];
  const code = {
    blocking: "async def items():\n    return blocking_query()   # freezes the loop",
    def: "def items():\n    return blocking_query()   # runs in a thread",
    await: "async def items():\n    return await async_query()",
  }[mode];
  return (
    <Demo
      stage={<>
        <pre className="pb-code">{code}</pre>
        <Meter label="Time until the last request is answered" right={fmtMs(last)} value={last} max={n * io} tone={last > 1000 ? 'bad' : last > io ? 'warn' : 'ok'} />
      </>}
      controls={<>
        <Seg label="Endpoint style" value={mode} onChange={setMode} options={[{ v: 'blocking', l: 'async + blocking' }, { v: 'def', l: 'plain def' }, { v: 'await', l: 'async + await' }]} />
        <Slider label="Requests arriving together" value={n} min={1} max={500} onChange={setN} />
        <Slider label="Database wait per request" value={io} min={10} max={500} step={10} onChange={setIo} fmt={fmtMs} />
      </>}
      stats={<><Stat label="Last request waits" value={fmtMs(last)} tone={last > 1000 ? 'bad' : 'ok'} /><Stat label="Running at once" value={Math.min(n, { blocking: 1, def: 40, await: n }[mode])} /></>}
      note="One worker process, and a database assumed able to serve all these queries at once. A real connection pool sets a lower limit."
    />
  );
}
