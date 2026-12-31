/* Simulators for lessons 138-147. The logic is in models11.js. */
import { useState } from 'react';
import { Demo, Slider, Seg, Check, Btn, Stat, Meter, LineChart, Legend, fmtN, money } from '../ui.jsx';
import './extra.css';
import * as M from './models11.js';

const secs = (s) => (s >= 60 ? `${(s / 60).toFixed(1)} min` : `${s.toFixed(1)} s`);
const num = (v) => Math.round(v).toLocaleString('en-US');

export function ImportDemo() {
  const [chunk, setChunk] = useState(1000); const [workers, setWorkers] = useState(1); const [bad, setBad] = useState(1);
  const [crash, setCrash] = useState(true); const [checkpoint, setCp] = useState(true); const [upsert, setUp] = useState(true);
  const r = M.importJob({ chunk, workers, crash, checkpoint, upsert, badPct: bad });
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">Importing <b>100,000</b> rows{crash ? <>. The worker dies at row <b>57,321</b> and restarts.</> : '.'}</p>
        <Meter label="Rows done twice" value={r.redone} max={57321} tone={r.redone > chunk ? 'bad' : r.redone ? 'warn' : 'ok'} right={num(r.redone)} />
        <Meter label="Memory held for rows" value={r.memoryKB} max={100000} tone="ok" right={`${(r.memoryKB / 1000).toFixed(1)} MB of a 100 MB file`} />
      </>}
      controls={<>
        <Seg label="Rows per chunk" value={chunk} onChange={setChunk} options={[100, 500, 1000, 5000, 10000].map((v) => ({ v, l: num(v) }))} />
        <Slider label="Workers" value={workers} min={1} max={16} onChange={setWorkers} />
        <Slider label="Bad rows" value={bad} min={0} max={10} onChange={setBad} fmt={(v) => `${v}%`} />
        <Check label="The worker crashes once" checked={crash} onChange={setCrash} />
        <Check label="Save a checkpoint with each chunk" checked={checkpoint} onChange={setCp} />
        <Check label="Upsert (safe to repeat)" checked={upsert} onChange={setUp} />
      </>}
      stats={<>
        <Stat label="Time" value={secs(r.seconds)} />
        <Stat label="Rows stored" value={num(r.stored)} />
        <Stat label="Duplicates" value={num(r.duplicates)} tone={r.duplicates ? 'bad' : 'ok'} />
        <Stat label="In the error file" value={num(r.rejected)} tone={r.rejected ? 'warn' : 'ok'} />
      </>}
      note="Assumes 40 ms per chunk plus 0.2 ms per row, and a database that cannot use more than 8 workers."
    />
  );
}

export function OfflineDemo() {
  const [s, setS] = useState(M.emptyPhone); const [mode, setMode] = useState('local'); const [lose, setLose] = useState(false); const [ids, setIds] = useState(true);
  const dupes = s.server.length - new Set(s.server).size;
  return (
    <Demo
      stage={<>
        <div className="x-row3">
          <div className="x-box"><b>Screen</b><div className="pb-row">{s.local.map((n) => <span key={n.id} className="pb-pill">note {n.id}{n.pending ? ' ⏳' : ' ✓'}</span>)}</div></div>
          <div className="x-box warn"><b>Outbox</b><div className="pb-row">{s.outbox.map((id) => <span key={id} className="pb-pill">send {id}</span>)}</div></div>
          <div className={`x-box ${dupes ? 'bad' : 'ok'}`}><b>Server</b><div className="pb-row">{s.server.map((id, i) => <span key={i} className="pb-pill">note {id}</span>)}</div></div>
        </div>
        <p className="pb-hintline" aria-live="polite">{s.log || 'You are offline. Add a note.'}</p>
        <div className="pb-row">
          <Btn onClick={() => setS((x) => M.addNote(x, mode))} disabled={s.next > 8}>＋ Add note</Btn>
          <Btn onClick={() => setS((x) => M.syncPhone(x, { loseReply: lose, ids }))}>⇅ Sync</Btn>
          <Btn onClick={() => setS(M.emptyPhone())}>↺ Reset</Btn>
        </div>
      </>}
      controls={<>
        <Seg label="Network" value={s.online} onChange={(online) => setS((x) => ({ ...x, online }))} options={[{ v: false, l: 'Offline' }, { v: true, l: 'Online' }]} />
        <Seg label="Design" value={mode} onChange={(v) => { setMode(v); setS(M.emptyPhone()); }} options={[{ v: 'local', l: 'Local first' }, { v: 'server', l: 'Server first' }]} />
        <Check label="Lose the reply to the next sync" checked={lose} onChange={setLose} />
        <Check label="Send an operation id" checked={ids} onChange={setIds} />
      </>}
      stats={<>
        <Stat label="On screen" value={s.local.length} />
        <Stat label="Waiting" value={s.outbox.length} tone={s.outbox.length ? 'warn' : 'ok'} />
        <Stat label="Duplicates on server" value={dupes} tone={dupes ? 'bad' : 'ok'} />
      </>}
    />
  );
}

