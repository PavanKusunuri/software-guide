/* Real-time questions, second batch: React, backend and security, experience */
export const FRONTEND2 = [
  {
    id: 'white-screen-after-deploy', icon: '⬜', short: 'White screen after a deploy',
    q: 'After every deployment, some users get a white screen when they click a link. After a refresh it works. What is the reason?',
    testing: 'Whether you understand how a single-page app is delivered. A user can have **yesterday’s app open** while today’s files are on the server.',
    say: "Those users opened the page before the deployment. Their browser still runs the old version, and it knows the old file names. When they click on a route that is loaded on demand, the browser asks for something like `Orders-a1b2.js`. The deployment replaced that file with `Orders-c3d4.js`, so the old one is gone, the import fails, and without an error boundary React removes the whole page. I fix it in three places. I keep the old files on the server for some days after a deployment. I tell the browser never to reuse `index.html` without checking. And in the app I catch this specific error and reload the page once.",
    deep: [
      { t: 'Why files have such names', d: 'The build tool puts a hash of the content into the name. New content means a new name, so these files can be cached for a year without risk. `index.html` always has the same name and points to the current files. That is why it must **not** be cached the same way.' },
      { t: 'Fix 1: keep old files', d: 'Upload new files *next to* the old ones and delete the old ones after a week or so. Old tabs keep working normally. This is the best solution, because the user notices nothing at all.' },
      { t: 'Fix 2: correct cache headers', d: 'Files with a hash: `Cache-Control: public, max-age=31536000, immutable`. For `index.html`: `no-cache`. That does not mean “do not store”. It means “ask the server whether it is still current before you use it”.' },
      { t: 'Fix 3: reload once', d: 'If loading still fails, reload the page. But protect it against endless loops, because if the file is truly broken, the page would reload forever. If there is an unsaved form, ask the user first.' },
      { t: 'Error boundaries', d: 'If a component throws while rendering and nothing catches it, React removes the whole tree, and that is the white screen. Put a boundary around each route, so the menu stays and only the content shows “Something went wrong. Try again.”' },
      { t: 'The API has the same problem', d: 'The old frontend is also calling your *new* backend. If you renamed a field, old tabs break. The API must support the previous version of the frontend for a while.' },
    ],
    code: { title: 'Reload once, never in a loop (Vite)', lang: 'js', src: `// Vite sends this event when a lazily loaded file cannot be fetched
window.addEventListener('vite:preloadError', (event) => {
  const KEY = 'last-chunk-reload';
  const last = Number(sessionStorage.getItem(KEY) || 0);

  if (Date.now() - last > 60_000) {          // not reloaded in the last minute
    sessionStorage.setItem(KEY, String(Date.now()));
    event.preventDefault();                  // do not throw, we handle it
    window.location.reload();
  }
  // Otherwise let the error through: the error boundary shows a message
});` },
    weak: '“I tell the users to clear their cache.” They will not. And it is not their mistake.',
    strong: 'You explain **old tab, new files**, keep the old files, set two different cache rules, and add an error boundary.',
    follow: [
      { q: 'An error boundary does not catch an error in my onClick. Why?', a: 'It catches errors during rendering, in lifecycle methods and in effects. An event handler runs outside of rendering, and React does not need to remove anything there. I use `try/catch` in the handler and put the error into state so the user sees it.' },
      { q: 'How do you find out that users see white screens?', a: 'An error tracker such as Sentry in the browser, with source maps and the release version. Then I can see that the errors started with version 42 and mostly come from tabs still running version 41.' },
    ],
  },
  {
    id: 'slow-first-load', icon: '🖼️', short: 'Page loads too slowly (LCP)',
    q: 'Google shows a bad LCP of 5 seconds for our product page. What is LCP, and how do you bring it below 2.5?',
    testing: 'Whether you find out **where the time goes** before you optimise. Many candidates start by compressing images when the image is not the problem.',
    say: "LCP is the time until the biggest thing on the screen is visible. On a product page that is usually the main photo. Good means 2.5 seconds or less for at least 75 percent of the visits. I split the time into four parts: waiting for the server, the delay until the browser *starts* loading the image, the download itself, and the delay until it is painted. Often the image is not too big. The browser simply finds it too late, because it has to load and run JavaScript before it learns that there is an image. So I put the image directly in the HTML, give it high priority, and never lazy-load it. Then I look at the server time and at anything that blocks rendering.",
    deep: [
      { t: 'Part 1: waiting for the server', d: 'If the HTML itself takes 2 seconds, nothing after that can save you. Cache the page on a CDN, avoid redirects, and look at slow database queries.' },
      { t: 'Part 2: the image is discovered late', d: 'The browser reads the HTML and starts loading everything it finds there. An image that is rendered by React, or set as a CSS background, is not there to find. Fix: render the `<img>` on the server, or add a `preload`. **This is the part that is most often missed.**' },
      { t: 'Part 3: the download', d: 'Now it is about size. Use AVIF or WebP, and use `srcset` so a phone does not load an image made for a 4K screen. Serve it from the same domain or CDN if possible, to avoid a new connection.' },
      { t: 'Part 4: the image is there, but not visible', d: 'Something is blocking: a big CSS file, a synchronous script in the head, or an A/B testing tool that hides the page until it is ready. Load scripts with `defer` and remove what you do not need.' },
      { t: 'Lab and real life', d: 'Lighthouse measures one visit on one simulated device. Google looks at **real users**. Collect data from your visitors with the `web-vitals` library, and look at the 75th percentile, not at the average.' },
    ],
    table: { head: ['Metric', 'Question it answers', 'Good'], rows: [
      ['LCP', 'When do I see the main content?', '2.5 s or less'],
      ['INP', 'How quickly does it react when I click or type?', '200 ms or less'],
      ['CLS', 'Does the page jump around while loading?', '0.1 or less'],
    ] },
    code: { title: 'The main image, wrong and right', lang: 'html', src: `<!-- WRONG: the most important image is told to wait -->
<img src="/shoe-4000px.jpg" loading="lazy">

<!-- RIGHT: in the HTML, high priority, right size, space reserved -->
<img src="/shoe-800.webp"
     srcset="/shoe-400.webp 400w, /shoe-800.webp 800w, /shoe-1600.webp 1600w"
     sizes="(max-width: 700px) 100vw, 50vw"
     width="800" height="800"
     fetchpriority="high"
     alt="Red running shoe, side view">

<!-- Images further down the page: here lazy loading is right -->
<img src="/review-1.webp" loading="lazy" width="200" height="200" alt="Customer photo">` },
    weak: '“I lazy-load all images and use code splitting.” Lazy-loading the main image makes exactly this number **worse**.',
    strong: 'You split LCP into **four parts**, say which one you would check first, and use data from real users.',
    follow: [
      { q: 'Lighthouse says 95, but Google says our LCP is bad. Who is right?', a: 'For your visitors, Google’s field data. It contains old phones, slow networks, cookie banners and distant countries. Lighthouse is good for finding causes and for comparing before and after.' },
      { q: 'Marketing needs five tracking scripts. What do you do?', a: 'I measure the page with and without them and show the difference in seconds. Then we decide together which ones are worth it. The rest load after the main content, and each one gets an owner, so that old ones are removed some day.' },
    ],
  },
  {
    id: 'too-many-effects', icon: '🔂', short: 'When NOT to use useEffect',
    q: 'I am looking at a component with six useEffect hooks that set state for each other. What is wrong with that, and how would you clean it up?',
    testing: 'Whether you know what an effect is **for**. Overuse of `useEffect` is the clearest sign of someone who writes React but does not yet think in it.',
    say: "Effects are for connecting React to something outside: a WebSocket, a browser API, a chart library. Most of these six probably are not that. If a value can be calculated from props or state, I calculate it while rendering, with no state and no effect. If something happens because the user clicked, the code belongs in the click handler, not in an effect that watches a flag. If state should start fresh for a different user, I give the component a `key`. What is left at the end is usually one or two real effects. The benefit is not only speed. You can read the component from top to bottom, instead of guessing which effect triggers which.",
    deep: [
      { t: 'What goes wrong with chains', d: 'React renders and updates the screen, then effect 1 runs and sets state, so React renders again, then effect 2, and so on. For a moment the user can see values that do not fit together, for example a new product with the old price. And with a wrong dependency you get an endless loop.' },
      { t: 'Case 1: a calculated value', d: '`fullName` from first and last name, a filtered list, a total. Just calculate it. A value that is stored twice will sooner or later be different in the two places. If the calculation is slow, use `useMemo`.' },
      { t: 'Case 2: a reaction to a click', d: 'Ask: “Does this happen because the component is *shown*, or because the user *did* something?” Sending an order is an action. In an effect, it could be sent again when the component mounts a second time.' },
      { t: 'Case 3: reset for a new item', d: 'Instead of an effect that clears five fields when `userId` changes, write `<Profile key={userId} />`. A different key means a new component with new state.' },
      { t: 'Case 4: loading data', d: 'It is allowed in an effect, but you then have to handle races, caching, errors and loading states yourself. A library or your framework does it better.' },
      { t: 'What effects are right for', d: 'Subscribing to something and unsubscribing again, controlling a map or video player, setting up an observer. The sign of a real effect: **there is something to clean up**.' },
    ],
    code: { title: 'Before and after', lang: 'jsx', src: `// BEFORE: two pieces of extra state, two effects, three renders
function Cart({ items, onOrder }) {
  const [total, setTotal] = useState(0);
  const [submitted, setSubmitted] = useState(false);
  useEffect(() => { setTotal(items.reduce((s, i) => s + i.price * i.qty, 0)); }, [items]);
  useEffect(() => { if (submitted) onOrder(items, total); }, [submitted]);   // stale values!
  return <button onClick={() => setSubmitted(true)}>Pay {total}</button>;
}

// AFTER: no state, no effects, nothing that can get out of step
function Cart({ items, onOrder }) {
  const total = items.reduce((s, i) => s + i.price * i.qty, 0);
  return <button onClick={() => onOrder(items, total)}>Pay {total}</button>;
}

// A REAL effect: connects to something outside, and cleans up
useEffect(() => {
  const socket = openChat(roomId);
  socket.on('message', addMessage);
  return () => socket.close();
}, [roomId]);` },
    weak: '“`useEffect` is like componentDidMount and componentDidUpdate.” With that picture in mind, people end up with six of them.',
    strong: 'You ask “**what outside thing does this connect to?**” and know the four cases that need no effect.',
    follow: [
      { q: 'The linter says a dependency is missing. Do you switch the rule off?', a: 'No. The warning is nearly always right: the effect is using an old value. I change the code so the dependency is not needed: move the function into the effect, use `setCount(c => c + 1)`, or move the logic into an event handler.' },
      { q: 'What is the difference to `useLayoutEffect`?', a: 'It runs after the DOM has changed but *before* the browser paints. I use it when I must measure something and correct it without a visible jump, such as the position of a tooltip. It blocks painting, so I use it only for that.' },
    ],
  },
];

