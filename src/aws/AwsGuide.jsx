import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { AWS_CATS, TOPICS, BIG_PICTURE } from './content/index.js';
import { COMPARE_OF } from './content/choose.js';
import Player from './Scene.jsx';
import { Basics, Choose, scrollToPick } from './Pages.jsx';
import { Quiz, rich } from '../playbook/Playbook.jsx';
import '../playbook/playbook.css';
import './aws.css';

const KEY = 'scalelab.aws.done';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } };
const save = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* ignore */ } };
const pad = (n) => String(n).padStart(2, '0');
const GROUPS = AWS_CATS.map((c) => ({ ...c, items: TOPICS.filter((t) => t.cat === c.id) }));
const OVERVIEW = [{ id: 'map', label: 'Big picture', scene: BIG_PICTURE }];
const BASICS = { id: 'basics', icon: '🔰', name: 'Basics', hint: 'New to the cloud? Start with the words' };
const CHOOSER = { id: 'choose', icon: '⚖️', name: 'Which one?', hint: 'Not sure which service? Compare them' };
const PAGES = [BASICS, CHOOSER];
const exists = (id) => PAGES.some((p) => p.id === id) || TOPICS.some((t) => t.id === id);

const fromUrl = () => { try { return new URLSearchParams(location.search).get('t'); } catch { return null; } };

function Topic({ topic, done, onPass, go }) {
  const idx = topic.n - 1;
  const prev = TOPICS[idx - 1];
  const next = TOPICS[idx + 1];
  const compare = COMPARE_OF[topic.id];
  const cat = AWS_CATS.find((c) => c.id === topic.cat);
  const modes = [
    { id: 'without', label: `😖 Without ${topic.name}`, scene: topic.without },
    { id: 'with', label: `✅ With ${topic.name}`, scene: topic.with },
  ];
  return (
    <motion.article className="pbl" style={{ '--cc': cat.color }} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
      <header className="pbl-head">
        <span className="pbl-num">{pad(topic.n)}</span>
        <div>
          <span className="pbl-cat">{cat.icon} {cat.label}</span>
          <h2>{topic.icon} {topic.name} <small className="aws-full">{topic.full}</small></h2>
          <p className="pbl-tag">{topic.tagline}</p>
        </div>
      </header>

      <section className="pbl-callout">
        <b>🤔 Why do we need it?</b>
        <p>{rich(topic.why)}</p>
        <p className="aws-analogy"><b>🧩 Think of it like:</b> {rich(topic.analogy)}</p>
      </section>

      <section className="pbl-sec">
        <h3><span>🎬</span> Watch the story</h3>
        <div className="pbl-demo">
          <Player modes={modes} label={`${topic.name} animation`} />
        </div>
      </section>

      <section className="pbl-sec">
        <h3><span>🔤</span> Words to know</h3>
        <div className="pbl-terms">
          {topic.parts.map((p) => <div key={p.t}><b>{p.t}</b><p>{rich(p.d)}</p></div>)}
        </div>
      </section>

      <section className="pbl-sec pbl-two">
        <div className="pbl-box use"><h4>✅ Use it when</h4><ul>{topic.use.map((u) => <li key={u}>{rich(u)}</li>)}</ul></div>
        <div className="pbl-box skip">
          <h4>🚫 Don’t use it when</h4>
          <ul>
            {topic.skip.map((k) => (
              <li key={k.when}>{k.when} <span className="aws-instead"><span aria-hidden="true">→</span><span>{k.to && k.to !== topic.id ? <button className="aws-link" onClick={() => go(k.to)}>{k.instead}</button> : k.instead}</span></span></li>
            ))}
          </ul>
        </div>
        <div className="pbl-box watch aws-wide"><h4>⚠️ Watch out for</h4><ul>{topic.watch.map((u) => <li key={u}>{rich(u)}</li>)}</ul></div>
        {compare && <button className="aws-compare aws-wide" onClick={() => go('choose', compare)}>⚖️ Compare {topic.name} with similar services →</button>}
      </section>

      <section className="pbl-sec">
        <h3><span>🧠</span> Quick check</h3>
        <Quiz key={topic.id} lesson={topic} passed={done.includes(topic.id)} onPass={onPass} />
        <p className="aws-docs">📖 <a href={topic.docs} target="_blank" rel="noreferrer">Official AWS documentation for {topic.name} ↗</a></p>
      </section>

      <nav className="pbl-nav">
        {prev
          ? <button onClick={() => go(prev.id)}><small>← Previous</small><b>{pad(prev.n)} · {prev.name}</b></button>
          : <button onClick={() => go(BASICS.id)}><small>← Previous</small><b>{BASICS.icon} {BASICS.name}</b></button>}
        {next
          ? <button className="next" onClick={() => go(next.id)}><small>Next →</small><b>{pad(next.n)} · {next.name}</b></button>
          : <button className="next" onClick={() => go(CHOOSER.id)}><small>Next →</small><b>{CHOOSER.icon} {CHOOSER.name}</b></button>}
      </nav>
    </motion.article>
  );
}