export function CallDemo() {
  const [people, setPeople] = useState(4); const [topology, setTop] = useState('mesh'); const [strict, setStrict] = useState(false);
  const r = M.callModel({ people, topology, strict });
  const mb = (v) => `${v % 1 ? v.toFixed(1) : v} Mbps`;
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">{'🧑‍💻'.repeat(people)} {topology !== 'mesh' && <>&nbsp;⇄ 🖥️ {topology.toUpperCase()}</>}</p>
        <Meter label="Upload from each device (a home line might manage 10 Mbps)" value={r.up} max={10} right={mb(r.up)} />
        <Meter label="Download to each device" value={r.down} max={50} tone="ok" right={mb(r.down)} />
        {strict && <p className="pb-hintline">🧱 One person cannot connect directly, so <b>{mb(r.relayed)}</b> goes through the TURN relay.</p>}
      </>}
      controls={<>
        <Slider label="People in the call" value={people} min={2} max={12} onChange={setPeople} />
        <Seg label="Shape" value={topology} onChange={setTop} options={[{ v: 'mesh', l: 'Mesh' }, { v: 'sfu', l: 'SFU' }, { v: 'mcu', l: 'MCU' }]} />
        <Check label="One person is behind a strict firewall" checked={strict} onChange={setStrict} />
      </>}
      stats={<>
        <Stat label="Videos each device encodes" value={r.encodes} tone={r.encodes > 3 ? 'bad' : 'ok'} />
        <Stat label="Server sends" value={mb(r.serverOut)} />
        <Stat label="Streams the server decodes and encodes" value={r.serverCodecs} tone={r.serverCodecs ? 'warn' : 'ok'} />
      </>}
      note="Each video stream is taken as 1.5 Mbps. Real calls lower the quality of small tiles, which reduces the figures."
    />
  );
}

export function OrderingDemo() {
  const [key, setKey] = useState('random'); const [partitions, setP] = useState(4); const [fail, setFail] = useState(false); const [retry, setRetry] = useState('block');
  const r = M.deliver({ key, partitions, fail, retry });
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">Eight orders (A to H), each with created (1), paid (2), shipped (3). Each line is one partition, in the order its consumer finishes.</p>
        {r.lanes.map((lane, p) => (
          <div key={p} className="x-box"><b>Partition {p + 1}</b>
            <div className="pb-row tight">{lane.map((e) => <span key={`${e.order}${e.s}`} className={`pb-pill ${r.broken.includes(e.order) ? 'bad' : ''}`}>{e.order}{e.s + 1}</span>)}</div>
          </div>
        ))}
      </>}
      controls={<>
        <Seg label="Partition key" value={key} onChange={setKey} options={[{ v: 'random', l: 'Random' }, { v: 'order', l: 'Order id' }, { v: 'shop', l: 'Shop id' }]} />
        <Slider label="Partitions" value={partitions} min={1} max={4} onChange={setP} />
        <Check label="Payment of order A fails once" checked={fail} onChange={setFail} />
        <Seg label="Failed message" value={retry} onChange={setRetry} options={[{ v: 'block', l: 'Block and retry' }, { v: 'later', l: 'Retry later' }]} />
      </>}
      stats={<>
        <Stat label="Orders out of order" value={r.broken.length} tone={r.broken.length ? 'bad' : 'ok'} sub={r.broken.join(' ')} />
        <Stat label="Busiest partition" value={`${Math.round(r.busiest * 100)}%`} tone={r.busiest > 0.5 && partitions > 1 ? 'bad' : 'ok'} sub="of all messages" />
        <Stat label="All done after" value={`${r.time} ticks`} />
      </>}
      note="The consumers run at different speeds, as real ones do."
    />
  );
}

