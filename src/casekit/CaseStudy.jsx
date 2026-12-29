import Playground from './Playground.jsx';
import { Choices, DataModel, Estimate, Evolution, Failures, FieldGuide, Honesty, Problem, Quiz } from './Chapters.jsx';
import { StudyContext } from './ui.jsx';
import './casekit.css';

const go = (id) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });

export function Jump({ items }) {
  return <nav className="ck-jump" aria-label="Chapters">{items.map(([id, label]) => <button key={id} onClick={() => go(id)}>{label}</button>)}</nav>;
}

/** Renders a complete case study from a data file. `Lab` is the study's own hands-on experiment. */
export default function CaseStudy({ study, Lab }) {
  return (
    <StudyContext.Provider value={study}>
      <div className="ck" style={{ '--ck': study.accent }}>
        <Jump items={[['ck-problem', '💼 Problem'], ['ck-play', '🎮 Playground'], ['ck-lab', study.lab], ['ck-story', '🕰️ Story'], ['ck-choices', '⚖️ Decisions'], ['ck-data', '🗄️ Data'], ['ck-failures', '🧯 Failures'], ['ck-maths', '🧮 Maths'], ['ck-guide', '📚 Field guide'], ['ck-quiz', '🎯 Quiz'], ['ck-sources', '🔎 Sources']]} />
        <Problem onPlay={() => go('ck-play')} />
        <Playground />
        <Lab />
        <Evolution />
        <Choices />
        <DataModel />
        <Failures />
        <Estimate />
        <FieldGuide />
        <Quiz />
        <Honesty />
      </div>
    </StudyContext.Provider>
  );
}
