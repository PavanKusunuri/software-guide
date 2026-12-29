/* Lessons 05–09 · Testing */
export const TESTING = [
  {
    id: 'unit-testing', n: 5, cat: 'testing', icon: '🧪', title: 'Unit testing',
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
    quiz: { q: 'The rule is “free delivery from 50 euros”. Which test is most likely to catch a mistake?', options: ['An order of 200 euros', 'An order of exactly 50 euros', 'An order of 5 euros', 'Another order of 200 euros with different products'], answer: 1, why: 'Mixing up `>` and `>=` only shows at the exact limit. The other values pass with either version.' },
  },
  {
    id: 'test-doubles', n: 6, cat: 'testing', icon: '🎭', title: 'Mocks, stubs & fakes',
    tagline: 'Stand-ins for the parts you do not want in your test.',
    problem: "Your sign-up test sends a real email, needs the internet, and fails every night just before midnight. The team now presses “re-run” without reading the error. A test that people ignore is worse than no test.",
    tryIt: ['Everything is real. Look at the time, the emails sent and the false alarms.', 'Fake the email and the clock, but keep the database real.', 'Fake everything. What does this test no longer prove?', 'Turn on “Provider changes its API” with email faked, then with email real.'],
    idea: [
      "A **test double** stands in for a real dependency, like a stunt double. Use one for things that are slow, cost money, change by themselves or have side effects: email, payments, other companies’ APIs, the clock, randomness.",
      "To swap a dependency you must be able to reach it. **Pass it in** instead of creating it inside the function. This is all that *dependency injection* means, and it is the easiest way to make code testable.",
      "Every double is also a **guess about how the real thing behaves**. If the guess is wrong, your tests pass and production breaks. So fake at the edge of your system, do not fake your own code, and keep a few tests that talk to the real service or its sandbox.",
    ],
    terms: [
      { t: 'Stub', d: 'Returns a fixed answer: “the exchange rate is 1.1”.' },
      { t: 'Mock / spy', d: 'Records how it was called, so you can check it.' },
      { t: 'Fake', d: 'A simple working version, such as an in-memory store.' },
      { t: 'Flaky test', d: 'Passes and fails without any code change.' },
      { t: 'Contract test', d: 'Checks that your double still matches the real service.' },
    ],
    steps: [
      { t: 'Find what you do not control', d: 'Network, clock, randomness, other teams’ services.' },
      { t: 'Pass it in', d: '`signUp(input, { db, mailer, now })` instead of importing it inside.' },
      { t: 'Use a double in the test', d: 'Freeze the clock and record the emails.' },
      { t: 'Check the result first', d: 'Assert on what the user gets. Check calls only when the call *is* the result, such as “one welcome email was sent”.' },
    ],
    use: ['Third-party APIs, email, SMS, payments.', 'Time and random values.', 'Errors that are hard to cause for real, such as a timeout from the payment provider.'],
    watch: ['If a test is mostly mock setup, you are testing the mocks.', 'Avoid mocking your ORM. A fake database accepts queries the real one rejects.', 'Checking every internal call makes refactoring painful.', 'Reset doubles between tests so one does not affect the next.'],
    bad: { title: 'Hard to test: everything is reached from inside', lang: 'ts', src: `export async function signUp(email: string) {
  const user = await prisma.user.create({
    data: { email, trialEnds: new Date(Date.now() + 14 * 86_400_000) },
  });
  await sendgrid.send({ to: email, template: 'welcome' });   // real email in tests!
  return user;
}` },
    code: { title: 'Easy to test: dependencies are passed in', lang: 'ts', src: `export async function signUp(email: string, { users, mailer, now }: Deps) {
  const user = await users.create({
    email, trialEnds: new Date(now().getTime() + 14 * 86_400_000),
  });
  await mailer.sendWelcome(email);
  return user;
}

it('starts a 14-day trial and sends one welcome email', async () => {
  const mailer = { sendWelcome: vi.fn() };                    // mock: records calls
  const users = { create: async (u) => ({ id: 1, ...u }) };   // stub: fixed behaviour
  const now = () => new Date('2030-01-01T12:00:00Z');         // frozen clock

  const user = await signUp('maya@example.com', { users, mailer, now });

  expect(user.trialEnds).toEqual(new Date('2030-01-15T12:00:00Z'));
  expect(mailer.sendWelcome).toHaveBeenCalledExactlyOnceWith('maya@example.com');
});` },
    real: 'Flaky tests trouble even the largest companies. Google wrote in 2016 that almost 16% of its tests showed some flakiness, and that it spent real effort on finding and isolating them.',
    quiz: { q: 'Which of these is the best candidate for a test double?', options: ['Your own function that adds two prices', 'The payment provider’s API', 'A plain object holding the user’s name', 'JavaScript’s Array.map'], answer: 1, why: 'It is slow, outside your control and moves real money. The others are fast and predictable, so use them as they are.' },
  },
  {
    id: 'test-pyramid', n: 7, cat: 'testing', icon: '🔺', title: 'Unit, integration & end-to-end',
    tagline: 'Three kinds of test, and how many of each to write.',
    problem: "All 600 unit tests are green. You open the app and sign-up is broken: the form sends `email`, the API expects `emailAddress`. Each half works perfectly. Nothing tested them together.",
    tryIt: ['Start with the “ice-cream cone”: slow, and red half the time for no reason.', 'Choose “Unit only”. Which kinds of bug go unnoticed?', 'Choose “Pyramid” and compare.', 'Move the sliders: what is the fastest suite that keeps all three bars green?'],
    idea: [
      "**Unit** tests check one function. **Integration** tests check that parts work together, usually an API route with a real test database. **End-to-end** (E2E) tests drive a real browser through the whole app, as a user would.",
      "Going up, each test sees more of the system but is slower, breaks more easily and tells you less about *where* the problem is. So the classic advice is a **pyramid**: many unit tests, fewer integration tests, and a handful of E2E tests.",
      "It is a guide, not a law. A typical web app has little complicated logic and a lot of wiring, so many teams lean on integration tests. A pricing engine needs more unit tests. Ask where *your* bugs come from. Keep E2E for the journeys that would hurt most if they broke: sign up, log in, pay.",
    ],
    terms: [
      { t: 'Smoke test', d: 'A quick check that the app starts and the main page works.' },
      { t: 'Test database', d: 'A real database used only by tests, often started in a container.' },
      { t: 'Fixture', d: 'Prepared data a test starts from.' },
      { t: 'Ice-cream cone', d: 'The pyramid upside down: mostly slow E2E tests.' },
    ],
    steps: [
      { t: 'Logic? Unit test', d: 'Rules, calculations and edge cases, in milliseconds.' },
      { t: 'Crosses a boundary? Integration', d: 'Send a request to the route and check the reply and the database.' },
      { t: 'A critical journey? E2E', d: 'Sign up, log in, pay. Usually under a dozen.' },
      { t: 'Run fast ones first', d: 'Unit tests on save, integration on push, E2E before release.' },
    ],
    use: ['Unit: code with many branches or tricky rules.', 'Integration: every API endpoint, at least one success and one failure.', 'E2E: the few flows the business depends on.'],
    watch: ['Do not repeat every edge case at every level. Test it once, as low as possible.', 'Never use `sleep(3000)` in E2E tests. Wait for something to appear.', 'Give each test its own data, or parallel runs will collide.', 'Fix or remove flaky tests quickly. They teach the team to ignore red.'],
    code: { title: 'One integration test, one end-to-end test', lang: 'ts', src: `// Integration: HTTP request → route → real test database (Vitest + Supertest)
it('refuses a second account with the same email', async () => {
  await request(app).post('/signup').send({ email: 'maya@example.com' }).expect(201);
  await request(app).post('/signup').send({ email: 'maya@example.com' }).expect(409);
  expect(await prisma.user.count()).toBe(1);     // the test starts with an empty table
});

// End-to-end: a real browser (Playwright)
test('a visitor can sign up', async ({ page }) => {
  await page.goto('/signup');
  await page.getByLabel('Email').fill('sam@example.com');
  await page.getByRole('button', { name: 'Sign up' }).click();
  await expect(page.getByRole('heading', { name: 'Welcome' })).toBeVisible();
});` },
    real: 'Mike Cohn made the pyramid popular in his 2009 book “Succeeding with Agile”. Kent C. Dodds later proposed the “testing trophy”, which gives integration tests the biggest share for front-end apps. Both agree on keeping E2E tests few.',
    quiz: { q: 'The front end sends `email` but the API expects `emailAddress`. Which test finds this?', options: ['A unit test of the email validator', 'A unit test of the form component with a mocked API', 'An end-to-end test that signs up', 'A lint rule'], answer: 2, why: 'Only a test that runs both sides together sees the mismatch. The mocked API would happily accept the wrong field. Sharing types between front end and API helps too.' },
  },
  {
    id: 'component-testing', n: 8, cat: 'testing', icon: '🖱️', title: 'Testing UI components',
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
    quiz: { q: 'Which way of finding the button gives the most useful test?', options: ["`querySelector('.btn-primary')`", "`getByTestId('btn-1')`", "`getByRole('button', { name: /sign up/i })`", "`querySelector('form > div:nth-child(3)')`"], answer: 2, why: 'It fails when the button stops being a usable button called “Sign up”, and it survives restyling and refactoring.' },
  },
  {
    id: 'coverage', n: 9, cat: 'testing', icon: '📏', title: 'What coverage really tells you',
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
    quiz: { q: 'A file shows 100% line coverage. What do you know for certain?', options: ['It has no bugs', 'Every edge case is tested', 'Each line ran at least once during the tests', 'The tests check every result'], answer: 2, why: 'Coverage only records what ran. Whether anyone checked the answer is a separate question.' },
  },
];
