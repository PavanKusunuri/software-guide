/* Extra questions for content/more10.js: id -> [[question, options, index of the answer, why]]. */
export default {
  'bulk-import-export': [
    ['An API receives a 2 GB import file. What should the request return?', ['The imported rows, when done', 'A job id straight away', 'Nothing until the database commits', 'The same file back'], 1, 'The work runs in the background and the client asks for progress by job id.'],
    ['Why read the file as a stream?', ['To sort it', 'So that memory use stays small however large the file is', 'To encrypt it', 'To skip validation'], 1, 'Only the current chunk is held in memory.'],
  ],
  'mobile-architecture': [
    ['In an offline-first app, what does the screen read from?', ['The server response', 'The local database', 'The push notification', 'The app bundle'], 1, 'The local database is the source of truth, so the screen works without a network.'],
    ['Why give each queued change a unique id?', ['To sort by name', 'So the server can ignore a change that is sent twice', 'To compress it', 'To hide it from the user'], 1, 'A lost reply causes a resend; the id makes the resend harmless.'],
  ],
  webrtc: [
    ['What does a STUN server do?', ['Mixes video', 'Tells a device its public address and port', 'Stores call recordings', 'Encrypts media'], 1, 'With that address a direct connection can be tried.'],
    ['Which server decodes and mixes all the video into one stream?', ['STUN', 'MCU', 'SFU', 'DNS'], 1, 'An SFU only forwards; an MCU mixes, at a much higher processing cost.'],
  ],
  'message-ordering': [
    ['Where does Apache Kafka promise order?', ['Across the whole topic', 'Within one partition', 'Across all consumer groups', 'Nowhere'], 1, 'Messages in one partition are read in the order they were appended.'],
    ['A consumer expects sequence 5 and receives 7. What is sensible?', ['Apply it at once', 'Hold it and wait for 5 and 6, then fetch them if they do not come', 'Delete the queue', 'Renumber it as 5'], 1, 'A gap means something is missing; applying early can give a wrong state.'],
  ],
  'storage-engines': [
    ['What is compaction in an LSM store?', ['Compressing the network traffic', 'Merging sorted files and dropping replaced values', 'Rebuilding a B-tree', 'Clearing the cache'], 1, 'It keeps the number of files to check, and the space used, under control.'],
    ['What does a Bloom filter save in an LSM lookup?', ['Writes to the log', 'Reads of files that certainly do not hold the key', 'Memory for the memtable', 'Network round trips'], 1, 'A “no” from the filter is always right, so the file can be skipped.'],
  ],
  'cpu-os-caching': [
    ['Why is reading an array in order fast?', ['Arrays are compressed', 'One cache line brings several neighbouring elements', 'The disk is skipped', 'The loop runs on two cores'], 1, 'Following reads are already in the cache.'],
    ['What makes data survive a power cut after a write?', ['The page cache', 'A successful fsync', 'The L1 cache', 'A second read'], 1, 'fsync returns once the storage device has been told to keep the data.'],
  ],
  'api-plans': [
    ['Which status code tells a client that it has sent too many requests?', ['401', '429', '500', '201'], 1, '429 Too Many Requests, ideally with a Retry-After header.'],
    ['What is the difference between a rate limit and a quota?', ['None', 'A rate limit is per short moment; a quota is the total for a period', 'A quota is for errors only', 'A rate limit is billed, a quota is not'], 1, 'One protects the service, the other is what the customer bought.'],
  ],
  'safe-rollouts': [
    ['What is a canary release?', ['A release at night', 'Giving the change to a small group first and watching it', 'A release with no rollback', 'A test on a laptop'], 1, 'A problem then affects only that small group.'],
    ['Which change makes rollback impossible to do safely?', ['Adding a log line', 'Deleting a column that the old code still reads', 'Adding an optional field', 'Raising a timeout'], 1, 'The old version would fail as soon as it came back.'],
  ],
  'blockchain-basics': [
    ['What does a digital signature on a transaction show?', ['That the goods exist', 'That the holder of the private key approved exactly this transaction', 'That the price is fair', 'That it cannot be read'], 1, 'It proves who approved it and that it was not changed, not that it is true.'],
    ['Why are proof of stake validators reluctant to cheat?', ['They are anonymous', 'They can lose the money they have locked up', 'Cheating is impossible to code', 'They are paid per mistake'], 1, 'The penalty is called slashing.'],
  ],
  'capacity-planning': [
    ['Each server handles 200 requests per second at target use and the peak is 1,000. With N+1, how many servers?', ['5', '6', '10', '4'], 1, 'Five carry the load and one is spare.'],
    ['A database upgrade takes six weeks to arrange and you will be full in eight. When do you start?', ['In eight weeks', 'Within two weeks at the latest, better now', 'When alerts fire', 'After the next quarter'], 1, 'The latest start is the run-out date minus the lead time.'],
  ],
};
