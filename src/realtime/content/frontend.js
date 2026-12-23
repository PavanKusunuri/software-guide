/* Real-time questions: React and the browser */
export const FRONTEND = [
  {
    id: 'react-over-angular', icon: '⚛️', short: 'Why React over Angular?',
    q: 'Why did you choose React over Angular for this project?',
    testing: 'Whether you can argue a trade-off **fairly**. If you cannot name one thing Angular does better, I assume you never compared them.',
    say: "Both can build this application, so for me it was about fit. React is a library for building UI, and Angular is a complete framework with routing, forms, HTTP and dependency injection included. We chose React because the team already knew it, our screens are very interactive and custom, and we wanted Next.js for server rendering. The price is that we had to make our own decisions about data fetching, forms and folder structure, and write those rules down. For a large company with many teams building form-heavy internal tools, I would seriously consider Angular, because everybody gets the same structure from day one.",
    deep: [
      { t: 'Library against framework', d: 'With React you choose the router, the form library and the data layer. That is freedom, and also responsibility: without agreements, five React projects look like five different frameworks. Angular decides for you, so a developer can switch between Angular projects and feel at home.' },
      { t: 'How they update the screen', d: 'React runs your component function again and compares the result with the previous one. Angular compiles templates into update instructions and checks bindings. Newer Angular versions use **signals**, which know exactly what depends on a value. Both are fast enough for nearly any business application. Slow apps are normally slow because of their own code.' },
      { t: 'Learning and hiring', d: 'React has a small core with a large ecosystem. Angular asks for more up front: dependency injection, decorators, RxJS. In many markets React developers are easier to find, but check yours, because it is a real cost factor.' },
      { t: 'Reasons not to use', d: '“React is faster” and “Angular is dead” are both wrong and easy to attack. Angular is actively developed and heavily used in enterprises.' },
    ],
    table: { head: ['', 'React', 'Angular'], rows: [
      ['What it is', 'UI library, you add the rest', 'Complete framework'],
      ['Language', 'JavaScript or TypeScript, JSX', 'TypeScript, HTML templates'],
      ['Structure', 'Your team decides', 'Given by the framework'],
      ['State', 'Hooks plus a library if needed', 'Services, signals, RxJS'],
      ['Best fit', 'Custom, interactive products, Next.js, React Native', 'Large form-heavy apps, many teams'],
    ] },
    weak: '“React is faster because of the virtual DOM, and it is more popular.” The first half is not really true and the second half is not a reason.',
    strong: 'You tie the choice to **your team and your screens**, admit what it cost, and say when you would choose Angular.',
    follow: [
      { q: 'So what did you have to add to React?', a: 'Say what is true for your project. A typical answer: React Router or Next.js for routing, TanStack Query for server data, React Hook Form with Zod for forms, and an ESLint setup with a folder convention so everyone writes it the same way.' },
      { q: 'We have an old Angular app. Would you rewrite it in React?', a: 'Not because of taste. A rewrite costs months and brings no new feature to the customer. I would upgrade it step by step. If there is a strong business reason to move, I would do it page by page, running both behind the same URL.' },
    ],
  },
  {
    id: 'redux-vs-context', icon: '🗃️', short: 'Redux vs Context API',
    q: 'Redux or Context API? How did you decide in your project?',
    testing: 'The key point: **Context is not a state manager**. It is a way to pass a value down the tree. I want to hear that, and what happens to re-renders.',
    say: "They solve different problems. Context passes a value to deep components without handing it through every level. It does not manage state; `useState` or `useReducer` does that. The catch is that when a context value changes, every component reading that context re-renders. So I use Context for things that change rarely: theme, language, the logged-in user. I use Redux Toolkit when a lot of shared state changes often, many screens touch it, and I want to see every change in the DevTools. But before both, I check where the state comes from. Most of what teams put in Redux is really server data, and that belongs in TanStack Query or RTK Query, which handle caching and refetching.",
    deep: [
      { t: 'Ask what kind of state it is', d: '**Local** (is this dropdown open?) → `useState`. **Server** (list of orders) → TanStack Query or RTK Query. **URL** (filters, page number) → the URL, so links can be shared. **Global client** (cart, editor, multi-step wizard) → this is the small part where Redux and Context compete.' },
      { t: 'Why Context gets slow', d: 'Suppose one context holds `{ user, theme, cart }`. Adding an item to the cart creates a new object, so a component that only reads `theme` re-renders as well. `React.memo` does not stop it, because the component subscribed to that context itself. You can split it into several contexts, but with fast-changing state that becomes tiring.' },
      { t: 'What Redux does differently', d: 'A component subscribes with a selector, such as `useSelector(s => s.cart.count)`. Redux runs the selector after each change and re-renders the component only if *that result* is different. The store can be big and the updates stay small.' },
      { t: 'What Redux gives a team', d: 'Every change is a named action. You can see the history, step back through it, and find who changed what. For one form that is too much ceremony. With eight developers on a complicated screen, it saves hours.' },
      { t: 'The middle option', d: 'Zustand offers selector subscriptions with very little setup. If you need shared state but not the full structure of Redux, it is a sensible choice.' },
    ],
    table: { head: ['Question', 'Context', 'Redux Toolkit'], rows: [
      ['Purpose', 'Pass a value down the tree', 'Manage shared state'],
      ['Who re-renders', 'Every reader of that context', 'Only where the selected value changed'],
      ['Debugging', 'React DevTools', 'Action history and time travel'],
      ['Extra library', 'None', 'Two small packages'],
      ['Good for', 'Theme, language, current user', 'Cart, editor, complex dashboards'],
    ] },
    code: { title: 'See the re-render difference', lang: 'jsx', src: `// CONTEXT: one object for everything
const AppContext = createContext(null);
function ThemeButton() {
  const { theme } = useContext(AppContext);   // re-renders when the CART changes too
  return <button className={theme}>Save</button>;
}

// REDUX: subscribe only to what you need
function CartBadge() {
  const count = useSelector((s) => s.cart.items.length);  // re-renders only if count changes
  return <span>{count}</span>;
}

// CONTEXT done well: small, stable, rarely changing
function ThemeProvider({ children }) {
  const [theme, setTheme] = useState('dark');
  const value = useMemo(() => ({ theme, setTheme }), [theme]);  // same object until theme changes
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}` },
    weak: '“Context for small apps, Redux for big apps.” Size is not the point. A big app may need no Redux, and a small editor may need it.',
    strong: 'You **classify the state** first, explain the re-render behaviour, and move server data out of both.',
    follow: [
      { q: 'You inherit an app with everything in Redux. What do you do?', a: 'No rewrite. New server data goes to TanStack Query or RTK Query from today. Then I move the existing API slices one by one, whenever we work on that screen anyway. What is left is usually small, and Redux is fine for it.' },
      { q: 'Why must Redux state not be mutated?', a: 'Redux and React detect changes by comparing references. If you change the object in place, the reference stays the same, so nothing re-renders. Redux Toolkit lets you *write* code that looks like mutation, but Immer produces a new copy underneath.' },
    ],
  },
  {
    id: 'virtual-dom-reconciliation', icon: '🌳', short: 'Virtual DOM & reconciliation',
    q: 'What is the virtual DOM, and what is reconciliation? Explain it as if I were new to React.',
    testing: 'Whether you really understand it or learned a sentence. The proof is whether you can explain **keys** and correct the myth that the virtual DOM is always faster.',
    say: "When a component runs, it does not touch the page. It returns a light JavaScript description of what the UI should look like. That tree of plain objects is what people call the virtual DOM. When state changes, React runs the component again and gets a new description. Reconciliation is the step where React compares the new tree with the previous one and works out the smallest set of changes it will make. Then it applies only those to the real DOM. It is like an editor who does not reprint the whole book but sends a list of corrections. It is not faster than perfect handwritten DOM code. What it gives you is that you can write the UI as if everything were redrawn each time, and still get good performance.",
    deep: [
      { t: 'Two phases', d: '**Render phase:** React calls your components and compares the results. Nothing on the screen changes, and with concurrent features React can pause or throw away this work. **Commit phase:** React applies the changes to the DOM in one go and runs layout effects. So “re-render” does not mean “the DOM changed”.' },
      { t: 'The comparison uses two shortcuts', d: 'Comparing any two trees perfectly would be far too slow, so React assumes: (1) **A different type means a different tree.** If a `div` becomes a `section`, React removes everything inside and builds it new, and the state inside is lost. (2) **Keys tell which list item is which.**' },
      { t: 'Why keys matter', d: 'Without good keys React matches list items by position. If you use the index and insert a row at the top, React thinks *every* row changed its content. Worse, state such as typed text or a ticked checkbox stays at the position and appears on the wrong row. Use a stable ID from your data.' },
      { t: 'What Fiber is', d: 'Fiber is React’s internal data structure since version 16: one small object per component, linked together. Because the work is cut into units, React can interrupt a big low-priority update to react to typing first. `useTransition` lets you use that.' },
      { t: 'The myth', d: 'The virtual DOM is extra work: create objects, compare them, *then* update the DOM. Svelte and Solid skip it and are quick. The benefit is a simple programming model with good-enough speed, not magic speed.' },
    ],
    flow: ['State changes', 'Component runs again', 'New element tree', 'Compare with previous', 'List of changes', 'Commit to real DOM'],
    code: { title: 'The key bug you can show on a whiteboard', lang: 'jsx', src: `// What JSX really is: just objects
<h1 className="title">Hi</h1>
// becomes roughly
{ type: 'h1', props: { className: 'title', children: 'Hi' } }

// BUG: type into the first row, then add a new row at the top.
// Your text stays in row 0, which now belongs to another person.
{people.map((p, index) => <Row key={index} person={p} />)}

// CORRECT: identity follows the data, not the position
{people.map((p) => <Row key={p.id} person={p} />)}

// USEFUL TRICK: change the key on purpose to reset a form's state
<ProfileForm key={userId} userId={userId} />` },
    weak: '“It is a copy of the DOM and it makes React fast.” It is not a copy, and you skipped the interesting part, which is the comparison.',
    strong: 'You separate **render** from **commit**, demonstrate the index-key bug, and correct the speed myth yourself.',
    follow: [
      { q: 'A parent re-renders. Do its children re-render?', a: 'Yes, by default all of them, even if their props are the same. The DOM is only changed where the output differs. `React.memo` skips a child when its props are shallowly equal, and the React Compiler can add that kind of memoisation automatically.' },
      { q: 'Is using the index as key always wrong?', a: 'It is fine if the list is never reordered, filtered or inserted into, and the rows have no state. That is rarely guaranteed to stay true, so I use an ID if one exists.' },
      { q: 'How is the shadow DOM related?', a: 'It is not. The shadow DOM is a browser feature that isolates the styles and markup of a web component. Only the names are similar.' },
    ],
  },
  {
    id: 'slow-react-page', icon: '📉', short: 'React page freezes',
    q: 'A dashboard with a 10,000-row table freezes while the user types in the filter box. How do you fix it?',
    testing: 'Whether you **profile first**, and whether you know more than “wrap it in `useMemo`”.',
    say: "I would record it in the React Profiler while typing, to see what renders and how long it takes. My strong suspicion is that every key press re-renders 10,000 rows. The user can see about 30 rows, so the biggest win is virtualisation: render only the visible ones. After that, I keep the input responsive by separating the urgent update, the typed letter, from the non-urgent one, the filtered table, using `useDeferredValue`. If the filtering itself is heavy, it goes into `useMemo` or a web worker. And I would ask whether we should send 10,000 rows to the browser at all, or filter on the server.",
    deep: [
      { t: 'Render less', d: 'With virtualisation (for example TanStack Virtual) there are about 40 rows in the DOM instead of 10,000. While scrolling, the rows are swapped. No amount of memoisation beats not doing the work.' },
      { t: 'Move state down', d: 'If the filter text lives in the page component, the header, charts and sidebar re-render with each letter. Keep state as close as possible to where it is used. This costs nothing and often fixes half of the problem.' },
      { t: 'Memoise with a purpose', d: '`React.memo` on a row works only if its props are stable. Passing `onClick={() => select(id)}` creates a new function each time and defeats it. Use `useCallback`, or let the React Compiler do it if your project has it enabled.' },
      { t: 'Debounce or defer?', d: '**Debounce** waits for a pause in typing. It is right for network requests, since it reduces the number of calls. **`useDeferredValue`** starts immediately but lets typing interrupt it. It is right for expensive rendering.' },
      { t: 'Measure again', d: 'Compare before and after in a production build with CPU throttling, because your laptop is much faster than your user’s. For real users, watch **INP**, the metric for how quickly a page reacts to input. Under 200 ms is good.' },
    ],
    code: { title: 'Urgent input, deferred and virtualised table', lang: 'jsx', src: `function Orders({ rows }) {
  const [text, setText] = useState('');
  const query = useDeferredValue(text);          // may lag behind; typing never does

  const visible = useMemo(() => {
    const q = query.toLowerCase();
    return rows.filter((r) => r.customer.toLowerCase().includes(q));
  }, [rows, query]);

  return (
    <>
      <input value={text} onChange={(e) => setText(e.target.value)} />
      <VirtualTable rows={visible} />
    </>
  );
}

// memo matters here: while text changes but query has not yet,
// "visible" is the same array, so the table skips rendering.
const VirtualTable = memo(function VirtualTable({ rows }) {
  const box = useRef(null);
  const v = useVirtualizer({ count: rows.length, getScrollElement: () => box.current,
                             estimateSize: () => 40, overscan: 8 });
  return (
    <div ref={box} style={{ height: 600, overflow: 'auto' }}>
      <div style={{ height: v.getTotalSize(), position: 'relative' }}>
        {v.getVirtualItems().map((i) => (
          <div key={rows[i.index].id}
               style={{ position: 'absolute', top: 0, height: 40, transform: 'translateY(' + i.start + 'px)' }}>
            {rows[i.index].customer}
          </div>
        ))}
      </div>
    </div>
  );
});` },
    weak: '“I will use `useMemo` and `useCallback` everywhere.” It adds comparison work and clutter, and 10,000 DOM rows remain.',
    strong: 'Profile → render less → move state down → defer → **question the 10,000 rows**. In that order.',
    follow: [
      { q: 'What do you lose with virtualisation?', a: 'The browser’s Ctrl+F finds only rows that are in the DOM, printing is incomplete, and screen readers need `aria-rowcount` and `aria-rowindex` to understand the table. I provide my own search and an export function.' },
      { q: 'The first page load is slow, not the typing. What now?', a: 'That is a different problem. I look at the network and the bundle: split code by route, remove or replace heavy libraries, compress and correctly size images, and avoid requests that wait for each other.' },
    ],
  },
  {
    id: 'search-race-condition', icon: '🏁', short: 'Search shows wrong results',
    q: 'A user types “react” quickly in the search box, but sometimes sees the results for “rea”. Why, and how do you fix it?',
    testing: 'Whether you understand **asynchronous race conditions** in the browser. It is a small bug that shows how well you know `useEffect`.',
    say: "Responses do not arrive in the order the requests were sent. The request for “rea” was slower and came back after “react”, so it overwrote the correct results. Debouncing makes it less frequent but does not remove it. The real fix is that an outdated request must not be allowed to update the state. In `useEffect` I create an AbortController and cancel it in the cleanup function, which React calls before the next effect runs. That also saves network traffic. In a real project I would let TanStack Query do this, because it stores results per search term, so an old answer can never land under the new term.",
    deep: [
      { t: 'Picture it', d: 'You send two letters, one on Monday and one on Tuesday. Tuesday’s reply arrives first. When Monday’s reply comes, you must check which letter it answers before you act on it. The bug is acting on whichever reply comes last.' },
      { t: 'Why cleanup solves it', d: 'Each run of an effect has its own cleanup. When `query` changes, React first runs the cleanup of the *old* run, which cancels the old request, then starts the new one. So only the newest run can set state.' },
      { t: 'Debounce as well', d: 'Waiting around 300 ms after the last key press turns five requests into one. That is for the server’s benefit. The abort is for correctness. You want both.' },
      { t: 'The same bug on other screens', d: 'Switching quickly between tabs, customers or date filters has the same problem. On a page showing customer data, it can mean showing person A’s details under person B’s name, which is serious.' },
    ],
    code: { title: 'Debounce + abort + error handling', lang: 'jsx', src: `function useSearch(query) {
  const [state, setState] = useState({ data: [], status: 'idle' });

  useEffect(() => {
    if (!query.trim()) { setState({ data: [], status: 'idle' }); return; }
    const controller = new AbortController();

    const timer = setTimeout(async () => {
      setState((s) => ({ ...s, status: 'loading' }));
      try {
        const res = await fetch('/api/search?q=' + encodeURIComponent(query),
                                { signal: controller.signal });
        if (!res.ok) throw new Error('HTTP ' + res.status);   // fetch does not throw on 500
        setState({ data: await res.json(), status: 'done' });
      } catch (err) {
        if (err.name !== 'AbortError') setState({ data: [], status: 'error' });
      }
    }, 300);

    return () => { clearTimeout(timer); controller.abort(); };  // the old run can never win
  }, [query]);

  return state;
}` },
    weak: '“I will add a debounce.” On a slow phone connection, a pause of 400 ms between letters still sends two requests, and they can still arrive in the wrong order.',
    strong: 'You explain the order of arrival, use **cleanup**, and say what debounce does and does not solve.',
    follow: [
      { q: 'Does abort stop the work on the server?', a: 'Not by itself. The browser closes the connection, but the server continues unless it listens for the disconnect and cancels the query. For expensive searches I would add that.' },
      { q: 'Why does the effect run twice in development?', a: 'React Strict Mode mounts, unmounts and mounts again in development, to reveal missing cleanup. If this breaks something, the cleanup is incomplete. It does not happen in production.' },
    ],
  },
  {
    id: 'ssr-ssg-csr', icon: '🖥️', short: 'SSR, SSG or CSR?',
    q: 'We are building an online shop with a customer dashboard. Would you render on the server or in the browser?',
    testing: 'Whether you decide **per page**. “Next.js with SSR” for everything is the answer I hear most.',
    say: "I would decide page by page. Product pages must appear in Google and load quickly, and they are the same for everybody, so I generate them ahead of time and refresh them regularly. That is static generation with revalidation. The price and stock on that page change more often, so I load those separately. The search page depends on the query, so it is rendered on the server. The customer dashboard is behind a login, and SEO does not matter there, so client-side rendering is fine. Next.js lets me mix these in one application, and that is the reason I would choose it, not server rendering as such.",
    deep: [
      { t: 'CSR: the browser builds the page', d: 'The server sends nearly empty HTML and JavaScript. It is cheap to host and good after the first load, but the first view is slow on weak phones, and link previews on WhatsApp or LinkedIn see an empty page.' },
      { t: 'SSR: the server builds it for every request', d: 'The user sees content sooner and the data is always fresh. But you now have servers to run and scale, and the response is only as quick as your slowest data source. Streaming helps by sending the ready parts first.' },
      { t: 'SSG / ISR: built once, served from the CDN', d: 'The fastest and cheapest option. **ISR** rebuilds a page in the background after a set time or on request, so 100,000 products do not need a full rebuild because one description changed.' },
      { t: 'Hydration, the hidden cost', d: 'HTML from the server is only a picture until JavaScript loads and attaches the event handlers. In between, the button is visible and does nothing. **Server Components** help because their code is never sent to the browser. Only the interactive parts are.' },
    ],
    table: { head: ['Page', 'Choice', 'Reason'], rows: [
      ['Home, product, blog', 'SSG + ISR', 'Same for all, SEO, must be quick'],
      ['Search results', 'SSR', 'Depends on the query, should be shareable'],
      ['Price and stock', 'Fetched fresh, checked again at checkout', 'A wrong price costs money'],
      ['Customer dashboard', 'CSR', 'Private, interactive, no SEO'],
    ] },
    weak: '“SSR, because it is better for SEO.” The dashboard behind a login has no SEO, and you are now paying for servers to render it.',
    strong: 'You ask **who sees the page, how fresh it must be, and whether Google needs it**, then choose per page.',
    follow: [
      { q: 'What is a hydration mismatch?', a: 'The HTML from the server and the first render in the browser are different, for example because of `Date.now()`, a random value, the user’s time zone or `localStorage`. The first render has to be the same on both sides. Browser-only values are set afterwards in an effect.' },
      { q: 'How do you avoid serving one user’s page to another?', a: 'Anything personal must never be stored in a shared cache. Those responses get `Cache-Control: private, no-store`, and personal data is loaded separately from the public page. This mistake has caused real data leaks.' },
    ],
  },
];
