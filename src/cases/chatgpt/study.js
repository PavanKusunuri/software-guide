import { fmt, lat, ms, pct, tier, tone } from '../../casekit/sim.js';

const src = {
  pg: { label: 'OpenAI: scaling PostgreSQL to power 800 million ChatGPT users (2026)', url: 'https://openai.com/index/scaling-postgresql/' },
  wau: { label: 'TechCrunch: ChatGPT reaches 900M weekly active users (2026)', url: 'https://techcrunch.com/2026/02/27/chatgpt-reaches-900m-weekly-active-users' },
  dec24: { label: 'OpenAI status: write-up of the 11 December 2024 outage', url: 'https://status.openai.com/incidents/ctrsv3lwd797/write-up' },
  orca: { label: 'Orca: a serving system for generative models (OSDI 2022)', url: 'https://www.usenix.org/conference/osdi22/presentation/yu' },
  vllm: { label: 'vLLM: memory management for LLM serving (SOSP 2023)', url: 'https://arxiv.org/abs/2309.06180' },
  dist: { label: 'DistServe: splitting prefill and decoding (OSDI 2024)', url: 'https://arxiv.org/abs/2401.09670' },
  split: { label: 'Splitwise: phase splitting for LLM inference (ISCA 2024)', url: 'https://www.cs.cmu.edu/~18742/papers/Patel2024.pdf' },
};

const parts = {
  users: {
    icon: '🙋', title: 'People chatting', real: 'over 900 million a week in February 2026', level: 'reported', src: ['wau'],
    what: 'Browsers and phones that send a question and show the answer word by word.', why: 'Showing words as they appear makes a slow answer feel quick.', scale: 'Count messages, but also how long they are. A long document costs far more than “hello”.', tradeoff: 'Each answer keeps a connection busy for many seconds.',
  },
  gateway: {
    icon: '🚪', title: 'API gateway', real: 'internals are not public', level: 'general', src: [],
    what: 'Checks who you are, applies limits, collects the conversation and sends it to a GPU group with room.', why: 'GPUs are too expensive to spend on requests that should be refused.', scale: 'Add servers, since they keep nothing.', tradeoff: 'Limits protect everybody, but the person who hits one is not happy.',
  },
  prefill: {
    icon: '📖', title: 'Reading pods (prefill)', real: 'how ChatGPT splits this work is not public', level: 'general', src: ['dist', 'split'],
    what: 'GPUs that read your whole prompt, in parallel, and work out the first word.', why: 'Reading needs raw computing power. This decides how long you wait for the first word.', scale: 'Add GPUs, or avoid reading the same text twice.', tradeoff: 'If reading and writing share a GPU, one long document makes other answers stutter.',
  },
  decode: {
    icon: '✍️', title: 'Writing pods (decode)', real: 'which serving engine ChatGPT uses is not public', level: 'general', src: ['orca', 'vllm'],
    what: 'GPUs that write the answer one token at a time, for many people at once.', why: 'Each new token depends on the one before it, so an answer cannot be written in parallel.', scale: 'Serve more answers per GPU by batching them well. Memory is the usual limit.', tradeoff: 'Bigger batches are cheaper, but each person’s answer comes a little more slowly.',
  },
  cache: {
    icon: '⚡', title: 'Cache', real: 'in front of PostgreSQL, with cache locking', level: 'documented', src: ['pg'],
    what: 'Keeps often-read rows in memory, such as your account and your recent chats.', why: 'It takes most reads away from the database.', scale: 'Spread the keys over more machines.', tradeoff: 'If it fails, all reads hit the database at once. With locking, only one request per key may go and fetch it.',
  },
  replicas: {
    icon: '📚', title: 'Read replicas', real: 'nearly 50, in several regions', level: 'documented', src: ['pg'],
    what: 'Copies of the main database that answer read queries.', why: 'Chat products read far more than they write.', scale: 'Add replicas, until sending changes to all of them becomes a burden for the primary.', tradeoff: 'They are slightly behind the primary.',
  },
  primary: {
    icon: '👑', title: 'The one primary', real: 'a single Azure PostgreSQL server that takes all writes', level: 'documented', src: ['pg'],
    what: 'The only machine that may change data in this database.', why: 'One writer is simple: no conflicts, and no sharding project across hundreds of parts of the product.', scale: 'It cannot be multiplied. You make it do less.', tradeoff: 'There is a hard ceiling. A hot standby is ready to take over if it fails.',
  },
  shards: {
    icon: '🧱', title: 'Sharded store', real: 'Azure Cosmos DB for new, write-heavy work', level: 'documented', src: ['pg'],
    what: 'A database that spreads writes over many machines.', why: 'New features may not add tables to PostgreSQL. They start here.', scale: 'Add partitions.', tradeoff: 'Queries across partitions are harder, and moving old data takes a long time.',
  },
};

