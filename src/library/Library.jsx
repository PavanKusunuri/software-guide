import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { rich } from '../playbook/text.jsx';
import { Refs } from '../Refs.jsx';
import { PAPERS } from './papers.js';
import { ARTICLES } from './articles.js';
import { BLOGS, BOOKS, SOURCES } from './lists.js';
import '../playbook/playbook.css';
import '../patterns/patterns.css';
import '../interview/interview.css';

const TABS = [
  { id: 'papers', icon: '🏛️', name: `${PAPERS.length} landmark systems` },
  { id: 'articles', icon: '📰', name: 'Engineering articles' },
  { id: 'blogs', icon: '✍️', name: 'Company blogs' },
  { id: 'books', icon: '📚', name: 'Books & courses' },
];
const BY_YEAR = [...PAPERS].sort((a, b) => a.year - b.year || a.title.localeCompare(b.title));
const COUNT = ARTICLES.reduce((a, t) => a + t.items.length, 0);
const readUrl = () => { try { const u = new URLSearchParams(location.search); return { tab: TABS.some((t) => t.id === u.get('tab')) ? u.get('tab') : 'papers', id: u.get('id') }; } catch { return { tab: 'papers', id: null }; } };
const Ext = ({ href, children }) => <a href={href} target="_blank" rel="noreferrer">{children}</a>;

function Papers({ id, go }) {
  const p = BY_YEAR.find((x) => x.id === id) || BY_YEAR[0]; const i = BY_YEAR.indexOf(p); const prev = BY_YEAR[i - 1]; const next = BY_YEAR[i + 1];
  return (
    <>
      <p className="iv-lead">Most tools you use today go back to a few systems and papers. If you know which problem each one solved, and what it gave up for it, everything newer becomes easier to understand. In order of time:</p>
      <div className="lb-years">{BY_YEAR.map((x) => <button key={x.id} className={x.id === p.id ? 'on' : ''} aria-pressed={x.id === p.id} onClick={() => go('papers', x.id)}><small>{x.year}</small>{x.icon} {x.title}</button>)}</div>
      <motion.article id="iv-top" key={p.id} className="pbl iv-guide" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>
        <header className="pbl-head"><div><span className="pbl-cat">{p.year} · {p.by} · {['', 'easy to read', 'takes some time', 'demanding'][p.level]}</span><h2>{p.icon} {p.title}</h2></div></header>
        <section className="pbl-callout"><b>😖 The problem</b><p>{p.problem}</p></section>
        <section className="pbl-sec"><h3><span>💡</span> The ideas</h3><ol className="pbl-steps">{p.ideas.map((x, k) => <li key={k}><span>{k + 1}</span><div><p>{rich(x)}</p></div></li>)}</ol></section>
        <section className="pbl-sec pbl-two"><div className="pbl-box watch"><h4>⚖️ What it gave up</h4><p className="iv-small">{p.gaveUp}</p></div><div className="pbl-box use"><h4>🌱 What came of it</h4><p className="iv-small">{p.legacy}</p></div></section>
        <p className="lb-note">📄 <Ext href={p.read}>Read the original (paper or official document) ↗</Ext></p>
        <section className="pbl-sec"><h3><span>🔗</span> Try the ideas</h3><Refs list={p.links} /></section>
        <nav className="pbl-nav">
          {prev ? <button onClick={() => go('papers', prev.id)}><small>← Earlier</small><b>{prev.year} · {prev.title}</b></button> : <span />}
          {next ? <button className="next" onClick={() => go('papers', next.id)}><small>Later →</small><b>{next.year} · {next.title}</b></button> : <span />}
        </nav>
      </motion.article>
    </>
  );
}

