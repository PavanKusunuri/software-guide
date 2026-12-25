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

  {
    id: 'class-components', after: 'useeffect', cat: 'core', icon: '🏛️', title: 'Class Components & Lifecycle Methods',
    tagline: 'Mount, update, unmount: the methods, their order, and the hook that replaces each one.',
    covers: ['Class Components', 'Lifecycle Methods', 'Class vs Functional Components', 'setState'],
    definition: 'A **class component** extends `React.Component`, keeps its state in `this.state` and returns JSX from `render()`. **Lifecycle methods** are functions with fixed names that React calls at set moments: when the component **mounts** (enters the page), **updates** and **unmounts** (leaves the page).',
    realWorld: { title: 'the 2018 admin panel', text: 'You join a company whose admin panel has 300 class components. Nobody will pay for a rewrite. Your first bug: a chat screen shows messages from the previous room. The cause is a subscription opened in `componentDidMount` and never renewed in `componentDidUpdate` when `roomId` changes. You cannot fix it if you only know hooks.' },
    problem: 'The interviewer says "explain the React lifecycle". Do you list method names, or can you say which ones run on the first render, which run when a prop changes, in what order, and which hook does the same job today?',
    sim: { sims: [
      { label: 'Mount',
        code: "class Room extends React.Component {\n  constructor(props) {\n    super(props);\n    this.state = { messages: [] };\n  }\n  render() { return <List items={this.state.messages} />; }\n  componentDidMount() { this.connect(this.props.id); }\n}",
        panels: [P('order', 'Call order', 'log'), P('dom', 'Page', 'list'), P('phase', 'Phase', 'list')],
        steps: [
          { l: [2, 3], say: 'React creates the instance. `super(props)` must come first, or `this` cannot be used.', set: { order: ['1. constructor'], dom: ['~(nothing yet)'], phase: ['render phase'] } },
          { l: 4, say: 'The constructor is the only place where you assign `this.state` directly. No requests or subscriptions here.', set: { order: ['1. constructor'] } },
          { l: 6, say: '`render()` returns the description of the UI. It must be **pure**: no requests, no `setState`.', set: { order: ['1. constructor', '!2. render'] } },
          { l: 6, say: 'React writes the result into the real DOM. This is the **commit phase**.', set: { dom: ['!<ul></ul>'], phase: ['!commit phase'] } },
          { l: 7, say: '`componentDidMount` runs **once**, after the DOM exists. This is the place for requests, subscriptions and timers.', set: { order: ['1. constructor', '2. render', '!3. componentDidMount'], phase: ['commit phase'] } },
        ] },
      { label: 'Update',
        code: "shouldComponentUpdate(nextProps, nextState) {\n  return nextProps.id !== this.props.id\n      || nextState !== this.state;\n}\nrender() { /* new UI */ }\ncomponentDidUpdate(prevProps) {\n  if (prevProps.id !== this.props.id) {\n    this.disconnect();\n    this.connect(this.props.id);\n  }\n}",
        panels: [P('why', 'What changed', 'list'), P('order', 'Call order', 'log'), P('net', 'Connection', 'list')],
        steps: [
          { say: 'An update starts for three reasons: new props, `setState`, or a parent that re-rendered.', set: { why: ['!props.id: a → b'], order: [], net: ['room a'] } },
          { l: [1, 2, 3], say: '`shouldComponentUpdate` may answer `false` and stop here. `React.PureComponent` does this for you with a shallow comparison.', set: { order: ['1. shouldComponentUpdate → true'] } },
          { l: 5, say: '`render` runs with the new props and React updates the DOM.', set: { order: ['1. shouldComponentUpdate → true', '!2. render'] } },
          { l: [6, 7], say: '`componentDidUpdate` receives the **previous** props. Compare before doing anything, or a `setState` here loops forever.', set: { order: ['1. shouldComponentUpdate → true', '2. render', '!3. componentDidUpdate'] } },
          { l: [8, 9], say: 'The room changed, so close the old connection and open the new one. Forgetting this is the chat bug from the example.', set: { net: ['~room a (closed)', '!room b'] } },
        ] },
      { label: 'Unmount, and hooks',
        code: "// class\ncomponentWillUnmount() { this.disconnect(); }\n\n// function: all three moments in one place\nuseEffect(() => {\n  const c = connect(id);     // mount, and after id changed\n  return () => c.close();    // before the next run, and unmount\n}, [id]);",
        panels: [P('cls', 'Class: three methods', 'list'), P('fn', 'Function: one effect', 'list')],
        steps: [
          { l: 2, say: 'When the component leaves the page, `componentWillUnmount` stops timers, listeners and connections.', set: { cls: ['componentDidMount: connect', 'componentDidUpdate: reconnect', '!componentWillUnmount: disconnect'] } },
          { l: [5, 6], say: 'With hooks, the effect body covers the first two moments.', set: { fn: ['!effect body: connect(id)'] } },
          { l: 7, say: 'The returned **cleanup** covers the closing half of an update, and the unmount.', set: { fn: ['effect body: connect(id)', '!cleanup: close()'] } },
          { l: 8, say: 'The dependency list replaces the `prevProps.id !== this.props.id` check. One concern stays in one place, so it is harder to forget a third of it.', set: { fn: ['effect body: connect(id)', 'cleanup: close()', '!deps [id]: when to redo it'] } },
        ] },
    ] },
    idea: [
      '**Mounting**, in order: `constructor` → `static getDerivedStateFromProps` → `render` → DOM is written → `componentDidMount`.',
      '**Updating**: `getDerivedStateFromProps` → `shouldComponentUpdate` → `render` → `getSnapshotBeforeUpdate` → DOM is written → `componentDidUpdate(prevProps, prevState, snapshot)`. `forceUpdate()` skips `shouldComponentUpdate`.',
      '**Unmounting**: `componentWillUnmount`. **Errors**: `static getDerivedStateFromError` shows a fallback, `componentDidCatch` logs. These two still have no hook equivalent.',
      '`setState` **merges** the object into the state, while a `useState` setter **replaces** the value. Both only *schedule* a render, so `this.state` still holds the old value on the next line. When the new value depends on the old one, pass a function: `this.setState((s) => ({ n: s.n + 1 }))`.',
      'The old names `componentWillMount`, `componentWillReceiveProps` and `componentWillUpdate` are unsafe with modern React, because the render phase can be started, dropped and repeated. They now carry an `UNSAFE_` prefix.',
      '**Which one to choose?** Functions with hooks for all new code. Classes when you maintain old code, or when you need an error boundary without a library.',
    ],
    remember: ['Mount: constructor, render, componentDidMount.', 'Update: shouldComponentUpdate, render, componentDidUpdate.', 'Whatever didMount opens, willUnmount closes.', 'Only error boundaries still require a class.'],
    pitfalls: ['Calling `setState` in `componentDidUpdate` without a condition: an endless loop.', 'Passing `this.handleClick` without `bind` or an arrow property: `this` is `undefined`.', 'Reading `this.state` directly after `setState` and expecting the new value.', 'Saying "`useEffect` is `componentDidMount`". It synchronises with values, it does not mark a moment.'],
    code: { title: 'The same component, as a class and as a function', lang: 'jsx', src: `class Clock extends React.Component {
  state = { now: new Date() };

  componentDidMount() {
    this.timer = setInterval(() => this.setState({ now: new Date() }), 1000);
  }
  componentWillUnmount() {
    clearInterval(this.timer);
  }
  reset = () => this.setState({ now: new Date() });   // arrow property keeps \`this\`

  render() {
    return <button onClick={this.reset}>{this.props.label}: {this.state.now.toLocaleTimeString()}</button>;
  }
}

function ClockFn({ label }) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  return <button onClick={() => setNow(new Date())}>{label}: {now.toLocaleTimeString()}</button>;
}` },
    interview: [
      { q: 'Explain the React component lifecycle.', a: 'Three phases. Mounting: `constructor`, `render`, `componentDidMount`. Updating: `shouldComponentUpdate`, `render`, `componentDidUpdate`. Unmounting: `componentWillUnmount`. In function components `useEffect` covers all three: the body runs after mount and after changes, the cleanup before the next run and on unmount.' },
      { q: 'Class component vs functional component: which do you use, and when?', a: 'Functions with hooks for new code: less boilerplate, no `this`, and logic can be shared through custom hooks. Classes for existing code and for error boundaries, which still need `getDerivedStateFromError` or `componentDidCatch`.' },
      { q: 'Is `setState` synchronous or asynchronous?', a: 'It schedules an update. The state variable does not change on the next line, and several calls in one event are batched into a single render. The updater function you pass runs later, while React processes the queue, and always receives the latest state.' },
      { q: 'Where do you call an API in a class component, and how do you handle the user leaving the page?', a: 'In `componentDidMount`, and again in `componentDidUpdate` if the id in the props changed. Keep an `AbortController` on the instance and call `abort()` in `componentWillUnmount`, so the request is cancelled when the user navigates away.' },
      { q: 'What is the difference between Component and PureComponent?', a: '`PureComponent` has a built-in `shouldComponentUpdate` that compares props and state shallowly and skips the render if nothing changed. `React.memo` does the same for the props of a function component.' },
    ],
    quiz: { q: 'A class component subscribes to `props.roomId` in `componentDidMount`. The parent then passes a new `roomId`. What happens?', options: ['componentDidMount runs again and subscribes to the new room', 'It stays subscribed to the old room until you handle it in componentDidUpdate', 'React unmounts it and mounts a new instance', 'The constructor runs again with the new props'], answer: 1, why: 'A prop change is an update, not a mount. Compare `prevProps.roomId` in `componentDidUpdate` and subscribe again.', notes: ['It runs once per mount. New props only trigger an update.', '', 'That happens only if the `key` or the element type changes.', 'The constructor runs once per instance.'] },
  },

  {
    id: 'redux-connect', after: 'state-management', cat: 'data', icon: '🔁', title: 'Redux Flow, connect & Redux Persist',
    tagline: 'Action, reducer, store, view. Plus mapStateToProps and mapDispatchToProps, which older code still uses.',
    covers: ['Redux Flow', 'mapStateToProps', 'mapDispatchToProps', 'useSelector & useDispatch', 'Redux Persist'],
    definition: '**Redux** keeps shared state in one **store**. The only way to change it is to **dispatch an action** (a plain object with a `type`), which a pure **reducer** turns into the next state. `connect(mapStateToProps, mapDispatchToProps)` is the older way to link a component to the store. `useSelector` and `useDispatch` are the current way.',
    realWorld: { title: 'the cart badge that re-rendered on every key press', text: 'A header showed the number of items in the cart. Its `mapStateToProps` returned `items: state.cart.items.filter(isActive)`, a new array on every call. Each action in the whole app, even typing in the search box, re-rendered the header. Returning the count, a plain number, fixed it.' },
    problem: 'Your new team has a file that ends with `export default connect(mapStateToProps, mapDispatchToProps)(Cart)`. What does each part do, when does it run, and how would you write it today?',
    sim: { sims: [
      { label: 'The flow',
        code: "const { added } = cartSlice.actions;\n\nbutton.onclick = () => dispatch(added({ id: 7 }));\n\n// reducer: (state, action) => next state\nadded(state, action) { state.items.push(action.payload); }\n\nconst count = useSelector((s) => s.cart.items.length);",
        panels: [P('action', 'Action', 'queue'), P('store', 'Store', 'list'), P('view', 'View', 'list')],
        steps: [
          { l: 8, say: 'The badge reads one value from the store through a **selector**.', set: { action: [], store: ['cart.items: []'], view: ['Cart (0)'] } },
          { l: 3, say: 'The user clicks. The component does not touch the state. It **dispatches an action** that says what happened.', set: { action: ['!{ type: "cart/added", payload: { id: 7 } }'] } },
          { l: 3, say: 'The action first passes through **middleware** (logging, thunks, sagas) on its way to the reducer.', set: { action: ['middleware → { type: "cart/added" }'] } },
          { l: 6, say: 'The **reducer** computes the next state. It looks like mutation, but Redux Toolkit uses Immer to produce a new object.', set: { action: [], store: ['!cart.items: [{ id: 7 }]'] } },
          { l: 8, say: 'The store tells its subscribers. Each selector runs again, and only components whose **result changed** render.', set: { store: ['cart.items: [{ id: 7 }]'], view: ['!Cart (1)'] } },
          { l: [3, 6, 8], say: 'Data moves in one direction only: view → action → reducer → store → view. That is what makes a bug easy to trace.', set: { view: ['Cart (1)'] } },
        ] },
      { label: 'connect',
        code: "const mapStateToProps = (state, ownProps) => ({\n  count: state.cart.items.length,\n  label: ownProps.label,\n});\nconst mapDispatchToProps = { added };\n\nfunction Badge({ count, label, added }) { /* … */ }\nexport default connect(mapStateToProps, mapDispatchToProps)(Badge);",
        panels: [P('in', 'Goes in', 'list'), P('props', 'Props that Badge receives', 'list')],
        steps: [
          { l: 8, say: '`connect` is a **higher-order component**. It returns a new component that talks to the store, so `Badge` itself knows nothing about Redux.', set: { in: ['state', 'dispatch', 'ownProps { label }'], props: [] } },
          { l: [1, 2, 3], say: '`mapStateToProps` picks what the component needs **from the state**. It runs after every store change.', set: { props: ['!count: 0', '!label: "Cart"'] } },
          { l: 5, say: '`mapDispatchToProps` supplies the **functions that change** the state. In object form, each action creator is wrapped in `dispatch` for you.', set: { props: ['count: 0', 'label: "Cart"', '!added: (x) => dispatch(added(x))'] } },
          { l: 7, say: 'The component calls `added({ id: 7 })`. No `dispatch` in sight, which also makes it easy to test with plain props.', set: { in: ['!state (new)', 'dispatch', 'ownProps { label }'] } },
          { l: 2, say: '`connect` compares the new object with the previous one, field by field (shallowly). `count` changed, so `Badge` renders.', set: { props: ['!count: 1', 'label: "Cart"', 'added: (x) => dispatch(added(x))'] } },
        ] },
      { label: 'Redux Persist',
        code: "const persisted = persistReducer(\n  { key: 'root', storage, whitelist: ['cart'] },\n  rootReducer,\n);\nconst store = configureStore({ reducer: persisted });\nconst persistor = persistStore(store);\n\n<PersistGate loading={null} persistor={persistor}>",
        panels: [P('mem', 'Store (memory)', 'list'), P('ls', 'localStorage', 'list')],
        steps: [
          { l: 5, say: 'The store lives in **memory**. Without help, a refresh empties it.', set: { mem: ['cart: 2 items', 'auth: token'], ls: [] } },
          { l: 2, say: 'Redux Persist writes the slices on the `whitelist` to storage after they change. The token is left out on purpose.', set: { ls: ['!persist:root → cart'] } },
          { say: 'The user refreshes the page. Memory is gone, storage is not.', set: { mem: ['~(empty)'], ls: ['persist:root → cart'] } },
          { l: 6, say: '`persistStore` reads the saved data and dispatches a `persist/REHYDRATE` action.', set: { mem: ['!cart: 2 items (rehydrated)'] } },
          { l: 8, say: '`PersistGate` delays the UI until that is done, so nobody sees an empty cart flash past.', set: { mem: ['cart: 2 items'] } },
        ] },
    ] },
    idea: [
      'Three rules define Redux: one store holds the shared state, the state is read-only, and changes are made by **pure** reducers. Because a reducer only depends on its inputs, the DevTools can replay every action and show the state after each one.',
      '**Can you call an API in a reducer?** No. A reducer must be pure and synchronous. API calls belong in middleware such as a thunk or a saga, which dispatches a normal action with the result.',
      '`mapStateToProps(state, ownProps)` answers "what do I read?". `mapDispatchToProps` answers "what can I do?". Prefer its object form. The function form `(dispatch) => ({ … })` is for the rare case where you need `dispatch` yourself.',
      'Today, `useSelector` replaces the first and `useDispatch` the second. One difference matters: `connect` compares the returned object **shallowly**, while `useSelector` compares by **reference** (`===`). So a selector that builds a new object or array causes extra renders. Select small values, or memoise with `createSelector`.',
      '**Redux Persist vs localStorage**: `localStorage` is the storage, Redux Persist is the automation on top: which slices to save, when to write, how to restore and how to migrate old data. Its last major version (6) is from 2019, so for one small value many teams simply write their own few lines.',
    ],
    remember: ['Action says what happened, reducer says how state changes.', 'mapStateToProps reads, mapDispatchToProps acts.', 'The store is in memory: a refresh clears it.', 'Hooks for new code, `connect` for reading old code.'],
    pitfalls: ['Returning a new array or object from a selector on every call.', 'Mutating state in a hand-written reducer. Only Immer-based reducers may look like that.', 'Persisting access tokens: any script on the page can read `localStorage`.', 'Persisting server data and then showing yesterday\'s prices.'],
    code: { title: 'connect and hooks, side by side', lang: 'jsx', src: `// cartSlice.js
export const cartSlice = createSlice({
  name: 'cart',
  initialState: { items: [] },
  reducers: {
    added(state, action) { state.items.push(action.payload); },        // Immer makes this safe
    removed(state, action) { state.items = state.items.filter((i) => i.id !== action.payload); },
  },
});
export const { added, removed } = cartSlice.actions;

// store.js
export const store = configureStore({ reducer: { cart: cartSlice.reducer } });
// main.jsx: <Provider store={store}><App /></Provider>

// 1) The older way
const mapStateToProps = (state) => ({ count: state.cart.items.length });
const mapDispatchToProps = { added };
export const BadgeOld = connect(mapStateToProps, mapDispatchToProps)(function Badge({ count, added }) {
  return <button onClick={() => added({ id: 7 })}>Cart ({count})</button>;
});

// 2) The same component with hooks
export function Badge() {
  const count = useSelector((state) => state.cart.items.length);
  const dispatch = useDispatch();
  return <button onClick={() => dispatch(added({ id: 7 }))}>Cart ({count})</button>;
}

// A derived list: memoised, so the same input returns the same array
export const selectExpensive = createSelector(
  (state) => state.cart.items,
  (items) => items.filter((i) => i.price > 1000),
);` },
    interview: [
      { q: 'Explain the Redux flow.', a: 'A component dispatches an action. It passes through middleware and reaches the reducer, a pure function that returns the next state. The store saves it and notifies subscribers, selectors run again, and the components whose selected value changed render. Data flows one way.' },
      { q: 'What are mapStateToProps and mapDispatchToProps?', a: 'They are the two arguments of `connect`. `mapStateToProps` turns store state into props and runs after each store change. `mapDispatchToProps` turns action creators into props that dispatch when called.' },
      { q: 'How do you access the store from a component?', a: 'Wrap the app in `<Provider store={store}>` once. Then call `useSelector` to read and `useDispatch` to write, or use `connect` in older code. Avoid importing the store file directly into components.' },
      { q: 'Where does Redux store its data, and what happens on refresh?', a: 'In a JavaScript object in the memory of the tab, so a refresh clears it. To keep part of it, save selected slices to `localStorage`, either by hand or with Redux Persist, or load the data from the server again.' },
      { q: 'Redux vs Context: when do you choose which?', a: 'Context passes a value down without prop drilling and suits values that rarely change, such as theme or user. Redux manages state: selectors that limit renders, middleware for async work and DevTools. Choose it when many parts of the app share state that changes often.' },
    ],
    quiz: { q: 'A component uses `useSelector((s) => s.todos.filter((t) => t.done))`. What is wrong?', options: ['Selectors may not call array methods', 'It returns a new array on each run, so the component renders after every action', 'filter mutates the store', 'useSelector can only return numbers and strings'], answer: 1, why: '`useSelector` compares results by reference. `filter` always creates a new array, so the result always looks changed. Memoise it with `createSelector`.', notes: ['They may. The problem is only the new reference each time.', '', '`filter` returns a new array and leaves the original alone.', 'Any value works, as long as an unchanged result keeps the same reference.'] },
  },

  {
    id: 'redux-async', after: 'redux-connect', cat: 'data', icon: '🌀', title: 'Redux Middleware: Thunk vs Saga',
    tagline: 'Reducers cannot wait for a server. Middleware can.',
    covers: ['Redux Middleware', 'Redux Thunk', 'Redux Saga', 'createAsyncThunk'],
    definition: '**Middleware** sits between `dispatch` and the reducer and can inspect, delay, replace or stop an action. **Redux Thunk** lets you dispatch a *function* that does async work and dispatches normal actions when it is done. **Redux Saga** runs *generator functions* in the background that listen for actions and describe their side effects as data.',
    realWorld: { title: 'search, and then a payment with a 10-minute limit', text: 'A travel site used thunks for every request, which was fine for search and profile pages. Then came the booking flow: reserve a seat, wait for payment **or** a cancel click **or** a 10-minute timeout, and release the seat on failure. In a thunk this became a pile of flags. In a saga it is a `race` between three effects.' },
    problem: 'A reducer must be pure, so it cannot call an API. Yet the store has to know about "loading", "loaded" and "failed". Where does the request live, and why do teams argue about Thunk and Saga?',
    sim: { sims: [
      { label: 'Thunk flow',
        code: "const loadUser = (id) => async (dispatch, getState) => {\n  dispatch(loading());\n  try {\n    const user = await api.getUser(id);\n    dispatch(loaded(user));\n  } catch (e) { dispatch(failed(e.message)); }\n};\ndispatch(loadUser(42));",
        panels: [P('mw', 'Thunk middleware', 'queue'), P('red', 'Reducer receives', 'log'), P('st', 'State', 'list')],
        steps: [
          { l: 8, say: '`loadUser(42)` returns a **function**, not an object. We dispatch that function.', set: { mw: ['!function'], red: [], st: ['status: idle'] } },
          { l: 1, say: 'The thunk middleware asks one question: "is it a function?" If so, it **calls it** with `dispatch` and `getState`. The reducer never sees it.', set: { mw: ['calls fn(dispatch, getState)'] } },
          { l: 2, say: 'The function dispatches a plain action, which does reach the reducer.', set: { red: ['!user/loading'], st: ['!status: loading'] } },
          { l: 4, say: 'It waits for the server. The app stays responsive.', set: { mw: ['~awaiting GET /users/42'] } },
          { l: 5, say: 'The answer arrives, and a second plain action carries the data.', set: { mw: [], red: ['user/loading', '!user/loaded'], st: ['!status: done', '!user: Asha'] } },
        ] },
      { label: 'Saga flow',
        code: "function* runSearch(action) {\n  yield delay(300);\n  const items = yield call(api.search, action.payload);\n  yield put(searchSucceeded(items));\n}\nfunction* rootSaga() {\n  yield takeLatest('search/requested', runSearch);\n}",
        panels: [P('act', 'Actions', 'log'), P('saga', 'Running sagas', 'queue'), P('st', 'State', 'list')],
        steps: [
          { l: 7, say: 'When the app starts, the root saga begins to **listen**. Components dispatch only plain actions and know nothing about sagas.', set: { act: [], saga: ['rootSaga: takeLatest'], st: ['items: []'] } },
          { l: [1, 2], say: 'The user types `re`. The action reaches the reducer **and** wakes the saga, which first waits 300 ms.', set: { act: ['search/requested "re"'], saga: ['rootSaga: takeLatest', '!runSearch "re"'] } },
          { l: 7, say: 'Now `react` arrives. **takeLatest** cancels the previous run. That is debounce and race protection in one word.', set: { act: ['search/requested "re"', '!search/requested "react"'], saga: ['rootSaga: takeLatest', '~runSearch "re" (cancelled)', '!runSearch "react"'] } },
          { l: 3, say: '`call(fn, arg)` does not call anything. It returns an **object describing the call**, and the middleware performs it. That is why sagas are easy to test.', set: { saga: ['rootSaga: takeLatest', 'runSearch "react": waiting'] } },
          { l: 4, say: '`put` is dispatch. The result goes to the reducer as a normal action.', set: { act: ['search/requested "re"', 'search/requested "react"', '!search/succeeded'], saga: ['rootSaga: takeLatest'], st: ['!items: results for react'] } },
        ] },
      { label: 'Write a middleware',
        code: "const thunk = ({ dispatch, getState }) => (next) => (action) =>\n  typeof action === 'function'\n    ? action(dispatch, getState)\n    : next(action);",
        panels: [P('in', 'dispatch( … )', 'list'), P('out', 'Result', 'list')],
        steps: [
          { l: 1, say: 'Every middleware has this shape: three nested functions that receive the store, the `next` step and the action. It is **currying** in daily use.', set: { in: ['store', 'next', 'action'] } },
          { l: 2, say: 'A plain object arrives.', set: { in: ['!{ type: "inc" }'], out: [] } },
          { l: 4, say: '`next(action)` hands it to the next middleware, and finally to the reducer. Forget this line and every action disappears.', set: { out: ['!→ reducer'] } },
          { l: 3, say: 'A function arrives. It is called instead. This is the entire idea of Redux Thunk.', set: { in: ['!(dispatch, getState) => { … }'], out: ['!called, reducer not involved'] } },
        ] },
    ] },
    idea: [
      'An action goes: `dispatch` → middleware 1 → middleware 2 → reducer. Typical middleware: thunk, saga, logging, crash reports, analytics.',
      '**Thunk** is about four lines of code and is already included when you use `configureStore`. You write ordinary `async/await`. `createAsyncThunk` generates the `pending`, `fulfilled` and `rejected` actions for you.',
      '**Saga** is a library of effects: `takeLatest`, `takeEvery`, `call`, `put`, `select`, `delay`, `race`, `fork`, `cancel`. It is strong at long-running flows: cancelling, debouncing, polling, "whichever happens first". The price is generator syntax, a larger bundle and a learning curve for each new teammate.',
      '**Which one?** Thunk for ordinary requests. Saga when flows have to be cancelled, raced or coordinated across many actions. If you only fetch and cache server data, you need neither: **RTK Query** or TanStack Query does it with less code.',
      'Redux Toolkit also has a **listener middleware**. It covers most saga use cases ("when this action happens, do that, unless…") with `async/await`.',
    ],
    remember: ['Thunk: dispatch a function.', 'Saga: listen for actions, yield effects.', 'takeLatest cancels the older run, takeEvery keeps all.', 'Server data: consider RTK Query first.'],
    pitfalls: ['Fetching inside a reducer.', 'Using `takeLatest` for payments: a second click cancels the saga, but the first request may already have charged the card.', 'No error handling in a forked saga: one uncaught error can stop the root saga and every listener with it.', 'Forgetting `sagaMiddleware.run(rootSaga)`: no error, and nothing happens.'],
    code: { title: 'The same request as a thunk and as a saga', lang: 'js', src: `// ---- Thunk (Redux Toolkit) ----
export const fetchUser = createAsyncThunk('user/fetch', async (id, { signal }) => {
  const res = await fetch('/api/users/' + id, { signal });
  if (!res.ok) throw new Error('HTTP ' + res.status);
  return res.json();
});

const userSlice = createSlice({
  name: 'user',
  initialState: { status: 'idle', data: null, error: null },
  reducers: {},
  extraReducers: (b) => b
    .addCase(fetchUser.pending,   (s) => { s.status = 'loading'; s.error = null; })
    .addCase(fetchUser.fulfilled, (s, a) => { s.status = 'done'; s.data = a.payload; })
    .addCase(fetchUser.rejected,  (s, a) => { s.status = 'failed'; s.error = a.error.message; }),
});
// component: dispatch(fetchUser(42))

// ---- Saga ----
import { call, delay, put, race, take, takeLatest } from 'redux-saga/effects';

function* runSearch(action) {
  try {
    yield delay(300);                                       // debounce
    const items = yield call(api.search, action.payload);
    yield put(searchSucceeded(items));
  } catch (e) {
    yield put(searchFailed(e.message));                     // never let it escape
  }
}

function* booking() {                                       // whichever happens first
  const { paid } = yield race({
    paid: take('payment/succeeded'),
    cancelled: take('booking/cancelled'),
    timeout: delay(10 * 60 * 1000),
  });
  if (!paid) yield call(api.releaseSeat);
}

export function* rootSaga() {
  yield takeLatest('search/requested', runSearch);
  yield takeLatest('booking/started', booking);
}

const sagaMiddleware = createSagaMiddleware();
export const store = configureStore({
  reducer: rootReducer,
  middleware: (getDefault) => getDefault().concat(sagaMiddleware),
});
sagaMiddleware.run(rootSaga);                               // after the store exists` },
    interview: [
      { q: 'Explain the flow of Redux Thunk.', a: 'A component dispatches a function. The thunk middleware sees that it is a function and calls it with `dispatch` and `getState`. The function dispatches a "loading" action, awaits the API, then dispatches "success" with the data or "failure" with the error. Only these plain actions reach the reducer.' },
      { q: 'Redux Thunk vs Redux Saga?', a: 'Thunk: dispatch functions, plain async/await, tiny, included in Redux Toolkit, fine for simple requests. Saga: generators that listen for actions and yield effects, with built-in cancelling, debouncing, racing and easy testing, but more code and more to learn.' },
      { q: 'What is Redux middleware? Can you write one?', a: 'Code that runs between `dispatch` and the reducer. The signature is `store => next => action`. A logger prints the action, calls `next(action)`, prints `store.getState()` and returns the result.' },
      { q: 'Difference between takeEvery and takeLatest?', a: '`takeEvery` starts a new saga for each action and lets all of them run. `takeLatest` cancels the running one when a new action arrives. Use the first for independent events, the second for search and filters.' },
    ],
    quiz: { q: 'What does `yield call(api.search, "react")` do inside a saga?', options: ['Calls api.search at once and yields its promise', 'Yields an object describing the call, which the middleware then performs', 'Dispatches an action named "react"', 'Blocks the main thread until the server replies'], answer: 1, why: '`call` is an effect creator. It returns a plain description. The middleware runs the function and resumes the generator with the result.', notes: ['That would be `yield api.search("react")`. It works, but it is harder to test.', '', 'Dispatching is `put`.', 'The generator is paused, but the thread stays free.'] },
  },

  {
    id: 'react-router', after: 'component-libraries', cat: 'arch', icon: '🗺️', title: 'React Router: Params, Query & State',
    tagline: 'Four ways to pass data to the next page, and which ones survive a refresh.',
    covers: ['React Router', 'useParams', 'useSearchParams', 'useNavigate & useLocation', 'Protected Routes'],
    definition: '**React Router** maps URLs to components without reloading the page. Data can travel with the navigation as a **path parameter** (`/products/42`), a **query string** (`?tab=reviews`) or invisible **location state**. The URL parts can be shared and bookmarked. The state cannot.',
    realWorld: { title: 'the link that worked only for the sender', text: 'An order page read the order from `location.state`, set by the list page. It was fast, and it passed testing. Then a manager pasted the link into a chat, and everybody else got an empty page: the state existed only in the sender\'s browser history. The id moved into the path, and the state became an optional shortcut for the first paint.' },
    problem: 'The user clicks a product in a list. The next page needs to know which one, which tab to open and where the user came from. Where do you put each of these three?',
    sim: {
      code: "<Route path=\"/products/:id\" element={<Product />} />\n\nnavigate('/products/42?tab=reviews', { state: { from: 'search' } });\n\nfunction Product() {\n  const { id } = useParams();\n  const [params, setParams] = useSearchParams();\n  const { state } = useLocation();\n  const tab = params.get('tab') ?? 'details';\n}",
      panels: [P('url', 'Address bar', 'list'), P('vals', 'What the page can read', 'list')],
      steps: [
        { l: 1, say: '`:id` is a placeholder. This single route serves every product.', set: { url: ['/search'], vals: [] } },
        { l: 3, say: 'The app navigates. The URL changes through the History API, with no page reload.', set: { url: ['!/products/42?tab=reviews'] } },
        { l: 6, say: '`useParams` reads the **path**. The value is always a **string**: `"42"`, not `42`.', set: { vals: ['!id = "42"'] } },
        { l: [7, 9], say: '`useSearchParams` reads the **query**. Good for tabs, filters, sorting and page numbers. Give it a default.', set: { vals: ['id = "42"', '!tab = "reviews"'] } },
        { l: 8, say: '`useLocation().state` holds the **hidden** data. Nothing of it appears in the URL.', set: { vals: ['id = "42"', 'tab = "reviews"', '!state.from = "search"'] } },
        { say: 'A colleague opens the copied link. Path and query arrive, the state is **null**. So never depend on it.', set: { url: ['/products/42?tab=reviews  (colleague)'], vals: ['id = "42"', 'tab = "reviews"', '~state = null'] } },
      ],
    },
    idea: [
      'Decide with one question: "should a shared link show the same thing?" If yes, it belongs in the URL. **Path** for what the page *is* (the id), **query** for how it is *shown* (tab, filter, page). **State** is for extras such as "came from search". **Context or a store** is for data that many pages need.',
      '`<Link to="…">` is for navigation the user clicks: it is a real link that can be opened in a new tab. `useNavigate()` is for navigation caused by code, such as after saving a form. `navigate(-1)` goes back. `{ replace: true }` avoids adding a history entry, which is what you want after a login.',
      '**Nested routes** share a layout. The parent renders `<Outlet />` where the child should appear, so the menu and header stay mounted.',
      'A **protected route** checks the user and renders `<Navigate to="/login" replace />` otherwise. This is only convenience: the server has to check every request itself.',
      'Versions change here. In v7 everything is imported from `react-router`, and `react-router-dom` only re-exports it. v8 removes `react-router-dom` and needs React 19. In v5 the names were `useHistory` and `Switch`, which you will still meet in older projects.',
    ],
    remember: ['Path = which thing. Query = how to show it.', 'State does not travel with a copied link.', 'All parameters are strings.', 'Link for clicks, useNavigate for code.'],
    pitfalls: ['`<a href>` for internal links: the whole app reloads and the store is lost.', 'Comparing `id === 42` when `id` is `"42"`.', 'Putting tokens or personal data in the query: URLs end up in logs and history.', 'A 404 after refresh in production, because the server does not send `index.html` for unknown paths.'],
    code: { title: 'List, detail page and a protected section', lang: 'jsx', src: `import { BrowserRouter, Routes, Route, Link, Navigate, Outlet,
         useParams, useSearchParams, useLocation, useNavigate } from 'react-router';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>                         {/* shared header, renders <Outlet /> */}
          <Route path="/products" element={<Products />} />
          <Route path="/products/:id" element={<Product />} />
          <Route element={<RequireUser />}>
            <Route path="/orders" element={<Orders />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

function Products() {
  const [params, setParams] = useSearchParams();             // /products?sort=price
  const sort = params.get('sort') ?? 'name';
  return (
    <>
      <select value={sort} onChange={(e) => setParams({ sort: e.target.value })}>…</select>
      <Link to="/products/42" state={{ from: 'list' }}>Blue shoes</Link>
    </>
  );
}

function Product() {
  const { id } = useParams();                                // "42", a string
  const { state } = useLocation();                           // null when opened from a link
  const navigate = useNavigate();
  return <button onClick={() => navigate('/products')}>{state?.from === 'list' ? 'Back to list' : 'All products'} (#{id})</button>;
}

function RequireUser() {
  const user = useUser();
  const location = useLocation();
  return user ? <Outlet /> : <Navigate to="/login" replace state={{ from: location }} />;
}` },
    interview: [
      { q: 'How do you pass parameters through React Router?', a: 'Three ways: a path parameter (`/users/:id`, read with `useParams`), a query string (`?tab=posts`, read with `useSearchParams`) and location state (`navigate(path, { state })`, read with `useLocation`). The first two are in the URL and can be shared.' },
      { q: 'How do you build a protected route?', a: 'A layout route checks the user and returns `<Outlet />` or `<Navigate to="/login" replace />`. Pass the current location in the state so you can return there after login. The API must still check permissions on every request.' },
      { q: 'What is an SPA, and how does client-side routing work?', a: 'A single-page application loads one HTML file and then swaps components. The router changes the URL with `history.pushState`, listens for back and forward, and renders the matching route. No new document is requested.' },
      { q: 'Why do I get a 404 when I refresh a route in production?', a: 'The browser asks the server for `/products/42`, and no such file exists. Configure the server to answer unknown paths with `index.html`, and let the router pick the component.' },
    ],
    quiz: { q: 'A user filters a table and wants to send the filtered view to a colleague. Where should the filter live?', options: ['In useState of the table', 'In location.state', 'In the query string', 'In sessionStorage'], answer: 2, why: 'Only the URL travels with a copied link. The query string is made for "how to show it" values such as filters, sorting and page number.', notes: ['It disappears on refresh, and the link does not contain it.', 'State lives in one browser\'s history. The colleague gets null.', '', 'It belongs to one tab in one browser.'] },
  },
];
