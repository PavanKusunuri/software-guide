import { lazy, Suspense, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import Hero from './components/Hero.jsx';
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
import { CASES } from './cases/list.js';

// Loaded only when opened, so the first visit stays small.
const LAZY = {
  cases: lazy(() => import('./cases/Overview.jsx')),
  netflix: lazy(() => import('./NetflixLab.jsx')),
  hotstar: lazy(() => import('./cases/hotstar/index.jsx')),
  amazon: lazy(() => import('./cases/amazon/index.jsx')),
  spotify: lazy(() => import('./cases/spotify/index.jsx')),
  discord: lazy(() => import('./cases/discord/index.jsx')),
  dropbox: lazy(() => import('./cases/dropbox/index.jsx')),
  chatgpt: lazy(() => import('./cases/chatgpt/index.jsx')),
};

const MENU = [
  { id: 'playbook', icon: '📘', name: 'Scaling Playbook', tag: '40 lessons · scale, data, reliability, architecture' },
  { id: 'arch', icon: '🏗️', name: 'Architectures', tag: '10 styles, animated · with real examples' },
  { id: 'aws', icon: '☁️', name: 'AWS Visual Guide', tag: '30 services · animated “why do we need it?”' },
  { id: 'patterns', icon: '🧩', name: 'Design Patterns', tag: '32 patterns · classic GoF + modern, with code' },
  { id: 'security', icon: '🔐', name: 'Cyber Security', tag: '20 lessons · attacks, crypto, identity, defence' },
  { id: 'cases', icon: '🏛️', name: 'Case Studies', tag: '13 real systems · Netflix, ChatGPT, Discord & more' },
];
const ALL = ['playbook', 'arch', 'aws', 'patterns', 'security', 'cases', ...CASES.map((c) => c.id)];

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

  // Keep the open case study visible in the scrolling row of pills.
  useEffect(() => {
    const on = document.querySelector('.subnav .on');
    if (on) on.parentElement.scrollLeft = on.offsetLeft - (on.parentElement.clientWidth - on.offsetWidth) / 2;
  }, [ep]);

  const isCase = CASES.some((c) => c.id === ep);
  const group = isCase ? 'cases' : ep;
  const Lazy = LAZY[ep];
  // Start a case study at its top, even when the previous page was scrolled a long way down.
  const openCase = (id) => {
    pick(id);
    window.scrollTo(0, Math.min(window.scrollY, document.querySelector('.hero').offsetHeight));
  };

  return (
    <div className="app">
      <Hero onStart={() => document.getElementById('episodes')?.scrollIntoView({ behavior: 'smooth' })} />

      <div id="episodes" className="menu">
        <nav className="episodes" aria-label="Sections">
          {MENU.map((e) => (
            <button key={e.id} className={`episode ${group === e.id ? 'on' : ''}`} onClick={() => pick(e.id)} aria-current={group === e.id}>
              {group === e.id && <motion.span layoutId="ep-pill" className="ep-pill" transition={{ type: 'spring', stiffness: 400, damping: 32 }} />}
              <span className="ep-icon">{e.icon}</span>
              <span className="ep-text"><b>{e.name}</b><small>{e.tag}</small></span>
            </button>
          ))}
        </nav>
        {group === 'cases' && (
          <nav className="subnav" aria-label="Case studies">
            <button className={ep === 'cases' ? 'on' : ''} aria-current={ep === 'cases'} onClick={() => openCase('cases')}>🗺️ Overview</button>
            {CASES.map((c) => (
              <button key={c.id} className={ep === c.id ? 'on' : ''} aria-current={ep === c.id} title={c.tag} onClick={() => openCase(c.id)}>{c.icon} {c.name}</button>
            ))}
          </nav>
        )}
      </div>

      {Lazy ? <Suspense fallback={<div className="section" style={{ minHeight: '100vh', textAlign: 'center' }} role="status">Loading…</div>}><Lazy key={ep} onPick={openCase} /></Suspense> : ep === 'playbook' ? <Playbook key="pb" /> : ep === 'arch' ? <Architectures key="ax" /> : ep === 'aws' ? <AwsGuide key="aws" /> : ep === 'patterns' ? <DesignPatterns key="dp" /> : ep === 'security' ? <Security key="sec" /> : ep === 'whatsapp' ? <WhatsAppLab key="wa" /> : ep === 'phonepe' ? <PhonePeLab key="pp" /> : ep === 'booking' ? <BookingLab key="bk" /> : ep === 'uber' ? <UberLab key="ub" /> : ep === 'youtube' ? <YouTubeLab key="yt" /> : <InstagramLab key="ig" />}

      <footer className="footer">
        ScaleLab · An independent educational project, not affiliated with Amazon, Amazon Web Services, Netflix, JioHotstar, Spotify, Discord, Dropbox, OpenAI, WhatsApp, Instagram, Meta, PhonePe, NPCI, BookMyShow, redBus, Uber, YouTube, Google or any other company named here. Capacity numbers and simulations are simplified for teaching; check the official documentation for current limits and pricing.
      </footer>
    </div>
  );
}
