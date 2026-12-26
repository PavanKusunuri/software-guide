/* Frontend interview questions 11–15. Same shape as part1.js. */
export const PART3 = [
  {
    id: 'monitoring', n: 11, cat: 'production', icon: '📡', title: 'Frontend monitoring and logging',
    question: 'How would you implement a robust frontend monitoring and logging system?',
    quick: "I’d collect four signals: **errors**, **performance** (Web Vitals), **user-flow events** and **breadcrumbs** for context. A small SDK in the browser samples them, removes personal data, batches them and sends them with `sendBeacon`, so it never blocks the app. On the server I’d apply private source maps, group similar errors and link everything to a **release** and a trace id. Alerts are based on user impact, such as checkout success rate, not on every single error. For most teams I’d buy the platform and build only the thin wrapper around it.",
    testing: "Can you design a **system**, not only “add Sentry”? Listen for sampling, privacy, source maps, alert fatigue and what happens when the monitoring itself fails.",
    tryIt: ['Press **Ship a broken release** and note the time to alert. Then press **Roll back**.', 'Set sampling to 1% and turn off **Always keep errors**. Ship it again: the alert is late or never comes.', 'Turn off **Batch** and compare the number of network requests.', 'Turn off **Scrub** and read the payload. That is how passwords and tokens end up in log tools.'],
    explain: [
      { h: 'What to collect', p: ["**Errors**: uncaught exceptions, unhandled promise rejections, failed files, React errors from error boundaries, and failed API calls. **Performance**: LCP, INP and CLS from real users, plus your own timings such as “time until search results appear”. **Flow events**: checkout started, payment sent, order confirmed. The gap between them reveals silent failures that throw no error. **Breadcrumbs**: the last 20–50 actions before an error, which explain how the user got there."] },
      { h: 'How to send it', p: ["Monitoring must never slow down or break the product. Put events in a queue, send them in batches every few seconds, and send the rest when the page is hidden. Use the `visibilitychange` event: `unload` is unreliable on phones, where the system simply kills background tabs. `navigator.sendBeacon` and `fetch` with `keepalive` survive a closing page, but both are limited to about 64 KB in flight, so keep payloads small."] },
      { h: 'Make the data usable', p: ["`a.b is not a function at main.4f2c.js:1:88213` helps nobody. Upload **source maps** privately during the build and remove them from the public files. Tag each event with release, route **pattern** (`/product/:id`, not the full URL), browser and active flags. Group errors by a fingerprint (type + top stack frames), so that 50,000 events become one issue."] },
      { h: 'Alert on what users feel', p: ["If each new error sends a message, people mute the channel within a week. Choose a few **service-level objectives**, for example “99.5% of checkouts succeed”, and alert when the error budget burns quickly. Send new errors after a deploy to the team that made the deploy. Everything else goes to a weekly review."] },
    ],
    terms: [
      { t: 'RUM', d: 'Real User Monitoring: measurements from actual visits.' },
      { t: 'Breadcrumbs', d: 'A short trail of actions that led to an error.' },
      { t: 'Source map', d: 'A file that maps minified code back to your source.' },
      { t: 'SLO', d: 'A target for reliability, such as 99.5% successful checkouts.' },
    ],
    steps: [
      { t: 'Decide the questions', d: '“Is checkout working right now?” Collect only what answers them.' },
      { t: 'Capture', d: 'Global handlers, error boundaries, web-vitals, flow events.' },
      { t: 'Clean', d: 'Allow-list fields, remove personal data, sample.' },
      { t: 'Send', d: 'Batch, beacon, cap per session, fail silently.' },
      { t: 'Enrich', d: 'Source maps, release, route pattern, trace id.' },
      { t: 'Act', d: 'Dashboards per flow, alerts on user impact, an owner for each alert.' },
    ],
    code: { title: 'A small, polite telemetry client', lang: 'js', src: `const queue = [];
const crumbs = [];
const sampled = Math.random() < 0.1;            // decide once per session
let budget = 100;                               // protects us from error loops

const clean = (s) => String(s)
  .replace(/[\\w.+-]+@[\\w-]+\\.[\\w.]+/g, '[email]')
  .replace(/(token|key|password)=[^&\\s]+/gi, '$1=[removed]');

export function crumb(text) {
  crumbs.push(clean(text)); if (crumbs.length > 30) crumbs.shift();
}

export function track(type, data) {
  if (type !== 'error' && !sampled) return;     // errors are always kept
  if (budget-- <= 0) return;
  queue.push({ type, ...data, at: Date.now(),
    release: __RELEASE__, route: currentRoutePattern() });
  if (queue.length >= 20) flush();
}

function flush() {
  if (!queue.length) return;
  const body = JSON.stringify(queue.splice(0));
  if (!navigator.sendBeacon('/telemetry', body)) {
    fetch('/telemetry', { method: 'POST', body, keepalive: true }).catch(() => {});
  }
}
setInterval(flush, 5000);
addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') flush();
});

const onError = (err) => track('error', {
  name: err?.name, message: clean(err?.message ?? err),
  stack: clean(err?.stack ?? ''), crumbs: [...crumbs],
});
addEventListener('error', (e) => onError(e.error ?? e.message));
addEventListener('unhandledrejection', (e) => onError(e.reason));

// React 19: one place for render errors
createRoot(el, { onUncaughtError: onError, onCaughtError: onError });` },
    good: ['Name four signals, not just errors.', 'Mention `visibilitychange` and `sendBeacon`, and explain why.', 'Talk about privacy without being asked.', 'Link errors to releases, so rollback is an easy decision.'],
    avoid: ['Sending `console.log` output to a server.', 'Publishing source maps with your production files by accident.', 'Alerting on each exception.', 'Sampling errors and vitals at the same low rate.'],
    follow: [
      { q: 'Why don’t error boundaries catch everything?', level: 'Common', a: "They catch errors during **rendering**, in effects and in lifecycle methods of the components below them. Nothing else.", points: ["Not caught: event handlers, `setTimeout`, promises, server rendering, and errors in the boundary itself.", "So you also need `window` listeners for `error` and `unhandledrejection`.", "Errors thrown inside the `startTransition` that `useTransition` returns **are** passed on to the nearest boundary in React 19.", "Place boundaries around independent sections, not only one around the whole app."] },
      { q: 'The error message is only “Script error.” What does it mean?', level: 'Deeper', a: "The error came from a script on **another origin**, and the browser hides the details for security reasons.", points: ["Load the script with `crossorigin=\"anonymous\"` **and** have its server send `Access-Control-Allow-Origin`.", "Both are needed. With only the attribute, the script will not load at all.", "Many of these come from browser extensions or in-app browsers. Filter out what you do not own."] },
      { q: 'How do you connect a frontend error to the backend log?', level: 'Deeper', a: "With a shared **trace id** that travels with the request.", points: ["OpenTelemetry’s browser SDK adds the standard `traceparent` header to `fetch` calls.", "Allow the header in your CORS settings, and send it only to your own domains.", "The backend continues the same trace, so you see click → API → database on one timeline.", "Show the id in the error screen (“Reference: 7f3a…”), so that support can find the exact request."] },
      { q: 'Ad blockers stop your telemetry. Is that a problem, and what do you do?', level: 'Curveball', a: "It leaves a blind spot, and you should **know its size** before trying to avoid it.", points: ["Compare server-side order counts with frontend events. The difference is what you are missing.", "Sending error reports through your own domain (`/telemetry`) is common and reasonable for operational data.", "Do **not** use the same trick to bypass a user’s choice about marketing tracking. That is a matter of trust and, in many places, of law.", "Measure the most important numbers, such as successful payments, on the server."] },
      { q: 'Costs are growing: 2 billion events a month. How do you cut them and still catch problems?', level: 'Deeper', a: "Keep what is **rare and important**, and sample what is frequent and similar.", points: ["Errors: keep all, but limit repeats: the first 10 of the same fingerprint per session.", "Vitals: 5–10% of sessions is plenty for a stable p75 on busy routes. Use 100% on low-traffic ones.", "Sample whole **sessions**, not single events, so that each story you keep is complete.", "Session replay: record only sessions with an error.", "Keep raw data for 14–30 days and aggregates for a year. Delete events that no dashboard uses."] },
    ],
    quiz: { q: 'Which moment is the most reliable for sending the last events on a phone?', options: ['`visibilitychange`, when the page becomes hidden', 'The `unload` event', '`beforeunload`', 'After a 30-second timer'], answer: 0, why: 'Mobile systems often kill background tabs without firing `unload`. Becoming hidden is usually the last event you can rely on.' },
  },
  {
    id: 'main-thread', n: 12, cat: 'browser', icon: '🧵', title: 'Large data, responsive main thread',
    question: 'You need to render a large dataset without blocking the main thread. How do you approach it?',
    quick: "I’d separate the two halves of the problem: **calculating** and **rendering**. Heavy calculation, such as parsing, sorting or aggregating, goes to a **Web Worker**. If it must stay on the main thread, I’d split it into chunks and **yield** in between, so clicks can get through. For rendering, I’d virtualise and mark the update as non-urgent with `startTransition` or `useDeferredValue`. The target is no task longer than 50 ms. And I’d ask whether the server could do the work instead.",
    testing: "Do you understand the **event loop**? Many candidates believe that `async` or a Promise makes heavy code non-blocking. It does not.",
    tryIt: ['Press **Sync loop** and try to click the counter. The ball stops and your clicks have to wait.', 'Press **Chunk + yield** and click again. It responds, and you get a progress bar for free.', 'Press **Web Worker**. The main thread has nothing to do, so the ball stays smooth.', 'Compare the table: total time is similar, and the *freeze* is what changed.'],
    explain: [
      { h: 'One thread for everything', p: ["The browser’s main thread runs your JavaScript, handles clicks, calculates layout and paints. It does **one thing at a time**. While a 900 ms loop runs, the page can’t react to anything. A 60 Hz screen needs a frame each 16.7 ms, and any task above 50 ms counts as a *long task* because users begin to notice the delay."] },
      { h: 'Why async does not help', p: ["`await` pauses while waiting for something *external*, such as the network. Your own loop is not waiting, it is **working**, and it still does so on the main thread. Even `Promise.resolve().then(heavy)` blocks, because promise callbacks (microtasks) all run **before** the browser gets another chance to paint. To really give way you need a new **task**: `scheduler.yield()`, a `MessageChannel` message or `setTimeout`."] },
      { h: 'Option A: chunk and yield', p: ["Work for about 5–10 ms, then let the browser breathe, and continue. `scheduler.yield()` is made for this: it puts the rest of your work at the **front** of the queue, so others can’t push it far back. It is available in Chrome, Edge and Firefox but not in Safari at the time of writing, so keep a `setTimeout` fallback. One detail that impresses interviewers: yielding lets *clicks* in, but Chrome may still run your next chunk before it paints. If an animation must stay smooth, also wait for a `requestAnimationFrame` now and then, as the demo does. Choose this when the work needs the DOM or is only moderately heavy."] },
      { h: 'Option B: Web Worker', p: ["A worker is a real second thread. It has no DOM, and data travels by **copy** (structured clone), so sending 50 MB of objects costs time on the main thread too. Send an `ArrayBuffer` as a *transferable* and it moves without copying. Better still, let the worker fetch the data itself and return only the rows the screen needs."] },
      { h: 'Then the rendering half', p: ["React’s `startTransition` makes an update **interruptible**: React renders in small pieces and stops if the user types. But it cannot interrupt a single slow component, and it does not help with DOM size. So combine it with virtualisation (question 1), or draw on a `<canvas>` for charts with tens of thousands of points."] },
    ],
    terms: [
      { t: 'Long task', d: 'Anything that keeps the main thread busy for over 50 ms.' },
      { t: 'Yielding', d: 'Pausing your work so that the browser can handle input and paint.' },
      { t: 'Structured clone', d: 'The deep copy made when data is sent to a worker.' },
      { t: 'Transferable', d: 'Memory that is handed over to a worker rather than copied.' },
    ],
    steps: [
      { t: 'Measure', d: 'Which part is long: parsing, calculating or rendering?' },
      { t: 'Do less', d: 'Can the server filter, aggregate or page the data?' },
      { t: 'Move it', d: 'Pure calculation goes to a worker.' },
      { t: 'Split it', d: 'What stays: chunks of 5–10 ms with a yield.' },
      { t: 'Render less', d: 'Virtualise, transition, or canvas.' },
      { t: 'Show progress', d: 'First rows early, progress for the rest, and a way to cancel.' },
    ],
    code: { title: 'Both approaches, ready to use', lang: 'js', src: `// A. Stay on the main thread, but give way every few milliseconds
const yieldToMain = () =>
  globalThis.scheduler?.yield
    ? scheduler.yield()
    : new Promise((r) => setTimeout(r, 0));

export async function processInChunks(rows, handle, signal) {
  let deadline = performance.now() + 8;
  for (const row of rows) {
    handle(row);
    if (performance.now() >= deadline) {
      await yieldToMain();
      signal?.throwIfAborted();                 // the user navigated away
      deadline = performance.now() + 8;
    }
  }
}

// B. stats.worker.js: fetch, parse and aggregate off the main thread
self.onmessage = async ({ data }) => {
  const rows = await (await fetch(data.url)).json();
  const byDay = new Map();
  for (const r of rows) byDay.set(r.day, (byDay.get(r.day) ?? 0) + r.amount);
  self.postMessage([...byDay]);                 // small result, cheap to copy
};

// Using it in React
useEffect(() => {
  const worker = new Worker(new URL('./stats.worker.js', import.meta.url),
                            { type: 'module' });
  worker.onmessage = (e) => startTransition(() => setTotals(e.data));
  worker.onerror = (e) => setError(e.message);
  worker.postMessage({ url: '/api/transactions' });
  return () => worker.terminate();
}, []);` },
    good: ['Split the answer into calculation and rendering.', 'Explain why a Promise still blocks.', 'Mention the cost of copying data to a worker.', 'Offer first results early, together with cancellation.'],
    avoid: ['“I’d make the function async.”', 'Using a worker for 5 ms of work: starting it costs more.', '`requestIdleCallback` for work the user is waiting for. It may be delayed for long, and Safari does not have it by default.', 'Forgetting to `terminate()` the worker.'],
    follow: [
      { q: 'What is the difference between a microtask and a task, and why does it matter here?', level: 'Common', a: "After each task, the browser runs **all** microtasks and only then considers painting. If microtasks keep adding microtasks, the screen never updates.", points: ["**Tasks**: `setTimeout`, clicks, messages. **Microtasks**: promise callbacks, `queueMicrotask`, `MutationObserver`.", "`await null` in a loop therefore does not let the browser paint.", "Classic question, what is the order: `setTimeout(A)`, `Promise.then(B)`, `C()`? The answer is **C, B, A**."], code: { title: 'Which one freezes the page?', lang: 'js', src: `for (const r of rows) { work(r); await null; }          // ✘ still frozen
for (const r of rows) { work(r); await yieldToMain(); } // ✔ responsive
// (yield every ~8 ms in practice, not after each row)` } },
      { q: 'startTransition or a Web Worker: when do you use which?', level: 'Common', a: "`startTransition` is for slow **rendering**. A worker is for slow **calculation**.", points: ["A transition is still on the main thread. React pauses *between* components, never inside one.", "If one component runs a 300 ms loop, the transition can’t help. Move that loop into a worker.", "If you have 500 components of 1 ms each, a worker can’t help (it has no DOM). Use a transition, or render fewer."] },
      { q: 'How do you handle a 200 MB CSV file in the browser?', level: 'Deeper', a: "**Stream it**. Never load all of it into one string.", points: ["`file.stream()` with `TextDecoderStream` gives small pieces. Keep the incomplete last line for the next piece.", "Do this in a worker and send back progress plus the first 100 rows at once.", "Store columns in typed arrays (`Float64Array`), which use far less memory than objects.", "For real analysis, consider DuckDB-Wasm, or upload the file and let the server do it."] },
      { q: 'What about SharedArrayBuffer or WebAssembly?', level: 'Deeper', a: "Both are useful for special cases, and neither solves blocking by itself.", points: ["**WebAssembly** can make number-heavy code faster, but on the main thread it still blocks. Run it in a worker.", "**SharedArrayBuffer** lets threads share memory without copying. It requires cross-origin isolation headers (COOP and COEP), which can break third-party embeds.", "Begin with a plain worker and transferables. That is enough for most products."] },
      { q: 'The work happens in a worker, but the page still freezes for 400 ms when the result arrives. Why?', level: 'Curveball', a: "The freeze moved to the **handover**: either the main thread is unpacking a very large message, or React is rendering a very large result.", points: ["Record a profile. A long block in the message event is the structured clone. A long React block is rendering.", "Copy problem: send less (only the visible page), or transfer an `ArrayBuffer`.", "Render problem: virtualise, and wrap the `setState` in `startTransition`.", "Good design: the **worker keeps the data**, and the UI asks for “rows 200 to 240, sorted by price”."] },
    ],
    quiz: { q: 'You change `function sortAll()` to `async function sortAll()`, and the page still freezes. Why?', options: ['`await` is missing in front of the call', 'Async functions are slower', 'The sort still runs on the main thread; `async` does not move work elsewhere', 'The browser needs a flag for async'], answer: 2, why: '`async` only changes how the result is delivered. CPU work still occupies the main thread until it is split up or moved to a worker.' },
  },
  {
    id: 'ab-testing', n: 13, cat: 'delivery', icon: '🧪', title: 'Safe A/B testing',
    question: 'How would you implement A/B testing without affecting current users?',
    quick: "I’d put the new version behind a **feature flag** and enrol a small share of users, while everyone else gets exactly what they have today. Assignment comes from a **hash of a stable user id**, so each person always sees the same version, on every device where they’re logged in. I’d decide it on the **server or edge**, before the page is drawn, to avoid flicker. Guardrail metrics such as errors and speed trigger an automatic **kill switch**. And I’d fix the success metric and sample size *before* starting, so we don’t fool ourselves.",
    testing: "Engineering **and** statistics: consistent assignment, no flicker, safe fallback, clean-up, and the discipline not to stop the test early.",
    tryIt: ['Let several visits pass with **hash(user id)**. Nobody’s letter changes.', 'Raise the rollout from 20% to 60%. New people join, and nobody switches sides.', 'Change to **random each visit**. Yellow rings appear: those users have seen both versions.', 'Turn on **Version B has a bug** with and without the guardrail, and compare “Bad experiences”.'],
    explain: [
      { h: 'Stable assignment', p: ["`Math.random()` on each visit would move buttons around for the same person and ruin the data. Instead calculate `hash(experimentId + userId) % 100`. The same input always gives the same number, so there is nothing to store, and any server can calculate it.", "Include the **experiment id** in the hash. Otherwise the same people would be the test group in every experiment, and the effects would mix. Use a second hash to decide who takes part at all. Then you can go from 5% to 50% and nobody changes group."] },
      { h: 'No flicker', p: ["If the decision is made in the browser after loading, users see version A for a moment and then B. This **flicker** annoys people and distorts the result. Decide in edge middleware or during server rendering, and send HTML that is already correct. For a purely client-side app, load the flags before the first render, with a short timeout and the current version as the default."] },
      { h: 'Protecting everyone else', p: ["The **fallback is always the current version**: if the flag service is slow or down, nothing changes. Ramp up in steps (1% → 5% → 25% → 50%) and watch **guardrails**: error rate, INP, checkout completion. Load variant B’s code only for users in B, so the bundle doesn’t grow for all others. The kill switch must work without a deploy."] },
      { h: 'Results you can trust', p: ["Write down one primary metric, the smallest improvement that matters, and the number of users needed. For a 5% conversion rate and a wish to detect a rise to 5.5%, you need roughly **30,000 users per version**. Run for full weeks, because weekends differ. Looking at the results daily and stopping at the first “significant” value produces false winners.", "Also check the split. If you wanted 50/50 and got 52/48 with 100,000 users, something is broken. This is called a **sample ratio mismatch**, and it makes the result worthless until you explain it."] },
    ],
    terms: [
      { t: 'Bucketing', d: 'Assigning a user to a version with a hash.' },
      { t: 'Exposure event', d: 'A log entry made when a user really sees the tested part.' },
      { t: 'Guardrail', d: 'A metric that must not get worse, whatever else improves.' },
      { t: 'SRM', d: 'Sample ratio mismatch: the groups are not the size you planned.' },
    ],
    steps: [
      { t: 'Write a hypothesis', d: '“A shorter form raises completed sign-ups by 5%, because…”' },
      { t: 'Calculate the size', d: 'Users needed and duration. If it takes a year, do not test.' },
      { t: 'Build behind a flag', d: 'The current version is the default and the fallback.' },
      { t: 'Test A against A', d: 'Two identical versions must show no difference. This checks your setup.' },
      { t: 'Ramp up', d: '1% → 5% → 50%, with guardrails and a kill switch.' },
      { t: 'Decide and delete', d: 'Ship or drop it, then remove the flag and the losing code.' },
    ],
    code: { title: 'Assignment at the edge, no flicker', lang: 'js', src: `// Same input, same number between 0 and 99.99. Nothing to store.
async function bucket(text) {
  const bytes = new TextEncoder().encode(text);
  const hash = new DataView(await crypto.subtle.digest('SHA-256', bytes));
  return (hash.getUint32(0) % 10000) / 100;
}

export async function assign(exp, userId) {
  if (!exp.enabled) return 'control';                          // kill switch
  if (await bucket(exp.id + ':enrol:' + userId) >= exp.rollout) return 'control-out';
  return (await bucket(exp.id + ':arm:' + userId)) < 50 ? 'control' : 'treatment';
}

// Edge middleware: decide before any HTML is sent
export default async function middleware(request) {
  const userId = getCookie(request, 'uid') ?? crypto.randomUUID();
  let arm = 'control';
  try { arm = await assign(await getExperiment('checkout-v2'), userId); }
  catch { /* flag service down: everyone keeps today's version */ }

  const response = await render(request, { arm });
  response.headers.append('Set-Cookie',
    'uid=' + userId + '; Path=/; Max-Age=31536000; Secure; HttpOnly; SameSite=Lax');
  return response;
}

// In the component: log only when the user really sees it
function Checkout({ arm }) {
  useEffect(() => { track('exposure', { exp: 'checkout-v2', arm }); }, [arm]);
  return arm === 'treatment' ? <NewCheckout /> : <OldCheckout />;
}` },
    good: ['Explain hashing with the experiment id, not only “use a cookie”.', 'Default to the current version when anything fails.', 'Bring up flicker, exposure events and SRM.', 'Mention that flags must be removed afterwards.'],
    avoid: ['Random assignment on each page load.', 'Stopping as soon as the p-value looks good.', 'Counting users who never reached the tested page.', 'Running tests on prices or medical content without legal and ethical review.'],
    follow: [
      { q: 'How do you keep the version the same before and after login?', level: 'Deeper', a: "Decide what identifies a person **for this experiment**, and don’t change it halfway.", points: ["If the test is about sign-up, use an anonymous cookie id during the whole test.", "If it’s about a logged-in feature, enrol only logged-in users and hash the account id. That also gives the same version on phone and laptop.", "If you must cross the border, save the assignment at login and let the first one win.", "Users who saw both versions are excluded from the analysis."] },
      { q: 'What is the difference between a feature flag, a canary release and an A/B test?', level: 'Common', a: "They share the same mechanism but answer different questions.", points: ["**Feature flag**: *can I turn it on and off?* A switch in the code.", "**Canary**: *is it safe?* A few users first, watching errors.", "**A/B test**: *is it better?* A random split and statistics about user behaviour.", "A typical order: build behind a flag, canary at 1%, A/B test at 50/50, then ship and delete the flag."] },
      { q: 'How do you A/B test on a statically generated or CDN-cached page?', level: 'Deeper', a: "Build **both versions as separate cached pages**, and let the edge choose which one to serve under the same URL.", points: ["The middleware rewrites `/pricing` to `/pricing/a` or `/pricing/b`. The user’s address bar doesn’t change.", "Never cache one answer for both groups. If you use one URL, the cache key must include the version.", "Do not use `Vary: Cookie`. Every user has different cookies, so nothing would be cached.", "For SEO, set the canonical URL to the original page and don’t treat search engines differently."] },
      { q: 'Several experiments run at the same time. Can they disturb each other?', level: 'Deeper', a: "Usually not, if each uses its **own hash**: every experiment’s users are then spread evenly over the versions of the others.", points: ["Danger exists when two tests change the **same area**, for example a new button and a new button colour. Make those *mutually exclusive*: split users into separate layers.", "Keep a shared calendar of running experiments.", "Hold back 1–5% of users from all experiments for a quarter to see the combined effect."] },
      { q: 'B wins on conversion by 2%, but INP got 80 ms worse. Do you ship it?', level: 'Curveball', a: "Not in this form. I’d ask **why** it is slower, because the win may be larger once that’s fixed.", points: ["Check whether INP crosses the 200 ms “good” line, and for which devices.", "Look at segments: is the win from fast desktops while cheap phones lose?", "Conversion is measured now; slowness may cost return visits later. That is the reason guardrails are agreed on **before** the test.", "Suggest: fix the slow part, run B again for a short time, then ship. If it is urgent, the product owner decides with both numbers visible."] },
    ],
    quiz: { q: 'You planned a 50/50 split and got 53,000 users in A and 47,000 in B. What should you do?', options: ['Accept it, since randomness is never perfect', 'Move 3,000 users from A to B', 'Give B more weight in the calculation', 'Stop and find the cause; the results cannot be trusted yet'], answer: 3, why: 'With 100,000 users such a gap is practically impossible by chance. Often B crashes or loads slowly, so its users never get counted.' },
  },
  {
    id: 'janky-animation', n: 14, cat: 'browser', icon: '🎞️', title: 'A janky CSS animation on mobile',
    question: 'A CSS animation is janky on mobile devices. How do you identify and fix the issue?',
    quick: "I’d record it on a **real phone** with remote debugging, or with CPU throttling, and see which stage runs in each frame. Jank means we miss the frame budget: 16.7 ms at 60 Hz, 8.3 ms at 120 Hz. The usual cause is animating a property that triggers **layout or paint**, such as `top`, `width` or `box-shadow`. I’d animate **`transform` and `opacity`** instead, which the compositor can handle by itself. Then I’d check for long JavaScript tasks and too many layers, and respect `prefers-reduced-motion`.",
    testing: "Whether you know the **rendering pipeline** and can explain *why* transform is cheap, not just repeat it as a rule.",
    tryIt: ['Compare the two lanes. They look the same while nothing else is happening.', 'Press **Block the main thread**. The top lane freezes and the bottom one keeps moving.', 'Choose different properties and see which stages light up below.', 'Set the CPU to 8× slower and 120 Hz. Only `transform` and `opacity` stay within the budget.'],
    explain: [
      { h: 'The pipeline', p: ["To show a change, the browser may go through four stages: **Style** (which rules apply?), **Layout** (where is everything and how large?), **Paint** (draw text, colours, shadows into layers) and **Composite** (put the layers together on the GPU).", "Changing `width` or `top` starts at Layout and runs everything after it, perhaps for hundreds of elements. Changing `background-color` or `box-shadow` skips Layout but needs Paint. Changing **`transform` or `opacity`** on an element with its own layer needs only Composite."] },
      { h: 'Why transform survives a busy page', p: ["Compositing happens on a **separate thread**. The layer is already drawn, like a sticker, and the compositor only slides or fades it. So a CSS animation of `transform` continues smoothly even while JavaScript blocks the main thread. An animation of `left` needs the main thread for each frame and stops with it. The first lane in the demo shows exactly that."] },
      { h: 'Identify it', p: ["Connect a phone: `chrome://inspect` for Android, Safari’s Develop menu for iOS. Record in the **Performance** panel. Purple blocks in every frame mean layout, green means paint, and long yellow blocks mean that JavaScript is in the way. In the **Rendering** tab turn on *Paint flashing* (green areas are repainted) and *Layer borders*. If an element flashes green during the whole animation, that’s your suspect. The **Animations** track also tells you when an animation could not run on the compositor."] },
      { h: 'Fix it, without causing new problems', p: ["Replace `left`/`top` with `translate`, and `width`/`height` with `scale`. For a shadow that grows, put the large shadow on a pseudo-element and animate its `opacity`. Need a real layout change? Use the **FLIP** technique: calculate the final position once, then play it as a transform.", "`will-change: transform` creates a layer in advance. Use it on a **few** elements and remove it afterwards. Each layer costs GPU memory: a full-screen layer on a phone with a 3× display takes over 10 MB. Large `blur()` filters are also expensive on phones, even though they look harmless."] },
    ],
    terms: [
      { t: 'Frame budget', d: 'Time per frame: 16.7 ms at 60 Hz, 8.3 ms at 120 Hz.' },
      { t: 'Compositor', d: 'The thread that moves and blends finished layers.' },
      { t: 'FLIP', d: 'First, Last, Invert, Play: animate a layout change as a transform.' },
      { t: 'Paint flashing', d: 'A DevTools overlay that shows what is being redrawn.' },
    ],
    steps: [
      { t: 'Reproduce', d: 'A real mid-range phone, not only the emulator.' },
      { t: 'Record', d: 'Which stage is above budget: script, layout or paint?' },
      { t: 'Swap the property', d: '`transform` and `opacity` wherever possible.' },
      { t: 'Clear the thread', d: 'Shorten long tasks that run during the animation.' },
      { t: 'Check the layers', d: 'Few, small, and removed afterwards.' },
      { t: 'Respect the user', d: 'Offer a calm version with `prefers-reduced-motion`.' },
    ],
    code: { title: 'Common fixes', lang: 'css', src: `/* ✘ layout + paint in every frame */
.drawer { left: -300px; transition: left .3s; }
.drawer.open { left: 0; }

/* ✔ compositor only */
.drawer { transform: translateX(-100%); transition: transform .3s ease-out; }
.drawer.open { transform: none; }

/* ✘ repaints a blurred shadow in every frame */
.card { transition: box-shadow .3s; }
.card:hover { box-shadow: 0 20px 40px rgb(0 0 0 / .4); }

/* ✔ shadow painted once, only its opacity changes */
.card { position: relative; }
.card::after {
  content: ''; position: absolute; inset: 0; border-radius: inherit;
  box-shadow: 0 20px 40px rgb(0 0 0 / .4);
  opacity: 0; transition: opacity .3s; pointer-events: none;
}
.card:hover::after { opacity: 1; }

/* Some people get dizzy from motion: keep the meaning, drop the movement */
@media (prefers-reduced-motion: reduce) {
  .drawer { transition: opacity .15s; }
}` },
    good: ['Name the four stages in order.', 'Explain the compositor thread.', 'Give the frame budget for 60 **and** 120 Hz.', 'Mention accessibility without being asked.'],
    avoid: ['Adding `will-change` to everything.', '“It’s the phone, nothing we can do.”', 'Testing only on a desktop with a fast GPU.', 'Animating with `setInterval` instead of CSS, the Web Animations API or `requestAnimationFrame`.'],
    follow: [
      { q: 'How do you animate an element to height: auto?', level: 'Common', a: "Traditionally you can’t, because CSS had no number to animate to. There are good workarounds now.", points: ["Grid trick: animate `grid-template-rows` from `0fr` to `1fr`, with `overflow: hidden` on the child. It works in all modern browsers, but it does cause layout. For one small panel that’s acceptable.", "`interpolate-size: allow-keywords` lets you animate to `auto` directly. Support is still limited, so use it as an enhancement.", "If it must be very smooth, use FLIP, or reveal the content with `clip-path`."], code: { title: 'Grid accordion', lang: 'css', src: `.panel { display: grid; grid-template-rows: 0fr; transition: grid-template-rows .25s; }
.panel.open { grid-template-rows: 1fr; }
.panel > div { overflow: hidden; }` } },
      { q: 'Explain FLIP with an example.', level: 'Deeper', a: "You let the layout change **at once**, then hide the jump with a transform and animate that away.", points: ["**First**: measure where the card is now. **Last**: change the layout and measure again. **Invert**: move the card back with `transform`. **Play**: animate the transform to zero.", "The result: one layout calculation instead of one for each frame.", "Motion (formerly Framer Motion) does this with its `layout` prop, and the browser’s View Transitions API does something similar. React 19.3 has a stable `<ViewTransition>` component for it."], code: { title: 'FLIP in a few lines', lang: 'js', src: `const first = card.getBoundingClientRect();
moveCardToNewList(card);                       // real layout change
const last = card.getBoundingClientRect();

card.animate([
  { transform: 'translate(' + (first.left - last.left) + 'px, '
                            + (first.top - last.top) + 'px)' },
  { transform: 'none' },
], { duration: 250, easing: 'ease-out' });` } },
      { q: 'CSS animation, requestAnimationFrame or the Web Animations API?', level: 'Common', a: "Choose the simplest one that can do the job.", points: ["**CSS**: states and simple effects. Can run on the compositor.", "**Web Animations API** (`element.animate`): the same performance, with control from JavaScript: pause, reverse, dynamic values.", "**requestAnimationFrame**: when each frame depends on something, such as physics, dragging or canvas. It always needs the main thread.", "In React, don’t call `setState` in each frame. Write to the element through a ref."] },
      { q: 'You use only transform, and it still stutters. What else could it be?', level: 'Deeper', a: "Then the GPU, the layer or another task is the bottleneck.", points: ["**Too many or too large layers**: check the Layers panel. Memory pressure is common on cheap phones.", "**Expensive content**: a big `blur()`, `backdrop-filter` or mask must be recalculated as things move.", "**JavaScript-driven transform**: when set from a scroll handler or `setState`, it depends on the main thread again.", "**The start** stutters: a large image is being decoded or a layer is created. Decode it in advance with `img.decode()`.", "**Battery saver**: some phones lower the frame rate to 30 fps, and that is not your bug."] },
      { q: 'How would you build a smooth scroll-linked effect, such as a progress bar?', level: 'Curveball', a: "Avoid doing work in a `scroll` listener. Use what the browser offers.", points: ["**CSS scroll-driven animations** (`animation-timeline: scroll()`) run without JavaScript. Not every browser supports them, so treat them as an enhancement.", "For “appears when visible” effects use `IntersectionObserver`.", "If you need a listener, register it as `{ passive: true }`, only read in it, and write once per frame using `requestAnimationFrame`.", "Animate `transform: scaleX()` for the bar, not `width`."] },
    ],
    quiz: { q: 'Why does a CSS `transform` animation keep running while JavaScript blocks the main thread?', options: ['CSS always has a higher priority', 'The compositor thread moves an already painted layer by itself', 'The browser pauses JavaScript for animations', 'Transforms are calculated in a Web Worker'], answer: 1, why: 'No style, layout or paint is needed from the main thread in each frame, so the compositor can continue alone.' },
  },
  {
    id: 'realtime-react', n: 15, cat: 'react', icon: '📈', title: 'Real-time updates in React',
    question: 'How do you handle real-time updates in a React application efficiently?',
    quick: "I’d separate **receiving** from **rendering**. One shared connection (SSE if data only flows from server to client, WebSocket if both ways) writes into a store *outside* React. The store **batches** changes and tells React at most once per frame, and components subscribe only to the part they show. Equally important is the unhappy path: reconnect with backoff and jitter, detect gaps with sequence numbers, load a fresh snapshot when needed, and **show clearly when data is stale**.",
    testing: "Two separate skills: performance (don’t call `setState` 1,000 times per second) and reliability (what happens after a train tunnel?). Most candidates forget the second.",
    tryIt: ['At 600 messages per second with **every message**, watch “Screen is behind by” grow.', 'Change to **once per frame**. The same data arrives, but the work drops sharply.', 'Add **Each cell subscribes to itself** and try 2,000 messages per second.', 'Press **Cut the connection** with *Resume* turned off, and read the warning after it reconnects.'],
    explain: [
      { h: 'Choose the connection', p: ["**Polling**: ask every 30 seconds. Simple, works everywhere, and is enough more often than people think. **Server-Sent Events**: a one-way stream over normal HTTP with automatic reconnection. Ideal for notifications, dashboards and AI text streaming. **WebSocket**: two-way and fast, for chat, games and shared editing, but you must build reconnection, authentication and scaling yourself.", "Ask: *how fresh must it be, and does the client need to talk back often?*"] },
      { h: 'Receive fast, render calmly', p: ["A screen shows 60 to 120 frames per second. If 1,000 messages arrive each second and each one causes a render, more than 90% of that work is never seen, and the page falls behind. React does batch updates made within the same event, but each WebSocket message is a **separate** event.", "So keep incoming data in a plain object or `Map`, mark it as changed, and publish once per `requestAnimationFrame`. For numbers that people read, 2–4 updates per second is even nicer: nobody can read 60 prices a second."] },
      { h: 'Render only what changed', p: ["With `useSyncExternalStore`, or a library with selectors, each row subscribes to its own key: `usePrice('TCS')`. An update for one symbol renders one cell and not a table of 500. If you already use TanStack Query, write events straight into its cache with `setQueryData`, or just invalidate the query when events are rare."] },
      { h: 'Plan for disconnection', p: ["Phones change networks, laptops sleep, servers restart. Send **heartbeats**, because a dead connection often looks open. Reconnect with exponential backoff **and jitter**, or all clients will return at the same second after a deploy.", "Give each message a growing **sequence number**. If you see 41 and then 44, you’ve missed two. After a reconnect, send the last number you have: the server sends the rest, or tells you to load a full snapshot. In the meantime show a small “Reconnecting…” label and fade the data."] },
    ],
    terms: [
      { t: 'SSE', d: 'Server-Sent Events: a one-way stream over HTTP.' },
      { t: 'Coalescing', d: 'Merging many updates for the same key into the latest one.' },
      { t: 'Heartbeat', d: 'A small regular message that proves the connection is alive.' },
      { t: 'Optimistic update', d: 'Showing the result before the server confirms it.' },
    ],
    steps: [
      { t: 'Define freshness', d: '“Within 1 second” or “within a minute”? It decides everything else.' },
      { t: 'One connection', d: 'Shared for the whole app, created outside components.' },
      { t: 'Buffer and merge', d: 'Keep the latest value per key, publish once per frame.' },
      { t: 'Subscribe narrowly', d: 'One row, one key, one re-render.' },
      { t: 'Handle gaps', d: 'Sequence numbers, resume, snapshot.' },
      { t: 'Show the truth', d: 'Live, reconnecting or stale. Pause when the tab is hidden.' },
    ],
    code: { title: 'A batching store that lives outside React', lang: 'jsx', src: `// prices.js
const prices = new Map();
const listeners = new Map();        // symbol -> Set of callbacks
const dirty = new Set();
let scheduled = false; let lastSeq = 0; let attempt = 0;

function publish() {                // at most once per frame
  scheduled = false;
  for (const sym of dirty) listeners.get(sym)?.forEach((fn) => fn());
  dirty.clear();
}

function onMessage({ seq, sym, price }) {
  if (seq <= lastSeq) return;                              // duplicate
  if (lastSeq && seq > lastSeq + 1) return loadSnapshot(); // we missed something
  lastSeq = seq;
  prices.set(sym, price);                                  // latest value wins
  dirty.add(sym);
  if (!scheduled) { scheduled = true; requestAnimationFrame(publish); }
}

export function connect() {
  const ws = new WebSocket('wss://example.com/prices?after=' + lastSeq);
  ws.onopen = () => { attempt = 0; setStatus('live'); };
  ws.onmessage = (e) => onMessage(JSON.parse(e.data));
  ws.onclose = () => {
    setStatus('reconnecting');
    const delay = Math.random() * Math.min(30000, 1000 * 2 ** attempt++);
    setTimeout(connect, delay);                            // backoff + jitter
  };
}

// The hook: each cell listens to exactly one symbol
export function usePrice(sym) {
  const subscribe = useCallback((fn) => {
    if (!listeners.has(sym)) listeners.set(sym, new Set());
    listeners.get(sym).add(fn);
    return () => listeners.get(sym).delete(fn);
  }, [sym]);
  return useSyncExternalStore(subscribe, () => prices.get(sym));
}

const PriceCell = ({ sym }) => <td>{usePrice(sym) ?? '…'}</td>;` },
    good: ['Say “receiving and rendering are two different speeds”.', 'Compare polling, SSE and WebSocket, and be ready to choose the simple one.', 'Cover reconnect, gaps and stale data.', 'Mention pausing in hidden tabs, to save battery and server load.'],
    avoid: ['Opening a new socket in each component.', 'Keeping each message in one ever-growing state array.', 'Reconnecting at once in a loop.', 'Showing old prices as if they were live.'],
    follow: [
      { q: 'When would you choose SSE over WebSockets?', level: 'Common', a: "When data flows mainly **from server to client**. Then it’s simpler and has fewer surprises.", points: ["It is ordinary HTTP, so proxies, compression, cookies and HTTP/2 work as usual.", "`EventSource` reconnects by itself and sends `Last-Event-ID`, so the server can resume.", "Limits: text only, no custom headers with `EventSource`, and with old HTTP/1.1 only about 6 connections per domain, which several open tabs can use up.", "The client can still send data with normal `POST` requests."] },
      { q: 'How do you do optimistic updates, and what if the server says no?', level: 'Common', a: "Show the change at once, remember how to undo it, and correct it when the real answer arrives.", points: ["React 19 has `useOptimistic`: it shows a temporary value while an action runs and returns to the real state afterwards.", "Give each new item a client-generated id, so the later server event **replaces** it and does not add a duplicate.", "When it fails, keep the user’s text and offer “Try again”. Never just remove it.", "Do not do this for payments or anything that can’t be undone."], code: { title: 'useOptimistic in a chat', lang: 'jsx', src: `function Chat({ messages, sendMessage }) {
  const [shown, addOptimistic] = useOptimistic(
    messages, (list, text) => [...list, { id: 'temp', text, pending: true }]);

  async function action(formData) {
    const text = formData.get('text');
    addOptimistic(text);            // appears immediately
    await sendMessage(text);        // when done, the real list takes over
  }
  return (
    <>
      {shown.map((m) => <p key={m.id} style={{ opacity: m.pending ? .5 : 1 }}>{m.text}</p>)}
      <form action={action}><input name="text" /></form>
    </>
  );
}` } },
      { q: 'Two users edit the same document at once. How do you handle it?', level: 'Deeper', a: "It depends on what a conflict costs. There are three levels.", points: ["**Last write wins**: fine for simple settings. Someone’s change is lost silently.", "**Version check**: send the version you edited. If it is outdated, the server answers `409` and you show the difference. Good for forms and records.", "**CRDT or operational transformation**: changes from everyone merge automatically. Needed for shared text or whiteboards. Use a library such as Yjs, and don’t write your own.", "Often **presence** (“Asha is editing this”) prevents most conflicts at very low cost."] },
      { q: 'A user has 10 tabs open. How do you avoid 10 connections?', level: 'Deeper', a: "Let one tab hold the connection and share the data with the others.", points: ["Elect a leader with the **Web Locks API**: the tab that holds the lock connects. When it closes, another gets the lock.", "The leader forwards messages through `BroadcastChannel`.", "A `SharedWorker` is another option: one connection in one place. Check support on the phones you target.", "A cheaper first step: disconnect tabs that have been hidden for a few minutes, and refetch when they return."] },
      { q: 'You deploy the server and 100,000 clients lose their connection at once. What happens?', level: 'Curveball', a: "Without precautions, all of them reconnect in the same second and overload the login and snapshot services: a **thundering herd**.", points: ["**Client**: random jitter from the *first* attempt, not only from the second.", "**Server**: drain slowly. Close connections in small groups over several minutes.", "Resume from a sequence number, so that most clients need only a few missed messages and not a full snapshot.", "Cache the snapshot for a second or two, so that thousands of clients share one result.", "Practise it: a deploy is the most frequent “outage” your real-time system will have."] },
    ],
    quiz: { q: 'A socket delivers 800 messages per second and you call `setState` for each one. What is the best first improvement?', options: ['Buffer the messages and update React at most once per frame', 'Wrap the table in `memo`', 'Use a faster JSON parser', 'Ask users to buy a 240 Hz monitor'], answer: 0, why: 'The screen can’t show 800 states per second. Merging updates per frame removes most of the work with nothing lost to the user.' },
  },
];
