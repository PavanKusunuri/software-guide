import { useState } from 'react';
import { Badge, Chapter, Slider, Sources } from '../../casekit/ui.jsx';
import Flow from './Flow.jsx';
import { TITLES, ladder, pickRung } from './models.js';

const STRATEGIES = [['fixed', 'Fixed ladder'], ['title', 'Per title'], ['shot', 'Per shot']];

function EncodingLab() {
  const [title, setTitle] = useState('animation');
  const [strategy, setStrategy] = useState('fixed');
  const [mbps, setMbps] = useState(3);
  const rungs = ladder(title, strategy);
  const pick = pickRung(rungs, mbps * 1000);
  const fixed = ladder(title, 'fixed');
  const fixedPick = pickRung(fixed, mbps * 1000);
  const delta = Math.round((rungs[rungs.length - 1].kbps / fixed[fixed.length - 1].kbps - 1) * 100);
  const encodes = strategy === 'fixed' ? rungs.length : strategy === 'title' ? 40 : 40 * TITLES[title].shots.length;

  return (
    <div className="panel">
      <h3 className="ck-h3">🧪 How many bits does this title need? <Badge level="model" /></h3>
      <div className="ck-lab-row" role="group" aria-label="Title">
        {Object.entries(TITLES).map(([k, t]) => <button key={k} className={`chip ${title === k ? 'on' : ''}`} aria-pressed={title === k} onClick={() => setTitle(k)}>{t.icon} {t.name}</button>)}
      </div>
      <div className="ck-lab-row" role="group" aria-label="Strategy">
        {STRATEGIES.map(([k, label]) => <button key={k} className={`chip ${strategy === k ? 'on' : ''}`} aria-pressed={strategy === k} onClick={() => setStrategy(k)}>{label}</button>)}
      </div>

      <div className="ck-two">
        <div className="nfx-scroll">
          <table className="nfx-table">
            <thead><tr><th>Resolution</th><th>Bitrate</th><th>Picture quality</th></tr></thead>
            <tbody>
              {rungs.map((r, i) => (
                <tr key={i} className={r === pick ? 'on' : ''}>
                  <th>{r.h}p</th>
                  <td>{r.kbps.toLocaleString('en-US')} kbps</td>
                  <td><span className="nfx-meter"><i style={{ width: `${r.q}%` }} /></span> {Math.round(r.q)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div>
          <Slider label="Viewer’s connection" min={0.5} max={10} step={0.5} value={mbps} text={`${mbps} Mbps`} onChange={setMbps} />
          <div className="ck-stats">
            <div><span>They get</span><b>{pick ? `${pick.h}p` : 'Stall'}</b></div>
            <div><span>Sent per hour</span><b>{pick ? ((pick.kbps * 3600) / 8e6).toFixed(1) : '0'} GB</b></div>
            <div><span>Encodes to build it</span><b>{encodes}</b></div>
          </div>
          <p className={`ck-verdict ${strategy !== 'fixed' && delta <= 0 ? 'good' : ''}`} aria-live="polite">
            {strategy === 'fixed'
              ? `Every title gets these six bitrates. On this connection you get ${fixedPick ? `${fixedPick.h}p at quality ${Math.round(fixedPick.q)}` : 'a stall'}. Now switch to “Per title”.`
              : delta <= 0
                ? `The top rung needs ${-delta}% fewer bits than the fixed ladder, for the quality an average title would get.`
                : `The top rung needs ${delta}% more bits. The fixed ladder was quietly giving this title a worse picture.`}
          </p>
        </div>
      </div>
      <p className="nfx-fine">The method follows published descriptions: try many resolution and bitrate pairs, keep the efficient ones, then do it shot by shot. The quality scores, ladders and shot mix are invented.</p>
      <Sources keys={['perTitle', 'legacy', 'aom']} />
    </div>
  );
}

export default function PublishLab() {
  return (
    <Chapter id="publish" eyebrow="🎞️ Publishing lab" title="From studio master to your screen" lead="Preparing video is slow, heavy work that can wait. Playing it must not.">
      <div className="nfx">
        <div className="panel">
          <h3 className="ck-h3">The pipeline <Badge level="documented" /></h3>
          <Flow id="nfx-pipe" width={860} height={230} label="Publishing pipeline: validate the master, split into chunks, encode in parallel, reassemble, protect and package, store, then copy to appliances off-peak"
            nodes={[
              ['src', 80, 40, '🎬 Studio master', 'very large', 'user'], ['val', 250, 40, '🔍 Validate', 'check source', 'work'], ['split', 420, 40, '✂️ Split', '30 s – 2 min', 'work'], ['enc', 590, 40, '⚙️ Encode', 'in parallel', 'work'],
              ['join', 770, 110, '🧵 Reassemble', 'per format', 'work'], ['drm', 590, 180, '🔒 Protect', 'DRM + package', 'hot'], ['store', 420, 180, '📦 Repository', 'in AWS', 'data'], ['oca', 250, 180, '📡 Appliances', 'filled off-peak', 'new'], ['tv', 80, 180, '📺 Play', null, 'user'],
            ]}
            edges={[['src', 'val'], ['val', 'split'], ['split', 'enc'], ['enc', 'join'], ['join', 'drm'], ['drm', 'store'], ['store', 'oca', null, 'dashed'], ['oca', 'tv']]} />
          <p className="nfx-blurb">A 2021 talk says an encoded asset can be about 1,000 times smaller than the source, and one 30-minute episode can turn into 250,000 work items.</p>
          <Sources keys={['encodeTalk', 'oca']} />
        </div>
        <EncodingLab />
      </div>
    </Chapter>
  );
}
