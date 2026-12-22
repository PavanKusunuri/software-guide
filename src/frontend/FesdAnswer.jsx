import { Fragment } from 'react';

// Splits answer text into plain text, links, bold, italic, code and NEEDS SOURCE tags.
const TOKEN = /(\[[^\]]+\]\(https?:\/\/[^)\s]+\)|https?:\/\/[^\s)]+|\*\*[^*]+\*\*|`[^`]+`|NEEDS SOURCE|\*[^*\s][^*]*\*)/g;

export function md(text, key = 'k') {
  return text.split(TOKEN).map((part, i) => {
    if (!part) return null;
    const k = `${key}-${i}`;
    let m = part.match(/^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/);
    if (m) return <a key={k} href={m[2]} target="_blank" rel="noopener noreferrer">{m[1]}</a>;
    if (/^https?:\/\//.test(part)) {
      const url = part.replace(/[.,;:]+$/, '');
      return <Fragment key={k}><a href={url} target="_blank" rel="noopener noreferrer">{url}</a>{part.slice(url.length)}</Fragment>;
    }
    if (part === 'NEEDS SOURCE') return <span key={k} className="fe-gap">NEEDS SOURCE</span>;
    if (/^\*\*.+\*\*$/.test(part)) return <b key={k}>{part.slice(2, -2)}</b>;
    if (/^`.+`$/.test(part)) return <code key={k}>{part.slice(1, -1)}</code>;
    if (/^\*[^*\s].*\*$/.test(part)) return <i key={k}>{part.slice(1, -1)}</i>;
    return <Fragment key={k}>{part}</Fragment>;
  });
}

export default function FesdAnswer({ a }) {
  return (
    <div className="fe-ans">
      <h4>Plain explanation</h4>
      <p>{md(a.plain, 'p')}</p>
      <h4>Say it to the interviewer</h4>
      <p className="fe-say">{md(a.say, 's')}</p>
      <h4>Real-world example</h4>
      <p>{md(a.example, 'e')}</p>
      <h4>Trade-offs</h4>
      <ul>{a.tradeoffs.map((t, i) => <li key={i}>{md(t, `t${i}`)}</li>)}</ul>
      <h4>Likely follow-ups</h4>
      <ol className="fe-fu">{a.followups.map((f, i) => (
        <li key={i}>{f.q && <b>{md(f.q, `q${i}`)} </b>}{md(f.text, `f${i}`)}</li>
      ))}</ol>
      <h4>Sources</h4>
      <ul className="fe-src">{a.sources.map((s, i) => <li key={i}>{md(s, `src${i}`)}</li>)}</ul>
    </div>
  );
}
