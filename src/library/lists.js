/* Company engineering blogs: [name, link, what they are good for, checked].
   The idea and many names come from "Engineering Blogs" by Kilim Choi and contributors
   (https://github.com/kilimchoi/engineering-blogs, CC BY-SA 4.0). Selection, links and descriptions here are our own.
   checked = 0: the site refuses automated requests. All links were requested on 26 December 2026. */
export const BLOGS = [
  { group: 'Streaming, social & chat', icon: '🎬', items: [
    ['Netflix', 'https://netflixtechblog.com/', 'Resilience, streaming, data platforms', 0], ['Spotify', 'https://engineering.atspotify.com/', 'Developer platforms, data, experiments', 1], ['Meta', 'https://engineering.fb.com/', 'Everything at the largest scale', 1], ['LinkedIn', 'https://www.linkedin.com/blog/engineering', 'Birthplace of Kafka; feeds and streams', 1], ['Pinterest', 'https://medium.com/pinterest-engineering', 'Recommendations, storage', 0], ['Discord', 'https://discord.com/category/engineering', 'Realtime chat, Rust, databases', 1], ['Slack', 'https://slack.engineering/', 'Honest reports about failures and moves', 1], ['Riot Games', 'https://www.riotgames.com/en/news?q=tech%20blog', 'Game servers and networks', 1], ['SoundCloud', 'https://developers.soundcloud.com/blog/', 'Microservices early on, backend for frontend', 1], ['Strava', 'https://medium.com/strava-engineering', 'Places and activities', 0]] },
  { group: 'Travel, transport & food', icon: '🚕', items: [
    ['Uber', 'https://www.uber.com/blog/engineering/', 'Maps, matching, storage', 0], ['Lyft', 'https://eng.lyft.com/', 'Birthplace of Envoy; machine learning', 0], ['Airbnb', 'https://airbnb.tech/', 'Data quality, search, payments', 1], ['Booking.com', 'https://medium.com/booking-com-development', 'Experiments, MySQL at scale', 0], ['DoorDash', 'https://careersatdoordash.com/engineering-blog/', 'Delivery logistics, predictions', 0], ['Instacart', 'https://tech.instacart.com/', 'Catalogue, search, models', 0], ['Grab', 'https://engineering.grab.com/', 'A super app in South-East Asia', 1], ['Deliveroo', 'https://deliveroo.engineering/', 'Ruby, Go, teams', 1], ['trivago', 'https://tech.trivago.com/', 'Kafka, caching, search', 1], ['Yelp', 'https://engineeringblog.yelp.com/', 'MySQL, Kafka, Kubernetes in practice', 1]] },
  { group: 'Shops & money', icon: '💳', items: [
    ['Stripe', 'https://stripe.dev/blog/topic/engineering', 'API design, reliability, idempotency', 1], ['Shopify', 'https://shopify.engineering/', 'Modular monolith, flash sales', 1], ['Etsy', 'https://www.etsy.com/codeascraft', 'Frequent releases, monitoring culture', 0], ['eBay', 'https://innovation.ebayinc.com/stories/', 'Search and large catalogues', 1], ['Zalando', 'https://engineering.zalando.com/', 'Teams, APIs, PostgreSQL', 1], ['Monzo', 'https://monzo.com/blog/topic/technology', 'A bank made of microservices', 1], ['Square', 'https://developer.squareup.com/blog/', 'Payments, mobile', 1], ['PayPal', 'https://medium.com/paypal-tech', 'Kafka and databases at scale', 0], ['Wealthfront', 'https://eng.wealthfront.com/', 'Finance, data, testing', 1], ['Zerodha', 'https://zerodha.tech/', 'A stock broker with a small team', 1], ['Razorpay', 'https://engineering.razorpay.com/', 'Payments in India', 0]] },
  { group: 'Tools & collaboration', icon: '🛠️', items: [
    ['GitHub', 'https://github.blog/engineering/', 'MySQL, Git, public failure reports', 1], ['Dropbox', 'https://dropbox.tech/', 'Own storage, sync, networks', 1], ['Figma', 'https://www.figma.com/blog/engineering/', 'Live collaboration, sharding PostgreSQL', 1], ['Notion', 'https://www.notion.com/blog/topic/tech', 'Sharding, data lake, offline', 1], ['Canva', 'https://www.canva.dev/blog/engineering/', 'Counting, media, search', 1], ['Stack Overflow', 'https://stackoverflow.blog/engineering/', 'Much traffic, few servers', 1], ['HubSpot', 'https://hubspot.engineering/blog/', 'Java, Kafka, front end', 1], ['Indeed', 'https://engineering.indeedblog.com/blog/', 'Measuring, search', 1], ['Stitch Fix', 'https://multithreaded.stitchfix.com/blog/', 'Data science in products', 1], ['Wix', 'https://www.wix.engineering/blog', 'Event-driven systems', 0], ['Gusto', 'https://engineering.gusto.com/', 'Ruby monolith, teams', 0]] },
  { group: 'Cloud, networks & databases', icon: '☁️', items: [
    ['Cloudflare', 'https://blog.cloudflare.com/', 'Networks, attacks, very open failure reports', 1], ['AWS Architecture', 'https://aws.amazon.com/blogs/architecture/', 'Reference designs', 1], ['Google Research', 'https://research.google/blog/', 'Systems and models', 1], ['Fly.io', 'https://fly.io/blog/', 'Micro-VMs, networks, well written', 1], ['Tailscale', 'https://tailscale.com/blog', 'How NAT and VPN really work', 1], ['Confluent', 'https://www.confluent.io/blog/', 'Kafka from the inside', 1], ['Databricks', 'https://www.databricks.com/blog/category/engineering', 'Spark, lakehouse', 1], ['ClickHouse', 'https://clickhouse.com/blog?category=engineering', 'Columnar databases', 1], ['Cockroach Labs', 'https://www.cockroachlabs.com/blog/engineering/', 'Distributed SQL, Raft', 1], ['PlanetScale', 'https://planetscale.com/blog', 'MySQL, PostgreSQL, sharding, indexes', 1], ['Tiger Data (Timescale)', 'https://www.tigerdata.com/blog', 'PostgreSQL and time series', 1], ['Docker', 'https://www.docker.com/blog/', 'Containers', 1], ['Heroku', 'https://www.heroku.com/blog/', 'Platforms, PostgreSQL', 1], ['Twilio & Segment', 'https://www.twilio.com/en-us/blog/developers', 'Communication, event data', 1], ['Auth0', 'https://auth0.com/blog/', 'Identity and login', 1]] },
  { group: 'AI', icon: '🤖', items: [
    ['OpenAI', 'https://openai.com/news/engineering/', 'Running large models', 1], ['Anthropic', 'https://www.anthropic.com/engineering', 'Agents, tools, context', 1], ['Hugging Face', 'https://huggingface.co/blog', 'Open models in practice', 1], ['NVIDIA', 'https://developer.nvidia.com/blog/', 'GPUs, inference', 1]] },
];

