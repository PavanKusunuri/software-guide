import { fmt, lat, ms, pct, tier, tone } from '../../casekit/sim.js';

const src = {
  q3: { label: 'Dropbox: third quarter 2026 results', url: 'https://www.morningstar.com/news/business-wire/20261105521246/dropbox-announces-third-quarter-2026-results' },
  scale: { label: 'Dropbox: scaling to exabytes and beyond (2016)', url: 'https://dropbox.tech/infrastructure/magic-pocket-infrastructure' },
  inside: { label: 'Dropbox: inside the Magic Pocket (2016)', url: 'https://dropbox.tech/infrastructure/inside-the-magic-pocket' },
  sync: { label: 'Dropbox: streaming file synchronization (2014)', url: 'https://dropbox.tech/infrastructure/streaming-file-synchronization' },
  cold: { label: 'Dropbox: Magic Pocket for cold storage (2019)', url: 'https://dropbox.tech/infrastructure/how-we-optimized-magic-pocket-for-cold-storage' },
  outage: { label: 'Dropbox: outage post-mortem (January 2014)', url: 'https://dropbox.tech/infrastructure/outage-post-mortem' },
};

const parts = {
  users: {
    icon: '💻', title: 'Your devices', real: 'an app that watches one folder', level: 'documented', src: ['sync'],
    what: 'The app cuts each file into 4 MB blocks and computes a fingerprint of each. It uploads only the blocks the server does not have.', why: 'Most edits touch a small part of a file, and home upload speeds are slow.',
    scale: 'Every device does its own cutting and hashing, so more users bring more computing power with them.', tradeoff: 'The app must cope with files that change during the upload, and with full disks and sleeping laptops.',
  },
  meta: {
    icon: '🧾', title: 'Metadata servers', real: 'always kept in Dropbox’s own data centres', level: 'documented', src: ['scale', 'sync'],
    what: 'Know which blocks make up each file. They handle “commit this file” and “what changed since I last looked?”.', why: 'File names and versions are tiny, but must be exactly right. File contents are huge, but simple.', scale: 'Add servers, since they keep nothing themselves.', tradeoff: 'Two systems have to agree: a file may only be listed when all its blocks are safely stored.',
  },
  metadb: {
    icon: '🗄️', title: 'Metadata database', real: 'thousands of MySQL databases, as of 2014', level: 'documented', src: ['outage', 'sync'],
    what: 'Holds the Server File Journal: a list of every change in a folder, numbered in order.', why: 'A device remembers the last number it saw and asks for everything after it.', scale: 'Split by folder owner, with one main copy and two replicas each.', tradeoff: 'A folder shared between two owners crosses that split, which needs special care.',
  },
  notify: {
    icon: '🔔', title: 'Notification servers', real: 'idle devices wait on a long poll', level: 'documented', src: ['sync'],
    what: 'Hold one quiet connection per device and say only “something changed, go and ask”.', why: 'Most devices have nothing to sync most of the time.', scale: 'Limited by open connections. Add servers.', tradeoff: 'They never send the change itself. That keeps them simple, but costs one more round trip.',
  },
  blocks: {
    icon: '📦', title: 'Block servers', real: 'receive and send the 4 MB blocks', level: 'documented', src: ['sync'],
    what: 'Take blocks from devices, check their fingerprints and pass them to storage. They also serve downloads.', why: 'Heavy data stays away from the metadata servers, so a big upload cannot slow down file lists.', scale: 'Add servers for more bandwidth.', tradeoff: 'Many small blocks mean more requests, so blocks are sent in batches.',
  },
  storage: {
    icon: '🏛️', title: 'Magic Pocket', real: 'Dropbox’s own storage system; over 1 PB in each storage machine', level: 'documented', src: ['scale', 'inside'],
    what: 'Stores blocks by fingerprint. Blocks are packed into 1 GB buckets and spread over many disks, in at least two regions.', why: 'At this size, owning the hardware was cheaper and could be fitted to one job.', scale: 'Add “cells” of about 50 PB. Each cell runs on its own.', tradeoff: 'You now have to design disks, racks and repairs yourself.',
  },
  others: {
    icon: '📱', title: 'Other devices', real: 'phones, laptops and colleagues', level: 'documented', src: ['sync'],
    what: 'Everybody who shares the folder. They hear about the change, ask for it and download the missing blocks.', why: 'This is the actual product: the same folder everywhere.', scale: 'They can start downloading before the upload is finished, which made big files up to twice as fast.', tradeoff: 'Two people may edit the same file while offline. Dropbox keeps both and marks one as a conflicted copy.',
  },
};

