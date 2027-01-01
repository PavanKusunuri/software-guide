/* Real-time questions, eighth batch: TypeScript. */
export const TS8 = [
  {
    id: 'ts-object-keys-string', icon: '🗝️', short: 'Object.keys gives string[], and TypeScript complains',
    q: 'You loop over Object.keys(user) and write user[key]. TypeScript reports an error, although it is “obviously” correct. Is that a mistake in TypeScript? And what do you write instead?',
    testing: 'Whether you ask **why** the compiler complains before you silence it.',
    say: "It is annoying, but it is not a mistake. A type in TypeScript says which fields an object has *at least*. It may have more. My `User` can have a password field at runtime that the type knows nothing about, for example because someone passed in a larger object. So `Object.keys` can only promise: these are texts. If it returned `keyof User`, that would be a lie. What do I write? If I know the fields, I list them myself: a constant array with `as const`. Then I also decide what is shown and in which order. If the object is really a dictionary, I use `Record<string, Price>` or a `Map`. And only if I create the object right here and nobody else can touch it, I allow myself a small helper with `as`.",
    plain: 'The label on a box says “contains at least: a cup and a plate”. You take out everything inside and are surprised by a knife. The label did not lie, because it said “at least”. If you want only the cup and the plate, take out exactly those two.',
    deep: [
      { t: '“At least”, not “exactly”', d: 'TypeScript compares structure. An object with more fields may be passed wherever fewer are expected. This is what makes the language practical, and here you see the price.' },
      { t: 'The danger is real', d: 'A loop over all keys that prints a user also prints `passwordHash` as soon as someone passes the row straight from the database. The error message protects you from exactly this.' },
      { t: 'Object.entries', d: 'The values have a type, but the keys are still `string`. For a `Record<string, number>`, this is just right.' },
      { t: 'as const', d: 'Without it, `["name", "email"]` is a `string[]`. With it, TypeScript remembers the exact two texts, and `user[field]` works.' },
    ],
    code: { title: 'Choose the fields yourself', lang: 'ts', src: `interface User { name: string; email: string; age: number }

export function printAll(user: User) {
  for (const key of Object.keys(user)) {
    // @ts-expect-error  key is string, it could be any field
    console.log(user[key]);
  }
}

// Better: you decide which fields, in which order
const FIELDS = ['name', 'email'] as const satisfies readonly (keyof User)[];

export const toLines = (user: User) => FIELDS.map((f) => \`\${f}: \${user[f]}\`);

const row = { name: 'Asha', email: 'asha@example.com', age: 31, passwordHash: 'secret' };
console.log(Object.keys(row satisfies User));   // the fourth key is really there
console.log(toLines(row));                      // only the two chosen ones

// Real dictionary: the keys are data, so string is right
export const total = (cart: Record<string, number>) =>
  Object.values(cart).reduce((sum, n) => sum + n, 0);` },
    weak: '“I write as any behind it.” Then it is quiet, and one day the password hash is in the export.',
    strong: 'You explain **“at least these fields”**, and choose the solution by whether the keys are known or data.',
    follow: [
      { q: 'When would you still use the helper with as?', a: 'For an object that I create in the same file as a constant, such as a table of colours. Nobody can add a field there. I name it clearly, for example `typedKeys`, and it does not go into the shared tools folder, or it will be used for data from outside.' },
      { q: 'What does satisfies do in your example?', a: 'It checks that every entry really is a field of `User`. If someone renames `email`, the list shows an error. But unlike a type annotation, the exact texts remain known. Otherwise `FIELDS` would again be a list of all possible keys.' },
    ],
  },
  {
    id: 'ts-typo-not-reported', icon: '🔤', short: 'A typing mistake, and no error',
    q: 'Someone wrote timeOut instead of timeout in the options for an HTTP client. The compiler said nothing, and in production requests hung for two minutes. If you write the same object directly into the call, the error appears. Explain the difference.',
    testing: 'Whether you know the special check for **object literals**, and when it is lost.',
    say: "TypeScript normally accepts additional fields. But for an object that I write directly into the call, there is a stricter check: an unknown field there can only be a typing mistake, so it is reported. As soon as I put the object into a variable first, this check disappears, because the object could be used elsewhere too. And since `timeout` is optional, nothing seems to be missing either. So the mistake goes through on both sides. The fix: give the variable its type, either with `: ClientOptions` or with `satisfies ClientOptions`. Then it is checked where I write it. I also make important options required. For a timeout, “I forgot it” should not be possible, because the default of many libraries is to wait for ever.",
    plain: 'At the counter, the clerk checks your form while you are standing there: “timeOut? We do not have that field.” If you send the form by post in a folder, they only take out what they need and ignore the rest. You never learn that something was wrong.',
    deep: [
      { t: 'The name', d: 'It is called the *excess property check*. It applies to literals only: in a call, in an assignment with a type, and in a `return` with a declared type.' },
      { t: 'The second safety net has holes', d: 'If all fields of a type are optional, TypeScript reports an object that has *none* of them. But as soon as one field is right, such as `retries`, it is satisfied.' },
      { t: 'Spread hides it too', d: '`{ ...defaults, ...overrides }`: the fields that come from the spread are not checked. So give `overrides` its own type.' },
      { t: 'Functions without a return type', d: '`map(x => ({ nmae: x }))` has no error at this place, but far away where it is used. A declared return type moves the error to where it is made.' },
    ],
    code: { title: 'Lost and found again', lang: 'ts', src: `interface ClientOptions { retries?: number; timeout?: number }
declare function createClient(o: ClientOptions): void;

// @ts-expect-error  directly in the call: "timeOut" does not exist
createClient({ retries: 2, timeOut: 5000 });

const options = { retries: 2, timeOut: 5000 };
createClient(options);                               // no error (!)

// Checked where it is written
// @ts-expect-error  unknown field
const a: ClientOptions = { retries: 2, timeOut: 5000 };
const b = { retries: 2, timeout: 5000 } satisfies ClientOptions;
createClient(b);

// Best: forgetting it is impossible
interface SafeOptions { retries?: number; timeoutMs: number }
export function createSafeClient(o: SafeOptions) { return o; }
// @ts-expect-error  timeoutMs is missing
createSafeClient({ retries: 2 });` },
    weak: '“TypeScript is just not reliable.” It did what it promises. If you know the rule, you can rely on it.',
    strong: 'You explain **why the variable changes everything**, and make the important option required.',
    follow: [
      { q: 'Type annotation or satisfies: which one do you take?', a: 'With the annotation, the variable has exactly this type, and `b.timeout` is then `number | undefined`. With `satisfies`, it is checked, but keeps the exact type, so `number`. For configuration I like `satisfies`. For function parameters and public things I write the annotation.' },
      { q: 'What about options from a JSON file?', a: 'There, no type helps, as TypeScript does not see the content at build time. I check it at startup with a strict schema that rejects unknown fields. Then the service does not start and says “timeOut is unknown”, instead of hanging three weeks later.' },
    ],
  },
  {
    id: 'ts-return-depends-on-input', icon: '🪞', short: 'Every caller needs a cast',
    q: 'load(id) returns a user, and load([id1, id2]) returns a list. The return type is User | User[]. Now “as User” stands behind every call. How do you improve it?',
    testing: 'Whether you notice that **casts at the call are a sign** of a wrong signature.',
    say: "If every caller has to correct the type, the function is described badly. We know more than we say: text in, one user out. List in, list out. The compiler should know this connection too. There are three ways. Overloads: I write two signatures above the function, one per case. This is easy to read and enough here. A generic with a condition: more flexible, but the inside becomes ugly and needs casts itself. And the third, my favourite: two functions, `loadUser` and `loadUsers`. No trick, clear names, and easy to search for. I would suggest that first. If the function is already used in 200 places, I take overloads, since then I do not have to touch any call and can remove all the casts.",
    plain: 'A machine sells single tickets and books of ten through the same slot, and the label says “ticket or book”. Every customer has to look first. Two slots with two labels, and nobody has to look any more.',
    deep: [
      { t: 'How overloads work', d: 'The compiler tries the signatures from top to bottom and takes the first one that fits. The last line with the body is not visible to callers.' },
      { t: 'The weak spot', d: 'If the caller has a `string | string[]`, none of the two fits. You need a third signature for that. And inside the function, the compiler hardly checks whether you keep your promise.' },
      { t: 'The conditional type', d: '`T extends string ? User : User[]` calculates the result. But the compiler cannot resolve it inside the function, so you need casts there. Good for libraries, usually too much in an app.' },
      { t: 'The same smell elsewhere', d: 'Boolean switches: `load(id, true)` returns something else than `load(id, false)`. Or `find()` that returns `null` or throws, depending on an option. Two names are nearly always better.' },
    ],
    code: { title: 'Two functions, or overloads', lang: 'ts', src: `interface User { id: string; name: string }
declare const db: { users: { byIds(ids: string[]): Promise<User[]> } };

// First choice: two names, no tricks
export const loadUsers = (ids: string[]): Promise<User[]> => db.users.byIds(ids);
export async function loadUser(id: string): Promise<User | undefined> {
  return (await loadUsers([id]))[0];
}

// If 200 places already use the one function: overloads
export function load(id: string): Promise<User | undefined>;
export function load(ids: string[]): Promise<User[]>;
export function load(ids: string | string[]): Promise<User | undefined | User[]>;
export function load(ids: string | string[]): Promise<User | undefined | User[]> {
  return Array.isArray(ids) ? loadUsers(ids) : loadUser(ids);
}

export async function demo(either: string | string[]) {
  const one = await load('u1');            // User | undefined
  const many = await load(['u1', 'u2']);   // User[]
  const any = await load(either);          // thanks to the third signature
  return [one?.name, many.length, any] as const;
}` },
    weak: '“I return any, then no cast is necessary.” Then nothing is checked any more, for the caller and everything that follows.',
    strong: 'You read the casts as a **symptom**, suggest two functions first, and know the limits of overloads.',
    follow: [
      { q: 'Your loadUser returns User | undefined. Is that not annoying as well?', a: 'It is honest: the ID may not exist. The caller must decide what happens then. If in 90% of cases it is an error, I add `getUserOrThrow`. Then the name says what happens, and the type no longer contains `undefined`.' },
      { q: 'How do you change a function that is used in 200 places?', a: 'In small steps. First, add the overloads, so that nothing breaks. Then remove the unnecessary casts, which a lint rule finds: `no-unnecessary-type-assertion`. After that, bring in the new names, mark the old function as `@deprecated`, and remove it when nobody uses it any more.' },
    ],
  },
  {
    id: 'ts-partial-too-loose', icon: '🧾', short: 'Partial<User> lets everything through',
    q: 'The function updateUser(id, changes: Partial<User>) has caused three bugs: someone changed the id, someone sent an empty object, and once a name was overwritten with undefined. How do you describe the changes better?',
    testing: 'Whether you see a type as a **description of what is allowed**, and not as the shortest thing that compiles.',
    say: "`Partial<User>` says: any field, all of them optional. That is much more than I want to allow. So I turn it around, and name what may be changed: `Pick<User, 'name' | 'language'>`, and make these optional. Then the ID is out, and also every new field that someone adds to the user later. For the second bug, the empty object: a type can force at least one field, but the message is hard to understand. I would simply check it at runtime. The third is the sneakiest: for TypeScript, an optional field may also be explicitly `undefined`. When I then spread it, it overwrites the good value. The option `exactOptionalPropertyTypes` separates “not there” from “undefined”. And for deleting on purpose, I use `null`.",
    plain: 'You give a tradesman a slip: “Change whatever you like.” They repaint the walls and also replace the front door. Write instead: “You may change: wall colour, lamp.” Whatever is not on it stays as it is, including things you buy next year.',
    deep: [
      { t: 'Pick or Omit', d: '`Omit<User, "id">` allows everything else, including the `role` field that is added tomorrow. `Pick` only allows what you have named. For writing always `Pick`, for reading `Omit` is often fine.' },
      { t: 'Omit does not check the name', d: '`Omit<User, "idd">` compiles without an error and removes nothing. With `Pick`, a typing mistake is an error.' },
      { t: 'Omit and unions', d: '`Omit` on a discriminated union mixes all variants into one, and the connection is lost. You need a version that treats each variant separately.' },
      { t: 'Three different wishes', d: 'Not there: leave it as it is. `null`: delete it on purpose. A value: set it. If the type cannot say this, someone will guess.' },
      { t: 'It does not replace the check', d: 'The type disappears at build time. The server must still filter the fields of the request, or anyone can send `role`.' },
    ],
    code: { title: 'Name what may be changed', lang: 'ts', src: `interface User {
  id: string; name: string; language: 'en' | 'de'; nickname: string | null; role: 'user' | 'admin';
}

// New fields of User are NOT changeable until someone adds them here
export type UserChanges = Partial<Pick<User, 'name' | 'language' | 'nickname'>>;

export function applyChanges(user: User, changes: UserChanges): User {
  // Throw away undefined: "not given" must not overwrite anything
  const given = Object.fromEntries(
    Object.entries(changes).filter(([, value]) => value !== undefined)) as UserChanges;
  if (Object.keys(given).length === 0) throw new Error('Nothing to change');
  return { ...user, ...given };
}

const asha: User = { id: '1', name: 'Asha', language: 'en', nickname: 'Ash', role: 'user' };
console.log(applyChanges(asha, { nickname: null }));                  // deleted on purpose
console.log(applyChanges(asha, { name: undefined, language: 'de' })); // the name stays

// @ts-expect-error  the role is not a change a user can make
applyChanges(asha, { role: 'admin' });

// Omit that keeps the variants of a union apart
export type OmitEach<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;` },
    weak: '“I put an if in front that checks for id.” One field is safe then. The next one is waiting.',
    strong: '**Allow instead of forbid**, separate “not there” from “delete”, and know that the server still has to check.',
    follow: [
      { q: 'Why do you not simply turn on exactOptionalPropertyTypes?', a: 'In a new project I do, gladly. In an old one it causes many errors, often in calls to libraries whose types are not prepared for it. So here I filter at runtime, which works in both cases, and turn the option on package by package.' },
      { q: 'You have User, UserChanges, NewUser, UserResponse. Is that not too many types?', a: 'They really are different things: what the database has, what a person may change, what is needed for creating, what goes out. If I derive them from one source with `Pick`, there is hardly any maintenance. One type for everything has caused exactly these three bugs.' },
    ],
  },
  {
    id: 'ts-node-runs-enum', icon: '🏃‍♀️', short: 'Node runs TypeScript, but not this file',
    q: 'A colleague has removed the build step, because Node can now run .ts files directly. It works for most files, but one with an enum crashes with a syntax error. And a file with type errors simply runs. What is going on?',
    testing: 'Whether you understand the difference between **removing types** and **translating** TypeScript.',
    say: "Node does something very simple: it replaces the types with spaces and runs the rest. It does not check anything, and does not create any code. That is why a file with type errors runs without complaint. And that is why an `enum` fails: it is not only a type, a real object has to be created from it at runtime. The same goes for parameter properties in constructors and for old namespaces with code. So I do two things. In the `tsconfig`, I turn on `erasableSyntaxOnly`. Then the compiler already reports these constructs in the editor. I replace the enum with a constant object and a union. And `tsc --noEmit` has to run in CI, because otherwise nobody checks the types any more. For the browser, we still need a bundler.",
    plain: 'You write notes in pencil on a finished letter, and before sending, someone rubs out the pencil. That is quick and safe. But an enum was not written in pencil: it was a request to the typist, “please add a table here”. If nobody types, the table is missing.',
    deep: [
      { t: 'Since when?', d: 'It is stable since Node 24.12 and 25.2, and works without a flag in 22.18 and later. In older versions you need a flag or a tool such as `tsx`.' },
      { t: 'What Node does not do', d: 'It does not read the `tsconfig.json`. So no aliases such as `@/lib`, and no translation of new syntax for old versions. It also refuses `.ts` files in `node_modules`.' },
      { t: 'Imports look different', d: 'With the real extension: `import { x } from "./x.ts"`. And types with `import type`, because otherwise Node looks for an export that does not exist. `verbatimModuleSyntax` reminds you of this.' },
      { t: 'Why spaces?', d: 'So that every line and column stays in place. Error messages then point to the right spot without source maps.' },
      { t: 'When a build still makes sense', d: 'For the browser, for packages you publish, for very fast starts with one small file, such as Lambda.' },
    ],
    code: { title: 'Runs in Node without a build', lang: 'ts', src: `// Not possible: enum Status { Open = 'open', Done = 'done' }
// This is ordinary JavaScript plus a type that can be removed
const Status = { Open: 'open', Done: 'done' } as const;
type Status = (typeof Status)[keyof typeof Status];      // 'open' | 'done'

// Not possible: constructor(private readonly title: string) {}
class Task {
  readonly title: string;
  status: Status = Status.Open;
  constructor(title: string) { this.title = title; }
}

const task = new Task('Write tests');
task.status = Status.Done;
console.log(task.title, task.status, Object.values(Status));

// tsconfig.json:
//   "noEmit": true, "erasableSyntaxOnly": true, "verbatimModuleSyntax": true,
//   "allowImportingTsExtensions": true
// CI: npx tsc && node --test` },
    weak: '“Node supports TypeScript now, so we do not need tsc any more.” Then you have only the notation of TypeScript, and nobody who checks it.',
    strong: 'You say **“removed, not checked”**, set the option that warns, and keep `tsc` in CI.',
    follow: [
      { q: 'You have 80 enums in the project. Do you replace them all?', a: 'Not by hand and not immediately. As long as a build exists, they do no harm. If we want to get rid of the build, I convert them with a script, since the pattern is always the same. I watch out for enums with numbers whose values are in the database: these must stay exactly the same.' },
      { q: 'Is it slower than a finished build?', a: 'Removing types takes a little time at the start, once per file. For a server that runs for days, that does not matter. For a function that is started thousands of times, I measure, and there I usually take a bundled file, mainly because it loads fewer files.' },
    ],
  },
  {
    id: 'ts-express-req-user', icon: '🧷', short: '“Property user does not exist on type Request”',
    q: 'Your login middleware sets req.user. TypeScript says: “Property user does not exist”. In the project you find 60 times (req as any).user. How do you solve it cleanly, and what can still go wrong afterwards?',
    testing: 'Whether you can **extend other people’s types**, and stay honest while doing so.',
    say: "Express cannot know what my middleware adds. But TypeScript lets me extend an existing interface: I declare in the global namespace `Express` that `Request` has a field `user`. This is called declaration merging. After that, the 60 casts can go. The important detail is whether I write `user` or `user?`. If I say it is always there, that is a lie for all routes without a login, and `req.user.id` crashes there. So I make it optional, and write a small function `currentUser(req)`, which either returns the user or throws a 401. Every protected route uses it. If someone forgets the middleware, there is a clear 401 instead of a crash or, even worse, a gap in security.",
    plain: 'The company’s standard form has no field for the licence plate, but your car park needs one. You do not scribble it in the margin each time. You officially add the field to the form. But you write “if available”, because not every visitor comes by car.',
    deep: [
      { t: 'Declaration merging', d: 'Two `interface` with the same name in the same place are merged into one. With `type` this does not work. That is a real difference between the two.' },
      { t: 'The file has to be found', d: 'It has to be in the `include` of the `tsconfig`, and needs an `import` or `export {}`, otherwise `declare global` is not allowed. “Works in the editor but not in the test” often has this reason.' },
      { t: 'It applies everywhere', d: 'The change is global for the whole project. In a monorepo, two services with different users can get in each other’s way.' },
      { t: 'The alternative without global', d: 'Do not attach anything to `req`, but pass it on: `withUser((req, res, user) => …)`. Then the type guarantees that the login was checked. Frameworks such as Hono or tRPC work like this from the beginning.' },
    ],
    code: { title: 'Extend the type, but stay honest', lang: 'ts', src: `import type { NextFunction, Request, RequestHandler, Response } from 'express';

interface AuthUser { id: string; role: 'user' | 'admin' }

declare global {
  namespace Express {
    interface Request { user?: AuthUser }      // optional: not every route has a login
  }
}

export class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) { super(message); this.status = status; }
}

export function currentUser(req: Request): AuthUser {
  if (!req.user) throw new HttpError(401, 'Please log in');
  return req.user;
}

export const showOrders: RequestHandler = (req, res) => {
  const user = currentUser(req);               // AuthUser, without ? and without a cast
  res.json({ ordersOf: user.id });
};

// Without a global change: the type proves that the login was checked
type UserHandler = (req: Request, res: Response, user: AuthUser) => unknown;
export const withUser = (handler: UserHandler): RequestHandler =>
  async (req, res, next: NextFunction) => {
    try { await handler(req, res, currentUser(req)); } catch (e) { next(e); }
  };` },
    weak: '“I write req.user! everywhere.” The exclamation mark says “I am sure”. On the one route where the middleware is missing, you were not.',
    strong: 'You extend the interface, keep it **optional**, and get the user in one place that also checks.',
    follow: [
      { q: 'The same for environment variables: process.env.DB_URL is string | undefined. What do you do?', a: 'I do not extend the type, because that would only be a claim. At startup, I read all variables once, check them with a schema, and export a `config` object. If one is missing, the service does not start. After that, everything is `string` and really there.' },
      { q: 'How do you remove the 60 casts without breaking anything?', a: 'First the type and the function, then replace the places file by file, with the tests running. A few will show an error: those are exactly the ones where the user can be missing. These were hidden bugs. At the end I turn on the lint rule `no-explicit-any`.' },
    ],
  },
  {
    id: 'ts-guard-that-lies', icon: '🤥', short: 'The type guard says yes, but it is wrong',
    q: 'There is a function isUser(x): x is User, and everybody uses it to check data. Still, the app crashes with user.address.city. The type says address always exists. How can that be?',
    testing: 'Whether you know that the compiler **simply believes** a type guard.',
    say: "With `x is User`, I give a promise, and TypeScript does not check it. I could write `return true` inside, and it would compile. Here the function was probably written two years ago and only checks for a name. Then somebody added `address` to the type and forgot the function. Nothing connects the two. So I would no longer write such functions by hand for larger objects. I take a schema, for example with Zod, and derive the type from it. Then there is only one definition, and a new field is checked automatically. Handwritten guards I keep for small things: is it an `Error`, is it not null. And there are tests for them, with one wrong example for each field.",
    plain: 'The doorman has a list of who may come in. Management has changed the rules, but nobody told him. He keeps nodding people through with great confidence. Do not blame the doorman. Make sure that rules and list are the same sheet of paper.',
    deep: [
      { t: 'The wrong “no” is dangerous too', d: 'In the `else` branch, TypeScript concludes: so it is *not* a string. If your guard checks “is a *short* string”, that is wrong, and the compiler calculates with it. A guard must be true exactly when the type fits.' },
      { t: 'asserts', d: '`function assertUser(x): asserts x is User` throws instead of returning something. After the call, the type is known. The same rule applies: nobody checks the promise.' },
      { t: 'Often you do not need one any more', d: 'Since TypeScript 5.5, `list.filter(x => x !== undefined)` recognises by itself that no `undefined` is left. This inferred check is even verified by the compiler, unlike a handwritten one.' },
      { t: 'in and typeof', d: '`"name" in x` only proves that the field exists, and not which type it has. And `typeof null` is `"object"`, the oldest trap in the language.' },
    ],
    code: { title: 'One definition for check and type', lang: 'ts', src: `import { z } from 'zod';

interface OldUser { name: string; address: { city: string } }
export function isOldUser(x: unknown): x is OldUser {       // compiles, but is a lie
  return typeof x === 'object' && x !== null && 'name' in x;
}
const data: unknown = { name: 'Asha' };
if (isOldUser(data)) {
  try { console.log(data.address.city); } catch { console.log('crash, although the type was happy'); }
}

// A new field in the schema is a new field in the type AND in the check
const User = z.object({ name: z.string(), address: z.object({ city: z.string() }) });
type User = z.infer<typeof User>;
export const isUser = (x: unknown): x is User => User.safeParse(x).success;
console.log(isUser(data));                                  // false

// Inferred and checked by the compiler, no handwritten guard needed
const cities: (string | undefined)[] = ['Pune', undefined, 'Berlin'];
const known: string[] = cities.filter((c) => c !== undefined);
console.log(known);` },
    weak: '“I add a check for address.” This one is then repaired. For the next field, you will be sitting here again.',
    strong: 'You see that **check and type must have one source**, and know the trap in the else branch.',
    follow: [
      { q: 'Is a schema not too slow for large lists?', a: 'I check once at the entrance and not at each use. For 50,000 rows I measure it. If it really takes too long, there are tools that generate fast check code from the types, such as Typia. That also keeps one single source.' },
      { q: 'How do you test a guard?', a: 'With one valid example, and then for each field one where it is missing and one with the wrong type. A small loop over the fields does that. Then the test also fails if someone adds a field to the type and forgets the check, because the valid example has to contain it.' },
    ],
  },
  {
    id: 'ts-typed-routes-live', icon: '🛣️', short: 'Live: links that cannot be wrong',
    q: 'In your app, links are texts such as "/users/" + id + "/orders". After a change, many of them lead to nowhere. Write a function link("/users/:id/orders", { id: "7" }) that reports a wrong or missing parameter while typing. How far would you go with something like this?',
    testing: 'Whether you can **calculate with types**, and at the same time know when to stop.',
    say: "TypeScript can take texts apart. With a template literal type, I search for a colon, take the name up to the next slash, and continue with the rest. This gives me a union of all the names, and from that I make an object in which each must be present. So for `/users/:id/orders`, the type demands exactly `{ id: string }`. If it is missing or misspelled, the editor marks it red. Second, the list of all existing routes, so that a wrong path is reported too. At runtime, the function is tiny: replace, and use `encodeURIComponent`. How far would I go? This far, as it is one place, ten lines, and helps everybody each day. But if the router can already do this, I use that. And I would not write types that nobody but me can repair.",
    plain: 'A form with blanks: “Dear ___, your order ___ is ready.” A good form does not let you send it as long as a blank is empty. And you build such a form once, for a letter you write a thousand times. Not for a postcard.',
    deep: [
      { t: 'infer', d: 'The pattern `${string}:${infer Name}/${infer Rest}` means: if the text looks like this, remember the parts. It works like a pattern search, only in the compiler.' },
      { t: 'Recursion', d: 'The type calls itself with the rest until nothing is left. For paths that is no problem. For very long texts, the compiler gets slow or gives up.' },
      { t: 'Do not forget runtime', d: 'Without `encodeURIComponent`, a name with `/` breaks the path, and `../` can lead somewhere else. No type prevents this.' },
      { t: 'Test types as well', d: 'With `@ts-expect-error`: if the error is one day no longer there, the build fails. This is a real test for a type.' },
      { t: 'When to stop', d: 'Question: how many people use it, and how many can change it? Good for a central function. Bad for something that is needed twice.' },
    ],
    code: { title: 'Ten lines of types, five of code', lang: 'ts', src: `type ParamNames<P extends string> =
  P extends \`\${string}:\${infer Name}/\${infer Rest}\` ? Name | ParamNames<\`/\${Rest}\`>
  : P extends \`\${string}:\${infer Name}\` ? Name
  : never;

type Params<P extends string> = { [K in ParamNames<P>]: string };

const ROUTES = ['/', '/users/:id', '/users/:id/orders', '/shops/:shop/items/:item'] as const;
type Route = (typeof ROUTES)[number];

// Routes without parameters need no second argument
export function link<P extends Route>(
  path: P, ...[params]: [ParamNames<P>] extends [never] ? [] : [Params<P>]
): string {
  const values = (params ?? {}) as Record<string, string>;
  return path.replace(/:(\\w+)/g, (_, name: string) => encodeURIComponent(values[name] ?? ''));
}

console.log(link('/'));
console.log(link('/users/:id/orders', { id: '7' }));
console.log(link('/shops/:shop/items/:item', { shop: 'a/b', item: '42' }));   // /shops/a%2Fb/items/42

// @ts-expect-error  the parameter is called "id"
link('/users/:id', { userId: '7' });
// @ts-expect-error  this route does not exist
link('/user/:id', { id: '7' });
// @ts-expect-error  the parameter is missing
link('/users/:id');` },
    weak: '“I search for all the links and correct them.” Until the next route changes. The question was how it can no longer happen.',
    strong: 'You build it **step by step and aloud**, think of runtime too, and say where you would stop.',
    follow: [
      { q: 'A colleague does not understand the type ParamNames. What do you do?', a: 'I take that seriously, as they will have to repair it one day. I write three examples above it, input and result, and the tests with `@ts-expect-error` show what must not work. If that is still not enough, one function per route is also a good solution: `userOrders(id)`. Less clever, but anyone understands it.' },
      { q: 'What happens if an API calls a page of the frontend, for example in an email?', a: 'Then the backend needs the same list. In a monorepo, I put it into a shared package. Otherwise I treat these few addresses as a public promise: they never change, or there is a redirect. Emails are still clicked on after years.' },
    ],
  },
];
