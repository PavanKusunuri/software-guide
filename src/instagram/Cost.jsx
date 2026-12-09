import { useMemo, useState } from 'react';
import { Badge, Sources } from './Badge.jsx';
import { ArchSvg, Flow, ChapterHead } from './boxes.jsx';
import { logScale } from './Controls.jsx';
import { bill, BASELINE, OPTIMISED, CATEGORIES } from './cost.js';
import { fmt, money } from './sim.js';

const DAU = logScale([100_000, 2_000_000_000]);

const ENCODE = {
  view: [980, 210],
  nodes: [
    { id: 'u1', x: 80, y: 50, w: 130, h: 54, icon: '🎬', title: 'Upload' },
    { id: 'p1', x: 330, y: 50, w: 220, h: 54, icon: '⚙️', title: 'Encode progressive', sub: 'for old apps' },
    { id: 'a1', x: 660, y: 50, w: 280, h: 54, icon: '🔥', title: 'Encode again for ABR', sub: '86 s of CPU in Meta’s test', tone: 'bad' },
    { id: 'u2', x: 80, y: 155, w: 130, h: 54, icon: '🎬', title: 'Upload' },
    { id: 'p2', x: 330, y: 155, w: 220, h: 54, icon: '⚙️', title: 'Encode progressive', sub: 'once' },
    { id: 'a2', x: 660, y: 155, w: 280, h: 54, icon: '📦', title: 'Repackage into ABR', sub: '0.36 s of CPU in the same test', tone: 'good' },
  ],
  edges: [['u1', 'p1'], ['p1', 'a1', 'before'], ['u2', 'p2'], ['p2', 'a2', 'after']],
};

