/* MongoDB track, deep-dive lessons. `after` = id of the lesson this one follows. */
const P = (id, label, kind) => ({ id, label, kind });

export const MONGO_MORE = [
  {
    id: 'find-dates', after: 'crud-queries', cat: 'model', icon: '📅', title: 'find vs findOne, Sorting & Date Ranges',
    tagline: 'Which document do you get when several match? And how do you ask for "yesterday"?',
    covers: ['find vs findOne', 'Sorting', 'Date Range Queries', 'findBy (TypeORM)'],
    definition: '`find()` returns a **cursor** over all matching documents. `findOne()` returns **one document or null**. `sort()` fixes the order: `1` ascending, `-1` descending. A **date range** is a query with a lower bound (`$gte`) and an upper bound (`$lt`).',
    realWorld: { title: 'the report that lost five and a half hours', text: 'A shop in India counted "yesterday\'s orders" every morning, and the numbers never matched the bank. The server ran in UTC, so its midnight was 5:30 in the morning in India. All orders between midnight and 5:30 were counted for the wrong day. The query was correct. The two dates given to it were not.' },
    problem: 'Two users have the name "Asha". You call `findOne({ name: "Asha" })`. Which one do you get? And what does the query for "all orders from yesterday until now" look like?',
    sim: { sims: [
      { label: 'findOne, two matches',
        code: "db.users.findOne({ name: 'Asha' });\n\ndb.users.findOne({ name: 'Asha' }, { sort: { createdAt: -1 } });\n\ndb.users.find({ name: 'Asha' }).sort({ createdAt: -1 });",
        panels: [P('coll', 'users', 'list'), P('out', 'Result', 'list')],
        steps: [
          { say: 'The collection contains two matching documents.', set: { coll: ['#1 Asha · created 3 Jan', '#2 Ravi · created 5 Jan', '#3 Asha · created 9 Jan'], out: [] } },
          { l: 1, say: '`findOne` stops at the **first** match it meets. Only **one** document comes back, never two.', set: { out: ['!#1 Asha (3 Jan)'] } },
          { l: 1, say: 'But which one is "first"? Without a sort, MongoDB returns documents in the order in which it finds them. This is often the insertion order, but it is **not guaranteed**: an index or a different plan can change it.', set: { out: ['#1 Asha? or #3?'] } },
          { l: 3, say: 'With a sort the answer is clear: the newest one.', set: { out: ['!#3 Asha (9 Jan)'] } },
          { l: 5, say: '`find` returns all of them, as a cursor that loads the documents in batches.', set: { out: ['#3 Asha (9 Jan)', '#1 Asha (3 Jan)'] } },
        ] },
      { label: 'Yesterday until now',
        code: "const today = new Date();\ntoday.setHours(0, 0, 0, 0);\nconst yesterday = new Date(today);\nyesterday.setDate(today.getDate() - 1);\n\ndb.orders.find({\n  createdAt: { $gte: yesterday, $lt: new Date() },\n}).sort({ createdAt: -1 });",
        panels: [P('range', 'Range', 'list'), P('docs', 'orders', 'list')],
        steps: [
          { l: [1, 2], say: 'Start with now and set the time to midnight. That is the beginning of today.', set: { range: ['today = 25 Dec 00:00'], docs: ['23 Dec 22:10', '24 Dec 00:00', '24 Dec 18:30', '25 Dec 09:15'] } },
          { l: [3, 4], say: 'Copy the date first, since `setDate` changes the object. One day less. JavaScript handles the change of month by itself.', set: { range: ['today = 25 Dec 00:00', '!yesterday = 24 Dec 00:00'] } },
          { l: 7, say: '`$gte` includes the start. `$lt` excludes the end.', set: { docs: ['~23 Dec 22:10', '!24 Dec 00:00', '!24 Dec 18:30', '!25 Dec 09:15'] } },
          { l: 7, say: 'Only yesterday? Then use `$lt: today`. An order at exactly midnight belongs to one day only, never to both.', set: { range: ['!$gte 24 Dec 00:00', '!$lt 25 Dec 00:00'], docs: ['~23 Dec 22:10', '!24 Dec 00:00', '!24 Dec 18:30', '~25 Dec 09:15'] } },
          { l: 8, say: 'An index on `createdAt` serves both the range and the sort. MongoDB jumps to the start and reads forward.', set: { range: ['index { createdAt: -1 }'] } },
        ] },
    ] },
    idea: [
      '`findOne` is `find().limit(1)` that hands you the document directly. If there is no match you get `null`, so check for it before you read a field.',
      'Without `sort`, the order is **undefined**. The same goes for `limit` and `skip`: paging without a sort can show a document twice or not at all. Add a unique field as a tie-breaker: `.sort({ createdAt: -1, _id: -1 })`.',
      'Build date ranges **half-open**: `$gte` start, `$lt` end. With `$lte: 23:59:59` you lose the last second of the day.',
      'MongoDB stores dates as UTC. "Midnight" depends on the user\'s time zone, so calculate both borders for that zone. `setHours(0, 0, 0, 0)` uses the zone of the **server**, which is usually UTC. In the database you can use `$dateTrunc` with a `timezone`.',
      '**What is `findBy`?** Not a MongoDB method. You meet it in **TypeORM**: `repo.findBy({ name })` returns an **array** of all matches, `repo.findOneBy({ name })` returns one or `null`. In Mongoose the names are `find`, `findOne` and `findById`.',
    ],
    remember: ['`findOne`: one document or null.', 'No sort, no guaranteed order.', '`$gte` start, `$lt` end.', 'Decide whose midnight you mean.'],
    pitfalls: ['Comparing a date field with a string: `{ createdAt: { $gte: "2026-12-24" } }` finds nothing, because the types differ.', 'Sorting a big result without an index: above 100 MB, MongoDB has to use temporary files or stops with an error.', 'Forgetting `await` or `toArray()`: you print a cursor, not the documents.', 'Using `findOne` for a field that you believe is unique, without a unique index.'],
    code: { title: 'Ranges in the user\'s time zone, in two ways', lang: 'js', src: `// 1) Let the database calculate the borders, in the right time zone
const tz = 'Asia/Kolkata';
const startOfToday = { $dateTrunc: { date: '$$NOW', unit: 'day', timezone: tz } };
const startOfYesterday = { $dateSubtract: { startDate: startOfToday, unit: 'day', amount: 1, timezone: tz } };

await orders.find({
  $expr: { $and: [
    { $gte: ['$createdAt', startOfYesterday] },
    { $lt:  ['$createdAt', startOfToday] },           // only yesterday; use '$$NOW' for "until now"
  ] },
}).sort({ createdAt: -1, _id: -1 }).toArray();

// 2) Orders per day for the last 7 days
await orders.aggregate([
  { $match: { createdAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } } },   // first: uses the index
  { $group: {
      _id: { $dateTrunc: { date: '$createdAt', unit: 'day', timezone: tz } },
      orders: { $sum: 1 },
      revenue: { $sum: '$total' },
  } },
  { $sort: { _id: 1 } },
]).toArray();

// 3) The latest order of one customer
await orders.createIndex({ customerId: 1, createdAt: -1 });
const latest = await orders.findOne({ customerId }, { sort: { createdAt: -1 } });
if (!latest) return res.status(404).json({ error: 'no orders yet' });` },
    interview: [
      { q: 'Difference between find, findOne and findBy?', a: '`find` returns a cursor over all matches. `findOne` returns the first match or `null`. `findBy` is not part of MongoDB: it comes from TypeORM and returns an array, while `findOneBy` returns a single entity or `null`.' },
      { q: 'Two documents match a findOne query. Which one is returned?', a: 'Only one, the first that MongoDB reaches. Without a sort this order is not guaranteed, even if it often looks like insertion order. With `{ sort: { createdAt: -1 } }` you always get the newest.' },
      { q: 'Write a query for all records from yesterday until today.', a: 'Calculate the start of yesterday, then `find({ createdAt: { $gte: startOfYesterday, $lt: end } })`, where `end` is now, or the start of today if you want only yesterday. Add an index on `createdAt`.' },
      { q: 'How do you sort in MongoDB, and what makes it slow?', a: '`.sort({ price: 1, name: -1 })`: 1 is ascending, -1 descending. With a fitting index, the documents are read in order already. Without one, MongoDB loads all matches and sorts them in memory, which is limited to 100 MB.' },
    ],
    quiz: { q: 'You want all orders of 24 December. Which filter is right?', options: ['{ $gte: 24 Dec 00:00, $lte: 25 Dec 00:00 }', '{ $gte: 24 Dec 00:00, $lt: 25 Dec 00:00 }', '{ $gt: 24 Dec 00:00, $lt: 25 Dec 00:00 }', '{ $gte: 24 Dec 00:00, $lte: 24 Dec 23:59:59 }'], answer: 1, why: 'Include the start, exclude the end. Every order belongs to exactly one day, and nothing is lost.', notes: ['An order at midnight on the 25th would be counted on both days.', '', 'An order at exactly 00:00 on the 24th is missing.', 'Orders in the last second, such as 23:59:59.500, are missing.'] },
  },
];
