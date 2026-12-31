import { Estimate, Evolution, Failures, Honesty, Numbers, Quiz } from '../../casekit/Chapters.jsx';
import { Chapter, StudyContext } from '../../casekit/ui.jsx';
import RegionLab from './RegionLab.jsx';
import PublishLab from './PublishLab.jsx';
import DataLabs from './DataLabs.jsx';
import DeliveryLabs from './DeliveryLabs.jsx';
import Parts from './Parts.jsx';
import './netflix.css';
import study from './study.js';

/** Sourced figures, dated events and a lab that follow the original Netflix chapters. */
export default function NetflixExtra() {
  return (
    <StudyContext.Provider value={study}>
      <div className="ck" style={{ '--ck': study.accent }}>
        <Chapter id="problem" eyebrow="🔢 Real numbers" title="Netflix in numbers" lead="The simulator uses round numbers. These are published ones, each with a link to its source.">
          <Numbers />
        </Chapter>
        <RegionLab />
        <PublishLab />
        <DeliveryLabs />
        <DataLabs />
        <Parts />
        <Evolution />
        <Failures />
        <Estimate />
        <Quiz />
        <Honesty />
      </div>
    </StudyContext.Provider>
  );
}
