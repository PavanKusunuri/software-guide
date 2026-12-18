import { useState } from 'react';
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
import Learn from './learn/Learn.jsx';
import { TRACKS, TRACK_BY_ID, TOTAL_LESSONS, TOTAL_CONCEPTS } from './learn/tracks.js';

const MENU = [
  { id: 'playbook', icon: '📘', name: 'Scaling Playbook', tag: '40 lessons · scale, data, reliability, architecture' },
  { id: 'arch', icon: '🏗️', name: 'Architectures', tag: '10 styles, animated · with real examples' },
  { id: 'aws', icon: '☁️', name: 'AWS Visual Guide', tag: '30 services · animated “why do we need it?”' },
  { id: 'patterns', icon: '🧩', name: 'Design Patterns', tag: '32 patterns · classic GoF + modern, with code' },
  { id: 'security', icon: '🔐', name: 'Cyber Security', tag: '20 lessons · attacks, crypto, identity, defence' },
  { id: 'learn', icon: '🧑‍💻', name: 'Dev Fundamentals', tag: `JS, TypeScript, React, Next.js, Node, NestJS, SQL, MongoDB · ${TOTAL_LESSONS} lessons` },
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
const ALL = ['playbook', 'arch', 'aws', 'patterns', 'security', ...TRACKS.map((t) => t.id), ...CASES.map((c) => c.id)];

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

  const isCase = CASES.some((c) => c.id === ep);
  const isLearn = !!TRACK_BY_ID[ep];
  const group = isCase ? 'cases' : isLearn ? 'learn' : ep;
  const pickGroup = (g) => pick(g === 'cases' ? (isCase ? ep : 'netflix') : g === 'learn' ? (isLearn ? ep : 'js') : g);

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
        {group === 'learn' && (
          <nav className="subnav" aria-label="Dev fundamentals">
            {TRACKS.map((t) => (
              <button key={t.id} className={ep === t.id ? 'on' : ''} onClick={() => pick(t.id)}>{t.icon} {t.name}<small>{t.lessons.length} lessons</small></button>
            ))}
          </nav>
        )}
        {group === 'cases' && (
          <nav className="subnav" aria-label="Case studies">
            {CASES.map((c) => (
              <button key={c.id} className={ep === c.id ? 'on' : ''} onClick={() => pick(c.id)}>{c.icon} {c.name}<small>{c.tag}</small></button>
            ))}
          </nav>
        )}
      </div>

      {ep === 'playbook' ? <Playbook key="pb" /> : ep === 'arch' ? <Architectures key="ax" /> : ep === 'aws' ? <AwsGuide key="aws" /> : ep === 'patterns' ? <DesignPatterns key="dp" /> : ep === 'security' ? <Security key="sec" /> : isLearn ? <Learn key={ep} track={TRACK_BY_ID[ep]} /> : ep === 'whatsapp' ? <WhatsAppLab key="wa" /> : ep === 'phonepe' ? <PhonePeLab key="pp" /> : ep === 'booking' ? <BookingLab key="bk" /> : ep === 'uber' ? <UberLab key="ub" /> : ep === 'youtube' ? <YouTubeLab key="yt" /> : ep === 'instagram' ? <InstagramLab key="ig" /> :<NetflixLab key="nf" />}

      <footer className="footer">
        ScaleLab · An independent educational project, not affiliated with Amazon Web Services, Netflix, WhatsApp, Instagram, Meta, PhonePe, NPCI, BookMyShow, redBus, Uber, YouTube, Google or any other company named here. Capacity numbers and simulations are simplified for teaching; check the official documentation for current limits and pricing.
      </footer>
    </div>
  );
}
