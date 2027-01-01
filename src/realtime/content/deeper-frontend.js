/* Harder follow-ups for the React and frontend questions, keyed by question id (see content/index.js) */
export const FOLLOW_FRONTEND = {
  'react-over-angular': [
    { q: 'Your team wrote no rules, and now there are three ways of fetching data. What do you do?', a: 'I choose one with the team, write it down with a short example and use it for everything new. Old code moves over when we touch it. A lint rule forbids the other ways in new files, because a rule that only lives in a document is not followed.' },
    { q: 'When would you choose neither React nor Angular?', a: 'For a mostly static site with little interaction, plain HTML or a tool such as Astro sends far less JavaScript. And a team that already lives in a server framework with simple pages may be quicker with server rendering and a few scripts.' },
    { q: 'A year later, how do you check that the choice was right?', a: 'With the reasons we gave: how fast new people ship their first feature, how long common changes take, page speed and the bugs we keep seeing. If one is bad, I ask whether the cause is the library or our own code. Usually it is our code.' },
  ],
  'redux-vs-context': [
    { q: 'Your selector returns a new array every time. What happens?', a: '`useSelector` compares by reference, so a `filter` or `map` inside it looks like a change after every action. I memoise it with `createSelector`, or compare shallowly. React-Redux warns about this in development.' },
    { q: 'How can a store outside React be safe with concurrent rendering?', a: 'React can pause a render, and the store may change during the pause, so two components could show different values. `useSyncExternalStore` prevents that, and Redux and Zustand use it.' },
    { q: 'The filters are in Redux, and users want to share a filtered page by link. What do you change?', a: 'The filters move into the URL, which becomes the only source: components read them from the address and change them by navigating. A second copy in Redux would drift apart, for example after the Back button.' },
  ],
  'virtual-dom-reconciliation': [
    { q: 'A component is defined inside another component. Why does its input lose focus on every letter?', a: 'Each render of the outer one creates a new function, and for React a new function is a new type. So it removes the old input and builds a new one. I move the component outside and pass what it needs as props.' },
    { q: 'Two different forms are shown in the same place by a condition. Why does text typed in one appear in the other?', a: 'Same type at the same position, so React keeps the state and only updates the props. I give each a different `key`, and React treats them as two components.' },
    { q: 'You set state and read the variable on the next line. Why is it still old?', a: 'A state update does not change the variable of this render. It asks for a new one, and React groups the updates of one event into a single render. When I need the previous value, I pass a function to the setter.' },
  ],
  'slow-react-page': [
    { q: 'The rows have different heights. Does virtualisation still work?', a: 'Yes, but the rows have to be measured. I give an estimate, and the library corrects it as rows appear, for example with `measureElement` in TanStack Virtual. A poor estimate makes the scroll bar jump.' },
    { q: '`useDeferredValue` is in place, and typing still stutters. Why?', a: 'Deferring only helps if React can pause between components. One component or loop that takes 300 ms cannot be interrupted. And without `memo` on the table, the urgent render draws it anyway. The profiler tells me which it is.' },
    { q: 'Filtering and sorting now happen on the server. What must the interface handle?', a: 'Loading and errors, answers that arrive in the wrong order, and going back to the first page when a filter changes. I keep the old rows visible while new ones load, wait for a pause in typing, and use cursor pagination.' },
  ],
  'search-race-condition': [
    { q: 'How does TanStack Query avoid this race?', a: 'Each search term is its own cache key, and the component shows only the data of the current key. A late answer for “rea” is stored under “rea”. If the query function passes its `signal` to `fetch`, requests nobody waits for are also cancelled.' },
    { q: 'The same race happens with saving: two quick saves of a form. What now?', a: 'Aborting does not help, because the server may already have written the first. I send one save at a time and queue only the latest value, or send a version number so that the server refuses an older one.' },
    { q: 'What does the user see while the new results load?', a: 'The old results, clearly marked as out of date, not an empty area that flickers with each letter. When the answer arrives I replace them, and a polite live region tells screen reader users how many results there are.' },
  ],
  'ssr-ssg-csr': [
    { q: 'A server-rendered page is slow because the recommendation service is slow. What do you do?', a: 'I stream: the main content is sent at once, and the slow part later behind a `Suspense` boundary with a placeholder. The call also gets a timeout and a fallback, so the page never waits long for something optional.' },
    { q: 'A price changes. When do visitors see it on a page built with ISR?', a: 'With a time limit, the first visit after it ends still gets the old page while a new one is built. If that is too late, the admin system triggers revalidation when the price changes. Checkout always reads the database.' },
    { q: 'Can a Server Component have a click handler?', a: 'No. Its code is never sent to the browser, so it has no state and no events. The page stays on the server, and the small interactive piece, such as “Add to cart”, is a Client Component.' },
  ],
  'white-screen-after-deploy': [
    { q: 'A tab has been open for a month, longer than you keep old files. What happens?', a: 'The file is gone, the import fails, and my handler reloads once. To avoid surprising people, the app can check a small version file now and then, and offer “A new version is available”, or reload at the next page change when no form is open.' },
    { q: 'The site has a service worker. How does that change things?', a: 'It can keep serving the old `index.html` and old files long after a deployment. I fetch the HTML from the network first and tell the user when a new worker is waiting. A badly written service worker is the hardest cache to get rid of.' },
    { q: 'You release, and then roll back. Can anything break?', a: 'Tabs that already loaded the new version ask for its files, so a rollback must not delete them. And the backend must still accept requests from that newer client for a while.' },
  ],
  'slow-first-load': [
    { q: 'The largest element is a heading, not an image. What can delay it?', a: 'Usually CSS or a web font. Nothing is painted before the CSS has loaded, and some font settings hide text while the font loads. I keep blocking CSS small, use `font-display: swap` or `optional`, and preload the one font that matters.' },
    { q: 'You preload ten images to speed up the page, and it gets slower. Why?', a: 'Priority only means something if few things have it. Ten preloads compete with each other, the CSS and the scripts. I raise the priority of the one LCP image and leave the rest alone.' },
    { q: 'The fix is live, but Google’s numbers have not changed. Why?', a: 'The field data covers the last 28 days, so it moves slowly. My own measurements with the `web-vitals` library show the effect within a day, split by device and release.' },
  ],
  'too-many-effects': [
    { q: 'You use a `key` to reset a form. What else does that reset?', a: 'Everything inside: all state, focus and scroll position, and effects run again, so data may be loaded again. If only one part belongs to the user, I put the key on that part and not higher.' },
    { q: 'A child loads data and hands it to the parent with `onLoaded` in an effect. What is wrong?', a: 'Data travels upwards through an effect, with an extra render and a copy that can get out of step. I move the loading up to the parent and pass the data down, or let both read the same query cache.' },
    { q: 'A page view must be sent to analytics. Effect or event handler?', a: 'An effect, because it happens since the page is shown, not because of a click. In development it runs twice, which I ignore or filter. The page ID is a dependency, so another product counts again.' },
  ],
  'stale-closure': [
    { q: 'A socket listener has to add to the current list of messages. How?', a: 'Without reading the list at all: `setMessages((list) => [...list, msg])`. The listener always gets the current value and does not need to be registered again.' },
    { q: 'A `useCallback` with an empty dependency list is passed to a memoised child. What is the risk?', a: 'The child keeps a function that sees the values of the first render for ever. It looks like an optimisation and is a bug. I list the real dependencies, or use the functional update so that there are none.' },
    { q: 'A save takes three seconds and the user keeps typing. What must you be careful about?', a: 'The save sends the value from the moment it was called, which is right. The danger is afterwards: if I reset the field from the server’s response, I delete what was typed in the meantime.' },
  ],
  'memo-not-working': [
    { q: 'The provider passes `value={{ user, logout }}`. What happens?', a: 'A new object on each render of the provider, so every reader renders again, and `memo` does not stop it. I wrap the value in `useMemo` and the function in `useCallback`, or put data and actions into two contexts.' },
    { q: 'How do you prove that your memo helped?', a: 'I record the same interaction in the Profiler before and after, in a production build. If I see no difference, I remove the memo, because it is code that someone has to keep correct.' },
    { q: 'The React Compiler is on, and one component still renders every time. Why?', a: 'The compiler skips components that break the rules of React, for example by changing props, and its lint rules name the reason. And it cannot help if the state or context the component reads really changes.' },
  ],
  'large-form-lag': [
    { q: 'One field checks whether the email is taken. How do you avoid a request per letter?', a: 'I check when the user leaves the field or pauses, cancel the older request and ignore late answers. The server checks again when the form is sent, because someone else can take the address in between.' },
    { q: 'The user presses Send twice on a slow connection. What happens?', a: 'Disabling the button helps, but it is only comfort. The request carries an idempotency key made for this application, so the server creates one, however often the request arrives.' },
    { q: 'You release a new version of the form while people have old drafts. What happens?', a: 'A draft may have fields that no longer exist, or miss new required ones. I store a version with each draft, convert old ones where I can and never load one unchecked. What cannot be converted is shown to the user and not silently dropped.' },
  ],
  'optimistic-update': [
    { q: 'Like and then unlike are sent quickly, and the server handles them in the wrong order. What is the result?', a: 'The server ends with “liked”, and the user wanted the opposite. Sending the goal does not fix order. I send one request at a time, which TanStack Query can do with a mutation `scope`, or add a sequence number so the server ignores older ones.' },
    { q: 'The request times out. Do you roll back?', a: 'A timeout does not say whether the server saved it, so rolling back may show the wrong state. I load the truth from the server, and say it failed only if it did.' },
    { q: 'The same post is in the feed and on the detail page. How do both change?', a: 'Both have to read the same data, or `onMutate` updates every cached list that holds the post and they are reloaded at the end. If that grows, I keep posts by ID and let lists hold only IDs.' },
  ],
  'token-refresh-race': [
    { q: 'The page is reloaded, and the access token was only in memory. What happens?', a: 'It is gone. The app first calls refresh once, and until that answers it shows a loading state and sends nothing else. Otherwise every reload starts with a row of 401 errors.' },
    { q: 'How does the lock across tabs work?', a: 'With `navigator.locks.request("refresh", …)`. Inside, a tab first checks whether another one has just refreshed and, if so, takes its result. The new access token can be shared with a `BroadcastChannel`.' },
    { q: 'The refresh call itself returns a 503. Do you log the user out?', a: 'No. Only a clear 401 means that the session is over. A 503 or a lost connection means try again later, so the two get different errors, and only the first leads to the login page.' },
  ],
  'reusable-component-design': [
    { q: 'A second dialog is opened while one is open. What happens?', a: 'With `showModal()` the newer one is on top, and Escape closes it first. But stacked dialogs confuse people, so I prefer to change the content of the first one, and keep stacking for a real confirmation.' },
    { q: 'How do you add a closing animation?', a: '`close()` hides the dialog at once. I either run the animation first and close when it ends, or use CSS transitions with `@starting-style` and `allow-discrete`. I also respect `prefers-reduced-motion`.' },
    { q: 'How do you know that a change to the shared Modal did not break a team?', a: 'Tests for its behaviour, such as focus and Escape, screenshot tests, and a list of where it is used. In one repository, CI runs the tests of those screens. As a package, it gets a version and a note of what changed.' },
  ],
  'react-xss': [
    { q: 'Your server writes JSON into a `<script>` tag. How can that be attacked?', a: 'If a user’s text contains `</script>`, the browser ends the script there and reads the rest as HTML. I escape every `<` in the JSON as `\\u003c`, or use the helper of my framework.' },
    { q: 'Users want to embed videos in comments. How do you allow it safely?', a: 'Not as free HTML. The user pastes a link, I check that it is from a short list of providers, take out the video ID and build the `iframe` myself, with `sandbox` and a `frame-src` rule for those hosts.' },
    { q: 'How would you notice that somebody is trying XSS on your site?', a: 'The Content Security Policy can report blocked scripts to an address of mine. I first run it in report-only mode to see what it would break. A sudden wave of reports is worth a look, although browser extensions cause noise.' },
  ],
  'frontend-testing': [
    { q: 'A test waits with `sleep(2000)` and fails in CI. What do you change?', a: 'I wait for what the user would see, with `findByRole` or Playwright’s assertions, which retry until the element is there. A fixed wait is too long on a fast machine and too short on a slow one.' },
    { q: 'How do you test code that depends on today’s date?', a: 'I control the time, with fake timers set to a fixed date, or by passing the date in. Then I test the awkward days: month end, leap day and the clock change.' },
    { q: 'The end-to-end tests take 40 minutes. What do you do?', a: 'Run them in parallel with separate data, and log in once and reuse the session. Then I look at what they test: much of it can be faster integration tests. Only the paths that must never break need the real browser and backend.' },
  ],
  'critical-framework-vulnerability': [
    { q: 'The fixed version does not install, because another package requires the old one. What now?', a: 'I force the fixed version with `overrides` in `package.json`, run the tests, deploy, and open a task to solve it properly. If the other package really breaks, I switch off the part that uses it.' },
    { q: 'You suspect an attack. Which secrets do you replace, and in which order?', a: 'Everything the server could read, starting with what can do the most harm: database, cloud keys, payment keys and the session signing key. But first I remove the attacker’s access, or they read the new ones too.' },
    { q: 'You find an unknown process on a server. What do you **not** do?', a: 'I do not just kill it and restart, because that destroys evidence. I cut the server off, keep a snapshot and start clean servers. Then security looks at it, and there may be a legal duty to report, for example within 72 hours under the GDPR.' },
  ],
  'effect-infinite-requests': [
    { q: 'The dependency is an array of selected IDs. How do you keep it stable?', a: 'I depend on a simple value made from it, such as `ids.join(",")`, or make sure it comes from state and keeps its reference until the selection changes. An array built with `filter` during render is new every time.' },
    { q: 'The loop only happens when the API returns an empty list. Why could that be?', a: 'Probably a rule such as “if there is no data, load”. An empty answer looks like no data, so it loads again. I keep a status, idle, loading or done, and treat an empty list as a valid result.' },
    { q: 'Users report it, and you cannot reproduce it. Where do you look?', a: 'In the server logs: which users, page, release and parameters. A loop that needs certain data, such as an empty account, shows there. Then I create such an account locally.' },
  ],
  'index-as-key': [
    { q: 'Someone uses `key={Math.random()}` instead. What happens?', a: 'Every render gives every row a new key, so React removes all rows and builds them again. Typed text and focus are lost at each change, and it is slow. An ID is created once, together with the data.' },
    { q: 'Two lists on the page use the same IDs as keys. Is that a problem?', a: 'No, a key only has to be unique among the siblings of one list. If the two are joined into one array under one parent, it matters, and then I add a prefix.' },
    { q: 'After saving, a new row’s temporary ID is replaced by the server’s ID. What does the user notice?', a: 'The key changes, so the row is built again, and focus and local state are lost right after saving. I keep the temporary ID as the key while the page lives, and store the server ID beside it.' },
  ],
  'hydration-mismatch': [
    { q: 'Why not simply add `suppressHydrationWarning`?', a: 'It is meant for one known difference, such as a time stamp, and works only one level deep. It silences the message and does not fix anything. Spread over the page, it hides real bugs.' },
    { q: 'A cached page is rendered for visitors, and logged-in users see a flash. What do you do?', a: 'I keep the cached page neutral, reserve the space for the personal part and fill it in the browser, or render that part per request and stream it. A page with one user’s data is never cached for all.' },
    { q: 'An A/B test changes the text. How do you avoid a mismatch?', a: 'The variant is chosen before rendering, for example from a cookie, and server and browser use the same value. Choosing in the browser with a random number gives a mismatch or a flicker.' },
  ],
  'effect-runs-twice': [
    { q: 'Opening the page creates a chat room, and with StrictMode there are two. How do you fix it?', a: 'Creating something is an action, so it belongs to the event that caused it, such as the “New chat” button. If it must happen on arrival, the server makes it safe to repeat with a key, so two calls give one room.' },
    { q: 'The cleanup aborts the first request. Does the server still receive it?', a: 'Often it does, because it may already be on its way. For reading that does no harm. It is one more reason why writing data does not belong in an effect.' },
    { q: 'Where, outside development, can effects run again for the same screen?', a: 'When a user goes back to a page, when a tab removes and adds its content, when a `key` changes, and with `<Activity>`, which stops effects while hidden. Correct cleanup covers all of them.' },
  ],
  'input-loses-focus': [
    { q: 'A styled component is declared inside the component. Is that the same bug?', a: 'Yes. Each render creates a new component type, so everything inside it is rebuilt. Such declarations belong at the top of the file.' },
    { q: 'Someone writes `const Wrapped = withAuth(Field)` inside a component. What happens?', a: 'The same again: a new type on every render, so the field is replaced each time. A higher-order component is applied once, outside.' },
    { q: 'The focus is lost only when results appear. What could cause that?', a: 'The tree around the input changes shape, for example a different wrapper is returned when there are results. React compares type and position, so the input is rebuilt. I keep the structure and change only the parts that differ.' },
  ],
  'loading-waterfall': [
    { q: 'You now start all requests at once. What can go wrong?', a: 'They hit the server in one burst, and one failure must not take the page down. Over HTTP/1.1 the browser also runs only about six per host. I separate required from optional ones, and measure again.' },
    { q: 'The images are the last step. How do you start them earlier?', a: 'The browser learns their addresses only from the data. If an address follows from the ID, I can preload the main image early. Otherwise I show a small placeholder and set the size, so that nothing jumps.' },
    { q: 'You prefetch when the mouse is over a link. What does that cost?', a: 'Requests for pages that are never opened, and on a long list a moving mouse can start dozens. I wait a moment before starting, cache the result, and skip it on data-saving connections.' },
  ],
  'filters-lost-on-back': [
    { q: 'Two filters are changed in the same moment, and one is lost. Why?', a: 'Both changes started from the same old address, and the second replaced the first. The callback form of `setSearchParams` does not queue updates as `setState` does. I apply all changes to one address in one call.' },
    { q: 'A shared link contains a category that no longer exists. What do you show?', a: 'I drop unknown values while reading, show the results for the rest and say that a filter is no longer available. A shared link should never end on an error page.' },
    { q: 'The list scrolls without end. How does Back return to the same place?', a: 'The URL is not enough. The loaded pages must still be in the cache, and the position is restored after the list is drawn. I can remember the first visible item instead of a number of pixels.' },
  ],
  'logout-in-other-tab': [
    { q: 'The same login is used on `app.example.com` and `admin.example.com`. Does your channel reach both?', a: 'No, a `BroadcastChannel` works only within one origin. The server is the truth: every request after logout fails, and both apps check the session when they become visible, or the server pushes the event to both.' },
    { q: 'A save is running in one tab while the user logs out in another. What should happen?', a: 'The server checks the session when it handles the request, so a late save is refused. It must never be sent again under another user’s login. The same user can be offered the unsaved text after logging in.' },
    { q: 'Why is clearing `localStorage` not enough?', a: 'Personal data can also be in IndexedDB, the HTTP cache, a service worker cache and the memory of open tabs. At logout the server can send `Clear-Site-Data`, in browsers that support it, and the tabs load a fresh page.' },
  ],
  'keyboard-cannot-use-menu': [
    { q: 'A size is sold out, and a disabled radio button is skipped by the keyboard. Is that all right?', a: 'A blind user may then never learn that the size exists but is sold out. I can keep it reachable, mark it with `aria-disabled`, say “sold out” and refuse the choice with a message. I would test that with users.' },
    { q: 'The price changes when a size is chosen. How does a screen reader user find out?', a: 'Nothing is announced by itself. I put the price into a polite live region that is already on the page, so the change is read without moving the focus.' },
    { q: 'How do you stop this from coming back with the next redesign?', a: 'Teams use shared components that are already accessible. CI runs axe on the main pages, tests find elements by role and name, and checkout is tried with the keyboard only before a release.' },
  ],
  'use-client-everywhere': [
    { q: 'A Server Component passes a date and a function to a Client Component. What happens?', a: 'The date arrives. A normal function cannot cross the boundary and causes an error, because code is not data. A server function marked with `"use server"` can be passed, and calling it is a request to the server.' },
    { q: 'Where do you put a theme provider that uses context?', a: 'In its own Client Component that takes `children`, used in the layout. The children can still be Server Components, because the layout, which runs on the server, imports them.' },
    { q: 'How do you find out what made the bundle large?', a: 'With a bundle analyser, which shows every module sent to the browser. I follow the import chain up to the `"use client"` file that brings it in, and move that line further down.' },
  ],
  'five-teams-one-frontend': [
    { q: 'Two teams need different versions of the design system. What then?', a: 'In one app that is very hard, and that is also a benefit: an upgrade moves everyone. If old and new must live side by side for a while, the new components get new names and the old ones a date to be deleted.' },
    { q: 'How will you know whether your change helped?', a: 'I write the numbers down first: time from merge to production, how often a release is stopped or rolled back, and how long CI takes. If they do not improve in some months, the problem was somewhere else.' },
    { q: 'Checkout must release during a sale while everyone else is frozen. How?', a: 'Flags let others merge without showing anything, but their code still ships with mine. If checkout must be truly independent, that is a real reason to give it its own app under its own path.' },
  ],
  'rendered-more-hooks': [
    { q: 'A custom hook returns early before its `useState`. Is that the same problem?', a: 'Yes. The hooks inside a custom hook count as hooks of the component that calls it. An early return in the hook changes the order just as it would in the component.' },
    { q: 'Someone renders rows with `{Row(props)}` instead of `<Row />`. What can happen?', a: 'The hooks in `Row` are then counted as hooks of the parent. When the number of rows changes, the order changes and the page crashes. With `<Row />`, each row has its own.' },
    { q: 'An error boundary catches the crash. Is that good enough?', a: 'It keeps the rest of the page alive, but the feature is still broken for everyone whose data loads. The code has to be fixed, and the lint rule has to fail the build so that it cannot be merged again.' },
  ],
};
