import { Badge, Chapter, Sources } from '../../casekit/ui.jsx';
import { PARTS, ENDPOINTS, SCHEMA } from './parts.js';

export default function Parts() {
  return (
    <Chapter id="parts" eyebrow="🧩 Under the hood" title="The parts the simulator leaves out" lead="Seven boxes are enough to play with. The real system needs these too.">
      <div className="ck-grid">
        {PARTS.map((p) => (
          <article key={p.title} className="panel ck-choice">
            <h3>{p.icon} {p.title}</h3>
            <p className="nfx-muted">{p.real}</p>
            <dl>
              <dt>What it does</dt><dd>{p.what}</dd>
              <dt>At Netflix <Badge level={p.level} /></dt><dd>{p.how}</dd>
              <dt>Trade-off</dt><dd>{p.trade}</dd>
            </dl>
            <Sources keys={p.src} />
          </article>
        ))}
      </div>

      <div className="nfx nfx-sheet">
        <div className="panel">
          <h3 className="ck-h3">📐 A data model you could defend in an interview <Badge level="general" /></h3>
          <pre className="ck-code">{SCHEMA}</pre>
        </div>
        <div className="panel">
          <h3 className="ck-h3">🔌 Endpoints <Badge level="general" /></h3>
          <div className="nfx-scroll">
            <table className="nfx-table">
              <thead><tr><th>Endpoint</th><th>What to know</th></tr></thead>
              <tbody>
                {ENDPOINTS.map(([method, path, note]) => <tr key={method + path}><th><span className="nfx-method">{method}</span><code>{path}</code></th><td>{note}</td></tr>)}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </Chapter>
  );
}
