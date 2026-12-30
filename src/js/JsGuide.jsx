import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { CORE, ES, CORE_CATS, ES_CATS } from './content/index.js';
import { DEMOS } from './demos.jsx';
import { Quiz, rich } from '../playbook/kit.jsx';
import '../playbook/playbook.css';
import './js.css';
import { getParam, replaceItem } from '../nav/routes.js';
import { LessonTitle, PageTitle } from '../components/Heading.jsx';
import LessonList from '../components/LessonList.jsx';

const KEY = 'scalelab.js.done';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } };
const save = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* ignore */ } };
const pad = (n) => String(n).padStart(2, '0');
const quizId = (t, i) => `${t.id}#${i}`;
const isDone = (t, done) => t.quiz.every((_, i) => done.includes(quizId(t, i)));

function Code({ t, src, lang = 'js' }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => { try { await navigator.clipboard.writeText(src); setCopied(true); setTimeout(() => setCopied(false), 1400); } catch { /* ignore */ } };
  return (
    <div className="pbl-code">
      <div className="pbl-code-head"><span>{t}</span><em>{lang}</em><button onClick={copy}>{copied ? '✓ copied' : 'Copy'}</button></div>
      <pre><code>{src}</code></pre>
    </div>
  );
}

function Features({ list }) {
  return (
    <div className="js-feats">
      {list.map((f) => {
        const m = f.n.match(/^\[(ES\d{4})\]\s*(.*)$/);
        return (
          <article key={f.n} className="js-feat">
            <header>{m && <i>{m[1]}</i>}<h4>{m ? m[2] : f.n}</h4></header>
            <p>{rich(f.d)}</p>
            <div className={`js-ba ${f.old ? '' : 'solo'}`}>
              {f.old && <div><small className="before">Before</small><pre><code>{f.old}</code></pre></div>}
              <div><small className="now">{f.old ? 'Now' : 'Example'}</small><pre><code>{f.now}</code></pre></div>
            </div>
          </article>
        );
      })}
    </div>
  );
}

function Topic({ topic, list, cats, done, onPass, go, part }) {
  const idx = list.findIndex((t) => t.id === topic.id);
  const prev = list[idx - 1]; const next = list[idx + 1];
  const cat = cats[topic.cat];
  return (
    <motion.article className="pbl" style={{ '--cc': cat.color }} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
      <header className="pbl-head">
        <span className="pbl-num">{pad(topic.n)}</span>
        <div>
          <span className="pbl-cat">{cat.icon} {cat.label}{topic.edition && ` · ${topic.edition}`}</span>
          <LessonTitle>{topic.icon} {topic.title}</LessonTitle>
          <p className="pbl-tag">{topic.tagline}</p>
        </div>
      </header>

      <section className="pbl-callout">
        <b>{part === 'es' ? '🕰️ Why it was added' : '🤔 Why it matters'}</b>
        <p>{rich(topic.problem)}</p>
      </section>

      {topic.note && <p className="js-note">⚠️ {rich(topic.note)}</p>}

      {(topic.demos || []).length > 0 && (
        <section className="pbl-sec">
          <h3><span>🎮</span> See it move</h3>
          {topic.demos.map((id) => {
            const d = DEMOS[id];
            return (
              <div key={id} className="pbl-demo js-demo">
                <h5 className="js-demo-title">{d.title}</h5>
                <d.C go={go} />
              </div>
            );
          })}
          {topic.tryIt.length > 0 && (
            <div className="pbl-try"><b>Try this</b><ol>{topic.tryIt.map((t, i) => <li key={i}>{rich(t)}</li>)}</ol></div>
          )}
        </section>
      )}

      {topic.features && topic.features.length > 0 && (
        <section className="pbl-sec">
          <h3><span>🆕</span> What was added</h3>
          <Features list={topic.features} />
        </section>
      )}

      {topic.body.map((s) => (
        <section key={s.h} className="pbl-sec js-sec">
          <h3><span>💡</span> {s.h}</h3>
          <div className="pbl-prose">{(s.p || []).map((p, i) => <p key={i}>{rich(p)}</p>)}</div>
          {s.list && <ul className="js-list">{s.list.map((l, i) => <li key={i}>{rich(l)}</li>)}</ul>}
          {(s.code || []).map((c) => <Code key={c.t} t={c.t} src={c.src} />)}
          {s.tip && <p className="js-tip"><b>💡 Tip.</b> {rich(s.tip)}</p>}
          {s.trap && <p className="js-trap"><b>🪤 Trap.</b> {rich(s.trap)}</p>}
        </section>
      ))}

      <section className="pbl-sec">
        <h3><span>🔤</span> Words to know</h3>
        <div className="pbl-terms">{topic.terms.map((p) => <div key={p.t}><b>{p.t}</b><p>{rich(p.d)}</p></div>)}</div>
      </section>

      <section className="pbl-sec pbl-two">
        <div className="pbl-box use"><h4>✅ Use it when</h4><ul>{topic.use.map((u, i) => <li key={i}>{rich(u)}</li>)}</ul></div>
        <div className="pbl-box watch"><h4>⚠️ Watch out for</h4><ul>{topic.watch.map((u, i) => <li key={i}>{rich(u)}</li>)}</ul></div>
      </section>

      {topic.interview && (
        <section className="pbl-sec">
          <h3><span>🎤</span> Interview corner</h3>
          <div className="js-qa">
            {topic.interview.map((x) => (
              <details key={x.q}><summary>{x.q}</summary><p>{rich(x.a)}</p></details>
            ))}
          </div>
        </section>
      )}

      <section className="pbl-sec">
        <h3><span>🧠</span> Quick check{topic.quiz.length > 1 ? 's' : ''}</h3>
        <div className="js-quizzes">
          {topic.quiz.map((q, i) => (
            <Quiz key={`${topic.id}-${i}`} lesson={{ id: quizId(topic, i), quiz: q }} passed={done.includes(quizId(topic, i))} onPass={onPass} />
          ))}
        </div>
      </section>

      <nav className="pbl-nav">
        {prev ? <button onClick={() => go(prev.id)}><small>← Previous</small><b>{pad(prev.n)} · {prev.title}</b></button> : <span />}
        {next ? <button className="next" onClick={() => go(next.id)}><small>Next →</small><b>{pad(next.n)} · {next.title}</b></button> : <span />}
      </nav>
    </motion.article>
  );
}

