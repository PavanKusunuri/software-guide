import { useState } from 'react';
import { Demo, Slider, Seg, Btn, Stat, Check, LineChart, Legend, fmtMs } from '../playbook/ui.jsx';
import { tcpRun, newLsm, lsmPut, lsmGet, lsmCompact, LSM_LIMIT } from './logic.js';
import { Lines, useLines } from './demosA.jsx';

/* 8 */
export function TcpDemo() {
  const [kb, setKb] = useState(100); const [rtt, setRtt] = useState(100); const [mbps, setMbps] = useState(50); const [loss, setLoss] = useState(0); const [warm, setWarm] = useState(false);
  const r = tcpRun({ kb, rtt, mbps, lossAt: loss, warm }); const wire = (kb * 1024 * 8) / (mbps * 1e6) * 1000;
  return (
    <Demo
      stage={<>
        <LineChart h={190} yMax={Math.max(20, ...r.cw) * 1.1} xLabel="round trips" area series={[{ label: 'cwnd', color: '#4cc9f0', data: r.cw.length > 1 ? r.cw : [...r.cw, ...r.cw], area: true }]} hlines={r.bdp < Math.max(20, ...r.cw) ? [{ y: r.bdp, label: 'line is full', color: '#f5c542' }] : []} vlines={loss && loss <= r.rounds ? [{ x: loss - 1, label: 'loss', color: '#ff3b4e' }] : []} />
        <Legend items={[{ label: 'Congestion window (packets in flight)', color: '#4cc9f0' }]} />
        <div className="cs-bar" role="img" aria-label="Where the time goes">
          {r.setup > 0 && <span style={{ flex: r.setup, background: '#b57bff' }}>TCP + TLS · {fmtMs(r.setup * rtt)}</span>}
          <span style={{ flex: r.rounds, background: '#2a7fa0' }}>{r.rounds} round trip{r.rounds > 1 ? 's' : ''} of data · {fmtMs(r.rounds * rtt)}</span>
        </div>
      </>}
      controls={<>
        <Slider label="Response size" value={kb} min={10} max={5000} step={10} onChange={setKb} fmt={(v) => `${v} KB`} />
        <Slider label="Round-trip time" value={rtt} min={5} max={300} step={5} onChange={setRtt} fmt={(v) => `${v} ms`} hint="Same city 5, India to US about 200 or more." />
        <Slider label="Bandwidth" value={mbps} min={5} max={1000} step={5} onChange={setMbps} fmt={(v) => `${v} Mbit/s`} />
        <Slider label="Lose a packet in round" value={loss} min={0} max={10} onChange={setLoss} fmt={(v) => v || 'none'} />
        <Check label="Connection already open" checked={warm} onChange={setWarm} hint="Keep-alive: no handshake." />
      </>}
      stats={<>
        <Stat label="Total time" value={fmtMs(r.ms)} tone={r.ms > 1000 ? 'bad' : r.ms > 400 ? 'warn' : 'ok'} />
        <Stat label="Time the bytes need" value={fmtMs(wire)} sub="if only bandwidth mattered" />
        <Stat label="Speed you get" value={`${((kb * 8.192) / r.ms).toFixed(1)} Mbit/s`} sub={`of ${mbps}`} />
      </>}
      note="Simplified: 10 packets to start, one more round trip each for TCP and TLS 1.3, and loss halves the window. The size of the request itself is ignored."
    />
  );
}

