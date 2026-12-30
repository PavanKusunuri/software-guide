import LessonSection from '../reactdive/LessonSection.jsx';
import { RB_LESSONS, RB_CATS } from './content.js';
import { RB_DEMOS } from './demos.jsx';

export default function ReactBuild() {
  return (
    <LessonSection ep="reactbuild" lessons={RB_LESSONS} cats={RB_CATS} demos={RB_DEMOS} storageKey="scalelab.reactbuild.done"
      eyebrow="🛠️ React Machine Coding" heading={`${RB_LESSONS.length} components interviewers ask you to build`}
      intro={<>One task per lesson: the <b>question</b>, a <b>30-second answer</b> to say while you code, a <b>working component</b> you can try to break, the <b>code to remember</b>, the <b>follow-ups</b> and a quick check.</>} />
  );
}
