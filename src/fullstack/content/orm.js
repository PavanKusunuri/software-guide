/* Lessons 01–04 · ORM & data access */
export const ORM = [
  {
    id: 'orm-basics', n: 1, cat: 'orm', icon: '🧬', title: 'What an ORM does',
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
    use: ['Everyday create, read, update and delete code.', 'Teams that want types and autocomplete for the database.', 'Projects that need migrations as well (lesson 3).'],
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
    quiz: { q: 'A page needs a complicated report joining six tables, and the ORM version is slow and hard to read. What is a sensible choice?', options: ['Remove the ORM from the whole project', 'Write that one query in SQL, with parameters, and keep the ORM for the rest', 'Load all six tables and join them in JavaScript', 'Build the SQL by joining strings with user input'], answer: 1, why: 'Mixing is normal. Use the ORM for everyday work and SQL where it is clearer, always with parameters.' },
  },
  {
    id: 'n-plus-one', n: 2, cat: 'orm', icon: '🔁', title: 'Relations & the N+1 problem',
    tagline: 'One harmless-looking loop, one hundred database queries.',
    problem: "The posts page is instant on your laptop. In production, with 100 posts, it crawls. Every single query is fast. There are just 101 of them: one for the posts, then one more for the author of each post.",
    tryIt: ['Start with “Query in a loop” and drag the posts slider. The query count follows it.', 'Switch to “Eager load”: two queries, however many posts there are.', 'Set the round trip to 0.2 ms, like a laptop. The problem almost disappears.', 'Set it to 20 ms, like a database in another region.'],
    idea: [
      "**N+1** means one query to get a list, plus **N** more to get something for each item. It happens because relations are easy to follow in code: `post.author` looks like reading a field, but it may be a trip to the database.",
      "The fix is to tell the ORM up front what you need, called **eager loading**. It then collects all the author ids and asks once, with `WHERE id IN (…)`, or uses a `JOIN`. The number of queries stops depending on the number of rows.",
      "The cost is rarely the database work. It is the **round trips**: each query waits for the network before the next one starts. That is why the problem hides on a laptop, where the database is on the same machine.",
    ],
    terms: [
      { t: 'Lazy loading', d: 'The relation is fetched at the moment you touch it.' },
      { t: 'Eager loading', d: 'The relation is fetched together with the main query.' },
      { t: 'Round trip', d: 'Request to the database and back. Small, but it adds up.' },
      { t: 'Over-fetching', d: 'The opposite mistake: loading relations the page never shows.' },
    ],
    steps: [
      { t: 'Log your queries', d: 'Turn on SQL logging, open the page and count.' },
      { t: 'Spot the pattern', d: 'The same query repeated with a different id is N+1.' },
      { t: 'Load the relation up front', d: 'Use `include`, `select_related`, `joinedload`, `JOIN FETCH` or your ORM’s version.' },
      { t: 'Keep it fixed', d: 'Add a test that fails if the page runs more than a few queries.' },
    ],
    use: ['Eager loading: list pages that always show the relation.', 'JOIN: one related row per item, such as the author.', 'Separate IN query: many related rows per item, such as comments.', 'A data loader: GraphQL, where each field is resolved on its own.'],
    watch: ['Joining two “many” relations at once multiplies the rows: 10 comments × 10 tags is 100 rows per post.', 'Loops hide in serialisers, templates and React server components, not only in `for`.', 'Do not eager load everything “to be safe”.', '`Promise.all` over N queries is still N queries, now competing for your connection pool.'],
    bad: { title: 'N+1: a query inside a loop', lang: 'ts', src: `const posts = await prisma.post.findMany({ take: 100 });      // 1 query
for (const post of posts) {
  post.author = await prisma.user.findUnique({               // + 100 queries
    where: { id: post.authorId },
  });
}` },
    code: { title: 'Fixed: say what you need up front', lang: 'ts', src: `const posts = await prisma.post.findMany({
  take: 100,
  include: { author: true },     // a constant number of queries
});

// The same idea elsewhere
// Django:      Post.objects.select_related("author")[:100]
// Rails:       Post.includes(:author).limit(100)
// SQLAlchemy:  select(Post).options(joinedload(Post.author)).limit(100)` },
    real: 'It is common enough to have its own tools. Rails developers use the Bullet gem to be warned about N+1 queries, and Facebook published DataLoader to batch the lookups that GraphQL servers make.',
    quiz: { q: 'A page shows 50 orders with their customer. The log shows 51 queries. What is the best fix?', options: ['Add more database servers', 'Load the customers together with the orders', 'Add an index on orders.id', 'Run the 50 customer queries in parallel'], answer: 1, why: 'Eager loading turns 51 queries into one or two. An index makes each query a little faster, but there would still be 51 trips.' },
  },
  {
    id: 'migrations', n: 3, cat: 'orm', icon: '🧱', title: 'Schema migrations',
    tagline: 'Version control for the shape of your database.',
    problem: "You add a `plan` column on your laptop by clicking around in a database tool. It works. You deploy, and production crashes: `column \"plan\" does not exist`. Nobody remembers exactly what was clicked, or whether staging has it.",
    tryIt: ['Production is behind. Press “Migrate” on staging and production until all three match.', 'Now turn on “Edit 002 after it was applied” and read the error.', 'Press Reset, turn the edit on, then undo staging back to only 001 and migrate it. Same file name, different column.', 'Press “Undo last” and think about the data in that column.'],
    idea: [
      "A **migration** is a small file that changes the schema by one step: create a table, add a column, add an index. The files are numbered, live in Git next to your code, and are run **in order**.",
      "Each database has a small table that lists which migrations it has already run. “Migrate” compares that list with the files and runs whatever is missing. This is how a brand-new laptop, staging and a five-year-old production database all end up with the same schema.",
      "The golden rule: **never edit a migration that has already run somewhere else**. That database will not run it again, so your change never reaches it. To fix a mistake, add a new migration. Most tools store a checksum of each file to catch this.",
    ],
    terms: [
      { t: 'Up / down', d: 'The change, and how to reverse it. Not every tool or team uses “down”.' },
      { t: 'Drift', d: 'The real database no longer matches what the migrations describe.' },
      { t: 'Seed', d: 'A script that inserts starting or sample data.' },
      { t: 'Backfill', d: 'Filling a new column for rows that already exist.' },
    ],
    steps: [
      { t: 'Change the model', d: 'Add the field in your schema or class.' },
      { t: 'Generate the migration', d: 'The tool writes SQL. Read it: a rename may come out as “drop column, add column”, which deletes data.' },
      { t: 'Commit it with the code', d: 'The reviewer sees the code and the schema change together.' },
      { t: 'Run it in the deploy', d: 'The pipeline applies pending migrations once, before new code starts.' },
    ],
    use: ['Every project with a database, from the first table.', 'Creating a fresh database for tests and new teammates.', 'Reviewing schema changes in pull requests.'],
    watch: ['Never change production by hand. That is how drift starts.', 'Do not let every app server run migrations at startup. Run them once, as one deploy step.', 'On a big table, some changes lock it. In Postgres use `CREATE INDEX CONCURRENTLY`.', 'Renaming or dropping a column needs several steps: see lesson 13.'],
    code: { title: 'A migration, start to finish', lang: 'bash', src: `# 1. Edit schema.prisma, then create the migration and apply it locally
npx prisma migrate dev --name add_plan

# 2. Read what it wrote:  prisma/migrations/<timestamp>_add_plan/migration.sql
#    ALTER TABLE "User" ADD COLUMN "plan" TEXT NOT NULL DEFAULT 'free';

# 3. Commit it with the code that uses the column
git add prisma && git commit -m "Add plan to users"

# 4. In the deploy pipeline: apply only what is pending, never generate
npx prisma migrate deploy` },
    real: 'The idea is the same across ecosystems. Rails keeps a `schema_migrations` table, Flyway keeps `flyway_schema_history` with checksums, and Prisma keeps `_prisma_migrations`.',
    quiz: { q: 'You notice a mistake in a migration that already ran in production. What do you do?', options: ['Edit the file and deploy again', 'Delete the file', 'Add a new migration that corrects it', 'Fix production by hand and tell nobody'], answer: 2, why: 'Production has already recorded that file as done and will not run it again. A new migration reaches every database in the same way.' },
  },
  {
    id: 'orm-transactions', n: 4, cat: 'orm', icon: '🎫', title: 'Transactions & lost updates',
    tagline: 'All or nothing, and what happens when two people click at once.',
    problem: "One concert ticket is left. Two people press “Buy” in the same instant. Your code checks the stock, sees 1, and subtracts 1. Both requests do this. You now have two happy customers and one seat.",
    tryIt: ['Step through “Read, then write” and watch Ben use an old value.', 'Wrap the same code in a transaction. Is it fixed?', 'Try “Atomic update”: the check and the change are one statement.', 'Compare optimistic (retry on conflict) with pessimistic (wait for the lock).'],
    idea: [
      "A **transaction** groups several writes so that either all of them happen or none do. If you create an order and then the payment row fails, the order disappears too. This is the right tool whenever one action writes to more than one place.",
      "It does **not** automatically protect you from other requests. At `READ COMMITTED`, the default in Postgres and several other databases, two transactions can read the same value, both decide “yes”, and both write. The second silently overwrites the first: a **lost update**.",
      "There are three common fixes. Do the check inside the write (**atomic update**). Keep a version number and retry if it changed (**optimistic locking**). Or lock the row while you work (**pessimistic locking**). Start with the atomic update. It is the simplest and covers most counters and stock levels.",
    ],
    terms: [
      { t: 'Race condition', d: 'The result depends on who happens to go first.' },
      { t: 'Isolation level', d: 'How much a transaction can see of others running at the same time.' },
      { t: 'Optimistic lock', d: 'Assume no conflict, check a version when writing, retry if it changed.' },
      { t: 'Deadlock', d: 'Two transactions each wait for a lock the other holds. The database cancels one.' },
    ],
    steps: [
      { t: 'Open a transaction', d: 'Everything inside succeeds or fails together.' },
      { t: 'Check and change in one statement', d: '`UPDATE … WHERE stock >= 1`, then look at how many rows changed.' },
      { t: 'Zero rows? Stop', d: 'Throw an error. The transaction rolls back and the user sees “Sold out”.' },
      { t: 'Do slow things afterwards', d: 'Send email and call other services after the commit, not while holding locks.' },
    ],
    use: ['Transaction: one action writes to several tables.', 'Atomic update: counters, stock, balances.', 'Optimistic: people editing the same document, where conflicts are rare.', 'Pessimistic: conflicts are common and retrying is expensive.'],
    watch: ['Never call a payment provider inside an open transaction. A slow reply holds locks and connections.', 'Always look at the affected row count. An update that matched nothing is not an error by itself.', 'Lock rows in the same order everywhere to avoid deadlocks.', 'Add a database constraint such as `CHECK (stock >= 0)` as a last safety net.'],
    bad: { title: 'Race: check in the app, write later', lang: 'ts', src: `const event = await prisma.event.findUnique({ where: { id } });
if (event.stock < 1) throw new Error('Sold out');
// another request can run right here
await prisma.event.update({ where: { id }, data: { stock: event.stock - 1 } });
await prisma.order.create({ data: { eventId: id, userId } });` },
    code: { title: 'Fixed: atomic update inside a transaction', lang: 'ts', src: `await prisma.$transaction(async (tx) => {
  const { count } = await tx.event.updateMany({
    where: { id, stock: { gte: 1 } },        // the check…
    data: { stock: { decrement: 1 } },       // …and the change, in one statement
  });
  if (count === 0) throw new Error('Sold out');   // rolls everything back

  await tx.order.create({ data: { eventId: id, userId } });
});` },
    real: 'In 2014 the bitcoin exchange Flexcoin shut down after attackers sent thousands of simultaneous transfer requests and overdrew accounts before the balances were updated. It was a missing guard against exactly this kind of race.',
    quiz: { q: 'Two requests read `stock = 1` in separate READ COMMITTED transactions and both write `stock = 0`. What happens?', options: ['The database rejects the second one', 'Both succeed and you oversell', 'Both are rolled back', 'The second one sees the new stock automatically'], answer: 1, why: 'The value was computed in application memory, so the database sees two valid writes. Put the condition in the UPDATE, or use a lock or version.' },
  },
];
