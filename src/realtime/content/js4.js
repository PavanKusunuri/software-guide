/* Real-time questions, fourth batch: JavaScript. `plain` (the "In simple words" text) is written inline. */
export const JS4 = [
  {
    id: 'js-spinner-never-shows', icon: '⏳', short: 'The spinner never appears',
    q: 'You show a loading spinner, then run a heavy calculation, then hide the spinner. Users never see the spinner; the page just freezes. Why?',
    testing: 'Whether you can use the **event loop** to explain a real bug. Many people can recite “microtask, macrotask” and still cannot solve this one.',
    say: "Because the browser cannot paint while my code is running. JavaScript and rendering share one main thread. Setting the spinner to visible only changes the DOM. The browser draws it later, when my code gives the thread back. By then the calculation is finished and the spinner is already hidden again. A resolved promise does not help, because microtasks also run before the next paint. I need to really give the thread back. For a short job, I wait for the next frame before starting. For anything longer than about 50 milliseconds, I split the work into pieces or move it to a Web Worker, because otherwise the spinner appears but does not turn.",
    plain: 'One person is both the cook and the waiter. You ask them to put up a sign saying “please wait” and to cook a meal that takes an hour. They write the sign, start cooking, and only have a free hand to hang it up when the meal is ready.',
    deep: [
      { t: 'One thread for everything', d: 'Your code, clicks, layout and painting take turns on the main thread. The browser never interrupts running code to paint. It waits until the call stack is empty.' },
      { t: 'The order', d: 'One task runs to its end. Then **all** microtasks run (promises, `queueMicrotask`). Then the browser may paint. Then comes the next task (timers, clicks, messages).' },
      { t: 'Why await does not fix it', d: '`await Promise.resolve()` continues in a microtask, so it is still before the paint. An endless chain of microtasks can even freeze the page completely.' },
      { t: 'The real fix', d: 'The spinner is only a symptom. Work of two seconds on the main thread also blocks clicks and typing. A **Web Worker** runs on its own thread, so the page stays alive.' },
    ],
    flow: ['Show spinner (DOM only)', 'Heavy work blocks', 'Hide spinner', 'Browser paints: nothing to see'],
    code: { title: 'Let the browser paint first', lang: 'js', src: `const nextPaint = () => new Promise((done) =>
  requestAnimationFrame(() => setTimeout(done)));   // rAF runs before the paint, the timer after it

async function onClick() {
  spinner.hidden = false;
  await nextPaint();              // now it is really on the screen
  try {
    // Off the main thread: the page stays usable and the spinner keeps turning
    result.textContent = await runInWorker(rows);
  } finally {
    spinner.hidden = true;        // also after an error
  }
}

function runInWorker(data) {
  return new Promise((resolve, reject) => {
    const w = new Worker(new URL('./report.worker.js', import.meta.url), { type: 'module' });
    w.onmessage = (e) => { resolve(e.data); w.terminate(); };
    w.onerror = (e) => { reject(e); w.terminate(); };
    w.postMessage(data);
  });
}` },
    weak: '“I make the function async.” The word `async` does not move work to another thread. The calculation blocks exactly as before.',
    strong: 'You explain that **painting waits for an empty stack**, and you treat the freeze as the real problem, not the spinner.',
    follow: [
      { q: 'In which order do these run: console.log, setTimeout with 0, Promise.then?', a: 'First the `console.log`, because it is synchronous. Then the promise callback, because microtasks run as soon as the stack is empty. The timer is last, as a separate task.' },
      { q: 'When is a worker the wrong choice?', a: 'When the work needs the DOM, which a worker cannot access, or when copying the data costs more than the calculation. For large binary data I transfer the buffer instead of copying it.' },
    ],
  },
  {
    id: 'js-lost-this', icon: '👻', short: '“Cannot read properties of undefined”',
    q: 'cart.add() works when you call it. When you pass cart.add as a click handler, it throws “Cannot read properties of undefined”. What happened?',
    testing: 'Whether you know that `this` depends on **how** a function is called, not on where it was written.',
    say: "The method lost its `this`. For a normal function, `this` is decided at the moment of the call. In `cart.add()`, the object before the dot is `cart`. When I pass `cart.add`, I pass only the function, without the object. Later somebody else calls it, and `this` is something different: undefined in modules and classes, or the button in a DOM listener. The simple fix is to pass an arrow function that calls `cart.add()` for me. If a method is often used as a callback, I define it in the class as an arrow function field, because an arrow function takes `this` from where it was created.",
    plain: '“Water **my** plants” makes sense when I say it to you at my house. Write the note down and give it to a stranger, and they do not know whose plants. The function is the note. `this` is the “my”.',
    deep: [
      { t: 'Four ways to call', d: '`obj.fn()`: this is `obj`. `fn()`: this is `undefined` in strict mode. `fn.call(x)`: this is `x`. `new Fn()`: this is the new object. Look at the call, not at the definition.' },
      { t: 'Arrow functions are different', d: 'They have no `this` of their own and use the one from the surrounding code. That is ideal for callbacks, and wrong for a method in an object literal.' },
      { t: 'Where it happens in practice', d: 'Event listeners, `setTimeout(user.save, 1000)`, `items.map(this.format)`, and taking a method out of an object: `const { add } = cart`.' },
      { t: 'A trap when cleaning up', d: '`removeEventListener("click", this.add.bind(this))` removes nothing, because `bind` makes a new function each time. Keep one reference, or use an `AbortSignal`.' },
    ],
    code: { title: 'The bug and two fixes', lang: 'js', src: `class Cart {
  items = [];
  add(item) { this.items.push(item); }            // "this" depends on the call
  addBound = (item) => { this.items.push(item); }; // "this" is always this cart
}

const cart = new Cart();
const broken = cart.add;
// broken('book');          // TypeError: Cannot read properties of undefined (reading 'items')

const fixed = (item) => cart.add(item);  // 1. call it on the object
fixed('book');
const { addBound } = cart;               // 2. safe, even when taken out
addBound('pen');
console.log(cart.items);                 // ['book', 'pen']` },
    weak: '“I always write bind(this) everywhere.” It works, but it does not say why, and it breaks removing listeners.',
    strong: 'You name the rule: **the call decides `this`**. Then you choose the fix that fits, and know the listener trap.',
    follow: [
      { q: 'Do arrow function fields have a disadvantage?', a: 'Yes. Every instance gets its own copy instead of sharing one on the prototype, and a subclass cannot call it with `super`. That matters with many thousands of objects, not with ten.' },
      { q: 'Why do React function components rarely have this problem?', a: 'They use no `this`. Handlers read props and state from the surrounding function. The bug that replaces it is the stale closure.' },
    ],
  },
  {
    id: 'js-async-loop', icon: '🔄', short: '“Import finished”, but it was not',
    q: 'An import script calls an API for 5,000 rows inside forEach with an async callback. It logs “done” immediately, and then many rows fail with 429. Explain both problems.',
    testing: 'Whether you understand that `forEach` **ignores promises**, and whether you can control how much runs at once.',
    say: "There are two mistakes. First, forEach does not wait. It calls my async function, gets a promise back and throws it away. So “done” is printed before a single row is finished, and errors go nowhere useful. Second, as nobody waits, all 5,000 requests start at nearly the same moment, and the API answers with 429, too many requests. The other extreme, a for-of loop with await, is correct but slow, since only one runs at a time. I want the middle: a fixed number at once, say ten. I collect the failed rows, repeat only those with a growing delay, and print an honest summary at the end.",
    plain: 'You give 5,000 letters to couriers and shout “All delivered!” as they run out of the door. The post office has one counter and closes it because of the crowd. Better: ten couriers, each takes the next letter when they come back, and you count the receipts.',
    deep: [
      { t: 'forEach throws the promise away', d: 'It does not look at the return value. `map` returns the promises, so `await Promise.all(rows.map(...))` does wait. It still starts all of them at once.' },
      { t: 'One after the other', d: '`for (const row of rows) await send(row)` is right when order matters or each step needs the last one. With 5,000 rows of 200 ms each, it takes about 17 minutes.' },
      { t: 'A fixed number at once', d: 'Ten workers take the next row from one shared list. That takes under 2 minutes, and the API never sees more than ten open requests.' },
      { t: 'Expect failures', d: 'Respect `Retry-After`, repeat with growing delays plus some randomness, and give each row a key, so that a repeat does not create it twice.' },
    ],
    table: { head: ['Way', 'Waits?', 'At once', 'Use it for'], rows: [
      ['`forEach(async …)`', 'No', 'All', 'Never'],
      ['`for…of` + `await`', 'Yes', '1', 'Order matters'],
      ['`Promise.all(map)`', 'Yes', 'All', 'A few items'],
      ['Pool of workers', 'Yes', 'N', 'Many items'],
    ] },
    code: { title: 'A small pool, no library', lang: 'js', src: `async function mapPool(items, limit, fn) {
  const results = new Array(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next++;                        // safe: no await between read and write
      try { results[i] = { ok: true, value: await fn(items[i]) }; }
      catch (error) { results[i] = { ok: false, item: items[i], error }; }
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;                              // same order as the input
}

const results = await mapPool(rows, 10, sendRow);
const failed = results.filter((r) => !r.ok);
console.log(\`\${results.length - failed.length} imported, \${failed.length} failed\`);` },
    weak: '“I replace forEach with Promise.all.” Now it waits, but still sends 5,000 requests at once.',
    strong: 'You separate the two bugs, **limit the parallel requests**, and report which rows failed.',
    follow: [
      { q: 'next++ is shared by ten workers. Is that a race condition?', a: 'Not here. JavaScript runs one piece of code at a time and can only switch at an `await`. Between reading and increasing `next` there is none.' },
      { q: 'The script crashes after 3,000 rows. How do you continue?', a: 'I save progress, for example a status per row, and start again with the unfinished ones. Since a row may have been sent just before the crash, the API call must be safe to repeat.' },
    ],
  },
  {
    id: 'js-shared-reference', icon: '🪞', short: 'Editing the copy changed the original',
    q: 'A user edits a profile form and presses Cancel, but the changes are still there. The code copied the object with the spread operator. Why did that not help?',
    testing: 'Whether you understand **references**, and know that spread copies only the first level.',
    say: "Spread makes a shallow copy. The first level is new, but nested objects are only references. So `copy.address` and `original.address` are the same object, and changing the city in the form changes both. For a real, independent copy I use `structuredClone`, which is built into browsers and Node. But often I do not need a full copy. If I update without mutation, I create new objects only along the path that changes. This is also what React needs, because it compares references to see whether something is different.",
    plain: 'You photocopy a page that says “my address is in the blue folder”. Now there are two pages, but still only one blue folder. If somebody changes the paper in the folder, both pages are affected.',
    deep: [
      { t: 'What a variable holds', d: 'For numbers and strings, the value itself. For objects and arrays, a reference to it. `const b = a` copies only the reference.' },
      { t: 'Shallow copies', d: '`{ ...obj }`, `[...arr]`, `Object.assign` and `slice` copy one level. Everything below is shared.' },
      { t: 'Deep copies', d: '`structuredClone(obj)` handles dates, maps and circular references. It throws on functions and loses class methods. The old `JSON.parse(JSON.stringify(obj))` turns dates into strings and drops `undefined`.' },
      { t: 'Methods that change the original', d: '`sort`, `reverse`, `splice` and `push` change the array itself. `toSorted`, `toReversed` and `toSpliced` return a new one. Sorting a prop in React is a classic hidden bug.' },
    ],
    code: { title: 'Shared, copied, and updated correctly', lang: 'js', src: `const user = { name: 'Asha', address: { city: 'Pune' } };

const shallow = { ...user };
shallow.address.city = 'Delhi';
console.log(user.address.city);     // 'Delhi': the original changed too

const deep = structuredClone(user);
deep.address.city = 'Goa';
console.log(user.address.city);     // still 'Delhi'

// Without mutation: new objects only along the changed path
const next = { ...user, address: { ...user.address, city: 'Mumbai' } };
console.log(next.address !== user.address);  // true` },
    weak: '“I use JSON.parse(JSON.stringify()) everywhere.” It is slow for large objects and silently damages dates.',
    strong: 'You draw the line between **first level and nested**, and prefer immutable updates to copying everything.',
    follow: [
      { q: 'Does const not prevent this?', a: 'No. `const` prevents assigning a new value to the variable. The object behind it can still change. `Object.freeze` prevents changes, but again only on the first level.' },
      { q: 'Nested updates get ugly. What do you do?', a: 'I first ask whether the state has to be so deep. A flat structure with IDs is easier. If not, a library such as Immer lets me write normal assignments and produces a correct new object.' },
    ],
  },
  {
    id: 'js-money-rounding', icon: '🪙', short: 'The invoice is one cent off',
    q: 'Customers report that the invoice total is sometimes one cent different from the sum of the lines. How does this happen, and how do you handle money in JavaScript?',
    testing: 'Whether you know why floating point is wrong for money, and that **when** you round is a business rule.',
    say: "JavaScript numbers are binary floating point, and values like 0.1 cannot be stored exactly. So 0.1 plus 0.2 gives 0.30000000000000004. Such small errors add up or push a value to the wrong side when rounding. So I calculate in the smallest unit, cents or paise, as whole numbers, and format only for display. In the database I use an integer or DECIMAL, never FLOAT. The second reason is the rounding itself: rounding tax per line and rounding it once on the total give different results. Both are possible, so I ask accounting which rule applies, and use the same function everywhere.",
    plain: 'Try to write one third as a decimal: 0.333… You have to stop somewhere, so three of them do not make exactly one. Computers have the same problem with one tenth. Counting coins instead of parts of a euro avoids it.',
    deep: [
      { t: 'toFixed does not save you', d: '`(1.005).toFixed(2)` gives `"1.00"`, since the stored value is slightly below 1.005. It also returns a string, so adding it joins text.' },
      { t: 'Whole numbers', d: '1999 cents instead of 19.99. Adding and multiplying by a quantity is exact, up to about 90 trillion in the main unit. That is `Number.MAX_SAFE_INTEGER` in cents.' },
      { t: 'Dividing', d: 'Splitting 10.00 between three people is 3.34 + 3.33 + 3.33. Somebody gets the extra cent. If you round each part, one cent disappears.' },
      { t: 'Currencies differ', d: 'The yen has no decimals and the Kuwaiti dinar has three. So store the amount **and** the currency, and format with `Intl.NumberFormat`.' },
    ],
    code: { title: 'Split without losing a cent', lang: 'js', src: `console.log(0.1 + 0.2);            // 0.30000000000000004
console.log((1.005).toFixed(2));   // '1.00'

// Shares always add up to the total
function split(totalCents, people) {
  const base = Math.floor(totalCents / people);
  const rest = totalCents % people;
  return Array.from({ length: people }, (_, i) => base + (i < rest ? 1 : 0));
}
console.log(split(1000, 3));       // [334, 333, 333]

const format = (cents) => new Intl.NumberFormat('en-IN',
  { style: 'currency', currency: 'INR' }).format(cents / 100);
console.log(format(1234567));      // ₹12,345.67` },
    weak: '“I call toFixed(2) after each step.” That rounds many times and makes the difference bigger.',
    strong: 'Integers in the smallest unit, **one agreed moment for rounding**, and you know who decides it.',
    follow: [
      { q: 'What about percentages such as 18% tax?', a: 'Multiply first and then round once: `Math.round(cents * 18 / 100)`. For exact rules, such as rounding half to even, I use a decimal library and test it with examples from accounting.' },
      { q: 'The frontend and backend show different totals. Which is right?', a: 'The backend. The browser may show a preview, but the server calculates the amount that is charged. Otherwise a user could also send their own price.' },
    ],
  },
  {
    id: 'js-date-off-by-one', icon: '🎂', short: 'Birthday shows one day too early',
    q: 'A user in New York enters the birthday 5 March. After saving, the page shows 4 March. In India, everything is fine. What is going on?',
    testing: 'Whether you can tell a **moment in time** from a **calendar date**. This mistake is in almost every system.',
    say: "The text `2026-03-05` without a time is read by JavaScript as midnight in UTC. In New York, it is still the evening of 4 March at that moment, so the local display shows the fourth. India is ahead of UTC, so there it looks right by luck. The real mistake is treating a birthday as a moment. It is a calendar date and has no time zone. So I store it as a DATE and send it as plain text, and never turn it into a Date with a time zone. For real moments, such as “order created”, I do the opposite: store UTC and convert to the user’s zone only for display.",
    plain: 'New Year starts in Sydney while people in New York are still having breakfast on 31 December. “When did the rocket launch?” is one moment for the whole world. “When is your birthday?” is a page in the calendar, and it is the same page wherever you travel.',
    deep: [
      { t: 'The parsing rule', d: '`new Date("2026-03-05")` means UTC. `new Date("2026-03-05T00:00")` means local time. The missing time part changes the meaning.' },
      { t: 'Three kinds of time', d: '**Moment**: a payment, stored in UTC. **Calendar date**: a birthday or public holiday, stored as DATE. **Local time at a place**: a meeting at 9:00 in Berlin, stored as local time *plus* the zone name.' },
      { t: 'Why UTC is not enough for meetings', d: 'Governments change clock rules. If you stored only UTC for a meeting next year, it may move by an hour. Keep `Europe/Berlin`, not `+01:00`.' },
      { t: 'Tests find it', d: 'Run tests with `TZ=America/New_York` and `TZ=Asia/Kolkata`. On a developer’s laptop or a server in UTC, the bug is often invisible.' },
    ],
    code: { title: 'The bug and the fix', lang: 'js', src: `const saved = '2026-03-05';

new Date(saved).toLocaleDateString('en-US', { timeZone: 'America/New_York' });
// '3/4/2026'  wrong: UTC midnight is still 4 March there

// Fix: read it as UTC and show it as UTC, so nothing is shifted
const showDate = (iso) => new Intl.DateTimeFormat('en-GB',
  { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(iso + 'T00:00:00Z'));
showDate(saved);   // '5 March 2026' everywhere

// A real moment: store UTC, show it in the user's zone
const paidAt = '2026-03-05T18:30:00Z';
new Date(paidAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });  // 6 March, 00:00` },
    weak: '“I add one day.” Then it is wrong in India.',
    strong: 'You ask first: **is this a moment or a calendar date?** That question decides the database type, the API format and the display.',
    follow: [
      { q: 'A daily report should run at 9:00 for each user. How?', a: 'I store the user’s zone name and calculate the next run in UTC from it, each time again. A fixed interval of 24 hours would be wrong on days when the clock changes.' },
      { q: 'Which library do you use?', a: 'For formatting, `Intl` is enough. For calculations I use date-fns or Luxon, or `Temporal` where it is available, because it has separate types for a date, a moment and a zoned time.' },
    ],
  },
  {
    id: 'js-promise-all-dashboard', icon: '🧩', short: 'One failing call empties the dashboard',
    q: 'The dashboard loads six widgets with Promise.all. The least important one, “news”, is down, and the whole dashboard shows an error. How do you fix this?',
    testing: 'Whether you decide **what may fail** before you choose a method. The API is easy to look up, the thinking is not.',
    say: "Promise.all fails as soon as one promise fails, so the least important widget decides about the whole page. First I divide them: which data is required, and which is nice to have? Without the user account I cannot show anything, so that may fail loudly. For the others I use Promise.allSettled, which waits for all and tells me the result of each. Failed widgets show a small “not available, retry”. But allSettled has a weakness: it waits for the slowest. If “news” hangs for 30 seconds, everybody waits. So each call needs a timeout. Best of all, each widget loads on its own and appears when it is ready.",
    plain: 'Six friends come to dinner. With `Promise.all`, dinner is cancelled when one of them is ill. With `allSettled`, you eat with those who can come, but you wait at the door until you have heard from everybody. So also agree on: “We start at eight.”',
    deep: [
      { t: 'What Promise.all really does', d: 'It rejects at the first error. The other requests are **not** cancelled. They continue, and you never see their results.' },
      { t: 'Required or optional', d: 'This is a question for the product team. Write it down for each widget. Then the code follows almost automatically.' },
      { t: 'A timeout for each call', d: '`fetch` has no time limit of its own. `AbortSignal.timeout(3000)` ends the request, and the widget shows its fallback.' },
      { t: 'Remember that fetch does not fail on 500', d: 'It only rejects when there is no answer at all. Check `res.ok`, or an error page ends up in your widget as data.' },
    ],
    table: { head: ['Method', 'Finishes when', 'Typical use'], rows: [
      ['`Promise.all`', 'All succeed, or the first fails', 'Every result is required'],
      ['`Promise.allSettled`', 'All are finished', 'Independent parts'],
      ['`Promise.any`', 'The first succeeds', 'Several equal sources'],
      ['`Promise.race`', 'The first finishes, good or bad', 'Your own time limit'],
    ] },
    code: { title: 'Required first, optional with a fallback', lang: 'js', src: `async function getJson(url, ms = 3000) {
  const res = await fetch(url, { signal: AbortSignal.timeout(ms) });
  if (!res.ok) throw new Error(\`\${url} answered \${res.status}\`);
  return res.json();
}

async function loadDashboard() {
  const optional = ['orders', 'stats', 'messages', 'offers', 'news'];
  // Start everything at once, so that the optional part does not wait for the account
  const widgetsPromise = Promise.allSettled(optional.map((n) => getJson(\`/api/\${n}\`)));
  const account = await getJson('/api/account');        // required: may throw

  const settled = await widgetsPromise;
  const widgets = Object.fromEntries(settled.map((r, i) => [
    optional[i],
    r.status === 'fulfilled' ? { data: r.value } : { error: true },
  ]));
  return { account, widgets };
}` },
    weak: '“I wrap Promise.all in try/catch.” Then the page does not crash, but it is still empty.',
    strong: 'You first separate **required from optional**, then add a timeout, and mention that the other requests keep running.',
    follow: [
      { q: 'How do you cancel the others when one required call fails?', a: 'I give all of them the signal of one `AbortController` and call `abort()` in the error handler. I also use it when the user leaves the page.' },
      { q: 'Should the backend not combine the six calls?', a: 'Possibly. A backend for the frontend saves round trips on mobile. But then it must treat partial failures in exactly the same way, or the problem has only moved.' },
    ],
  },
  {
    id: 'js-debounce-throttle', icon: '⌨️', short: 'A request for every key press',
    q: 'Your search field sends a request with every letter, and a scroll handler makes the page jerk. Would you use debounce or throttle? Write one of them.',
    testing: 'Whether you can choose between them by the **user’s need**, and write a small closure correctly under pressure.',
    say: "They solve different needs. Debounce waits until the user stops: with a search field, only the final word matters, so I send the request about 300 milliseconds after the last key. Throttle runs at most once per interval: when scrolling, I want regular updates during the movement, not only at the end. So debounce for search, throttle for scroll. For visual updates, requestAnimationFrame is even better, because it follows the screen. And debounce does not solve everything: two requests can still overlap and return in the wrong order, so I also cancel the old one.",
    plain: 'Debounce is a lift door: whenever someone else comes in, it waits a few more seconds before it closes. Throttle is a bus: it leaves every ten minutes, no matter how many people arrive.',
    deep: [
      { t: 'Debounce', d: 'Each call deletes the old timer and starts a new one. Only a pause lets it run. Good for search, auto-save and window resizing.' },
      { t: 'Throttle', d: 'The first call runs, the others are ignored or saved until the interval is over. Good for scroll, mouse movement and progress updates.' },
      { t: 'The classic React mistake', d: 'Calling `debounce(fn)` during render creates a new function with a new timer each time, so nothing is debounced. Keep one in `useMemo` or `useRef`, or debounce the *value* in an effect.' },
      { t: 'When the user leaves', d: 'A waiting timer still runs after the page has changed. So give it a `cancel` method and call it on unmount. For auto-save you want the opposite: run it immediately.' },
    ],
    code: { title: 'Debounce with cancel, and its use', lang: 'js', src: `function debounce(fn, wait) {
  let timer;
  function debounced(...args) {
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), wait);  // keeps this and the last arguments
  }
  debounced.cancel = () => clearTimeout(timer);
  return debounced;
}

let controller;
const search = debounce(async (term) => {
  controller?.abort();                       // the old answer is not needed any more
  controller = new AbortController();
  try {
    const res = await fetch('/api/search?q=' + encodeURIComponent(term), { signal: controller.signal });
    render(await res.json());
  } catch (e) {
    if (e.name !== 'AbortError') showError(e);
  }
}, 300);

input.addEventListener('input', (e) => search(e.target.value));` },
    weak: '“I use lodash debounce for both.” With debounce on scroll, nothing happens until the user stops.',
    strong: 'You explain the choice with the user’s need, keep `this` and the arguments, and think of **cancelling**.',
    follow: [
      { q: 'What is a “leading” debounce?', a: 'It runs on the first call and then ignores the rest until there is a pause. That suits a button that people double-click. For payments it is still not enough: the server needs an idempotency key.' },
      { q: 'Why 300 milliseconds?', a: 'It is a common starting value: longer than the pause between two keys, short enough to feel quick. On a cached or local search I would go lower. I would test it with real users.' },
    ],
  },
];
