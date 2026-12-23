/* React track, deep-dive lessons. `after` = id of the lesson this one follows. */
const P = (id, label, kind) => ({ id, label, kind });

export const REACT_MORE = [
  {
    id: 'forms-validation', after: 'refs-forms', cat: 'hooks', icon: '✅', title: 'Forms & Validation in Depth',
    tagline: 'When to complain, what to say, and who has the final word.',
    covers: ['Forms & Validation', 'Schema validation', 'Accessible errors'], lab: 'formTiming',
    definition: '**Form validation** checks input against rules and tells the user how to fix it. It happens in three layers: the **browser** (HTML attributes), **your JavaScript** (friendly, immediate feedback) and the **server** (the only layer you can trust).',
    realWorld: { title: 'a checkout that shouted too early', text: 'A shop validated the card number on every key press, so the field turned red after the first digit. Shoppers thought the card was refused. Changing to "check when the field loses focus, then update live while they correct it" removed the confusion without changing a single rule.' },
    problem: 'You need a sign-up form with a dozen rules. If you complain on the first keystroke you annoy people. If you wait for submit, they get eight errors at once. And whatever you do in the browser, an attacker can skip it.',
    sim: { sims: [
      { label: 'When to show an error',
        code: "const error = validate(values).email;\nconst show = touched.email || submitted;\n\n<input\n  onChange={update}\n  onBlur={() => touch('email')}\n  aria-invalid={show && !!error}\n/>\n{show && error && <p role=\"alert\">{error}</p>}",
        panels: [P('f', 'Email field', 'list'), P('s', 'State', 'log')],
        steps: [
          { l: 1, say: 'The user types `as`. The value is invalid, and we already know it, but they are not finished.', set: { f: ['as|'], s: ['error: "Enter a valid email"', 'touched: false'] } },
          { l: 2, say: '`show` is false, so nothing is displayed. **Computing** an error and **showing** it are two different things.', set: { f: ['as|', '~(no message)'] } },
          { l: 6, say: 'They leave the field. `onBlur` marks it as touched.', set: { s: ['error: "Enter a valid email"', '!touched: true'] } },
          { l: [7, 9], say: 'Now the message appears, and `aria-invalid` tells screen readers.', set: { f: ['as', '!⚠ Enter a valid email'] } },
          { l: 5, say: 'They return and correct it. The error updates **live** from now on, and disappears the moment the value is valid. Reward early, punish late.', set: { f: ['asha@x.in|', '!✓'], s: ['error: none', 'touched: true'] } },
        ] },
      { label: 'Submit and server errors',
        code: "async function onSubmit(e) {\n  e.preventDefault();\n  const r = Schema.safeParse(values);\n  if (!r.success) return showAll(r.error);\n  setBusy(true);\n  const res = await api.signup(r.data);\n  if (res.status === 409) setErrors({ email: 'Already registered' });\n  setBusy(false);\n}",
        panels: [P('f', 'Form', 'list'), P('n', 'Network', 'log')],
        steps: [
          { l: [3, 4], say: 'All rules live in one **schema**. If it fails, show every error and move focus to the first bad field.', set: { f: ['name ✓', '!password ⚠ 8+ characters'], n: [] } },
          { l: 5, say: 'When valid, disable the button. Otherwise a double click creates two accounts.', set: { f: ['name ✓', 'password ✓', '!button: Saving…'], n: ['POST /signup'] } },
          { l: 6, say: 'The server validates **again** with the same schema, then checks things that only it can know.', set: { n: ['POST /signup', '!409 email exists'] } },
          { l: 7, say: 'Put the server\'s answer beside the right field. Do not clear the form.', set: { f: ['name ✓', '!email ⚠ Already registered', 'button: Sign up'] } },
        ] },
    ] },
    idea: [
      'Keep four pieces of state apart: **values**, **errors**, **touched** and **submitting**. Errors do not need `useState`: calculate them from the values during render, so they can never be out of date.',
      'The timing that works for most people: validate a field when it **loses focus**, then **live** while it has an error, and everything on **submit**. Prefer an enabled submit button that explains what is wrong over a disabled one that says nothing.',
      'Write the rules once in a **schema** (Zod, Valibot, Yup). It gives you validation, error messages and a TypeScript type, and the same file can run on the server. Rules about two fields, such as "passwords match", go on the object, with the error attached to one field.',
      'For large forms, `useState` per keystroke re-renders the whole form. **React Hook Form** registers uncontrolled inputs and re-renders only what changed. In React 19 a small form may need no library: `<form action={fn}>` with `useActionState` gives you the pending state and the returned errors.',
      'Accessibility is part of validation. Connect each `<label>`, set `aria-invalid`, link the message with `aria-describedby`, announce it with `role="alert"`, and never use colour alone.',
    ],
    remember: ['Compute always, show when touched.', 'One schema, used on both sides.', 'Client validation = UX. Server validation = security.', 'Disable the button while submitting.'],
    pitfalls: ['Copying errors into state with `useEffect`: an extra render and out-of-date messages.', 'Email regexes that reject valid addresses. Check for `x@y` and send a confirmation mail.', 'Using a placeholder as the label: it disappears while typing.', 'Clearing the form when the server returns an error.'],
    code: { title: 'React Hook Form with a shared Zod schema', lang: 'tsx', src: `// shared/signup.ts   (imported by the browser AND the server)
export const Signup = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email'),
  password: z.string().min(8, 'Use at least 8 characters'),
  confirm: z.string(),
}).refine((v) => v.password === v.confirm, { message: 'Passwords do not match', path: ['confirm'] });
export type Signup = z.infer<typeof Signup>;

// SignupForm.tsx
export function SignupForm() {
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } =
    useForm<Signup>({ resolver: zodResolver(Signup), mode: 'onTouched' });  // blur first, then live

  const onSubmit = handleSubmit(async (data) => {
    const res = await fetch('/api/signup', { method: 'POST', body: JSON.stringify(data) });
    if (res.status === 409) setError('email', { message: 'Already registered' }, { shouldFocus: true });
  });

  return (
    <form onSubmit={onSubmit} noValidate>
      <label htmlFor="email">Email</label>
      <input id="email" type="email" autoComplete="email" {...register('email')}
             aria-invalid={!!errors.email} aria-describedby="email-err" />
      <p id="email-err" role="alert">{errors.email?.message}</p>
      {/* password and confirm look the same */}
      <button disabled={isSubmitting}>{isSubmitting ? 'Creating…' : 'Create account'}</button>
    </form>
  );
}` },
    interview: [
      { q: 'If the client validates, why validate on the server too?', a: 'Client code runs on the user\'s machine. Anyone can edit it or call the API directly with curl. Only the server can enforce rules, and only it can check facts such as whether an email is already taken.' },
      { q: 'Why does React Hook Form perform better on large forms?', a: 'It keeps values in uncontrolled inputs through refs and subscribes components to only the state they read, so typing in one field does not re-render the whole form.' },
      { q: 'How do you make form errors accessible?', a: 'A real label, `aria-invalid` on the field, `aria-describedby` pointing to the message, `role="alert"` or a live region so it is announced, focus moved to the first error on submit, and text as well as colour.' },
    ],
    quiz: { q: 'Where should the error text for a field normally come from?', options: ['A useEffect that watches the value', 'A calculation from the current values during render', 'A global variable', 'The placeholder'], answer: 1, why: 'Errors are derived data. Computing them during render keeps them in step with the values.' },
  },

  {
    id: 'api-integration', after: 'tanstack-query', cat: 'data', icon: '🔌', title: 'API Integration: Loading, Errors, Races & Aborts',
    tagline: 'Fetching takes one line. Doing it correctly takes the other twenty.',
    covers: ['API Integration', 'Race conditions & AbortController', 'Server State vs Client State'], lab: 'race',
    definition: '**API integration** connects components to a backend. Every request has more than one outcome: *loading*, *success*, *empty*, *error* and *out of date*. **Server state** (owned by the backend, shared, can go stale) needs different treatment from **client state** (owned by this tab, such as an open menu).',
    realWorld: { title: 'the search box that lied', text: 'A user types "re" and then "react". The reply for "react" arrives in 80 ms. The slower reply for "re" arrives at 400 ms and overwrites it. The box says "react" and the list shows results for "re". It never happens on a fast office network, so it reaches production.' },
    problem: 'Your `useEffect` with `fetch` works in the demo. In production it shows old results, warns twice in development, displays "0 results" before loading finishes, and treats a 500 as success. Why?',
    sim: { sims: [
      { label: 'The race',
        code: "useEffect(() => {\n  fetch(`/api/search?q=${q}`)\n    .then((r) => r.json())\n    .then(setResults);\n}, [q]);",
        panels: [P('net', 'In flight', 'queue'), P('ui', 'Screen', 'list')],
        steps: [
          { l: 2, say: 'The user types `re`. Request 1 starts. It is a broad search, so it is slow.', set: { net: ['#1 q=re'], ui: ['box: re'] } },
          { l: 5, say: '`q` changes to `react`. The effect runs again and request 2 starts. Request 1 is **still running**.', set: { net: ['#1 q=re', '!#2 q=react'], ui: ['box: react'] } },
          { l: 4, say: 'Request 2 is fast and arrives first. The screen is correct.', set: { net: ['#1 q=re'], ui: ['box: react', '✓ results for react'] } },
          { l: 4, say: 'Request 1 arrives late and calls `setResults` too. The screen is now **wrong**, and stays wrong.', set: { net: [], ui: ['box: react', '!✗ results for re'] } },
        ] },
      { label: 'Fixed with abort',
        code: "useEffect(() => {\n  const ac = new AbortController();\n  fetch(url, { signal: ac.signal })\n    .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })\n    .then(setResults)\n    .catch((e) => { if (e.name !== 'AbortError') setError(e); });\n  return () => ac.abort();\n}, [url]);",
        panels: [P('net', 'In flight', 'queue'), P('ui', 'Screen', 'list')],
        steps: [
          { l: [2, 3], say: 'Each request gets its own `AbortController`.', set: { net: ['#1 q=re'], ui: ['box: re'] } },
          { l: 7, say: 'Before the effect runs again, React calls the **cleanup** of the old one, which aborts request 1.', set: { net: ['~#1 aborted', '!#2 q=react'], ui: ['box: react'] } },
          { l: 6, say: 'The aborted fetch rejects with an `AbortError`. It is not a real failure, so we ignore it.', set: { net: ['#2 q=react'] } },
          { l: [4, 5], say: 'Only request 2 can update the screen. Note `r.ok`: `fetch` rejects on network failure, **not** on 404 or 500.', set: { net: [], ui: ['box: react', '!✓ results for react'] } },
        ] },
      { label: 'Server vs client state',
        code: "// client state: this tab owns it\nconst [open, setOpen] = useState(false);\n\n// server state: a cached copy of someone else's data\nconst { data } = useQuery({\n  queryKey: ['cart'], queryFn: getCart });",
        panels: [P('c', 'Client state', 'list'), P('s', 'Server state', 'list')],
        steps: [
          { l: 2, say: '**Client state**: synchronous, always correct, gone on refresh. Menu open, selected tab, draft text.', set: { c: ['menu open', 'draft text', 'theme'] } },
          { l: [5, 6], say: '**Server state**: you hold a *copy*. Another tab, another user or a job may change the original at any time.', set: { s: ['cart', 'orders', 'profile'] } },
          { l: 6, say: 'So it needs answers client state never does: how old is it, who else is loading it, when to refresh, what to do on failure. This is what TanStack Query does, and why copying it into Redux by hand is so much work.', set: { s: ['cart · fresh 30 s', 'orders · refetching', 'profile · retry 2 of 3'] } },
        ] },
    ] },
    idea: [
      '**Model the states, not three booleans.** `isLoading`, `isError` and `data` as separate `useState` values allow impossible combinations. Use one value, `{ status: "loading" | "error" | "success", … }`, or a library that does it. Then handle all of them, including **empty**, which needs its own message.',
      '**Put the network in one place.** A small client function adds the base URL, headers, timeout and error conversion. Components call `getOrders()`, not `fetch("/api/…")`. Change the token logic once and every call follows.',
      '**Retry with care.** Retry network errors, 429 and 5xx with exponential backoff and jitter. Do not retry 400, 401, 403 or 404: the answer will not change. Retry a `POST` only if the server accepts an idempotency key.',
      '**Optimistic updates** show the result before the server confirms: save the old value, update the screen, send the request, and roll back on failure. Good for likes and toggles; not for payments.',
      'In development, Strict Mode mounts every component **twice**, so an effect fetches twice. This is deliberate: it reveals missing cleanup. The fix is the cleanup, not removing Strict Mode.',
    ],
    remember: ['Every request: loading, error, empty, success.', '`fetch` does not reject on 4xx or 5xx: check `res.ok`.', 'Abort the old request in the cleanup.', 'Server state is a cache, not your data.'],
    pitfalls: ['Making the effect callback itself `async`: it returns a promise instead of a cleanup function.', 'Showing "No results" while still loading.', 'Copying query data into `useState`, after which it never updates.', 'Putting an API secret in front-end code: anyone can read it.'],
    code: { title: 'An API client and a race-safe hook', lang: 'tsx', src: `// api.ts
export class ApiError extends Error {
  constructor(public status: number, public body: unknown) { super(\`HTTP \${status}\`); }
}
export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const timeout = AbortSignal.timeout(10_000);
  const res = await fetch(\`/api\${path}\`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init.headers },
    signal: init.signal ? AbortSignal.any([init.signal, timeout]) : timeout,
  });
  const body = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, body);
  return body as T;
}

// useSearch.ts : cancellation, caching and dedupe come from the library
export function useSearch(q: string) {
  const term = useDebouncedValue(q, 250);
  return useQuery({
    queryKey: ['search', term],
    queryFn: ({ signal }) => api<Hit[]>(\`/search?q=\${encodeURIComponent(term)}\`, { signal }),
    enabled: term.length > 1,
    retry: (n, e) => n < 3 && !(e instanceof ApiError && e.status < 500),
  });
}

function Results({ q }: { q: string }) {
  const { data, isPending, isError, refetch } = useSearch(q);
  if (q.length < 2) return <p>Type at least two letters.</p>;
  if (isPending) return <Skeleton />;
  if (isError) return <p role="alert">Search failed. <button onClick={() => refetch()}>Retry</button></p>;
  if (data.length === 0) return <p>Nothing matches “{q}”.</p>;
  return <ul>{data.map((h) => <li key={h.id}>{h.title}</li>)}</ul>;
}` },
    interview: [
      { q: 'How do you prevent a race condition when fetching in useEffect?', a: 'Return a cleanup that aborts the request with `AbortController`, or sets an `ignore` flag so that late responses are dropped. Data libraries solve it by keying the cache on the query.' },
      { q: 'What is the difference between server state and client state?', a: 'Client state is owned by the UI and always current. Server state is a snapshot of remote data that others can change, so it needs caching, revalidation, deduplication and error handling. Keep them in different tools.' },
      { q: 'Why is my effect called twice in development?', a: 'React Strict Mode mounts, unmounts and mounts again to check that cleanup works. It does not happen in production. If it causes a bug, the effect is missing its cleanup.' },
    ],
    quiz: { q: 'The server replies with status 500. What does `await fetch(url)` do?', options: ['Throws an error', 'Resolves normally, with res.ok === false', 'Retries automatically', 'Returns null'], answer: 1, why: 'fetch only rejects on network failure or abort. HTTP errors must be checked with res.ok.' },
  },

  {
    id: 'component-libraries', after: 'composition-hoc', cat: 'arch', icon: '🎨', title: 'Component Libraries & Design Systems',
    tagline: 'Buy the hard behaviour. Own the look.',
    covers: ['Component Libraries', 'Headless vs styled', 'Design tokens'],
    definition: 'A **component library** is a set of ready-made UI building blocks. **Styled** libraries (MUI, Ant Design, Chakra) come with a look. **Headless** libraries (Radix, React Aria, Headless UI) give behaviour and accessibility with no styles. A **design system** adds the rules and **tokens** (named colours, spacing, type) that keep products consistent.',
    realWorld: { title: 'the home-made dropdown', text: 'A team built a dropdown in an afternoon. Then came requests: arrow keys, type-to-select, Escape to close, focus return, opening upwards near the screen edge, screen readers, scrolling on touch devices. Two months later it was replaced with a headless one in a day, with their own styling on top.' },
    problem: 'You need modals, comboboxes and date pickers by Friday, matching the brand, and usable with a keyboard. Build them, or install a library and spend a month overriding its CSS?',
    sim: { sims: [
      { label: 'What a real Dialog must do',
        code: '<Dialog.Root>\n  <Dialog.Trigger>Delete</Dialog.Trigger>\n  <Dialog.Portal>\n    <Dialog.Overlay className="overlay" />\n    <Dialog.Content className="card">\n      <Dialog.Title>Delete file?</Dialog.Title>\n      <Dialog.Close>Cancel</Dialog.Close>\n    </Dialog.Content>\n  </Dialog.Portal>\n</Dialog.Root>',
        panels: [P('y', 'You write', 'list'), P('lib', 'The headless library does', 'log')],
        steps: [
          { l: 2, say: 'The user presses Enter on the trigger.', set: { y: ['button text'], lib: ['aria-haspopup, aria-expanded'] } },
          { l: 3, say: 'The dialog renders through a **portal** at the end of `<body>`, so a parent\'s `overflow: hidden` or `z-index` cannot cut it off.', set: { lib: ['aria-haspopup, aria-expanded', '!portal to body'] } },
          { l: 5, say: 'Focus moves inside and is **trapped**: Tab cycles in the dialog and the page behind cannot be reached or scrolled.', set: { y: ['button text', '!.card styles'], lib: ['portal to body', '!focus trap + scroll lock'] } },
          { l: 6, say: 'The title is linked with `aria-labelledby`, so a screen reader says "Delete file? dialog".', set: { lib: ['portal to body', 'focus trap + scroll lock', '!role=dialog + label'] } },
          { l: 7, say: 'Escape or Cancel closes it, and focus **returns to the Delete button**. You wrote markup and styles only.', set: { lib: ['portal to body', 'focus trap + scroll lock', 'role=dialog + label', '!Escape + focus return'] } },
        ] },
      { label: 'Tokens and theming',
        code: ":root        { --color-primary: #2563eb; --radius: 8px; }\n[data-theme=dark] { --color-primary: #60a5fa; }\n\n.btn { background: var(--color-primary);\n       border-radius: var(--radius); }",
        panels: [P('t', 'Tokens', 'list'), P('c', 'Components', 'queue')],
        steps: [
          { l: 1, say: 'A **token** names a decision, not a value: "primary", not "#2563eb".', set: { t: ['primary = #2563eb', 'radius = 8px'] } },
          { l: 4, say: 'Components refer only to tokens.', set: { c: ['Button', 'Badge', 'Link', 'Tabs'] } },
          { l: 2, say: 'Dark mode or a rebrand changes the token once, and everything follows, with no React re-render.', set: { t: ['!primary = #60a5fa', 'radius = 8px'], c: ['!Button', '!Badge', '!Link', '!Tabs'] } },
        ] },
    ] },
    idea: [
      '**Three families.** *Styled* (MUI, Ant, Mantine): fastest start, good for internal tools, harder to make unique. *Headless* (Radix, React Aria, Base UI): you style, they handle keyboard, focus and ARIA. *Copy-in* (shadcn/ui): the source is placed in your repository, so you own it and also maintain it.',
      'Choose with a checklist: keyboard and screen-reader quality, how you override styles, bundle cost of one component, TypeScript types, support for your React version and Server Components, release activity, and licence.',
      '**Wrap, do not scatter.** Import the library in one folder (`ui/Button.tsx`) and use *your* `Button` everywhere. You get one place for defaults, tokens and a future migration, and a smaller API: your design has three button variants, so expose three.',
      'Design a good component API: pass native attributes through (`...props`), forward the ref, prefer `variant="danger"` to `isRed`, and accept `children` rather than ten label props. Support both controlled (`open`) and uncontrolled (`defaultOpen`) use.',
      'Document it in **Storybook**, with a story for each state (loading, error, long text, right-to-left). Stories also drive visual regression and accessibility tests.',
    ],
    remember: ['Styled = speed. Headless = control. Copy-in = ownership.', 'Use tokens, not raw values.', 'Wrap third-party components once.', 'Never hand-build comboboxes and dialogs without a strong reason.'],
    pitfalls: ['Fighting a styled library with `!important` everywhere: it was the wrong choice.', 'A generic component with 40 props for every special case. Compose instead.', 'Importing the whole library or icon set instead of single modules.', 'Using `<div onClick>` as a button: no focus, no Enter key, no role.'],
    code: { title: 'Your own Button and Modal on top of a headless library', lang: 'tsx', src: `// ui/Button.tsx
import { cva, type VariantProps } from 'class-variance-authority';

const button = cva('btn', {
  variants: {
    variant: { primary: 'btn-primary', ghost: 'btn-ghost', danger: 'btn-danger' },
    size: { sm: 'btn-sm', md: 'btn-md' },
  },
  defaultVariants: { variant: 'primary', size: 'md' },
});

type Props = React.ComponentProps<'button'> & VariantProps<typeof button> & { loading?: boolean };

export function Button({ variant, size, loading, className, children, ...rest }: Props) {
  return (
    <button type="button" {...rest} disabled={rest.disabled || loading} aria-busy={loading}
            className={button({ variant, size, className })}>
      {loading ? <Spinner /> : children}
    </button>
  );
}

// ui/Modal.tsx  - the only file that knows about Radix
import * as D from '@radix-ui/react-dialog';
export function Modal({ trigger, title, children, ...root }: ModalProps) {
  return (
    <D.Root {...root}>
      <D.Trigger asChild>{trigger}</D.Trigger>
      <D.Portal>
        <D.Overlay className="overlay" />
        <D.Content className="card"><D.Title>{title}</D.Title>{children}</D.Content>
      </D.Portal>
    </D.Root>
  );
}` },
    interview: [
      { q: 'What is a headless component library?', a: 'One that provides state, keyboard handling, focus management and ARIA attributes, but no styling. You bring the look. Radix Primitives and React Aria are examples.' },
      { q: 'How would you choose a component library?', a: 'Start from the constraints: is the brand custom or is it an internal tool? Then compare accessibility, styling approach, bundle size, maintenance, types and Server Component support, and build one difficult component (a combobox) as a trial.' },
      { q: 'What are design tokens?', a: 'Named design decisions such as colour, spacing and font size, stored in one place and usually exposed as CSS variables. Components refer to tokens, so themes and rebrands do not touch component code.' },
    ],
    quiz: { q: 'You need a fully custom look but correct keyboard and screen-reader behaviour. Which kind fits best?', options: ['A styled library with overrides', 'A headless library', 'A CSS reset', 'Divs with onClick'], answer: 1, why: 'Headless libraries solve behaviour and accessibility and leave all styling to you.' },
  },

  {
    id: 'performance', after: 'lazy-suspense', cat: 'arch', icon: '🚀', title: 'React Performance Optimization',
    tagline: 'Find the slow render, then fix the structure before you add memo.',
    covers: ['Performance Optimization', 'React Profiler', 'List virtualisation'], lab: 'virtual',
    definition: '**React performance optimization** reduces wasted work in three places: **rendering** (too many components run), the **DOM** (too many nodes) and **loading** (too much JavaScript). The **Profiler** shows which components rendered, for how long, and why.',
    realWorld: { title: 'typing in a slow admin table', text: 'Each letter in a filter box took 300 ms. The team wrapped everything in `memo` with little effect. The Profiler showed the reason: 5,000 table rows re-rendered on each key press. Drawing only the 20 visible rows brought it to about 8 ms, and most of the `memo` calls were removed.' },
    problem: 'The app feels slow, and somebody proposes `useMemo` everywhere. How do you find what is really slow, and which fix gives the largest gain?',
    sim: { sims: [
      { label: 'Move state down',
        code: "function Page() {\n  const [text, setText] = useState('');\n  return <>\n    <input value={text} onChange={…} />\n    <HugeTable />\n  </>;\n}\n\n// better\nfunction SearchBox() { const [text, setText] = useState(''); … }\nfunction Page() { return <><SearchBox /><HugeTable /></>; }",
        panels: [P('r', 'Rendered on each key press', 'queue'), P('t', 'Time', 'log')],
        steps: [
          { l: 2, say: 'The state for the input lives in `Page`.', set: { r: ['Page'] } },
          { l: 5, say: 'One key press re-renders `Page` and **every child**, including the table, which does not use the text at all.', set: { r: ['!Page', '!input', '!HugeTable'], t: ['180 ms'] } },
          { l: 10, say: 'Move the state into the component that uses it.', set: { r: ['!SearchBox', '~Page', '~HugeTable'], t: ['180 ms', '!1 ms'] } },
          { l: 11, say: 'No `memo` and no dependency arrays. The table is not re-rendered because nothing above it changed.', set: { t: ['~180 ms', '1 ms'] } },
        ] },
      { label: 'Virtualise long lists',
        code: 'const v = useVirtualizer({\n  count: rows.length,        // 10 000\n  getScrollElement: () => ref.current,\n  estimateSize: () => 36,\n});\nv.getVirtualItems().map((i) => <Row key={i.key} … />)',
        panels: [P('dom', 'Rows in the DOM', 'queue'), P('m', 'Cost', 'log')],
        steps: [
          { l: 2, say: 'Rendering 10,000 rows creates 10,000 or more DOM nodes. Layout and memory suffer even if React is quick.', set: { dom: ['row 1', 'row 2', 'row 3', '…', 'row 10 000'], m: ['10 000 rows'] } },
          { l: 6, say: 'The window shows about 20. Create only those, plus a few extra (overscan).', set: { dom: ['!row 1', '!row 2', '!…', '!row 24'], m: ['~10 000 rows', '!24 rows'] } },
          { l: 4, say: 'A tall empty container keeps the scrollbar honest. As the user scrolls, rows leaving at the top are replaced by rows entering at the bottom.', set: { dom: ['!row 501', '!row 502', '!…', '!row 524'] } },
        ] },
      { label: 'Keep typing responsive',
        code: "const [text, setText] = useState('');\nconst deferred = useDeferredValue(text);\nconst list = useMemo(() => filter(items, deferred), [deferred]);\n\n<input value={text} … />\n<Results list={list} dim={text !== deferred} />",
        panels: [P('u', 'Urgent', 'list'), P('b', 'Background', 'list')],
        steps: [
          { l: [1, 5], say: 'The user types `r`. The input updates at once: this is the **urgent** render.', set: { u: ['!input: r'], b: ['results for ""'] } },
          { l: 2, say: 'The deferred value follows in a second, **interruptible** render.', set: { u: ['input: r'], b: ['!filtering "r"…'] } },
          { l: 2, say: 'They type `e` before it is finished. React **abandons** the background work and starts again with the newer text.', set: { u: ['!input: re'], b: ['~filtering "r" dropped', '!filtering "re"…'] } },
          { l: 6, say: 'Results appear when ready. The work did not become smaller, but it no longer blocks the keyboard.', set: { u: ['input: re'], b: ['!results for "re"'] } },
        ] },
    ] },
    idea: [
      '**Measure first**, in a production-like build. The Profiler tab records an interaction: look for tall bars (slow components) and for many small bars that should not be there at all. "Why did this render?" names the prop, state or context that changed. For typing or clicking delays, also check the browser\'s Performance panel, because the cause may be layout or your own code, not React.',
      '**Fix structure before adding memo.** Move state down to where it is used. Pass slow parts as `children`, so that they are created by a parent that did not re-render. Split a context that changes often from one that rarely does.',
      '**Then reduce the work.** Virtualise lists longer than a few hundred rows, paginate, and compute heavy things once with `useMemo`. Use `memo` for components that are expensive *and* often receive the same props. It works only if object and function props have stable references.',
      '**Then change priorities.** `useTransition` and `useDeferredValue` let React handle the key press first and the expensive list afterwards. They do not make the work smaller, so a single component that blocks for 300 ms still blocks.',
      'The **React Compiler** (stable since October 2025) adds memoisation automatically at build time, for code that follows the Rules of React. It removes most hand-written `useMemo` and `useCallback`. It does not fix 10,000 DOM nodes, a badly placed state or a 2 MB bundle.',
    ],
    remember: ['Profile → structure → less work → priorities → memo.', 'A parent render renders all children by default.', 'Virtualise long lists.', 'A render is not a DOM update: many re-renders are harmless.'],
    pitfalls: ['`memo` on a component that receives `onClick={() => …}` or `style={{…}}`: the props are new on each render.', 'Profiling the development build and trusting the absolute numbers.', 'Defining a component inside another component: it is remounted and loses its state on every render.', 'Using the array index as key in a list that is sorted or filtered.'],
    code: { title: 'Three structural fixes', lang: 'tsx', src: `// 1. children are created by the parent, so ColorPicker's state does not re-render them
function ColorPicker({ children }: { children: React.ReactNode }) {
  const [color, setColor] = useState('#2563eb');
  return <div style={{ color }}><input type="color" value={color} onChange={(e) => setColor(e.target.value)} />{children}</div>;
}
<ColorPicker><ExpensiveTree /></ColorPicker>

// 2. virtualised list
function Rows({ rows }: { rows: Row[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const v = useVirtualizer({ count: rows.length, getScrollElement: () => ref.current, estimateSize: () => 36, overscan: 6 });
  return (
    <div ref={ref} style={{ height: 480, overflow: 'auto' }}>
      <div style={{ height: v.getTotalSize(), position: 'relative' }}>
        {v.getVirtualItems().map((i) => (
          <div key={rows[i.index].id} style={{ position: 'absolute', top: 0, transform: \`translateY(\${i.start}px)\`, height: i.size }}>
            {rows[i.index].name}
          </div>
        ))}
      </div>
    </div>
  );
}

// 3. keep the click instant and render the heavy tab in the background
const [isPending, startTransition] = useTransition();
<button onClick={() => startTransition(() => setTab('reports'))} aria-busy={isPending}>Reports</button>` },
    interview: [
      { q: 'A React page is slow. What do you do?', a: 'Reproduce it and record it with the Profiler and the browser Performance panel. Decide whether the cost is rendering, DOM size, JavaScript loading or the network. Then fix the biggest part: move state, virtualise, split code or memoise. Measure again.' },
      { q: 'When does React.memo not help?', a: 'When props change on every render (inline objects or functions), when the component is cheap, when its own state or a context it reads changes, or when `children` are passed as new elements each time.' },
      { q: 'What is the difference between debounce and useDeferredValue?', a: 'Debounce waits a fixed time before starting any work and is right for limiting network requests. `useDeferredValue` has no fixed delay: React starts at once in the background and drops the work if a newer value arrives, so it adapts to the speed of the device.' },
    ],
    quiz: { q: 'Typing in an input re-renders a huge, unrelated table. What is the best first fix?', options: ['Wrap everything in useMemo', 'Move the input state into its own small component', 'Use a class component', 'Increase the debounce to 2 seconds'], answer: 1, why: 'If the state lives below the table\'s parent, the table is never asked to render.' },
  },
];
