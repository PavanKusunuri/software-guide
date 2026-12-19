import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import './rank.css';

// 10 candidate posts. Signals are 0..1 and invented for teaching.
const POSTS = [
  { id: 1, who: 'mia', icon: '🌅', title: 'Sunrise hike', kind: 'photo', age: 0.5, aff: 0.9, eng: 0.3, fmt: 0.5 },
  { id: 2, who: 'mia', icon: '🥐', title: 'Brunch spot', kind: 'photo', age: 1, aff: 0.9, eng: 0.25, fmt: 0.5 },
  { id: 3, who: 'mia', icon: '🐕', title: 'New puppy!', kind: 'video', age: 2, aff: 0.9, eng: 0.5, fmt: 0.9 },
  { id: 4, who: 'newsdesk', icon: '📰', title: 'Breaking update', kind: 'photo', age: 0.2, aff: 0.1, eng: 0.4, fmt: 0.5 },
  { id: 5, who: 'chef_ravi', icon: '🍛', title: '30-second curry', kind: 'reel', age: 9, aff: 0.4, eng: 0.95, fmt: 0.95 },
  { id: 6, who: 'jon', icon: '🏀', title: 'Game highlights', kind: 'video', age: 5, aff: 0.7, eng: 0.6, fmt: 0.9 },
  { id: 7, who: 'sana', icon: '🎨', title: 'Mural in progress', kind: 'photo', age: 3, aff: 0.6, eng: 0.55, fmt: 0.5 },
  { id: 8, who: 'brandco', icon: '👟', title: 'Sneaker drop', kind: 'photo', age: 0.8, aff: 0.05, eng: 0.2, fmt: 0.5 },
  { id: 9, who: 'dad', icon: '🌳', title: 'Garden update', kind: 'photo', age: 20, aff: 0.95, eng: 0.1, fmt: 0.5 },
  { id: 10, who: 'tech_tina', icon: '💡', title: 'Cool gadget', kind: 'reel', age: 14, aff: 0.3, eng: 0.9, fmt: 0.95 },
];

const SIGNALS = [
  { key: 'rec', label: 'Recency', color: '#4cc9f0', hint: 'How new the post is' },
  { key: 'aff', label: 'Closeness', color: '#e1306c', hint: 'How much you interact with the author' },
  { key: 'eng', label: 'Popularity', color: '#f5c542', hint: 'How much others like and share it' },
  { key: 'fmt', label: 'Format fit', color: '#b57bff', hint: 'Whether you tend to watch this kind of post' },
];

const PRESETS = {
  newest: { label: '🕒 Newest first', w: { rec: 100, aff: 0, eng: 0, fmt: 0 } },
  friends: { label: '💞 Close friends', w: { rec: 20, aff: 80, eng: 5, fmt: 5 } },
  viral: { label: '🔥 Viral first', w: { rec: 15, aff: 10, eng: 80, fmt: 20 } },
  balanced: { label: '⚖️ Balanced', w: { rec: 35, aff: 35, eng: 25, fmt: 15 } },
};

const TOP = 5;

function scoreAll(w, half, diverse) {
  const total = Object.values(w).reduce((a, b) => a + b, 0) || 1;
  const scored = POSTS.map((p) => {
    const parts = { rec: 0.5 ** (p.age / half), aff: p.aff, eng: p.eng, fmt: p.fmt };
    const bits = SIGNALS.map((s) => ({ ...s, v: (parts[s.key] * w[s.key]) / total }));
    return { ...p, bits, score: bits.reduce((a, b) => a + b.v, 0) };
  }).sort((a, b) => b.score - a.score);
  if (!diverse) return scored;
  // re-rank rule: a second post by the same author is pushed below everyone else's first post
  const seen = new Set();
  const first = []; const rest = [];
  scored.forEach((p) => (seen.has(p.who) ? rest.push({ ...p, demoted: true }) : (seen.add(p.who), first.push(p))));
  return [...first, ...rest];
}

function Row({ p, rank, max }) {
  return (
    <motion.li layout transition={{ type: 'spring', stiffness: 420, damping: 36 }} className={`rk-row ${rank < TOP ? 'in' : ''}`}>
      <span className="rk-n">{rank + 1}</span>
      <span className="rk-ico">{p.icon}</span>
      <span className="rk-txt"><b>{p.title}</b><small>@{p.who} · {p.kind} · {p.age < 1 ? `${Math.round(p.age * 60)} min` : `${p.age} h`} ago{p.demoted ? ' · ↓ same author' : ''}</small></span>
      {p.bits && (
        <span className="rk-bar" title={p.bits.map((b) => `${b.label} ${b.v.toFixed(2)}`).join(' · ')}>
          {p.bits.map((b) => <u key={b.key} style={{ width: `${(b.v / max) * 100}%`, background: b.color }} />)}
        </span>
      )}
    </motion.li>
  );
}

