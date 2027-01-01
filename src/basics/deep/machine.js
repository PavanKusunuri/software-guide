/* Lessons 4–7: inside the computer. */
import { N } from '../../aws/content/helpers.js';

const STRACE = `openat(AT_FDCWD, "config.json", O_RDONLY) = 3
read(3, "{\\"port\\": 8080}\\n", 4096)       = 15
close(3)                                  = 0`;

const RACE_BAD = `const row = await db.one('SELECT stock FROM tickets WHERE id = 7');
if (row.stock > 0) {
  await db.run('UPDATE tickets SET stock = $1 WHERE id = 7', [row.stock - 1]);
  await confirm(user);
}`;

const RACE_GOOD = `const result = await db.run(
  'UPDATE tickets SET stock = stock - 1 WHERE id = 7 AND stock > 0'
);
if (result.rowCount === 1) await confirm(user);
else await sayItIsSoldOut(user);`;

const hardware = {
  watch: [
    {
      title: 'Where one slow request spends its time',
      intro: 'A user in Mumbai opens a report. Same code both times. The figures are typical, not exact.',
      modes: [
        {
          id: 'without', label: '🐢 Far away, from disk',
          scene: {
            nodes: [N('u', 0, 1, '🧑', 'User', 'in Mumbai'), N('s', 1.5, 1, '🖥️', 'Server', 'in Virginia'), N('m', 3, 0, '⚡', 'Memory', 'fast, small'), N('d', 3, 2, '💽', 'Disk (SSD)', 'big, slower')],
            steps: [
              { say: 'The server is in Virginia. Just getting there and back takes about 200 ms.', go: [['u', 's', 'request', 'warn']], set: { s: 'hot' } },
              { say: 'The data is not in memory, so the database reads 1,000 scattered pages from disk, one after another: about 100 ms.', go: [['s', 'd', '×1,000 reads', 'warn', 0], ['d', 's', 'pages', 'info', 1]], set: { d: 'warn' } },
              { say: 'The processor’s own work, adding up the result, takes 5 ms.', set: { s: { s: 'hot', sub: 'CPU: 5 ms' } } },
              { say: 'About 305 ms in total. A processor twice as fast would save 2.5 ms of it.', go: [['s', 'u', '~305 ms', 'bad']], set: { u: 'bad' } },
            ],
          },
        },
        {
          id: 'with', label: '⚡ Nearby, from memory',
          scene: {
            nodes: [N('u', 0, 1, '🧑', 'User', 'in Mumbai'), N('s', 1.5, 1, '🖥️', 'Server', 'in Mumbai'), N('m', 3, 0, '⚡', 'Memory', 'fast, small'), N('d', 3, 2, '💽', 'Disk (SSD)', 'big, slower')],
            steps: [
              { say: 'Put the server in Mumbai: there and back is about 20 ms.', go: [['u', 's', 'request', 'ok']] },
              { say: 'The popular data already sits in memory. Reading it takes well under 1 ms.', go: [['s', 'm', 'read', 'ok', 0], ['m', 's', 'data', 'ok', 1]], set: { m: 'ok', d: { s: 'off', sub: 'not needed' } } },
              { say: 'The same 5 ms of processor work.', set: { s: { s: 'hot', sub: 'CPU: 5 ms' } } },
              { say: 'About 26 ms. No bigger machine was needed, just less distance and less disk.', go: [['s', 'u', '~26 ms', 'ok']], set: { u: 'ok', s: 'ok' } },
            ],
          },
        },
      ],
    },
  ],
  more: [
    {
      h: 'Which one is full? How to tell',
      table: {
        head: ['Resource', 'What you notice', 'Look with', 'Usual fixes'],
        rows: [
          ['CPU', 'Everything slows together', '`top`, a profiler', 'Cheaper code; more cores or servers'],
          ['Memory', 'The process is killed, or swaps to a crawl', '`free -h`, restart counts', 'Fix leaks, stream big files, add RAM'],
          ['Disk', 'Writes fail, or requests wait on reads', '`df -h`, `iostat -x`', 'Rotate logs, add an index, faster disk'],
          ['Network', 'Slow for far users or large replies', 'Browser Network tab', 'CDN, compression, fewer round trips'],
        ],
      },
    },
    {
      h: 'Do not load what you can stream',
      code: {
        title: 'Counting lines in a large log', lang: 'js', src: `// the whole file sits in memory, then a second copy as an array of lines
const text = await fs.promises.readFile('events.log', 'utf8');
for (const line of text.split('\\n')) count(line);

// one small chunk at a time: memory use stays flat however big the file is
const lines = readline.createInterface({ input: fs.createReadStream('events.log') });
for await (const line of lines) count(line);`,
      },
    },
  ],
  mistakes: [
    ['Buying processors for an app that is waiting', 'If requests spend their time on the database, more CPU changes nothing. Measure first.'],
    ['Loading "all of them" into memory', 'It works with test data and dies in production. Page through results or stream them.'],
    ['Logging until the disk is full', 'A full disk stops databases and apps in strange ways. Rotate and delete old logs.'],
  ],
  asked: [
    ['CPU-bound or I/O-bound: how do you tell, and why care?', 'Look at processor use while it is slow. Near 100% means CPU-bound: faster code or more cores help. Low use with slow responses means waiting on disk, network or a database: concurrency, caching and faster queries help.'],
    ['Why does caching work so well?', 'Most requests want a small part of the data. Keeping that part in memory avoids the slow trip for nearly all of them.'],
    ['What happens when a server runs out of memory?', 'The system may swap memory to disk, which is extremely slow, or kill a process to free space. In a container, going over the limit gets it killed and restarted.'],
  ],
  checks: [
    { q: 'A nightly job loads every order at once and now crashes with "out of memory". Best fix?', options: ['Retry until it works', 'Process the orders in batches or as a stream', 'Buy a faster disk', 'Add more threads'], answer: 1, why: 'Memory use then depends on the batch size, not on how many orders exist, so the job keeps working as the business grows.' },
  ],
};

