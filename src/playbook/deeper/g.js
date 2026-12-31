/* Longer answers for lessons 138-147: q matches the three follow-ups, t the three terms. */
export default {
  'bulk-import-export': {
    q: [
      'Example: 40 rows out of 100,000 have a bad date. Import the rest and return those 40 with reasons. But if every row fails the header check, stop at once: the user picked the wrong file, and 100,000 identical errors help nobody.',
      'The client asks your API for a signed upload link, sends the file in numbered parts to storage, then tells the API it is complete. A phone that loses its connection resends only the missing parts, not the whole file.',
      'Page by the primary key, not by offset, so that late pages are as fast as early ones. Limit how many exports run at once. Write compressed output, and delete the file after a few days because it contains customer data.',
    ],
    t: [
      'The status is typically queued, running, succeeded, succeeded with errors, or failed. Jobs also need a timeout and a way to cancel.',
      'Save the position in the same transaction as the rows. Saved earlier, a crash loses rows; saved later, rows are repeated.',
      'It lets you check the whole file with SQL, for example for duplicates inside it, before a single live row changes.',
    ],
  },
  'mobile-architecture': {
    q: [
      'Example: a phone changes a title and a tablet changes the body. Merging field by field keeps both. If both change the title, keeping the newer one silently loses work, so many apps keep a second copy and ask.',
      'Adding a field is safe; renaming or removing one is not. Test the new server against old app builds in the pipeline. When you finally drop an old version, warn inside the app weeks before.',
      'A live connection gives seconds of delay but costs battery while open, and the system closes it in the background. Push messages are not guaranteed to arrive, so the app still syncs when it opens.',
    ],
    t: [
      'With a local database as the source, a network reply updates the database, and the screen updates because it watches the database, not the reply.',
      'It is stored on disk, so changes survive the app being closed. Each entry carries an id so that the server can ignore a repeat.',
      'It makes bugs easier to trace: every change of the screen comes from one state change, caused by one event you can log.',
    ],
  },
  webrtc: {
    q: [
      'In practice teams send small JSON messages over a WebSocket: join this room, here is my offer, here is a candidate. The same server usually checks who is allowed into the call and hands out short-lived TURN passwords.',
      'With simulcast the sender encodes two or three sizes of the same video. The SFU forwards the large one to people with good links and the small one to a phone on mobile data, without re-encoding anything.',
      'For a doctor’s consultation or a private meeting this matters. An app can encrypt each frame with a key only the participants hold, so the SFU forwards data it cannot read, at the cost of some server features such as recording.',
    ],
    t: [
      'It carries the session description, which lists codecs and settings, and the candidate addresses that each side has found.',
      'It carries every packet of the call, so it needs bandwidth and servers near users. Test it regularly: it is easy to miss that it is broken.',
      'It does no decoding, so one server can carry many calls. Each viewer still downloads one stream per visible person.',
    ],
  },
  'message-ordering': {
    q: [
      'Example: a failed “address changed” can be retried later if “newsletter opened” follows it. It cannot if “parcel shipped” follows it: the parcel would go to the old address. Keep a list of blocked keys and hold their later messages too.',
      'Example: one shop sells half of everything. Keying by order id instead of shop id spreads the load, and is still correct if only events of the same order must be in sequence. Ask what really depends on what.',
      'Databases give global order with one primary and one log, which limits writes to what that machine can do. For most products a sequence per account, issued where the account is stored, is all that is required.',
    ],
    t: [
      'Choose a key with many different values and even traffic. Country or status are poor keys because there are so few of them.',
      'Assign it where the change is made, for example as a version column updated in the same transaction. A clock time is not a safe substitute.',
      'It is the price of strict order. Alert on the age of the oldest unprocessed message in each partition so that you notice quickly.',
    ],
  },
  'storage-engines': {
    q: [
      'Example: with 300 keys per page, two levels reach 90,000 rows, three reach 27 million and four reach 8 billion. The top levels stay in memory, so a lookup often needs only one disk read.',
      'Which is better depends on the load. A feed that is read constantly suits leveled compaction. An event store that is written constantly and rarely read suits tiered. Some databases let you choose for each table.',
      'Watch the number of files waiting and the pending compaction bytes. Remedies are more compaction threads, faster disks, more machines so each gets less, or slowing the producers on purpose.',
    ],
    t: [
      'PostgreSQL uses 8 KB pages and InnoDB 16 KB by default. Changing one byte still means writing the whole page back later.',
      'It needs spare disk, because the old and new files exist together while merging. Running out of space during compaction is a serious incident.',
      'It matters for speed and for the life of solid-state drives, which wear out after a limited number of writes.',
    ],
  },
  'cpu-os-caching': {
    q: [
      'Example: two threads count requests in neighbouring array slots and run slower than one thread. Giving each counter its own 64-byte line, or counting locally and adding up at the end, fixes it.',
      'The processor notices a regular pattern and loads the next lines before they are asked for. It cannot guess the next node of a list until it has read the current one, so each step waits for memory.',
      'Without it, a power cut can lose the last seconds of writes that the program believed were saved. Group commit lets a hundred waiting transactions share one fsync, so the cost per transaction becomes small.',
    ],
    t: [
      'Reading one byte loads the whole line. Keeping fields that are used together next to each other therefore saves trips to memory.',
      'If it fits in cache or memory, speed stays steady. When it grows past that, performance can drop sharply although the code is unchanged.',
      'It is why “free” memory on a server is often nearly zero and nothing is wrong: the system gives it back when programs need it.',
    ],
  },
  'api-plans': {
    q: [
      'A typical ladder: free with a hard stop, paid with an included amount and then a price per thousand, and a negotiated plan for large customers. Send an email at 80% and 100% of the included amount.',
      'Example: with 10 gateways and a quota of 1 million, each can take blocks of 1,000 from a central counter and count them down locally. That is one central call per thousand requests instead of one per request.',
      'Write events to a local file or queue before acknowledging, so they survive a restart. Reconcile the totals against server logs, and never invoice a period until the late events have arrived.',
    ],
    t: [
      'State when it resets, for example on the first of the month in UTC, and whether unused amounts carry over.',
      'Count at the point where the work is done, include an id, and keep the raw events so that any invoice line can be explained.',
      'It lets customers grow without stopping, but needs clear prices and alerts so that growth is not a surprise on the invoice.',
    ],
  },
  'safe-rollouts': {
    q: [
      'Pick signals that react to users: error rate, latency, crashes and a key business number such as payments completed. Compare with machines still on the old version during the same minutes, not with yesterday.',
      'This is often called expand and contract. Each step can be rolled back on its own, because the previous version of the code still finds the columns it expects. Removing the old column is the only step with no easy way back.',
      'A rollback replaces the whole version, including other people’s good changes. Flags need owners and an end date: hundreds of forgotten ones make the behaviour of the system hard to predict.',
    ],
    t: [
      'It should be representative: a few percent of real traffic with every kind of machine and customer that the change could treat differently.',
      'Cells are independent copies of the service, each with a share of customers. A bad change or bad input then harms one cell, not all.',
      'A wave that moves on before the fault appears gives false comfort. Automate the wait and the check so that nobody is tempted to skip it.',
    ],
  },
  'blockchain-basics': {
    q: [
      'A shop can accept a tiny payment after one block but should wait longer before shipping something expensive. Some networks declare a block final after a vote by validators, which removes the guessing after that point.',
      'Ask who you do not trust and why a shared database with access rules and a signed log would not do. If there is a clear answer, such as no party may ever run it alone, a ledger may fit.',
      'A contract stays in ordinary storage and only its fingerprint is published. Anyone given the file can hash it and compare. This also allows the file to be deleted if privacy law requires it.',
    ],
    t: [
      'A cryptographic hash such as SHA-256 changes completely when one character changes, and nobody knows how to make a different input with the same result.',
      'The hard part is that anyone can create many fake identities, so votes are tied to something costly: computing work or locked money.',
      'In proof of work it is only a matter of probability, growing with each block. Many proof of stake systems give an explicit point of no return.',
    ],
  },
  'capacity-planning': {
    q: [
      'Example: ten servers each at 95%. One fails and nine must carry 105% each, so queues grow without end. At 65% the same failure takes the rest to about 72%, which is comfortable.',
      'A new server may need minutes to start and warm its caches, while a spike arrives in seconds. For known events, scale up in advance and leave autoscaling to handle the surprise on top.',
      'Example: 2 million invited users, a tenth active in the first hour, 20 requests each, is about 1,100 requests per second on average. Plan for several times that, and have a waiting room ready.',
    ],
    t: [
      'It is not waste: it is what turns a failed machine or a sudden burst into something users do not notice.',
      'Include approval, delivery, set-up and testing. A provider quota increase or a database migration can take longer than buying servers.',
      'One spare covers a unit that is taken down for an update, and the second covers another one that fails at the same time.',
    ],
  },
};
