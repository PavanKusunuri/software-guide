import { useState } from 'react';
import { Badge, Chapter, Slider, Sources } from '../../casekit/ui.jsx';

const NAMES = ['US East', 'US West', 'Europe'];

export default function RegionLab() {
  const [use, setUse] = useState(75);
  const [up, setUp] = useState([true, true, true]);
  const alive = up.filter(Boolean).length;
  const load = alive ? (use * 3) / alive : 0;
  const served = alive ? Math.min(1, 100 / load) : 0;
  const toggle = (i) => setUp((u) => u.map((x, j) => (j === i ? !x : x)));
  const tone = load > 100 ? 'bad' : load > 85 ? 'warn' : '';
  return (
    <Chapter id="lab" eyebrow="🌍 Region lab" title="Lose a whole region" lead="Netflix members are spread over several AWS regions. Choose how full each region normally is, then click one to switch it off.">
      <div className="ck-two">
        <div className="panel">
          <Slider label="How full is each region on a normal evening?" min={30} max={95} step={1} value={use} text={`${use}%`} onChange={setUse} />
          <div className="ck-stats">
            <div><span>Members served</span><b style={{ color: served < 0.99 ? '#ff6b73' : '#2ecc71' }}>{Math.round(served * 100)}%</b></div>
            <div><span>Load on the rest</span><b>{alive ? `${Math.round(load)}%` : '–'}</b></div>
            <div><span>You pay for</span><b>{(100 / use).toFixed(2)}×</b><small className="ctl-hint"> what you use</small></div>
          </div>
          <Badge level="model" /><Sources keys={['failover']} />
        </div>
        <div className="panel">
          <h3 className="ck-h3">Click a region</h3>
          <div className="ck-nodes">
            {NAMES.map((n, i) => (
              <button key={n} className={`ck-node ${up[i] ? tone : 'off'}`} aria-pressed={!up[i]} onClick={() => toggle(i)}>
                <b>{up[i] ? '🌍' : '💥'} {n}</b><small>{up[i] ? `${Math.round(load)}% full` : 'offline, click to repair'}</small>
              </button>
            ))}
          </div>
        </div>
      </div>
      <p className={`ck-verdict ${served < 0.99 ? 'bad' : alive === 3 ? (use > 66 ? 'warn' : 'good') : 'good'}`} aria-live="polite">
        {alive === 0 ? <><b>Everything is dark.</b> No budget covers this.</>
          : served < 0.99 ? <><b>The rescue sinks the rescuers.</b> The remaining {alive === 2 ? 'regions receive' : 'region receives'} more than {alive === 2 ? 'they' : 'it'} can carry. {alive === 2 ? 'Stay below 67% on normal days and try again.' : 'Netflix says it keeps enough room to lose one region, not two.'}</>
            : alive < 3 ? <><b>Nobody noticed.</b> The spare room looked like waste until this moment.</>
              : use > 66 ? <><b>Healthy, but you are gambling.</b> Try losing a region.</> : <><b>Healthy, with room to lose one region.</b> Go ahead and break one.</>}
      </p>
    </Chapter>
  );
}
