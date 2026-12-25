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
  {
    id: 'package-json', after: 'events-modules', cat: 'core', icon: '📋', title: 'package.json, Dependencies & nodemon',
    tagline: 'What gets installed, which version, and what must never reach production.',
    covers: ['package.json', 'dependencies vs devDependencies', 'Semantic Versioning', 'nodemon'],
    definition: '**package.json** describes a Node project: its name, scripts and packages. `dependencies` are needed to **run** the app, `devDependencies` only to **build or test** it. The **lockfile** records the exact version of every installed package. **nodemon** is a development tool that restarts Node when a file changes.',
    realWorld: { title: 'the build that failed on Monday', text: 'Nobody had touched the code since Friday, and yet the deployment broke. The pipeline ran `npm install` without a committed lockfile. On Sunday a package had published a faulty minor version, and `^4.2.0` accepted it. After committing `package-lock.json` and switching to `npm ci`, every build installs exactly what was tested.' },
    problem: 'Your server runs on your laptop but crashes in production with "Cannot find module \'express\'". The package is in `package.json`. How is that possible?',
    sim: { sims: [
      { label: 'dependencies vs dev',
        code: "{\n  \"scripts\": {\n    \"dev\": \"nodemon server.js\",\n    \"start\": \"node server.js\"\n  },\n  \"dependencies\": { \"express\": \"^5.1.0\" },\n  \"devDependencies\": { \"nodemon\": \"^3.1.0\", \"vitest\": \"^2.1.0\" }\n}",
        panels: [P('dev', 'Laptop: npm install', 'list'), P('prod', 'Server: npm ci --omit=dev', 'list')],
        steps: [
          { l: 6, say: '`npm install express` writes to `dependencies`: the running app imports it.', set: { dev: ['express'], prod: [] } },
          { l: 7, say: '`npm install -D nodemon` writes to `devDependencies`: only developers need it.', set: { dev: ['express', 'nodemon', 'vitest'] } },
          { l: [6, 7], say: 'In production we leave out the second group. The image is smaller and there is less code that could contain a security hole.', set: { prod: ['!express', '~nodemon', '~vitest'] } },
          { l: 4, say: 'So `npm start` must use plain `node`. If it called `nodemon`, it would fail here.', set: { prod: ['express', '!node server.js ✓'] } },
          { say: 'And the crash from the question? Somebody installed Express with `-D`. On the laptop you do not notice.', set: { dev: ['express (dev!)', 'nodemon', 'vitest'], prod: ['!Cannot find module \'express\''] } },
        ] },
      { label: 'Versions',
        code: "\"express\": \"^5.1.0\"   // >=5.1.0 <6.0.0\n\"express\": \"~5.1.0\"   // >=5.1.0 <5.2.0\n\"express\": \"5.1.0\"    // exactly this one\n\n// MAJOR . MINOR . PATCH\n//   5   .   1   .   0",
        panels: [P('pub', 'Published', 'list'), P('ok', 'Accepted', 'list')],
        steps: [
          { l: [5, 6], say: '**Major**: something breaks. **Minor**: new features. **Patch**: only fixes. At least, that is the promise.', set: { pub: ['5.1.0', '5.1.4', '5.2.0', '6.0.0'], ok: [] } },
          { l: 1, say: 'The caret `^` accepts new minor and patch versions. It is the default.', set: { ok: ['5.1.0', '5.1.4', '!5.2.0'] } },
          { l: 2, say: 'The tilde `~` accepts only patches.', set: { ok: ['5.1.0', '!5.1.4'] } },
          { l: 3, say: 'Without a sign, only this version. The packages used *by* Express still have ranges of their own, so this alone does not make builds repeatable.', set: { ok: ['!5.1.0'] } },
          { say: 'The **lockfile** does. `npm ci` installs exactly what it says and fails if it does not match `package.json`.', set: { ok: ['!package-lock.json decides'] } },
        ] },
      { label: 'nodemon',
        code: "$ npx nodemon server.js\n[nodemon] watching path(s): *.*\n[nodemon] starting `node server.js`\n[nodemon] restarting due to changes...\n[nodemon] starting `node server.js`",
        panels: [P('proc', 'Process', 'list'), P('mem', 'Memory', 'list')],
        steps: [
          { l: 3, say: 'Node reads your files once, at start. nodemon starts Node as a child process and watches the folder.', set: { proc: ['node (pid 101)'], mem: ['sessions: 3'] } },
          { say: 'You save `server.js`.', set: { proc: ['node (pid 101)', '!server.js changed'] } },
          { l: 4, say: 'nodemon stops the old process. Everything in memory is lost.', set: { proc: ['~node (pid 101) stopped'], mem: [] } },
          { l: 5, say: 'A new process runs the new code. This is a **restart**, not hot reloading as in React.', set: { proc: ['!node (pid 102)'], mem: ['sessions: 0'] } },
          { say: 'Modern Node can do it alone: `node --watch server.js`. In production you use neither, but a process manager or an orchestrator.', set: { proc: ['node --watch server.js'] } },
        ] },
    ] },
    idea: [
      'A quick test for each package: "does the running app `import` it?" Yes: `dependencies`. Is it only for building, testing, linting or types? `devDependencies`.',
      '**peerDependencies** are for libraries: "I work with React 19, but the app must bring it." This prevents two copies of React. **optionalDependencies** may fail to install without stopping everything.',
      '**npm install vs npm ci**: `install` may update the lockfile. `ci` deletes `node_modules` and installs exactly the lockfile. Use `ci` in pipelines and Docker images.',
      '**Scripts** are the front door of a project: `npm run dev`, `npm test`, `npm run build`. Tools inside `node_modules/.bin` can be used there without installing them globally.',
      'Other fields worth knowing: `"type": "module"` turns on ES modules, `"engines"` names the supported Node versions, `"exports"` decides which files of a library can be imported, and `"private": true` prevents publishing by accident.',
    ],
    remember: ['Imported at run time → dependencies.', 'Commit the lockfile, use `npm ci`.', '`^` minor, `~` patch.', 'nodemon is for development only.'],
    pitfalls: ['`npm start` that calls nodemon.', 'Deleting the lockfile to "fix" a conflict: you silently update everything.', 'Installing tools globally: it works on your machine only.', 'Building **after** `--omit=dev`: the bundler is missing. Build first, then remove the dev packages.'],
    code: { title: 'package.json and a Docker build that uses it well', lang: 'bash', src: `# package.json (excerpt)
# {
#   "name": "orders-api", "private": true, "type": "module",
#   "engines": { "node": ">=22" },
#   "scripts": {
#     "dev":   "node --watch --env-file=.env src/server.js",   (or: nodemon src/server.js)
#     "start": "node src/server.js",
#     "test":  "vitest run"
#   },
#   "dependencies":    { "express": "^5.1.0" },
#   "devDependencies": { "nodemon": "^3.1.0", "vitest": "^2.1.0" }
# }

npm install express            # → dependencies
npm install -D nodemon         # → devDependencies
npm outdated                   # what could be updated?
npm ls react                   # who brought this package in?
npm explain lodash             # the same question, more detail
npm audit --omit=dev           # known holes that really reach production

# Dockerfile
# FROM node:22-alpine
# WORKDIR /app
# COPY package*.json ./
# RUN npm ci --omit=dev        (cached until the lockfile changes)
# COPY src ./src
# USER node
# CMD ["node", "src/server.js"]` },
    interview: [
      { q: 'What is the difference between dependencies and devDependencies?', a: '`dependencies` are needed when the app runs, such as Express. `devDependencies` are needed only while developing, building or testing, such as nodemon, ESLint or a test runner. `npm ci --omit=dev` leaves them out in production.' },
      { q: 'What is nodemon?', a: 'A command-line tool that watches the project files and restarts the Node process when one changes, so you do not have to stop and start it by hand. It belongs in `devDependencies`. Newer Node versions have `node --watch` built in.' },
      { q: 'Why do we need package-lock.json?', a: '`package.json` contains ranges such as `^5.1.0`. The lockfile records the exact version and checksum of every package, including indirect ones, so that all developers and the pipeline install the same code.' },
      { q: 'How do you deploy a Node API and a React app?', a: 'React is built into static files and served from a CDN, or by Nginx. The Node API runs as a process, usually in a container, behind HTTPS and a load balancer, with environment variables, health checks and logs. A pipeline tests, builds and deploys both.' },
    ],
    quiz: { q: 'Where does TypeScript belong if the server runs the compiled JavaScript?', options: ['dependencies', 'devDependencies', 'peerDependencies', 'It must be installed globally'], answer: 1, why: 'The compiler is needed only for the build. The running server imports the finished JavaScript.', notes: ['It would work, but it adds many megabytes that production never uses.', '', 'That is for libraries that expect the app to provide a package.', 'Then the version differs from machine to machine.'] },
  },

  {
    id: 'express-sqlite', after: 'rest-api', cat: 'web', icon: '🗃️', title: 'Build It: Express + SQLite CRUD API',
    tagline: 'The live-coding task: store records, read them back, change them, and get the details right.',
    covers: ['Express CRUD', 'SQLite', 'Prepared Statements', 'Status Codes'],
    definition: 'A **CRUD API** offers create, read, update and delete over HTTP. **SQLite** is a complete SQL database in a single file, used as a library inside your process, with no server to install. That makes it perfect for a live-coding task, for tests and for small apps.',
    realWorld: { title: 'forty minutes, shared screen', text: '"Build a notes API that saves to a database, and show the data again." Most candidates finish the four routes. The difference lies in the last ten minutes: does an empty title return 400 or crash? Does an unknown id return 404 or an empty 200? Is the SQL built by joining strings? A smaller solution with these three points scores higher.' },
    problem: 'You have an empty folder and one hour. In which order do you work, so that something runs after ten minutes and the end result still looks professional?',
    sim: { sims: [
      { label: 'POST /notes',
        code: "app.post('/notes', readNote, (req, res) => {\n  const { lastInsertRowid } = insert.run(req.note);\n  res.status(201)\n    .location(`/notes/${lastInsertRowid}`)\n    .json(one.get(lastInsertRowid));\n});",
        panels: [P('req', 'Request', 'list'), P('db', 'notes.db', 'list'), P('res', 'Response', 'list')],
        steps: [
          { l: 1, say: '`express.json()` has already parsed the body. The middleware `readNote` checks it.', set: { req: ['POST /notes', '{ "title": "Milk" }'], db: [], res: [] } },
          { l: 1, say: 'If the title is missing, it answers 400 and the handler **never runs**.', set: { req: ['POST /notes', '{ "title": "Milk" }  ✓ valid'] } },
          { l: 2, say: 'The prepared statement stores the row and returns its new id.', set: { db: ['!1 · Milk'] } },
          { l: 3, say: '**201 Created**, not 200.', set: { res: ['!201 Created'] } },
          { l: [4, 5], say: 'The `Location` header names the new address, and the body shows the saved row, including values set by the database.', set: { db: ['1 · Milk'], res: ['201 Created', '!Location: /notes/1', '!{ id: 1, title: "Milk", created_at: … }'] } },
        ] },
      { label: 'Injection attempt',
        code: "// ✗ never\ndb.exec(`INSERT INTO notes (title) VALUES ('${title}')`);\n\n// ✓ prepared statement\ndb.prepare('INSERT INTO notes (title) VALUES (?)').run(title);",
        panels: [P('in', 'title', 'list'), P('sql', 'What SQLite sees', 'list'), P('db', 'Tables', 'list')],
        steps: [
          { l: 2, say: 'A user sends a strange title.', set: { in: ["x'); DROP TABLE notes;--"], sql: [], db: ['notes'] } },
          { l: 2, say: 'Joined as text, the title ends the string and becomes **part of the command**.', set: { sql: ["INSERT … VALUES ('x');", '!DROP TABLE notes;'], db: ['~notes (gone)'] } },
          { l: 5, say: 'With a placeholder, the command is fixed first. The value is sent separately and stays a value.', set: { sql: ['INSERT … VALUES (?)', '!? = "x\'); DROP TABLE notes;--"'], db: ['notes'] } },
          { l: 5, say: 'The odd title is saved as harmless text. A prepared statement is also faster when it is used again.', set: { db: ["!notes: 1 row"] } },
        ] },
    ] },
    idea: [
      'A good order: **1.** `GET /health` runs. **2.** Table and `POST`. **3.** `GET` list and `GET` by id. **4.** `PUT` and `DELETE`. **5.** Validation, 404 and the error handler. **6.** Say what you would add with more time: tests, login, paging by key.',
      '**Status codes**: 200 read or changed, 201 created, 204 deleted without a body, 400 invalid input, 404 unknown id, 500 your mistake. `run()` returns `changes`. If it is 0, the id did not exist, and one query is enough to find out.',
      '`better-sqlite3` is **synchronous**. That sounds wrong in Node, but small queries on a local file take microseconds. Slow reports would block the event loop, so move those to a worker thread. Newer Node versions also ship `node:sqlite`, with a very similar interface.',
      'Leave out the `app.listen` call when the file is imported. Then tests can start the app on a free port with an in-memory database (`:memory:`).',
      '**When not SQLite?** When several servers have to write to the same data. The file lives on one machine, and only one writer can work at a time. Then choose Postgres or MySQL. The routes stay the same, only the queries become `await pool.query(…)`.',
    ],
    remember: ['Validate, then store, then answer.', 'Placeholders, never string joining.', '`changes === 0` means 404.', 'Error handler last, with four parameters.'],
    pitfalls: ['Forgetting `express.json()`: `req.body` is `undefined`.', 'Returning 200 with `null` for an unknown id.', 'Sending `err.message` to the user: it can reveal table names.', 'Storing the database file inside a container without a volume: the data is gone after the next deployment.'],
    code: { title: 'app.js, complete and runnable', lang: 'js', src: `// npm init -y && npm i express better-sqlite3 && npm i -D nodemon && npx nodemon app.js
const express = require('express');
const Database = require('better-sqlite3');

const db = new Database(process.env.DB_FILE || 'notes.db');
db.pragma('journal_mode = WAL');
db.exec(\`CREATE TABLE IF NOT EXISTS notes (
  id         INTEGER PRIMARY KEY,
  title      TEXT NOT NULL,
  body       TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
)\`);

const q = {                                             // prepared once, used for every request
  list:   db.prepare('SELECT * FROM notes ORDER BY id DESC LIMIT ? OFFSET ?'),
  one:    db.prepare('SELECT * FROM notes WHERE id = ?'),
  insert: db.prepare('INSERT INTO notes (title, body) VALUES (@title, @body)'),
  update: db.prepare('UPDATE notes SET title = @title, body = @body WHERE id = @id'),
  remove: db.prepare('DELETE FROM notes WHERE id = ?'),
};

const app = express();
app.use(express.json({ limit: '100kb' }));

const readNote = (req, res, next) => {
  const { title, body = '' } = req.body ?? {};
  if (typeof title !== 'string' || !title.trim() || typeof body !== 'string') {
    return res.status(400).json({ error: 'title is required' });
  }
  req.note = { title: title.trim(), body };
  next();
};
const notFound = (res) => res.status(404).json({ error: 'not found' });

app.get('/notes', (req, res) => {
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  res.json(q.list.all(20, (page - 1) * 20));
});
app.get('/notes/:id', (req, res) => {
  const note = q.one.get(req.params.id);
  return note ? res.json(note) : notFound(res);
});
app.post('/notes', readNote, (req, res) => {
  const { lastInsertRowid } = q.insert.run(req.note);
  res.status(201).location(\`/notes/\${lastInsertRowid}\`).json(q.one.get(lastInsertRowid));
});
app.put('/notes/:id', readNote, (req, res) => {
  const { changes } = q.update.run({ ...req.note, id: req.params.id });
  return changes ? res.json(q.one.get(req.params.id)) : notFound(res);
});
app.delete('/notes/:id', (req, res) => {
  return q.remove.run(req.params.id).changes ? res.sendStatus(204) : notFound(res);
});

app.use((err, req, res, _next) => {                     // last, and with four parameters
  if (err.status === 400) return res.status(400).json({ error: 'invalid JSON' });
  console.error(err);
  res.status(500).json({ error: 'internal error' });
});

module.exports = app;
if (require.main === module) app.listen(3000, () => console.log('http://localhost:3000'));` },
    interview: [
      { q: 'Build a Node server with Express that stores and returns records. Walk me through it.', a: 'Create the app, add `express.json()`, open the database and create the table. Then the routes: POST validates and returns 201, GET returns a list or one row, PUT and DELETE return 404 for unknown ids. An error handler comes last. All SQL uses placeholders.' },
      { q: 'Which middlewares do you use in Express?', a: '`express.json()` for bodies, `helmet` for security headers, `cors`, a rate limiter, a logger such as `pino-http`, authentication, validation, and an error handler with four parameters at the end. The order matters, because each request passes through them from top to bottom.' },
      { q: 'How would you store images in this backend?', a: 'Not in the database row. Receive the file as a stream with `multer` or `busboy`, check size and type, save it to object storage such as S3, and store only the key and metadata in the table. For large files, let the browser upload directly with a presigned URL.' },
      { q: 'How do you optimise a slow backend endpoint?', a: 'Measure first: is the time spent in the database, in another service or in JavaScript? Usually it is the database: add an index, remove N+1 queries, return fewer columns and use paging. Then cache, run independent calls in parallel, and move slow work to a queue.' },
    ],
    quiz: { q: '`DELETE /notes/99` runs, and `run()` returns `{ changes: 0 }`. What should the API answer?', options: ['200 with an empty body', '404 Not Found', '500 Internal Server Error', '201 Created'], answer: 1, why: 'No row was changed, so note 99 does not exist. 404 tells the client this clearly.', notes: ['It hides the fact that nothing was deleted.', '', 'Nothing broke on the server. The id was wrong.', 'That is for new records.'] },
  },
];
