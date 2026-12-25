import { motion } from 'framer-motion';

export default function Decide({ study }) {
  return (
    <section className="section" id="cs-decide">
      <div className="section-head">
        <span className="eyebrow">Chapter 4 · Decide</span>
        <h2>When to add it, when to leave it out</h2>
        <p>Every box costs money and can fail. Keep this next to you in a design interview or a design review.</p>
      </div>
      <div className="cs-decide">
        {study.decide.map(([name, add, skip, breaks], i) => (
          <motion.article key={name} className="panel" initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.07 }} whileHover={{ y: -6 }}>
            <h3>{name}</h3>
            <p className="add"><b>Add it when</b>{add}</p>
            <p className="skip"><b>Skip it when</b>{skip}</p>
            <p className="breaks"><b>It bites you if</b>{breaks}</p>
          </motion.article>
        ))}
      </div>
    </section>
  );
}
