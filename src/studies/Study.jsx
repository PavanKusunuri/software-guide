import { motion } from 'framer-motion';
import Grow from './Grow.jsx';
import Once from './Once.jsx';
import Surge from './Surge.jsx';
import Decide from './Decide.jsx';
import './studies.css';

const JUMPS = [['cs-grow', '🌱 Grow it'], ['cs-once', '🧨 Exactly once'], ['cs-surge', '🌊 Surge'], ['cs-decide', '🧭 Decide']];

export default function Study({ study }) {
  return (
    <div className="cs" style={{ '--accent': study.accent }}>
      <header className="cs-hero">
        <motion.span className="cs-icon" initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring' }}>{study.icon}</motion.span>
        <motion.h2 initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }}>{study.headline}</motion.h2>
        <p>{study.story}</p>
        <dl>
          {study.facts.map(([k, v], i) => (
            <motion.div key={k} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 + i * 0.12 }}>
              <dt>{k}</dt><dd>{v}</dd>
            </motion.div>
          ))}
        </dl>
        <nav aria-label="In this case study">
          {JUMPS.map(([id, label]) => (
            <button key={id} onClick={() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })}>{label}</button>
          ))}
        </nav>
      </header>
      <Grow study={study} />
      <Once study={study} />
      <Surge study={study} />
      <Decide study={study} />
    </div>
  );
}
