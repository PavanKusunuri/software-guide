import { lazy, Suspense, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { open } from './nav.js';

// Each section loads when it is opened, so the first page stays small.
const SECTIONS = {
  plan: lazy(() => import('./plan/Plan.jsx')),
  frontend: lazy(() => import('./frontend/Frontend.jsx')),
  playbook: lazy(() => import('./playbook/Playbook.jsx')),
  arch: lazy(() => import('./arch/Architectures.jsx')),
  aws: lazy(() => import('./aws/AwsGuide.jsx')),
  patterns: lazy(() => import('./patterns/DesignPatterns.jsx')),
  security: lazy(() => import('./security/Security.jsx')),
  netflix: lazy(() => import('./NetflixLab.jsx')),
  whatsapp: lazy(() => import('./whatsapp/Lab.jsx')),
  phonepe: lazy(() => import('./phonepe/Lab.jsx')),
  booking: lazy(() => import('./booking/Lab.jsx')),
  uber: lazy(() => import('./uber/Lab.jsx')),
  youtube: lazy(() => import('./youtube/Lab.jsx')),
  instagram: lazy(() => import('./instagram/Lab.jsx')),
};

const MENU = [
  { id: 'plan', icon: '🗺️', name: 'My Plan', tag: 'A day-by-day plan for your interview date' },
  { id: 'playbook', icon: '📘', name: 'Scaling Playbook', tag: '40 lessons · scale, data, reliability, architecture' },
  { id: 'frontend', icon: '⚛️', name: 'JavaScript & React', tag: '16 interview topics · demos, spoken answers, mock round' },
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
const read = () => {
  const p = new URLSearchParams(location.search).get('ep');
  return Object.hasOwn(SECTIONS, p) ? p : 'plan';
};

export default function App() {
  // `visit` changes on Back/Forward and links between sections, so the section re-reads the address.
  const [{ ep, visit }, setPage] = useState(() => ({ ep: read(), visit: 0 }));
  useEffect(() => {
    const sync = () => setPage((p) => ({ ep: read(), visit: p.visit + 1 }));
    window.addEventListener('popstate', sync);
    return () => window.removeEventListener('popstate', sync);
  }, []);
  const pick = (id) => { open({ ep: id }); window.scrollTo({ top: 0, behavior: 'instant' }); };
  const Section = SECTIONS[ep];

  const isCase = CASES.some((c) => c.id === ep);
  const group = isCase ? 'cases' : ep;
  const pickGroup = (g) => pick(g === 'cases' ? (isCase ? ep : 'netflix') : g);

  return (
    <div className="app">
      <div id="episodes" className="menu">
        <nav className="episodes" aria-label="Sections">
          {MENU.map((e) => (
            <button key={e.id} className={`episode ${group === e.id ? 'on' : ''}`} onClick={() => pickGroup(e.id)} title={e.tag} aria-current={group === e.id}>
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

      <Suspense fallback={<p className="section" style={{ minHeight: '100vh', textAlign: 'center' }}>Loading…</p>}>
        <Section key={`${ep}${visit}`} />
      </Suspense>

      <footer className="footer">
        ScaleLab · An independent educational project, not affiliated with Amazon Web Services, Netflix, WhatsApp, Instagram, Meta, PhonePe, NPCI, BookMyShow, redBus, Uber, YouTube, Google or any other company named here. Capacity numbers and simulations are simplified for teaching; check the official documentation for current limits and pricing.
      </footer>
    </div>
  );
}
