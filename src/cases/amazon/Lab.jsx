import { useState } from 'react';
import { Badge, Chapter, Sources } from '../../casekit/ui.jsx';

const N = 3;
const PRESETS = [['Dynamo’s common choice', 2, 2], ['Always accept writes', 1, 1], ['Always accept, careful reads', 1, 3], ['Strict writes, quick reads', 3, 1]];
const fresh = () => Array.from({ length: N }, () => ({ up: true, v: 1 }));

const Pick = ({ label, value, set }) => (
  <div className="ck-lab-row" role="group" aria-label={label}>
    <span>{label}</span>
    {[1, 2, 3].map((n) => <button key={n} className={`chip ${value === n ? 'on' : ''}`} aria-pressed={value === n} onClick={() => set(n)}>{n}</button>)}
  </div>
);

export default function Lab() {
  const [w, setW] = useState(2);
  const [r, setR] = useState(2);
  const [nodes, setNodes] = useState(fresh);
  const [latest, setLatest] = useState(1);
  const [msg, setMsg] = useState(['', 'Switch a copy off, add an item to the cart, then read the cart.']);

  const up = nodes.filter((n) => n.up).length;
  const toggle = (i) => setNodes((ns) => ns.map((n, j) => (j === i ? { ...n, up: !n.up } : n)));

  const write = () => {
    if (up < w) { setMsg(['bad', `Write refused. It needs ${w} copies to confirm and only ${up} can answer. The shopper sees an error.`]); return; }
    const v = latest + 1;
    // Worst case: only W copies have the write so far; the others receive it later.
    let left = w;
    setNodes((ns) => ns.map((n) => (n.up && left-- > 0 ? { ...n, v } : n)));
    setLatest(v);
    setMsg(['good', `Cart version ${v} saved. ${w} of ${N} copies have it so far; the rest will catch up.`]);
  };
  const read = () => {
    if (up < r) { setMsg(['bad', `Read refused. It needs ${r} answers and only ${up} copies are up.`]); return; }
    // Worst case: the oldest copies answer first.
    const seen = nodes.filter((n) => n.up).map((n) => n.v).sort((a, b) => a - b).slice(0, r);
    const best = Math.max(...seen);
    setMsg(best < latest
      ? ['warn', `Old cart! The copies that answered only knew version ${best}, but the latest is ${latest}. With R + W = ${r + w}, a read can miss the newest write.`]
      : ['good', `Correct cart, version ${best}. ${r + w > N ? `R + W = ${r + w} is more than ${N}, so the group that reads always overlaps the group that wrote.` : 'You were lucky this time: R + W is not more than N.'}`]);
  };
  const sync = () => { setNodes((ns) => ns.map((n) => (n.up ? { ...n, v: latest } : n))); setMsg(['', 'The copies compared notes in the background. Every running copy is up to date.']); };
  return (
    <Chapter id="lab" eyebrow="🗳️ Quorum lab" title="How many copies must agree?" lead="Your cart is stored on three machines. Choose how many must confirm a write (W) and answer a read (R), then break some.">
      <div className="ck-two">
        <div className="panel">
          <div className="ck-lab-row">{PRESETS.map(([name, a, b]) => <button key={name} className={`chip ${w === a && r === b ? 'on' : ''}`} onClick={() => { setW(a); setR(b); }}>{name}</button>)}</div>
          <Pick label="W: copies that confirm a write" value={w} set={setW} />
          <Pick label="R: copies that answer a read" value={r} set={setR} />
          <p className="ctl-hint">The lab always shows the unlucky case: the smallest number of copies gets the write, and the oldest copies answer first.</p>
          <Badge level="model" /><Sources keys={['dynamo']} />
        </div>
        <div className="panel">
          <div className="ck-nodes">
            {nodes.map((n, i) => (
              <button key={i} className={`ck-node ${!n.up ? 'off' : n.v < latest ? 'warn' : ''}`} aria-pressed={n.up} onClick={() => toggle(i)}>
                <b>{n.up ? '🟢' : '⚫'} Copy {i + 1}</b><small>{n.up ? `cart v${n.v}${n.v < latest ? ' (old)' : ''}` : `down, had v${n.v}`}</small><small>{n.up ? 'click to switch off' : 'click to restart'}</small>
              </button>
            ))}
          </div>
          <div className="btn-row">
            <button className="btn" onClick={write}>➕ Add an item</button><button className="btn" onClick={read}>👀 Read the cart</button><button className="btn ghost" onClick={sync}>🔄 Let them sync</button>
          </div>
          <p className={`ck-verdict ${msg[0]}`} aria-live="polite">{msg[1]}</p>
        </div>
      </div>
    </Chapter>
  );
}
