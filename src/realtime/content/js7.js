/* Real-time questions, seventh batch: JavaScript. */
export const JS7 = [
  {
    id: 'js-closure-in-loop', icon: '🔁', short: 'Every button deletes the last row',
    q: 'In an old part of the code, a loop with var adds a click handler to each of the 5 delete buttons. No matter which one you click, it always tries to delete row 5. Why, and which ways out do you know?',
    testing: 'Whether you understand that a function remembers the **variable, not its value**.',
    say: "A function in JavaScript remembers the variable itself, not the value it had at that moment. With `var`, there is only one `i` for the whole function, and all five handlers look at this same one. The loop finishes long before anyone clicks, and by then `i` is 5. So all of them read 5. With `let`, each round of the loop gets its own `i`, and each handler keeps its own. So here the repair is one word. In really old code you see the same thing solved with an extra function, because its parameter is also a separate variable. But for a list of buttons, I would not create five handlers at all. I would write the ID on the button and have one handler on the list.",
    plain: 'Five people get a note: “Take the number that is on the board.” They look at it only in the evening, when a 5 is written there. All five take the 5. With `let`, each one gets their own little board, and nobody wipes it.',
    deep: [
      { t: 'The word is closure', d: 'A function plus the variables around it that it can still reach. It is not a special trick. Every function in JavaScript is one.' },
      { t: 'When is it read?', d: 'At the moment of the *call*, not when the function is created. That is why `setTimeout`, click handlers and `.then` show the effect, and a direct call inside the loop does not.' },
      { t: 'let in the loop', d: 'The rule is specially made for `for`: for each round, a new `i` is created and the old value copied. A `let` *in front of* the loop does not help, since that is again only one.' },
      { t: 'Useful, not only a trap', d: 'Closures are how a counter, a debounce or a module keeps a private value that nobody can change from outside.' },
    ],
    code: { title: 'The bug, the fix, and the better design', lang: 'js', src: `const broken = [];
for (var i = 1; i <= 3; i++) broken.push(() => i);
console.log(broken.map((f) => f()));        // [4, 4, 4]  one shared variable

const fixed = [];
for (let j = 1; j <= 3; j++) fixed.push(() => j);
console.log(fixed.map((f) => f()));         // [1, 2, 3]  a new one in each round

// A closure used on purpose: nobody can change "count" from the outside
function createCounter() {
  let count = 0;
  return { next: () => ++count };
}
const tickets = createCounter();
tickets.next();
console.log(tickets.next(), tickets.count); // 2 undefined` },
    weak: '“You replace var with let, then it works.” That is right. But if I ask why, there must be a second sentence.',
    strong: 'You say **“the variable, not the value”**, explain when it is read, and name a good use of closures.',
    follow: [
      { q: 'In the example it prints 4 and not 3. Why?', a: 'The loop ends because `i` is no longer smaller than or equal to 3. So the last `i++` has already happened, and the shared variable holds 4. In the story with 5 buttons it depends in the same way on how the loop is written.' },
      { q: 'Can a closure cause a memory leak?', a: 'Yes. As long as the function is alive, everything it uses stays in memory. A click handler that uses one number from a huge object can hold on to the whole object. So take out the number first, and remove the handler when the element goes away.' },
    ],
  },
  {
    id: 'js-zero-becomes-default', icon: '0️⃣', short: 'Discount 0% becomes 10%',
    q: 'A shop owner enters a discount of 0. The page shows 10% anyway. In the code it says: const discount = input.discount || 10. What is wrong, and where else does this mistake hide?',
    testing: 'Whether you distinguish between “**nothing there**” and “**there, but falsy**”.',
    say: "The operator `||` does not ask “is there a value?”. It asks “is the value truthy?”. And 0 counts as false in JavaScript, just like an empty text, `false`, `NaN`, `null` and `undefined`. So a real 0 is thrown away and replaced by 10. The right operator is `??`. It takes the default only for `null` and `undefined`, so 0, an empty text and `false` survive. The same mistake hides in `if (discount)`, in `value && …` in React, where suddenly a 0 appears on the page, and in checks like `if (!user.age)`. So I ask myself each time: could 0, an empty text or `false` be a real answer here? If yes, I check explicitly.",
    plain: 'You ask a guest: “How many sugars?” They say “None.” You hear “no answer”, and put in the usual two. “Zero” was an answer, and silence would have been something else.',
    deep: [
      { t: 'The falsy values', d: '`false`, `0`, `-0`, `0n`, `""`, `null`, `undefined`, `NaN`. Everything else is truthy, including `"0"`, `"false"`, `[]` and `{}`.' },
      { t: 'Default values do it differently again', d: '`function f(x = 10)` and `const { x = 10 } = obj` only take the default for `undefined`. With `null` from an API, `x` stays `null`. `??` covers both.' },
      { t: 'Forms always give you text', d: 'An empty field is `""`, and `Number("")` is 0. So “left empty” quietly becomes “zero”. Check for the empty text before you convert.' },
      { t: '=== and ==', d: 'I always use `===`. The only exception is `x == null`, which is true exactly for `null` and `undefined`.' },
    ],
    table: { head: ['Value', 'v || 10', 'v ?? 10', 'Default parameter'], rows: [
      ['`0`', '10', '0', '0'],
      ['`""`', '10', '`""`', '`""`'],
      ['`false`', '10', '`false`', '`false`'],
      ['`null`', '10', '10', '`null`'],
      ['`undefined`', '10', '10', '10'],
    ] },
    code: { title: 'Read a number field without inventing a value', lang: 'js', src: `const settings = { discount: 0, title: '', retries: null };

console.log(settings.discount || 10);   // 10  wrong: 0 was a real answer
console.log(settings.discount ?? 10);   // 0
console.log(settings.retries ?? 3);     // 3

// Form fields are text: tell "empty", "invalid" and "zero" apart
export function readPercent(text) {
  const t = text.trim();
  if (t === '') return { ok: true, value: null };          // left empty
  const n = Number(t);
  if (!Number.isFinite(n) || n < 0 || n > 100) return { ok: false, value: null };
  return { ok: true, value: n };                           // 0 is fine
}

console.log(readPercent(''), readPercent('0'), readPercent('abc'));` },
    weak: '“I write: discount === 0 ? 0 : discount || 10.” It works for this one value. The empty text and `false` are waiting for the next bug report.',
    strong: 'You name the falsy values, use `??`, and look for **the same pattern** in the rest of the code.',
    follow: [
      { q: 'In React, a 0 suddenly appears under the list. Why?', a: 'Because of `{items.length && <List />}`. If the length is 0, the result of the expression is 0, and React shows numbers. With `false`, it would show nothing. So write `items.length > 0 && …` or use the question mark operator.' },
      { q: 'May you mix ?? and || in one line?', a: 'Not without brackets, because JavaScript reports a syntax error there on purpose. With brackets it is allowed, but I would rather use two lines with good names. Nobody should have to think about precedence when reading.' },
    ],
  },
  {
    id: 'js-big-id-changes', icon: '🔢', short: 'The order ID changes by itself',
    q: 'The backend sends the order ID 9007199254740993. In the browser it is suddenly 9007199254740992, and the detail page shows someone else’s order, or a 404. Nobody calculates with this number. What happened?',
    testing: 'Whether you know the **limits of numbers** in JavaScript, and draw the right conclusion for APIs.',
    say: "JavaScript stores ordinary numbers as floating-point numbers with 53 bits for whole numbers. Up to about 9 quadrillion, every whole number is exact. Beyond that there are gaps, and the value jumps to the nearest one that exists. `JSON.parse` does that already while reading, without any warning. So the damage is done before my code even sees the number. Databases use 64-bit numbers for IDs, and services with generated IDs, such as Snowflake IDs, are beyond this limit from the first day. The fix belongs in the API: send IDs as text. We never calculate with an ID, so it is not a number, it only looks like one. Until the backend is changed, I can read the original text while parsing.",
    plain: 'A ruler shows millimetres on the first metre, but after a kilometre only every second one. If your point lies in between, it is moved to the next line. Nobody made a calculation mistake. The ruler simply has no mark there.',
    deep: [
      { t: 'The limit', d: '`Number.MAX_SAFE_INTEGER` is 9,007,199,254,740,991, that is 2 to the power of 53, minus 1. `Number.isSafeInteger(id)` checks it.' },
      { t: 'It stays hidden for a long time', d: 'With ascending numbers from 1, you never reach the limit. With generated IDs, *some* are right by chance, because even numbers still exist. So it looks random.' },
      { t: 'BigInt', d: 'It calculates exactly with whole numbers of any size: `9007199254740993n`. But `JSON.stringify` throws an error with it, and it cannot be mixed with ordinary numbers.' },
      { t: 'The same effect elsewhere', d: 'Spreadsheets turn long numbers into 9.00E+15, and cut off leading zeros in postcodes. Rule: calculate with it? Number. Otherwise: text.' },
    ],
    code: { title: 'See it, and read the original text', lang: 'js', src: `const json = '{"id": 9007199254740993, "total": 499}';

console.log(JSON.parse(json).id);            // 9007199254740992  <- changed
console.log(9007199254740992 === 9007199254740993);   // true (!)

// Emergency fix in the client: modern engines pass the original text along
const order = JSON.parse(json, (key, value, context) =>
  key === 'id' && typeof value === 'number' ? context.source : value);
console.log(order);                          // { id: '9007199254740993', total: 499 }

// The real fix, in the backend: IDs leave the server as text
const row = { id: 9007199254740993n, total: 499 };    // from the database as BigInt
console.log(JSON.stringify({ ...row, id: String(row.id) }));` },
    weak: '“I convert the ID to a string with String(order.id).” Then you have the wrong number as text. It was already lost while parsing.',
    strong: 'You know that it happens in `JSON.parse`, and conclude: **IDs are text**.',
    follow: [
      { q: 'You change the API from number to text. What can break?', a: 'Every client that compares with `===` or expects a number, above all mobile apps that cannot be updated. So I add a second field, `id_str`, and leave the old one until nobody uses it any more. Twitter did exactly this at the time.' },
      { q: 'Does the same thing happen in Node with the database driver?', a: 'The PostgreSQL driver `pg` returns `bigint` as text, precisely for this reason. The danger comes with `Number(row.id)`, or with a setting that converts it. With `count(*)` that is fine, with IDs it is not.' },
    ],
  },
  {
    id: 'js-sort-surprise', icon: '🔀', short: 'Sorted: 1, 10, 2, 25, 3',
    q: 'The prices in the list are sorted 1, 10, 2, 25, 3. The names come out as “Zoe, anna, Émile”. And after sorting, another part of the page is suddenly in a different order too. Explain all three.',
    testing: 'Whether you know `sort` really well. Three common errors, one small function.',
    say: "All three come from the standard behaviour of `sort`. First: without a compare function, it converts everything to text. As text, “10” comes before “2”, because 1 comes before 2. For numbers I pass `(a, b) => a - b`. Second: text is compared by character code. There, all capital letters come before all small ones, and É comes after z. For people, I sort with `Intl.Collator` or `localeCompare` in the user’s language. That can also put “Item 2” before “Item 10”. Third: `sort` changes the original array and does not create a new one. If another component uses the same array, its order changes too. In React it is even worse, since React does not notice the change. So I use `toSorted`, or copy it first.",
    plain: 'Someone sorts your books by the first character on the spine, puts capital letters in front, and does it directly on your shelf instead of on a list. Then you cannot find anything, and neither can your flatmate, who uses the same shelf.',
    deep: [
      { t: 'What the compare function returns', d: 'Negative: a first. Positive: b first. Zero: equal. A `(a, b) => a > b` returns `true` or `false`, so never a negative number, and gives wrong results.' },
      { t: 'Missing values', d: '`NaN` in the comparison makes the result unpredictable. `undefined` always goes to the end. Decide yourself where products without a price belong.' },
      { t: 'Several criteria', d: 'First by price, then by name: `a.price - b.price || collator.compare(a.name, b.name)`. The `||` is correct here, because 0 means “equal, ask the next one”.' },
      { t: 'Sorting is stable', d: 'Equal elements keep their order. This has been guaranteed since 2019, so you may sort by name first and then by price.' },
      { t: 'Speed', d: 'With thousands of texts, create *one* `Intl.Collator` and use it again. `localeCompare` in every comparison is many times slower.' },
    ],
    code: { title: 'Numbers, names, and no change to the original', lang: 'js', src: `const prices = [10, 1, 25, 3, 2];
console.log([...prices].sort());                  // [1, 10, 2, 25, 3]   as text
console.log(prices.toSorted((a, b) => a - b));    // [1, 2, 3, 10, 25]
console.log(prices);                              // unchanged

const collator = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });
console.log(['Zoe', 'anna', 'Émile'].toSorted(collator.compare));   // anna, Émile, Zoe
console.log(['Item 10', 'Item 2'].toSorted(collator.compare));      // Item 2, Item 10

// By price, equal prices by name, products without a price at the end
export const byPrice = (a, b) =>
  (a.price ?? Infinity) === (b.price ?? Infinity)
    ? collator.compare(a.name, b.name)
    : (a.price ?? Infinity) - (b.price ?? Infinity);` },
    weak: '“I sort in the backend.” Often a good idea, for long lists even necessary. But it does not answer why it goes wrong here.',
    strong: 'You explain **text comparison, character codes and the changed original** as three separate causes.',
    follow: [
      { q: 'The list has 100,000 entries, but only 20 are shown per page. Where do you sort?', a: 'In the database, with an index and `LIMIT`. If I sort only the 20 loaded ones in the browser, the user sees “the cheapest” of this page and not of the entire shop. This is a mistake in content and not only in speed.' },
      { q: 'How do you shuffle a list at random?', a: 'Not with `sort(() => Math.random() - 0.5)`, because some orders then appear more often than others. The right way is Fisher–Yates: from the back, swap each element with a random one in front of it, or with itself. For prize draws I would also use `crypto` instead of `Math.random`.' },
    ],
  },
  {
    id: 'js-memoize-live', icon: '🧠', short: 'Write memoize, live',
    q: 'Write a function memoize(fn) that remembers the results. It should also work with async functions, for example loadUser(id). Then tell me which problems your version has.',
    testing: 'Whether you quickly get something **simple** working, and then find your own weak points without help.',
    say: "I start with the simplest version: a Map, the argument as the key, and if it is there, return it. That works, and I say what it cannot do. With async functions I store the promise and not the result. This has a nice effect: if ten callers ask at the same time, there is still only one request. But it also creates a new problem: if the request fails, the failed promise stays in the Map for ever. So I delete it on an error. Then the key: with several arguments or objects, I let the caller decide with a key function, because `JSON.stringify` depends on the order of the fields. And last, the Map grows without limit. So I add a maximum size and an expiry time.",
    plain: 'You write answers on sticky notes, so that you do not have to look them up twice. That is good, until the wall is full, an answer is out of date, or on one note it says “line was busy” and you now tell everyone “line was busy” for ever.',
    deep: [
      { t: 'Only for pure functions', d: 'Same input, same result, no side effects. You must not remember `sendEmail(id)`, or the second email never goes out.' },
      { t: 'Storing the promise', d: 'If you stored only the finished result, ten simultaneous calls would all find an empty Map and all start.' },
      { t: 'The key', d: 'An object as a Map key is compared by identity: `{id: 1}` and `{id: 1}` are two different keys. And if you turn everything into text, `1` and `"1"` are suddenly the same.' },
      { t: 'Throwing out the oldest', d: 'A `Map` keeps the order of insertion. If you delete an entry on access and insert it again, the oldest is always at the front. This gives you an LRU cache in two lines.' },
      { t: 'On the server: whose data?', d: 'If the result depends on the logged-in user, the user must be part of the key. Otherwise one person sees another one’s data.' },
    ],
    code: { title: 'With promises, errors, a limit and an expiry', lang: 'js', src: `export function memoize(fn, { key = (x) => x, max = 500, ttlMs = Infinity } = {}) {
  const cache = new Map();

  return function (...args) {
    const k = key(...args);
    const hit = cache.get(k);
    if (hit && hit.expires > Date.now()) {
      cache.delete(k);                 // move to the end: recently used
      cache.set(k, hit);
      return hit.value;
    }

    const value = fn.apply(this, args);
    const entry = { value, expires: Date.now() + ttlMs };
    cache.delete(k);
    cache.set(k, entry);
    if (cache.size > max) cache.delete(cache.keys().next().value);   // the oldest

    // A failed request must not be remembered
    value?.then?.(undefined, () => { if (cache.get(k) === entry) cache.delete(k); });
    return value;
  };
}

// const loadUser = memoize(fetchUser, { max: 1000, ttlMs: 60_000 });
// const price = memoize(calcPrice, { key: (product, country) => product.id + '|' + country });` },
    weak: 'Writing silently for ten minutes, and then: “Done.” I hardly learn anything about you, and the failed request is remembered for ever.',
    strong: 'First the **five-line version**, then you list its gaps yourself and close them in order of importance.',
    follow: [
      { q: 'Why do you check cache.get(k) === entry before deleting?', a: 'In the meantime, the entry may have expired and been replaced by a new request that works. Without the check, the late error of the old one would delete the good new one. It is a small race, but such races are the bugs that nobody can reproduce.' },
      { q: 'How does this differ from useMemo in React?', a: '`useMemo` remembers only the *last* result, per component, and React may throw it away. It is meant to save work between two renders, not as a store for data. For server data I use a library such as TanStack Query, which also knows about reloading and errors.' },
    ],
  },
  {
    id: 'js-layout-thrashing', icon: '📐', short: 'Scrolling stutters',
    q: 'On a page with 300 cards, JavaScript makes all the cards in a row equally high. While scrolling and resizing, everything stutters. The code is only a small loop. What makes it so slow?',
    testing: 'Whether you know what the browser does **between your lines**, and that reading can be more expensive than writing.',
    say: "The loop reads the height of a card, sets a style, reads the next one, sets a style. That looks harmless. But when I set a style, the browser only notes “layout is out of date”. When I then read `offsetHeight`, it has to give me a correct answer, so it calculates the whole layout right away. With 300 cards, that happens 300 times instead of once. This is called layout thrashing. The fix is to separate it: first read all the heights, then write all of them. Even better is to have no JavaScript here at all, because CSS Grid makes the cards in a row equally high by itself. And for movement I use `transform`, which does not need a new layout at all.",
    plain: 'You move one chair, then someone measures the entire room. You move the next one, and the entire room is measured again. Three hundred times. Measure everything once, write it down, and then move all the chairs in one go.',
    deep: [
      { t: 'The steps of the browser', d: 'Style, layout (where is everything, how big?), paint, composite. For smooth movement, all of this has to fit into about 16 ms, together with your JavaScript.' },
      { t: 'What forces a layout', d: '`offsetHeight`, `clientWidth`, `getBoundingClientRect()`, `scrollTop`, `getComputedStyle()` … but only if something has changed before.' },
      { t: 'How to see it', d: 'In the Performance panel, there are many purple “Layout” blocks one after the other, with the warning “Forced reflow”. A click shows the line in the code.' },
      { t: 'Better tools', d: '`IntersectionObserver` instead of calculating the position on every scroll. `ResizeObserver` instead of measuring on every resize. `content-visibility: auto` to skip cards that are outside the view.' },
      { t: 'Animate only transform and opacity', d: '`top`, `left`, `width` and `height` need a new layout for each image. `transform` is done by the graphics card.' },
    ],
    code: { title: 'Read first, then write', lang: 'js', src: `// Slow: read, write, read, write ... each read forces a new layout
export function slow(cards) {
  for (const card of cards) {
    const h = card.firstElementChild.offsetHeight;
    card.style.height = h + 20 + 'px';
  }
}

// Fast: one layout for all of them
export function fast(cards) {
  const heights = cards.map((c) => c.firstElementChild.offsetHeight);   // only reading
  cards.forEach((c, i) => { c.style.height = heights[i] + 20 + 'px'; }); // only writing
}

// Best: no JavaScript. Cards in a row are equally high by default
// .cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); }` },
    weak: '“I put a debounce on it.” Then it stutters less often, but each time just as badly, and the cards jump into place late.',
    strong: 'You explain **why reading is expensive**, separate reading from writing, and ask whether CSS can do it alone.',
    follow: [
      { q: 'Does React not solve this for you?', a: 'React bundles the *writing*. But if I measure in an effect and then set a state, I can cause the same problem. With `useLayoutEffect`, each component that measures itself forces a layout. For 300 cards, I would measure once in the parent.' },
      { q: 'What does a passive event listener do?', a: 'With `{ passive: true }`, I promise not to call `preventDefault()`. Then the browser may scroll immediately, without waiting for my function. For `touchstart` and `wheel` on the whole page, browsers already do this by default.' },
    ],
  },
  {
    id: 'js-tab-eats-memory', icon: '🫧', short: 'After a day, the tab uses 2 GB',
    q: 'Your dashboard runs on a screen in the warehouse all day. In the morning it needs 80 MB, in the evening 2 GB, and then the tab crashes. How do you find the cause?',
    testing: 'Whether you can **find a leak in the browser systematically**, instead of removing code at random.',
    say: "The garbage collector removes everything that nobody can reach any more. So a leak always means that something still holds on to it. In a dashboard that runs all day, I suspect four things: a listener or interval that is never removed, a list that only grows, for example all the live messages since the morning, removed DOM elements that a variable still refers to, and a chart library that wants to be destroyed. To find it, I repeat one action, say, opening and closing a panel ten times, and compare two heap snapshots. If there are ten more of something, that is the leak, and under “Retainers” it says who is holding it. For cleaning up, I use one `AbortController` per view. A single `abort()` then removes all its listeners.",
    plain: 'The cleaning staff only throw away things that nobody is holding. In your office, people hold on to every newspaper since January. More cleaning staff will not help. Find out whose hand it is, and get them to let go.',
    deep: [
      { t: 'Three snapshots', d: 'Warm up, take snapshot 1, do the action ten times, collect garbage, take snapshot 2. Sort by “objects allocated between 1 and 2”. Do not look at the largest, but at what appears ten times.' },
      { t: 'Detached elements', d: 'Search for “Detached” in the snapshot. These are elements that are no longer on the page but still in memory, because a variable, a cache or a listener on `window` is holding them.' },
      { t: 'Listeners on what stays', d: 'A listener on a button disappears with the button. A listener on `window`, `document` or a WebSocket stays, and holds on to everything it uses.' },
      { t: 'Lists with a limit', d: 'Keep only the last 500 messages. Nobody scrolls back 40,000 lines on a warehouse screen.' },
      { t: 'Emergency solution', d: 'Reload the page each night at 3. For a screen on the wall that is quite legitimate, as long as you also look for the cause.' },
    ],
    code: { title: 'One switch that cleans up everything', lang: 'js', src: `export function mountPanel(root, socket, { maxRows = 500 } = {}) {
  const life = new AbortController();
  const { signal } = life;
  const rows = [];

  // All listeners with this signal disappear with one abort()
  window.addEventListener('resize', () => draw(), { signal });
  socket.addEventListener('message', (e) => {
    rows.push(e.data);
    if (rows.length > maxRows) rows.splice(0, rows.length - maxRows);   // never without a limit
    draw();
  }, { signal });

  const timer = setInterval(draw, 60_000);
  signal.addEventListener('abort', () => clearInterval(timer), { once: true });

  function draw() { root.textContent = rows.length + ' messages'; }
  draw();

  return function unmount() {
    life.abort();
    root.replaceChildren();
  };
}` },
    weak: '“JavaScript has a garbage collector, so there are no leaks.” It collects what is no longer reachable. Your mistake is that it is still reachable.',
    strong: 'You **repeat one action and compare**, name the usual four suspects, and clean up in one place.',
    follow: [
      { q: 'What are WeakMap and WeakRef for?', a: 'In a `WeakMap`, the key does not count as “still held”. So I can attach additional data to a DOM element, and it disappears with the element. I hardly ever need `WeakRef`: it is not certain when something will be collected, and code that depends on it is fragile.' },
      { q: 'Memory rises, but falls again after a while. Is that a leak?', a: 'No, that is normal: the browser only tidies up when it is worth it. Look at the *lowest* points of the saw-tooth curve. If each one is higher than the last, something is leaking.' },
    ],
  },
  {
    id: 'js-event-delegation', icon: '🎪', short: 'New rows do not react to clicks',
    q: 'A click on “Delete” works for the rows that are there when the page loads. Rows added later do not react. A colleague now adds all the listeners again after each change, and since then some rows are deleted twice. What do you suggest?',
    testing: 'Whether you understand how an **event travels through the page**, and use it.',
    say: "The listener was attached to the buttons that existed at that moment. New ones simply have none. The colleague’s fix gives old rows a second listener, and so the click runs twice. I would attach only one single listener, to the table itself. A click on a button does not stay there. It bubbles up through the row to the table and further to the document. In the table’s listener, I ask with `event.target.closest(…)` which button it was. This also works for rows that will only be created tomorrow. And it needs one listener instead of a thousand. I have to use `closest` and not compare the target directly, because the click may have hit the icon inside the button.",
    plain: 'You do not put a doorkeeper in front of every hotel room, and hire a new one for each new room. There is one at the entrance. Everyone passes by them, they look at the room number on the key, and new rooms are no problem at all.',
    deep: [
      { t: 'The way of an event', d: 'First from the top down (*capture*), then at the target, then back up (*bubble*). Normal listeners react on the way up.' },
      { t: 'target and currentTarget', d: '`target`: where was the click, perhaps the `<svg>` in the button. `currentTarget`: where is my listener, here the table.' },
      { t: 'Not everything bubbles', d: '`focus`, `blur`, `mouseenter` and `scroll` do not. For focus there are `focusin` and `focusout`, which do.' },
      { t: 'stopPropagation', d: 'If something in between stops the event, it never reaches the table. This is a frequent reason why “click outside closes the menu” does not work in one place. Use it as rarely as possible.' },
      { t: 'Protection against double clicks', d: 'Even with one listener, someone can click twice. So disable the button during the request, and the server must accept deleting twice.' },
    ],
    code: { title: 'One listener for all rows, now and later', lang: 'js', src: `export function setupTable(table, { remove, signal }) {
  table.addEventListener('click', async (event) => {
    const button = event.target.closest('button[data-action="delete"]');
    if (!button || !table.contains(button)) return;   // the click was somewhere else

    const row = button.closest('tr');
    button.disabled = true;                            // no second click
    try {
      await remove(row.dataset.id);
      row.remove();
    } catch {
      button.disabled = false;
      row.classList.add('error');
    }
  }, { signal });
}

// <tr data-id="42"><td>Pen</td>
//   <td><button type="button" data-action="delete"><svg>...</svg> Delete</button></td></tr>` },
    weak: '“Before adding, I first remove all the old listeners.” That works, if you never forget one and it is exactly the same function. One listener on the table does not need any of that.',
    strong: 'You explain the **bubbling**, use `closest`, and see why the row was deleted twice.',
    follow: [
      { q: 'Does React do this too?', a: 'Yes. React does not attach `onClick` to each button, but listens once at the root of the app and finds the right component by itself. So in React, delegation by hand is rarely worthwhile. It only gets interesting when React and other code share a page, since the order of the events then matters.' },
      { q: 'Why type="button"?', a: 'Inside a form, a button without a type is a submit button. A click on “Delete” would then also send the form and reload the page. It is a small thing, but I have seen it cost people hours.' },
    ],
  },
];
