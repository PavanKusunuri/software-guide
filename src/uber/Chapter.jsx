import { motion } from 'framer-motion';

export default function Chapter({ id, eyebrow, title, lead, children }) {
  return (
    <section id={id} className="section">
      <motion.div className="section-head" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
        <span className="eyebrow">{eyebrow}</span>
        <h2>{title}</h2>
        {lead && <p>{lead}</p>}
      </motion.div>
      <div className="ub-stack">{children}</div>
    </section>
  );
}
