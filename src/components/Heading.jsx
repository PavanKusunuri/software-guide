import { readRoute } from '../nav/routes.js';

/* Exactly one h1 per page. On a section's landing page it is the section title; on a lesson
   page it is the lesson title, and the section title steps down to h2. */
const onLessonPage = () => Boolean(readRoute().item);

export function PageTitle(props) {
  const Tag = onLessonPage() ? 'h2' : 'h1';
  return <Tag {...props} />;
}

export function LessonTitle(props) {
  const Tag = onLessonPage() ? 'h1' : 'h2';
  return <Tag {...props} />;
}
