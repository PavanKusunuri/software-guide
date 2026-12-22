import { lazy, Suspense, useState } from 'react';
import { motion } from 'framer-motion';
import Hero from './components/Hero.jsx';
import NetflixLab from './NetflixLab.jsx';
import WhatsAppLab from './whatsapp/Lab.jsx';
import PhonePeLab from './phonepe/Lab.jsx';
import BookingLab from './booking/Lab.jsx';
import UberLab from './uber/Lab.jsx';
import YouTubeLab from './youtube/Lab.jsx';
import InstagramLab from './instagram/Lab.jsx';
import Playbook from './playbook/Playbook.jsx';
import AwsGuide from './aws/AwsGuide.jsx';
import Architectures from './arch/Architectures.jsx';
import DesignPatterns from './patterns/DesignPatterns.jsx';
import Security from './security/Security.jsx';

/* Code Lab (JS/Python methods, Python types, OOP) is loaded on demand: it carries its own data and runtimes. */
const CodeLab = lazy(() => import('./codelab/CodeLab.jsx'));

const MENU = [
  { id: 'playbook', icon: '📘', name: 'Scaling Playbook', tag: '40 lessons · scale, data, reliability' },
  { id: 'arch', icon: '🏗️', name: 'Architectures', tag: '10 styles, animated' },
  { id: 'aws', icon: '☁️', name: 'AWS Visual Guide', tag: '30 services, animated' },
  { id: 'patterns', icon: '🧩', name: 'Design Patterns', tag: '32 patterns · GoF + modern' },
  { id: 'code', icon: '💻', name: 'Code Lab', tag: 'JS & Python methods, types, OOP' },
  { id: 'security', icon: '🔐', name: 'Cyber Security', tag: '20 lessons · attacks to defence' },
  { id: 'cases', icon: '🏛️', name: 'Case Studies', tag: 'Netflix, Uber, YouTube & more' },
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
const CODE = [
  { id: 'jsmethods', icon: '🟨', name: 'JS Methods', tag: 'Array, String, Object · animated' },
  { id: 'pymethods', icon: '🐍', name: 'Python Methods', tag: 'list, str, dict, tuple, set · animated' },
  { id: 'pytypes', icon: '🧬', name: 'Python Types', tag: 'every data type explained' },
  { id: 'oop', icon: '🏛️', name: 'OOP', tag: 'JavaScript + Python side by side' },
];
/* menu entries that open a second row of sub-pages */
const GROUPS = { cases: { label: 'Case studies', items: CASES, first: 'netflix' }, code: { label: 'Code Lab', items: CODE, first: 'jsmethods' } };
const groupOf = (ep) => Object.keys(GROUPS).find((g) => GROUPS[g].items.some((c) => c.id === ep)) || ep;
const ALL = ['playbook', 'arch', 'aws', 'patterns', 'security', ...CASES.map((c) => c.id), ...CODE.map((c) => c.id)];

function readEp() {
  try {
    const p = new URLSearchParams(location.search).get('ep');
    if (p === 'code') return 'jsmethods';
    if (ALL.includes(p)) return p;
    const seg = location.pathname.replace(/^\/+|\/+$/g, ''); /* direct links like /jsmethods */
    if (CODE.some((c) => c.id === seg)) return seg;
  } catch { /* ignore */ }
  return 'playbook';
}

export default function App() {
  const [ep, setEp] = useState(readEp);
  const pick = (id) => {
    setEp(id);
    try { history.replaceState(null, '', `/?ep=${id}`); } catch { /* ignore */ }
  };

  const group = groupOf(ep);
  const pickGroup = (g) => pick(GROUPS[g] ? (group === g ? ep : GROUPS[g].first) : g);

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
        {GROUPS[group] && (
          <nav className="subnav" aria-label={GROUPS[group].label}>
            {GROUPS[group].items.map((c) => (
              <button key={c.id} className={ep === c.id ? 'on' : ''} onClick={() => pick(c.id)}>{c.icon} {c.name}<small>{c.tag}</small></button>
            ))}
          </nav>
        )}
      </div>

      {group === 'code' ? <Suspense fallback={<div className="section" style={{ textAlign: 'center', color: 'var(--muted)', minHeight: 320 }}>Loading Code Lab…</div>}><CodeLab ep={ep} /></Suspense> : ep === 'playbook' ? <Playbook key="pb" /> : ep === 'arch' ? <Architectures key="ax" /> : ep === 'aws' ? <AwsGuide key="aws" /> : ep === 'patterns' ? <DesignPatterns key="dp" /> : ep === 'security' ? <Security key="sec" /> : ep === 'whatsapp' ? <WhatsAppLab key="wa" /> : ep === 'phonepe' ? <PhonePeLab key="pp" /> : ep === 'booking' ? <BookingLab key="bk" /> : ep === 'uber' ? <UberLab key="ub" /> : ep === 'youtube' ? <YouTubeLab key="yt" /> : ep === 'instagram' ? <InstagramLab key="ig" /> :<NetflixLab key="nf" />}

      <footer className="footer">
        ScaleLab · An independent educational project, not affiliated with Amazon Web Services, Netflix, WhatsApp, Instagram, Meta, PhonePe, NPCI, BookMyShow, redBus, Uber, YouTube, Google or any other company named here. Capacity numbers and simulations are simplified for teaching; check the official documentation for current limits and pricing.
      </footer>
    </div>
  );
}