/* 9 */
function waterfall(v, files, rtt, lossOn) {
  const setup = v === 'h3' ? 1 : 2; const start = setup * rtt; const dl = 12; const rows = [];
  for (let i = 0; i < files; i++) {
    const lane = i % 6; const wave = Math.floor(i / 6);
    const a = v === 'h1' ? start + wave * (rtt + dl) : start; const recv = v === 'h1' ? dl : dl * (1 + i * 0.35);
    rows.push({ i, lane, a, b: a + rtt + recv, stall: 0 });
  }
  if (lossOn) {
    const hit = 1; const extra = rtt * 1.5;
    rows.forEach((r) => {
      const same = v === 'h1' ? r.lane === hit : v === 'h2' ? r.i >= hit : r.i === hit;
      if (!same) return;
      if (v === 'h1' && r.i > hit) { r.a += extra; r.b += extra; } else { r.stall = extra; r.b += extra; }
    });
  }
  return { rows, setup: start, end: Math.max(...rows.map((r) => r.b)) };
}
const HV = [['h1', 'HTTP/1.1 (6 connections)'], ['h2', 'HTTP/2 (1 TCP connection)'], ['h3', 'HTTP/3 (1 QUIC connection)']];
export function HttpDemo() {
  const [files, setFiles] = useState(24); const [rtt, setRtt] = useState(100); const [loss, setLoss] = useState(false);
  const W = HV.map(([v, l]) => ({ v, l, ...waterfall(v, files, rtt, loss) })); const max = Math.max(...W.map((w) => w.end)); const rowH = Math.max(3, 96 / files);
  return (
    <Demo
      stage={W.map((w) => (
        <div key={w.v} className="cs-wf">
          <div className="pb-ctl-head"><span>{w.l}</span><b>{fmtMs(w.end)}</b></div>
          <svg viewBox="0 0 600 104" className="pb-svg" preserveAspectRatio="none" role="img" aria-label={`${w.l} finishes in ${Math.round(w.end)} ms`}>
            <rect x="0" y="2" width={(w.setup / max) * 596} height="100" fill="#b57bff" opacity=".35" />
            {w.rows.map((r) => { const x = (r.a / max) * 596; const e = ((r.b - r.stall) / max) * 596; return <g key={r.i}><rect x={x} y={4 + r.i * rowH} width={Math.max(1, e - x)} height={rowH * 0.75} fill="#4cc9f0" /><rect x={e} y={4 + r.i * rowH} width={(r.stall / max) * 596} height={rowH * 0.75} fill="#ff3b4e" /></g>; })}
          </svg>
        </div>
      ))}
      controls={<>
        <Slider label="Files on the page" value={files} min={1} max={60} onChange={setFiles} />
        <Slider label="Round-trip time" value={rtt} min={10} max={400} step={10} onChange={setRtt} fmt={(v) => `${v} ms`} />
        <Check label="Lose one packet (file 2)" checked={loss} onChange={setLoss} hint="Red shows time spent waiting for it." />
        <Legend items={[{ label: 'connect', color: '#b57bff' }, { label: 'download', color: '#4cc9f0' }, { label: 'stalled', color: '#ff3b4e' }]} />
      </>}
      stats={W.map((w) => <Stat key={w.v} label={w.l.split(' (')[0]} value={fmtMs(w.end)} tone={w.end === Math.min(...W.map((x) => x.end)) ? 'ok' : ''} sub={loss ? `${w.rows.filter((r) => r.stall).length} file(s) stalled` : ''} />)}
      note="A teaching model with equal-sized files. In HTTP/2 one loss turns every unfinished file red. In HTTP/3 only the affected file waits."
    />
  );
}

