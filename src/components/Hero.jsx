import { motion } from 'framer-motion';
import { COUNTS } from 'virtual:site-summary';
import { useNav } from '../nav/NavContext.jsx';

const words = ['Learn', 'software', 'engineering', 'by', 'playing.'];
const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || '');

export default function Hero() {
  const { go, openSearch } = useNav();
  return (
    <header className="hero">
      <div className="aurora" aria-hidden="true"><i /><i /><i /></div>
      <div className="hero-packets" aria-hidden="true">
        {Array.from({ length: 14 }, (_, i) => <span key={i} style={{ '--i': i, '--y': `${(i * 37) % 100}%` }} />)}
      </div>
      <motion.span className="eyebrow" initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>⚡ ScaleLab · {COUNTS.total}+ interactive topics</motion.span>
      <h1 aria-label={words.join(' ')}>
        {words.map((w, i) => (
          <motion.span key={w} aria-hidden="true" className={i === 4 ? 'accent' : ''} initial={{ opacity: 0, y: 40, rotateX: -60 }} animate={{ opacity: 1, y: 0, rotateX: 0 }} transition={{ delay: 0.15 + i * 0.12, type: 'spring', stiffness: 120, damping: 14 }}>
            {w}
          </motion.span>
        ))}
      </h1>
      <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1 }}>
        System design, design patterns, Node.js, AWS and cyber security — every idea comes with a live simulator, plain-English explanation, real code and a quick quiz.
        Break things, watch the packets turn red, and fix them.
      </motion.p>
      <motion.div className="hero-cta" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.2 }}>
        <button className="btn primary" onClick={() => go('playbook', 'vertical-horizontal')}>▶ Start learning</button>
        <button className="btn" onClick={() => go('basics')}>🌱 No CS degree? Start here</button>
        <button className="btn" onClick={() => document.getElementById('explore')?.scrollIntoView({ behavior: 'smooth' })}>Browse all topics</button>
        <button className="btn ghost hero-search" onClick={openSearch}>🔎 Search <kbd>{isMac ? '⌘' : 'Ctrl'} K</kbd></button>
      </motion.div>
      <motion.ol className="steps" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.5 }}>
        <li><b>1</b> Play with a simulator</li>
        <li><b>2</b> Read the idea &amp; the code</li>
        <li><b>3</b> Prove it with a quick check</li>
      </motion.ol>
    </header>
  );
}
