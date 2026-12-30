import { useState } from 'react';
import Flow from './Flow.jsx';
import { Badge, Sources, Head } from './Badge.jsx';
import { TITLES, ladder, pickRung } from './models.js';

const CHOICES = [
  { what: 'Public cloud for services', instead: 'More of its own data centres', why: 'Capacity on demand: thousands of servers and petabytes of storage within minutes.', price: 'You depend on the provider’s services, and their bad days are yours.', level: 'documented', src: 'migration' },
  { what: 'Its own CDN', instead: 'Only renting a general-purpose CDN', why: 'Caching planned in advance for Netflix’s own catalogue is far more efficient than waiting for requests.', price: 'Hardware to design, a fleet to operate and providers to work with.', level: 'documented', src: 'ocOverview' },
  { what: 'Fill ahead of demand', instead: 'Cache on first request', why: 'What people will watch, and when, can be predicted well, so files move during quiet hours.', price: 'Needs good popularity predictions, and surprises still happen.', level: 'documented', src: 'ocOverview' },
  { what: 'Microservices', instead: 'One application', why: 'Teams change and scale their own part without waiting for the rest.', price: 'Network calls fail, so every caller needs a plan.', level: 'documented', src: 'migration' },
  { what: 'Cassandra and denormalised data', instead: 'One relational database', why: 'Many writes, copies across regions, and no single big machine.', price: 'Duplicated data, and consistency is your problem.', level: 'documented', src: 'polyglot' },
  { what: 'Own global cache (EVCache)', instead: 'Every region reading one database', why: 'Each region holds its own copy, so the data is already there when traffic moves over.', price: 'Regions agree a moment later, not instantly.', level: 'reported', src: 'evcache' },
  { what: 'Queue viewing events', instead: 'Write to the database while the player waits', why: 'A slow database no longer pushes back to the player.', price: 'History lags slightly, and events can arrive twice.', level: 'documented', src: 'viewing' },
  { what: 'Encode per title, then per shot', instead: 'One bitrate ladder for everything', why: 'A cartoon and a war film need very different numbers of bits for the same picture quality.', price: 'Many trial encodes before anything is published.', level: 'reported', src: 'perTitle' },
  { what: 'AV1 alongside older codecs', instead: 'Stay with the codecs every device has', why: 'Fewer bytes: a 2021 talk gave 15% less bitrate.', price: 'The same talk gave 1.5 times more CPU time to encode.', level: 'documented', src: 'encodeTalk' },
];

const STRATEGIES = [['fixed', 'Fixed ladder'], ['title', 'Per title'], ['shot', 'Per shot']];

