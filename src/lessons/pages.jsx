import LessonSection from './LessonSection.jsx';
import { DEFS } from './defs.js';

const mk = (id) => function LessonPage() { return <LessonSection def={DEFS[id]} />; };
export const LESSON_PAGES = Object.fromEntries(Object.keys(DEFS).map((id) => [id, mk(id)]));