const operatingSystem = {
  watch: [
    {
      title: 'What really happens when your code reads a file',
      intro: 'On Linux, `strace` shows the requests your program makes to the kernel.',
      modes: [
        {
          id: 'map', label: '📄 One file read', code: { title: 'strace node app.js (shortened)', lang: 'text', src: STRACE },
          scene: {
            nodes: [N('a', 0, 0, '📦', 'Your program', 'running'), N('o', 0, 2, '📦', 'Another program', 'waiting its turn'), N('k', 1.5, 1, '🛂', 'Kernel', 'guards hardware'), N('d', 3, 1, '💽', 'Disk', '')],
            steps: [
              { say: 'Your program may not touch the disk. It asks the kernel to open the file: a system call.', go: [['a', 'k', 'open', 'info']], set: { k: 'hot' }, hl: [1] },
              { say: 'The kernel checks you are allowed and hands back a small number, the file descriptor: 3.', go: [['k', 'a', 'fd 3', 'ok']], hl: [1] },
              { say: 'read(3) asks for the contents. The disk is slow, so your program is put to sleep.', go: [['a', 'k', 'read(3)', 'info', 0], ['k', 'd', 'fetch', 'info', 1]], set: { a: { s: 'dim', sub: 'asleep' } }, hl: [2] },
              { say: 'The processor does not wait for the disk. It runs somebody else.', set: { o: { s: 'hot', sub: 'running now' } }, hl: [2] },
              { say: 'The disk says it is done. The kernel copies the 15 bytes into your memory and wakes you.', go: [['d', 'k', 'done', 'ok', 0], ['k', 'a', '15 bytes', 'ok', 1]], set: { a: { s: 'ok', sub: 'awake' }, o: { s: '', sub: 'waiting its turn' } }, hl: [2] },
              { say: 'close(3) gives the number back. Forget this in a loop and you meet "too many open files".', go: [['a', 'k', 'close(3)', 'info']], set: { k: 'ok' }, hl: [3] },
            ],
          },
        },
      ],
    },
    {
      title: 'One processor core, three programs',
      modes: [
        {
          id: 'map', label: '⏲️ Taking turns',
          scene: {
            nodes: [N('c', 1.5, 1, '🧮', 'One CPU core', 'one at a time'), N('a', 0, 1, '🌐', 'Web API', ''), N('b', 3, 0, '🗜️', 'Backup job', ''), N('l', 3, 2, '📜', 'Log shipper', '')],
            steps: [
              { say: 'One core runs one thread at any instant. The web API has it now.', go: [['c', 'a', 'turn', 'ok']], set: { a: 'hot' } },
              { say: 'After a few milliseconds the scheduler takes the core back and gives the backup job a turn.', go: [['c', 'b', 'turn', 'ok']], set: { a: '', b: 'hot' } },
              { say: 'Then the log shipper. Switching is so quick that all three seem to run at once.', go: [['c', 'l', 'turn', 'ok']], set: { b: '', l: 'hot' } },
              { say: 'A program waiting for the network is skipped, so waiting costs almost no processor time.', set: { a: { s: 'dim', sub: 'awaiting reply' }, l: '' }, go: [['c', 'b', 'turn', 'ok']] },
            ],
          },
        },
      ],
    },
  ],
  more: [
    {
      h: 'Process, thread and async task',
      table: {
        head: ['', 'Process', 'Thread', 'Async task'],
        rows: [
          ['Memory', 'Its own', 'Shared within its process', 'Shared'],
          ['Switched by', 'The kernel', 'The kernel', 'Your language runtime, at each `await`'],
          ['Weight', 'Heaviest', 'Lighter', 'Lightest'],
          ['If one crashes', 'Others carry on', 'The whole process goes', 'An uncaught error can end the process'],
        ],
      },
    },
    {
      h: 'Stopping politely',
      p: ['The system talks to a running program with **signals**. When you deploy, your app is asked to stop, and what it does next decides whether users see errors.'],
      code: {
        title: 'Graceful shutdown', lang: 'js', src: `process.on('SIGTERM', () => {       // "please stop": Docker, Kubernetes, systemd
  server.close(async () => {        // take no new requests, let current ones finish
    await db.end();                 // give the database its connections back
    process.exit(0);
  });
});
// SIGKILL cannot be caught. It follows if you take too long.`,
      },
      after: ['Exit codes tell you how a program ended: `0` is success, `143` means stopped by SIGTERM, and `137` means SIGKILL, which in containers often means it used too much memory.'],
    },
  ],
  mistakes: [
    ['Ignoring `SIGTERM`', 'Every deploy then cuts off requests half-way, after a pause while the system waits for you.'],
    ['Running your app as root', 'A bug that lets an attacker run commands then gives them the whole machine. Use an ordinary user.'],
    ['Never closing files and connections', 'Each uses a descriptor. They run out at the busiest moment.'],
  ],
  asked: [
    ['What is the difference between a process and a thread?', 'A process has its own memory and is isolated from others. Threads live inside a process and share its memory, which makes them cheaper to create and talk between, and able to corrupt each other’s data.'],
    ['What is a context switch?', 'The kernel saving one thread’s state and loading another’s so they can share a core. Each costs a little time and cools the processor’s caches, so thousands of busy threads can spend much of their time switching.'],
    ['What happens when you press Ctrl+C?', 'The terminal sends the signal `SIGINT` to the program in the foreground. By default it ends; a program can catch it and tidy up first.'],
  ],
  checks: [
    { q: 'A container exits with code 137. What is the likeliest story?', options: ['A syntax error', 'It was killed with SIGKILL, often for using too much memory', 'The port was already taken', 'It finished normally'], answer: 1, why: '137 is 128 + 9, and 9 is SIGKILL.' },
  ],
};

