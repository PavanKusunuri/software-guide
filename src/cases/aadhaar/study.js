import { fmt, lat, ms, pct, tier, tone } from '../../casekit/sim.js';

const src = {
  arch: { label: 'UIDAI: Aadhaar Technology and Architecture (March 2014)', url: 'https://ia800108.us.archive.org/17/items/Aadhaar-Technology-Architecture/AadhaarTechnologyArchitecture_March2014.pdf' },
  abis: { label: 'Towards billion-scale multi-modal biometric search (2026 paper)', url: 'https://arxiv.org/pdf/2605.07655' },
  live: { label: 'Government of India: about 134 crore Aadhaar holders (March 2026)', url: 'https://www.pib.gov.in/Pressreleaseshare.aspx?PRID=2241778' },
  nov: { label: 'UIDAI: 231 crore authentications in November 2025', url: 'https://uidai.gov.in/images/UIDAI_records_231_crore_Aadhaar_authentication_transactions_in_November_2025.pdf' },
  down: { label: 'Biometric Update: Aadhaar uptime in 2023', url: 'https://www.biometricupdate.com/202311/uidai-defends-aadhaar-authentication-uptime-as-system-passes-100b-transactions' },
};

const parts = {
  users: {
    icon: '🧑‍🤝‍🧑', title: 'Residents', real: 'about 1.34 billion people with a live number', level: 'documented', src: ['live'],
    what: 'They enrol once. After that they prove who they are at a bank, a ration shop or on a phone, again and again.', why: 'Two very different jobs hide behind one number: “Is this person new?” and “Is this person who they say?”', scale: 'Enrolments are now few. Checks keep growing.', tradeoff: 'For many people a failed check means no food or no pension today, so an error is never only a statistic.',
  },
  auth: {
    icon: '🔐', title: 'Authentication', real: 'tested for 100 million checks in 10 hours', level: 'documented', src: ['arch'],
    what: 'Gets a number together with a fingerprint, iris, face or one-time code, and answers only yes or no.', why: 'The shop needs to know that it is you. It does not need your data.', scale: 'Servers keep no state and run in two data centres at the same time.', tradeoff: 'Everything is encrypted and signed, which costs time on every request.',
  },
  store: {
    icon: '🧬', title: 'Template store', real: 'HBase, built for more than 100 million reads a day', level: 'documented', src: ['arch'],
    what: 'Keeps a compact description of each person’s biometrics, found by Aadhaar number.', why: 'To check one person you need one record, not a search.', scale: 'Spread by number over many machines. Any one lookup touches only one of them.', tradeoff: 'It needs its own copy of the data, prepared in advance.',
  },
  sms: {
    icon: '💬', title: 'One-time codes', real: 'sent by SMS to the registered phone', level: 'documented', src: ['arch', 'live'],
    what: 'Sends a short code, then checks that you typed it.', why: 'It works without a fingerprint reader.', scale: 'Use several phone companies.', tradeoff: 'The delivery is in the hands of the phone network, and people change their numbers.',
  },
  packets: {
    icon: '📦', title: 'Enrolment packets', real: 'encrypted files of 3 to 5 MB', level: 'documented', src: ['arch'],
    what: 'Photo, ten fingerprints, two irises and basic details, locked on the enrolment laptop and sent when there is a connection.', why: 'Enrolment had to work in villages with no internet.', scale: 'Packets wait in queues. Nobody stands and waits for the answer.', tradeoff: 'The new number arrives days later, not at once.',
  },
  match: {
    icon: '🔎', title: 'Duplicate search', real: 'three systems from different vendors, sharing the work', level: 'documented', src: ['arch', 'abis'],
    what: 'Compares each new person with everybody who is already enrolled.', why: 'One person must get only one number.', scale: 'Cut the gallery into slices, keep each slice in memory, search all slices side by side and combine the answers.', tradeoff: 'Every new person makes the next search longer. The slowest slice decides when you finish.',
  },
  humans: {
    icon: '🧑‍⚖️', title: 'Human reviewers', real: 'called manual adjudication', level: 'documented', src: ['arch'],
    what: 'Look at the unclear cases and decide.', why: 'A machine must not refuse somebody an identity because two fingers look alike.', scale: 'Better matching sends them fewer cases. Hiring is the slow way.', tradeoff: 'People are careful but slow, so only a small share may reach them.',
  },
  master: {
    icon: '🗄️', title: 'Aadhaar master', real: 'MySQL, split into 100 parts by the first two digits', level: 'documented', src: ['arch'],
    what: 'The official record that belongs to each number.', why: 'Every other store can be rebuilt from this one and the archive.', scale: 'The number itself says which part to ask, so no index is needed. Photos are split 16 ways more.', tradeoff: 'Questions that are not about one number are difficult. Those go to another system.',
  },
};

