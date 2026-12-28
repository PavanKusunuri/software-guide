import { useState } from 'react';

/* Interactive labs for AWS topics (topic.lab = key). Same CSS (.lab-*) as src/learn/labs.jsx.
   Prices are rounded us-east-1 list prices, used only to compare options. */

const Seg = ({ value, onChange, options, label }) => (
  <div className="lab-seg" role="group" aria-label={label}>
    {options.map(([v, l]) => <button key={String(v)} className={value === v ? 'on' : ''} aria-pressed={value === v} onClick={() => onChange(v)}>{l}</button>)}
  </div>
);
const Range = ({ label, value, onChange, show, ...rest }) => (
  <label className="alab-range"><span>{label} <b>{show ?? value}</b></span><input type="range" value={value} onChange={(e) => onChange(+e.target.value)} {...rest} /></label>
);
const Check = ({ on, onChange, children }) => <label><input type="checkbox" checked={on} onChange={(e) => onChange(e.target.checked)} /> {children}</label>;
const Note = ({ kind = '', children }) => <p className={`lab-note ${kind}`} role="status">{children}</p>;
const usd = (n) => '$' + n.toLocaleString('en-US', { maximumFractionDigits: n < 10 ? 2 : 0 });

/* A row of hops; the first failing hop stops the packet. hops: [icon, label, ok, why] */
function Path({ hops }) {
  const stop = hops.findIndex((h) => !h[2]);
  return (
    <ol className="alab-path">
      {hops.map(([icon, label, ok], i) => {
        const state = stop >= 0 && i > stop ? 'missed' : ok ? 'ok' : 'bad';
        return <li key={label} className={state} style={{ '--i': i }}><span aria-hidden="true">{icon}</span><b>{label}</b><em>{state === 'missed' ? 'not reached' : ok ? 'passes' : 'blocked'}</em></li>;
      })}
    </ol>
  );
}

/* ---------- route tables ---------- */
function RoutesLab() {
  const [route, setRoute] = useState('nat');
  const [ip, setIp] = useState(false);
  const [s3ep, setS3ep] = useState(false);
  const internetOut = route === 'nat' || (route === 'igw' && ip);
  const rows = [
    ['Another instance in the VPC', true, 'The local route always exists.'],
    ['Server → internet (npm install)', internetOut, route === 'nat' ? 'Goes out through the NAT gateway, using its public address.' : route === 'igw' ? (ip ? 'Goes out through the internet gateway.' : 'There is a route to the internet gateway, but without a public IP address no answer can come back.') : 'No route for 0.0.0.0/0.'],
    ['Internet → server', route === 'igw' && ip, route === 'igw' && ip ? 'Reachable, if the security group allows it.' : route === 'nat' ? 'A NAT gateway only allows connections that start inside.' : 'No public path to this server.'],
    ['Server → S3', s3ep || internetOut, s3ep ? 'Uses the free gateway endpoint and stays inside AWS.' : internetOut ? (route === 'nat' ? 'Works through the NAT gateway, and you pay for every GB.' : 'Works over the internet gateway.') : 'No route to S3. A gateway endpoint would fix it.'],
  ];
  const kind = route === 'igw' ? 'public' : route === 'nat' ? 'private' : 'isolated';
  return (
    <div className="lab">
      <div className="lab-row"><span>0.0.0.0/0 goes to</span><Seg label="Default route" value={route} onChange={setRoute} options={[['none', 'nothing'], ['nat', 'NAT gateway'], ['igw', 'internet gateway']]} /></div>
      <div className="lab-row"><Check on={ip} onChange={setIp}>Server has a public IP</Check><Check on={s3ep} onChange={setS3ep}>S3 gateway endpoint</Check></div>
      <pre className="lab-pre">{['Destination      Target', '10.0.0.0/16      local', s3ep && 'pl-s3            vpce-0a1b (gateway endpoint)', route !== 'none' && `0.0.0.0/0        ${route === 'nat' ? 'nat-0c2d' : 'igw-0e3f'}`].filter(Boolean).join('\n')}</pre>
      <ul className="alab-list">{rows.map(([what, ok, why]) => <li key={what} className={ok ? 'ok' : 'bad'}><b>{ok ? '✓' : '✕'} {what}</b><span>{why}</span></li>)}</ul>
      <Note kind={kind === 'public' ? 'warn' : 'ok'}>This is {kind === 'isolated' ? 'an' : 'a'} <b>{kind} subnet</b>. {kind === 'public' ? 'Good for load balancers and NAT gateways, not for app servers or databases.' : kind === 'private' ? 'The right place for app servers: they can call out, and nobody can call in.' : 'The right place for databases.'}</Note>
    </div>
  );
}