const measuring = {
  watch: [
    {
      title: 'Why a busy server suddenly gets very slow',
      intro: 'Each request takes 100 ms of work, so one server can finish at most 10 a second.',
      modes: [
        {
          id: 'without', label: '🧍 One server',
          scene: {
            nodes: [N('u', 0, 1, '👥', 'Users', ''), N('q', 1.5, 1, '🚶', 'Waiting line', 'empty'), N('s', 3, 1, '🖥️', 'Server', '10 a second max')],
            steps: [
              { say: 'At 5 requests a second the server is half busy. A request rarely waits.', go: [['u', 'q', '5 a second', 'ok', 0], ['q', 's', 'work', 'ok', 1]], set: { q: { s: 'ok', sub: 'usually empty' }, s: { s: 'ok', sub: '50% busy' } } },
              { say: 'At 8 a second it is 80% busy. Requests arrive unevenly, so a line forms.', go: [['u', 'q', '8 a second', 'warn', 0], ['q', 's', 'work', 'info', 1]], set: { q: { s: 'warn', sub: 'a few waiting' }, s: { s: 'hot', sub: '80% busy' } } },
              { say: 'At 9.5 a second the line is long. Most of the time a user sees is waiting, not work.', go: [['u', 'q', '9.5 a second', 'warn', 0], ['q', 's', 'work', 'info', 1]], set: { q: { s: 'bad', sub: 'long line' }, s: { s: 'warn', sub: '95% busy' } } },
              { say: 'At 12 a second more arrive than can ever leave. The line grows until requests time out.', go: [['u', 'q', '12 a second', 'bad', 0], ['q', 'u', 'timeout', 'bad', 1]], set: { q: { s: 'bad', sub: 'growing for ever' }, s: { s: 'bad', sub: '100% busy' }, u: 'bad' } },
            ],
          },
        },
        {
          id: 'with', label: '👯 Two servers',
          scene: {
            nodes: [N('u', 0, 1, '👥', 'Users', ''), N('q', 1.5, 1, '🚶', 'Waiting line', ''), N('a', 3, 0, '🖥️', 'Server 1', ''), N('b', 3, 2, '🖥️', 'Server 2', '')],
            steps: [
              { say: 'The same 9.5 a second, shared by two servers: each is under half busy.', go: [['u', 'q', '9.5 a second', 'ok', 0], ['q', 'a', 'work', 'ok', 1], ['q', 'b', 'work', 'ok', 1]], set: { a: { s: 'ok', sub: '48% busy' }, b: { s: 'ok', sub: '48% busy' } } },
              { say: 'The line almost disappears. Spare capacity is what keeps latency low.', set: { q: { s: 'ok', sub: 'nearly empty' } } },
              { say: 'So add capacity well before 100%. Many teams act at 60 to 70%.' },
            ],
          },
        },
      ],
    },
  ],
  more: [
    {
      h: 'How waiting grows as you get busier',
      table: {
        head: ['Server busy', 'Average time for a 100 ms request'],
        rows: [['50%', 'about 200 ms'], ['80%', 'about 500 ms'], ['90%', 'about 1 second'], ['99%', 'about 10 seconds']],
      },
      after: ['This is the textbook model of one worker with random arrivals: time = work time ÷ (1 − busy share). Real systems differ in the numbers, but the shape is the same.'],
    },
    {
      h: 'A back-of-envelope estimate',
      code: {
        title: 'How many servers?', lang: 'text', src: `1,000,000 users a day × 20 requests each   = 20,000,000 requests a day
÷ 86,400 seconds in a day                  ≈ 230 a second on average
the peak is often 3 to 5 times that        ≈ 700 to 1,200 a second
one server comfortably does 200 a second   → 6 servers at the peak
add spares so that one or two can fail     → 8 servers`,
      },
    },
    {
      h: 'SLI, SLO, SLA',
      list: [
        ['SLI: what you measure', 'The share of requests answered within 300 ms.'],
        ['SLO: the target you set yourself', '99.9% of them, over 30 days.'],
        ['SLA: the promise to customers', 'A looser figure with a penalty if you miss it.'],
        ['Error budget', 'What the SLO lets you break. 99.9% over 30 days allows about 43 minutes of total outage.'],
      ],
    },
  ],
  mistakes: [
    ['Averaging the p99 of several servers', 'The result is not the p99 of anything. Combine the raw timings or histograms, then take the percentile.'],
    ['Timing only inside your server', 'The user also waits for the network, queues in front of you and the browser. Measure from their side too.'],
    ['Load testing with one request repeated', 'Caches make it look wonderfully fast. Use a realistic mix of data.'],
  ],
  asked: [
    ['What does "p99 is 800 ms" mean?', '99 of every 100 requests finish within 800 ms, and 1 takes longer. It says nothing about how much longer that one takes.'],
    ['Can improving throughput make latency worse?', 'Yes. Collecting requests into batches gets more done per second, but each request now waits for its batch to fill.'],
    ['How would you estimate capacity?', 'Daily users × actions each, divided by 86,400 for the average; multiply for the peak; divide by what one server handles in a load test; add spares for failures. State each assumption out loud.'],
  ],
  checks: [
    { q: 'In the simple model, a server goes from 80% to 90% busy. What happens to response time?', options: ['About 10% longer', 'It roughly doubles', 'Nothing changes', 'It halves'], answer: 1, why: 'It depends on the idle share, which halves from 20% to 10%.' },
  ],
};

