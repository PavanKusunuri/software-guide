import { useState } from 'react';
import { PageTitle } from '../components/Heading.jsx';
import LabCard from './LabCard.jsx';
import { LABS, TOPICS } from './data.js';
import './hub.css';

/* Every simulator worth starting with, filtered by topic. */
export default function Labs() {
  const [topic, setTopic] = useState('All');
  const shown = topic === 'All' ? LABS : LABS.filter((l) => l.topic === topic);
  return (
    <section className="section lh-page">
      <div className="section-head">
        <span className="eyebrow">Engineering Labs</span>
        <PageTitle>Break it, then explain why</PageTitle>
        <p>Each lab is a small working model: move the controls, make something fail and watch what changes. The numbers in a simulation are illustrative, not benchmarks.</p>
      </div>

      <div className="lh-filter" role="group" aria-label="Filter labs by topic">
        {['All', ...TOPICS].map((t) => (
          <button key={t} type="button" aria-pressed={topic === t} className={topic === t ? 'on' : ''} onClick={() => setTopic(t)}>
            {t} <span>{t === 'All' ? LABS.length : LABS.filter((l) => l.topic === t).length}</span>
          </button>
        ))}
      </div>

      <p className="sr-only" role="status">{shown.length} labs shown</p>
      <ul className="lh-grid">{shown.map((lab) => <li key={lab.id}><LabCard lab={lab} heading="h2" /></li>)}</ul>
    </section>
  );
}
