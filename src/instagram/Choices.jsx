import { useState } from 'react';
import { motion } from 'framer-motion';
import { CHOICES } from './data.js';
import { Badge, Sources } from './Badge.jsx';
import { ChapterHead, TryIt } from './boxes.jsx';
import { logScale } from './Controls.jsx';
import { CAP, fmt, fmtTime } from './sim.js';

const FOLLOWERS = logScale([10, 100_000_000]);
const LINE = logScale([1000, 10_000_000]);
const STRATEGIES = [['push', '📤 Push (fan-out on write)'], ['pull', '📥 Pull (fan-out on read)'], ['hybrid', '⭐ Hybrid']];

// Eight little followers; the arrows show which way the work flows.
function Picture({ mode }) {
  const dots = Array.from({ length: 8 }, (_, i) => ({ x: 70 + i * 90, y: 150 }));
  return (
    <div className="ig-scroll">
      <svg viewBox="0 0 770 190" className="ig-arch" role="img" aria-label={mode === 'push' ? 'The post is copied into every follower’s feed list' : 'Followers fetch the post when they open the app'}>
        <rect x="300" y="10" width="170" height="50" rx="12" fill="rgba(18,22,38,.96)" stroke="#e1306c" strokeWidth="2" />
        <text x="385" y="40" textAnchor="middle" fontSize="14" fontWeight="700" fill="#f4f6fb">🖼️ The new post</text>
        {dots.map((d, i) => {
          const path = mode === 'push' ? `M385,60 C385,100 ${d.x},90 ${d.x},132` : `M${d.x},132 C${d.x},90 385,100 385,60`;
          return (
            <g key={i}>
              <path d={path} fill="none" stroke={mode === 'push' ? '#f5c542' : '#4cc9f0'} strokeOpacity=".4" strokeWidth="1.6" strokeDasharray="4 6" className="flow-line" />
              <circle key={mode} r="4" fill={mode === 'push' ? '#f5c542' : '#4cc9f0'}>
                <animateMotion dur="1.8s" begin={`${mode === 'push' ? 0 : (i * 0.37) % 1.8}s`} repeatCount="indefinite" path={path} />
              </circle>
              <text x={d.x} y={d.y + 4} textAnchor="middle" fontSize="22">{mode === 'push' ? '📥' : '📱'}</text>
              <text x={d.x} y={d.y + 28} textAnchor="middle" fontSize="11" fill="#9aa4b8">{mode === 'push' ? 'feed list' : 'opens app'}</text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function FanoutLab({ run }) {
  const [followers, setFollowers] = useState(500);
  const [active, setActive] = useState(40);
  const [line, setLine] = useState(100_000);
  const [workers, setWorkers] = useState(20);
  const [mode, setMode] = useState('hybrid');
  const pushes = mode === 'push' || (mode === 'hybrid' && followers < line);
  const opens = Math.round(followers * (active / 100));
  const writes = pushes ? followers : 1;
  const reads = pushes ? 0 : opens;
  const delivery = pushes ? followers / (workers * CAP.fan) : 0;
  const wasted = pushes ? followers - opens : 0;

  const slider = (label, value, onChange, pos, shown) => (
    <label className="ig-slider">
      <span>{label}<b>{shown}</b></span>
      <input type="range" min={pos.min} max={pos.max} step={pos.step} value={value} onChange={(e) => onChange(+e.target.value)} aria-label={label} />
    </label>
  );

  return (
    <div className="panel">
      <div className="ig-title"><h3>🔬 The decision that shapes everything: how is a feed built?</h3><Badge level="general" /></div>
      <div className="trace-tabs">
        {STRATEGIES.map(([k, label]) => <button key={k} className={`chip wide ${mode === k ? 'on' : ''}`} aria-pressed={mode === k} onClick={() => setMode(k)}>{label}</button>)}
      </div>
      <Picture mode={pushes ? 'push' : 'pull'} />
      <div className="ig-sliders">
        {slider('Followers of the author', FOLLOWERS.toPos(followers), (p) => setFollowers(FOLLOWERS.fromPos(p)), { min: 0, max: 100, step: 0.5 }, fmt(followers))}
        {slider('Followers who open the app today', active, setActive, { min: 5, max: 100, step: 5 }, `${active}%`)}
        {slider('Fan-out workers', workers, setWorkers, { min: 1, max: 200, step: 1 }, workers)}
        {mode === 'hybrid' && slider('“Huge account” starts at', LINE.toPos(line), (p) => setLine(LINE.fromPos(p)), { min: 0, max: 100, step: 0.5 }, fmt(line))}
      </div>
      <div className="ig-sums" aria-live="polite">
        <div><b>{fmt(writes)}</b><span>writes when posting</span></div>
        <div><b>{fmt(reads)}</b><span>extra lookups when followers open the app</span></div>
        <div><b>{pushes ? (delivery < 1 ? '< 1 s' : fmtTime(delivery)) : 'on open'}</b><span>until the last follower has it</span></div>
        <div><b>{fmt(wasted)}</b><span>writes for people who never look</span></div>
      </div>
      <p className="ig-blurb">
        {mode === 'push' && 'Reading is as cheap as it gets: one list. But the work grows with the audience, and a huge account floods the workers.'}
        {mode === 'pull' && 'Posting is one write. But every feed load must ask each followed account for news, and feed loads happen far more often than posts.'}
        {mode === 'hybrid' && (pushes ? `Below the line, so this post is pushed. Drag followers past ${fmt(line)} and watch it switch to pull.` : 'Above the line, so this post is stored once and merged into feeds as they are opened.')}
      </p>
      <p className="ig-note">The strategies are the classic textbook and interview answer. Instagram has said it stored feeds in Redis (2011) and later Cassandra (2016); no official description of its current push/pull rule was found.</p>
      <TryIt run={run} id={mode === 'push' ? 'celebPush' : mode === 'pull' ? 'pull' : 'celebHybrid'}>See this choice at 300M users</TryIt>
    </div>
  );
}

export default function Choices({ run }) {
  return (
    <section id="ig-choices" className="section">
      <ChapterHead n="4 · Tech choices" title="Each tool, why it was picked, and what it costs">
        No choice here is free. The right column is as important as the left.
      </ChapterHead>
      <div className="ig-choices">
        {CHOICES.map((c, i) => (
          <motion.article key={c.pick} className="panel" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: (i % 3) * 0.07 }}>
            <header><span className="def-icon">{c.icon}</span><h3>{c.pick}</h3></header>
            <Badge level={c.level} />
            <dl>
              <dt>Why</dt><dd>{c.why}</dd>
              <dt>What you give up</dt><dd>{c.give}</dd>
              <dt>Alternative</dt><dd>{c.alt}</dd>
            </dl>
            <Sources keys={c.src} />
          </motion.article>
        ))}
      </div>
      <FanoutLab run={run} />
    </section>
  );
}