/* ---------- security group (stateful) vs NACL (stateless) ---------- */
function FirewallLab() {
  const [sg, setSg] = useState(true);
  const [nIn, setNIn] = useState(true);
  const [nOut, setNOut] = useState(false);
  const [deny, setDeny] = useState(false);
  const hops = [
    ['🙂', 'Client :51514 → server :443', true],
    ['🚧', 'NACL, inbound', nIn && !deny],
    ['🛡️', 'Security group, inbound', sg],
    ['🖥️', 'Server answers', true],
    ['🛡️', 'Security group, reply', true],
    ['🚧', 'NACL, outbound :51514', nOut],
    ['✅', 'Client gets the page', true],
  ];
  const at = hops.findIndex((h) => !h[2]);
  const why = {
    1: deny ? 'The deny rule has a lower number, so it is checked first and wins. Only a NACL can deny one address; a security group has no deny rules.' : 'The NACL has no allow rule for port 443, so its final "deny all" rule applies.',
    2: 'No security group rule allows port 443. The browser waits and then shows a timeout, not an error, because dropped packets are never answered.',
    5: 'The request came in, but the reply is thrown away. NACLs are stateless: they do not remember the request. The reply goes to a random high port of the client, so outbound 1024–65535 must be allowed.',
  }[at];
  return (
    <div className="lab">
      <div className="lab-row">
        <Check on={nIn} onChange={setNIn}>NACL in: allow 443</Check>
        <Check on={deny} onChange={setDeny}>NACL in: deny this client</Check>
        <Check on={sg} onChange={setSg}>SG in: allow 443</Check>
        <Check on={nOut} onChange={setNOut}>NACL out: allow 1024–65535</Check>
      </div>
      <Path key={`${sg}${nIn}${nOut}${deny}`} hops={hops} />
      <Note kind={at < 0 ? 'ok' : 'bad'}>{at < 0 ? 'The page loads. Notice that the security group needed no rule for the reply: it is stateful and remembers the connection.' : why}</Note>
    </div>
  );
}