export function StorageEngineDemo() {
  const [exp, setExp] = useState(8); const [rowBytes, setRow] = useState(100); const [mode, setMode] = useState('leveled'); const [bloom, setBloom] = useState(true);
  const rows = 10 ** exp;
  const b = M.btree({ rows, rowBytes });
  const l = M.lsm({ rows, rowBytes, mode, bloom });
  return (
    <Demo
      stage={<>
        <table className="pb-table">
          <thead><tr><th>Rough figure</th><th>B-tree</th><th>LSM tree</th></tr></thead>
          <tbody>
            <tr><td>Levels</td><td>{b.depth}</td><td>{l.levels}</td></tr>
            <tr><td>Bytes written per byte changed</td><td>up to {num(b.writeAmp)}</td><td>about {num(l.writeAmp)}</td></tr>
            <tr><td>Places read to find one key</td><td>{b.depth} pages</td><td>{l.reads.toFixed(l.reads % 1 ? 2 : 0)} files</td></tr>
            <tr><td>Disk held, compared with the data</td><td>about 1.4×</td><td>about {l.spaceAmp}×</td></tr>
          </tbody>
        </table>
      </>}
      controls={<>
        <Slider label="Rows" value={exp} min={6} max={10} onChange={setExp} fmt={() => fmtN(rows)} />
        <Slider label="Size of a row" value={rowBytes} min={50} max={2000} step={50} onChange={setRow} fmt={(v) => `${v} B`} />
        <Seg label="LSM compaction" value={mode} onChange={setMode} options={[{ v: 'leveled', l: 'Leveled' }, { v: 'tiered', l: 'Tiered' }]} />
        <Check label="Bloom filters" checked={bloom} onChange={setBloom} />
      </>}
      note="Rules of thumb: 16 KB pages, about 70% full, a 64 MB memtable and levels ten times apart. The top pages of a B-tree normally stay in memory."
    />
  );
}

export function CpuCacheDemo() {
  const [exp, setExp] = useState(16); const [pattern, setPattern] = useState('seq'); const [threads, setThreads] = useState(1); const [padded, setPad] = useState(false); const [sync, setSync] = useState('none');
  const sizeKB = 2 ** (exp - 10) * 16;                     // 16 KB up to 1 GB
  const r = M.access({ sizeKB, pattern });
  const size = sizeKB >= 1048576 ? `${sizeKB / 1048576} GB` : sizeKB >= 1024 ? `${sizeKB / 1024} MB` : `${sizeKB} KB`;
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">{size} of data fits in <b>{r.level}</b>.</p>
        <Meter label="Average time to read one value" value={r.ns} max={100} tone={r.ns < 5 ? 'ok' : r.ns < 30 ? 'warn' : 'bad'} right={`${r.ns.toFixed(1)} ns`} />
        <Meter label="Two counters, total increments per second" value={M.counters({ threads, padded })} max={2000} tone={threads === 2 && !padded ? 'bad' : 'ok'} right={`${num(M.counters({ threads, padded }))} million`} />
        <Meter label="Safe commits per second on one disk" value={sync === 'none' ? 0 : M.commitsPerSecond(sync)} max={20000} tone="ok" right={sync === 'none' ? `${num(M.commitsPerSecond(sync))}, none safe from a power cut` : num(M.commitsPerSecond(sync))} />
      </>}
      controls={<>
        <Slider label="Data being read" value={exp} min={10} max={26} onChange={setExp} fmt={() => size} />
        <Seg label="Access" value={pattern} onChange={setPattern} options={[{ v: 'seq', l: 'In order' }, { v: 'random', l: 'Random' }]} />
        <Seg label="Threads counting" value={threads} onChange={setThreads} options={[{ v: 1, l: 'One' }, { v: 2, l: 'Two' }]} />
        <Check label="Put each counter on its own line" checked={padded} onChange={setPad} disabled={threads === 1} />
        <Seg label="fsync" value={sync} onChange={setSync} options={[{ v: 'none', l: 'Never' }, { v: 'each', l: 'Every commit' }, { v: 'group', l: 'Group of 100' }]} />
      </>}
      note="Round figures for a typical server: L1 32 KB at 1 ns, L2 1 MB at 4 ns, L3 32 MB at 20 ns, memory 100 ns, and 5 ms for an fsync."
    />
  );
}

