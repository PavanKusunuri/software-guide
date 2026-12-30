import { SITE } from '../config.js';
import { Link } from '../nav/NavContext.jsx';
import './site.css';
import { PageTitle } from '../components/Heading.jsx';

export default function About() {
  const a = SITE.author;
  return (
    <div className="st">
      <PageTitle>ℹ️ About ScaleLab</PageTitle>
      <p>ScaleLab is an interview-preparation site for everything around the coding round: system design, low-level design and machine coding, core CS fundamentals, frontend, behavioural rounds, offers and negotiation. Lessons are interactive, so you try the idea (a load balancer, a cache, a rate limiter, a failing node) instead of only reading about it.</p>

      <div className="st-card">
        <h3 style={{ marginTop: 0 }}>How to use it</h3>
        <ol>
          <li>Start with the <Link ep="interview">study plan</Link> and pick your target role and time.</li>
          <li>Learn a topic, then lock it in with the <Link ep="practice">Practice Hub</Link>: drills, spaced-repetition flashcards, explain-it prompts and timed mocks.</li>
          <li>Print a <Link ep="cheatsheet">cheat sheet</Link> before the interview.</li>
          <li>Your <Link ep="progress">progress</Link> stays in your browser. Export a sync code to move it between devices.</li>
        </ol>
      </div>

      <h3>How accurate is it?</h3>
      <p>Every section is written to be correct at the level an interview needs, not to be a vendor manual. Three habits keep it honest:</p>
      <ul>
        <li><b>Real-company designs are labelled by evidence.</b> In the System Designs and case-study sections, each claim is marked as published by the company, widely reported, or an inference. Treat anything marked as an inference as a plausible design, not a fact about their internals.</li>
        <li><b>Numbers are for reasoning, not quoting.</b> Capacity, latency and pricing figures are simplified so you can practise estimation. Check official documentation before relying on a limit or price.</li>
        <li><b>Code is run, not just written.</b> The machine-coding solutions execute against their test suites in your browser before every release.</li>
      </ul>
      <p>Content was last reviewed in <b>{SITE.reviewed}</b>. Technology moves, so if something reads as out of date, please say so{SITE.repoUrl ? <> using the <a href={SITE.repoUrl} rel="noopener noreferrer" target="_blank">issue tracker</a></> : null}{SITE.contactEmail ? <> or email <a href={`mailto:${SITE.contactEmail}`}>{SITE.contactEmail}</a></> : null}.</p>

      <h3>Your data</h3>
      <p>There are no accounts and no tracking cookies. Progress lives in your browser's local storage. Page views are counted with a privacy-friendly analytics service that does not use cookies or follow you across sites. The site also sends that service a few product events: which call to action was used, that a lesson was opened or completed, that a simulator or search was used, that a page was saved and that you came back on a later day. Events carry at most a section or lesson name, never anything you typed. Nothing is sent if your browser asks not to be tracked (Do Not Track or Global Privacy Control).</p>

      {a.name && (
        <div className="st-card"><h3 style={{ marginTop: 0 }}>Who is behind this</h3><p><b>{a.name}</b>{a.role ? `, ${a.role}` : ''}</p>{a.bio && <p>{a.bio}</p>}</div>
      )}
      {SITE.dsaUrl && <p>Looking for data structures and algorithms practice? Head to the <a href={SITE.dsaUrl} rel="noopener noreferrer" target="_blank">companion DSA site</a>.</p>}
      <p className="st-note">ScaleLab is an independent educational project and is not affiliated with any company named in its lessons.</p>
    </div>
  );
}
