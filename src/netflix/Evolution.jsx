import { useState } from 'react';
import { motion } from 'framer-motion';
import Flow from './Flow.jsx';
import { Badge, Sources, Head } from './Badge.jsx';

export const STAGES = [
  {
    id: 'monolith',
    tab: '1 · One big database',
    when: '2008',
    title: 'A monolith in Netflix’s own data centres',
    level: 'documented',
    story: 'Netflix was posting DVDs and had begun streaming, with a monolithic application and vertically scaled databases. In August 2008 a major database corruption meant it could not ship DVDs for three days. That started the move to the cloud.',
    pains: ['A single database is a single point of failure', 'Buying and installing hardware cannot keep up with growth', 'One large application: every change ships together'],
    moves: ['Stop relying on big single machines', 'Move to horizontally scaled services in a public cloud'],
    flow: {
      nodes: [['u', 90, 100, '👥 Members', null, 'user'], ['w', 350, 100, '⚙️ Monolith', 'one application'], ['d', 640, 100, '🗄️ Database', 'one big server', 'hot']],
      edges: [['u', 'w'], ['w', 'd', 'everything']],
    },
    sources: ['migration'],
    run: { patch: { viewers: 100000, api: 5, cache: 1, db: 1, cdn: 3 }, say: '🕰️ Five app servers, one database. Raise the viewers and watch which part gives way first.' },
    cta: 'Run the 2008 shape',
  },
  {
    id: 'cloud',
    tab: '2 · Move to the cloud',
    when: '2009–2016',
    title: 'Rebuild it, do not just move it',
    level: 'documented',
    story: 'Rather than lifting the old system into the cloud unchanged, Netflix rebuilt it: the monolith became hundreds of microservices and the data model was denormalised onto NoSQL databases. The migration finished in early January 2016, after seven years. Cost was not the main reason; the ability to scale was.',
    pains: ['A forklift move would carry the old problems along', 'Many small services mean many network calls that can fail', 'Data copied for speed has to be kept in step'],
    moves: ['Stateless services that can be added in minutes', 'Caches and NoSQL stores spread over many nodes', 'Design for instances disappearing at any time'],
    flow: {
      nodes: [['u', 80, 100, '👥 Members', null, 'user'], ['g', 250, 100, '🚪 Gateway', 'front door', 'new'], ['s', 430, 100, '⚙️ Services', 'hundreds', 'new'], ['c', 650, 45, '⚡ EVCache', 'memory', 'new'], ['d', 650, 155, '🗄️ Cassandra', 'many nodes', 'data']],
      edges: [['u', 'g'], ['g', 's'], ['s', 'c'], ['s', 'd']],
    },
    sources: ['migration', 'polyglot'],
    run: { patch: { viewers: 1000000, api: 34, cache: 4, db: 8, cdn: 0 }, say: '☁️ The services now keep up, but every video byte still comes from the origin. Look at that box.' },
    cta: 'Scale the services, not the video',
  },
  {
    id: 'cdn',
    tab: '3 · Own the delivery',
    when: '2011–2016',
    title: 'Open Connect: put the video next to the viewer',
    level: 'documented',
    story: 'Netflix began Open Connect in 2011. It builds cache appliances and places them at internet exchanges and, free of charge, inside qualifying providers’ networks. Instead of waiting for someone to ask, it fills them ahead of time with what it predicts people will watch. By 2016 they carried 100% of video traffic.',
    pains: ['Netflix had become a large share of providers’ traffic', 'Long-distance links are expensive and congest in the evening', 'A general-purpose CDN only caches after the first request'],
    moves: ['Purpose-built appliances close to viewers', 'Proactive fill during off-peak hours', 'Keep the cloud for decisions, not for video bytes'],
    flow: {
      nodes: [['u', 90, 100, '👥 Members', null, 'user'], ['o', 330, 45, '📡 Appliances', 'ISP + exchange', 'new'], ['a', 330, 160, '☁️ AWS services', 'choose files'], ['s', 620, 45, '📦 Origin', 'encoded files', 'data']],
      edges: [['u', 'o', 'video'], ['u', 'a', 'requests'], ['s', 'o', 'fill at night', 'dashed']],
    },
    sources: ['ocOverview', 'isps'],
    run: { patch: { viewers: 1000000, api: 34, cache: 4, db: 8, cdn: 15 }, say: '🌍 Appliances deployed. Compare the origin load and video start time with the previous stage.' },
    cta: 'Add the appliances',
  },
  {
    id: 'regions',
    tab: '4 · More than one region',
    when: '2012–2013',
    title: 'A Christmas Eve lesson',
    level: 'reported',
    story: 'On 24 December 2012 a maintenance process deleted state data for Amazon’s load balancers in its US-East region, and Netflix streaming suffered for hours. By late 2013 Netflix was running a full stack of services in both US-East and US-West, so either could serve members.',
    pains: ['Spreading over zones does not help when a regional service fails', 'A standby that never takes traffic is untested', 'Data must already be in the other region when you need it'],
    moves: ['Active-active: every region serves real traffic', 'Replicate databases and caches between regions', 'Practise evacuating a region'],
    flow: {
      nodes: [['dns', 90, 100, '🧭 DNS', 'picks a region'], ['e', 350, 45, '☁️ US-East', 'full stack'], ['w', 350, 160, '☁️ US-West', 'full stack', 'new'], ['de', 620, 45, '🗄️ Data', 'copy', 'data'], ['dw', 620, 160, '🗄️ Data', 'copy', 'data']],
      edges: [['dns', 'e'], ['dns', 'w'], ['e', 'de'], ['w', 'dw'], ['de', 'dw', 'replicate', 'dashed']],
    },
    sources: ['aws2012', 'engadget', 'activeActive'],
    run: { jump: 'nf-regionlab' },
    cta: 'Try losing a region',
  },
  {
    id: 'chaos',
    tab: '5 · Break it on purpose',
    when: '2012–2016',
    title: 'Make failure routine',
    level: 'documented',
    story: 'Chaos Monkey terminates random production instances during working hours, so engineers build services that shrug it off. The idea grew: Chaos Kong rehearses losing a region, and failure injection makes calls between services fail to prove the fallbacks work.',
    pains: ['Rare failures find untested code', 'A test environment cannot reproduce the whole system', 'Yesterday’s proof expires when the code changes'],
    moves: ['Inject failures in production, in working hours', 'Watch one business signal: streams started per second', 'Automate the experiments and limit who they can affect'],
    flow: {
      nodes: [['m', 90, 100, '🐒 Experiment', 'kill or delay', 'hot'], ['s', 330, 100, '⚙️ Services', 'in production'], ['f', 570, 45, '🪂 Fallback', 'simpler answer', 'new'], ['k', 570, 160, '💓 SPS', 'did users notice?', 'user']],
      edges: [['m', 's'], ['s', 'f', 'uses'], ['s', 'k', 'measure']],
    },
    sources: ['chaos', 'chaosGit'],
    run: { patch: { viewers: 500000, api: 18, cache: 3, db: 5, cdn: 8 }, say: '🐒 A design with spare capacity. Press Chaos Monkey a few times and watch whether anyone notices.' },
    cta: 'Load a design to attack',
  },
  {
    id: 'today',
    tab: '6 · Today',
    when: '2018 onwards',
    title: 'Fast failover, better codecs, live events',
    level: 'documented',
    story: 'A 2018 article describes three AWS regions and failovers cut to seven minutes. AV1 has become Netflix’s second most-streamed format, and live events now bring tens of millions of people in at the same moment: 65 million concurrent streams for one fight in 2024.',
    pains: ['A live event cannot be cached ahead of time', 'Everyone arrives at once, so there is no time to scale up slowly', 'Every byte saved is multiplied by billions of hours'],
    moves: ['Keep capacity ready before the spike', 'Encode smarter: per title, per shot, newer codecs', 'Keep evacuating regions until it is boring'],
    flow: {
      nodes: [['u', 80, 100, '👥 Members', null, 'user'], ['o', 270, 40, '📡 Open Connect', 'video', 'new'], ['g', 270, 165, '🚪 Gateway', '3 regions'], ['s', 470, 165, '⚙️ Services'], ['d', 670, 165, '🗄️ Data', 'all regions', 'data'], ['e', 470, 40, '🎬 Encoding', 'per title, AV1', 'work']],
      edges: [['u', 'o', 'video'], ['u', 'g'], ['g', 's'], ['s', 'd'], ['e', 'o', 'fill', 'dashed']],
    },
    sources: ['failover', 'aom', 'live'],
    run: { patch: { viewers: 2000000, api: 67, cache: 6, db: 8, cdn: 30 }, say: '🌍 Two million viewers, comfortably served. Now take components away and find the first thing that breaks.' },
    cta: 'Run today’s reference design',
  },
];

