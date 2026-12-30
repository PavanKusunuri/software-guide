import { motion } from 'framer-motion';

export default function Chapter({ id, eyebrow, title, lead, children, as: Heading = 'h2' }) {
  return (
    <section id={id} className="section">
      <motion.div className="section-head" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
        <span className="eyebrow">{eyebrow}</span>
        <Heading>{title}</Heading>
        {lead && <p>{lead}</p>}
      </motion.div>
      <div className="ub-stack">{children}</div>
    </section>
  );
}
