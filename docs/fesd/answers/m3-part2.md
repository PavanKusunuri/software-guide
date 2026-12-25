# Session 6: State topics 11–20

Status: drafted. WebFetch is not available in this session, so every source was opened with the web-fetch agent, as in S3, S4 and S5. The agent returned verbatim quotes from each page, and the quotes below come from those reports. Where the agent removed markdown emphasis or code formatting, the quote says so in the source list. Lines marked NEEDS SOURCE have no verified support yet.

Real-world examples: none verified for topics 11–20. Four searches were run (BroadcastChannel sync, TanStack invalidation, signals, URL state). The results were tutorials, framework docs, personal blogs or community posts, and none of the company posts that came up was opened. The InMobi engineering article on URL state redirected to the root of another host, so it was not read and not used. All ten topics say "No public example verified yet."

Sources that could not be reached: Solid signals docs (docs.solidjs.com, HTTP 403), Zustand persisting-store-data (HTTP 404, replaced by the Zustand persist reference page, which loaded), MDN form validation guide (HTTP 404), InMobi article (HTTP 301 to the root of engg.inmobi.com, not followed). Full list in Source gaps.

---

## 11. Cache Invalidation

**Plain explanation.** Cached data is only useful while it is still true. Invalidation marks cached data as out of date, so the app refetches it the next time it is read. After a write, the reads that show that data may no longer be correct. TanStack Query's guide on mutations describes the case: there are "related queries in your application that need to be invalidated and possibly refetched".

**Say it to the interviewer.** "After a write succeeds, I invalidate the queries that show the changed data, so the next read refetches it. I pick the key that covers what changed. A key that starts with the entity name, such as the todos list, lets me target the list and its items together. The library's defaults already treat cached data as stale, so I only need to mark the affected parts."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: after a change, the screen shows fresh data without a manual reload. The TanStack guide describes this as the purpose of invalidating related queries.
- Cost: a wrong key leaves stale data on screen, and a key that is too broad causes extra requests. The tip says targeted invalidation is better than refetching everything, but no page compares the two. (NEEDS SOURCE for the cost comparison.)