const sim = {
  title: 'Keep the answers flowing', lead: 'Two worlds in one product: expensive GPUs, and one very busy database.', first: 'decode', latencyLimit: 1800, baseCost: 40, statusSub: 'What somebody typing a question notices',
  status: { smooth: ['Answering quickly', '✨'], degraded: ['Slow answers', '⏳'], down: ['At capacity', '⚠'] },
  load: { icon: '🙋', label: 'People chatting now', min: 1e4, max: 3e6, start: 5e4, chips: [5e4, 3e5, 1e6, 3e6] },
  parts: {
    gateway: { icon: '🚪', label: 'Gateways', cap: 1000, unit: 'msg/s', cost: 1, min: 1, max: 150, start: 2, hot: 'The gateways are full. Add servers.' },
    prefill: { icon: '📖', label: 'Reading pods', cap: 500e3, unit: 'tokens/s', cost: 10, min: 1, max: 400, start: 6, levers: ['prefix'], hot: 'Prompts wait to be read, so the first word is late. Add pods, or stop reading the same text again.' },
    decode: { icon: '✍️', label: 'Writing pods', cap: 20e3, unit: 'tokens/s', cost: 10, min: 1, max: 1400, start: 22, levers: ['batch'], hot: 'The writing pods are full, so answers are slow or refused. Add pods, or fill them better.' },
    replicas: { icon: '📚', label: 'Read replicas', cap: 50e3, unit: 'q/s', cost: 3, min: 1, max: 50, start: 2, levers: ['lock'], hot: 'The read replicas are overloaded. Find out why so many reads miss the cache.' },
    primary: { icon: '👑', label: 'Primary', cap: 40e3, unit: 'writes/s', cost: 8, min: 1, max: 1, start: 1, fixed: true, levers: ['shard'], hot: 'There is only one primary, and it cannot take more writes. Move heavy writes somewhere else.' },
  },
  nodes: {
    users: { x: 80, y: 240, w: 132, h: 84, icon: '🙋', label: 'People' }, gateway: { x: 285, y: 240, w: 176, h: 104 }, prefill: { x: 565, y: 85, w: 190, h: 104 }, decode: { x: 860, y: 85, w: 190, h: 104 },
    cache: { x: 560, y: 245, w: 150, h: 76, icon: '⚡', label: 'Cache' }, replicas: { x: 850, y: 245, w: 184, h: 104 }, primary: { x: 560, y: 400, w: 184, h: 104 }, shards: { x: 850, y: 400, w: 164, h: 76, icon: '🧱', label: 'Sharded store' },
  },
  edges: [
    { from: 'users', to: 'gateway', color: '#4cc9f0' }, { from: 'gateway', to: 'prefill', color: '#10c997', label: 'prompt', dx: -26, dy: -12 }, { from: 'prefill', to: 'decode', color: '#10c997' }, { from: 'gateway', to: 'cache', color: '#f5c542', label: 'reads' },
    { from: 'cache', to: 'replicas', color: '#f5c542', label: 'misses' }, { from: 'gateway', to: 'primary', color: '#ff7a8a', label: 'writes', dx: -26, dy: 26 }, { from: 'primary', to: 'shards', color: '#b57bff', label: 'heavy writes' },
  ],
  toggles: [
    { key: 'batch', label: 'Continuous batching', hint: 'A finished answer frees its seat at once' }, { key: 'prefix', label: 'Prompt prefix cache', hint: 'Do not read the same start of a chat again' },
    { key: 'lock', label: 'Cache locking', hint: 'One request refills a missing key; the others wait' }, { key: 'shard', label: 'Move heavy writes to shards', hint: 'Takes 90% of the writes away from the primary' },
  ],
  events: [
    { key: 'viral', icon: '🚀', label: 'A feature goes viral', text: 'Like image generation in 2025: messages rise by a third, and database writes many times over.' }, { key: 'cache', icon: '🧊', label: 'The cache goes cold', text: 'A cache cluster restarts empty. Every read goes looking for the database.' },
  ],
  missions: [
    { id: 'g1', title: 'Tight on GPUs', load: 3e5, budget: 950, text: '300K people chatting for under $950/hr.', win: 'Better batching did the work of dozens of GPUs.' },
    { id: 'g2', title: 'Cold cache', load: 1e6, event: 'cache', text: '1M chatting. Survive an empty cache.', win: 'Locking kept the crowd away from the database.' },
    { id: 'g3', title: 'Going viral', load: 1e6, event: 'viral', text: '1M chatting. Stay up through a viral launch.', win: 'You cannot add a second primary, so you gave it less to do.' },
  ],
  flow(c, ev) {
    const viral = ev === 'viral';
    const msgs = (c.load / 60) * (viral ? 1.3 : 1);
    const gateway = tier(msgs, c.gateway, 1000);
    const m = gateway.served;
    const prefill = tier(m * 2000 * (c.prefix ? 0.3 : 1), c.prefill, 500e3);
    const seat = c.batch ? 50e3 : 20e3;
    const decode = tier(m * prefill.pass * 300, c.decode, seat);
    const reads = m * 150;
    const miss = ev === 'cache' ? (c.lock ? 0.25 : 1) : 0.1;
    const replicas = tier(reads * miss, c.replicas, 50e3);
    const writes = (c.load / 60) * (viral ? 6 : 1);
    const primary = tier(writes * (c.shard ? 0.1 : 1), c.primary, 40e3);
    const gpu = prefill.pass * decode.pass;
    const ok = Math.min(gateway.pass * gpu, replicas.pass, primary.pass);
    const latency = lat(200, prefill.u) + (c.batch ? 60 : 500) + lat(30, replicas.u) + lat(20, gateway.u);
    const speed = Math.min(1, 1.6 - decode.u) * 60;
    return {
      tiers: { gateway, prefill, decode, replicas, primary }, ok, latency,
      edges: { 'users-gateway': [msgs, 1 - gateway.pass], 'gateway-prefill': [m, 1 - prefill.pass], 'prefill-decode': [m * prefill.pass, 1 - decode.pass], 'gateway-cache': [reads], 'cache-replicas': [reads * miss, 1 - replicas.pass], 'gateway-primary': [primary.load, 1 - primary.pass], 'primary-shards': [c.shard ? writes * 0.9 : 0] },
      detail: { users: `${fmt(msgs)} messages/s`, cache: ev === 'cache' ? 'empty!' : '90% found here', shards: c.shard ? `${fmt(writes * 0.9)} writes/s` : 'not used' },
      stats: [
        { label: 'Questions answered', value: pct(gateway.pass * gpu), color: tone(1 - gateway.pass * gpu, 0.01, 0.1) }, { label: 'Wait for the first word', value: ms(latency), color: tone(latency, 1000, 1800) }, { label: 'Writing speed', value: `${Math.max(0, Math.round(speed))} tok/s`, color: tone(60 - speed, 25, 45) },
        { label: 'Tokens written', value: `${fmt(decode.served)}/s` }, { label: 'Database reads', value: `${fmt(replicas.load)}/s`, sub: `of ${fmt(reads)}/s asked` },
      ],
    };
  },
};