const PER_SERVER = 40e6; // records that fit in one 8-GPU server, from the 2026 paper
const SPEED = 4e9; // comparisons a second on that server: 100 searches of 40M

const sim = {
  title: 'One person, one number', lead: 'The right side answers “Is it you?” in a moment. The bottom answers “Have we seen you before?” against everybody.', first: 'match', latencyLimit: 500, baseCost: 40, statusSub: 'What people at the counter see',
  status: { smooth: ['Yes or no, in a moment', '✅'], degraded: ['Something is waiting', '⏳'], down: ['People are turned away', '⚠'] },
  load: { icon: '🔐', label: 'Checks per second', min: 200, max: 12000, start: 1000, chips: [1000, 1800, 5000, 10000] },
  knobs: [
    { key: 'people', icon: '👥', label: 'People already enrolled', min: 5e7, max: 1.4e9, step: 5e7, start: 2e8, hint: 'Each new person is compared with all of them' }, { key: 'enrol', icon: '📦', label: 'New enrolments a day', min: 1e4, max: 1.5e6, step: 1e4, start: 1e5, hint: 'The peak was more than 1 million a day' },
  ],
  parts: {
    auth: { icon: '🔐', label: 'Authentication', cap: 400, unit: 'checks/s', cost: 1.5, min: 1, max: 120, start: 5, levers: ['best'], hot: 'The authentication servers are full. People stand at counters and wait.' },
    store: { icon: '🧬', label: 'Template store', cap: 1000, unit: 'reads/s', cost: 2, min: 2, max: 80, start: 3, levers: ['best'], hot: 'The template store cannot find records fast enough.' },
    sms: { icon: '💬', label: 'SMS channels', more: 'Add channels', cap: 200, unit: 'codes/s', cost: 1, min: 1, max: 80, start: 3, levers: ['modes'], hot: 'One-time codes are arriving late or not at all.' },
    match: { icon: '🔎', label: 'Search servers', cap: PER_SERVER, unit: 'records', cost: 30, min: 1, max: 80, start: 8, hot: 'The gallery does not fit. Every record must be in memory on some server, or the search is not complete.' },
    humans: { icon: '🧑‍⚖️', label: 'Review teams', more: 'Add teams', cap: 1000, unit: 'cases/day', cost: 15, min: 1, max: 100, start: 6, levers: ['fuse'], hot: 'Too many unclear cases for the reviewers. New people wait weeks for a number.' },
  },
  nodes: {
    users: { x: 82, y: 245, w: 140, h: 84, icon: '🧑‍🤝‍🧑', label: 'Residents' }, auth: { x: 340, y: 90, w: 188, h: 104 }, store: { x: 620, y: 80, w: 184, h: 104, label: 'Templates' }, sms: { x: 620, y: 232, w: 184, h: 104 }, master: { x: 890, y: 180, w: 164, h: 76, icon: '🗄️', label: 'Aadhaar master' },
    packets: { x: 330, y: 400, w: 160, h: 76, icon: '📦', label: 'Packets' }, match: { x: 610, y: 400, w: 200, h: 104, label: 'Search' }, humans: { x: 890, y: 400, w: 188, h: 104 },
  },
  edges: [
    { from: 'users', to: 'auth', color: '#4cc9f0', label: 'is it me?', dx: -36 }, { from: 'auth', to: 'store', color: '#4cc9f0' }, { from: 'auth', to: 'sms', color: '#2ecc71', label: 'codes', dx: -8, dy: 22 }, { from: 'users', to: 'packets', color: '#ff9e3d', label: 'enrol once', dx: -40, dy: 10 },
    { from: 'packets', to: 'match', color: '#ff9e3d' }, { from: 'match', to: 'humans', color: '#f5c542', label: 'not sure', dy: -16 }, { from: 'humans', to: 'master', color: '#b57bff', label: 'new number', dx: 48 },
  ],
  toggles: [
    { key: 'fuse', label: 'Fingers, irises and face together', hint: 'Far fewer false alarms than fingers alone' }, { key: 'modes', label: 'Offer another way', hint: 'If the code or the finger fails, try the face' }, { key: 'best', label: 'Use each person’s best finger', hint: 'Fewer second and third attempts' },
  ],
  events: [
    { key: 'ration', icon: '🌾', label: 'Ration day', text: 'The first days of the month: two and a half times more checks at shops.' }, { key: 'sms', icon: '📵', label: 'SMS networks are slow', text: 'Seven out of ten codes arrive too late.' }, { key: 'camp', icon: '⛺', label: 'Enrolment camps', text: 'Four times more new people for some weeks.' },
  ],
  missions: [
    { id: 'aa1', title: 'Ration day', load: 8000, event: 'ration', budget: 620, text: '8,000 checks a second, times 2.5, under $620/hr.', win: 'Nobody went home without food.' },
    { id: 'aa2', title: 'The peak years', load: 1000, set: { people: 6e8, enrol: 1e6 }, budget: 950, text: '600M enrolled and 1M new every day, under $950/hr.', win: 'About 600 trillion comparisons a day, as in 2014.' },
    { id: 'aa3', title: 'No signal', load: 1800, set: { people: 1.3e9 }, event: 'sms', budget: 1950, text: '1.3B people, and codes do not arrive. Under $1,950/hr.', win: 'A second way in is worth more than a faster first one.' },
  ],
  flow(c, ev) {
    const checks = c.load * (ev === 'ration' ? 2.5 : 1);
    const tries = c.best ? 1.08 : 1.3; // attempts for each check
    const auth = tier(checks * tries, c.auth, 400);
    const codeShare = 0.2;
    const codes = checks * codeShare * auth.pass;
    const sms = tier(codes, c.sms, 200);
    const codeOk = sms.pass * (ev === 'sms' ? 0.3 : 1);
    const moved = c.modes ? codes * (1 - codeOk) : 0; // people who try face or finger instead
    const store = tier(checks * (1 - codeShare) * tries * auth.pass + moved, c.store, 1000);
    const bio = store.pass * (c.modes ? 0.998 : 0.993);
    const codeFinal = c.modes ? codeOk + (1 - codeOk) * bio : codeOk;
    const ok = auth.pass * ((1 - codeShare) * bio + codeShare * codeFinal);

    const enrol = c.enrol * (ev === 'camp' ? 4 : 1);
    const perSec = (enrol * c.people) / 86400;
    const space = c.people / PER_SERVER;
    const fast = perSec / SPEED;
    // A server needs room for its slice, and speed for the searches. The larger need decides. Slices may be 85% full.
    const need = Math.max(space * 0.7, fast);
    const u = need / c.match;
    const match = { load: Math.max(c.people, fast * PER_SERVER), total: c.match * PER_SERVER / 0.7, u, pass: Math.min(1, 1 / u), served: 0, why: fast > space * 0.7 ? 'The gallery fits, but there are more searches than the servers can finish in a day.' : undefined };
    const unclear = enrol * match.pass * (c.fuse ? 0.005 : 0.03);
    const humans = tier(unclear, c.humans, 1000);
    const wait = 1 / (match.pass * humans.pass);
    const latency = lat(60, auth.u) + lat(40, store.u) + 40;
    const behind = match.pass < 1 || humans.pass < 1;
    return {
      tiers: { auth, store, sms, match, humans }, ok, latency, degraded: behind,
      note: behind ? 'Checks at the counter still work. Enrolment runs behind queues, so only new people wait.' : ev === 'sms' && !c.modes ? 'Everything of yours is healthy. The codes are lost in somebody else’s network.' : undefined,
      edges: { 'users-auth': [checks * tries, 1 - auth.pass], 'auth-store': [store.load, 1 - store.pass], 'auth-sms': [codes, 1 - codeOk], 'users-packets': [enrol / 100], 'packets-match': [enrol / 100, 1 - match.pass], 'match-humans': [unclear, 1 - humans.pass], 'humans-master': [(enrol * match.pass) / 100] },
      detail: { users: `${fmt(c.people)} enrolled`, packets: behind ? 'queue is growing' : `${fmt(enrol)} a day`, match: `${fmt(c.people)} records`, humans: `${fmt(unclear)} / ${fmt(humans.total)} a day`, master: '100 parts' },
      stats: [
        { label: 'Checks answered', value: pct(ok), color: tone(1 - ok, 0.01, 0.1) }, { label: 'Answer time', value: ms(latency), color: tone(latency, 250, 500) }, { label: 'Comparisons a day', value: fmt(enrol * c.people) },
        { label: 'Search servers for space', value: fmt(Math.ceil(space * 0.7)) }, { label: 'Search servers for speed', value: fmt(Math.ceil(fast)) }, { label: 'Enrolment queue', value: behind ? (wait > 50 ? 'growing fast' : `${wait.toFixed(1)}× too much`) : 'empty', color: behind ? '#ff3b4e' : '#2ecc71' },
      ],
    };
  },
};

