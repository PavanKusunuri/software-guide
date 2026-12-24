/* Node.js track, deep-dive lessons. `after` = id of the lesson this one follows. */
const P = (id, label, kind) => ({ id, label, kind });

export const NODE_MORE = [
  {
    id: 'stream-types', after: 'streams', cat: 'core', icon: '🔀', title: 'Readable, Writable, Duplex & Transform',
    tagline: 'Four shapes of stream, and the signals they send each other.',
    covers: ['Readable/Writable/Duplex', 'Transform streams', 'Backpressure'],
    definition: 'Node has four stream types. **Readable** produces data. **Writable** accepts it. **Duplex** does both, with two *independent* sides (a TCP socket). **Transform** is a duplex whose output is *computed from its input* (gzip, encryption, CSV parsing).',
    realWorld: { title: 'exporting two million rows', text: 'An "Export CSV" button loads two million rows into an array and the server dies with an out-of-memory error. Rewritten as database cursor (Readable) → CSV formatter (Transform) → gzip (Transform) → HTTP response (Writable), it uses a small constant amount of memory, and the download starts immediately.' },
    problem: 'You know that streams save memory. But an interviewer asks: a socket and a gzip are both "duplex", so what is the difference? And what exactly happens when the reader is faster than the writer?',
    sim: { sims: [
      { label: 'Transform in a pipeline',
        code: "await pipeline(\n  db.query('SELECT …').stream(),  // Readable\n  toCsv,                          // Transform\n  createGzip(),                   // Transform\n  res,                            // Writable\n);",
        panels: [P('r', 'Readable: cursor', 'queue'), P('t', 'Transform: toCsv', 'queue'), P('z', 'Transform: gzip', 'queue'), P('w', 'Writable: response', 'log')],
        steps: [
          { l: 2, say: 'The readable fetches a few rows into its internal buffer, not all two million.', set: { r: ['{id:1}', '{id:2}', '{id:3}'] } },
          { l: 3, say: 'The transform receives **objects** and pushes **text**. Input and output are linked.', set: { r: ['{id:2}', '{id:3}'], t: ['!"1,Asha\\n"'] } },
          { l: 4, say: 'Gzip is another transform: many small chunks may go in before one compressed chunk comes out.', set: { r: ['{id:3}'], t: ['"2,Ravi\\n"'], z: ['!<1f 8b …>'] } },
          { l: 5, say: 'Compressed bytes go to the client while later rows are still being read.', set: { t: ['"3,Zoya\\n"'], z: [], w: ['chunk 1 sent'] } },
          { l: 1, say: 'If the client disconnects, `pipeline` destroys **every** stream and the database cursor closes. With `.pipe()` it would stay open: a leak.', set: { r: ['~closed'], t: ['~destroyed'], z: ['~destroyed'], w: ['!client left → all cleaned up'] } },
        ] },
      { label: 'Backpressure, step by step',
        code: "function write() {\n  while (i < N) {\n    const ok = dest.write(chunk(i++));\n    if (!ok) {\n      dest.once('drain', write);\n      return;\n    }\n  }\n}",
        panels: [P('b', 'Writable buffer (limit 3)', 'queue'), P('s', 'Signals', 'log')],
        steps: [
          { l: 3, say: '`write()` puts the chunk into the writable\'s buffer. The disk is slower than we are.', set: { b: ['c1'], s: ['write → true'] } },
          { l: 3, say: 'The buffer reaches its limit, the `highWaterMark`. The chunk **is accepted**, but the return value is `false`: "please stop".', set: { b: ['c1', 'c2', '!c3'], s: ['write → true', '!write → false'] } },
          { l: [4, 5, 6], say: 'A polite producer stops and waits for `drain`. Ignore the `false`, and Node keeps buffering in memory until it runs out.', set: { s: ['write → false', '!waiting for drain'] } },
          { l: 5, say: 'The disk catches up, the buffer empties, and `drain` fires. Writing continues.', set: { b: [], s: ['write → false', 'waiting for drain', '!drain → continue'] } },
        ] },
      { label: 'Duplex vs Transform',
        code: "// Duplex: two independent channels\nsocket.write('ping');\nsocket.on('data', …);     // may be anything\n\n// Transform: output is made from input\ngzip.write('hello');\ngzip.on('data', …);       // 'hello', compressed",
        panels: [P('w', 'Written', 'list'), P('r', 'Read', 'list')],
        steps: [
          { l: [2, 3], say: 'A socket is like a telephone: what you hear is not what you said. Its two sides have separate buffers and may end at different times.', set: { w: ['ping'], r: ['!"price update 42"'] } },
          { l: [6, 7], say: 'A transform is like a juicer: what comes out is what you put in, changed.', set: { w: ['hello'], r: ['!<compressed hello>'] } },
        ] },
    ] },
    idea: [
      'A **Readable** works in one of two modes. In *paused* mode you ask for data; in *flowing* mode it pushes `data` events. You rarely need to choose: `for await (const chunk of readable)` is the simplest way to consume one, and it handles backpressure and errors.',
      '`highWaterMark` is a **threshold, not a hard limit**: 64 KB by default for byte streams, 16 items in object mode. It decides when `write()` returns `false`. It does not stop you from writing more.',
      'To write a **Transform**, implement `transform(chunk, encoding, callback)`: push zero or more outputs, then call the callback when you are ready for the next chunk. Implement `flush(callback)` to emit what is left at the end, such as the last line without a newline.',
      'Chunks have **no relation to lines or characters**. A chunk may end in the middle of a line, or in the middle of a multi-byte character such as "₹". Use `setEncoding("utf8")`, `readline`, or keep the remainder for the next chunk.',
      'An async generator can be a pipeline stage: `async function* (source) { for await (…) yield … }`. For most transforms it is shorter and clearer than a class. Node also supports the web standard `ReadableStream`, with `Readable.fromWeb()` and `Readable.toWeb()` to convert.',
    ],
    remember: ['Readable → Transform → Writable.', 'Duplex = independent sides. Transform = linked sides.', '`write()` false → wait for `drain`.', '`pipeline` cleans up; `.pipe()` does not.'],
    pitfalls: ['Forgetting to call the callback in `transform`: the pipeline hangs with no error.', 'Collecting chunks into one array inside a stream, which loses the entire benefit.', '`str += chunk` with raw Buffers: broken characters at chunk borders.', 'No `error` handler on a manually used stream: the process crashes.'],
    code: { title: 'CSV export with a generator stage and a Transform class', lang: 'js', src: `import { Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { createGzip } from 'node:zlib';

// a transform as an async generator: rows in, CSV text out
async function* toCsv(rows) {
  yield 'id,name,total\\n';
  for await (const r of rows) {
    yield [r.id, JSON.stringify(r.name), r.total].join(',') + '\\n';
  }
}

app.get('/export.csv.gz', async (req, res) => {
  res.setHeader('Content-Type', 'application/gzip');
  try {
    await pipeline(db.streamRows('SELECT id, name, total FROM orders'), toCsv, createGzip(), res);
  } catch (err) {
    if (err.code !== 'ERR_STREAM_PREMATURE_CLOSE') req.log.error(err);  // client left: normal
  }
});

// the classic way: split chunks into whole lines
class Lines extends Transform {
  constructor() { super({ readableObjectMode: true }); this.rest = ''; this.dec = new TextDecoder(); }
  _transform(chunk, _enc, cb) {
    const parts = (this.rest + this.dec.decode(chunk, { stream: true })).split('\\n');
    this.rest = parts.pop();             // may be an incomplete line
    for (const line of parts) this.push(line);
    cb();                                // ready for the next chunk
  }
  _flush(cb) { if (this.rest) this.push(this.rest); cb(); }
}` },
    interview: [
      { q: 'What is the difference between a Duplex and a Transform stream?', a: 'Both are readable and writable. In a Duplex the two sides are independent, like a socket. In a Transform the output is derived from the input, like gzip.' },
      { q: 'Explain backpressure.', a: 'When the consumer is slower than the producer, the writable\'s buffer fills and `write()` returns `false`. The producer should pause until `drain`. `pipeline` and `for await` do this for you. Without it, memory grows until the process crashes.' },
      { q: 'Why use pipeline instead of pipe?', a: '`pipe` does not forward errors and does not destroy the other streams when one fails, so file descriptors and sockets leak. `pipeline` handles errors, cleanup and completion, and has a promise version.' },
    ],
    quiz: { q: '`dest.write(chunk)` returns false. What happened to that chunk?', options: ['It was lost', 'It was accepted, but you should wait for "drain" before writing more', 'It must be written again', 'The stream was closed'], answer: 1, why: 'false is advice about the buffer level. The chunk itself is already queued.' },
  },

  {
    id: 'file-upload', after: 'rest-api', cat: 'web', icon: '📤', title: 'File Upload: Streaming, Multipart & Presigned URLs',
    tagline: 'Move big files without letting them pass through your memory, or your server.',
    covers: ['File Upload & Streaming', 'Presigned URLs', 'Upload security'],
    definition: 'Browsers send files as **`multipart/form-data`**: one request body divided into parts by a boundary string. A server can **buffer** it (hold it in memory), **stream** it chunk by chunk to storage, or hand out a **presigned URL** so the browser uploads directly to object storage.',
    realWorld: { title: 'video uploads on a small server', text: 'Ten people upload 500 MB videos to a 2 GB server. With in-memory buffering it needs 5 GB and crashes. With streaming, memory is fine, but every byte still uses the server\'s network and keeps a connection open for minutes. With presigned URLs the server handles two tiny JSON requests per video.' },
    problem: 'Uploading a profile picture works. Then somebody uploads a 2 GB video, and somebody else uploads a file named `../../app.js`. What has to change?',
    sim: { sims: [
      { label: 'Buffered vs streamed',
        code: "// buffered: the entire file in RAM\nupload = multer({ storage: multer.memoryStorage() })\n\n// streamed: one chunk at a time\nbb.on('file', (name, file) =>\n  pipeline(file, createWriteStream(tmp)));",
        panels: [P('net', 'Incoming', 'queue'), P('ram', 'Server memory', 'list'), P('d', 'Disk / S3', 'log')],
        steps: [
          { l: 2, say: 'Buffered: chunks pile up in memory until the last byte has arrived.', set: { net: ['64K', '64K', '64K', '…'], ram: ['!500 MB (user 1)', '!500 MB (user 2)'] } },
          { l: 2, say: 'With a few users the process hits its memory limit and **everyone** is disconnected.', set: { ram: ['!💥 out of memory'], net: [] } },
          { l: [5, 6], say: 'Streamed: each chunk is written and forgotten.', set: { net: ['64K', '64K', '…'], ram: ['64 KB'], d: ['64K written'] } },
          { l: 6, say: 'If the disk is slow, backpressure slows the *client\'s* upload. Memory stays flat for any file size.', set: { net: ['~(paused)'], ram: ['64 KB'], d: ['64K written', '128K written', '…'] } },
        ] },
      { label: 'Presigned URL',
        code: "1. POST /uploads   { type, size }\n2. ← { url, key }              signed, 5 min\n3. PUT url   (file)            browser → S3\n4. POST /uploads/complete { key }\n5. worker: scan, resize, publish",
        panels: [P('b', 'Browser', 'list'), P('s', 'Your server', 'log'), P('o', 'Object storage', 'list')],
        steps: [
          { l: 1, say: 'The browser asks for permission and states the type and size.', set: { b: ['video.mp4, 500 MB'], s: ['user ok? size ok?'] } },
          { l: 2, say: 'The server chooses the **key** (never the user\'s filename) and signs a URL valid for a few minutes, for that key only.', set: { s: ['user ok? size ok?', '!signed URL for uploads/7/9f3c'] } },
          { l: 3, say: 'The browser sends the bytes **directly to storage**. Your server is not involved.', set: { b: ['uploading 40%…'], o: ['!uploads/7/9f3c'] } },
          { l: 4, say: 'The browser reports that it is finished. Do not trust that: ask storage for the real size and type.', set: { b: ['done'], s: ['signed URL', '!HEAD object ✓'] } },
          { l: 5, say: 'A background job scans and converts it. Only then is it visible to others.', set: { s: ['HEAD object ✓', '!queued: scan + transcode'], o: ['~uploads/7/9f3c', '!public/9f3c.mp4'] } },
        ] },
      { label: 'Security checks',
        code: "filename: ../../app.js\nContent-Type: image/png\nbytes: 3c 73 63 72 …   ( <scr… )",
        panels: [P('c', 'Check', 'log')],
        steps: [
          { l: 1, say: 'The **filename** is attacker-controlled. Used in a path, it escapes your folder. Generate your own name and store the original only as text.', set: { c: ['name → random UUID'] } },
          { l: 2, say: 'The **Content-Type** header is also a claim by the client.', set: { c: ['name → random UUID', 'header → not trusted'] } },
          { l: 3, say: 'Read the first bytes. A PNG starts with `89 50 4E 47`. This file is a script. Reject it.', set: { c: ['name → random UUID', 'header → not trusted', '!magic bytes ✗ rejected'] } },
          { l: 1, say: 'Finally limit size and count, serve files from a **separate domain** with `Content-Disposition` and `nosniff`, and scan documents for malware.', set: { c: ['name → random UUID', 'magic bytes', 'size + count limits', 'separate domain'] } },
        ] },
    ] },
    idea: [
      '`express.json()` does not parse files. A multipart parser reads the body, finds the boundary and gives you each part. **Busboy** gives you raw streams; **Multer** wraps it for Express, with disk or memory storage. Memory storage is only for small files with a strict limit.',
      'Choose by size. **Up to a few MB**: through the server is simplest. **Larger**: stream to storage. **Large, or at scale**: presigned URLs, because a serverless function has body-size and time limits, and because your bandwidth is not a file-transfer service.',
      'For very large or unreliable uploads use **multipart (chunked) upload**: the file is cut into parts of at least 5 MB, sent in parallel, and only a failed part is repeated. Add a lifecycle rule that deletes unfinished uploads, as you pay for the abandoned parts.',
      'A presigned **PUT** cannot enforce a maximum size by itself unless the content length is signed. A presigned **POST** policy supports `content-length-range`. In either case verify the object after upload.',
      'Clean up on failure. If the client disconnects halfway, delete the partial file. If your database insert fails after the upload, an orphan object remains: remove it in a scheduled job.',
    ],
    remember: ['Never buffer unknown sizes in memory.', 'Never use the client\'s filename or type.', 'Big files go directly to storage.', 'Process in a background job, then publish.'],
    pitfalls: ['No size limit: one request can fill the disk.', 'Setting `Content-Type: multipart/form-data` by hand with `fetch` and `FormData`: the boundary is then missing. Let the browser set it.', 'Serving uploaded HTML or SVG from your main domain: stored XSS.', 'A public-write bucket "just for uploads".'],
    code: { title: 'Presigned upload, both ends', lang: 'js', src: `import { S3Client, PutObjectCommand, HeadObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { randomUUID } from 'node:crypto';

const s3 = new S3Client({});
const TYPES = { 'image/png': 'png', 'image/jpeg': 'jpg', 'video/mp4': 'mp4' };
const MAX = 500 * 1024 * 1024;

app.post('/uploads', requireUser, async (req, res) => {
  const { type, size } = req.body;
  if (!TYPES[type] || !Number.isInteger(size) || size < 1 || size > MAX)
    return res.status(400).json({ error: 'unsupported type or size' });

  const key = \`uploads/\${req.user.id}/\${randomUUID()}.\${TYPES[type]}\`;   // our name, not theirs
  const url = await getSignedUrl(
    s3,
    new PutObjectCommand({ Bucket: process.env.BUCKET, Key: key, ContentType: type, ContentLength: size }),
    { expiresIn: 300 },
  );
  res.json({ url, key });
});

app.post('/uploads/complete', requireUser, async (req, res) => {
  const { key } = req.body;
  if (!key?.startsWith(\`uploads/\${req.user.id}/\`)) return res.sendStatus(403);  // must be theirs
  const head = await s3.send(new HeadObjectCommand({ Bucket: process.env.BUCKET, Key: key }));
  if (head.ContentLength > MAX) return res.status(400).json({ error: 'too large' });
  await queue.add('process-upload', { key });      // magic bytes, virus scan, resize
  res.sendStatus(202);
});

// browser
const { url, key } = await post('/uploads', { type: file.type, size: file.size });
await fetch(url, { method: 'PUT', body: file, headers: { 'Content-Type': file.type } });
await post('/uploads/complete', { key });` },
    interview: [
      { q: 'How would you design uploads for files of several GB?', a: 'The server authorises and returns presigned URLs for a multipart upload. The browser sends parts in parallel directly to object storage and retries failed parts. On completion the server verifies the object and queues scanning and processing.' },
      { q: 'How do you validate an uploaded file?', a: 'Limit the size, check magic bytes instead of the extension or header, generate your own filename, re-encode images where possible, scan documents, and serve them from a separate origin with `nosniff`.' },
      { q: 'What is wrong with multer memoryStorage?', a: 'Each complete file sits in the process heap. A few parallel large uploads exhaust memory and crash the process for all users. It is acceptable only for small files with a strict `limits.fileSize`.' },
    ],
    quiz: { q: 'Which value from an upload request can you trust to identify the file type?', options: ['The file extension', 'The Content-Type header', 'Neither: inspect the bytes', 'Both together'], answer: 2, why: 'The client controls the name and the header. Only the content itself is evidence, and even that should be handled defensively.' },
  },

  {
    id: 'performance', after: 'observability', cat: 'prod', icon: '⚡', title: 'Node.js Performance Optimization',
    tagline: 'Load it, profile it, fix one thing, load it again.',
    covers: ['Performance Optimization', 'Profiling & flame graphs', 'Finding memory leaks'],
    definition: '**Performance optimization** in Node means finding which resource limits you: the **CPU** (the event loop is busy), **I/O** (waiting for a database or API) or **memory** (garbage collection or a leak). **Throughput** is requests per second; **tail latency** (p99) is what your unluckiest users feel.',
    realWorld: { title: 'an API at 100% CPU and 90 requests per second', text: 'A team was about to add ten servers. A flame graph showed one wide bar: `JSON.stringify` on a 4 MB product list, produced for every request, of which the page used twelve fields. Selecting those fields and caching the result for 30 seconds gave roughly 20 times the throughput on the same machine.' },
    problem: 'p50 latency is 20 ms, p99 is 2 seconds, and CPU is at 30%. Is the code slow, the database, or something else? Where do you look?',
    sim: { sims: [
      { label: 'CPU or waiting?',
        code: "$ npx autocannon -c 100 -d 20 localhost:3000/api\n$ node --cpu-prof server.js\n\nconst h = monitorEventLoopDelay();\nh.percentile(99)",
        panels: [P('m', 'Measurements', 'log'), P('v', 'Meaning', 'list')],
        steps: [
          { l: 1, say: 'First create a **repeatable load**. Without it you cannot tell whether a change helped.', set: { m: ['90 req/s, p99 2.1 s'] } },
          { l: [4, 5], say: 'Look at the event-loop delay. If it is high, JavaScript is occupying the thread: a **CPU** problem.', set: { m: ['90 req/s, p99 2.1 s', '!loop delay p99: 480 ms'], v: ['!CPU-bound → profile it'] } },
          { l: 5, say: 'If the loop delay is about 1 ms but requests are slow, Node is **waiting**: check queries, the connection pool and downstream calls.', set: { m: ['90 req/s, p99 2.1 s', '!loop delay p99: 1 ms'], v: ['!I/O-bound → trace the calls'] } },
          { l: 2, say: 'For CPU, record a profile and open it in Chrome DevTools as a flame graph.', set: { m: ['90 req/s, p99 2.1 s', 'loop delay p99: 480 ms', '!CPU.….cpuprofile'], v: ['CPU-bound → profile it'] } },
        ] },
      { label: 'Reading a flame graph',
        code: 'handler ████████████████████████ 100%\n ├ stringify  ██████████████     62%\n ├ dates      █████              21%\n ├ auth       ██                  8%\n └ db.query   █                   3%',
        panels: [P('f', 'Self time', 'queue'), P('a', 'Action', 'log')],
        steps: [
          { l: 1, say: '**Width is time**, and height is only call depth. Look for wide plateaus.', set: { f: ['stringify 62%', 'dates 21%', 'auth 8%', 'db 3%'] } },
          { l: 2, say: '62% is spent serialising. Send fewer fields, cache the string, or use a schema-based serialiser.', set: { f: ['!stringify 62%', 'dates 21%', 'auth 8%', 'db 3%'], a: ['select 12 fields'] } },
          { l: 3, say: '21% goes to creating a date formatter for each row. Create **one** `Intl.DateTimeFormat` and reuse it.', set: { f: ['~stringify 6%', '!dates 21%', 'auth 8%', 'db 3%'], a: ['select 12 fields', 'reuse the formatter'] } },
          { l: 5, say: 'The database takes 3% of the CPU. "Optimising the query" would not have helped here, although many people would have guessed it.', set: { f: ['~stringify 6%', '~dates 1%', 'auth 8%', 'db 3%'], a: ['select 12 fields', 'reuse the formatter', '!measure again'] } },
        ] },
      { label: 'Finding a memory leak',
        code: "const cache = new Map();\napp.get('/u/:id', async (req, res) => {\n  cache.set(req.url, await load(req));  // never removed\n  …\n});",
        panels: [P('h', 'Heap after GC', 'queue'), P('s', 'Snapshot comparison', 'log')],
        steps: [
          { l: 3, say: 'The heap rises and falls normally as objects are created and collected. Watch the level **after** each collection.', set: { h: ['80 MB', '82 MB', '81 MB'] } },
          { l: 3, say: 'Here the floor climbs with traffic. That is the signature of a leak.', set: { h: ['80 MB', '140 MB', '230 MB', '!390 MB'] } },
          { l: 1, say: 'Take a heap snapshot, send load, take another, and **compare**. `Map` entries grew by 50,000, and the retainer path points to `cache`.', set: { s: ['snapshot 1', 'snapshot 2', '!+50 000 strings ← Map ← cache'] } },
          { l: 1, say: 'The key included the query string, so it was unlimited. Use an LRU cache with a maximum size and a TTL.', set: { h: ['80 MB', '95 MB', '96 MB', '!95 MB'], s: ['!LRU max 1 000, TTL 60 s'] } },
        ] },
    ] },
    idea: [
      'Start with one question: **is the event loop busy or idle?** Busy means your JavaScript is the problem: profile it. Idle means you are waiting: look at traces, slow queries, pool wait times and missing timeouts. The two cases have almost no fixes in common.',
      '**Busy loop.** Return less data, avoid work inside loops (new regexes, formatters, `JSON.parse(JSON.stringify())`), never use `*Sync` functions in a request, and move real computation such as image resizing to **worker threads** or a queue.',
      '**Waiting.** Run independent calls with `Promise.all`, remove N+1 queries, add indexes, reuse connections (keep-alive agents and database pools), cache with a TTL, and give **every outgoing call a timeout**. One slow dependency without a timeout ties up everything that waits for it.',
      '**The libuv thread pool** is a hidden queue. File access, `dns.lookup`, `crypto.pbkdf2`, `scrypt` and zlib share **four** threads by default. Hashing passwords for many logins at once can delay file reads. Raise `UV_THREADPOOL_SIZE` towards the number of cores when you see it.',
      '**Then scale.** When one process is efficient, run one per core (cluster, PM2 or several containers). Scaling first only multiplies the waste. In a container, set `--max-old-space-size` below the memory limit, so V8 collects garbage before the kernel kills the process.',
    ],
    remember: ['Loop busy → profile. Loop idle → trace.', 'In a flame graph, width is time.', 'Watch p95 and p99, not the average.', 'A rising floor after GC is a leak.'],
    pitfalls: ['Micro-benchmarking `for` against `forEach` while a query takes 800 ms.', 'Running the load generator on the same machine and comparing absolute numbers.', 'Testing with an empty database.', 'Unlimited `Promise.all` over 10,000 items: it floods the database. Limit concurrency.'],
    code: { title: 'Measure the loop, bound the cache, limit concurrency', lang: 'js', src: `import { monitorEventLoopDelay, performance } from 'node:perf_hooks';
import { LRUCache } from 'lru-cache';
import pLimit from 'p-limit';

// 1. is the loop busy?
const delay = monitorEventLoopDelay({ resolution: 10 });
delay.enable();
let last = performance.eventLoopUtilization();
setInterval(() => {
  const now = performance.eventLoopUtilization();
  const { utilization } = performance.eventLoopUtilization(now, last);
  last = now;
  metrics.gauge('loop.delay_p99_ms', delay.percentile(99) / 1e6);
  metrics.gauge('loop.utilization', utilization);         // 1.0 = no spare time
  delay.reset();
}, 10_000).unref();

// 2. a cache that cannot grow forever
const cache = new LRUCache({ max: 1_000, ttl: 60_000 });
export async function getProduct(id) {
  const hit = cache.get(id);
  if (hit) return hit;
  const p = await db.product.findOne({ id }, { fields: ['id', 'name', 'price'] });
  cache.set(id, p);
  return p;
}

// 3. parallel, but not unlimited
const limit = pLimit(10);
const prices = await Promise.all(ids.map((id) => limit(() =>
  fetch(\`https://pricing.internal/\${id}\`, { signal: AbortSignal.timeout(2_000) }).then((r) => r.json()))));

// 4. profile:  node --cpu-prof server.js   |   node --heapsnapshot-signal=SIGUSR2 server.js` },
    interview: [
      { q: 'How do you find out why a Node service is slow?', a: 'Reproduce it under load and check the event-loop delay. If it is high, take a CPU profile and read the flame graph. If it is low, use traces to see which I/O call dominates. Fix the largest item and measure again.' },
      { q: 'How do you diagnose a memory leak?', a: 'Confirm that heap use after garbage collection keeps growing. Take heap snapshots before and after load, compare them by growth, and follow the retainers to the reference that holds the objects. Usual causes: unlimited caches, listeners never removed, closures and timers.' },
      { q: 'CPU is low but p99 is high. What could it be?', a: 'Waiting: an exhausted database pool, a slow query for certain users, lock contention, a downstream service without a timeout, DNS or a saturated libuv thread pool. A short blocking task or a long GC pause can also affect only the tail.' },
    ],
    quiz: { q: 'Event-loop delay is about 1 ms, but responses take 2 seconds. Where do you look first?', options: ['Rewrite loops in the handler', 'Database queries, pools and downstream calls', 'Add worker threads', 'Increase the heap size'], answer: 1, why: 'The thread is free, so JavaScript is not the bottleneck. The time is spent waiting for I/O.' },
  },
];
