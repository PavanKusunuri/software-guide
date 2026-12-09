import { useState } from 'react';
import { motion } from 'framer-motion';
import { Badge, Sources } from './Badge.jsx';
import { BUCKETS, CODECS, bucketCost, totalCost, bestPolicy } from './cost.js';
import { fmt } from '../sim/netflix.js';

const money = (n) => `$${Math.round(n).toLocaleString('en-US')}`;
const ONE = (c) => ({ popular: c, modest: c, tail: c });

const LEVERS = [
  ['📡 Serve from the edge', 'Bytes from a cache near the viewer avoid long, paid paths. In the simulator, switch “Rented CDN” to “ISP edge” and read the bill.', 'documented'],
  ['🧬 Compress harder where it pays', 'Spend encoding effort on videos that will be watched a lot; reprocess old videos that become popular.', 'documented'],
  ['🎬 Specialised hardware', 'Google built its own transcoding chip when software encoding became too costly.', 'documented'],
  ['🗃️ Tier storage', 'Hot data on flash, cooling data on larger, cheaper drives.', 'documented'],
  ['📨 Do it later', 'Anything not needed immediately can wait for cheap, idle capacity.', 'general'],
  ['📱 Do not send unwatched bytes', 'Buffer a sensible amount, and do not send 4K to a small window.', 'general'],
];

export default function CostLab() {
  const [policy, setPolicy] = useState(ONE('h264'));
  const [accel, setAccel] = useState(false);
  const [cold, setCold] = useState(false);
  const opts = { accel, cold };
  const cost = totalCost(policy, opts);
  const baseline = totalCost(ONE('h264'), opts).total;
  const best = totalCost(bestPolicy(opts), opts).total;
  const max = Math.max(totalCost(ONE('h264'), opts).total, totalCost(ONE('av1'), opts).total, cost.total);
  const saved = baseline - cost.total;

  return (
    <section id="yt-cost" className="section">
      <motion.div className="section-head" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
        <span className="eyebrow">💰 Chapter 8 · Cost optimisation</span>
        <h2>Spend compute where the watching is</h2>
        <p>Video popularity is extremely uneven. Google describes three groups and treats them differently. Find the cheapest policy.</p>
      </motion.div>

      <div className="panel yt-lab">
        <h3 className="yt-h3">🧪 Lab: encoding policy for 1,000 new videos, over one year <Badge level="model" /></h3>
        <div className="yt-buckets">
          {BUCKETS.map((b) => {
            const watch = (b.videos * b.views) / BUCKETS.reduce((s, x) => s + x.videos * x.views, 0);
            return (
              <div key={b.id} className="yt-bucket">
                <b>{b.icon} {b.name}</b>
                <small>{b.videos} videos · {fmt(b.views)} views each</small>
                <span className="yt-share"><i style={{ width: `${b.videos / 10}%` }} /></span><small>{b.videos / 10}% of videos</small>
                <span className="yt-share watch"><i style={{ width: `${watch * 100}%` }} /></span><small>{watch < 0.01 ? '<1' : Math.round(watch * 100)}% of watching</small>
                <div className="chips" role="group" aria-label={`Codecs for ${b.name}`}>
                  {Object.entries(CODECS).map(([k, c]) => (
                    <button key={k} className={`chip yt-chip ${policy[b.id] === k ? 'on' : ''}`} aria-pressed={policy[b.id] === k} onClick={() => setPolicy((p) => ({ ...p, [b.id]: k }))}>{c.name}</button>
                  ))}
                </div>
                <em>{money(bucketCost(b, policy[b.id], opts).total)}</em>
              </div>
            );
          })}
        </div>

        <div className="yt-opts">
          <button className={`chip wide ${accel ? 'on' : ''}`} aria-pressed={accel} onClick={() => setAccel(!accel)}>🎬 Hardware encoder (20× cheaper encoding)</button>
          <button className={`chip wide ${cold ? 'on' : ''}`} aria-pressed={cold} onClick={() => setCold(!cold)}>🧊 Long tail on cold storage</button>
          <button className="chip wide" onClick={() => setPolicy(ONE('av1'))}>Best codec for everything</button>
        </div>

        <div className="yt-costbars">
          {[['Delivery', cost.delivery, '#ff4d57'], ['Encoding', cost.encode, '#ff9e3d'], ['Storage', cost.storage, '#f5c542']].map(([label, value, color]) => (
            <div key={label}><span>{label}</span><i><b style={{ width: `${(value / max) * 100}%`, background: color }} /></i><em>{money(value)}</em></div>
          ))}
          <div className="total"><span>Total</span><i><b style={{ width: `${(cost.total / max) * 100}%`, background: '#4cc9f0' }} /></i><em>{money(cost.total)}</em></div>
        </div>

        <p className={`yt-verdict ${cost.total <= best + 0.5 ? 'good' : ''}`} aria-live="polite">
          {cost.total <= best + 0.5 ? '🏆 That is the cheapest policy for these settings: rich compression for the hits, plain H.264 for videos almost nobody watches.'
            : saved > 0.5 ? `Saves ${money(saved)} against H.264 for everything. There is still ${money(cost.total - best)} on the table.`
            : saved < -0.5 ? `Costs ${money(-saved)} more than doing the simple thing.`
            : 'Starting point: H.264 for everything. Change one group at a time and watch which bars move.'}
        </p>
        <p className="yt-fine">Assumes every viewer’s device can play every codec, which is not true in reality. The three groups are from Google’s paper; the counts and prices are invented.</p>
        <Sources keys={['argos', 'vcuBlog']} />
      </div>

      <div className="yt-levers">
        {LEVERS.map(([title, text, level]) => (
          <div key={title} className="panel">
            <h3>{title}</h3>
            <p>{text}</p>
            <Badge level={level} />
          </div>
        ))}
      </div>
    </section>
  );
}