export default function RankLab() {
  const [w, setW] = useState(PRESETS.balanced.w);
  const [half, setHalf] = useState(6);
  const [diverse, setDiverse] = useState(false);

  const ranked = useMemo(() => scoreAll(w, half, diverse), [w, half, diverse]);
  const chrono = useMemo(() => [...POSTS].sort((a, b) => a.age - b.age), []);
  const max = Math.max(...ranked.map((p) => p.score), 0.0001);
  const topIds = new Set(ranked.slice(0, TOP).map((p) => p.id));
  const same = chrono.slice(0, TOP).filter((p) => topIds.has(p.id)).length;
  const authors = new Set(ranked.slice(0, TOP).map((p) => p.who)).size;
  const set = (k, v) => setW((o) => ({ ...o, [k]: v }));

  return (
    <section id="ig-rank" className="section">
      <motion.div className="section-head" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
        <span className="eyebrow">🧪 Lab · Ranking</span>
        <h2>Who gets the top of your feed?</h2>
        <p>Fan-out delivers a few hundred candidate posts to your feed list. Ranking decides the order you see them in. Reweight four signals and watch the top {TOP} reshuffle.</p>
      </motion.div>

      <div className="panel rk">
        <div className="rk-pipe">
          <div><b>1 · Gather</b><small>fan-out lists + pulled celebrity posts → ~1,000 candidates</small></div>
          <span>→</span>
          <div><b>2 · Score</b><small>a model turns signals into one number per post (here: 4 signals)</small></div>
          <span>→</span>
          <div><b>3 · Rules</b><small>variety, safety, “already seen”</small></div>
          <span>→</span>
          <div className="hot"><b>4 · Show</b><small>top few; fetch more as you scroll</small></div>
        </div>

        <div className="rk-presets">
          {Object.entries(PRESETS).map(([id, p]) => <button key={id} className="chip" onClick={() => setW(p.w)}>{p.label}</button>)}
        </div>

        <div className="rk-controls">
          {SIGNALS.map((s) => (
            <label key={s.key}><span><i style={{ background: s.color }} />{s.label}: {w[s.key]}</span><small>{s.hint}</small>
              <input type="range" min="0" max="100" value={w[s.key]} onChange={(e) => set(s.key, +e.target.value)} /></label>
          ))}
          <label><span>Recency half-life: {half} h</span><small>After this long a post’s recency score halves</small>
            <input type="range" min="1" max="24" value={half} onChange={(e) => setHalf(+e.target.value)} /></label>
          <label className="rk-check"><input type="checkbox" checked={diverse} onChange={(e) => setDiverse(e.target.checked)} /> <span><b>Variety rule</b><small>Push a second post by the same author down</small></span></label>
        </div>

        <div className="rk-cols">
          <div>
            <h4>🕒 Chronological <small>(newest first)</small></h4>
            <ol className="rk-list">{chrono.map((p, i) => <Row key={`c${p.id}`} p={p} rank={i} max={1} />)}</ol>
          </div>
          <div>
            <h4>🧠 Ranked for you</h4>
            <ol className="rk-list">{ranked.map((p, i) => <Row key={`r${p.id}`} p={p} rank={i} max={max} />)}</ol>
            <div className="rk-legend">{SIGNALS.map((s) => <span key={s.key}><i style={{ background: s.color }} />{s.label}</span>)}</div>
          </div>
        </div>

        <div className="rk-stats">
          <div><small>Top {TOP} shared with chronological</small><b>{same} / {TOP}</b></div>
          <div><small>Different authors in your top {TOP}</small><b className={authors < 4 ? 'amber' : 'green'}>{authors}</b></div>
          <div><small>Top post</small><b>{ranked[0].icon} {ranked[0].title}</b></div>
        </div>

        <div className="rk-lesson"><b>Try this:</b> pick <i>Close friends</i> and Mia’s three posts take over the top. Switch on the variety rule and they spread out. Pick <i>Viral first</i> and strangers’ reels overtake your family. There is no “correct” weighting: ranking is a product decision. The engineering challenge is computing these scores for ~1,000 candidates in tens of milliseconds, which is why systems cache features, score in two passes (a cheap model, then an expensive one on the survivors), and fall back to newest-first when the ranker is down.</div>
        <p className="rk-note">A simplified teaching model with invented numbers. Instagram has not published its current ranking formula; it uses learned models with far more signals.</p>
      </div>
    </section>
  );
}