export function PlanDemo() {
  const [plan, setPlan] = useState('free'); const [reqExp, setReq] = useState(40); const [retry, setRetry] = useState(5); const [dedupe, setDedupe] = useState(true); const [burst, setBurst] = useState(10);
  const requests = Math.round(10 ** (reqExp / 10) / 1000) * 1000;   // 10,000 to 10 million
  const p = M.PLANS[plan]; const r = M.bill({ plan, requests, retryPct: retry, dedupe });
  return (
    <Demo
      stage={<>
        <p className="pb-hintline"><b>{p.label}</b>: ${p.price} a month, {num(p.included)} requests included, {p.per1000 === null ? 'then refused' : `then $${p.per1000.toFixed(2)} per 1,000`}.</p>
        <Meter label="Quota used" value={r.counted} max={p.included} right={`${num(r.counted)} counted`} />
        <Meter label={`Busiest second (limit ${p.rate}/s)`} value={burst} max={p.rate} right={burst > p.rate ? `${burst - p.rate} get 429` : 'all served'} />
      </>}
      controls={<>
        <Seg label="Plan" value={plan} onChange={setPlan} options={Object.entries(M.PLANS).map(([v, x]) => ({ v, l: x.label }))} />
        <Slider label="Requests this month" value={reqExp} min={40} max={70} onChange={setReq} fmt={() => num(requests)} />
        <Slider label="Requests in the busiest second" value={burst} min={1} max={100} onChange={setBurst} />
        <Slider label="Requests retried" value={retry} min={0} max={30} onChange={setRetry} fmt={(v) => `${v}%`} />
        <Check label="Count each event id once" checked={dedupe} onChange={setDedupe} />
      </>}
      stats={<>
        <Stat label="Bill" value={money(r.cost)} />
        <Stat label="Refused over quota" value={num(r.refused)} tone={r.refused ? 'bad' : 'ok'} />
        <Stat label="Charged twice" value={`$${r.overcharge.toFixed(2)}`} tone={r.overcharge ? 'bad' : 'ok'} />
      </>}
      note="Made-up prices. Pro and Business cost the same at about 2.7 million requests a month."
    />
  );
}

export function RolloutDemo() {
  const [strategy, setStrategy] = useState('all'); const [kind, setKind] = useState('errors'); const [shows, setShows] = useState(10); const [bake, setBake] = useState(15); const [auto, setAuto] = useState(true);
  const r = M.rollout({ strategy, kind, showsAfter: shows, bake, auto });
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">A bad change goes to <b>10,000</b> machines.</p>
        <Meter label="Machines that got it before anyone noticed" value={r.affected} max={10000} tone={r.affected > 1000 ? 'bad' : r.affected > 100 ? 'warn' : 'ok'} right={num(r.affected)} />
        <p className="pb-hintline">{M.WAVES.map((w, i) => <span key={w} className={`pb-pill ${strategy === 'all' || i < r.waves ? 'bad' : 'ok'}`}>{w * 100}% {strategy === 'all' || i < r.waves ? 'hit' : 'safe'} </span>)}</p>
      </>}
      controls={<>
        <Seg label="Release" value={strategy} onChange={setStrategy} options={[{ v: 'all', l: 'All at once' }, { v: 'waves', l: 'In waves' }]} />
        <Seg label="The change" value={kind} onChange={setKind} options={[{ v: 'errors', l: 'Causes errors' }, { v: 'boot', l: 'Crashes on start' }]} />
        <Slider label="Minutes until the errors show" value={shows} min={1} max={60} disabled={kind === 'boot'} onChange={setShows} />
        <Slider label="Minutes to watch each wave" value={bake} min={5} max={60} step={5} disabled={strategy === 'all'} onChange={setBake} />
        <Check label="Automatic rollback" checked={auto} onChange={setAuto} />
      </>}
      stats={<>
        <Stat label="Errors last" value={r.minutes === null ? 'until repaired' : `${r.minutes} min`} tone={r.minutes === null || r.minutes > 20 ? 'bad' : 'ok'} />
        <Stat label="To repair by hand" value={num(r.manual)} tone={r.manual ? 'bad' : 'ok'} />
      </>}
      note="Assumes 2 minutes to notice a visible fault, 5 minutes for an automatic rollback and 45 for a manual one."
    />
  );
}