/* ---------- S3 lifecycle ---------- */
const TIERS = [['Standard', 0.023, '#4cc9f0'], ['Standard-IA', 0.0125, '#f5c542'], ['Glacier Flexible', 0.0036, '#6ab4ff'], ['Deep Archive', 0.00099, '#b57bff']];
function LifecycleLab() {
  const [gb, setGb] = useState(500);
  const [ia, setIa] = useState(30);
  const [gl, setGl] = useState(90);
  const [exp, setExp] = useState(730);
  const [deep, setDeep] = useState(false);
  const horizon = 1095;
  const a = Math.min(ia, exp);
  const b = Math.min(Math.max(gl, ia + 30), exp);
  const c = deep ? Math.min(Math.max(b + 90, 180), exp) : exp;
  const days = [a, b - a, c - b, exp - c];
  const cost = days.reduce((s, d, i) => s + (d / 30) * gb * TIERS[i][1], 0);
  const base = (horizon / 30) * gb * TIERS[0][1];
  return (
    <div className="lab">
      <div className="lab-grid2">
        <Range label="New data per month" show={`${gb} GB`} min="50" max="5000" step="50" value={gb} onChange={setGb} />
        <Range label="To Standard-IA after" show={`${ia} days`} min="30" max="180" step="5" value={ia} onChange={setIa} />
        <Range label="To Glacier Flexible after" show={`${Math.max(gl, ia + 30)} days`} min="60" max="365" step="5" value={gl} onChange={setGl} />
        <Range label="Delete after" show={`${exp} days`} min="180" max={horizon} step="5" value={exp} onChange={setExp} />
      </div>
      <div className="lab-row"><Check on={deep} onChange={setDeep}>Then move to Deep Archive</Check></div>
      <div className="alab-bar" role="img" aria-label="Life of one object, by storage class">
        {days.map((d, i) => d > 0 && <i key={TIERS[i][0]} style={{ width: `${(d / horizon) * 100}%`, background: TIERS[i][2] }} />)}
      </div>
      <div className="alab-legend">{days.map((d, i) => d > 0 && <span key={TIERS[i][0]}><i style={{ background: TIERS[i][2] }} />{TIERS[i][0]}: {d} days</span>)}{exp < horizon && <span>🗑️ deleted on day {exp}</span>}</div>
      <div className="lab-grid2">
        <div className="lab-card"><h5>No rules, 3 years</h5><span className="lab-stat">{usd(base)}</span><p>per month, once 3 years of data has built up</p></div>
        <div className="lab-card"><h5>With your rules</h5><span className="lab-stat">{usd(cost)}</span><p>per month, storage only</p></div>
      </div>
      <Note kind={cost < base * 0.5 ? 'ok' : 'warn'}>You save about <b>{Math.max(0, Math.round((1 - cost / base) * 100))}%</b> of the storage cost. Not included: a fee per moved object and for reading from cold classes. For millions of tiny files, those fees can be higher than the saving.</Note>
    </div>
  );
}

/* ---------- vertical vs horizontal ---------- */
const SIZES = [['large', 500, 0.1], ['xlarge', 1000, 0.2], ['2xlarge', 2000, 0.4], ['4xlarge', 4000, 0.8], ['8xlarge', 8000, 1.6], ['16xlarge', 16000, 3.2]];
function ScalingLab() {
  const [rps, setRps] = useState(1800);
  const [fail, setFail] = useState(false);
  const big = SIZES.find((s) => s[1] >= rps);
  const n = Math.max(2, Math.ceil(rps / 500) + 1);
  const left = n - (fail ? 1 : 0);
  return (
    <div className="lab">
      <Range label="Requests per second" show={rps.toLocaleString('en-US')} min="200" max="20000" step="200" value={rps} onChange={setRps} />
      <div className="lab-row"><button className={`lab-btn ${fail ? '' : 'go'}`} onClick={() => setFail(!fail)}>{fail ? '↺ Repair the machine' : '💥 One machine fails'}</button></div>
      <div className="lab-grid2">
        <div className="lab-card">
          <h5>Vertical</h5>
          <div className="alab-fleet"><span className={fail || !big ? 'bad' : 'ok'} style={{ fontSize: `${22 + SIZES.indexOf(big || SIZES[5]) * 9}px` }}>{fail ? '💥' : '🖥️'}</span></div>
          <p>{big ? <>one <b>{big[0]}</b>, about {usd(big[2])} per hour</> : <b>No size is big enough: you have reached the limit</b>}</p>
          <p>Capacity now: <b>{fail ? 0 : (big || SIZES[5])[1].toLocaleString('en-US')}</b> rps</p>
        </div>
        <div className="lab-card">
          <h5>Horizontal</h5>
          <div className="alab-fleet">{Array.from({ length: n }, (_, i) => <span key={i} className={fail && i === 0 ? 'bad' : 'ok'}>{fail && i === 0 ? '💥' : '🖥️'}</span>)}</div>
          <p><b>{n}</b> × large (one is spare), about {usd(n * 0.1)} per hour</p>
          <p>Capacity now: <b>{(left * 500).toLocaleString('en-US')}</b> rps</p>
        </div>
      </div>
      <Note kind={fail ? 'bad' : ''}>{fail ? 'The single machine took everything down. The group lost one part, the spare absorbed it, and auto scaling starts a replacement.' : big ? 'Changing the size of one machine needs a restart. Adding machines does not, but the app must be stateless.' : 'Vertical scaling ends at the largest machine. Horizontal scaling just continues.'}</Note>
    </div>
  );
}

