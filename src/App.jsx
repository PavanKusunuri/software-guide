import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import Hero from './components/Hero.jsx';

/* Each section is its own chunk, so a visitor only downloads what they open. */
const PAGES = {
  playbook: lazy(() => import('./playbook/Playbook.jsx')),
  arch: lazy(() => import('./arch/Architectures.jsx')),
  aws: lazy(() => import('./aws/AwsGuide.jsx')),
  patterns: lazy(() => import('./patterns/DesignPatterns.jsx')),
  security: lazy(() => import('./security/Security.jsx')),
  method: lazy(() => import('./method/Method.jsx')),
  cs: lazy(() => import('./cs/CsFundamentals.jsx')),
  lld: lazy(() => import('./lld/Lld.jsx')),
  behavioral: lazy(() => import('./behavioral/Behavioral.jsx')),
  netflix: lazy(() => import('./NetflixLab.jsx')),
  whatsapp: lazy(() => import('./whatsapp/Lab.jsx')),
  phonepe: lazy(() => import('./phonepe/Lab.jsx')),
  booking: lazy(() => import('./booking/Lab.jsx')),
  uber: lazy(() => import('./uber/Lab.jsx')),
  youtube: lazy(() => import('./youtube/Lab.jsx')),
  instagram: lazy(() => import('./instagram/Lab.jsx')),
};
const CaseStudy = lazy(() => import('./cases/CaseStudy.jsx'));

const MENU = [
  { id: 'playbook', icon: '📘', name: 'Scaling Playbook', tag: '50 lessons · scale, data, reliability, architecture' },
  { id: 'prep', icon: '🎯', name: 'Interview Prep', tag: 'Design method, CS fundamentals, low-level design, behavioral' },
  { id: 'arch', icon: '🏗️', name: 'Architectures', tag: '10 styles, animated · with real examples' },
  { id: 'aws', icon: '☁️', name: 'AWS Visual Guide', tag: '30 services · animated “why do we need it?”' },
  { id: 'patterns', icon: '🧩', name: 'Design Patterns', tag: '32 patterns · classic GoF + modern, with code' },
  { id: 'security', icon: '🔐', name: 'Cyber Security', tag: '20 lessons · attacks, crypto, identity, defence' },
  { id: 'cases', icon: '🏛️', name: 'Case Studies', tag: 'Netflix, WhatsApp, PhonePe, Uber, YouTube & more' },
];
const PREP = [
  { id: 'method', icon: '🧭', name: 'Design Method', tag: 'Run the 45 minutes' },
  { id: 'cs', icon: '⚙️', name: 'CS Fundamentals', tag: 'OS, network, DB internals' },
  { id: 'lld', icon: '🧱', name: 'Low-Level Design', tag: 'SOLID + 7 classic problems' },
  { id: 'behavioral', icon: '🗣️', name: 'Behavioral', tag: 'Stories that get you hired' },
];
const CASES = [
  { id: 'netflix', icon: '🎬', name: 'Netflix', tag: 'Streaming at scale' },
  { id: 'whatsapp', icon: '💬', name: 'WhatsApp', tag: 'Messaging at scale' },
  { id: 'phonepe', icon: '💸', name: 'PhonePe', tag: 'UPI payments at scale' },
  { id: 'booking', icon: '🎟️', name: 'Ticket Booking', tag: 'BookMyShow / redBus style' },
  { id: 'uber', icon: '🚕', name: 'Uber', tag: 'Ride hailing, break it yourself' },
  { id: 'youtube', icon: '▶️', name: 'YouTube', tag: 'Video platform, break it yourself' },
  { id: 'instagram', icon: '📸', name: 'Instagram', tag: 'Photo feeds, break it yourself' },
  { id: 'urlshort', icon: '🔗', name: 'URL Shortener', tag: 'Interview walkthrough' },
  { id: 'gdocs', icon: '📝', name: 'Google Docs', tag: 'Interview walkthrough' },
  { id: 'crawler', icon: '🕷️', name: 'Web Crawler', tag: 'Interview walkthrough' },
  { id: 'typeahead', icon: '⌨️', name: 'Typeahead', tag: 'Interview walkthrough' },
  { id: 'notify', icon: '🔔', name: 'Notifications', tag: 'Interview walkthrough' },
  { id: 'dropbox', icon: '📦', name: 'Dropbox', tag: 'Interview walkthrough' },
];
/* menu entries that open a second row of choices */
const GROUPS = { prep: PREP, cases: CASES };
const groupOf = (ep) => Object.keys(GROUPS).find((g) => GROUPS[g].some((c) => c.id === ep)) || ep;
const ALL = [...MENU.filter((m) => !GROUPS[m.id]), ...PREP, ...CASES].map((x) => x.id);

