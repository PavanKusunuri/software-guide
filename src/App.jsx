import { useState } from 'react';
import { motion } from 'framer-motion';
import Hero from './components/Hero.jsx';
import NetflixLab from './NetflixLab.jsx';
import WhatsAppLab from './whatsapp/Lab.jsx';

const EPISODES = [
  { id: 'whatsapp', icon: '💬', name: 'WhatsApp', tag: 'Episode 2 · messaging' },
  { id: 'netflix', icon: '🎬', name: 'Netflix', tag: 'Episode 1 · streaming' },
];

export default function App() {
  const [ep, setEp] = useState(() => {
    try { return new URLSearchParams(location.search).get('ep') === 'netflix' ? 'netflix' : 'whatsapp'; } catch { return 'whatsapp'; }
  });
  const pick = (id) => {
    setEp(id);
    try { history.replaceState(null, '', id === 'netflix' ? '?ep=netflix' : location.pathname); } catch { /* ignore */ }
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

      {ep === 'whatsapp' ? <WhatsAppLab key="wa" /> : <NetflixLab key="nf" />}

      <footer className="footer">
        ScaleLab · An independent educational project, not affiliated with Netflix, WhatsApp or Meta. Capacity numbers are simplified for teaching.
      </footer>
    </div>
  );
}
