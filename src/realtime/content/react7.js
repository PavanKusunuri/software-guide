/* Real-time questions, seventh batch: React. */
export const REACT7 = [
  {
    id: 'input-loses-focus', icon: '⌨️', short: 'The input loses focus after every letter',
    q: 'After a small refactoring, users can type only one letter into the search field. Then the cursor is gone, and they have to click again. What do you look for in the code?',
    testing: 'Whether you know when React **keeps** an element, and when it throws it away and builds a new one.',
    say: "If the focus is gone, the field was not updated but replaced by a new one. So I look for why React believes it is a different component. The most common reason: someone defined a component *inside* another one. With each letter, the outer one renders, and creates a new function. The name is the same, but for React it is a new type. So it removes the old field, with focus, text and state, and builds a new one. The fix: move the component outside and pass values as props. The second reason is a key that changes every time, such as `key={Math.random()}` or the text of the field itself. And the third: the wrapper around it changes, for example a `div` becomes a `section` when there is a result.",
    plain: 'You are talking to someone, and after each word they are replaced by a twin. They look exactly the same, but they do not know what you were talking about. React does not compare faces. It compares ID cards, and you issue a new one each time.',
    deep: [
      { t: 'Two questions of React', d: 'Same type at the same place? Same key? If both are yes, it is kept. Otherwise everything below it is removed and built again.' },
      { t: 'How to prove it', d: 'Put an effect with an empty list into the field: log “mounted”, and in the cleanup “removed”. If both appear with each letter, it is confirmed.' },
      { t: 'It costs more than the focus', d: 'State is lost, effects run again, requests are sent again, animations start from the beginning. Sometimes you notice only the slowness.' },
      { t: 'The harmless version', d: 'A function that *returns* JSX and is called as `{renderField()}` is not a component. There, nothing is replaced. But it cannot have hooks of its own either.' },
      { t: 'The lint rule', d: '`react/no-unstable-nested-components` finds it automatically, and so do the newer rules of the React Compiler.' },
    ],
    code: { title: 'The same field, once inside, once outside', lang: 'jsx', src: `import { useState } from 'react';

export function Broken() {
  const [text, setText] = useState('');
  // New function in each render = new type = the old field is thrown away
  const Field = () => (
    <input aria-label="broken" value={text} onChange={(e) => setText(e.target.value)} />
  );
  return <Field />;
}

// Outside: the type is always the same
function Field({ label, value, onChange }) {
  return <input aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} />;
}

export function Fixed() {
  const [text, setText] = useState('');
  return <Field label="fixed" value={text} onChange={setText} />;
}` },
    weak: '“I add autoFocus.” Then the focus comes back. But the cursor jumps, the screen reader starts reading again, and the field is still rebuilt with every letter.',
    strong: 'You conclude from “focus gone” to “**element replaced**”, prove it, and know the three reasons.',
    follow: [
      { q: 'Can you use this behaviour on purpose?', a: 'Yes, with a key. If I show another customer in the same form, `key={customer.id}` makes sure that nothing is left over from the previous one. That is shorter and safer than resetting every field in an effect.' },
      { q: 'A tab is hidden with a condition, and the text typed into it is gone. What do you do?', a: 'React removed it, so the state is gone. Either I keep the state higher up, or I hide the tab only with CSS. Since React 19.2 there is also `<Activity>`, which hides a part, keeps its state, and stops its effects in the meantime.' },
    ],
  },
  {
    id: 'loading-waterfall', icon: '🪜', short: 'Four spinners, one after the other',
    q: 'A profile page first shows a spinner for the user, then one for the orders, then one for the details, then one for the images. Each request is fast, about 300 ms, but the page takes 1.5 seconds. What is the reason?',
    testing: 'Whether you see that **who loads and when** matters more than how fast each request is.',
    say: "This is a waterfall. Each component loads its own data when it appears. But it only appears when its parent has finished. So the requests run one after the other, although most of them do not need each other at all. The orders only need the user ID, and that is already in the URL. So I separate the loading from the drawing: I start all the independent requests at the same time, as early as possible, ideally in the router, before the page is even shown. Then it takes as long as the slowest one, about 300 milliseconds. If one really needs the result of another, I ask whether the backend can answer both together. And lazily loaded code is part of the chain too, so I load it when the mouse is over the link.",
    plain: 'You cook, and only when the potatoes are done do you start the vegetables, and then the meat. Each takes 20 minutes, and you eat after an hour. Put all three on the stove at the same time. Only the sauce really has to wait for the meat.',
    deep: [
      { t: 'How to recognise it', d: 'In the network panel, the bars look like a staircase. If they start together, they stand under each other on the left. That is what you want to see.' },
      { t: 'Suspense does not solve it by itself', d: 'If two components under the same Suspense start their request only while rendering, it depends on whether React gets to the second one at all. Start the requests outside, and wait inside.' },
      { t: 'Good places for the start', d: 'The loader of the router, a Server Component with `Promise.all`, or `prefetchQuery` when the mouse is over the link. That often gives you 200 ms before the click.' },
      { t: 'Important first', d: 'Not everything has to be ready at once. Wait for name and orders, and let recommendations come later, with a placeholder of the right size so that nothing jumps.' },
      { t: 'It is worse on the phone', d: 'Each step costs a round trip. At 30 ms in the office, nobody notices. At 300 ms on the train, four steps become more than a second of pure waiting.' },
    ],
    code: { title: 'Start everything that needs only the ID', lang: 'jsx', src: `import { Suspense } from 'react';
import { Await, useLoaderData } from 'react-router';

// Runs as soon as the user clicks the link, before the page is drawn
export async function profileLoader({ params, request }) {
  const get = (path) => fetch(path, { signal: request.signal }).then((r) => {
    if (!r.ok) throw new Response('Loading failed', { status: r.status });
    return r.json();
  });

  // All three start now
  const user = get(\`/api/users/\${params.id}\`);
  const orders = get(\`/api/users/\${params.id}/orders\`);
  const tips = get(\`/api/users/\${params.id}/tips\`).catch(() => []);   // optional

  const [u, o] = await Promise.all([user, orders]);   // the page needs these
  return { user: u, orders: o, tips };                // this may come later
}

export function Profile() {
  const { user, orders, tips } = useLoaderData();
  return (
    <>
      <h1>{user.name}</h1>
      <ul>{orders.map((o) => <li key={o.id}>{o.title}</li>)}</ul>
      <Suspense fallback={<div className="tips-placeholder" />}>
        <Await resolve={tips}>{(list) => <p>{list.length} tips for you</p>}</Await>
      </Suspense>
    </>
  );
}` },
    weak: '“I replace the four spinners with one big one.” It looks calmer, and takes exactly as long.',
    strong: 'You draw the **staircase**, ask which request really needs which, and start early.',
    follow: [
      { q: 'Each component should load its own data, so that it stays independent. Do you give that up?', a: 'No. With TanStack Query, the component still says what it needs. The loader only fills the cache in advance with the same key. If someone uses the component elsewhere without preloading, it still works, only a little later.' },
      { q: 'Should the backend offer one endpoint with everything?', a: 'For a page with a lot of traffic, gladly, as it saves round trips on mobile connections. But then the whole page waits for the slowest part, and it can be cached less well. I first start in parallel and measure whether it is still needed.' },
    ],
  },
  {
    id: 'filters-lost-on-back', icon: '🔙', short: 'After “Back”, all filters are gone',
    q: 'Users set five filters in the product list, open a product, go back, and the list starts again at the top without filters. Also, nobody can send a colleague a link to their selection. How do you build it?',
    testing: 'Whether you ask **where a state belongs** before you write a useState.',
    say: "The filters are in `useState`, and that disappears with the page. But they are really part of the address: they say *what* I am looking at. So they belong in the URL. Then “Back”, reloading, bookmarks, sending a link and opening in a new tab all work without any extra code. The URL becomes the only truth, and I read the filters from it. I do not copy them into a state as well, or I have two truths. When a filter is changed, I create a new history entry. While typing into the search field I replace the current one, or “Back” would go through each letter. And since anyone can edit a URL, I check the values as I would check any input.",
    plain: 'You put a bookmark in a book, and it also says which paragraph. If you only remember the place in your head, it is gone after a phone call, and you cannot tell anyone where to read on.',
    deep: [
      { t: 'What belongs in the URL?', d: 'Test question: should someone who opens my link see this? Filters, sorting, page, open tab: yes. An open dropdown or a half-typed text: no. A password or token: never.' },
      { t: 'push or replace', d: 'A conscious choice (filter, page) is a new step in the history. Small intermediate states (every letter, a slider) replace the current one.' },
      { t: 'Text field and URL', d: 'The field has its own local state so that typing is smooth, and writes to the URL after 300 ms. If the URL changes from outside, for example by “Back”, the field has to follow.' },
      { t: 'The scroll position', d: 'It comes back only if the list is there immediately. So keep the data in a cache. If the page is empty at first, the browser has nowhere to scroll to.' },
      { t: 'Reset the page number', d: 'If the filter changes, go back to page 1. Otherwise someone is on page 7 of 2 and sees “No results”.' },
    ],
    code: { title: 'The URL is the state', lang: 'jsx', src: `import { useSearchParams } from 'react-router';

const SORTS = ['new', 'price', 'name'];

// Anyone can edit a URL: accept only known values
export function readFilters(params) {
  const page = Number(params.get('page'));
  return {
    q: (params.get('q') ?? '').slice(0, 100),
    sort: SORTS.includes(params.get('sort')) ? params.get('sort') : 'new',
    colors: params.getAll('color'),
    page: Number.isInteger(page) && page > 0 ? page : 1,
  };
}

export function withFilter(params, name, value) {
  const next = new URLSearchParams(params);
  next.delete(name);
  for (const v of [value].flat()) if (v) next.append(name, v);
  if (name !== 'page') next.delete('page');        // new filter: start at page 1
  return next;
}

export function SortSelect() {
  const [params, setParams] = useSearchParams();
  const { sort } = readFilters(params);            // read, never copied into a state
  return (
    <select aria-label="Sort by" value={sort}
      onChange={(e) => setParams((p) => withFilter(p, 'sort', e.target.value))}>
      {SORTS.map((s) => <option key={s} value={s}>{s}</option>)}
    </select>
  );
}` },
    weak: '“I save the filters in localStorage.” Then they are there after “Back”, but also in the second tab, tomorrow, and for the colleague not at all.',
    strong: 'You ask **“should a link contain this?”**, keep one truth, and separate push from replace.',
    follow: [
      { q: 'Someone has 200 filters. The URL gets too long. What now?', a: 'Up to about 2,000 characters are fine everywhere. For more, I save the selection on the server and put only its ID in the URL: `?view=k3x9`. This also gives you “saved searches”, which users often want anyway.' },
      { q: 'Marketing complains that Google finds thousands of filter pages. What do you do?', a: 'I let a canonical link point to the page without filters, and allow only the few combinations that people really search for to be indexed. That is a consequence of filters in the URL, so I think of it from the beginning.' },
    ],
  },
  {
    id: 'logout-in-other-tab', icon: '🪟', short: 'Logged out here, still logged in there',
    q: 'A user logs out in one tab. In the second one, the bank statement is still visible, and after a click there are strange errors. On a shared computer, somebody else then saw it. How do you solve this?',
    testing: 'Whether you remember that your app can be open **more than once** at the same time.',
    say: "Each tab is its own program with its own memory. The logout deleted the cookie and the state in the first tab, but the second one knows nothing about it. So the tabs have to talk to each other. For that there is `BroadcastChannel`: on logout I send a message, and all the others clear their data and go to the login page. I also have to think of tabs that were asleep and missed the message, so on returning to a tab I ask the server briefly whether the session still exists. And there is the Back button: the browser can bring back an entire page from memory, with the old bank statement. Most important, though: the server ends the session. Everything in the browser is only for the display.",
    plain: 'You lock the front door and go. But the back door and the garage are still open, because nobody told them. One call over the house intercom, “we are closing”, and all the doors lock. If someone was asleep, they check when they wake up.',
    deep: [
      { t: 'The ways to talk', d: '`BroadcastChannel` for messages. The `storage` event, which fires in the *other* tabs when `localStorage` changes, as the older way.' },
      { t: 'Clear everything', d: 'Not only the user object. The query cache, drafts, IndexedDB and the cache of the service worker can also contain personal data. The easiest: load the login page completely new instead of changing the route.' },
      { t: 'The Back button', d: 'On `pageshow` with `event.persisted`, the page came from the memory of the browser. Then check the session, or reload. `Cache-Control: no-store` for personal pages also helps.' },
      { t: 'Another user logs in', d: 'Tab 1 is now Ben, tab 2 still shows Asha’s page, but the shared cookie is Ben’s. A save in tab 2 would then be done as Ben. So a login has to be announced too.' },
      { t: 'What else tabs should share', d: 'Theme, language, shopping cart. And an expensive connection, such as a WebSocket, can be held by one tab for all of them.' },
    ],
    code: { title: 'Announce it, and check when returning', lang: 'js', src: `const channel = new BroadcastChannel('auth');

function leave() {
  // A complete reload throws away everything in memory: state, query cache, sockets
  window.location.replace('/login');
}

export async function logout() {
  await fetch('/api/logout', { method: 'POST' });   // the server ends the session
  channel.postMessage({ type: 'logout' });          // reaches the other tabs, not this one
  leave();
}

// After a login, other tabs may show data of the previous user
export const announceLogin = (userId) => channel.postMessage({ type: 'login', userId });

export function watchSession(currentUserId) {
  channel.onmessage = ({ data }) => {
    if (data.type === 'logout') leave();
    if (data.type === 'login' && data.userId !== currentUserId) window.location.reload();
  };

  async function check() {
    const res = await fetch('/api/me', { cache: 'no-store' }).catch(() => null);
    if (!res) return;                               // offline is not logged out
    if (res.status === 401) return leave();
    if (res.ok && (await res.json()).id !== currentUserId) window.location.reload();
  }

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') check();
  });
  window.addEventListener('pageshow', (e) => { if (e.persisted) check(); });
}` },
    weak: '“On the next click there is a 401, and then they are sent to the login.” Until then, the bank statement is visible on the screen. That is exactly what happened.',
    strong: 'You think of **several tabs, sleeping tabs and the Back button**, and the server is the one that decides.',
    follow: [
      { q: 'And if someone logs out on their phone, should the laptop follow?', a: 'Only if they choose “log out everywhere”, for example after a theft. The server then ends all sessions. The laptop notices it with the next request or when returning to the tab. For a bank I would also send it immediately through an open connection.' },
      { q: 'How do you test this automatically?', a: 'With Playwright I open two pages in the *same* context, so they share the cookies. I log out in the first and expect the second to be on the login page. Two separate contexts would be like two browsers, and the test would prove nothing.' },
    ],
  },
  {
    id: 'keyboard-cannot-use-menu', icon: '♿', short: 'A blind user cannot order',
    q: 'A customer writes: “I use a screen reader and cannot choose a size in your shop.” The size menu is a self-built dropdown made of divs. How do you proceed, and how do you prevent it in future?',
    testing: 'Whether accessibility is part of your **normal work**, and not an extra for later.',
    say: "First, I answer them and offer a way to order today. Then I try it myself: put the mouse away and use only Tab, Enter and the arrow keys. With a `div`, I will not even get there, because it cannot receive focus, does not react to Enter, and tells the screen reader nothing. My first choice is the native element: a `select`, or radio buttons for five sizes. They can do everything already: keyboard, screen reader, phone. If the design really needs something of its own, I take a tested library such as Radix or React Aria, because a correct dropdown is surprisingly much work. For the future: a lint rule, an automatic check in the tests, and for each new component once through with the keyboard. And in Europe it is also a legal duty for shops now.",
    plain: 'You have built a beautiful door without a handle, and only people who know the trick can open it. You could now explain the trick on a sign. Or you use a normal door handle, which everyone in the world knows.',
    deep: [
      { t: 'What a real button can do', d: 'Focus with Tab, react to Enter and Space, “button” for the screen reader, disabled state. With a `div`, you have to build all four yourself, and most people forget two.' },
      { t: 'ARIA does nothing, it only says something', d: '`role="button"` on a `div` tells the screen reader “this is a button”. It still does not react to the keyboard. So wrong ARIA is worse than none.' },
      { t: 'The five-minute test', d: 'Only the keyboard: do I get everywhere, do I see where I am, do I get out again? Zoom to 200%. Then once with the screen reader: VoiceOver on the Mac, NVDA on Windows.' },
      { t: 'What tools find', d: 'axe and Lighthouse find about a third to a half of the problems: missing labels, too little contrast. Whether the order makes sense, only a person can tell.' },
      { t: 'The law', d: 'In the EU, the European Accessibility Act has applied since 28 June 2025, including to online shops. In other countries there are similar rules.' },
    ],
    code: { title: 'Five sizes do not need a dropdown', lang: 'jsx', src: `import { useId } from 'react';

// Radio buttons: arrow keys, screen readers, phones and forms work without extra code.
// Style the label as a tile, and hide the circle with the class below.
export function SizePicker({ sizes, value, onChange }) {
  const name = useId();
  return (
    <fieldset className="sizes">
      <legend>Size</legend>
      {sizes.map((s) => (
        <label key={s.id} className="size">
          <input
            type="radio" name={name} value={s.id} className="visually-hidden"
            checked={value === s.id} disabled={!s.inStock}
            onChange={() => onChange(s.id)}
          />
          <span>{s.label}{!s.inStock && <span className="visually-hidden"> (sold out)</span>}</span>
        </label>
      ))}
    </fieldset>
  );
}

/* .visually-hidden { position: absolute; width: 1px; height: 1px; overflow: hidden;
                      clip-path: inset(50%); white-space: nowrap; }   not display: none!
   .size:has(:focus-visible) { outline: 3px solid currentColor; outline-offset: 2px; }
   .size:has(:checked)       { background: #1b3a8a; color: #fff; }                      */` },
    weak: '“That affects only very few users.” About one in six people worldwide live with a disability. And everyone with a broken mouse or an arm in plaster needs the same thing.',
    strong: 'You **try it yourself without a mouse**, prefer the native element, and build it into the process.',
    follow: [
      { q: 'The designer does not like the look of the native select. What do you say?', a: 'I ask what exactly they do not like, since a lot can be done with CSS: border, arrow, spacing. If the open list has to look different as well, I use a tested library and give it our look. What I do not do is build one from divs, because I would have to maintain it for years.' },
      { q: 'What does a dialog have to be able to do?', a: 'Focus goes in when it opens, Tab stays inside, Escape closes it, and then the focus returns to the button that opened it. The native `<dialog>` with `showModal()` brings most of that along. I still give it a heading with `aria-labelledby`.' },
    ],
  },
  {
    id: 'use-client-everywhere', icon: '🧩', short: '“use client” in every file',
    q: 'Your team has moved to the Next.js App Router. Because of an error with useState, someone wrote “use client” at the top of every file. Now everything works. Why do you still object?',
    testing: 'Whether you understand Server Components as a **boundary between two worlds**, and not as a magic word against errors.',
    say: "It works, but we have thrown away the advantage and kept the effort. Server Components run only on the server. Their code never reaches the browser, and they can read data directly. `use client` marks the door: from here on, this file *and everything it imports* goes to the browser. If it stands at the top of the page, the whole page is in the bundle, with the Markdown library and all. So I push the door as far down as possible. The page stays on the server and loads the data, and only the “add to cart” button is a client component. If a client component has to surround something large, I pass it as `children`, and then that stays on the server. And because of the code from the server, I also watch what goes through the door, as every prop is visible in the browser.",
    plain: 'A restaurant has a kitchen and a dining room. What is prepared in the kitchen, the guest does not have to carry. “use client everywhere” means: we put the stove, the pots and the fridge on every table, because someone wanted to add salt themselves.',
    deep: [
      { t: 'What needs the browser', d: 'State, effects, clicks, `window`, browser APIs. Everything else, such as text, layout, lists and loading data, does not.' },
      { t: '“use client” does not mean “only in the browser”', d: 'These components are also rendered on the server for the first HTML. That is why `window` causes an error there too. It belongs in an effect.' },
      { t: 'The children trick', d: '`<Accordion><LongText /></Accordion>`: Accordion is a client component, LongText stays on the server, because the *page* imports it and not Accordion.' },
      { t: 'What goes through the door', d: 'Props have to be serialisable, so no functions apart from server functions. And if you pass the whole `user` object, its password hash is in the source code of the page. Choose the fields on purpose.' },
      { t: 'Server functions are public endpoints', d: 'A function with `use server` can be called by anyone, with any data. So check the login, the rights and the input inside, as for every API.' },
    ],
    table: { head: ['', 'Server Component', 'Client Component'], rows: [
      ['Runs', 'Only on the server', 'On the server for the first HTML, then in the browser'],
      ['In the bundle', 'No', 'Yes, with everything it imports'],
      ['Can', 'Read the database, use secrets', 'State, effects, clicks'],
      ['Cannot', '`useState`, `onClick`', 'Be `async`, read secrets'],
    ] },
    code: { title: 'The door as far down as possible', lang: 'jsx', src: `// app/products/[id]/page.jsx: stays on the server
import { notFound } from 'next/navigation';
import { marked } from 'marked';                 // is not sent to the browser
import { db } from '@/lib/db';
import { AddToCart } from './add-to-cart';

export default async function Page({ params }) {
  const { id } = await params;
  const product = await db.product.find(id);
  if (!product) notFound();
  return (
    <article>
      <h1>{product.name}</h1>
      {/* written by our own editors. For user text: sanitise it first */}
      <div dangerouslySetInnerHTML={{ __html: marked.parse(product.description) }} />
      {/* only these two fields go through the door, not the whole product */}
      <AddToCart productId={product.id} inStock={product.stock > 0} />
    </article>
  );
}

// app/products/[id]/add-to-cart.jsx
// 'use client';                                 <- first line of THIS file only
// export function AddToCart({ productId, inStock }) { const [n, setN] = useState(1); ... }` },
    weak: '“Then we can use hooks everywhere, that is practical.” So you have the App Router with all its new rules, and the bundle size of before.',
    strong: 'You explain the **door and what lies behind it**, push it down, and think about data that leaks through the props.',
    follow: [
      { q: 'How do you make sure that code with a secret never lands in the browser?', a: 'With `import "server-only"` in that file. If a client component imports it by accident, the build fails. In addition, Next.js only puts environment variables with `NEXT_PUBLIC_` into the bundle. Everything else is simply `undefined` there.' },
      { q: 'Does every React project need Server Components now?', a: 'No. For a tool behind a login, where everything is interactive, a normal app with Vite is simpler, cheaper and easier to understand. They are worth it with a lot of content, many visitors on phones, and pages that should be found by search engines.' },
    ],
  },
  {
    id: 'five-teams-one-frontend', icon: '🧱', short: 'Five teams, one frontend',
    q: 'Five teams work on one React app. Everyone waits for the shared release on Thursdays, and one team’s bug stops all the others. Someone suggests micro-frontends. What do you think?',
    testing: 'Whether you **look for the real problem** before you take the biggest tool.',
    say: "I would first ask what hurts exactly, since “five teams” is no reason in itself. The pain here is the shared release, and it may be possible to solve that more simply. With clear folders per team, rules about who may import what, fast tests, and feature flags, we could release ten times a day from one repository. That is my first suggestion. Micro-frontends really give each team its own release. But we pay for it: React may be loaded twice, the design drifts apart, versions have to fit together, and nobody can easily start the whole app locally any more. If teams are really independent, for example shop and seller area, I would split by URL first: two apps, each responsible for certain paths. That is the simplest form, and often sufficient.",
    plain: 'Five families share one kitchen and argue. You can build five houses. Or first try a schedule, labelled shelves, and a second sink. Building houses is right when the families really want to live apart, but not because of the washing-up.',
    deep: [
      { t: 'The stages', d: '1. Modules with borders in one app. 2. Several apps, divided by URL. 3. Parts put together in the browser at runtime. Each stage costs clearly more than the one before.' },
      { t: 'Enforce borders', d: 'A folder per team with a single public file. A lint rule forbids everything else. Without a rule, after half a year everything imports everything.' },
      { t: 'What is shared', d: 'Design system, login, navigation, error reporting. Somebody has to own these. In most failed attempts, this was the open question.' },
      { t: 'Cut by business, not by technology', d: '“Search”, “checkout” and “account” are good cuts. “All the buttons” is a bad one, because then every change needs two teams.' },
      { t: 'The users do not see your teams', d: 'They notice different buttons, two loading bars, and a page of 3 MB. Measure this before and after.' },
    ],
    table: { head: ['Way', 'Own release?', 'Price'], rows: [
      ['One app, modules per team', 'Together, but many times a day', 'Discipline, fast tests'],
      ['Several apps by URL', 'Yes', 'Full page load when changing between them'],
      ['Module Federation at runtime', 'Yes, even within one page', 'Versions, shared packages, hard to debug'],
      ['iframes', 'Yes, strictly separated', 'Size, focus and navigation are laborious'],
    ] },
    weak: '“Micro-frontends are the modern way, like microservices.” Then you have the same dependencies as before, only now across five pipelines.',
    strong: 'You separate **the release problem from the code problem**, suggest the smallest step, and name the price of the next.',
    follow: [
      { q: 'How do you stop one team’s bug from blocking all the others, in the same app?', a: 'Unfinished work lies behind a flag. If something is broken on `main`, it is reverted at once and not repaired while everyone waits. Each area has its own error boundary, so a crash in the recommendations does not take the checkout with it. And tests run only for the affected folders.' },
      { q: 'When would you really introduce Module Federation?', a: 'If parts of *one* page have to be released independently, by teams with different rhythms, and there is someone who looks after the shared platform permanently. That is usually the case with dozens of teams, and rarely with five.' },
    ],
  },
  {
    id: 'rendered-more-hooks', icon: '🪝', short: '“Rendered more hooks than during the previous render”',
    q: 'After a small change, a page crashes, but only once the data has loaded: “Rendered more hooks than during the previous render”. What does React want to tell you, and why does this rule exist at all?',
    testing: 'Whether you know **how React remembers state**. Then the rule is logical, and not just something to learn by heart.',
    say: "React does not know the names of my states. It only knows their order: the first `useState` in this component, the second, the third. So the order has to be the same in each render. Here someone has probably put `if (loading) return <Spinner />` *above* a hook. In the first render, the component stops early, with two hooks. When the data is there, it goes on, and suddenly there are three. React notices that and stops, because otherwise it might give one hook the value of another. The fix: all hooks at the top, and the early return below them. Or I divide it into two components: the outer one loads, and the inner one gets finished data and has the other hooks. I often find this nicer, as nothing can be undefined inside.",
    plain: 'A coat check without tickets. The attendant only remembers: “first person, first hook; second person, second hook.” That works, as long as everyone comes back in the same order. If someone new pushes in at the front, everybody gets the wrong coat.',
    deep: [
      { t: 'What is forbidden', d: 'Hooks in `if`, in loops, after an early `return`, in event handlers, in `try`, and in normal functions. Always at the top, in a component or in another hook.' },
      { t: 'What to do instead', d: 'Put the condition *inside* the hook: `useEffect(() => { if (!id) return; … })`, or `useQuery({ enabled: Boolean(id) })`.' },
      { t: 'A hook per list element', d: 'Not a hook in a loop, but a component for each row. Each row then has its own coat check.' },
      { t: 'The exception', d: '`use` may be called in conditions and after an early return. It reads a promise or a context and does not need a place in the order.' },
      { t: 'Let the tool check it', d: '`eslint-plugin-react-hooks` with the rule `rules-of-hooks` finds this in the editor. If it did not warn here, it is missing or switched off, and I would repair that as well.' },
    ],
    code: { title: 'The bug, and two ways to fix it', lang: 'jsx', src: `import { useMemo, useState } from 'react';

export function Broken({ data }) {
  const [filter] = useState('');
  if (!data) return <p>Loading…</p>;                 // sometimes the end is here ...
  const rows = useMemo(() => data.filter((d) => d.includes(filter)), [data, filter]);  // ... then this is new
  return <p>{rows.length} rows</p>;
}

// 1. All hooks first, then the early return
export function HooksFirst({ data }) {
  const [filter] = useState('');
  const rows = useMemo(() => (data ?? []).filter((d) => d.includes(filter)), [data, filter]);
  if (!data) return <p>Loading…</p>;
  return <p>{rows.length} rows</p>;
}

// 2. Two components: inside, the data is always there
export function Page({ data }) {
  return data ? <Table data={data} /> : <p>Loading…</p>;
}
function Table({ data }) {
  const [filter, setFilter] = useState('');
  const rows = useMemo(() => data.filter((d) => d.includes(filter)), [data, filter]);
  return (
    <>
      <input aria-label="Filter" value={filter} onChange={(e) => setFilter(e.target.value)} />
      <p>{rows.length} rows</p>
    </>
  );
}` },
    weak: '“I turn off the lint rule on this line.” It was right. You have not solved the problem, only silenced the messenger.',
    strong: 'You explain it with **the order**, put conditions inside the hook, and know when two components are nicer.',
    follow: [
      { q: 'Why does React not simply use names for the states?', a: 'Then two custom hooks that both have a state called “value” would get in each other’s way. With the order, I can use the same hook five times in one component without any conflict. The rule is the price for this simple way of combining them.' },
      { q: 'What is “Invalid hook call”?', a: 'A relative of this error: the hook was called outside a component. Or React is in the bundle twice, often because of a linked local package. `npm ls react` shows it. Then the hook asks one copy, while the other one is rendering.' },
    ],
  },
];
