import { useState } from 'react';
import { Demo, Slider, Seg, Check, Btn, Stat, Meter, fmtN, money } from '../playbook/ui.jsx';

/* ---------- 1 · phone, server, storage ---------- */
const STORY = [
  { say: 'You tap the app. Your phone has nothing new to show yet.', on: ['phone'] },
  { say: 'Your phone sends a question to a server far away.', on: ['phone', 'server'], msg: '“Any new photos for me?” →' },
  { say: 'The server looks for your photos where they are stored.', on: ['server', 'store'], msg: '“Find Maya’s new photos” →' },
  { say: 'The server sends them back, and your phone draws them on the screen.', on: ['phone', 'server'], msg: '← “Here are 3 photos”' },
];
const ACTORS = [
  { id: 'phone', icon: '📱', name: 'Your phone', role: 'client' },
  { id: 'server', icon: '🖥️', name: 'Server', role: 'answers' },
  { id: 'store', icon: '🗄️', name: 'Stored photos', role: 'kept safe' },
];

function AppStory() {
  const [s, setS] = useState(0);
  const step = STORY[s];
  return (
    <div className="pb-demo">
      <div className="sh-actors">
        {ACTORS.map((a) => (
          <div key={a.id} className={`sh-actor ${step.on.includes(a.id) ? 'on' : ''}`}>
            <span>{a.icon}</span><b>{a.name}</b><small>{a.role}</small>
          </div>
        ))}
      </div>
      <p className="sh-msg" aria-live="polite">{step.msg || ' '}</p>
      <p className="pb-note">Step {s + 1} of {STORY.length}: {step.say}</p>
      <div className="pb-row">
        <Btn onClick={() => setS((v) => v - 1)} disabled={s === 0}>‹ Back</Btn>
        {s < STORY.length - 1
          ? <Btn tone="primary" onClick={() => setS((v) => v + 1)}>Next step ›</Btn>
          : <Btn onClick={() => setS(0)}>↺ Play again</Btn>}
      </div>
    </div>
  );
}

/* ---------- 2 · requests and status codes ---------- */
const ASKS = [
  { id: 'ok', button: 'Open a photo', req: 'GET /photos/42', means: 'Give me photo number 42.', code: '200 OK', res: 'Here is the photo 🌄', tone: 'ok' },
  { id: 'new', button: 'Post a new photo', req: 'POST /photos', means: 'Here is a new photo, please save it.', code: '201 Created', res: 'Saved. It is photo number 43.', tone: 'ok' },
  { id: 'gone', button: 'Open a deleted photo', req: 'GET /photos/999', means: 'Give me photo number 999.', code: '404 Not Found', res: 'There is no such photo.', tone: 'warn' },
  { id: 'private', button: 'Open a stranger’s private photo', req: 'GET /photos/7', means: 'Give me photo number 7.', code: '403 Forbidden', res: 'You are not allowed to see this.', tone: 'warn' },
  { id: 'bug', button: 'Ask while the server has a bug', req: 'GET /photos/42', means: 'Give me photo number 42.', code: '500 Internal Server Error', res: 'Something broke on our side.', tone: 'bad' },
];

function RequestDemo() {
  const [a, setA] = useState(ASKS[0]);
  return (
    <div className="pb-demo">
      <div className="pb-row">
        {ASKS.map((x) => <Btn key={x.id} small tone={a.id === x.id ? 'primary' : ''} onClick={() => setA(x)}>{x.button}</Btn>)}
      </div>
      <div className="sh-pair" aria-live="polite">
        <div className="sh-card"><small>📤 Your phone sends</small><code>{a.req}</code><p>{a.means}</p></div>
        <div className={`sh-card ${a.tone}`}><small>📥 The server replies</small><code>{a.code}</code><p>{a.res}</p></div>
      </div>
    </div>
  );
}

/* ---------- 3 · the API menu ---------- */
const MENU_ITEMS = [
  { id: 'list', button: 'See the dishes', req: 'GET /dishes', code: '200 OK', res: 'Dosa, pizza, noodles, salad.' },
  { id: 'order', button: 'Place an order', req: 'POST /orders', code: '201 Created', res: 'Order 57 received.', login: true },
  { id: 'check', button: 'Check my order', req: 'GET /orders/57', code: '200 OK', res: 'Order 57 is being cooked.', login: true },
  { id: 'cash', button: 'Open the cash drawer', req: 'POST /cash-drawer/open', code: '404 Not Found', res: 'That is not on the menu.', missing: true },
];

function ApiDemo() {
  const [pick, setPick] = useState('list');
  const [loggedIn, setLoggedIn] = useState(false);
  const item = MENU_ITEMS.find((m) => m.id === pick);
  const blocked = item.login && !loggedIn;
  const code = blocked ? '401 Unauthorized' : item.code;
  const tone = blocked || item.missing ? 'warn' : 'ok';
  return (
    <div className="pb-demo">
      <p className="sh-label">A food-delivery app. Choose what to ask for:</p>
      <div className="pb-row">
        {MENU_ITEMS.map((m) => <Btn key={m.id} small tone={pick === m.id ? 'primary' : ''} onClick={() => setPick(m.id)}>{m.button}</Btn>)}
      </div>
      <Check label="I am logged in" checked={loggedIn} onChange={setLoggedIn} />
      <div className="sh-pair" aria-live="polite">
        <div className="sh-card"><small>📤 The app asks</small><code>{item.req}</code></div>
        <div className={`sh-card ${tone}`}><small>📥 The server replies</small><code>{code}</code><p>{blocked ? 'Please log in first.' : item.res}</p></div>
      </div>
    </div>
  );
}

