# Session 5: State topics 1–10

Status: drafted. WebFetch is not available in this session, so every source was opened with the web-fetch agent, as in S3 and S4. The agent returned verbatim quotes from each page, and the quotes below come from those reports. Real-world examples were searched with WebSearch, and a candidate was used only after it was opened. Lines marked NEEDS SOURCE have no verified support yet.

Sources that could not be reached: none. All pages below loaded. Some TanStack Query pages were marked "non-preapproved source" by the fetch tool, but their text was returned.

Real-world examples: one verified example, Duolingo's mobile app, is used for topic 10. The other nine topics say "No public example verified yet." Search results that were tutorials, personal write-ups, conference event pages, or vendor posts were not used.

---

## 1. Local vs Global State

**Plain explanation.** Local state belongs to one component, such as whether a dropdown is open. Global state is shared by parts of the app that are far apart, such as the current user or a cart. React's rule for sharing is to move the state to the nearest common ancestor. React says you "remove state from both of them, move it to their closest common parent, and then pass it down to them via props."

**Say it to the interviewer.** "I keep state in the component that uses it. When two siblings need the same value, I lift it to their closest common parent. I only go global when many distant parts need it. Before I add a store, I check whether the value is really server data or URL data, because those have better homes."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: local state is simple to read, test and change, and it cannot be broken by unrelated code.
- Cost: lifting state means passing it down through props, and a far-away consumer needs the value to travel through every layer in between. (NEEDS SOURCE for the claim that "most global state is really server state or URL state" in the tip.)

