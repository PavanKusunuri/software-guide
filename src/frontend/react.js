/* React lessons 09-16. Same shape as js.js: the FIRST quiz option is the correct one. */
export const REACT = [
  {
    id: 'rendering', n: 9, cat: 'react', icon: '🌳', title: 'Rendering, reconciliation & keys',
    ask: 'Why does React need keys, and why is the index a bad one?',
    tagline: 'Rendering means calling your function. Changing the page is a separate step.',
    problem: "You add a row to the top of a list and the text a user typed jumps to the wrong row. The data is right; React matched the old rows to the new ones incorrectly.",
    idea: [
      "**Render** means React calls your component and gets back a description of the UI. **Reconciliation** compares it with the previous one. **Commit** applies only the differences to the page. A render does not always change the DOM.",
      "React compares by position and type. Same type in the same place: keep the element and its state. Different type: remove the old one and build a new one, which **loses state**.",
      "In lists, position is not enough, so you give a **key**: an identity that stays with the item. With the index as the key, inserting at the top tells React that row 0 is still row 0, and any state in it stays behind.",
    ],
    tryIt: ['With index keys, type a note next to “Milk”, then add an item on top. Where is your note?', 'Reset, switch to id keys and do the same.'],
    code: { title: 'Keys and identity', lang: 'jsx', src: `// Risky: identity changes when the order changes
{todos.map((t, i) => <Todo key={i} todo={t} />)}

// Good: identity follows the data
{todos.map((t) => <Todo key={t.id} todo={t} />)}

// Useful trick: a new key resets a component's state
<ProfileForm key={userId} userId={userId} />` },
    answer: "When state changes, React calls the component again and compares the new element tree with the old one. It then commits only the differences to the DOM. For lists, it uses keys to know which item is which. If I use the index and then insert, delete or sort, React links the old state to the wrong item, so inputs or animations end up on the wrong row. A stable id from the data fixes that. An index is only fine if the list never changes order and its items hold no state.",
    follow: [
      { q: 'What makes a component re-render?', a: 'Its own state changes, its parent renders, or a context it reads changes. A prop change is not a separate trigger; new props arrive because the parent rendered.' },
      { q: 'What about key={Math.random()}?', a: 'Every render gives new keys, so React destroys and rebuilds every row. You lose state and focus, and it is slow.' },
      { q: 'Is the virtual DOM faster than the DOM?', a: 'Not than well-written direct updates. It adds comparison work. The benefit is that you describe the UI and React works out a small set of changes.' },
    ],
    mistakes: ['Saying “render updates the DOM”. The commit does.', 'Defining a component inside another component. It is a new type each render, so its state is lost.', 'Creating ids during render instead of when the item is created.'],
    challenge: { q: 'Build a todo list: add, toggle and delete.', hint: 'Stable ids, new arrays instead of mutation, and a real form so Enter works.', lang: 'jsx', src: `import { useState } from 'react';

export default function TodoList() {
  const [todos, setTodos] = useState([]);
  const [text, setText] = useState('');

  const add = (e) => {
    e.preventDefault();
    const title = text.trim();
    if (!title) return;
    setTodos((prev) => [...prev, { id: crypto.randomUUID(), title, done: false }]);
    setText('');
  };
  const toggle = (id) =>
    setTodos((prev) => prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  const remove = (id) => setTodos((prev) => prev.filter((t) => t.id !== id));

  return (
    <form onSubmit={add}>
      <label>
        New todo <input value={text} onChange={(e) => setText(e.target.value)} />
      </label>
      <button>Add</button>
      <ul>
        {todos.map((t) => (
          <li key={t.id}>
            <label>
              <input type="checkbox" checked={t.done} onChange={() => toggle(t.id)} />
              {t.title}
            </label>
            <button type="button" onClick={() => remove(t.id)}>Delete {t.title}</button>
          </li>
        ))}
      </ul>
    </form>
  );
}`, note: 'Points interviewers notice: trimming empty input, labels, `type="button"` inside a form, and derived counts that are computed instead of stored.' },
    quiz: [
      { q: 'When is the array index safe as a key?', options: [['The list never reorders, inserts or deletes in the middle, and rows hold no state', 'Correct. Then position and identity are the same thing.'], ['Whenever the data has no id', 'Then create an id when the item is created.'], ['Always, React only needs a unique value', 'Unique is not enough. The key must stay with the same item.']] },
      { q: 'How do you reset a form when `userId` changes?', options: [['Give the form `key={userId}`', 'Correct. A new key means a new component with fresh state.'], ['Copy props into state in an effect', 'It works, but it shows old data for one render and is easy to break.'], ['Nothing, new props reset state', 'State survives prop changes. That is the reason for the bug.']] },
    ],
  },
  {
    id: 'state', n: 10, cat: 'react', icon: '📸', title: 'State, batching & stale values',
    ask: 'You call setCount(count + 1) three times. What is the result?',
    tagline: 'State is a snapshot. Inside one render, it never changes.',
    problem: "You call `setCount(count + 1)` three times and the count goes up by one. You log `count` straight after setting it and see the old value. Neither is a bug.",
    idea: [
      "Each render has its **own** `count`, fixed like a photo. `setCount` does not change that variable. It asks React for a **new render** with a new value.",
      "If `count` is 0, three calls to `setCount(count + 1)` all say “set it to 1”. The **updater** form, `setCount(c => c + 1)`, receives the latest queued value, so three calls add 3.",
      "React **batches** updates: many set calls in one event cause one render. Since React 18 this also applies in timers and promises.",
    ],
    tryIt: ['Press both “+3” buttons and compare.', 'Press “+1 after 1 s” three times quickly with the plain version. Then try the updater.', 'Watch the render count: three set calls, one render.'],
    code: { title: 'Snapshot vs updater', lang: 'jsx', src: `function handleClick() {
  setCount(count + 1);       // "set it to 1"
  setCount(count + 1);       // "set it to 1"
  console.log(count);        // still 0: this render's snapshot
}

function handleClickFixed() {
  setCount((c) => c + 1);    // 0 -> 1
  setCount((c) => c + 1);    // 1 -> 2
}

// Don't store what you can compute
const total = items.reduce((sum, i) => sum + i.price, 0);` },
    answer: "It goes up by one. State is a snapshot for each render, so all three calls read the same count and ask for the same value. React batches them into one render. If the new value depends on the old one, I use the updater form, which receives the latest queued value, so three calls add three. The same idea explains why logging state right after setting it shows the old value, and why timers can see stale state.",
    follow: [
      { q: 'When would you use useReducer?', a: 'When several values change together, or when the next state has real rules. The logic moves into one pure function that is easy to test.' },
      { q: 'What is the difference between state and a ref?', a: 'Both survive renders. Changing state causes a render; changing `ref.current` does not. Use refs for timer ids, DOM nodes and values that are not shown on screen.' },
      { q: 'What does flushSync do?', a: 'It forces React to update the DOM immediately, for example to scroll to a new item. It hurts performance, so it is rarely needed.' },
    ],
    mistakes: ['Saying “setState is async” and stopping there. The better answer is snapshots and batching.', 'Storing values you can derive, such as totals or filtered lists.', 'Mutating state and passing the same reference back.'],
    challenge: { q: 'Write a reducer that supports undo and redo.', hint: 'Keep `past`, `present` and `future`. A new change clears the future.', lang: 'js', src: `export const initial = (present) => ({ past: [], present, future: [] });

export function undoReducer(state, action) {
  const { past, present, future } = state;
  switch (action.type) {
    case 'set':
      if (Object.is(action.value, present)) return state;
      return { past: [...past, present], present: action.value, future: [] };
    case 'undo':
      if (past.length === 0) return state;
      return { past: past.slice(0, -1), present: past.at(-1), future: [present, ...future] };
    case 'redo':
      if (future.length === 0) return state;
      return { past: [...past, present], present: future[0], future: future.slice(1) };
    default:
      return state;
  }
}`, note: 'Follow-up to expect: history grows without limit. Cap `past`, or store changes instead of full copies.' },
    quiz: [
      { q: 'count is 0. You call `setCount(count + 1)` then `setCount(c => c + 1)`. Result?', options: [['2', 'Correct. The first sets 1, then the updater receives 1 and returns 2.'], ['1', 'The updater does not use the snapshot. It gets the queued value, 1.'], ['0 until the next click', 'React renders again once the handler finishes.']] },
      { q: 'You need a timer id that should not cause renders. Where does it go?', options: [['`useRef`', 'Correct. It survives renders and changing it does not trigger one.'], ['`useState`', 'It works, but causes a pointless render.'], ['A normal variable in the component', 'It is created again on every render, so the id is lost.']] },
    ],
  },
  {
    id: 'effects', n: 11, cat: 'react', icon: '🔌', title: 'useEffect, cleanup & races',
    ask: 'What is useEffect for, and when should you not use it?',
    tagline: 'Effects connect React to things outside React. Most other uses are mistakes.',
    problem: "A user types “r”, then “react”. The slow response for “r” arrives last and replaces the right results. The box says “react” but the list shows results for “r”.",
    idea: [
      "An **effect** keeps something outside React in step with your component: a subscription, a timer, a browser API, a network request. It runs after React updates the page.",
      "The **dependency array** says when to run again. No array: after every render. `[]`: after mounting. `[query]`: when `query` changes. List everything from the component that the effect reads.",
      "The **cleanup** function runs before the next run and on unmount. Use it to unsubscribe, clear timers and **ignore or abort old requests**. You do not need an effect to calculate values during render or to respond to a click.",
    ],
    tryIt: ['Run the search with cleanup off. Which result stays on screen?', 'Turn cleanup on and run it again. Read the log to see what was ignored.'],
    code: { title: 'Fetching without races', lang: 'jsx', src: `useEffect(() => {
  const controller = new AbortController();

  fetch('/api/search?q=' + encodeURIComponent(query), { signal: controller.signal })
    .then((res) => {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.json();
    })
    .then(setResults)
    .catch((err) => {
      if (err.name !== 'AbortError') setError(err);
    });

  return () => controller.abort();   // runs before the next search
}, [query]);

// No effect needed: just calculate it
const fullName = first + ' ' + last;` },
    answer: "useEffect synchronises a component with something outside React, such as a subscription, a timer or the network. It runs after the commit, and again when a dependency changes. The cleanup runs before each re-run and on unmount. When fetching I use the cleanup to abort the old request, or a slow response can overwrite a newer one. I don't use effects for derived values, which I compute during render, or for user actions, which belong in event handlers. In a real app I prefer a data library that also handles caching and retries.",
    follow: [
      { q: 'Why does my effect run twice in development?', a: 'Strict Mode mounts, unmounts and mounts again on purpose, to reveal missing cleanup. It does not happen in production. Fix the cleanup instead of removing Strict Mode.' },
      { q: 'What is the difference between useEffect and useLayoutEffect?', a: '`useLayoutEffect` runs before the browser paints, so use it to measure the page and avoid flicker. It blocks painting, so prefer `useEffect`.' },
      { q: 'An object in the dependency array causes an endless loop. Why?', a: 'The object is created again each render, so its reference always differs. If the effect also sets state, it loops. Create the object inside the effect or depend on its primitive fields.' },
    ],
    mistakes: ['Silencing the dependency lint rule. It usually points to a real stale-value bug.', 'Making the effect callback `async`. It must return a cleanup function, not a promise.', 'Using an effect to copy props into state.'],
    challenge: { q: 'Build an autocomplete with debounce, cancellation, and loading, error and empty states.', hint: 'One effect: start a timer, fetch with a signal, and clean up both.', lang: 'jsx', src: `import { useEffect, useState } from 'react';

// search(query, signal) returns a promise of [{ id, name }]
export default function Autocomplete({ search, wait = 300 }) {
  const [query, setQuery] = useState('');
  const [state, setState] = useState({ status: 'idle', items: [] });

  useEffect(() => {
    const q = query.trim();
    if (!q) {
      setState({ status: 'idle', items: [] });
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setState({ status: 'loading', items: [] });
      try {
        const items = await search(q, controller.signal);
        if (!controller.signal.aborted) setState({ status: 'ready', items });
      } catch {
        if (!controller.signal.aborted) setState({ status: 'error', items: [] });
      }
    }, wait);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, search, wait]);

  return (
    <div>
      <label>
        Search <input value={query} onChange={(e) => setQuery(e.target.value)} />
      </label>
      <p role="status">
        {state.status === 'loading' && 'Loading…'}
        {state.status === 'error' && 'Something went wrong.'}
        {state.status === 'ready' && state.items.length === 0 && 'No results.'}
      </p>
      <ul>{state.items.map((i) => <li key={i.id}>{i.name}</li>)}</ul>
    </div>
  );
}`, note: '`search` must be a stable function (defined outside the component or wrapped in `useCallback`). Next steps to offer: arrow-key navigation with the ARIA combobox pattern, and caching earlier queries.' },
    quiz: [
      { q: 'You need a filtered list based on `items` and `query`. Where do you compute it?', options: [['During render, with `useMemo` only if it is slow', 'Correct. It is derived data, so no state or effect is needed.'], ['In an effect that calls `setFiltered`', 'That adds an extra render and can show an old list for a moment.'], ['In a ref', 'Changing a ref does not update the screen.']] },
      { q: 'When does the cleanup function run?', options: [['Before the effect runs again, and on unmount', 'Correct. Each cleanup belongs to the run that created it.'], ['Only on unmount', 'It also runs between re-runs, which is what prevents races.'], ['Before every render', 'Only when dependencies changed, so the effect is about to run again.']] },
    ],
  },
  {
    id: 'memo', n: 12, cat: 'react', icon: '🧊', title: 'memo, useMemo & useCallback',
    ask: 'When do useMemo and useCallback help, and when are they a waste?',
    tagline: 'One new function on each render can switch off all your memoisation.',
    problem: "You wrapped a slow child in `memo`, but it still renders on every key press. The reason is one small arrow function in the parent.",
    idea: [
      "When a parent renders, its children render too. **`memo`** skips a child if all its props are the same, compared with `Object.is`.",
      "Functions, objects and arrays written inside a component are **new on every render**, so `memo` always sees a change. **`useCallback`** keeps the same function, and **`useMemo`** keeps the same calculated value, until a dependency changes.",
      "Memoisation has a cost in code and comparisons. Measure first with the React Profiler. Often, **moving state down** to where it is used fixes the problem with no memo at all. The **React Compiler** can add memoisation automatically at build time.",
    ],
    tryIt: ['Press “Render parent” with everything off. Every child render is wasted work.', 'Turn on `memo` only. Why does it not help?', 'Now turn on `useCallback` as well.'],
    code: { title: 'memo needs stable props', lang: 'jsx', src: `const Row = memo(function Row({ item, onSelect }) {
  return <li onClick={() => onSelect(item.id)}>{item.name}</li>;
});

function List({ items }) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(null);

  // Without useCallback, every keystroke re-renders every Row
  const onSelect = useCallback((id) => setSelected(id), []);

  // Worth it only if this is slow or passed to a memo child
  const sorted = useMemo(
    () => items.toSorted((a, b) => a.name.localeCompare(b.name)),
    [items]
  );
  // ...
}` },
    answer: "memo lets a child skip rendering if its props are the same by reference. Inline functions and objects are new each render, so I use useCallback for functions and useMemo for values to keep them stable. They help in two cases: the value goes to a memoised child or a dependency array, or the calculation is really slow. Elsewhere they add noise. I profile first, and I often get a bigger win by moving state closer to where it is used. The React Compiler now handles much of this automatically.",
    follow: [
      { q: 'What is the difference between useMemo and useCallback?', a: '`useMemo` stores the result of calling a function. `useCallback` stores the function itself. `useCallback(fn, deps)` is the same as `useMemo(() => fn, deps)`.' },
      { q: 'Does memo stop a component rendering when context changes?', a: 'No. It only compares props. A component that reads a changed context, or whose own state changes, still renders.' },
      { q: 'How would you find an unnecessary render?', a: 'Record the interaction in the React DevTools Profiler, look for slow or frequent components, and check why each one rendered. Then fix and measure again.' },
    ],
    mistakes: ['Wrapping everything in `useMemo` “for performance” without measuring.', 'Adding `useCallback` when the child is not memoised. It changes nothing.', 'Relying on `useMemo` for correctness. React may drop the cached value.'],
    challenge: { q: 'Typing in this form re-renders a slow chart. Fix it without `memo`.', hint: 'Who really needs the text state?', lang: 'jsx', src: `import { useState } from 'react';

// Before: typing re-renders Page, and so SlowChart
//   function Page() {
//     const [text, setText] = useState('');
//     return <><input value={text} onChange={...} /><SlowChart /></>;
//   }

// After: the state lives in the only component that uses it
function NoteInput() {
  const [text, setText] = useState('');
  return (
    <label>
      Note <input value={text} onChange={(e) => setText(e.target.value)} />
    </label>
  );
}

export default function Page({ SlowChart }) {
  return (
    <>
      <NoteInput />
      <SlowChart />
    </>
  );
}`, note: 'This is called state colocation. It is often the best answer, and few candidates give it first.' },
    quiz: [
      { q: '`<Row item={item} onSelect={() => pick(item.id)} />` where Row uses `memo`. What happens?', options: [['Row renders every time the parent renders', 'Correct. The arrow function is a new prop each time.'], ['Row renders only when `item` changes', 'It would if `onSelect` were stable.'], ['React compares the function’s code and skips it', 'React compares references, never the source.']] },
      { q: 'What is the best first step for a slow page?', options: [['Record it in the Profiler', 'Correct. Then you know which component is slow and why.'], ['Add `useMemo` to every calculation', 'Most calculations are cheap, and the slow part may be elsewhere.'], ['Move all state to a global store', 'This often causes more renders, not fewer.']] },
    ],
  },
  {
    id: 'context', n: 13, cat: 'react', icon: '📡', title: 'Context & state management',
    ask: 'Context, Redux or something else: how do you choose?',
    tagline: 'First decide what kind of state it is. The tool follows.',
    problem: "You put the user, theme and cart in one context. Now each change to the cart re-renders the header, the sidebar and everything else that reads the context.",
    idea: [
      "**Context** passes a value down without passing props through every level. It does not manage state. When the value changes, **every** component that reads it renders, even if it uses only one field.",
      "To limit that, **split** contexts by how often they change, and keep the value stable with `useMemo`. Stores such as Redux Toolkit or Zustand let a component subscribe to **one slice**.",
      "Sort state by kind. **Local UI** → `useState`. **Shared by a few** → lift it to the parent. **Filters and tabs** → the URL. **Server data** → a query library such as TanStack Query. What is left for a global store is usually small.",
    ],
    tryIt: ['Add to the cart using one big context. Who renders?', 'Split the contexts and try again.'],
    code: { title: 'Split by how often it changes', lang: 'jsx', src: `// One object: any change renders every reader
<AppContext.Provider value={{ user, theme, cart }}>

// Split: cart changes only reach cart readers
<UserContext.Provider value={user}>
  <ThemeContext.Provider value={theme}>
    <CartContext.Provider value={cart}>
      {children}
    </CartContext.Provider>
  </ThemeContext.Provider>
</UserContext.Provider>` },
    answer: "I start with what kind of state it is. Local UI state stays in the component. Shared state goes to the closest common parent. Shareable things like filters go in the URL. Server data goes in a query library, because it needs caching and refetching. Context fits values that change rarely, like theme or the current user, since every reader renders on change. If I have complex client state that changes often, I use a store such as Redux Toolkit or Zustand, where components subscribe to only what they need.",
    follow: [
      { q: 'Why not put API data in Redux?', a: 'You can, but you would write caching, deduplication, refetching and loading states by hand. Query libraries do this. Redux Toolkit has RTK Query for the same reason.' },
      { q: 'How do you avoid prop drilling without context?', a: 'Composition. Pass ready-made elements as `children`, so the middle components do not need to know about the data.' },
      { q: 'How would you do an optimistic update?', a: 'Show the new state at once, send the request, and go back to the saved previous state if it fails. Then refetch to match the server.' },
    ],
    mistakes: ['Calling context a state manager.', 'Passing `value={{ a, b }}` inline. It is a new object on every render of the provider.', 'Choosing Redux because it is popular, with no reason from the app.'],
    challenge: { q: 'Create an auth context with `login`, `logout` and a safe `useAuth` hook.', hint: 'Keep the value stable, and throw a clear error if the provider is missing.', lang: 'jsx', src: `import { createContext, useCallback, useContext, useMemo, useState } from 'react';

const AuthContext = createContext(null);

// api.login(credentials) resolves to a user
export function AuthProvider({ api, children }) {
  const [user, setUser] = useState(null);

  const login = useCallback(async (credentials) => {
    setUser(await api.login(credentials));
  }, [api]);
  const logout = useCallback(() => setUser(null), []);

  const value = useMemo(() => ({ user, login, logout }), [user, login, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error('useAuth must be used inside <AuthProvider>');
  return auth;
}`, note: 'Add this unprompted: hiding a button is not security. The server must check permissions on every request.' },
    quiz: [
      { q: 'A component reads only `theme` from a context holding `{ theme, cart }`. The cart changes. Does it render?', options: [['Yes, the context value changed', 'Correct. Context has no built-in way to subscribe to one field.'], ['No, it only uses `theme`', 'That is how store selectors work, not context.'], ['Only if it is not wrapped in `memo`', '`memo` compares props. It does not block context updates.']] },
      { q: 'Where should the selected filters of a product list live?', options: [['In the URL', 'Correct. Refresh, Back and shared links then all work.'], ['In a global store', 'It works until someone refreshes or shares the page.'], ['In context', 'Same problem, plus extra renders.']] },
    ],
  },
  {
    id: 'hooks', n: 14, cat: 'react', icon: '🪝', title: 'Rules of hooks & custom hooks',
    ask: 'Why can’t you call a hook inside an if?',
    tagline: 'React knows hooks only by the order you call them.',
    problem: "You put a `useState` inside an `if`, and it works until the condition changes. Then React reports that it “rendered fewer hooks than expected”.",
    idea: [
      "React does not know your variable names. It stores hook data as an **ordered list** for each component: first hook, second hook, third hook. The order must be the same on every render.",
      "That gives the two rules: call hooks only at the **top level** (not in conditions, loops or after an early return), and only from **components or other hooks**. The one exception is `use`, which may be called conditionally.",
      "A **custom hook** is a function whose name starts with `use` and that calls other hooks. It shares **logic**, not state: each component that calls it gets its own copy.",
    ],
    tryIt: ['Log in, render, then log out with the hook inside the `if`. Which slot gets the wrong data?', 'Move the hook to the top level and repeat.'],
    code: { title: 'Move the condition inside', lang: 'jsx', src: `// Wrong: the number of hooks changes
function Profile({ user }) {
  if (!user) return null;
  const [open, setOpen] = useState(false);
}

// Right: hooks first, conditions after
function Profile({ user }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!user) return;          // condition INSIDE the hook
    return subscribe(user.id);  // returns an unsubscribe function
  }, [user]);
  if (!user) return null;
  // ...
}` },
    answer: "React matches hooks to their stored data by call order, not by name. If a hook is inside a condition, the order changes between renders and each later hook would get the wrong data. So hooks go at the top level, and the condition goes inside the hook or after it. Custom hooks follow the same rules. I write one when stateful logic is repeated or makes a component hard to read. They share logic, not state, so two components using the same hook have separate state.",
    follow: [
      { q: 'Two components use the same custom hook. Do they share state?', a: 'No. Each call has its own state. To share it, lift the state up, use context, or subscribe to an external store.' },
      { q: 'What replaced class lifecycle methods?', a: 'Mostly `useEffect`: `[]` for mount, dependencies for update, the cleanup for unmount. But think “stay in sync with this value” instead of matching each method. Error boundaries still need a class or a library.' },
      { q: 'How do you test a custom hook?', a: 'Prefer testing a component that uses it. For a shared hook, use `renderHook` from React Testing Library.' },
    ],
    mistakes: ['Returning early above a hook.', 'Expecting a custom hook to share state by itself.', 'Making a “hook” that calls no hooks. It should be a normal function.'],
    challenge: { q: 'Write `useLocalStorage(key, initialValue)`.', hint: 'Read once with a lazy initial value, and expect storage to fail.', lang: 'jsx', src: `import { useEffect, useState } from 'react';

export function useLocalStorage(key, initialValue) {
  const [value, setValue] = useState(() => {
    try {
      const saved = localStorage.getItem(key);
      return saved === null ? initialValue : JSON.parse(saved);
    } catch {
      return initialValue;       // blocked storage or broken JSON
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Storage full or blocked: keep working in memory
    }
  }, [key, value]);

  return [value, setValue];
}`, note: 'Limits to mention: it assumes `key` never changes, it does not sync between tabs (use the `storage` event), and on a server-rendered page the first render can cause a hydration mismatch.' },
    quiz: [
      { q: 'How does React know which state belongs to which `useState` call?', options: [['By the order of the calls', 'Correct. That is why the order must never change.'], ['By the variable name', 'React never sees your variable names.'], ['By the initial value', 'Two hooks can have the same initial value.']] },
      { q: 'Header and Sidebar both call `useCounter()`. Header adds one. What does Sidebar show?', options: [['Its own unchanged count', 'Correct. Hooks share logic, not state.'], ['The same new count', 'That needs shared state, such as context or a store.'], ['An error', 'Using a hook in many components is normal.']] },
    ],
  },
  {
    id: 'performance', n: 15, cat: 'react', icon: '🚀', title: 'Frontend performance',
    ask: 'A React page is slow. How do you fix it?',
    tagline: 'Measure, find the kind of slow, then choose the fix.',
    problem: "A table with thousands of rows takes seconds to appear and scrolling is jerky. The user can see only 20 rows, but the browser is building all of them.",
    idea: [
      "Ask first: is it slow to **load** or slow to **respond**? Loading problems come from big bundles, images and slow APIs. Response problems come from long tasks and too much rendering.",
      "The three **Core Web Vitals** are the shared language. **LCP**: main content visible (good is 2.5 s or less). **INP**: response to input (200 ms or less). **CLS**: layout movement (0.1 or less).",
      "For loading: split code by route with `lazy`, compress and size images, and cache. For long lists: **virtualise**, so only visible rows exist. For slow updates while typing: `useDeferredValue` or `startTransition` keeps the input responsive.",
    ],
    tryIt: ['Render all rows and note the time and the number of elements.', 'Switch to virtual and scroll. How many rows exist at any moment?'],
    code: { title: 'Load less, render less', lang: 'jsx', src: `// Load the admin page only when someone opens it
const Admin = lazy(() => import('./Admin.jsx'));

<Suspense fallback={<Spinner />}>
  <Admin />
</Suspense>

// Keep typing smooth while a big list updates
const deferredQuery = useDeferredValue(query);
const isOld = deferredQuery !== query;
<Results query={deferredQuery} dimmed={isOld} />   // Results uses memo

// Reserve space so the layout does not jump (CLS)
<img src="/hero.webp" width="1200" height="600" alt="Team at work" />` },
    answer: "I start by measuring, with real-user Core Web Vitals and then a profile. If loading is slow, I look at LCP: bundle size, code splitting by route, images, caching and API time. If interaction is slow, I look at INP: long tasks and unnecessary renders in the React Profiler. For big lists I virtualise, so only visible rows are in the DOM. For heavy updates during typing I use useDeferredValue. Then I measure again and add a budget in CI so it does not get worse.",
    follow: [
      { q: 'What are the downsides of virtualising a list?', a: 'Browser find cannot see rows that are not rendered, screen readers need extra information, and rows with different heights are harder. For a few hundred rows, pagination or CSS `content-visibility` may be simpler.' },
      { q: 'What is the difference between debounce and useDeferredValue?', a: 'Debounce waits a fixed time and reduces calls, so it suits network requests. `useDeferredValue` has no fixed delay. It lets urgent updates go first, so it suits slow rendering.' },
      { q: 'How would you reduce bundle size?', a: 'Look at it with a bundle analyser first. Then split by route, load heavy widgets on demand, replace large libraries, and import only what you use.' },
    ],
    mistakes: ['Jumping to `useMemo` when the real problem is a 2 MB bundle or a slow API.', 'Testing only on a fast laptop. Use a mid-range phone or CPU throttling.', 'Lazy-loading the main image, which makes LCP worse.'],
    challenge: { q: 'Build a virtual list for rows of a fixed height.', hint: 'A tall spacer gives the right scrollbar. Compute first and last visible rows from `scrollTop`.', lang: 'jsx', src: `import { useState } from 'react';

export default function VirtualList({ items, rowHeight, height, renderRow, overscan = 3 }) {
  const [scrollTop, setScrollTop] = useState(0);
  const first = Math.max(0, Math.floor(scrollTop / rowHeight) - overscan);
  const last = Math.min(items.length, Math.ceil((scrollTop + height) / rowHeight) + overscan);

  return (
    <div
      style={{ height, overflowY: 'auto' }}
      onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}
    >
      <div style={{ height: items.length * rowHeight, position: 'relative' }}>
        {items.slice(first, last).map((item, i) => (
          <div
            key={item.id}
            style={{ position: 'absolute', top: (first + i) * rowHeight, height: rowHeight, left: 0, right: 0 }}
          >
            {renderRow(item)}
          </div>
        ))}
      </div>
    </div>
  );
}`, note: 'Overscan means drawing a few extra rows so fast scrolling does not show gaps. In production, use a library such as TanStack Virtual.' },
    quiz: [
      { q: 'Users say typing in a filter box feels slow. The list below has 5,000 heavy rows. What helps most?', options: [['Virtualise the list', 'Correct. Each key press then updates about 20 rows, not 5,000.'], ['Split the bundle', 'That improves loading, not typing.'], ['Compress the images', 'Good for loading, but the delay here is rendering.']] },
      { q: 'Which metric covers how quickly a page responds to clicks and key presses?', options: [['INP', 'Correct. Interaction to Next Paint. It replaced FID in 2024.'], ['LCP', 'That measures when the main content appears.'], ['CLS', 'That measures unexpected layout movement.']] },
    ],
  },
  {
    id: 'ssr', n: 16, cat: 'react', icon: '🖥️', title: 'CSR, SSR, hydration & Server Components',
    ask: 'Compare client-side and server-side rendering.',
    tagline: 'Where the HTML is built decides what users see first.',
    problem: "On a slow phone, your app shows a white screen for four seconds. The server sent an empty page, and nothing appears until the JavaScript downloads, runs and fetches data.",
    idea: [
      "**CSR**: the browser gets an almost empty page and builds everything. Simple hosting, slow first view. **SSR**: the server builds the HTML for each request, so content appears early. **SSG**: HTML is built once, at deploy time, and served from a CDN.",
      "SSR and SSG pages look ready before they work. **Hydration** is when React attaches to the existing HTML and makes it interactive. The first client render must **match** the server HTML, or you get a mismatch error.",
      "**React Server Components** run only on the server and send no component code to the browser. They can read data directly, but cannot use state or events. Mark interactive parts with `'use client'`. **Streaming** sends the page in pieces, so one slow query does not hold up the rest.",
    ],
    tryIt: ['Move the network slider to slow and compare when content appears.', 'With SSR, find the gap where the page is visible but does not respond.'],
    code: { title: 'Server and client components', lang: 'jsx', src: `// ProductPage.jsx: server component (default in the Next.js App Router)
export default async function ProductPage({ params }) {
  const { id } = await params;
  const product = await db.product.find(id);   // no API route needed
  return (
    <>
      <h1>{product.name}</h1>
      <AddToCart id={product.id} />
      <Suspense fallback={<p>Loading reviews…</p>}>
        <Reviews id={product.id} />            {/* streamed in later */}
      </Suspense>
    </>
  );
}

// AddToCart.jsx: needs clicks and state, so it is a client component
'use client';
export function AddToCart({ id }) { /* useState, onClick */ }` },
    answer: "With client rendering the browser gets an empty page and builds it with JavaScript. Hosting is simple, but the first view is slow. With server rendering the HTML arrives with content, which helps first view and SEO, but it needs hydration before it is interactive and costs server time. Static generation is fastest when content is the same for everyone. I choose per page: static for marketing, SSR for public dynamic pages, and CSR for a logged-in dashboard. Server Components reduce the JavaScript we send, because non-interactive parts stay on the server.",
    follow: [
      { q: 'What causes a hydration mismatch?', a: 'Anything that differs between server and browser: `Date.now()`, `Math.random()`, local time zones, `localStorage`, or checks like `typeof window`. Render the same first output, then update in an effect.' },
      { q: 'Are Server Components the same as SSR?', a: 'No. SSR turns components into HTML, and their code is still sent for hydration. Server Component code never reaches the browser. They are usually used together.' },
      { q: 'What data must not cross from a server to a client component?', a: 'Secrets, because props are sent to the browser. Also, props must be serialisable, so normal functions cannot be passed. Server Actions are the exception.' },
    ],
    mistakes: ['Saying “SSR is faster”. It shows content sooner, but may become interactive no sooner.', 'Adding `\'use client\'` at the top of the tree, which sends everything to the browser.', 'Thinking client components never run on the server. They are still server-rendered for the first HTML.'],
    challenge: { q: 'This causes a hydration mismatch: `<p>{new Date().toLocaleTimeString()}</p>`. Fix it.', hint: 'Make the first client render match the server, then update.', lang: 'jsx', src: `import { useEffect, useState } from 'react';

export default function Clock() {
  const [now, setNow] = useState(null);      // same on server and client

  useEffect(() => {
    setNow(new Date());                      // browser only
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  return <p>{now ? now.toLocaleTimeString() : '--:--:--'}</p>;
}`, note: 'The placeholder has the same width, so the layout does not jump. `suppressHydrationWarning` hides the warning for one element, but the text can stay wrong.' },
    quiz: [
      { q: 'A server-rendered page is visible, but buttons do nothing for a second. Why?', options: [['It has not hydrated yet', 'Correct. The HTML is there, but React has not attached the handlers.'], ['The API is slow', 'The data is already in the HTML.'], ['The CSS is still loading', 'That affects how it looks, not whether clicks work.']] },
      { q: 'Which rendering suits a blog whose posts rarely change?', options: [['Static generation', 'Correct. Build once and serve from a CDN.'], ['SSR on every request', 'It works, but rebuilds the same page for each visitor.'], ['Client-side rendering', 'Readers wait longer, and some crawlers see an empty page.']] },
    ],
  },
];