/* ---------- availability calculator ---------- */
const minutes = (a) => (1 - a) * 365.25 * 24 * 60;
const human = (m) => (m >= 1440 ? `${(m / 1440).toFixed(1)} days` : m >= 60 ? `${(m / 60).toFixed(1)} hours` : m >= 1 ? `${m.toFixed(1)} minutes` : `${(m * 60).toFixed(1)} seconds`);
const pct = (a) => `${(a * 100).toFixed(Math.min(7, Math.max(2, Math.ceil(-Math.log10(Math.max(1 - a, 1e-9)))))).replace(/0+$/, '').replace(/\.$/, '')}%`;
function AvailabilityLab() {
  const [each, setEach] = useState(0.99);
  const [chain, setChain] = useState(3);
  const [copies, setCopies] = useState(1);
  const layer = 1 - (1 - each) ** copies;
  const total = layer ** chain;
  return (
    <div className="lab">
      <div className="lab-row"><span>Each copy is up</span><Seg label="Availability of one copy" value={each} onChange={setEach} options={[[0.99, '99%'], [0.995, '99.5%'], [0.999, '99.9%']]} /></div>
      <div className="lab-grid2">
        <Range label="Layers in a row (all needed)" min="1" max="6" value={chain} onChange={setChain} />
        <Range label="Copies of each layer (one is enough)" min="1" max="3" value={copies} onChange={setCopies} />
      </div>
      <div className="alab-chain">{Array.from({ length: chain }, (_, i) => <div key={i}>{Array.from({ length: copies }, (__, j) => <span key={j}>{['⚖️', '🖥️', '🗄️', '🚀', '📮', '🔐'][i]}</span>)}</div>)}</div>
      <div className="lab-grid2">
        <div className="lab-card"><h5>Whole system</h5><span className="lab-stat">{pct(total)}</span></div>
        <div className="lab-card"><h5>Down per year</h5><span className="lab-stat">{human(minutes(total))}</span></div>
      </div>
      <pre className="lab-pre">{`one layer = 1 - (1 - ${each})^${copies} = ${pct(layer)}\nsystem    = ${pct(layer)} ^ ${chain} = ${pct(total)}`}</pre>
      <Note kind={copies === 1 ? 'warn' : 'ok'}>{copies === 1 ? 'Every extra layer in a row makes the total worse. Now add a second copy.' : 'Copies help far more than better single machines. This assumes that copies fail independently, so put them in different Availability Zones. A bad deployment still hits all of them.'}</Note>
    </div>
  );
}

/* ---------- disaster recovery ---------- */
const DR = [
  ['💾 Backup & restore', 1440, 1440, 1, 'Copy backups to another Region. After a disaster, build everything from code and restore. Hours or a day of work.'],
  ['🕯️ Pilot light', 60, 5, 2, 'The database is replicated all the time. App servers exist only as templates and images, and are started when needed.'],
  ['🌤️ Warm standby', 15, 1, 3, 'A small but complete copy runs all the time. In a disaster you scale it up and move traffic.'],
  ['🔥 Active/active', 1, 1, 4, 'Both Regions serve users all the time. Losing one means only moving its traffic. Conflicting writes are the hard part.'],
];
const T = [[1, '1 min'], [15, '15 min'], [60, '1 hour'], [1440, '1 day']];
function DrLab() {
  const [rto, setRto] = useState(60);
  const [rpo, setRpo] = useState(15);
  const pick = DR.findIndex((d) => d[1] <= rto && d[2] <= rpo);
  return (
    <div className="lab">
      <div className="lab-row"><span>RTO: back online within</span><Seg label="Recovery time objective" value={rto} onChange={setRto} options={T} /></div>
      <div className="lab-row"><span>RPO: may lose data from the last</span><Seg label="Recovery point objective" value={rpo} onChange={setRpo} options={T} /></div>
      <div className="alab-dr">
        {DR.map(([name, , , cost, text], i) => (
          <div key={name} className={i === pick ? 'on' : i < pick ? 'no' : ''}>
            <b>{name}</b><span aria-label={`Cost ${cost} of 4`}>{'💲'.repeat(cost)}</span>
            <em>{i === pick ? 'cheapest that fits' : i < pick ? 'too slow or loses too much' : 'fits, but costs more'}</em>
            {i === pick && <p>{text}</p>}
          </div>
        ))}
      </div>
      <Note>Typical values, not guarantees. Whichever you choose, you have it only when you have <b>practised</b> it. And replication copies mistakes too, so you always need backups as well.</Note>
    </div>
  );
}