export default function JsGuide({ part }) {
  const isEs = part === 'es';
  const list = isEs ? ES : CORE;
  const cats = isEs ? ES_CATS : CORE_CATS;
  const ep = isEs ? 'jses' : 'js';
  const fromUrl = () => { try { return getParam('t'); } catch { return null; } };
  const [id, setId] = useState(() => (list.find((t) => t.id === fromUrl()) || list[0]).id);
  const [done, setDone] = useState(load);

  const go = useCallback((to) => {
    if (!list.some((t) => t.id === to)) return;
    setId(to);
    try {
      replaceItem(ep, to);
    } catch { /* ignore */ }
    requestAnimationFrame(() => document.getElementById('js-topic')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }, [list, ep]);

  const pass = useCallback((qid) => setDone((d) => { if (d.includes(qid)) return d; const n = [...d, qid]; save(n); return n; }), []);
  const topic = list.find((t) => t.id === id);
  const groups = useMemo(() => Object.values(cats).map((c) => ({ ...c, items: list.filter((t) => t.cat === c.id) })).filter((g) => g.items.length), [cats, list]);
  const finished = list.filter((t) => isDone(t, done)).length;

  useEffect(() => { if (fromUrl()) document.getElementById('js-topic')?.scrollIntoView(); }, []);

  return (
    <>
      <section className="section pb-intro">
        <motion.div className="section-head" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
          <span className="eyebrow">{isEs ? '🕰️ ES6 → ES2026' : '🟨 JavaScript'}</span>
          <PageTitle>{isEs ? 'Every ECMAScript edition since 2015, with before & after' : `${list.length} topics that take you from "var" to "event loop" to classes`}</PageTitle>
          <p>{isEs
            ? 'One lesson per edition (ES2015 is split into four). Each feature shows the old way next to the modern way, with live labs and quick checks.'
            : 'Every lesson has an animated, step-by-step picture of what the engine does, a deep dive with runnable examples, an interview corner and a quick check. Follow them in order.'}</p>
        </motion.div>
        <div className="pb-progress" role="progressbar" aria-valuenow={finished} aria-valuemin={0} aria-valuemax={list.length}>
          <i style={{ width: `${(finished / list.length) * 100}%` }} />
          <span>{finished} / {list.length} topics completed (all quick checks passed)</span>
        </div>
        <LessonList count={list.length} noun="topics">
          {groups.map((g) => (
            <div key={g.id} className="pb-cat" style={{ '--cc': g.color }}>
              <h3>{g.icon} {g.label}</h3>
              <p>{rich(g.blurb)}</p>
              <ul>
                {g.items.map((t) => (
                  <li key={t.id}><button className={t.id === id ? 'on' : ''} onClick={() => go(t.id)}><span>{pad(t.n)}</span>{t.title}{isDone(t, done) && <em>✓</em>}</button></li>
                ))}
              </ul>
            </div>
          ))}
        </LessonList>
      </section>

      <section id="js-topic" className="section pb-layout">
        <aside className="pb-index" aria-label="Topics">
          {groups.map((g) => (
            <div key={g.id} style={{ '--cc': g.color }}>
              <small>{g.icon} {g.label}</small>
              {g.items.map((t) => <button key={t.id} className={t.id === id ? 'on' : ''} onClick={() => go(t.id)} title={t.title}><span>{pad(t.n)}</span><b>{t.title}</b>{isDone(t, done) && <em>✓</em>}</button>)}
            </div>
          ))}
        </aside>
        <Topic key={topic.id} topic={topic} list={list} cats={cats} done={done} onPass={pass} go={go} part={part} />
      </section>
    </>
  );
}