export function BlockchainDemo() {
  const [edited, setEdited] = useState(0); const [share, setShare] = useState(10); const [z, setZ] = useState(3);
  const blocks = M.chain(edited);
  const redo = blocks.filter((b) => !b.ok).length;
  const p = M.catchUp(share / 100, z);
  return (
    <Demo
      stage={<>
        <div className="x-row3">
          {blocks.map((b) => (
            <div key={b.n} className={`x-box ${b.ok ? 'ok' : 'bad'}`}>
              <b>Block {b.n}</b>
              pays {b.amount}<br />
              <small>prev {b.prev.slice(0, 6)}<br />hash {b.hash.slice(0, 6)}</small>
            </div>
          ))}
        </div>
        <p className="pb-hintline">{edited ? <>Block {edited} was changed. To hide it, <b>{redo}</b> block{redo > 1 ? 's' : ''} must be made again, faster than the others add new ones.</> : 'Every block names the hash of the one before.'}</p>
      </>}
      controls={<>
        <Seg label="Change the amount in block" value={edited} onChange={setEdited} options={[0, 1, 2, 3, 4, 5, 6].map((v) => ({ v, l: v || '–' }))} />
        <Slider label="Attacker’s share of the power" value={share} min={5} max={60} step={5} onChange={setShare} fmt={(v) => `${v}%`} />
        <Slider label="Blocks added after yours" value={z} min={0} max={12} onChange={setZ} />
      </>}
      stats={<Stat label="Chance the attacker ever catches up" value={p >= 0.001 ? `${(p * 100).toFixed(p < 0.01 ? 2 : 1)}%` : 'under 0.1%'} tone={p > 0.1 ? 'bad' : p > 0.01 ? 'warn' : 'ok'} />}
      note="A toy hash, and a simplified chance: (share ÷ rest) to the power of the number of blocks."
    />
  );
}

export function CapacityDemo() {
  const [peak, setPeak] = useState(4000); const [growth, setGrowth] = useState(10); const [servers, setServers] = useState(20); const [target, setTarget] = useState(65); const [spares, setSpares] = useState(2); const [sale, setSale] = useState(1); const [lead, setLead] = useState(2);
  const r = M.capacity({ peak, growthPct: growth, servers, target: target / 100, spares, sale, leadWeeks: lead });
  const order = !Number.isFinite(r.orderInWeeks) ? 'not needed' : r.orderInWeeks <= 0 ? 'now' : `within ${Math.floor(r.orderInWeeks)} weeks`;
  return (
    <Demo
      stage={<>
        <LineChart series={[{ label: 'Peak load', data: r.series, color: '#4cc9f0', area: true }]} hlines={[{ y: r.usable, label: 'what you can carry' }]} yMax={Math.max(r.usable, ...r.series) * 1.1} xLabel="next 12 months" />
        <Legend items={[{ label: 'Forecast peak', color: '#4cc9f0' }, { label: 'Capacity at the target', color: '#ff3b4e' }]} />
      </>}
      controls={<>
        <Slider label="Peak requests per second today" value={peak} min={500} max={20000} step={500} onChange={setPeak} fmt={num} />
        <Slider label="Growth per month" value={growth} min={0} max={30} onChange={setGrowth} fmt={(v) => `${v}%`} />
        <Slider label="Servers you have (500/s each)" value={servers} min={3} max={100} onChange={setServers} />
        <Slider label="Target use at peak" value={target} min={40} max={95} step={5} onChange={setTarget} fmt={(v) => `${v}%`} />
        <Seg label="Spare servers" value={spares} onChange={setSpares} options={[0, 1, 2].map((v) => ({ v, l: `N+${v}` }))} />
        <Seg label="Planned event" value={sale} onChange={setSale} options={[1, 2, 3].map((v) => ({ v, l: v === 1 ? 'None' : `${v}× sale` }))} />
        <Slider label="Lead time in weeks" value={lead} min={0} max={12} onChange={setLead} />
      </>}
      stats={<>
        <Stat label="Servers needed now" value={r.needed} tone={r.needed > servers ? 'bad' : 'ok'} />
        <Stat label="Full in" value={r.months === 0 ? 'already full' : Number.isFinite(r.months) ? `${r.months.toFixed(1)} months` : 'never'} tone={r.months < 1 ? 'bad' : r.months < 3 ? 'warn' : 'ok'} />
        <Stat label="Order more" value={order} tone={order === 'now' ? 'bad' : 'ok'} />
      </>}
    />
  );
}
