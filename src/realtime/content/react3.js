/* Real-time questions, third batch: React. */
export const REACT3 = [
  {
    id: 'stale-closure', icon: '🧊', short: 'Counter is stuck at 1',
    q: 'A timer in a component should count up every second, but it stops at 1. In our chat, the message handler always sees the old room name. Both bugs have the same cause. What is it?',
    testing: 'Whether you understand **closures inside React**. Without this, hooks feel like magic, and people “fix” bugs by adding and removing dependencies until it works.',
    say: "Both are stale closures. Each time a component renders, it creates new functions, and each function remembers the values of *that* render. The timer was started in the first render, where count was 0. So every second it calculates 0 plus 1 and sets 1 again. For the counter, I use the updater form, `setCount(c => c + 1)`, because then React gives me the current value. For the chat, the question is whether a new room should mean a new connection. If yes, the room goes into the dependencies. If I only want to *read* the latest value without reconnecting, I use `useEffectEvent` in React 19.2 or newer, or a ref in older versions.",
    deep: [
      { t: 'Every render is a photo', d: 'Props and state do not change inside a render. `count` is a constant in that photo. A function created there will always see that photo, even if it runs an hour later.' },
      { t: 'Why the counter stops at 1', d: 'The effect has `[]` as dependencies, so it runs once, with the first photo, where `count` is 0. The timer runs correctly every second and calls `setCount(0 + 1)`. The value is already 1, so nothing changes any more.' },
      { t: 'Fix 1: do not read, tell React what to do', d: '`setCount(c => c + 1)` means “take whatever the value is now and add one”. The function no longer needs `count`, so it cannot be old.' },
      { t: 'Fix 2: list the dependency', d: 'If the effect *should* start again when the value changes, put it into the array. A chat has to connect to the new room, so `roomId` belongs there. The cleanup closes the old connection.' },
      { t: 'Fix 3: read the latest without restarting', d: 'A notification should use the current theme colour, but a theme change must not reconnect the chat. `useEffectEvent` was made for exactly this. It always sees the latest values and is not listed as a dependency. It may only be called from effects, and it is not a trick for silencing the linter.' },
    ],
    code: { title: 'The bug and the three fixes', lang: 'jsx', src: `// BUG: count is 0 forever inside this timer
useEffect(() => {
  const t = setInterval(() => setCount(count + 1), 1000);
  return () => clearInterval(t);
}, []);

// FIX 1: no old value is needed
useEffect(() => {
  const t = setInterval(() => setCount((c) => c + 1), 1000);
  return () => clearInterval(t);
}, []);

// FIX 2 + 3: reconnect for a new room, but NOT for a new theme
const showMessage = useEffectEvent((msg) => notify(msg, theme));   // React 19.2+

useEffect(() => {
  const chat = connect(roomId);
  chat.on('message', (msg) => showMessage(msg));
  return () => chat.close();
}, [roomId]);

// Before 19.2: keep the latest value in a ref
const themeRef = useRef(theme);
useEffect(() => { themeRef.current = theme; }, [theme]);` },
    weak: '“I add `count` to the dependency array.” The number is right then, but the timer is now stopped and started again every second. You fixed the result without seeing the cause.',
    strong: 'You explain “**each render has its own values**”, and choose the fix by asking whether the effect should restart.',
    follow: [
      { q: 'I call setCount(count + 1) three times in one click. What is the result?', a: 'Plus one, not plus three. All three read the same `count` from the same render. With `setCount(c => c + 1)` three times you get plus three, because React runs the functions one after another.' },
      { q: 'I call setName("Asha") and log name on the next line. Why is it the old one?', a: 'Setting state does not change the variable. It asks for a new render, and the new value exists only there. If I need it right away, I put it into a variable first and use that for both.' },
    ],
  },
  {
    id: 'memo-not-working', icon: '🧷', short: 'React.memo does nothing',
    q: 'I wrapped a component in React.memo and it still re-renders every time. Why?',
    testing: 'Whether you know what `memo` compares. And whether you can say **when it is not worth using at all**.',
    say: "`memo` compares each prop with the previous one, by reference. So the most common reason is that the parent creates a new object, array or function in every render. They look the same, but they are not the same in memory. The second reason is `children`: JSX between the tags is a new object each time too. And third, `memo` only helps against re-renders from the parent. If the component has its own state or reads a context that changes, it will render anyway. I find the reason with the React Profiler, which can show why a component rendered. Often I do not fix it with more memo, but by moving state further down. And with the React Compiler, most of this happens automatically.",
    deep: [
      { t: 'The same or equal?', d: 'In JavaScript `{} === {}` is `false`. `style={{ color: "red" }}` is a new object in each render, and so is `onClick={() => save(id)}`. For `memo`, every one of these is a changed prop.' },
      { t: 'All or nothing', d: 'If nine props are stable and one is new, the component renders. Then you pay for the comparison *and* the render. That is why memo spread around at random often brings nothing.' },
      { t: 'Better: move the state', d: 'If a text field makes the whole page render, put the field and its state into a small component of its own. Now the rest does not render, without any memo. Or pass the expensive part as `children`: it is created by the parent, so it stays the same when only the wrapper’s state changes.' },
      { t: 'What the React Compiler changes', d: 'It adds the memoisation when building the app, usually more exactly than people do by hand. It is stable since version 1.0 (October 2025) and works with React 17 and newer. It needs code that follows the rules of React. If you change props or state directly, it cannot help that component.' },
      { t: 'When a render is no problem', d: 'A render that takes 1 ms and changes nothing in the DOM will not be noticed by anyone. Measure first. Optimise the lists, charts and editors, and leave the buttons alone.' },
    ],
    code: { title: 'Three ways memo is broken, and two better designs', lang: 'jsx', src: `const Chart = memo(function Chart({ options, onSelect, children }) { /* slow */ });

// BROKEN: three new references in every render
<Chart options={{ zoom: true }} onSelect={(p) => select(p)}><Legend /></Chart>

// WORKS: every prop keeps its reference
const OPTIONS = { zoom: true };                               // outside the component
const onSelect = useCallback((p) => select(p), [select]);     // only if select is stable too
<Chart options={OPTIONS} onSelect={onSelect} />

// OFTEN BETTER: no memo. The typing state lives in its own component,
// so the chart does not render when someone types.
function Page() {
  return (<><SearchBox /><Chart options={OPTIONS} /></>);
}

// OR: pass the slow part as children. Panel's own state changes,
// but children comes from the parent and is still the same object.
function Panel({ children }) {
  const [open, setOpen] = useState(true);
  return <section><button onClick={() => setOpen(!open)}>Toggle</button>{children}</section>;
}` },
    weak: '“I put `useCallback` around everything.” `useCallback` on its own prevents no render. It only helps if the receiver is memoised, and it makes the code harder to read.',
    strong: 'You say “**compared by reference**”, find the guilty prop with the Profiler, and try a better structure before more memo.',
    follow: [
      { q: 'Can I give memo my own comparison function?', a: 'Yes, but it is risky. If you forget a function prop in the comparison, the component keeps an old function with old values. That is a stale closure that is very hard to find. And a deep comparison of large data can take longer than rendering.' },
      { q: 'What is the difference between useMemo and useCallback?', a: '`useMemo` remembers the *result* of a function, `useCallback` remembers the *function itself*. `useCallback(fn, deps)` is the same as `useMemo(() => fn, deps)`.' },
    ],
  },
  {
    id: 'large-form-lag', icon: '📝', short: 'Typing lags in a big form',
    q: 'We have an insurance form with 80 fields. Typing feels slow, and users lose everything when the page reloads. How would you build it?',
    testing: 'Whether you know **controlled and uncontrolled inputs** in practice, and whether you think about the person who has just spent 20 minutes filling it in.',
    say: "It is slow because all 80 values are in one state object at the top, so every letter renders all 80 fields. I would keep the values out of the React state while the user is typing. That is what React Hook Form does: the inputs keep their own values, and only the field that changes is updated. I describe the rules once in a schema, for example with Zod, and use it in the browser and on the server. I split the form into steps and save a draft: when the user leaves a field, and on the server, so they can continue on another device. And errors should appear when they leave a field, not while they are still typing.",
    deep: [
      { t: 'Controlled and uncontrolled', d: '**Controlled:** React holds the value, so each letter is a render. Good if something must react immediately, such as a password meter. **Uncontrolled:** the browser holds the value, and you read it when you need it. Good for many simple fields.' },
      { t: 'If you must stay controlled', d: 'Give each section its own component and its own state, so a letter renders 8 fields and not 80. Or let each field subscribe only to its own value.' },
      { t: 'One schema for both sides', d: 'Checks in the browser are for the *user*: quick and friendly. Checks on the server are for *safety*, because anyone can send a request without your form. With a shared schema the two do not drift apart.' },
      { t: 'Do not lose work', d: 'Save a draft after a short pause and show “Saved at 14:02”. Be careful with `localStorage` for health or bank data, because it stays on a shared computer. For such data, save the draft on the server.' },
      { t: 'Fields that depend on others', d: '“Do you smoke?” shows three more questions. Decide what happens to those answers if the user changes to “No”. They must not be sent. A schema with separate cases (a discriminated union) expresses this clearly.' },
      { t: 'Good for everyone', d: 'A real `<label>` for each field. Error text connected with `aria-describedby`. After submitting with errors, move the focus to the first wrong field. With 80 fields, nobody wants to search.' },
    ],
    code: { title: 'React Hook Form + Zod with a draft', lang: 'jsx', src: `const schema = z.object({
  email: z.string().email('Please enter a valid email'),
  age: z.coerce.number().int().min(18, 'You must be at least 18'),
});

function InsuranceForm({ draft }) {
  const { register, handleSubmit, subscribe, setError, formState: { errors, isSubmitting } } =
    useForm({ resolver: zodResolver(schema), defaultValues: draft, mode: 'onBlur' });

  // Save a draft one second after the last change, WITHOUT rendering the form
  useEffect(() => {
    let t;
    const stop = subscribe({ formState: { values: true }, callback: ({ values }) => {
      clearTimeout(t);
      t = setTimeout(() => saveDraft(values), 1000);
    } });
    return () => { clearTimeout(t); stop(); };
  }, [subscribe]);

  const onSubmit = async (data) => {
    const res = await submitApplication(data);              // the server checks again
    if (res.fieldErrors) {
      for (const [name, message] of Object.entries(res.fieldErrors)) setError(name, { message });
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <label htmlFor="email">Email</label>
      <input id="email" {...register('email')}
             aria-invalid={!!errors.email} aria-describedby="email-error" />
      <p id="email-error" role="alert">{errors.email?.message}</p>
      <button disabled={isSubmitting}>Send</button>
    </form>
  );
}` },
    weak: '“I debounce the input.” If you delay a controlled input itself, the letters appear late, and it feels worse than before.',
    strong: 'You name the cause (**every letter renders everything**), keep values out of state, share the schema, and save a draft.',
    follow: [
      { q: 'When should an error message appear?', a: 'The first time when the user leaves the field. After that, while typing, so that the message disappears as soon as it is right. Red text after the first letter of an email address is annoying and tells them nothing.' },
      { q: 'The user has two tabs open with the same draft. What happens?', a: 'The last one to save wins, and the other work is lost. I store a version number with the draft. If the version on the server is newer, I tell the user and let them choose instead of overwriting silently.' },
    ],
  },
  {
    id: 'optimistic-update', icon: '❤️', short: 'Like button must feel instant',
    q: 'The like button waits one second for the server before it turns red. Make it feel instant. What happens if the request fails, or the user clicks five times quickly?',
    testing: 'The simple case is easy. I am interested in **failure and fast clicks**, because that is where optimistic updates break.',
    say: "I show the result immediately and send the request in the background. That is an optimistic update. If it fails, I go back to the previous state and tell the user with a short message. For quick clicks, I do not send “toggle”. I send the final wish: liked is true, or liked is false. Then it does no harm if a request is repeated. And I make sure that an older answer cannot overwrite a newer click. With TanStack Query, that means: cancel running reads, remember the old value, change the cache, roll back on error, and load the truth from the server at the end. But I would not do this everywhere. For a payment, the user should see that it is really done.",
    deep: [
      { t: 'When it is a good idea', d: 'If it nearly always works, is easy to undo, and a mistake does no harm: likes, stars, sorting a list, marking as read. **Not** for payments, bookings or deleting for good. “Paid ✓” followed by “sorry, not paid” destroys trust.' },
      { t: 'Send the goal, not the change', d: '`POST /toggle` twice puts you back at the start. `PUT /like { liked: true }` can be sent ten times, and the result is the same. That solves retries and double clicks at once.' },
      { t: 'The old-answer trap', d: 'A list is being loaded in the background while the user clicks. The list was created on the server *before* the click. If it arrives afterwards, the heart becomes empty again for a moment. That is why you cancel running reads before you change the cache.' },
      { t: 'Rolling back with several clicks', d: 'Click 1 is on its way, click 2 has changed the state again, and then click 1 fails. If you now restore the state from before click 1, you destroy click 2. It is safer to load the true state from the server once the last request has finished.' },
      { t: 'React’s own tool', d: 'React 19 has `useOptimistic`. It shows a temporary value while an action is running and returns to the real one by itself when it ends, whether it worked or not. It must be used inside a transition or an action.' },
    ],
    code: { title: 'With TanStack Query', lang: 'jsx', src: `function useLike(postId) {
  const qc = useQueryClient();
  const key = ['post', postId];

  return useMutation({
    mutationKey: ['like', postId],
    mutationFn: (liked) => api.put('/posts/' + postId + '/like', { liked }),   // the goal, not "toggle"

    onMutate: async (liked) => {
      await qc.cancelQueries({ queryKey: key });          // an old read must not overwrite us
      const before = qc.getQueryData(key);
      if (before && before.liked !== liked) {
        qc.setQueryData(key, { ...before, liked, likes: before.likes + (liked ? 1 : -1) });
      }
      return { before };
    },

    onError: (_err, _liked, ctx) => {
      if (ctx?.before) qc.setQueryData(key, ctx.before);
      toast('Could not save your like. Please try again.');
    },

    // Only the LAST running click loads the truth from the server
    onSettled: () => {
      if (qc.isMutating({ mutationKey: ['like', postId] }) === 1) {
        return qc.invalidateQueries({ queryKey: key });
      }
    },
  });
}` },
    weak: '“I disable the button until the answer is there.” That prevents double clicks, but now it is slow again, and that was the complaint.',
    strong: 'Immediate display, rollback **with a message**, sending the goal instead of a toggle, and knowing when *not* to do it.',
    follow: [
      { q: 'The user likes something and closes the tab right away. Is the like saved?', a: 'Perhaps not, because the browser can cancel the request. For small requests, `fetch` with `keepalive: true` helps: it may finish after the page has closed. For important data, I do not let the user believe it is saved before it is.' },
      { q: 'How do you add a new comment optimistically when it has no ID yet?', a: 'I create an ID in the browser with `crypto.randomUUID()` and send it with the request. The list then has a stable key from the start, and if the request is repeated, the server recognises it by the ID.' },
    ],
  },
  {
    id: 'token-refresh-race', icon: '🔄', short: 'Ten requests, ten 401s',
    q: 'The access token has expired. The dashboard sends ten requests at once and all ten get a 401. Now users are logged out at random. Why, and how do you solve it?',
    testing: 'A bug that **many real applications have**. I want to see whether you can think about things that happen at the same time in the browser.',
    say: "Each of the ten requests tries to refresh the token on its own. The first one succeeds, and the server replaces the refresh token. The other nine still send the old one. The server sees a token that was already used, treats it as stolen, and ends the session. That is why it looks random: it depends on how many requests are running at that moment. The solution is that only one refresh may run at a time. The first 401 starts it and keeps the promise. All others wait for the same promise and then repeat their request once. If the server refuses the refresh, there is one clean logout instead of ten. And with several tabs, I also need a lock across the tabs.",
    deep: [
      { t: 'The trick: share the promise', d: 'A promise can have many listeners. Keep it in a variable. If there is one, wait for it. If not, start it. Because JavaScript runs one piece at a time, there is no gap between looking and setting, as long as you do not put an `await` between them.' },
      { t: 'Repeat only once', d: 'If the repeated request gets a 401 again, stop. Otherwise an endless loop of refresh and retry begins, and your users attack your own login server.' },
      { t: 'Late 401', d: 'A slow request that was sent with the old token can return a 401 *after* the refresh has finished. If the token has changed since it was sent, do not refresh again. Just repeat it with the new one.' },
      { t: 'Several tabs', d: 'Each tab has its own memory, but they share the cookie. Two tabs can refresh at the same time. `navigator.locks` gives you a lock for all tabs of the site. In addition, the server should accept the old token for a few more seconds.' },
      { t: 'What must not be repeated blindly', d: 'A 401 means that the server rejected the request before doing anything, so repeating is normally safe, even for a POST. A *timeout* is different: there you do not know. Do not mix the two cases.' },
    ],
    code: { title: 'One refresh for everybody', lang: 'js', src: `let accessToken = null;
let refreshing = null;                       // the shared promise

function refreshOnce() {
  // No await between the check and the assignment, so only one can start
  refreshing ??= fetch('/auth/refresh', { method: 'POST', credentials: 'include' })
    .then(async (res) => {
      // Only 401 means the session is over. A 503 means: try again later
      if (!res.ok) throw new Error(res.status === 401 ? 'session-expired' : 'refresh-failed');
      accessToken = (await res.json()).accessToken;
    })
    .finally(() => { refreshing = null; });
  return refreshing;
}

const send = (url, options, token) =>
  fetch(url, { ...options, headers: { ...options.headers, Authorization: 'Bearer ' + token } });

export async function api(url, options = {}) {
  if (refreshing) await refreshing;          // do not even start with an old token
  const used = accessToken;
  const res = await send(url, options, used);
  if (res.status !== 401) return res;

  if (accessToken === used) await refreshOnce();   // otherwise somebody already refreshed
  return send(url, options, accessToken);          // once, never in a loop
}` },
    weak: '“I make the access token valid for 24 hours.” Then the bug appears once a day instead of every 15 minutes, and a stolen token is useful for a whole day.',
    strong: 'You see that the ten refreshes **fight each other**, share one promise, repeat only once, and think of several tabs.',
    follow: [
      { q: 'Why not refresh with a timer shortly before the token expires?', a: 'It is a good addition and avoids most 401s. But it cannot be the only solution: the laptop was asleep, the clock is wrong, or the server has ended the session. Handling the 401 has to work in any case.' },
      { q: 'What does the user see when the session is really over?', a: 'A message and the login page, and after logging in they return to the page where they were. If they were filling in a form, I save the draft first. Being sent to an empty login page without a word is the most annoying version.' },
    ],
  },
  {
    id: 'reusable-component-design', icon: '🧰', short: 'A Modal with 30 props',
    q: 'Our shared Modal component has 30 props, and every team asks for another one. How would you design it so that it works for everyone?',
    testing: 'Whether you can design an **API for other developers**. At 7 years, you build things that others use. And whether you think of keyboard users without being reminded.',
    say: "Thirty props mean that the component tries to know every use case. I would turn it around: the Modal is responsible for the difficult things that are always the same, such as focus, the Escape key, the background and accessibility. The content belongs to whoever uses it. So instead of `showFooter`, `footerText` and `footerAlign`, I offer parts: `Modal.Title`, `Modal.Body`, `Modal.Footer`, and teams put into them what they need. For the simple case that everyone needs, such as “Are you sure?”, I build a small `ConfirmDialog` on top. And I would not write the focus handling myself. The browser's own `<dialog>` element or a library like Radix already does it properly.",
    deep: [
      { t: 'Composition instead of configuration', d: 'With configuration, you must know today what somebody will need tomorrow. With composition you give them building blocks. A new wish (“a video in the header”) then needs no change to your component.' },
      { t: 'Impossible combinations', d: '`isLoading`, `isError` and `isSuccess` as three booleans allow 8 combinations, and most make no sense. One prop `status: "loading" | "error" | "success"` allows only what exists. TypeScript then helps everyone who uses it.' },
      { t: 'What every modal has to do', d: 'Focus moves into it when it opens and **returns to the button** when it closes. The Tab key does not leave it. Escape closes it. The page behind cannot be used. Screen readers hear its title. `<dialog>` with `showModal()` gives you nearly all of this for free.' },
      { t: 'Controlled from outside', d: 'The parent decides whether it is open, through `open` and `onClose`. The modal only *asks* to be closed. Then the parent can say no, for example because there are unsaved changes.' },
      { t: 'Changing it without breaking 40 screens', d: 'Build the new version beside the old one, mark the old one as deprecated, and move the screens step by step, partly with a script. A shared component without a migration plan stays unchanged forever.' },
    ],
    code: { title: 'From 30 props to building blocks', lang: 'jsx', src: `// BEFORE: the component must know every wish
<Modal title="Delete?" showFooter footerAlign="right" okText="Delete" okColor="red"
       showCancel cancelText="Keep" hideCloseIcon bodyPadding={24} /* and 20 more */ />

// AFTER: the modal does the hard part, you decide the content
<Modal open={open} onClose={() => setOpen(false)} labelledBy="del-title">
  <h2 id="del-title">Delete this invoice?</h2>
  <p>You cannot undo this.</p>
  <footer>
    <Button onClick={() => setOpen(false)}>Keep</Button>
    <Button variant="danger" onClick={remove}>Delete</Button>
  </footer>
</Modal>

function Modal({ open, onClose, labelledBy, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!open) return undefined;
    dialog.showModal();                  // focus inside, page behind is blocked
    return () => dialog.close();         // focus goes back to the button
  }, [open]);
  return (
    <dialog ref={ref} aria-labelledby={labelledBy}
            onCancel={(e) => { e.preventDefault(); onClose(); }}>  {/* Escape: ask the parent */}
      {children}
    </dialog>
  );
}` },
    weak: '“I add a `customProps` object so that they can pass anything.” Now there is no API at all, and you can never change anything inside without breaking somebody.',
    strong: '**Composition**, no impossible states, accessibility as the core task, and a plan for the existing screens.',
    follow: [
      { q: 'How do Modal.Title and Modal share information without props?', a: 'Through a context inside the Modal, for example for the ID of the title. The parts read it by themselves. This is called the compound component pattern, and it is a very good use of Context, since the value hardly ever changes.' },
      { q: 'Two teams want different behaviour. When do you say no?', a: 'I ask whether at least three places need it. If only one team needs it, they build it on top of the parts. A bit of repeated code is cheaper than a wrong abstraction that everyone depends on.' },
    ],
  },
  {
    id: 'react-xss', icon: '💉', short: 'XSS in a React app',
    q: 'React protects against XSS, doesn’t it? Our users can write formatted comments with bold text and links. Is that safe?',
    testing: 'Whether you know **where React’s protection ends**. “React does it for us” is the start of the answer, not the end.',
    say: "React protects normal text: everything in curly braces is shown as text and is never executed. But there are gaps. As soon as we show formatted comments with `dangerouslySetInnerHTML`, React does nothing any more. Then I have to clean the HTML with a proven library such as DOMPurify, with a list of allowed tags. The second gap is links: a user can enter `javascript:` as an address, so I allow only http, https and mailto. If I can choose, I do not store HTML at all but Markdown or structured data, and render it as React components. And as a safety net, I set a Content Security Policy, so that a script that slips through is not executed.",
    deep: [
      { t: 'What an attacker does with XSS', d: 'Their script runs *as your user*. It can read the page, send requests with the user’s login, and show a fake password field. One comment is enough to reach everybody who opens the page.' },
      { t: 'Where React protects', d: '`<p>{comment}</p>` is safe, whatever is in it. `<script>` appears as visible text.' },
      { t: 'Where it does not', d: '`dangerouslySetInnerHTML`. Addresses from users in `href` or `src`. Direct access through a ref (`ref.current.innerHTML = …`). Libraries that insert HTML themselves, such as some editors and chart tooltips. JSON that is written into a `<script>` tag during server rendering.' },
      { t: 'Allow, do not forbid', d: 'A list of forbidden things is never complete. If you remove `<script>`, there is still `<img onerror=…>` and hundreds of other ways. Allow only what you need: `b, i, a, p, ul, li`. Do not write your own filter with regular expressions.' },
      { t: 'When do you clean it?', d: 'Always when *displaying*, because old data is in the database and the rules improve over time. Cleaning when saving is a useful addition, for example for emails and exports.' },
      { t: 'The safety net', d: 'A Content Security Policy without `unsafe-inline`: the browser runs only scripts that carry your nonce. It does not replace cleaning, but turns a disaster into an entry in your error report.' },
    ],
    code: { title: 'Safe formatted text and safe links', lang: 'jsx', src: `import DOMPurify from 'dompurify';

function Comment({ html }) {
  const clean = useMemo(() => DOMPurify.sanitize(html, {
    ALLOWED_TAGS: ['b', 'i', 'em', 'strong', 'a', 'p', 'ul', 'ol', 'li', 'br'],
    ALLOWED_ATTR: ['href'],
  }), [html]);
  return <div dangerouslySetInnerHTML={{ __html: clean }} />;
}

// "javascript:alert(1)" is a valid address, so check the protocol
function safeUrl(input) {
  try {
    const url = new URL(input);
    return ['http:', 'https:', 'mailto:'].includes(url.protocol) ? url.href : undefined;
  } catch { return undefined; }
}
<a href={safeUrl(user.website)} rel="noopener noreferrer nofollow">Website</a>` },
    weak: '“React escapes everything automatically.” For text, yes. But the question was about *formatted* comments, and that is exactly where it stops.',
    strong: 'You name the gaps, **clean with a list of allowed tags**, check links, and add a CSP as a second layer.',
    follow: [
      { q: 'Users can upload SVG images as avatars. Is that a problem?', a: 'It can be. An SVG can contain scripts. In an `<img>` tag they are not executed, but if someone opens the file directly on your domain, they are. I convert avatars to PNG or WebP, or serve uploads from a separate domain.' },
      { q: 'Does an HttpOnly cookie protect against XSS?', a: 'Only against stealing the token. The script can still send requests from the open page, and the browser adds the cookie. It limits the damage, but the hole must still be closed.' },
    ],
  },
  {
    id: 'frontend-testing', icon: '🧪', short: 'Tests pass, app is broken',
    q: 'We have 90% test coverage, yet bugs reach production every week, and the tests break with each small refactoring. What is wrong with our tests?',
    testing: 'Whether you have an **opinion about testing from experience**. Coverage tells you which lines ran, not whether anything was checked.',
    say: "It sounds as if the tests check *how* the code works and not *what* the user gets. If a test looks at internal state or counts function calls, it breaks with each refactoring, and still does not notice that the button does nothing. I would test like a user: find the button by its name, click it, and expect the message on the screen. I would mock as little as possible, only the network, for example with MSW. Most tests would be at this middle level: a whole page with its components. Then a few end-to-end tests in a real browser for what earns money, such as login and checkout. And each bug from production first gets a test that fails, then the fix.",
    deep: [
      { t: 'What coverage really says', d: 'A test that renders a component and expects nothing gives you 100 percent for this component. Low coverage is a warning. High coverage proves nothing. Ask instead: “If I break this line, does a test fail?”' },
      { t: 'Find things as a user does', d: '`getByRole("button", { name: "Pay" })` finds what a user sees and a screen reader announces. If you rename a CSS class, the test stays green. If the button loses its label, it fails, and that is right. Use `data-testid` only when nothing else works.' },
      { t: 'Too many mocks', d: 'If you mock the hook, the API function and the child component, you are testing your mocks. Then the backend renames a field, all tests are green, and the page is empty. Mock at the edge: the network.' },
      { t: 'Contract with the backend', d: 'This is where many “but the tests were green” bugs come from. Create the types from the OpenAPI schema, or check the answer with Zod. Then a renamed field is noticed in the build, not by the customer.' },
      { t: 'Flaky tests', d: 'A test that fails sometimes is worse than none, because everyone learns to press “run again”. Common reasons: a fixed waiting time, shared data, or the real date. Wait for something visible, and give each test its own data. Fix it or remove it, but do not live with it.' },
    ],
    table: { head: ['Level', 'What for', 'How many'], rows: [
      ['Static: TypeScript, ESLint', 'Typing mistakes, wrong field names', 'Everything'],
      ['Unit', 'Calculations and rules: prices, dates, permissions', 'Many, they are quick'],
      ['Integration (page + fake network)', 'What a user does on a page, with errors and empty lists', 'Most of your effort'],
      ['End to end (real browser, real backend)', 'Login, checkout: what must never break', 'A few, well maintained'],
    ] },
    code: { title: 'A test that breaks only when the user has a problem', lang: 'jsx', src: `// BREAKS ALL THE TIME, finds nothing
expect(useCartStore.getState().step).toBe(2);
expect(submitMock).toHaveBeenCalledTimes(1);

// TESTS WHAT MATTERS: the user sees an error and can try again
test('shows an error and allows another attempt when payment fails', async () => {
  server.use(http.post('/api/pay', () => new HttpResponse(null, { status: 503 }), { once: true }));
  const user = userEvent.setup();
  render(<Checkout />);

  await user.type(screen.getByLabelText('Card number'), '4242424242424242');
  await user.click(screen.getByRole('button', { name: 'Pay' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Payment did not work');

  await user.click(screen.getByRole('button', { name: 'Pay' }));   // the second time it works
  expect(await screen.findByText('Thank you for your order')).toBeInTheDocument();
});` },
    weak: '“We should increase the coverage to 100%.” You get more tests of the same kind: more work with each change, and just as many bugs.',
    strong: 'Test **behaviour instead of implementation**, mock only the network, and turn every production bug into a test.',
    follow: [
      { q: 'There is no time for tests. What do you test first?', a: 'What costs the most when it breaks: login, payment, permissions, and calculations with money. One end-to-end test for the main path is a good beginning and is written in an hour or two.' },
      { q: 'Are snapshot tests useful?', a: 'Rarely for entire pages. With each change they fail, and everyone updates them without looking. For small, stable output they are fine. For the look of a page, I prefer comparing screenshots, because a person can judge the difference.' },
    ],
  },
  {
    id: 'critical-framework-vulnerability', icon: '☢️', short: 'Critical hole in the framework',
    q: 'It is Friday evening. A critical security hole in your React framework is published: anyone can run code on your server without logging in. What do you do?',
    testing: 'Whether you can **judge quickly whether you are affected**, act in the right order, and remember that updating does not remove an attacker who is already inside.',
    say: "First I find out whether we are affected, from the official announcement and not from social media: which package, which versions, which features. I check the lockfile and what is really *running* in production, not only the main branch. If we are affected, I treat it as an incident. This does not wait until Monday, because attacks often begin within hours. I update to the smallest fixed version of our release line, not to the newest major version, run the most important tests, and deploy. If that takes longer, I use a firewall rule or switch off the part that is affected, but only to gain time. Afterwards I check the logs since the publication, and if there was any sign of an attack, I replace all secrets on that server.",
    deep: [
      { t: 'Am I affected?', d: 'Three questions: do we have the package (`npm ls`), in an affected version, and do we use the function in question? Be careful with the third one. If the announcement says that you may be affected even if you do not use it yourself, believe it.' },
      { t: 'Small step, not a big one', d: 'From 19.1.0 to 19.1.2 is a small correction and low risk. From 15 to 16 is a migration, and nobody should do that on a Friday night. Security fixes are normally provided for several release lines, exactly for this reason.' },
      { t: 'A firewall rule is not a solution', d: 'It recognises known attack patterns, and attackers change the pattern. It gives you an hour. Do not cancel the update because of it.' },
      { t: 'Look back', d: 'If the server was open for two days, updating closes the door, but perhaps somebody is already in the house. Look for unknown processes, unusual outgoing connections and new users. With containers: throw them away and start new ones from a clean image.' },
      { t: 'What makes the evening short', d: 'A pipeline that deploys in 15 minutes, tests you trust, dependencies that are never two years old, and a list of which application uses what. The work for this evening was done months before.' },
    ],
    flow: ['Read the official notice', 'Affected? Check what is RUNNING', 'Smallest fixed version', 'Main tests + deploy', 'Check the logs', 'Replace secrets if in doubt', 'Tell the team'],
    real: 'On 3 December 2025, the React team published CVE-2025-55182, with the highest possible score of 10.0. A specially built request to a server using React Server Components could run any code on it, without a login. Next.js and several other frameworks were affected as well, and an app could be vulnerable even if it did not define any server functions itself. Fixed versions (19.0.1, 19.1.2 and 19.2.1) were ready the same day. Further problems in the same area were found in the following weeks, so teams had to update more than once. Apps that use React only in the browser were not affected.',
    weak: '“Dependabot creates a pull request, and we merge it in the next sprint.” For a hole like this one, the next sprint is too late.',
    strong: '**Check, small update, deploy, look back.** And you know that a server that was open may already have been visited.',
    follow: [
      { q: 'Your tests fail after the update. Do you deploy anyway?', a: 'I look at what fails. If it is a side function, I deploy and accept the small bug, because the hole is worse. If login or payment fails, I first switch off or block the affected part, and then repair it. I do not make this decision alone but with the person responsible for the product.' },
      { q: 'How do you find out about such holes in time?', a: 'Automatic alerts for our dependencies, the security mailing lists of our main frameworks, and a clear rule about who looks at them, on weekends too. An alert in a channel nobody reads is no alert.' },
    ],
  },
];
