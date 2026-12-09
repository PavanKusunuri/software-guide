import { useState } from 'react';
import { motion } from 'framer-motion';
import Chapter from './Chapter.jsx';
import { Badge, Sources } from './Badge.jsx';

const LAYERS = [
  { id: 'phone', icon: '📱', name: 'The two phones', distance: 'in the car and on the pavement', does: 'Sense, display, retry', level: 'reported', text: 'The driver’s phone is where a position first exists. A 2015 talk also described phones holding an encrypted digest of trip state that a new data centre could ask for.', sources: ['talk'] },
  { id: 'edge', icon: '🌐', name: 'Edge and connections', distance: 'first server the phone reaches', does: 'Keep a connection open, route, fail over', level: 'documented', text: 'Apps hold a streaming connection for pushes. Uber has also written that the phone needs its own failover handler, on top of failover at the edge.', sources: ['push', 'mobile'] },
  { id: 'services', icon: '🧩', name: 'Services in a region', distance: 'a cloud region', does: 'Match, price, estimate, run trips', level: 'documented', text: 'Since February 2023 Uber has been moving from its own data centres to Oracle Cloud Infrastructure and Google Cloud, and adopting Arm processors alongside x86.', sources: ['arm'] },
  { id: 'data', icon: '🗄️', name: 'Data and streams', distance: 'replicated, some across regions', does: 'Remember everything that matters', level: 'documented', text: 'Transactional stores for trips (the fulfillment rebuild used a multi-region Spanner configuration), MySQL-based stores, caches, and Kafka feeding stream processing and analytics.', sources: ['spanner', 'kafka', 'cache'] },
];

const ZONE = ['🚪 Gateway', '📡 Push', '🧩 Services', '🗄️ Data copy'];

function Region({ name, role, tone }) {
  return (
    <div className={`ub-region ${tone}`}>
      <b>{name}</b><span>{role}</span>
      <div className="ub-zones">
        {[1, 2, 3].map((z) => (
          <div key={z} className="ub-zone">
            <small>Zone {z}</small>
            {ZONE.map((s) => <span key={s}>{s}</span>)}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function InfraChapter({ onTry }) {
  const [id, setId] = useState('services');
  const layer = LAYERS.find((l) => l.id === id);
  return (
    <Chapter id="ub-infra" eyebrow="🌍 Chapter 6 · Infrastructure" title="From a phone in a car to a copy in another region"
      lead="Click a layer. Then see how copies are spread so each kind of loss has a planned answer.">
      <div className="ub-two top">
        <div className="ub-layers">
          {LAYERS.map((l, n) => (
            <button key={l.id} className={`ub-layer ${l.id === id ? 'on' : ''}`} style={{ marginLeft: `${n * 5}%` }} onClick={() => setId(l.id)} aria-pressed={l.id === id}>
              <span>{l.icon}</span>
              <div><b>{l.name}</b><small>{l.distance}</small></div>
              {n < LAYERS.length - 1 && <i aria-hidden="true">↓</i>}
            </button>
          ))}
        </div>
        <motion.div key={id} className="panel" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <div className="ub-head"><h3 className="ub-h3">{layer.icon} {layer.name}</h3><Badge level={layer.level} /></div>
          <p className="ub-pill">Job: {layer.does}</p>
          <p className="ub-blurb">{layer.text}</p>
          <Sources keys={layer.sources} />
        </motion.div>
      </div>

      <div className="panel">
        <div className="ub-head"><h3 className="ub-h3">A deployment that survives losses</h3><Badge level="general" /></div>
        <div className="ub-edge">🌍 Apps → DNS / edge → nearest healthy region</div>
        <div className="ub-two">
          <Region name="Region A" role="serving this city" tone="live" />
          <Region name="Region B" role="standby: takes over if A fails" tone="standby" />
        </div>
        <div className="ub-edge">📨 Events flow to stream processing and analytics, off the ride path</div>
        <p className="ub-note">This is the shape the simulator uses, not a map of Uber’s regions or services.</p>
        <div className="ub-actions">
          <button className="btn small danger" onClick={() => onTry('region', 'ub-stage')}>💥 Take Region A down</button>
        </div>
      </div>
    </Chapter>
  );
}
