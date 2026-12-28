import Course from './Course.jsx';
import { LESSONS, CATS, NEXT_UP } from './content/index.js';
import { DEMOS } from './demos/index.js';

export default function Playbook() {
  return (
    <Course
      ep="playbook" storageKey="scalelab.playbook.done" lessons={LESSONS} cats={CATS} demos={DEMOS}
      eyebrow="📘 Scaling Playbook"
      title={`${LESSONS.length} ideas every backend engineer should be able to draw on a whiteboard`}
      intro={<>Each topic is a short story: <b>the problem</b>, a <b>live simulator</b> you can break, a plain-English <b>explanation</b>, real <b>code</b> and a <b>quick check</b>. Written for developers with a couple of years of experience.</>}
    >
      <section className="section pb-more">
        <div className="pb-cat wide">
          <h3>＋ and more… <small>coming next</small></h3>
          <p>The playbook keeps growing. Topics on the list:</p>
          <div className="pb-chipcloud">{NEXT_UP.map((t) => <span key={t}>{t}</span>)}</div>
        </div>
      </section>
    </Course>
  );
}