const sim = {
  title: 'Keep every folder the same', lead: 'Sync files, hold on to them forever, and pay for the disks.', first: 'blocks', latencyLimit: 450, baseCost: 20, statusSub: 'Sync across all devices',
  status: { smooth: ['Up to date', '✅'], degraded: ['Syncing slowly', '⏳'], down: ['Sync is failing', '⚠'] },
  load: { icon: '💻', label: 'Devices connected', min: 1e5, max: 1e8, start: 1e6, chips: [1e6, 5e6, 2e7, 1e8] },
  parts: {
    meta: { icon: '🧾', label: 'Metadata', cap: 20e3, unit: 'req/s', cost: 0.8, min: 1, max: 400, start: 4, levers: ['push'], hot: 'The metadata servers are swamped. Most requests only ask “anything new?”' },
    metadb: { icon: '🗄️', label: 'File journal', cap: 8e3, unit: 'q/s', cost: 2, min: 1, max: 300, start: 3, levers: ['push'], hot: 'The file journal is overloaded. Add shards, or stop asking when nothing changed.' },
    notify: { icon: '🔔', label: 'Notifiers', cap: 500e3, unit: 'devices', cost: 0.6, min: 1, max: 350, start: 4, hot: 'No room for more waiting devices. Add notification servers.' },
    blocks: { icon: '📦', label: 'Block servers', cap: 10, unit: 'Gbps', cost: 1, min: 1, max: 900, start: 6, levers: ['delta'], hot: 'Block servers cannot move all this data. Are you sending whole files for small edits?' },
    storage: { icon: '🏛️', label: 'Storage racks', cap: 10, unit: 'PB', cost: 5, min: 1, max: 1000, start: 4, levers: ['cold'], hot: 'The disks are nearly full. Add racks, or store the same data in a smarter way.' },
  },
  nodes: {
    users: { x: 85, y: 240, w: 136, h: 84, icon: '💻', label: 'Your devices' }, meta: { x: 340, y: 90, w: 180, h: 104 }, metadb: { x: 620, y: 90, w: 180, h: 104 }, notify: { x: 670, y: 235, w: 180, h: 104 }, others: { x: 920, y: 240, w: 130, h: 80, icon: '📱', label: 'Others' },
    blocks: { x: 340, y: 390, w: 184, h: 104 }, storage: { x: 640, y: 390, w: 184, h: 104 },
  },
  edges: [
    { from: 'users', to: 'meta', color: '#4cc9f0', label: 'file lists', dx: -34, dy: -18 }, { from: 'meta', to: 'metadb', color: '#b57bff' }, { from: 'metadb', to: 'notify', color: '#f5c542' }, { from: 'notify', to: 'others', color: '#f5c542' },
    { from: 'users', to: 'blocks', color: '#3d8bff', label: 'blocks', dx: -34, dy: 30 }, { from: 'blocks', to: 'storage', color: '#3d8bff' }, { from: 'storage', to: 'others', color: '#2ecc71', label: 'missing blocks', dx: 50, dy: 24 },
  ],
  toggles: [
    { key: 'delta', label: 'Send only missing blocks', hint: 'A small edit no longer uploads the whole file' }, { key: 'push', label: 'Notify instead of polling', hint: 'Devices ask only when something changed' },
    { key: 'geo', label: 'Copy to a second region', hint: 'Survives losing a region; needs twice the disks' }, { key: 'cold', label: 'Fragments instead of full copies', hint: 'Erasure coding: equally safe, far less disk' },
  ],
  events: [
    { key: 'monday', icon: '☕', label: 'Monday, 9 am', text: 'Offices open. Devices wake up and sync everything from the weekend.' }, { key: 'region', icon: '🔌', label: 'A region goes dark', text: 'One whole storage region is unreachable.' },
  ],
  missions: [
    { id: 'b1', title: 'Growing up', load: 5e6, budget: 140, text: '5M devices for under $140/hr.', win: 'Sending less and asking less beat buying more.' },
    { id: 'b2', title: 'Monday morning', load: 2e7, event: 'monday', budget: 520, text: '20M devices. Stay smooth when the offices open, under $520/hr.', win: 'Your blocks and journal had room for the rush.' },
    { id: 'b3', title: 'Lose a region', load: 2e7, event: 'region', budget: 600, text: '20M devices. Lose no file, for under $600/hr.', win: 'A second region, with fragments to keep the bill down. That is Magic Pocket’s own recipe.' },
  ],
  flow(c, ev) {
    const busy = ev === 'monday' ? 1.8 : 1;
    const changes = (c.load / 2000) * busy;
    const asks = c.push ? changes * 6 : c.load / 30;
    const meta = tier(asks + changes * 4, c.meta, 20e3);
    const metadb = tier(meta.served * (c.push ? 0.8 : 0.35), c.metadb, 8e3);
    const notify = tier(c.push ? c.load : 0, c.notify, 500e3);
    const gbps = changes * 0.064 * (c.delta ? 0.25 : 1); // 8 MB files
    const blocks = tier(gbps, c.blocks, 10);
    const logical = c.load * 10e-6; // 10 GB per device, in PB
    const copies = c.geo ? (c.cold ? 1.95 : 4) : c.cold ? 1.3 : 2;
    const storage = tier(logical * copies, c.storage, 10);
    const lost = ev === 'region';
    const safe = lost ? (c.geo ? 1 : 0.5) : 1;
    const metaOk = meta.pass * metadb.pass;
    const move = blocks.pass * safe;
    const ok = Math.min(metaOk, notify.pass, move, storage.pass);
    const latency = lat(25, meta.u) + lat(20, metadb.u) + lat(40, blocks.u) + (lost ? 60 : 0) + (c.cold ? 10 : 0);
    const wait = c.push ? 1 : 15;
    return {
      tiers: { meta, metadb, notify, blocks, storage }, ok, latency,
      note: safe < 1 ? 'Half of the files lived only in the region that went dark. More servers cannot bring them back. A second region would have.' : undefined,
      edges: { 'users-meta': [meta.load, 1 - meta.pass], 'meta-metadb': [metadb.load, 1 - metadb.pass], 'metadb-notify': [c.push ? changes : 0], 'notify-others': [c.push ? changes : 0, 1 - notify.pass], 'users-blocks': [gbps * 10, 1 - blocks.pass], 'blocks-storage': [gbps * 10, 1 - storage.pass], 'storage-others': [gbps * 10, 1 - safe] },
      detail: { users: `${fmt(changes)} edits/s`, others: c.push ? 'told at once' : 'asks every 30 s', notify: c.push ? `${fmt(c.load)} waiting` : 'not used' },
      stats: [
        { label: 'Files reachable', value: pct(Math.min(safe, storage.pass)), color: tone(1 - Math.min(safe, storage.pass), 0.001, 0.05) }, { label: 'Others see a change after', value: `~${wait} s`, color: tone(wait, 2, 30), sub: c.push ? 'told by a notifier' : 'average wait for the next poll' },
        { label: 'Server response', value: ms(latency), color: tone(latency, 250, 450) }, { label: 'Data moving', value: `${fmt(gbps)} Gbps` }, { label: 'Disk used', value: `${fmt(logical * copies)} PB`, sub: `${copies}× the files themselves` },
      ],
    };
  },
};

