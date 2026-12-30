/* Extra questions for the design problems in data5-11.js and the machine-coding problems in lld/dataD.js:
   id -> [[question, options, index of the answer, why]]. */
export default {
  problems: {
    'tatkal-booking': [
      ['Redis says a seat is left, the SQL update says none. Which one decides?', ['Redis, because it is faster', 'SQL, because its conditional update is the real guard', 'The one that answered first', 'The payment provider'], 1, 'Redis only turns most people away early. It may be slightly wrong, so the database has the last word.'],
      ['Why is scheduled scaling better than auto scaling for a 10:00 opening?', ['It is cheaper per hour', 'The rush is over before auto scaling has started new servers', 'Auto scaling does not work with queues', 'It avoids load tests'], 1, 'New servers need minutes, the peak comes within seconds. The time is known, so be ready before.'],
    ],
    'flash-sale': [
      ['What happens to stock that was reserved but never paid for?', ['It is lost', 'The reservation expires and the stock can be sold again', 'It is delivered anyway', 'An employee releases it the next day'], 1, 'Many people abandon the payment. An expiry time brings the units back without any manual work.'],
      ['Recommendations become slow during the sale. What should the product page do?', ['Wait for them', 'Show the page without them after a short timeout', 'Show an error', 'Try again until it works'], 1, 'They are nice to have. A circuit breaker and a timeout keep them from blocking the purchase.'],
    ],
    'live-scores': [
      ['The app asks again although nothing has changed. How do you save bandwidth?', ['Send the full scorecard', 'Answer 304 without a body, using ETag or a version', 'Close the connection', 'Ask the user to wait'], 1, 'The app sends the version it knows. If it is still current, a few bytes are enough.'],
      ['A cached score expires and 10,000 requests arrive at the same moment. What protects the origin?', ['A larger database', 'Request collapsing: one request fetches, the others wait for its result', 'A longer URL', 'Turning the cache off'], 1, 'Only one request per cache goes through, and all others get the same fresh answer.'],
    ],
    'bus-booking': [
      ['Why lock all seats of a family in one transaction?', ['It is required for payment', 'Either they get all seats or none, never only a part', 'It is easier to print', 'To avoid an index'], 1, 'With single locks, two groups could each hold half of the seats and nobody could finish.'],
      ['The operator reports a seat as sold that is free in our system. What is right?', ['Our system', 'The operator, because it also sells through other channels', 'Whoever has the older entry', 'Sell it twice'], 1, 'The operator owns the seats. We ask for a hold, confirm it, and compare both sides regularly.'],
    ],
    'ride-hailing': [
      ['Why does nobody need to store each driver position in a transactional database?', ['Positions are secret', 'The next one replaces it in a few seconds', 'Databases cannot store coordinates', 'Drivers do not move enough'], 1, 'Losing one position does no harm. Memory with an expiry time is quicker and much cheaper.'],
      ['Which candidate is the best driver for a rider?', ['The nearest in a straight line', 'The one with the shortest arrival time by road', 'The one who waited longest', 'A random one'], 1, 'A driver 300 metres away on the other side of a river may need ten minutes.'],
    ],
    'video-streaming': [
      ['Who decides in adaptive streaming which quality comes next?', ['The CDN', 'The player, from the measured speed and its buffer', 'The database', 'The author of the video'], 1, 'Only the player knows how well the last segments arrived. It picks the next one from the manifest.'],
      ['The login service fails for ten minutes. What should happen to running films?', ['They stop at once', 'They keep playing from the edge', 'They start again from the beginning', 'They change to audio only'], 1, 'Deciding who may watch and delivering the bytes are separate, so a failure in one does not stop the other.'],
    ],
    'video-sharing': [
      ['Why cut a video into segments before converting it?', ['To hide its content', 'Many machines can convert parts at the same time, and an error repeats only one part', 'Because browsers cannot play long files', 'To save the original'], 1, 'An hour of video is ready in minutes, and one failed segment does not cost the whole job.'],
      ['Why upload directly to object storage with a pre-signed URL?', ['It hides the file name', 'Gigabytes do not have to pass through our own servers', 'It converts the video', 'It makes the video public'], 1, 'Our server only gives permission for a limited time. The storage service handles the data.'],
    ],
    'object-storage': [
      ['With 8 data and 4 parity pieces, how much disk space does 1 TB of data need?', ['1.25 TB', '1.5 TB', '2 TB', '3 TB'], 1, 'Twelve pieces, each an eighth of the data: 12 ÷ 8 = 1.5.'],
      ['Why do data nodes append small objects to large files?', ['To encrypt them', 'Billions of tiny files overload the file system with directory lookups', 'To sort them by name', 'Because HTTP requires it'], 1, 'One large file plus a position per object needs far fewer disk operations.'],
    ],
    'top-k': [
      ['In which direction can a count-min sketch be wrong?', ['Only too low', 'Only too high', 'In both directions', 'It is always exact'], 1, 'Collisions only add to a counter, and the smallest of several counters is used.'],
      ['One song causes 20% of all events. How does the counting stay quick?', ['Give this partition a longer queue', 'Split its key into several parts and add the partial counts', 'Ignore the song', 'Count it once per day'], 1, 'Counting can be divided and added up, so ten workers can share one hot key.'],
    ],
    'like-counter': [
      ['Why is `PUT /like` better than `POST /toggle-like`?', ['PUT is faster', 'A repeated PUT changes nothing, a repeated toggle undoes the like', 'POST cannot carry a user', 'Toggles need more storage'], 1, 'Requests are repeated on bad networks. Setting a state is idempotent, switching it is not.'],
      ['How do you estimate the number of different viewers with little memory?', ['A list of all user ids', 'HyperLogLog', 'A counter per view', 'A Bloom filter per user'], 1, 'About 12 KB give the number of unique viewers with an error around 1%.'],
    ],
    'code-deployment': [
      ['Why name an artifact by its hash?', ['Shorter names', 'The content behind the name can never change unnoticed', 'It compiles faster', 'It sorts by date'], 1, 'If even one byte changes, the hash is different. So servers can check what they start.'],
      ['The new version runs on 1% of the servers. With what do you compare it?', ['With yesterday’s average', 'With the old version at the same moment', 'With the test environment', 'With another service'], 1, 'Traffic changes over the day. Only a comparison at the same time isolates the effect of the new version.'],
    ],
    'online-judge': [
      ['Why measure CPU time instead of clock time?', ['It is always smaller', 'A busy neighbour on the same machine does not change it much', 'It includes network time', 'Clocks are not allowed in containers'], 1, 'Clock time grows when a program has to wait for a core. CPU time counts only its own work.'],
      ['A contest starts at 18:00. When do you add judge machines?', ['When the queue is long', 'Some minutes before the start', 'After the first complaints', 'At midnight'], 1, 'New machines need minutes. The time is known, so be ready before the wave.'],
    ],
    'web-search': [
      ['What does an inverted index store?', ['For each page, its words', 'For each word, the pages that contain it', 'For each user, their searches', 'For each page, its links'], 1, 'A search only reads the lists of its few words instead of all texts.'],
      ['One of 1,500 shards does not answer in time. What should the coordinator do?', ['Return an error', 'Answer without this shard after a deadline', 'Wait for as long as needed', 'Start the search again'], 1, 'Less than a tenth of a percent is missing. A quick answer is worth more.'],
    ],
    'maps-navigation': [
      ['Why can map pieces be served by a CDN so well?', ['They are personal', 'They are made in advance and their address follows from zoom and position', 'They change every second', 'They need a login'], 1, 'The same pieces are used by everybody and stay the same for a map version.'],
      ['Which speed should be used for a road you will reach in two hours?', ['The current speed', 'The usual speed for that time of the day', 'The speed limit', 'The average of the year'], 1, 'The jam of now will be gone by then; the evening rush will have started.'],
    ],
    'email-service': [
      ['What does DKIM show?', ['That the mail contains no virus', 'That the mail was signed by the sending domain and not changed', 'That the receiver exists', 'That the mail was read'], 1, 'The receiver checks the signature with a public key from the DNS of the domain.'],
      ['Why one outgoing queue per target domain?', ['To sort by name', 'A server that is down holds up only its own mails', 'To encrypt better', 'To avoid the DNS'], 1, 'In a single queue, mails for a dead server would block everything behind them.'],
    ],
    'discussion-forum': [
      ['A comment has 1 upvote of 1 vote, another 90 of 100. What does the Wilson score say?', ['The first is better: 100%', 'The second is better, because its quality is more certain', 'Both are equal', 'It depends on the time'], 1, 'It uses the lower limit of what the votes prove: about 0.21 against 0.83.'],
      ['How is the home page of a person with 50 communities best built?', ['Write each post into the lists of all members', 'Merge the prepared lists of the 50 communities when it is opened', 'Sort all posts of the site', 'Ask the search engine'], 1, 'Fifty small reads are cheap. Writing to millions of members per post is not.'],
    ],
    'social-graph': [
      ['Why store each friendship in both directions?', ['As a backup', 'Then “friends of B” is also a read on one shard', 'To save space', 'To allow blocking'], 1, 'With only A→B, the friends of B would be spread over all shards.'],
      ['Which data should never come from an old cache?', ['Number of friends', 'Who is blocked', 'Suggestions', 'Common friends'], 1, 'A blocked person must lose access at once. The others may be a little behind.'],
    ],
    'multiplayer-game': [
      ['Where does the clock of a chess game run?', ['On the device of the player who moves', 'On the server', 'On the device of the opponent', 'In the browser’s storage'], 1, 'Clients can be manipulated. They only display the time.'],
      ['How does a new game server restore a table after a crash?', ['It asks the players what happened', 'It replays the saved moves', 'It starts a new game', 'It copies another table'], 1, 'Every move was saved before it counted, so the log leads to exactly the same state.'],
    ],
    'one-to-millions': [
      ['What must happen before you add a second web server?', ['Split the database', 'Move sessions and uploaded files out of the server', 'Introduce microservices', 'Add a search engine'], 1, 'Otherwise a user loses the login or the pictures when the next request goes to the other server.'],
      ['What is the best reason to split the main database by user?', ['The company has many users', 'Writes reach the limit of a large machine', 'Reads are slow', 'It is modern'], 1, 'Reads can be solved with indexes, caches and copies. Only writes really force you to split.'],
    ],
    'personal-finance': [
      ['Why one queue per bank?', ['Banks demand it', 'A slow bank then delays only its own accounts', 'It saves memory', 'To sort by amount'], 1, 'This is a bulkhead: problems stay in their own compartment.'],
      ['How should amounts of money be stored?', ['As floating-point numbers', 'As whole cents or an exact decimal type', 'As text with the currency sign', 'Rounded to full units'], 1, 'Floating-point numbers cannot represent 0.10 exactly, and the errors add up.'],
    ],
    'news-aggregator': [
      ['What is SimHash good for here?', ['Finding articles with the same meaning', 'Finding texts that are nearly identical', 'Sorting by date', 'Encrypting articles'], 1, 'It quickly recognises copies of the same agency report. Independent articles need vectors.'],
      ['Millions open the front page after a big event. What protects the servers best?', ['More database copies', 'The same prepared page from the CDN for 30 seconds', 'A longer timeout', 'Personal pages for everyone'], 1, 'All visitors of a country see the same list, so our servers build it only once.'],
    ],
    'recommendation-engine': [
      ['The model is down. What does the user see?', ['An error message', 'A prepared list of popular items', 'An empty page', 'The login page'], 1, 'A slightly worse page is far better than none.'],
      ['Why store the feature values at the moment of showing an item?', ['To save space', 'So that training uses exactly what the model saw then, without knowledge from the future', 'To show them to the user', 'For the cache'], 1, 'Values calculated later contain things that happened after the click. Then offline results look too good.'],
    ],
    'llm-chat': [
      ['Why send the next message of a chat to the same GPU server?', ['For better answers', 'The calculated beginning of the chat is still in its KV cache', 'Because of the login', 'To save bandwidth'], 1, 'The history then does not have to be processed again, and the first word appears sooner.'],
      ['Which transport fits an answer that appears word by word?', ['Asking every second', 'Server-sent events', 'E-mail', 'UDP broadcast'], 1, 'Text flows in one direction over normal HTTP, and reconnecting is part of the standard.'],
    ],
    'ai-agent-platform': [
      ['Why is every step of an agent saved before the next one starts?', ['For the bill only', 'After a crash another worker can continue at this point', 'To train the model', 'To make steps faster'], 1, 'Tasks run for minutes or hours. Without saved steps, each release or crash would start them from zero.'],
      ['Where should the API key for the ticket system be?', ['In the instructions for the model', 'In the tool gateway, outside the sandbox', 'In a file in the sandbox', 'In the task description'], 1, 'What the model or its sandbox can see can leak. The gateway adds the key only when it forwards an allowed call.'],
    ],
    'serverless-platform': [
      ['116,000 calls per second take 100 ms each. How many run at the same time?', ['116', 'About 11,600', '116,000', '1.16 million'], 1, 'Little’s law: rate × duration = 116,000 × 0.1 s.'],
      ['Why should a function tolerate getting the same event twice?', ['The platform bills twice', 'Events are delivered at least once, so repeats happen after errors', 'Functions always run in pairs', 'Because of cold starts'], 1, 'If the answer of a call gets lost, the platform cannot know whether it worked, and calls again.'],
    ],
    calendar: [
      ['A series is changed “for this and all following dates”. What happens in the data?', ['All old rows are deleted', 'The old series ends before this date and a new one begins', 'Each date becomes a row', 'The zone changes'], 1, 'The past stays as it was, and the future gets its own rule.'],
      ['Millions of reminders are due at 9:00. How do you send them on time?', ['One very fast worker', 'Divide the minute into many parts that workers read in parallel', 'Send them at 9:30', 'Only remind some people'], 1, 'With 1,000 parts per minute, hundreds of workers can share the wave.'],
    ],
    'enterprise-rag': [
      ['Answers are bad. What do you check first?', ['The wording of the instructions', 'Whether the right piece was found at all', 'The font of the page', 'The size of the model'], 1, 'Without the right piece no model can answer. Most errors happen in the search.'],
      ['Why combine a word index with a vector index?', ['To need less memory', 'Vectors find meaning, words find exact names and numbers', 'To avoid a re-ranker', 'Because of access rights'], 1, 'Each one finds what the other misses.'],
    ],
  },
  lld: {
    blackjack: [
      ['What is wrong with `cards.sort(() => Math.random() - 0.5)`?', ['It loses cards', 'Not all orders are equally likely', 'It is too slow for 52 cards', 'It only works with numbers'], 1, 'A sort expects consistent comparisons. Use Fisher-Yates instead.'],
      ['Why is the deck passed into the game?', ['To save memory', 'Tests can use a prepared deck, and other games can reuse it', 'Because classes cannot create objects', 'To shuffle it twice'], 1, 'Dependencies from outside make the result predictable in a test.'],
    ],
    'call-center': [
      ['Why does a call remember its minimum level?', ['For the statistics', 'So that after an escalation it never goes back to an agent', 'To calculate costs', 'To sort by name'], 1, 'One field replaces a lot of special cases.'],
      ['Three classes Agent, Manager and Director behave the same. What is better?', ['An interface with three copies', 'One Employee class with a level', 'Three queues without classes', 'A singleton for each'], 1, 'Subclasses are worthwhile when behaviour differs, not only a rank.'],
    ],
    'chat-server': [
      ['In which order should a chat server handle a new message?', ['Deliver, then save', 'Save, then deliver', 'Only deliver', 'Save after it was read'], 1, 'If the delivery fails, the message is still there.'],
      ['Why should the id of a direct chat come from the sorted pair of users?', ['Shorter ids', 'Both people get the same chat no matter who starts', 'To hide names', 'To sort chats by time'], 1, 'Otherwise the same two people could end up with two separate chats.'],
    ],
    'hash-map': [
      ['Why must an entry store its key and not only the value?', ['To print it', 'Different keys can land in the same bucket and must be told apart', 'To calculate the size', 'It must not'], 1, 'The hash only leads to the bucket. The comparison of keys finds the right entry.'],
      ['Doubling the table costs O(n). Why is `set` still O(1) on average?', ['Doubling happens in another thread', 'It happens so rarely that the cost per insert stays constant', 'n is always small', 'It is not'], 1, 'After doubling to 2n places, about n more inserts follow before the next one. This is called amortised cost.'],
    ],
    'ring-buffer': [
      ['What does `(head + i) % capacity` do?', ['Sorts the elements', 'Turns the i-th oldest element into its place in the array', 'Counts the elements', 'Doubles the buffer'], 1, 'After the last place it continues at the first one.'],
      ['When is overwriting the oldest element a good choice?', ['For orders', 'For the last lines of a log', 'For bank transfers', 'Always'], 1, 'Only when old data has lost its value. Otherwise refuse the new element or let the writer wait.'],
    ],
  },
};
