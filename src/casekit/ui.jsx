import { createContext, useContext } from 'react';
import { motion } from 'framer-motion';

// How well sourced a claim is. Same four levels, and the same .badge styles, as the other case studies.
export const EVIDENCE = {
  documented: { label: 'Documented', icon: '✅', hint: 'Stated by the company itself, or in a paper by the people who built it' },
  reported: { label: 'Reported', icon: '📰', hint: 'From press or third-party write-ups' },
  general: { label: 'General practice', icon: '📘', hint: 'Standard engineering practice, not a source about this company' },
  model: { label: 'Teaching model', icon: '🧪', hint: 'Simplified or invented for this simulator' },
};

export const StudyContext = createContext(null);
export const useStudy = () => useContext(StudyContext);

export function Badge({ level }) {
  const e = EVIDENCE[level];
  return <span className={`badge ${level}`} title={e.hint}>{e.icon} {e.label}</span>;
}

export function Sources({ keys = [] }) {
  const { src } = useStudy();
  if (!keys.length) return null;
  return (
    <div className="srcs">
      {keys.map((k) => <a key={k} href={src[k].url} target="_blank" rel="noreferrer noopener">↗ {src[k].label}</a>)}
    </div>
  );
}

export function Chapter({ id, eyebrow, title, lead, children, as: Heading = 'h2' }) {
  return (
    <section id={`ck-${id}`} className="section ck-chapter">
      <motion.div className="section-head" initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-60px' }}>
        <span className="eyebrow">{eyebrow}</span>
        <Heading>{title}</Heading>
        {lead && <p>{lead}</p>}
      </motion.div>
      {children}
    </section>
  );
}

export function Toggle({ checked, onChange, children }) {
  return (
    <label className="toggle">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="track"><span className="thumb" /></span>
      <span>{children}</span>
    </label>
  );
}

export function Slider({ label, value, text, ...rest }) {
  const { onChange, ...range } = rest;
  return (
    <label className="ck-slider">
      <span><span>{label}</span><b>{text ?? value}</b></span>
      <input type="range" value={value} onChange={(e) => onChange(+e.target.value)} {...range} />
    </label>
  );
}
