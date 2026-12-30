import { useState } from 'react';
import { Badge, Chapter, Slider, Sources } from '../../casekit/ui.jsx';
import { fmt } from '../../casekit/sim.js';

// How often two different people look the same to each reader, for one comparison. Teaching numbers.
const SIGNS = { finger: ['👆 Two fingers', 1e-6], face: ['🙂 Face', 1e-4], iris: ['👁️ Two irises', 1e-8] };
const SIZES = [['A village', 1e3], ['A city', 1e6], ['A state', 1e8], ['India', 1.34e9]];

const chance = (x) => (x >= 0.9995 ? 'certain' : x >= 0.01 ? `${(x * 100).toFixed(x < 0.1 ? 1 : 0)}%` : x < 1e-9 ? 'almost never' : `1 in ${fmt(1 / x)}`);
const count = (x) => (x >= 1 ? fmt(x) : x > 0.01 ? x.toFixed(2) : 'about 0');

export default function Lab() {
  const [on, setOn] = useState({ finger: true, face: false, iris: false });
  const [pos, setPos] = useState(6);
  const [strict, setStrict] = useState(0);
  const n = pos >= 9.1 ? 1.34e9 : Math.round(10 ** pos);
  const used = Object.keys(SIGNS).filter((k) => on[k]);
  // A stricter rule makes false alarms rarer, and refuses more genuine people.
  const rate = used.reduce((p, k) => p * SIGNS[k][1], 1) * 10 ** -strict;
  const refuse = Math.min(0.9, 0.02 * 2.2 ** strict / used.length ** 2);
  const alarms = n * rate;
  const any = -Math.expm1(n * Math.log1p(-rate));
  const toggle = (k) => { if (on[k] && used.length === 1) return; setOn({ ...on, [k]: !on[k] }); };
  return (
    <Chapter id="lab" eyebrow="🔎 False match lab" title="Almost perfect is not enough" lead="A new person comes to enrol, and the system compares them with everybody. Choose what it compares and how many people are already there. How often does it accuse the wrong person?">
      <div className="ck-two">
        <div className="panel">
          <div className="ck-lab-row" role="group" aria-label="What to compare">{Object.entries(SIGNS).map(([k, [label]]) => <button key={k} className={`chip ${on[k] ? 'on' : ''}`} aria-pressed={on[k]} onClick={() => toggle(k)}>{on[k] ? '✓ ' : ''}{label}</button>)}</div>
          <Slider label="People already enrolled" min={3} max={9.1} step={0.1} value={pos} text={fmt(n)} onChange={setPos} />
          <Slider label="How strict is the match?" min={0} max={4} step={1} value={strict} text={['Normal', 'Careful', 'Strict', 'Very strict', 'Extreme'][strict]} onChange={setStrict} />
          <div className="ck-stats">
            <div><span>Wrong in one comparison</span><b>{chance(rate)}</b></div><div><span>False alarms for each new person</span><b style={{ color: alarms > 1 ? '#ff6b73' : alarms > 0.01 ? '#f5c542' : '#2ecc71' }}>{count(alarms)}</b></div><div><span>Real people not recognised</span><b style={{ color: refuse > 0.05 ? '#ff6b73' : refuse > 0.01 ? '#f5c542' : '#2ecc71' }}>{chance(refuse)}</b></div>
          </div>
          <Badge level="model" /><Sources keys={['abis']} />
        </div>
        <div className="panel">
          <h3 className="ck-h3">Chance of at least one false alarm</h3>
          <div className="ck-bars">
            {SIZES.map(([name, size]) => { const x = -Math.expm1(size * Math.log1p(-rate)); return <div key={name} className="ck-bar"><span>{name} · {fmt(size)}</span><i><b style={{ width: `${Math.max(1, x * 100)}%`, background: x > 0.5 ? '#ff3b4e' : x > 0.01 ? '#f5c542' : '#2ecc71' }} /></i><em>{chance(x)}</em></div>; })}
          </div>
          <p className="ctl-hint" style={{ marginTop: 12 }}>The same reader, with the same quality, in every row. Only the number of people changes. A phone that knows one owner never meets this problem.</p>
        </div>
      </div>
      <p className={`ck-verdict ${alarms > 1 ? 'bad' : refuse > 0.05 ? 'bad' : alarms > 0.01 ? 'warn' : 'good'}`} aria-live="polite">
        {alarms > 1 ? <><b>Every new person looks like {fmt(alarms)} {alarms < 1.5 ? 'other' : 'others'}.</b> {strict < 2 ? 'Add another sign, or be stricter.' : 'Being stricter is not enough. Add another sign.'}</>
          : refuse > 0.05 ? <><b>Few false alarms, but now it fails to recognise {chance(refuse)} of real people.</b> Being strict only moves the mistakes. Another sign reduces both kinds.</>
            : alarms > 0.01 ? <><b>Nearly good.</b> About {chance(any)} of new people would need a second look. With a million a day, that is {fmt(any * 1e6)} cases for human reviewers.</>
              : <><b>This works for {fmt(n)} people.</b> {used.length > 1 ? 'Signs that fail for different reasons multiply their strength.' : 'Now make the crowd bigger and see if it still does.'}</>}
        {' '}In reality fingers, eyes and face are not fully independent, so the gain is smaller than here.
      </p>
    </Chapter>
  );
}
