import { lazy, Suspense, useState } from 'react';
import { motion } from 'framer-motion';
import Hero from './components/Hero.jsx';
import PageLoader, { LoadBoundary } from './components/PageLoader.jsx';

// Each page is downloaded on first visit. The short minimum keeps the loader
// from flashing on fast connections; revisits are instant.
const page = (load) => lazy(() => Promise.all([load(), new Promise((r) => setTimeout(r, 500))]).then(([m]) => m));
const PAGES = {
  playbook: page(() => import('./playbook/Playbook.jsx')),
  arch: page(() => import('./arch/Architectures.jsx')),
  aws: page(() => import('./aws/AwsGuide.jsx')),
  patterns: page(() => import('./patterns/DesignPatterns.jsx')),
  security: page(() => import('./security/Security.jsx')),
  netflix: page(() => import('./NetflixLab.jsx')),
  whatsapp: page(() => import('./whatsapp/Lab.jsx')),
  phonepe: page(() => import('./phonepe/Lab.jsx')),
  booking: page(() => import('./booking/Lab.jsx')),
  uber: page(() => import('./uber/Lab.jsx')),
  youtube: page(() => import('./youtube/Lab.jsx')),
  instagram: page(() => import('./instagram/Lab.jsx')),
};

const MENU = [
  { id: 'playbook', icon: '📘', name: 'Scaling Playbook', tag: '40 lessons · scale, data, reliability, architecture' },
  { id: 'arch', icon: '🏗️', name: 'Architectures', tag: '10 styles, animated · with real examples' },
  { id: 'aws', icon: '☁️', name: 'AWS Visual Guide', tag: '30 services · animated “why do we need it?”' },
  { id: 'patterns', icon: '🧩', name: 'Design Patterns', tag: '32 patterns · classic GoF + modern, with code' },
  { id: 'security', icon: '🔐', name: 'Cyber Security', tag: '20 lessons · attacks, crypto, identity, defence' },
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
const ALL = ['playbook', 'arch', 'aws', 'patterns', 'security', ...CASES.map((c) => c.id)];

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

  const Page = PAGES[ep];
  const current = [...MENU, ...CASES].find((m) => m.id === ep);

  const isCase = CASES.some((c) => c.id === ep);
  const group = isCase ? 'cases' : ep;
  const pickGroup = (g) => pick(g === 'cases' ? (isCase ? ep : 'netflix') : g);

  return (
    <div className="app">
      <Hero onStart={() => document.getElementById('episodes')?.scrollIntoView({ behavior: 'smooth' })} />

      <div id="episodes" className="menu">
        <nav className="episodes" aria-label="Sections">
          {MENU.map((e) => (
            <button key={e.id} className={`episode ${group === e.id ? 'on' : ''}`} onClick={() => pickGroup(e.id)} aria-current={group === e.id}>
              {group === e.id && <motion.span layoutId="ep-pill" className="ep-pill" transition={{ type: 'spring', stiffness: 400, damping: 32 }} />}
              <span className="ep-icon">{e.icon}</span>
              <span className="ep-text"><b>{e.name}</b><small>{e.tag}</small></span>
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

      <LoadBoundary key={ep}>
        <Suspense fallback={<PageLoader icon={current.icon} name={current.name} />}>
          <Page />
        </Suspense>
      </LoadBoundary>

      <footer className="footer">
        ScaleLab · An independent educational project, not affiliated with Amazon Web Services, Netflix, WhatsApp, Instagram, Meta, PhonePe, NPCI, BookMyShow, redBus, Uber, YouTube, Google or any other company named here. Capacity numbers and simulations are simplified for teaching; check the official documentation for current limits and pricing.
      </footer>
    </div>
  );
}
