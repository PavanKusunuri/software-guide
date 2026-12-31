/* The written explanation for each architecture style, keyed by the ids in content.js.
   plain – how it works · terms – words to know · flow – one request, step by step · quiz – quick check.
   Failure modes, look-alikes, migration paths and runnable code are in deeper.js. */

export const EXPLAIN = {
  layered: {
    plain: [
      'A layered application sorts code by **the kind of job it does**, and stacks those jobs. At the top sits **presentation**: HTTP, screens, reading input and formatting output. Below it, **business** code holds the rules, such as who gets a discount. Below that, **persistence** knows how to save and load. At the bottom is the database.',
      'The rule that makes it work: **a layer calls only the layer directly beneath it**, and a lower layer never calls back up. The order controller asks the order service; the service asks the repository. Because each layer uses a small set of operations from the one below, you can change how something is stored without touching screens, and test rules with a fake repository.',
      'Two words are worth separating. A **layer** is a logical grouping of code. A **tier** is a separate place where code runs. A three-layer app can run as one program. Layering is about keeping code understandable, not about spreading it across machines.',
    ],
    terms: [
      { t: 'Layer', d: 'A group of code with one kind of responsibility.' },
      { t: 'Tier', d: 'A physical or deployment boundary, such as a separate database server.' },
      { t: 'Closed layer', d: 'Requests may not skip it. An open layer may be bypassed, on purpose and rarely.' },
    ],
    flow: {
      title: 'Follow one request: “place my order”',
      steps: [
        { t: 'Presentation', d: '`OrderController` reads the JSON, checks that the quantity is a positive number, and calls the order service.' },
        { t: 'Business', d: '`OrderService` applies the rules: is the item in stock, and does this order earn a discount?' },
        { t: 'Persistence', d: '`OrderRepository` turns the order object into an `INSERT`.' },
        { t: 'Back up', d: 'The saved order returns upward, and the controller turns it into `201 Created` with JSON.' },
      ],
    },
    quiz: {
      q: 'The same discount rule must apply to web orders and to a nightly bulk import. Where should it live?',
      options: ['In the web controller', 'In the business layer', 'In the HTML form', 'In the database driver'],
      answer: 1,
      why: 'Both entry points call the business layer, so the rule is written once.',
      notes: [
        'The nightly import never goes through the web controller, so it would skip the rule.',
        '',
        'A form only guides people using that page. Anything else can send what it likes.',
        'The driver only moves data. A business rule hidden there is hard to find or test.',
      ],
    },
  },

  mvc: {
    plain: [
      'MVC splits the part of an app that people touch into three roles. The **Model** holds data and the rules about it: a person can like a post once. The **View** turns that data into something to look at: a page, a screen, a JSON response. The **Controller** receives what the user did and decides which model to change and which view to show.',
      'The point is that **screens change far more often than rules**. When a designer moves the like button, only a view changes. When the rule changes, the model changes once, and the website, the mobile API and the admin panel all obey it.',
      'There are two flavours, and mixing them up causes confusion. In the **original desktop style**, the view watches the model and redraws itself when it changes. In **web frameworks** such as Rails, Django or Spring MVC, each request goes to a controller, which loads models and renders a view once; nothing watches anything.',
    ],
    terms: [
      { t: 'Model', d: 'Data plus the rules that keep it valid. Not just a database row.' },
      { t: 'Controller', d: 'The translator from user input to application actions.' },
      { t: 'Convention over configuration', d: 'The framework assumes sensible names and places, so you write less wiring.' },
    ],
    flow: {
      title: 'Follow one click: “like”',
      steps: [
        { t: 'Route', d: '`POST /posts/42/likes` is routed to `LikesController#create`.' },
        { t: 'Controller', d: 'It finds the current user and the post, and asks the model to add a like. It holds no rules itself.' },
        { t: 'Model', d: '`post.like(user)` ignores a second like from the same person, so the count stays right.' },
        { t: 'View', d: 'The controller picks a view: HTML that redraws the page, or JSON for the mobile app.' },
      ],
    },
    quiz: {
      q: 'Your mobile app now needs the same “one like per user” rule as the website. In well-structured MVC, what do you write?',
      options: ['A copy of the rule in a mobile controller', 'A JSON view over the same model', 'A second database', 'The rule inside the mobile screen'],
      answer: 1,
      why: 'The rule is already in the model. You only need another way of presenting it.',
      notes: [
        'Two copies of a rule drift apart the first time one of them changes.',
        '',
        'The data and its rules are the same for both. Only the presentation differs.',
        'A screen runs on the user’s device, where the rule can be skipped or changed.',
      ],
    },
  },

  microservices: {
    plain: [
      'A microservices system is a set of **small programs that deploy separately**, each owning one business capability: users, catalogue, orders, payments. Each owns its **data**, and others may not read its tables; they ask through its API or listen to its events.',
      'The main benefit is about **people more than machines**. Ten teams sharing one codebase must coordinate every release. Ten services with clear contracts let each team ship on its own schedule. Scaling one busy part and containing failures are real benefits too, but a well-built monolith with more copies often scales just as far.',
      'The price is that a function call becomes a **network call**. It can be slow, fail halfway, or succeed without you hearing the answer. Work that used to be one database transaction now spans several, so you need timeouts, retries that are safe to repeat, and compensating steps that undo earlier work.',
    ],
    terms: [
      { t: 'Bounded context', d: 'A part of the business with its own language and data: a good place for a service boundary.' },
      { t: 'Saga', d: 'A series of local transactions, with a compensating action for each if a later one fails.' },
      { t: 'Service discovery', d: 'How one service finds healthy copies of another.' },
    ],
    flow: {
      title: 'Follow one checkout',
      steps: [
        { t: 'Gateway', d: 'The app calls the API gateway, which checks the token and routes to the **Orders** service.' },
        { t: 'Orders', d: 'It saves an order as `PENDING` in its own database and asks **Payments** to charge, with a timeout and an idempotency key.' },
        { t: 'Payments', d: 'It charges and replies. If no reply arrives, Orders leaves the order pending and checks again later, without guessing.' },
        { t: 'Events', d: 'Orders publishes `OrderPaid`. Email and Shipping react in their own time.' },
      ],
    },
    quiz: {
      q: 'Payments does not answer within the timeout. What should Orders do?',
      options: ['Assume it failed and cancel the order', 'Assume it succeeded and ship', 'Keep the order pending, then check or retry with the same idempotency key', 'Charge again with a new key'],
      answer: 2,
      why: 'A timeout means unknown. Retrying with the same key cannot charge twice.',
      notes: [
        'The charge may have gone through, leaving a customer who paid for a cancelled order.',
        'The charge may never have happened, so goods would leave without payment.',
        '',
        'A new key looks like a new charge, so the customer can pay twice.',
      ],
    },
  },

  'event-driven': {
    plain: [
      'In an event-driven system a component does not tell others what to do. It **announces what has happened**, as a fact in the past tense: `OrderPlaced`, `PaymentFailed`. A **broker** such as Kafka, RabbitMQ or a cloud queue accepts the event, keeps it, and delivers it to whoever subscribed.',
      'This flips the dependency. Checkout does not know that email, fraud checks or analytics exist, so adding a reaction means **adding a subscriber, not editing the producer**. If a consumer is down or slow, events wait for it, and the customer at checkout never notices.',
      'The trade is that **things happen later**. A moment after checkout, the order may not yet be on the shipping screen. Brokers usually deliver **at least once**, so a consumer can see the same event twice and must be written so the second time does no harm. And no single place shows the whole flow, so carry a correlation ID through every event.',
    ],
    terms: [
      { t: 'Choreography', d: 'Each service reacts to events by itself. Nothing directs the whole flow.' },
      { t: 'Orchestration', d: 'One coordinator tells each step what to do and tracks progress.' },
      { t: 'Dead-letter queue', d: 'Where events that keep failing are parked, so they stop blocking the rest.' },
    ],
    flow: {
      title: 'Follow one order',
      steps: [
        { t: 'Write and record', d: 'Checkout saves the order **and** an outgoing event in one database transaction, called the **outbox**.' },
        { t: 'Publish', d: 'A relay reads the outbox and sends `OrderPlaced` to the broker, retrying until it is accepted.' },
        { t: 'Fan out', d: 'Email, inventory and analytics each receive it and keep their own place in the stream.' },
        { t: 'Handle safely', d: 'Each consumer records the event ID it processed, so a redelivery is ignored.' },
      ],
    },
    quiz: {
      q: 'The inventory consumer updates the stock, then crashes before acknowledging. What happens, and what protects the count?',
      options: ['The event is lost and nothing protects it', 'It is delivered again, and the processed-event ID makes the repeat harmless', 'The producer creates a new event', 'The broker undoes the database change'],
      answer: 1,
      why: 'At-least-once delivery sends it again, and the recorded ID turns the repeat into nothing.',
      notes: [
        'An event that was not acknowledged stays with the broker and is sent again.',
        '',
        'The producer knows nothing about its consumers, so it has nothing to react to.',
        'A broker cannot reach into your database.',
      ],
    },
  },

  clean: {
    plain: [
      'Clean Architecture arranges code in **circles**. In the middle are **entities**, the rules that would be true even without a computer: an order needs at least one item. Around them are **use cases**, the things your application does: place an order, cancel it. Outside those are **adapters** (controllers, presenters, repository code), and on the edge **frameworks and drivers**: the web server, the database, the payment SDK.',
      'One law governs it, the **Dependency Rule**: source code may depend only **inwards**. A use case never imports a web framework, an ORM or a cloud library. When it needs to save something it declares an interface, such as `OrderRepository`, and an outer class implements it. At run time the call goes out to the database; in the source code the arrow still points in. This is **dependency inversion**.',
      'The payoff is that the parts most likely to change, frameworks and infrastructure, cannot force changes on the parts that are most valuable, your rules. Those rules can be tested in milliseconds with a fake repository. The cost is more files: interfaces, and code that copies data from one circle’s shape to another’s.',
    ],
    terms: [
      { t: 'Entity', d: 'A business object together with its rules.' },
      { t: 'Use case', d: 'One thing the application does for a user, written as its own unit.' },
      { t: 'Dependency inversion', d: 'The inner code defines the interface; the outer code implements it.' },
    ],
    flow: {
      title: 'Follow one request through the circles',
      steps: [
        { t: 'Framework', d: 'The web framework receives `POST /orders` and calls your controller.' },
        { t: 'Adapter', d: 'The controller turns raw JSON into a plain input object for the use case.' },
        { t: 'Use case', d: '`PlaceOrder` creates the `Order` entity, which enforces the rules, and saves it through an interface.' },
        { t: 'Out again', d: 'The repository implementation writes to the database, and a presenter shapes the result into a response.' },
      ],
    },
    quiz: {
      q: 'A use case needs to send an email. What keeps the Dependency Rule intact?',
      options: ['Import the email provider’s SDK inside the use case', 'The use case declares an EmailSender interface that an outer class implements', 'Let the entity send the email', 'Send it from the controller and skip the use case'],
      answer: 1,
      why: 'The inner code states what it needs and the outer code supplies it, so source dependencies still point inward.',
      notes: [
        'That makes the inner circle depend on an outer one, which is what the rule forbids.',
        '',
        'Entities hold business rules. A network call would tie the centre to infrastructure.',
        'The workflow then lives in the web layer, and every other entry point forgets the email.',
      ],
    },
  },

  hexagonal: {
    plain: [
      'Hexagonal architecture, also called **Ports and Adapters**, draws one line between **your application** and **everything it talks to**. Inside is the domain logic. On the boundary are **ports**: interfaces written in the language of the business, such as “take a payment”. Outside are **adapters** that connect a port to a particular technology.',
      'There are two sides. **Driving** adapters call into the application: a REST controller, a command-line tool, a queue consumer, an automated test. **Driven** adapters are called by it: a Postgres repository, a payment client, an email sender. The application cannot tell which adapter is plugged in, so a test can drive it and give it fakes, with no server and no database.',
      'The six sides mean nothing special; it is just a shape with room for several. What matters is that another company’s data formats, error codes and quirks **stop at the adapter**. When a provider changes its API, or you change provider, you rewrite one adapter and the rules stay as they were.',
    ],
    terms: [
      { t: 'Port', d: 'An interface at the edge of the application.' },
      { t: 'Adapter', d: 'Code that joins a port to one specific technology.' },
      { t: 'Anti-corruption layer', d: 'Translation that stops another system’s model leaking into yours.' },
    ],
    flow: {
      title: 'Follow one payment through the ports',
      steps: [
        { t: 'Driving adapter', d: 'A REST controller converts the HTTP body into a cart and calls the application.' },
        { t: 'Core', d: 'The domain checks the rules, records the order and decides the amount to charge.' },
        { t: 'Driven port', d: 'It calls `charge(amount, key)` and knows nothing about any provider.' },
        { t: 'Driven adapter', d: 'The provider’s adapter translates that into its API, and turns its errors back into plain results.' },
      ],
    },
    quiz: {
      q: 'The same order logic must now run from a nightly file import as well as from the web. What do you add?',
      options: ['A new driving adapter that reads the file and calls the same application', 'A copy of the domain logic for batch jobs', 'A new driven adapter for the database', 'SQL in the importer that inserts orders directly'],
      answer: 0,
      why: 'Another way in is another driving adapter. The rules are reused untouched.',
      notes: [
        '',
        'Two copies of the rules soon disagree.',
        'Driven adapters are what the application calls. The import is something that calls the application.',
        'Writing straight to the tables skips every rule in the core.',
      ],
    },
  },

  serverless: {
    plain: [
      'Serverless means you hand the provider **functions**, and it runs them when something happens: a web request, a file upload, a message, a timer. You do not choose, patch or size machines. Servers still exist; they are simply **not your job**.',
      'The platform creates **instances** of your function as events arrive and removes them when traffic stops. Starting a fresh instance takes extra time, a **cold start**; reusing one is quick. Because instances come and go, anything that must survive belongs outside the function: in a database, an object store or a queue.',
      'You pay per request and for running time, so an idle app costs very little and a spike is absorbed without planning. For **steady, heavy** load, paying per call often costs more than renting machines that stay busy. Providers also limit running time, memory and concurrency, and your design has to respect those limits.',
    ],
    terms: [
      { t: 'Cold start', d: 'Extra delay while a new instance is prepared.' },
      { t: 'Concurrency', d: 'How many instances are running at once. It has a limit.' },
      { t: 'Managed service', d: 'A database, queue or sign-in system the provider runs for you, used alongside functions.' },
    ],
    flow: {
      title: 'Follow one photo upload',
      steps: [
        { t: 'Trigger', d: 'The app uploads a photo straight to object storage, which emits an event.' },
        { t: 'Start', d: 'The platform reuses a warm instance, or starts a new one, and hands it the event.' },
        { t: 'Work', d: 'The function downloads the image, makes a thumbnail and writes it back.' },
        { t: 'Retry', d: 'If it fails, the platform may run it again, so making the same thumbnail twice must be harmless.' },
      ],
    },
    quiz: {
      q: 'Traffic jumps, 500 instances each open a database connection, and the database starts refusing them. What is the best fix?',
      options: ['Give each instance more memory', 'Reuse connections, cap concurrency and add a connection pooler', 'Remove all retries', 'Open a new connection for every query'],
      answer: 1,
      why: 'The database accepts a limited number of connections, so the callers must share them.',
      notes: [
        'The limit being hit is in the database, not in the function.',
        '',
        'Retries may add load, but 500 first attempts already exceed the limit.',
        'That creates even more connections and adds set-up time to each query.',
      ],
    },
  },

  microkernel: {
    plain: [
      'A microkernel, or **plug-in**, architecture splits a product into a **small core** that rarely changes and **plug-ins** that provide most features. The core knows how to load plug-ins and offers **extension points**: named places where a plug-in may add behaviour, such as “before save”, “new file type” or “tax rule for a country”.',
      'The core never refers to a plug-in by name. Plug-ins **register** themselves, usually with a small manifest saying what they contribute, and the core calls whatever is registered. So a feature ships without rebuilding the product, different customers can run different sets, and people outside your company can extend it.',
      'The hard part is the **contract**. Once others depend on your extension API, changing it breaks their work, so it must be small, versioned and designed with care. You must also decide how far to **trust** plug-ins: code in the same process is fast but can crash or read anything; code in a separate process is safer and slower to talk to.',
    ],
    terms: [
      { t: 'Extension point', d: 'A declared place where plug-ins can add behaviour.' },
      { t: 'Manifest', d: 'A file describing a plug-in: its name, version, what it adds and what it needs.' },
      { t: 'Sandbox', d: 'Restrictions on what plug-in code is able to reach.' },
    ],
    flow: {
      title: 'Follow one “save”',
      steps: [
        { t: 'Start-up', d: 'The core reads each plug-in’s manifest and checks that its API version is supported.' },
        { t: 'Register', d: 'A formatter and a whitespace trimmer both sign up for “before save”.' },
        { t: 'Event', d: 'You save a file. The core looks up everyone registered for that point and calls them in turn.' },
        { t: 'Protect', d: 'One plug-in throws. The core catches it, reports which one it was and carries on.' },
      ],
    },
    quiz: {
      q: 'A third-party plug-in gets stuck in an endless loop. Which design protects the editor best?',
      options: ['Load all plug-ins on the main thread', 'Run plug-ins in a separate process the core can restart', 'Wrap the call in try/catch', 'Trust anything listed in the marketplace'],
      answer: 1,
      why: 'try/catch cannot interrupt a busy loop. A separate process can be stopped.',
      notes: [
        'A busy loop there freezes the whole editor.',
        '',
        'try/catch handles errors that are thrown. A loop that never ends throws nothing.',
        'Being listed does not stop a plug-in from having bugs.',
      ],
    },
  },

  cqrs: {
    plain: [
      '**CQRS** stands for Command Query Responsibility Segregation. A **command** changes something (place an order) and returns little. A **query** reads something (my last ten orders) and changes nothing. CQRS lets them have **separate models**, because what makes a write safe is not what makes a read fast.',
      'The write model is shaped around **rules**: an order, its lines and its constraints, usually in a normalised schema. A read model is shaped around **a screen**: one row holding everything the page shows, with no joins. The write side announces changes, and a **projector** updates the read views from them.',
      'It comes in sizes. The smallest is separate command and query code over **one database**. Next, read tables or a cache filled from the write tables. The largest uses separate stores, sometimes with **event sourcing**, where the events themselves are the source of truth. Each step adds power and moving parts. With separate stores there is a **delay**: just after writing, a read may still show the old value.',
    ],
    terms: [
      { t: 'Command', d: 'A request to change state, which may be refused.' },
      { t: 'Projection', d: 'A read view built from the changes.' },
      { t: 'Eventual consistency', d: 'Copies agree after a short delay, not instantly.' },
    ],
    flow: {
      title: 'Follow one order',
      steps: [
        { t: 'Command', d: '`PlaceOrder` is checked against the rules and written to the write database.' },
        { t: 'Announce', d: 'In the same transaction an `OrderPlaced` event goes into an outbox.' },
        { t: 'Project', d: 'A projector consumes it and updates the “my orders” view and the seller’s dashboard.' },
        { t: 'Query', d: 'The history page reads ready-made rows. Right after ordering, show the order from the command’s result, not from the view.' },
      ],
    },
    quiz: {
      q: 'A user changes their delivery address and the next page still shows the old one. What is the most likely cause?',
      options: ['The command was rejected', 'The read view has not been updated yet', 'The write database lost the data', 'A query changed the data back'],
      answer: 1,
      why: 'Separate read models lag briefly. Show the command’s result, or read from the write side for the person who made the change.',
      notes: [
        'A rejected command would show an error rather than appear to succeed.',
        '',
        'Possible, but very unlikely. A delayed view is the ordinary explanation.',
        'Queries only read. They change nothing.',
      ],
    },
  },

  'client-server': {
    plain: [
      'Client–server splits work between a **client** that people use, such as a browser, a phone app or a game, and a **server** that holds the shared data and rules. The client sends a request; the server checks it, does the work and sends back a response.',
      'The server is the **authority**. Anything running on a user’s device can be inspected and changed, so a client may check input to be helpful, but the server must check it again to be safe. Prices, permissions and balances are decided on the server.',
      'Clients can be **thin**, doing little but display, or **thick**, holding logic and data and working offline for a while. A thick client feels faster and survives a bad network, at the price of keeping two copies in step. And because everyone depends on the server, a real system runs **several identical servers behind a load balancer**, keeping them stateless so any one can answer.',
    ],
    terms: [
      { t: 'Stateless server', d: 'Keeps no per-user memory between requests, so any copy can serve any request.' },
      { t: 'API', d: 'The agreed list of requests a server accepts and the responses it gives.' },
      { t: 'Load balancer', d: 'Spreads requests across identical servers.' },
    ],
    flow: {
      title: 'Follow one request: “what is my balance?”',
      steps: [
        { t: 'Find', d: 'The app looks up the server’s address with DNS and opens an encrypted TLS connection.' },
        { t: 'Ask', d: 'It sends `GET /balance` with the user’s token.' },
        { t: 'Check', d: 'The server verifies the token, confirms this user may see this account, and reads the database.' },
        { t: 'Answer', d: 'It returns a status code and JSON. If the network fails, the app can safely retry a read; a write needs a key that makes retrying safe.' },
      ],
    },
    quiz: {
      q: 'A game client reports “I now have 1,000,000 coins”. What should the server do?',
      options: ['Save it, because the client knows the game state', 'Ignore client totals and compute coins from actions it can verify', 'Encrypt the number and save it', 'Ask the client to confirm'],
      answer: 1,
      why: 'The server is the authority. A tampered client can send any number.',
      notes: [
        'The client runs on the player’s device and can be altered to send anything.',
        '',
        'Encryption protects the number on the way. It does not make it true.',
        'A tampered client will simply confirm.',
      ],
    },
  },
};
