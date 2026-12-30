import { useState } from 'react';
import { motion } from 'framer-motion';
import { MILESTONES, PROMISES, STAGES, PAINS } from './data.js';
import { Badge, Sources } from './Badge.jsx';
import { ArchSvg, Flow, ChapterHead, TryIt } from './boxes.jsx';

const LOOP = {
  view: [980, 230],
  nodes: [
    { id: 'creator', x: 100, y: 60, w: 170, h: 74, icon: '🤳', title: 'Someone posts', sub: '1 photo or video' },
    { id: 'keep', x: 370, y: 60, w: 190, h: 74, icon: '🪣', title: 'Keep it forever', sub: 'many sizes, never lost' },
    { id: 'deliver', x: 640, y: 60, w: 190, h: 74, icon: '📤', title: 'Reach followers', sub: '1 post → many feeds' },
    { id: 'view', x: 880, y: 60, w: 160, h: 74, icon: '👀', title: 'They scroll', sub: 'reads dominate', tone: 'hot' },
    { id: 'react', x: 640, y: 180, w: 190, h: 64, icon: '❤️', title: 'Like & comment', sub: 'counts update' },
    { id: 'rank', x: 370, y: 180, w: 190, h: 64, icon: '🧠', title: 'Learn what to show', sub: 'ranking' },
  ],
  edges: [['creator', 'keep'], ['keep', 'deliver'], ['deliver', 'view'], ['view', 'react'], ['react', 'rank'], ['rank', 'deliver']],
};

function Problem() {
  return (
    <section id="ig-problem" className="section">
      <ChapterHead as="h1" n="1 · Business problem" title="Share a moment, and have it show up everywhere">
        The product looks tiny: post a photo, follow people, scroll. The difficulty is that <b>one post is read by many people</b>, and the files are large.
      </ChapterHead>

      <div className="panel">
        <ArchSvg id="loop" label="The Instagram loop: post, store, deliver, view, react, rank" {...LOOP} />
      </div>

      <div className="ig-promises">
        {PROMISES.map((p) => (
          <div key={p.title} className="gloss"><span>{p.icon}</span><div><b>{p.title}</b><p>{p.text}</p></div></div>
        ))}
      </div>

      <h3 className="ig-h3">How big it became</h3>
      <div className="ig-miles">
        {MILESTONES.map((m, i) => (
          <motion.div key={m.when} className="panel" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.08 }}>
            <small>{m.when}</small>
            <strong>{m.big}</strong>
            <p>{m.what}</p>
            <Badge level={m.level} />
            <Sources keys={[m.src]} />
          </motion.div>
        ))}
      </div>

      <div className="panel ig-math">
        <h3 className="ig-h3">🧮 What the 2016 figures mean per second <Badge level="documented" /></h3>
        <div className="ig-sums">
          <div><b>≈ 1,100</b><span>uploads every second (95M ÷ 86,400)</span></div>
          <div><b>≈ 48,600</b><span>likes every second (4.2B ÷ 86,400)</span></div>
          <div><b>≈ 44 : 1</b><span>likes for every upload</span></div>
        </div>
        <p className="ig-note">These are daily averages worked out from the slide’s totals. Busy hours are higher, and views were not given. The lesson: design for reading first, then make writing safe.</p>
      </div>
    </section>
  );
}

function Early({ run }) {
  const [id, setId] = useState('box');
  const s = STAGES.find((x) => x.id === id);
  return (
    <section id="ig-early" className="section">
      <ChapterHead n="2 · Early architecture" title="Start simple, with parts you understand">
        Step through three snapshots of the shape of the system.
      </ChapterHead>
      <div className="trace-tabs ig-center" role="tablist" aria-label="Architecture snapshots">
        {STAGES.map((x) => (
          <button key={x.id} role="tab" aria-selected={id === x.id} className={`chip wide ${id === x.id ? 'on' : ''}`} onClick={() => setId(x.id)}>{x.label}</button>
        ))}
      </div>
      <motion.div key={id} className="panel" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <div className="ig-title"><h3>{s.title}</h3><Badge level={s.level} /></div>
        <ArchSvg id={`stage-${id}`} label={s.title} view={s.view} nodes={s.nodes} edges={s.edges} />
        <p className="ig-blurb">{s.text}</p>
        <div className="ig-lesson">💡 {s.lesson}</div>
        <div className="ig-foot">
          <TryIt run={run} id={s.scenario} />
          <Sources keys={s.src} />
        </div>
      </motion.div>
    </section>
  );
}

function Pains({ run }) {
  return (
    <section id="ig-pains" className="section">
      <ChapterHead n="3 · Scaling pains" title="What broke, and what each fix cost">
        Every fix buys capacity with some new complexity. Read the last line of each card.
      </ChapterHead>
      <div className="ig-pains">
        {PAINS.map((p, i) => (
          <motion.article key={p.id} className="panel ig-pain" initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-40px' }} transition={{ delay: (i % 2) * 0.08 }}>
            <header>
              <span className="def-icon">{p.icon}</span>
              <div><h3>{p.title}</h3><Badge level={p.level} /></div>
            </header>
            <p>{p.pain}</p>
            <label>Before</label>
            <Flow steps={p.before} tone="bad" />
            <label>After</label>
            <Flow steps={p.after} tone="good" />
            <p>{p.fix}</p>
            <p className="ig-cost">⚖️ <b>The price:</b> {p.cost}</p>
            <div className="ig-foot">
              {p.scenario && <TryIt run={run} id={p.scenario} />}
              <Sources keys={p.src} />
            </div>
          </motion.article>
        ))}
      </div>
    </section>
  );
}

export default function Story({ run }) {
  return (
    <>
      <Early run={run} />
      <Pains run={run} />
    </>
  );
}

export { Problem };
