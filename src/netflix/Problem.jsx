import { useState } from 'react';
import Flow from './Flow.jsx';
import { Badge, Sources, Head } from './Badge.jsx';
import { fmt } from '../sim/netflix.js';

const HEADLINES = [
  { value: '325M+', label: 'paid memberships (late 2025)', level: 'documented', src: 'letter' },
  { value: '96B hours', label: 'watched in the second half of 2025', level: 'documented', src: 'letter' },
  { value: '65M', label: 'streams at once for one live fight (November 2024)', level: 'documented', src: 'live' },
  { value: '100%', label: 'of video delivered by its own CDN (2016)', level: 'documented', src: 'isps' },
];

const MUST = [
  'Help you find something to watch on any device',
  'Start playing quickly and keep playing as the network changes',
  'Remember where you stopped, on every device and profile',
  'Show each title only where and to whom it is licensed',
  'Turn one studio master into every format devices need',
  'Carry live events, where everyone presses play at once',
];
const BE = [
  'Available: when a part fails, show something simpler, not an error',
  'Cheap per hour streamed, because video bytes are the bulk of the work',
  'Elastic: evenings, new seasons and live events all spike',
  'Fast for viewers in every country',
  'Able to lose a whole cloud region',
  'Eventually consistent where nobody is harmed by it',
];

function Napkin() {
  const [viewers, setViewers] = useState(20);
  const [mbps, setMbps] = useState(5);
  const [box, setBox] = useState(200);
  const tbps = viewers * mbps; // M viewers × Mbps = Tbps
  const slider = (label, value, set, min, max, step, unit) => (
    <label className="nf-slider">
      <span>{label} <b>{value}{unit}</b></span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => set(+e.target.value)} />
    </label>
  );
  return (
    <div className="panel">
      <h3 className="nf-h3">🧮 Back of the envelope <Badge level="model" /></h3>
      <div className="nf-two even">
        <div>
          {slider('People watching at once', viewers, setViewers, 1, 65, 1, 'M')}
          {slider('Average stream', mbps, setMbps, 1, 15, 1, ' Mbps')}
          <div className="nf-opts" role="group" aria-label="Appliance model">
            {[[200, 'Storage appliance, ~200 Gbps'], [80, 'Global appliance, ~80 Gbps']].map(([v, label]) => (
              <button key={v} className={`chip wide ${box === v ? 'on' : ''}`} aria-pressed={box === v} onClick={() => setBox(v)}>{label}</button>
            ))}
          </div>
        </div>
        <div className="nf-sums">
          <div><b>{fmt(tbps)} Tbps</b><span>leaving servers, all at once</span></div>
          <div><b>{fmt(Math.ceil((tbps * 1000) / box))}</b><span>appliances flat out, with no spare</span></div>
          <div><b>{(mbps * 0.45).toFixed(1)} GB</b><span>per viewer per hour</span></div>
          <div><b>{fmt((tbps * 3600) / 8 / 1000)} PB</b><span>sent every hour</span></div>
        </div>
      </div>
      <p className="nf-blurb">Netflix recommends 5 Mbps for 1080p and 15 Mbps for 4K, and lists the two appliance throughputs above. The viewer count and averaging are yours to play with. No single building can send this much, which is why the video servers are spread out next to the viewers.</p>
      <Sources keys={['speeds', 'appliances']} />
    </div>
  );
}

export default function Problem({ onSimulate }) {
  return (
    <section id="nf-problem" className="section">
      <Head eyebrow="💼 Chapter 1 · Episode 1 · Netflix" title="Press play, anywhere, and it just starts.">
        <p>That promise is the business problem. It is hard because video is <b>enormous</b>, evenings are <b>spiky</b>, and a member who sees an error can cancel.</p>
        <div className="legend">{['documented', 'reported', 'general', 'model'].map((l) => <Badge key={l} level={l} />)}</div>
        <p className="nf-honest">This is a <b>reference design built from what Netflix and others have published</b>. Many sources are years old and much of today’s design is not public. Every claim is tagged, and the simulator’s numbers are invented for teaching.</p>
        <button className="btn primary nf-skip" onClick={onSimulate}>🎮 Skip to the simulator</button>
      </Head>

      <div className="nf-headlines">
        {HEADLINES.map((h) => (
          <div key={h.value} className="panel">
            <b>{h.value}</b>
            <span>{h.label}</span>
            <Badge level={h.level} />
            <Sources keys={[h.src]} />
          </div>
        ))}
      </div>

      <div className="panel">
        <h3 className="nf-h3">Who is involved <Badge level="general" /></h3>
        <Flow id="nf-biz" width={760} height={190} label="Studios supply titles, Netflix streams them to members who pay a subscription, and internet providers host Netflix cache servers"
          nodes={[
            ['studio', 90, 50, '🎬 Studios', 'own or make titles', 'user'],
            ['nf', 380, 95, '🅽 Netflix', 'encode, rank, stream', 'hot'],
            ['member', 670, 50, '👥 Members', 'pay a subscription', 'user'],
            ['isp', 670, 150, '🛜 ISPs', 'host cache servers', 'new'],
            ['aws', 90, 150, '☁️ AWS', 'runs the services', 'data'],
          ]}
          edges={[['studio', 'nf', 'masters'], ['nf', 'member', 'stream'], ['nf', 'isp', 'appliances'], ['isp', 'member', 'last mile'], ['nf', 'aws', 'rents']]} />
        <p className="nf-blurb">Internet providers matter because Netflix traffic is a large share of what they carry. Putting cache servers inside their networks helps both sides.</p>
        <Sources keys={['ocOverview']} />
      </div>

      <div className="nf-two even">
        <div className="panel">
          <h3 className="nf-h3">It must do</h3>
          <ul className="nf-list">{MUST.map((r) => <li key={r}>{r}</li>)}</ul>
        </div>
        <div className="panel">
          <h3 className="nf-h3">It must be</h3>
          <ul className="nf-list">{BE.map((r) => <li key={r}>{r}</li>)}</ul>
        </div>
      </div>

      <Napkin />
    </section>
  );
}
