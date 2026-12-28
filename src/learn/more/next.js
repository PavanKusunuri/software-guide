/* Next.js track, deep-dive lessons. `after` = id of the lesson this one follows. */
const P = (id, label, kind) => ({ id, label, kind });

export const NEXT_MORE = [
  {
    id: 'architecture', after: null, cat: 'routing', icon: '🏛️', title: 'Next.js Architecture: Build, Server & Browser',
    tagline: 'A compiler, a server and a client router that work as one.',
    covers: ['Next.js Architecture', 'RSC Payload', 'Turbopack & SWC'],
    definition: '**Next.js** is a React framework with three parts: a **compiler** (SWC and Turbopack) that splits your code into server and browser bundles, a **server** that renders routes and caches results, and a **client router** that hydrates the page and then navigates without full reloads.',
    realWorld: { title: 'a product page from click to cart', text: 'The product description is rendered at build time and served from a CDN. The live stock count streams from the server. The "Add to cart" button is a small piece of JavaScript that hydrates in the browser. One file tree, three places where code runs: knowing which part runs where is the core Next.js skill.' },
    problem: 'Plain React gives you components, but no routing, no server rendering, no code splitting and no caching. What does Next.js add, and where does each part of your code actually run?',
    sim: { sims: [
      { label: 'What `next build` does',
        code: "app/layout.tsx          // server\napp/page.tsx            // server, static\napp/orders/page.tsx     // server, reads cookies()\ncomponents/Cart.tsx     // 'use client'\n\n$ next build",
        panels: [P('srv', 'Server bundle', 'list'), P('cli', 'Browser bundle', 'list'), P('out', 'Output', 'log')],
        steps: [
          { l: 6, say: '**Turbopack** follows every import and compiles TypeScript and JSX with **SWC**, a compiler written in Rust.', set: { out: ['compiling…'] } },
          { l: [1, 2, 3], say: 'Files without a directive are **Server Components**. Their code goes into the server bundle and is never sent to users.', set: { srv: ['!layout', '!page (/)', '!orders page'] } },
          { l: 4, say: '`"use client"` marks a boundary. `Cart` and whatever it imports go into the browser bundle, and also into the server bundle, because it is pre-rendered to HTML too.', set: { srv: ['layout', 'page (/)', 'orders page', 'Cart (for HTML)'], cli: ['!Cart', 'React runtime'] } },
          { l: 2, say: '`/` uses no request data, so it is rendered **now** and saved as a static file.', set: { out: ['○ /        static'] } },
          { l: 3, say: '`/orders` reads cookies, which exist only during a request. It is marked **dynamic**.', set: { out: ['○ /        static', '!ƒ /orders  dynamic'] } },
        ] },
      { label: 'First visit',
        code: 'GET /orders\n\n1. proxy\n2. match route + layouts\n3. render Server Components → RSC payload\n4. render HTML from it\n5. stream to the browser\n6. hydrate Client Components',
        panels: [P('s', 'Server', 'stack'), P('w', 'Sent over the network', 'log'), P('b', 'Browser', 'list')],
        steps: [
          { l: [1, 3], say: 'The request first passes `proxy.ts` (called `middleware.ts` before Next 16), which may redirect or rewrite it.', set: { s: ['!proxy'] } },
          { l: 4, say: 'The router matches the URL to a page and all layouts above it.', set: { s: ['proxy', '!RootLayout › OrdersPage'] } },
          { l: 5, say: 'Server Components run and fetch data directly. The result is the **RSC payload**: a compact description of the UI, with references where Client Components belong.', set: { s: ['proxy', 'RootLayout › OrdersPage', '!db.orders.findMany()'] } },
          { l: [6, 7], say: 'HTML is produced from it and **streamed**, so the user sees content before any JavaScript has run.', set: { w: ['HTML', 'RSC payload', 'links to JS chunks'], b: ['!visible, not interactive'] } },
          { l: 8, say: 'React loads the client chunks and attaches event handlers. This is **hydration**. The page is now interactive.', set: { b: ['visible', '!Cart is interactive'] } },
        ] },
      { label: 'Next navigation',
        code: '<Link href="/orders/42">\n// already prefetched\n\nGET /orders/42?_rsc=…',
        panels: [P('w', 'Sent over the network', 'log'), P('b', 'Browser', 'list')],
        steps: [
          { l: [1, 2], say: 'When a `<Link>` scrolls into view in production, the router prefetches the route in the background.', set: { w: ['prefetch: RSC payload'], b: ['RootLayout', 'OrdersPage'] } },
          { l: 4, say: 'On click only the **RSC payload** for the changed part is needed: no HTML document and no full reload.', set: { w: ['prefetch: RSC payload', '!RSC payload for /orders/42'] } },
          { l: 1, say: 'React swaps the page. The shared layout stays mounted, so its state and scroll position survive.', set: { b: ['~RootLayout (kept)', '!OrderDetail'] } },
        ] },
    ] },
    idea: [
      'Think in **three moments**: *build time* (once, on your CI machine), *request time* (on the server, for every visitor who needs fresh output) and *browser time* (after JavaScript loads). Most Next.js questions become easy when you ask "at which moment does this line run?"',
      'The **RSC payload** makes the App Router work. It is not HTML and not JavaScript but a serialised React tree. It lets React update the page on navigation while keeping client state, and it lets a server-only component have zero cost in the browser bundle.',
      'Props that cross from a Server to a Client Component must be **serialisable**: strings, numbers, arrays, plain objects, dates, promises. Functions cannot cross, except Server Actions, which are sent as a reference to an endpoint.',
      'The compiler splits code **per route**, so visiting `/` does not download the code for `/orders`. Turbopack is the default bundler for both `next dev` and `next build` since Next 16; webpack is still available with a flag.',
    ],
    remember: ['Build, request, browser: always ask which one.', 'Server Components are the default and ship no JS.', 'RSC payload = serialised UI, not HTML.', 'In the build output, `○` is static and `ƒ` is dynamic.'],
    pitfalls: ['Thinking `"use client"` means "browser only". It is still pre-rendered on the server, so `window` is undefined in its first render.', 'Putting `"use client"` in the root layout: the whole app moves into the browser bundle.', 'Passing a function or class instance from a Server to a Client Component.'],
    code: { title: 'One page, three places', lang: 'tsx', src: `// app/orders/page.tsx  -> runs on the server, never shipped
import { cookies } from 'next/headers';
import { CancelButton } from './CancelButton';

export default async function OrdersPage() {
  const userId = await userIdFrom(await cookies());   // makes the route dynamic
  const orders = await db.order.findMany({ where: { userId } });
  return (
    <ul>
      {orders.map((o) => (
        <li key={o.id}>
          {o.title} <CancelButton id={o.id} />        {/* only a string crosses */}
        </li>
      ))}
    </ul>
  );
}

// app/orders/CancelButton.tsx  -> HTML on the server, hydrated in the browser
'use client';
export function CancelButton({ id }: { id: string }) {
  const [busy, setBusy] = useState(false);
  return <button disabled={busy} onClick={() => { setBusy(true); cancel(id); }}>Cancel</button>;
}` },
    interview: [
      { q: 'What does Next.js add on top of React?', a: 'File-based routing with nested layouts, server rendering and static generation, Server Components and Server Actions, a caching layer, automatic code splitting, image and font optimisation, and a production build and server.' },
      { q: 'What is the RSC payload?', a: 'A compact serialised form of the rendered Server Component tree, with placeholders for Client Components and their props. The browser uses it to build and update the React tree without the server components\' code.' },
      { q: 'Do Client Components render on the server?', a: 'Yes, on the first load they are pre-rendered to HTML and then hydrated. "Client" means they also run in the browser and may use state, effects and browser APIs (inside effects or handlers).' },
    ],
    quiz: { q: 'On a client-side navigation with <Link>, what does the browser fetch from the server?', options: ['A complete HTML document', 'The RSC payload for the parts that changed', 'The source of the Server Components', 'Nothing, ever'], answer: 1, why: 'The router applies the RSC payload to the existing React tree, so shared layouts keep their state.' },
  },

  {
    id: 'nested-routing', after: 'routing', cat: 'routing', icon: '🪆', title: 'Nested Routing & Layout Composition',
    tagline: 'Folders inside folders, shells inside shells.',
    covers: ['Nested Routing', 'Nested Layouts'],
    definition: '**Nested routing** maps nested folders to nested URL segments, and wraps each page in the `layout` of **every folder above it**. Each segment can also have its own loading, error and not-found UI.',
    realWorld: { title: 'an admin panel', text: 'Every admin page has the site header, then an admin sidebar, then tabs for one customer. In the App Router those are three layouts in three folders. Moving from the *Orders* tab to the *Invoices* tab re-renders only the innermost page: the sidebar keeps its scroll and its open menus.' },
    problem: 'Ten settings pages share a header, a sidebar and a tab bar. If each page renders all three, they are repeated ten times and reset on every click. How do you share them without either problem?',
    sim: { sims: [
      { label: 'URL → tree',
        code: 'app/\n  layout.tsx\n  shop/\n    layout.tsx\n    [category]/\n      page.tsx\n      [product]/\n        page.tsx',
        panels: [P('url', 'URL segments', 'queue'), P('tree', 'Rendered tree', 'list'), P('p', 'params', 'log')],
        steps: [
          { l: [1, 2], say: 'Request: `/shop/shoes/nike-air`. The root layout wraps everything.', set: { url: ['/', 'shop', 'shoes', 'nike-air'], tree: ['RootLayout'] } },
          { l: [3, 4], say: 'Segment `shop` matches a folder that has its own layout, which nests inside the root.', set: { url: ['/', '!shop', 'shoes', 'nike-air'], tree: ['RootLayout', '!└ ShopLayout'] } },
          { l: 5, say: '`shoes` matches the dynamic folder `[category]`. It has no layout, so it adds only a parameter.', set: { url: ['/', 'shop', '!shoes', 'nike-air'], p: ['category = shoes'] } },
          { l: [7, 8], say: '`nike-air` matches `[product]`, whose `page.tsx` is the leaf. The page receives **both** params.', set: { url: ['/', 'shop', 'shoes', '!nike-air'], tree: ['RootLayout', '└ ShopLayout', '!  └ ProductPage'], p: ['category = shoes', 'product = nike-air'] } },
        ] },
      { label: 'What re-renders',
        code: '/shop/shoes/nike-air\n        ↓ click\n/shop/shoes/puma-rs\n        ↓ click\n/about',
        panels: [P('tree', 'Tree', 'list'), P('s', 'State', 'log')],
        steps: [
          { l: 1, say: 'The user opened a filter menu in the shop sidebar and scrolled it.', set: { tree: ['RootLayout', '└ ShopLayout', '  └ ProductPage nike-air'], s: ['sidebar: filter open'] } },
          { l: 3, say: 'Going to another product shares `RootLayout` and `ShopLayout`. **Only the page changes**, and the filter stays open.', set: { tree: ['~RootLayout', '~└ ShopLayout', '!  └ ProductPage puma-rs'], s: ['sidebar: filter open ✓'] } },
          { l: 5, say: '`/about` is outside `shop/`, so `ShopLayout` unmounts and its state is lost.', set: { tree: ['~RootLayout', '!└ AboutPage'], s: ['!sidebar state gone'] } },
        ] },
      { label: 'Files around a page',
        code: '<Layout>\n  <ErrorBoundary fallback={<Error />}>\n    <Suspense fallback={<Loading />}>\n      <Page />\n    </Suspense>\n  </ErrorBoundary>\n</Layout>',
        panels: [P('st', 'On screen', 'list')],
        steps: [
          { l: 1, say: 'Next.js composes the special files of a segment in this fixed order. The layout is outermost.', set: { st: ['Layout'] } },
          { l: 3, say: 'While the page waits for data, `loading.tsx` shows **inside** the layout.', set: { st: ['Layout', '!Loading…'] } },
          { l: 4, say: 'Data arrives and the page replaces it.', set: { st: ['Layout', '!Page'] } },
          { l: 2, say: 'If the page throws, `error.tsx` replaces the page only; the layout still works. Because the boundary sits **inside** the layout, it cannot catch errors thrown by that same layout.', set: { st: ['Layout', '!Error UI'] } },
        ] },
    ] },
    idea: [
      'A folder becomes a URL segment, but a route is public only when the folder contains a `page` or `route` file. So you can keep components and tests next to the page that uses them.',
      'Layouts receive `children` and wrap everything below them. They **persist** across navigation between their children: they do not re-render, and their client state is kept. That also means a layout cannot read `searchParams` or the current pathname on the server; use `useSearchParams`, `usePathname` or `useSelectedLayoutSegment` in a small Client Component.',
      'A child layout **adds to** its parents; it cannot remove them. To give one section a different shell, use **route groups**: `(marketing)/layout.tsx` and `(app)/layout.tsx` organise files without changing the URL, and can even have separate root layouts.',
      'Need a wrapper that *does* reset on each navigation, for an entry animation or a per-page form? Use `template.tsx`, which creates a new instance every time.',
    ],
    remember: ['Folder = segment, `page` = public.', 'Layouts nest and persist; templates remount.', 'Order: layout › error › loading › page.', '`(group)` changes the layout, not the URL.'],
    pitfalls: ['Doing the *only* auth check in a layout. It does not re-run on every child navigation, so also check in the page or the data function.', 'Expecting `searchParams` in a layout.', 'Two route groups that produce the same URL: a build error.'],
    code: { title: 'Tabs that keep their state', lang: 'tsx', src: `// app/customers/[id]/layout.tsx
import { Tabs } from './Tabs';

export default async function CustomerLayout({
  children, params,
}: { children: React.ReactNode; params: Promise<{ id: string }> }) {
  const { id } = await params;
  const customer = await getCustomer(id);       // deduped if the page asks too
  return (
    <section>
      <h1>{customer.name}</h1>
      <Tabs base={\`/customers/\${id}\`} />
      {children}                                {/* orders/page, invoices/page … */}
    </section>
  );
}

// app/customers/[id]/Tabs.tsx
'use client';
import Link from 'next/link';
import { useSelectedLayoutSegment } from 'next/navigation';

export function Tabs({ base }: { base: string }) {
  const active = useSelectedLayoutSegment();    // 'orders' | 'invoices' | null
  return ['orders', 'invoices'].map((t) => (
    <Link key={t} href={\`\${base}/\${t}\`} aria-current={active === t ? 'page' : undefined}>{t}</Link>
  ));
}` },
    interview: [
      { q: 'What happens to a layout when you navigate between two of its child pages?', a: 'It stays mounted and does not re-render. Only the segments that changed are fetched and replaced, so state, scroll and focus in the layout are preserved.' },
      { q: 'Layout or template?', a: 'A layout persists between navigations. A template has the same place in the tree but mounts a new instance for each navigation, so state and effects reset.' },
      { q: 'Why does error.tsx not catch an error in the layout beside it?', a: 'The error boundary is rendered inside that layout. The error goes up to the parent segment\'s `error.tsx`, or `global-error.tsx` for the root layout.' },
    ],
    quiz: { q: 'You go from /shop/shoes/a to /shop/shoes/b. What happens to app/shop/layout.tsx?', options: ['It unmounts and mounts again', 'It stays mounted and keeps its state', 'It is fetched as full HTML', 'It is replaced by template.tsx'], answer: 1, why: 'Shared layouts persist. Only the differing segment is replaced.' },
  },

  {
    id: 'data-fetching', after: 'streaming', cat: 'data', icon: '🚰', title: 'Data Fetching Strategies: Waterfall, Parallel, Preload',
    tagline: 'Most slow pages are not slow queries. They are queries standing in line.',
    covers: ['Data Fetching Strategies', 'Request Waterfalls'], lab: 'waterfall',
    definition: 'A **data fetching strategy** decides *where* data is loaded (server or browser) and in *what order*: **sequential** (each waits for the previous), **parallel** (all start together) or **streamed** (each part appears when its own data is ready).',
    realWorld: { title: 'a dashboard with four widgets', text: 'Profile 100 ms, orders 300 ms, recommendations 800 ms, notifications 200 ms. Four `await` lines in a row take 1,400 ms. Started together they take 800 ms. Streamed, the first widget appears after about 100 ms and the slow one no longer blocks anybody. Not one query became faster.' },
    problem: 'Every query on your page takes under 300 ms, yet the page takes two seconds. Where is the time going?',
    sim: { sims: [
      { label: 'Sequential',
        code: 'const user   = await getUser();     // 100 ms\nconst orders = await getOrders();   // 300 ms\nconst recs   = await getRecs();     // 800 ms\nreturn <Dashboard … />;',
        panels: [P('run', 'In flight', 'queue'), P('t', 'Clock', 'log')],
        steps: [
          { l: 1, say: '`await` stops this function until the user arrives.', set: { run: ['!user'], t: ['0 ms start'] } },
          { l: 2, say: 'Only now does the orders query start, although it never needed the user.', set: { run: ['~user ✓', '!orders'], t: ['0 ms start', '100 ms'] } },
          { l: 3, say: 'Recommendations start third.', set: { run: ['~user ✓', '~orders ✓', '!recs'], t: ['0 ms start', '100 ms', '400 ms'] } },
          { l: 4, say: 'The page is ready after the **sum**: 1,200 ms. This staircase is called a **waterfall**.', set: { run: ['~user ✓', '~orders ✓', '~recs ✓'], t: ['0 ms start', '100 ms', '400 ms', '!1200 ms done'] } },
        ] },
      { label: 'Parallel',
        code: 'const [user, orders, recs] = await Promise.all([\n  getUser(), getOrders(), getRecs(),\n]);\nreturn <Dashboard … />;',
        panels: [P('run', 'In flight', 'queue'), P('t', 'Clock', 'log')],
        steps: [
          { l: 2, say: 'Calling the functions **starts** all three requests at once.', set: { run: ['!user', '!orders', '!recs'], t: ['0 ms start'] } },
          { l: 1, say: 'They finish one after another while we wait only once.', set: { run: ['~user ✓', '~orders ✓', '!recs'], t: ['0 ms start', '300 ms: 2 of 3'] } },
          { l: 4, say: 'Ready after the **slowest**: 800 ms. But the user still sees nothing until then, and one rejection fails all of them.', set: { run: ['~user ✓', '~orders ✓', '~recs ✓'], t: ['0 ms start', '300 ms: 2 of 3', '!800 ms done'] } },
        ] },
      { label: 'Streamed',
        code: '<Header />            // user\n<Suspense fallback={<Sk/>}>\n  <Orders />          // fetches its own data\n</Suspense>\n<Suspense fallback={<Sk/>}>\n  <Recs />\n</Suspense>',
        panels: [P('ui', 'On screen', 'list'), P('t', 'Clock', 'log')],
        steps: [
          { l: [2, 5], say: 'The shell is sent as soon as the header is ready, with skeletons in place of slow parts.', set: { ui: ['!Header', 'orders skeleton', 'recs skeleton'], t: ['100 ms first content'] } },
          { l: 3, say: 'Orders finish, and their HTML is streamed into place.', set: { ui: ['Header', '!Orders', 'recs skeleton'], t: ['100 ms first content', '~300 ms orders'] } },
          { l: 6, say: 'Recommendations arrive last. Total time is similar to parallel, but the page was **useful from 100 ms**.', set: { ui: ['Header', 'Orders', '!Recs'], t: ['100 ms first content', '~300 ms orders', '~800 ms recs'] } },
        ] },
    ] },
    idea: [
      '**Start where the data is.** Fetch in Server Components by default: they sit next to your database, keep secrets on the server and add no JavaScript. Fetch in the browser only for data that changes after load: polling, infinite scroll, type-ahead search. Use TanStack Query or SWR there instead of a bare `useEffect`.',
      '**Sequential is right only when there is a dependency**: you need `user.teamId` before you can load the team. Even then, start the independent work first and wait for it later.',
      'Waterfalls also hide in **component trees**. If a parent awaits its data and only then renders a child that fetches, the child starts late. Move the parent\'s slow part into its own `<Suspense>`, or **preload**: call the child\'s cached loader without awaiting it before the parent waits.',
      'Do not worry about two components asking for the same thing. Identical `fetch` GET requests in one render are **memoised**, and React\'s `cache()` gives database calls the same behaviour. So each component can load exactly what it needs, without passing props through five levels.',
    ],
    remember: ['Sum = waterfall. Max = parallel.', 'Stream slow parts behind `<Suspense>`.', 'Fetch on the server unless the user drives the change.', 'Wrap ORM calls in `cache()`.'],
    pitfalls: ['`await` inside a `for` loop: N sequential requests. Use one query or `Promise.all`.', '`Promise.all` where one optional widget may fail: use `Promise.allSettled` or a separate boundary.', 'Calling your own Route Handler from a Server Component. Call the function directly and save a network trip.', 'One page-level `await` above all the `<Suspense>` boundaries: nothing can stream before it.'],
    code: { title: 'Parallel, dependent and preloaded', lang: 'tsx', src: `import 'server-only';
import { cache, Suspense } from 'react';

export const getUser = cache(async (id: string) => db.user.findUnique({ where: { id } }));
export const getReviews = cache(async (id: string) => db.review.findMany({ where: { productId: id } }));

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  void getReviews(id);                       // preload: start now, do not wait

  const [product, stock] = await Promise.all([getProduct(id), getStock(id)]);  // independent
  const seller = await getUser(product.sellerId);                              // truly dependent

  return (
    <>
      <Product product={product} stock={stock} seller={seller} />
      <Suspense fallback={<ReviewsSkeleton />}>
        <Reviews id={id} />                  {/* reuses the promise started above */}
      </Suspense>
    </>
  );
}` },
    interview: [
      { q: 'What is a request waterfall and how do you remove one?', a: 'Requests that run one after another although they are independent. Start them together with `Promise.all`, put slow parts in their own Suspense boundaries, preload cached loaders, or combine them into one query.' },
      { q: 'When would you fetch on the client in Next.js?', a: 'When data depends on user interaction after load or must stay live: polling, infinite scroll, search suggestions, optimistic updates. First-load data belongs on the server.' },
      { q: 'Two components need the same user. Should you lift the fetch up?', a: 'Not necessarily. With request memoisation (`fetch`) or `cache()` both can call `getUser()` and only one request happens per render, which keeps components independent.' },
    ],
    quiz: { q: 'Three independent queries take 200, 300 and 500 ms. How long with Promise.all?', options: ['1000 ms', '500 ms', '333 ms', '200 ms'], answer: 1, why: 'They run at the same time, so you wait only for the slowest.' },
  },

  {
    id: 'cache-invalidation', after: 'data-caching', cat: 'data', icon: '♻️', title: 'Cache Invalidation: Time, Path & Tag',
    tagline: 'Caching is easy. Knowing what to throw away is the job.',
    covers: ['Cache Invalidation', 'revalidateTag, updateTag & revalidatePath', 'Cache Components (use cache)'], lab: 'cacheTags',
    definition: '**Cache invalidation** marks stored results as out of date so that they are produced again. Next.js can do it by **time** (`cacheLife`, `revalidate`), by **path** (`revalidatePath`) or by **tag** (`revalidateTag`, `updateTag`).',
    realWorld: { title: 'a price change', text: 'A phone\'s price appears on its own page, in a category list, on the home page and in search. Invalidating by path means remembering all four, and forgetting one shows two different prices. If every loader tags its result with `product-42`, one call reaches all of them, including pages written next year.' },
    problem: 'An admin corrects a price. The product page is right, but the category page still shows the old price for an hour, and customers are complaining. How do you refresh everything that used that product, and nothing else?',
    sim: { sims: [
      { label: 'Time: stale-while-revalidate',
        code: "async function getPosts() {\n  'use cache';\n  cacheLife({ revalidate: 60 });\n  return db.post.findMany();\n}",
        panels: [P('c', 'Cache entry', 'list'), P('u', 'Visitors', 'log')],
        steps: [
          { l: 4, say: 'First visitor: nothing cached. The query runs and its result is stored.', set: { c: ['v1 · age 0 s'], u: ['A → v1 (waited)'] } },
          { l: 3, say: 'For 60 seconds everyone gets v1 instantly.', set: { c: ['v1 · age 40 s'], u: ['A → v1 (waited)', 'B → v1 ⚡'] } },
          { l: 3, say: 'At 75 seconds C arrives. The entry is stale, but C still gets **v1 at once**, and a refresh starts in the background.', set: { c: ['~v1 · stale', '!v2 · building'], u: ['A → v1 (waited)', 'B → v1 ⚡', '!C → v1 ⚡ (stale)'] } },
          { l: 4, say: 'D gets v2. Nobody waited after the first visitor. The price: one visitor saw old data.', set: { c: ['v2 · age 1 s'], u: ['B → v1 ⚡', 'C → v1 ⚡ (stale)', '!D → v2 ⚡'] } },
        ] },
      { label: 'Tag: one call, many pages',
        code: "// readers\ncacheTag('products', `product-${id}`);\n\n// writer (Server Action)\nawait db.product.update({ … });\nupdateTag(`product-${id}`);",
        panels: [P('c', 'Cached results and their tags', 'list'), P('log', 'Effect', 'log')],
        steps: [
          { l: 2, say: 'Each cached function labels its result with the data it used.', set: { c: ['/p/42 · product-42', '/phones · product-42, product-43', '/p/99 · product-99', '/blog · posts'] } },
          { l: 5, say: 'The admin changes the price in the database. The cache does not know yet: these are two different systems.', set: { log: ['DB: price updated'] } },
          { l: 6, say: '`updateTag("product-42")` expires every entry with that tag, wherever it is.', set: { c: ['!/p/42 · expired', '!/phones · expired', '/p/99 · product-99', '/blog · posts'], log: ['DB: price updated', '!2 entries expired'] } },
          { l: 6, say: 'Unrelated entries stay warm. The next request rebuilds only those two, and the admin sees the new price immediately.', set: { c: ['/p/42 · fresh', '/phones · fresh', '~/p/99 · untouched', '~/blog · untouched'] } },
        ] },
      { label: 'Which function?',
        code: "updateTag('cart-7')           // Server Action only\nrevalidateTag('posts', 'max') // anywhere on the server\nrevalidatePath('/blog/hello')\nrefresh()                     // uncached data on this page",
        panels: [P('w', 'Use it when', 'log')],
        steps: [
          { l: 1, say: '**`updateTag`**: the person who made the change must see it now ("read your own writes"). The entry expires and the next read waits for fresh data.', set: { w: ['my own edit → updateTag'] } },
          { l: 2, say: '**`revalidateTag(tag, "max")`**: a short delay is fine. Visitors get the old version while the new one is built in the background. Good for CMS webhooks.', set: { w: ['my own edit → updateTag', '!CMS webhook → revalidateTag'] } },
          { l: 3, say: '**`revalidatePath`**: you know the page but not which data it used.', set: { w: ['my own edit → updateTag', 'CMS webhook → revalidateTag', '!one known page → revalidatePath'] } },
          { l: 4, say: '**`refresh`**: re-read the *uncached* data of the current page, such as a notification count, without touching any cache.', set: { w: ['my own edit → updateTag', 'CMS webhook → revalidateTag', 'one known page → revalidatePath', '!live counter → refresh'] } },
        ] },
    ] },
    idea: [
      'Ask one question for each piece of data: **how wrong may it be, and for how long?** A blog can be an hour old. A price should change when an admin edits it. A bank balance should not be cached at all. The answer chooses between time, tag and no cache.',
      '**Tags describe data; paths describe pages.** Data is what changes, so tags are usually the better handle. Use two levels: a broad tag (`products`) to flush a whole list, and a precise one (`product-42`) for a single item. Keep the names in one helper file, because a typing mistake in a tag fails silently.',
      'APIs differ by version. With **Cache Components** in Next 16 (`cacheComponents: true`) nothing is cached unless you write `"use cache"`, then add `cacheLife` and `cacheTag`. In earlier versions you use `fetch(url, { next: { revalidate, tags } })` and `unstable_cache`. In Next 16 `revalidateTag` takes a second argument, the cache-life profile; the one-argument form is deprecated.',
      'Remember the **other** caches. The browser\'s Router Cache may still hold the old page; a Server Action that revalidates refreshes it for that user, but other users with an open tab keep the old one until they navigate. A CDN in front of a self-hosted app has its own rules. And if you run several instances, they need a **shared cache handler**, otherwise each one keeps its own copy.',
    ],
    remember: ['Write the database first, then invalidate.', 'Tags follow the data, paths follow the page.', '`updateTag` = now. `revalidateTag` = soon.', 'Never cache per-user data under a shared key.'],
    pitfalls: ['Invalidating *before* the write commits: a visitor can refill the cache with the old value.', 'Reading `cookies()` inside a shared `"use cache"` function. Pass the needed value in as an argument, so that it becomes part of the key.', 'Using `router.refresh()` and expecting it to clear the server\'s cached data.', 'Leaving a revalidation webhook without a secret: anyone can flush your cache.'],
    code: { title: 'Tag on read, invalidate on write', lang: 'tsx', src: `// lib/tags.ts  - one place for names
export const tags = {
  products: 'products',
  product: (id: string) => \`product-\${id}\`,
};

// lib/products.ts
import { cacheLife, cacheTag } from 'next/cache';
export async function getProduct(id: string) {
  'use cache';
  cacheLife('hours');                        // safety net if an invalidation is missed
  cacheTag(tags.products, tags.product(id));
  return db.product.findUnique({ where: { id } });
}

// app/admin/actions.ts
'use server';
import { updateTag } from 'next/cache';
export async function setPrice(id: string, price: number) {
  await requireAdmin();
  await db.product.update({ where: { id }, data: { price } });   // 1. write
  updateTag(tags.product(id));                                   // 2. expire
}

// app/api/cms-webhook/route.ts
import { revalidateTag } from 'next/cache';
export async function POST(req: Request) {
  if (req.headers.get('x-secret') !== process.env.CMS_SECRET)
    return new Response('Forbidden', { status: 403 });
  const { id } = await req.json();
  revalidateTag(tags.product(id), 'max');                        // stale-while-revalidate
  return Response.json({ ok: true });
}` },
    interview: [
      { q: 'revalidatePath or revalidateTag?', a: 'Tag when a piece of data appears on several pages, because one call reaches them all. Path when you want to refresh one known page regardless of its data sources.' },
      { q: 'What does stale-while-revalidate mean for users?', a: 'After the entry expires, the next visitor still gets the old version instantly while a new one is generated in the background. Later visitors get the new one. Nobody waits, but one or more people see slightly old data.' },
      { q: 'Users still see old data after you call revalidateTag. What do you check?', a: 'That the tag name matches exactly, that the write committed before the call, that the user is not looking at their browser\'s Router Cache, that a CDN is not caching the HTML, and that all server instances share one cache.' },
    ],
    quiz: { q: 'A product appears on five different pages. What is the most reliable way to refresh all of them after an edit?', options: ['Call revalidatePath five times', 'Tag the cached product data and invalidate the tag', 'Set revalidate to 1 second everywhere', 'Restart the server'], answer: 1, why: 'The tag follows the data, so every page that used it is covered, including pages added later.' },
  },

  {
    id: 'api-routes', after: 'actions-handlers', cat: 'data', icon: '🔌', title: 'API Routes vs Route Handlers',
    tagline: 'Two generations of the same idea: an HTTP endpoint inside your Next.js app.',
    covers: ['API Routes (Pages Router)', 'Route Handlers in depth'],
    definition: 'An **API Route** is a file in `pages/api` that exports one `(req, res)` handler in Node style. A **Route Handler** is a `route.ts` file in `app/` that exports a function for each HTTP method and uses the web-standard `Request` and `Response`.',
    realWorld: { title: 'a payment webhook', text: 'Stripe calls your server when a payment succeeds. It cannot call a Server Action, because it needs a stable public URL, and it signs the *raw* body. A Route Handler gives you both: `await req.text()` returns the exact bytes for the signature check, before you parse anything.' },
    problem: 'Your mobile app, a payment provider and a cron job all need to call your Next.js backend. Server Actions are made for your own forms. What do these other callers use?',
    sim: { sims: [
      { label: 'Same endpoint, two styles',
        code: "// pages/api/users/[id].ts\nexport default function handler(req, res) {\n  if (req.method !== 'GET') return res.status(405).end();\n  res.status(200).json({ id: req.query.id });\n}\n\n// app/api/users/[id]/route.ts\nexport async function GET(req, { params }) {\n  const { id } = await params;\n  return Response.json({ id });\n}",
        panels: [P('r', 'Request', 'queue'), P('x', 'What runs', 'list'), P('o', 'Response', 'log')],
        steps: [
          { l: 2, say: '**API Route**: every method enters the same function.', set: { r: ['GET /api/users/7'], x: ['handler(req, res)'] } },
          { l: 3, say: 'You must check `req.method` yourself. Forget it, and a `DELETE` runs your `GET` code.', set: { r: ['!DELETE /api/users/7'], x: ['handler(req, res)', '!method check'], o: ['405'] } },
          { l: 8, say: '**Route Handler**: one exported function per method. An unsupported method gets `405` automatically.', set: { r: ['GET /api/users/7'], x: ['!GET(req, { params })'], o: [] } },
          { l: [9, 10], say: 'You **return** a standard `Response` instead of changing a `res` object, so the same skills work in browsers, workers and other frameworks.', set: { o: ['!200 { "id": "7" }'] } },
        ] },
      { label: 'Verifying a webhook',
        code: "export async function POST(req) {\n  const raw = await req.text();\n  const sig = req.headers.get('stripe-signature');\n  const event = verify(raw, sig, SECRET);\n  if (await seen(event.id)) return new Response('ok');\n  await queue.add(event);\n  return new Response('ok');\n}",
        panels: [P('s', 'Steps', 'stack'), P('o', 'Sender receives', 'log')],
        steps: [
          { l: 2, say: 'Read the **raw** text. Parsing to JSON and back changes the bytes, and the signature no longer matches.', set: { s: ['raw body'] } },
          { l: [3, 4], say: 'Check the signature. If it fails, answer `400`: this request is not from the provider.', set: { s: ['raw body', '!signature ✓'] } },
          { l: 5, say: 'Providers send the same event more than once. If the id was already handled, say OK and stop: **idempotency**.', set: { s: ['raw body', 'signature ✓', '!not seen before'] } },
          { l: [6, 7], say: 'Queue the slow work and answer quickly, because a slow reply is treated as a failure and sent again.', set: { s: ['raw body', 'signature ✓', 'not seen before', '!queued'], o: ['200 ok'] } },
        ] },
    ] },
    idea: [
      '**Which tool for which caller?** Your own form or button: a *Server Action*. A Server Component that needs data: *call the function directly*. Somebody else over HTTP (mobile app, webhook, cron, partner) or a client library that needs a URL: a *Route Handler*.',
      'Route Handlers live anywhere in `app/`; the `api` folder is only a convention. A folder cannot contain both `page.tsx` and `route.ts`, because one URL cannot return both a page and an endpoint.',
      'They speak web standards. `req.json()`, `req.formData()` and `req.text()` read the body (once), `new URL(req.url).searchParams` reads the query, and returning a `ReadableStream` streams, for example, AI output. `NextRequest` and `NextResponse` add helpers for cookies and parsed URLs.',
      'Caching: `GET` handlers are **not cached by default** since Next 15, and other methods never are. Before that, a `GET` with no dynamic input was cached at build time, a classic source of "my API always returns the same value".',
      'Every handler is a **public URL**. Validate the input, authenticate, authorise and rate-limit inside it. That is just as true for Server Actions, which are also HTTP endpoints underneath.',
    ],
    remember: ['`pages/api` = `(req, res)`. `app/**/route.ts` = `Request → Response`.', 'One export per HTTP method.', 'External caller = Route Handler.', 'Use the raw body for signatures.'],
    pitfalls: ['Fetching your own Route Handler from a Server Component.', 'Reading the body twice: the second read throws. Read once and reuse it.', 'Leaving out `await` on `params` in Next 15 and later.', 'Doing long work inside the handler until the platform\'s time limit stops it.'],
    code: { title: 'A handler with validation, auth and errors', lang: 'ts', src: `// app/api/orders/route.ts
import { NextRequest } from 'next/server';
import { z } from 'zod';

const Body = z.object({ productId: z.string().uuid(), qty: z.number().int().min(1).max(10) });

export async function POST(req: NextRequest) {
  const user = await userFromBearer(req.headers.get('authorization'));
  if (!user) return Response.json({ error: 'unauthenticated' }, { status: 401 });

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success)
    return Response.json({ error: 'invalid_body', issues: parsed.error.issues }, { status: 400 });

  const order = await createOrder(user.id, parsed.data);
  return Response.json(order, { status: 201, headers: { Location: \`/api/orders/\${order.id}\` } });
}

export async function GET(req: NextRequest) {
  const cursor = req.nextUrl.searchParams.get('cursor');
  const user = await userFromBearer(req.headers.get('authorization'));
  if (!user) return Response.json({ error: 'unauthenticated' }, { status: 401 });
  return Response.json(await listOrders(user.id, cursor));
}` },
    interview: [
      { q: 'Server Action or Route Handler?', a: 'A Server Action for mutations started by your own React UI: typed call, progressive enhancement, integrated revalidation. A Route Handler when something outside your React app needs a URL, or when you need full control over the HTTP response, such as streaming or custom headers.' },
      { q: 'What changed from API Routes to Route Handlers?', a: 'Location (`app/.../route.ts`), one function per method instead of a method check, web-standard `Request` and `Response` instead of Node\'s `req` and `res`, and integration with App Router caching and revalidation.' },
      { q: 'How do you secure a webhook endpoint?', a: 'Verify the signature over the raw body with a constant-time comparison, reject old timestamps to stop replays, make processing idempotent by event id, and reply fast by queueing the work.' },
    ],
    quiz: { q: 'A payment provider must notify your App Router app. What do you build?', options: ['A Server Action', 'A Route Handler', 'A Client Component with useEffect', 'A layout'], answer: 1, why: 'An outside service needs a stable public HTTP endpoint, and you need the raw body to verify its signature.' },
  },

  {
    id: 'sessions-authz', after: 'middleware-auth', cat: 'app', icon: '🍪', title: 'Cookies, Sessions & Authorization',
    tagline: 'Remember who they are, then check what they may do, every single time.',
    covers: ['Cookies & Sessions', 'Authorization', 'Data Access Layer'],
    definition: 'A **session** remembers a signed-in user between requests, using a **cookie** the browser sends automatically. **Authorization** decides whether *that* user may do *this* action on *this* record. It must be checked on the server, next to the data.',
    realWorld: { title: 'invoice number 1043', text: 'A customer opens `/invoices/1042`, changes the URL to 1043, and sees another company\'s invoice. They were logged in, so authentication worked. Nobody checked *ownership*. This flaw is called IDOR, a form of broken access control, which is ranked first in the OWASP Top 10.' },
    problem: 'HTTP forgets you after every request. How does the server know who is calling, and why is "the user is logged in" not enough to show a page?',
    sim: { sims: [
      { label: 'Login to session',
        code: "'use server';\nexport async function login(form) {\n  const user = await checkPassword(form);\n  const id = await db.session.create({ userId: user.id });\n  (await cookies()).set('sid', id, {\n    httpOnly: true, secure: true, sameSite: 'lax', maxAge: 604800 });\n  redirect('/dashboard');\n}",
        panels: [P('b', 'Browser', 'list'), P('s', 'Server', 'log'), P('d', 'sessions table', 'list')],
        steps: [
          { l: 3, say: 'The password is checked against a slow hash (Argon2 or bcrypt).', set: { b: ['email + password'], s: ['hash matches ✓'] } },
          { l: 4, say: 'The server creates a session row with a long random id.', set: { d: ['!9f3c… → user 7'], s: ['hash matches ✓', 'session created'] } },
          { l: [5, 6], say: 'Only the id is put in the cookie. `httpOnly` hides it from JavaScript (limits XSS theft), `secure` means HTTPS only, and `sameSite` limits cross-site sending (CSRF).', set: { b: ['!🍪 sid=9f3c…'], s: ['session created', 'Set-Cookie'] } },
          { l: 7, say: 'From now on the browser attaches the cookie to every request, and the server looks up user 7.', set: { b: ['🍪 sid=9f3c…'], s: ['!GET /dashboard → user 7'] } },
          { l: 4, say: 'To log out everywhere, delete the row. The cookie is now worthless. A stateless JWT cannot be cancelled this easily.', set: { d: [], s: ['!session revoked'] } },
        ] },
      { label: 'Three layers of checks',
        code: '// 1. proxy.ts\nif (!hasCookie) redirect(\'/login\')\n// 2. page\nconst user = await requireUser()\n// 3. data access layer\nwhere: { id: invoiceId, orgId: user.orgId }',
        panels: [P('req', 'Request', 'queue'), P('c', 'Checks', 'log')],
        steps: [
          { l: 2, say: '**Proxy**: a quick, optimistic look. No cookie means redirect. It does not query the database, and it must not be the only check.', set: { req: ['/invoices/1043', '🍪 user 7'], c: ['cookie present ✓'] } },
          { l: 4, say: '**Page**: validate the session for real, and check the role.', set: { c: ['cookie present ✓', 'session valid ✓ user 7, org A'] } },
          { l: 6, say: '**Data layer**: invoice 1043 belongs to org B. The query includes `orgId`, so it finds nothing, and the user gets a 404.', set: { c: ['cookie present ✓', 'session valid ✓ user 7, org A', '!invoice 1043 → org B ✗ 404'] } },
        ] },
    ] },
    idea: [
      '**Database session or signed token?** A database session stores a random id in the cookie and the facts on the server: easy to revoke, one lookup per request. A **stateless** session puts signed (or encrypted) data in the cookie: no lookup, but it stays valid until it expires. A common mix is a short-lived token plus a revocable refresh session.',
      'In the App Router, `await cookies()` can be *read* anywhere on the server but *written* only in Server Actions and Route Handlers, because a Server Component may already have started streaming its response. Reading cookies makes the route dynamic.',
      'Build a **Data Access Layer**: one `server-only` module that every read and write goes through. Each function checks the session, scopes the query to the user or organisation, and returns only the fields the UI needs (a *DTO*). Then a new page cannot forget the check.',
      '**Server Actions are public endpoints.** Hiding the Delete button does not protect the action; anyone can send the request. Check permission inside the action. Use roles (RBAC) for broad rules such as "admins may refund", and ownership checks for records.',
    ],
    remember: ['Authentication = who. Authorization = may they?', '`httpOnly`, `secure`, `sameSite`: always.', 'Proxy is for convenience; the data layer is for security.', 'Scope every query by owner.'],
    pitfalls: ['Keeping tokens in `localStorage`: any XSS can read them.', 'Relying only on proxy or middleware. A matcher mistake, or a bypass bug such as CVE-2025-29927, opens everything.', 'Passing the complete user row, including the password hash, to a Client Component.', 'Trusting a `userId` sent from a form.'],
    code: { title: 'A small Data Access Layer', lang: 'ts', src: `// lib/dal.ts
import 'server-only';
import { cache } from 'react';
import { cookies } from 'next/headers';
import { redirect, notFound } from 'next/navigation';

export const requireUser = cache(async () => {
  const sid = (await cookies()).get('sid')?.value;
  const session = sid && await db.session.findUnique({ where: { id: sid }, include: { user: true } });
  if (!session || session.expiresAt < new Date()) redirect('/login');
  return { id: session.user.id, orgId: session.user.orgId, role: session.user.role };
});

export async function getInvoice(id: string) {
  const user = await requireUser();
  const inv = await db.invoice.findFirst({
    where: { id, orgId: user.orgId },                 // ownership is part of the query
    select: { id: true, total: true, dueAt: true },   // only what the UI needs
  });
  return inv ?? notFound();                           // do not reveal that it exists
}

// app/invoices/actions.ts
'use server';
export async function refund(id: string) {
  const user = await requireUser();
  if (user.role !== 'admin') throw new Error('Forbidden');   // checked in the action itself
  await db.invoice.updateMany({ where: { id, orgId: user.orgId }, data: { refunded: true } });
}` },
    interview: [
      { q: 'Where should authorization checks live in a Next.js app?', a: 'As close to the data as possible: in a data access layer and inside every Server Action and Route Handler. Checks in proxy and pages improve the experience but are not sufficient alone.' },
      { q: 'Explain the main cookie flags.', a: '`HttpOnly` prevents JavaScript from reading the cookie, `Secure` sends it only over HTTPS, `SameSite=Lax` or `Strict` limits sending it on cross-site requests, and `Max-Age`, `Path` and `Domain` control lifetime and scope.' },
      { q: 'JWT or database session?', a: 'Database sessions allow instant revocation and hold more data, at the cost of a lookup. JWTs avoid the lookup but remain valid until expiry. For most web apps database sessions, perhaps cached in Redis, are the simpler and safer choice.' },
    ],
    quiz: { q: 'You hide the "Delete" button from non-admins. Is the deleteUser Server Action safe?', options: ['Yes, nobody can click it', 'No, the action must check the role itself', 'Yes, actions are private', 'Only in production'], answer: 1, why: 'Server Actions are HTTP endpoints. Hidden UI does not stop a hand-made request.' },
  },

  {
    id: 'error-handling', after: 'streaming', cat: 'render', icon: '🧯', title: 'Error Handling: error, not-found & Expected Errors',
    tagline: 'Expected problems are return values. Surprises go to a boundary.',
    covers: ['Error Handling', 'error.tsx & global-error.tsx', 'notFound()'],
    definition: 'Next.js separates **expected errors** (invalid input, missing record), which you return and show in the UI, from **unexpected exceptions** (bugs, outages), which are caught by the nearest `error.tsx` **error boundary**. `notFound()` shows the nearest `not-found.tsx`.',
    realWorld: { title: 'reviews are down on launch day', text: 'The reviews service fails during a product launch. With one error page for the site, nobody can buy. With a boundary around the reviews, shoppers see "Reviews are unavailable, try again" while the price and the Buy button keep working.' },
    problem: 'One failing widget turns your whole page into "Application error". And when a user types a wrong email, they see a crash screen instead of a message. What belongs where?',
    sim: { sims: [
      { label: 'An exception bubbles up',
        code: 'app/\n  global-error.tsx\n  layout.tsx\n  shop/\n    error.tsx\n    layout.tsx\n    [id]/\n      page.tsx     // throws',
        panels: [P('t', 'Tree', 'stack'), P('ui', 'User sees', 'list'), P('log', 'Logs', 'log')],
        steps: [
          { l: 8, say: 'The page throws while loading data.', set: { t: ['RootLayout', 'shop/layout', '!page 💥'] } },
          { l: 5, say: 'React looks up the tree for a boundary. `[id]/` has none, and `shop/error.tsx` catches it.', set: { t: ['RootLayout', 'shop/layout', '!shop/error.tsx'], ui: ['header', 'shop sidebar', '!"Something went wrong" + Retry'] } },
          { l: 8, say: 'In production the browser gets only a generic message and a **digest**, so secrets do not leak. The full error is in the server log under the same digest.', set: { log: ['server: ECONNREFUSED db · digest 31f…', 'browser: digest 31f…'] } },
          { l: 6, say: 'If `shop/layout.tsx` itself threw, `shop/error.tsx` could not help, because it is rendered inside that layout. The error goes to the parent.', set: { t: ['RootLayout', '!shop/layout 💥'], ui: ['!parent boundary'] } },
          { l: 2, say: 'For the root layout the last resort is `global-error.tsx`. It replaces the whole document, so it must contain its own `<html>` and `<body>`.', set: { t: ['!global-error.tsx'], ui: ['!complete fallback page'] } },
        ] },
      { label: 'Expected error in a form',
        code: "const [state, action] = useActionState(signup, {});\n\n// server\nexport async function signup(prev, form) {\n  const r = Schema.safeParse(Object.fromEntries(form));\n  if (!r.success) return { errors: r.error.flatten().fieldErrors };\n  …\n  redirect('/welcome');\n}",
        panels: [P('f', 'Form', 'list'), P('r', 'Action returns', 'log')],
        steps: [
          { l: 5, say: 'The user submits an invalid email. That is normal, not exceptional.', set: { f: ['email: "asha@"'], r: ['validation failed'] } },
          { l: 6, say: 'So the action **returns** the errors as data. Throwing here would replace the form with an error screen and lose what they typed.', set: { r: ['!{ errors: { email: ["Invalid"] } }'] } },
          { l: 1, say: '`useActionState` receives it and the message appears beside the field.', set: { f: ['email: "asha@"', '!⚠ Enter a valid email'] } },
          { l: 8, say: 'On success, `redirect` navigates. It works by **throwing** a special error, so never call it inside a `try` block that catches everything.', set: { f: ['email: "asha@x.in" ✓'], r: ['!redirect → /welcome'] } },
        ] },
    ] },
    idea: [
      '**Sort errors first.** Can the user fix it, or is it a normal outcome? Return it. Is it a bug or a dependency failure? Let it throw. This one rule removes most confusion.',
      'Place `error.tsx` by **blast radius**: one near the root as a safety net, one per major section, and smaller boundaries around optional widgets. It must be a Client Component because it is a React error boundary. It receives `error` and `reset`, which tries to render the segment again.',
      'Boundaries catch errors thrown during **rendering**, on the server and the client. They do *not* catch errors in event handlers or in callbacks such as `setTimeout`, because React is not rendering then. Use `try/catch` and state there. Errors thrown inside a transition do reach the boundary.',
      '`notFound()` is for missing things: it renders `not-found.tsx` and gives a 404 status. If streaming has already begun, the status line has been sent as 200 and cannot change, so decide *before* you render a Suspense fallback when the status matters for SEO.',
      'Report errors. Use `onRequestError` in `instrumentation.ts` for server errors and an effect in `error.tsx` for client ones, and include the `digest` so the two can be matched.',
    ],
    remember: ['Expected → return. Unexpected → throw.', '`error.tsx` is a Client Component and does not cover its own layout.', '`redirect()` and `notFound()` work by throwing.', 'Match user reports to logs with the digest.'],
    pitfalls: ['`try { … redirect("/x") } catch {}`: the redirect is swallowed.', 'Showing `error.message` to users. In production, server messages are hidden anyway.', 'Leaving out `global-error.tsx`.', 'Returning status 200 with an "oops" page for a missing product: search engines index it as a *soft 404*.'],
    code: { title: 'Boundary, and an action that returns errors', lang: 'tsx', src: `// app/shop/error.tsx
'use client';
import { useEffect } from 'react';
export default function ShopError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { report(error); }, [error]);
  return (
    <div role="alert">
      <h2>We could not load this part of the shop.</h2>
      <p>Reference: {error.digest}</p>
      <button onClick={reset}>Try again</button>
    </div>
  );
}

// app/shop/actions.ts
'use server';
export async function addToCart(_prev: unknown, form: FormData) {
  const parsed = Item.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: 'Choose a size first.' };       // expected

  const inStock = await reserve(parsed.data);                          // may throw: unexpected
  if (!inStock) return { error: 'Sorry, that size just sold out.' };   // expected

  redirect('/cart');                                                   // outside any try/catch
}` },
    interview: [
      { q: 'Why must error.tsx be a Client Component?', a: 'It is a React error boundary, which needs client-side state and lifecycle to catch the error, show the fallback and offer a reset.' },
      { q: 'How do you handle form validation errors with Server Actions?', a: 'Return a plain object with the errors and read it with `useActionState`. Throwing would trigger the error boundary and discard the form.' },
      { q: 'What does an error boundary not catch?', a: 'Errors in event handlers, in asynchronous callbacks outside rendering, and errors thrown in the same segment\'s layout.' },
    ],
    quiz: { q: 'Where is an error thrown by app/shop/layout.tsx caught?', options: ['app/shop/error.tsx', 'The parent segment\'s boundary, or global-error.tsx', 'app/shop/loading.tsx', 'It cannot be caught'], answer: 1, why: 'shop/error.tsx is rendered inside shop/layout.tsx, so it cannot catch the layout\'s own failure.' },
  },

  {
    id: 'lazy-loading', after: 'runtime-bundling', cat: 'ship', icon: '🪶', title: 'Lazy Loading & Code Splitting',
    tagline: 'Send the code for what is on screen. Fetch the rest when somebody asks.',
    covers: ['Lazy Loading', 'Code Splitting', 'next/dynamic'],
    definition: '**Code splitting** cuts the JavaScript bundle into chunks. Next.js does it per route automatically. **Lazy loading** delays loading a chunk (or image, or third-party script) until it is needed, using `next/dynamic`, `import()`, `loading="lazy"` or `next/script`.',
    realWorld: { title: 'a rich-text editor nobody opened', text: 'A blog\'s article page imported a 400 KB editor for the comment box, although only a few percent of readers comment. Loading it when the box receives focus removed 400 KB from everyone\'s first visit, and the page became interactive seconds earlier on a mid-range phone.' },
    problem: 'Your chart, map and editor libraries are heavy, and every visitor downloads them, even those who read one paragraph and leave. How do you keep the features without everybody paying for them?',
    sim: { sims: [
      { label: 'next/dynamic on demand',
        code: "const Editor = dynamic(() => import('./Editor'), {\n  loading: () => <p>Loading editor…</p>,\n});\n\n<button onClick={() => setOpen(true)}>Write</button>\n{open && <Editor />}",
        panels: [P('net', 'Downloaded', 'list'), P('ui', 'On screen', 'log')],
        steps: [
          { l: 1, say: 'At build time the bundler sees `import()` and puts `Editor` in a **separate chunk**.', set: { net: ['page chunk 70 KB'], ui: ['article', '[Write]'] } },
          { l: 5, say: 'The visitor reads. The editor chunk has not been requested.', set: { net: ['page chunk 70 KB', '~editor 400 KB (not requested)'] } },
          { l: 6, say: 'They click *Write*. Rendering `<Editor />` starts the download and the fallback appears.', set: { net: ['page chunk 70 KB', '!editor 400 KB …'], ui: ['article', '!Loading editor…'] } },
          { l: 6, say: 'The chunk arrives and the editor renders. It is now cached, so opening it again is instant.', set: { net: ['page chunk 70 KB', 'editor 400 KB ✓'], ui: ['article', '!editor'] } },
        ] },
      { label: 'Per-route splitting',
        code: '/          → shared + home\n/dashboard → shared + dashboard (charts)\n/admin     → shared + admin',
        panels: [P('net', 'Downloaded', 'list')],
        steps: [
          { l: 1, say: 'Visiting `/` loads the shared code (React, router) and the home chunk. The chart library is not there.', set: { net: ['shared', 'home'] } },
          { l: 2, say: 'As the Dashboard link enters the viewport, its chunk is prefetched while the browser is idle.', set: { net: ['shared', 'home', '!dashboard + charts (prefetch)'] } },
          { l: 2, say: 'Clicking feels instant, and shared code is not downloaded twice.', set: { net: ['~shared (cached)', 'home', 'dashboard + charts'] } },
        ] },
    ] },
    idea: [
      'The cheapest JavaScript is **none**. A Server Component ships no code at all, so first ask whether the component needs the browser. A Markdown parser or syntax highlighter that runs on the server costs your users 0 KB.',
      'Lazy-load a Client Component when it is **heavy and not needed at first**: modals, editors, charts below the fold, maps, admin tools. Do not lazy-load what is visible immediately: the user would see a spinner instead of content, and the extra request makes it slower.',
      '`ssr: false` skips server rendering for libraries that touch `window` on import. It is only allowed inside a **Client Component**. Give the placeholder the same size as the final content, otherwise the page jumps (CLS).',
      'Libraries can be loaded inside an event handler: `const { default: Fuse } = await import("fuse.js")`. To hide the delay, start the import on hover or focus. For third-party scripts use `next/script` with `strategy="lazyOnload"` or `"afterInteractive"`.',
      '**Measure**: run the bundle analyser and look for the biggest blocks. Usual suspects are date libraries with all locales, a whole icon set, and barrel files (`index.ts` re-exporting everything) that pull in far more than you use.',
    ],
    remember: ['Server Component first, lazy second.', 'Lazy = heavy AND not visible at first.', 'Reserve space for the placeholder.', 'Preload on hover or focus.'],
    pitfalls: ['Lazy-loading the hero image or main content: it hurts LCP.', 'Calling `dynamic()` inside a component body: it is recreated on each render. Define it at module level.', 'Splitting into dozens of tiny chunks: the request overhead costs more than you save.', 'Using `ssr: false` in a Server Component: a build error.'],
    code: { title: 'Component, library and preload', lang: 'tsx', src: `'use client';
import dynamic from 'next/dynamic';
import { useState } from 'react';

const loadChart = () => import('./SalesChart');
const SalesChart = dynamic(loadChart, {
  ssr: false,                                     // the library needs window
  loading: () => <div className="skeleton" style={{ height: 320 }} />,   // same size: no jump
});

export function Report({ rows }: { rows: Row[] }) {
  const [show, setShow] = useState(false);
  const [hits, setHits] = useState(rows);

  async function onSearch(term: string) {
    const { default: Fuse } = await import('fuse.js');        // library on first use
    setHits(term ? new Fuse(rows, { keys: ['name'] }).search(term).map((r) => r.item) : rows);
  }

  return (
    <>
      <input type="search" onChange={(e) => onSearch(e.target.value)} />
      <button onMouseEnter={loadChart} onFocus={loadChart} onClick={() => setShow(true)}>
        Show chart
      </button>
      {show && <SalesChart rows={hits} />}
    </>
  );
}` },
    interview: [
      { q: 'What does Next.js split automatically?', a: 'Each route gets its own chunks, shared code goes into common chunks, and Server Component code is left out of the browser bundle. You add `dynamic()` or `import()` for heavy parts within a route.' },
      { q: 'When does lazy loading make things worse?', a: 'When the content is visible at first load, or very small: you add a round trip and a loading state for no saving. Lazy-loading the LCP image is the classic mistake.' },
      { q: 'How do you find what to split?', a: 'Run a bundle analyser, sort by size, and check which large modules are not needed for the first view. Then confirm with real-user metrics such as INP and LCP.' },
    ],
    quiz: { q: 'Which is the best candidate for next/dynamic?', options: ['The page heading', 'A 300 KB map shown after clicking "View map"', 'The hero image', 'A 2 KB button'], answer: 1, why: 'It is heavy and not needed at first. The others are visible immediately or tiny.' },
  },

  {
    id: 'production', after: 'deployment', cat: 'ship', icon: '🏁', title: 'Production Optimization & Core Web Vitals',
    tagline: 'Measure what users feel, then fix the largest thing first.',
    covers: ['Production Optimization', 'Core Web Vitals'],
    definition: '**Production optimization** makes the deployed app fast, stable and observable. **Core Web Vitals** measure it as users feel it: **LCP** (largest content visible, good ≤ 2.5 s), **INP** (response to interaction, good ≤ 200 ms) and **CLS** (layout shift, good ≤ 0.1), taken at the 75th percentile of real visits.',
    realWorld: { title: '100 on the laptop, failing in the field', text: 'A team\'s Lighthouse score was 98 on office machines, yet Search Console reported "poor" LCP. Real users were on mid-range phones over mobile networks, far from the single server region. Making the page static on a CDN and marking the hero image for preload moved the 75th percentile from 4.1 s to 1.9 s.' },
    problem: 'The app is fast on your laptop and slow for customers. Where do you look first, and how do you know a change helped?',
    sim: { sims: [
      { label: 'Fixing LCP step by step',
        code: "TTFB      900 ms   // dynamic page, far region\nJS block  700 ms   // huge client bundle\nimage    1900 ms   // 2.4 MB JPEG, found late\n-----------------\nLCP      3500 ms",
        panels: [P('t', 'LCP is made of', 'queue'), P('fix', 'Fixes applied', 'log')],
        steps: [
          { l: 5, say: 'Start by **splitting the number**. "3.5 s" is not actionable; its parts are.', set: { t: ['TTFB 900', 'JS 700', 'image 1900'] } },
          { l: 3, say: 'The image is the largest part. `next/image` serves AVIF or WebP at the right size, and preloading makes the browser fetch it first.', set: { t: ['TTFB 900', 'JS 700', '!image 500'], fix: ['next/image + preload'] } },
          { l: 1, say: 'The page does not depend on the user, so make it static or ISR and serve it from the CDN near the visitor.', set: { t: ['!TTFB 100', 'JS 700', 'image 500'], fix: ['next/image + preload', 'static + CDN'] } },
          { l: 2, say: 'Move components back to the server and lazy-load the rest.', set: { t: ['TTFB 100', '!JS 200', 'image 500'], fix: ['next/image + preload', 'static + CDN', 'less client JS'] } },
          { l: 5, say: 'LCP is now about 800 ms. Order mattered: the first fix gave more than the other two could have alone.', set: { t: ['!LCP ≈ 800 ms ✓'] } },
        ] },
      { label: 'Which metric, which cause',
        code: 'LCP → slow server, heavy image, blocking resources\nINP → long JavaScript tasks\nCLS → things without reserved space',
        panels: [P('sym', 'Symptom', 'list'), P('fix', 'Typical fix', 'log')],
        steps: [
          { l: 1, say: '**LCP**: "I am looking at a blank page."', set: { sym: ['blank for 3 s'], fix: ['cache, preload, stream'] } },
          { l: 2, say: '**INP**: "I tapped and nothing happened." The main thread is busy.', set: { sym: ['tap ignored for 600 ms'], fix: ['less JS, startTransition, split long tasks'] } },
          { l: 3, say: '**CLS**: "I tapped the wrong button because the page moved."', set: { sym: ['text jumps when the ad loads'], fix: ['width/height, next/font, reserved slots'] } },
        ] },
    ] },
    idea: [
      '**Lab and field data answer different questions.** Lighthouse is a repeatable test on one simulated device: good for debugging and CI. Field data (`useReportWebVitals`, Speed Insights, the Chrome UX Report) shows what your real users get, and it is what Google Search uses. Optimise for the field.',
      '**Rendering is the largest lever.** Go through your routes in the `next build` output. Any page marked dynamic (`ƒ`) that could be static (`○`) is an easy win. If only a small part is personal, keep the shell static and stream that part.',
      '**Database distance** is a hidden cost. Run server code in the same region as the database: ten queries across an ocean at 150 ms each are 1.5 s, whatever the CDN does.',
      '**Run it safely.** Set security headers (CSP, HSTS), validate environment variables at startup, add a health check, collect errors and traces through `instrumentation.ts`, and keep a one-click rollback.',
      '**Protect the result.** Performance decays by one small import at a time. Put a budget in CI (bundle size, Lighthouse thresholds), so that a regression fails the pull request and not the customer.',
    ],
    remember: ['LCP 2.5 s · INP 200 ms · CLS 0.1, at p75.', 'Split the metric before fixing it.', 'Static on a CDN beats any server tuning.', 'Budget in CI, monitoring in production.'],
    pitfalls: ['Measuring `next dev`: it is unoptimised. Use `next build && next start`.', 'Loading five analytics and chat scripts at start, then blaming React.', 'Adding `preload` to every image: when everything has priority, nothing has.', 'Making the root layout read `cookies()`, which turns every page dynamic.'],
    code: { title: 'Measure real users, and set the basics', lang: 'tsx', src: `// app/web-vitals.tsx
'use client';
import { useReportWebVitals } from 'next/web-vitals';
export function WebVitals() {
  useReportWebVitals((m) => {
    navigator.sendBeacon('/api/vitals', JSON.stringify({
      name: m.name, value: m.value, rating: m.rating, path: location.pathname,
    }));
  });
  return null;
}

// hero image: the LCP element
<Image src="/hero.jpg" alt="Summer sale" width={1600} height={900}
       sizes="100vw" preload />          {/* "priority" before Next 16 */}

// next.config.ts
export default {
  poweredByHeader: false,
  images: { formats: ['image/avif', 'image/webp'] },
  async headers() {
    return [{ source: '/(.*)', headers: [
      { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
    ] }];
  },
};` },
    interview: [
      { q: 'How would you improve a slow Next.js page?', a: 'Measure real users, choose the worst metric, and split it into parts. For LCP: static or cached HTML, a preloaded and correctly sized hero image, less blocking JavaScript. For INP: less client code and shorter tasks. For CLS: reserve space. Then verify at p75.' },
      { q: 'Why can Lighthouse be green while field data is red?', a: 'Lighthouse simulates one device and network from one place, on one page load. Real users have slower phones and networks, other regions, cold caches, logged-in states and long sessions.' },
      { q: 'What replaced FID?', a: 'INP, in March 2024. FID measured only the delay before the first interaction was handled. INP looks at the full latency of interactions across the whole visit.' },
    ],
    quiz: { q: 'Users complain that tapping a filter does nothing for half a second. Which metric shows this?', options: ['LCP', 'CLS', 'INP', 'TTFB'], answer: 2, why: 'Interaction to Next Paint measures the time from an interaction to the next visual update.' },
  },
];