**Likely follow-ups.**
1. *What is the "closest common parent"?* React describes the situation in which two components need the same state, and says to move it to the parent they both sit under. Source: [react.dev, Sharing State Between Components](https://react.dev/learn/sharing-state-between-components). Quote: "To do it, remove state from both of them, move it to their closest common parent, and then pass it down to them via props."
2. *When should I use context instead of props?* React says: "Context lets the parent component make some information available to any component in the tree below it." Source: [react.dev, Passing Data Deeply with Context](https://react.dev/learn/passing-data-deeply-with-context). The page goes on to say this happens "without passing it explicitly through props."
3. *Why keep a value in one place?* React says: "Removing redundant and duplicate data from state helps ensure that all its pieces stay in sync." Source: [react.dev, Choosing the State Structure](https://react.dev/learn/choosing-the-state-structure). This is why the tip warns against copying state into a second store.

**Sources**
- https://react.dev/learn/sharing-state-between-components (opened; title "Sharing State Between Components")
- https://react.dev/learn/passing-data-deeply-with-context (opened; title "Passing Data Deeply with Context")
- https://react.dev/learn/choosing-the-state-structure (opened; title "Choosing the State Structure")

---

## 2. Context API

**Plain explanation.** React Context passes a value down the component tree without passing props at every level. Components that read the context are updated when its value changes. React's createContext page says: "If the passed context values change, React will re-render the components reading the context as well."

**Say it to the interviewer.** "Context is good for values that change rarely, such as theme, locale or the signed-in user. Every component that reads the context re-renders when its value changes, so I do not put a fast-changing value in a single context. If a value changes often, I use a store with selectors, so only the readers of the changed part re-render."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: no props need to pass through components in between, and the value is available anywhere below the provider.
- Cost: a change re-renders every reader. This follows from the React sentence above, so a value that changes often will re-render all its consumers. (NEEDS SOURCE for the claim that splitting contexts is the fix. The tip recommends it, but no page was opened for it.)

**Likely follow-ups.**
1. *What does Context do?* React says: "Context lets the parent component make some information available to any component in the tree below it." Source: [react.dev, Passing Data Deeply with Context](https://react.dev/learn/passing-data-deeply-with-context).
2. *Do all readers re-render?* React says: "If the passed context values change, React will re-render the components reading the context as well." Source: [react.dev, createContext](https://react.dev/reference/react/createContext).
3. *What is the alternative for fast-changing values?* Zustand's README says: "Select your state and the component will re-render on changes." Source: [Zustand on GitHub](https://github.com/pmndrs/zustand). This is the selector model the tip describes.

**Sources**
- https://react.dev/learn/passing-data-deeply-with-context (opened)
- https://react.dev/reference/react/createContext (opened; title "createContext")
- https://github.com/pmndrs/zustand (opened)

---

## 3. Redux Toolkit

**Plain explanation.** Redux Toolkit is the official way to write Redux. `createSlice` defines a slice of state and its reducers in one place. Its reducers can be written with what looks like mutation, because Immer turns those edits into a new state. Redux Toolkit also includes data fetching and caching, which the Redux docs call RTK Query. The Redux docs say: "Redux Toolkit also includes a powerful data fetching and caching capability that we've dubbed "RTK Query"."

**Say it to the interviewer.** "I use Redux Toolkit when a team needs shared conventions and a clear update trail. `createSlice` keeps the reducer and actions together, and the reducers can use simple assignments because Immer handles immutability. The DevTools let us inspect every action. For a small app with little shared state, it is more than I need."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: one set of conventions, built-in immutability, RTK Query for server data, and DevTools support. Redux Toolkit's configureStore "enables use of the Redux DevTools Extension."
- Cost: more setup than a small store, and a team has to learn Redux concepts. (NEEDS SOURCE for the boilerplate claim. The tip says "avoid it for a small app," but this is a judgement call, and no page was opened for it.)

**Likely follow-ups.**
1. *Why can reducers use "mutate"?* The createSlice page says: "This object will be passed to createReducer, so the reducers may safely "mutate" the state they are given." Source: [Redux, createSlice](https://redux.js.org/toolkit/api/createSlice).
2. *What is RTK Query?* The Redux Toolkit getting-started page says: "Redux Toolkit also includes a powerful data fetching and caching capability that we've dubbed "RTK Query"." Source: [Redux, Getting Started](https://redux.js.org/toolkit/introduction/getting-started).
3. *How do mutations become immutable updates?* Immer's introduction says: "Those mutations are recorded and used to produce the next state once the recipe is done." Source: [Immer, Introduction](https://immerjs.github.io/immer/).

**Sources**
- https://redux.js.org/toolkit/api/createSlice (opened via redirect from redux-toolkit.js.org; title "createSlice | Redux")
- https://redux.js.org/toolkit/introduction/getting-started (opened via redirect; title "Getting Started | Redux")
- https://immerjs.github.io/immer/ (opened; title "Introduction to Immer | Immer")

---

## 4. Zustand

**Plain explanation.** Zustand is a small store that you use through a hook. Components subscribe to the part of state they select. Zustand's README says: "Use the hook anywhere, no providers are needed." It also says: "Select your state and the component will re-render on changes."

**Say it to the interviewer.** "Zustand is my pick for a medium app. There is no provider to wrap the tree, and components select only the slice they need, so they re-render only when that slice changes. I keep one store per domain, so the global state stays small."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: no providers, little boilerplate, and selective re-renders.
- Cost: a store is still global, so it can grow into a dumping ground if the team is not careful. (NEEDS SOURCE for this claim. It is advice, and no page was opened for it.)

**Likely follow-ups.**
1. *Does Zustand need a provider?* The README says: "Use the hook anywhere, no providers are needed." Source: [Zustand on GitHub](https://github.com/pmndrs/zustand).
2. *Why does selecting state matter?* The README says: "Select your state and the component will re-render on changes." Source: [Zustand on GitHub](https://github.com/pmndrs/zustand). Selecting only the value a component reads keeps unrelated updates from reaching it.
3. *What do Redux users get in the way of devtools?* The Redux getting-started page lists the DevTools as part of configureStore: "enables use of the Redux DevTools Extension." Source: [Redux, Getting Started](https://redux.js.org/toolkit/introduction/getting-started). This is the comparison point for the tip's "devtools" mention. The Zustand middleware for devtools is NEEDS SOURCE.

**Sources**
- https://github.com/pmndrs/zustand (opened; title "GitHub - pmndrs/zustand: Bear necessities for state management in React")
- https://redux.js.org/toolkit/introduction/getting-started (opened via redirect)

---

## 5. Server State

**Plain explanation.** Server state is data that lives on a server. The browser holds only a copy, which can be stale, shared, and changed by other people. Treating it as ordinary client state, such as copying it into a Redux slice by hand, means writing the caching and refresh rules yourself. TanStack Query's overview says it "makes fetching, caching, synchronizing and updating server state in your web applications a breeze."

**Say it to the interviewer.** "I treat server data as a cache with its own rules: loading, error, refetch and invalidation. I use a library such as TanStack Query for that, and keep Zustand or Redux for UI state only. Copying server data into a store by hand is where stale data comes from."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: caching, refetching and invalidation come from one tool instead of hand-written code.
- Cost: the browser copy can be stale, so the team must decide how fresh it must be. The TanStack docs say: "Query instances via useQuery or useInfiniteQuery by default consider cached data as stale." (NEEDS SOURCE for the claim that the library handles deduplication, which the tip lists. The overview page did not state it, so it is not used here.)

**Likely follow-ups.**
1. *What does TanStack Query do?* The overview says the library "makes fetching, caching, synchronizing and updating server state in your web applications a breeze." Source: [TanStack Query, Overview](https://tanstack.com/query/latest/docs/framework/react/overview).
2. *Why is cached data stale by default?* The Important Defaults page says: "Query instances via useQuery or useInfiniteQuery by default consider cached data as stale." Source: [TanStack Query, Important Defaults](https://tanstack.com/query/latest/docs/framework/react/guides/important-defaults).
3. *How do writes differ from reads?* The Mutations page says: "Unlike queries, mutations are typically used to create/update/delete data or perform server side-effects." Source: [TanStack Query, Mutations](https://tanstack.com/query/latest/docs/framework/react/guides/mutations).

**Sources**
- https://tanstack.com/query/latest/docs/framework/react/overview (opened; H1 "Overview")
- https://tanstack.com/query/latest/docs/framework/react/guides/important-defaults (opened; H1 "Important Defaults")
- https://tanstack.com/query/latest/docs/framework/react/guides/mutations (opened; H1 "Mutations")

---

## 6. TanStack Query

**Plain explanation.** TanStack Query provides `useQuery` for reads and `useMutation` for writes. Each query has a key. The Query Keys page says: "Query keys have to be an Array at the top level." Nested keys such as `["todos", id]` let you invalidate a whole group or one item. For speed on navigation, the Prefetching page says: "you can use prefetching to populate the cache with that data ahead of time."

**Say it to the interviewer.** "I give each query a stable array key, with the most general part first, so I can invalidate a group. I set staleTime on purpose instead of accepting the default. After a mutation, I invalidate the affected keys. For navigation I prefetch the data the next screen will need."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: fetching, caching, and invalidation are one consistent model, and keys make cache rules easy to target.
- Cost: keys have to be designed carefully. A wrong key means stale or missing data. (NEEDS SOURCE for the claim that the tip's "targeted invalidation" is cheaper than refetching all data. No page was opened for that comparison.)

**Likely follow-ups.**
1. *Why must keys be arrays?* The Query Keys page says: "Query keys have to be an Array at the top level." Source: [TanStack Query, Query Keys](https://tanstack.com/query/latest/docs/framework/react/guides/query-keys).
2. *Is data fresh by default?* The Important Defaults page says: "Query instances via useQuery or useInfiniteQuery by default consider cached data as stale." Source: [TanStack Query, Important Defaults](https://tanstack.com/query/latest/docs/framework/react/guides/important-defaults).
3. *Is prefetchQuery still the way to prefetch?* The Prefetching page says: "These tips replace the use of the now deprecated prefetchQuery and ensureQueryData methods." Source: [TanStack Query, Prefetching](https://tanstack.com/query/latest/docs/framework/react/guides/prefetching). The tip's `prefetchQuery` advice is therefore out of date and should not be used in new code.

**Sources**
- https://tanstack.com/query/latest/docs/framework/react/guides/query-keys (opened; H1 "Query Keys")
- https://tanstack.com/query/latest/docs/framework/react/guides/important-defaults (opened)
- https://tanstack.com/query/latest/docs/framework/react/guides/prefetching (opened; H1 "Prefetching & Router Integration")

---

## 7. Normalized State

**Plain explanation.** Normalized state stores each item once, by ID, and other data refers to it by that ID. The Redux docs say each data table "should store the individual items in an object, with the IDs of the items as keys". (The sentence continues.) This prevents one entity from existing in two copies that drift apart. The Redux docs say: "When a piece of data is duplicated in several places, it becomes harder to make sure that it is updated appropriately."

**Say it to the interviewer.** "I store each entity once, in a table keyed by ID, and the lists hold only IDs. When a user changes, I update one entry, and every view that shows it stays correct. For a large graph of related data, Redux Toolkit's createEntityAdapter gives me the CRUD reducers and selectors."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: one copy per entity means one update per change.
- Cost: reads take an extra lookup by ID, and the code is more verbose than nested objects. (NEEDS SOURCE for the lookup cost and the verbosity claim, which the tip implies but no page was opened for.)

**Likely follow-ups.**
1. *Why store items by ID?* The Normalizing State Shape page says each data table "should store the individual items in an object, with the IDs of the items as keys." Source: [Redux, Normalizing State Shape](https://redux.js.org/usage/structuring-reducers/normalizing-state-shape).
2. *What goes wrong with duplicated data?* The same page says: "When a piece of data is duplicated in several places, it becomes harder to make sure that it is updated appropriately." Source: [Redux, Normalizing State Shape](https://redux.js.org/usage/structuring-reducers/normalizing-state-shape).
3. *What does createEntityAdapter give me?* The createEntityAdapter page says it is "A function that generates a set of prebuilt reducers and selectors for performing CRUD operations on a" (the sentence continues with "normalized state structure"). Source: [Redux, createEntityAdapter](https://redux.js.org/toolkit/api/createEntityAdapter).

**Sources**
- https://redux.js.org/usage/structuring-reducers/normalizing-state-shape (opened; title "Normalizing State Shape | Redux")
- https://redux.js.org/toolkit/api/createEntityAdapter (opened via redirect; title "createEntityAdapter | Redux")

---

## 8. Derived State

**Plain explanation.** Derived state is a value that can be calculated from other state, such as a filtered list or a total price. It should not be stored as a separate field, because two copies can drift apart. The React docs say: "Removing redundant and duplicate data from state helps ensure that all its pieces stay in sync."

**Say it to the interviewer.** "I store the raw data and compute the rest. If I store both the list and the count, they can disagree after an update. So a count, a total or a filtered view is calculated from the list when it renders, and a selector gives me the same result for the same input."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: one source of truth, so the derived value is correct by construction.
- Cost: the calculation runs again when the inputs change. (NEEDS SOURCE for the claim that memoization avoids this cost. The tip recommends memoized selectors, but no page on memoization was opened in this session.)

**Likely follow-ups.**
1. *Why not store the total?* React says: "Removing redundant and duplicate data from state helps ensure that all its pieces stay in sync." Source: [react.dev, Choosing the State Structure](https://react.dev/learn/choosing-the-state-structure).
2. *What does it mean for a value to stay in sync?* The same sentence applies. If two copies can differ, the UI can show a count that does not match the list. The fix is to keep one copy and calculate the other.
3. *How do state libraries expose derived values?* Zustand's README says: "Select your state and the component will re-render on changes." Source: [Zustand on GitHub](https://github.com/pmndrs/zustand). Selectors are where derived values are usually written in these libraries.

**Sources**
- https://react.dev/learn/choosing-the-state-structure (opened; title "Choosing the State Structure")
- https://github.com/pmndrs/zustand (opened)

---

## 9. Immutability

**Plain explanation.** An immutable value cannot change, so an update creates a new value. MDN says: "An immutable value is one whose content cannot be changed without creating an entirely new value." React says: "Instead of mutating them, you should always replace them." Change detection then only has to compare references. `structuredClone` makes a copy: MDN says it "creates a deep clone of a value using the structured clone algorithm."

**Say it to the interviewer.** "I never change an object that React or a store already holds. I replace it with a new one, so React can see the change. For a deep copy I use `structuredClone`. In Redux Toolkit I can write what looks like mutation, because Immer turns those edits into a new state."

**Real-world example.** No public example verified yet.

**Trade-offs.**
- Gain: change detection is a simple reference check, and history and undo stay correct.
- Cost: copying costs memory and time for large objects. (NEEDS SOURCE for the cost claim. No page was opened that quantifies it.)

**Likely follow-ups.**
1. *What is an immutable value?* MDN says: "An immutable value is one whose content cannot be changed without creating an entirely new value." Source: [MDN, Immutable (glossary)](https://developer.mozilla.org/en-US/docs/Glossary/Immutable).
2. *What does structuredClone do?* MDN says: "creates a deep clone of a value using the structured clone algorithm." Source: [MDN, structuredClone()](https://developer.mozilla.org/en-US/docs/Web/API/Window/structuredClone).
3. *How does Immer help?* Immer's introduction says: "Those mutations are recorded and used to produce the next state once the recipe is done." Source: [Immer, Introduction](https://immerjs.github.io/immer/). React also says: "Instead of mutating them, you should always replace them." Source: [react.dev, Updating Objects in State](https://react.dev/learn/updating-objects-in-state).

**Sources**
- https://react.dev/learn/updating-objects-in-state (opened; title "Updating Objects in State")
- https://developer.mozilla.org/en-US/docs/Glossary/Immutable (opened; title "Immutable - Glossary | MDN")
- https://developer.mozilla.org/en-US/docs/Web/API/Window/structuredClone (opened; title "Window: structuredClone() method - Web APIs | MDN")
- https://immerjs.github.io/immer/ (opened)

---

## 10. Optimistic Updates

**Plain explanation.** An optimistic update shows the expected result at once, before the server confirms it. If the request fails, the UI goes back to the earlier state. TanStack Query says: "React Query provides two ways to optimistically update your UI before a mutation has completed." Its guide also says: "In this event, you can instead choose to roll back your update." React's `useOptimistic` hook is for this case too: "useOptimistic is a React Hook that lets you optimistically update the UI."

**Say it to the interviewer.** "For a like or a toggle, I update the UI at once and send the request. I keep the previous value. If the server rejects it, I roll back to that value and tell the user. When the request settles, I refetch the affected queries, so the UI matches the server. That makes the app feel instant, and the cost is that the state is briefly duplicated."

**Real-world example.** Duolingo's mobile app. Its engineering blog post, "Seeing the future: frontend prediction in Duolingo's mobile app," describes the same pattern under the name frontend prediction. The post says the pattern is "a technique where the app updates the UI based on a prediction of what the backend response will be." It also says "This approach is used in many places throughout Duolingo," and that this includes places "where we need offline support or want to minimize user-perceived delays." Source: [Duolingo blog, Seeing the future: frontend prediction](https://blog.duolingo.com/frontend-prediction/). Note: this is a mobile app, not a web app, and the post's author is named only in the byline.

**Trade-offs.**
- Gain: the UI responds at once, so the action feels instant.
- Cost: the UI and the server are briefly different, and the same value is stored twice. Duolingo's post says: "However, this introduces state duplication." It adds that "Both frontend and backend are responsible for incrementing the counter." (The tip's claim that it fits any like or toggle is the team's own judgement and is not verified by a page. NEEDS SOURCE.)

**Likely follow-ups.**
1. *What happens when the request fails?* TanStack's guide says: "In this event, you can instead choose to roll back your update." Source: [TanStack Query, Optimistic Updates](https://tanstack.com/query/latest/docs/framework/react/guides/optimistic-updates).
2. *Is there a React built-in for this?* The React reference says: "useOptimistic is a React Hook that lets you optimistically update the UI." Source: [react.dev, useOptimistic](https://react.dev/reference/react/useOptimistic).
3. *Why refetch after the request?* The TanStack example includes the comment "// Always refetch after error or success:" before its invalidation call. Source: [TanStack Query, Optimistic Updates](https://tanstack.com/query/latest/docs/framework/react/guides/optimistic-updates). This is a code comment in the example, not a prose rule, so it shows the pattern but is not a general requirement.

**Sources**
- https://tanstack.com/query/latest/docs/framework/react/guides/optimistic-updates (opened; H1 "Optimistic Updates")
- https://react.dev/reference/react/useOptimistic (opened; title "useOptimistic")
- https://blog.duolingo.com/frontend-prediction/ (opened; headline "Seeing the future: frontend prediction in Duolingo's mobile app")

---

## Source gaps

- No fetch failures in this session. All pages listed above loaded.
- TanStack Query Optimistic Updates page: no prose sentence describes invalidation after settle. The only support is a code comment, so the claim about refetching is marked as such.
- TanStack Query overview: does not say the library deduplicates requests. The tip's deduplication claim is NEEDS SOURCE.
- Redux Toolkit trade-offs and the "small app" advice (topic 3): no page opened that discusses them.
- Memoized selectors and computing during render (topic 8): the React memoization page was not opened in this session.
- Real-world examples searched but not used: a PrimeStack post on moving from Redux Toolkit to Zustand, and a LeoVegas session on Zustand in production. Neither page's content was opened, so neither is used. Other results were tutorials, personal blogs, or community posts.
- Topic 10 example: the Duolingo post is a mobile app. It is cited as an example of the pattern, not of a web app.

## NEEDS SOURCE count

The count is recorded in TRACKER.md, with the grep result taken after the file was written.