function Articles() {
  const [q, setQ] = useState('');
  const list = useMemo(() => { const t = q.trim().toLowerCase(); return ARTICLES.map((a) => ({ ...a, items: a.items.filter((i) => !t || a.title.toLowerCase().includes(t) || `${i[0]} ${i[1]}`.toLowerCase().includes(t)) })).filter((a) => a.items.length); }, [q]);
  return (
    <>
      <p className="iv-lead">{COUNT} articles in which engineers explain how they really solved it, and sometimes what went wrong. Read the matching lesson first, then compare.</p>
      <div className="dp-search"><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search… (try “Kafka”, “Netflix”, “cache”)" aria-label="Search articles" /></div>
      <div className="lb-cols">{list.map((a) => <div key={a.topic} className="lb-box"><h3>{a.icon} {a.title}</h3><ul className="lb-links">{a.items.map((i) => <li key={i[2]}><Ext href={i[2]}><b>{i[0]}</b><small>{i[1]}</small>{!i[3] && <i title="This site refuses automated checks">not checked</i>}</Ext></li>)}</ul><Refs list={a.links} /></div>)}</div>
      {!list.length && <p className="iv-lead">Nothing found. Try another word.</p>}
      <p className="lb-note">Selected from <Ext href="https://github.com/binhnguyennus/awesome-scalability">Awesome Scalability</Ext> by Binh Nguyen (MIT licence). All links were requested in December 2026, and those that no longer worked were left out. “Not checked” means that the site refuses automated requests. Some articles are years old: the ideas last longer than the version numbers.</p>
    </>
  );
}

const Blogs = () => (
  <>
    <p className="iv-lead">Engineering blogs are the best free source about real systems. Choose three that match your interests, and read one article a week.</p>
    <div className="lb-cols">{BLOGS.map((g) => <div key={g.group} className="lb-box"><h3>{g.icon} {g.group}</h3><ul className="lb-links">{g.items.map((b) => <li key={b[0]}><Ext href={b[1]}><b>{b[0]}</b><small>{b[2]}</small>{!b[3] && <i title="This site refuses automated checks">not checked</i>}</Ext></li>)}</ul></div>)}</div>
    <p className="lb-note">Inspired by <Ext href="https://github.com/kilimchoi/engineering-blogs">Engineering Blogs</Ext> by Kilim Choi and contributors (CC BY-SA 4.0), where you find hundreds more, including personal blogs. This selection and the descriptions are our own.</p>
  </>
);

const Books = () => (
  <>
    <p className="iv-lead">When you want to go further than this guide. The dots show how demanding each one is.</p>
    <div className="lb-list">{BOOKS.map((g) => <div key={g.group} className="lb-box"><h3>{g.icon} {g.group}</h3><ul className="lb-links">{g.items.map((b) => <li key={b[0]}><Ext href={b[2]}><b>{b[0]}</b><small>{b[1]}</small>{b[4] && <span className="lb-free">free</span>}<i title={`Level ${b[5]} of 3`}>{'●'.repeat(b[5])}{'○'.repeat(3 - b[5])}</i><small style={{ flexBasis: '100%', color: '#cdd3e1' }}>{b[3]}</small></Ext></li>)}</ul></div>)}</div>
    <h3 className="dp-h">🙏 The collections this guide was checked against</h3>
    <p className="iv-lead">We compared our topics with these seven collections and filled the gaps. The explanations, simulators and code here are written from scratch. All seven are worth a visit:</p>
    <div className="lb-box"><ul className="lb-links">{SOURCES.map((s) => <li key={s[2]}><Ext href={s[2]}><b>{s[0]}</b><small>{s[1]}</small><i>Licence: {s[3]}</i></Ext></li>)}</ul></div>
  </>
);

export default function Library() {
  const [at, setAt] = useState(readUrl);
  const go = useCallback((tab, id = null) => {
    setAt({ tab, id });
    try { const u = new URL(location.href); u.search = ''; u.searchParams.set('ep', 'library'); u.searchParams.set('tab', tab); if (id) u.searchParams.set('id', id); history.replaceState(null, '', u); } catch { /* ignore */ }
    requestAnimationFrame(() => document.getElementById(id ? 'iv-top' : 'iv-tabs')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }, []);
  useEffect(() => { if (at.id) document.getElementById('iv-top')?.scrollIntoView({ behavior: 'instant' }); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <section id="library" className="section">
      <motion.div className="section-head" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
        <span className="eyebrow">📚 Library</span>
        <h2>Learn from the people who built it</h2>
        <p>The systems that shaped our field, explained in plain English, and a selected reading list: articles, blogs, books and courses.</p>
      </motion.div>
      <nav id="iv-tabs" className="iv-tabs" aria-label="Library sections">{TABS.map((t) => <button key={t.id} className={at.tab === t.id ? 'on' : ''} aria-current={at.tab === t.id} onClick={() => go(t.id)}>{t.icon} {t.name}</button>)}</nav>
      {at.tab === 'papers' && <Papers id={at.id} go={go} />}
      {at.tab === 'articles' && <Articles />}
      {at.tab === 'blogs' && <Blogs />}
      {at.tab === 'books' && <Books />}
    </section>
  );
}
