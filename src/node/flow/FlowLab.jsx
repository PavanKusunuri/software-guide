import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import Player from '../../arch/engine.jsx';
import journey from './journey.jsx';
import { SCENARIOS, buildScene } from './middleware.jsx';
import '../../playbook/playbook.css';
import '../../arch/arch.css';
import './flow.css';

const RULES = [
  { icon: '🔢', t: 'Order is everything', d: 'Express runs middleware top to bottom, exactly in the order you wrote app.use(...). A guard written below the route it should protect does nothing.' },
  { icon: '👉', t: 'Call next() or answer, never neither', d: 'Every middleware must either call next() to continue or send a response to end. Doing neither leaves the browser spinning until it times out.' },
  { icon: '📦', t: 'req is the shared backpack', d: 'Middleware cannot return values to each other. They pass information by adding it to req (req.body, req.user…) and later steps read it.' },
  { icon: '🚨', t: 'next(err) jumps ahead', d: 'Passing anything to next() means “error”. Express skips all normal middleware and runs the first one that takes four arguments (err, req, res, next).' },
];

const QUIZ = [
  { q: 'You put app.use(authenticate) AFTER app.post("/posts", …). Is the route protected?', a: 'No. The route matches and answers first, so authenticate never gets a turn. Register guards before the routes they protect.' },
  { q: 'A middleware forgets to call next() and does not send a response. What does the user see?', a: 'The request hangs: no error, no answer, until the browser or proxy times out. This is the most common middleware bug.' },
  { q: 'Node uses one thread. How can it serve thousands of users at once?', a: 'Most of a request’s life is waiting (database, network, disk). While one request waits, the event loop runs another, so the single thread is rarely idle or blocked.' },
];

function Quiz() {
  const [open, setOpen] = useState(null);
  return (
    <div className="nf-quiz">
      {QUIZ.map((x, i) => (
        <div key={x.q} className={open === i ? 'on' : ''}>
          <button onClick={() => setOpen(open === i ? null : i)} aria-expanded={open === i}><span>🤔</span>{x.q}<em>{open === i ? '−' : 'Reveal'}</em></button>
          {open === i && <motion.p initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }}>{x.a}</motion.p>}
        </div>
      ))}
    </div>
  );
}

export default function FlowLab() {
  const [tab, setTab] = useState(() => {
    try { return new URLSearchParams(location.search).get('n') === 'journey' ? 'journey' : 'middleware'; } catch { return 'middleware'; }
  });
  const [sid, setSid] = useState('happy');
  const sc = SCENARIOS.find((x) => x.id === sid);
  const scene = useMemo(() => buildScene(sc), [sc]);

  const pickTab = (t) => {
    setTab(t);
    try { const u = new URL(location.href); u.searchParams.set('ep', 'node'); u.searchParams.set('n', t); history.replaceState(null, '', u); } catch { /* ignore */ }
  };

  return (
    <>
      <section className="section ax-intro">
        <motion.div className="section-head" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
          <span className="eyebrow">🟩 Node.js · Express</span>
          <h2>Follow one request through Node.js</h2>
          <p>Press play and watch a request travel. First the <b>big picture</b>, then the <b>middleware chain</b> in slow motion, with the real code lighting up line by line.</p>
        </motion.div>
        <div className="nf-tabs" role="tablist">
          <button role="tab" aria-selected={tab === 'journey'} className={tab === 'journey' ? 'on' : ''} onClick={() => pickTab('journey')}><span>🛣️</span><b>1. Journey of a request</b><small>browser → Node → event loop → DB → back</small></button>
          <button role="tab" aria-selected={tab === 'middleware'} className={tab === 'middleware' ? 'on' : ''} onClick={() => pickTab('middleware')}><span>🧅</span><b>2. The middleware chain</b><small>next(), stopping, errors</small></button>
        </div>
      </section>

      <section className="section ax-main">
        {tab === 'journey' ? (
          <motion.article key="j" className="pbl ax-detail" style={{ '--cc': '#3ddc84' }} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>
            <header className="pbl-head"><span className="ax-bigicon">🛣️</span><div><span className="pbl-cat">Part 1</span><h2>The journey of a request</h2><p className="pbl-tag">What happens between pressing Enter and seeing the page.</p></div></header>
            <Player scene={journey} label="Node.js request journey" />
            <section className="pbl-callout ax-analogy">
              <b>🧠 Think of it like</b>
              <p>A single very fast waiter (the event loop). He takes your order to the kitchen (database), and instead of standing there staring at the oven he serves other tables. When the kitchen rings the bell, he comes back with your food.</p>
            </section>
            <section className="pbl-sec pbl-two">
              <div className="pbl-box use"><h4>✅ Great at</h4><ul><li><b>I/O-heavy work:</b> APIs, chat, streaming, proxies.</li><li>Many connections with little memory.</li></ul></div>
              <div className="pbl-box watch"><h4>⚠️ Careful with</h4><ul><li><b>Heavy CPU loops</b> (image processing, big JSON crunching). They block the one thread, and everyone waits.</li><li>Use worker threads or a separate service for those.</li></ul></div>
            </section>
            <nav className="pbl-nav"><span /><button className="next" onClick={() => pickTab('middleware')}><small>Next →</small><b>🧅 The middleware chain</b></button></nav>
          </motion.article>
        ) : (
          <motion.article key="m" className="pbl ax-detail" style={{ '--cc': '#4cc9f0' }} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>
            <header className="pbl-head"><span className="ax-bigicon">🧅</span><div><span className="pbl-cat">Part 2</span><h2>How middleware works</h2><p className="pbl-tag">A line of small functions; each one may change the request, answer it, or pass it on.</p></div></header>

            <div className="nf-scen" role="group" aria-label="Choose a scenario">
              <span>Try a scenario:</span>
              {SCENARIOS.map((x) => (
                <button key={x.id} className={x.id === sid ? 'on' : ''} onClick={() => setSid(x.id)} aria-pressed={x.id === sid}>{x.icon} {x.name}<small>{x.blurb}</small></button>
              ))}
            </div>

            <Player key={sid} scene={scene} label={`Middleware: ${sc.name}`} />

            <section className="pbl-callout ax-analogy">
              <b>🧠 Think of it like</b>
              <p>Airport security. Your bag goes through a series of checkpoints: ticket check, scanner, passport. Each officer can wave you on (<code>next()</code>), send you away (<code>res.send</code>), or call a supervisor if something is wrong (<code>next(err)</code>). Order matters: you would never board before security.</p>
            </section>

            <section className="pbl-sec">
              <h3><span>📏</span> Four rules that explain everything</h3>
              <div className="nf-rules">
                {RULES.map((r, i) => (
                  <motion.div key={r.t} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.07 }}>
                    <span>{r.icon}</span><b>{r.t}</b><p>{r.d}</p>
                  </motion.div>
                ))}
              </div>
            </section>

            <section className="pbl-sec">
              <h3><span>🧪</span> Check yourself</h3>
              <Quiz />
            </section>

            <nav className="pbl-nav"><button onClick={() => pickTab('journey')}><small>← Previous</small><b>🛣️ Journey of a request</b></button><span /></nav>
          </motion.article>
        )}
      </section>
    </>
  );
}
