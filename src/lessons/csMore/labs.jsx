import { useState } from 'react';
import { Btn, Demo, Slider, Stat } from '../../playbook/ui.jsx';
import { contains, emptyPool, finishTask, overlaps, poolSize, submitTask, subnetInfo } from './logic.js';
import './csMore.css';

/* ---------- subnet calculator ---------- */
export function SubnetLab() {
  const [cidr, setCidr] = useState('10.0.4.0/22');
  const [ip, setIp] = useState('10.0.7.20');
  const [other, setOther] = useState('10.0.6.0/24');
  const i = subnetInfo(cidr); const o = subnetInfo(other); const inside = contains(i, ip);
  const field = (label, value, set, note, tone) => (
    <label className="cm-field"><span>{label}</span><input value={value} onChange={(e) => set(e.target.value)} spellCheck="false" autoComplete="off" /><small className={tone}>{note}</small></label>
  );
  return (
    <Demo
      stage={<div className="cm-fields">
        {field('Address block', cidr, setCidr, i.error || `${i.first} to ${i.last}`, i.error ? 'bad' : '')}
        {field('Is this address inside?', ip, setIp, inside === null ? 'Write it like 10.0.7.20' : inside ? 'Yes, it is inside' : 'No, it is outside', inside ? 'ok' : 'bad')}
        {field('Does this block overlap?', other, setOther, o.error || i.error || (overlaps(i, o) ? 'They overlap, so you cannot connect these two networks' : 'No overlap'), o.error || overlaps(i, o) ? 'bad' : 'ok')}
        {!i.error && <div className="cm-bits" role="img" aria-label={`${i.prefix} network bits and ${32 - i.prefix} host bits`}>
          {Array.from({ length: 32 }, (_, b) => <i key={b} className={b < i.prefix ? 'net' : 'host'} />)}
          <span><b className="net">{i.prefix} network bits</b> · <b className="host">{32 - i.prefix} host bits</b></span>
        </div>}
      </div>}
      controls={!i.error && <>
        <Stat label="Addresses" value={i.size.toLocaleString('en-US')} sub={`2 to the power ${32 - i.prefix}`} />
        <Stat label="Usable for hosts" value={i.usable.toLocaleString('en-US')} sub={i.aws === null ? 'AWS allows /16 to /28 only' : `${i.aws.toLocaleString('en-US')} in AWS, which keeps 5`} />
        <Stat label="Mask" value={i.mask} sub={i.isPrivate ? 'Private range' : 'Not a private range'} />
      </>}
      note="Try it in your head first: a /24 is 256 addresses, and each step down doubles it. /23 is 512, /22 is 1,024."
    />
  );
}

/* ---------- thread pool ---------- */
const SAY = {
  core: (l) => `Task ${l.id}: fewer than “core” threads exist, so a new thread starts it.`,
  queue: (l) => `Task ${l.id}: all core threads are busy, so it waits in the queue. No new thread yet!`,
  extra: (l) => `Task ${l.id}: the queue is full, so only now an extra thread starts.`,
  reject: (l) => `Task ${l.id}: queue full and maximum reached. Rejected.`,
  done: (l) => `Task ${l.id} is done.${l.started ? ` Its thread takes task ${l.started} from the queue.` : ''}`,
};
export function ThreadPoolLab() {
  const [cfg, setCfg] = useState({ core: 2, max: 4, queue: 3 });
  const [s, setS] = useState(emptyPool);
  const [size, setSize] = useState({ cores: 8, wait: 90, cpu: 10 });
  const set = (k) => (v) => { setCfg((c) => ({ ...c, [k]: v })); setS(emptyPool); };
  const max = Math.max(cfg.core, cfg.max);
  return (
    <Demo
      stage={<div className="cm-pool">
        <h5>Threads ({s.running.length} of at most {max})</h5>
        <div className="cm-slots">{Array.from({ length: max }, (_, i) => <span key={i} className={`${s.running[i] ? 'busy' : ''} ${i < cfg.core ? 'core' : 'extra'}`}>{s.running[i] ? `T${s.running[i]}` : i < cfg.core ? 'core' : 'extra'}</span>)}</div>
        <h5>Queue ({s.queued.length} of {cfg.queue})</h5>
        <div className="cm-slots">{Array.from({ length: cfg.queue }, (_, i) => <span key={i} className={s.queued[i] ? 'wait' : ''}>{s.queued[i] ? `T${s.queued[i]}` : '·'}</span>)}{!cfg.queue && <em>no queue</em>}</div>
        <p className={`cm-say ${s.last?.kind || ''}`} aria-live="polite">{s.last ? SAY[s.last.kind](s.last) : 'Predict: with core 2, queue 3 and maximum 4, which task is the first to get an extra thread? Then submit tasks one by one.'}</p>
        <div className="cm-row"><Btn tone="primary" onClick={() => setS((x) => submitTask(x, cfg))}>Submit a task</Btn><Btn onClick={() => setS(finishTask)} disabled={!s.running.length}>Finish the oldest</Btn><Btn onClick={() => setS(emptyPool)}>Reset</Btn></div>
      </div>}
      controls={<>
        <Slider label="Core threads" value={cfg.core} min={1} max={6} onChange={set('core')} />
        <Slider label="Queue capacity" value={cfg.queue} min={0} max={8} onChange={set('queue')} />
        <Slider label="Maximum threads" value={cfg.max} min={1} max={8} onChange={set('max')} />
        <Stat label="Finished / rejected" value={`${s.done} / ${s.rejected}`} tone={s.rejected ? 'bad' : ''} />
      </>}
      extra={<div className="cm-size">
        <h5>How many threads for work that waits?</h5>
        <div className="cm-sizegrid">
          <Slider label="CPU cores" value={size.cores} min={1} max={64} onChange={(v) => setSize((z) => ({ ...z, cores: v }))} />
          <Slider label="Waiting per task (ms)" value={size.wait} min={0} max={500} step={5} onChange={(v) => setSize((z) => ({ ...z, wait: v }))} />
          <Slider label="Computing per task (ms)" value={size.cpu} min={1} max={100} onChange={(v) => setSize((z) => ({ ...z, cpu: v }))} />
        </div>
        <p className="pb-note">{size.cores} × (1 + {size.wait} ÷ {size.cpu}) = <b>{poolSize(size.cores, size.wait, size.cpu)} threads</b>. Then lower it to what the database or partner can take.</p>
      </div>}
    />
  );
}
