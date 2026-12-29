/* Lessons 10–14 · Deployment. Blue-green and canary releases are lesson 27 of the Scaling Playbook. */
export const DEPLOY = [
  {
    id: 'docker', n: 10, cat: 'deploy', icon: '🐳', title: 'Docker images & containers',
    tagline: 'Pack the app with everything it needs, and run the same thing everywhere.',
    problem: "It works on your laptop. The server has an older Node, a missing system library and a different time zone, so it does not work there. Someone fixes the server by hand. Next month there is a second server.",
    tryIt: ['You changed one source file. Look at how much was rebuilt.', 'Switch to “Packages first” and compare the build time.', 'Turn on the slim base image and multi-stage build. Watch the size.', 'Change `package.json`: now a reinstall is correct.'],
    idea: [
      "An **image** is a package with your app, its libraries, the language runtime and a small file system. A **container** is a running copy of that image. If the image works in one place, it works the same way in the next, because it brings its environment along.",
      "You describe an image in a **Dockerfile**. Each instruction creates a **layer**, and Docker reuses a layer if nothing above it changed. That is why order matters: copy the package list and install first, then copy your source code, which changes all the time.",
      "A **multi-stage build** uses one image with all the build tools to compile the app, then copies only the result into a small clean image. What you ship starts faster and contains fewer programs that could have security holes.",
    ],
    terms: [
      { t: 'Image', d: 'The packaged app. It never changes once it is built.' },
      { t: 'Container', d: 'A running copy of an image. You can delete it at any time.' },
      { t: 'Registry', d: 'Where images are stored: Docker Hub, GitHub Container Registry, ECR.' },
      { t: 'Volume', d: 'Storage that survives when a container is deleted.' },
      { t: 'Compose', d: 'Starts several containers together on your laptop, such as app + Postgres.' },
    ],
    steps: [
      { t: 'Write a Dockerfile', d: 'Base image, install packages, copy code, start command.' },
      { t: 'Build and tag', d: 'Tag it with the Git commit so you know exactly what is inside.' },
      { t: 'Push to a registry', d: 'Your servers download it from there.' },
      { t: 'Run it', d: 'Pass configuration in as environment variables (lesson 12).' },
    ],
    use: ['Backend services, workers and scheduled jobs.', 'Running Postgres or Redis on your laptop without installing them.', 'Apps that need system packages.'],
    watch: ['Add a `.dockerignore` with `node_modules`, `.git` and `.env`.', 'Never put secrets in an image. Anyone who can download it can read every layer.', 'Do not keep uploads or a database inside a container without a volume.', 'Run as a normal user, not as root.', 'A plain static site does not need Docker. A static host is simpler.'],
    bad: { title: 'Slow, large, and runs as root', lang: 'dockerfile', src: `FROM node:24
WORKDIR /app
COPY . .
RUN npm ci
RUN npm run build
CMD ["npm", "start"]` },
    code: { title: 'Dockerfile: cached install, small final image', lang: 'dockerfile', src: `# Stage 1: build with all the tools
FROM node:24-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci                       # reused until the package files change
COPY . .
RUN npm run build
RUN npm prune --omit=dev         # drop packages only needed for building

# Stage 2: ship only what runs
FROM node:24-slim
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /app/package.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
USER node
EXPOSE 3000
CMD ["node", "dist/server.js"]` },
    real: 'Docker appeared in 2013 and its image format became an open standard, OCI. The same image runs on your laptop, in GitHub Actions, and on Kubernetes, Cloud Run or ECS.',
    quiz: { q: 'Why do we copy `package*.json` and run `npm ci` before copying the rest of the code?', options: ['npm cannot run after the code is copied', 'So the slow install is reused from cache when only code changes', 'It makes the app run faster', 'To hide the source code'], answer: 1, why: 'Docker rebuilds everything below the first changed layer. Source files change constantly and packages rarely, so the install goes above the source.' },
  },
  {
    id: 'ci-cd', n: 11, cat: 'deploy', icon: '🚚', title: 'CI/CD pipelines',
    tagline: 'Push code, and let a machine test, build and release it the same way every time.',
    problem: "Deploying takes 40 minutes and a wiki page with 23 steps. Only two people dare to do it, so you release once a month, with a month of changes at once. When it breaks, any of 60 commits could be the reason.",
    tryIt: ['Push the wrong discount with no checks turned on.', 'Turn on “Tests” and push again.', 'Turn on all checks, then try each kind of bad commit. Which check stops it?', 'One kind of bug gets past everything before production. Which one?'],
    idea: [
      "**Continuous integration** (CI) means that every push is built and tested automatically, so broken code is found within minutes, while you still remember writing it. **Continuous delivery** (CD) means that every version that passes is ready to release. With continuous *deployment* it also goes live with no button to press.",
      "A pipeline is a series of checks, each good at a different kind of mistake. Types and linting find typos. Tests find wrong logic. Staging finds missing configuration. Some problems only show with real traffic and real data, so the last check runs **after** the deploy: watch the health, and go back if it gets worse.",
      "Releasing small changes often feels riskier, but is safer. With one change per release there is little to break, and it is obvious what to undo.",
    ],
    terms: [
      { t: 'Artifact', d: 'The built result, such as an image. Build it once and use the same one everywhere.' },
      { t: 'Quality gate', d: 'A check that must pass before the pipeline continues.' },
      { t: 'Preview deploy', d: 'A temporary copy of the app for one pull request.' },
      { t: 'Rollback', d: 'Going back to the last version that worked.' },
    ],
    steps: [
      { t: 'Check', d: 'Lint, types and tests run on every pull request. Red means no merge.' },
      { t: 'Build once', d: 'Create one image and tag it with the commit.' },
      { t: 'Deploy to staging', d: 'Run migrations and a smoke test on a copy of production.' },
      { t: 'Release and watch', d: 'Send that same image to production. Roll back if errors rise.' },
    ],
    use: ['Every project with more than one contributor.', 'Solo projects too: 20 lines of config save you from “oops”.', 'Releasing gradually: see blue-green and canary in Scaling Playbook lesson 27.'],
    watch: ['Keep it under about 10 minutes, or people stop waiting for it.', 'Do not rebuild for production. You would ship something you never tested.', 'Practise the rollback before you need it.', 'Give the pipeline only the permissions it needs. It holds the keys to production.'],
    code: { title: '.github/workflows/ci.yml', lang: 'yaml', src: `name: CI/CD
on:
  push: { branches: [main] }
  pull_request:

jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 24, cache: npm }
      - run: npm ci
      - run: npm run lint
      - run: npx tsc --noEmit
      - run: npm test

  deploy:
    needs: check                              # only if every check passed
    if: github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    environment: production                   # secrets + optional approval
    concurrency: production                   # one deploy at a time
    steps:
      - uses: actions/checkout@v4
      # deploy.sh is your own script
      - run: ./deploy.sh "\${{ github.sha }}"
        env:
          DEPLOY_TOKEN: \${{ secrets.DEPLOY_TOKEN }}
      - run: curl --fail --retry 10 --retry-all-errors --retry-delay 5 https://example.com/health` },
    real: 'In 2012 the trading firm Knight Capital updated its servers by hand and missed one of eight. The old code on that server sent millions of unwanted orders, and the company lost about 440 million dollars in 45 minutes.',
    quiz: { q: 'Your pipeline builds an image, tests it on staging, then builds a new image for production. What is wrong?', options: ['Nothing, two builds are safer', 'Production gets an image that nobody tested', 'Staging should not exist', 'Images cannot be built twice'], answer: 1, why: 'A package or base image may have changed between the builds. Build once, and promote that same image from staging to production.' },
  },
  {
    id: 'config-secrets', n: 12, cat: 'deploy', icon: '🔧', title: 'Environments, config & secrets',
    tagline: 'One build, many environments, and no passwords in Git.',
    problem: "You put the payment key in the front-end config “just for now”. The site goes live. The key is in the JavaScript that every visitor downloads. Meanwhile, the production server is missing a setting, and the first person to find out is a customer trying to pay.",
    tryIt: ['Two secrets have leaked. Move each value to where it belongs.', 'Look at `API_BASE_URL`: why is it fine for this one to be public?', 'Now the deploy at the bottom: turn on “Check config at startup”.', 'Compare who discovers the missing key.'],
    idea: [
      "Your app runs in several **environments**: your laptop, staging and production. The code should be **identical** in all of them. Only the configuration changes: which database, which keys, which address. Keep it outside the code, usually in **environment variables**.",
      "Some configuration is **secret**. Secrets belong in your platform’s secret store and reach only the server. They never go in Git, because Git keeps history: deleting the line later does not remove it. If a secret was ever committed, treat it as public and **rotate** it.",
      "**Anything in the browser is public.** Tools such as Vite and Next.js ask you to add a prefix (`VITE_`, `NEXT_PUBLIC_`) to make sure you meant to publish a value. If the browser needs to do something with a secret, it asks your server, and the server uses the key.",
    ],
    terms: [
      { t: 'Environment variable', d: 'A named value given to a program when it starts.' },
      { t: '.env file', d: 'Local values for development. Listed in `.gitignore`.' },
      { t: 'Secret manager', d: 'Stores secrets, controls who reads them and keeps a log.' },
      { t: 'Rotate', d: 'Replace a secret with a new one so the old one stops working.' },
    ],
    steps: [
      { t: 'List what the app needs', d: 'Commit a `.env.example` with names and no real values.' },
      { t: 'Check it at startup', d: 'Refuse to start if something is missing. Say which one.' },
      { t: 'Store secrets on the platform', d: 'A separate set for each environment. Staging never gets production keys.' },
      { t: 'Scan for leaks', d: 'Turn on secret scanning so a commit with a key is blocked.' },
    ],
    use: ['Database addresses, API keys, feature switches, log levels.', 'Different values on your laptop, staging and production.', 'A secret manager, once several people or services share secrets.'],
    watch: ['Never print the whole environment to the logs.', 'Do not use a copy of real customer data on your laptop.', 'Front-end variables are fixed when you **build**, so changing one needs a new build.', 'Avoid `if (env === "production")` all over the code. Use one setting per behaviour.'],
    code: { title: 'config.ts: checked once, typed everywhere', lang: 'ts', src: `import { z } from 'zod';

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']),
  DATABASE_URL: z.string().startsWith('postgres'),
  PAYMENT_SECRET_KEY: z.string().min(1),
  PORT: z.coerce.number().default(3000),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  // names only: never log the values
  console.error('Bad config:', parsed.error.issues.map((i) => i.path.join('.')));
  process.exit(1);                 // the deploy fails, the old version keeps running
}
export const config = parsed.data; // import this, not process.env` },
    real: 'The “Twelve-Factor App”, written by engineers at Heroku, made “store config in the environment” standard advice. Leaks are still common: GitGuardian’s yearly reports count millions of new secrets in public GitHub commits.',
    quiz: { q: 'You committed an API key, noticed, and removed it in the next commit. What now?', options: ['Nothing, it is gone', 'Make the file private', 'Rotate the key, because it is still in the history', 'Rename the variable'], answer: 2, why: 'Anyone with the repository can read old commits, and bots scan public ones within minutes. Only replacing the key makes it safe.' },
  },
  {
    id: 'zero-downtime-migrations', n: 13, cat: 'deploy', icon: '🪜', title: 'Changing a live database',
    tagline: 'Rename a column while thousands of people are using it.',
    problem: "You rename `name` to `full_name`, and update the code in the same release. The migration runs first. For the next three minutes the old code, which is still serving everyone, asks for a column that no longer exists. Rolling back does not help: the old code needs the old column.",
    tryIt: ['Step through “Rename directly” and watch the four copies of the app.', 'At the end everything is green. Can you roll back?', 'Switch to “Expand, then contract”. Look for a step where requests fail.', 'In which step do you lose the way back?'],
    idea: [
      "During a deploy, **old and new code run at the same time**. Servers are replaced one by one, and a rollback brings old code back. But there is only one database. So every schema change has to work with both versions.",
      "**Adding** something is safe: old code ignores a new optional column. **Removing or renaming** is not. The answer is to split a dangerous change into safe ones. **Expand**: add the new column next to the old one. **Migrate**: write to both, copy old rows across, and switch reading to the new one. **Contract**: remove the old column when nothing uses it.",
      "It takes several small deploys instead of one, often over a few days. In return, users notice nothing, and you can go back at every step but the last.",
    ],
    terms: [
      { t: 'Expand / contract', d: 'Also called “parallel change”. Add first, remove much later.' },
      { t: 'Dual write', d: 'Saving to the old and the new place for a while.' },
      { t: 'Backfill', d: 'Copying existing rows into the new column, in small batches.' },
      { t: 'Rolling deploy', d: 'Replacing servers a few at a time.' },
    ],
    steps: [
      { t: 'Expand', d: 'Add `full_name` as an optional column. Nothing uses it yet.' },
      { t: 'Write to both', d: 'New code saves both columns and still reads the old one. Then backfill old rows.' },
      { t: 'Read the new one', d: 'Switch reading over, and keep writing both so you can still go back.' },
      { t: 'Contract', d: 'Make `name` optional, stop writing it, wait until you are sure, then drop it.' },
    ],
    use: ['Renaming, splitting or retyping a column.', 'Moving data to another table.', 'Any app that cannot simply close for maintenance.'],
    watch: ['If the old column is `NOT NULL`, relax that before you stop writing to it, or inserts will fail.', 'Backfill in small batches. One huge `UPDATE` can lock the table and slow everyone down.', 'Put the clean-up on the board, or the old column stays forever.', 'A small internal tool can just take five minutes of downtime. That is a valid choice.'],
    bad: { title: 'One step: breaks the running version', lang: 'sql', src: `ALTER TABLE users RENAME COLUMN name TO full_name;
-- every server still running the old code now fails` },
    code: { title: 'Several small, safe steps', lang: 'sql', src: `-- Release 1 · expand
ALTER TABLE users ADD COLUMN full_name text;

-- Release 2 · code writes both columns, reads name. Then backfill in batches,
-- running this again until it changes 0 rows:
UPDATE users SET full_name = name
WHERE id IN (
  SELECT id FROM users
  WHERE full_name IS NULL AND name IS NOT NULL
  LIMIT 1000
);

-- Release 3 · code writes both columns, reads full_name

-- Release 4 · let the old column be empty, then deploy code that ignores it
ALTER TABLE users ALTER COLUMN name DROP NOT NULL;

-- Release 5 · contract, days later, when you are sure
ALTER TABLE users DROP COLUMN name;` },
    real: 'Large sites change huge tables this way all the time. GitHub built and open-sourced gh-ost to change big MySQL tables without blocking the site: it fills a copy in the background and swaps it in at the end.',
    quiz: { q: 'Which change is safe to run while the old version of the code is still serving users?', options: ['Dropping a column the old code reads', 'Renaming a table', 'Adding a new optional column', 'Adding a required column with no default value'], answer: 2, why: 'Old code does not know about the column and does not need to. A required column with no default makes the old code’s inserts fail.' },
  },
  {
    id: 'where-to-deploy', n: 14, cat: 'deploy', icon: '🗺️', title: 'Where to deploy',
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
    watch: ['Put the app and its database in the same region. Every query crosses that distance.', 'Many functions can open more connections than your database allows. Use a pooler (Scaling Playbook lesson 10).', 'Set a budget alert on the first day.', 'Hosts that scale automatically also scale the bill.'],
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
    quiz: { q: 'You built a React site that talks only to someone else’s public API. What is the simplest good place for it?', options: ['A Kubernetes cluster', 'A static host with a CDN', 'A virtual machine you maintain', 'A container that runs around the clock'], answer: 1, why: 'After the build it is only HTML, CSS and JavaScript files. A static host serves them quickly, cheaply and with nothing to maintain.' },
  },
];
