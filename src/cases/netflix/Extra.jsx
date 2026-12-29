import { Choices, DataModel, Estimate, Evolution, Failures, Honesty, Problem, Quiz } from '../../casekit/Chapters.jsx';
import { StudyContext } from '../../casekit/ui.jsx';
import '../../casekit/casekit.css';
import RegionLab from './RegionLab.jsx';
import study from './study.js';

/** The chapters around the original Netflix playground. */
const Wrap = ({ children }) => <StudyContext.Provider value={study}><div className="ck" style={{ '--ck': study.accent }}>{children}</div></StudyContext.Provider>;

export const NetflixStory = () => <Wrap><Problem /><RegionLab /><Evolution /><Choices /><DataModel /><Failures /><Estimate /></Wrap>;
export const NetflixEnd = () => <Wrap><Quiz /><Honesty /></Wrap>;
