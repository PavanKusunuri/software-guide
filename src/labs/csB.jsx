import { useState } from 'react';
import { Demo, Slider, Seg, Btn, Stat, Check, LineChart, Legend, fmtMs } from '../playbook/ui.jsx';
import { tcpRun, newLsm, lsmPut, lsmGet, lsmCompact, LSM_LIMIT } from './csLogic.js';
import { Lines, useLines } from './csA.jsx';

/* 8 */
export function TcpDemo() {
  const [kb, setKb] = useState(100); const [rtt, setRtt] = useState(100); const [mbps, setMbps] = useState(50); const [loss, setLoss] = useState(0); const [warm, setWarm] = useState(false);
  const r = tcpRun({ kb, rtt, mbps, lossAt: loss, warm }); const wire = (kb * 1024 * 8) / (mbps * 1e6) * 1000;
  return (
    <Demo
      stage={<>
        <LineChart h={190} yMax={Math.max(20, ...r.cw) * 1.1} xLabel="round trips" area series={[{ label: 'cwnd', color: '#4cc9f0', data: r.cw.length > 1 ? r.cw : [...r.cw, ...r.cw], area: true }]} hlines={r.bdp < Math.max(20, ...r.cw) ? [{ y: r.bdp, label: 'line is full', color: '#f5c542' }] : []} vlines={loss && loss <= r.rounds ? [{ x: loss - 1, label: 'loss', color: '#ff3b4e' }] : []} />
        <Legend items={[{ label: 'Congestion window (packets in flight)', color: '#4cc9f0' }]} />
        <div className="lbc-bar" role="img" aria-label="Where the time goes">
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
        <div className={`pb-card slim ${seen('memtable') ? 'lbc-seen' : ''}`}><b>🧠 Memtable (memory, {Object.keys(s.mem).length}/{LSM_LIMIT})</b><div className="lbc-kv">{Object.entries(s.mem).map(([a, v]) => <i key={a} className={look?.k === a ? 'hit' : ''}>{a}=v{v}</i>)}{!Object.keys(s.mem).length && <span className="pb-dim small">empty</span>}</div></div>
        {s.files.map((f, i) => { const p = seen(`file ${i + 1}`); return <div key={s.files.length - i} className={`pb-card slim ${p ? (p.skip ? 'lbc-skip' : 'lbc-seen') : ''}`}><b>📄 File {i + 1} {i === 0 && '(newest)'} <small className="pb-dim">{p?.skip ? 'skipped by Bloom filter' : p ? 'read from disk' : ''}</small></b><div className="lbc-kv">{f.map(([a, v]) => <i key={a} className={look?.k === a && p?.hit ? 'hit' : ''}>{a}=v{v}</i>)}</div></div>; })}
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

