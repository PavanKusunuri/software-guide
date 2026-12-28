/* React Machine Coding: build one component per lesson, the way the coding round asks for it.
   Same lesson shape as React Deep Dive (src/reactdive/content.js). Demos are in demos.jsx. */

export const RB_CATS = {
  inputs: { id: 'inputs', label: 'Inputs and forms', icon: '⌨️', color: '#4cc9f0', blurb: 'Search with multi-select, tag input and a multi-step form: keyboard, focus and validation.' },
  data: { id: 'data', label: 'Data and async', icon: '📡', color: '#3ddc84', blurb: 'Tables from an API, several requests on one page and optimistic updates that can fail.' },
  widgets: { id: 'widgets', label: 'Trees, overlays and the DOM', icon: '🌳', color: '#b57bff', blurb: 'File explorer, toast stack, a small virtual DOM and a to-do list with no React at all.' },
  round: { id: 'round', label: 'Rapid-fire round', icon: '⚡', color: '#f5c542', blurb: 'Four bugs interviewers love to show you, and the basics they still ask first.' },
  scale: { id: 'scale', label: 'Real time and scale', icon: '🛰️', color: '#ff8a5c', blurb: 'A 10,000-seat map, live cursors and one button shared by twelve apps.' },
};

export const RB_LESSONS = [
  /* ───────────────────────── 1 ───────────────────────── */
  {
    id: 'search-multiselect', n: 1, cat: 'inputs', icon: '🔎', title: 'Search dropdown with multi-select',
    tagline: 'A reusable combobox: type, debounce, fetch, pick several items with the keyboard, and never show an old answer.',
    question: 'Build a reusable dropdown with search and multi-select.',
    say: "“I keep three pieces of state: the query, the results and the selected items. The query is debounced so I do not send a request per key press, and each new request cancels or ignores the previous one, so a slow old reply cannot overwrite a newer one. The input has the combobox role, the list is a listbox, and arrows, Enter, Escape and Backspace all work. To make it reusable I pass in a search function and the selected value with an onChange, so the component does not know where the data comes from.”",
    why: [
      "It packs **state, async and accessibility** into thirty minutes, so it is one of the most common machine coding tasks.",
      "The interviewer is watching for two things candidates skip: the **race between requests** and **keyboard support**.",
    ],
    idea: [
      "Separate **what the user typed** from **what has been searched**. The input updates at once. A debounced copy of the query is what triggers the request.",
      "Replies can come back **in any order**. The effect cleanup marks the old request as stale (or aborts it) before the next one starts, so only the latest reply is shown.",
      "Focus stays **in the input** the whole time. The highlighted row is just an index in state, announced to screen readers through `aria-activedescendant`.",
    ],
    terms: [
      { t: 'Combobox', d: 'A text input joined to a popup list of choices. It has its own ARIA pattern.' },
      { t: 'Debounce', d: 'Wait until the user pauses for a set time before doing the work.' },
      { t: 'Stale response', d: 'A reply to a query the user has already changed.' },
      { t: 'Controlled component', d: 'The parent owns the selected value and receives changes through `onChange`.' },
    ],
    steps: [
      { t: 'Agree the contract', d: 'Props: `search(query, signal)`, `value`, `onChange`, and a label. Ask about maximum selections and free text.' },
      { t: 'Debounce and fetch', d: 'Debounce the query, then fetch inside an effect whose cleanup aborts the previous request.' },
      { t: 'Keyboard', d: 'Arrows move the highlight, Enter toggles it, Escape closes, Backspace on an empty input removes the last chip.' },
      { t: 'States', d: 'Show loading, no results and error. An empty list with no message looks broken.' },
    ],
    use: [
      'Keep the component **controlled**, so a form can reset it or prefill it.',
      'Use `onMouseDown={(e) => e.preventDefault()}` on the options so a click does not blur the input first.',
      'For production, say that you would reach for a **headless library** (React Aria, Downshift, Radix) and why.',
    ],
    watch: [
      'Debounce alone does **not** fix the race. A slow reply can still arrive after a fast one.',
      'Highlight index must be **reset or clamped** when the results change, or Enter picks nothing.',
      'Thousands of options need **virtualisation** or a server-side limit.',
    ],
    code: { title: 'Race-safe search inside a combobox', lang: 'jsx', src: `function useSearch(search, query) {
  const [state, setState] = useState({ items: [], status: 'idle' });
  const debounced = useDebounce(query, 250);

  useEffect(() => {
    const ctrl = new AbortController();
    setState((s) => ({ ...s, status: 'loading' }));
    search(debounced, ctrl.signal)
      .then((items) => setState({ items, status: 'done' }))
      .catch((e) => { if (e.name !== 'AbortError') setState({ items: [], status: 'error' }); });
    return () => ctrl.abort();          // the old request can no longer win
  }, [debounced, search]);

  return state;
}

function onKeyDown(e) {
  if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setActive((i) => Math.min(i + 1, items.length - 1)); }
  if (e.key === 'ArrowUp')   { e.preventDefault(); setActive((i) => Math.max(i - 1, 0)); }
  if (e.key === 'Enter' && open && items[active]) { e.preventDefault(); toggle(items[active]); }
  if (e.key === 'Escape') setOpen(false);
  if (e.key === 'Backspace' && query === '') onChange(value.slice(0, -1));
}` },
    followUps: [
      { q: 'How would you make it work with 50,000 options?', a: 'Search on the server and return a **limited page**, show a “keep typing” hint, and virtualise the list if it can still be long. Never send 50,000 rows to the browser just to filter them.' },
      { q: 'Abort the request, or ignore the reply?', a: 'Abort when the API supports it: it saves bandwidth and server work. An `ignore` flag set in the cleanup is enough to keep the UI correct when you cannot abort.' },
      { q: 'How do you test it?', a: 'With Testing Library: type, advance fake timers past the debounce, mock two replies that resolve **out of order** and check the newer one is shown. Drive selection with the keyboard.' },
    ],
    tryIt: [
      'Untick **Ignore stale replies**, then press **Reproduce the race**. The list ends up showing results for the old query.',
      'Tick it again and repeat. The late reply is dropped.',
      'Click in the box and use only the keyboard: arrows, **Enter**, **Backspace**, **Escape**.',
    ],
    quiz: {
      q: 'You debounce the search input by 300 ms. Can an old reply still overwrite a newer one?',
      options: ['No, debouncing sends only one request', 'Yes, two debounced requests can still finish out of order', 'Only if you use `async/await`', 'Only in Strict Mode'],
      answer: 1,
      why: 'Debouncing lowers the number of requests. It says nothing about the order of replies, so you still abort or ignore the old one.',
      notes: ['One per pause, not one in total: a user who pauses twice sends two requests.', '', 'The order of replies depends on the network, not on the syntax.', 'Strict Mode only affects development and is not the cause of network ordering.'],
    },
  },

  /* ───────────────────────── 2 ───────────────────────── */
  {
    id: 'tag-input', n: 2, cat: 'inputs', icon: '🏷️', title: 'Tag input',
    tagline: 'Enter or comma adds a chip, Backspace removes the last one, and duplicates and limits are handled.',
    question: 'Build a tag input. What edge cases would you handle?',
    say: "“The state is an array of tags plus the text being typed. Enter or comma turns the text into a tag, Backspace on an empty box removes the last one, and pasting a comma-separated list adds them all. I trim, drop empty values, reject duplicates without caring about case, and enforce a maximum, telling the user why something was rejected. Each chip has a real button with a label, so it works with a keyboard and a screen reader.”",
    why: [
      "Small enough to finish, with **enough edge cases** to show how careful you are.",
      "The rules (trim, duplicates, paste, limits) can live in **one pure function**, which is a good chance to show clean code.",
    ],
    idea: [
      "Only two things are state: the **list of tags** and the **draft text**. Everything else, such as whether the limit is reached, is computed during render.",
      "Put the rules in a **pure function** that takes the old list and the raw text and returns the new list and the rejected values. Typing, pasting and blur can all call it.",
      "Keyboard behaviour is part of the feature, not an extra: `Enter` and `,` commit, `Backspace` on an empty draft removes.",
    ],
    terms: [
      { t: 'Chip', d: 'The small removable label that shows one selected value.' },
      { t: 'Draft', d: 'The text typed but not yet turned into a tag.' },
      { t: 'IME composition', d: 'Typing languages such as Japanese or Chinese, where Enter confirms a character and must not submit.' },
      { t: 'Pure function', d: 'Same input gives the same output and nothing outside changes, so it is easy to test.' },
    ],
    steps: [
      { t: 'Clarify', d: 'Are duplicates allowed? Is there a maximum? Which keys commit? What happens on blur?' },
      { t: 'Write the rules', d: 'A function `addTags(tags, raw, max)` that splits, trims, de-duplicates and applies the limit.' },
      { t: 'Wire the events', d: 'Handle key down, paste and blur. Ignore Enter while an IME is composing.' },
      { t: 'Explain rejections', d: 'Show why a value was not added, in a live region.' },
    ],
    use: [
      'Keep the tag list **controlled** by the parent so a form can submit it.',
      'Use a `<button type="button">` for remove, so it cannot submit the surrounding form.',
      'Give each remove button a name such as **Remove react**, not just “×”.',
    ],
    watch: [
      'An **Enter** key inside a form submits it unless you call `preventDefault()`.',
      '**Index keys** on chips keep the wrong element focused after a removal. The tag text is unique here, so use it.',
      'Checking duplicates with `===` lets “React” and “react” both in.',
    ],
    code: { title: 'The rules and the key handler', lang: 'jsx', src: `function addTags(tags, raw, max = 6) {
  const out = [...tags];
  for (const piece of raw.split(',')) {
    const t = piece.trim();
    const dup = out.some((x) => x.toLowerCase() === t.toLowerCase());
    if (t && !dup && out.length < max) out.push(t);
  }
  return out;
}

function onKeyDown(e) {
  if (e.nativeEvent.isComposing) return;            // IME: Enter picks a character
  if (e.key === 'Enter' || e.key === ',') {
    e.preventDefault();                             // no form submit, no comma typed
    onChange(addTags(value, draft));
    setDraft('');
  } else if (e.key === 'Backspace' && draft === '') {
    onChange(value.slice(0, -1));
  }
}

function onPaste(e) {
  const text = e.clipboardData.getData('text');
  if (!text.includes(',')) return;                  // normal paste
  e.preventDefault();
  onChange(addTags(value, draft + text));
  setDraft('');
}` },
    followUps: [
      { q: 'How would you add suggestions?', a: 'Turn it into the combobox from the search lesson: a filtered list under the input, arrows to highlight, Enter to pick the highlighted one or else the typed text.' },
      { q: 'Should blur add the draft?', a: 'Ask. Adding it avoids silently losing text on submit; not adding it avoids surprise tags. Whichever you choose, say it out loud and keep it consistent.' },
      { q: 'How is it announced to a screen reader?', a: 'Label the input, give each remove button a clear name, and put “added” and “rejected” messages in an `aria-live="polite"` region that is already on the page.' },
    ],
    tryIt: [
      'Type a word and press **Enter**, then a word and a **comma**.',
      'Add the same word with different capitals. It is rejected with a reason.',
      'Paste `css, html, a11y, testing, vite, node` and watch the limit apply.',
    ],
    quiz: {
      q: 'The tag input sits inside a form. Pressing Enter submits the whole form. What is the fix?',
      options: ['Call `preventDefault()` in the Enter key handler', 'Change the input type to `search`', 'Call `stopPropagation()` in the Enter key handler', 'Store the draft in a ref'],
      answer: 0,
      why: 'Submitting on Enter is the browser default for a text input inside a form, so you cancel the default.',
      notes: ['', 'A search input submits its form on Enter too.', 'This stops the event reaching parent handlers. The default action still happens.', 'Where the text is stored does not change what the browser does with the key.'],
    },
  },

  /* ───────────────────────── 3 ───────────────────────── */
  {
    id: 'multi-step-form', n: 3, cat: 'inputs', icon: '🪜', title: 'Multi-step form',
    tagline: 'One state object, validation per step, Back keeps what you typed, and a draft survives a reload.',
    question: 'Build a multi-step form. How do you keep the data and validate each step?',
    say: "“The values for all steps live in one object in the parent, so moving back never loses anything. Each step has its own validation function, and Next only advances when it returns no errors. On failure I show the message next to the field, link it with aria-describedby and move focus to the first invalid field. I save a draft to sessionStorage, leaving out passwords, disable Submit while the request is in flight, and validate everything again on the server.”",
    why: [
      "Sign-up, checkout and onboarding flows are **everyday work**, so it shows how you structure real state.",
      "It quickly exposes **state placed too low**: if each step owns its own values, going back wipes them.",
    ],
    idea: [
      "**Lift the values up.** Steps are mounted and unmounted, so anything they own disappears. The parent owns `values` and `step`; each step only renders fields.",
      "Describe validation **per step** as data or small functions. The same rules then run on Next, on Submit and in tests.",
      "Think about what happens **outside the happy path**: reload, double click on Submit, a server error on a field from step 1.",
    ],
    terms: [
      { t: 'Lifting state up', d: 'Moving state to the closest common parent so it outlives its children.' },
      { t: 'Schema validation', d: 'Rules written once, for example with Zod, and used by client and server.' },
      { t: 'aria-describedby', d: 'Links a field to its error text so a screen reader reads both.' },
      { t: 'Double submit', d: 'Sending the same form twice by clicking again before the first reply.' },
    ],
    steps: [
      { t: 'Model the data', d: 'One object for all fields, one number for the current step, one object for errors.' },
      { t: 'Validate on Next', d: 'Run the rules for this step only. If any fail, stay and focus the first bad field.' },
      { t: 'Keep a draft', d: 'Write non-secret values to `sessionStorage` and read them in the `useState` initialiser.' },
      { t: 'Submit once', d: 'Disable the button while sending. Map server errors back to the step that owns the field.' },
    ],
    use: [
      'Use a real `<form>` with `onSubmit`, so **Enter** works on every step.',
      'Show progress as “Step 2 of 3”, and let users go back freely.',
      'For long real forms, **React Hook Form** with a Zod schema cuts the boilerplate and re-renders.',
    ],
    watch: [
      '**Never store passwords or card numbers** in web storage.',
      'Do not validate every key press from the start. Validate on Next, then re-check as the user fixes it.',
      'Client validation is for the user. The **server must check again**.',
    ],
    code: { title: 'One owner for the values, rules per step', lang: 'jsx', src: `const rules = [
  (v) => ({ ...(!/^\\S+@\\S+\\.\\S+$/.test(v.email) && { email: 'Enter a valid email' }) }),
  (v) => ({ ...(!v.name.trim() && { name: 'Enter your name' }) }),
  () => ({}),
];

function Wizard({ onSubmit }) {
  const [step, setStep] = useState(0);
  const [values, setValues] = useState({ email: '', name: '', plan: 'free' });
  const [errors, setErrors] = useState({});
  const [sending, setSending] = useState(false);

  const set = (field) => (e) => setValues((v) => ({ ...v, [field]: e.target.value }));

  async function handleSubmit(e) {
    e.preventDefault();
    const found = rules[step](values);
    setErrors(found);
    if (Object.keys(found).length) return;
    if (step < rules.length - 1) return setStep(step + 1);
    setSending(true);
    try { await onSubmit(values); } finally { setSending(false); }
  }

  return <form onSubmit={handleSubmit} noValidate>{/* fields for the current step */}</form>;
}` },
    followUps: [
      { q: 'How do you make the browser Back button go to the previous step?', a: 'Put the step in the URL (a route or a `?step=2` parameter) and read it from there. Guard it: if earlier steps are incomplete, redirect to the first one that is.' },
      { q: 'The server says the email is taken, and the user is on step 3. What now?', a: 'Go back to the step that owns the field, show the server message next to it and focus it. Keep every other value.' },
      { q: 'useState or useReducer here?', a: '`useState` is fine for this size. Move to `useReducer` when one action changes several things together, such as step, errors and submit status.' },
    ],
    tryIt: [
      'Press **Next** with an empty email. The focus jumps to the field.',
      'Fill step 1 and 2, go **Back**, and check nothing was lost.',
      'Press **Simulate reload**. The draft comes back, without the password.',
    ],
    quiz: {
      q: 'Each step component keeps its own fields in useState. The user presses Back and the fields are empty. Why?',
      options: ['React batches the updates', 'The step was unmounted, so its state was thrown away', 'The inputs were uncontrolled by default', 'The form needs a `key`'],
      answer: 1,
      why: 'State belongs to a mounted component. When the step leaves the tree, its state goes with it, so the values must live in the parent.',
      notes: ['Batching groups updates into one render. It does not discard state.', '', 'Inputs bound to `useState` are controlled, and their state was still local.', 'Adding or changing a key makes React reset state more, not less.'],
    },
  },

  /* ───────────────────────── 4 ───────────────────────── */
  {
    id: 'data-table', n: 4, cat: 'data', icon: '📋', title: 'Data table from an API',
    tagline: 'Fetch, search, sort and page through rows, with honest loading, empty and error states.',
    question: 'Build a component that fetches data and shows it in a table.',
    say: "“I ask first how big the data is. If it is large, search, sort and paging happen on the server, and those three values are my state. The effect depends on them and aborts the previous request. I render four states: loading, error with a retry, empty and rows. I keep the old rows visible while the next page loads so the table does not jump, reset to page one when the search or sort changes, and use a real table element with aria-sort on the headers.”",
    why: [
      "It is the **most common first machine coding task**, so a plain version is expected and the details decide the result.",
      "It checks whether you handle the states **around** the data, and whether you ask about size before filtering in the browser.",
    ],
    idea: [
      "The request is a **function of the controls**: page, search text and sort. Keep only those in state and let an effect fetch when they change.",
      "Loading and error are **real states**, not afterthoughts. Check `res.ok`: `fetch` does not reject on a 404 or 500.",
      "Changing the search or sort makes the old page number meaningless, so set the page back to **1 in the same event handler**.",
    ],
    terms: [
      { t: 'Server-side paging', d: 'The server returns only the rows for one page, plus the total.' },
      { t: 'AbortController', d: 'The browser API that cancels a `fetch` through its `signal`.' },
      { t: 'Skeleton', d: 'A placeholder with the shape of the content, shown while loading.' },
      { t: 'aria-sort', d: 'Tells assistive technology which column is sorted and in which direction.' },
    ],
    steps: [
      { t: 'Clarify', d: 'Row count, page size, who sorts and filters, and whether the URL should remember them.' },
      { t: 'Fetch safely', d: 'Effect on `[page, q, sort]`, abort in cleanup, check `res.ok`.' },
      { t: 'Render states', d: 'Loading, error with retry, empty result, rows.' },
      { t: 'Controls', d: 'Headers are buttons, pagination buttons disable at the ends, search is debounced.' },
    ],
    use: [
      'In a real app use **TanStack Query**: caching, retries and `placeholderData` to keep the previous page.',
      'Keep page, search and sort in the **URL** so a link reproduces the view.',
      'Use a stable id from the data as the row key.',
    ],
    watch: [
      '`fetch` resolves on HTTP errors. Without `if (!res.ok)` you try to render the error body as rows.',
      'Sorting only the current page looks right and is **wrong** when the data is paged on the server.',
      'Copying fetched rows into a second state (`filtered`) lets the two drift apart. Compute it instead.',
    ],
    code: { title: 'State is the controls; data follows', lang: 'jsx', src: `function Users() {
  const [query, setQuery] = useState({ page: 1, q: '', sort: 'name', dir: 'asc' });
  const [state, setState] = useState({ rows: [], total: 0, status: 'loading' });
  const [attempt, setAttempt] = useState(0);             // bump to retry

  useEffect(() => {
    const ctrl = new AbortController();
    setState((s) => ({ ...s, status: 'loading' }));      // old rows stay on screen
    fetch('/api/users?' + new URLSearchParams(query), { signal: ctrl.signal })
      .then((res) => { if (!res.ok) throw new Error(res.status); return res.json(); })
      .then(({ rows, total }) => setState({ rows, total, status: 'done' }))
      .catch((e) => { if (e.name !== 'AbortError') setState((s) => ({ ...s, status: 'error' })); });
    return () => ctrl.abort();
  }, [query, attempt]);

  const sortBy = (sort) => setQuery((old) => ({
    ...old, sort, page: 1,
    dir: old.sort === sort && old.dir === 'asc' ? 'desc' : 'asc',
  }));
  // ...render loading, error (with a Retry button), empty, or the table
}` },
    followUps: [
      { q: 'What if there are 100,000 rows on screen?', a: 'Virtualise: render only the rows in view (TanStack Virtual or react-window), and prefer paging so the browser never holds them all.' },
      { q: 'Offset or cursor pagination?', a: 'Offset supports page numbers but skips or repeats rows when data changes and slows down deep in. A cursor is stable and fast, but only gives next and previous.' },
      { q: 'The rows update every few seconds. How?', a: 'Poll, or push updates over server-sent events or a WebSocket. Batch them, update rows by id, and do not reorder rows under the user’s cursor without warning.' },
    ],
    tryIt: [
      'Click **Name** twice to reverse the sort, then page forward.',
      'Search for something with no match to see the empty state.',
      'Tick **Fail the next request**, change page, then press **Retry**.',
    ],
    quiz: {
      q: 'The server returns status 500. What does `fetch` do?',
      options: ['Rejects the promise', 'Resolves with `res.ok` set to false', 'Retries the request once', 'Resolves with an empty body'],
      answer: 1,
      why: '`fetch` rejects only when the request itself fails, such as a network error or an abort. An HTTP error status resolves, so you check `res.ok`.',
      notes: ['That happens for network failures and aborts, not for HTTP error statuses.', '', '`fetch` never retries by itself.', 'The body is whatever the server sent, often an error page.'],
    },
  },

  /* ───────────────────────── 5 ───────────────────────── */
  {
    id: 'partial-failures', n: 5, cat: 'data', icon: '🧩', title: 'Six requests, one fails',
    tagline: 'A dashboard where one broken endpoint must not blank the page.',
    question: 'A page makes six requests and one fails. How do you make the rest still show?',
    say: "“I do not tie the six together. Each widget owns its own request, loading and error state, so one failure shows one error card with a retry while the others render. If I really must wait for all of them, I use Promise.allSettled and handle each result, not Promise.all, which rejects as soon as one fails. With a data library it is one query per widget, or a Suspense boundary plus an error boundary around each. I also decide which parts are critical: a failed price blocks checkout, a failed recommendation does not.”",
    why: [
      "It tests **failure thinking**, which separates senior answers from happy-path ones.",
      "The quick answer, `Promise.allSettled`, is only half: the better design lets fast widgets appear **before** slow ones.",
    ],
    idea: [
      "`Promise.all` is **all or nothing**: one rejection rejects the whole group, and you lose the five good results.",
      "`Promise.allSettled` keeps every result, but you still **wait for the slowest** before showing anything.",
      "**One state per widget** gives both: each part appears when ready, fails alone and retries alone.",
    ],
    terms: [
      { t: 'Partial failure', d: 'Some parts of a page or operation work while others do not.' },
      { t: 'Graceful degradation', d: 'Keep the important parts working and drop or replace the rest.' },
      { t: 'Error boundary', d: 'A component that shows a fallback when rendering below it throws.' },
      { t: 'allSettled', d: 'Waits for every promise and reports each as fulfilled or rejected.' },
    ],
    steps: [
      { t: 'Rank the parts', d: 'Which failures block the user and which can be hidden?' },
      { t: 'Isolate', d: 'Give each widget its own request and state, or its own query.' },
      { t: 'Show the failure', d: 'A small error card with a retry, in the space the widget would use.' },
      { t: 'Protect the server', d: 'Retry only safe requests, a limited number of times, with backoff and a timeout.' },
    ],
    use: [
      'Add a **timeout** (`AbortSignal.timeout`): a request that never ends is worse than one that fails.',
      'Show **cached data** with a “last updated” note when a refresh fails.',
      'Report each failure to monitoring with the widget name.',
    ],
    watch: [
      'An error boundary does **not** catch a rejected fetch on its own. Use a library that throws into it, or set state.',
      'Retrying a **payment** or other write without an idempotency key can charge twice.',
      'Do not fail silently with an empty area: users think there is no data.',
    ],
    code: { title: 'One owner per widget', lang: 'jsx', src: `function useRequest(url) {
  const [state, setState] = useState({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let stale = false;
    setState({ status: 'loading' });
    fetch(url, { signal: AbortSignal.timeout(8000) })
      .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then((data) => { if (!stale) setState({ status: 'ok', data }); })
      .catch((error) => { if (!stale) setState({ status: 'error', error }); });
    return () => { stale = true; };
  }, [url, attempt]);

  return { ...state, retry: () => setAttempt((n) => n + 1) };
}

// If you must wait for all of them:
const results = await Promise.allSettled(urls.map(getJson));
const data = results.map((r) => (r.status === 'fulfilled' ? r.value : null));` },
    followUps: [
      { q: 'Checkout calls payment, stock and email. Email fails. What does the user see?', a: 'A successful order. Email is not critical, so the server queues it and retries. The user should never be told the order failed when the money was taken.' },
      { q: 'Six requests on load feel slow. What would you change?', a: 'Start them in parallel, not in a waterfall. Consider a backend-for-frontend endpoint or server rendering with streaming, so slow parts arrive later without blocking the fast ones.' },
      { q: 'How do you avoid a retry storm?', a: 'Limit attempts, use exponential backoff with jitter, honour `Retry-After`, and do not retry 4xx errors other than 408 and 429.' },
    ],
    tryIt: [
      'With **one Promise.all** selected, make one endpoint fail and press **Load**. Everything is lost.',
      'Switch to **one state per widget**. Five widgets appear, each when it is ready.',
      'Untick the failing endpoint and press **Retry** on its card.',
    ],
    quiz: {
      q: 'You use Promise.all for six requests and the third one fails. What happens to the other results?',
      options: ['You get five values and one error', 'The promise rejects, and you do not receive the other values', 'The other five requests are cancelled', 'The failed one becomes undefined'],
      answer: 1,
      why: '`Promise.all` rejects with the first error. The other requests keep running, but their values are not given to you.',
      notes: ['That is the shape `allSettled` gives.', '', 'Promises are not cancelled by `Promise.all`; the requests still finish.', 'Nothing is filled in for you: the whole promise rejects.'],
    },
  },

  /* ───────────────────────── 6 ───────────────────────── */
  {
    id: 'kanban', n: 6, cat: 'data', icon: '🗂️', title: 'Kanban board with a failed drop',
    tagline: 'Move the card at once, tell the server, and put back only that card if the server says no.',
    question: 'Build a Kanban board with drag and drop. What happens when saving a drop fails?',
    say: "“Cards are a flat list, each with a column, so a move is one field changing. On drop I update the screen straight away, which is an optimistic update, then call the server. If it fails, I move only that card back and show a message. I do not restore a snapshot of the whole board, because that would also undo other moves made while the request was in flight. I also skip the rollback if the card has been moved again since. And because drag and drop does not work from a keyboard, every card has move buttons too.”",
    why: [
      "Optimistic updates are easy to start and **hard to undo correctly**. The rollback is the real question.",
      "It also tests data modelling: **nested column arrays** make every move fiddly.",
    ],
    idea: [
      "Store cards **flat**, each with a `col`. Columns are computed with `filter`. Moving is changing one field.",
      "**Optimistic** means the UI assumes success. You must remember enough to undo **that one change**.",
      "Several requests can be in flight together, so a rollback has to be **targeted and checked**: is this still the change I made?",
    ],
    terms: [
      { t: 'Optimistic update', d: 'Show the expected result before the server confirms it.' },
      { t: 'Rollback', d: 'Undoing the optimistic change after a failure.' },
      { t: 'In flight', d: 'Sent, with no reply yet.' },
      { t: 'Version check', d: 'A number that changes on every edit, to detect that something newer happened.' },
    ],
    steps: [
      { t: 'Model', d: '`cards: [{ id, title, col, v }]`, and a fixed list of columns.' },
      { t: 'Drag and drop', d: 'Set the card id on drag start; on drag over call `preventDefault()` so dropping is allowed.' },
      { t: 'Optimistic move', d: 'Update state, then send the request.' },
      { t: 'Undo on failure', d: 'Move back only that card, only if its version is unchanged, and say what happened.' },
    ],
    use: [
      'Always add **buttons or keyboard moves**: native drag and drop does not work on many touch screens or with a keyboard.',
      'For ordering inside a column, store a **rank** between neighbours so one move updates one row.',
      'In a real app, **dnd-kit** handles touch, keyboard and announcements.',
    ],
    watch: [
      'Restoring the whole previous board **wipes out later successful moves**.',
      'Forgetting `preventDefault()` in `onDragOver` means `onDrop` never fires.',
      'A card that silently jumps back looks like a bug. Explain it in a message.',
    ],
    code: { title: 'Targeted, version-checked rollback', lang: 'jsx', src: `async function move(card, to) {
  const from = card.col;
  const version = card.v + 1;
  setCards((cs) => cs.map((c) => (c.id === card.id ? { ...c, col: to, v: version } : c)));

  try {
    await api.moveCard(card.id, to);
  } catch {
    setCards((cs) => cs.map((c) =>
      c.id === card.id && c.v === version ? { ...c, col: from } : c,   // only my change
    ));
    toast(\`Could not move "\${card.title}". It is back where it was.\`);
  }
}

<ul
  onDragOver={(e) => e.preventDefault()}                       // allow dropping here
  onDrop={(e) => move(byId[e.dataTransfer.getData('text/plain')], col)}
>` },
    followUps: [
      { q: 'Two users move the same card. Who wins?', a: 'Send the version with the request. The server rejects a stale one with **409 Conflict**, and the client refetches that card and tells the user. Live updates over a WebSocket make conflicts rarer.' },
      { q: 'The same card is moved twice quickly and the first request fails. What should happen?', a: 'Nothing should jump: the second move is newer. The version check skips the old rollback. Sending moves for one card in order, or cancelling the older one, keeps the server consistent too.' },
      { q: 'How do you save the order within a column?', a: 'Give each card a sortable rank, for example a fraction or a lexicographic string between its neighbours, so a move writes one row instead of renumbering all of them.' },
    ],
    tryIt: [
      'Move **Payment bug** (the server rejects it, slowly), then move another card before the reply arrives.',
      'With **whole board snapshot** selected, the second card jumps back too.',
      'Switch to **only that card** and repeat. Only the failed card returns.',
    ],
    quiz: {
      q: 'Card A is moved, then card B. B saves, then A fails. Which rollback is correct?',
      options: ['Restore the board as it was before A moved', 'Move only A back to its old column', 'Reload the page', 'Leave A where it is and log the error'],
      answer: 1,
      why: 'The snapshot from before A also predates B, so restoring it would undo a move that succeeded.',
      notes: ['That snapshot does not include B’s move, so B would jump back.', '', 'A reload loses scroll, drafts and in-flight requests for one failed card.', 'The screen would then disagree with the server.'],
    },
  },

  /* ───────────────────────── 7 ───────────────────────── */
  {
    id: 'file-explorer', n: 7, cat: 'widgets', icon: '📁', title: 'File explorer',
    tagline: 'A recursive tree: open folders, add and delete entries, and drive it all from the keyboard.',
    question: 'Build a file explorer like the one in a code editor.',
    say: "“The data is a tree where only folders have children. A component renders a node and calls itself for each child. Which folders are open is separate state, a set of ids, so the data stays clean. Adding or deleting returns a new tree, copying only the path to the changed node. For keyboard use I flatten the visible rows into a list, so up and down are just the previous and next item, and right and left open, close or jump to the parent.”",
    why: [
      "It is the standard test of **recursion in React**, including immutable updates of nested data.",
      "Good answers separate **data** from **view state** (which folders are open).",
    ],
    idea: [
      "A tree is naturally **recursive**: a folder row renders the same component for its children. The key is the node id.",
      "**Open or closed is not part of the file data.** Keeping it in a `Set` of ids means saving or refetching the tree does not fight with the view.",
      "To change a deep node, return **new objects along the path** to it and reuse everything else.",
    ],
    terms: [
      { t: 'Recursive component', d: 'A component that renders itself for nested data.' },
      { t: 'Structural sharing', d: 'Unchanged branches keep the same object, so React and memo can skip them.' },
      { t: 'Roving tabindex', d: 'Only the focused row has `tabIndex={0}`, so Tab leaves the tree in one step.' },
      { t: 'Lazy loading', d: 'Fetching a folder’s children only when it is first opened.' },
    ],
    steps: [
      { t: 'Shape the data', d: '`{ id, name, children? }`. A missing `children` means a file.' },
      { t: 'Render', d: 'A row for the node, and if it is an open folder, the rows for its children.' },
      { t: 'Update', d: 'Pure functions for insert and delete that return a new tree.' },
      { t: 'Keyboard', d: 'Flatten what is visible; arrows move through that list.' },
    ],
    use: [
      'Sort **folders first**, then by name, when inserting.',
      'For huge trees, **virtualise the flattened list** and load children on demand.',
      'Confirm before deleting a folder that has contents.',
    ],
    watch: [
      'Pushing into `node.children` **mutates** state and the screen may not update.',
      'Using the array index as the key makes open state and focus jump after an insert.',
      'Delete the focused row and focus is lost: move it to a neighbour.',
    ],
    code: { title: 'Recursive render and an immutable insert', lang: 'jsx', src: `function Node({ node, depth, open, toggle }) {
  const isFolder = Array.isArray(node.children);
  const isOpen = open.has(node.id);
  return (
    <li role="treeitem" aria-expanded={isFolder ? isOpen : undefined}>
      <button style={{ paddingLeft: depth * 16 }} onClick={() => isFolder && toggle(node.id)}>
        {isFolder ? (isOpen ? '📂' : '📁') : '📄'} {node.name}
      </button>
      {isFolder && isOpen && (
        <ul role="group">
          {node.children.map((c) => <Node key={c.id} node={c} depth={depth + 1} open={open} toggle={toggle} />)}
        </ul>
      )}
    </li>
  );
}

function insertNode(nodes, parentId, child) {
  return nodes.map((n) => {
    if (!n.children) return n;
    if (n.id === parentId) return { ...n, children: [...n.children, child] };
    return { ...n, children: insertNode(n.children, parentId, child) };
  });
}` },
    followUps: [
      { q: 'The tree has 100,000 files. What changes?', a: 'Load a folder’s children when it opens, keep nodes in a **map by id** so updates do not walk the whole tree, and virtualise the flattened visible rows.' },
      { q: 'How would you add rename?', a: 'Keep an `editingId` in state, render an input for that row, commit on Enter or blur and cancel on Escape. Reject empty names and duplicates in the same folder.' },
      { q: 'Would you store the tree nested or flat?', a: 'Nested is simple for rendering. Flat (`byId` with `childIds`) is better when you update or look up nodes often, or move them between folders.' },
    ],
    tryIt: [
      'Click a row, then use **↑ ↓ → ←** and **Enter**.',
      'Select a folder, type a name and press **New file** or **New folder**.',
      'Select something and press **Delete** on the keyboard.',
    ],
    quiz: {
      q: 'You add a file with folder.children.push(file) and then setTree(tree). The screen does not change. Why?',
      options: ['React cannot render nested arrays', 'The root array is the same reference, so React skips the update', 'The new file needs a ref', '`push` is asynchronous'],
      answer: 1,
      why: 'React compares the new state with the old using `Object.is`. Mutating inside the same array leaves the reference unchanged.',
      notes: ['Nested arrays render fine, which is what the recursion relies on.', '', 'Refs are not involved in showing new data.', '`push` runs immediately.'],
    },
  },

  /* ───────────────────────── 8 ───────────────────────── */
  {
    id: 'toast-stack', n: 8, cat: 'widgets', icon: '🍞', title: 'Toast notifications',
    tagline: 'Stacked messages that dismiss themselves, pause while you read them and are announced to screen readers.',
    question: 'Build a toast notification system that any component can call.',
    say: "“A provider at the root holds the list of toasts and exposes a toast function through context, so any component can call it. Each toast has an id, a type and a duration, and runs its own timer, which pauses on hover or focus and is cleared on unmount. I show only a few at a time and queue the rest. The container is an aria-live region that is always on the page, errors are alerts and do not vanish too fast, and it renders through a portal so no parent can clip it.”",
    why: [
      "It tests **API design** (how others call it) as much as UI.",
      "Timers make it easy to leak or misbehave, so it shows whether you **clean up**.",
    ],
    idea: [
      "Callers should not care where toasts live. A **provider** owns the list and gives out a stable `toast()` function.",
      "Each toast **owns its timer** in an effect. Removing the toast clears the timer, so nothing fires later.",
      "To **pause**, clear the timer and remember how much time is left; restart with that amount.",
    ],
    terms: [
      { t: 'Portal', d: '`createPortal` renders into another DOM node, usually `document.body`, while staying in the React tree.' },
      { t: 'aria-live', d: 'A region whose changes are read out without moving focus.' },
      { t: 'Queue', d: 'Toasts beyond the visible limit wait until there is room.' },
      { t: 'Cleanup', d: 'The function an effect returns, used here to clear the timer.' },
    ],
    steps: [
      { t: 'API', d: '`toast({ type, text, duration })` returns an id; `dismiss(id)` removes it.' },
      { t: 'State', d: 'An array in the provider. Visible ones are the first few.' },
      { t: 'Timer', d: 'An effect per toast, paused on hover and focus, cleared on unmount.' },
      { t: 'Accessibility', d: 'Live region, a labelled close button and no focus stealing.' },
    ],
    use: [
      'Memoise the context value so calling `toast` does not re-render every consumer.',
      'Keep **errors** on screen longer, or until closed.',
      'Merge repeated messages (“Saved ×3”) instead of stacking copies.',
    ],
    watch: [
      'A `setTimeout` with no cleanup fires after the toast is gone and may remove the wrong one.',
      'A live region **added together with its first message** is often not announced. Render the container from the start.',
      'Never put the **only** way to undo or fix something inside a message that disappears.',
    ],
    code: { title: 'Provider plus a pausable timer', lang: 'jsx', src: `const ToastCtx = createContext(null);
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const dismiss = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), []);
  const toast = useCallback((t) => setToasts((all) => [...all, { duration: 4000, ...t, id: crypto.randomUUID() }]), []);

  return (
    <ToastCtx.Provider value={toast}>
      {children}
      {createPortal(
        <div aria-live="polite" className="toasts">
          {toasts.slice(0, 3).map((t) => <Toast key={t.id} {...t} dismiss={dismiss} />)}
        </div>,
        document.body,
      )}
    </ToastCtx.Provider>
  );
}

function Toast({ id, text, duration, dismiss }) {
  const [paused, setPaused] = useState(false);
  const left = useRef(duration);
  useEffect(() => {
    if (paused) return;
    const start = Date.now();
    const timer = setTimeout(() => dismiss(id), left.current);
    return () => { clearTimeout(timer); left.current -= Date.now() - start; };
  }, [paused, id, dismiss]);

  return (
    <div onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
         onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
      {text} <button onClick={() => dismiss(id)} aria-label="Dismiss">×</button>
    </div>
  );
}` },
    followUps: [
      { q: 'How would you call toast() from outside React, for example from an API client?', a: 'Keep the list in a small **external store** with `subscribe` and `getSnapshot`, and read it with `useSyncExternalStore`. Any module can then push to it.' },
      { q: 'Why a portal?', a: 'A parent with `overflow: hidden`, a transform or a low stacking context can clip or cover the toasts. A portal moves the DOM node out while context and events still follow the React tree.' },
      { q: 'What about server rendering?', a: '`document` does not exist on the server, so render the portal only after mount, for example with a flag set in an effect.' },
    ],
    tryIt: [
      'Add five toasts. Only three show; the rest wait their turn.',
      'Hover over one and watch it stay while the others leave.',
      'Add an **error**: it stays until you close it.',
    ],
    quiz: {
      q: 'Where should the dismiss timer live so that it cannot fire after the toast is gone?',
      options: ['In the click handler that created the toast', 'In an effect inside the toast, with `clearTimeout` as cleanup', 'In a module-level `setInterval`', 'In `useMemo`'],
      answer: 1,
      why: 'The effect is tied to the toast’s lifetime: when the toast unmounts, the cleanup cancels its timer.',
      notes: ['That timer is not tied to the toast, so closing the toast early does not cancel it.', '', 'A global interval needs its own bookkeeping and keeps running with no toasts.', '`useMemo` caches a value. It is not for side effects and has no cleanup.'],
    },
  },

  /* ───────────────────────── 9 ───────────────────────── */
  {
    id: 'virtual-dom', n: 9, cat: 'widgets', icon: '🌲', title: 'Build a virtual DOM and diff',
    tagline: 'Three functions: describe the UI as objects, create real nodes from them, and patch only what changed.',
    question: 'Implement a simple virtual DOM with a diff function.',
    say: "“A virtual node is a plain object with a type, props and children. An h function builds them and a create function turns one into a real DOM node. To update, I compare the old and new trees together. If the type differs I replace the node. If it is the same, I update the changed attributes and recurse into the children, adding or removing the extra ones. Matching by position is the simple version; with keys I match children by identity and move them, which is linear and avoids rebuilding a list after an insert at the top.”",
    why: [
      "It checks you understand **what React is doing**, not only how to call it.",
      "A working recursive diff with a clear explanation of **keys** is enough. Nobody expects React’s scheduler.",
    ],
    idea: [
      "Creating plain objects is cheap. Changing the real DOM is the costly part, so compare **objects with objects** and touch the DOM only for differences.",
      "A general tree comparison is very expensive, about O(n³). Two assumptions bring it to **O(n)**: a different type means a different tree, and keys identify children.",
      "With no keys, children are compared **by position**, so inserting at the top looks like every item changed.",
    ],
    terms: [
      { t: 'Virtual node', d: 'An object such as `{ type: "li", props: {}, children: [] }`.' },
      { t: 'Patch', d: 'One change to apply to the real DOM.' },
      { t: 'Heuristic', d: 'A shortcut that is right in practice without checking every possibility.' },
      { t: 'Key', d: 'A stable id that says which old child matches which new child.' },
    ],
    steps: [
      { t: 'h()', d: 'Return `{ type, props, children }`, flattening nested arrays.' },
      { t: 'create()', d: 'Text becomes a text node; anything else becomes an element with attributes and children.' },
      { t: 'patch()', d: 'Text or type changed: replace. Same type: update attributes.' },
      { t: 'Children', d: 'Recurse over the longer of the two lists, appending or removing as needed. Then discuss keys.' },
    ],
    use: [
      'Start with **position-based** children, get it working, then add keys.',
      'Take a **snapshot** of `childNodes` before removing any: the live list shifts as you edit.',
      'Say what you left out: events, boolean attributes, fragments, components and state.',
    ],
    watch: [
      'Removing nodes while looping over a **live** `childNodes` skips elements.',
      'Text children and element children need different handling.',
      'Old attributes that disappeared must be **removed**, not only new ones set.',
    ],
    code: { title: 'h, create and patch', lang: 'js', src: `const h = (type, props, ...children) => ({ type, props: props || {}, children: children.flat() });

function create(node) {
  if (typeof node === 'string') return document.createTextNode(node);
  const el = document.createElement(node.type);
  setProps(el, {}, node.props);
  node.children.forEach((c) => el.appendChild(create(c)));
  return el;
}

function setProps(el, before, after) {
  for (const k in before) if (!(k in after)) el.removeAttribute(k);
  for (const k in after) if (before[k] !== after[k]) el.setAttribute(k, after[k]);
}

// make the DOM node \`el\`, which shows \`prev\`, show \`next\`
function patch(el, prev, next) {
  if (typeof prev === 'string' && prev === next) return el;
  if (typeof prev === 'string' || typeof next === 'string' || prev.type !== next.type) {
    const fresh = create(next);
    el.replaceWith(fresh);
    return fresh;
  }
  setProps(el, prev.props, next.props);
  const nodes = [...el.childNodes];                 // snapshot before editing
  const n = Math.max(prev.children.length, next.children.length);
  for (let i = 0; i < n; i++) {
    if (i >= prev.children.length) el.appendChild(create(next.children[i]));
    else if (i >= next.children.length) nodes[i].remove();
    else patch(nodes[i], prev.children[i], next.children[i]);
  }
  return el;
}` },
    followUps: [
      { q: 'How would you add keys?', a: 'Build a map from key to old child and its DOM node. Walk the new children, reuse and patch a match, create the rest, move nodes that are out of order and remove whatever is left in the map.' },
      { q: 'How would you handle event listeners?', a: 'Treat props that start with `on` separately: remove the old listener and add the new one, or attach **one listener at the root** and look up the handler, which is what React does.' },
      { q: 'What does React add beyond this?', a: 'Components with state and hooks, a **Fiber** tree that can pause and prioritise work, batching, and a separate render phase and commit phase.' },
    ],
    tryIt: [
      'Pick **Insert at top, no keys** and count the operations.',
      'Pick **Insert at top, with keys**. It is one CREATE.',
      'Pick **Change the tag** to see why a new type rebuilds the subtree.',
    ],
    quiz: {
      q: 'Without keys, you insert one item at the start of a 100-item list. What does a position-based diff do?',
      options: ['Creates one node at the start', 'Changes the text of 100 nodes and creates one at the end', 'Replaces the whole list element', 'Nothing until keys are added'],
      answer: 1,
      why: 'Each position now holds the previous item’s content, so every existing node is edited and one new node appears at the end.',
      notes: ['That needs to know the items shifted, which is what keys provide.', '', 'The list element has the same type, so it is kept and only its children change.', 'The diff still runs. It just matches by position.'],
    },
  },

  /* ───────────────────────── 10 ───────────────────────── */
  {
    id: 'react-bugs', n: 10, cat: 'round', icon: '🐞', title: 'Four React bugs interviewers love',
    tagline: 'A key that wipes an input, an error no boundary catches, a context that re-renders everyone and a hydration mismatch.',
    question: 'Why does this input clear itself? Why did the error boundary miss it? Why does every consumer re-render? Why does hydration fail?',
    say: "“A changed key tells React it is a different component, so it remounts and the state is lost. Error boundaries catch errors thrown while rendering, in lifecycle methods and in constructors below them, not in event handlers or async code, so those need try/catch. An object literal as a context value is new on every render, so every consumer re-renders; useMemo keeps it the same. And reading the time, random numbers or window during render gives the server and the browser different output, so I read it in an effect after mount.”",
    why: [
      "These are **quick to ask and quick to check**, so they appear as rapid-fire questions.",
      "Each one is a sign of how React actually works: **identity, render phases, reference equality and hydration**.",
    ],
    idea: [
      "React identifies a component by its **type, position and key**. Change any of them and you get a fresh one with fresh state.",
      "An error boundary is part of **rendering**. A click handler runs later, outside it, so a thrown error there never reaches the boundary.",
      "Context compares the value with `Object.is`, and hydration expects the first browser render to match the server HTML **exactly**.",
    ],
    terms: [
      { t: 'Remount', d: 'The old component is destroyed and a new one created, with new state and effects.' },
      { t: 'Error boundary', d: 'A class component with `getDerivedStateFromError` that renders a fallback.' },
      { t: 'Reference equality', d: 'Two objects with the same contents are still different values.' },
      { t: 'Hydration', d: 'React attaching to HTML the server already produced.' },
    ],
    steps: [
      { t: 'Input clears', d: 'Look for a `key` built from changing data, or a component defined inside another component.' },
      { t: 'Error slips through', d: 'Check where it is thrown. In a handler or a promise, catch it there and set state.' },
      { t: 'Everyone re-renders', d: 'Look for `value={{ ... }}` on a provider. Memoise it, or split the context.' },
      { t: 'Hydration warning', d: 'Look for `Date.now()`, `Math.random()`, `window` or storage used during render.' },
    ],
    use: [
      'Change a key **on purpose** to reset a form when the record changes.',
      'Forward async errors to a boundary by storing them in state and throwing during render, or with `showBoundary` from react-error-boundary.',
      'Use `useId` for ids that must match on server and client.',
    ],
    watch: [
      '`useMemo` on the context value does not help if one of its dependencies is new on every render.',
      '`suppressHydrationWarning` hides one mismatched text. It is not a fix for different markup.',
      '`typeof window !== "undefined"` in render **causes** mismatches: the two sides take different branches.',
    ],
    code: { title: 'The four fixes', lang: 'jsx', src: `// 1. A stable key keeps the input; a changing one remounts it
<input key={user.id} defaultValue={user.name} />     // resets only for another user

// 2. Boundaries do not see handler errors
async function onSave() {
  try { await save(); } catch (e) { setError(e); }
}

// 3. Keep the context value's identity
const value = useMemo(() => ({ user, logout }), [user, logout]);
<AuthContext.Provider value={value}>

// 4. Same first render on server and client, then update
const [now, setNow] = useState(null);
useEffect(() => { setNow(Date.now()); }, []);
return <time>{now === null ? '—' : new Date(now).toLocaleTimeString()}</time>;` },
    followUps: [
      { q: 'Why did defining a component inside another component cause the same input bug?', a: 'The inner function is a **new type** on every render of the parent, so React unmounts the old subtree and mounts a new one. Move the component to the top level.' },
      { q: 'What else do error boundaries miss?', a: 'Errors in event handlers, in asynchronous callbacks, during server rendering, and errors thrown by the boundary itself.' },
      { q: 'Does React.memo stop a context consumer from re-rendering?', a: 'No. A component that reads a context re-renders when the value changes, even if it is memoised. Split the context or move the read lower.' },
    ],
    tryIt: [
      'Type in the **key** tab, then press **Save**. Compare the two inputs.',
      'In the **boundary** tab, throw from a click and then during render.',
      'In the **context** tab, turn `useMemo` on and press the unrelated button.',
      'In the **hydration** tab, run it both ways and read what React reports.',
    ],
    quiz: {
      q: 'A button’s onClick throws. The component is wrapped in an error boundary. What happens?',
      options: ['The boundary shows its fallback', 'The boundary is not involved; the error goes to the browser as uncaught', 'React unmounts the whole app', 'React retries the click'],
      answer: 1,
      why: 'Boundaries catch errors from rendering and lifecycle work. A click handler runs outside that, so you handle it with `try/catch`.',
      notes: ['It would if the error were thrown while rendering.', '', 'The tree stays as it is. An uncaught **render** error with no boundary is what unmounts it.', 'Events are never replayed for you.'],
    },
  },

  /* ───────────────────────── 11 ───────────────────────── */
  {
    id: 'react-basics', n: 11, cat: 'round', icon: '🧱', title: 'JSX, events and default props',
    tagline: 'The warm-up questions: what JSX becomes, how React events travel and when a default value applies.',
    question: 'What is JSX? How are events handled in React? How do default props work?',
    say: "“JSX is syntax that compiles to function calls which return plain element objects, so it is JavaScript and I can use expressions inside braces. Events are camelCase props that receive a SyntheticEvent, a wrapper with the same API in every browser. React listens at the root and dispatches to my handlers, bubbling through the component tree. For default props in function components I use default parameter values, which apply when the prop is missing or undefined, but not when it is null.”",
    why: [
      "They open many interviews. A crisp answer **buys time and trust** for the harder ones.",
      "The traps are small and real: `null` versus `undefined`, and `0` showing up on screen.",
    ],
    idea: [
      "`<h1 className=\"t\">Hi</h1>` becomes a call that returns `{ type: \"h1\", props: { className: \"t\", children: \"Hi\" } }`. That is why you return **one** root, and why it is `className` and `htmlFor`.",
      "You pass a **function** to `onClick`. Writing `onClick={save()}` calls it during render.",
      "A default parameter value is used only for `undefined`. **`null` is a value** you passed on purpose.",
    ],
    terms: [
      { t: 'Element', d: 'The plain object JSX produces, describing what should be on screen.' },
      { t: 'SyntheticEvent', d: 'React’s wrapper around the browser event. The original is on `e.nativeEvent`.' },
      { t: 'Bubbling', d: 'The event travels from the target up through its parents.' },
      { t: 'Default parameter', d: '`function Tag({ color = "gray" })` supplies a value when none is given.' },
    ],
    steps: [
      { t: 'Compile', d: 'A build tool turns JSX into `jsx()` calls.' },
      { t: 'Render', d: 'Those calls create element objects that React compares and commits.' },
      { t: 'Event', d: 'The browser fires; React finds the handlers along the component tree and calls them.' },
      { t: 'Cancel or stop', d: '`preventDefault()` cancels the browser action; `stopPropagation()` stops bubbling.' },
    ],
    use: [
      'Write `count > 0 && <Badge />`, so a zero does not render as text.',
      'Pass arguments with a wrapper: `onClick={() => remove(id)}`.',
      'Use `e.currentTarget` for the element the handler is on and `e.target` for where it started.',
    ],
    watch: [
      '`{items.length && <List />}` prints **0** when the list is empty.',
      'Returning `false` from a handler does **not** prevent the default. Call `preventDefault()`.',
      '**React 19 removed `defaultProps`** for function components. Class components still support it.',
    ],
    code: { title: 'All three in one place', lang: 'jsx', src: `// JSX ...                                  ... is roughly this object
<h1 className="title">Hi {name}</h1>;
// jsx('h1', { className: 'title', children: ['Hi ', name] })

function Card({ tone = 'gray', onOpen, onRemove }) {   // default for undefined only
  return (
    <div className={tone} onClick={onOpen}>
      <button onClick={(e) => { e.stopPropagation(); onRemove(); }}>Remove</button>
    </div>
  );
}

<Card />                 // tone = 'gray'
<Card tone={undefined} />// tone = 'gray'
<Card tone={null} />     // tone = null

function Form({ onSave }) {
  return <form onSubmit={(e) => { e.preventDefault(); onSave(); }}>...</form>;
}` },
    followUps: [
      { q: 'Where does React attach event listeners?', a: 'Since React 17, to the **root container** the app is rendered into, not to each element and not to `document`. That lets two React versions live on one page.' },
      { q: 'Can a child rendered in a portal bubble to its React parent?', a: 'Yes. Events follow the **React tree**, not the DOM tree, so a click in a modal reaches the component that rendered it.' },
      { q: 'Do you need to import React to use JSX?', a: 'Not with the automatic JSX runtime (React 17 and later). The build tool imports the `jsx` function for you.' },
    ],
    tryIt: [
      'Pass each value to the **tone** prop and see which ones get the default.',
      'Click **Remove** with and without `stopPropagation`.',
      'Set the item count to **0** and compare the two ways of writing the condition.',
    ],
    quiz: {
      q: 'A component is declared as function Tag({ color = "gray" }). What is color when you render <Tag color={null} />?',
      options: ['"gray"', '`null`', '`undefined`', 'It throws'],
      answer: 1,
      why: 'Default values apply only when the argument is `undefined`. `null` is passed through unchanged.',
      notes: ['That happens for a missing prop or `undefined`, not for `null`.', '', 'You passed `null`, and nothing converts it.', '`null` is a perfectly valid prop value.'],
    },
  },

  /* ───────────────────────── 12 ───────────────────────── */
  {
    id: 'seat-map', n: 12, cat: 'scale', icon: '💺', title: 'Seat map: 10,000 seats and holds that expire',
    tagline: 'Draw only the seats on screen, let the server decide who holds one, and count down to the expiry it gives you.',
    question: 'Build a seat picker for a 10,000-seat venue where a selected seat is held for a few minutes.',
    say: "“Ten thousand buttons is too much for the DOM, so I render only the rows and columns in view, or draw on a canvas with an accessible list beside it. The server owns the holds. When a user picks a seat I show it as pending, ask the server, and either confirm it with the server’s expiry time or roll it back because someone else was first. The countdown is computed from that expiry, not from a local timer I started. Updates from other users arrive over a WebSocket or polling, and payment checks the hold again on the server.”",
    why: [
      "It mixes **rendering performance** with **concurrency**, so it works as both a frontend and a system design question.",
      "The traps are trusting the client clock, and believing a seat is yours because **your screen** says so.",
    ],
    idea: [
      "Two seats can be clicked at the same moment on two phones. Only the **server** can decide, with an atomic check such as “set this hold only if the seat is free”.",
      "A hold has an **expiry time**. The client shows the time left, corrected for the difference between its clock and the server’s. When it passes, the seat is free again for everyone.",
      "The screen needs only a few hundred seats at once. **Virtualise both directions**: a tall and wide empty box gives the scrollbars, and only the visible cells are placed inside it.",
    ],
    terms: [
      { t: 'Hold', d: 'A temporary reservation that expires unless it is paid for.' },
      { t: 'Virtualisation', d: 'Rendering only the items in view, plus a few around them.' },
      { t: 'Atomic check', d: 'Check and write as one step, so two requests cannot both succeed.' },
      { t: 'Clock offset', d: 'The difference between server time and browser time.' },
    ],
    steps: [
      { t: 'Model', d: 'Seats have ids. Keep holds and sold seats separate from the layout, so an update touches little data.' },
      { t: 'Render', d: 'Virtualise the grid, or use a canvas with hit testing for very dense maps.' },
      { t: 'Hold', d: 'Show pending, call the server, then confirm or roll back.' },
      { t: 'Expire and pay', d: 'Count down to the server’s `expiresAt`. Release on timeout. The server re-checks the hold at payment.' },
    ],
    use: [
      'Return `expiresAt` **and** the server’s current time, so a wrong device clock does not matter.',
      'Send only **changes** (`seat A-14 held`) after the first load, and refetch after a reconnect.',
      'Show held seats differently from sold ones: a held seat may come back.',
    ],
    watch: [
      'A countdown that restarts on reload gives the user **more time than the server does**.',
      '`setInterval` slows down in background tabs. Compute time left from the expiry on each tick.',
      'Colour alone cannot show a seat’s state. Add a label, shape or symbol.',
    ],
    code: { title: 'Optimistic hold that the server can refuse', lang: 'jsx', src: `async function pick(seatId) {
  setPending((p) => new Set(p).add(seatId));
  try {
    const res = await fetch(\`/api/shows/\${showId}/holds\`, {
      method: 'POST', body: JSON.stringify({ seatId }),
    });
    if (res.status === 409) return toast('Someone just took that seat.');
    if (!res.ok) throw new Error(res.status);
    const { expiresAt, serverNow } = await res.json();
    offset.current = serverNow - Date.now();            // correct a wrong device clock
    setMine((m) => ({ ...m, [seatId]: expiresAt }));
  } catch {
    toast('Could not hold the seat. Please try again.');
  } finally {
    setPending((p) => { const next = new Set(p); next.delete(seatId); return next; });
  }
}

const secondsLeft = Math.max(0, Math.ceil((expiresAt - (Date.now() + offset.current)) / 1000));

// only these rows are rendered
const first = Math.max(0, Math.floor(scrollTop / CELL) - 2);
const last = Math.min(ROWS, Math.ceil((scrollTop + height) / CELL) + 2);` },
    followUps: [
      { q: 'How does the server stop two users holding the same seat?', a: 'One atomic operation: for example Redis `SET seat:show:A14 user NX EX 300`, or a database row updated with `WHERE status = \'free\'`. The loser gets **409 Conflict**.' },
      { q: 'The user pays one second after the hold ends. What happens?', a: 'The server checks the hold as part of confirming the order. If it has gone, do not issue the seat: refund or release the payment authorisation and tell the user. A short grace period during payment reduces this.' },
      { q: '100,000 people watch the same map. How do updates arrive?', a: 'Batch changes, for example once a second, and push them through a pub/sub layer or serve a cached snapshot with a version number that clients poll. Not one message per click per viewer.' },
    ],
    tryIt: [
      'Pick a seat and wait. The countdown ends and the seat is released.',
      'Tick **A rival is faster** and pick a seat. It is refused and rolled back.',
      'Scroll the map and watch **seats in the DOM** stay small.',
    ],
    quiz: {
      q: 'Where should the decision “this seat is now held by you” be made?',
      options: ['In the browser, as soon as the seat is clicked', 'On the server, with an atomic check', 'In the WebSocket client', 'In localStorage, so it survives a reload'],
      answer: 1,
      why: 'Many browsers compete for the same seat. Only one shared authority can check and write in one step.',
      notes: ['Two browsers can both believe they were first.', '', 'The client end of a socket only carries messages.', 'Each browser has its own storage, so it cannot settle a conflict.'],
    },
  },

  /* ───────────────────────── 13 ───────────────────────── */
  {
    id: 'live-cursors', n: 13, cat: 'scale', icon: '🖱️', title: 'Live cursors on a shared document',
    tagline: 'Send fewer positions, smooth them on arrival, use coordinates that survive other screen sizes and remove people who leave.',
    question: 'Show other users’ cursors on a shared document in real time.',
    say: "“I send my pointer position over a WebSocket, throttled to about twenty times a second, with a sequence number so late messages are ignored. Positions are relative to the document, not the window, so they land in the right place on another screen size and scroll position. On the other side I animate between updates with a transform. Cursor data is temporary: it is never saved, and if a user stops sending heartbeats I remove their cursor.”",
    why: [
      "It is a compact **real-time** question: network volume, smoothness and clean-up in one feature.",
      "It checks you can tell **presence data**, which may be lost, from document data, which may not.",
    ],
    idea: [
      "A mouse fires far more often than anyone can see. **Throttle** to a fixed rate, and always send the last position so the cursor does not stop short.",
      "Pixels on your screen mean nothing on mine. Send a position **relative to the content**: a fraction of the page, or a text anchor such as paragraph and character offset.",
      "Cursors are **ephemeral**. Losing one message is fine because the next replaces it. A closed laptop sends no goodbye, so a timeout has to remove it.",
    ],
    terms: [
      { t: 'Throttle', d: 'Run at most once per interval, however often it is called.' },
      { t: 'Presence', d: 'Who is here now and what they are pointing at. Temporary by nature.' },
      { t: 'Heartbeat', d: 'A small message sent regularly to say “still here”.' },
      { t: 'Interpolation', d: 'Moving smoothly between two known positions.' },
    ],
    steps: [
      { t: 'Capture', d: '`pointermove` on the document area, converted to relative coordinates.' },
      { t: 'Send', d: 'Throttle to about 50 ms. Send `{ id, x, y, seq }`.' },
      { t: 'Receive', d: 'Ignore older sequence numbers, store by user id, animate with `transform`.' },
      { t: 'Clean up', d: 'Remove on a leave message, and also after a few missed heartbeats.' },
    ],
    use: [
      'Keep cursors in a **small external store** or refs, so a moving mouse does not re-render the whole document.',
      'Animate with `transform` and a transition about as long as the send interval.',
      'Label each cursor with a name, not only a colour.',
    ],
    watch: [
      'Without a trailing send, the last move is dropped and the cursor rests in the wrong place.',
      'With N people each move is delivered N−1 times. Cap how many cursors you show and lower the rate in big rooms.',
      'Do not write cursor moves to the database.',
    ],
    code: { title: 'Throttled send, newest wins, stale removed', lang: 'js', src: `const send = throttle((x, y) => socket.send(JSON.stringify({ type: 'cursor', x, y, seq: ++seq })), 50);

area.addEventListener('pointermove', (e) => {
  const r = area.getBoundingClientRect();              // relative, so any screen size works
  send((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
});

socket.addEventListener('message', ({ data }) => {
  const m = JSON.parse(data);
  const old = peers.get(m.id);
  if (old && m.seq <= old.seq) return;                 // late message
  peers.set(m.id, { ...m, seen: Date.now() });
  draw();
});

setInterval(() => {                                    // people who vanished
  for (const [id, p] of peers) if (Date.now() - p.seen > 5000) peers.delete(id);
  draw();
}, 1000);` },
    followUps: [
      { q: 'The text is edited while someone’s cursor is in it. What happens?', a: 'A pixel or character position goes stale. Anchor to the document model instead, such as a position in the CRDT or an operation-transform index, which moves with inserts and deletes.' },
      { q: 'WebSocket, server-sent events or WebRTC?', a: 'WebSocket is the usual choice because both sides send often. SSE only pushes from the server. WebRTC data channels reduce delay peer to peer but cost more to set up and scale poorly in big rooms.' },
      { q: 'Should a user who is not moving disappear?', a: 'No. Keep sending a heartbeat while the tab is connected, and fade an idle cursor. Remove it only when heartbeats stop.' },
    ],
    tryIt: [
      'Move in **your screen** and watch **messages sent** with each send rate.',
      'Switch coordinates to **pixels**. The cursor lands in the wrong place on the narrow screen.',
      'Press **Close my tab** and watch the other side remove you after the timeout.',
    ],
    quiz: {
      q: 'Why send cursor positions as a fraction of the content instead of window pixels?',
      options: ['It uses fewer bytes', 'Other users have different screen sizes and scroll positions', 'WebSockets cannot send integers', 'It stops messages arriving out of order'],
      answer: 1,
      why: 'The same point in the document sits at different window pixels on different devices.',
      notes: ['A fraction usually takes more bytes than a small integer.', '', 'WebSockets can send any text or binary data.', 'Ordering is handled with a sequence number.'],
    },
  },

  /* ───────────────────────── 14 ───────────────────────── */
  {
    id: 'shared-button', n: 14, cat: 'scale', icon: '📦', title: 'One Button used by 12 apps',
    tagline: 'Change a shared component without breaking the teams that depend on it.',
    question: 'A Button in your shared library is used by 12 applications. How do you change its API safely?',
    say: "“I treat its props and its look as a public contract. Adding an optional prop is a minor release. A rename or a removal is breaking, so first I keep the old prop working by mapping it to the new one, with a deprecation warning and a codemod, and remove it in the next major version after the teams have moved. A changed default or spacing is breaking too, even though the types still pass, so I catch it with visual regression tests. I search the apps to see who uses what, and publish a changelog with the migration.”",
    why: [
      "It is the question that separates **writing components** from **maintaining them** for other teams.",
      "Many candidates say “use semantic versioning” and stop. The interesting part is **how consumers migrate**.",
    ],
    idea: [
      "Anything a consumer can depend on is part of the contract: prop names, defaults, events, DOM structure that their CSS targets, size and colour.",
      "**Expand, migrate, contract**: add the new way, move everyone to it, then remove the old way. The same method used for database columns.",
      "A major version alone moves the pain to the consumers, and you then maintain **two versions**. Make upgrading cheap.",
    ],
    terms: [
      { t: 'Semantic versioning', d: 'Major for breaking changes, minor for features, patch for fixes.' },
      { t: 'Deprecation', d: 'Still works, warns, and has a stated removal date.' },
      { t: 'Codemod', d: 'A script that rewrites consumers’ code to the new API.' },
      { t: 'Visual regression test', d: 'Compares screenshots to catch changes in appearance.' },
    ],
    steps: [
      { t: 'Find the users', d: 'Search the code, or collect which props each app passes.' },
      { t: 'Expand', d: 'Add the new prop and keep the old one mapped to it, with a warning.' },
      { t: 'Migrate', d: 'Ship a codemod, open the pull requests or pair with teams, and track who is left.' },
      { t: 'Contract', d: 'Remove the old prop in the next major release, on the announced date.' },
    ],
    use: [
      'Keep the surface **small**: fewer props and variants mean fewer promises.',
      'Run the main consumers’ tests against a release candidate.',
      'Offer `children` and composition before adding another boolean prop.',
    ],
    watch: [
      'A changed **default** compiles everywhere and silently changes screens.',
      'Apps that override your class names break when the markup changes.',
      'Two copies of the library on one page can mean two React contexts and two themes.',
    ],
    code: { title: 'Keep the old prop working while apps move', lang: 'tsx', src: `type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary';
  /** @deprecated use \`variant\`. Will be removed in 3.0. */
  kind?: 'main' | 'alt';
};

const FROM_KIND = { main: 'primary', alt: 'secondary' } as const;
let warned = false;

export function Button({ variant, kind, type = 'button', ...rest }: ButtonProps) {
  if (kind && !warned && process.env.NODE_ENV !== 'production') {
    warned = true;
    console.warn('Button: "kind" is deprecated, use "variant". See MIGRATING.md');
  }
  const look = variant ?? (kind ? FROM_KIND[kind] : 'primary');   // new prop wins
  return <button type={type} data-variant={look} {...rest} />;
}` },
    followUps: [
      { q: 'One team will not upgrade. What do you do?', a: 'Find out what blocks them and offer a codemod or help. Keep security fixes on the old major for a stated period, with an end date agreed by both sides.' },
      { q: 'How do you release a visual redesign?', a: 'As a major version, or behind a theme or opt-in prop, so each app switches when its screens have been checked. Show before and after screenshots.' },
      { q: 'Monorepo or published package?', a: 'In a monorepo you can change the component and all callers in one commit, and CI tests them together. A published package lets teams upgrade on their own schedule, at the cost of old versions living on.' },
    ],
    tryIt: [
      'Pick **rename a prop** and **change it in place**. Count the broken apps.',
      'Switch to **keep both and warn**: nothing breaks and you know who must move.',
      'Pick **change the default size**: nothing fails to compile, yet screens change.',
    ],
    quiz: {
      q: 'You change the Button’s default size from medium to small. Types and tests still pass. What is this?',
      options: ['A patch release', 'A breaking change for apps that relied on the default', 'A minor release, because no prop changed', 'Not a change to the API'],
      answer: 1,
      why: 'Those apps look different after upgrading without changing any code.',
      notes: ['Patch releases should not change behaviour people rely on.', '', 'The prop list is only part of the contract. Behaviour and appearance count.', 'The default is something consumers depend on.'],
    },
  },

  /* ───────────────────────── 15 ───────────────────────── */
  {
    id: 'vanilla-dom', n: 15, cat: 'widgets', icon: '🧰', title: 'No React: a to-do list with plain DOM',
    tagline: 'Create elements safely, listen once on the parent and keep one render function.',
    question: 'Build a to-do list with plain JavaScript and the DOM. No libraries.',
    say: "“I keep the data in an array and write one render function that rebuilds the list from it, so the screen never drifts from the data. I create elements with createElement and set user text with textContent, never innerHTML, which would let typed HTML run. Instead of a listener per row I put one on the list and find the clicked button with closest, so rows added later work too. A real form handles Enter, and labels and a live region keep it accessible.”",
    why: [
      "Many machine coding rounds **ban frameworks** to see whether you know what they do for you.",
      "Two things are being checked above all: **event delegation** and **not injecting HTML**.",
    ],
    idea: [
      "**State first, then render.** Events change the array; `render()` draws it. Editing the DOM from many places is how lists go out of sync.",
      "Events **bubble**, so one listener on the parent hears every child. `event.target.closest('button')` says which control was used.",
      "`innerHTML` **parses** its input as HTML. `textContent` puts it on screen as text, which is what you want for anything a user typed.",
    ],
    terms: [
      { t: 'Event delegation', d: 'One listener on a parent handles events from its children.' },
      { t: 'XSS', d: 'Running an attacker’s script inside your page.' },
      { t: 'DocumentFragment', d: 'An off-screen container for adding many nodes in one go.' },
      { t: 'data attribute', d: '`data-id` stores which item an element belongs to.' },
    ],
    steps: [
      { t: 'Markup', d: 'A form, an input with a label, filter buttons and a list.' },
      { t: 'State and render', d: 'An array and a filter; `render()` rebuilds the rows.' },
      { t: 'Events', d: '`submit` on the form, one `click` on the list and one on the filters.' },
      { t: 'Edge cases', d: 'Empty input, very long text, HTML in the input, and an empty list.' },
    ],
    use: [
      'Use `replaceChildren()` to clear and refill in one call.',
      'Toggle state with `aria-pressed` on the filter buttons.',
      'Return a function that removes listeners, so the widget can be torn down.',
    ],
    watch: [
      'Building rows with a template string and `innerHTML` is the classic **XSS** hole.',
      'Rebuilding the list loses focus. Put focus back, or update only the row that changed.',
      'A button inside a form defaults to `type="submit"`.',
    ],
    code: { title: 'State, render and one delegated listener', lang: 'js', src: `let todos = [];

function render() {
  list.replaceChildren(...todos.map((t) => {
    const li = document.createElement('li');
    li.dataset.id = t.id;
    const label = document.createElement('span');
    label.textContent = t.text;                       // never innerHTML
    const done = document.createElement('button');
    done.dataset.action = 'toggle';
    done.textContent = t.done ? 'Undo' : 'Done';
    li.append(label, done);
    return li;
  }));
}

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const text = input.value.trim();
  if (!text) return;
  todos = [...todos, { id: String(Date.now()), text, done: false }];
  input.value = '';
  render();
});

list.addEventListener('click', (e) => {               // one listener for every row
  const button = e.target.closest('button[data-action]');
  if (!button) return;
  const { id } = button.closest('li').dataset;
  todos = todos.map((t) => (t.id === id ? { ...t, done: !t.done } : t));
  render();
});` },
    followUps: [
      { q: 'The list has 10,000 items and re-rendering is slow. What now?', a: 'Update only the changed row by its `data-id`, build large batches in a `DocumentFragment`, and virtualise so only visible rows exist.' },
      { q: 'What does React do that you just did by hand?', a: 'It keeps the DOM matching the state by comparing trees, so you do not write update code, keep focus or remove listeners yourself.' },
      { q: 'When do you need `innerHTML`?', a: 'When the content really is HTML, such as a rich text body. Sanitise it first with a library such as DOMPurify and add a Content Security Policy.' },
    ],
    tryIt: [
      'Add `<img src=x onerror=alert(1)>` as a to-do. It shows as plain text.',
      'Add several items and use **Done** and **Delete**: still one listener on the list.',
      'Switch between **All**, **Open** and **Done**.',
    ],
    quiz: {
      q: 'Why put one click listener on the list instead of one on every button?',
      options: ['Buttons cannot have listeners', 'It also covers rows added later, with one listener to manage', 'It stops the event bubbling', 'It makes `innerHTML` safe'],
      answer: 1,
      why: 'Clicks bubble up to the list, so new rows work with no extra wiring.',
      notes: ['Buttons can have listeners; you would just need many of them.', '', 'Delegation relies on bubbling and does not stop it.', 'Listeners have nothing to do with how HTML is parsed.'],
    },
  },
];