/* ---------- 4 · memory versus database ---------- */
const FOOD = ['🍕 pizza', '🍜 noodles', '🥗 salad', '🫓 dosa', '🍔 burger'];

function DatabaseDemo() {
  const [next, setNext] = useState(1);
  const [memory, setMemory] = useState([]);
  const [db, setDb] = useState([]);
  const [note, setNote] = useState('Take a few orders in each place, then restart the server.');
  const add = (set) => {
    set((l) => [...l.slice(-4), `Order ${next}: ${FOOD[next % FOOD.length]}`]);
    setNext((n) => n + 1);
  };
  const restart = () => {
    setNote(memory.length
      ? `Restarted. ${memory.length} order(s) held only in memory are gone. The database still has ${db.length}.`
      : `Restarted. Nothing was held only in memory. The database still has ${db.length}.`);
    setMemory([]);
  };
  const list = (title, items) => (
    <div className="sh-card">
      <small>{title}</small>
      <ul>{items.map((o) => <li key={o}>{o}</li>)}{!items.length && <li className="dim">empty</li>}</ul>
    </div>
  );
  return (
    <div className="pb-demo">
      <div className="pb-row">
        <Btn small onClick={() => add(setMemory)}>＋ Keep an order in memory</Btn>
        <Btn small onClick={() => add(setDb)}>＋ Save an order in the database</Btn>
        <Btn small tone="danger" onClick={restart}>🔁 Restart the server</Btn>
      </div>
      <div className="sh-pair">
        {list('🧠 Server memory', memory)}
        {list('🗄️ Database', db)}
      </div>
      <p className="pb-note" aria-live="polite">{note}</p>
    </div>
  );
}

/* ---------- 5 · the bottleneck ---------- */
// Invented numbers: percent of one server used per 1,000 people, and disk percent per month.
const KINDS = {
  text: { l: '💬 Text chat', cpu: 12, ram: 18, net: 6, disk: 1 },
  photo: { l: '🖼️ Photo editing', cpu: 55, ram: 30, net: 20, disk: 3 },
  video: { l: '🎬 Video watching', cpu: 10, ram: 20, net: 70, disk: 4 },
};

function BottleneckDemo() {
  const [kind, setKind] = useState('text');
  const [users, setUsers] = useState(1000);
  const [months, setMonths] = useState(3);
  const k = KINDS[kind];
  const parts = [
    { name: '👩‍🍳 Processor (CPU)', v: (k.cpu * users) / 1000 },
    { name: '🔪 Memory (RAM)', v: (k.ram * users) / 1000 },
    { name: '🚪 Network', v: (k.net * users) / 1000 },
    { name: '🥫 Storage (disk)', v: k.disk * months },
  ];
  const worst = parts.reduce((a, b) => (b.v > a.v ? b : a));
  return (
    <Demo
      stage={<div className="sh-meters">{parts.map((p) => <Meter key={p.name} value={p.v} max={100} label={p.name} right={`${Math.round(p.v)}% full`} />)}</div>}
      controls={(
        <>
          <Seg label="What the app does" value={kind} onChange={setKind} options={Object.entries(KINDS).map(([v, o]) => ({ v, l: o.l }))} />
          <Slider label="People using it at once" value={users} onChange={setUsers} min={100} max={8000} step={100} fmt={fmtN} />
          <Slider label="Months of uploads kept" value={months} onChange={setMonths} min={1} max={36} />
        </>
      )}
      note={worst.v > 100
        ? `Bottleneck: ${worst.name.slice(worst.name.indexOf(' ') + 1)}. It is over its limit, so everyone slows down.`
        : `Everything still has room. The fullest part is ${worst.name.slice(worst.name.indexOf(' ') + 1)}. These numbers are made up for teaching.`}
    />
  );
}

/* ---------- 6 · up or out ---------- */
const SIZES = { small: { l: 'Small', cap: 500, cost: 70 }, big: { l: 'Big', cap: 1500, cost: 300 } };

function ScaleDemo() {
  const [load, setLoad] = useState(400);
  const [size, setSize] = useState('small');
  const [n, setN] = useState(1);
  const s = SIZES[size];
  const cap = s.cap * n;
  const refused = Math.max(0, load - cap);
  return (
    <Demo
      stage={(
        <div className="sh-fleet">
          {n > 1 && <div className="sh-balancer">🚦 load balancer</div>}
          <div className={size === 'big' ? 'big' : ''}>{Array.from({ length: n }, (_, i) => <span key={i}>🖥️</span>)}</div>
          <Meter value={load} max={cap} label="How busy" right={`${fmtN(load)} of ${fmtN(cap)} rps`} />
        </div>
      )}
      controls={(
        <>
          <Slider label="Requests arriving each second" value={load} onChange={setLoad} min={100} max={4000} step={100} fmt={fmtN} />
          <Seg label="Scale up: server size" value={size} onChange={setSize} options={Object.entries(SIZES).map(([v, o]) => ({ v, l: o.l }))} />
          <Slider label="Scale out: number of servers" value={n} onChange={setN} min={1} max={8} />
        </>
      )}
      stats={(
        <>
          <Stat label="Can answer" value={`${fmtN(cap)} rps`} />
          <Stat label="Turned away" value={`${fmtN(refused)} rps`} tone={refused ? 'bad' : 'ok'} />
          <Stat label="Cost per month" value={money(s.cost * n)} sub="made-up prices" />
        </>
      )}
    />
  );
}

export const BASIC_DEMOS = {
  'client-server': AppStory,
  'requests-responses': RequestDemo,
  api: ApiDemo,
  database: DatabaseDemo,
  'inside-a-server': BottleneckDemo,
  scale: ScaleDemo,
};
