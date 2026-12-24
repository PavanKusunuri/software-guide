/* Longer explanations, lesson id -> { q: one per follow-up question, t: one per term }, in the same order as the lesson. */
export default {
  secrets: {
    q: [
      "Git keeps everything: deleting the file in the next commit does not remove it from the history, and bots find keys in public repositories within minutes. Environment variables are better, but often end up in error reports. If a secret was in git, consider it stolen and replace it first.",
      "Example with two database users: the app uses A. Change the password of B, switch the app to B, and only change A at the next rotation. At no moment is a password invalid that somebody still uses. Practise it before you need it, because after a leak there is no time to learn.",
      "Example: a service proves who it is and receives a database login valid for one hour. If somebody steals it from a log file the next day, it is worthless. There is also nothing to rotate. Cloud roles work like this, so prefer them to fixed access keys wherever possible.",
    ],
    t: [
      "Vault, for example, creates a separate database user for each instance. So the logs also show exactly which one did something, and you can block it alone.",
      "Large data is encrypted locally and quickly, and only the small key goes to the key service. Changing the master key does not require encrypting all data again.",
      "If it is automatic and happens often, it becomes routine. If it is manual and yearly, nobody dares to do it, because no one knows what will break.",
    ],
  },
  'disaster-recovery': {
    q: [
      "Match them to examples: an internal wiki can wait a day, so backups are enough. A medium-sized shop accepts an hour: pilot light, with data copied and servers off. Bookings for an airline: warm standby, running but small. Payments: active-active, where each minute costs more than the second region.",
      "Real exercises find real gaps: the password is stored in the system that has failed, the restore takes nine hours and not two, or only one person knows the steps, and they are on holiday. Write down the measured times and repair one thing after each exercise.",
      "Every write must wait until another place has confirmed it, about a millisecond between zones and 60 to 200 ms between continents. And if that other place cannot be reached, you must choose between stopping and losing the guarantee. For most data, a few seconds of loss are acceptable and much cheaper.",
    ],
    t: [
      "Backups at midnight mean up to 24 hours. Asking 'how much may we lose?' always gives the answer 'nothing', so attach a price to each option.",
      "The clock starts when the failure begins and not when somebody reacts. Noticing and deciding often take much longer than the purely technical part of the recovery.",
      "Write it for a tired colleague at three in the morning: exact commands, what should appear, and whom to call. Keep a copy outside your own systems.",
    ],
  },
  'sql-vs-nosql': {
    q: [
      "Example: a product catalogue where shoes have sizes and laptops have memory, and a page always loads one complete product. That is one document and one read. But as soon as you ask 'all orders with products from supplier X', you need joins, and SQL is the more comfortable tool.",
      "Further than people think: a single well-indexed PostgreSQL server handles thousands of queries per second and terabytes of data. Large companies ran for years on it. So start with SQL unless you have a concrete reason, and name that reason in the interview instead of 'NoSQL scales'.",
      "Example students and courses: store an item with `PK=STUDENT#7, SK=COURSE#3`, and an index with the two swapped. So both 'courses of a student' and 'students of a course' are one query each. You must know the questions *before* designing, because a new one may need a new index.",
    ],
    t: [
      "The price of reading quickly is writing in several places. Somebody must keep the copies equal, either in the same transaction or through events, and check them.",
      "Example: orders in PostgreSQL, sessions in Redis, search in Elasticsearch. Each additional one must be operated, backed up and understood, so add them only with a reason.",
      "In SQL you design the data first and ask questions later. In most NoSQL databases it is the other way round, so write down the questions first.",
    ],
  },
  clocks: {
    q: [
      "Example: server A is 200 ms ahead. A saves 'version 1' at 12:00:00.300 by its own clock, and later B saves 'version 2' at 12:00:00.150. With 'the newest wins', the older version 1 remains, and the customer's change has vanished without an error. Clocks can even jump backwards when they are corrected.",
      "Each node counts up at every event and sends its number along. Whoever receives a higher number continues from there. So a consequence always has a higher number than its cause. The reverse is not true: a higher number does not prove that one caused the other.",
      "Example: two phones change the same note offline. One has [A:3, B:1], the other [A:2, B:2]. Neither is greater in all places, so both changes happened independently and must be merged or shown to the user. A Lamport clock would simply put one before the other and hide the conflict.",
    ],
    t: [
      "A sent message comes before its arrival, whatever the clocks say. If neither of two events could have influenced the other, they count as concurrent.",
      "It grows with the number of participants, which becomes impractical with thousands of clients. So systems usually count per server and not per user device.",
      "With NTP it is usually a few milliseconds, but it can reach seconds after a pause. Measure durations with a monotonic clock, which never jumps backwards.",
    ],
  },
  observability: {
    q: [
      "Follow one incident: a metric reports 'error rate 5%', a trace shows that the call to payments fails, and the log says 'certificate expired'. Put the trace id into every log line, so that you can move from one to the next with a click and not by comparing times.",
      "Example: a metric with method, status and 20 routes has about 400 combinations. Add the user id with a million users, and it becomes 400 million series, each stored separately. The monitoring system fails or the bill explodes. Use the route pattern `/orders/:id`, never the real URL.",
      "Compare 'Payment failed for user 7' with `{\"event\":\"payment_failed\",\"user\":7,\"ms\":812}`. Only the second answers 'how many per hour, and for which provider?'. Agree on the same field names in all teams, and never write passwords, tokens or card numbers into them.",
    ],
    t: [
      "Think of it as the number of drawers you need. Country has about 200 and is fine, an email address has millions and does not belong in a metric.",
      "They come from Google's SRE book. If you can only build four charts for a service, take these, since nearly every problem shows up in one of them.",
      "Keep all errors and slow requests and only a small part of the normal ones. Otherwise you save money on exactly those traces you will need later.",
    ],
  },
  'crdt-offline': {
    q: [
      "The simplest example is a set in which you only add: whether you first receive 'milk' and then 'bread', the other way round, or 'milk' twice, the result is the same. For removing and for text it becomes harder, so use a finished library such as Yjs or Automerge.",
      "Two colleagues edit the same customer: one changes the phone number, the other the address. If the *whole record* is replaced, one change is lost and nobody is informed. Deciding per field already helps a lot. For 'last seen online' the simple rule is completely sufficient.",
      "Users must see what is going on: 'saved on this device', 'being transferred', 'conflict'. Think of details such as an app that returns after three weeks with an old version, or somebody whose access was removed meanwhile. The server must check every change again, as the client is not trustworthy.",
    ],
    t: [
      "It guarantees the same result everywhere, but not that the result makes *sense*: two people may still book the same room, so rules of this kind need a server.",
      "The heart turns red immediately and the request follows. Plan the failure too: put it back and tell the user, or they believe that it was saved.",
      "Without it, a device that was offline would bring the deleted item back. They can be removed only when all devices have seen them, so set a time limit.",
    ],
  },
  'kubernetes-internals': {
    q: [
      "Follow `replicas: 3`: the API server stores the wish. A controller sees 0 of 3 and creates three pods. The scheduler chooses a machine for each. The kubelet there starts the containers. Nobody gives orders to anybody; each part compares wish and reality and does its own small job.",
      "It takes longer than many think: about 40 seconds until the node is considered unreachable, and by default another five minutes until its pods are replaced. So always run several copies on different nodes, using topology spread rules, and users will not notice the loss of a machine.",
      "Example: request 0.25 CPU and limit 1. The scheduler reserves a quarter, and the app may use up to one full core if it is free. With memory the limit is hard: one byte too many and the container is killed (`OOMKilled`). Without requests, the scheduler fills machines blindly.",
    ],
    t: [
      "Like a thermostat, it does not remember what it did but looks again and again. So it also repairs things that somebody deleted by hand.",
      "It first removes nodes that do not fit and then scores the rest. If none is left the pod stays *Pending*, and `kubectl describe` tells you why.",
      "Example: a PostgreSQL operator sets up replicas, makes backups and handles failover. It does what an experienced administrator would do, written as a program.",
    ],
  },
  'api-design': {
    q: [
      "A common mixture: REST for the public API, because everybody knows it and it can be cached; GraphQL for a mobile app whose screens combine many things; gRPC between your own services. Justify the choice by who is calling and what they need, and not by fashion.",
      "Safe: a new optional field, a new endpoint. Breaking: renaming, removing, making something required, or changing what a value means. With a new version, run both for months, count who still calls the old one, and announce the end in a `Sunset` header and by email.",
      "The query `{ posts { title author { name } } }` for 50 posts leads to one query for the posts and 50 for the authors. The dataloader collects all 50 ids and asks once with `WHERE id IN (...)`. Also limit how deep a query may be nested, or a single one can overload you.",
    ],
    t: [
      "A list that needs only names but receives 40 fields per person wastes mobile data. The opposite, under-fetching, forces the client to make several calls for one screen.",
      "It is hard to notice while developing, since five rows are quick. In production with 200 rows it means 201 round trips to the database for one page.",
      "Fields are identified by number and not by name, so names may change but a number must never be reused. Humans cannot read it without the schema.",
    ],
  },
  'zero-trust': {
    q: [
      "The old model was a castle: whoever was inside the wall was trusted. One stolen laptop with VPN access then opened everything. Now the wiki, the database and the admin page each ask: who are you, is your device up to date, and may you do *this*? It is a direction and not a product.",
      "Example: the payment service accepts calls only from the order service. An attacker who has taken over the newsletter server cannot even open a connection, because it has the wrong certificate. Note that mTLS says *which service* calls, not for which user, so pass that information on separately.",
      "Certificates forgotten in a calendar have brought down large companies. If they live only 24 hours and are renewed automatically every few hours, nobody can forget them, and a stolen one is soon worthless. Alert if a renewal fails, long before the certificate runs out.",
    ],
    t: [
      "With normal TLS only the server shows its identity card. The work lies in issuing and renewing certificates for every service, which a mesh takes over.",
      "A name looks like `spiffe://shop.com/orders`. It belongs to the program itself and not to an IP address, which changes all the time in the cloud anyway.",
      "Ask of each account and each key: if this is stolen today, what can somebody do with it? Then reduce the answer until you can live with it.",
    ],
  },
  'ml-serving': {
    q: [
      "Example: film suggestions can be calculated for everybody at night and simply looked up during the day. Fraud detection must decide within 100 ms about a payment nobody could foresee. If batch is enough, take it, because it is cheaper, simpler, and a failure can be repaired before users wake up.",
      "Shadow mode: the new model receives the same requests, but its answers are only recorded. If they look sensible, it decides for 5% of users. Compare business results too, since better accuracy in the test does not always mean more sales. Keep the old model loaded, so that switching back takes seconds.",
      "Example: in training, 'orders in the last 30 days' was calculated from the complete database, but in production from a cache that is a day old. The model gets other numbers than it learned from and is quietly worse. Log the features used in production and compare their distribution regularly.",
    ],
    t: [
      "Waiting for 5–10 ms and collecting 16 requests can multiply the throughput of a GPU. Users hardly notice the wait, and the cost per request falls clearly.",
      "Example: from 32 to 8 bits, so a quarter of the memory. Accuracy usually suffers little, but check it with your own data before using it.",
      "It answers two different questions: 'the current value, fast' for serving, and 'the value as it was then' for training, so that no knowledge from the future slips in.",
    ],
  },
  'schema-evolution': {
    q: [
      "A memory aid: during a rollout, both versions run at once. New code must read messages that old code wrote (backward), and old code must cope with what new code already sends (forward). If you roll back after an hour, you need the second one, which is what most people forget.",
      "Example: adding `discount` with the default 0 is safe. Changing `amount` from euros to cents is the worst kind, because everything continues to run with wrong numbers and no error appears. Add `amount_cents`, fill both for a while, and remove the old field when nobody reads it.",
      "Without it, a developer renames a field on Friday, and on Saturday five other teams' jobs fail. With it, the build is red before anything is published. It also shows which event has which fields, so new teams do not have to ask. Run the check in the pull request.",
    ],
    t: [
      "It lets you update readers first. In practice, a new field needs a default value for old records in which it does not appear at all.",
      "It lets you update writers first. In practice, readers must simply ignore fields that they do not know, and must not stop with an error.",
      "Messages contain only a small number that refers to the schema, which also makes them smaller. Confluent's registry for Avro and Protobuf is the best-known one.",
    ],
  },
  'search-ranking': {
    q: [
      "In simple words: rare words count more, the first mentions count most, and a match in a short text is worth more than in a long one. Two settings control this, `k1` and `b`, and the defaults are usually good. It does not know the meaning of words, so many systems add vector search.",
      "First fetch perhaps 200 good matches cheaply, and then let the expensive model sort only these. Do not overdo it: somebody searching for 'iPhone 15 case' wants just that, whatever they bought before. New users have no history, so the general order must be good on its own.",
      "Offline: 200 typical searches, for which people have marked good results. It is quick and repeatable, but shows only what you thought of. Online: real behaviour. Be careful with clicks, since people click on whatever is at the top; so compare two versions with random groups.",
    ],
    t: [
      "The name stands for 'Best Matching', attempt 25. It has been the standard since the nineties, and new methods are still compared with it today.",
      "A good result in place 1 counts much more than in place 10. The value lies between 0 and 1, so different searches can be compared and averaged.",
      "It reads the question and the document together, which is exact but slow. So it gets only the best 50 or 100 and never the complete collection.",
    ],
  },
  'time-series': {
    q: [
      "1,000 servers with 100 values every 10 seconds are 10,000 rows per second and almost a billion a day. Special storage writes only the differences between neighbouring values and gets by with one or two bytes each. For smaller amounts, PostgreSQL with TimescaleDB is a good middle way.",
      "Example: every 10 seconds for a week, then per minute for three months, then per hour for two years. Store minimum, maximum, sum and count, and not only the average, because otherwise the short peak that caused the problem disappears. A true percentile cannot be calculated from averages afterwards.",
      "Each combination of labels is a separate series with its own entry in memory. 'server × route × status' may be 50,000. Add the container id, which changes at every deployment, and it grows without end. Old series remain in the index, although nothing is written to them any more.",
    ],
    t: [
      "A query for today touches only today's part. Deleting old data means dropping a file, which takes a moment and not hours of `DELETE`.",
      "Decide on it together with retention: which question will somebody still ask in a year? Usually 'was it more than last year?', and hourly values are enough for that.",
      "Multiply the number of possible values of all labels to estimate it before you introduce a new one. The result is often surprisingly large, even for small systems.",
    ],
  },
  'graph-databases': {
    q: [
      "Example of a fraud ring: accounts that share a phone, whose addresses are shared with others, who use the same card. In SQL each step is one more join, and at five steps it becomes very slow. For 'friends of a user', one step, a normal table with an index is perfectly good.",
      "Example: a person with 80 million followers, or the node 'India' to which every customer is connected. A search that passes through it suddenly has millions of neighbours. Exclude such nodes from traversals, limit the number of edges followed, or split them, for example by year.",
      "`WITH RECURSIVE` finds all employees under a manager or all parts of a machine without problems. Set a maximum depth and remember visited nodes, or a circle never ends. So try this first: a second database means one more system to synchronise, back up and understand.",
    ],
    t: [
      "Each step costs the same, however large the entire graph is. With a join, each step searches an index that grows with the size of the table.",
      "The cost depends on how many edges you follow and not on the total size. With 100 friends each, three steps already reach up to a million people.",
      "They appear in almost every real network. Look for the largest ones in your data before you decide on the model, not after the first slow query.",
    ],
  },
  'payment-ledger': {
    q: [
      "A customer pays 100: debit 'cash at the provider' 100, credit 'owed to the merchant' 97 and 'our fee' 3. All entries together are always zero. If the sum is not zero, there is a bug, and you know it the same day and not at the end of the year.",
      "The key arises when the customer opens the payment page and stays the same with every repetition. The unique constraint decides if two arrive together. After a timeout, first *ask* the provider for the state rather than paying again. And compare your list with theirs every night.",
      "If you change 100 to 90, nobody can prove what happened, and auditors will not accept it. Instead add an entry 'correction −10, reason, who'. Take the right to `UPDATE` and `DELETE` away from the application's database user, so that it is a rule and not only an intention.",
    ],
    t: [
      "The method is over 500 years old and still used by every bank. Money never appears or disappears, it only moves from one account to another.",
      "Differences are normal: fees, refunds, payments at midnight. What matters is that each is explained within a day, before small differences become a large one.",
      "The card number is stored only at the payment provider, and you keep something like `tok_123`. If your database is stolen, nobody can pay with that.",
    ],
  },
  notifications: {
    q: [
      "Give each a fixed identity such as `order-42:shipped:email`, and store it with a unique key before sending. If the same event arrives again, the entry already exists and nothing is sent. A small risk remains if you crash between sending and noting it; for emails that is acceptable.",
      "Check immediately before sending and not when the job is created, because the user may have unsubscribed in between. Respect night hours in *their* time zone. Security messages such as 'new login' must ignore the limits for advertising. Ten likes become 'Asha and 9 others liked this'.",
      "Give every message a time after which it is worthless: a login code after five minutes, 'your taxi is here' after two. Otherwise the user receives a hundred old messages when the provider returns. Use separate queues for urgent messages and newsletters, so that a campaign does not block login codes.",
    ],
    t: [
      "Typical content is an invalid phone number or a deleted device. Clean up such addresses automatically, so that you do not pay for hopeless attempts again and again.",
      "It depends on your reputation: bought address lists and high complaint rates bring you into the spam folder. Set up SPF, DKIM and DMARC, and send marketing separately.",
      "Too many messages have one certain result: the user turns them all off, including the important ones. So count across all teams and not per team.",
    ],
  },
  geospatial: {
    q: [
      "For most apps, a geohash prefix or PostGIS is sufficient, and you need no further system. Quadtrees suit data that is dense in the city and empty in the countryside. H3's hexagons are good for areas such as surge prices, since all six neighbours have the same distance.",
      "Drivers report their position every four seconds, so keep it in memory (Redis `GEOADD`) and not in the main database. If you find too few, enlarge the circle. In the end the *driving time* counts and not the distance in a straight line, as a river may lie between.",
      "Two cafés on opposite sides of the same street can have completely different codes, because the border of a cell runs along the middle. A search with the prefix alone would miss one of them. So always search the cell and its eight neighbours, and then sort by exact distance.",
    ],
    t: [
      "Six characters are about 1.2 km by 0.6 km, seven about 150 m. Choose the length so that a cell is roughly as large as your search radius.",
      "It has 16 levels, from continents down to about a square metre. Hexagons do not divide exactly into smaller ones, so summing over levels is slightly inexact.",
      "It treats the Earth as a ball and is at most about 0.5% wrong. First filter by a rectangle, because calculating it for every row is slow.",
    ],
  },
  'video-streaming': {
    q: [
      "A video is cut into pieces of about 2–6 seconds, each in several qualities. The player measures how quickly the last piece arrived and chooses the next one accordingly. So the picture becomes less sharp for a moment in a tunnel but does not stop. The decision is made by the player, not the server.",
      "An old phone cannot play the newest format, and a television needs 4K. The effort is considerable: one hour of video in eight versions takes many computing hours. So cut it into pieces and convert them in parallel, and produce the rarely used versions only when somebody asks for them.",
      "The numbers make it clear: 100,000 viewers at 5 Mbit/s are 500 Gbit/s, which no single data centre of yours supplies. Pieces are small files that never change, so they can be cached perfectly. For a new series, distribute the first episodes to the edges the evening before.",
    ],
    t: [
      "Good players look at how full their buffer is and not only at speed, so that they do not jump constantly between sharp and blurred pictures.",
      "The player loads it first. With live broadcasts it is renewed every few seconds, so it needs a much shorter cache time than the pieces themselves.",
      "New formats such as AV1 save around 30% of the data but need much more computing time. That pays off for popular films and hardly for a private video.",
    ],
  },
  'platform-iac': {
    q: [
      "Example: 'who opened this port and why?' is answered by the git history, with name, date and review. Setting up a second environment takes an hour and not three weeks of clicking. After a disaster you can rebuild everything. The condition is that nobody changes things by hand.",
      "At three in the morning somebody raises a limit in the console and saves the night. Nobody writes it into the code, and two weeks later the next `apply` sets it back, and the failure returns. Run a plan every night that must report 'no changes', and send a message otherwise.",
      "Example: a new service with pipeline, monitoring, alarms and secure defaults in ten minutes from one template. Teams may leave the path, but then look after it themselves. It works only if it is truly the easiest way; if it has to be forced upon people, it is not golden.",
    ],
    t: [
      "Not every difference is an error: auto scaling changes the number of servers on purpose. Exclude such values, or the warnings will soon be ignored.",
      "Rolling back is a `git revert`. Because the controller pulls changes from inside the cluster, the build system does not need any access rights to production.",
      "Measure how long a new colleague needs until their first change is live. If it falls from weeks to a day, the path is good.",
    ],
  },
  'data-privacy': {
    q: [
      "First you need a list of where personal data is at all: tables, logs, search index, analytics, emails to support, backups. Usually it is more places than expected. Under the GDPR you normally have one month. Some data, such as invoices, must be *kept* by law, so not everything may go.",
      "The best protected data is what you never collected: an app for the weather does not need a date of birth. Replace names in logs with ids. Do not copy production data to laptops for testing, one of the most frequent leaks. Delete automatically after a fixed time.",
      "Think of the less obvious ways out: backups in another region, logs sent to an American service, support staff abroad who can open the records. The usual design is a home region per customer, and only data without personal content, such as product lists, is copied worldwide.",
    ],
    t: [
      "In law it is still personal data, since it can be reversed with the mapping. Only truly anonymous data is free of the rules, and that is hard to achieve.",
      "Practical for backups, which you cannot change afterwards: one key per person, stored separately. If you destroy it, their entries in all backups become unreadable.",
      "Ask of every field in a form: which decision depends on it? If nobody has an answer, remove it. It also makes forms shorter and more successful.",
    ],
  },
  microservices: {
    q: [
      "Five developers with twelve services spend their time on deployments, network errors and versions rather than on the product. Services solve mainly a problem of *people*: many teams that hinder each other. In a well-divided monolith you can still separate a part later, once you know where the borders really are.",
      "Example: shipping needs the customer's address. Either it asks the customer service each time and depends on it, or it listens to 'address changed' and keeps a copy, which may be some seconds old. Reading directly from the other's tables is forbidden, since then nobody can change them any more.",
      "Signs of it: a feature needs changes in five services, releases must happen in a fixed order, and all tests need everything running. You have the network problems of services and the coupling of a monolith. The usual cause is cutting by technical layer and not by business area.",
    ],
    t: [
      "Example: 'customer' means a contact for sales, an address for shipping and a debtor for accounting. Each area keeps its own model rather than sharing one giant class.",
      "A simple test: can one team release its service on Friday afternoon without asking anybody? If not, it is not really independent, whatever the diagram shows.",
      "It costs you joins and shared transactions, for which you need events and sagas instead. In return each team can change its tables without asking.",
    ],
  },
  'authn-authz': {
    q: [
      "At the airport: the passport check establishes who you are, and the boarding pass decides which plane you may enter. In HTTP the first failing means 401 and the second 403. Many security holes come from doing only the first: the user is logged in, so everything is permitted.",
      "Example RBAC: 'editors may publish'. Example ABAC: 'doctors may read the files of patients in their own ward during their shift'. With roles alone you would need one for each ward and shift. Start with roles, add ownership ('only my own'), and use more only if it is really necessary.",
      "Hiding a button is comfort and not protection, since anybody can call the address directly. The gateway may check whether the token is valid, but it does not know that invoice 42 belongs to Asha. Write one function, `getInvoice(user, id)`, that everybody must use, with the check inside.",
    ],
    t: [
      "Easy to explain and to audit. It gets out of hand when each exception receives its own role, until in the end there are more roles than employees.",
      "Example: change `/orders/41` to `/orders/42` and see somebody else's order. It is among the most frequent serious holes and is found with two test accounts.",
      "It applies to people, services and database users. Review it regularly, because rights are always being added and hardly ever taken away again by themselves.",
    ],
  },
};
