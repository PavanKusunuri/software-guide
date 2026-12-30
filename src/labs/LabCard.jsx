import { Link } from '../nav/NavContext.jsx';

/* One lab. Atlases are standalone pages, so they get a plain link. */
export default function LabCard({ lab, heading: Heading = 'h3' }) {
  const body = (
    <>
      <span className="lh-top"><span className="lh-icon" aria-hidden="true">{lab.icon}</span><span className="lh-topic">{lab.topic}</span></span>
      <Heading>{lab.title}</Heading>
      <p><b>Try:</b> {lab.brk}</p>
      <p><b>Learn:</b> {lab.learn}</p>
    </>
  );
  return lab.href
    ? <a className="lh-card" href={lab.href}>{body}</a>
    : <Link className="lh-card" ep={lab.ep} item={lab.item}>{body}</Link>;
}
