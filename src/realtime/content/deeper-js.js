/* Harder follow-ups for the JavaScript and TypeScript questions, keyed by question id (see content/index.js) */
export const FOLLOW_JS = {
  'js-spinner-never-shows': [
    { q: 'You split the work into tiny pieces with `setTimeout`. Why is it now much slower in total?', a: 'After a few nested levels, each timer waits at least 4 ms, and background tabs wait far longer. With 10,000 pieces that is 40 seconds of pure waiting. So I work for a time slice of about 10 ms and then give way once, with `scheduler.yield()` where it exists, or a `MessageChannel`.' },
    { q: 'The user clicks the button twice while the worker is running. What happens?', a: 'Two workers run, and the older one can finish last and show an old result. I disable the button during the run, or terminate the running worker before starting a new one. I also terminate it when the user leaves the view.' },
    { q: 'Sending 200 MB of rows to the worker freezes the page again. Why?', a: '`postMessage` copies the data, and the copying blocks the main thread. I can transfer an `ArrayBuffer`, which moves it without a copy. Better still, the worker fetches the data itself, so it never passes through the page.' },
  ],
  'js-lost-this': [
    { q: 'What is the difference between `bind`, `call` and `apply`?', a: '`call` and `apply` run the function now with the `this` I give, taking arguments one by one or as an array. `bind` does not run it: it returns a new function with `this` fixed for later, and binding that again cannot change it.' },
    { q: 'You write `items.forEach(cart.add)`. What is `this`, and what arguments arrive?', a: '`this` is `undefined`, so it throws. And `forEach` passes three arguments: the item, the index and the array. Even with `this` fixed, a method with a second optional parameter would receive the index. So I write `items.forEach((item) => cart.add(item))`.' },
    { q: 'Why does a method written as an arrow function in an object literal not work?', a: 'An arrow function takes `this` from the surrounding code, and an object literal does not create a scope. In a module that `this` is `undefined`. So I use the method form, `add(x) {…}`, and wrap or bind it where I pass it on.' },
  ],
  'js-async-loop': [
    { q: 'You remove the `try`/`catch` inside the worker. What happens when one row fails?', a: '`Promise.all` rejects at once, but the other nine workers keep taking rows, because nothing stops them. The script can report failure while it is still writing. So each row catches its own error. To stop early, the workers check a flag or an `AbortSignal`.' },
    { q: 'The API allows 100 requests per minute. Is a pool of ten enough?', a: 'No. A pool limits how many run **at once**, not how many start per minute. At 200 ms per call, ten workers send 3,000 a minute. I need a rate limiter that releases one start every 600 ms, and I still obey `Retry-After`.' },
    { q: 'The rows come from a 2 GB file. What changes?', a: 'I must not read it all into an array. I read it as a stream, row by row with `for await`, and stop reading while the pool is full, so memory stays flat. I save which rows are done, so that a restart does not begin again.' },
  ],
  'js-shared-reference': [
    { q: 'You use `structuredClone` on a class instance. What do you get back?', a: 'A plain object with the data. The prototype is gone, so the methods are missing and `instanceof` is false. Private fields are not copied. If I need a real copy of such an object, the class gets its own `clone` method.' },
    { q: 'How would you design the form so that this Cancel bug cannot happen?', a: 'The form never edits the saved object. It gets its own draft when editing starts, and every change creates new objects. Cancel throws the draft away and Save sends it. In React, the draft is separate state.' },
    { q: 'You compare the draft and the original with `===` to see whether anything changed. Does that work?', a: 'Not for a copy: `===` compares references, so a copy is never equal, even with the same content. With updates that reuse unchanged parts, equal references prove no change, but different ones prove nothing. I compare the fields, or the form keeps track of what was touched.' },
  ],
  'js-money-rounding': [
    { q: 'A discount applies to the whole order, and lines can be refunded one by one. How do you split it?', a: 'I split the discount over the lines in whole cents, give the leftover cents to some lines by a fixed rule, and **store** each share. A refund then returns exactly what was paid for that line. Calculating it again later can differ by a cent.' },
    { q: 'The currency has 8 decimals, as some crypto assets do. Are whole numbers still enough?', a: 'Not as ordinary numbers: with 8 decimals they stop being exact at about 90 million whole units. I use `BigInt` for the smallest unit, or a decimal library, and `NUMERIC` in the database. JSON cannot carry a `BigInt`, so amounts travel as text.' },
    { q: '`Math.round(-2.5)` gives `-2`. Why does that matter for refunds?', a: '`Math.round` rounds halves upwards, so 2.5 becomes 3 but -2.5 becomes -2. A refund calculated with negative numbers can then differ by a cent from the charge. I round the positive amount and apply the sign afterwards.' },
  ],
  'js-date-off-by-one': [
    { q: 'The column is a `DATE`, but the API returns `2026-03-04T18:30:00.000Z`. What happened?', a: 'The database driver turned the date into a JavaScript `Date` at local midnight, and JSON printed it in UTC. On a server in India that is the evening before. The `pg` driver does this by default, so I tell it to return `DATE` columns as text.' },
    { q: 'How do you work out somebody’s age today?', a: 'With calendar parts, not milliseconds: the difference of the years, minus one if today is before the birthday in the year. Dividing by 365.25 days goes wrong around the birthday. I also decide whose “today” counts, and what applies to 29 February.' },
    { q: 'A meeting is set for 2:30 on the night the clocks go forward. What happens?', a: 'That time does not exist in that zone, and on the night the clocks go back, it happens twice. Libraries and `Temporal` pick one or let you choose. I fix a rule, show the user the result, and test both nights.' },
  ],
  'js-promise-all-dashboard': [
    { q: 'The account request fails. What happens to the other five?', a: 'The function rejects, and the five keep running for nothing. They are inside `allSettled`, so they cause no unhandled rejection. To stop them, I give them the signal of one `AbortController` and abort it when the required call fails.' },
    { q: 'Each widget has a 3-second timeout and one retry. How long can a user wait?', a: 'More than six seconds for that widget, with the pause between the tries. So I set a budget for the whole widget, for example one signal of 4 seconds shared by both attempts. And the page itself should not wait for it at all.' },
    { q: 'The news service is down for an hour. Do you keep calling it on every page load?', a: 'No, or every user waits 3 seconds for nothing. A circuit breaker in the backend notices the failures, answers “not available” at once for a while, and tries one request now and then. The last good news with its time is often better than an empty box.' },
  ],
  'js-debounce-throttle': [
    { q: 'The user types without a pause for ten seconds. What does your debounce send?', a: 'Nothing until they stop. For search that is usually fine. For auto-save it is not, so I add a maximum wait, which runs at least every few seconds even while typing goes on. Lodash calls it `maxWait`.' },
    { q: 'A throttle simply ignores calls during the interval. The user stops scrolling in the middle of one. What is wrong?', a: 'The last position is never handled, so the screen shows an old state. A good throttle remembers the latest arguments and runs once more when the interval ends. That last call is the part people forget.' },
    { q: 'You abort the old request. Does the server stop working on it?', a: 'Not necessarily. The browser closes the connection and ignores the answer, but the server may finish its query unless it watches for the closed connection. Abort protects the screen from old answers. Debounce is what reduces the load.' },
  ],
  'js-closure-in-loop': [
    { q: 'Where does the same kind of bug appear in React?', a: 'A function created in one render keeps that render’s props and state. A timer or listener set up once with an empty dependency array keeps reading the first values. I use the functional update, such as `setCount((c) => c + 1)`, the right dependencies, or a ref.' },
    { q: 'The handlers use the index from the loop, and the list is then sorted. Is it still right?', a: 'No. `let` keeps the index of that round, but after sorting or deleting, that position holds another item. The handler should keep the item’s ID and not its position.' },
    { q: 'How would you keep a counter private without a closure?', a: 'A class with a private field, `#count`. It cannot be read from outside, and all instances share the methods on the prototype, while a closure creates new functions for each counter. Either is fine, so I follow the style of the codebase.' },
  ],
  'js-zero-becomes-default': [
    { q: 'What do `||=` and `??=` do?', a: 'The same two rules for assignment. `x ||= 10` replaces any falsy value, including 0. `x ??= 10` assigns only if `x` is `null` or `undefined`. The right side is only evaluated when it is needed.' },
    { q: 'In an update request the field is sometimes missing and sometimes `null`. Should both mean the same?', a: 'Often not. Missing can mean “do not change it”, and `null` can mean “remove it”. With `??` or a default value I lose that difference. Then I check whether the key is there at all, and write the meaning into the API contract.' },
    { q: 'What does `user?.discount ?? 10` do when `user` is `null`, and is that good?', a: '`?.` gives `undefined`, and `??` then supplies 10. That can hide a bug: if a logged-in user must exist here, quietly giving 10% is wrong. I use `?.` only where a missing value is really expected.' },
  ],
  'js-big-id-changes': [
    { q: 'Your Node server runs `Number(req.params.id)`. Is that the same problem?', a: 'Yes. The URL carries text, which is safe until `Number` rounds it. The query then finds the neighbouring ID, and without an ownership check it may return somebody else’s order. I keep the text, check that it is only digits, and let the database convert it.' },
    { q: 'Two different IDs become equal. What else can go wrong besides the wrong page?', a: 'Everything that uses the ID as a key: a list updates the wrong row, a cache returns another order, and removing duplicates drops a real one. A delete or refund can hit the wrong record, so I also check the logs for damage already done.' },
    { q: 'Why did no test catch this, and what test would?', a: 'Test data uses small IDs. I add one above `Number.MAX_SAFE_INTEGER` and send it the whole way: database, API and client. I also state in the API schema that every ID is a string.' },
  ],
  'js-sort-surprise': [
    { q: 'Every column can be sorted, including dates. How do you write the comparison?', a: 'One per type, chosen by column: numbers by subtraction, text with one shared collator, dates by their time value. Text such as `2026-03-05` sorts correctly, but `05/03/2026` does not. Missing values stay last in both directions.' },
    { q: 'Why not sort ascending and call `reverse()` for descending?', a: 'Reversing also reverses equal items, so an earlier sort by name comes out backwards within each price. And missing values move to the top. I flip the sign of the comparison for that column instead.' },
    { q: 'Sorting 100,000 rows freezes the page. What do you do?', a: 'First I make each comparison cheap: work out the sort key once per row, and reuse one collator. If it is still slow, I sort in a Web Worker, or on the server, which is usually right when the user sees one page anyway.' },
  ],
  'js-memoize-live': [
    { q: 'The function takes a user ID and an options object. What key do you use?', a: 'The caller says what matters, for example the ID plus the sorted list of fields. With my default key only the first argument counts, so calls with different options would share one result. That default is convenient and risky.' },
    { q: 'The user’s data changes. How does your cache find out?', a: 'It does not. Only the time limit helps. I add a `delete(key)` method and call it after a change. With several servers that is not enough, because each has its own copy. Then the cache moves to a shared store, or the time limit must be short.' },
    { q: 'Can your size limit throw out a request that is still running?', a: 'Yes. The callers who already hold the promise still get their answer, but the next caller starts a second request. Usually that is acceptable. If it must never happen, I keep running requests in a separate map until they finish.' },
  ],
  'js-layout-thrashing': [
    { q: 'Each component separates reads and writes correctly, and the page still thrashes. Why?', a: 'Each is right on its own, but together their reads and writes take turns. All measuring and changing has to go through one scheduler: first every read, then every write, once per frame, for example with `requestAnimationFrame`.' },
    { q: 'Images load later and change the height of the cards. What do you do?', a: 'I reserve the space with `width` and `height` or `aspect-ratio` on the image, so nothing jumps. Where content really changes later, a `ResizeObserver` tells me, and I do not measure again and again.' },
    { q: 'Someone suggests `will-change: transform` on all 300 cards. Good idea?', a: 'No. It asks the browser to keep a separate layer for each one, which costs graphics memory and can make things slower. I add it only to an element that is about to move, after measuring that it helps.' },
  ],
  'js-tab-eats-memory': [
    { q: 'The WebSocket reconnects now and then. What can leak there?', a: 'If each reconnect adds listeners and timers without removing the old ones, there are hundreds after a day, and each message is handled many times. So each connection has its own `AbortController`, which I abort before I open the next one.' },
    { q: 'The JavaScript heap stays flat, but the tab still grows to 2 GB. Where is it?', a: 'Outside the heap: images, canvases, video or object URLs. The browser’s task manager shows the whole tab. A chart that creates a new canvas on each update without destroying the old one is a common cause, and `URL.revokeObjectURL` is often forgotten.' },
    { q: 'How do you know the fix works without waiting a day?', a: 'A script that opens and closes the view, or sends thousands of fake messages, while I record the heap after forced garbage collection. With Playwright it can run in CI. If it stays flat after many rounds, it is fixed.' },
  ],
  'js-event-delegation': [
    { q: 'The table sits in a modal that calls `stopPropagation` on clicks. Does your code still work?', a: 'Yes, because the event reaches the table before it reaches the modal. A listener on `document` would never hear it. That is why I delegate from the nearest stable parent and not from `document`.' },
    { q: 'How do you delegate focus or hover, when `focus` and `mouseenter` do not bubble?', a: 'For focus there are `focusin` and `focusout`, which bubble. For hover I use `mouseover` and check with `relatedTarget` that the pointer really came from outside the row. Often CSS `:hover` is enough and needs no script.' },
    { q: 'A user deletes a row with the keyboard. Where is the focus afterwards?', a: 'Enter or space on a real button sends a click, so deleting works. But the focused button disappears with the row, and the focus jumps to the start of the page. I move it to the next row’s button and announce that the row was deleted.' },
  ],
  'ts-crash-with-green-types': [
    { q: 'The API adds a new field. Does your schema reject the answer?', a: 'No. `z.object` drops unknown fields from the result without an error, which is good for compatibility. If I must keep them, I use a loose object. I reject extra fields only for input where they are a warning sign.' },
    { q: 'The backend adds a new status value that your schema does not list. What happens?', a: 'The whole answer fails, so a small backend change can blank a page in old browser tabs. For lists that may grow, I accept any string, map unknown values to “other” in one place and show a neutral label.' },
    { q: 'Which data in a typical app is still unchecked?', a: 'Environment variables, `localStorage`, URL parameters, messages from `postMessage` and WebSockets, and database rows that are only typed, not checked. `localStorage` is the forgotten one: it may hold data written by last year’s version.' },
  ],
  'ts-migrate-js-project': [
    { q: 'A colleague converts a file and adds `any` in 30 places. CI is green. Is that progress?', a: 'Very little. The file is TypeScript in name only, and its callers now trust types that say nothing. I count `any` as well as errors, forbid explicit `any` in converted files, and ask for `unknown` with a check.' },
    { q: 'A library without types returns different shapes. How do you handle it?', a: 'I write a thin wrapper with the signature we really use, and check the result there. The rest of the code imports only the wrapper. The uncertainty stays in one file, and replacing the library later touches only that file.' },
    { q: 'Can you get type checking before converting any file?', a: 'Yes. `// @ts-check` at the top of a file, or `checkJs`, checks JavaScript, and JSDoc comments add types. I switch it on file by file, because over 200,000 lines the noise would be too much.' },
  ],
  'ts-impossible-states': [
    { q: 'A library gives you `{ loading, error, data }` anyway. What do you do?', a: 'I convert it into the union at the boundary, in one function that also decides what an odd combination means, such as old data together with a new error. The screens only see the valid states.' },
    { q: 'Why does `const { status, data } = state` give a compile error?', a: '`data` exists only in the success case, so it cannot be taken from the whole union. I check `state.status` first and read `state.data` inside that branch. The error is the union doing its job.' },
    { q: 'Two requests overlap and the older one finishes last. Does the union protect you?', a: 'No. It rules out impossible combinations, not wrong timing: the old answer is a perfectly valid success with old data. I cancel the earlier request, or remember which one is the latest and ignore the others.' },
  ],
  'ts-swapped-ids': [
    { q: 'The IDs come from the database. Where do they get the brand?', a: 'In the data layer, in one place: the function that turns a row into an object applies `toOrderId`. Some query tools can carry the brand from the schema. If `as OrderId` is spread over the code, the protection is gone.' },
    { q: 'Does the brand survive `JSON.stringify` and `localStorage`?', a: 'The string does, the brand does not, because it only existed for the compiler. What comes back from storage or the network is a plain string, so it goes through the checking function again.' },
    { q: 'A logging function should accept any ID. How do you type it?', a: 'As `string`, because a branded string is still a string. Only the other direction is refused. If the function returns the ID, a generic such as `<T extends string>(id: T): T` keeps the brand.' },
  ],
  'ts-slow-typecheck': [
    { q: 'Is `skipLibCheck` safe?', a: 'It skips checking declaration files, including your own `.d.ts` files, while your code is still checked against them. Conflicts between two libraries’ types can go unnoticed. Most applications accept that. For a library you publish, I check the declarations in CI.' },
    { q: 'Why can an explicit return type make the check faster?', a: 'Without it, the compiler works the type out from the function body, and a large inferred type may be repeated in every file that uses it. With a named type, it only has to check the body against that name.' },
    { q: '`tsc` is fast on the command line, but the editor is slow. What is different?', a: 'The editor runs a language server that may use another TypeScript version, load several projects and run plugins and lint on each keystroke. I check the version it uses, read its log and switch plugins off one by one.' },
  ],
  'ts-frontend-backend-drift': [
    { q: 'You add a required field to a request. What happens to last month’s mobile app?', a: 'It does not send the field, so every request fails. A new request field starts as optional with a default on the server, until the old versions are gone or forced to update.' },
    { q: 'The server is deployed first and now sends an extra field. Does anything break in open tabs?', a: 'No, `z.object` drops fields it does not know. But a removed field or a new enum value makes `parse` throw. So I add on the server first, and remove there only after no client uses it.' },
    { q: 'A change that breaks clients cannot be avoided. What do you do?', a: 'I run old and new side by side, such as `/v2/orders`, on the same logic, announce an end date, watch who still calls the old one and contact them before switching it off.' },
  ],
  'ts-write-generic': [
    { q: 'What type does `groupBy(tasks, "owner").get("Zed")` have?', a: '`Task[] | undefined`, because `get` on a `Map` may always find nothing, and `owner` is any string, so the compiler cannot know which keys exist. I write `?? []` where I use it.' },
    { q: 'Should `groupBy` accept a field that holds objects?', a: 'It compiles, but objects are compared by reference, so each item may get its own group. I can restrict `K` to fields with primitive values using a mapped type. It makes the signature harder to read, so I do it only for a widely used helper.' },
    { q: 'Why is the parameter `readonly T[]` and not `T[]`?', a: 'It promises that the function does not change the list, and it lets callers pass a read-only array, which a `T[]` parameter refuses. For input that is only read, it is the more useful signature.' },
  ],
  'ts-strict-has-holes': [
    { q: 'You check `map.has(key)` and then use `map.get(key).amount`. Why does TypeScript still complain?', a: 'The compiler does not connect the two calls, so `get` still may return `undefined`. I call `get` once, keep the result and check that. It also saves one lookup.' },
    { q: 'You narrowed `order.note` to a string, then called a function. Can the type now be wrong?', a: 'Yes. If that function removes the note from the same object, TypeScript still believes it is a string, because it does not follow side effects. Copying the value into a `const` before the call is safe.' },
    { q: 'Would you switch on `noUncheckedIndexedAccess` in a large old project?', a: 'Only after counting the errors. The temptation is to silence them all with `!`, which is worse than leaving the setting off. I turn it on package by package and fix them properly.' },
  ],

  /* ---------- TypeScript, second batch ---------- */
  'ts-object-keys-string': [
    { q: 'Your `FIELDS` list checks that each name exists. Does it tell you when someone adds a field to `User` that should be shown?', a: 'No. `satisfies readonly (keyof User)[]` only says that every entry is a field, not that every field is listed. If forgetting one would be a bug, I write an object instead, typed as `Record<keyof User, boolean>`. Then the compiler asks me for a decision, true or false, about each new field.' },
    { q: 'Does `for (const key in user)` behave differently?', a: 'The type is the same, `string`, for the same reason. At runtime it is wider: `for…in` also walks the inherited properties that are enumerable, while `Object.keys` gives only the object’s own. So it is even less safe to assume which keys will come.' },
    { q: 'In which order do you get the keys? Can you rely on it?', a: 'Text keys come in the order they were added, but keys that look like whole numbers come first, in number order. So `{ b: 1, 10: 2, 2: 3 }` gives `2, 10, b`. For a screen or a CSV file I do not rely on it. My field list decides the order.' },
  ],
  'ts-typo-not-reported': [
    { q: 'The parameter accepts one of two shapes, `{ url: string }` or `{ host: string; port: number }`. Is the check as strict?', a: 'Less strict. A literal with both `url` and `port` is accepted, because each name exists in one of the shapes. If the two must not be mixed, I give them a `kind` field to tell them apart, or mark the other shape’s fields as `never`.' },
    { q: 'The option is `timeout?: number`, and someone passes `timeout: 5`, meaning seconds. Does anything catch that?', a: 'No. 5 is a perfectly good number, so the client gives up after 5 milliseconds. I put the unit in the name, `timeoutMs`, as the last part of the example does. It costs nothing, and whoever reads the call can see it.' },
    { q: 'How would you stop this class of mistake across a large team?', a: 'Make it hard to write. One function creates every HTTP client in the project and requires `timeoutMs`, and a lint rule forbids creating one directly with the library. Then there is one place to get right, and a reviewer only has to watch that place.' },
  ],
  'ts-return-depends-on-input': [
    { q: 'With the list version, can the caller match the users to the IDs by position?', a: 'No, and the type `User[]` does not say so. The database returns no row for an unknown ID, and usually in any order. So I never match by position. I put the result into a `Map` from ID to user, and a missing ID is then visible.' },
    { q: 'With overloads, what type do you get from `ids.map(load)`?', a: 'The wide one. When an overloaded function is passed as a value, TypeScript infers from the last signature only, so each result is a promise of `User | User[] | undefined`. I write `ids.map((id) => load(id))`, or use the separate `loadUser`.' },
    { q: '`loadUser` runs one query. What happens in a loop over 200 orders?', a: '200 queries. The list version exists for exactly this: I collect the IDs, load them once with `loadUsers`, and look each user up in a map. If the calls come from many separate places in one request, a small batching loader does the collecting for me.' },
  ],
  'ts-partial-too-loose': [
    { q: 'A request body arrives as JSON. What actually stops `role: "admin"`?', a: 'A strict schema at the entrance, for example a Zod object with only `name`, `language` and `nickname`, made `.partial()` and `.strict()`. An unknown field such as `role` is refused with a 400. Without it, my function would spread the role onto the user, because the type does not exist at runtime.' },
    { q: 'Two people edit the same user at the same time. Do partial changes solve that?', a: 'Only for different fields, and only if each request writes just the fields it sends. If both change the name, the last one wins and nobody is told. For that I add a version number: the update carries the version it read, the row changes only if it still matches, and otherwise I answer 409.' },
    { q: '`Pick` protects you from new fields. What happens when someone renames `name` to `displayName`?', a: 'The compiler stops at the `Pick`, because `name` is no longer a key, which is what I want. What it cannot see are clients that still send `name`. With a strict schema they get an error, and without one the change is ignored in silence. For a public API I accept both names for a while.' },
  ],
  'ts-node-runs-enum': [
    { q: 'The project is a NestJS service with decorators. Can it run this way too?', a: 'No. Node only removes types, and a decorator is not a type: it is code that has to be translated. The file fails with a syntax error. A framework that relies on decorators still needs a real compiler step.' },
    { q: 'How do you make sure nobody breaks “runs without a build” again?', a: '`erasableSyntaxOnly` catches it in the editor, and CI does both: `tsc` checks the types, and the tests are run by Node itself, with nothing in between. A test runner that compiles the files first would hide exactly the error that production would hit.' },
    { q: 'Your path aliases such as `@/lib` stop working. What do you use instead?', a: 'Node does not read the `tsconfig`, so I use what Node itself understands: the `imports` field in `package.json`, with names that start with `#`. With the `nodenext` or `bundler` setting, the compiler reads the same field, so both agree.' },
  ],
  'ts-express-req-user': [
    { q: 'A test sets `req.user` by hand and passes. What does it not prove?', a: 'That the middleware runs on that route at all, or in the right order. The type is a promise about shape, not about wiring. So I also have a test that calls each protected route without a token and expects a 401.' },
    { q: 'The user is logged in but is not an admin. Is that `currentUser`’s job?', a: 'No. It only answers “who are you?”, and no user means 401. A known user who is not allowed gets 403. So I write a second function, `requireRole(req, "admin")`, which calls `currentUser` first.' },
    { q: 'Your middleware puts the decoded token into `req.user`. Is it then really an `AuthUser`?', a: 'Not by itself. Assigning it is just another claim, and an old token may have no `role`. I check the decoded content with a schema in the middleware, so a bad token ends there as a 401 and not as `undefined` deep inside a service.' },
  ],
  'ts-guard-that-lies': [
    { q: 'The server starts sending an extra field. Does your `isUser` accept it, and what do you get?', a: 'It accepts it, because a Zod object ignores unknown fields. But `isUser` leaves the original object as it was, so the extra field is still there and is logged or copied with the rest. If that matters, I use the value that `parse` returns, which has only the known fields.' },
    { q: 'Could `as` or `satisfies` do the job instead of a guard?', a: 'Neither checks anything at runtime. `data as User` is the same unproven claim as the guard, only without a function around it. `satisfies` is for values written in the code, which the compiler can see. It cannot look inside data that arrives later.' },
    { q: 'The other team’s API sometimes sends `address: null`. Do you change the type or reject the data?', a: 'First I find out whether null is allowed. If it is real, the type says `Address | null`, and the compiler shows me every place that must handle it. If it is their bug, I reject it at the entrance, log which field, and tell them. Loosening the schema quietly only moves the crash further inside.' },
  ],
  'ts-typed-routes-live': [
    { q: 'Does `encodeURIComponent` make every value safe?', a: 'No. A value that is exactly `..` passes unchanged, and the browser turns `/users/../orders` into `/orders`. An empty value gives `//`. So `link` should also refuse `.`, `..` and the empty text at runtime. No type can do that part.' },
    { q: 'Someone passes `{ id: "7", page: "2" }`. Is the extra `page` reported?', a: 'If it is written directly in the call, yes, by the excess property check. If the same object is first put into a variable, it is accepted and ignored. Query parameters need their own typed argument.' },
    { q: 'The path comes from a menu entry stored in the database. What now?', a: 'Then the types cannot help, because the path is only a `string`, and `link` rightly refuses it. I check it against `ROUTES` at runtime, and check all stored entries in a start-up test, so a wrong one is found before a user clicks it.' },
  ],
};