export default function Evolution({ onRun }) {
  const [id, setId] = useState(STAGES[0].id);
  const s = STAGES.find((x) => x.id === id);
  const i = STAGES.indexOf(s);
  return (
    <section id="nf-story" className="section">
      <Head eyebrow="🕰️ Chapter 2 · The scaling story" title="Each fix creates the next problem">
        <p>Walk the stages, then press the button on each one to feel that problem yourself.</p>
      </Head>

      <div className="nf-tabs" role="tablist" aria-label="Stages">
        {STAGES.map((x) => (
          <button key={x.id} role="tab" aria-selected={x.id === id} className={`nf-tab ${x.id === id ? 'on' : ''}`} onClick={() => setId(x.id)}>
            <b>{x.tab}</b><small>{x.when}</small>
          </button>
        ))}
      </div>

      <motion.div key={id} className="panel" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <h3 className="nf-h3">{s.title} <Badge level={s.level} /></h3>
        <p className="nf-blurb">{s.story}</p>
        <Flow id={`nf-ev-${s.id}`} width={760} height={205} label={s.title} {...s.flow} />
        <div className="nf-two even nf-pm">
          <div>
            <h4>🔥 What hurts</h4>
            <ul className="nf-list">{s.pains.map((p) => <li key={p}>{p}</li>)}</ul>
          </div>
          <div>
            <h4>🔧 What changes</h4>
            <ul className="nf-list">{s.moves.map((p) => <li key={p}>{p}</li>)}</ul>
          </div>
        </div>
        <div className="nf-actions">
          <button className="btn primary" onClick={() => onRun(s.run)}>▶ {s.cta}</button>
          {i < STAGES.length - 1 && <button className="btn" onClick={() => setId(STAGES[i + 1].id)}>Next stage →</button>}
        </div>
        <Sources keys={s.sources} />
        <p className="nf-fine">Dates group changes for teaching and are approximate. The diagrams are simplified.</p>
      </motion.div>
    </section>
  );
}
