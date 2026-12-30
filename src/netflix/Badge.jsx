import { motion } from 'framer-motion';
import { EVIDENCE, SRC } from './data.js';

export function Badge({ level }) {
  const e = EVIDENCE[level];
  return <span className={`badge ${level}`} title={e.hint}>{e.icon} {e.label}</span>;
}

export const Sources = ({ keys }) => (
  <div className="srcs">
    {keys.map((k) => <a key={k} href={SRC[k].url} target="_blank" rel="noreferrer noopener">↗ {SRC[k].label}</a>)}
  </div>
);

export const Head = ({ eyebrow, title, children, spaced }) => (
  <motion.div className={`section-head ${spaced ? 'nf-spaced' : ''}`} initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
    <span className="eyebrow">{eyebrow}</span>
    <h2>{title}</h2>
    {children}
  </motion.div>
);
