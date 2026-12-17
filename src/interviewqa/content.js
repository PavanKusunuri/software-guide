/* Interview Prep lessons.
   Every lesson: the exact question → a 30-second answer you can say out loud → why interviewers ask it →
   the idea → when to use / when not → code → follow-up questions → quick check. */

export const IV_CATS = {
  project: { id: 'project', label: 'Your project', icon: '🧳', color: '#4cc9f0', blurb: 'The question every interview opens with: what did you build, and what was your part?' },
  cloud: { id: 'cloud', label: 'Cloud & backend', icon: '☁️', color: '#f5c542', blurb: 'Choosing the right tool for scheduled and event-driven work.' },
  react: { id: 'react', label: 'React state', icon: '⚛️', color: '#b57bff', blurb: 'Where state lives, how it is shared, and when a library is worth it.' },
  js: { id: 'js', label: 'JavaScript runtime', icon: '⚙️', color: '#ff8a4c', blurb: 'What the engine really does with your code, step by step.' },
  coding: { id: 'coding', label: 'Coding round', icon: '⌨️', color: '#3ddc84', blurb: 'Short live-coding questions, and how to talk through them.' },
};

export const IV_LESSONS = [
  /* ───────────────────────── 1 · project walkthrough ───────────────────────── */
  {
    id: 'project-walkthrough', n: 1, cat: 'project', icon: '🧳', title: 'Explain your project and your role',
    tagline: 'A two-minute story: what it is, how it fits together, and exactly what you did.',
    question: 'Can you explain the architecture of your project and your role in it?',
    say: "“It's a [what it is] used by [who]. The frontend is [stack] talking to [API/services] over [REST/GraphQL], backed by [database] and deployed on [cloud]. I was the [role] for [area]. The hardest part was [problem]; I solved it by [action], which gave us [measurable result].”",
    why: [
      "This is almost always the **first question**, and it sets the tone for the rest of the interview. The interviewer will pick follow-up questions from whatever you mention, so a clear answer lets *you* steer toward topics you know well.",
      "They are checking three things: can you **explain a system simply**, do you understand the **parts beyond your own ticket**, and can you separate **what the team did from what you did**.",
    ],
    idea: [
      "Use a fixed order so you never ramble: **Context → Architecture → Your role → One challenge → Result.** Speak for about two minutes, then stop and let them ask.",
      "Describe the architecture as a **request's journey**: user → frontend → API gateway or backend → database or queue → response. A journey is easier to follow (and to remember) than a list of technologies.",
      "Say **“I”** for your work and **“we”** for the team. Vague answers like “we did everything” make interviewers suspect you did little. Name one or two concrete things: *“I built the checkout flow and its Redux slice”*, *“I wrote the Lambda that processes uploads.”*",
      "End the challenge with a **number** if you honestly have one: load time cut from 4 s to 1.5 s, deploy time from 40 minutes to 8, errors down 30%. If you do not have a number, describe the before and after in plain words.",
    ],
    terms: [
      { t: 'Context', d: 'One sentence: what the product is, who uses it, how big it is.' },
      { t: 'Architecture', d: 'The main parts and how a request flows between them. Draw it in the air if on a call.' },
      { t: 'Role', d: 'What you personally owned: features, services, decisions, reviews, on-call.' },
      { t: 'Challenge', d: 'One real problem with a trade-off: it shows judgement, not just typing.' },
    ],
    steps: [
      { t: 'Context (15 s)', d: 'Product, users, scale. *“An internal claims portal used by about 2,000 agents.”*' },
      { t: 'Architecture (45 s)', d: 'Follow one request through the layers. Name the technologies as you pass them, not as a list.' },
      { t: 'Your role (30 s)', d: 'Team size, your title, the two or three things you owned end to end.' },
      { t: 'One challenge (30 s)', d: 'Problem → options you weighed → what you chose and why.' },
      { t: 'Result (10 s)', d: 'Outcome in a number or a clear before/after. Then pause.' },
    ],
    use: [
      'Prepare **two versions**: a 30-second one and a 2-minute one. Use the short one if the interviewer seems rushed.',
      'Know the **why** behind each technology choice. “Why Redux here?” and “why Lambda?” are the usual follow-ups.',
      'Be ready to **draw it**: five boxes and arrows is enough.',
      'Prepare one **failure or trade-off** story: a bug, an outage, a decision you would change.',
    ],
    watch: [
      'Reciting a technology list (“React, Node, Mongo, AWS…”) with no flow between them.',
      'Claiming the whole system as yours, then being unable to explain a part of it.',
      'Going past three minutes without a pause: the interviewer loses the thread.',
      'Saying nothing about *why*: choices without reasons sound like copying.',
    ],
    code: { title: 'A fill-in template to rehearse', lang: 'text', src: `CONTEXT
  "<Product> is a <web app / API / platform> used by <who>, about <scale>."

ARCHITECTURE  (follow one request)
  "A user in the <React> frontend triggers <action>.
   It calls <REST API / BFF> on <Node/Java/.NET>,
   which reads/writes <database> and publishes <event> to <queue>.
   <Lambda / worker> handles <background job>. Hosted on <AWS/Azure>."

MY ROLE
  "I was the <title> on a team of <n>. I owned <feature A> and <service B>.
   I also <reviewed PRs / mentored / handled releases>."

CHALLENGE
  "<Problem>. We could have <option 1> or <option 2>.
   I chose <option> because <reason>."

RESULT
  "That <reduced X from A to B / unblocked Y>."` },
    followUps: [
      { q: 'Why did you choose that stack?', a: 'Give the constraint first (team skills, deadline, scale), then the choice. “The team already knew React, and we needed a typed API, so we used TypeScript end to end.”' },
      { q: 'What would you change if you rebuilt it?', a: 'A good answer is specific and honest: “I would add caching earlier” or “I would split the monolith’s reporting module.” It shows you learn from your work.' },
      { q: 'How did you handle failures or scale?', a: 'Name retries, queues, caching, or monitoring you actually used. If you did not own that part, say who did and what you understood about it.' },
    ],
    tryIt: ['Type your own project into the builder: one field at a time.', 'Read the generated answer out loud and time it. Aim for 90–120 seconds.', 'Switch the role and notice how the “my role” sentence changes.', 'Tick fewer technologies. A shorter list usually sounds more confident.'],
    quiz: { q: 'Which opening for “explain your project” is strongest?', options: ['“We used React, Node, MongoDB, AWS, Docker and Kafka.”', '“It’s an order-tracking app for about 5,000 retailers. A request goes from the React app to a Node API, then to Postgres; I built the tracking page and the status-update API.”', '“It is a very big project and I did many things on it.”', '“I cannot share details about it.”'], answer: 1, why: 'It gives context, a request flow and a specific personal contribution in two sentences: the shape every follow-up question can grow from.' },
  },

  /* ───────────────────────── 2 · lambda vs cron ───────────────────────── */
  {
    id: 'lambda-vs-cron', n: 2, cat: 'cloud', icon: 'λ', title: 'Lambda vs a cron job',
    tagline: 'A scheduled script on a server, or a function that runs only when something happens?',
    question: 'What is the difference between using a Lambda function and a cron job? Why not just use cron?',
    say: "“A cron job is time-based and lives on a machine you must run and patch; if that machine is down at the scheduled minute, the job is simply missed. Lambda is event-driven and serverless: it runs only when triggered, scales automatically, and you pay per run. It can also run on a schedule through EventBridge, so I get cron’s timing without the server. I would still pick cron for a small job on a server that is already running, and avoid Lambda for work that runs longer than 15 minutes.”",
    why: [
      "It tests whether you understand **where code runs** and what you are responsible for. Many people say “Lambda is just cron in the cloud”, which misses the main point: cron answers *when*, Lambda answers *what happened*.",
      "It also tests your **trade-off thinking**. The right answer is never “Lambda always”; a strong candidate names the cases where cron, a container or a batch service wins.",
    ],
    idea: [
      "A **cron job** is an entry in a scheduler (`0 2 * * *` = every day at 02:00) that runs a script on **one machine**. You own that machine: the OS patches, the disk, the uptime, and what happens when it reboots at 02:00.",
      "A **Lambda function** is code you upload; AWS runs it **only when a trigger fires**: an HTTP request, a file landing in S3, a queue message, a database change, or a schedule. You manage no server, and AWS runs as many copies as the load needs, up to your concurrency limit.",
      "The key shift is **trigger type**. Cron can only say *“it is 02:00.”* Lambda can say *“a photo was uploaded”* or *“an order arrived”* the moment it happens, with no polling.",
      "Lambda can also be **scheduled**: EventBridge (Scheduler or rules) accepts cron expressions and invokes the function. So “Lambda or cron?” is really **“serverless compute or a server I keep running?”**, and scheduling is a separate choice.",
      "The costs differ too. Cron on an always-on server costs the same whether it runs once a day or never. Lambda bills per request and per GB-second, so a job that runs for a few seconds a day costs almost nothing; a service running flat out all day can become *more* expensive than a server.",
    ],
    terms: [
      { t: 'Cron expression', d: 'Five fields: minute, hour, day-of-month, month, day-of-week. `*/5 * * * *` = every five minutes.' },
      { t: 'Event-driven', d: 'Code runs because something happened (an upload, a message), not because of the clock.' },
      { t: 'Cold start', d: 'The extra delay on the first call (or after idle time) while Lambda prepares a new environment.' },
      { t: 'EventBridge', d: 'AWS service that routes events and can invoke a Lambda on a cron or rate schedule.' },
      { t: 'Idempotent', d: 'Safe to run twice with the same result. Needed for both retries and overlapping cron runs.' },
    ],
    steps: [
      { t: 'Cron: you provision a server', d: 'Pick an instance, install the runtime, deploy the script, add the crontab line.' },
      { t: 'Cron: the clock fires', d: 'At the scheduled minute the script starts. If the server is down or busy, the run is skipped or delayed.' },
      { t: 'Lambda: an event arrives', d: 'A schedule, upload or message triggers the function. AWS finds or starts an environment.' },
      { t: 'Lambda: scale and finish', d: 'Many events run in parallel copies. Failures can be retried or sent to a dead-letter queue.' },
    ],
    use: [
      '**Use Lambda** for short, event-driven work: image resizing on upload, webhooks, API backends with spiky traffic, queue consumers.',
      '**Use Lambda + EventBridge** for scheduled jobs that run for seconds or minutes with long idle gaps.',
      '**Use cron** for a simple job on a server that is *already running anyway*, or for work that needs the local filesystem.',
      '**Use a container task (ECS/Fargate), AWS Batch or a Kubernetes CronJob** for scheduled jobs over 15 minutes or needing lots of memory.',
    ],
    watch: [
      'Cron on a single server is a **single point of failure**. Run it on two servers and it fires twice unless you add locking.',
      'Lambda has a **15-minute maximum** run time, limited memory and disk, and is stateless between calls.',
      'Cold starts can add latency to user-facing calls (mitigate with provisioned concurrency or lighter runtimes).',
      'Retries mean your code can run twice: make it **idempotent**.',
      'At constant, heavy load Lambda can cost more than a well-used server.',
    ],
    code: { title: 'A scheduled Lambda (Node) and its schedule', lang: 'js', src: `// handler.js: runs when EventBridge fires, no server involved
export const handler = async (event) => {
  const expired = await db.sessions.deleteExpired();   // idempotent cleanup
  console.log(\`removed \${expired} sessions\`);
  return { removed: expired };
};

// EventBridge schedule (cron expression, UTC):
//   cron(0 2 * * ? *)      -> every day at 02:00
//   rate(5 minutes)        -> every five minutes
//
// The same job as a classic crontab line on a server you maintain:
//   0 2 * * *  /usr/bin/node /srv/app/cleanup.js >> /var/log/cleanup.log 2>&1` },
    followUps: [
      { q: 'What happens if the cron server is down when the job should run?', a: 'The run is missed unless you add catch-up logic. Lambda with EventBridge has no server to be down, and failed runs can be retried or sent to a dead-letter queue.' },
      { q: 'When would Lambda be a bad choice?', a: 'Jobs longer than 15 minutes, steady high-throughput workloads where an always-on server is cheaper, and latency-critical paths where cold starts hurt.' },
      { q: 'How do you stop a job running twice?', a: 'Make it idempotent (safe to repeat), and for cron on several servers add a lock, such as a database row or a distributed lock, so only one instance runs.' },
      { q: 'What is a cold start?', a: 'The first invocation after idle time needs a fresh execution environment, adding tens to hundreds of milliseconds (more for heavy runtimes). Warm calls reuse the environment.' },
    ],
    tryIt: ['Drag “Runs per day” to 1, then to 100,000. Watch which option is cheaper at each end.', 'Turn on “Server is down at job time” and see which option still runs.', 'Switch the trigger from “Clock” to “File upload” and see what cron has to do instead (poll).', 'Set the run time above 15 minutes and read the verdict.'],
    quiz: { q: 'A job must process each image the moment a user uploads it, and uploads are very uneven through the day. Which fits best?', options: ['A cron job every night at 02:00', 'A cron job every minute that scans the bucket', 'A Lambda function triggered by the S3 upload event', 'A bigger always-on server'], answer: 2, why: 'The work is triggered by an *event*, arrives unevenly and each task is short: Lambda reacts instantly, scales with bursts and costs nothing while idle. Cron would delay or poll.' },
  },

  /* ───────────────────────── 3 · context api ───────────────────────── */
  {
    id: 'context-api', n: 3, cat: 'react', icon: '🧵', title: 'What is the Context API?',
    tagline: 'React’s built-in way to share a value with a whole subtree without passing props through every level.',
    question: 'What is the Context API in React, and why do we use it?',
    say: "“Context lets a parent make a value available to any component below it without passing props through every level, which is called prop drilling. You create it with createContext, wrap the tree in a Provider, and read it with useContext. It suits low-frequency, app-wide values like theme, current user and locale. Its limitation is that every consumer re-renders when the value changes, so for large, frequently changing state I would use a state library.”",
    why: [
      "It is one of the most common React questions because it reveals whether you understand **data flow** and **re-rendering**, not just syntax.",
      "The follow-up “Context vs Redux?” is almost guaranteed. Knowing the **re-render behaviour** is what separates a good answer from a memorised one.",
    ],
    idea: [
      "React data flows **down** through props. If a deeply nested component needs the logged-in user, every component in between must accept and forward it, even though they never use it. That is **prop drilling**.",
      "Context **teleports** the value. A Provider high in the tree holds it; any descendant calls `useContext(ThemeContext)` and gets the nearest provider’s value, however deep it is.",
      "Context is **not state management by itself**. It only *transports* a value. The state still comes from `useState` or `useReducer`, and you pass that state (and its setter) through the context.",
      "When the provider’s `value` changes, **every component that consumes that context re-renders**, even if it only reads a part of the value. A new object created in render (`value={{ user, theme }}`) counts as a change every time, so memoise it with `useMemo`.",
    ],
    terms: [
      { t: 'createContext', d: 'Creates the context object, with an optional default value used when no Provider is above.' },
      { t: 'Provider', d: 'Component that supplies the value to everything beneath it.' },
      { t: 'useContext', d: 'Hook that reads the nearest Provider’s current value and subscribes to changes.' },
      { t: 'Prop drilling', d: 'Passing a prop through many components that do not use it, only to reach one that does.' },
    ],
    steps: [
      { t: 'Create', d: '`const ThemeContext = createContext("light")` in its own file.' },
      { t: 'Provide', d: 'Wrap the part of the tree that needs it: `<ThemeContext.Provider value={theme}>`.' },
      { t: 'Consume', d: 'Anywhere below: `const theme = useContext(ThemeContext)`.' },
      { t: 'Update', d: 'State in the provider changes, so React re-renders each consumer with the new value.' },
    ],
    use: [
      '**Use it for** values that are read widely and change rarely: theme, locale, authenticated user, feature flags.',
      '**Use it to avoid** drilling through 3 or more layers of components that do not need the data.',
      '**Split contexts** by concern (`AuthContext`, `ThemeContext`) so one change does not re-render unrelated consumers.',
      '**Wrap the setter in a custom hook** (`useTheme()`) so consumers never touch the raw context.',
    ],
    watch: [
      'Putting fast-changing state (mouse position, form typing, a live feed) in context re-renders every consumer on every change.',
      'Passing `value={{ a, b }}` inline: a new object each render triggers all consumers. Use `useMemo`.',
      'One giant context for everything: any small change refreshes the whole app.',
      'Reaching for context when passing props one or two levels is simpler and clearer.',
    ],
    code: { title: 'A theme context with a custom hook', lang: 'jsx', src: `import { createContext, useContext, useMemo, useState } from 'react';

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState('light');
  // memoise so consumers only re-render when theme really changes
  const value = useMemo(() => ({ theme, setTheme }), [theme]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside <ThemeProvider>');
  return ctx;
}

// Any depth below <ThemeProvider>:
function Avatar() {
  const { theme } = useTheme();          // no props passed through the layers
  return <img className={theme} src="/me.png" alt="" />;
}` },
    followUps: [
      { q: 'Does Context replace Redux?', a: 'Not really. Context transports a value; Redux adds a structured store, predictable updates, middleware and devtools. For small or medium apps, Context plus useReducer is often enough.' },
      { q: 'Why do consumers re-render?', a: 'When the Provider’s value changes (by reference), React re-renders every component that called useContext for it. There is no built-in way to subscribe to just a slice.' },
      { q: 'How do you avoid unnecessary re-renders with context?', a: 'Split it into smaller contexts, memoise the value, separate state and dispatch contexts, and move rarely-changing and fast-changing data apart.' },
      { q: 'Can there be several Providers of one context?', a: 'Yes. A consumer reads the nearest provider above it, so you can override a value for one subtree.' },
    ],
    tryIt: ['Press “Change theme” with prop drilling selected. Count how many components re-render.', 'Switch to Context and press it again.', 'Turn on “Bundle a fast-changing value” and watch the unrelated consumer re-render needlessly.', 'Turn on “Split into two contexts” to see the fix.'],
    quiz: { q: 'Why can putting a rapidly changing value (like mouse position) in context hurt performance?', options: ['Context cannot hold numbers', 'Every component consuming that context re-renders on each change', 'Context values are copied to localStorage', 'useContext blocks the main thread'], answer: 1, why: 'All consumers of a context re-render when its value changes. For fast-changing data use local state, a selector-based store, or a separate context.' },
  },

  /* ───────────────────────── 4 · redux ───────────────────────── */
  {
    id: 'redux-when', n: 4, cat: 'react', icon: '🗃️', title: 'When to use Redux',
    tagline: 'A single predictable store for state many parts of a big app share. Powerful, but not free.',
    question: 'When would you use Redux, and when would you not?',
    say: "“I use Redux when many components across the app share complex state, when updates follow non-trivial logic, and when I need predictability and tooling: every change is an action handled by a reducer, so it is traceable, testable and time-travel debuggable. In practice I use Redux Toolkit. For small or medium apps I would rather use useState, Context or useReducer, and for server data I would use React Query or RTK Query instead of hand-writing cache logic.”",
    why: [
      "Interviewers use it to see whether you pick tools by **need** or by **habit**. “We always use Redux” is a weaker answer than “here is when it earns its cost.”",
      "It also checks whether you know the **modern** approach: **Redux Toolkit** removed most of the old boilerplate, and server-state libraries took over a big part of what Redux used to do.",
    ],
    idea: [
      "Redux keeps state in **one store** and changes it through a strict loop: a component **dispatches an action** (a plain object saying what happened); a **reducer** (a pure function) computes the **next state** from the old state and the action; the store notifies subscribers, and components read what they need with **selectors**.",
      "That strictness is the product. Because state only changes in reducers, you can **log every change**, **replay** a bug, **undo**, and test logic with simple input → output checks. The Redux DevTools shows this timeline.",
      "A component using `useSelector` re-renders **only when the selected value changes**, which is better targeted than Context for large shared state.",
      "The cost is **ceremony**: slices, actions, selectors and a mental model to learn. Redux Toolkit (`createSlice`, `configureStore`) cuts the boilerplate, but it is still more than `useState`.",
    ],
    terms: [
      { t: 'Store', d: 'The single object holding the app’s global state.' },
      { t: 'Action', d: 'A plain object describing what happened: `{ type: "cart/added", payload: item }`.' },
      { t: 'Reducer', d: 'A pure function `(state, action) => newState`. No side effects, no mutation (RTK allows “mutating” syntax via Immer).' },
      { t: 'Selector', d: 'A function that reads a slice of state. Components subscribe through it.' },
      { t: 'Middleware', d: 'Code between dispatch and reducer: async calls (thunks), logging, analytics.' },
    ],
    steps: [
      { t: 'User clicks “Add to cart”', d: 'The component calls `dispatch(addItem(item))`.' },
      { t: 'Middleware runs', d: 'Optional: logging, or a thunk that calls an API first.' },
      { t: 'Reducer computes new state', d: 'Pure function returns the next cart. Old state is never mutated.' },
      { t: 'Subscribers update', d: 'Components whose selected data changed re-render; others do not.' },
    ],
    use: [
      '**Many components, far apart,** read and write the same state (cart, filters, permissions, notifications).',
      '**Complex update logic:** many actions affecting many fields, where scattered `setState` calls become hard to follow.',
      '**You need history:** undo/redo, time-travel debugging, audit trails or replaying a bug.',
      '**Large team:** one enforced pattern keeps a big codebase consistent. Middleware handles cross-cutting work like analytics.',
    ],
    watch: [
      '**Do not use it** for a small app, or state used by one component (use `useState`).',
      '**Do not use it as a server cache.** React Query or RTK Query handle fetching, caching and refetching far better.',
      'Do not put everything in the store: form field values and UI toggles are usually local.',
      'Never mutate state or put non-serialisable values (functions, class instances) in it.',
    ],
    code: { title: 'Redux Toolkit: a cart slice', lang: 'js', src: `import { configureStore, createSlice } from '@reduxjs/toolkit';

const cart = createSlice({
  name: 'cart',
  initialState: { items: [] },
  reducers: {
    added(state, { payload }) { state.items.push(payload); },        // Immer makes this safe
    removed(state, { payload }) { state.items = state.items.filter((i) => i.id !== payload); },
  },
});
export const { added, removed } = cart.actions;

export const store = configureStore({ reducer: { cart: cart.reducer } });

// in a component
const count = useSelector((s) => s.cart.items.length);   // re-renders only when count changes
const dispatch = useDispatch();
dispatch(added({ id: 1, name: 'Shoes' }));` },
    followUps: [
      { q: 'Redux vs Context API?', a: 'Context transports a value; Redux manages state with a defined update flow, middleware and devtools, and lets components subscribe to slices. Context re-renders all consumers; useSelector re-renders only on selected changes.' },
      { q: 'Why must reducers be pure?', a: 'Same input must give same output, with no side effects. That makes changes predictable, testable and replayable, and lets React/Redux detect changes by reference.' },
      { q: 'How do you handle async calls?', a: 'Redux Toolkit includes thunks (`createAsyncThunk`), or use RTK Query / React Query for server data. Sagas are an option for complex flows.' },
      { q: 'What is Redux Toolkit?', a: 'The official, recommended way to write Redux: `configureStore`, `createSlice` and Immer remove most boilerplate and add good defaults.' },
    ],
    tryIt: ['Dispatch a few actions in the mini store and read the action log: every change has a name.', 'Use the checklist to describe an app: a small blog, then a trading dashboard. Compare the advice.', 'Notice how “mostly server data” points to React Query instead of Redux.'],
    quiz: { q: 'A small app shows a list fetched from an API and has one form. What is the best state approach?', options: ['Redux with sagas', 'A React Query (or similar) for the data plus local useState for the form', 'One global Context holding everything', 'Store everything in localStorage'], answer: 1, why: 'Server data is best handled by a server-state library, and a single form is local state. Redux would add structure the app does not need.' },
  },

  /* ───────────────────────── 5 · call stack & event loop ───────────────────────── */
  {
    id: 'event-loop', n: 5, cat: 'js', icon: '🔁', title: 'Call stack and event loop',
    tagline: 'How single-threaded JavaScript still handles timers, network calls and clicks without freezing.',
    question: 'Explain the call stack and the event loop in JavaScript.',
    say: "“JavaScript runs one thing at a time on the call stack, where function calls are pushed and popped, last in, first out. Slow work like timers, fetch and DOM events is handed to browser or Node APIs; when it finishes, its callback waits in a queue. The event loop watches the stack: when it is empty it moves the next callback onto it. Promise callbacks go in the microtask queue, which is fully emptied before the next macrotask like setTimeout. That is why a promise’s then runs before a setTimeout of zero.”",
    why: [
      "This is the classic JavaScript question because the **output order puzzles** (`setTimeout` vs promises) are impossible to guess without the model, and the model explains real bugs: frozen pages, “why did this log first?”, race conditions.",
      "A clear answer shows you understand **asynchronous code**, not just the `async/await` syntax.",
    ],
    idea: [
      "The **call stack** is a pile of function calls. Calling a function pushes a frame; returning pops it. JavaScript has **one stack**, so only one piece of code runs at a time. A long loop on the stack blocks everything, including clicks and rendering.",
      "**Web APIs** (browser) or **libuv/C++ APIs** (Node) do the waiting. `setTimeout`, `fetch`, and DOM events run *outside* your JavaScript. When they complete, they do not interrupt your code: they queue a callback.",
      "There are **two queues**. The **macrotask (task) queue** holds timers, I/O and UI events. The **microtask queue** holds promise reactions (`.then`, `await` continuations) and `queueMicrotask`.",
      "The **event loop** repeats: run the current task until the stack is empty → **drain every microtask** (including ones added meanwhile) → let the browser render if needed → take **one** macrotask → repeat. Microtasks always cut in line ahead of the next macrotask.",
      "`setTimeout(fn, 0)` does **not** mean “now”. It means “as soon as the stack is empty and microtasks are done”, and there is a small minimum delay in practice.",
    ],
    terms: [
      { t: 'Call stack', d: 'LIFO structure of active function calls. Overflow it (endless recursion) and you get “Maximum call stack size exceeded”.' },
      { t: 'Web API', d: 'Browser-provided features that work off the stack: timers, fetch, DOM events.' },
      { t: 'Macrotask', d: 'A queued unit of work: setTimeout/setInterval callbacks, I/O, user events.' },
      { t: 'Microtask', d: 'High-priority queued work: promise reactions, `queueMicrotask`. Runs before the next macrotask.' },
      { t: 'Event loop', d: 'The mechanism that moves queued callbacks onto the stack when it is free.' },
    ],
    steps: [
      { t: 'Run synchronous code', d: 'The main script runs top to bottom on the call stack.' },
      { t: 'Hand off async work', d: 'Timers and network requests go to Web APIs; the stack carries on.' },
      { t: 'Queue the callbacks', d: 'Finished timers join the macrotask queue; resolved promises join the microtask queue.' },
      { t: 'Stack empty → microtasks', d: 'All microtasks run, in order, until that queue is empty.' },
      { t: 'Next macrotask', d: 'One task runs, then microtasks again, and the loop continues.' },
    ],
    use: [
      '**Break up long work** with `setTimeout`, `requestIdleCallback`, chunking or Web Workers so the UI stays responsive.',
      '**Know the order:** synchronous code → microtasks (promises) → macrotasks (timers).',
      '**Use async/await freely;** each `await` yields to the loop so other work can run.',
      '**In Node,** `process.nextTick` runs before promise microtasks.',
    ],
    watch: [
      'A heavy synchronous loop blocks the whole page: the event loop never gets a turn.',
      'Endlessly scheduling microtasks can starve rendering and timers.',
      '`setTimeout(…, 0)` is not instant, and timers are not exact: they are a minimum delay.',
      '“JavaScript is single-threaded” refers to the language runtime: the browser still does I/O in parallel.',
    ],
    code: { title: 'Predict the output: A D C B', lang: 'js', src: `console.log('A');                              // 1. sync: runs now

setTimeout(() => console.log('B'), 0);        // 2. macrotask: runs last

Promise.resolve().then(() => console.log('C')); // 3. microtask: before B

console.log('D');                              // 4. sync: runs now

// Output: A, D, C, B
// sync code first -> then all microtasks (C) -> then the next macrotask (B)` },
    followUps: [
      { q: 'Is JavaScript really single-threaded?', a: 'The JavaScript engine executes on one thread with one call stack. The browser or Node does I/O and timers in other threads, and Web Workers give separate JS threads with message passing.' },
      { q: 'Microtask vs macrotask?', a: 'Microtasks (promises, queueMicrotask) are drained completely after the current task and before the next macrotask. Macrotasks (timers, I/O, events) run one per loop iteration.' },
      { q: 'What causes “Maximum call stack size exceeded”?', a: 'Too many nested calls without returning, usually recursion with no base case. Each call adds a frame to a finite stack.' },
      { q: 'What does await do?', a: 'It pauses the async function, schedules the rest as a microtask once the promise settles, and lets the loop run other code meanwhile.' },
    ],
    tryIt: ['Pick “Order puzzle” and press Step. Watch the timer leave the stack and wait.', 'Notice the microtask queue emptying before the macrotask runs.', 'Pick “async / await” and find out why `2` prints before `4`.', 'Pick “Call stack” and watch calls push and pop in reverse order.'],
    quiz: { q: 'What does this log?  `setTimeout(() => log(1), 0); Promise.resolve().then(() => log(2)); log(3);`', options: ['1, 2, 3', '3, 1, 2', '3, 2, 1', '2, 3, 1'], answer: 2, why: 'Synchronous `3` first, then the microtask `2`, then the macrotask `1`.' },
  },

  /* ───────────────────────── 6 · unique characters ───────────────────────── */
  {
    id: 'unique-chars', n: 6, cat: 'coding', icon: '🔤', title: 'Unique characters in a string',
    tagline: '"google" → "gole". A five-minute question that tests Sets, loops and edge cases.',
    question: 'Given the string "google", return "gole": keep each character once.',
    say: "“I would walk the string once, keep a Set of characters I have already seen, and append a character only if it is new. That preserves the first-seen order and runs in O(n) time with O(k) extra space, where k is the number of distinct characters. In JavaScript the short version is `[...new Set(str)].join('')`. I would also ask whether the check is case sensitive and how to treat an empty string.”",
    why: [
      "It looks trivial on purpose. Interviewers watch **how you think**: do you clarify the requirement, pick a suitable data structure, state complexity and test edge cases?",
      "There are several correct solutions. Being able to show the **short idiomatic one** *and* a **manual one without built-ins** is exactly what many interviews ask for as a follow-up.",
    ],
    idea: [
      "The core idea is **membership testing**: “have I seen this character before?” A **Set** answers that in O(1) on average, so one pass over the string is enough: **O(n) time**.",
      "A `Set` also remembers **insertion order**, so `new Set('google')` is `{g, o, l, e}` in the order first seen. Spreading it back into an array and joining gives `'gole'`.",
      "The nested-loop alternative (`filter` with `indexOf`) works but is **O(n²)**, because `indexOf` scans the string for every character. Fine for tiny inputs, not for large ones.",
      "**Clarify first.** “Unique characters” can mean three things: keep each character once (`gole`), keep only characters that appear *exactly once* (`le`), or return whether *all* characters are distinct (`false`). Ask which, then solve.",
    ],
    terms: [
      { t: 'Set', d: 'Collection of distinct values with O(1) average `has`/`add`, and insertion-ordered iteration.' },
      { t: 'O(n)', d: 'Work grows in proportion to the input length: one pass.' },
      { t: 'O(n²)', d: 'Work grows with the square of the length, typical of a loop inside a loop.' },
      { t: 'Edge case', d: 'Unusual input to test: empty string, one character, all identical, mixed case, emoji.' },
    ],
    steps: [
      { t: 'Clarify', d: 'Case sensitive? Keep first occurrence? Remove or keep repeated letters?' },
      { t: 'Choose a structure', d: 'A Set (or an object/Map) for “seen”.' },
      { t: 'One pass', d: 'For each character: if not seen, record it and append it to the result.' },
      { t: 'State complexity', d: 'O(n) time, O(k) space for k distinct characters.' },
      { t: 'Test edge cases', d: '"", "a", "aaaa", "Google", "abcabc".' },
    ],
    use: [
      '**One-liner:** `[...new Set(str)].join("")`. Best in real code.',
      '**Manual loop with a Set or object:** show this when asked to avoid built-ins or to explain the algorithm.',
      '**Case-insensitive:** compare with `ch.toLowerCase()` but keep the original character.',
      '**Unicode:** spreading the string (`[...str]`) handles emoji and other code points that `str[i]` would split.',
    ],
    watch: [
      '`str.split("")` or indexing by position breaks surrogate pairs (some emoji): use `[...str]`.',
      'Answering before clarifying which “unique” is meant.',
      '`filter((c, i) => s.indexOf(c) === i)` is correct but O(n²): say so if you use it.',
      'Forgetting the empty string: `[...new Set("")].join("")` is `""`, which is correct, but say you checked.',
    ],
    code: { title: 'Three ways, same result', lang: 'js', src: `// 1. Idiomatic: Set keeps first-seen order            O(n)
const unique = (s) => [...new Set(s)].join('');

// 2. Manual: show the algorithm                          O(n)
function uniqueManual(s) {
  const seen = new Set();
  let out = '';
  for (const ch of s) {
    if (!seen.has(ch)) { seen.add(ch); out += ch; }
  }
  return out;
}

// 3. filter + indexOf: simple but slower                 O(n^2)
const uniqueFilter = (s) => [...s].filter((c, i) => s.indexOf(c) === i).join('');

unique('google');        // "gole"
uniqueManual('google');  // "gole"
uniqueFilter('google');  // "gole"` },
    followUps: [
      { q: 'What if the output must be only characters that appear once?', a: 'Count occurrences first (a Map), then keep characters with count 1. "google" → "le". That is two passes, still O(n).' },
      { q: 'How would you make it case-insensitive?', a: 'Track `ch.toLowerCase()` in the seen set but append the original character, so "Google" → "Gole" keeps the first-seen casing.' },
      { q: 'Time and space complexity?', a: 'Time O(n), one pass with O(1) average Set operations. Space O(k) where k is the number of distinct characters (at most the alphabet size).' },
      { q: 'How would you check if all characters are unique?', a: 'Return `new Set(str).size === str.length`, or exit early inside the loop when a character is already in the set.' },
    ],
    tryIt: ['Keep “google” and press Play to watch the Set grow one character at a time.', 'Switch the mode to “only characters that appear once”.', 'Type a string with capital letters and toggle case-insensitive.', 'Try the empty string and an emoji string. Does the result stay correct?'],
    quiz: { q: 'Which approach is O(n) and keeps the first occurrence of each character?', options: ['Nested loops comparing every pair', '`s.split("").sort().join("")`', 'One pass with a Set of seen characters', 'Recursion that re-scans the string each time'], answer: 2, why: 'A Set gives O(1) average membership checks, so a single pass is enough, and insertion order preserves the first-seen character.' },
  },
];