**Likely follow-ups.**
1. *What does invalidation actually do?* TanStack's mutations guide says there are "related queries in your application that need to be invalidated and possibly refetched." Source: [TanStack Query, Invalidations from Mutations](https://tanstack.com/query/latest/docs/framework/react/guides/invalidations-from-mutations).
2. *Does invalidating a short key also match the longer keys under it?* Yes. TanStack Query matches by prefix unless you tell it not to. Its docs say of `invalidateQueries`: "you can match multiple queries by their prefix, or get really specific and match an exact query." Invalidating `['todos']` therefore also refreshes `['todos', { page: 1 }]`. Pass `exact: true` to touch only the one key. Source: [TanStack Query, Query Invalidation](https://tanstack.com/query/latest/docs/framework/react/guides/query-invalidation).
3. *Is cached data trusted without a check?* The Important Defaults page says: "Query instances via useQuery or useInfiniteQuery by default consider cached data as stale." Source: [TanStack Query, Important Defaults](https://tanstack.com/query/latest/docs/framework/react/guides/important-defaults). The quote was taken with backticks and bold removed.

**Sources**
- https://tanstack.com/query/latest/docs/framework/react/guides/invalidations-from-mutations (opened; H1 "Invalidations from Mutations")
- https://tanstack.com/query/latest/docs/framework/react/guides/query-keys (opened; H1 "Query Keys"; partial-matching claim not found)
- https://tanstack.com/query/latest/docs/framework/react/guides/filters (opened; H1 "Filters")
- https://tanstack.com/query/latest/docs/framework/react/guides/important-defaults (opened; H1 "Important Defaults")
- https://tanstack.com/query/latest/docs/framework/react/guides/query-invalidation (opened; title "Query Invalidation")

---

## 12. Form State

**Plain explanation.** Form state is the data a form keeps while the user is editing it: each field's value, whether a field has been touched, its validation errors, and whether a submit is in progress. A controlled input keeps its value in React state. React's input reference says: "To render a controlled input, pass the value prop to it (or checked for checkboxes and radios)." Form libraries keep this bookkeeping for you. Formik says it handles "keeping track of values/errors/visited fields, orchestrating validation, and handling submission". Zod is a validation library: "Zod is a TypeScript-first validation library."

**Say it to the interviewer.** "A simple form can live in local state. For a form with many fields, validation and submit status, I use a form library. React Hook Form is built to avoid re-renders, and I validate with a schema, so the rules sit in one place. I make an input controlled only when I need its value in React state for other logic."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: values, touched flags, errors and submit status are handled in one place, and React Hook Form says it "Minimizes the number of re-renders, minimizes validation computation, and provides faster mounting."
- Cost: a library is another dependency to learn and keep current. (NEEDS SOURCE for the dependency cost.) The tip says controlled inputs re-render on each keystroke and uncontrolled inputs are cheaper. No page opened in this session states this, so it is NEEDS SOURCE. (NEEDS SOURCE for the per-keystroke re-render claim.)

**Likely follow-ups.**
1. *What is a controlled input?* React's input reference says: "To render a controlled input, pass the value prop to it (or checked for checkboxes and radios)." Source: [React, input](https://react.dev/reference/react-dom/components/input). Emphasis markup was removed from the quote.
2. *Does React Hook Form re-render less than a plain controlled form?* The library says: "Minimizes the number of re-renders, minimizes validation computation, and provides faster mounting." Source: [React Hook Form](https://react-hook-form.com/). The page does not compare it with a plain controlled form, so the comparison itself is not claimed.
3. *What does a form library take off my hands?* Formik says it handles "keeping track of values/errors/visited fields, orchestrating validation, and handling submission". Source: [Formik](https://formik.org/).

**Sources**
- https://react.dev/reference/react-dom/components/input (opened; front matter title "<input>")
- https://react-hook-form.com/ (opened; title "React Hook Form - Performant React Form Validation Library")
- https://zod.dev/ (opened; title "Intro | Zod")
- https://formik.org/ (opened; title "Formik: Build forms in React, without the tears")
- https://developer.mozilla.org/en-US/docs/Web/HTML/Guides/Forms/Form_validation (HTTP 404; not used)

---

## 13. URL as State

**Plain explanation.** Some state describes the view itself: the filter, the sort order, the page number, the selected tab. If that state is in the URL's query string, the address bar holds the view. The URL interface for this is URLSearchParams, which "defines utility methods to work with the query string of a URL." When the code changes the URL, the History API's pushState "adds an entry to the browser's session history stack." The browser does not load the page for that call: "the browser won't attempt to load this URL after a call to pushState()."

**Say it to the interviewer.** "For a filter, sort or page number, I keep the value in the URL. Reads come from the URL and writes go to it, so there is one source of truth and no copy that can drift. The browser's back button then moves through the states. Short-lived UI like an open menu stays in component state."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: one source of truth, and the back and forward buttons work with pushState, because it adds an entry to session history.
- Cost: every pushState adds a history entry, so frequent writes fill the history. The tip advises writing free-text filters on blur, not on each keystroke. No page opened in this session says this, so it is NEEDS SOURCE. (NEEDS SOURCE for the history-churn advice.)

**Likely follow-ups.**
1. *What is the URL's query string API?* MDN says: "The URLSearchParams interface defines utility methods to work with the query string of a URL." Source: [MDN, URLSearchParams](https://developer.mozilla.org/en-US/docs/Web/API/URLSearchParams).
2. *Does changing the URL reload the page?* MDN says: "the browser won't attempt to load this URL after a call to pushState()". Source: [MDN, History: pushState() method](https://developer.mozilla.org/en-US/docs/Web/API/History/pushState). Backticks were removed from the quote.
3. *Which state should stay out of the URL?* Anything secret, and anything nobody would want to share or reload. OWASP warns that values in a query string are exposed in the "Referer Header", "Web Logs" and "Browser History", and that "Simply using HTTPS does not resolve this vulnerability." So tokens and personal data never go there. Short-lived details such as an open menu or a hover belong in component state. Source: [OWASP, Information exposure through query strings in URL](https://owasp.org/www-community/vulnerabilities/Information_exposure_through_query_strings_in_url).

**Sources**
- https://developer.mozilla.org/en-US/docs/Web/API/URLSearchParams (opened; H1 "URLSearchParams")
- https://developer.mozilla.org/en-US/docs/Web/API/History/pushState (opened; H1 "History: pushState() method"; the "session history" quote is "adds an entry to the browser's session history stack.")
- https://owasp.org/www-community/vulnerabilities/Information_exposure_through_query_strings_in_url (opened; title "Information exposure through query strings in URL")

---

## 14. State Machines

**Plain explanation.** A state machine lists the states a UI can be in and the events that move it from one to another. Anything outside those transitions cannot happen. React's own docs make the point with a flag example: "Since `isSending` and `isSent` should never be `true` at the same time, it is better to replace them". A reducer is one way to write this logic: React says it consolidates "all the state update logic outside your component in a single function, called a reducer". XState is a library for this: "XState is a state management and orchestration solution for JavaScript and TypeScript apps." Its package list describes "Core finite state machine and statecharts library + interpreter".

**Say it to the interviewer.** "I model a flow as explicit states, such as idle, loading, success and error, and list the events that move between them. One status value replaces several booleans, so a request cannot be loading and in error at the same time. For a long flow such as checkout, I would reach for XState, which is built for statecharts."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: impossible combinations are removed by design, because the status is a single value.
- Cost: more structure than a single status variable needs, and a new library for complex flows. (NEEDS SOURCE for the cost claim.) The tip's list of flows that suit XState (checkout, wizards, auth) is not supported by any page opened in this session. (NEEDS SOURCE.)

**Likely follow-ups.**
1. *What is XState?* XState's intro says: "XState is a state management and orchestration solution for JavaScript and TypeScript apps." Its package list says: "Core finite state machine and statecharts library + interpreter, including graph traversal and model-based testing utilities". Source: [XState docs](https://stately.ai/docs/xstate). The page did not say "creating, interpreting and executing" in those words, so those words are not used.
2. *Why not three booleans?* React's state-structure guide says: "Since `isSending` and `isSent` should never be `true` at the same time, it is better to replace them". Source: [React, Choosing the State Structure](https://react.dev/learn/choosing-the-state-structure).
3. *What does a reducer give me?* React's reducer guide says a reducer consolidates "all the state update logic outside your component in a single function, called a reducer". Source: [React, Extracting State Logic into a Reducer](https://react.dev/learn/extracting-state-logic-into-a-reducer). Emphasis markup was removed from the quote.

**Sources**
- https://stately.ai/docs/xstate (opened; H1 "XState (/docs/xstate/v5)")
- https://react.dev/learn/choosing-the-state-structure (opened; section "Avoid contradictions in state")
- https://react.dev/learn/extracting-state-logic-into-a-reducer (opened; title "Extracting State Logic into a Reducer")

---

## 15. Signals

**Plain explanation.** A signal is a value that tells the code reading it when it changes. Angular's guide says: "A signal is a wrapper around a value that notifies interested consumers when that value changes." Preact's guide says: "At its core, a signal is an object with a `.value` property that holds a value." Preact also says a signal can be bound to the page directly: "With signals we can bypass Virtual DOM rendering and bind signal changes directly to DOM mutations." Vue has the same idea in its ref: "The .value property gives Vue the opportunity to detect when a ref has been accessed or mutated."

**Say it to the interviewer.** "A signal updates only the places that read it. A change to one number can update one piece of text on the page, rather than re-running a whole component tree. I would use signals for a UI that needs fast, frequent updates. I would learn the signal model well before mixing it with another reactive style in one app."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: updates can go straight to the DOM, without a Virtual DOM pass, as Preact's guide describes.
- Cost: a new mental model, and each library has its own version of signals. (NEEDS SOURCE for the cost claim.) The tip says signals are "Great for performance-critical UIs". No page opened here makes that claim, so it is NEEDS SOURCE. The tip also names Solid as a user of signals; the Solid docs did not load, so that is NEEDS SOURCE.

**Likely follow-ups.**
1. *What is an Angular signal?* Angular's guide says: "A signal is a wrapper around a value that notifies interested consumers when that value changes." Source: [Angular, Signals overview](https://angular.dev/guide/signals). Bold markup was removed from the quote.
2. *What does a signal do in the page?* Preact's guide says: "With signals we can bypass Virtual DOM rendering and bind signal changes directly to DOM mutations." Source: [Preact, Signals](https://preactjs.com/guide/v10/signals/).
3. *How does Vue's ref relate to a signal?* Vue's reactivity guide says: "The .value property gives Vue the opportunity to detect when a ref has been accessed or mutated." It also says: "`ref()` takes the argument and returns it wrapped within a ref object with a `.value` property:". Source: [Vue, Reactivity Fundamentals](https://vuejs.org/guide/essentials/reactivity-fundamentals.html). Backticks are as the page renders them.

**Sources**
- https://angular.dev/guide/signals (opened; title "Signals • Overview • Angular")
- https://preactjs.com/guide/v10/signals/ (opened; H1 "Signals")
- https://vuejs.org/guide/essentials/reactivity-fundamentals.html (opened; H1 "Reactivity Fundamentals")
- https://docs.solidjs.com/concepts/signals (HTTP 403; not used)

---

## 16. Avoiding Prop Drilling

**Plain explanation.** Prop drilling is passing a prop through components that do not use it, only so it can reach a component deeper down. React's first fix is composition: a parent places content inside a child, and the child receives it as a prop. React says: "When you nest content inside a JSX tag, the parent component will receive that content in a prop called `children`." The second fix is context: "Context lets the parent component make some information available to any component in the tree below it." Its fuller sentence then goes on to say "without passing it explicitly through props."

**Say it to the interviewer.** "I try composition first. The parent passes its children or a slot, so the middle components never see the value. If a value is needed far down and changes rarely, like a theme or a locale, I use context. If it changes often, I use a store with selectors, so only the components that read the changed part update."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: middle components stay free of props they do not use, and the value can be read anywhere below the provider.
- Cost: context is easy to overuse. React says: "Context is very tempting to use! However, this also means it’s too easy to overuse it."
- Cost: a component that reads a context depends on its provider, so it is harder to reuse elsewhere.

**Likely follow-ups.**
1. *How does composition avoid passing props?* React says: "When you nest content inside a JSX tag, the parent component will receive that content in a prop called `children`." Source: [React, Passing Props to a Component](https://react.dev/learn/passing-props-to-a-component).
2. *What does context do?* React says: "lets the parent component make some information available to any component in the tree below it". The same sentence goes on to say "without passing it explicitly through props." Source: [React, Passing Data Deeply with Context](https://react.dev/learn/passing-data-deeply-with-context).
3. *When is context the wrong tool?* When the props are only passed a few levels. React says: "Just because you need to pass some props several levels deep doesn’t mean you should put that information into context." Its advice is to try passing props first, then passing JSX as children. Context also fits badly when the value changes very often, because every reader renders again. Source: [React, Passing Data Deeply with Context](https://react.dev/learn/passing-data-deeply-with-context).

**Sources**
- https://react.dev/learn/passing-props-to-a-component (opened; title "Passing Props to a Component")
- https://react.dev/learn/passing-data-deeply-with-context (opened; title "Passing Data Deeply with Context")

---

## 17. Selectors

**Plain explanation.** A selector is a function that reads a value from state, often deriving something from it. A memoized selector keeps its last result and returns it again while its inputs have not changed. Redux's docs say: "The Redux ecosystem uses a library called Reselect to create memoized selector functions." They also say memoization is not always needed: "A selector function that does a direct lookup and return of a value should be a plain function, not memoized". React's version of the same idea is useMemo: "In other words, `useMemo` caches a calculation result between re-renders until its dependencies change."

**Say it to the interviewer.** "A selector reads from the store and derives what one component needs. When the derivation is costly, or it builds a new object on each call, I memoize it. A plain lookup does not need memoization. So a component that reads a value only re-computes when its inputs change, and it does not do work for unrelated updates."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: derived work runs only when inputs change, as Redux's docs say: "This optimizes performance by only doing work if inputs have changed".
- Cost: memoization is extra code, and it adds nothing to a direct lookup. The tip's claim that stable references prevent extra renders is NEEDS SOURCE, because no page opened here says so.

**Likely follow-ups.**
1. *Does every selector need memoizing?* Redux's docs say: "A selector function that does a direct lookup and return of a value should be a plain function, not memoized". Source: [Redux, Deriving Data with Selectors](https://redux.js.org/usage/deriving-data-selectors).
2. *What is Reselect?* The Reselect page's heading tagline says: "A memoized selector library for Redux". Source: [Reselect, on the Redux docs site](https://redux.js.org/reselect/). This page was reached through a 301 redirect from reselect.js.org, and the redirect target was the page that loaded.
3. *What does useMemo do?* React says: "In other words, `useMemo` caches a calculation result between re-renders until its dependencies change." Source: [React, useMemo](https://react.dev/reference/react/useMemo).

**Sources**
- https://redux.js.org/usage/deriving-data-selectors (opened; H1 "Deriving Data with Selectors")
- https://redux.js.org/reselect/ (opened after a 301 from https://reselect.js.org/; H1 "Reselect")
- https://react.dev/reference/react/useMemo (opened; title "useMemo")

---

## 18. Persisting State

**Plain explanation.** Persisting state means saving it so it survives a reload. Web Storage keeps data across restarts: MDN says "it persists even when the browser is closed and reopened." Each origin has its own storage: "Each origin has its own storage". localStorage data "has no expiration time". IndexedDB is for larger data: MDN says "IndexedDB is a way for you to persistently store data inside a user's browser." When the stored shape changes, Zustand's persist middleware can migrate old saved data. It has a version option: "The version of the persisted state, written next to it in storage."

**Say it to the interviewer.** "I persist only the state that has to survive a reload, such as a preference or a draft. I write a version next to the saved data, and a migration for older versions, so an old saved value does not break the new code. I do not put secrets or large server caches in localStorage."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: saved state survives reloads and browser restarts, and it stays on the device.
- Cost: old saved data can break new code, so each saved shape needs a version and a migration. IndexedDB in private browsing modes "only lasts in-memory until the incognito session is closed." The tip's rule against persisting secrets is NEEDS SOURCE, because no page opened here covers it.

**Likely follow-ups.**
1. *Does localStorage survive a restart?* MDN's Web Storage page says: "it persists even when the browser is closed and reopened." Source: [MDN, Web Storage API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Storage_API).
2. *Does localStorage expire?* MDN says: "while localStorage data has no expiration time". Source: [MDN, Window: localStorage property](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage). The same page's origin wording is: "allows you to access a Storage object for the Document's origin".
3. *What happens when the stored shape changes?* Zustand's persist reference says: "The version of the persisted state, written next to it in storage." For migration it says: "Migrates a stored state whose version doesn't match". Source: [Zustand, persist middleware](https://zustand.docs.pmnd.rs/reference/middlewares/persist).

**Sources**
- https://developer.mozilla.org/en-US/docs/Web/API/Web_Storage_API (opened; H1 "Web Storage API")
- https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage (opened; H1 "Window: localStorage property")
- https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API/Using_IndexedDB (opened; H1 "Using IndexedDB")
- https://zustand.docs.pmnd.rs/reference/middlewares/persist (opened; H1 "persist")
- https://zustand.docs.pmnd.rs/integrations/persisting-store-data (HTTP 404; not used)

---

## 19. Sync Across Tabs

**Plain explanation.** Each tab has its own copy of the app's state, so two tabs can drift apart. MDN's storage event page says: "The event is not fired on the window that made the change." So a tab that writes to localStorage hears about the change only in the other tabs. BroadcastChannel sends a message to other tabs on the same channel: the event is "fired at all BroadcastChannel objects listening to the channel, except the object that sent the message." A SharedWorker is a single worker that several tabs can use: it "can be accessed from several browsing contexts, such as multiple windows or iframes", and "all those browsing contexts must share the exact same origin".

**Say it to the interviewer.** "When a tab changes shared state, it tells the other tabs. I use BroadcastChannel, or the storage event if the state already lives in localStorage. The tab that made the change must apply it locally, because it does not get its own message back. For conflicts I pick one rule and state it, so the behaviour is predictable."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: the other tabs receive the change, and the sending tab can apply its own change at once, because BroadcastChannel excludes the sender and the storage event is not fired in the window that made the change.
- Cost: the sender must apply its own change, which means the logic runs twice. The tip's "last write wins" rule and its warning about echo loops are NEEDS SOURCE, because no page opened here covers conflicts.

**Likely follow-ups.**
1. *Why doesn't the tab that made the change get the event?* MDN says: "The event is not fired on the window that made the change." Source: [MDN, Window: storage event](https://developer.mozilla.org/en-US/docs/Web/API/Window/storage_event). Emphasis markup was removed.
2. *How is BroadcastChannel different from the storage event?* MDN says the message is "fired at all BroadcastChannel objects listening to the channel, except the object that sent the message." Source: [MDN, BroadcastChannel](https://developer.mozilla.org/en-US/docs/Web/API/BroadcastChannel). The page says "same channel" and "named channel", so the wording used here is the page's own.
3. *When would I use a SharedWorker?* MDN says a shared worker "can be accessed from several browsing contexts, such as multiple windows or iframes." Source: [MDN, SharedWorker](https://developer.mozilla.org/en-US/docs/Web/API/SharedWorker). The same page adds: "all those browsing contexts must share the exact same origin".

**Sources**
- https://developer.mozilla.org/en-US/docs/Web/API/Window/storage_event (opened; H1 "Window: storage event")
- https://developer.mozilla.org/en-US/docs/Web/API/BroadcastChannel (opened; H1 "BroadcastChannel")
- https://developer.mozilla.org/en-US/docs/Web/API/SharedWorker (opened; H1 "SharedWorker")

---

## 20. Choosing a Store

**Plain explanation.** Pick the tool by the kind of state. Server data (what the server owns, which the browser only caches) goes in a query library. TanStack Query "makes fetching, caching, synchronizing and updating server state in your web applications a breeze." Simple shared UI state goes in Zustand or Context. Zustand's README says: "Use the hook anywhere, no providers are needed." Large, complex shared state goes in Redux Toolkit. Redux's FAQ says: "Not all apps need Redux." It is most useful when "You have large amounts of application state that are needed in many places in the app".

**Say it to the interviewer.** "I ask what kind of state it is first. Data that lives on the server goes in a query library. The URL holds navigation state. Small shared UI goes in Zustand or Context. Redux Toolkit makes sense for a large app with many shared parts, so I don't start there. Most apps end up with a query library, the URL and a small store."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: each kind of state gets a tool suited to it, and the boundaries are easier to explain to a team.
- Cost: several tools to learn and to keep in step. The tip's closing claim that "Most apps end up with Query for server state, URL for navigation state and a tiny store" is NEEDS SOURCE, because no page opened here makes that claim.

**Likely follow-ups.**
1. *Does every app need Redux?* Redux's FAQ says: "Not all apps need Redux." Source: [Redux, General FAQ](https://redux.js.org/faq/general).
2. *What does TanStack Query cover?* Its overview says it "makes fetching, caching, synchronizing and updating server state in your web applications a breeze." Source: [TanStack Query, Overview](https://tanstack.com/query/latest/docs/framework/react/overview). Bold markup was removed from the quote.
3. *Does Zustand need a provider?* Its README says: "Use the hook anywhere, no providers are needed." Source: [Zustand on GitHub](https://github.com/pmndrs/zustand).

**Sources**
- https://redux.js.org/faq/general (opened; H1 "Redux FAQ: General")
- https://tanstack.com/query/latest/docs/framework/react/overview (opened; H1 "Overview")
- https://github.com/pmndrs/zustand (opened; title "GitHub - pmndrs/zustand")

---

## Source gaps

- **Solid signals docs** (https://docs.solidjs.com/concepts/signals): HTTP 403. The claim that Solid uses signals is NEEDS SOURCE in topic 15.
- **Zustand persisting-store-data** (https://zustand.docs.pmnd.rs/integrations/persisting-store-data): HTTP 404. The persist reference page (https://zustand.docs.pmnd.rs/reference/middlewares/persist) loaded and was used instead.
- **MDN form validation guide** (https://developer.mozilla.org/en-US/docs/Web/HTML/Guides/Forms/Form_validation): HTTP 404. Any form-validation claim beyond the libraries' own pages is NEEDS SOURCE.
- **reselect.js.org**: HTTP 301 to https://redux.js.org/reselect/, which loaded and was used.
- **InMobi URL-state article** (https://technology.inmobi.com/articles/2023/05/09/scale-and-manage-stateful-urls-for-complex-ui-in-react): HTTP 301 to the root of engg.inmobi.com. The article was not read, and the redirect was not followed, because the target is a different page. Not used.
- **Query Keys page**: opened, but the partial-matching claim was not found. The Filters page was used for that follow-up instead, and the explicit default remains NEEDS SOURCE.
- **XState docs**: the page did not say "creating, interpreting and executing" in those words. The closest verbatim sentences are used.
- **IndexedDB**: the IndexedDB_API overview did not say "persistently" in the fetched text. The Using IndexedDB guide's opening sentence does: "IndexedDB is a way for you to persistently store data inside a user's browser." It is quoted with its private-browsing qualifier.
- **Web-fetch summaries**: for the useMemo, choosing-the-state-structure and reducer pages, the fetch tool's trailing summary said "not found" for some claims. The verbatim text returned before that summary supported them, and the verbatim quotes are used.
- **Searches not opened or not used**: a Chrome blog post on BroadcastChannel (developer.chrome.com, not opened), a TkDodo article on automatic invalidation (personal blog, not opened), a Smashing Magazine piece on signals (not a company, not opened), and several DEV Community and Medium posts (medium.com was not opened). None is a company example.
- **Tip wording not sourced in this session**: the tip for topic 20 says "Use the demo above", and the demo is not part of the topic text in m3.js, so it was not used.
- **Hosts not used**: lodash.com, developer.chrome.com and webpack.js.org were not used in this session.

## NEEDS SOURCE count

The count is the grep result for the marker over this whole file, and it is recorded in TRACKER.md. The grep returns 18 matching lines. Two of them are not claims: the Status line at the top and the heading of this section. The other 16 are unverified claims or source gaps.
