import { useState } from 'react';
import { motion } from 'framer-motion';
import { Badge, Sources } from './Badge.jsx';

const LAYERS = [
  {
    id: 'device', icon: '📱', name: 'Your device', distance: 'in your hand', share: 'Plays from its own buffer', level: 'documented',
    text: 'The player keeps a few seconds of video in hand and chooses the next rendition. A well-chosen buffer hides short network problems completely.', sources: ['abr'],
  },
  {
    id: 'isp', icon: '📡', name: 'Cache inside your internet provider', distance: 'same city or country', share: 'Most popular content', level: 'documented',
    text: 'Google Global Cache: Google supplies and remotely runs the hardware; the provider gives rack space, power and a connection. Google says typically 70–90% of cacheable traffic can be served this way. A 2021 post puts these edge nodes in over 1,300 cities in more than 200 countries and territories.', sources: ['ggc', 'edges'],
  },
  {
    id: 'pop', icon: '🛰️', name: 'Google edge point of presence', distance: 'regional', share: 'What the provider cache missed', level: 'documented',
    text: 'Where Google’s own network meets other networks (over 180 internet exchanges in the 2021 post). From here, traffic travels on Google’s private network.', sources: ['edges'],
  },
  {
    id: 'dc', icon: '🏭', name: 'Data centres', distance: 'possibly another continent', share: 'Long tail, metadata, all processing', level: 'documented',
    text: 'Where the original files live on Colossus and where servers, databases and transcoders run, scheduled by Google’s cluster manager, Borg. A video is generally processed near its uploader, and the global scheduler sends work further away when local capacity is short.', sources: ['colossus', 'argos'],
  },
];

const TIERING = [
  ['⚡ Flash', 'The hottest data', 'Fast reads, expensive per byte'],
  ['💽 Hard drives', 'Newly written data, spread evenly', 'The everyday workhorse'],
  ['🧊 Large, dense drives', 'Data as it ages and cools', 'Cheap per byte, few reads per second'],
];

export default function Infra() {
  const [id, setId] = useState('isp');
  const i = LAYERS.findIndex((l) => l.id === id);
  const layer = LAYERS[i];
  return (
    <section id="yt-infra" className="section">
      <motion.div className="section-head" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
        <span className="eyebrow">🌍 Chapter 6 · Infrastructure</span>
        <h2>A request should travel as little as possible</h2>
        <p>Click a layer. Each one only passes on what it could not answer itself.</p>
      </motion.div>

      <div className="yt-two">
        <div className="yt-layers">
          {LAYERS.map((l, n) => (
            <button key={l.id} className={`yt-layer ${l.id === id ? 'on' : ''}`} style={{ marginLeft: `${n * 5}%` }} onClick={() => setId(l.id)} aria-pressed={l.id === id}>
              <span>{l.icon}</span>
              <div><b>{l.name}</b><small>{l.distance}</small></div>
              {n < LAYERS.length - 1 && <i aria-hidden="true">miss ↓</i>}
            </button>
          ))}
        </div>
        <motion.div key={id} className="panel" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <h3 className="yt-h3">{layer.icon} {layer.name} <Badge level={layer.level} /></h3>
          <p className="yt-pill">Serves: {layer.share}</p>
          <p className="yt-blurb">{layer.text}</p>
          <Sources keys={layer.sources} />
        </motion.div>
      </div>

      <div className="panel">
        <h3 className="yt-h3">🗃️ Storage that matches how often data is read <Badge level="documented" /></h3>
        <div className="yt-tiering">
          {TIERING.map(([name, what, why]) => <div key={name}><b>{name}</b><span>{what}</span><small>{why}</small></div>)}
        </div>
        <p className="yt-blurb">Google describes this behaviour for Colossus in general and names YouTube as one of its users; YouTube-specific placement rules are not published.</p>
        <Sources keys={['colossus']} />
      </div>
    </section>
  );
}
