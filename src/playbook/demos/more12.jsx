/* Simulator for lesson 148. The logic is in models12.js. */
import { useState } from 'react';
import { Demo, Slider, Seg, Check, Stat, Log } from '../ui.jsx';
import { ORDER, runOrder } from './models12.js';

export function WorkflowDemo() {
  const [engine, setEngine] = useState(false); const [crashAt, setCrash] = useState(3); const [recorded, setRec] = useState(true); const [idempotent, setIdem] = useState(true); const [shipFails, setShip] = useState(false);
  const r = runOrder({ engine, crashAt, recorded, idempotent, shipFails });
  return (
    <Demo
      stage={<>
        <p className="pb-hintline">One order, step by step.</p>
        <Log items={r.log} max={20} />
      </>}
      controls={<>
        <Seg label="The process is" value={engine} onChange={setEngine} options={[{ v: false, l: 'Plain code' }, { v: true, l: 'In an engine' }]} />
        <Slider label="Crash at step" value={crashAt} min={0} max={ORDER.length} onChange={setCrash} fmt={(v) => (v ? `${v}. ${ORDER[v - 1].label}` : 'no crash')} />
        <Check label="The step was recorded before the crash" checked={recorded} onChange={setRec} disabled={!engine || !crashAt} />
        <Check label="Calls carry an idempotency key" checked={idempotent} onChange={setIdem} />
        <Check label="Shipping fails for good" checked={shipFails} onChange={setShip} />
      </>}
      stats={<>
        <Stat label="Order" value={r.status} tone={r.status === 'stuck' ? 'bad' : r.status === 'refunded' ? 'warn' : 'ok'} />
        <Stat label="Card charged" value={`${r.charges}×`} tone={r.charges > 1 ? 'bad' : 'ok'} sub={r.refunds ? 'one refund' : ''} />
        <Stat label="Emails sent" value={r.emails} tone={r.emails > 1 ? 'bad' : 'ok'} />
      </>}
    />
  );
}