export default {
  id: 'aadhaar', name: 'Aadhaar', accent: '#e8a33d', lab: '🔎 False match lab', src, parts, sim,
  problem: {
    eyebrow: '🪪 National identity', title: 'Have we seen this person before?', lead: 'Checking that you are you is one comparison. Checking that nobody has enrolled twice means comparing each new person with more than a billion others, and almost never being wrong.',
    needs: ['Give each resident one number, and only one.', 'Answer “yes” or “no” to billions of checks a month, in under a second.', 'Work for people with worn fingerprints, old phones or no signal.', 'Keep very private data safe, and give away as little as possible.'],
    hard: ['The search grows with every person you add.', 'A tiny error rate, multiplied by a billion, is a large number.', 'Nobody had done this for over a billion people before.', 'A mistake can cost somebody food, a pension or a bank account.'],
  },
  numbers: [
    { value: '~1.34B', label: 'people with a live number, March 2026', level: 'documented', src: ['live'] }, { value: '170B+', label: 'checks completed since the start', level: 'documented', src: ['live'] },
    { value: '2.31B', label: 'checks in November 2025, a month', level: 'documented', src: ['nov'] }, { value: '1M+', label: 'enrolments a day in the peak years', level: 'documented', src: ['arch', 'abis'] },
    { value: '600T', label: 'biometric comparisons a day in 2014', level: 'documented', src: ['arch'] }, { value: '3', label: 'competing search systems, used together', level: 'documented', src: ['arch'] },
    { value: '40M', label: 'people that fit in the memory of one 8-GPU server (2026 research system)', level: 'documented', src: ['abis'] }, { value: '54 h 33 min', label: 'of disturbances between January and September 2023', level: 'reported', src: ['down'] },
  ],
  evolution: {
    title: 'From an untested idea to 77 million checks a day', lead: 'First the hard job was enrolling people. Now it is answering them.',
    steps: [
      { when: '2009–2010', title: 'Can this work at all?', text: 'A committee expects only about 95% accuracy from ten fingerprints and a face among 1.2 billion people. A trial shows that adding irises makes errors about ten times rarer.', lesson: 'Test the riskiest assumption first, with real people.', level: 'documented', src: ['arch'] },
      { when: '2010', title: 'Three vendors, not one', text: 'Three separate search systems are bought. They compete: the more accurate and faster ones get more of the work.', lesson: 'If nobody has done it before, do not bet on one supplier.', level: 'documented', src: ['arch'] },
      { when: '2014', title: '600 million in four years', text: 'The system handles a million new people a day with open-source tools: MySQL, HBase, HDFS and RabbitMQ on ordinary servers.', lesson: 'Standard parts, split well, go a very long way.', level: 'documented', src: ['arch'] },
      { when: '2023', title: 'Trouble at the counter', text: 'Disturbances add up to 54 hours and 33 minutes in nine months, some of them late SMS codes. The government says this is 99.15% uptime, and that other methods still worked.', lesson: '99% sounds good until you count the people in the queue.', level: 'reported', src: ['down'] },
      { when: '2025', title: 'The face becomes normal', text: 'In November people use their face for 283 million checks, up from 120 million a year earlier. Any phone camera will do.', lesson: 'More ways to succeed make a system more reliable.', level: 'documented', src: ['nov'] },
      { when: '2026', title: 'A search engine built from open models', text: 'Researchers publish a system based on open models. In a test with 20 million people it met the accuracy targets set for the commercial products.', lesson: 'What needed special vendors ten years ago may now fit in your own hands.', level: 'documented', src: ['abis'] },
    ],
  },
  choices: [
    { q: 'What does a check answer?', picked: 'Only yes or no.', instead: 'Sending the person’s details to whoever asks.', why: 'What you never send cannot be stolen from the shop.', cost: 'Services that need details must use a separate step, with permission.', level: 'documented', src: ['arch', 'live'] },
    { q: 'Which part of the body?', picked: 'Ten fingers, two irises and the face.', instead: 'Fingerprints alone.', why: 'Hard work wears fingerprints away. Together, the three make errors far rarer.', cost: 'More equipment, larger files and longer enrolment.', level: 'documented', src: ['arch', 'abis'] },
    { q: 'What if the machine says “duplicate”?', picked: 'Ask a second system, and then a person.', instead: 'Refusing at once.', why: 'A false alarm would leave a real person without a number.', cost: 'More work, and slower answers for these people.', level: 'documented', src: ['arch'] },
    { q: 'How do you store a billion records?', picked: 'The first two digits of the number choose one of 100 databases.', instead: 'One very large database.', why: 'Aadhaar numbers are random, so all parts grow evenly, and the number itself tells you where to look.', cost: 'Questions across all parts need another system.', level: 'documented', src: ['arch'] },
  ],
  data: {
    title: 'The same person in four stores', lead: 'Each question gets a store that is shaped for it. The master record stays simple.',
    rows: [
      { what: 'Official record', store: 'MySQL, 100 parts', key: 'first 2 digits of the number', stale: 'Never', level: 'documented' }, { what: 'Templates for checks', store: 'HBase', key: 'Aadhaar number', stale: 'Updated after each change', level: 'documented' }, { what: 'Gallery for searches', store: 'Memory of the search servers', key: 'slice of people', stale: 'New people are added after enrolment', level: 'documented' },
      { what: 'Original packets', store: 'Encrypted file archive', key: 'enrolment ID', stale: 'Kept forever', level: 'documented' }, { what: 'Work waiting to be done', store: 'RabbitMQ', key: 'stage', stale: 'Minutes to days', level: 'documented' },
    ],
    codeTitle: 'Two questions, two costs', codeLevel: 'model',
    code: '# Is it you?  One lookup, one comparison.\ndef verify(number, finger):\n    return similar(templates[number], finger)\n\n# Are you new?  Compare with everybody.\ndef is_new(person):\n    hits = parallel(s.search(person) for s in slices)\n    best = max(hits)\n    if best < LOW:  return "new"\n    if best > HIGH: return "ask a second system"\n    return "ask a human"',
    notes: ['verify() takes the same time for a thousand people and for a billion.', 'is_new() grows with every person enrolled. Slices let many machines share the work, but the work does not disappear.', 'LOW and HIGH are choices: move them, and you exchange one kind of mistake for the other.'], src: ['arch', 'abis'],
  },
  failures: {
    title: 'When the answer is wrong, or missing', lead: 'In an identity system there are two ways to be wrong, and both hurt.',
    items: [
      { when: 'January–September 2023', title: 'Hours without an answer', level: 'reported', src: ['down'], chain: ['Codes by SMS arrive late, and checks fail now and then.', 'It adds up to 54 hours and 33 minutes in nine months.', 'Shops and offices cannot serve some people.', 'Users with a second method could still get through.'], lesson: 'Count failures in people and not only in percent. And always offer a second way.' },
      { when: 'Every day', title: 'Fingers that do not scan', level: 'documented', src: ['abis'], chain: ['A farmer’s fingerprints are worn smooth.', 'The scanner cannot match them, although the person is right.', 'They try again, then another finger.', 'A second matching model, described in 2026, cut failed fingerprint checks by roughly half.'], lesson: 'An average hides who is failing. Here it is mostly older people and people who work with their hands.' },
      { when: 'Design case', title: 'The false duplicate', level: 'documented', src: ['arch'], chain: ['A new person looks similar to somebody already enrolled.', 'One system raises an alarm.', 'The other systems check the same pair.', 'If they do not clearly agree, a person looks at the case.'], lesson: 'Give the hardest and rarest decisions to people, and design so that they stay rare.' },
    ],
  },
  estimate: {
    lead: 'Work out the search yourself. Move the first slider and see why the last people were the most expensive to enrol.',
    inputs: [
      { key: 'g', label: 'People already enrolled', min: 1e7, max: 1.5e9, step: 1e7, start: 6e8, show: fmt }, { key: 'n', label: 'New people a day', min: 1e4, max: 1.5e6, step: 1e4, start: 1e6, show: fmt },
      { key: 'b', label: 'Size of one template', min: 1, max: 50, step: 0.5, start: 13.5, show: (x) => `${x} KB` }, { key: 'm', label: 'Memory of one server', min: 64, max: 2048, step: 64, start: 640, show: (x) => `${x} GB` },
    ],
    rows: (v) => [
      { label: 'Comparisons a day', how: 'new × enrolled', value: fmt(v.g * v.n) }, { label: 'Comparisons a second', how: '÷ 86,400', value: fmt((v.g * v.n) / 86400) },
      { label: 'Gallery in memory', how: 'enrolled × template size', value: `${fmt((v.g * v.b) / 1e9)} TB` }, { label: 'Servers just to hold it', how: 'gallery ÷ memory ÷ 0.85', value: fmt(Math.ceil((v.g * v.b) / 1e6 / v.m / 0.85)) },
    ],
    takeaway: 'Checks grow with the number of visits. Searches grow with visits × people. Always ask which of the two you are building.',
  },
  traces: [
    { label: '🌾 Collect rations', steps: [
      { title: 'Finger on the reader', node: 'users', level: 'documented', text: 'The device encrypts the print at once. The shop never sees it.' }, { title: 'Check the request', node: 'auth', level: 'documented', text: 'Is this shop’s agency allowed to ask? Is the signature correct? Only then does the check begin.' },
      { title: 'One record', node: 'store', level: 'documented', text: 'The number leads straight to one template, and the two prints are compared.' }, { title: 'Yes', node: 'users', level: 'documented', text: 'The answer is a signed yes or no. Nothing else goes back.' },
    ] },
    { label: '🆕 Enrol a new person', steps: [
      { title: 'Collect and lock', node: 'packets', level: 'documented', text: 'Fingers, irises, face and details are encrypted on the laptop. It can be sent later, when there is a connection.' }, { title: 'Search everybody', node: 'match', level: 'documented', text: 'The packet moves through queues to the search systems, which look for the same person among all others.' },
      { title: 'If unsure, ask a person', node: 'humans', level: 'documented', text: 'Only unclear cases stop here.' }, { title: 'Give a number', node: 'master', level: 'documented', text: 'Only now does the person get a number: 11 random digits and one check digit. The record is saved in one of the 100 parts.' },
    ] },
  ],
  glossary: [
    ['1️⃣', '1:1 check', 'Comparing you with one record. Also called verification.'], ['🔎', '1:N search', 'Comparing you with everybody. Also called identification.'], ['🧬', 'Template', 'A short list of numbers that describes a fingerprint, iris or face.'],
    ['🚨', 'False positive', 'The system says two people are the same, and they are not.'], ['🫥', 'False negative', 'The system misses that two records belong to the same person.'], ['🧩', 'Fusion', 'Combining several weak signals into one strong one.'], ['🚉', 'Staged pipeline', 'Work moves through steps with a queue before each one, so a slow step does not stop the others.'],
  ],
  quiz: [
    { q: 'The number of enrolled people doubles. What happens to the time for one yes/no check?', options: ['It doubles', 'Almost nothing', 'It becomes four times longer', 'It halves'], answer: 1, why: 'The number points to one record. Only the duplicate search has to look at everybody.' },
    { q: 'A matcher is wrong once in 100 million comparisons. You search 1 billion people. How many false alarms do you expect for each search?', options: ['0', '0.01', '1', '10'], answer: 3, why: '1 billion ÷ 100 million = 10. An error rate that sounds perfect is not good enough at this size.' },
    { q: 'Why run enrolment through queues and checks directly?', options: ['Queues are more modern', 'Nobody waits at the counter for an enrolment, but somebody does for a check', 'Checks are larger', 'To save electricity'], answer: 1, why: 'Separate the two and a slow search can never delay somebody who is buying food.' },
    { q: 'Why can the first two digits of an Aadhaar number choose the database?', options: ['They show the state', 'Numbers are random, so the parts stay equally full', 'They show the age', 'It is required by law'], answer: 1, why: 'If the digits had a meaning, such as a state, some parts would be much larger than others.' },
  ],
  notPublic: ['How many servers run the system today.', 'What the search costs, and how the three vendors share the work.', 'How often genuine people are refused, by group.', 'How far today’s system differs from the 2014 paper, which most of this page relies on.'],
  assumptions: ['Every price, and every capacity except two: 40 million records and 100 searches a second for each 8-GPU server come from the 2026 paper.', 'A fifth of checks use SMS codes. 1.3 attempts for each check, or 1.08 with the best finger.', '3% of new people need a human review with fingers alone, and 0.5% with everything combined.', 'With slow SMS networks, 30% of codes arrive in time.'],
};