/* 10 */
export function LsmDemo() {
  const [s, setS] = useState(newLsm); const [k, setK] = useState('k1'); const [bloom, setBloom] = useState(true); const [look, setLook] = useState(null); const [log, add, clear] = useLines(4);
  const put = (key) => { const r = lsmPut(s, key); setS(r.s); setLook(null); if (r.flushed) add(`💾 Memtable full: written to disk as one sorted file.`, 'ok'); };
  const many = () => { let x = s; let f = 0; for (let i = 0; i < 12; i++) { const r = lsmPut(x, `k${1 + Math.floor(Math.random() * 12)}`); x = r.s; f += r.flushed ? 1 : 0; } setS(x); setLook(null); add(`12 random writes, ${f} flush${f === 1 ? '' : 'es'}.`, ''); };
  const get = () => { const r = lsmGet(s, k, bloom); setLook({ k, ...r }); add(r.v ? `🔎 ${k} = v${r.v} after reading ${r.reads} file(s).` : `🔎 ${k} not found after reading ${r.reads} file(s).`, r.reads > 1 ? 'warn' : 'ok'); };
  const stored = s.files.reduce((a, f) => a + f.length, 0); const unique = new Set(s.files.flatMap((f) => f.map(([x]) => x))).size; const seen = (w) => look?.path.find((p) => p.where === w);
  return (
    <Demo
      stage={<>
        <div className={`pb-card slim ${seen('memtable') ? 'cs-seen' : ''}`}><b>🧠 Memtable (memory, {Object.keys(s.mem).length}/{LSM_LIMIT})</b><div className="cs-kv">{Object.entries(s.mem).map(([a, v]) => <i key={a} className={look?.k === a ? 'hit' : ''}>{a}=v{v}</i>)}{!Object.keys(s.mem).length && <span className="pb-dim small">empty</span>}</div></div>
        {s.files.map((f, i) => { const p = seen(`file ${i + 1}`); return <div key={s.files.length - i} className={`pb-card slim ${p ? (p.skip ? 'cs-skip' : 'cs-seen') : ''}`}><b>📄 File {i + 1} {i === 0 && '(newest)'} <small className="pb-dim">{p?.skip ? 'skipped by Bloom filter' : p ? 'read from disk' : ''}</small></b><div className="cs-kv">{f.map(([a, v]) => <i key={a} className={look?.k === a && p?.hit ? 'hit' : ''}>{a}=v{v}</i>)}</div></div>; })}
        {!s.files.length && <p className="pb-dim small">No files on disk yet. Write {LSM_LIMIT} different keys to cause a flush.</p>}
        <Lines items={log} />
      </>}
      controls={<>
        <Seg label="Key" value={k} onChange={setK} options={['k1', 'k2', 'k3', 'k4', 'k5', 'k99'].map((x) => ({ v: x, l: x }))} />
        <div className="pb-row"><Btn tone="primary" small onClick={() => put(k)}>Write {k}</Btn><Btn small onClick={get}>🔎 Read {k}</Btn></div>
        <Btn small onClick={many}>Write 12 random keys</Btn>
        <Btn small disabled={s.files.length < 2} onClick={() => { setS(lsmCompact(s)); setLook(null); add('🧬 Files merged. Only the newest version of each key stays.', 'ok'); }}>🧬 Compact</Btn>
        <Check label="Bloom filters" checked={bloom} onChange={setBloom} hint="Shown as perfect. Real ones are wrong about 1% of the time." />
        <Btn small onClick={() => { setS(newLsm()); setLook(null); clear(); }}>↺ Reset</Btn>
      </>}
      stats={<>
        <Stat label="Files read by last lookup" value={look ? look.reads : '—'} tone={look ? (look.reads > 1 ? 'warn' : 'ok') : ''} sub="read amplification" />
        <Stat label="Stored / useful entries" value={`${stored} / ${unique}`} tone={stored > unique ? 'warn' : 'ok'} sub="space amplification" />
        <Stat label="Write amplification" value={s.user && s.disk ? `${(s.disk / s.user).toFixed(1)}×` : '—'} sub="entries written to files ÷ your writes" />
      </>}
      note="A B+ tree would find any of these keys with one path from the root, but each update rewrites a whole page of 4 to 16 KB in a random place."
    />
  );
}