export default {
  id: 'chatgpt', name: 'ChatGPT', accent: '#10c997', lab: '🚌 Batching lab', src, parts, sim,
  problem: {
    eyebrow: '✨ AI chat at scale', title: 'Every answer is made to order', lead: 'Netflix can copy a film and hand it out. An AI answer is different: it is computed for one person, one word at a time, on some of the most expensive hardware there is. And behind it stands a very ordinary problem, a busy database.',
    needs: ['Show the first word quickly, then keep a steady pace.', 'Remember every conversation, on all devices.', 'Share scarce GPUs fairly between free users, paying users and companies.', 'Survive launches that bring in millions of people in a few days.'],
    hard: ['Hardly anything can be cached, because nearly every question is new.', 'Nobody knows in advance how long an answer will be.', 'More GPUs cannot simply be switched on when a rush begins.', 'A chat is sent again in full with each message, so long chats cost more and more.'],
  },
  numbers: [
    { value: '900M+', label: 'weekly users in February 2026', level: 'reported', src: ['wau'] }, { value: '1', label: 'primary PostgreSQL server taking all the writes', level: 'documented', src: ['pg'] },
    { value: '~50', label: 'read replicas around the world', level: 'documented', src: ['pg'] }, { value: 'Millions', label: 'of database queries a second', level: 'documented', src: ['pg'] },
    { value: '>10×', label: 'growth in database load in one year', level: 'documented', src: ['pg'] }, { value: '50 → 5 ms', label: 'time to connect, after adding a connection pooler', level: 'documented', src: ['pg'] },
    { value: '100M+', label: 'new users in one week at the image generation launch', level: 'documented', src: ['pg'] }, { value: '2–4×', label: 'more throughput from better memory handling, in the vLLM research', level: 'documented', src: ['vllm'] },
  ],
  evolution: {
    title: 'How serving an AI model became affordable', lead: 'OpenAI says little about its GPU systems. The research is public, though, and it shows the ideas the whole field uses.',
    steps: [
      { when: '2022', title: 'Stop waiting for the slowest answer', text: 'The Orca paper let answers join and leave a batch after every single word. On a model the size of GPT-3 it reported 36.9 times more throughput than the older system it was compared with, at the same delay.', lesson: 'Look at what your expensive machine is waiting for.', level: 'documented', src: ['orca'] },
      { when: '2023', title: 'Borrow an idea from operating systems', text: 'Each answer keeps notes in GPU memory. In earlier systems only 20–38% of that memory held useful data. The vLLM authors split it into small pages, as computers have done with memory for decades.', lesson: 'Old ideas solve new problems.', level: 'documented', src: ['vllm'] },
      { when: '2024', title: 'Reading and writing go separate ways', text: 'Reading a prompt needs computing power, and writing an answer needs fast memory. Researchers showed the benefit of giving each its own GPUs.', lesson: 'Two jobs with different needs should not share one queue.', level: 'documented', src: ['dist', 'split'] },
      { when: 'December 2024', title: 'Four hours offline', text: 'A small monitoring service brought down ChatGPT, the API and Sora. The models were fine, but the clusters around them were not.', lesson: 'The clever part of your system depends on the boring part.', level: 'documented', src: ['dec24'] },
      { when: '2026', title: 'One PostgreSQL for 800 million users', text: 'OpenAI explained how it still runs with one main database: cache more, query less, move heavy writes away, and allow no new tables.', lesson: 'A simple design, looked after with care, can go much further than people expect.', level: 'documented', src: ['pg'] },
    ],
  },
  choices: [
    { q: 'Why not shard the main database?', picked: 'Keep one writer and take work away from it.', instead: 'Splitting PostgreSQL across many machines.', why: 'It would mean changing hundreds of places in the application, and could take months or years. Reads dominate, and replicas handle those.', cost: 'A hard ceiling on writes, and constant discipline. No new tables are allowed.', level: 'documented', src: ['pg'] },
    { q: 'What happens when a popular cache entry disappears?', picked: 'One request gets a lock and refills it. The rest wait.', instead: 'Letting every request ask the database.', why: 'It turns thousands of identical queries into one.', cost: 'The others wait a moment longer.', level: 'documented', src: ['pg'] },
    { q: 'How do you keep one feature from hurting the others?', picked: 'Separate database instances for important and unimportant work.', instead: 'One shared pool.', why: 'A new feature with a bad query then only slows itself down.', cost: 'Some machines are less busy than they could be.', level: 'documented', src: ['pg'] },
    { q: 'How do you share a GPU between many people?', picked: 'Continuous batching: seats are refilled after every token.', instead: 'Fixed groups that start and finish together.', why: 'Answers have very different lengths. In a fixed group, short ones leave empty seats.', cost: 'A more complicated scheduler that has to manage memory carefully.', level: 'general', src: ['orca'] },
  ],
  data: {
    title: 'What has to be remembered', lead: 'The model itself remembers nothing between messages. Everything it seems to know about your chat is stored elsewhere and sent again.',
    rows: [
      { what: 'Accounts and core data', store: 'PostgreSQL, one primary and replicas', key: 'user_id', stale: 'Replicas lag a little', level: 'documented' }, { what: 'New write-heavy features', store: 'Azure Cosmos DB', key: 'partition key', stale: 'Depends on the feature', level: 'documented' },
      { what: 'Often-read rows', store: 'Cache', key: 'row key', stale: 'A short time is fine', level: 'documented' }, { what: 'The model’s notes on a prompt', store: 'GPU memory (KV cache)', key: 'start of the prompt', stale: 'Can be computed again', level: 'general' },
    ],
    codeTitle: 'Refilling the cache with a lock', codeLevel: 'model', code: 'value = cache.get(key)\nif value: return value\n\nif cache.lock(key, seconds=2):\n    value = replica.query(key)   # just one of us\n    cache.set(key, value, ttl=60)\n    cache.unlock(key)\nelse:\n    value = cache.wait_for(key)  # everyone else\nreturn value',
    notes: ['Without the lock, a thousand requests that miss at the same moment send a thousand identical queries.', 'The lock has a time limit, in case the request holding it dies.', 'This is a sketch of the technique OpenAI describes and not its code.'], src: ['pg'],
  },
  failures: {
    title: 'It was not the AI that broke', lead: 'The published failures all come from the systems around the models.',
    items: [
      { when: '11 December 2024', title: 'Monitoring takes down the monitored', level: 'documented', src: ['dec24'], chain: ['A new service to collect system data was rolled out to hundreds of clusters.', 'Every node began making expensive calls to the Kubernetes control plane.', 'The largest clusters were overloaded first.', 'Cached DNS answers hid the problem for about 20 minutes, while the rollout went on.', 'When they expired, services could not find each other.', 'Engineers could not remove the new service, because that needed the control plane.'], lesson: 'Test at real size, roll out slowly, and keep an emergency door that works when the control plane does not.' },
      { when: 'In the past year, as of January 2026', title: 'A launch that was too successful', level: 'documented', src: ['pg'], chain: ['Image generation went viral.', 'Over 100 million people signed up within a week.', 'Database writes suddenly rose more than tenfold.', 'It became the only top-severity PostgreSQL incident in twelve months.'], lesson: 'Success is a load test that you cannot schedule.' },
      { when: 'Before 2026', title: 'The query with twelve joins', level: 'documented', src: ['pg'], chain: ['One expensive query joined 12 tables.', 'Sudden increases in its traffic used up the database’s processors.', 'Everything that shared the database slowed down.', 'The work was moved into the application, and queries like it can now be blocked.'], lesson: 'Know your most expensive query, and be able to switch it off.' },
    ],
  },
  estimate: {
    lead: 'How many GPUs does a chat product need? Use your own guesses, since the real ones are not public.',
    inputs: [
      { key: 'm', label: 'Messages a day', min: 1e7, max: 5e9, step: 1e7, start: 2.5e9, show: fmt }, { key: 'o', label: 'Tokens in an answer', min: 50, max: 2000, step: 50, start: 300, show: fmt },
      { key: 't', label: 'Tokens per second from one GPU', min: 200, max: 20000, step: 200, start: 5000, show: fmt }, { key: 'c', label: 'Cost of one GPU per hour', min: 0.5, max: 10, step: 0.5, start: 2, show: (x) => `$${x.toFixed(2)}` },
    ],
    rows: (v) => {
      const peak = (v.m / 86400) * 2;
      const gpus = Math.ceil((peak * v.o) / v.t);
      return [
        { label: 'Messages at the peak', how: 'daily ÷ 86,400 × 2', value: `${fmt(peak)}/s` }, { label: 'Tokens to write', how: '× answer length', value: `${fmt(peak * v.o)}/s` }, { label: 'GPUs only for writing', how: 'tokens ÷ GPU speed', value: fmt(gpus) },
        { label: 'Cost per 1,000 messages', how: 'GPU cost ÷ messages', value: `$${((gpus * v.c * 24) / (v.m / 1000)).toFixed(3)}` },
      ];
    },
    takeaway: 'Tokens per second from one GPU decides everything. Doubling it with better software is worth as much as buying your whole fleet again.',
  },
  traces: [
    { label: '💬 Ask a question', steps: [
      { title: 'Press Send', node: 'users', level: 'general', text: 'Your message is sent. The connection stays open for the answer.' }, { title: 'Checks and limits', node: 'gateway', level: 'general', text: 'Who are you, and have you reached your limit? Then the earlier messages of the chat are added.' },
      { title: 'Read the prompt', node: 'prefill', level: 'general', text: 'A GPU reads the whole conversation at once. If it has seen the beginning before, it can skip that part.' }, { title: 'Write, one token at a time', node: 'decode', level: 'general', text: 'Your answer takes a seat in a batch with many others. Each new token is sent to you immediately.' }, { title: 'Remember it', node: 'primary', level: 'general', text: 'The conversation is saved, so you can continue on another device.' },
    ] },
    { label: '📖 Open an old chat', steps: [
      { title: 'Ask the cache', node: 'cache', level: 'documented', text: 'Most reads stop here and never reach the database.' }, { title: 'Ask a replica', node: 'replicas', level: 'documented', text: 'On a miss, one request takes the lock and reads from a nearby replica.' }, { title: 'Leave the primary alone', node: 'primary', level: 'documented', text: 'Only reads that belong to a write are sent to the primary.' },
    ] },
  ],
  glossary: [
    ['🔤', 'Token', 'A piece of text, often part of a word. Models read and write tokens.'], ['📖', 'Prefill', 'Reading the whole prompt before the first token is written.'], ['✍️', 'Decode', 'Writing the answer, one token after another.'],
    ['🧠', 'KV cache', 'The model’s working notes about the text so far, kept in GPU memory.'], ['⏱️', 'Time to first token', 'How long you look at an empty screen.'], ['🐘', 'Cache stampede', 'Many requests missing the cache at once and all asking the database.'],
  ],
  quiz: [
    { q: 'In a fixed batch, one answer is 1,000 tokens long and seven are 50. What are the seven seats doing after token 50?', options: ['Starting new answers', 'Nothing, until the long answer ends', 'Speeding up the long answer', 'Reading prompts'], answer: 1, why: 'That waste is exactly what continuous batching removes.' },
    { q: 'Writes to a single primary are near the limit. What does not help?', options: ['Moving a write-heavy feature elsewhere', 'Adding read replicas', 'Writing less often', 'Fixing code that writes the same value twice'], answer: 1, why: 'Replicas only take reads. Each one even gives the primary a little more to do.' },
    { q: 'Why do long conversations cost more per message?', options: ['The answers are better', 'The earlier text has to be read again, unless it is cached', 'They use more disk', 'They need a bigger model'], answer: 1, why: 'The model keeps no memory between messages, so the history is part of each prompt.' },
    { q: 'In December 2024 the rollout looked healthy for a while. Why?', options: ['Monitoring was switched off', 'Cached DNS answers still worked', 'It was night', 'The change was small'], answer: 1, why: 'Caches hide failures until they expire. By then the change had reached everywhere.' },
  ],
  notPublic: ['How many GPUs serve ChatGPT, and where.', 'Which serving software it uses and how it batches.', 'The size of its models.', 'What one answer costs.'],
  assumptions: ['All capacities and prices per server.', 'One message a minute per person, with 2,000 tokens to read and 300 to write.', 'Continuous batching gives 2.5× the throughput, and the prefix cache saves 70% of reading.', '150 database reads and one write per message.'],
};
