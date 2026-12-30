import { useState } from 'react';
import { Badge, Sources, Head } from './Badge.jsx';
import { MIXES, ENCODES, cost } from './models.js';

const LEVERS = [
  ['📡 Keep bytes near viewers', 'Appliances inside providers and at exchanges cut the distance each byte travels.', 'documented'],
  ['🌙 Move files when links are idle', 'Off-peak fill avoids adding to the busiest hour.', 'documented'],
  ['🎬 Spend compute to save bytes', 'Per-title encodes, shot-based encodes and newer codecs send less for the same picture.', 'documented'],
  ['☁️ Pay for what you use', 'Netflix says its cloud cost per streaming start ended up a fraction of the data-centre cost.', 'documented'],
  ['🛟 Make spare capacity count', 'Faster failover reused capacity already reserved, instead of buying more.', 'documented'],
  ['📱 Do not send unwatched bytes', 'Buffer a sensible amount, and do not send 4K to a small screen.', 'general'],
];

export default function CostLab() {
  const [mix, setMix] = useState('cloud');
  const [enc, setEnc] = useState('fixed');
  const [hours, setHours] = useState(16);
  const now = cost(mix, enc, hours / 16);
  const exabytes = hours * 3 * ENCODES[enc].bytes;
  const cheapest = Math.min(...Object.keys(MIXES).flatMap((a) => Object.keys(ENCODES).map((b) => cost(a, b, hours / 16).total)));
  const best = now.total <= cheapest + 1e-9;

  const pick = (label, options, value, set) => (
    <div className="nf-opts" role="group" aria-label={label}>
      <span className="nf-muted">{label}</span>
      {Object.entries(options).map(([k, o]) => <button key={k} className={`chip wide ${value === k ? 'on' : ''}`} aria-pressed={value === k} onClick={() => set(k)}>{o.label}</button>)}
    </div>
  );

  return (
    <section id="nf-cost" className="section">
      <Head eyebrow="💰 Chapter 8 · Cost" title="The bill is mostly bytes">
        <p>Two questions decide it: how far does each byte travel, and how many bytes does each hour need?</p>
      </Head>

      <div className="panel nf-lab">
        <h3 className="nf-h3">🧪 Lab: serve a month of viewing <Badge level="model" /></h3>
        <label className="nf-slider">
          <span>Hours watched in the month <b>{hours} billion</b></span>
          <input type="range" min="1" max="24" value={hours} onChange={(e) => setHours(+e.target.value)} />
        </label>
        {pick('Delivery', MIXES, mix, setMix)}
        {pick('Encoding', ENCODES, enc, setEnc)}
        <div className="nf-costbars">
          {[['Delivery', now.delivery, '#ff4d57'], ['Encoding', now.compute, '#ff9e3d'], ['Total', now.total, '#4cc9f0']].map(([label, value, color]) => (
            <div key={label}><span>{label}</span><i><b style={{ width: `${Math.min(100, (value / 150) * 100)}%`, background: color }} /></i><em>{value.toFixed(1)}</em></div>
          ))}
        </div>
        <div className="nf-sums">
          <div><b>{Math.round(exabytes)} EB</b><span>sent to members in the month</span></div>
          <div><b>{now.total.toFixed(1)}</b><span>cost index (cloud + fixed ladder at 16B hours ≈ 100)</span></div>
        </div>
        <p className={`nf-verdict ${best ? 'good' : ''}`} aria-live="polite">
          {best ? (enc === 'best' ? '🏆 Cheapest at this volume: bytes start next door and there are fewer of them. The delivery saving more than pays for the extra encoding.'
              : '🏆 Cheapest at this volume. With this little viewing, extra encoding would not pay for itself.')
            : mix === 'cloud' ? 'Every byte leaves the cloud over the longest path. Change the delivery choice first: it moves the bill most.'
            : mix === 'isp' && enc === 'best' ? 'At this volume the extra encoding costs more than the bytes it saves.'
            : 'Better. Now see what a different encoding choice does.'}
        </p>
        <p className="nf-fine">16 billion hours a month is the published 96 billion for half a year, divided by six. The 3 GB per hour is Netflix’s ceiling for HD. Prices and savings are invented, and leave out buying and running the appliances.</p>
        <Sources keys={['letter', 'usage']} />
      </div>

      <div className="nf-levers">
        {LEVERS.map(([title, text, level]) => (
          <div key={title} className="panel"><h3>{title}</h3><p>{text}</p><Badge level={level} /></div>
        ))}
      </div>
      <div className="panel"><Sources keys={['ocOverview', 'legacy', 'migration', 'failover']} /></div>
    </section>
  );
}