/* 11 */
const ISO = ['Read uncommitted', 'Read committed', 'Repeatable read', 'Serializable'];
const ANOM = {
  dirty: { l: 'Dirty read', stop: 1, rows: [['', 'UPDATE stock = 0 (not committed)'], ['SELECT stock', ''], ['', 'ROLLBACK']], bad: 'T1 read 0, a value that never officially existed.', good: 'T1 reads the old committed value.', fix: 'Any level from read committed up. PostgreSQL never allows dirty reads at all.' },
  nonrep: { l: 'Non-repeatable read', stop: 2, rows: [['SELECT price → 100', ''], ['', 'UPDATE price = 120; COMMIT'], ['SELECT price', '']], bad: 'The same query now says 120. A report with both numbers does not add up.', good: 'T1 still sees 100 until it ends.', fix: 'Read once and keep the value, or use repeatable read for reports.' },
  lost: { l: 'Lost update', stop: 2, rows: [['SELECT likes → 10', 'SELECT likes → 10'], ['UPDATE likes = 11; COMMIT', ''], ['', 'UPDATE likes = 11; COMMIT']], bad: 'Two likes, but the counter went up by one.', good: 'T2 gets a serialization error and must retry (PostgreSQL behaviour).', fix: 'UPDATE likes = likes + 1. One atomic statement needs no higher level.' },
  phantom: { l: 'Phantom', stop: 2, rows: [['COUNT bookings 9–10 → 0', ''], ['', 'INSERT booking 9–10; COMMIT'], ['COUNT bookings 9–10', '']], bad: 'A row appeared from nowhere: the count is now 1.', good: 'The snapshot stays the same: still 0.', fix: 'The SQL standard allows phantoms at repeatable read, but snapshot-based databases such as PostgreSQL prevent them there.' },
  skew: { l: 'Write skew', stop: 3, rows: [['COUNT on call → 2', 'COUNT on call → 2'], ['Asha goes off call', 'Ravi goes off call'], ['COMMIT', 'COMMIT']], bad: 'Nobody is on call. Both transactions followed the rule.', good: 'One of them fails with a serialization error and must retry.', fix: 'Lock the rows you based the decision on: SELECT … FOR UPDATE.' },
};
export function IsolationDemo() {
  const [lvl, setLvl] = useState(1); const [a, setA] = useState('nonrep'); const X = ANOM[a]; const hit = lvl < X.stop;
  return (
    <Demo
      stage={<>
        <Seg label="Anomaly" value={a} onChange={setA} options={Object.entries(ANOM).map(([v, o]) => ({ v, l: o.l }))} />
        <div className="cs-tx"><b>T1</b><b>T2</b>{X.rows.map(([l, r], i) => [<code key={`l${i}`} className={l ? '' : 'e'}>{l || '·'}</code>, <code key={`r${i}`} className={r ? '' : 'e'}>{r || '·'}</code>])}</div>
        <p className={`pb-flag ${hit ? 'bad' : ''}`}>{hit ? `💥 ${X.bad}` : `✅ ${X.good}`}</p>
        <p className="pb-dim small"><b>Cheaper fix:</b> {X.fix}</p>
        <div className="sx-tablewrap"><table className="pb-table cs-iso"><thead><tr><th>Level</th>{Object.values(ANOM).map((o) => <th key={o.l}>{o.l}</th>)}</tr></thead><tbody>{ISO.map((n, i) => <tr key={n} className={i === lvl ? 'cur' : ''}><td>{n}</td>{Object.values(ANOM).map((o) => <td key={o.l} className={i < o.stop ? 'bad' : 'ok'}>{i < o.stop ? 'possible' : 'prevented'}</td>)}</tr>)}</tbody></table></div>
      </>}
      controls={<Seg label="Isolation level" value={lvl} onChange={setLvl} options={ISO.map((l, v) => ({ v, l }))} />}
      stats={<>
        <Stat label="This anomaly" value={hit ? 'possible' : 'prevented'} tone={hit ? 'bad' : 'ok'} />
        <Stat label="Still possible at this level" value={`${Object.values(ANOM).filter((o) => lvl < o.stop).length} of 5`} />
        <Stat label="Your code must" value={lvl >= 2 ? 'retry conflicts' : 'guard writes'} sub={lvl >= 2 ? 'expect SQLSTATE 40001' : 'atomic updates or locks'} />
      </>}
      note="Shown for snapshot-based repeatable read, as in PostgreSQL. MySQL differs: at repeatable read it does not raise an error for the lost update, so use an atomic update or FOR UPDATE there. PostgreSQL treats read uncommitted as read committed."
    />
  );
}

