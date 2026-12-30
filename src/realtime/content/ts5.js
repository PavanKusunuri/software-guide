/* Real-time questions, fifth batch: TypeScript. */
export const TS5 = [
  {
    id: 'ts-crash-with-green-types', icon: '🟩', short: 'Types are green, the app still crashes',
    q: 'Your TypeScript project compiles without an error. In production you see “Cannot read properties of undefined (reading toUpperCase)” on data from an API. How is that possible?',
    testing: 'Whether you know that types **do not exist at runtime**, and where a program has to check for real.',
    say: "TypeScript checks my code, not my data. After the build, all types are gone. When I write `as User` behind a fetch, I do not convert anything. I only tell the compiler: trust me. If the API leaves out a field one day, the compiler cannot know it. So I check data where it enters the program: API answers, form input, environment variables, messages from a queue, localStorage. I treat it as `unknown` and run it through a schema, for example with Zod. The type is derived from the schema, so there is only one definition. Behind that border, I can trust the types, and if something is wrong, I get a clear error right at the entrance.",
    plain: 'The label on a box says “glasses”. You wrote that label yourself, without opening the box. TypeScript checks that you only do things with it that fit “glasses”. Whether there are really glasses inside, you only know if someone opens it at the door.',
    deep: [
      { t: 'What as really does', d: 'It switches off the check for this value. The same is true for `any` and for the `!` after a value. All three move the error from your editor to your customer.' },
      { t: 'The border', d: '`JSON.parse` and `response.json()` return `any`. So the hole is there even if you never write `any` yourself. Assign the result to `unknown`, and the compiler makes you check it.' },
      { t: 'Parse once, at the edge', d: 'Not in every function. One check at the entrance is enough, and everything inside works with safe types.' },
      { t: 'What happens on failure?', d: 'Decide it on purpose. For a payment: stop with an error. For a list of 100 products with one broken entry: leave that one out, report it, show 99.' },
    ],
    code: { title: 'unknown at the border, schema as the only source', lang: 'ts', src: `import { z } from 'zod';

const User = z.object({
  id: z.string(),
  name: z.string(),
  nickname: z.string().nullish(),        // the API may leave it out or send null
});
type User = z.infer<typeof User>;        // the type comes from the schema

export async function getUser(id: string): Promise<User> {
  const res = await fetch(\`/api/users/\${encodeURIComponent(id)}\`);
  if (!res.ok) throw new Error(\`GET user answered \${res.status}\`);
  const data: unknown = await res.json();  // not "as User"

  const result = User.safeParse(data);
  if (!result.success) {
    console.error('user has an unexpected shape', result.error.issues);
    throw new Error('Unexpected answer from the user service');
  }
  return result.data;
}

export const initials = (u: User) => (u.nickname ?? u.name).slice(0, 2).toUpperCase();` },
    weak: '“I add a question mark: user?.name?.toUpperCase().” The crash is gone, and now a page shows empty names and nobody notices.',
    strong: 'You say clearly: **types are a promise, not a check**. And you name the places where data comes in.',
    follow: [
      { q: 'Does validation not cost performance?', a: 'For normal answers it is far below a millisecond and disappears next to the network. For very large lists I measure it. Then I check only the fields I need, or validate a sample and report differences.' },
      { q: 'The API belongs to your own team. Do you still validate?', a: 'If both sides are generated from one contract and released together, I need it less. But frontend and backend are rarely released at the same second, and old browser tabs stay open for days. For important data I keep the check.' },
    ],
  },
  {
    id: 'ts-migrate-js-project', icon: '🚚', short: 'Move 200,000 lines of JS to TypeScript',
    q: 'You have a JavaScript project with 200,000 lines, and six developers who also have to deliver features. How do you introduce TypeScript?',
    testing: 'Whether you plan a **gradual change** that brings value early, rather than a three-month freeze.',
    say: "Not in one go. TypeScript can work next to JavaScript, so I set it up with `allowJs` and change nothing at first. Then two rules: new files are written in TypeScript, and whoever makes a larger change to a file converts it. In parallel, I start with the files that everybody imports: API client, models, helpers. There, types help the whole team immediately. I would like `strict` from the start, but for old files that is too much at once. So I count the errors and let CI make sure that the number only goes down. And I convert without changing behaviour. If I find a bug on the way, I fix it in a separate commit.",
    plain: 'You renovate a house while people live in it. You do not tear out all the pipes at once. You do one room at a time, start with the kitchen because everyone uses it, and make one rule: nobody installs old pipes in new rooms.',
    deep: [
      { t: 'Start with the leaves and the centre', d: 'Files without imports of their own are easy. Shared models bring the most. Convert huge, rarely touched files last, or never.' },
      { t: 'A one-way ratchet', d: 'Save the number of errors or of `any` in the repository. CI fails if it rises. This makes progress visible, and nobody has to argue in reviews.' },
      { t: '@ts-expect-error instead of @ts-ignore', d: 'It tells you when the error is gone, so that you can delete the line. `@ts-ignore` stays for ever.' },
      { t: 'Libraries without types', d: 'Look for `@types/…`. If there are none, write a small `.d.ts` for the three functions you really use, not for the whole library.' },
      { t: 'Turning on strict', d: '`strictNullChecks` finds the most real bugs. If everything together is too much, turn on this one first.' },
    ],
    flow: ['allowJs, no change', 'New files in TS', 'Shared models first', 'Error count may only fall', 'strict for everything'],
    code: { title: 'A tsconfig for the transition', lang: 'json', src: `{
  "compilerOptions": {
    "target": "es2022",
    "module": "esnext",
    "moduleResolution": "bundler",
    "allowJs": true,
    "checkJs": false,
    "noEmit": true,
    "strict": false,
    "strictNullChecks": true,
    "isolatedModules": true,
    "skipLibCheck": true
  },
  "include": ["src"]
}` },
    weak: '“We rename everything to .ts and use any where it complains.” Then you have the effort of TypeScript, and the safety of JavaScript.',
    strong: 'Small steps, a rule for new code, **a number that may only fall**, and no mixing with bug fixes.',
    follow: [
      { q: 'Your manager asks what the business gets from it. What do you say?', a: 'I look at the bugs of the last three months and count how many the compiler would have found: a renamed field, a forgotten null, wrong arguments. A number from our own project convinces more than any study. I also mention that new developers find their way faster.' },
      { q: 'Would you let an AI tool convert all files?', a: 'For the mechanical part, yes, in small packages with tests running. I check whether it guessed types or hid problems behind `any` and `as`. The important models I write myself, because those are decisions and not typing.' },
    ],
  },
  {
    id: 'ts-impossible-states', icon: '🚦', short: 'Spinner and error at the same time',
    q: 'A page sometimes shows the loading spinner and an error message at once. The state is { isLoading, error?, data? }. How do you use TypeScript to make that impossible?',
    testing: 'Whether you use types to **describe the domain**, and not just to label fields.',
    say: "The type allows too much. With one boolean and two optional fields, there are eight combinations, but only four make sense: nothing yet, loading, finished with data, failed with an error. The others are bugs waiting to happen. So I describe exactly these four as a discriminated union, with a `status` field. Data exists only in the success case, and an error only in the error case. TypeScript then forces me to check the status before I can touch the data. And in a switch, I add a `never` check at the end. If somebody adds a fifth state later, the compiler shows every place that has forgotten it.",
    plain: 'With three separate switches for red, yellow and green, someone will eventually turn on red and green together. A dial with exactly one position at a time cannot do that. You do not have to forbid the mistake, because it does not exist.',
    deep: [
      { t: 'Count the combinations', d: 'Three yes-or-no fields: 8 possibilities. If only 4 are valid, the other 4 have to be prevented by discipline. The union does it for free.' },
      { t: 'Narrowing', d: 'After `if (s.status === "success")`, TypeScript knows that `s.data` exists. No `!` and no `?.` needed.' },
      { t: 'The never trick', d: 'In the `default` branch nothing may be left, so the type is `never`. If a case is missing, the assignment fails, and the error names the missing one.' },
      { t: 'Where else it fits', d: 'Orders (`draft`, `paid` with a payment ID, `shipped` with a tracking number), form steps, permissions, messages from a WebSocket.' },
    ],
    code: { title: 'Only valid states can be written', lang: 'ts', src: `type Remote<T> =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; data: T }
  | { status: 'error'; message: string };

function assertNever(x: never): never {
  throw new Error('Unhandled state: ' + JSON.stringify(x));
}

export function render(state: Remote<string[]>): string {
  switch (state.status) {
    case 'idle':    return 'Search for something';
    case 'loading': return 'Loading…';
    case 'success': return state.data.join(', ');   // data exists only here
    case 'error':   return state.message;
    default:        return assertNever(state);      // a new state breaks the build
  }
}

// @ts-expect-error  loading together with data cannot be written any more
const impossible: Remote<string[]> = { status: 'loading', data: [] };` },
    weak: '“In every place where I set an error, I also set isLoading to false.” That works until the first person forgets it.',
    strong: '**Make invalid states impossible to write**, and let `never` remind you of new cases.',
    follow: [
      { q: 'How do you show old data while new data is loading?', a: 'Then this is a real state, and it deserves its own name: `refreshing` with the old data. The type forces me to talk about it with the designer, instead of having it happen by accident.' },
      { q: 'enum or union of strings?', a: 'I prefer string unions. They disappear in the build, fit JSON directly, and are easy to read. An `enum` creates real code and does not work with tools that only strip types, such as Node’s built-in TypeScript support.' },
    ],
  },
  {
    id: 'ts-swapped-ids', icon: '🪪', short: 'Two IDs were swapped',
    q: 'Someone called refund(customerId, orderId) instead of refund(orderId, customerId). Both are strings, so TypeScript said nothing, and the wrong order was refunded. How do you prevent this?',
    testing: 'Whether you know that TypeScript compares **shape, not name**, and what you can do about it.',
    say: "For TypeScript, every string is the same, no matter what I call the type. `type OrderId = string` is only a nickname and protects nothing. The cheapest fix is to pass an object: `refund({ orderId, customerId })`. Then every value has a name at the call, and the order does not matter. For IDs that are really dangerous, I use branded types: a string with an invisible mark, which exists only for the compiler. An `OrderId` can then no longer be used as a `CustomerId`. I create it in one place, after checking the format. I do not do that for every string, only where a mix-up costs money or shows someone else’s data.",
    plain: 'Two keys look exactly the same. You can write “garage” and “cellar” on two pieces of paper and lay them beside the keys, but that does not help in the dark. A coloured ring on each key does.',
    deep: [
      { t: 'Structural typing', d: 'If two types have the same structure, they are interchangeable. This is practical for objects and dangerous for simple values such as IDs, cents and kilometres.' },
      { t: 'Objects as arguments', d: 'From two arguments of the same type onwards, I use an object. It costs nothing and also prevents `resize(200, 100)`, where nobody knows what is width.' },
      { t: 'Branded types', d: 'At runtime it is a normal string: no cost, and JSON works as before. The mark exists only while compiling.' },
      { t: 'Create it in one place', d: 'The `as` needed for the brand is hidden in a single function that also checks. If it is scattered everywhere, the brand is worthless.' },
      { t: 'The server must check anyway', d: 'Whether this order belongs to this customer is decided by the database query and not by a type.' },
    ],
    code: { title: 'Named arguments and branded IDs', lang: 'ts', src: `declare const brand: unique symbol;
type Brand<T, Name extends string> = T & { readonly [brand]: Name };

export type OrderId = Brand<string, 'OrderId'>;
export type CustomerId = Brand<string, 'CustomerId'>;

// The only place with "as", and it checks first
export function toOrderId(raw: string): OrderId {
  if (!/^ord_[a-z0-9]+$/.test(raw)) throw new Error('Not an order id: ' + raw);
  return raw as OrderId;
}
export function toCustomerId(raw: string): CustomerId {
  if (!/^cus_[a-z0-9]+$/.test(raw)) throw new Error('Not a customer id: ' + raw);
  return raw as CustomerId;
}

export function refund({ orderId, customerId }: { orderId: OrderId; customerId: CustomerId }) {
  return \`refund \${orderId} for \${customerId}\`;
}

const orderId = toOrderId('ord_7f3a');
const customerId = toCustomerId('cus_91bc');
refund({ orderId, customerId });

// @ts-expect-error  a customer id is not an order id
refund({ orderId: customerId, customerId });` },
    weak: '“I write type OrderId = string.” It reads better, but the compiler treats both as the same.',
    strong: 'You explain **structural typing**, start with the cheap fix, and use brands only where a mix-up hurts.',
    follow: [
      { q: 'Where else would you use a brand?', a: 'For values that passed a check: `VerifiedEmail`, `SafeHtml` or `Cents`. A function that takes `SafeHtml` cannot receive raw user input by accident. So the type proves that the check took place.' },
      { q: 'Two objects have different names but the same fields. Is that also a problem?', a: 'Yes, the same rule applies. A `Customer` can be passed as a `Supplier` if the fields match. A field such as `kind: "customer"` separates them, and it also exists at runtime.' },
    ],
  },
  {
    id: 'ts-slow-typecheck', icon: '🐌', short: 'The type check takes four minutes',
    q: 'In your large repository, tsc takes four minutes, and the editor needs seconds for each suggestion. What do you do?',
    testing: 'Whether you measure, and know the difference between **checking** types and **building** code.',
    say: "First I separate two things. The bundler can remove types without checking them, so building does not have to wait for tsc. The check then runs next to it. Next, the compiler version: TypeScript 7 is a new native compiler, and Microsoft reports about ten times the speed for many projects. If we can update, that is the biggest step for the least work. If it is still slow, I measure with `--extendedDiagnostics`. Often it includes too many files, such as tests, builds or generated code. Or a few very clever types take most of the time. In a monorepo, I divide it into projects with references, so that only what has changed is checked again.",
    plain: 'A text goes to print. The spelling check and the printing are two jobs. If the printer waits for the check, everything takes long. Let both run at the same time, get a faster checker, and do not have them read the same 500 old books every evening.',
    deep: [
      { t: 'Building without checking', d: 'esbuild, SWC and Vite only strip the types. `isolatedModules` makes sure each file can be translated alone. But then the check **must** run in CI, or nobody does it.' },
      { t: 'Updating', d: 'From 5.x, go to 6 first and remove the old options there, because 7 no longer accepts them. Check that your lint and editor tools support it, since they use the compiler’s programming interface.' },
      { t: 'Too many files', d: '`tsc --listFilesOnly` shows them. A missing `exclude`, or a `types` list that loads everything, is common. `skipLibCheck` skips the check of declaration files.' },
      { t: 'Expensive types', d: 'Deep recursive types, unions with thousands of members, huge schemas whose type is inferred. An explicit return type on exported functions helps a lot.' },
      { t: 'Import files', d: 'One `index.ts` that exports everything pulls in the whole project for a single import. The editor feels this most.' },
    ],
    code: { title: 'Measure, then improve', lang: 'bash', src: `npx tsc --noEmit --extendedDiagnostics    # files, types, memory, time per phase
npx tsc --listFilesOnly | grep -v node_modules | wc -l    # really only your code?

# Only check what changed since the last run
npx tsc --noEmit --incremental --tsBuildInfoFile node_modules/.cache/tsbuildinfo

# Monorepo with project references: unchanged packages are skipped
npx tsc --build

# In CI: check and build at the same time, not one after the other
npm run typecheck & CHECK=$!
npm run build && wait $CHECK` },
    weak: '“We turn off strict, or skip the type check.” It gets faster, because it no longer finds anything.',
    strong: 'You **separate checking from building**, know about the native compiler, and look for the reason with numbers.',
    follow: [
      { q: 'How do you find the one expensive type?', a: 'With `--generateTrace` the compiler writes a timeline, which I open in the browser’s performance tool. If my version does not support it, I halve the project: exclude folders until the time drops suddenly.' },
      { q: 'The check passes locally but fails in CI. Why?', a: 'Usually a different TypeScript version or a different lock file, an old incremental cache, or upper and lower case in file names: macOS does not care, Linux does. `forceConsistentCasingInFileNames` finds that one early.' },
    ],
  },
  {
    id: 'ts-write-generic', icon: '🧬', short: 'Write a generic function, live',
    q: 'Write a function groupBy that groups an array by one of its fields. It should not accept wrong field names, and the result should have the right type. Then tell me when you do not use generics.',
    testing: 'Whether you see a generic as a **link between input and output**, and stop before it becomes a puzzle.',
    say: "I first think about what is connected. The elements that go in come out again, so I need a type `T` for them. The field must be a field of `T`, so the second type is `K extends keyof T`. Now the editor suggests only existing fields, and a typing mistake is a compile error. The result is a Map from the value of this field to a list of `T`. I use a Map because the key keeps its real type, while an object would turn every key into text. And I do not use generics when a type appears only once in the signature. Then nothing is connected, and `unknown` or a concrete type is simpler to read.",
    plain: 'A cloakroom ticket. The attendant does not need to know whether you hand in a coat or an umbrella. But the ticket guarantees that you get back *the same thing* you handed in. That connection is the generic.',
    deep: [
      { t: 'keyof and T[K]', d: '`keyof T` is the union of all field names. `T[K]` is the type of exactly this field. With `status: "open" | "done"`, the key of the Map is this union and not simply `string`.' },
      { t: 'extends is a condition', d: '`<T extends { id: string }>` means: anything, as long as it has an id. The other fields are not lost, which would happen with a plain `{ id: string }`.' },
      { t: 'Let TypeScript infer', d: 'If the caller has to write `groupBy<User, "role">(…)`, the function is awkward. Good generics are invisible at the call.' },
      { t: 'The test question', d: 'Does the type parameter appear at least twice? If not, it connects nothing. `function log<T>(x: T): void` is the same as `log(x: unknown)`.' },
    ],
    code: { title: 'groupBy with exact types', lang: 'ts', src: `export function groupBy<T, K extends keyof T>(items: readonly T[], key: K): Map<T[K], T[]> {
  const groups = new Map<T[K], T[]>();
  for (const item of items) {
    const list = groups.get(item[key]);
    if (list) list.push(item);
    else groups.set(item[key], [item]);
  }
  return groups;
}

interface Task { id: number; status: 'open' | 'done'; owner: string }
const tasks: Task[] = [
  { id: 1, status: 'open', owner: 'Asha' },
  { id: 2, status: 'done', owner: 'Ben' },
  { id: 3, status: 'open', owner: 'Ben' },
];

const byStatus = groupBy(tasks, 'status');         // Map<'open' | 'done', Task[]>
console.log(byStatus.get('open')?.map((t) => t.id)); // [1, 3]

// @ts-expect-error  there is no field "stauts"
groupBy(tasks, 'stauts');` },
    weak: '“function groupBy(items: any[], key: string): any.” It runs, but the caller gets no help, and errors only appear at runtime.',
    strong: 'You say aloud **what is connected with what**, and know when a generic adds nothing.',
    follow: [
      { q: 'Is there something built in?', a: 'Yes, `Map.groupBy` and `Object.groupBy` take a function instead of a field name, and are available in current browsers and Node versions. In a real project I would use those. In an interview I mention them and write my own anyway.' },
      { q: 'What is satisfies good for?', a: 'It checks a value against a type but keeps the more exact inferred type. With `const routes = { home: "/" } satisfies Record<string, string>`, wrong values are found, and `routes.home` is still known, while `routes.hom` is an error.' },
    ],
  },
  {
    id: 'ts-strict-has-holes', icon: '🧀', short: 'strict is on, and undefined gets through',
    q: 'strict is turned on, there is no any and no as. Still, prices[0].amount crashes with undefined. Why does TypeScript allow that, and which other holes do you know?',
    testing: 'Whether you know the **limits of your tool**. “TypeScript guarantees it” is a dangerous sentence.',
    say: "By default, TypeScript assumes that every index access finds something. `prices[0]` has the type `Price`, even if the list is empty. This is a deliberate trade-off, because otherwise every loop would need a check. I can change it with `noUncheckedIndexedAccess`, which is not part of `strict`. Then the type is `Price | undefined`, and I have to handle it. There are other holes: type definitions of libraries can be wrong, a function I pass can throw anything, and an array of a narrower type can be passed as a wider one and then changed. TypeScript finds very many mistakes, but it does not prove that a program is correct. That is why I still need tests, and checks at the border.",
    plain: 'A seat belt saves you in most accidents, but not in all, and it says nothing about the brakes. If you believe you cannot be hurt because of the belt, you drive more dangerously than without it.',
    deep: [
      { t: 'Index access', d: 'It also affects `Record<string, Price>`: every key seems to exist. A `Map` is more honest, because `get` always returns `T | undefined`.' },
      { t: 'Arrays can be widened', d: 'A `Dog[]` may be passed as an `Animal[]`, and the function pushes a cat. With `readonly Animal[]` as the parameter this is impossible.' },
      { t: 'Errors have no type', d: 'What a function throws does not appear in its signature. In `catch (e)`, `e` is `unknown` under `strict`, so check with `instanceof Error`.' },
      { t: 'Optional is not the same as undefined', d: '`{ name?: string }` also accepts `{ name: undefined }`. When you update with a spread, this deletes the old name. `exactOptionalPropertyTypes` separates the two.' },
      { t: 'Turning it on later', d: 'In an old project this gives hundreds of errors. Begin with one package, or only with new code.' },
    ],
    code: { title: 'Close the largest hole', lang: 'ts', src: `// tsconfig.json: "strict": true, "noUncheckedIndexedAccess": true
interface Price { amount: number }

export function firstPrice(prices: readonly Price[]): number {
  const first = prices[0];              // Price | undefined
  if (!first) return 0;                 // the compiler insists on this
  return first.amount;
}

const byCountry: Record<string, Price> = { IN: { amount: 499 } };
export const priceFor = (country: string) =>
  byCountry[country]?.amount ?? firstPrice(Object.values(byCountry));

// A loop does not need the check, because it never leaves the list
export const total = (prices: readonly Price[]) => {
  let sum = 0;
  for (const p of prices) sum += p.amount;
  return sum;
};` },
    weak: '“That cannot happen, because strict is on.” It just happened.',
    strong: 'You know the holes **by name**, know which option closes which one, and still write tests.',
    follow: [
      { q: 'Is the exclamation mark ever acceptable?', a: 'Rarely, if I know something the compiler cannot see, for example an element that is always in my own HTML. I prefer an `if` with a clear error message. It costs one line, and in the log I see at once what was missing.' },
      { q: 'What does the lint tool find that the compiler does not?', a: 'For example a forgotten `await`: `no-floating-promises` from typescript-eslint. It has prevented more real errors for me than most type tricks. It also reports where `any` spreads through the code.' },
    ],
  },
  {
    id: 'ts-frontend-backend-drift', icon: '🔗', short: 'Backend renamed a field, frontend broke',
    q: 'The backend renamed total to totalAmount. Both projects use TypeScript, both compiled, and the page showed NaN. How do you prevent this in the future?',
    testing: 'Whether you see that two hand-written types are **two opinions**, and know the options with their price.',
    say: "Both sides had written their own type, and nobody compared them. So there must be one source. If frontend and backend are in one repository and both use TypeScript, I share the schemas or use something like tRPC. A renamed field is then a compile error in the frontend within seconds. If the API also has other users, or the backend is in another language, I use an OpenAPI description, generate the client from it, and let CI fail on breaking changes. But one thing remains in any case: both are never released at the same moment. So I do not rename at all. I add the new field, keep the old one for a while, and remove it when nobody uses it.",
    plain: 'Two people each draw their own map of the same village. As long as nothing changes, both work. When a road is closed, only one corrects their map. You need one map that both look at. And you announce the closure before you close the road.',
    deep: [
      { t: 'Same repository, TypeScript on both sides', d: 'A shared package with schemas, or tRPC. Fast and convenient, but it ties both sides closely together. Not for public APIs.' },
      { t: 'OpenAPI or GraphQL', d: 'A contract independent of the language. The client is generated and never written by hand. A tool such as `oasdiff` compares old and new in CI and blocks breaking changes.' },
      { t: 'Expand, then contract', d: 'Release 1: send both fields. Then the frontend changes over. When the logs show no more use, release 2 removes the old field.' },
      { t: 'What counts as breaking', d: 'Removing or renaming a field, making an optional one required in the request, making a required one nullable in the answer, or a new value in an enum that old clients do not know.' },
    ],
    table: { head: ['Way', 'Good for', 'Price'], rows: [
      ['Shared package / tRPC', 'One team, one repository', 'Only TypeScript, closely coupled'],
      ['OpenAPI + generated client', 'Several teams or languages', 'One more step in the build'],
      ['GraphQL + codegen', 'Many different clients', 'Its own server and new problems'],
      ['Writing types by hand', 'A prototype', 'They drift apart, unnoticed'],
    ] },
    code: { title: 'One schema, used by both sides', lang: 'ts', src: `import { z } from 'zod';

// packages/contract/order.ts: imported by server and browser
export const Order = z.object({
  id: z.string(),
  totalAmount: z.number().int(),
  /** @deprecated use totalAmount. Remove when the logs show no old clients. */
  total: z.number().int(),
});
export type Order = z.infer<typeof Order>;

// Server: a missing or renamed field does not compile
export function toResponse(row: { id: string; total_cents: number }): Order {
  return { id: row.id, totalAmount: row.total_cents, total: row.total_cents };
}

// Browser: checks the answer against the same schema
export async function loadOrder(id: string): Promise<Order> {
  const res = await fetch(\`/api/orders/\${encodeURIComponent(id)}\`);
  if (!res.ok) throw new Error(\`order answered \${res.status}\`);
  return Order.parse(await res.json());
}` },
    weak: '“The backend team has to tell us when they change something.” They did not do it on purpose this time either.',
    strong: '**One contract**, checked by machine, plus changes that old clients survive.',
    follow: [
      { q: 'How do you know that nobody uses the old field any more?', a: 'With a normal JSON API, the server does not see which fields are read. I look at the versions of the clients instead: web tabs disappear within days, mobile apps stay for months. With GraphQL, I can measure the use of each field directly.' },
      { q: 'Would you use the database types directly for the API?', a: 'No. Then every column is public automatically, including `password_hash` one day, and the database can no longer change without breaking clients. I translate explicitly, as in `toResponse`.' },
    ],
  },
];