/* On narrow screens the rows scroll sideways: keep the open entry in view. */
function useOpenEntryInView(open) {
  const row = useRef(null);
  useEffect(() => {
    const el = row.current; const on = el?.querySelector('.on');
    if (on) el.scrollTo({ left: on.offsetLeft - (el.clientWidth - on.offsetWidth) / 2, behavior: 'smooth' });
  }, [open]);
  return row;
}

function SubNav({ label, items, ep, pick }) {
  const row = useOpenEntryInView(ep);
  return (
    <nav ref={row} className="subnav" aria-label={label}>
      {items.map((c) => (
        <button key={c.id} className={ep === c.id ? 'on' : ''} onClick={() => pick(c.id)} title={c.tag} aria-current={ep === c.id}>{c.icon} {c.name}<small>{c.tag}</small></button>
      ))}
    </nav>
  );
}

export default function App() {
  const [ep, setEp] = useState(() => {
    try {
      const p = new URLSearchParams(location.search).get('ep');
      return ALL.includes(p) ? p : 'playbook';
    } catch { return 'playbook'; }
  });
  const pick = (id) => {
    setEp(id);
    try { history.replaceState(null, '', `?ep=${id}`); } catch { /* ignore */ }
  };

  const group = groupOf(ep);
  const menuRow = useOpenEntryInView(group);
  const pickGroup = (g) => pick(GROUPS[g] ? (group === g ? ep : GROUPS[g][0].id) : g);
  const Page = PAGES[ep];

  return (
    <div className="app">
      <Hero onStart={() => document.getElementById('episodes')?.scrollIntoView({ behavior: 'smooth' })} />

      <div id="episodes" className="menu">
        <nav ref={menuRow} className="episodes" aria-label="Sections">
          {MENU.map((e) => (
            <button key={e.id} className={`episode ${group === e.id ? 'on' : ''}`} onClick={() => pickGroup(e.id)} title={e.tag} aria-current={group === e.id}>
              {group === e.id && <motion.span layoutId="ep-pill" className="ep-pill" transition={{ type: 'spring', stiffness: 400, damping: 32 }} />}
              <span className="ep-icon">{e.icon}</span>
              <span className="ep-text"><b>{e.name}</b></span>
            </button>
          ))}
        </nav>
        {GROUPS[group] && <SubNav label={MENU.find((m) => m.id === group).name} items={GROUPS[group]} ep={ep} pick={pick} />}
      </div>

      <Suspense fallback={<p className="page-loading" role="status">Loading…</p>}>
        {Page ? <Page key={ep} /> : <CaseStudy key={ep} id={ep} />}
      </Suspense>

      <footer className="footer">
        ScaleLab · An independent educational project, not affiliated with Amazon Web Services, Netflix, WhatsApp, Instagram, Meta, PhonePe, NPCI, BookMyShow, redBus, Uber, YouTube, Google, Dropbox, Apple or any other company named here. Capacity numbers and simulations are simplified for teaching; check the official documentation for current limits and pricing.
      </footer>
    </div>
  );
}