function Bars({ before, after }) {
  const max = Math.max(...CATEGORIES.flatMap(([k]) => [before.parts[k], after.parts[k]]), 1);
  return (
    <div className="ig-bars">
      <div className="ig-barlegend"><span><i className="base" />Starting design</span><span><i className="yours" />Your design</span></div>
      {CATEGORIES.map(([k, label]) => (
        <div key={k} className="ig-barrow">
          <span className="ig-barname">{label}</span>
          <div>
            {[['base', before.parts[k], 'Starting design'], ['yours', after.parts[k], 'Your design']].map(([cls, v, who]) => (
              <div key={cls} className="ig-bar" title={`${who}: ${label} ${money(v)} a month`}>
                <i className={cls} style={{ width: `${Math.max(0.4, (v / max) * 78)}%` }} />
                <span>{money(v)}</span>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function CostLab() {
  const [dau, setDau] = useState(300_000_000);
  const [lv, setLv] = useState(BASELINE);
  const before = useMemo(() => bill(dau, BASELINE), [dau]);
  const after = useMemo(() => bill(dau, lv), [dau, lv]);
  const saved = 1 - after.total / before.total;
  const set = (k) => (v) => setLv((c) => ({ ...c, [k]: v }));

  const toggle = (k, label, level) => (
    <label className="toggle">
      <input type="checkbox" checked={lv[k]} onChange={(e) => set(k)(e.target.checked)} />
      <span className="track"><span className="thumb" /></span>
      <span>{label} <Badge level={level} /></span>
    </label>
  );
  const range = (k, label, min, max, level, disabled) => (
    <label className="ig-slider">
      <span>{label} <Badge level={level} /><b>{lv[k]}%</b></span>
      <input type="range" min={min} max={max} value={lv[k]} disabled={disabled} onChange={(e) => set(k)(+e.target.value)} aria-label={label} />
    </label>
  );

  return (
    <div className="panel">
      <div className="ig-title"><h3>🧾 Cut the bill</h3><Badge level="model" /></div>
      <label className="ig-slider">
        <span>Daily users<b>{fmt(dau)}</b></span>
        <input type="range" min="0" max="100" step="0.5" value={DAU.toPos(dau)} onChange={(e) => setDau(DAU.fromPos(+e.target.value))} aria-label="Daily users for the cost lab" />
      </label>

      <div className="ig-costgrid">
        <div>
          <div className="ig-row">
            <button className="btn small" onClick={() => setLv(OPTIMISED)}>✨ Apply every saving</button>
            <button className="btn small ghost" onClick={() => setLv(BASELINE)}>↺ Starting design</button>
          </div>
          {toggle('cdn', 'Serve media through a CDN', 'general')}
          {range('hit', 'CDN hit ratio', 70, 99, 'model', !lv.cdn)}
          {toggle('cache', 'memcache in front of the database', 'documented')}
          {toggle('repack', 'Repackage video instead of re-encoding', 'documented')}
          {range('warm', 'Older media on erasure coding', 0, 90, 'documented')}
          {toggle('precompute', 'Precompute rankings off-peak', 'documented')}
          {range('efficiency', 'CPU saved by profiling', 0, 30, 'documented')}
          {toggle('autoscale', 'Scale stateless tiers with the daily curve', 'general')}
        </div>
        <div>
          <div className="ig-sums" aria-live="polite">
            <div><b>{money(before.total)}</b><span>starting design, per month</span></div>
            <div><b>{money(after.total)}</b><span>your design, per month</span></div>
            <div><b className={saved >= 0 ? 'green' : 'red'}>{saved >= 0 ? '−' : '+'}{Math.abs(Math.round(saved * 100))}%</b><span>{saved >= 0 ? 'saved' : 'more expensive'}</span></div>
          </div>
          <Bars before={before} after={after} />
          <p className="ig-note">
            After 3 years of uploads: about {fmt(after.logicalTB / 1000)} PB of media, stored as {fmt((after.logicalTB * after.factor) / 1000)} PB of disk ({after.factor.toFixed(1)}× each byte).
          </p>
          <details className="ig-tableview">
            <summary>Show as a table</summary>
            <table className="ig-table">
              <thead><tr><th>Cost area</th><th>Starting</th><th>Yours</th></tr></thead>
              <tbody>{CATEGORIES.map(([k, label]) => <tr key={k}><th>{label}</th><td>{money(before.parts[k])}</td><td>{money(after.parts[k])}</td></tr>)}</tbody>
            </table>
          </details>
        </div>
      </div>
      <p className="ig-note">The prices are invented to compare choices, and are not Meta’s or any cloud’s. A badge says the <i>technique</i> is sourced; the size of its saving here is still this model’s. For example, Meta’s 94% applies to its basic adaptive-streaming encodes, which this model assumes were 40% of media-worker time.</p>
    </div>
  );
}

export default function Cost() {
  return (
    <section id="ig-cost" className="section">
      <ChapterHead n="8 · Cost optimisation" title="At this size, efficiency is a feature">
        A free product lives or dies on the cost per user. Pull the levers and see which ones actually matter.
      </ChapterHead>
      <CostLab />
      <div className="panel">
        <div className="ig-title"><h3>🎞️ Video: stop doing the same work twice</h3><Badge level="documented" /></div>
        <ArchSvg id="encode" label="Re-encoding for adaptive streaming compared with repackaging" {...ENCODE} />
        <p className="ig-blurb">Meta found more than 80% of video processing went on basic encodings, while the advanced ones covered only 15% of watch time. Repackaging cut the cost of the basic adaptive versions by 94%, and the freed compute was spent on better encodes for popular videos.</p>
        <Sources keys={['video']} />
      </div>
      <div className="ig-two">
        <div className="panel">
          <div className="ig-title"><h3>🧊 Cold storage for old photos</h3><Badge level="documented" /></div>
          <p className="ig-blurb">Disk bytes used for each byte of media (Facebook’s f4 paper):</p>
          <div className="ig-repl">
            {[['Hot copies (Haystack)', 3.6], ['f4, one data centre', 2.8], ['f4 with cross-site XOR', 2.1]].map(([label, v]) => (
              <div key={label}>
                <span>{label}</span>
                <div><i style={{ width: `${(v / 3.6) * 100}%` }} /></div>
                <b>{v}×</b>
              </div>
            ))}
          </div>
          <p className="ig-note">The paper is about Facebook’s files, not specifically Instagram’s.</p>
          <Sources keys={['f4']} />
        </div>
        <div className="panel">
          <div className="ig-title"><h3>🔥 “Make the servers count”</h3><Badge level="documented" /></div>
          <Flow steps={['monitor CPU per endpoint', 'find the hot code', 'optimise', 'repeat']} tone="good" />
          <p className="ig-blurb">Instagram’s slides describe measuring CPU instructions, profiling continuously, rewriting stable hot functions in Cython or C++, and sharing memory between processes so each machine runs more of them.</p>
          <Sources keys={['qcon']} />
        </div>
      </div>
    </section>
  );
}