export default {
  id: 'dropbox', name: 'Dropbox', accent: '#3d8bff', lab: '🧩 Blocks lab', src, parts, sim,
  problem: {
    eyebrow: '📦 File sync at scale', title: 'One folder, the same everywhere', lead: 'It sounds simple: put a file in a folder and it appears on your other devices. Behind it are two very different systems. One tracks tiny facts about files, and the other holds enormous amounts of data that must never be lost.',
    needs: ['Notice a change and copy it to every other device within seconds.', 'Never lose a file, even if disks or whole buildings fail.', 'Work on slow, broken connections, and continue after an interruption.', 'Show the same version of the folder to everybody who shares it.'],
    hard: ['A file’s data and its description are stored apart but must always match.', 'Storage only grows. People rarely delete anything.', 'Most devices are idle, yet each wants to hear about changes at once.', 'Two people can change one file at the same moment.'],
  },
  numbers: [
    { value: '700M+', label: 'registered users', level: 'documented', src: ['q3'] }, { value: '18.2M', label: 'paying users in Q3 2026', level: 'documented', src: ['q3'] },
    { value: '500 PB', label: 'of user data when the move was announced in 2016, up from 40 PB in 2012', level: 'documented', src: ['scale'] }, { value: '90%', label: 'of that data was on Dropbox’s own machines by October 2015', level: 'documented', src: ['scale'] },
    { value: '4 MB', label: 'is the largest size of one block', level: 'documented', src: ['sync', 'inside'] }, { value: '12 nines', label: 'yearly durability Magic Pocket was designed for: over 99.9999999999%', level: 'documented', src: ['scale'] },
    { value: '0.5 Tbps', label: 'was passed while moving data from Amazon to their own racks', level: 'documented', src: ['scale'] }, { value: '90%+', label: 'of file reads are for data uploaded within the last year', level: 'documented', src: ['cold'] },
  ],
  evolution: {
    title: 'From renting disks to designing them', lead: 'Most companies move to the cloud. Dropbox moved its largest system out of it.',
    steps: [
      { when: 'Early years', title: 'Split the problem in two', text: 'Dropbox kept the metadata on its own servers from the beginning, and stored the file contents in Amazon S3.', lesson: 'Rent the part that is standard. Own the part that makes you different.', level: 'documented', src: ['scale'] },
      { when: '2012', title: '40 petabytes', text: 'The amount of data was large enough for a system built for one single job: storing blocks.', lesson: 'Building your own makes sense only at a certain size.', level: 'documented', src: ['scale'] },
      { when: '2014', title: 'Download before the upload ends', text: 'Streaming sync lets other devices fetch blocks while the first device is still uploading. Large files synced up to twice as fast.', lesson: 'Look for steps that wait for each other without a reason.', level: 'documented', src: ['sync'] },
      { when: 'Aug 2014 to Feb 2015', title: 'A quiet rehearsal', text: 'Magic Pocket ran as a silent second copy for six months before it became the main store for any user’s files.', lesson: 'Run new storage next to the old one and compare, for longer than feels necessary.', level: 'documented', src: ['scale'] },
      { when: 'October 2015', title: '90% at home', text: 'Between February and October most of the data was moved, at peak speeds of over half a terabit per second.', lesson: 'Moving data is a project of its own, limited by networks and trucks full of hardware.', level: 'documented', src: ['scale'] },
      { when: '2019', title: 'A cheaper home for old files', text: 'A block that is rarely read is split into two halves plus a parity piece, one in each of three regions. Any two pieces are enough to rebuild it.', lesson: 'Old data is most of the bill and little of the traffic. Treat it differently.', level: 'documented', src: ['cold'] },
    ],
  },
  choices: [
    { q: 'How do you send a changed file?', picked: 'Cut it into 4 MB blocks and send only the ones the server lacks.', instead: 'Uploading the whole file again.', why: 'Saves time, bandwidth and disk, and an interrupted upload can continue.', cost: 'Every file needs a list of its blocks, kept in order.', level: 'documented', src: ['sync'] },
    { q: 'How do you know what changed?', picked: 'A numbered journal for each folder.', instead: 'Comparing full file lists.', why: 'A device that was away for a week asks for “everything after 1,042” and gets a short answer.', cost: 'The journal grows with every change.', level: 'documented', src: ['sync'] },
    { q: 'Full copies or fragments?', picked: 'Copies first, then erasure-coded fragments once the data has settled.', instead: 'Several full copies forever.', why: 'Fragments give the same safety with much less disk.', cost: 'Repairs must read from several machines, and small files have to be packed together first.', level: 'documented', src: ['inside'] },
    { q: 'Cloud or own hardware?', picked: 'Their own, for most of the file contents.', instead: 'Staying completely on S3.', why: 'At this scale, with one very specific use, it gave them better performance and lower cost.', cost: 'Years of work, and a team that knows about disks and racks.', level: 'documented', src: ['scale'] },
  ],
  data: {
    title: 'A small brain and a very large attic', lead: 'The journal is small and precise. The blocks are huge and never change.',
    rows: [
      { what: 'File journal', store: 'MySQL, split into shards', key: 'namespace, journal ID', stale: 'Must be exact', level: 'documented' }, { what: 'Block list of a file', store: 'In the journal entry', key: 'path', stale: 'Must be exact', level: 'documented' },
      { what: 'Block contents', store: 'Magic Pocket', key: 'SHA-256 of the content', stale: 'Impossible: new content, new key', level: 'documented' }, { what: 'Where a block is', store: 'Block index, in MySQL', key: 'block hash', stale: 'Must be exact', level: 'documented' },
    ],
    codeTitle: 'Saving a changed file', codeLevel: 'documented', code: 'device → meta     commit(path, [h1, h2, h9])\nmeta   → device   need_blocks: [h9]\ndevice → blocks   store(h9, 4 MB of data)\ndevice → meta     commit(path, [h1, h2, h9])\nmeta   → device   ok, journal ID 1043\n\nother  → meta     list(since: 1042)\nmeta   → other    1043: path = [h1, h2, h9]\nother  → blocks   retrieve(h9)',
    notes: ['A block’s name is the fingerprint of its content, so the same block always has the same name and is never stored under two.', 'The server refuses the commit until it has every block. A file can therefore never point to missing data.', 'The other device already has h1 and h2, so it downloads a single block.'], src: ['sync'],
  },
  failures: {
    title: 'One outage, and two ways to avoid one', lead: 'Storage companies are judged by what they do not lose.',
    items: [
      { when: '10–12 January 2014', title: 'The upgrade that hit live machines', level: 'documented', src: ['outage'], chain: ['A script was meant to upgrade the system on idle machines only.', 'A small bug made it reinstall some that were in use.', 'Some main databases went down together with their replicas.', 'The files were safe, but the site was down.', 'Most of it was back in about three hours. Restoring large databases from backup took the rest of the weekend.'], lesson: 'A machine should itself refuse a dangerous command while it is doing important work. And practise your restores for speed.' },
      { when: 'By design', title: 'A disk dies, as they do every day', level: 'documented', src: ['inside'], chain: ['The master notices that a storage machine is silent.', 'It waits a little, in case it was only a restart.', 'It closes the affected volumes to new writes.', 'Other machines rebuild the lost pieces, many in parallel.'], lesson: 'At this scale a broken disk is a normal event for software, not an alarm for people.' },
      { when: 'By design', title: 'The coordinator goes away', level: 'documented', src: ['inside'], chain: ['The master of a cell fails.', 'Reads and writes do not pass through it, so they continue.', 'Only repairs and clean-up wait until it is back.'], lesson: 'Keep the coordinator off the path that users’ data takes.' },
    ],
  },
  estimate: {
    lead: 'How much disk do you need to promise “forever”?',
    inputs: [
      { key: 'u', label: 'Users', min: 1e6, max: 1e9, step: 1e6, start: 5e8, show: fmt }, { key: 'g', label: 'Stored per user', min: 0.1, max: 50, step: 0.1, start: 1, show: (x) => `${x.toFixed(1)} GB` },
      { key: 'c', label: 'Copies kept in total', min: 1.3, max: 4, step: 0.1, start: 2, show: (x) => `${x.toFixed(1)}×` }, { key: 'd', label: 'Size of one disk', min: 4, max: 32, step: 2, start: 14, show: (x) => `${x} TB` },
    ],
    rows: (v) => {
      const pb = (v.u * v.g) / 1e6;
      const disks = (pb * v.c * 1000) / v.d;
      return [
        { label: 'What users stored', how: 'users × size', value: `${fmt(pb)} PB` }, { label: 'What you must buy', how: '× copies', value: `${fmt(pb * v.c)} PB` }, { label: 'Disks', how: 'total ÷ disk size', value: fmt(disks) },
        { label: 'Broken disks a day', how: 'if 1.5% fail each year', value: fmt((disks * 0.015) / 365) },
      ];
    },
    takeaway: 'Move “copies” from 4 to 2 and half of your disks disappear. That is why storage engineers care so much about erasure coding.',
  },
  traces: [
    { label: '💾 Save a change', steps: [
      { title: 'Cut and fingerprint', node: 'users', level: 'documented', text: 'The app cuts the file into blocks of up to 4 MB and computes a SHA-256 for each.' }, { title: '“Here is my list”', node: 'meta', level: 'documented', text: 'It sends the list of fingerprints. The server answers with the ones it does not know.' },
      { title: 'Upload what is missing', node: 'blocks', level: 'documented', text: 'Only those blocks travel, several in one batch.' }, { title: 'Store them safely', node: 'storage', level: 'documented', text: 'Each block is written to several disks, and to a second region, normally within a second.' }, { title: 'Make it official', node: 'metadb', level: 'documented', text: 'Now the commit succeeds, and the journal gets a new number.' },
    ] },
    { label: '📱 Another device', steps: [
      { title: 'Waiting quietly', node: 'notify', level: 'documented', text: 'The device has an open request at the notification server. It receives a nudge without any details.' }, { title: 'What is new?', node: 'meta', level: 'documented', text: 'It asks for all journal entries after the last number it saw.' },
      { title: 'Fetch the missing blocks', node: 'storage', level: 'documented', text: 'It downloads only the blocks it does not already have.' }, { title: 'Swap the file', node: 'others', level: 'documented', text: 'The file is rebuilt next to the old one and then moved into place, so you never see half a file.' },
    ] },
  ],
  glossary: [
    ['🧩', 'Block', 'A fixed-size piece of a file, at most 4 MB here.'], ['🫆', 'Content hash', 'A fingerprint computed from the data. The same data always gives the same one.'], ['📓', 'Journal', 'A list of changes that is only ever added to, each with the next number.'],
    ['🧮', 'Erasure coding', 'Splitting data into pieces plus spare pieces, so it can be rebuilt when some are lost.'], ['🛡️', 'Durability', 'The chance that your data still exists. It is not the same as being able to reach it now.'], ['📞', 'Long poll', 'A request the server leaves open until it has something to say.'],
  ],
  quiz: [
    { q: 'You change one sentence in the middle of a 100 MB file, and its length stays the same. How much is uploaded with 4 MB blocks?', options: ['100 MB', 'About 4 MB', 'One sentence', 'Nothing'], answer: 1, why: 'Only the block holding that sentence gets a new fingerprint. Techniques like rsync can reduce this further.' },
    { q: 'Why upload the blocks before committing the file?', options: ['It is faster', 'So the list never points at data that does not exist', 'To save disk', 'Because databases are slow'], answer: 1, why: 'If the order were reversed and the upload failed, other devices would see a file they cannot download.' },
    { q: 'Two halves plus one parity piece are kept in three regions. One region burns down. What happens?', options: ['A third of the files are lost', 'All files are lost', 'Nothing is lost', 'Only new files are lost'], answer: 2, why: 'Any two of the three pieces rebuild the block, and it takes 1.5× the space instead of 2×.' },
    { q: 'A million idle devices ask “anything new?” every 30 seconds. What is a better idea?', options: ['Ask every second', 'Let them wait on an open connection and nudge them', 'Email them', 'Bigger databases'], answer: 1, why: 'Idle devices then cost almost nothing, and changes also arrive sooner.' },
  ],
  notPublic: ['The total amount of data stored today.', 'What it costs to run Magic Pocket.', 'How many files are deduplicated.'],
  assumptions: ['All capacities and prices per server.', 'Each device holds 10 GB and changes an 8 MB file about every half hour.', 'Sending only missing blocks saves 75% of the traffic.', 'The number of copies for each switch: 2, 4, 1.3 or 1.95.'],
};