/* ---------- cost ---------- */
const LOAD = [3, 3, 3, 3, 3, 3, 4, 6, 9, 12, 14, 15, 16, 15, 14, 14, 15, 17, 20, 19, 15, 10, 6, 4];
const RATE = 0.1;
const PEAK = Math.max(...LOAD);
function CostLab() {
  const [mode, setMode] = useState('fixed');
  const [commit, setCommit] = useState(6);
  const [spot, setSpot] = useState(false);
  const auto = mode === 'auto';
  const hours = LOAD.map((need) => {
    const run = auto ? need : PEAK;
    const extra = Math.max(0, run - commit);
    return { need, run, commit, spot: spot ? Math.floor(extra * 0.6) : 0, extra };
  });
  // committed capacity is paid whether it is used or not
  const day = hours.reduce((s, h) => s + h.commit * RATE * 0.7 + h.spot * RATE * 0.35 + (h.extra - h.spot) * RATE, 0);
  const base = PEAK * 24 * RATE;
  const unused = hours.reduce((s, h) => s + Math.max(0, h.commit - h.run), 0);
  const idle = hours.reduce((s, h) => s + Math.max(h.run, h.commit) - h.need, 0);
  return (
    <div className="lab">
      <div className="lab-row"><Seg label="Capacity" value={mode} onChange={setMode} options={[['fixed', 'Always sized for the peak'], ['auto', 'Auto scaling']]} /><Check on={spot} onChange={setSpot}>60% of the rest on Spot</Check></div>
      <Range label="Savings Plan covers" show={`${commit} instances`} min="0" max={PEAK} value={commit} onChange={setCommit} />
      <div className="alab-day" role="img" aria-label="Instances running in each hour of a day">
        {hours.map((h, i) => (
          <div key={i} title={`${i}:00, needed ${h.need}, running ${h.run}`}>
            <i className="idle" style={{ height: `${(h.run / PEAK) * 100}%` }} />
            <i className="need" style={{ height: `${(h.need / PEAK) * 100}%` }} />
          </div>
        ))}
        <hr style={{ bottom: `${(commit / PEAK) * 100}%` }} />
      </div>
      <div className="alab-legend"><span><i style={{ background: '#2ecc71' }} />needed</span><span><i style={{ background: 'rgba(255,59,78,.55)' }} />running but idle</span><span><i style={{ background: '#f5c542' }} />Savings Plan level</span><span>0:00 → 23:00</span></div>
      <div className="lab-grid2">
        <div className="lab-card"><h5>Your month</h5><span className="lab-stat">{usd(day * 30)}</span><p>instead of {usd(base * 30)} on demand at peak size</p></div>
        <div className="lab-card"><h5>Paid but unused</h5><span className="lab-stat">{idle}</span><p>instance-hours a day</p></div>
      </div>
      <Note kind={!auto || unused > 0 ? 'warn' : 'ok'}>{!auto ? 'You pay for the evening peak at 3 in the morning as well. Remove the waste first (auto scaling), and only then commit.' : unused > 0 ? `The commitment is higher than the lowest load: ${unused} committed instance-hours a day are paid for and not used. It can still pay off, but try a lower level and compare.` : `A saving of ${Math.round((1 - day / base) * 100)}%. The commitment covers only what always runs, and everything above it stays flexible.`}</Note>
    </div>
  );
}

export const AWS_LABS = { routes: RoutesLab, firewall: FirewallLab, lifecycle: LifecycleLab, scaling: ScalingLab, availability: AvailabilityLab, dr: DrLab, cost: CostLab };
