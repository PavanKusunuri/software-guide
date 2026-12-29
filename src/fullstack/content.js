/* Full-Stack Skills: framework-neutral lessons on ORMs, testing and hosting.
   Topics taught elsewhere (N+1, locking, migrations, mocks, the test pyramid, Docker, CI/CD) are linked through `related`, not repeated.
   Shape: Playbook lesson fields, plus optional `bad` (code before the fix) and `related` [[section, lesson, label]]. */

export const FS_CATS = [
  { id: 'data', label: 'ORM & data access', icon: '🧬', color: '#4cc9f0', blurb: 'What the library writes for you, and when to write SQL yourself.' },
  { id: 'testing', label: 'Testing', icon: '🧪', color: '#3ddc84', blurb: 'Tests that catch real bugs, and how to tell whether yours would.' },
  { id: 'deploy', label: 'Deployment', icon: '🚀', color: '#ff9f43', blurb: 'Pick a home for your app without over-building.' },
];

export const FS_LESSONS = [
  {
    id: 'orm-basics', n: 1, cat: 'data', icon: '🧬', title: 'What an ORM does',
    tagline: 'Work with objects in your code, and let a library write the SQL.',
    problem: "Your code has objects. Your database has tables. So you write a SQL string, send it, and copy each column into an object by hand, for every query in the app. Then someone renames a column and you find out in production which of the 60 strings you forgot.",
    tryIt: ['Change the filter and watch the `WHERE` clause appear.', 'Pick “Only title”: the database now sends less data.', 'Turn on “Load the author too”. How many queries run now?', 'Find where the values went. They are not inside the SQL text.'],
    idea: [
      "**ORM** stands for *object-relational mapper*. You describe your tables once, as models. The ORM then turns method calls such as `findMany` into SQL, and turns the rows that come back into objects. Common choices are **Prisma** and **Drizzle** (TypeScript), **Hibernate** (Java), **Django ORM** and **SQLAlchemy** (Python), **Active Record** (Ruby) and **Entity Framework** (C#).",
      "You gain three things: less repeated code, **parameterised queries** by default (which stops most SQL injection), and in typed languages an error in your editor when a column does not exist.",
      "What you do *not* gain is permission to forget SQL. The ORM decides which queries run, and it is easy to ask for something slow without noticing. For reports, bulk updates and complicated joins, writing SQL yourself is often clearer. Every serious ORM lets you do that, and using both in one project is normal.",
    ],
    terms: [
      { t: 'Model', d: 'The description of one table: its columns, types and relations.' },
      { t: 'Relation', d: 'A link between models, backed by a foreign key. A post has one author.' },
      { t: 'Query builder', d: 'A thinner tool, such as Knex or Kysely. You still think in SQL, but write it as functions.' },
      { t: 'Raw query', d: 'SQL you write yourself and send through the ORM.' },
    ],
    steps: [
      { t: 'Describe the model', d: 'List the columns, types and relations in a schema file or a class.' },
      { t: 'Call a method', d: 'Say what you want: filter, columns, order, limit.' },
      { t: 'The ORM writes SQL', d: 'It builds the query and sends your values separately as parameters.' },
      { t: 'Rows become objects', d: 'You receive typed objects, with relations attached if you asked for them.' },
    ],
    use: ['Everyday create, read, update and delete code.', 'Teams that want types and autocomplete for the database.', 'Projects that also want the tool to manage migrations.'],
    watch: ['Always set a limit on list queries. `findMany()` with no `take` loads the whole table.', 'Do not return ORM objects straight from your API. A new `passwordHash` column would leak by itself.', 'Turn on query logging in development and read it.', 'Building raw SQL by joining strings brings SQL injection back.'],
    bad: { title: 'By hand: strings and copying', lang: 'ts', src: `const { rows } = await db.query(
  'SELECT id, title, author_id FROM posts WHERE published = true LIMIT 20'
);
// row is "any": a typo here is found by your users
const posts = rows.map((r) => ({ id: r.id, title: r.title, authorId: r.author_id }));` },
    code: { title: 'With Prisma: a model, then a query', lang: 'ts', src: `// schema.prisma
// model Post {
//   id        Int     @id @default(autoincrement())
//   title     String
//   published Boolean @default(false)
//   author    User    @relation(fields: [authorId], references: [id])
//   authorId  Int
// }

const posts = await prisma.post.findMany({
  where: { published: true },
  select: { id: true, title: true, author: { select: { name: true } } },
  orderBy: { id: 'desc' },
  take: 20,
});
posts[0].author.name;   // typed: a typo here is an error in your editor` },
    real: 'ORMs power a large share of the web. Active Record is part of Ruby on Rails and the Django ORM is part of Django, so most apps on those frameworks use one. The same teams usually keep some hand-written SQL for heavy reports.',
    quiz: { q: 'A report joins six tables, and the ORM version is slow and hard to read. What is a sensible choice?', options: ['Remove the ORM and write SQL everywhere, so the project has one style', 'Write that one query in SQL, with parameters, and keep the ORM for the rest', 'Load the six tables with the ORM and join them in application code', 'Turn on eager loading for all six relations and keep the ORM query'], answer: 1, why: 'Mixing is normal. Use the ORM for everyday work and SQL where it is clearer, always with parameters.', notes: ['You would lose types and shorter code in every simple query to fix one report.', '', 'This moves whole tables over the network and does in your app what the database does far better.', 'It loads complete objects for every relation. A report usually needs totals, not objects.'] },
    related: [['playbook', 'n-plus-one', 'The N+1 query problem'], ['playbook', 'locking', 'Optimistic vs pessimistic locking'], ['playbook', 'zero-downtime-migrations', 'Zero-downtime migrations'], ['dev-nest', 'database', 'TypeORM, Prisma and Mongoose in NestJS'], ['django', 'orm-query-tools', 'Django ORM query tools']],
  },
  {
    id: 'unit-testing', n: 2, cat: 'testing', icon: '🧪', title: 'Unit testing',
    tagline: 'Small, fast checks that tell you the moment you break something.',
    problem: "You change one line in the price calculation. The app still opens, so you ship it. Two days later someone notices that orders of exactly 10 items lost their discount. The code ran without a single error. It was just wrong.",
    tryIt: ['The “Off by one” code is loaded and both tests pass. Which extra test exposes it?', 'Pick each broken version in turn and find a test that catches it.', 'Build the smallest suite that catches all 4 bugs.', 'Switch to “Correct code”. Every test should pass.'],
    idea: [
      "A **unit test** calls one small piece of code with known input and checks the result. It uses no network, no database and no browser, so hundreds of them run in seconds and you can run them on every save.",
      "Most tests follow **Arrange, Act, Assert**: set up the input, call the function, check the answer. Give each test a name that states the rule, such as “gives 10% off at exactly 10 items”. When it fails, the name tells you what broke.",
      "Choosing *what* to test matters more than how many tests you have. Bugs gather at the **edges**: zero, one, the exact limit, empty lists, negative numbers, missing values. One typical case plus the edges beats twenty typical cases.",
    ],
    terms: [
      { t: 'Assertion', d: 'The check itself: `expect(result).toBe(90)`.' },
      { t: 'Boundary value', d: 'Input right at a limit, such as 9, 10 and 11 for “10 or more”.' },
      { t: 'Regression test', d: 'A test added with a bug fix, so the bug cannot return.' },
      { t: 'Test runner', d: 'Finds and runs tests: Vitest, Jest, pytest, JUnit, Go’s `go test`.' },
      { t: 'TDD', d: 'Write a failing test, make it pass, then tidy the code. Then repeat.' },
    ],
    steps: [
      { t: 'Arrange', d: 'Prepare the input. Keep it small enough to read at a glance.' },
      { t: 'Act', d: 'Call the function once.' },
      { t: 'Assert', d: 'Compare the result with an answer you worked out yourself, not one copied from the output.' },
      { t: 'See it fail once', d: 'Break the code on purpose. A test you have never seen fail may not be testing anything.' },
    ],
    use: ['Calculations, validation, parsing, permissions, date logic.', 'Any bug fix: write the test that reproduces it first.', 'Code you are about to refactor.'],
    watch: ['Test what the code promises, not how it does it. Otherwise every refactor breaks tests.', 'Tests must not depend on each other or on the order they run in.', 'Code that is hard to test is often doing too much. Pull the logic out into a plain function.', 'Compare decimals with care: `0.1 * 3` is not exactly `0.3`.'],
    code: { title: 'totalPrice.test.ts (Vitest; Jest is nearly identical)', lang: 'ts', src: `import { describe, it, expect } from 'vitest';
import { totalPrice } from './totalPrice';

describe('totalPrice', () => {
  it('charges full price for a small order', () => {
    const qty = 2, unitPrice = 10;             // arrange
    const total = totalPrice(qty, unitPrice);  // act
    expect(total).toBe(20);                    // assert
  });

  it.each([
    [9, 90],     // just below the limit: no discount
    [10, 90],    // exactly at the limit: 10% off
    [11, 99],    // just above
  ])('%i items at 10 each cost %i', (qty, want) => {
    expect(totalPrice(qty, 10)).toBe(want);
  });

  it('rejects a negative quantity', () => {
    expect(() => totalPrice(-1, 10)).toThrow('qty must be positive');
  });
});` },
    real: 'Tests are what let large teams change shared code safely. SQLite is a famous example: its authors report hundreds of times more test code than library code, and it runs inside billions of devices.',
    quiz: { q: 'The rule is “free delivery from 50 euros”. Which single test is most likely to catch a mistake?', options: ['An order of 200 euros', 'An order of exactly 50 euros', 'An order of 5 euros', 'An order of 200 euros made of many small items'], answer: 1, why: 'Mixing up `>` and `>=` only shows at the exact limit. The other values give the same result either way.', notes: ['Far above the limit, `>` and `>=` agree, so the bug stays hidden.', '', 'Far below the limit, both versions charge for delivery.', 'It tests adding up the items, but the total is still far from the limit.'] },
    related: [['pytest', 'mocking-test-doubles', 'Mocking and test doubles'], ['pytest', 'testing-strategy', 'The test pyramid and flaky tests'], ['dev-node', 'node-testing', 'Unit and integration tests in Node.js'], ['dev-nest', 'testing', 'Testing in NestJS']],
  },
  {
    id: 'component-testing', n: 3, cat: 'testing', icon: '🖱️', title: 'Testing UI components',
    tagline: 'Test what the user sees and does, not how the component is built.',
    problem: "You rename a CSS class. Nothing changes on screen, yet 40 tests fail. The next day someone replaces a button with a `<div>`. Keyboard users can no longer sign up, and every test passes. Your tests are watching the wrong thing.",
    tryIt: ['“Rename the CSS class”: which test complains for no reason?', '“Swap <button> for a <div>”: which test notices?', '“Change the wording”: even the best option has a cost.', 'Compare the missed bugs in the three boxes at the bottom.'],
    idea: [
      "A component test renders one component in a simulated or real browser, uses it as a person would, and checks what appears. It sits between unit and E2E: quicker than driving the full app, closer to reality than testing a function.",
      "The key decision is **how you find things on the page**. Users do not see class names, component state or test ids. They see a button that says “Sign up”. If the test finds elements by **role and name**, it breaks when users would be affected and stays quiet when they would not.",
      "It also checks accessibility along the way. A `<div>` that looks like a button has no button role, so the test cannot find it, and neither can a screen reader.",
    ],
    terms: [
      { t: 'Role', d: 'What an element is to assistive technology: button, link, heading, textbox.' },
      { t: 'Accessible name', d: 'The text a screen reader announces, from the content or a label.' },
      { t: 'jsdom', d: 'A simulated browser in Node. Fast, but it does no layout.' },
      { t: 'Snapshot test', d: 'Saves the output and flags any difference. Easy to approve without reading.' },
    ],
    steps: [
      { t: 'Render', d: 'Show the component with the props or data it needs.' },
      { t: 'Find as a user would', d: 'By role and name first, then by label or text. Use a test id last.' },
      { t: 'Interact', d: 'Click, type, press Tab.' },
      { t: 'Check what appears', d: 'A message, a changed list, a disabled button.' },
    ],
    use: ['Forms: validation, error messages, disabled states.', 'Components with several states: loading, empty, error, success.', 'Shared components used on many pages.'],
    watch: ['Do not check internal state or whether a hook was called.', 'Large snapshots get approved without being read. Prefer a few clear checks.', 'Test the loading and error states, not only the happy path.', 'jsdom has no layout, so test scrolling and sizes in a real browser.'],
    bad: { title: 'Tied to the implementation', lang: 'tsx', src: `const { container } = render(<SignupForm onSubmit={onSubmit} />);
fireEvent.change(container.querySelector('#email-input'), { target: { value: 'a@b.co' } });
fireEvent.click(container.querySelector('.btn-primary'));   // breaks on a restyle` },
    code: { title: 'From the user’s side (React Testing Library)', lang: 'tsx', src: `it('submits the email', async () => {
  const user = userEvent.setup();
  const onSubmit = vi.fn();
  render(<SignupForm onSubmit={onSubmit} />);

  await user.type(screen.getByLabelText('Email'), 'maya@example.com');
  await user.click(screen.getByRole('button', { name: /sign up/i }));

  expect(onSubmit).toHaveBeenCalledWith({ email: 'maya@example.com' });
});

it('explains what is wrong with a bad email', async () => {
  const user = userEvent.setup();
  render(<SignupForm onSubmit={vi.fn()} />);
  await user.type(screen.getByLabelText('Email'), 'maya');
  await user.click(screen.getByRole('button', { name: /sign up/i }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Enter a valid email');
});` },
    real: 'Testing Library, used with React, Vue, Svelte and others, is built around one sentence from its docs: “The more your tests resemble the way your software is used, the more confidence they can give you.”',
    quiz: { q: 'Which way of finding the button gives the most useful test?', options: ["`container.querySelector('.btn-primary')`", "`screen.getByTestId('signup')`", "`screen.getByRole('button', { name: /sign up/i })`", "`container.querySelector('form button')`"], answer: 2, why: 'It fails when the button stops being a usable button called “Sign up”, and it survives restyling and refactoring.', notes: ['It breaks when someone renames a class, although users see no change.', 'Stable, but it still passes when the button loses its label or becomes a `<div>`.', '', 'It depends on the page structure, and it would accept any button, even an unlabelled one.'] },
    related: [['dev-react', 'react-testing', 'React testing'], ['pytest', 'testing-strategy', 'The test pyramid and flaky tests']],
  },
  {
    id: 'coverage', n: 4, cat: 'testing', icon: '📏', title: 'What coverage really tells you',
    tagline: '100% covered is not the same as 100% correct.',
    problem: "The team set a goal of 90% coverage, and reached it. The bugs kept coming. It turned out that many tests called the code and never checked the answer. The number went up. The safety did not.",
    tryIt: ['One test is on and line coverage is already 100%. Is the bug caught?', 'Add “paid, 60 days old” and watch the bug appear.', 'Turn off the assertions. Which numbers change, and which do not?', 'Reach 100% branch coverage. Which test did you need?'],
    idea: [
      "**Coverage** is the share of your code that ran while the tests were running. **Line** coverage counts lines. **Branch** coverage counts both sides of each decision, so it is stricter: `if (a) x()` on one line can be fully “line covered” without ever testing the case where `a` is false.",
      "Low coverage is a clear signal: that code has never been checked by a test. High coverage is a weak signal, because coverage only knows that code **ran**, not that anyone looked at the result.",
      "So use it as a map, not a score. Read the report to find important code with no tests. If you set a target, make it a modest one, and look harder at the lines changed in each pull request than at the total.",
    ],
    terms: [
      { t: 'Line coverage', d: 'Share of lines that ran at least once.' },
      { t: 'Branch coverage', d: 'Share of if/else outcomes that were taken.' },
      { t: 'Mutation testing', d: 'A tool breaks your code on purpose and checks that a test fails. Stryker and PIT do this.' },
      { t: 'Goodhart’s law', d: 'When a measure becomes a target, it stops being a good measure.' },
    ],
    steps: [
      { t: 'Run with coverage', d: '`vitest run --coverage` or your tool’s version.' },
      { t: 'Open the report', d: 'Look for red in the code that matters: money, permissions, data deletion.' },
      { t: 'Ask what could go wrong there', d: 'Write a test for that behaviour, not for the line number.' },
      { t: 'Stop at “good enough”', d: 'Testing simple getters to reach 100% costs time and finds nothing.' },
    ],
    use: ['Finding untested code before a refactor.', 'Showing reviewers which changed lines have no test.', 'Noticing when coverage falls over months.'],
    watch: ['Tests with no assertions raise coverage and prove nothing.', 'Do not compare teams by their percentage.', 'Check branch coverage, not only lines.', 'Leave generated code and config files out of the report.'],
    code: { title: 'vitest.config.ts: a modest floor, no vanity target', lang: 'ts', src: `import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],            // open coverage/index.html
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/generated/**'],
      thresholds: {
        branches: 70,                        // a floor to notice drops
        'src/billing/**': { branches: 95 },  // stricter where money moves
      },
    },
  },
});` },
    real: 'Google’s published guidance for its own teams calls 60% “acceptable”, 75% “commendable” and 90% “exemplary”, and says that it is not worth chasing a perfect number.',
    quiz: { q: 'A file shows 100% line coverage. What do you know for certain?', options: ['Every branch in the file was tested', 'The tests check the result of every line', 'Each line ran at least once during the tests', 'A bug in this file would make a test fail'], answer: 2, why: 'Coverage only records what ran. Whether anyone checked the answer is a separate question.', notes: ['A one-line `if` counts as covered even when its false case never happened. That is branch coverage.', 'Tests without a single assertion can reach 100%.', '', 'Only if a test checks the behaviour that the bug changes.'] },
    related: [['cicd', 'ci-pipeline', 'CI pipelines and quality gates'], ['pytest', 'testing-strategy', 'The test pyramid and flaky tests']],
  },
  {
    id: 'where-to-deploy', n: 5, cat: 'deploy', icon: '🗺️', title: 'Where to deploy',
    tagline: 'Static host, functions, platform, containers or your own server?',
    problem: "Your app is finished. Search for “how to deploy” and you find Kubernetes tutorials, serverless fans and someone who runs everything on a 5-euro server. They are all right, for *their* app. Which one fits yours?",
    tryIt: ['Try the presets, from “Marketing site” to “Video converter”.', 'Start with only server code, then add WebSockets. What moves down?', 'Which need rules out everything except your own server?', 'Describe your own project with the checkboxes.'],
    idea: [
      "Hosting options differ mainly in **how much you manage**. At one end you upload files and forget about them. At the other you own a Linux machine, with full control and all the chores: updates, backups, certificates, and the call at 3 a.m.",
      "Start from what the app **needs**. A built React app is only files, so a **static host** is enough. An API needs somewhere to run: **functions** if it does short bursts of work, a **managed platform** if it should run all the time. Choose **containers** when you need your own system packages or want to move easily between providers.",
      "Then pick **the simplest option that nothing rules out**. Moving up later is normal, and a Dockerfile makes it easier. Moving to Kubernetes before you have users costs months you could spend on the product.",
    ],
    terms: [
      { t: 'PaaS', d: 'Platform as a service: you push code, it runs it.' },
      { t: 'Cold start', d: 'The extra wait when a function starts after being idle.' },
      { t: 'Scale to zero', d: 'No traffic, nothing running, no compute bill.' },
      { t: 'Vendor lock-in', d: 'How much you would have to rewrite to move elsewhere.' },
    ],
    steps: [
      { t: 'Split the app', d: 'Front end, API, database and background jobs may each live somewhere different.' },
      { t: 'List the hard needs', d: 'WebSockets, long jobs and system packages rule options out quickly.' },
      { t: 'Use a managed database', d: 'Running your own means owning backups and failover. Rarely a good first job.' },
      { t: 'Launch checklist', d: 'HTTPS, health check, backups you have restored once, error tracking, and a spending limit.' },
    ],
    use: ['Static host: built front ends, docs, marketing pages.', 'Functions: small APIs, webhooks, uneven traffic.', 'Managed platform: most first web apps.', 'Containers: several services or special packages.', 'Your own server: tight budget, full control, and someone who enjoys Linux.'],
    watch: ['Put the app and its database in the same region. Every query crosses that distance.', 'Many functions can open more connections than your database allows. Use a connection pooler.', 'Set a budget alert on the first day.', 'Hosts that scale automatically also scale the bill.'],
    code: { title: 'A common first setup: front end and API in one Express app', lang: 'ts', src: `import express from 'express';
import { config } from './config';
import { prisma } from './db';
import { api } from './api';

const app = express();

// The host calls this to decide whether the new version may receive traffic
app.get('/health', async (_req, res) => {
  try { await prisma.$queryRaw\`SELECT 1\`; res.send('ok'); }
  catch { res.status(503).send('database unavailable'); }
});

app.use('/api', api);
app.use(express.static('dist/client'));      // the built React app

const server = app.listen(config.PORT);

// On deploy the host sends SIGTERM: finish current requests, then stop
process.on('SIGTERM', () => {
  server.close(async () => { await prisma.$disconnect(); process.exit(0); });
});` },
    real: 'Simple goes a long way. Stack Overflow served its huge traffic for years from a small number of its own servers running one main application, while many start-ups launch on a managed platform and move only when they have a reason.',
    quiz: { q: 'You built a React site that talks only to a public API run by someone else. What is the simplest good place for it?', options: ['A container on a managed service, so it can grow later', 'A static host with a CDN', 'A small virtual machine running Nginx', 'A serverless function that returns the HTML'], answer: 1, why: 'After the build it is only HTML, CSS and JavaScript files. A static host serves them quickly, cheaply and with nothing to maintain.', notes: ['It works, but you would build and run a server just to hand out files.', '', 'It works, but updates, certificates and restarts become your job.', 'It adds cold starts and cost to files that never change between requests.'] },
    related: [['docker', 'docker-multistage', 'Small, secure Docker images'], ['cicd', 'deploy-strategies', 'Deployment strategies and rollback'], ['cicd', 'cd-migrations-secrets', 'Databases, secrets and environments'], ['dev-next', 'deployment', 'Deploying a Next.js app'], ['playbook', 'connection-pooling', 'Connection pooling']],
  },
];
