/* Section 4: Browser, DOM & Node.js (full-stack) */
export const WEB = [
  {
    id: 'events', cat: 'web', icon: '🫧', title: 'DOM events: bubbling, capturing & delegation',
    tagline: 'A click travels down, hits the target, then bubbles back up.',
    ask: "\"Explain event bubbling and delegation\" and \"stopPropagation vs preventDefault\". Often followed by \"why is delegation good for lists?\"",
    idea: [
      "An event goes through **three phases**: **capturing** (window → … → parent), **target**, then **bubbling** (target → … → window). Listeners run in the **bubbling** phase by default; pass `{ capture: true }` to listen while it travels down.",
      "**Event delegation:** attach **one** listener on a parent and inspect `event.target` (use `target.closest(selector)`). It handles items added later, uses less memory than a listener per item, and is the foundation of how React attaches handlers.",
      "`event.stopPropagation()` stops the event travelling further; `stopImmediatePropagation()` also stops other listeners on the same element. `event.preventDefault()` cancels the **browser's default action** (link navigation, form submit) but does not stop propagation. `target` is what was clicked; `currentTarget` is the element the listener is on.",
      "Useful options: `{ once: true }`, `{ passive: true }` (promise not to call `preventDefault`, so scrolling stays smooth), and `AbortController` signals to remove many listeners at once. Not all events bubble (`focus`, `blur`, `mouseenter`: use `focusin`/`mouseover`).",
      "Play with the demo: click the innermost box and toggle capture and stopPropagation.",
    ],
    demo: 'bubble',
    codes: [{
      title: 'Delegation (browser)', src: `// one listener, works for items added later too
list.addEventListener('click', (e) => {
  const li = e.target.closest('li[data-id]');
  if (!li || !list.contains(li)) return;
  console.log('clicked item', li.dataset.id);
});

// capture vs bubble
parent.addEventListener('click', () => console.log('parent (capture)'), { capture: true });
child.addEventListener('click', () => console.log('child'));
parent.addEventListener('click', () => console.log('parent (bubble)'));
// click child => parent (capture), child, parent (bubble)

// cleanup many listeners at once
const ac = new AbortController();
window.addEventListener('resize', onResize, { signal: ac.signal });
window.addEventListener('scroll', onScroll, { signal: ac.signal, passive: true });
ac.abort(); // removes both` }],
    traps: ["`stopPropagation` can break analytics, dropdown-close logic and delegation higher up. Prefer checking `event.target`.", "`removeEventListener` needs the **same function reference**, so anonymous functions can't be removed (use a named function or an `AbortController`).", "In an inline `onclick=\"...\"` attribute, `this` is the element but the code runs in global scope: avoid inline handlers (also a CSP problem)."],
    qa: [
      { q: 'Event bubbling vs capturing?', a: "Capturing travels from the root down to the target; bubbling goes from the target back up. Handlers are bubble-phase by default; add `capture: true` for the capturing phase." },
      { q: 'What is event delegation and why use it?', a: "Attaching a single listener to a common ancestor and using `event.target` to determine the source. Fewer listeners, automatic support for dynamic children, simpler cleanup." },
      { q: 'stopPropagation vs preventDefault?', a: "`stopPropagation` stops the event moving to other elements; `preventDefault` stops the browser's default behaviour for the event. They are independent." },
      { q: 'target vs currentTarget?', a: "`target` is the innermost element that triggered the event; `currentTarget` is the element whose listener is currently running." },
    ],
    related: ['dom-perf', 'closures'],
  },
  {
    id: 'dom-perf', cat: 'web', icon: '🎞️', title: 'DOM performance: reflow, repaint & rAF',
    tagline: 'How the browser turns your DOM changes into pixels, and how to avoid making it redo work.',
    ask: "\"What is reflow vs repaint?\", \"how do you animate smoothly?\", \"how do you render 10,000 rows?\"",
    idea: [
      "Rendering pipeline: **DOM + CSSOM → render tree → layout (reflow) → paint → composite**. **Reflow/layout** recomputes sizes and positions (expensive, may cascade through the tree). **Repaint** redraws pixels without changing layout (cheaper). **Composite-only** changes (`transform`, `opacity`) run on the GPU and are cheapest.",
      "**Layout thrashing:** interleaving reads that force layout (`offsetHeight`, `getBoundingClientRect`, `scrollTop`) with writes (`style.width = ...`) in a loop forces a reflow on each iteration. Batch all reads first, then all writes.",
      "Tools: **`requestAnimationFrame`** runs your callback right before the next paint (use it for animation and visual updates); **`DocumentFragment`** / building HTML off-DOM then inserting once; **CSS classes** instead of many inline style changes; `will-change`/`transform` for animation; **virtualisation** (render only visible rows) for huge lists; **`requestIdleCallback`** for low-priority work.",
      "Also: `defer`/`async` on scripts, lazy-load images (`loading=\"lazy\"`), avoid long tasks (>50ms) so input stays responsive, and measure with the Performance panel and Core Web Vitals (LCP, INP, CLS).",
    ],
    codes: [{
      title: 'Thrashing vs batching (browser)', src: `// BAD: read/write/read/write forces layout every iteration
items.forEach((el) => { el.style.width = el.parentNode.offsetWidth + 'px'; });

// GOOD: batch reads, then writes
const widths = items.map((el) => el.parentNode.offsetWidth);
items.forEach((el, i) => { el.style.width = widths[i] + 'px'; });

// Insert many nodes with one DOM mutation
const frag = document.createDocumentFragment();
for (const row of rows) { const li = document.createElement('li'); li.textContent = row; frag.append(li); }
list.append(frag);

// Smooth animation: let the browser schedule it
function step(ts) { box.style.transform = 'translateX(' + (ts / 10 % 300) + 'px)'; requestAnimationFrame(step); }
requestAnimationFrame(step);` }],
    traps: ["`innerHTML +=` in a loop re-parses and rebuilds everything each time (and is an XSS risk with untrusted text: use `textContent`).", "`setTimeout`-based animation is not synced to the display refresh and janks; use `requestAnimationFrame`.", "Animating `top/left/width` triggers layout; animate `transform/opacity` instead."],
    qa: [
      { q: 'Reflow vs repaint?', a: "Reflow recalculates geometry (size, position) and often forces a repaint. Repaint only redraws visuals (colour, shadows). Avoid unneeded reflows by batching DOM reads and writes." },
      { q: 'What is requestAnimationFrame?', a: "A browser API that schedules a callback just before the next repaint (~60/s), pausing in background tabs. Best for animations and visual updates." },
      { q: 'How would you render a list of 100k items?', a: "Virtualise/window it (render only visible rows plus buffer), paginate or infinite-scroll, batch DOM writes, and avoid per-item listeners (delegate)." },
    ],
    related: ['events', 'event-loop'],
  },
  {
    id: 'storage', cat: 'web', icon: '🗄️', title: 'Browser storage: cookies, localStorage, sessionStorage, IndexedDB',
    tagline: 'Where to put data on the client, and what each option costs you.',
    ask: "\"Differences between the storage options\" and \"where do you store a JWT?\" (the security-minded answer matters).",
    idea: [
      "**Cookies**: ~4KB, **sent with every request** to the domain, can be `HttpOnly` (invisible to JS), `Secure`, `SameSite`, with an expiry. Right for **session identifiers** and anything the server needs.",
      "**localStorage**: ~5MB of strings, per origin, persists until cleared, **synchronous** (blocks the main thread), readable by any script on the page (so an XSS attack can steal it), not sent to the server. **sessionStorage**: same API but cleared when the tab closes.",
      "**IndexedDB**: large, structured, asynchronous, transactional database for offline apps and big data (use via a wrapper like `idb`). **Cache Storage** (service workers) holds Request/Response pairs for offline-first.",
      "**Rule of thumb:** auth tokens belong in `HttpOnly; Secure; SameSite` cookies, not `localStorage`; UI preferences in `localStorage`; large offline data in IndexedDB. Always wrap storage access in `try/catch` (private mode and quota errors) and `JSON.parse` defensively.",
    ],
    codes: [{
      title: 'Safe localStorage wrapper (browser)', src: `const store = {
  get(key, fallback = null) {
    try { const raw = localStorage.getItem(key); return raw === null ? fallback : JSON.parse(raw); }
    catch { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; }
    catch { return false; }          // quota exceeded / disabled
  },
};
store.set('theme', { mode: 'dark' });
store.get('theme');                   // { mode: 'dark' }

// server sets the auth cookie, JS can't read it:
// Set-Cookie: sid=abc123; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=3600` }],
    traps: ["`localStorage` only stores strings: `localStorage.setItem('n', 1)` returns `'1'` later.", "Storage events fire in *other* tabs only, handy for cross-tab sync.", "Cookies are sent on every request, including images, so large cookies slow everything down."],
    qa: [
      { q: 'localStorage vs sessionStorage vs cookies?', a: "localStorage: persistent, ~5MB, client only. sessionStorage: per-tab, cleared on close. Cookies: ~4KB, sent to the server each request, support expiry and security flags." },
      { q: 'Where should you store a JWT / session token?', a: "Prefer an `HttpOnly`, `Secure`, `SameSite` cookie so JavaScript (and XSS) can't read it. `localStorage` is convenient but exposed to any injected script." },
      { q: 'When would you use IndexedDB?', a: "For larger structured data, offline-first apps, blobs/files, and when you need indexed queries asynchronously." },
    ],
    related: ['cors', 'abort'],
  },
  {
    id: 'cors', cat: 'web', icon: '🛂', title: 'CORS & the same-origin policy',
    tagline: 'The browser protects users by default; the server opts in to sharing.',
    ask: "Every full-stack candidate gets asked \"why do I see a CORS error?\" and \"what is a preflight?\" Know that it is enforced by the **browser**, not the server.",
    idea: [
      "The **same-origin policy** stops a page from reading responses from a different **origin** (scheme + host + port). `https://app.com` and `https://api.app.com` are different origins.",
      "**CORS** (Cross-Origin Resource Sharing) is how a server **relaxes** that rule using response headers such as `Access-Control-Allow-Origin`. The request is still *sent*; the browser decides whether your JS may read the response.",
      "**Simple requests** (GET/HEAD/POST with basic headers and content types) go straight through. Anything else (custom headers like `Authorization`, `PUT`/`DELETE`, `application/json`) triggers a **preflight**: an automatic `OPTIONS` request asking \"may I?\". The server answers with `Access-Control-Allow-Methods/Headers` and the browser then sends the real request. `Access-Control-Max-Age` caches the preflight.",
      "With **credentials** (cookies), you need `credentials: 'include'` on the client and the server must return a **specific** origin (not `*`) plus `Access-Control-Allow-Credentials: true`. CORS is **not** security against attackers calling your API directly (curl ignores it) or against CSRF; it only protects the browser's read access.",
    ],
    codes: [{
      title: 'The headers involved', src: `// Browser page at https://app.com calls https://api.com with JSON + token
// 1) preflight (automatic):
//   OPTIONS /orders
//   Origin: https://app.com
//   Access-Control-Request-Method: POST
//   Access-Control-Request-Headers: content-type, authorization
// 2) server answers:
//   Access-Control-Allow-Origin: https://app.com
//   Access-Control-Allow-Methods: GET, POST
//   Access-Control-Allow-Headers: content-type, authorization
//   Access-Control-Allow-Credentials: true
//   Access-Control-Max-Age: 600

// Express example
app.use((req, res, next) => {
  res.set('Access-Control-Allow-Origin', 'https://app.com');
  res.set('Vary', 'Origin');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});` }],
    traps: ["Setting `Access-Control-Allow-Origin: *` together with credentials is rejected by browsers.", "A CORS error in the console often hides a real server error (500) that simply lacks CORS headers.", "Dev proxies (Vite/webpack `proxy`) avoid CORS locally but don't fix production."],
    qa: [
      { q: 'What is CORS and who enforces it?', a: "A mechanism where servers declare which other origins may read their responses via HTTP headers. The browser enforces it; non-browser clients ignore it." },
      { q: 'What is a preflight request?', a: "An automatic `OPTIONS` request the browser sends before a non-simple cross-origin request, to confirm the server allows the method and headers." },
      { q: 'How do you fix a CORS error?', a: "On the server, return correct `Access-Control-Allow-*` headers for the allowed origin (and handle `OPTIONS`). Or serve front and API from one origin / use a reverse proxy. Never fix it by disabling security in the browser." },
    ],
    related: ['storage', 'abort'],
  },
  {
    id: 'observers', cat: 'web', icon: '👁️', title: 'Observers & lazy loading',
    tagline: 'Let the browser tell you when something changes instead of polling for it.',
    ask: "\"Implement lazy loading / infinite scroll\" is a classic: the right answer is `IntersectionObserver`, not a scroll listener.",
    idea: [
      "**`IntersectionObserver`** fires when an element enters/leaves the viewport (or another root). Perfect for **lazy-loading images**, **infinite scroll** sentinels, scroll-triggered animation and view-time analytics, without scroll handlers or layout reads.",
      "**`ResizeObserver`** reports element size changes (responsive components, charts). **`MutationObserver`** reports DOM changes (microtask-timed). **`PerformanceObserver`** collects metrics such as LCP and long tasks.",
      "Native lazy loading: `<img loading=\"lazy\">`. Code-splitting: dynamic `import()`. Also `<link rel=\"preload\">`, responsive `srcset` and modern formats (AVIF/WebP).",
      "Always `unobserve`/`disconnect` observers when done, to avoid leaks.",
    ],
    codes: [{
      title: 'Lazy images and infinite scroll (browser)', src: `const io = new IntersectionObserver((entries, obs) => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    const img = entry.target;
    img.src = img.dataset.src;          // start loading only when near the viewport
    obs.unobserve(img);
  }
}, { rootMargin: '200px' });             // begin 200px before it appears
document.querySelectorAll('img[data-src]').forEach((img) => io.observe(img));

// infinite scroll: observe a sentinel at the bottom of the list
const sentinel = document.querySelector('#sentinel');
new IntersectionObserver(([e]) => { if (e.isIntersecting) loadNextPage(); }).observe(sentinel);` }],
    traps: ["Observers deliver entries asynchronously, not instantly.", "An infinite scroll that never unobserves or dedupes pages can fire repeated loads.", "Setting width/height (or aspect-ratio) on lazy images avoids layout shift (CLS)."],
    qa: [
      { q: 'How would you implement lazy loading of images?', a: "Use `loading=\"lazy\"`, or an `IntersectionObserver` that swaps `data-src` into `src` when the image approaches the viewport." },
      { q: 'Why is IntersectionObserver better than a scroll listener?', a: "It runs off the main scroll path, is batched, needs no layout reads like `getBoundingClientRect` on every event, and is simpler to write." },
    ],
    related: ['dom-perf', 'events'],
  },
  {
    id: 'node-runtime', cat: 'web', icon: '🟢', title: 'Node.js runtime: event loop phases & concurrency',
    tagline: 'Same language, different host: libuv, phases, nextTick and the thread pool.',
    ask: "For full-stack/backend roles: \"is Node single-threaded?\", \"nextTick vs setImmediate vs setTimeout\", \"how do you use multiple cores?\"",
    idea: [
      "Node runs your JavaScript on **one main thread** but uses **libuv** for non-blocking I/O: network is handled by the OS, and file system / DNS / crypto / zlib use a **thread pool** (4 threads by default, `UV_THREADPOOL_SIZE`). So Node is \"single-threaded for your code, multi-threaded underneath\".",
      "Event-loop **phases** in order: **timers** (`setTimeout/Interval`) → pending callbacks → idle/prepare → **poll** (I/O callbacks, waits for new I/O) → **check** (`setImmediate`) → close callbacks. Between each callback Node drains **`process.nextTick`** first, then the **promise microtask queue**.",
      "So: `nextTick` > promise microtasks > `setTimeout`/`setImmediate`. From the main module `setTimeout(0)` vs `setImmediate` order is non-deterministic, but inside an **I/O callback** `setImmediate` is always first.",
      "**Scaling:** CPU-heavy code blocks every request, so offload it to **`worker_threads`**. To use all cores run multiple processes with the **`cluster`** module or a process manager (PM2, containers behind a load balancer). Never block with `*Sync` APIs in a server.",
    ],
    codes: [{
      title: 'Ordering in Node (output shown for Node 22)', node: true, src: `process.nextTick(() => console.log('nextTick'));
Promise.resolve().then(() => console.log('promise'));
queueMicrotask(() => console.log('queueMicrotask'));
console.log('sync');`, out: `sync
nextTick
promise
queueMicrotask` }],
    traps: ["A recursive `process.nextTick` starves I/O completely (worse than microtask starvation).", "`setImmediate` and `setTimeout(0)` from the main module can come in either order.", "`JSON.parse` of huge payloads or a regex with catastrophic backtracking blocks the whole server."],
    qa: [
      { q: 'Is Node.js single-threaded?', a: "Your JS runs on one thread, but libuv's thread pool and the OS handle I/O in parallel, and you can add threads via `worker_threads` or processes via `cluster`." },
      { q: 'process.nextTick vs setImmediate vs setTimeout 0?', a: "`nextTick` runs right after the current operation (before promises), `setTimeout` runs in the timers phase, `setImmediate` runs in the check phase after poll. Order: nextTick, microtasks, then timers/immediate." },
      { q: 'How do you use multiple CPU cores in Node?', a: "Spawn several processes with `cluster` (or PM2/containers behind a load balancer) for request throughput, and `worker_threads` to parallelise CPU-heavy tasks inside one process." },
      { q: 'How do you handle CPU-intensive work in a Node API?', a: "Move it to a worker thread or a separate service/queue, chunk it, or use native addons, so the event loop keeps serving requests." },
    ],
    related: ['event-loop', 'streams', 'memory'],
  },
  {
    id: 'streams', cat: 'web', icon: '🚰', title: 'Streams, Buffers & backpressure',
    tagline: 'Process data piece by piece instead of loading it all into memory.',
    ask: "\"How do you serve a 2GB file?\", \"what is backpressure?\" and \"what is a Buffer?\"",
    idea: [
      "A **stream** handles data in **chunks**. Four types: **Readable**, **Writable**, **Duplex** (both) and **Transform** (modifies data in transit). HTTP requests/responses, files, sockets and `process.stdin/stdout` are all streams. Memory stays flat even for huge files.",
      "**Backpressure**: a fast producer must not overwhelm a slow consumer. `writable.write()` returns `false` when its buffer is full; the producer should pause until the `'drain'` event. `pipeline()` / `pipe()` handle this and error cleanup for you.",
      "A **Buffer** is a fixed-size chunk of raw bytes outside the V8 heap (`Uint8Array` subclass). `Buffer.from('héllo')` has 6 bytes for 5 characters (UTF-8). Encodings: `utf8`, `hex`, `base64`.",
      "Modern code uses `for await...of` over a readable and `stream/promises.pipeline`. The browser has the same idea with the **Streams API** (`response.body.getReader()`), useful for progressive rendering and large downloads.",
    ],
    codes: [{
      title: 'A Transform pipeline and Buffers (output shown for Node 22)', node: true, src: `const { Readable, Transform } = await import('node:stream');
const { pipeline } = await import('node:stream/promises');

const upper = new Transform({
  objectMode: true,
  transform(chunk, enc, cb) { cb(null, String(chunk).toUpperCase()); },
});
const chunks = [];
await pipeline(Readable.from(['a', 'b', 'c']), upper, async function (src) {
  for await (const c of src) chunks.push(c);
});
console.log(chunks);
console.log(Buffer.from('héllo').length, 'héllo'.length, Buffer.from('hi').toString('hex'), Buffer.from('aGk=', 'base64').toString());`,
      out: `[ 'A', 'B', 'C' ]
6 5 6869 hi` }],
    traps: ["`fs.readFile` on a huge file loads it entirely in memory; use `createReadStream`.", "Ignoring `write()`'s return value causes unbounded memory growth.", "Without `pipeline`, an error in one stream leaves the others open (leaks)."],
    qa: [
      { q: 'What are streams and why use them?', a: "Abstractions for reading/writing data sequentially in chunks. They keep memory low and let you start processing before all data has arrived." },
      { q: 'What is backpressure?', a: "A signal that a consumer can't keep up. `write()` returns false and the producer waits for `drain`; `pipe`/`pipeline` do this automatically." },
      { q: 'What is a Buffer?', a: "A fixed-length sequence of bytes allocated outside the JS heap, used for binary data such as files, network packets and encodings." },
    ],
    related: ['node-runtime', 'memory'],
  },
];