/* 12 */
const CRASH = [['mid', 'before the commit record'], ['log', 'just after “committed”'], ['page', 'after 1 of 2 pages reached disk']];
export function WalDemo() {
  const [wal, setWal] = useState(true); const [sync, setSync] = useState(true); const [at, setAt] = useState('page'); const [ran, setRan] = useState(false);
  const reset = (f) => (v) => { f(v); setRan(false); };
  const told = at !== 'mid'; const pages = at === 'page' ? { a: 400, b: 100 } : { a: 500, b: 100 };
  const logOk = wal && sync && at !== 'mid'; const after = logOk ? { a: 400, b: 200 } : wal ? (at === 'page' && !sync ? { a: 400, b: 100 } : { a: 500, b: 100 }) : pages;
  const total = after.a + after.b; const lost = told && !(after.a === 400 && after.b === 200); const torn = total !== 600; const good = !lost && !torn;
  const Disk = ({ t, v, note, bad }) => <div className={`pb-card slim ${bad ? 'danger' : ''}`}><small className="pb-dim">{t}</small><b>Asha {v.a} · Ravi {v.b}</b><small className={v.a + v.b === 600 ? 'ok' : 'bad'}>total {v.a + v.b}</small><small className="pb-dim">{note}</small></div>;
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">Asha (500) sends 100 to Ravi (100). The total must stay <b>600</b>.</p>
        <div className="pb-card slim"><b>📜 Log on disk</b><div className="cs-kv">{!wal ? <span className="pb-dim small">no log</span> : sync ? <><i>T1: Asha 500→400</i><i>T1: Ravi 100→200</i>{at !== 'mid' && <i className="hit">T1: COMMIT</i>}</> : <span className="bad small">Still in the OS buffer. Lost with the power.</span>}</div></div>
        <Btn tone="danger" onClick={() => setRan(true)} disabled={ran}>⚡ Cut the power {CRASH.find((c) => c[0] === at)[1]}</Btn>
        {ran && <><div className="pb-two"><Disk t="Pages on disk at the crash" v={pages} note={at === 'page' ? 'One page made it, one did not.' : 'Neither page was written yet.'} bad={pages.a + pages.b !== 600} /><Disk t="After restart and recovery" v={after} note={!wal ? 'Nothing to repair it with.' : logOk ? 'COMMIT is in the log: both changes redone.' : at === 'mid' ? 'No COMMIT in the log: the changes are discarded.' : 'The log never reached the disk.'} bad={!good} /></div>
          <p className={`pb-flag ${good ? '' : 'bad'}`}>{good ? (told ? '✅ The client was told “committed”, and it is.' : '✅ The client was never told “committed”, and nothing happened. All or nothing.') : torn ? '💥 Half a transfer. 100 has disappeared.' : '💥 The client was told “committed”, but the transfer is gone.'}</p></>}
      </>}
      controls={<>
        <Check label="Write-ahead log" checked={wal} onChange={reset(setWal)} />
        <Check label="fsync before “committed”" checked={sync && wal} onChange={reset((v) => wal && setSync(v))} hint="Really on disk, not only in a buffer." />
        <Seg label="Power fails…" value={at} onChange={reset(setAt)} options={CRASH.map(([v, l]) => ({ v, l }))} />
      </>}
      stats={<>
        <Stat label="Atomic" value={ran ? (torn ? 'no' : 'yes') : '—'} tone={ran ? (torn ? 'bad' : 'ok') : ''} sub="all or nothing" />
        <Stat label="Durable" value={ran ? (lost ? 'no' : 'yes') : '—'} tone={ran ? (lost ? 'bad' : 'ok') : ''} sub="committed means kept" />
      </>}
      note="With the log but no fsync, a changed page can reach the disk before its log record. That breaks the one rule: log first, page second."
    />
  );
}
