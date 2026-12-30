import { motion } from 'framer-motion';

const words = ['Learn', 'system', 'design', 'by', 'playing.'];

export default function Hero({ onStart, onBasics }) {
  return (
    <header className="hero">
      <div className="aurora" aria-hidden="true"><i /><i /><i /></div>
      <div className="hero-packets" aria-hidden="true">
        {Array.from({ length: 14 }, (_, i) => <span key={i} style={{ '--i': i, '--y': `${(i * 37) % 100}%` }} />)}
      </div>
      <motion.span className="eyebrow" initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>⚡ ScaleLab · interactive architecture lessons</motion.span>
      <h1>
        {words.map((w, i) => (
          <motion.span key={w} className={i === 4 ? 'accent' : ''} initial={{ opacity: 0, y: 40, rotateX: -60 }} animate={{ opacity: 1, y: 0, rotateX: 0 }} transition={{ delay: 0.15 + i * 0.12, type: 'spring', stiffness: 120, damping: 14 }}>
            {w}
          </motion.span>
        ))}
      </h1>
      <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1 }}>
        Crank up millions of users, then add servers, queues, caches and relays to keep Netflix streaming, WhatsApp messaging and PhonePe-style UPI payments flowing, sell every concert seat exactly once, or break Uber-, YouTube- and Instagram-style systems server by server —
        work through the 40-lesson Scaling Playbook, watch 10 architecture styles come alive, see why each AWS service exists, learn 32 design patterns, or tackle 20 Cyber Security essentials. Break things, watch the packets turn red, and fix them.
      </motion.p>
      <motion.div className="hero-cta" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.2 }}>
        <button className="btn primary" onClick={onStart}>▶ Start the simulation</button>
        <button className="btn" onClick={onBasics}>🌱 No CS degree? Start here</button>
      </motion.div>
      <motion.ol className="steps" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.5 }}>
        <li><b>1</b> Raise the load</li>
        <li><b>2</b> Spot the red bottleneck</li>
        <li><b>3</b> Scale that component</li>
      </motion.ol>
    </header>
  );
}
