import { useState } from 'react';
import { motion } from 'framer-motion';
import Flow from './Flow.jsx';
import { Badge, Sources } from './Badge.jsx';
import { MODEL, fmtGbps } from './sim.js';
import { fmt } from '../sim/netflix.js';
import { PageTitle } from '../components/Heading.jsx';

const HEADLINES = [
  { value: '500+ hours', label: 'of video uploaded every minute (2021)', level: 'documented', src: 'vcuBlog' },
  { value: '20M+', label: 'videos uploaded per day', level: 'documented', src: 'press' },
  { value: '1B+ hours', label: 'watched per day on TV screens alone (late 2024)', level: 'documented', src: 'ceo2025' },
  { value: '100M', label: 'video views a day already in July 2006', level: 'reported', src: 'hs2008' },
];

const REQUIREMENTS = {
  must: [
    'Let anyone upload a video from any device, over a bad connection',
    'Make it playable everywhere: phones, laptops, TVs, slow and fast networks',
    'Start playing quickly and keep playing',
    'Help people find something to watch (search, home, “up next”)',
    'Count views, likes and comments that creators and advertisers can trust',
    'Block what must not be published, and pay creators',
  ],
  be: [
    'Highly available for watching: a stale view count is fine, a black screen is not',
    'Durable: an uploaded video is never lost',
    'Cheap per hour watched, because video bytes are the bill',
    'Able to absorb a sudden viral spike',
    'Fast for viewers on every continent',
    'Eventually consistent where nobody is harmed by it',
  ],
};

function Napkin() {
  const [uploads, setUploads] = useState(500);
  const [viewers, setViewers] = useState(10);
  const [mbps, setMbps] = useState(3);
  const hoursPerDay = uploads * 60 * 24;
  const tbPerDay = (hoursPerDay * (MODEL.gbPerHourH264 + MODEL.gbPerHourVp9)) / 1000;
  const egress = viewers * 1e6 * mbps / 1000; // Gbps
  const slider = (label, value, set, min, max, step, unit) => (
    <label className="yt-slider">
      <span>{label} <b>{value}{unit}</b></span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => set(+e.target.value)} />
    </label>
  );
  return (
    <div className="panel">
      <h3 className="yt-h3">🧮 Back of the envelope <Badge level="model" /></h3>
      <div className="yt-two even">
        <div>
          {slider('Hours uploaded per minute', uploads, setUploads, 10, 1000, 10, ' h')}
          {slider('People watching at once', viewers, setViewers, 1, 100, 1, 'M')}
          {slider('Average stream', mbps, setMbps, 0.5, 8, 0.5, ' Mbps')}
        </div>
        <div className="yt-sums">
          <div><b>{fmt(hoursPerDay)} h</b><span>new video per day</span></div>
          <div><b>{(tbPerDay / 1000).toFixed(1)} PB</b><span>new storage per day (before backup copies)</span></div>
          <div><b>{fmtGbps(egress)}</b><span>leaving the system, all the time</span></div>
          <div><b>{fmt(egress / 200)}</b><span>machines at 200 Gbps each, just to push bytes</span></div>
        </div>
      </div>
      <p className="yt-blurb">Storage assumes {MODEL.gbPerHourH264 + MODEL.gbPerHourVp9} GB per hour for a full set of H.264 and VP9 renditions. Move the viewer slider: the delivery number dwarfs everything else, which is why the design bends around caches.</p>
    </div>
  );
}

export default function Problem({ onSimulate }) {
  return (
    <section id="yt-problem" className="section">
      <motion.div className="section-head" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
        <span className="eyebrow">💼 Chapter 1 · Episode 5 · YouTube</span>
        <PageTitle>Anyone can publish a video. Everyone can watch it.</PageTitle>
        <p>That one sentence is the business problem. It is hard because uploads are <b>heavy to process</b>, watching is <b>heavy to deliver</b>, and nobody knows which video will explode tomorrow.</p>
        <div className="legend">{['documented', 'reported', 'general', 'model'].map((l) => <Badge key={l} level={l} />)}</div>
        <p className="yt-honest">This is a <b>reference design built from what YouTube and Google have published</b>. Much of how YouTube works today is not public. Every claim is tagged, and every number inside the simulator is invented for teaching.</p>
        <button className="btn primary yt-skip" onClick={onSimulate}>🎮 Skip to the simulator</button>
      </motion.div>

      <div className="yt-headlines">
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
        <h3 className="yt-h3">Who needs what, and who pays</h3>
        <Flow id="yt-biz" width={760} height={190} label="Creators upload, viewers watch, advertisers and subscribers pay, and revenue is shared with creators"
          nodes={[
            ['creator', 90, 50, '🎥 Creators', 'want reach + income', 'user'],
            ['yt', 380, 95, '▶️ The platform', 'host, process, recommend', 'hot'],
            ['viewer', 670, 50, '👥 Viewers', 'want it instantly, free', 'user'],
            ['ads', 670, 150, '📣 Advertisers', 'want real attention', 'data'],
            ['share', 90, 150, '💰 Revenue share', 'back to creators', 'new'],
          ]}
          edges={[['creator', 'yt', 'upload'], ['yt', 'viewer', 'stream'], ['ads', 'yt', 'pay'], ['yt', 'share', 'pay out'], ['viewer', 'ads', 'watch ads', 'dashed']]} />
        <p className="yt-blurb">Fake views would cheat both advertisers and creators, which is why counting is verified, not just incremented. Subscriptions (Premium) are the other way viewers pay.</p>
      </div>

      <div className="yt-two even">
        <div className="panel">
          <h3 className="yt-h3">It must do</h3>
          <ul className="yt-list">{REQUIREMENTS.must.map((r) => <li key={r}>{r}</li>)}</ul>
        </div>
        <div className="panel">
          <h3 className="yt-h3">It must be</h3>
          <ul className="yt-list">{REQUIREMENTS.be.map((r) => <li key={r}>{r}</li>)}</ul>
        </div>
      </div>

      <Napkin />
    </section>
  );
}