export const BACKEND2 = [
  {
    id: 'webhook-handling', icon: '🪝', short: 'Receiving payment webhooks',
    q: 'Your payment provider calls your webhook when a payment succeeds. What can go wrong, and how do you build it safely?',
    testing: 'Webhooks look like a simple POST endpoint. I want to hear the four problems: **fake, duplicate, out of order, and lost**.',
    say: "Four things can go wrong. The call can be fake, so I verify the signature using the raw body before I read anything. It can come twice, so I store the event ID with a unique constraint and ignore repeats. It can arrive in the wrong order, so I do not trust the order. I treat the event as a hint and ask the provider's API for the current state. And it can get lost when my server is down, so besides the provider's retries I run a job that compares open payments with the provider. The endpoint itself does very little: verify, save, answer 200. The real work happens afterwards in a worker, because a slow answer counts as a failure and causes a retry.",
    deep: [
      { t: 'Fake: verify the signature', d: 'Your URL is public. Without a check, anyone can send “payment succeeded”. The provider signs the body with a shared secret and you compute the same signature. You need the **exact original bytes**. If your framework has already parsed and rebuilt the JSON, one different space breaks the signature.' },
      { t: 'Old: check the timestamp', d: 'Someone could record a real call and send it again next week. That is why the timestamp is part of the signature, and calls older than about five minutes are rejected.' },
      { t: 'Duplicate: the event ID', d: 'If your 200 got lost on the way back, the provider sends the event again. That is correct behaviour, not a bug on their side. Your side has to handle it.' },
      { t: 'Out of order', d: '“Subscription cancelled” can arrive before “subscription created”. If you simply save the last event, a cancelled customer becomes active again. Loading the current state from the API avoids this.' },
      { t: 'Lost: do not rely on webhooks alone', d: 'Providers retry for a limited time (Stripe, for example, for up to three days). A small job every hour that checks payments still marked as pending catches the rest.' },
    ],
    flow: ['Verify signature (raw body)', 'Save event (unique ID)', 'Answer 200', 'Worker loads current state', 'Update order', 'Hourly check for missed ones'],
    code: { title: 'Small endpoint, work afterwards', lang: 'js', src: `// express.raw: we need the untouched bytes. Register it BEFORE express.json()
app.post('/webhooks/stripe', express.raw({ type: 'application/json' }), async (req, res) => {
  let event;
  try {
    event = stripe.webhooks.constructEvent(
      req.body, req.get('stripe-signature'), process.env.STRIPE_WEBHOOK_SECRET);
  } catch {
    return res.sendStatus(400);                    // not from Stripe, or too old
  }

  try {
    // id is the primary key: a repeated event changes nothing
    await db.query(
      \`INSERT INTO webhook_events (id, type, object_id, status)
       VALUES ($1, $2, $3, 'NEW') ON CONFLICT (id) DO NOTHING\`,
      [event.id, event.type, event.data.object.id]);
    res.sendStatus(200);                           // "I have it" - only after it is saved
  } catch {
    res.sendStatus(500);                           // not saved, so please send it again
  }
});
// A worker picks up rows with status NEW, loads the CURRENT payment
// from the Stripe API, and updates the order.` },
    weak: '“I read the body, update the order and send the email.” If the email takes 20 seconds, the call times out, is repeated, and the customer gets three emails.',
    strong: 'Fake, duplicate, out of order, lost: **four problems, four answers**, and an endpoint that only saves.',
    follow: [
      { q: 'Why not update the order when the user returns to the success page?', a: 'Because the user may close the browser after paying, and because anyone can open that URL by hand. The success page only shows information. The webhook, together with the check through the API, decides.' },
      { q: 'How do you test webhooks on your own computer?', a: 'With the provider’s command-line tool or a tunnel that forwards real test events. In automated tests I sign my own payload with a test secret and send the same event twice, to prove that only one order is updated.' },
    ],
  },
  {
    id: 'leaked-secret', icon: '🔓', short: 'AWS key pushed to GitHub',
    q: 'A colleague pushed an AWS key to a public GitHub repository and deleted it in the next commit. Is everything fine now?',
    testing: 'The order of your actions. **Revoke first**. Anyone who begins with cleaning the Git history has the priorities wrong.',
    say: "No. The key is still in the Git history, and bots scan public repositories all the time, so I assume somebody already has it. The first step is to make the key worthless: deactivate it, create a new one and put that into the application. If switching it off would stop production, I create the new one first and switch within minutes, but if I see signs of abuse I accept the downtime. Next I check what was done with the key, using CloudTrail: new users, new servers in regions we do not use, data that was read. Cleaning the history comes last. Then I make sure it cannot happen again, with a scanner that blocks the push, and by not having long-lived keys at all.",
    deep: [
      { t: 'Why deleting is not enough', d: 'Git keeps every old version. Even if you rewrite the history, there can be forks, clones, caches and people who copied it. You cannot take back something that was public. You can only make it useless.' },
      { t: 'What an attacker does first', d: 'They look at what the key can do, then create **another user or key** so they still have access after you react. That is why changing the key is not the end. Look for everything that was created since the leak.' },
      { t: 'Limit the damage in advance', d: 'A key that can only write to one bucket is a small problem. An administrator key is a disaster. Give each application only the permissions it needs, and set a billing alarm.' },
      { t: 'Better: no permanent keys', d: 'On AWS, the application gets a **role** with temporary credentials that change by themselves. GitHub Actions can log in to AWS through OIDC without a stored key. What does not exist cannot leak.' },
      { t: 'Stop it before the push', d: 'A local check before each commit (for example gitleaks), push protection on GitHub, and `.env` in `.gitignore` with a `.env.example` that contains only the names.' },
    ],
    flow: ['Revoke / replace the key', 'Check the logs for abuse', 'Remove what the attacker created', 'Inform security', 'Clean history (optional)', 'Prevent the next one'],
    weak: '“I use `git revert` and make the repository private.” The key still works, and whoever copied it still has it.',
    strong: '**Revoke, investigate, clean up, prevent**. In this order, and without blaming the colleague, because next time you want to be told at once.',
    follow: [
      { q: 'Is a secret safe in a React environment variable?', a: 'No. Variables such as `VITE_...` or `NEXT_PUBLIC_...` are written into the JavaScript that every visitor downloads. Only public values belong there. If an API needs a secret key, the call goes through my own backend.' },
      { q: 'Where do you keep secrets?', a: 'In a secret manager such as AWS Secrets Manager or Vault, loaded when the application starts. Access is logged, and changing a secret does not need a code change. Never in the code, in a Docker image or in the logs.' },
    ],
  },
  {
    id: 'npm-supply-chain', icon: '📦', short: 'A hacked npm package',
    q: 'The news says a popular npm package was hacked this morning. How do you find out whether you are affected, and what protects you in general?',
    testing: 'Whether you see dependencies as **somebody else’s code running with your permissions**. Installing a package can already execute code.',
    say: "First I check whether the bad version is in our lockfiles, including packages that came in through other packages. `npm ls` shows me who brought it in. Then I ask: was it only in the lockfile, or did somebody install it today, on a laptop or in the build pipeline? If it was installed, I treat all secrets on that machine as stolen and replace them, because these attacks usually look for tokens. In general, the protection is: commit the lockfile and use `npm ci` in the pipeline, do not take new versions on the first day, turn off install scripts where possible, give the pipeline few permissions, and have fewer dependencies.",
    deep: [
      { t: 'You installed 20 packages and got 900', d: 'Each package brings its own. You trust the maintainers of all of them, and one stolen password is enough. Most of these packages are not even visible in your `package.json`.' },
      { t: 'Why installing is already dangerous', d: 'A package can define a script that runs during `npm install`. It runs as you: with your files, your SSH keys and your npm token. On a build server it may have the keys for production.' },
      { t: 'npm install or npm ci?', d: '`npm install` can change the lockfile and bring in new versions. `npm ci` installs **exactly** what is in the lockfile and stops with an error if it does not match `package.json`. In a pipeline, use only `npm ci`.' },
      { t: 'Wait a few days', d: 'Malicious versions are often found within hours or days. If you only take versions that are at least some days old, most of these attacks pass you by. Current versions of npm (`min-release-age`) and pnpm (`minimumReleaseAge`) have a setting for it. The exception is an urgent security fix, which you take deliberately.' },
      { t: 'Do you need the package?', d: 'For ten lines of code you do not need a dependency. Before adding one, look at who maintains it, how many packages it brings, and whether the platform already offers it, such as `structuredClone`, `crypto.randomUUID` or `fetch`.' },
    ],
    code: { title: 'Am I affected?', lang: 'bash', src: `# Who brings this package in, and in which version?
npm ls some-package --all

# Was it ever in the lockfile? Check the history as well, not only today
git log --oneline -S 'some-package-1.2.3.tgz' -- package-lock.json

# In the pipeline: exactly the lockfile, and no install scripts
# (test this first: a few packages need their script to work)
npm ci --ignore-scripts

# Known problems. This does NOT find a brand-new attack.
npm audit` },
    real: 'September 2025: a worm called “Shai-Hulud” spread through npm and compromised more than 500 packages. It searched infected machines for GitHub tokens and cloud keys. With a stolen npm login it then published infected versions of that developer’s other packages, and so spread by itself. The US security agency CISA advised developers to check their lockfiles, pin versions from before the attack, and replace credentials.',
    weak: '“I run `npm audit`.” It only knows problems that have already been reported. On the first morning it shows nothing.',
    strong: 'You separate “in the lockfile” from “**was executed**”, replace secrets, and slow down updates on purpose.',
    follow: [
      { q: 'If you wait with updates, do you not miss security fixes?', a: 'Both risks are real, so I treat them differently. Normal updates wait a few days. An update that fixes a known vulnerability that affects us goes out the same day, after someone has looked at what changed.' },
      { q: 'What would you give a CI job access to?', a: 'Only what this job needs. The job that installs packages and runs tests gets no deployment keys. Deployment is a separate job with short-lived credentials, and it runs only on the main branch.' },
    ],
  },
  {
    id: 'tenant-isolation', icon: '🏢', short: 'Customer A sees customer B’s data',
    q: 'In our SaaS product, one customer saw another customer’s invoices. How could that happen, and how do you make it impossible?',
    testing: 'Whether you rely on **every developer remembering every WHERE clause**, or build a system in which forgetting does no harm.',
    say: "Most likely one query forgot the customer filter, or a cache key did not contain the customer ID. The first thing is to close it, find out who saw what, and inform the security and legal people, because there may be a duty to report it. Then the real fix. If isolation depends on 300 queries all having the right `WHERE`, number 301 will be wrong some day. So I enforce it one level lower. The customer ID comes from the login session, never from the request. PostgreSQL row-level security adds the filter to every query by itself. If somebody forgets the filter, the query still returns only this customer's own rows. And if the application forgets to say who the customer is, the query fails instead of showing everything.",
    deep: [
      { t: 'Three ways to separate customers', d: '**Own database for each:** the strongest separation, but expensive with thousands of customers. **Own schema for each:** in the middle, and migrations get slow. **Shared tables with a tenant_id:** cheap and simple to operate, but one mistake shows foreign data. Most products use shared tables and give very large customers their own database.' },
      { t: 'How row-level security works', d: 'You define a rule on the table: “a row is visible only if its `tenant_id` is the current tenant”. At the start of each transaction, the application tells the database who the current tenant is. From then on the *database* filters, regardless of what the query says.' },
      { t: 'Two traps with row-level security', d: 'The **owner of the table is not affected** by the rules unless you use `FORCE`, and superusers never are. So the application must connect with a normal user. And set the tenant only for the current *transaction*. With a connection pool, the next request would otherwise inherit the previous customer.' },
      { t: 'The places people forget', d: 'Cache keys (`invoice:17` instead of `tenant:5:invoice:17`), search indexes, background jobs without a logged-in user, file links, CSV exports, and the internal admin tool.' },
      { t: 'Test it automatically', d: 'Create two customers. Log in as A and call every endpoint with the IDs of B. The expected answer is always 404. Put this in the pipeline, so that a new endpoint without protection fails the build.' },
    ],
    code: { title: 'PostgreSQL row-level security', lang: 'sql', src: `ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices FORCE ROW LEVEL SECURITY;      -- also for the table owner

CREATE POLICY only_own_tenant ON invoices
  USING      (tenant_id = current_setting('app.tenant_id')::uuid)   -- what you can see
  WITH CHECK (tenant_id = current_setting('app.tenant_id')::uuid);  -- what you can write

-- The application, for every request:
BEGIN;
SELECT set_config('app.tenant_id', $1, true);  -- true = only for this transaction
SELECT * FROM invoices WHERE id = $2;          -- another tenant's id gives 0 rows
COMMIT;` },
    weak: '“We must be more careful in code reviews.” People get tired. This has to hold on a Friday evening as well.',
    strong: 'You secure it **in the database**, know the owner and pooling traps, and test it with two customers.',
    follow: [
      { q: 'Why 404 and not 403 for a foreign invoice?', a: '403 says: “This exists, but you may not see it.” That already tells something. With 404, foreign data and data that does not exist look the same.' },
      { q: 'One customer runs huge reports and slows down everyone. What do you do?', a: 'That is the “noisy neighbour”. I set limits per customer: requests, concurrent reports, maximum query time. Heavy reports go to a queue and a read replica. If the customer is large enough, they get their own database.' },
    ],
  },
  {
    id: 'deep-pagination', icon: '📚', short: 'Page 5,000 is very slow',
    q: 'Our order list is fast on page 1 and takes 8 seconds on page 5,000. There is an index. Why, and what do you change?',
    testing: 'Whether you know what `OFFSET` really does. And whether you notice that it can also give **wrong results**, not only slow ones.',
    say: "`OFFSET 100000` does not jump to that place. The database has to read 100,000 rows in order and throw them away before it can give me the next 20. The further you go, the more it throws away. The index helps with the order but not with the skipping. The solution is to say where I stopped instead of how many rows to skip: give me 20 orders *older than this one*. With an index, the database goes directly there, and every page is equally fast. It is called keyset or cursor pagination. The price is that you cannot jump to page 5,000 any more. But I would ask who really does that. Usually it is a bot or an export, and both need a different solution.",
    deep: [
      { t: 'A book as a picture', d: '`OFFSET` is: “Count 100,000 lines from the beginning and then read 20.” Keyset is: “Open the book at the bookmark and read 20.”' },
      { t: 'OFFSET also shows wrong data', d: 'You are reading page 1. Meanwhile someone creates a new order, and everything moves down by one. On page 2 you see the last order of page 1 again. If something is deleted, you miss one completely. For an export or a sync that is a real bug.' },
      { t: 'The order needs to be unique', d: 'If you sort only by `created_at` and three orders have the same time, one can fall between two pages. Add the ID as a second column: `ORDER BY created_at DESC, id DESC`, and compare both together.' },
      { t: 'The total is expensive too', d: '“Page 1 of 48,213” needs a `COUNT` over all matching rows, on every request. Show “more than 1,000 results”, or only a “Next” button. To find out whether there is a next page, load 21 rows and show 20.' },
      { t: 'When OFFSET is fine', d: 'A small admin table with a few thousand rows. It is simple, and page numbers are practical there. Do not make it complicated without a reason.' },
    ],
    code: { title: 'From OFFSET to a cursor', lang: 'sql', src: `-- SLOW: reads 100,020 rows and returns 20
SELECT id, created_at, total FROM orders
WHERE  customer_id = $1
ORDER  BY created_at DESC, id DESC
LIMIT  20 OFFSET 100000;

-- FAST on every page: starts right after the last row you have seen
CREATE INDEX idx_orders_page ON orders (customer_id, created_at DESC, id DESC);

SELECT id, created_at::text AS cursor_time, total FROM orders
WHERE  customer_id = $1
AND    (created_at, id) < ($2::timestamptz, $3)
ORDER  BY created_at DESC, id DESC
LIMIT  20;

-- Trap: pass the time as TEXT. A JavaScript Date has only milliseconds,
-- PostgreSQL has microseconds. Rounding would skip or repeat rows.` },
    weak: '“I add an index” or “I cache the pages.” There is already an index, and hardly anyone asks for the same deep page twice.',
    strong: 'You explain what `OFFSET` does, mention **moving rows**, add a second sort column, and question whether page 5,000 is needed.',
    follow: [
      { q: 'The product owner insists on page numbers. What now?', a: 'I offer a compromise: real page numbers for the first 50 or so pages, where `OFFSET` is still quick, and good filters and search for everything else. Nobody finds an order by clicking to page 5,000. They look for a name or a date.' },
      { q: 'What do you send to the client as a cursor?', a: 'The time and the ID of the last row, encoded as one string. The client should treat it as a ticket and not read anything into it. Then I can change the format later. It must contain nothing secret, and the server still checks who is asking.' },
    ],
  },
];

