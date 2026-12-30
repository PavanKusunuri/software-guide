/* React Deep Dive: one concept per lesson.
   Every lesson: the interview question -> a 30-second answer -> why it is asked -> live demo (render counters)
   -> the idea -> steps -> use / watch -> code -> follow-ups -> quick check. */

export const RD_CATS = {
  state: { id: 'state', label: 'State & rendering', icon: '🧱', color: '#4cc9f0', blurb: 'What a render is, why state is a snapshot, and how React decides what to touch.' },
  hooks: { id: 'hooks', label: 'Core hooks', icon: '🪝', color: '#b57bff', blurb: 'Effects and refs: syncing with the outside world and holding values that do not render.' },
  shared: { id: 'shared', label: 'Sharing state', icon: '🔗', color: '#3ddc84', blurb: 'Context, reducers, Redux and Zustand: where state should live and which tool to pick.' },
  perf: { id: 'perf', label: 'Performance', icon: '⚡', color: '#f5c542', blurb: 'useMemo, useCallback, React.memo and the order to try fixes in.' },
};

export const RD_LESSONS = [
  /* ───────────────────────── 1 ───────────────────────── */
  {
    id: 'usestate', n: 1, cat: 'state', icon: '🔢', title: 'useState and re-renders',
    tagline: 'State is a snapshot. Setting it asks React to render again with a new snapshot; it does not change the variable you are holding.',
    question: 'How does useState work? Why does calling setCount(count + 1) three times only add one?',
    say: "“useState gives a component a value that React remembers between renders, plus a setter. Calling the setter does not change the variable in the current render. It tells React to render the component again with the new value. Each render sees its own snapshot of state, so three calls of setCount(count + 1) all read the same old count and the result is one more, not three. If the next value depends on the previous one I use the updater form, setCount(c => c + 1), which queues the updates and applies them in order.”",
    why: [
      "It is the **first React question** in almost every interview. It checks you know that a render is just a function call and that **state is a snapshot**, not a live variable.",
      "The batching and updater-function follow-ups separate people who use hooks from people who understand them.",
    ],
    idea: [
      "A React component is a **function**. Every time React renders it, the function runs again from the top. Local variables vanish; `useState` is how a value survives between those runs.",
      "Inside one render, `count` is a **constant**. `setCount(count + 1)` does not change it. It tells React: *render again, and next time give me this new value*. That is why reading `count` straight after setting it still shows the old value.",
      "React **batches** updates from one event, so three calls cause one re-render. With `setCount(count + 1)` all three use the same snapshot. With `setCount(c => c + 1)` each update receives the result of the previous one.",
    ],
    terms: [
      { t: 'Snapshot', d: 'The values of props and state for one particular render. They never change during that render.' },
      { t: 'Batching', d: 'React groups several state updates from one event into a single re-render.' },
      { t: 'Updater function', d: 'Pass a function to the setter: it receives the latest queued state and returns the next one.' },
      { t: 'Re-render', d: 'React calls your component function again. It does not mean the DOM changed.' },
    ],
    steps: [
      { t: 'First render', d: 'React calls the component. `useState(0)` returns `[0, setCount]` and remembers the slot.' },
      { t: 'Event fires', d: 'A click handler calls `setCount(...)`. React queues the update and does not run the component yet.' },
      { t: 'React renders again', d: 'After the handler finishes, React re-runs the component. `useState` now returns the queued value.' },
      { t: 'React updates the DOM', d: 'It compares the new output with the old and changes only what differs.' },
    ],
    use: [
      'Use the **updater form** whenever the next state depends on the previous one: counters, toggles, appending to a list.',
      'Keep state **minimal**: store the source value and compute everything else (totals, filtered lists) during render.',
      '**Never mutate** state (`list.push(x)`). Create a new array or object so React sees a change.',
      'Split unrelated values into **separate** `useState` calls; group values that always change together.',
    ],
    watch: [
      '`setX(x + 1)` repeated in one handler adds only one. Use `setX(x => x + 1)`.',
      'Logging state right after `setX` prints the **old** value. That is the snapshot, not a bug.',
      'Setting state to the **same value** (compared with `Object.is`) skips the re-render. Mutating an object and setting it again does nothing for the same reason.',
    ],
    code: { title: 'Snapshot vs updater', lang: 'jsx', src: `function Counter() {
  const [count, setCount] = useState(0);

  function addThreeWrong() {
    setCount(count + 1);   // count is 0 in this snapshot
    setCount(count + 1);   // still 0
    setCount(count + 1);   // still 0  -> result: 1
  }

  function addThreeRight() {
    setCount((c) => c + 1);  // 0 -> 1
    setCount((c) => c + 1);  // 1 -> 2
    setCount((c) => c + 1);  // 2 -> 3  -> result: 3
  }

  return <button onClick={addThreeRight}>{count}</button>;
}` },
    followUps: [
      { q: 'Why can I not just mutate state, like items.push(x)?', a: 'React decides whether to re-render by comparing the new value to the old with `Object.is`. A mutated array is the **same reference**, so React sees no change and skips the update. Always create a new array: `setItems([...items, x])`.' },
      { q: 'Is setState synchronous or asynchronous?', a: 'Neither word is exact. The setter returns immediately, but the **new value only appears on the next render**. React also batches updates, including inside timeouts and promises since React 18.' },
      { q: 'When would I use lazy initial state?', a: 'When the first value is expensive to compute, pass a function: `useState(() => readFromStorage())`. React runs it **once**, on the first render, instead of on every render.' },
    ],
    tryIt: [
      'Press **Add 3 (wrong)** and read the result. It adds **1**, because every call used the same snapshot.',
      'Press **Add 3 (updater)**. It adds **3**: each update received the previous result.',
      'Watch the **render count**. Three updates in one click still cause **one** render: that is batching.',
    ],
    quiz: {
      q: 'count is 0. A handler runs setCount(count + 1) three times. What is count after the next render?',
      options: ['3', '1', '0', 'It throws an error'],
      answer: 1,
      why: 'All three calls read the same snapshot where count is 0, so each one queues "set to 1". With setCount(c => c + 1) the result would be 3.',
    },
  },

  /* ───────────────────────── 2 ───────────────────────── */
  {
    id: 'how-react-renders', n: 2, cat: 'state', icon: '🧬', title: 'How React renders: virtual DOM, reconciliation and keys',
    tagline: 'React re-runs your components, compares the new output with the old, and changes only the DOM nodes that differ. Keys tell it which item is which.',
    question: 'How does React update the UI? What is the virtual DOM, and why do lists need keys?',
    say: "“When state changes, React re-runs the component to produce a new tree of elements, which is the virtual DOM: plain JavaScript objects describing the UI. It compares that tree with the previous one, which is called reconciliation, and applies the smallest set of real DOM changes. For lists, React matches children by key. A stable key like an id lets it keep the right item, with its DOM node and its state, when the list is reordered or an item is inserted. Using the array index as the key breaks that, because the identity follows the position instead of the item.”",
    why: [
      "It tests whether you see React as **a function from state to UI** with an efficient diff, rather than magic.",
      "The **keys** question is a favourite because the bug (state jumping to the wrong row) is subtle and common.",
    ],
    idea: [
      "JSX compiles to calls that create **elements**: small objects like `{ type: 'li', props: { ... } }`. A tree of them is the **virtual DOM**. Making it is cheap; touching the real DOM is the expensive part.",
      "After a render React **diffs** the new tree against the old (reconciliation). Two rules drive it: elements of a **different type** are replaced entirely, and elements of the **same type** are updated in place, keeping their state.",
      "In a list React needs to know which child is which. The **key** is the identity. Same key means the same item, so its DOM node and local state are kept and moved. A different key means a new item.",
    ],
    terms: [
      { t: 'Virtual DOM', d: 'A lightweight JavaScript description of the UI that React builds on every render.' },
      { t: 'Reconciliation', d: 'The diff between the previous and new element trees that decides what to change.' },
      { t: 'Key', d: 'A stable, unique id among siblings that tells React which item is which.' },
      { t: 'Commit', d: 'The step where React applies the computed changes to the real DOM.' },
    ],
    steps: [
      { t: 'Trigger', d: 'State, props or context change, or the parent re-rendered.' },
      { t: 'Render', d: 'React calls your component functions to build the new element tree. This is pure: no DOM work yet.' },
      { t: 'Diff', d: 'It compares new and old trees: same type means update, different type means replace, children are matched by key.' },
      { t: 'Commit', d: 'React applies only the differences to the DOM, then runs effects.' },
    ],
    use: [
      'Use a **stable unique id** from your data as the key: database id, slug, uuid created when the item is created.',
      'Keys only need to be unique **among siblings**, not across the whole app.',
      'To deliberately **reset** a component, change its key: `<Form key={userId} />` throws away old state.',
    ],
    watch: [
      '**Index keys** are fine for static lists that never reorder, insert or delete. Otherwise state sticks to the position and appears on the wrong item.',
      '**Never generate keys during render** (`key={Math.random()}`): every render creates new identities and remounts everything.',
      'Defining a component **inside** another component makes a new type on every render, so React remounts it and loses its state.',
    ],
    code: { title: 'Keys decide identity', lang: 'jsx', src: `// Index key: identity follows the POSITION. Insert at the top and
// every row now has a different key -> typed text lands on the wrong row.
{todos.map((t, i) => <Row key={i} todo={t} />)}

// Stable id: identity follows the ITEM. Rows keep their own state.
{todos.map((t) => <Row key={t.id} todo={t} />)}

// Reset a component by changing its key
<ProfileForm key={user.id} user={user} />` },
    followUps: [
      { q: 'Is the virtual DOM what makes React fast?', a: 'Not by itself. Diffing has a cost too. The benefit is that you describe the UI as a function of state and React works out a **minimal set of DOM changes**, which is easier and usually fast enough. Performance work still means avoiding needless renders.' },
      { q: 'What is React Fiber?', a: 'The rewrite of the reconciler (React 16) that splits rendering into small **units of work** that can be paused, resumed and prioritised. It is what makes concurrent features such as `useTransition` possible.' },
      { q: 'Does a re-render mean the DOM is updated?', a: 'No. Rendering calls your function and produces elements. If the result matches the previous one, **nothing in the DOM changes**. Re-renders are cheap; commits are what touch the page.' },
    ],
    tryIt: [
      'Type different text into each row, then press **Add item at top** with **key = index**. The text now sits in the **wrong rows**.',
      'Reset, switch to **key = id**, type again and add an item at the top. Each row keeps **its own text**.',
      'Watch the **DOM nodes created** counter: with ids only the new row is created; with indexes React reuses nodes but shifts their state.',
    ],
    quiz: {
      q: 'A list of inputs uses key={index}. You insert a new item at the top. What goes wrong?',
      options: ['Nothing, keys are optional', 'React crashes', 'Typed input text stays at the same positions, so it appears on the wrong items', 'The list stops re-rendering'],
      answer: 2,
      why: 'With index keys the key follows the position. Row 0 is still row 0, so its DOM node and state stay there while the data shifts down.',
    },
  },

  /* ───────────────────────── 3 ───────────────────────── */
  {
    id: 'useeffect', n: 3, cat: 'hooks', icon: '🔄', title: 'useEffect: synchronise with the outside world',
    tagline: 'Run code after render to keep something outside React (a fetch, a subscription, the document title) in step with your state.',
    question: 'What is useEffect? How does the dependency array work and when does cleanup run?',
    say: "“useEffect lets a component synchronise with something outside React after it renders, such as fetching data, adding an event listener or setting a timer. React runs the effect after the render is committed. The dependency array lists the reactive values the effect uses: the effect re-runs only when one of them changed. An empty array means run once after mount, and no array means after every render. If the effect returns a function, that is cleanup: React runs it before the next run of the effect and when the component unmounts, which is how I remove listeners, cancel timers and ignore stale responses.”",
    why: [
      "Misusing `useEffect` is the **top source of React bugs**: infinite loops, stale data and race conditions. Interviewers use it to check how you think about render versus side effects.",
      "A strong answer also says **when not to use it**: derived data and event handlers do not need an effect.",
    ],
    idea: [
      "Rendering must be **pure**: the same props and state give the same output, with no fetching or timers inside. Anything else is a **side effect** and belongs in an effect or an event handler.",
      "An effect is **synchronisation**: *keep this outside thing matching these values*. The dependency array is the list of values it depends on. Change one and React cleans up the old effect and runs it again with the new values.",
      "**Cleanup** undoes what the effect did. When `query` changes, React runs the previous cleanup, then the new effect. That is how you cancel the old request instead of letting it overwrite newer data.",
    ],
    terms: [
      { t: 'Side effect', d: 'Anything that reaches outside the render: network, timers, subscriptions, the DOM.' },
      { t: 'Dependency array', d: 'The values the effect reads. React compares them after each render to decide whether to re-run.' },
      { t: 'Cleanup function', d: 'The function an effect returns. It runs before the next effect and on unmount.' },
      { t: 'Race condition', d: 'An older request finishing after a newer one and overwriting its result.' },
    ],
    steps: [
      { t: 'Render', d: 'React renders the component and commits the DOM changes.' },
      { t: 'Compare dependencies', d: 'React checks each value in the array against the previous render with `Object.is`.' },
      { t: 'Cleanup', d: 'If any changed, React first runs the previous effect\'s cleanup function.' },
      { t: 'Run effect', d: 'Then it runs the effect with the latest values. On unmount only the cleanup runs.' },
    ],
    use: [
      '**Fetching on mount or when an id changes**, with a cleanup that ignores stale responses or aborts the request.',
      '**Subscriptions**: `addEventListener`, WebSocket, `setInterval`, always with matching cleanup.',
      'Syncing to non-React code: the document title, a chart library, `localStorage`.',
      'Prefer a data library (React Query, SWR) for fetching: it handles caching, retries and races for you.',
    ],
    watch: [
      '**Missing dependencies** cause stale closures: the effect keeps using an old value. Trust the `exhaustive-deps` lint rule.',
      'Objects, arrays and functions created in render are **new every time**, so putting them in the array re-runs the effect each render.',
      '**Do not use an effect for derived state** (`useEffect(() => setTotal(a + b))`). Just compute `a + b` during render.',
      'In development **Strict Mode runs effects twice** to expose missing cleanup. That is intentional.',
    ],
    code: { title: 'Fetch with cleanup and the right dependencies', lang: 'jsx', src: `useEffect(() => {
  let ignore = false;                      // guards against races
  setLoading(true);

  fetch('/api/search?q=' + query)
    .then((r) => r.json())
    .then((data) => { if (!ignore) { setResults(data); setLoading(false); } });

  return () => { ignore = true; };         // cleanup: runs before the next effect
}, [query]);                               // re-run only when query changes

// timer with cleanup
useEffect(() => {
  const id = setInterval(tick, 1000);
  return () => clearInterval(id);
}, []);                                     // once, on mount` },
    followUps: [
      { q: 'What is the difference between [], no array, and [x]?', a: '`[]` runs once after the first render (and cleans up on unmount). **No array** runs after **every** render. `[x]` runs after the first render and again whenever `x` changed.' },
      { q: 'How do you avoid a race condition when fetching?', a: 'Use cleanup. Set an `ignore` flag (or call `controller.abort()` on an `AbortController`) in the cleanup so a slow, older response cannot update state after a newer request started.' },
      { q: 'useEffect versus useLayoutEffect?', a: '`useEffect` runs **after the browser paints**. `useLayoutEffect` runs **before paint**, synchronously after DOM changes, so use it only when you must measure or adjust layout without a visible flicker.' },
    ],
    tryIt: [
      'Pick **deps = [query]** and type in the search box. The log shows **cleanup, then effect** for each change.',
      'Switch to **deps = []** and type again. The effect runs **once**: the results go stale because the query is not a dependency.',
      'Switch to **no array** and click **Re-render**. The effect runs **after every render**, even for unrelated state.',
    ],
    quiz: {
      q: 'When does the cleanup function returned from an effect run?',
      options: ['Only when the component unmounts', 'Before the effect runs again and when the component unmounts', 'Immediately after the effect runs', 'Only in development'],
      answer: 1,
      why: 'React cleans up the previous effect before running the next one (when dependencies change) and once more on unmount.',
    },
  },

  /* ───────────────────────── 4 ───────────────────────── */
  {
    id: 'useref', n: 4, cat: 'hooks', icon: '📌', title: 'useRef: values and DOM nodes that do not re-render',
    tagline: 'A box that survives re-renders. Changing it does not trigger one.',
    question: 'What is useRef used for, and how is it different from useState?',
    say: "“useRef returns a mutable object with a current property that React keeps for the whole life of the component. Unlike state, changing ref.current does not cause a re-render. I use it for two things: holding a DOM node, for example to focus an input, and storing a value that must persist between renders but does not affect what is on screen, such as a timer id or the previous value. If the screen should change when the value changes, it belongs in state, not a ref.”",
    why: [
      "It checks you understand **what causes a render** and that not every value belongs in state.",
      "It is also the standard fix for **stale closures** in timers and listeners.",
    ],
    idea: [
      "`useRef(initial)` returns the **same object** on every render: `{ current: initial }`. React never resets it, and writing to `current` does **not** schedule a render.",
      "That makes it an **escape hatch** for things outside the render flow: a DOM element, a timer id, a WebSocket, the previous prop value, a flag like `isMounted`.",
      "Rule of thumb: **read or write refs in event handlers and effects, not during render**. If a value drives the UI, use state.",
    ],
    terms: [
      { t: 'ref.current', d: 'The mutable slot inside the ref object. Writing to it never triggers a render.' },
      { t: 'DOM ref', d: 'Pass `ref={myRef}` to an element and React sets `current` to the DOM node.' },
      { t: 'Escape hatch', d: 'A way to step outside React\'s render model for things React does not manage.' },
      { t: 'Stale closure', d: 'A callback that captured an old value; a ref always holds the latest one.' },
    ],
    steps: [
      { t: 'First render', d: '`useRef(0)` creates `{ current: 0 }` and React stores it.' },
      { t: 'Later renders', d: 'The hook returns the **same object**, so values written earlier are still there.' },
      { t: 'You write to it', d: '`ref.current = 5` in a handler. React is not notified, so nothing re-renders.' },
      { t: 'You read it', d: 'Anywhere later (handler, effect, timer) you get the latest value, not a snapshot.' },
    ],
    use: [
      '**Focus, scroll, measure** a DOM element: `inputRef.current.focus()`.',
      'Store **timer ids**, abort controllers and other handles you need to clear later.',
      'Keep the **previous value** of a prop or state for comparison.',
      'Read the latest state inside a long-lived callback (an interval) without re-subscribing.',
    ],
    watch: [
      '**Do not put UI-driving data in a ref.** Changing it will not update the screen.',
      'Avoid **reading `ref.current` during render** for anything that should stay consistent: it is not part of the snapshot.',
      'A ref to a DOM node is `null` until the element mounts: use it in effects and handlers, not during the first render.',
    ],
    code: { title: 'DOM ref and a value that does not render', lang: 'jsx', src: `function Search() {
  const inputRef = useRef(null);      // DOM node
  const timerRef = useRef(null);      // timer id
  const keystrokes = useRef(0);       // counter that never renders

  function onChange(e) {
    keystrokes.current += 1;          // no re-render
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => search(e.target.value), 300);  // debounce
  }

  return (
    <>
      <input ref={inputRef} onChange={onChange} />
      <button onClick={() => inputRef.current.focus()}>Focus</button>
    </>
  );
}` },
    followUps: [
      { q: 'Why does updating a ref not re-render?', a: 'A ref is a plain mutable object. React only re-renders when **state, props or context** change, or a parent re-renders. Nothing watches `ref.current`.' },
      { q: 'How do refs fix a stale closure in setInterval?', a: 'Copy the latest value into a ref each render (`latest.current = value`) and read `latest.current` inside the interval callback. The callback is created once but always sees the **current** value.' },
      { q: 'What is forwardRef?', a: 'It lets a component pass a ref it receives down to a DOM element inside it, so a parent can focus or measure that element. In React 19, `ref` can be passed as a normal prop.' },
    ],
    tryIt: [
      'Click **Bump ref** several times. The ref value inside the box changes but the **render count stays put**.',
      'Click **Bump state**. The render count goes up **and** the screen updates.',
      'Click **Show ref value**: the screen only catches up to the ref after a render. That is why refs must not drive the UI.',
    ],
    quiz: {
      q: 'You store a counter in useRef and increment it on click. What happens on screen?',
      options: ['The UI updates immediately', 'Nothing changes until something else causes a re-render', 'React throws a warning', 'The ref resets to its initial value'],
      answer: 1,
      why: 'Writing to ref.current does not trigger a render. The new value exists, but the UI only reflects it after some other update re-renders the component.',
    },
  },

  /* ───────────────────────── 5 ───────────────────────── */
  {
    id: 'context', n: 5, cat: 'shared', icon: '📡', title: 'Context API: share state without prop drilling',
    tagline: 'Put a value above a group of components and let any of them read it directly. Every consumer re-renders when it changes.',
    question: 'What is the Context API? What problem does it solve and what are its downsides?',
    say: "“Context lets a parent make a value available to every component below it without passing props through each level, which is called prop drilling. You create a context, wrap part of the tree in its Provider with a value, and read it anywhere below with useContext. It is great for values that change rarely, like theme, locale or the logged-in user. The downside is that when the Provider's value changes, every component that reads that context re-renders, and context has no built-in selectors. So for fast-changing or large shared state I split contexts, memoise the value, or use a state library.”",
    why: [
      "It is one of the most common React questions, and it comes **paired with Redux**: interviewers want to hear when you reach for each.",
      "Knowing the **re-render cost** shows you have used context in a real app, not just read the docs.",
    ],
    idea: [
      "**Prop drilling** is passing a prop through components that do not use it just to reach a deep child. Context removes the middle layers: `createContext`, wrap with `<Ctx.Provider value={...}>`, read with `useContext(Ctx)`.",
      "Context is a **transport**, not a state manager. The state itself still lives in `useState` or `useReducer` inside the provider component.",
      "When the `value` changes, React re-renders **every consumer** of that context, even if it only uses one field. Passing a fresh object literal as `value` changes it on every provider render.",
    ],
    terms: [
      { t: 'Prop drilling', d: 'Threading props through many layers that do not need them.' },
      { t: 'Provider', d: 'The component that supplies the context value to everything below it.' },
      { t: 'Consumer', d: 'Any component that calls `useContext` for that context.' },
      { t: 'Context split', d: 'Several small contexts (for example data and actions) so a change re-renders fewer consumers.' },
    ],
    steps: [
      { t: 'Create', d: '`const ThemeCtx = createContext(defaultValue)`.' },
      { t: 'Provide', d: 'Wrap a subtree: `<ThemeCtx.Provider value={theme}>`. State lives in this provider component.' },
      { t: 'Consume', d: 'Any descendant calls `useContext(ThemeCtx)` and gets the current value.' },
      { t: 'Update', d: 'When `value` changes, React re-renders every consumer below, skipping the components in between.' },
    ],
    use: [
      '**Low-frequency, app-wide values**: theme, locale, auth user, feature flags.',
      'Wrap it in a **custom hook** (`useAuth()`) that also throws a helpful error outside the provider.',
      '**Memoise the value** (`useMemo`) so the provider re-rendering does not needlessly re-render consumers.',
      '**Split contexts** by update frequency, for example `UserStateCtx` and `UserActionsCtx`.',
    ],
    watch: [
      '`value={{ user, setUser }}` creates a **new object every render**, so all consumers re-render each time.',
      'Context is **not a performance tool** and has no selectors: a consumer cannot subscribe to just one field.',
      'Do not put **fast-changing state** (mouse position, form keystrokes, timers) in one big context.',
    ],
    code: { title: 'Context with a custom hook and a memoised value', lang: 'jsx', src: `const AuthCtx = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const value = useMemo(() => ({ user, login: setUser, logout: () => setUser(null) }), [user]);
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthCtx);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}

// any component below:
const { user, logout } = useAuth();` },
    followUps: [
      { q: 'Does context replace Redux?', a: 'For small to medium apps with low-frequency shared state, often yes. Redux (and Zustand) add **selectors**, devtools, middleware and a strict update flow, which matter when many components share **large or frequently changing** state.' },
      { q: 'Why do all consumers re-render, even if they use one field?', a: '`useContext` subscribes to the **whole value**. React compares the new value to the old with `Object.is`; if different, every consumer re-renders. Splitting contexts or using a store with selectors narrows it.' },
      { q: 'Where do I put the provider?', a: 'As **low** as possible while still above all consumers. A provider at the app root re-renders more than one scoped to the feature that needs it.' },
    ],
    tryIt: [
      'Click **Change theme**. Only the components that **read the theme** re-render, not the whole tree.',
      'Turn on **One big context** and click **Increment counter**: the theme-only consumers re-render too, which is the cost.',
      'Turn on **Split contexts** and try again: the unrelated consumers stay quiet.',
    ],
    quiz: {
      q: 'A Provider passes value={{ a, b }} (a new object each render). What is the effect?',
      options: ['Consumers only re-render when a or b changes', 'Every consumer re-renders whenever the provider re-renders', 'The context stops working', 'Nothing, React deep-compares the value'],
      answer: 1,
      why: 'React compares the context value by reference. A new object literal on every render counts as changed, so all consumers re-render. Memoise it with useMemo.',
    },
  },

  /* ───────────────────────── 6 ───────────────────────── */
  {
    id: 'usereducer', n: 6, cat: 'shared', icon: '🧮', title: 'useReducer: state changes as named actions',
    tagline: 'Put all the ways state can change in one pure function, and describe each change as an action.',
    question: 'When would you use useReducer instead of useState?',
    say: "“useReducer is for state with several related fields or many ways to change. Instead of scattering setState calls, I write one pure reducer function that takes the current state and an action and returns the next state, and components just dispatch actions like add_item or remove_item. That keeps the update logic in one place, makes it easy to test and to log, and helps when the next state depends on several fields. For a single boolean or counter, useState is simpler. A reducer is also the pattern behind Redux, and combining useReducer with Context is a built-in way to share state.”",
    why: [
      "It checks that you can **structure state logic**, not just call hooks. It leads naturally into Redux.",
      "Interviewers like candidates who can say **why** a reducer is easier to test: it is a pure function.",
    ],
    idea: [
      "A **reducer** is `(state, action) => newState`. It must be **pure**: no fetching, no mutation, no random numbers. Given the same inputs it always returns the same result.",
      "Components do not change state directly. They `dispatch({ type: 'add', item })`. React calls the reducer and re-renders with the result.",
      "Because every change is a named action, you get a **readable history**, easy debugging and a single place to fix a bug.",
    ],
    terms: [
      { t: 'Reducer', d: 'A pure function: current state plus an action in, next state out.' },
      { t: 'Action', d: 'A small object describing what happened, usually `{ type, ...payload }`.' },
      { t: 'dispatch', d: 'The function you call to send an action to the reducer.' },
      { t: 'Pure function', d: 'Same inputs always give the same output and nothing outside is changed.' },
    ],
    steps: [
      { t: 'Define state and actions', d: 'Decide the shape of state and the verbs: add, remove, change quantity, clear.' },
      { t: 'Write the reducer', d: 'A `switch` on `action.type` that returns a **new** object or array each time.' },
      { t: 'Call useReducer', d: '`const [state, dispatch] = useReducer(reducer, initialState)`.' },
      { t: 'Dispatch', d: 'Event handlers call `dispatch({ type: ... })`. React runs the reducer and re-renders.' },
    ],
    use: [
      'State with **multiple related fields** (a cart, a form, a wizard).',
      'When **many events** change the same state in different ways.',
      'When you want **unit-testable** logic: test the reducer without rendering anything.',
      'Combine with **Context** to share `state` and `dispatch` to a subtree.',
    ],
    watch: [
      'The reducer must **never mutate** state or do side effects. Return new objects.',
      'Overkill for a **single value**: `useState` is simpler.',
      'Keep action types **specific** (`cart/added`), not generic `SET_STATE`, or you lose the benefit.',
    ],
    code: { title: 'Cart reducer', lang: 'jsx', src: `function cartReducer(state, action) {
  switch (action.type) {
    case 'added': {
      const found = state.find((i) => i.id === action.id);
      return found
        ? state.map((i) => (i.id === action.id ? { ...i, qty: i.qty + 1 } : i))
        : [...state, { id: action.id, name: action.name, qty: 1 }];
    }
    case 'removed':
      return state.filter((i) => i.id !== action.id);
    case 'cleared':
      return [];
    default:
      throw new Error('Unknown action: ' + action.type);
  }
}

const [cart, dispatch] = useReducer(cartReducer, []);
dispatch({ type: 'added', id: 7, name: 'Keyboard' });` },
    followUps: [
      { q: 'How is useReducer related to Redux?', a: 'Same idea: state, actions and a reducer. Redux adds a **global store** outside React, middleware, devtools and selectors. `useReducer` keeps the state **inside one component** (or shares it through Context).' },
      { q: 'Why must reducers be pure?', a: 'React may call them more than once (Strict Mode does) and relies on the result being predictable. Impure reducers cause duplicated side effects and make time-travel debugging impossible.' },
      { q: 'Where do async calls go?', a: 'Not in the reducer. Run the request in an event handler or effect, then **dispatch** the result: `dispatch({ type: "loaded", data })`.' },
    ],
    tryIt: [
      'Add a few items and watch the **action log**: every change is a named action.',
      'Press **Replay** to rebuild the cart from the action log alone. That is why reducers are easy to debug.',
      'Press **Remove** on an item and read the action that was dispatched.',
    ],
    quiz: {
      q: 'Which of these is allowed inside a reducer?',
      options: ['Calling fetch', 'Mutating the state array with push', 'Returning a new array built from the old one', 'Reading Math.random() for an id'],
      answer: 2,
      why: 'Reducers must be pure: no side effects, no mutation, no randomness. Return a new value computed from state and the action.',
    },
  },

  /* ───────────────────────── 7 ───────────────────────── */
  {
    id: 'redux-zustand', n: 7, cat: 'shared', icon: '🏪', title: 'Redux, Zustand and Context: which one, when?',
    tagline: 'Context passes a value down. Redux and Zustand keep state in a store that components subscribe to, re-rendering only the ones whose slice changed.',
    question: 'When would you use Redux? How is it different from Context, and what about Zustand?',
    say: "“I start with local state, lift it up when two components need it, and use Context for low-frequency values like theme or the current user. I reach for a store like Redux Toolkit or Zustand when many components share large or fast-changing state, when I need selectors so a component only re-renders for the slice it reads, when updates come from many places, or when I want devtools and time-travel debugging. Redux gives a strict structure with actions, reducers, middleware and great tooling, at the cost of more code. Zustand is a tiny store with almost no boilerplate. For server data I use React Query rather than putting it in either.”",
    why: [
      "It was **asked in a real Deloitte interview**. It tests judgement: can you pick the simplest tool that works, and justify it?",
      "The best answers include **what you would not put in Redux** (server cache, form state, local UI state).",
    ],
    idea: [
      "**Context** is a delivery mechanism: any change to the value re-renders every consumer. **A store** lives outside React; components subscribe with a **selector** (`useStore(s => s.count)`) and re-render **only when that selected value changes**.",
      "**Redux Toolkit**: one global store, state changes only through dispatched actions handled by reducers (`createSlice`), plus middleware (thunks, listeners), devtools and a big ecosystem. Predictable, but more ceremony.",
      "**Zustand**: a store is just a hook created with `create`. Actions are plain functions in the store. Minimal code, selectors built in, no provider needed. Less enforced structure.",
      "**Server state** (data from an API) is different again: use **React Query / SWR / RTK Query** for caching, refetching and loading states instead of copying API data into a global store.",
    ],
    terms: [
      { t: 'Store', d: 'An object holding state outside the component tree, which components can read and subscribe to.' },
      { t: 'Selector', d: 'A function that picks the slice of state a component needs; it re-renders only if that slice changes.' },
      { t: 'Redux Toolkit', d: 'The official, batteries-included way to write Redux: slices, immutable updates with Immer, thunks.' },
      { t: 'Server state', d: 'Data owned by a backend and cached on the client. Best handled by React Query or SWR.' },
    ],
    steps: [
      { t: 'Start local', d: '`useState` in the component that needs the value.' },
      { t: 'Lift up', d: 'If a sibling needs it, move the state to the nearest common parent.' },
      { t: 'Context for the rare', d: 'Theme, locale, auth: values that change rarely and are read in many places.' },
      { t: 'Store for the heavy', d: 'Large, frequently updated or widely shared state goes into Redux Toolkit or Zustand with selectors.' },
    ],
    use: [
      '**Redux Toolkit:** big teams, complex flows, strict conventions, audit trails, middleware, heavy devtools use.',
      '**Zustand:** small to mid apps that want a store without boilerplate, or a few global pieces of client state.',
      '**Context + useReducer:** moderate shared state that changes infrequently.',
      '**React Query / SWR:** anything fetched from an API.',
    ],
    watch: [
      '**Do not** put everything in Redux: local UI state (an open dropdown) and form fields rarely belong there.',
      'Do not **copy API data into a store** and then hand-write loading, caching and refetch logic.',
      'Without **selectors**, a store subscriber re-renders on every change just like context. Always select narrowly.',
      '"We use Redux" is not an answer. Say **why**: shared across many screens, selectors, devtools, predictable updates.',
    ],
    code: { title: 'The same counter in three tools', lang: 'jsx', src: `// Context: every consumer re-renders when the value changes
const Ctx = createContext();
const { count } = useContext(Ctx);

// Redux Toolkit
const slice = createSlice({
  name: 'counter', initialState: { count: 0 },
  reducers: { increment: (s) => { s.count += 1; } },   // Immer allows this
});
const count = useSelector((s) => s.counter.count);
dispatch(slice.actions.increment());

// Zustand
const useStore = create((set) => ({ count: 0, inc: () => set((s) => ({ count: s.count + 1 })) }));
const count = useStore((s) => s.count);   // re-renders only when count changes
const inc = useStore((s) => s.inc);` },
    followUps: [
      { q: 'Why Redux Toolkit and not plain Redux?', a: 'Plain Redux needs a lot of boilerplate: action types, creators, switch reducers, manual immutability. **RTK** adds `configureStore`, `createSlice` (with Immer, so you can write "mutating" code safely) and thunks, and is the officially recommended way.' },
      { q: 'What is wrong with putting server data in Redux?', a: 'You must hand-write loading, error, caching, deduplication and refetching. **React Query / RTK Query** do all that and keep server state separate from client state.' },
      { q: 'How do selectors prevent re-renders?', a: 'The store notifies subscribers on every change, but each subscriber runs its selector and compares the result to the previous one. If the selected value is **unchanged**, that component does not re-render.' },
    ],
    tryIt: [
      'Click **+1 to count** in **Context** mode: every consumer, including the ones that only read the name, re-renders.',
      'Switch to **Store (selectors)** and repeat: only the component that reads `count` re-renders.',
      'Use **Which one should I use?** to pick the size of app and update frequency and read the recommendation.',
    ],
    quiz: {
      q: 'What is the main technical advantage of a store with selectors (Redux, Zustand) over plain Context?',
      options: ['Stores are faster at running JavaScript', 'A component re-renders only when the slice it selects changes', 'Context cannot hold objects', 'Stores do not need React'],
      answer: 1,
      why: 'Context re-renders every consumer when its value changes. A selector lets each component subscribe to just the piece it uses.',
    },
  },

  /* ───────────────────────── 8 ───────────────────────── */
  {
    id: 'usememo', n: 8, cat: 'perf', icon: '🧠', title: 'useMemo: cache a calculation between renders',
    tagline: 'Remember the result of an expensive calculation and recompute it only when its inputs change.',
    question: 'What does useMemo do and when should you use it?',
    say: "“useMemo caches the result of a calculation between renders. You give it a function and a dependency array, and React reruns the function only when a dependency changed; otherwise it returns the cached value. I use it for genuinely expensive work like filtering or sorting a big list, and to keep an object or array reference stable when it is passed to a memoised child or a dependency array. I don't wrap everything in it, because memoisation itself costs memory and comparisons. I measure first.”",
    why: [
      "It tests whether you know **why** components re-render and the difference between **doing less work** and **avoiding renders**.",
      "A senior answer includes **when not to use it**: premature memoisation is a code smell.",
    ],
    idea: [
      "Every render runs the component function again, including any heavy calculation inside it. If a parent re-renders for an unrelated reason, that calculation repeats for nothing.",
      "`useMemo(fn, deps)` stores the last result and the last deps. On the next render, if every dep is **unchanged** (`Object.is`), it returns the stored result and skips `fn`.",
      "Two uses: **skip expensive recalculation**, and **keep a stable reference** (object, array, function result) so `React.memo` children and effect dependencies do not see a \"new\" value each render.",
    ],
    terms: [
      { t: 'Memoisation', d: 'Caching a function\'s result for given inputs so repeated calls are free.' },
      { t: 'Dependency array', d: 'The values the calculation uses. If none changed, the cached result is reused.' },
      { t: 'Referential equality', d: 'Two values are "equal" for React if they are the same reference, not just the same contents.' },
      { t: 'Premature optimisation', d: 'Optimising before measuring, adding complexity for no real gain.' },
    ],
    steps: [
      { t: 'First render', d: 'React runs your function and stores the result with the dependency values.' },
      { t: 'Later render', d: 'React compares the dependencies to the stored ones.' },
      { t: 'Unchanged', d: 'It returns the cached result without calling your function.' },
      { t: 'Changed', d: 'It calls your function again and stores the new result and dependencies.' },
    ],
    use: [
      '**Expensive derived data**: filtering, sorting or aggregating thousands of items.',
      'Stable **object or array props** passed to a `React.memo` child.',
      'Stable values in **dependency arrays** of `useEffect`.',
      'Confirm with the **React Profiler** that it actually helps.',
    ],
    watch: [
      '**Do not memoise cheap calculations.** Comparing dependencies costs about as much as the work saved.',
      '`useMemo` is a **performance hint**, not a guarantee: React may discard the cache. Never rely on it for correctness.',
      'Missing dependencies give **stale results**. Keep the lint rule on.',
      'A memoised value passed to a **non-memoised child** saves nothing: the child re-renders anyway.',
    ],
    code: { title: 'Expensive filter, memoised', lang: 'jsx', src: `function ProductList({ products, query, theme }) {
  // Without useMemo this runs on EVERY render, even when only "theme" changed.
  const visible = useMemo(
    () => products.filter((p) => p.name.toLowerCase().includes(query.toLowerCase())),
    [products, query]            // recompute only if these change
  );

  // stable reference for a memoised child
  const style = useMemo(() => ({ color: theme === 'dark' ? '#fff' : '#000' }), [theme]);

  return <List items={visible} style={style} />;
}` },
    followUps: [
      { q: 'useMemo versus useCallback?', a: '`useMemo` caches a **value** (the result of calling a function). `useCallback(fn, deps)` caches the **function itself**. `useCallback(fn, deps)` is the same as `useMemo(() => fn, deps)`.' },
      { q: 'Is useMemo free?', a: 'No. It stores the previous result and dependencies and compares them every render. For cheap work that overhead is **larger than the saving**.' },
      { q: 'Does the React Compiler change this?', a: 'The React Compiler can **memoise automatically** at build time, so hand-written `useMemo` and `useCallback` become less necessary. Understanding them is still expected in interviews.' },
    ],
    tryIt: [
      'With **useMemo off**, click **Unrelated re-render**: the filter runs again every time (see **Calculations run**).',
      'Turn **useMemo on** and click it again: the count stays the same because the dependencies did not change.',
      'Type in the search box with useMemo on: the filter runs because **query** is a dependency.',
    ],
    quiz: {
      q: 'Which is the best reason to use useMemo?',
      options: ['Every calculation in a component should be memoised', 'To avoid repeating an expensive calculation when unrelated state changes', 'To make state updates synchronous', 'To replace useEffect'],
      answer: 1,
      why: 'useMemo pays off for expensive or reference-sensitive values when other state causes re-renders. It adds overhead, so do not use it everywhere.',
    },
  },

  /* ───────────────────────── 9 ───────────────────────── */
  {
    id: 'usecallback', n: 9, cat: 'perf', icon: '📞', title: 'useCallback and React.memo: stop pointless child renders',
    tagline: 'React.memo lets a child skip rendering when its props are unchanged. useCallback keeps a function prop the same reference so that works.',
    question: 'What is useCallback? How is it related to React.memo?',
    say: "“By default a child re-renders whenever its parent does. React.memo wraps a component so it re-renders only if its props changed, compared shallowly. The catch is that a function defined inside the parent is a new function on every render, so a memoised child that receives it sees a changed prop and re-renders anyway. useCallback returns the same function reference between renders as long as its dependencies are unchanged. React.memo and useCallback only help together, and only when the child is expensive enough to matter. Used alone, useCallback does nothing useful.”",
    why: [
      "A classic: **\"I added useCallback and nothing got faster\"**. The answer is that the child was not wrapped in `React.memo`.",
      "It tests your mental model of **props equality** and **referential identity**.",
    ],
    idea: [
      "When a parent renders, **all its children render**, even if their props are identical. `React.memo(Child)` adds a check: *if the props are shallow-equal to last time, skip this render*.",
      "But `onClick={() => ...}` creates a **new function on every render**. Functions are compared by reference, so `memo` sees a changed prop and re-renders. `useCallback(fn, deps)` returns the **same function** until a dependency changes, so the check passes.",
      "The pattern needs **both**: `memo` on the child and stable props (via `useCallback` / `useMemo` or by passing primitives).",
    ],
    terms: [
      { t: 'React.memo', d: 'Higher-order component that skips re-rendering when props are shallow-equal to the previous props.' },
      { t: 'useCallback', d: 'Returns a memoised function that keeps its identity until dependencies change.' },
      { t: 'Shallow comparison', d: 'Compares each prop with `Object.is`: primitives by value, objects and functions by reference.' },
      { t: 'Functional update', d: '`setX(x => ...)` lets a callback avoid depending on `x`, keeping it stable.' },
    ],
    steps: [
      { t: 'Parent renders', d: 'It creates its handler functions again. Without `useCallback` each is a new function.' },
      { t: 'memo checks props', d: '`React.memo` compares old and new props one by one.' },
      { t: 'Same reference?', d: 'With `useCallback` the function prop is identical, so the child render is skipped.' },
      { t: 'Different?', d: 'Without it the function differs, so the child re-renders even though nothing meaningful changed.' },
    ],
    use: [
      'Memoise a **child that is expensive to render** (big list rows, charts) and receives callbacks.',
      'Wrap a function that is a **dependency of `useEffect`** to avoid re-running the effect each render.',
      'Use **functional state updates** (`setX(x => x + 1)`) so callbacks do not depend on state and stay stable.',
    ],
    watch: [
      '`useCallback` **without** `React.memo` on the child (or another consumer that compares) gives **no benefit**.',
      'Passing a **new object or array** inline to a memoised child breaks it just like a new function.',
      '**Do not wrap every handler.** Cheap children re-render faster than the memoisation costs.',
      'Missing dependencies cause **stale closures**: the callback keeps using old values.',
    ],
    code: { title: 'memo + useCallback working together', lang: 'jsx', src: `const Row = React.memo(function Row({ item, onSelect }) {
  console.log('render row', item.id);
  return <li onClick={() => onSelect(item.id)}>{item.name}</li>;
});

function List({ items }) {
  const [selected, setSelected] = useState(null);
  const [count, setCount] = useState(0);

  // stable function: Row can skip rendering when "count" changes
  const handleSelect = useCallback((id) => setSelected(id), []);

  return (
    <>
      <button onClick={() => setCount((c) => c + 1)}>Unrelated: {count}</button>
      <ul>{items.map((it) => <Row key={it.id} item={it} onSelect={handleSelect} />)}</ul>
    </>
  );
}` },
    followUps: [
      { q: 'Why does a memoised child still re-render?', a: 'One of its props changed by reference: usually an inline function, object or array created during the parent\'s render. Stabilise it with `useCallback` / `useMemo`, or move it outside the component.' },
      { q: 'Does React.memo deep compare?', a: 'No, it is a **shallow** comparison. You can pass a custom comparison function as the second argument, but that is rarely worth it.' },
      { q: 'Is it bad to skip useCallback?', a: 'Not at all. Most handlers are passed to cheap elements and need no memoisation. Add it where **profiling** shows wasted renders of a heavy child.' },
    ],
    tryIt: [
      'With **memo off**, click **Unrelated re-render**: every child row re-renders (look at the **row render counts**).',
      'Turn **React.memo on but useCallback off**: the rows still re-render because the handler is a new function each time.',
      'Turn **both on**: the rows stop re-rendering when the parent updates for unrelated reasons.',
    ],
    quiz: {
      q: 'You wrap a handler in useCallback but the child still re-renders on every parent render. The most likely reason?',
      options: ['useCallback does not work with functions', 'The child is not wrapped in React.memo', 'The handler has too many lines', 'State is stored in a ref'],
      answer: 1,
      why: 'Without React.memo a child always re-renders with its parent. useCallback only keeps the prop stable; memo is what uses that stability.',
    },
  },

  /* ───────────────────────── 10 ───────────────────────── */
  {
    id: 'react-performance', n: 10, cat: 'perf', icon: '🚀', title: 'Making a slow React app fast: the order to try things',
    tagline: 'Measure first. Then fix the cause: move state down, split components, memoise last.',
    question: 'A React page feels slow. How do you find out why and what do you try first?',
    say: "“I measure before changing anything: the React DevTools Profiler to see which components re-render and why, and the browser performance panel for long tasks. Then I fix the biggest cause in this order. First, reduce what renders: move state down to the component that uses it so siblings stop re-rendering, and split big components. Second, do less work per render: virtualise long lists, avoid expensive calculations in render. Third, only then memoise with React.memo, useMemo and useCallback. Beyond that, code-split heavy routes, lazy load, and use useTransition or useDeferredValue to keep input responsive during heavy updates.”",
    why: [
      "It checks you have a **method**, not a bag of tricks. \"Wrap it in memo\" is the junior answer.",
      "Showing **state colocation** as step one is a strong signal of real experience.",
    ],
    idea: [
      "Slowness comes from two places: **too many renders** (components re-rendering for no reason) or **too much work** in a render (big lists, heavy maths).",
      "The cheapest fix for the first is **structure**: a state change re-renders the component that owns it and **all its children**. Put state as low as possible, or pass heavy parts as `children`, and the blast radius shrinks without any memoisation.",
      "Memoisation is the **last** tool: it adds code and bugs (stale deps) and only helps when props are stable. Measure with the **Profiler** before and after.",
    ],
    terms: [
      { t: 'State colocation', d: 'Keeping state in the lowest component that needs it so fewer components re-render.' },
      { t: 'Profiler', d: 'React DevTools tab that records renders, how long they took and what triggered them.' },
      { t: 'Virtualisation', d: 'Rendering only the rows visible on screen (react-window, TanStack Virtual).' },
      { t: 'useTransition', d: 'Marks a state update as non-urgent so React keeps the UI responsive while it renders.' },
    ],
    steps: [
      { t: 'Measure', d: 'Record with the React Profiler. Find components that render often or slowly, and why.' },
      { t: 'Reduce renders', d: 'Colocate state, split components, lift heavy static parts out, pass them as `children`.' },
      { t: 'Reduce work', d: 'Virtualise long lists, debounce input, move heavy computation out of render.' },
      { t: 'Memoise and defer', d: '`React.memo`, `useMemo`, `useCallback`, `useTransition`, code-splitting, only where it measurably helps.' },
    ],
    use: [
      '**Move state down** or extract the part that changes into its own component.',
      '**Virtualise** lists beyond a few hundred rows.',
      '**Lazy load** routes and heavy components with `React.lazy` and `Suspense`.',
      'Use **stable keys** and avoid creating components inside components.',
    ],
    watch: [
      '**Do not optimise without measuring.** Many "slow" pages are slow because of the network or images, not React.',
      '**Dev mode and Strict Mode** double-render on purpose, so measure a production build.',
      'Over-memoising adds **complexity and stale bugs** for little gain.',
      'Putting fast-changing state (typing, mouse) in **global state** re-renders far more than needed.',
    ],
    code: { title: 'State colocation beats memoisation', lang: 'jsx', src: `// Before: typing re-renders <ExpensiveTree /> on every keystroke
function Page() {
  const [text, setText] = useState('');
  return (<>
    <input value={text} onChange={(e) => setText(e.target.value)} />
    <ExpensiveTree />
  </>);
}

// After: the changing state lives in its own small component
function SearchBox() {
  const [text, setText] = useState('');
  return <input value={text} onChange={(e) => setText(e.target.value)} />;
}
function Page() {
  return (<>
    <SearchBox />
    <ExpensiveTree />   {/* no longer re-renders while typing */}
  </>);
}` },
    followUps: [
      { q: 'What does useTransition do?', a: 'It lets you mark an update as **non-urgent**. React keeps handling urgent updates (typing) immediately and renders the transition in the background, so heavy filtering does not freeze the input.' },
      { q: 'Why can a context change slow everything down?', a: 'Every consumer re-renders when the value changes. Split contexts, memoise the value, or use a store with selectors for state that changes often.' },
      { q: 'How do you find unnecessary re-renders?', a: 'In the **Profiler**, enable "record why each component rendered". Libraries such as why-did-you-render help in development too.' },
    ],
    tryIt: [
      'Type in the box with **State in parent**. The heavy panels **re-render on every keystroke** (see render counts).',
      'Switch to **State colocated** and type again: the heavy panels **stay at 1 render**.',
      'Turn on **memo the panels** with state in the parent: it also works, but needs extra code. Colocation was free.',
    ],
    quiz: {
      q: 'Which is usually the FIRST thing to try when a section re-renders too often?',
      options: ['Wrap everything in useMemo', 'Move the changing state down into the component that uses it', 'Switch to Redux', 'Disable Strict Mode'],
      answer: 1,
      why: 'State colocation shrinks the set of components affected by a change without adding memoisation code. Memoise only after measuring.',
    },
  },
];
