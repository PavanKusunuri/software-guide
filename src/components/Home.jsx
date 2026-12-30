import { useMemo } from 'react';
import Hero from './Hero.jsx';
import { GROUPS, SECTIONS } from '../nav/routes.js';
import { COUNT_LABEL, COUNTS, HOME_STEPS, PLAYBOOK } from 'virtual:site-summary';
import { Link } from '../nav/NavContext.jsx';
import { track } from '../analytics.js';
import { PATHS } from './paths.js';
import { JOURNEYS } from './journeys.js';
import LabCard from '../labs/LabCard.jsx';
import { FEATURED, LABS } from '../labs/data.js';
import '../labs/hub.css';
import './home.css';

/* Real products, each with the one thing that makes it hard. */
const CASES = [
  ['netflix', 'Playing video for hundreds of millions of people.'],
  ['whatsapp', 'Delivering every message once, privately and fast.'],
  ['uber', 'Matching moving riders with moving drivers.'],
  ['youtube', 'Transcoding every upload and serving the popular ones.'],
  ['phonepe', 'Moving money without losing or doubling it.'],
  ['booking', 'Selling every seat exactly once.'],
  ['zerodha', 'Everyone arriving at 9:15.'],
  ['urlshort', 'Making billions of redirects cheap.'],
];

const RESOURCES = [
  ['problems', 'Design problems', `${COUNTS.problems} classic questions with estimates, diagrams and follow-ups.`],
  ['interview', 'Interview toolkit', 'A study plan, an answer framework and a capacity calculator.'],
  ['practice', 'Practice hub', 'Drills, flashcards, timed mocks and a readiness score.'],
  ['cheatsheet', 'Cheat sheets', 'Printable revision pages for the key terms and likely questions.'],
  ['library', 'Library', 'Landmark papers and systems in plain English.'],
];

const readDone = () => { try { return JSON.parse(localStorage.getItem('scalelab.playbook.done') || '[]'); } catch { return []; } };

