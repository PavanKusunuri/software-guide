import { motion } from 'framer-motion';
import { EVIDENCE, SRC } from './data.js';

export function Badge({ level }) {
  const e = EVIDENCE[level];
  return <span className={`badge ${level}`} title={e.hint}>{e.icon} {e.label}</span>;
}

export function Sources({ keys }) {
  if (!keys?.length) return null;
  return (
    <div className="srcs">
      {keys.map((k) => <a key={k} href={SRC[k].url} target="_blank" rel="noreferrer noopener">↗ {SRC[k].label}</a>)}
    </div>
  );
}

export function ChapterHead({ n, title, children }) {
  return (
    <motion.div className="section-head" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
      <span className="eyebrow">Chapter {n}</span>
      <h2>{title}</h2>
      <p>{children}</p>
    </motion.div>
  );
}

export const TryIt = ({ run, id, children = 'Try it in the simulator' }) => (
  <button className="btn small" onClick={() => run(id)}>🧪 {children}</button>
);
