/* Frontend interview questions 6–10. Same shape as part1.js. */
export const PART2 = [
  {
    id: 'legacy-migration', n: 6, cat: 'delivery', icon: '🌿', title: 'Migrating a legacy frontend',
    question: 'You need to migrate a legacy frontend codebase to a modern framework. What’s your plan?',
    quick: "I’d avoid a big-bang rewrite. I’d use the **strangler fig** pattern: put a router or proxy in front, run old and new side by side, and move **one route at a time**. Before that I’d agree on *why* we are migrating and how we’ll measure success, and write end-to-end tests that pass on the old app. I’d start with a low-risk page to prove the pipeline, share login and design between both apps, and keep a switch to send any route back. And I’d plan the **deletion** of the old code, because a half-finished migration is worse than none.",
    testing: "Risk management more than framework knowledge. Can you keep shipping features during a migration, explain it to a manager, and actually finish it?",
    tryIt: ['Let the weeks run. Tiles turn green one after another, and users get value from week 4.', 'Press **New code has a bug**. One route goes back to legacy and the rest stay.', 'Switch to **Big-bang rewrite**. For 30 weeks the value line is flat at zero.', 'Once it finally ships, press the bug button again and look at the blast radius.'],
    explain: [
      { h: 'Start with why, not with which framework', p: ["“The code is old” is not a reason that a business can weigh. Look for pain that you can measure: features take three times as long, the framework gets no security updates, pages are slow, hiring is hard. Choose two or three numbers and track them. They justify the work, and they tell you when to stop.", "Also consider **not** migrating everything. A settings page that nobody has touched in three years can stay as it is."] },
      { h: 'Why big-bang rewrites fail', p: ["You build for a year without real feedback. Meanwhile the old app keeps changing, so the target moves. Hidden rules in the old code (“customers from Belgium skip step 3”) are discovered on launch day. And everything ships at once, so if something is wrong you roll back *everything*."] },
      { h: 'How the strangler fig works', p: ["The name comes from a plant that grows around a tree until it replaces it. A **router** in front (reverse proxy, CDN rule or edge middleware) decides for each URL which app answers. On day one, everything goes to the old app. Then you send `/help` to the new one, then `/profile`, and so on.", "Splitting by **route** is the cleanest cut, because each page load belongs to one app. If one page must mix both, mount the new component inside the old page as an island (React’s `createRoot` can attach to any element), or wrap it as a Web Component."] },
      { h: 'The hard part is what both apps share', p: ["**Login**: use one session cookie that both can read. **Design**: extract colours and spacing into CSS variables, so users do not notice the border. **Navigation**: moving between apps is a full page load, so group routes that people use together. **State**: pass it through the URL or the server, never by reaching into the other app’s memory. **Analytics and SEO**: keep URLs, titles and event names the same."] },
    ],
    terms: [
      { t: 'Strangler fig', d: 'Replacing a system piece by piece while it keeps running.' },
      { t: 'Characterisation test', d: 'A test that records what the old code does today, right or wrong.' },
      { t: 'Blast radius', d: 'How much breaks when one change goes wrong.' },
      { t: 'Seam', d: 'A natural border where a system can be cut in two.' },
    ],
    steps: [
      { t: 'Agree on the goal', d: 'Two or three numbers, and a list of what stays out of scope.' },
      { t: 'Map the app', d: 'Traffic, change rate and risk per route. Delete dead pages first.' },
      { t: 'Build a safety net', d: 'End-to-end tests for the critical flows, running against the old app.' },
      { t: 'Prove the path', d: 'New app, deploy pipeline, login and monitoring, with one simple page.' },
      { t: 'Move route by route', d: 'Each behind a flag: 5% → 50% → 100%, comparing the metrics.' },
      { t: 'Delete the old', d: 'A route is finished only when its legacy code is gone.' },
    ],
    code: { title: 'The router that makes it possible', lang: 'js', src: `// Edge middleware: decides per URL which app answers
const MIGRATED = [
  { path: /^\\/help(\\/|$)/,    percent: 100 },
  { path: /^\\/profile(\\/|$)/, percent: 100 },
  { path: /^\\/search(\\/|$)/,  percent: 10 },   // canary
];

export default async function route(request) {
  const url = new URL(request.url);
  const rule = MIGRATED.find((r) => r.path.test(url.pathname));

  // The same visitor always lands on the same side
  const visitor = getCookie(request, 'visitor_id') ?? 'anonymous';
  const useNew = rule && bucket(visitor + url.pathname.split('/')[1]) < rule.percent;

  const target = useNew ? process.env.NEW_APP : process.env.LEGACY_APP;
  return fetch(new URL(url.pathname + url.search, target), request);
}

// Rollback = change one number to 0. No deploy of either app.` },
    good: ['Name the strangler fig pattern and explain the router.', 'Begin with business reasons and success metrics.', 'Explain the order: easy page first, then pages that change often, risky ones last.', 'Talk about finishing: a deletion date and a freeze on new legacy features.'],
    avoid: ['“I’d rewrite it all in Next.js.”', 'Changing design, framework and backend in the same step, so nobody knows what caused a drop.', 'Migrating without tests on the old behaviour.', 'Leaving 20% of the old app for ever, with two build systems to maintain.'],
    follow: [
      { q: 'How do you convince management to pay for this?', level: 'Common', a: "Translate it into their language: **speed, risk and money**, with a small first step.", points: ["Speed: “A form change takes 9 days here and 2 days in the new stack.” Measure it with a pilot.", "Risk: “This framework has not received security fixes since 2022.”", "Money: relate page speed or bugs to conversion or support tickets, using your own data.", "Ask for **one route in four weeks**, not for a year. Show the numbers, then ask for the next step.", "Promise that feature work continues, and keep that promise by migrating pages that need changes anyway."] },
      { q: 'How do you share state, such as the cart, between the old and new app?', level: 'Deeper', a: "Make the **server** the source of truth, so neither app depends on the other’s internals.", points: ["Both read and write the cart through the same API, and each fetches it when it loads.", "If both are on one page, agree on a small, typed set of browser events, such as `cart:changed`.", "For open tabs, `BroadcastChannel` can say “something changed, refetch”.", "Avoid sharing a Redux store or reading each other’s `localStorage` keys. It works on day one and ties the two apps together for ever."] },
      { q: 'Would you use micro-frontends for this?', level: 'Deeper', a: "Only if I also have an **organisational** reason: several teams that must release independently. Migration by itself does not need it.", points: ["Costs: duplicated dependencies, version conflicts, inconsistent design, harder local development.", "Splitting by route with a proxy already gives independent deploys, at a much lower price.", "Module Federation or similar tools make sense when different teams own different parts of the **same page**."] },
      { q: 'You find that nobody understands a large piece of the old code. How do you migrate it safely?', level: 'Deeper', a: "Treat its current behaviour as the specification, and **record it**.", points: ["Write characterisation tests: feed in real inputs and save the outputs, even the strange ones.", "Run old and new **in parallel** in production, show the old result, and log differences.", "Look at logs to see which branches are ever used. Often a third of the code is dead.", "Ask support staff and long-time users. They know the odd cases.", "Move it unchanged first and improve it later. Never do both in one step."] },
      { q: 'Halfway through, the business stops the migration. What now?', level: 'Curveball', a: "A good plan makes **every step valuable on its own**, so that stopping is annoying but not a disaster.", points: ["Finish or revert routes that are in progress, so no page is half migrated.", "Write down which app owns what, and where new features go.", "Keep the shared parts (login, design tokens) maintained in one place.", "Add a rule: when a legacy page needs a large change, migrate it as part of that work. The migration then continues slowly, without its own budget."] },
    ],
    quiz: { q: 'Which page is the best **first** candidate for a strangler migration?', options: ['Checkout, because it earns the most money', 'All pages at once, behind one flag', 'A real but low-risk page, such as Help or Profile', 'A page that nobody visits'], answer: 2, why: 'The first migration tests your pipeline, login and monitoring. You want real traffic but a small blast radius.' },
  },
  {
    id: 'client-security', n: 7, cat: 'production', icon: '🔐', title: 'Sensitive data on the client',
    question: 'How do you ensure secure handling of sensitive user data on the client side?',
    quick: "My starting rule: **the browser is not a safe place**, so send it as little as possible. Then I protect what remains. Login credentials go in an `HttpOnly`, `Secure`, `SameSite` cookie, not in `localStorage`. I prevent XSS with framework escaping, sanitising any HTML and a strict **Content Security Policy**. I keep personal data out of URLs, logs and analytics. And every permission check happens on the **server**, because hiding a button is not security.",
    testing: "Do you understand the **trust boundary**? They want to hear that anything in the browser can be read and changed by the user, by extensions, and by any script that runs on your page.",
    tryIt: ['Start with **localStorage** and no defences. Count how many attacks succeed.', 'Switch to **HttpOnly cookie**. The token can’t be read any more, but CSRF now works.', 'Turn on **SameSite + CSRF token**, then **CSP**, and watch the list change.', 'Notice that **Poisoned npm package** is never fully blocked. That is an honest answer to give.'],
    explain: [
      { h: 'Send less', p: ["The safest data is data that never arrives. If the page shows the last four digits of a card, the API should return four digits, not the full number hidden with CSS. Check your API responses in the Network tab: fields that the UI does not use are a common leak. The same goes for server-rendered pages, where everything passed to a client component ends up in the HTML."] },
      { h: 'Where to keep the login', p: ["**`localStorage`**: any script on the page can read it, and it stays on disk. One XSS bug and the token is gone. **JavaScript memory**: disappears on reload and is harder to steal, but a malicious script can still intercept it. **`HttpOnly` cookie**: scripts cannot read it at all. Because browsers attach cookies automatically you must handle CSRF, with `SameSite` and a token or an `Origin` check.", "The strongest common design is a **BFF** (Backend for Frontend): OAuth tokens stay on your server, and the browser holds only a session cookie. RFC 10017, the 2026 best-practice document for OAuth in browser apps, strongly recommends it for business and sensitive applications."] },
      { h: 'Prevent XSS, the root of most trouble', p: ["If an attacker can run a script in your page, they can do whatever the user can do. React escapes text by default, so the holes are the exits you open yourself: `dangerouslySetInnerHTML`, `href={userInput}` with a `javascript:` URL (React 19 blocks these, older versions only warn), and direct `innerHTML` in a library.", "Sanitise HTML with DOMPurify, allow only `https:` and similar links, and add a strict **CSP** with nonces as a second wall. **Trusted Types**, which works in all major browsers since early 2026, makes the browser refuse plain strings in dangerous places."] },
      { h: 'The quiet leaks', p: ["Data often leaves through side doors: tokens in URLs (which end up in history, logs and referrer headers), personal data in error reports, session-replay tools that record form fields, and query caches left in memory after logout on a shared computer. Clear caches and storage at logout, and mark sensitive inputs so that recording tools mask them."] },
    ],
    terms: [
      { t: 'XSS', d: 'An attacker’s script runs inside your page, as your user.' },
      { t: 'CSRF', d: 'Another site makes the user’s browser send a request with their cookies.' },
      { t: 'CSP', d: 'A header that lists which scripts and connections are allowed.' },
      { t: 'BFF', d: 'A small server that belongs to the frontend and holds its tokens.' },
    ],
    steps: [
      { t: 'Classify', d: 'List which data is sensitive, where it appears and who needs it.' },
      { t: 'Minimise', d: 'Remove unused fields from APIs, and mask on the server.' },
      { t: 'Store safely', d: '`HttpOnly` cookie or BFF session, short lifetime.' },
      { t: 'Block injection', d: 'Escape, sanitise, CSP, Trusted Types.' },
      { t: 'Close side doors', d: 'URLs, logs, analytics, replay tools, caches.' },
      { t: 'Verify on the server', d: 'Authorise each request, whatever the UI shows.' },
    ],
    code: { title: 'Safe defaults: cookie, headers, HTML', lang: 'js', src: `// 1. The session cookie (server). Scripts cannot read it.
res.setHeader('Set-Cookie',
  '__Host-session=' + sessionId +
  '; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=1800');

// 2. Strict CSP: only scripts carrying this request's nonce may run
const nonce = crypto.randomBytes(16).toString('base64');
res.setHeader('Content-Security-Policy', [
  "script-src 'nonce-" + nonce + "' 'strict-dynamic'",
  "object-src 'none'",
  "base-uri 'none'",
  "connect-src 'self' https://api.example.com",   // limits where data can go
  "frame-ancestors 'none'",                       // no clickjacking
].join('; '));

// 3. User-written HTML: sanitise at the moment you render it (client)
import DOMPurify from 'dompurify';
const Bio = ({ html }) => (
  <div dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(html) }} />
);

// 4. User-written links: allow known protocols only
const safeUrl = (u) => {
  try {
    const { protocol } = new URL(u, location.origin);
    return ['https:', 'http:', 'mailto:'].includes(protocol) ? u : '#';
  } catch { return '#'; }
};` },
    good: ['Begin with “send less” and “the server decides”.', 'Explain trade-offs between storage options instead of repeating “never use localStorage”.', 'Name both XSS and CSRF, and which defence belongs to which.', 'Admit limits: no client-side trick survives a malicious script in your own bundle.'],
    avoid: ['“I’d encrypt it in localStorage.” The key is in the same browser.', 'Putting API secrets in environment variables that are built into the bundle.', 'Hiding admin buttons and calling it authorisation.', 'Sending full user objects to error tracking.'],
    follow: [
      { q: 'If an attacker has XSS, does HttpOnly really help? They can still send requests.', level: 'Common', a: "It does not stop the attack, but it **limits** it: the attacker can act only while the victim’s tab is open.", points: ["Without `HttpOnly`: the token is copied and used from the attacker’s own computer, for as long as it is valid.", "With `HttpOnly`: they must act from inside the page, so your rate limits, CSP and re-authentication can get in the way.", "Ask for the password or a passkey again before dangerous actions, such as changing the email address or paying.", "So `HttpOnly` is damage control. Preventing XSS remains the main job."] },
      { q: 'What is the difference between SameSite Strict, Lax and None?', level: 'Common', a: "It controls whether the cookie is sent when the request comes from **another site**.", points: ["**Strict**: never. Very safe, but a user who follows a link from an email appears logged out on the first page.", "**Lax**: only for top-level navigation with safe methods such as `GET`. A good default. So make sure that a `GET` never changes data.", "**None**: always, and it needs `Secure`. For embedded widgets and similar cases.", "*Site* is not *origin*: a hacked `blog.example.com` counts as the same site as `app.example.com`. That is why you add a CSRF token or check the `Origin` header."] },
      { q: 'We must call a third-party API with a secret key from the frontend. How?', level: 'Common', a: "You can’t do that safely. Anything shipped to the browser is public. **Call it through your own server.**", points: ["Variables such as `VITE_…` or `NEXT_PUBLIC_…` are copied into the bundle as plain text.", "Create a small endpoint that adds the key, checks that the user may do this, and limits the rate.", "Some keys are *made* to be public, such as a Stripe publishable key or a maps key. Restrict those by domain and quota.", "If a secret was ever shipped, **rotate it**. Removing it from the code is not enough."] },
      { q: 'How would you store data offline, for example medical notes in a PWA?', level: 'Deeper', a: "Avoid it if you can. If you must, store the **minimum**, encrypted, for a **short time**.", points: ["Use IndexedDB with Web Crypto (AES-GCM), and a key that is `extractable: false`.", "Do not keep the key next to the data. Derive it from something the user provides, such as a PIN or a passkey (the WebAuthn PRF extension, where available).", "Be honest about the limit: this protects a stolen device, **not** an XSS attack while the app is unlocked.", "Delete the data at logout, after inactivity and once it is synced."] },
      { q: 'A security audit says: “Personal data found in our analytics tool.” What do you do?', level: 'Curveball', a: "Treat it as an incident: **stop, clean up, find the cause, prevent**.", points: ["Stop the flow today: turn off the event or add a filter at the collector.", "Tell the security and privacy team. There may be legal deadlines, for example under GDPR or India’s DPDP Act. That decision is not yours alone.", "Ask the vendor to delete the data that was already collected.", "Find the cause: usually a full URL, a form value or a whole user object.", "Prevent it: send only an **allow-list** of fields through one shared function, and add a test that fails when an email pattern appears."] },
    ],
    quiz: { q: 'You move the session token from `localStorage` to an `HttpOnly` cookie. Which new risk must you handle?', options: ['CSRF, because the browser now attaches it automatically', 'XSS', 'SQL injection', 'Slower page loads'], answer: 0, why: 'Cookies are sent automatically, even when another site triggers the request. Use `SameSite` plus a CSRF token or an `Origin` check.' },
  },
  {
    id: 'browser-glitches', n: 8, cat: 'production', icon: '🧭', title: 'Glitches in some browsers',
    question: 'Users report intermittent UI glitches in different browsers. How would you troubleshoot?',
    quick: "“Intermittent” means that I don’t know the **condition** yet, so I’d find it before touching code. I’d gather browser, version, device, network, release and extensions from the reports, then group them and compare with normal traffic to see what stands out. Then I’d reproduce it under exactly those conditions, on a real device if needed. Typical causes are an unsupported or differently behaving feature, a **race condition**, or something changing the page from outside, such as a translator or extension. I’d fix it, then add that case to our automated tests.",
    testing: "Structured debugging with incomplete information. “Different browsers” is a bit of a trap: the cause is often **timing or data**, not the browser.",
    tryIt: ['Let it cycle through the groupings. Most of them look like your normal traffic, so they explain nothing.', 'For “Pay button is cut off”, group by **browser**. One column turns red.', 'Switch to “Wrong results sometimes”. This time the browser is **not** the cause.', 'Read the line under each column: compare the share of bugs with the share of users.'],
    explain: [
      { h: 'Turn “sometimes” into “always when…”', p: ["A glitch that seems random has a condition that you have not found yet. Collect facts automatically with every report: browser and version, operating system, screen size, network type, language, app release, feature flags, and the last few user actions. Session replay is very useful here, with private data masked.", "Then **compare with your baseline**. If 25% of your users have iOS Safari but 85% of the reports come from it, that is a signal. If 50% of reports are from Chrome and 50% of your users are too, it’s noise."] },
      { h: 'Three families of causes', p: ["**1. Real browser differences.** A CSS or JavaScript feature is missing or behaves differently. The classic: `100vh` on phones is taller than the visible area while the address bar is showing. Dates are another: `new Date('2026-03-01 10:00')` is not a standard format, so browsers may treat it differently.", "**2. Timing.** The bug depends on what finishes first. Fast networks hide it, slow ones reveal it. If it is “random”, suspect this first.", "**3. Interference.** Browser translation, ad blockers, password managers and grammar tools all change your DOM or block your files. React may crash when a text node it expects has been replaced."] },
      { h: 'Reproduce it for real', p: ["Use the right engine: Chrome, Edge, Samsung Internet and Opera use **Blink**; Firefox uses **Gecko**; Safari uses **WebKit**, and so does nearly every browser on iOS, whatever its name. Chrome’s phone emulation changes the screen size but **not the engine**, so it cannot show Safari bugs. Use a real device, a cloud device service, or Playwright’s WebKit as a first approximation."] },
      { h: 'Prevent the next one', p: ["Agree on supported browsers in one `browserslist` file, based on your traffic, so that build tools can use it. Check features against **Baseline**, which tells you when something works in all major browsers. Use `@supports` and feature detection, never the user-agent string. Run your critical flows in Chromium, Firefox and WebKit in CI."] },
    ],
    terms: [
      { t: 'Baseline', d: 'A label for web features that work in all major browsers.' },
      { t: 'Polyfill', d: 'Code that adds a missing browser API.' },
      { t: 'Progressive enhancement', d: 'A basic version for everyone, extras where supported.' },
      { t: 'Race condition', d: 'The result depends on which task happens to finish first.' },
    ],
    steps: [
      { t: 'Collect', d: 'Environment, release and last actions for each report.' },
      { t: 'Cluster', d: 'Group, and compare with normal traffic. What is over-represented?' },
      { t: 'Reproduce', d: 'Same engine, same network speed, same language, same data.' },
      { t: 'Isolate', d: 'Remove parts until the bug disappears, and find the smallest example.' },
      { t: 'Fix with detection', d: 'Feature detection or a correct algorithm, not a browser hack.' },
      { t: 'Lock it in', d: 'Add a test in that engine and watch the error rate.' },
    ],
    code: { title: 'The three most common fixes', lang: 'jsx', src: `/* 1. CSS difference: visible height on phones */
.sheet {
  height: 100vh;      /* fallback */
  height: 100dvh;     /* follows the browser toolbar */
  padding-bottom: env(safe-area-inset-bottom);
}
@supports not (backdrop-filter: blur(8px)) {
  .sheet { background: rgb(20 22 34); }   /* readable without blur */
}

// 2. Race condition: only the newest request may write to state
useEffect(() => {
  const ctrl = new AbortController();
  fetch('/api/search?q=' + encodeURIComponent(query), { signal: ctrl.signal })
    .then((r) => r.json())
    .then(setResults)
    .catch((e) => { if (e.name !== 'AbortError') setError(e); });
  return () => ctrl.abort();          // a newer query cancels the older one
}, [query]);

// 3. Interference: a translator replaced our text nodes
{loading ? <span>Saving…</span> : <span>Saved</span>}   // elements, not bare text` },
    good: ['Challenge the wording: “Is it really the browser?”', 'Compare with the baseline before drawing a conclusion.', 'Know the engines, and that iOS browsers mostly share WebKit.', 'End with prevention: browserslist, tests in three engines.'],
    avoid: ['“I can’t reproduce it, so I’d close the ticket.”', 'Adding `setTimeout(…, 100)` until it seems to go away.', 'Checking the user-agent string to switch behaviour.', 'Testing Safari problems with Chrome’s device toolbar.'],
    follow: [
      { q: 'You cannot reproduce it at all. What next?', level: 'Common', a: "Bring the evidence to you: **add instrumentation and wait for the next occurrence**.", points: ["Log breadcrumbs (route, clicks, request start and end) and send them only when the bug condition is detected.", "Detect the bad state in code: “the button is rendered but its height is 0”.", "Ask one affected user for a short screen recording and a list of extensions. Ten minutes with a real user often beats two days of guessing.", "Create hostile conditions: 6× CPU slowdown, slow 3G, German text, 200% zoom, dark mode, a very long name."] },
      { q: 'How do you find and fix a race condition in a search box?', level: 'Common', a: "Make it happen on purpose: **delay the first response** and send a second one. If the old result replaces the new one, you’ve found it.", points: ["In Playwright, `page.route()` can delay one response. That turns a random bug into a dependable test.", "Fix: cancel the old request with `AbortController`, or ignore answers that do not match the current query.", "Debouncing reduces how often it happens but does **not** fix it.", "TanStack Query and SWR key each answer by its query, which solves this class of bug."], code: { title: 'A test that fails every time', lang: 'js', src: `await page.route('**/api/search?q=re', async (route) => {
  await new Promise((r) => setTimeout(r, 1000));   // the older answer is late
  await route.fulfill({ json: [{ name: 'Old result' }] });
});
await page.route('**/api/search?q=red', (route) =>
  route.fulfill({ json: [{ name: 'Red shoe' }] }));

const box = page.getByRole('searchbox');
await box.fill('re');
await box.fill('red');
await page.waitForTimeout(1300);
await expect(page.getByText('Red shoe')).toBeVisible();
await expect(page.getByText('Old result')).toBeHidden();` } },
      { q: 'How do you decide which browsers to support?', level: 'Common', a: "Look at **your own analytics** and the cost of losing those users, then write down the decision.", points: ["Define levels: *full* support, *works but simpler*, and *not supported, with a clear message*.", "Consider revenue and obligations, not only traffic: 1% of users may be your largest corporate client.", "Put it in `browserslist`, so Babel, Autoprefixer and the bundler agree.", "Review it twice a year. Old targets make the bundle bigger for everyone else."] },
      { q: 'What causes hydration mismatches, and why might they appear only for some users?', level: 'Deeper', a: "The server’s HTML differs from the first client render. It affects only some users because the difference depends on **their environment**.", points: ["Dates and numbers formatted in the user’s time zone or language.", "`Math.random()`, `Date.now()` or `window.innerWidth` used during render.", "Browser extensions that change the HTML before React starts.", "Invalid nesting, such as a `<div>` inside a `<p>`, which the browser corrects by itself.", "Fix: render the same thing first, then update in an effect; use `useId` for ids; use `suppressHydrationWarning` only for a single text such as a timestamp."] },
      { q: 'The fix works in your tests, but two users still see the bug. What do you check?', level: 'Curveball', a: "Whether they are really running the **new code**.", points: ["Compare the release version in their reports. Old tabs, a CDN cache or a **service worker** may still serve last week’s files.", "If it’s the new version, you probably had **two bugs with the same symptom**. Cluster the remaining reports again.", "Check flags and experiments: they may be in a different variant.", "Look at their data: an unusual name, an old account or a missing field."] },
    ],
    quiz: { q: '60% of the reports for a bug come from Chrome, and 62% of your users have Chrome. What do you conclude?', options: ['It is a Chrome bug', 'Ask users to switch to Firefox', 'Chrome users complain more', 'The browser is probably not the cause, so group by something else'], answer: 3, why: 'The bug share matches the user share, so the browser explains nothing. Look for a dimension where the two numbers differ.' },
  },
  {
    id: 'peak-traffic', n: 9, cat: 'production', icon: '🔥', title: 'A feature fails at peak traffic',
    question: 'A critical UI feature is failing during peak traffic. How do you mitigate the issue?',
    quick: "**Mitigate first, find the root cause later.** I’d check the impact on dashboards, tell the team, and look at what changed recently. If a release or flag lines up, roll it back. Then I’d reduce the pressure: switch off non-essential features with kill switches, serve cached data, and make sure that the client isn’t making it worse with instant retries. Users should see a useful fallback, not an endless spinner. Once it’s stable, I’d write a blameless post-mortem and load-test the fix.",
    testing: "Judgement under pressure: order of actions, communication, and whether you know that **the frontend can attack its own backend**.",
    tryIt: ['Watch the default: 8× traffic plus instant retries. The load is far above what users asked for.', 'Change retries to **backs off + jitter** and see the line fall, although the traffic is the same.', 'Turn on **Fallback UI**. The backend is still in trouble, but red becomes yellow.', 'Add **cached data** and the **kill switch**, and find the smallest set that makes everything green.'],
    explain: [
      { h: 'The first ten minutes', p: ["**Assess**: who is affected, how badly, since when? **Say it out loud** in the incident channel, even without a solution, so five people don’t investigate alone. **What changed?** Deploys, flags, campaigns, a third-party outage. If a change fits the timeline, undo it at once. You do not need to understand a bug in order to roll it back."] },
      { h: 'How a client makes things worse', p: ["The server becomes slow. Each client waits, fails and retries three times immediately. Users press refresh. Now the server receives four times the traffic exactly when it is weakest. This is a **retry storm**.", "Defence: **timeouts**, so nothing hangs for ever; **exponential backoff with jitter** (wait 1 s, 2 s, 4 s, each with some randomness so that clients do not return in one wave); a **limit** on retries; and a **circuit breaker** that stops calling for a while after repeated failures."] },
      { h: 'Degrade in steps', p: ["Not everything on the page is equally important. On a product page, price and “Buy” are critical; reviews and recommendations are not. Decide this **before** the incident and build a switch for each. When the pressure rises: turn off extras, then serve data that is a little old and say so, then use a waiting room, and only at the end show an error. Wrap each section in its own **error boundary** so that a broken widget cannot blank the page."] },
      { h: 'After the fire', p: ["Write a blameless post-mortem: timeline, root cause, why our tests missed it, and actions with an owner and a date. Load-test at a multiple of the expected peak **with the real frontend behaviour**, because a simple script won’t show you the retry storm."] },
    ],
    terms: [
      { t: 'Mitigation', d: 'Reducing harm now, even if the cause is still unknown.' },
      { t: 'Jitter', d: 'Random extra waiting, so clients do not all retry together.' },
      { t: 'Kill switch', d: 'A flag that turns a feature off without a deploy.' },
      { t: 'Load shedding', d: 'Refusing some work so that the rest succeeds.' },
    ],
    steps: [
      { t: 'Assess and announce', d: 'Scope, start time, one person in charge.' },
      { t: 'Undo recent changes', d: 'Roll back the release or flag that fits the timeline.' },
      { t: 'Reduce load', d: 'Kill switches, caching, fewer retries, slower polling.' },
      { t: 'Protect the user', d: 'A useful fallback and an honest message. Never lose their input.' },
      { t: 'Verify', d: 'Watch the user-facing metric, not only the CPU.' },
      { t: 'Learn', d: 'Post-mortem, load test, and a game day to practise.' },
    ],
    code: { title: 'A fetch that behaves well under pressure', lang: 'js', src: `const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export async function politeFetch(url, { retries = 3, timeout = 4000, ...init } = {}) {
  // Retrying a payment could charge twice: only repeat safe or idempotent calls
  const method = (init.method ?? 'GET').toUpperCase();
  const safe = method === 'GET' || new Headers(init.headers).has('Idempotency-Key');

  for (let attempt = 0; ; attempt++) {
    let res;
    try {
      res = await fetch(url, { ...init, signal: AbortSignal.timeout(timeout) });
      if (res.ok) return res;
      // 4xx is our own mistake, retrying will not help (429 is the exception)
      if (res.status < 500 && res.status !== 429) return res;
    } catch (e) {
      if (!safe || attempt >= retries) throw e;      // network error or timeout
    }
    if (!safe || attempt >= retries) return res;

    // Respect the server's wish, otherwise back off with full jitter
    const asked = Number(res?.headers.get('Retry-After')) * 1000;
    await wait(asked || Math.random() * Math.min(15000, 1000 * 2 ** attempt));
  }
}` },
    good: ['Say “mitigate, then investigate” in the first sentence.', 'Explain a retry storm and jitter.', 'Rank the parts of a page by importance.', 'Include communication: status page, support team, regular updates.'],
    avoid: ['Debugging the root cause for an hour while users suffer.', '“Add more servers” as the only idea.', 'Retrying payments without an idempotency key.', 'Showing “Something went wrong” and deleting what the user typed.'],
    follow: [
      { q: 'What exactly would you show the user while the feature is down?', level: 'Common', a: "The **most useful thing that is still true**.", points: ["Slightly old data with a time: “Price from 2 minutes ago”.", "Save their work: “Your order is saved. We’ll confirm by email.” Only promise this if a queue really exists.", "A waiting room with a position and an honest estimate for sales events.", "If nothing works: say what is broken, what still works and when to try again. Keep the form filled in.", "Disable the button after one press, to avoid duplicate orders."] },
      { q: 'How does a circuit breaker work in the browser?', level: 'Deeper', a: "It counts failures and has three states: **closed** (normal), **open** (do not call, use the fallback at once) and **half-open** (try one request to see whether it has recovered).", points: ["It helps users, who get the fallback in 0 ms and not after a 10 s timeout.", "It helps the server, which gets time to recover.", "Each browser only sees its own requests. For a common decision, let the server or gateway signal it, for example with `503` and `Retry-After`, or with a remote flag."], code: { title: 'A minimal breaker', lang: 'js', src: `export function breaker(fn, { max = 4, coolDown = 15000 } = {}) {
  let fails = 0; let openUntil = 0;
  return async (...args) => {
    if (Date.now() < openUntil) throw new Error('circuit-open'); // caller shows fallback
    try {
      const out = await fn(...args);       // also the half-open trial call
      fails = 0;
      return out;
    } catch (e) {
      fails += 1;
      if (fails >= max) openUntil = Date.now() + coolDown;
      throw e;
    }
  };
}` } },
      { q: 'How would you have prevented it before the sale started?', level: 'Common', a: "By treating the peak as a **planned event**.", points: ["Load-test at 2–3 times the expected traffic, including browser retries and polling.", "Put static and nearly static content on the CDN, so that only real purchases reach the servers.", "Freeze risky deploys, prepare kill switches and **test that they work**.", "Agree on limits in advance: “If checkout errors pass 2%, we turn off recommendations.”", "Spread the start: open access in groups, or use a queue."] },
      { q: 'Is it a frontend or a backend problem? How do you tell quickly?', level: 'Deeper', a: "Follow **one failing request** from the click to the response.", points: ["No request leaves the browser → JavaScript error or blocked script. Look at error tracking by release.", "Request leaves, status 5xx or timeout → backend or network. Pass on the trace id.", "Status 200 but the UI is broken → unexpected data, such as an empty list or a missing field.", "Only some regions → CDN or DNS.", "Everything is slow and there are no errors → check whether *we* send more requests than usual, for example an effect that runs in a loop."] },
      { q: 'Your fix needs a deploy, but the build takes 25 minutes. What do you do?', level: 'Curveball', a: "Use a path that needs **no build**.", points: ["Flip a remote feature flag or kill switch: seconds.", "Point the site at the previous deployment, which is already built: usually a minute or two.", "Change a CDN rule: cache for longer, or serve a static page for that route.", "Meanwhile, prepare the real fix through the normal pipeline. Do not skip tests during an incident, or you may end up with two.", "Afterwards, add to the post-mortem: “rollback must take less than two minutes”."] },
    ],
    quiz: { q: 'Why is random jitter added to exponential backoff?', options: ['It makes each client retry sooner', 'So that thousands of clients do not all retry at the same moment', 'It hides the retries from monitoring', 'Browsers require it'], answer: 1, why: 'Clients that failed together would retry together, again and again. Randomness spreads them out and lets the server recover.' },
  },
  {
    id: 'state-rerenders', n: 10, cat: 'react', icon: '🌳', title: 'State without needless re-renders',
    question: 'How do you manage state in a complex app to avoid unnecessary re-renders?',
    quick: "I’d first sort the state by type, because each type has a better home. **Server data** goes in a query cache such as TanStack Query. **URL state** like filters goes in the URL. **Local UI state** stays in the component that uses it. Only what is left, which is usually little, goes in a **shared store**, where components subscribe with **selectors** to just the slice they need. Keeping state close to where it’s used removes most unnecessary re-renders before I need any `memo`.",
    testing: "Whether you choose tools by the **kind of state** and understand *why* React re-renders. Naming your favourite library is not an answer.",
    tryIt: ['With **Everything in App**, one key press flashes the whole tree. Nearly all of it is red.', 'Change to **Split contexts + memo**. It’s better, but liking one row still updates the whole list.', 'Choose **Colocated + store selectors**. Only the component that changed lights up.', 'Compare “Renders per action” between the three.'],
    explain: [
      { h: 'Why a component re-renders', p: ["There are three triggers: its **own state** changed, its **parent** rendered, or a **context** it reads changed. By default, when a parent renders, all its children do too, even if their props are the same. So the higher up you keep state, the larger the area that each change touches."] },
      { h: 'Sort the state first', p: ["**Server state** (users, orders) is not yours. It is a copy that gets old and needs caching, refetching and deduplication. **URL state** (search, filters, page number) should survive a refresh and a shared link. **Form state** changes on each key press and belongs to the form. **Local UI state** (is this menu open?) belongs to one component. **Global client state** (theme, cart draft, editor document) is what remains.", "Many “Redux is slow” problems are really server data and form fields placed in a global store."] },
      { h: 'Free techniques, before any library', p: ["**Move state down**: put the search text in `<SearchBox>`, not in `<App>`. **Pass children**: if a component with state receives `children` from its parent, those children do not re-render when its state changes, because the element is the same object. **Derive, don’t store**: calculate `total` from `items` during render, in place of a second state variable and an effect that keeps them in sync."] },
      { h: 'Context versus a store', p: ["Context is a way to **pass** a value, not a state manager. Each consumer re-renders whenever the value changes, even if it only uses one field. That is fine for things that rarely change, such as theme, language or the current user.", "For frequent changes use an external store (Redux Toolkit, Zustand, Jotai). A selector such as `useStore(s => s.items[id].liked)` re-renders the component only when **that result** changes. Under the surface they rely on React’s `useSyncExternalStore`."] },
      { h: 'Where React Compiler fits', p: ["The compiler (1.0 since October 2025) memoises components and values automatically, so you write far less `memo`, `useMemo` and `useCallback`. It fixes the “parent rendered” trigger in most cases. It does **not** give context selectors, and it can’t fix state kept in the wrong place. Structure still matters."] },
    ],
    terms: [
      { t: 'Colocation', d: 'Keeping state as close as possible to where it is used.' },
      { t: 'Selector', d: 'A function that picks a small part of the store.' },
      { t: 'Derived state', d: 'A value that can be calculated from other state.' },
      { t: 'Normalisation', d: 'Storing items by id, once, instead of nested copies.' },
    ],
    steps: [
      { t: 'Classify', d: 'Server, URL, form, local or global?' },
      { t: 'Colocate', d: 'Move each piece to the lowest component that needs it.' },
      { t: 'Derive', d: 'Remove state that can be calculated.' },
      { t: 'Split or select', d: 'Small contexts for slow-changing values, selectors for fast ones.' },
      { t: 'Profile', d: 'Only then add memoisation, where the numbers ask for it.' },
    ],
    code: { title: 'The same feature, three times better', lang: 'jsx', src: `// 1. Server state: cached, shared, refetched. Not in a global store.
const { data: products } = useQuery({
  queryKey: ['products', filters],
  queryFn: () => api.products(filters),
});

// 2. Global client state: a store with small selectors
const useCart = create((set) => ({
  items: {},                                       // by id, not an array
  add: (id) => set((s) => ({ items: { ...s.items, [id]: (s.items[id] ?? 0) + 1 } })),
}));

function CartBadge() {        // re-renders only when the count changes
  const count = useCart((s) => Object.values(s.items).reduce((a, b) => a + b, 0));
  return <b>{count}</b>;
}
function AddButton({ id }) {  // cart changes never re-render it: the action is stable
  const add = useCart((s) => s.add);
  return <button onClick={() => add(id)}>Add</button>;
}

// 3. Local state wrapped around slow children, without re-rendering them
function Collapsible({ children }) {
  const [open, setOpen] = useState(true);
  return <section><button onClick={() => setOpen(!open)}>Toggle</button>
    <div hidden={!open}>{children}</div></section>;
}
<Collapsible><SlowChart /></Collapsible>   // SlowChart is not re-rendered by the toggle` },
    good: ['Classify state before naming a library.', 'Explain the three re-render triggers.', 'Say that context is for passing values, not for fast-changing state.', 'Point out that a re-render is not automatically a problem. Slow ones are.'],
    avoid: ['“I put everything in Redux.”', 'Copying props or server data into `useState` and syncing them with effects.', 'One giant `AppContext` with twenty fields.', 'Returning a new object from a selector each time, which defeats its purpose.'],
    follow: [
      { q: 'My selector returns an object and the component re-renders all the time. Why?', level: 'Common', a: "The store compares the selector’s result by reference. `s => ({ a: s.a, b: s.b })` creates a **new object** each time, so it always looks changed.", points: ["Select one simple value per hook call: two calls are fine.", "Or use a shallow comparison: `useShallow` in Zustand, `shallowEqual` in React-Redux.", "For calculated lists, use a memoised selector (Reselect’s `createSelector`).", "In some libraries an unstable selector even leads to an endless loop: “Maximum update depth exceeded”."], code: { title: 'Stable selections', lang: 'js', src: `// ✘ new object every time
const { name, email } = useUser((s) => ({ name: s.name, email: s.email }));

// ✔ either separate values…
const name = useUser((s) => s.name);
const email = useUser((s) => s.email);

// ✔ …or a shallow comparison
const user = useUser(useShallow((s) => ({ name: s.name, email: s.email })));` } },
      { q: 'How do you stop a context from re-rendering everything?', level: 'Common', a: "Make the value stable, and split what changes often from what doesn’t.", points: ["Wrap the value in `useMemo`, otherwise each render of the provider creates a new object. (React Compiler does this for you.)", "Use two contexts: one for **state**, one for **actions**. Buttons that only dispatch never re-render.", "Put the provider as low in the tree as possible.", "If many components each need a different small part, that is the sign to switch to a store with selectors."] },
      { q: 'Redux Toolkit, Zustand, Jotai or only React: how do you choose?', level: 'Deeper', a: "By the shape of the problem and the size of the team, not by fashion.", points: ["**Only React + a query library**: enough for most apps.", "**Zustand**: a little shared state, very small API, few rules.", "**Redux Toolkit**: a large team, complex flows, and a need for strict patterns, middleware and time-travel debugging.", "**Jotai**: many small, independent values that depend on each other, as in an editor or spreadsheet.", "**XState**: when the difficulty is the *flow* (which step may follow which), not the data."] },
      { q: 'How would you design the state of a form with 200 fields?', level: 'Deeper', a: "Do not keep all 200 values in one parent state, or each key press renders 200 fields.", points: ["Use **uncontrolled** inputs or a form library such as React Hook Form, which keeps values outside React state and updates only the field involved.", "Subscribe narrowly: only the “Total” line listens to the fields that it adds up.", "Validate a single field on blur and the whole form on submit.", "Split it into steps, and save a draft on the server every few seconds."] },
      { q: 'Are unnecessary re-renders always worth fixing?', level: 'Curveball', a: "No. Rendering a small component takes a fraction of a millisecond, and usually no DOM changes at all.", points: ["Fix it when the Profiler shows a slow commit, or when it happens on each key press, scroll or animation frame.", "Memoisation has a price: comparing props, memory and code that is harder to read.", "The more important goal is **correct** state: no duplicates, no contradictions. Fast and wrong is still wrong."] },
    ],
    quiz: { q: 'A `ThemeContext` value is `{ theme, user, cart, notifications }`. A notification arrives. Which components re-render?', options: ['Only those that display notifications', 'Only the provider', 'Every component that reads this context', 'None, because context is optimised'], answer: 2, why: 'React compares the whole context value. Every consumer updates, even those that only read `theme`. Split the context or use a store with selectors.' },
  },
];