function Progress() {
  const done = useMemo(readDone, []);
  if (!done.length) return null;
  const next = PLAYBOOK.find((l) => !done.includes(l.id));
  const pct = Math.round((done.length / PLAYBOOK.length) * 100);
  return (
    <section className="hm-progress" aria-label="Your progress">
      <div>
        <b>Welcome back</b>
        <p>You have passed <strong>{done.length}</strong> of {PLAYBOOK.length} Playbook quick checks.</p>
        <div className="hm-bar" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${pct}%` }} /></div>
      </div>
      {next && <Link ep="playbook" item={next.id} className="btn primary">Continue: {next.title} →</Link>}
    </section>
  );
}

const Head = ({ id, eyebrow, title, children }) => (
  <div className="hm-head">
    <span className="eyebrow">{eyebrow}</span>
    <h2 id={id}>{title}</h2>
    {children && <p>{children}</p>}
  </div>
);

function GuidedPath({ path }) {
  const steps = path.steps.map((k) => HOME_STEPS[k]);
  return (
    <details className="jn-path">
      <summary><span aria-hidden="true">{path.icon}</span> <b>{path.title}</b> <small>{path.level} · {steps.length} steps</small></summary>
      <ol>{steps.map((it) => <li key={it.key}><Link ep={it.ep} item={it.item} onClick={() => track('learning_path_select', { path: path.id })}>{it.title}</Link></li>)}</ol>
    </details>
  );
}

function Journeys() {
  return (
    <section id="paths" className="hm-sec" aria-labelledby="hm-paths-h">
      <Head id="hm-paths-h" eyebrow="Learning paths" title="Choose where you are heading">Three journeys through the site. Start at the top, or jump to the topic you need.</Head>
      <div className="jn-grid">
        {JOURNEYS.map((j) => (
          <article key={j.id} className="jn">
            <h3><span aria-hidden="true">{j.icon}</span> {j.title}</h3>
            <p>{j.blurb}</p>
            <ul className="jn-topics">
              {j.topics.map(([label, ep, item]) => (
                <li key={label}>
                  <Link ep={ep} item={item} onClick={() => track('learning_path_select', { path: j.id })}>{label}</Link>
                  {!item && COUNT_LABEL[ep] && <small>{COUNT_LABEL[ep]}</small>}
                </li>
              ))}
            </ul>
            {j.paths.length > 0 && (
              <div className="jn-paths">
                <h4>Guided paths</h4>
                {j.paths.map((id) => <GuidedPath key={id} path={PATHS.find((p) => p.id === id)} />)}
              </div>
            )}
            {j.more && <Link className="jn-more" ep={j.more[1]} onClick={() => track('learning_path_select', { path: j.id })}>{j.more[0]} →</Link>}
          </article>
        ))}
      </div>
    </section>
  );
}

function AllSections() {
  return (
    <details className="hm-all">
      <summary>Browse every section</summary>
      <div className="hm-all-grid">
        {GROUPS.map((g) => (
          <nav key={g.id} aria-label={g.label}>
            <h3>{g.label}</h3>
            {g.columns.flatMap((c) => c.items).map((id) => <Link key={id} ep={id}>{SECTIONS[id].name}</Link>)}
            {g.columns.flatMap((c) => c.links || []).map((l) => <a key={l.href} href={l.href}>{l.name}</a>)}
          </nav>
        ))}
      </div>
    </details>
  );
}

export default function Home() {
  return (
    <>
      <Hero />

      <div className="hm">
        <Progress />

        <Journeys />

        <section className="hm-sec" aria-labelledby="hm-labs-h">
          <Head id="hm-labs-h" eyebrow="Engineering labs" title="Things you can break">Small working simulations: change a control, cause a failure and see what moves.</Head>
          <ul className="lh-grid">{FEATURED.map((lab) => <li key={lab.id}><LabCard lab={lab} /></li>)}</ul>
          <p className="hm-more"><Link ep="labs">All {LABS.length} labs →</Link></p>
        </section>

        <section className="hm-sec" aria-labelledby="hm-cases-h">
          <Head id="hm-cases-h" eyebrow="Case studies" title="How real products cope">Simplified from public information, with the hard part first.</Head>
          <ul className="hm-cases">
            {CASES.map(([id, hard]) => (
              <li key={id}><Link ep={id}><span aria-hidden="true">{SECTIONS[id].icon}</span><span><b>{SECTIONS[id].name}</b><small>{hard}</small></span></Link></li>
            ))}
          </ul>
          <p className="hm-more"><Link ep="casestudies">Compare all case studies →</Link></p>
        </section>

        <section className="hm-sec" aria-labelledby="hm-res-h">
          <Head id="hm-res-h" eyebrow="Practise and revise" title="Get ready for the real thing" />
          <ul className="hm-res">
            {RESOURCES.map(([id, title, text]) => <li key={id}><Link ep={id}><b>{title}</b><span>{text}</span></Link></li>)}
          </ul>
        </section>

        <section className="hm-sec" aria-labelledby="hm-why-h">
          <Head id="hm-why-h" eyebrow="Why ScaleLab" title="Reading tells you. A lab shows you." />
          <div className="hm-why">
            <div>
              <h3>Reading the documentation</h3>
              <ul>
                <li>“A cache reduces load on the database.”</li>
                <li>“Retries improve reliability.”</li>
                <li>“Make your payment API idempotent.”</li>
              </ul>
            </div>
            <div className="yes">
              <h3>Running the experiment</h3>
              <ul>
                <li>Shrink the cache and watch the database queries climb.</li>
                <li>Retry with no backoff during an outage and watch the requests pile up.</li>
                <li>Lose the reply, pay again, and count the charges with and without a key.</li>
              </ul>
            </div>
          </div>
          <p className="hm-honest">Simulations are simplified teaching models, not benchmarks. Check real limits and prices in the official documentation.</p>
        </section>

        <section className="hm-final" aria-labelledby="hm-final-h">
          <h2 id="hm-final-h">Pick something and break it.</h2>
          <p>Start with scaling a web tier, or go straight to interview practice.</p>
          <div className="hero-cta">
            <Link ep="labs" className="btn primary" onClick={() => track('cta_click', { cta: 'explore-labs', from: 'footer' })}>Explore Engineering Labs</Link>
            <Link ep="interview" className="btn" onClick={() => track('cta_click', { cta: 'prepare-interviews', from: 'footer' })}>Prepare for Interviews</Link>
          </div>
        </section>

        <AllSections />
      </div>
    </>
  );
}