function EncodingLab() {
  const [title, setTitle] = useState('animation');
  const [strategy, setStrategy] = useState('fixed');
  const [mbps, setMbps] = useState(3);
  const rungs = ladder(title, strategy);
  const pick = pickRung(rungs, mbps * 1000);
  const fixedPick = pickRung(ladder(title, 'fixed'), mbps * 1000);
  const top = rungs[rungs.length - 1];
  const fixedTop = ladder(title, 'fixed')[rungs.length - 1];
  const delta = Math.round((top.kbps / fixedTop.kbps - 1) * 100);
  const encodes = strategy === 'fixed' ? rungs.length : strategy === 'title' ? 40 : 40 * TITLES[title].shots.length;

  return (
    <div className="panel nf-lab">
      <h3 className="nf-h3">🧪 Lab: how many bits does this title need? <Badge level="model" /></h3>
      <div className="nf-opts" role="group" aria-label="Title">
        {Object.entries(TITLES).map(([k, t]) => <button key={k} className={`chip wide ${title === k ? 'on' : ''}`} aria-pressed={title === k} onClick={() => setTitle(k)}>{t.icon} {t.name}</button>)}
      </div>
      <div className="nf-opts" role="group" aria-label="Strategy">
        {STRATEGIES.map(([k, label]) => <button key={k} className={`chip wide ${strategy === k ? 'on' : ''}`} aria-pressed={strategy === k} onClick={() => setStrategy(k)}>{label}</button>)}
      </div>

      <div className="nf-two even">
        <div className="nf-scroll">
          <table className="nf-table">
            <thead><tr><th>Resolution</th><th>Bitrate</th><th>Picture quality</th></tr></thead>
            <tbody>
              {rungs.map((r, i) => (
                <tr key={i} className={r === pick ? 'on' : ''}>
                  <th>{r.h}p</th>
                  <td>{r.kbps.toLocaleString('en-US')} kbps</td>
                  <td><span className="nf-bar"><i style={{ width: `${r.q}%` }} /></span> {Math.round(r.q)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div>
          <label className="nf-slider">
            <span>Viewer’s connection <b>{mbps} Mbps</b></span>
            <input type="range" min="0.5" max="10" step="0.5" value={mbps} onChange={(e) => setMbps(+e.target.value)} />
          </label>
          <div className="nf-sums">
            <div><b>{pick ? `${pick.h}p` : 'Stall'}</b><span>what they get (quality {pick ? Math.round(pick.q) : 0})</span></div>
            <div><b>{pick ? ((pick.kbps * 3600) / 8e6).toFixed(1) : '0'} GB</b><span>sent per hour</span></div>
            <div><b>{encodes}</b><span>encodes to build this ladder</span></div>
          </div>
          <p className={`nf-verdict ${strategy !== 'fixed' && delta <= 0 ? 'good' : ''}`} aria-live="polite">
            {strategy === 'fixed'
              ? `Every title gets these six bitrates. On this connection you get ${fixedPick ? `${fixedPick.h}p at quality ${Math.round(fixedPick.q)}` : 'a stall'}. Now switch to “Per title”.`
              : delta <= 0
                ? `The top rung needs ${-delta}% fewer bits than the fixed ladder, for the quality an average title would get.`
                : `The top rung needs ${delta}% more bits. The fixed ladder was quietly giving this title a worse picture.`}
          </p>
        </div>
      </div>
      <p className="nf-fine">The method follows published descriptions: try many resolution and bitrate pairs and keep the efficient ones, then do it shot by shot. The quality scores, ladders and shot mix are invented.</p>
      <Sources keys={['perTitle', 'legacy', 'aom']} />
    </div>
  );
}

export default function Choices() {
  return (
    <section id="nf-choices" className="section">
      <Head eyebrow="🧰 Chapter 4 · Tech choices" title="What was chosen, over what, and at what price">
        <p>The system has two halves with opposite personalities: <b>preparing</b> video is slow, heavy and may wait; <b>playing</b> it must never wait.</p>
      </Head>

      <div className="panel">
        <h3 className="nf-h3">From studio master to your screen <Badge level="documented" /></h3>
        <Flow id="nf-pipe" width={860} height={230} label="Publishing pipeline: validate the master, split into chunks, encode in parallel, reassemble, protect and package, store, then copy to appliances off-peak"
          nodes={[
            ['src', 80, 40, '🎬 Studio master', 'very large', 'user'], ['val', 250, 40, '🔍 Validate', 'check source', 'work'], ['split', 420, 40, '✂️ Split', '30 s – 2 min', 'work'], ['enc', 590, 40, '⚙️ Encode', 'in parallel', 'work'],
            ['join', 770, 110, '🧵 Reassemble', 'per format', 'work'], ['drm', 590, 180, '🔒 Protect', 'DRM + package', 'hot'], ['store', 420, 180, '📦 Repository', 'in AWS', 'data'], ['oca', 250, 180, '📡 Appliances', 'filled off-peak', 'new'], ['tv', 80, 180, '📺 Play', null, 'user'],
          ]}
          edges={[['src', 'val'], ['val', 'split'], ['split', 'enc'], ['enc', 'join'], ['join', 'drm'], ['drm', 'store'], ['store', 'oca', null, 'dashed'], ['oca', 'tv']]} />
        <p className="nf-blurb">An encoded asset can be about 1,000 times smaller than the source, and one 30-minute episode can turn into 250,000 work items (2021 talk).</p>
        <Sources keys={['encodeTalk', 'isps']} />
      </div>

      <div className="panel">
        <h3 className="nf-h3">Decisions</h3>
        <div className="nf-decisions">
          {CHOICES.map((c) => (
            <article key={c.what}>
              <b>{c.what}</b> <Badge level={c.level} />
              <dl>
                <dt>Instead of</dt><dd>{c.instead}</dd>
                <dt>Because</dt><dd>{c.why}</dd>
                <dt>The price</dt><dd>{c.price}</dd>
              </dl>
              <Sources keys={[c.src]} />
            </article>
          ))}
        </div>
      </div>

      <EncodingLab />
    </section>
  );
}