export const STORY2 = [
  {
    id: 'using-ai-at-work', icon: '🤖', short: 'How do you use AI at work?',
    q: 'How do you use AI tools in your daily work, and how do you know that what they produce is correct?',
    testing: 'Your **judgement**, not your list of tools. I worry about two answers: “I never use it” and “I accept what it gives me”.',
    own: true,
    say: "I use it every day, but for different things in different ways. For things I know well, like tests, small scripts or a first version of a component, I let it write and I review it like the code of a new colleague. For things I do not know, I use it to learn and to compare options, and then I check the official documentation, because it can sound sure and still be wrong. One example: I asked for a report query. It looked good and gave the right numbers in my test. In review I noticed it would load all orders into memory, which works with 100 rows and not with 3 million. I described the data size, and we changed it to work in batches. My rule is: if I cannot explain a line, it does not go into the pull request. And I do not paste customer data or secrets into tools the company has not approved.",
    deep: [
      { t: 'Give one real example', d: 'It is the difference between an opinion and experience. What did you ask for, what was wrong with the answer, how did you notice, and what did you change? An example where you *corrected* the AI is stronger than one where it was perfect.' },
      { t: 'Say what you do not hand over', d: 'For example: the design of the data model, security decisions, the final review. It can give ideas for all of them. The responsibility stays with you.' },
      { t: 'How you check', d: 'Read every line. Run it. Test the edge cases: empty, very large, two at once, no permission. Check that the functions it uses really exist in your version. Be extra careful with tests it wrote for its own code, because they can confirm the same mistake.' },
      { t: 'Typical mistakes to look for', d: 'Invented functions or options. Old versions of a library. Missing permission checks. Code that is fine for ten rows and terrible for a million. And too much code: 200 lines where 20 would do.' },
      { t: 'If AI is allowed in the interview', d: 'Ask first what is permitted. Then think out loud: say what you want before you ask the tool, and explain why you accept or reject the result. They are watching how you steer, not how fast you type.' },
    ],
    weak: '“I use Copilot, ChatGPT, Claude and Cursor, and I am ten times faster.” A list and a number you cannot prove. My next question will be about a mistake it made.',
    strong: 'One **specific story with a correction**, a clear way of checking, and clear limits for data and responsibility.',
    prep: [
      'Find one example where the AI was wrong and you noticed. How did you notice?',
      'Which tasks do you deliberately do without it, and why?',
      'What are the rules in your company about code and customer data in AI tools?',
      'Can you explain, line by line, the last AI-written code you merged?',
    ],
    follow: [
      { q: 'Will AI replace developers?', a: 'I would answer calmly and without big predictions: writing code gets cheaper. Understanding what is needed, choosing between options, and being responsible when it breaks at night do not. So I put my effort there. Then give a small example from your own work.' },
      { q: 'A junior delivers AI code that they cannot explain. What do you do?', a: 'I do not merge it, and I do not make it embarrassing. We go through it together, and I ask what happens if the list is empty or the call fails. The rule is the same for everyone in the team, me included: you own what you submit.' },
    ],
  },
  {
    id: 'biggest-mistake', icon: '🩹', short: 'A mistake you made in production',
    q: 'Tell me about a time you broke something in production.',
    testing: '**Honesty and what came after.** With 7 years of experience, “it has never happened” tells me you either had no responsibility or are not telling me.',
    own: true,
    say: "I once took our checkout down for about ten minutes. I added an index to the orders table to make a report faster. On the test system it took one second. In production the table was far bigger, and a normal `CREATE INDEX` blocks all writes while it is building. Nobody could place an order. When the alert came, I recognised that it was my change, said so in the channel straight away, and cancelled the statement. Orders worked again within seconds. Afterwards I wrote the post-mortem myself. We changed two things: a check in the pipeline that rejects index creation without `CONCURRENTLY`, and a lock timeout for all migrations. What I took from it is that a test with little data proves very little, so now I always ask how big the table is in production.",
    deep: [
      { t: 'Choose the right mistake', d: 'Real, with real consequences, and **yours**. It should be technical or a wrong decision, and it should be solved. Not suitable: a character question (“I ignored the rules”), something where you still think others were to blame, or a hidden compliment such as “I work too hard”.' },
      { t: 'Say it in the first sentence', d: '“I took checkout down for ten minutes.” No long introduction, no excuses. It takes courage, and that is exactly why it works. After that the interviewer is on your side.' },
      { t: 'The most important moment', d: 'What did you do when you *noticed* it? “I said immediately that it was my change” is worth more than any technical detail. Teams can fix mistakes. They cannot fix mistakes that somebody hides.' },
      { t: 'Change the system, not only yourself', d: '“Now I am more careful” is weak. “Now the pipeline rejects it” is strong, because it also protects the next colleague.' },
      { t: 'Keep it short', d: 'About 90 seconds: what happened, what you did, what is different now. Do not apologise again and again. You are telling it as somebody who has learned from it.' },
    ],
    flow: ['What I broke', 'Why it happened', 'I said so at once', 'How I fixed it', 'What we changed for everyone', 'What I do differently'],
    weak: '“A colleague merged something wrong and I had to fix it.” I asked about you. Now I know how you will talk about your next team.',
    strong: 'A clear “**I did this**”, quick and open communication, and a change that protects others from the same mistake.',
    prep: [
      'Write down two real mistakes: one technical, one a wrong decision or missing communication.',
      'What was the effect on users? Give an honest size: minutes, number of users, or money.',
      'What exists today (a check, an alert, a rule) because of your mistake?',
      'Practise the first sentence until you can say it calmly.',
    ],
    follow: [
      { q: 'How did your manager react?', a: 'Tell the truth without judging the person. Good is: “They asked what we needed so it would not happen again.” If the reaction was bad, say what you learned about how *you* want to react when it happens to someone else.' },
      { q: 'How do you react if someone in your team makes such a mistake?', a: 'First we fix it together. Then I thank them for speaking up quickly, because that is what I want next time as well. In the post-mortem we ask what allowed it to happen. If the same person repeats the same thing, we talk in private about what they need.' },
    ],
  },
];