/* [title, author, link, why, free, level 1-3] */
export const BOOKS = [
  { group: 'Books', icon: '📚', items: [
    ['Designing Data-Intensive Applications', 'Martin Kleppmann (2nd edition with Chris Riccomini)', 'https://dataintensive.net/', 'If you read only one book, read this. Databases, copies, transactions, streams.', false, 2],
    ['Understanding Distributed Systems', 'Roberto Vitillo', 'https://understandingdistributed.systems/', 'Short and clear. A good first book.', false, 1],
    ['Site Reliability Engineering + Workbook', 'Google', 'https://sre.google/books/', 'How to run systems: SLOs, on-call, failures.', true, 2],
    ['Distributed Systems, 4th edition', 'Maarten van Steen & Andrew Tanenbaum', 'https://www.distributed-systems.net/index.php/books/ds4/', 'The textbook. Thorough.', true, 3],
    ['Building Microservices, 2nd edition', 'Sam Newman', 'https://samnewman.io/books/building_microservices_2nd_edition/', 'Also explains when not to.', false, 2],
    ['Release It!', 'Michael Nygard', 'https://pragprog.com/titles/mnee2/release-it-second-edition/', 'Stories of real failures. Made the circuit breaker popular.', false, 2],
    ['Database Internals', 'Alex Petrov', 'https://www.databass.dev/', 'B-trees, LSM trees, consensus in detail.', false, 3],
    ['High Performance Browser Networking', 'Ilya Grigorik', 'https://hpbn.co/', 'TCP, TLS, HTTP/2, WebRTC.', true, 2],
    ['Use The Index, Luke', 'Markus Winand', 'https://use-the-index-luke.com/', 'Everything a developer must know about indexes.', true, 1],
    ['Operating Systems: Three Easy Pieces', 'Remzi & Andrea Arpaci-Dusseau', 'https://pages.cs.wisc.edu/~remzi/OSTEP/', 'What happens below your program.', true, 2],
    ['The Architecture of Open Source Applications', 'many authors', 'https://aosabook.org/en/', 'nginx, Git, HDFS … explained by the people who built them.', true, 2]] },
  { group: 'Courses & practice', icon: '🎓', items: [
    ['MIT 6.5840 (formerly 6.824): Distributed Systems', 'MIT', 'https://pdos.csail.mit.edu/6.824/', 'Read papers, and build Raft yourself.', true, 3],
    ['Distributed Systems lectures', 'Martin Kleppmann, Cambridge', 'https://www.youtube.com/playlist?list=PLeKd45zvjcDFUEv_ohr_HdUFe97RItdiB', 'Clocks, broadcast, consensus. Very clear.', true, 2],
    ['Gossip Glomers', 'Fly.io & Kyle Kingsbury', 'https://fly.io/dist-sys/', 'Small tasks, tested while the network is being broken.', true, 2]] },
  { group: 'References to return to', icon: '🔖', items: [
    ['Amazon Builders’ Library', 'Amazon', 'https://aws.amazon.com/builders-library/', 'Timeouts, retries, queues: practical and precise.', true, 2],
    ['Azure cloud design patterns', 'Microsoft', 'https://learn.microsoft.com/en-us/azure/architecture/patterns/', 'A catalogue, useful for any cloud.', true, 1],
    ['Microservice patterns', 'Chris Richardson', 'https://microservices.io/patterns/', 'Saga, outbox, CQRS and friends.', true, 2],
    ['Software Architecture Guide', 'Martin Fowler', 'https://martinfowler.com/architecture/', 'Clear terms, sound judgement.', true, 1],
    ['Jepsen analyses', 'Kyle Kingsbury', 'https://jepsen.io/analyses', 'What databases really guarantee when things break.', true, 3],
    ['All Things Distributed', 'Werner Vogels', 'https://www.allthingsdistributed.com/', 'From the CTO of Amazon.', true, 2],
    ['High Scalability', 'Todd Hoff and others', 'https://highscalability.com/', 'The archive of real architectures.', true, 1],
    ['The Tail at Scale', 'Jeff Dean & Luiz Barroso', 'https://research.google/pubs/the-tail-at-scale/', 'Why slow exceptions rule large systems.', true, 2],
    ['Dapper', 'Google', 'https://research.google/pubs/dapper-a-large-scale-distributed-systems-tracing-infrastructure/', 'The origin of distributed tracing.', true, 2]] },
];

export const SOURCES = [
  ['The System Design Primer', 'Donne Martin', 'https://github.com/donnemartin/system-design-primer', 'CC BY 4.0'],
  ['System Design', 'Karan Pratap Singh', 'https://github.com/karanpratapsingh/system-design', 'see the repository'],
  ['Grokking System Design', 'Design Gurus', 'https://github.com/design-gurus/grokking-system-design', 'CC BY 4.0'],
  ['Awesome Scalability', 'Binh Nguyen', 'https://github.com/binhnguyennus/awesome-scalability', 'MIT'],
  ['System Design Interview', 'checkcheckzz', 'https://github.com/checkcheckzz/system-design-interview', 'see the repository'],
  ['Awesome System Design', 'madd86', 'https://github.com/madd86/awesome-system-design', 'see the repository'],
  ['Engineering Blogs', 'Kilim Choi', 'https://github.com/kilimchoi/engineering-blogs', 'CC BY-SA 4.0'],
];
