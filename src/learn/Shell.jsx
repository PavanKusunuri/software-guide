import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import '../playbook/playbook.css';
import './learn.css';
import { getParam, replaceItem } from '../nav/routes.js';
import { LessonTitle, PageTitle } from '../components/Heading.jsx';
import LessonList from '../components/LessonList.jsx';

export const pad = (n) => String(n).padStart(2, '0');

const loadList = (k) => { try { return JSON.parse(localStorage.getItem(k) || '[]'); } catch { return []; } };
const saveList = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore */ } };

/* Generic section page: overview grid, progress bar, sticky index, one article at a time, prev/next.
   groups: [{id,label,icon,color,blurb,items:[{id,n,title,icon,...}]}]
   render(item, ctx) -> article body. Progress (quiz passes) is stored under `storeKey`. */
export default function Shell({ ep, param, eyebrow, heading, intro, groups, storeKey, render, extra, unit = 'quick-checks passed' }) {
  const flat = useMemo(() => groups.flatMap((g) => g.items.map((i) => ({ ...i, _g: g }))), [groups]);
  const topId = `${ep}-top`;
  const read = () => {
    try {
      const t = getParam(param);
      if (!t) return flat[0].id;
      return (flat.find((l) => l.id === t || String(l.n) === t) || flat[0]).id;
    } catch { return flat[0].id; }
  };
  const [id, setId] = useState(read);
  const [done, setDone] = useState(() => loadList(storeKey));

  const go = useCallback((to) => {
    setId(to);
    try { replaceItem(ep, to); } catch { /* ignore */ }
    requestAnimationFrame(() => document.getElementById(topId)?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }, [ep, param, topId]);
  const markDone = useCallback((lid) => setDone((d) => { if (d.includes(lid)) return d; const n = [...d, lid]; saveList(storeKey, n); return n; }), [storeKey]);

  useEffect(() => { if (getParam(param)) document.getElementById(topId)?.scrollIntoView(); }, [param, topId]);

  const idx = flat.findIndex((l) => l.id === id);
  const item = flat[idx];
  const ctx = { done, markDone, go, prev: flat[idx - 1], next: flat[idx + 1], cat: item._g, total: flat.length };

  return (
    <>
      <section className="section pb-intro">
        <motion.div className="section-head" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
          <span className="eyebrow">{eyebrow}</span>
          <PageTitle>{heading}</PageTitle>
          <p>{intro}</p>
        </motion.div>
        <div className="pb-progress" role="progressbar" aria-valuenow={done.length} aria-valuemin={0} aria-valuemax={flat.length}>
          <i style={{ width: `${(done.length / flat.length) * 100}%` }} />
          <span>{done.length} / {flat.length} {unit}</span>
        </div>
        {extra}
        <LessonList count={flat.length} noun="topics">
          {groups.map((g) => (
            <div key={g.id} className="pb-cat" style={{ '--cc': g.color }}>
              <h3>{g.icon} {g.label}</h3>
              <p>{g.blurb}</p>
              <ul>
                {g.items.map((l) => (
                  <li key={l.id}><button className={l.id === id ? 'on' : ''} onClick={() => go(l.id)}><span>{pad(l.n)}</span>{l.title}{done.includes(l.id) && <em>✓</em>}</button></li>
                ))}
              </ul>
            </div>
          ))}
        </LessonList>
      </section>

      <section id={topId} className="section pb-layout">
        <aside className="pb-index" aria-label="Topics">
          {groups.map((g) => (
            <div key={g.id} style={{ '--cc': g.color }}>
              <small>{g.icon} {g.label}</small>
              {g.items.map((l) => <button key={l.id} className={l.id === id ? 'on' : ''} onClick={() => go(l.id)} title={l.title}><span>{pad(l.n)}</span><b>{l.title}</b>{done.includes(l.id) && <em>✓</em>}</button>)}
            </div>
          ))}
        </aside>
        <motion.article key={id} className="pbl" style={{ '--cc': item._g.color }} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
          <header className="pbl-head">
            <span className="pbl-num">{pad(item.n)}</span>
            <div>
              <span className="pbl-cat">{item._g.icon} {item._g.label}</span>
              <LessonTitle>{item.icon} {item.title}</LessonTitle>
              <p className="pbl-tag">{item.tagline}</p>
            </div>
          </header>
          {render(item, ctx)}
          <nav className="pbl-nav">
            {ctx.prev ? <button onClick={() => go(ctx.prev.id)}><small>← Previous</small><b>{pad(ctx.prev.n)} · {ctx.prev.title}</b></button> : <span />}
            {ctx.next ? <button className="next" onClick={() => go(ctx.next.id)}><small>Next →</small><b>{pad(ctx.next.n)} · {ctx.next.title}</b></button> : <span />}
          </nav>
        </motion.article>
      </section>
    </>
  );
}
