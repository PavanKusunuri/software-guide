import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { MODULES, BY_ID } from './index.js';
import { DEMOS } from './Demos.jsx';
import { ANSWERS } from './answers.js';
import FesdAnswer from './FesdAnswer.jsx';
import { getParam, replaceItem } from '../nav/routes.js';
import '../playbook/playbook.css';
import './frontend.css';
import { LessonTitle, PageTitle } from '../components/Heading.jsx';

const rich = (text) => text.split(/(`[^`]+`)/g).map((p, i) => (p.startsWith('`') ? <code key={i}>{p.slice(1, -1)}</code> : p));
const pad = (n) => String(n).padStart(2, '0');

function readMod() {
  try { const m = getParam('m'); return BY_ID[m] ? m : MODULES[0].id; } catch { return MODULES[0].id; }
}

export default function Frontend() {
  const [id, setId] = useState(readMod);
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(null);
  const m = BY_ID[id];
  const Demo = DEMOS[id];

  const go = (to) => {
    setId(to); setOpen(null); setQ('');
    replaceItem('fesd', to);
    requestAnimationFrame(() => document.getElementById('fe-top')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };

  const topics = useMemo(() => {
    const t = q.trim().toLowerCase();
    return m.topics.filter((x) => !t || `${x.title} ${x.what} ${x.tip}`.toLowerCase().includes(t));
  }, [m, q]);
  const idx = MODULES.findIndex((x) => x.id === id);
  const prev = MODULES[idx - 1]; const next = MODULES[idx + 1];
  const total = MODULES.reduce((s, x) => s + x.topics.length, 0);

  return (
    <>
      <section className="section pb-intro">
        <motion.div className="section-head" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
          <span className="eyebrow">🖥️ Frontend System Design</span>
          <PageTitle>{MODULES.length} modules, {total} topics every frontend engineer should know</PageTitle>
          <p>From <b>rendering</b> and <b>performance</b> to <b>state</b>, <b>networking</b>, <b>caching</b>, <b>security</b>, <b>accessibility</b> and <b>observability</b>. Each topic says what it is and gives the practical tip you will use. Several modules include a small interactive demo.</p>
        </motion.div>
        <div className="fe-grid">
          {MODULES.map((x) => (
            <button key={x.id} className={`fe-mod ${x.id === id ? 'on' : ''}`} style={{ '--cc': x.color }} onClick={() => go(x.id)}>
              <span className="fe-ico">{x.icon}</span><b>{x.n}. {x.title}</b><small>{x.topics.length} topics{DEMOS[x.id] ? ' · demo' : ''}</small>
            </button>
          ))}
        </div>
      </section>

      <section id="fe-top" className="section fe-body" style={{ '--cc': m.color }}>
        <motion.div key={m.id} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
          <header className="fe-head">
            <span className="fe-num">{pad(m.n)}</span>
            <div><LessonTitle>{m.icon} {m.title}</LessonTitle><p>{m.blurb}</p></div>
          </header>

          {Demo && <Demo />}

          <div className="dp-search"><input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${m.title.toLowerCase()} topics…`} aria-label="Search topics" /></div>
          <ol className="fe-topics">
            {topics.map((t) => {
              const on = open === t.n;
              return (
                <li key={t.n} className={on ? 'on' : ''}>
                  <button onClick={() => setOpen(on ? null : t.n)} aria-expanded={on}>
                    <span>{pad(t.n)}</span><b>{t.title}</b><i>{on ? '−' : '+'}</i>
                  </button>
                  {on && (
                    <div className="fe-detail">
                      {ANSWERS[m.id]?.[t.n] ? <FesdAnswer a={ANSWERS[m.id][t.n]} /> : (
                        <>
                          <p>{rich(t.what)}</p>
                          <p className="fe-tip"><b>💡 In practice.</b> {rich(t.tip)}</p>
                        </>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
            {!topics.length && <li className="dp-none">No match</li>}
          </ol>
          <div className="fe-actions">
            <button onClick={() => setOpen(null)}>Collapse all</button>
          </div>

          <nav className="pbl-nav">
            {prev ? <button onClick={() => go(prev.id)}><small>← Previous</small><b>{prev.n} · {prev.title}</b></button> : <span />}
            {next ? <button className="next" onClick={() => go(next.id)}><small>Next →</small><b>{next.n} · {next.title}</b></button> : <span />}
          </nav>
        </motion.div>
      </section>
    </>
  );
}
