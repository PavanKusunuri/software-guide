import { lazy, Suspense, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import Hero from './components/Hero.jsx';

/* Each section is its own file, loaded when it is opened */
const VIEWS = {
  playbook: lazy(() => import('./playbook/Playbook.jsx')),
  interview: lazy(() => import('./interview/Interview.jsx')),
  arch: lazy(() => import('./arch/Architectures.jsx')),
  aws: lazy(() => import('./aws/AwsGuide.jsx')),
  patterns: lazy(() => import('./patterns/DesignPatterns.jsx')),
  security: lazy(() => import('./security/Security.jsx')),
  library: lazy(() => import('./library/Library.jsx')),
  netflix: lazy(() => import('./NetflixLab.jsx')),
  whatsapp: lazy(() => import('./whatsapp/Lab.jsx')),
  phonepe: lazy(() => import('./phonepe/Lab.jsx')),
  booking: lazy(() => import('./booking/Lab.jsx')),
  uber: lazy(() => import('./uber/Lab.jsx')),
  youtube: lazy(() => import('./youtube/Lab.jsx')),
  instagram: lazy(() => import('./instagram/Lab.jsx')),
};

const MENU = [
  { id: 'playbook', icon: '📘', name: 'Scaling Playbook', tag: '85 lessons, each with a simulator' },
  { id: 'interview', icon: '🎯', name: 'Interview Prep', tag: '43 design questions · method · flashcards' },
  { id: 'arch', icon: '🏗️', name: 'Architectures', tag: '10 styles, animated · with real examples' },
  { id: 'aws', icon: '☁️', name: 'AWS Visual Guide', tag: '30 services · animated “why do we need it?”' },
  { id: 'patterns', icon: '🧩', name: 'Design Patterns', tag: '32 patterns · classic GoF + modern, with code' },
  { id: 'security', icon: '🔐', name: 'Cyber Security', tag: '20 lessons · attacks, crypto, identity, defence' },
  { id: 'library', icon: '📚', name: 'Library', tag: '19 landmark systems · articles · books' },
  { id: 'cases', icon: '🏛️', name: 'Case Studies', tag: 'Netflix, WhatsApp, PhonePe, Uber, YouTube & more' },
];
const CASES = [
  { id: 'netflix', icon: '🎬', name: 'Netflix', tag: 'Streaming at scale' },
  { id: 'whatsapp', icon: '💬', name: 'WhatsApp', tag: 'Messaging at scale' },
  { id: 'phonepe', icon: '💸', name: 'PhonePe', tag: 'UPI payments at scale' },
  { id: 'booking', icon: '🎟️', name: 'Ticket Booking', tag: 'BookMyShow / redBus style' },
  { id: 'uber', icon: '🚕', name: 'Uber', tag: 'Ride hailing, break it yourself' },
  { id: 'youtube', icon: '▶️', name: 'YouTube', tag: 'Video platform, break it yourself' },
  { id: 'instagram', icon: '📸', name: 'Instagram', tag: 'Photo feeds, break it yourself' },
];
const ALL = Object.keys(VIEWS);
const readEp = () => { try { const p = new URLSearchParams(location.search).get('ep'); return ALL.includes(p) ? p : 'playbook'; } catch { return 'playbook'; } };

export default function App() {
  /* visit changes when a link leads to another place, so that the section reads the address again */
  const [{ ep, visit }, setPlace] = useState(() => ({ ep: readEp(), visit: 0 }));
  useEffect(() => {
    const read = () => setPlace((p) => ({ ep: readEp(), visit: p.visit + 1 }));
    let timer;
    /* The browser tries to keep the visible text in place while a page changes. During a jump that would drag us away from the target. */
    const hold = () => { const s = document.documentElement.style; s.overflowAnchor = 'none'; clearTimeout(timer); timer = setTimeout(() => { s.overflowAnchor = ''; }, 1500); };
    const go = () => { hold(); document.getElementById('episodes')?.scrollIntoView({ behavior: 'instant' }); read(); };
    window.addEventListener('scalelab:go', go); window.addEventListener('popstate', read);
    return () => { clearTimeout(timer); window.removeEventListener('scalelab:go', go); window.removeEventListener('popstate', read); };
  }, []);
  const pick = (id) => {
    try { history.replaceState(null, '', `?ep=${id}`); } catch { /* ignore */ }
    setPlace((p) => ({ ep: id, visit: p.visit + 1 }));
  };

  const View = VIEWS[ep];
  const isCase = CASES.some((c) => c.id === ep);
  const group = isCase ? 'cases' : ep;
  const pickGroup = (g) => pick(g === 'cases' ? (isCase ? ep : 'netflix') : g);

  return (
    <div className="app">
      <Hero onStart={() => document.getElementById('episodes')?.scrollIntoView({ behavior: 'smooth' })} />

      <div id="episodes" className="menu">
        <nav className="episodes" aria-label="Sections">
          {MENU.map((e) => (
            <button key={e.id} className={`episode ${group === e.id ? 'on' : ''}`} onClick={() => pickGroup(e.id)} title={e.tag} aria-current={group === e.id}>
              {group === e.id && <motion.span layoutId="ep-pill" className="ep-pill" transition={{ type: 'spring', stiffness: 400, damping: 32 }} />}
              <span className="ep-icon">{e.icon}</span>
              <span className="ep-text"><b>{e.name}</b></span>
            </button>
          ))}
        </nav>
        {group === 'cases' && (
          <nav className="subnav" aria-label="Case studies">
            {CASES.map((c) => (
              <button key={c.id} className={ep === c.id ? 'on' : ''} onClick={() => pick(c.id)}>{c.icon} {c.name}<small>{c.tag}</small></button>
            ))}
          </nav>
        )}
      </div>

      <Suspense fallback={<div className="loading" role="status">Loading…</div>}><View key={`${ep}-${visit}`} /></Suspense>

      <footer className="footer">
        ScaleLab · An independent educational project, not affiliated with Amazon Web Services, Netflix, WhatsApp, Instagram, Meta, PhonePe, NPCI, BookMyShow, redBus, Uber, YouTube, Google or any other company named here. Capacity numbers and simulations are simplified for teaching; check the official documentation for current limits and pricing.
      </footer>
    </div>
  );
}
