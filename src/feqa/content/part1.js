/* Frontend interview questions 1–5.
   Inline formatting: **bold**, `code`, *italic* (see rich() in Playbook.jsx). */
export const PART1 = [
  {
    id: 'long-list', n: 1, cat: 'react', icon: '📜', title: 'Rendering 100k+ items',
    question: 'How would you optimize a React application rendering 100k+ items in a list?',
    quick: "I would not render 100,000 items. The user can only see about 15 at a time, so I’d **virtualise** the list: mount only the rows near the viewport and recycle them on scroll. Then I’d make each row cheap with stable keys and memoisation, and load the data in pages from the server so the browser never holds more than it needs. I’d profile before and after to prove it worked.",
    testing: "Do you see that the bottleneck is the **number of DOM nodes**, not “React being slow”? Weak candidates jump to `React.memo`. Strong ones ask first: *does the user really need 100k items, or do they need search and filters?*",
    tryIt: ['Let the list scroll and watch “Rows in the DOM”. The colours move, but the count stays the same.', 'Drag **Items** from 1,000 to 100,000. The number of mounted rows does not change.', 'Press **Mount 5,000 real rows** to feel the cost of the naive version on your own device.', 'Set **Overscan** to 0 and fling the list quickly. You may see blank gaps at the edge.'],
    explain: [
      { h: 'Why the simple version is slow', p: ["`items.map(i => <Row />)` with 100,000 items does four expensive things: React creates 100,000 element objects, creates several DOM nodes for each, the browser calculates style and layout for all of them, and all of it stays in memory. The first render can freeze the page for seconds, and every later update to the list pays part of that price again.", "The user sees none of that work. A 700 px tall screen with 48 px rows shows about 15 rows. The other 99,985 are pure waste."] },
      { h: 'How virtualisation works', p: ["**1.** Put a tall empty element inside the scroll container with height `count × rowHeight`, so the scrollbar behaves as if everything were there. **2.** On scroll, calculate which rows are visible: `start = floor(scrollTop / rowHeight)`. **3.** Render only those rows, plus a few extra above and below (**overscan**), and position them with `transform: translateY(...)`.", "The cost now depends on the **size of the screen**, not on the size of the data. That is the sentence to say out loud in the interview."] },
      { h: 'Then make each row cheap', p: ["While scrolling, rows re-render many times a second, so waste adds up. Use a **stable key** (`item.id`, never the index if items can move), wrap the row in `memo`, and pass it simple props instead of new objects and functions on each render. **React Compiler** (stable since October 2025) can add this memoisation for you, but it does not reduce the number of rows. You still need virtualisation."] },
      { h: 'And question the data itself', p: ["Downloading 100,000 records is a problem of its own: megabytes of JSON to transfer, parse and keep in memory. Fetch pages with a **cursor** as the user scrolls, and move search, sort and filter to the server. If all the data truly must be on the client, do the heavy filtering in a Web Worker (question 12)."] },
    ],
    terms: [
      { t: 'Virtualisation', d: 'Also called windowing: rendering only the rows near the viewport.' },
      { t: 'Overscan', d: 'Extra rows rendered just off-screen so fast scrolling does not show blanks.' },
      { t: 'Reconciliation', d: 'React comparing the new element tree with the old one to find what changed.' },
      { t: 'content-visibility', d: 'A CSS property that lets the browser skip rendering off-screen sections.' },
    ],
    steps: [
      { t: 'Measure', d: 'Record a scroll in the Performance panel. Confirm that rendering, not the network, is the problem.' },
      { t: 'Ask about the need', d: 'Would search, filters or pagination serve the user better than endless scrolling?' },
      { t: 'Virtualise', d: 'Use a maintained library such as TanStack Virtual, react-window or Virtuoso.' },
      { t: 'Cheapen the row', d: 'Stable keys, `memo`, simple props, fixed image sizes.' },
      { t: 'Page the data', d: 'Cursor pagination, and prefetch the next page before the user reaches the end.' },
      { t: 'Verify', d: 'Test on a mid-range phone, with a keyboard and with a screen reader.' },
    ],
    code: { title: 'A virtualised list with TanStack Virtual', lang: 'jsx', src: `import { useRef, memo } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';

const Row = memo(function Row({ name, price }) {
  return <><b>{name}</b><span>{price}</span></>;
});

export function ProductList({ items }) {
  const parentRef = useRef(null);

  const virtualizer = useVirtualizer({
    count: items.length,                 // 100,000 is fine
    getScrollElement: () => parentRef.current,
    estimateSize: () => 48,              // first guess of the row height
    overscan: 6,
    getItemKey: (i) => items[i].id,      // stable identity, not the index
  });

  return (
    <div ref={parentRef} style={{ height: 600, overflow: 'auto' }}>
      {/* the tall spacer keeps the scrollbar honest */}
      <div style={{ height: virtualizer.getTotalSize(), position: 'relative' }}>
        {virtualizer.getVirtualItems().map((v) => (
          <div
            key={v.key}
            data-index={v.index}
            ref={virtualizer.measureElement}   // corrects the guess for real heights
            style={{ position: 'absolute', top: 0, left: 0, width: '100%',
                     transform: 'translateY(' + v.start + 'px)' }}
          >
            <Row name={items[v.index].name} price={items[v.index].price} />
          </div>
        ))}
      </div>
    </div>
  );
}` },
    good: ['Say that cost should depend on the **viewport**, not the dataset.', 'Combine three layers: fewer rows, cheaper rows, less data.', 'Mention the downsides: Ctrl+F, accessibility and unknown row heights.', 'Offer a simpler option when the list is only a few hundred items.'],
    avoid: ['Starting with `React.memo`. It does nothing for the first render of 100k rows.', 'Using the array index as key in a list that sorts or inserts.', 'Forgetting the network: 100k records is still megabytes of JSON.', 'Writing your own virtualiser for production without a reason.'],
    follow: [
      { q: 'What if the rows have different heights?', level: 'Common', a: "Start with an **estimate**, then measure each row once it is really on screen and correct the positions.", points: ["`ResizeObserver` reports the true height, including later changes such as an image loading or text expanding.", "Keep the measured heights in a cache. A row’s position is the sum of all heights before it, so libraries store running totals and find the first visible row with a **binary search**.", "When a row *above* the viewport turns out taller than the estimate, adjust `scrollTop` by the difference, or the content will jump.", "A good average estimate matters: it keeps the scrollbar from changing size while the user drags it."] },
      { q: 'Does virtualisation break accessibility or Ctrl+F?', level: 'Deeper', a: "Yes, both can suffer, because most of the content does not exist in the DOM.", points: ["**Find in page** only searches what is mounted. Provide your own search box over the full data.", "**Screen readers** count only mounted rows. Add `role=\"list\"` with `aria-setsize` and `aria-posinset`, or `aria-rowcount` and `aria-rowindex` for a grid.", "**Keyboard focus** is lost if the focused row is unmounted. Keep the focused row mounted, or move focus on purpose.", "If the list is a few hundred or a couple of thousand items, `content-visibility: auto` keeps everything in the DOM while skipping off-screen rendering work, so these problems mostly disappear."] },
      { q: 'How is this different from pagination or infinite scroll?', level: 'Common', a: "They solve different problems. **Pagination** limits the *data you fetch*. **Virtualisation** limits the *DOM you render*. Infinite scroll without virtualisation gets slower the longer you scroll.", points: ["Page buttons are best when users need to return to a place, share a link or reach the footer.", "Infinite scroll suits feeds where people browse without a target.", "Large products often use both: fetch 50 at a time, and render only what is visible."] },
      { q: 'What changes with one million rows?', level: 'Curveball', a: "You reach limits of the browser itself. Elements have a **maximum height**: roughly 33 million pixels in Chrome and about half of that in Firefox. One million rows of 36 px is 36 million pixels.", points: ["Solution: **scale the scroll position**. Cap the spacer height and map the scroll percentage to a row index.", "Do not hold a million JavaScript objects. Keep only loaded pages, or use typed arrays per column.", "For spreadsheet-like screens, products such as Google Sheets draw the grid on a `<canvas>`. It is very fast, but you must rebuild selection, accessibility and text editing yourself."] },
      { q: 'A row contains a text input. The user types, scrolls away and comes back, and the text is gone. Why?', level: 'Deeper', a: "The row was **unmounted** when it left the window, and its local state went with it.", points: ["Move the draft up: keep `drafts[itemId]` in the parent or a store, so that rows stay stateless.", "The same applies to “expanded” flags, playing videos and in-progress uploads.", "Rule: in a virtualised list, anything the user would miss must live **outside** the row."], code: { title: 'Lift the state out of the row', lang: 'jsx', src: `const [drafts, setDrafts] = useState({});

<input
  value={drafts[item.id] ?? item.note}
  onChange={(e) => {
    const value = e.target.value;
    setDrafts((d) => ({ ...d, [item.id]: value }));
  }}
/>` } },
    ],
    quiz: { q: 'You wrapped every row in `React.memo`, but the first load of 100,000 rows still freezes for seconds. Why?', options: ['`memo` needs a custom comparison function', 'The keys are wrong', '`memo` only skips *re*-renders; the first render must still create every row', 'React needs concurrent mode turned on'], answer: 2, why: 'Memoisation compares with a previous render, and on the first render there is none. Only rendering fewer rows helps.' },
  },
  {
    id: 'global-load', n: 2, cat: 'browser', icon: '🌍', title: 'Fast page loads worldwide',
    question: 'What strategies would you use to improve page load time for a global audience?',
    quick: "I’d split it into three costs: **distance, bytes and work**. Distance: serve files and, where possible, HTML from a CDN edge near the user. Bytes: split code by route, compress it, and send right-sized modern images. Work: ship less JavaScript and server-render the main content so it appears before hydration. I’d choose what to do first by looking at **real-user data by country and device**, at the 75th percentile.",
    testing: "Can you reason about **latency versus bandwidth**, and do you start from field data? A Lighthouse score on an office laptop says nothing about a budget phone in Nairobi.",
    tryIt: ['Look at the first run: New York is fine while Nairobi waits many seconds. It is the same code.', 'Turn on **only** the CDN. Connection time shrinks, but Nairobi stays slow: its problem is bytes.', 'Now turn on **Split JS** and **AVIF images** and compare again.', 'Finish with **Hero in HTML** and see the green bar stop waiting for the yellow one.'],
    explain: [
      { h: 'Cost 1: distance', p: ["Light in fibre covers about 200 km per millisecond, so a round trip between Mumbai and Virginia takes close to 200 ms, and no code can change that. A new HTTPS connection needs several round trips (DNS, TCP, TLS) before the first byte of HTML.", "The fix is to **move the server closer**. A CDN ends the connection at a nearby edge location. Static files should be cached there for a year with a content hash in the file name. HTML can be cached or rendered at the edge too, and that is usually the bigger win because everything else waits for it. HTTP/3 also removes a round trip from connection setup and copes better with packet loss on mobile."] },
      { h: 'Cost 2: bytes', p: ["On a 7 Mbps connection every megabyte takes more than a second. Images are usually the heaviest part: use AVIF or WebP, offer several sizes with `srcset`, and lazy-load what is below the fold (but **never** the main image). For text files, use Brotli compression and split JavaScript by route. Fonts are worth a look too: subset them, and use `font-display: swap`."] },
      { h: 'Cost 3: work on the device', p: ["JavaScript is the most expensive kind of byte: after downloading, the phone must parse, compile and run it. A budget phone can be several times slower than your laptop. Send HTML that already contains the content (SSR, static generation or React Server Components) and hydrate only the parts that are interactive."] },
      { h: 'Find the priority', p: ["The key loading metric is **LCP** (Largest Contentful Paint): when the main content appears. Good is **2.5 s or less for 75% of visits**. Break LCP into four parts: time to first byte, delay before the image starts loading, its download time, and delay before it is painted. The biggest part tells you what to fix. A very common finding is that the hero image starts late because the browser only discovers it after JavaScript has run."] },
    ],
    terms: [
      { t: 'TTFB', d: 'Time to First Byte: how long until the HTML starts to arrive.' },
      { t: 'LCP / INP / CLS', d: 'Core Web Vitals: loading, responsiveness and visual stability.' },
      { t: 'RTT', d: 'Round-trip time: how long a message takes to go there and back.' },
      { t: 'p75', d: '75th percentile: three quarters of visits are at least this fast.' },
    ],
    steps: [
      { t: 'Segment real data', d: 'Split LCP by country, device and connection. Averages hide the people who suffer.' },
      { t: 'Shorten the distance', d: 'CDN for files, edge caching or rendering for HTML, HTTP/3.' },
      { t: 'Cut the bytes', d: 'Route-level splitting, Brotli, AVIF, font subsets.' },
      { t: 'Fix discovery order', d: 'Put the hero image in the HTML with `fetchpriority="high"`.' },
      { t: 'Cut the work', d: 'Less client JavaScript, and third-party scripts after the main content.' },
      { t: 'Stop it creeping back', d: 'Add a performance budget to CI and an alert on field data.' },
    ],
    code: { title: 'The highest-value lines in most pages', lang: 'html', src: `<!-- 1. The LCP image: in the HTML, right-sized, high priority, never lazy -->
<img src="/hero-800.avif"
     srcset="/hero-400.avif 400w, /hero-800.avif 800w, /hero-1600.avif 1600w"
     sizes="100vw" width="1600" height="900"
     fetchpriority="high" alt="Summer collection">

<!-- 2. Everything below the fold can wait -->
<img src="/card.avif" loading="lazy" decoding="async"
     width="400" height="300" alt="Blue running shoe">

<!-- 3. Open connections you are certain to need -->
<link rel="preconnect" href="https://api.example.com" crossorigin>

<!-- 4. HTTP caching (response headers)
  /assets/app.3f9c1.js  Cache-Control: public, max-age=31536000, immutable
  /  (HTML)             Cache-Control: public, s-maxage=60, stale-while-revalidate=600
-->` },
    good: ['Organise the answer: distance, bytes, work.', 'Quote targets: LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1, at p75.', 'Explain why HTML at the edge helps more than static files alone.', 'Mention localisation: only ship the language and fonts that this user needs.'],
    avoid: ['Listing twenty tips with no order or reason.', 'Lazy-loading the hero image, which makes LCP worse.', 'Preloading everything. If everything is urgent, nothing is.', 'Using only Lighthouse and never real-user data.'],
    follow: [
      { q: 'SSR, SSG, ISR, streaming: how do you choose?', level: 'Common', a: "Ask two questions: **how often does the content change**, and **is it personal**?", points: ["**SSG** (built once): docs, marketing pages, blogs. Fastest and cheapest, served straight from the CDN.", "**ISR / stale-while-revalidate**: product pages and news. Cached, and refreshed in the background.", "**SSR**: personal or always-fresh pages such as a dashboard. You pay server time on each request, so keep it close to its data.", "**Streaming SSR**: send the page shell at once and stream slow parts inside `<Suspense>`. The user sees something early even when one API is slow.", "They mix well: a static product page with a streamed, personal “recommended for you” block."] },
      { q: 'Your API and database live in one region. Does rendering at the edge still help?', level: 'Deeper', a: "Sometimes it makes things **worse**. If the edge function makes three queries in a row to a database 200 ms away, you have added 600 ms.", points: ["Render **close to the data** when a page needs several dependent queries, and stream the shell from the edge.", "Cache API responses at the edge if they can be a few seconds old.", "Add read replicas in the main regions for read-heavy pages.", "Merge a chain of requests into one call that runs next to the database."] },
      { q: 'How do you measure real users, and why is the lab not enough?', level: 'Common', a: "Lab tests are one device on one network. **Real-user monitoring (RUM)** collects metrics from actual visits, so you see the real mix of phones and networks.", points: ["Use the `web-vitals` library and send results with the country, device type and route.", "LCP and INP can be measured in all major browsers since Safari 26.2 (December 2025). Users on older iOS versions still will not report them, so check your coverage.", "Use the lab for what it is good at: debugging a single page and blocking regressions in CI.", "Look at p75 and p95, never only the average."], code: { title: 'Report Web Vitals with useful context', lang: 'js', src: `import { onLCP, onINP, onCLS } from 'web-vitals/attribution';

function send(metric) {
  navigator.sendBeacon('/rum', JSON.stringify({
    name: metric.name,
    value: metric.value,
    rating: metric.rating,            // good | needs-improvement | poor
    route: window.__ROUTE_PATTERN__,  // '/product/:id', not the full URL
    release: window.__RELEASE__,
  }));
}
onLCP(send); onINP(send); onCLS(send);` } },
      { q: 'Third-party scripts (analytics, chat, ads) are slowing the page. What do you do?', level: 'Deeper', a: "Measure each one, remove what nobody uses, and delay the rest until after the main content.", points: ["Block one script at a time in DevTools (right click → *Block request URL*) and compare LCP and INP.", "Load with `defer` or after the page is idle. For heavy widgets such as chat or video, show a light **facade** (a static button) and load the real thing on click.", "Host files yourself where the licence allows it, which removes an extra connection.", "Give every script an owner and a removal date. Tag managers fill up because nobody is responsible."] },
      { q: 'You have one week and can do three things. Which three?', level: 'Curveball', a: "I’d use the data, but on a typical site I’d bet on these, in this order:", points: ["**Fix the LCP image**: right size, modern format, in the HTML, high priority. It is hours of work and often the largest single gain.", "**Cache HTML at the CDN** with a short `s-maxage` and `stale-while-revalidate`. That removes most of the distance cost.", "**Split the biggest route** and remove the largest unused dependency, found with a bundle analyser.", "Then I’d show p75 by country before and after, because the ability to *prove* the result is what earns the next week."] },
    ],
    quiz: { q: 'After adding a CDN for static files, users in Sydney still wait 600 ms before anything starts. What is the most likely cause?', options: ['The CSS file is too large', 'The HTML itself still comes from the far-away origin', 'The images are not lazy-loaded', 'The CDN needs warming up for each user'], answer: 1, why: 'Nothing can start until the HTML arrives. If it is still generated in one distant region, every visit pays for that trip first.' },
  },
  {
    id: 'memory-leak', n: 3, cat: 'browser', icon: '💧', title: 'Memory leak in an SPA',
    question: 'You notice a memory leak in a production SPA. How do you identify and fix it?',
    quick: "First I’d confirm it’s a leak: repeat one action, such as opening and closing a page, force garbage collection, and check whether the memory **floor** keeps rising. Then I’d take **heap snapshots** before and after and compare them. The **retainers** panel shows what still holds the objects. In React it is usually a missing cleanup: an event listener, a timer, a subscription, or a cache with no limit. I’d fix it, repeat the test to prove it, and add a check so that it doesn’t return.",
    testing: "Do you have a **method**, or do you guess? They also want to hear why SPAs suffer more: there is no full page load to wipe the memory.",
    tryIt: ['Watch the red line. It is a sawtooth, but each drop ends **higher** than the last.', 'Press **Force GC**. If memory were just waiting to be collected, it would fall to the starting level. It does not.', 'Tick all three fixes. The floor becomes flat, but the ghosts stay: fixing code does not free what already leaked.', 'Press **Reload page** and enjoy a healthy sawtooth.'],
    explain: [
      { h: 'What a leak really is', p: ["JavaScript frees memory automatically, but only for objects that **nothing can reach** any more. The garbage collector starts at the *roots* (`window`, the current call stack, active timers) and follows every reference. A leak is an object that you have finished with, but that is still reachable from a root because someone forgot to let go.", "In a classic website every click loads a new page and cleans everything. In a single-page app the same page may live for eight hours, so a 2 MB leak per screen change becomes a crashed tab by the afternoon."] },
      { h: 'The usual suspects', p: ["**1. Listeners** on `window` or `document` that are never removed. **2. Timers** that keep running. **3. Subscriptions**: WebSockets, observers, stores. **4. Unlimited caches**: a module-level `Map` that only ever grows. **5. Detached DOM nodes**: removed from the page, but still held by a variable or closure.", "Closures are what turn a small mistake into a large leak. A tiny `resize` handler holds the component’s variables, one of those points to a DOM node, and the node holds its entire subtree."] },
      { h: 'The three-snapshot method', p: ["Open DevTools → **Memory**. **Snapshot 1**: after the page has warmed up. Do the suspicious action (open and close the chat) about **5 times**. **Snapshot 2**. Do it 5 more times. **Snapshot 3**. Now view snapshot 3 as “objects allocated between 1 and 2”: anything created back then that is still alive is suspicious.", "Look for counts that are **multiples of 5**. If you repeated the action 5 times and see 5 extra `ChatPanel` objects, you’ve found it. Click one and read the **Retainers** section, which shows the chain from that object to a root. The link in your own code is the bug."] },
      { h: 'Finding it in production', p: ["You cannot take snapshots on a user’s device, but you can look for signals: crash reports that rise with **session length**, or slower interactions the longer a tab is open. In Chromium, `performance.measureUserAgentSpecificMemory()` gives real numbers for pages that are cross-origin isolated. Record memory next to session age and release version. If the slope jumps with one release, you know which diff to read."] },
    ],
    terms: [
      { t: 'GC root', d: 'A starting point that is always alive, such as `window` or the call stack.' },
      { t: 'Retained size', d: 'The memory that would be freed if this object went away.' },
      { t: 'Detached node', d: 'A DOM element that is no longer in the page but still referenced.' },
      { t: 'WeakMap', d: 'A map that does not keep its keys alive.' },
    ],
    steps: [
      { t: 'Reproduce', d: 'Find one action that you can repeat, with the same start and end state.' },
      { t: 'Confirm', d: 'Force a GC after each round. A rising floor means a leak.' },
      { t: 'Compare', d: 'Three snapshots, sorted by the difference in object count.' },
      { t: 'Follow the retainers', d: 'Read the chain until you see your own code.' },
      { t: 'Fix the owner', d: 'Whoever subscribes must also unsubscribe.' },
      { t: 'Prove and protect', d: 'Repeat the test, then automate it for the critical flows.' },
    ],
    code: { title: 'Leaky effect, then the fixed one', lang: 'jsx', src: `// ✘ Three leaks: listener, timer, and a fetch that outlives the component
useEffect(() => {
  window.addEventListener('resize', () => measure(panelRef.current));
  setInterval(refreshPrices, 5000);
  fetch('/api/messages').then((r) => r.json()).then(setMessages);
}, []);

// ✔ Whatever the effect starts, its cleanup stops
useEffect(() => {
  const ctrl = new AbortController();
  const { signal } = ctrl;

  // one signal removes the listener AND cancels the request
  window.addEventListener('resize', () => measure(panelRef.current), { signal });

  const timer = setInterval(refreshPrices, 5000);

  fetch('/api/messages', { signal })
    .then((r) => r.json())
    .then(setMessages)
    .catch((e) => { if (e.name !== 'AbortError') report(e); });

  return () => { ctrl.abort(); clearInterval(timer); };
}, []);` },
    good: ['Define a leak precisely: “still reachable, no longer needed”.', 'Describe a repeatable test with a forced GC.', 'Use the word **retainers**. It shows that you have done this before.', 'Finish with prevention: lint rules, review checklist, automated test.'],
    avoid: ['“I’d reload the page regularly.” That hides the leak.', 'Calling any rise in memory a leak without forcing a GC.', 'Blaming React. It is nearly always our own subscription.', 'Taking snapshots with React in development mode and console logs open: both keep extra objects alive.'],
    follow: [
      { q: 'A colleague passes an inline arrow function to removeEventListener. Why does the leak stay?', level: 'Common', a: "Because `removeEventListener` needs the **same function reference**. Two arrow functions with identical text are two different objects.", points: ["`removeEventListener('resize', () => onResize())` removes nothing and gives no error.", "Save the handler in a variable, or pass `{ signal }` from an `AbortController` when adding it.", "The `capture` option must match as well."], code: { title: 'Same reference in, same reference out', lang: 'js', src: `// ✘ never removed
el.addEventListener('scroll', () => update());
el.removeEventListener('scroll', () => update());

// ✔
const onScroll = () => update();
el.addEventListener('scroll', onScroll);
el.removeEventListener('scroll', onScroll);` } },
      { q: 'Why does React Strict Mode mount my component twice in development? Is that related?', level: 'Common', a: "Yes. Strict Mode runs *mount → unmount → mount* on purpose, **to expose effects without a proper cleanup**.", points: ["If something visible happens twice, such as two connections or doubled events, your cleanup is missing.", "It only happens in development, never in production.", "Do not “fix” it by removing Strict Mode or by adding a `didRun` ref. Write the cleanup."] },
      { q: 'When would you use WeakMap or WeakRef?', level: 'Deeper', a: "Use a **`WeakMap`** when you want to attach data to an object that someone else owns, without keeping that object alive.", points: ["Example: caching measurements per DOM element. When the element goes away, the cache entry goes with it.", "Keys must be objects (or non-registered symbols), and you cannot loop over a WeakMap.", "`WeakRef` is rarely needed: you never know when the value will disappear. Try an explicit cleanup or a size-limited cache first.", "For caches keyed by strings, such as API responses, weak references do not help. Use an **LRU** limit or an expiry time."] },
      { q: 'How would you stop leaks from coming back?', level: 'Deeper', a: "Automate the same experiment: repeat a flow in a real browser and check that memory returns to its floor.", points: ["Meta’s open-source **MemLab** runs a scenario, compares heap snapshots and prints the retainer chain.", "Or use Playwright with Chrome’s DevTools protocol: force a GC, count DOM nodes and listeners, repeat the flow 10 times, and fail if the count keeps growing.", "Run it nightly, not on each commit, because it is slow and slightly noisy.", "In production, chart memory and crashes against session length per release."], code: { title: 'Playwright leak check', lang: 'js', src: `test('chat panel does not leak DOM nodes', async ({ page }) => {
  await page.goto('/inbox');
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('HeapProfiler.enable');

  const nodes = async () => {
    await cdp.send('HeapProfiler.collectGarbage');
    return (await cdp.send('Memory.getDOMCounters')).nodes;
  };
  const cycle = async () => {
    await page.getByRole('button', { name: 'Open chat' }).click();
    await page.getByRole('button', { name: 'Close chat' }).click();
  };

  for (let i = 0; i < 3; i++) await cycle();   // warm up
  const before = await nodes();
  for (let i = 0; i < 10; i++) await cycle();
  expect(await nodes()).toBeLessThan(before + 50);
});` } },
      { q: 'Memory is stable, but the app still gets slower over hours. What else could it be?', level: 'Curveball', a: "Something else is accumulating: **work** instead of memory.", points: ["Listeners registered many times: each event now runs 200 handlers. Check the *JS event listeners* line in the Performance panel.", "Polling timers that were started again on each visit.", "A list or log in state that keeps growing, so each render handles more items.", "Style rules added again and again by a CSS-in-JS setup.", "To find it, record the *same* interaction in a new tab and in an old one, then compare the two profiles."] },
    ],
    quiz: { q: 'After closing a modal 10 times and forcing GC, a snapshot shows 10 extra detached `<div>` trees. What should you look at next?', options: ['The retainers of one of those divs', 'The shallow size of each div', 'The network panel', 'The React Profiler'], answer: 0, why: 'Retainers show the chain of references that keeps the node alive. The link in your own code is the bug.' },
  },
  {
    id: 'dependency-upgrade', n: 4, cat: 'delivery', icon: '📦', title: 'A library upgrade breaks a component',
    question: 'A component breaks when upgrading a library version. How do you manage dependencies?',
    quick: "First I’d **stop the damage**: go back to the previous version through the lockfile, so that users are safe while I investigate. Then I’d find the cause: read the changelog, reproduce the bug in a small example, and check whether we used a private API or got two copies of a package. Longer term: commit the lockfile, install with `npm ci`, take **small, frequent, automated upgrades** through tests, and hide important libraries behind our own wrapper so that a change touches one file and not fifty.",
    testing: "Two things: calm incident handling (**roll back first**), and whether you treat dependencies as an ongoing responsibility and not a yearly fire.",
    tryIt: ['Run it with the default settings. A normal deploy silently pulls in 2.4.0 and reaches all users.', 'Turn on **Unit + integration**. The same bug is now caught.', 'Change the bug to **Styling shifted**: unit tests pass, and only a visual diff sees it.', 'Turn on **Lockfile + npm ci**. The upgrade now happens only when you ask for it.'],
    explain: [
      { h: 'First hour: contain and diagnose', p: ["Revert the upgrade commit, including the lockfile, and redeploy. Then investigate without pressure. Check in this order: **What really changed?** Compare lockfiles, because a small bump may bring along ten other packages. **Is it documented?** Read the changelog and migration guide. **Are there two copies?** `npm ls react` shows duplicates, and two copies of React cause the famous “Invalid hook call” error. **Did we depend on something private**, such as an internal class name or a deep import?", "If it is not obvious, search by halves: try the version in the middle, then the middle of the remaining half. The same trick works on your own code with `git bisect`."] },
      { h: 'What version numbers promise', p: ["Semantic versioning is `MAJOR.MINOR.PATCH`: breaking change, new feature, bug fix. `^2.3.1` accepts anything below 3.0.0, and `~2.3.1` accepts only 2.3.x. For versions below 1.0 the caret is stricter: `^0.2.3` stays under 0.3.0.", "It is a **promise, not a guarantee**. A “bug fix” can break you if you relied on the bug. That is why the **lockfile** matters: it records the exact version of every package, including the indirect ones. `npm ci` installs precisely that and fails if `package.json` and the lockfile disagree."] },
      { h: 'Make upgrades boring', p: ["The larger the jump, the more painful it is. Let Renovate or Dependabot open small pull requests every week, group minor updates, and give major versions their own PR. Each PR goes through type check, tests, visual comparison and a canary release. It also helps to **wait a few days** before taking a brand-new version (Renovate and pnpm both support a minimum release age), because hijacked packages are often discovered within that time."] },
      { h: 'Reduce the blast radius', p: ["If 80 files import a date-picker directly, its next major version is an 80-file change. Create `ui/DatePicker.jsx`, let only that file import the library, and forbid direct imports with a lint rule. Do this for libraries with a large surface or a high chance of being replaced: UI kits, charts, dates, analytics. Do not wrap everything: wrapping React itself brings no benefit."] },
    ],
    terms: [
      { t: 'Lockfile', d: 'The exact version of every package, direct and indirect.' },
      { t: 'Peer dependency', d: '“I need React, but you provide it”, so that there is only one copy.' },
      { t: 'Transitive dependency', d: 'A package you did not choose, installed by one that you did.' },
      { t: 'Codemod', d: 'A script that rewrites your code for a new API.' },
    ],
    steps: [
      { t: 'Roll back', d: 'Restore the old lockfile and redeploy. Users come first.' },
      { t: 'Reproduce', d: 'Make a minimal example with only the library and your usage.' },
      { t: 'Find the cause', d: 'Changelog, lockfile diff, duplicates, private APIs.' },
      { t: 'Choose a fix', d: 'Adapt the code, pin the version, patch it, or replace the library.' },
      { t: 'Add the missing test', d: 'The gap that let it through is part of the bug.' },
      { t: 'Automate', d: 'Small weekly update PRs, with an owner.' },
    ],
    code: { title: 'Tools you should be able to name', lang: 'bash', src: `# CI: install exactly what the lockfile says
npm ci

# Who brought this package in, and are there two copies?
npm ls react
npm explain some-package

# What would an upgrade touch?
npm outdated

# package.json: force one version of an indirect dependency
#   "overrides": { "vulnerable-lib": "4.2.1" }

# Fix a library locally while you wait for an official release
# (saves a small patch file that is applied after every install)
npx patch-package broken-lib

# Which upgrade broke us? Search the history by halves
git bisect start HEAD v2.13.0
git bisect run npm test -- date-picker` },
    good: ['Say “roll back first, investigate second”.', 'Explain the lockfile and the difference between `npm install` and `npm ci`.', 'Mention duplicates and peer dependencies.', 'Talk about security: age limits, audits, fewer dependencies.'],
    avoid: ['“I’d pin everything and never upgrade.” You collect security holes and one giant migration.', 'Using `--force` or `--legacy-peer-deps` to silence a warning that you haven’t read.', 'Deleting the lockfile to “fix” an install problem.', 'Upgrading ten libraries in one pull request.'],
    follow: [
      { q: 'What is a peer dependency conflict, and how do you solve it properly?', level: 'Common', a: "A library says “I work with React 18” while your app has React 19. npm refuses, because installing a second React would break hooks and context.", points: ["Look for a newer version of the library that supports yours. That is the solution in most cases.", "If the maintainer has only forgotten to widen the range and your tests pass, use a targeted `overrides` entry, with a comment and a ticket to remove it.", "If the library is abandoned, plan to replace it. It will block each future upgrade.", "`--legacy-peer-deps` turns the check off for **everything**, so the next real conflict goes unseen."] },
      { q: 'Two teams in a monorepo need different versions of the same library. What do you do?', level: 'Deeper', a: "Prefer **one version for everyone**. Allow two only for a limited time, and never for libraries that hold shared state.", points: ["React, the router, state stores and the design system must exist **once** in a page.", "Small utilities can exist twice. The cost is bundle size.", "Keep versions in one place, for example with pnpm catalogs, and check for mismatches in CI.", "For a major upgrade, install the new version under an alias and move one package at a time: `npm i chart-next@npm:chart-kit@3`."] },
      { q: 'How do you protect the project from a malicious package?', level: 'Deeper', a: "Assume that it can happen, and add several thin layers.", points: ["**Fewer dependencies**: do we need a package for ten lines of code?", "**Delay**: do not install versions that are only hours old.", "**Block install scripts** by default (`ignore-scripts`), since that is where much malware runs, and allow the few that need them.", "**Lockfile review**: look at it in pull requests, and use `npm ci` in CI.", "**Limited secrets**: the build job should not hold production keys.", "**CSP** in the browser, so that a bad script has fewer places to send data to."] },
      { q: 'How do you upgrade a major version that touches 300 files?', level: 'Deeper', a: "Split it into many small, safe merges, instead of one long-lived branch.", points: ["Run the official **codemod** first and commit it separately, so that reviewers can skim it.", "Fix deprecated usage while **still on the old version**. Most libraries offer the new API and the old one side by side for a while.", "Move folder by folder behind a wrapper or an alias.", "Release behind a feature flag or canary, and compare error rates.", "Delete the old version and add a lint rule so that nobody imports it again."] },
      { q: 'The bug is in the library itself and the maintainer is not answering. You ship on Friday.', level: 'Curveball', a: "Choose the option that is **easiest to undo**.", points: ["**1.** Stay on the last good version, if there is no security problem with it.", "**2.** Work around it inside your wrapper component.", "**3.** Apply a small `patch-package` / `pnpm patch` fix, with a link to the upstream issue.", "**4.** Fork only as a last resort: you then own its updates and its security.", "In every case, send the fix upstream and create a ticket to remove the workaround."] },
    ],
    quiz: { q: '`package.json` says `^2.3.1` and the lockfile says 2.3.1. Version 2.4.0 is published. What does `npm ci` install?', options: ['2.4.0, because the range allows it', 'Whichever is in the local cache', 'It fails, because a newer version exists', '2.3.1, because it follows the lockfile exactly'], answer: 3, why: '`npm ci` ignores newer matching versions and installs exactly what the lockfile records. That is why builds are repeatable.' },
  },
  {
    id: 'devtools-profiling', n: 5, cat: 'react', icon: '🔬', title: 'Finding a bottleneck with DevTools',
    question: 'How would you debug a performance bottleneck in a React app using DevTools?',
    quick: "I’d start with one slow interaction and make it reproducible: a **production build with CPU throttling**. In Chrome’s **Performance** panel I’d record it and see where the time goes: scripting, layout, paint or waiting for the network. If it’s React rendering, I’d open the **React Profiler**: what rendered, how long it took and *why*. I’d fix the largest item, measure again and repeat, one change at a time.",
    testing: "Whether you **measure before changing code**, and whether you know which tool answers which question. The worst answer is “I’d add useMemo”.",
    tryIt: ['Watch the text on the right fall behind the keys being pressed. That is what a slow interaction feels like.', 'Read the flame chart: the **widest red bar** is where to begin, not the first one.', 'Turn on **only** `useDeferredValue`. Typing is fluid, although the total work is the same.', 'Turn everything on and compare “Total render work” with the first number.'],
    explain: [
      { h: 'Step 1: set up a fair test', p: ["Development React is much slower than production, and your laptop is much faster than your users’ phones. Use a **production or profiling build**, an incognito window without extensions, and **4× or 6× CPU throttling**. Write down one number, for example “typing one letter in search takes 220 ms”."] },
      { h: 'Step 2: Performance panel, the whole picture', p: ["Press record, do the interaction once, stop. Look at the **Interactions** track first. Each interaction has three parts: **input delay** (the main thread was already busy), **processing** (your event handlers and React) and **presentation delay** (layout and paint). Together they make up **INP**, and 200 ms or less is good.", "Then look at the main thread. Any task over 50 ms has a red corner and is a *long task*. Yellow is scripting, purple is style and layout, green is paint. If purple dominates, memoising components will not help you: something is forcing layout."] },
      { h: 'Step 3: React tools, which component and why', p: ["In React DevTools → **Profiler**, turn on “Record why each component rendered”. The **flame graph** shows the tree for each commit: grey means it did not render, and yellow means it was slow. The **ranked** view sorts by cost. Since React 19.2, development and profiling builds also add **React tracks** to Chrome’s Performance panel, so you see component work and update priority on the same timeline as everything else."] },
      { h: 'Step 4: pick the fix that matches the finding', p: ["**One component is slow by itself** → do less in it, or `useMemo` the calculation. **It is fast but renders 2,000 times** → virtualise. **It rendered though nothing changed** → move the state down, or memoise with stable props. **The work is needed, just not right now** → `useDeferredValue` or `startTransition`. **The time is not in React at all** → look at layout, third-party scripts or the network.", "Then record again under the same conditions. If the number did not move, **remove the change**. Memoisation that doesn’t help is only extra code."] },
    ],
    terms: [
      { t: 'INP', d: 'Interaction to Next Paint: how long until the screen reacts to a click or key.' },
      { t: 'Commit', d: 'The moment React applies its changes to the DOM.' },
      { t: 'Self time', d: 'Time spent in a component itself, without its children.' },
      { t: 'Forced reflow', d: 'Reading layout right after changing it, so the browser must recalculate at once.' },
    ],
    steps: [
      { t: 'Reproduce', d: 'One interaction, production build, slowed CPU.' },
      { t: 'Record', d: 'Performance panel: which type of work takes the time?' },
      { t: 'Zoom in', d: 'React Profiler: which component, how often, and why?' },
      { t: 'Form one theory', d: '“The table renders because `onSelect` is a new function each time.”' },
      { t: 'Change one thing', d: 'Otherwise you will not know what helped.' },
      { t: 'Compare', d: 'Same recording, before and after. Keep it or revert it.' },
    ],
    code: { title: 'From finding to fix', lang: 'jsx', src: `// Before: each key press sorts 2,000 products and re-renders the chart
function Shop({ products, sales }) {
  const [query, setQuery] = useState('');
  const visible = products
    .filter((p) => p.name.includes(query))
    .sort((a, b) => a.price - b.price);              // 45 ms on every key press
  return (
    <>
      <input value={query} onChange={(e) => setQuery(e.target.value)} />
      <ProductList items={visible} />
      <SalesChart data={sales} />                    {/* 60 ms, never changed */}
    </>
  );
}

// After
const Chart = memo(SalesChart);                      // skipped: same props
const List = memo(ProductList);

function Shop({ products, sales }) {
  const [query, setQuery] = useState('');
  const deferred = useDeferredValue(query);          // input first, list second

  const sorted = useMemo(                            // sort once per dataset
    () => products.toSorted((a, b) => a.price - b.price), [products]);
  const visible = useMemo(
    () => sorted.filter((p) => p.name.includes(deferred)), [sorted, deferred]);

  return (
    <>
      <input value={query} onChange={(e) => setQuery(e.target.value)} />
      <List items={visible} />                       {/* virtualised inside */}
      <Chart data={sales} />
    </>
  );
}` },
    good: ['Name one number before you start and the same number at the end.', 'Know the tool split: **Performance** = where, **Profiler** = which component and why.', 'Mention the production build and CPU throttling without being asked.', 'Say that you’d revert a change that did not help.'],
    avoid: ['Adding `useMemo` everywhere “to be safe”.', 'Profiling a development build and quoting its times as real.', 'Looking only at React when the time is in layout or a tag manager.', 'Confusing “rendered” with “slow”. A 0.2 ms re-render does not matter.'],
    follow: [
      { q: 'What does the React Profiler not show you?', level: 'Common', a: "Anything outside React’s render and commit work.", points: ["Browser style, layout and paint.", "Event handlers, timers and third-party scripts.", "Network and time spent waiting.", "That is why you begin with the Performance panel and use the Profiler to zoom in."] },
      { q: 'The Profiler shows a child rendering because “props changed”, but the values look identical. Why?', level: 'Common', a: "React compares props by **reference**. `{ id: 1 }` and another `{ id: 1 }` are different objects, and an inline arrow function is new on each render.", points: ["Pass simple values: `userId={user.id}` in place of `user={{ ...user }}`.", "Create constants outside the component.", "Use `useMemo` / `useCallback` for props that go into a memoised child. They are pointless if the child isn’t memoised.", "**React Compiler** does this for you, if your components follow the rules of React."] },
      { q: 'What is a forced reflow (layout thrashing), and how do you spot it?', level: 'Deeper', a: "You change a style and then immediately read a size. The browser must calculate layout right away to answer. In a loop it does so hundreds of times.", points: ["In the Performance panel: many small purple *Layout* blocks and a “Forced reflow” warning that points to the line of code.", "Properties that cause it include `offsetHeight`, `getBoundingClientRect()`, `scrollTop` and `getComputedStyle()`.", "Fix: do **all reads first, then all writes**."], code: { title: 'Batch reads, then writes', lang: 'js', src: `// ✘ read, write, read, write… one layout per item
for (const el of items) el.style.height = el.offsetWidth / 2 + 'px';

// ✔ one layout in total
const widths = items.map((el) => el.offsetWidth);
items.forEach((el, i) => { el.style.height = widths[i] / 2 + 'px'; });` } },
      { q: 'Users complain that it is slow, but it is fast on your machine. Now what?', level: 'Deeper', a: "Let their devices tell you. Collect **field data with attribution**.", points: ["The attribution build of `web-vitals` reports which element was used, which part of INP was slow and which script was responsible.", "Chromium’s **Long Animation Frames API** names the scripts behind slow frames in production.", "Split by device memory, browser, route and **amount of data**: a customer with 9,000 orders lives in a different app from your test account.", "Then reproduce with *their* conditions: 6× throttling and a copy of a large account."] },
      { q: 'If React Compiler memoises automatically, is this skill still needed?', level: 'Curveball', a: "Yes. The compiler removes one kind of problem: unnecessary re-renders. The others remain.", points: ["It cannot make a slow calculation fast; it only avoids repeating it with the same inputs.", "It does not render fewer rows, shrink a bundle or fix layout thrashing.", "It does not change how context works: all consumers still update when the value changes.", "It skips components that break the rules of React, so you must be able to see which ones were skipped. React DevTools marks compiled components with a badge."] },
    ],
    quiz: { q: 'The Performance panel shows 180 ms of purple “Layout” and only 10 ms of React rendering. What is the right next step?', options: ['Wrap components in `memo`', 'Find what triggers layout: forced reflows or a huge DOM', 'Move state to Redux', 'Add `useCallback` to the handlers'], answer: 1, why: 'The time is in layout, not in React. Reducing renders would save at most 10 ms.' },
  },
];