export default function AwsGuide() {
  const [id, setId] = useState(() => (exists(fromUrl()) ? fromUrl() : BASICS.id));
  const [done, setDone] = useState(load);

  const go = useCallback((to, section) => {
    if (!exists(to)) return;
    setId(to);
    try {
      const u = new URL(location.href); u.searchParams.set('ep', 'aws'); u.searchParams.set('t', to);
      history.replaceState(null, '', u);
    } catch { /* ignore */ }
    requestAnimationFrame(() => (section ? scrollToPick(section) : document.getElementById('aws-topic')?.scrollIntoView({ behavior: 'smooth', block: 'start' })));
  }, []);

  const pass = useCallback((tid) => setDone((d) => { if (d.includes(tid)) return d; const n = [...d, tid]; save(n); return n; }), []);
  const topic = TOPICS.find((t) => t.id === id);
  const passed = TOPICS.filter((t) => done.includes(t.id)).length;

  useEffect(() => { if (fromUrl()) document.getElementById('aws-topic')?.scrollIntoView(); }, []);

  return (
    <>
      <section className="section pb-intro">
        <motion.div className="section-head" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
          <span className="eyebrow">☁️ AWS Visual Guide</span>
          <h2>{TOPICS.length} AWS services, and why each one exists</h2>
          <p>Every topic plays two short animations: <b>life without it</b>, then <b>life with it</b>. Follow them in order, or click any box in the map below.</p>
        </motion.div>

        <div className="aws-start">
          {PAGES.map((p) => <button key={p.id} onClick={() => go(p.id)}><span aria-hidden="true">{p.icon}</span><b>{p.hint}</b></button>)}
        </div>

        <div className="pbl-demo aws-map" style={{ '--cc': '#4cc9f0' }}>
          <h3>🗺️ The big picture: one order in an online shop</h3>
          <Player modes={OVERVIEW} onNodeClick={go} label="How AWS services work together" />
        </div>

        <div className="pb-progress" role="progressbar" aria-valuenow={passed} aria-valuemin={0} aria-valuemax={TOPICS.length}>
          <i style={{ width: `${(passed / TOPICS.length) * 100}%` }} />
          <span>{passed} / {TOPICS.length} quick-checks passed</span>
        </div>
        <div className="pb-overview">
          {GROUPS.map((g) => (
            <div key={g.id} className="pb-cat" style={{ '--cc': g.color }}>
              <h3>{g.icon} {g.label}</h3>
              <p>{g.blurb}</p>
              <ul>
                {g.items.map((t) => (
                  <li key={t.id}><button className={t.id === id ? 'on' : ''} onClick={() => go(t.id)}><span>{pad(t.n)}</span>{t.name}{t.added && <i className="aws-new">bonus</i>}{done.includes(t.id) && <em>✓</em>}</button></li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section id="aws-topic" className="section pb-layout">
        <aside className="pb-index" aria-label="AWS topics">
          <div style={{ '--cc': '#ff9f43' }}>
            <small>Start here</small>
            {PAGES.map((p) => <button key={p.id} className={p.id === id ? 'on' : ''} onClick={() => go(p.id)} title={p.name}><span>{p.icon}</span><b>{p.name}</b></button>)}
          </div>
          {GROUPS.map((g) => (
            <div key={g.id} style={{ '--cc': g.color }}>
              <small>{g.icon} {g.label}</small>
              {g.items.map((t) => <button key={t.id} className={t.id === id ? 'on' : ''} onClick={() => go(t.id)} title={t.name}><span>{pad(t.n)}</span><b>{t.name}</b>{done.includes(t.id) && <em>✓</em>}</button>)}
            </div>
          ))}
        </aside>
        {topic && <Topic key={topic.id} topic={topic} done={done} onPass={pass} go={go} />}
        {id === BASICS.id && <Basics done={done} onPass={pass} go={go} />}
        {id === CHOOSER.id && <Choose go={go} />}
      </section>
    </>
  );
}