const concurrency = {
  watch: [
    {
      title: 'Two customers, one last ticket',
      intro: 'Two servers, one database, one seat left.',
      modes: [
        {
          id: 'without', label: '💥 Read, then write', code: { title: 'buy.js', lang: 'js', src: RACE_BAD },
          scene: {
            nodes: [N('a', 0, 0, '👩', 'Ann', ''), N('b', 0, 2, '🧔', 'Bo', ''), N('s', 1.5, 0, '🖥️', 'Server 1', ''), N('t', 1.5, 2, '🖥️', 'Server 2', ''), N('db', 3, 1, '🗄️', 'tickets', 'stock: 1')],
            steps: [
              { say: 'Ann and Bo press "buy" at the same moment and land on different servers.', go: [['a', 's', 'buy', 'info'], ['b', 't', 'buy', 'info']] },
              { say: 'Both servers read the stock. Both are told 1.', go: [['s', 'db', 'stock?', 'info', 0], ['t', 'db', 'stock?', 'info', 0], ['db', 's', '1', 'ok', 1], ['db', 't', '1', 'ok', 1]], hl: [1] },
              { say: 'Both decide there is a ticket, because there was when they looked.', set: { s: { s: 'ok', sub: 'saw 1' }, t: { s: 'ok', sub: 'saw 1' } }, hl: [2] },
              { say: 'Both write 0. The second write silently covers the first.', go: [['s', 'db', 'stock = 0', 'warn', 0], ['t', 'db', 'stock = 0', 'warn', 1]], set: { db: { s: 'warn', sub: 'stock: 0' } }, hl: [3] },
              { say: 'One ticket, two confirmations. A test with one user never shows this.', go: [['s', 'a', 'yours!', 'bad'], ['t', 'b', 'yours!', 'bad']], set: { db: 'bad', s: 'bad', t: 'bad' }, hl: [4] },
            ],
          },
        },
        {
          id: 'with', label: '🔒 One atomic step', code: { title: 'buy.js', lang: 'js', src: RACE_GOOD },
          scene: {
            nodes: [N('a', 0, 0, '👩', 'Ann', ''), N('b', 0, 2, '🧔', 'Bo', ''), N('s', 1.5, 0, '🖥️', 'Server 1', ''), N('t', 1.5, 2, '🖥️', 'Server 2', ''), N('db', 3, 1, '🗄️', 'tickets', 'stock: 1')],
            steps: [
              { say: 'The same race: two servers, one ticket.', go: [['a', 's', 'buy', 'info'], ['b', 't', 'buy', 'info']] },
              { say: 'Each sends one statement that checks and changes together. Only one may hold the row at a time.', go: [['s', 'db', 'take 1', 'info', 0], ['t', 'db', 'take 1', 'info', 1]], hl: [[1, 3]] },
              { say: 'Server 1 gets there first: one row changed, stock is now 0.', go: [['db', 's', '1 row', 'ok']], set: { db: { s: 'ok', sub: 'stock: 0' }, s: 'ok' }, hl: [2, 4] },
              { say: 'Server 2’s statement runs next, finds no stock above 0 and changes nothing.', go: [['db', 't', '0 rows', 'warn']], set: { t: 'warn' }, hl: [2, 5] },
              { say: 'One buyer and one honest "sold out". The rule lives where both servers meet.', go: [['s', 'a', 'yours!', 'ok'], ['t', 'b', 'sold out', 'warn']], hl: [4, 5] },
            ],
          },
        },
      ],
    },
    {
      title: 'Deadlock, and the simple cure',
      intro: 'Two money transfers in opposite directions.',
      modes: [
        {
          id: 'without', label: '💥 Opposite order',
          scene: {
            nodes: [N('x', 0, 0, '🔁', 'Transfer 1', 'Ann → Bo'), N('y', 0, 2, '🔁', 'Transfer 2', 'Bo → Ann'), N('a', 2.5, 0, '👩', 'Ann’s row', ''), N('b', 2.5, 2, '🧔', 'Bo’s row', '')],
            steps: [
              { say: 'Transfer 1 locks Ann’s row. Transfer 2 locks Bo’s row.', go: [['x', 'a', 'lock', 'ok'], ['y', 'b', 'lock', 'ok']], set: { a: 'hot', b: 'hot' } },
              { say: 'Transfer 1 now wants Bo, and has to wait.', go: [['x', 'b', 'wants', 'warn']], set: { x: { s: 'warn', sub: 'waits for Bo' } } },
              { say: 'Transfer 2 wants Ann. Each waits for the other, for ever.', go: [['y', 'a', 'wants', 'bad']], set: { x: 'bad', y: { s: 'bad', sub: 'waits for Ann' } } },
              { say: 'The database notices and cancels one with an error. Your code must be ready to retry it.', set: { y: { s: 'off', sub: 'cancelled' }, x: { s: 'ok', sub: 'carries on' }, a: 'ok', b: 'ok' } },
            ],
          },
        },
        {
          id: 'with', label: '✅ Same order',
          scene: {
            nodes: [N('x', 0, 0, '🔁', 'Transfer 1', 'Ann → Bo'), N('y', 0, 2, '🔁', 'Transfer 2', 'Bo → Ann'), N('a', 2.5, 0, '👩', 'Ann’s row', ''), N('b', 2.5, 2, '🧔', 'Bo’s row', '')],
            steps: [
              { say: 'The rule: everyone locks rows in the same order, here Ann first.', go: [['x', 'a', 'lock', 'ok']], set: { a: 'hot' } },
              { say: 'Transfer 2 also goes to Ann first, so it simply queues. It holds nothing, so it blocks nobody.', go: [['y', 'a', 'waits', 'warn']], set: { y: { s: 'warn', sub: 'queued' } } },
              { say: 'Transfer 1 takes Bo, finishes and releases both rows.', go: [['x', 'b', 'lock', 'ok']], set: { x: { s: 'ok', sub: 'done' } } },
              { say: 'Transfer 2 runs. A queue always moves; a circle never does.', go: [['y', 'a', 'lock', 'ok'], ['y', 'b', 'lock', 'ok']], set: { y: { s: 'ok', sub: 'done' }, a: 'ok', b: 'ok' } },
            ],
          },
        },
      ],
    },
  ],
  more: [
    {
      h: 'Four ways to make the classic bug impossible',
      table: {
        head: ['Approach', 'How', 'Use when'],
        rows: [
          ['Atomic statement', '`UPDATE … WHERE stock > 0`', 'The check and change fit in one statement.'],
          ['Row lock', '`SELECT … FOR UPDATE` in a transaction', 'You must read, decide, then write.'],
          ['Version check', '`WHERE version = 4`; retry if 0 rows', 'Clashes are rare.'],
          ['One queue', 'A single worker takes one item at a time', 'Order matters more than speed.'],
        ],
      },
    },
    {
      h: '"Single-threaded" does not save you',
      code: {
        title: 'A race in Node.js', lang: 'js', src: `let balance = 100;

async function withdraw(amount) {
  if (balance >= amount) {        // both calls see 100
    await writeAuditLog(amount);  // the other call runs during this wait
    balance -= amount;
  }
}

await Promise.all([withdraw(80), withdraw(80)]);
console.log(balance);             // -60`,
      },
      after: ['Every `await` is a point where something else may run. A check made before it may no longer be true after it.'],
    },
  ],
  mistakes: [
    ['Checking, then acting, in two steps', '"Is the name free? Then create it." Two requests both find it free. Let a unique constraint or one atomic step decide.'],
    ['Holding a lock while calling another service', 'Everyone else queues for as long as that service takes.'],
    ['A lock in memory when you run several servers', 'Each server has its own lock. It protects nothing between them.'],
  ],
  asked: [
    ['What is a race condition? Give an example.', 'The result depends on the timing of things running at once. Two requests read a stock of 1, both see it is positive and both sell it. Fix it by making check and change one atomic step where the data lives.'],
    ['Optimistic or pessimistic locking?', '**Pessimistic** locks the row first, so others wait: good when clashes are common. **Optimistic** takes no lock but checks a version when saving and retries if it changed: good when clashes are rare.'],
    ['What causes a deadlock and how do you prevent it?', 'Two or more workers each hold something and wait for what another holds. Take locks in one agreed order, keep transactions short, set timeouts and retry the one that is cancelled.'],
  ],
  checks: [
    { q: 'Which of these is safe with ten servers?', options: ['A `busy` variable in memory', '`UPDATE … WHERE stock > 0`', 'Checking the stock twice before writing', 'A shorter timeout'], answer: 1, why: 'The database sees all ten servers and applies the statement one at a time to that row.' },
  ],
};

export default { hardware, 'operating-system': operatingSystem, measuring, concurrency };
