/* Longer explanations for Frontend Interviews, lesson id -> { q: one per follow-up question, t: one per term }, in the same order as the lesson. */
export default {
  'frontend-design-framework': {
    q: [
      "Example: for a chat app, a backend candidate talks about message storage and delivery. You talk about how 10,000 messages stay smooth to scroll, what the user sees while a message is being sent, and what happens in a tunnel. Data model and API still matter, but as seen from the browser.",
      "Example for a shop: product pages are server-rendered so that search engines and slow phones get content at once, the help pages are built statically, and the admin area is client-rendered because nobody searches for it. Mention the cost too: SSR needs servers, and the page may look ready before its buttons work.",
    ],
    t: [
      "They differ in *when* the HTML is made: in the browser, for each request, or once during the build. A blog suits SSG, a personalised home page SSR, and an internal dashboard CSR.",
      "Until it finishes, buttons are visible but do nothing. If server and browser render different content, such as the current time, React reports a mismatch and may render that part again.",
      "Example: `users: { 7: {...} }`, while posts hold only `authorId: 7`. When the user changes their name, you update one place, and every post shows the new name immediately.",
      "Good for likes and for reordering lists. Avoid it for payments, where showing success too early is worse than waiting. Keep the previous state, so that you can restore it exactly.",
    ],
  },
  'rendering-pipeline': {
    q: [
      "The browser shows nothing until it has the CSS from the head, so each blocking file delays the first pixel. Example: a 300 KB stylesheet and a script without `defer` can cost over a second on a slow phone. Do not preload everything, because then the preloads compete with each other for the connection.",
      "Changing `left` can make the browser recalculate positions and repaint in every frame, with only about 16 ms available at 60 frames per second. `transform` and `opacity` usually skip both steps, and they stay smooth even while JavaScript is busy, if they run as a CSS animation. Use `will-change` sparingly, since each layer costs memory.",
    ],
    t: [
      "It runs on its own thread, so a CSS animation of `transform` keeps moving even when JavaScript blocks the main thread. Too many layers use a lot of graphics memory on phones.",
      "It adapts to the screen's refresh rate and pauses in background tabs, which `setInterval` does not do in step with painting. Calculate movement from the timestamp, or animations run twice as fast on 120 Hz screens.",
      "A click during a 400 ms task waits until the task is over, so the page feels frozen. Split the work into pieces and give control back in between, for example with `scheduler.yield()` or `setTimeout`.",
      "Useful for things the browser discovers late, such as a font named inside a stylesheet or the main image. Without the right `as` attribute the file may be downloaded twice.",
    ],
  },
  'css-layout': {
    q: [
      "Name the reason as well: grid gives the child a cell as large as the parent, and `place-items` centres it on both axes, without knowing its size. The parent needs a height, such as `min-height: 100dvh`, or there is nothing to centre in vertically. That missing height is the usual reason why it 'does not work'.",
      "Read it as three numbers: `#nav .item a` is 1-1-1 and beats `.menu .item a`, which is 0-2-1, because ids are compared first. Ten classes never beat one id. `:where()` counts as zero, which is useful for defaults, and cascade layers (`@layer`) decide before specificity is compared at all.",
      "They work well together: grid for the page with header, sidebar and content, and flexbox inside the header. A quick test is whether items in the second row should line up with those in the first. If yes, take grid. `repeat(auto-fit, minmax(240px, 1fr))` gives a responsive gallery without a media query.",
    ],
    t: [
      "Only when two rules weigh the same does the later one win. Keep it low by using single classes, and you will rarely need `!important` to override something.",
      "This is why `z-index: 9999` sometimes has no effect: the element is locked inside a parent that lies below another one. Render modals at the end of the body, or use `<dialog>`.",
      "Phones then load the simple layout without having to undo desktop rules. Choose breakpoints where *your content* starts to look wrong, and not by the sizes of particular devices.",
    ],
  },
  'react-rendering': {
    q: [
      "Measure first with the React Profiler: is it the 10,000 DOM nodes or the repeated rendering? With virtualisation only about 30 rows exist, whatever the length of the list. If typing in a filter is slow, `useDeferredValue` keeps the input responsive while the list follows. Virtualised rows are missing for the browser's own page search, so offer a search field.",
      "Example: `<Ctx.Provider value={{ user, theme }}>` creates a new object whenever the parent renders, so every consumer renders too, even if it only needs the theme. `React.memo` does not protect a consumer from this. Put values that change often in their own context, or use a store with selectors, such as Zustand.",
    ],
    t: [
      "React is the single source of truth, so you can validate or format while typing. The alternative, an uncontrolled input, keeps its value in the DOM and suits large forms with fewer renders.",
      "Context is a way to pass data down and not a tool for frequently changing state. A theme or the current user is ideal, while a mouse position is not.",
      "While a child waits for its code or data, the nearest boundary shows a fallback. Place several small ones, so that one slow section does not replace the whole page with a spinner.",
      "With `startTransition` you mark an update as less urgent, so a key press can interrupt it. Rendering may therefore run more than once, and components must not cause side effects while rendering.",
    ],
  },
  'react-hooks': {
    q: [
      "Objects and functions created during rendering are new each time, so an effect with `[options]` runs after every render, and can loop for ever if it sets state. Create them inside the effect or depend on simple values such as `options.id`. In development, Strict Mode runs effects twice on mount to reveal missing cleanup.",
      "The effect ran once, so its callback remembers the variable from that first render, where it was 0, and sets it to 1 again and again. The functional update does not read the old variable but receives the latest value from React. Return `() => clearInterval(id)` too, or the timer continues after the component is gone.",
      "Example: `useCallback` alone does not make anything faster. It helps only if the function goes to a child wrapped in `memo` or into a dependency array. Use `useMemo` for truly expensive calculations and `useRef` for a timer id or a DOM element. The React Compiler can add much of this memoisation automatically.",
    ],
    t: [
      "Every render has its own copy of props and state, and a function keeps the ones it was created with. The lint rule `exhaustive-deps` finds most cases, so do not silence it.",
      "It runs before the effect runs again and when the component is removed. Without it, listeners pile up, and an old request can overwrite the result of a newer one.",
      "Example: `useDebounce(value, 300)` or `useOnlineStatus()`. Two components using the same hook share the *logic* and not the state, since each call has its own.",
    ],
  },
  'frontend-state-data': {
    q: [
      "Example: a user types 'rea' and then 'react'. The answer for 'rea' is slower and arrives last, so the list shows the wrong results under 'react'. Call `controller.abort()` in the effect's cleanup, and ignore the `AbortError`. Debouncing reduces the number of requests but does not prevent this problem. TanStack Query solves it through its keys.",
      "Example: logging out in one tab should log out all of them. Send a message through `BroadcastChannel`, and let the others clear their data. The `storage` event fires only in the *other* tabs, not in the one that wrote. A tab that was asleep may have missed messages, so also check the state when it becomes visible again.",
    ],
    t: [
      "The user sees something immediately and the correct data a moment later. Avoid it where old data does harm, such as a price at checkout, and show a small sign while refreshing.",
      "After adding a comment, mark the comment list as outdated so that it loads again. Forgetting one place is the usual bug, so organise keys in a hierarchy such as `['posts', 7, 'comments']`.",
      "Three components on a page need the current user, yet only one request is sent and all share its answer. Without it, you would have to load at the top and pass the data down.",
      "For example when the mouse rests on a link, which gives you about 200 ms head start. Do not overdo it: on mobile data, users pay for pages that they never open.",
    ],
  },
  'web-performance': {
    q: [
      "Ask first *what* is slow: loading, reacting or scrolling? That leads to a metric: LCP for loading (good up to 2.5 s), INP for reacting (up to 200 ms), CLS for jumping content (up to 0.1). Example: LCP is 5 s because the main picture is loaded lazily. Repair that one thing and measure again.",
      "Example: Lighthouse reports 95 on your fast laptop, while real users on older phones wait 6 seconds. Google's ranking uses field data, at the 75th percentile. Lab data is there to find causes and to stop regressions before a release, field data to learn whether users really notice an improvement.",
    ],
    t: [
      "Somebody who opens the login page should not download the chart library of the dashboard. Split by route first, then by heavy parts such as an editor, using `import()` when they are needed.",
      "It needs ES modules, since `import` can be analysed without running the code. A package with side effects or in the older CommonJS format often stays in the bundle completely.",
      "Example: at most 170 KB of compressed JavaScript for the start page. Without a limit, each new library seems small, and after a year the page is twice as heavy without anybody having decided it.",
      "The `web-vitals` library sends the values from each visit. Split them by device, country and page, because a good overall figure can hide one group with a very bad experience.",
    ],
  },
  'design-news-feed-ui': {
    q: [
      "Example: you estimate 300 px per post, measure the real height with a `ResizeObserver` once it is on screen, and store it by post id. If a post *above* the visible area turns out larger, correct the scroll position by the difference, or the content jumps. Give images a fixed `aspect-ratio`, so that they do not change the height later.",
      "Do not insert new posts at the top by yourself, because the text somebody is reading would move away. After a lost connection, ask for everything since the last known id. For a feed, checking every 30–60 seconds is often sufficient and much simpler. Ignore posts already in the store, since the user's own post can arrive twice.",
    ],
    t: [
      "With 5,000 posts loaded, only about 15 exist in the DOM, so memory use and scrolling stay steady. Keep a few extra rows above and below, or fast scrolling shows empty areas.",
      "Place an invisible element near the end of the list and load the next page when it comes into view. It replaces scroll listeners, which run constantly and force the browser to calculate positions.",
      "It should have the same size as the real content, so that nothing jumps when the data arrives. For waits below about 200 ms show nothing, since a brief flash is more disturbing.",
      "Example: `<div aria-live=\"polite\">5 new posts</div>`. Polite waits until the reader has finished, while assertive interrupts and is only for errors. The element must exist before its text changes.",
    ],
  },
  accessibility: {
    q: [
      "Automated tools find only about a third to a half of all problems. They notice a missing label but not one that makes no sense. So put the mouse away for five minutes: can you reach everything, see where you are, and leave every menu? Then test zooming to 200% and the main task with VoiceOver or NVDA.",
      "The native `<dialog>` element with `showModal()` already gives you much of this: Esc closes it, the page behind cannot be used, and focus moves inside. You still need a title connected by `aria-labelledby`, and you should check where focus goes after closing. Without that, keyboard users land at the start of the page.",
    ],
    t: [
      "The levels are A, AA and AAA, and laws usually demand AA. It includes, for example, a contrast of 4.5:1 for normal text and that everything can be used by keyboard.",
      "It relies on the meaning of your HTML: a `<button>` is announced as a button, a clickable `<div>` as nothing at all. Users often jump from heading to heading, so their order matters.",
      "Without it, Tab moves to links hidden behind the dialog, and the user no longer knows where they are. The `inert` attribute on the rest of the page does this without extra code.",
      "For some people, large movements cause dizziness or nausea. Replace sliding and zooming by a simple fade, and stop videos that start by themselves; information must not depend on the animation.",
    ],
  },
  'frontend-security': {
    q: [
      "Examples: a comment containing a script that every reader runs (stored), a search page that prints the term from the link (reflected), and `el.innerHTML = location.hash` (DOM). The cure is the same: treat input as text and encode it for the place where it appears. React does this, except with `dangerouslySetInnerHTML` and `javascript:` links.",
      "The browser often even *sends* the request and only hides the answer from the page, so a simple POST may already have had its effect. That is why CSRF needs its own protection, such as `SameSite` cookies and a token. Tools like `curl` ignore CORS completely. Never reflect any origin together with `Access-Control-Allow-Credentials: true`.",
    ],
    t: [
      "It is the second line of defence: even if an attacker inserts a script, the browser refuses to run it. Use a nonce per response, avoid `unsafe-inline`, and begin in report-only mode.",
      "`Lax`, the default in Chrome, sends the cookie when somebody follows a link to your site, but not with a form posted from another one. `Strict` never does; `None` requires `Secure`.",
      "If the CDN is hacked and the file changes, the hash no longer fits and the browser does not run it. It works only for files with a fixed version, not for a 'latest' link.",
      "For requests with special headers or methods, the browser first asks with an `OPTIONS` request, called preflight. The server's answer decides, so a CORS error is repaired on the server and not in the frontend.",
    ],
  },
  'browser-storage-offline': {
    q: [
      "The danger is a mixture: an old page that asks for new files, or a new page with old ones. Many sites show 'New version available, reload'. Do not call `skipWaiting()` blindly, since it changes the worker under pages that are still open. Serve the worker file itself with `no-cache`, and keep a way to switch it off.",
      "Example: two colleagues edit the same note on a flight. With last-write-wins, one text disappears without a word. Merging by field keeps both if one changed the title and the other the date. For shared text use a CRDT library such as Yjs. Send the version you started from, so that the server can notice a conflict.",
    ],
    t: [
      "Example: `app.3fa9.js` can be cached for a year, because new content gets a new name. Only the HTML that names the files must be checked each time it is used.",
      "The user presses send in a tunnel, closes the tab, and the message goes out later. Safari and Firefox do not support it, so also send waiting requests when the app is opened.",
      "Header, menu and an empty content area appear at once, even offline, and the data follows. It suits apps that are used often, less so articles, where the content itself should arrive first.",
      "`localStorage` holds about 5 MB, IndexedDB far more. Safari may delete data after seven days without a visit, so never keep the only copy of something important in the browser.",
    ],
  },
  'typescript-testing': {
    q: [
      "One difference matters in practice: two interfaces with the same name are merged, which is how you add a field to a library's type, such as `Request` in Express. With `type` the same is an error. For a union such as `'idle' | 'loading'` only `type` works. Many teams use `type` by default and `interface` for public contracts.",
      "`any` also spreads: everything you read from it is `any` again, so one careless `JSON.parse` switches off checking in half of the file. TypeScript disappears at runtime, so data from an API must really be tested, for example with a Zod schema. Afterwards you have both a safe value and the right type.",
      "Example for a login form: enter a wrong password, click, and expect the message 'Wrong password' to appear. Find the button with `getByRole('button', { name: 'Log in' })`; if that fails, screen readers have the same problem. The test should survive a rewrite from `useState` to a reducer, since the user notices no difference.",
    ],
    t: [
      "Example: `{ status: 'ok', data } | { status: 'error', message }`. After checking `status`, TypeScript knows which fields exist, so impossible combinations such as data *and* an error cannot be written.",
      "Example: `function first<T>(list: T[]): T | undefined`. With `any` you would lose the type, while here a list of users gives a user. Restrict it with `extends` if certain fields are required.",
      "Your code calls `fetch` as usual and receives a prepared answer, so you need not replace your own functions. The same handlers serve for tests, development and Storybook, including errors and slow responses.",
    ],
  },
};
