import { useState } from 'react';
import { motion } from 'framer-motion';
import Hero from './components/Hero.jsx';
import NetflixLab from './NetflixLab.jsx';
import WhatsAppLab from './whatsapp/Lab.jsx';
import Playbook from './playbook/Playbook.jsx';

const EPISODES = [
  { id: 'playbook', icon: '📘', name: 'Scaling Playbook', tag: '20 lessons · scale, database, reliability' },
  { id: 'whatsapp', icon: '💬', name: 'WhatsApp', tag: 'Episode 2 · messaging' },
  { id: 'netflix', icon: '🎬', name: 'Netflix', tag: 'Episode 1 · streaming' },
];

export default function App() {
  const [ep, setEp] = useState(() => {
    try {
      const p = new URLSearchParams(location.search).get('ep');
      return EPISODES.some((e) => e.id === p) ? p : 'playbook';
    } catch { return 'playbook'; }
  });
  const pick = (id) => {
    setEp(id);
    try { history.replaceState(null, '', `?ep=${id}`); } catch { /* ignore */ }
  };

  return (
    <div className="app">
      <Hero onStart={() => document.getElementById('episodes')?.scrollIntoView({ behavior: 'smooth' })} />

      <nav id="episodes" className="episodes" aria-label="Choose an architecture">
        {EPISODES.map((e) => (
          <button key={e.id} className={`episode ${ep === e.id ? 'on' : ''}`} onClick={() => pick(e.id)}>
            {ep === e.id && <motion.span layoutId="ep-pill" className="ep-pill" transition={{ type: 'spring', stiffness: 400, damping: 32 }} />}
            <span className="ep-icon">{e.icon}</span>
            <span className="ep-text"><b>{e.name}</b><small>{e.tag}</small></span>
          </button>
        ))}
      </nav>

      {ep === 'playbook' ? <Playbook key="pb" /> : ep === 'whatsapp' ? <WhatsAppLab key="wa" /> : <NetflixLab key="nf" />}

      <footer className="footer">
        ScaleLab · An independent educational project, not affiliated with Netflix, WhatsApp or Meta. Capacity numbers and simulations are simplified for teaching.
      </footer>
    </div>
  );
}
