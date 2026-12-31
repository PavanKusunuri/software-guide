// The longer written explanation for each architecture style, keyed by the ids in content.js.
// plain: how it works · flow: one request, step by step · code: the key idea · pitfalls, compare, terms, adopt, quiz.

export const DEEP = {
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
    code: {
      title: 'Three layers, one rule: depend downwards',
      lang: 'javascript',
      src: `// presentation: knows HTTP, knows nothing about SQL
app.post('/orders', async (req, res) => {
  const { itemId, qty } = req.body;
  if (!(qty > 0)) return res.status(400).json({ error: 'qty must be positive' });
  const order = await orderService.place(req.user.id, itemId, qty);
  res.status(201).json(order);
});

// business: knows the rules, knows nothing about HTTP
class OrderService {
  constructor(repo) { this.repo = repo; }
  async place(userId, itemId, qty) {
    const item = await this.repo.findItem(itemId);
    if (item.stock < qty) throw new OutOfStock(itemId); // real code also reserves it atomically
    const rate = qty >= 10 ? 0.9 : 1;                   // bulk discount
    return this.repo.save({ userId, itemId, total: item.price * qty * rate });
  }
}

// persistence: the only code that speaks SQL
class OrderRepository {
  findItem(id) { return db.one('SELECT * FROM items WHERE id = $1', [id]); }
  save(o) {
    return db.one('INSERT INTO orders(user_id, item_id, total) VALUES($1, $2, $3) RETURNING *',
                  [o.userId, o.itemId, o.total]);
  }
}`,
    },
    pitfalls: [
      { t: 'The sinkhole', d: 'Requests pass through every layer unchanged. If most service methods are one line that calls the repository, the layers cost more than they give.' },
      { t: 'Rules in the wrong place', d: 'A discount written in the controller is invisible to the batch job. A rule buried in a stored procedure is invisible to your unit tests.' },
      { t: 'Database-shaped thinking', d: 'Designing tables first and wrapping them in layers turns every feature into a form over a table, and the business language disappears.' },
    ],
    compare: [
      { with: 'Clean or Hexagonal', d: 'In layered code the business layer usually depends on persistence. Clean and Hexagonal turn that arrow round: the business defines an interface and the database code implements it.' },
      { with: 'MVC', d: 'MVC splits the **user-interface** side into model, view and controller. Layering describes the whole stack. A web app often uses MVC inside its top layer.' },
    ],
    adopt: 'Start here for a new business application. Organise folders **by feature first, then by layer** (orders/, billing/), so one change does not touch four distant directories. A feature folder that later needs its own rules or scaling is already a ready-made module.',
    quiz: {
      q: 'The same discount rule must apply to web orders and to a nightly bulk import. Where should it live?',
      options: ['In the web controller', 'In the business layer', 'In the HTML form', 'In the database driver'],
      answer: 1,
      why: 'Both entry points call the business layer, so the rule is written once.',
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
    code: {
      title: 'Thin controller, rules in the model (Rails style)',
      lang: 'ruby',
      src: `# app/models/post.rb: data and rules
class Post < ApplicationRecord
  has_many :likes

  def like(user)
    likes.create_or_find_by!(user: user)   # needs a unique index on (post_id, user_id)
  end
end

# app/controllers/likes_controller.rb: translate input, then delegate
class LikesController < ApplicationController
  def create
    post = Post.find(params[:post_id])
    post.like(current_user)
    respond_to do |format|
      format.html { redirect_to post }
      format.json { render json: { likes: post.likes.count } }
    end
  end
end

# app/views/posts/show.html.erb: presentation only
# <h1><%= @post.title %></h1>
# <%= button_to "Like (#{@post.likes.count})", post_likes_path(@post) %>`,
    },
    pitfalls: [
      { t: 'Fat controllers', d: 'Rules written in a controller cannot be reused by a background job or an API, and are awkward to test.' },
      { t: 'God models', d: 'The opposite problem: one `User` class with thousands of lines. Move whole use cases into their own objects.' },
      { t: 'Views that query', d: 'A template that loads data inside a loop causes the **N+1 query** problem: one query for the list, then one more for every row.' },
    ],
    compare: [
      { with: 'MVVM and component UIs', d: 'React, Vue and SwiftUI describe the screen as a function of state. No controller pushes updates; you change state and the interface follows.' },
      { with: 'Layered', d: 'Layering organises the whole application. MVC organises how a request or click turns into a screen; behind the model there can be more layers.' },
    ],
    adopt: 'If you use Rails, Django, Laravel, Spring MVC or ASP.NET, you already have it. The work is keeping it honest: **short controllers**, rules in models or service objects, views free of queries. When a workflow spans several models, give it its own class named with a verb, such as `PlaceOrder`.',
    quiz: {
      q: 'Your mobile app now needs the same “one like per user” rule as the website. In well-structured MVC, what do you write?',
      options: ['A copy of the rule in a mobile controller', 'A JSON view over the same model', 'A second database', 'The rule inside the mobile screen'],
      answer: 1,
      why: 'The rule is already in the model. You only need another way of presenting it.',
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
    code: {
      title: 'Call another service as if it might fail',
      lang: 'javascript',
      src: `async function charge(order) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch('http://payments/charges', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': order.id,          // the same key on every retry
        },
        body: JSON.stringify({ amountPaise: order.totalPaise }),
        signal: AbortSignal.timeout(2000),      // never wait forever
      });
      if (res.ok) return 'PAID';
      if (res.status < 500) return 'DECLINED';  // a real answer: do not retry
    } catch { /* timeout or network error: the outcome is unknown */ }
    await sleep(200 * 2 ** attempt * Math.random());   // back off, with jitter
  }
  return 'PENDING';                             // reconcile later; do not guess
}`,
    },
    pitfalls: [
      { t: 'The distributed monolith', d: 'If services must be deployed together, or one request needs a long chain of synchronous calls, you pay for a network and get no independence.' },
      { t: 'A shared database', d: 'Two services writing the same tables cannot change the schema separately. That is one system with two deploy buttons.' },
      { t: 'No observability', d: 'Without request tracing, central logs and per-service dashboards, finding why checkout is slow means guessing across ten logs.' },
    ],
    compare: [
      { with: 'Modular monolith', d: 'One deployable unit with strict boundaries between modules. Clear ownership without the network. It is the usual best starting point, and the easiest thing to split later.' },
      { with: 'Event-driven', d: 'Not rivals. Microservices is how you **split** the system; events are one way the pieces **talk**. Many systems use both.' },
    ],
    adopt: 'Earn it in this order: **automated deployment, monitoring and tracing first**, then split. Put a gateway in front of the monolith, move one well-bounded capability out with its data, prove it in production, then do the next. If you cannot name the team that will own a service, do not create it.',
    quiz: {
      q: 'Payments does not answer within the timeout. What should Orders do?',
      options: ['Assume it failed and cancel the order', 'Assume it succeeded and ship', 'Keep the order pending, then check or retry with the same idempotency key', 'Charge again with a new key'],
      answer: 2,
      why: 'A timeout means unknown. Retrying with the same key cannot charge twice.',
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
    code: {
      title: 'The outbox, and a consumer that is safe to repeat',
      lang: 'sql',
      src: `-- producer: the order and its event commit together, or neither does
BEGIN;
  INSERT INTO orders (id, user_id, total) VALUES ('o-91', 7, 4999);
  INSERT INTO outbox (event_id, type, payload)
       VALUES ('e-5', 'OrderPlaced', '{"order":"o-91","total":4999}');
COMMIT;
-- a relay publishes outbox rows to the broker, then marks them as sent

-- consumer (inventory): remember what has already been handled
BEGIN;
  INSERT INTO processed (event_id) VALUES ('e-5')
  ON CONFLICT DO NOTHING;
  -- 0 rows inserted means a repeat: ROLLBACK and just acknowledge it
  UPDATE stock SET reserved = reserved + 1 WHERE sku = 'KB-1';
COMMIT;
-- acknowledge to the broker only after the commit`,
    },
    pitfalls: [
      { t: 'Saving and publishing separately', d: 'If the app writes the database and dies before sending the event, the two disagree forever. Use an outbox or change data capture.' },
      { t: 'Commands dressed as events', d: '`SendEmailNow` ties the producer to one consumer again. Name the fact, and let consumers decide what to do about it.' },
      { t: 'Careless schema changes', d: 'Old events stay in the log and old consumers keep running. Add optional fields; do not rename or remove without a new version.' },
    ],
    compare: [
      { with: 'Request and response', d: 'A direct call gives an answer now, and fails if the other service is down. An event gives no answer and does not care who is up.' },
      { with: 'Queue versus log', d: 'A queue hands each job to one worker and then removes it. A log such as Kafka keeps events, so many groups can read them and read them again.' },
    ],
    adopt: 'Begin with **one slow side effect**: move the confirmation email out of the request. Add an outbox, an idempotent consumer, a retry limit with a dead-letter queue, and an alert on consumer lag. Keep calls that need an answer, such as “was this card accepted?”, as ordinary requests.',
    quiz: {
      q: 'The inventory consumer updates the stock, then crashes before acknowledging. What happens, and what protects the count?',
      options: ['The event is lost and nothing protects it', 'It is delivered again, and the processed-event ID makes the repeat harmless', 'The producer creates a new event', 'The broker undoes the database change'],
      answer: 1,
      why: 'At-least-once delivery sends it again, and the recorded ID turns the repeat into nothing.',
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
    code: {
      title: 'The use case owns the interface',
      lang: 'typescript',
      src: `// domain/order.ts: imports nothing from outside
export type Line = { pricePaise: number; qty: number };

export class Order {
  constructor(readonly id: string, readonly lines: Line[]) {
    if (lines.length === 0) throw new Error('An order needs at least one line');
  }
  total() { return this.lines.reduce((sum, l) => sum + l.pricePaise * l.qty, 0); }
}

// application/placeOrder.ts: declares what it needs
export interface OrderRepository { save(order: Order): Promise<void>; }

export class PlaceOrder {
  constructor(private orders: OrderRepository, private newId: () => string) {}
  async run(lines: Line[]) {
    const order = new Order(this.newId(), lines);
    await this.orders.save(order);
    return { id: order.id, total: order.total() };
  }
}

// infrastructure/pgOrderRepository.ts: the outside implements it
export class PgOrderRepository implements OrderRepository {
  constructor(private db: Pool) {}
  async save(o: Order) {
    await this.db.query('INSERT INTO orders VALUES ($1, $2)', [o.id, o.total()]);
  }
}

// a test needs no database
const saved: Order[] = [];
const useCase = new PlaceOrder({ save: async (o) => { saved.push(o); } }, () => 'o-1');`,
    },
    pitfalls: [
      { t: 'Interfaces for everything', d: 'An interface with one implementation, for a class that will never be swapped or faked, is noise. Draw boundaries where change or testing needs them.' },
      { t: 'An empty centre', d: 'If entities are only data and all the rules sit in services or SQL, the circles protect nothing.' },
      { t: 'Framework types sneaking inward', d: 'Using the ORM’s model as your entity quietly ties the core to the ORM. Translate at the boundary.' },
    ],
    compare: [
      { with: 'Hexagonal', d: 'The same core idea drawn differently. Hexagonal speaks of ports and adapters round a core; Clean adds named inner rings for entities and use cases.' },
      { with: 'Layered', d: 'Layered code usually depends downwards, so business code depends on data access. Clean reverses that one arrow.' },
    ],
    adopt: 'You do not need all four circles on day one. Start by writing each use case as **its own class or function** that receives the database and external services as arguments. That one habit gives most of the testability. Add stricter folders and import rules as the team and the rules grow.',
    quiz: {
      q: 'A use case needs to send an email. What keeps the Dependency Rule intact?',
      options: ['Import the email provider’s SDK inside the use case', 'The use case declares an EmailSender interface that an outer class implements', 'Let the entity send the email', 'Send it from the controller and skip the use case'],
      answer: 1,
      why: 'The inner code states what it needs and the outer code supplies it, so source dependencies still point inward.',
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
    code: {
      title: 'One port, two adapters',
      lang: 'python',
      src: `# ports/payments.py: written in business language
class Payments(Protocol):
    def charge(self, amount_paise: int, key: str) -> bool: ...

# domain/place_order.py: depends only on the port
def place_order(cart, payments: Payments, orders) -> str:
    order = Order.from_cart(cart)
    orders.save(order)                      # record it before touching money
    if not payments.charge(order.total, key=order.id):
        orders.mark(order.id, "declined")
        return "declined"
    orders.mark(order.id, "paid")
    return "paid"

# adapters/out/stripe_payments.py: the only file that knows Stripe
class StripePayments:
    def charge(self, amount_paise, key):
        try:                                # confirmation details left out
            stripe.PaymentIntent.create(amount=amount_paise, currency="inr",
                                        idempotency_key=key)
            return True
        except stripe.CardError:
            return False

# adapters/out/fake_payments.py: used by tests
class FakePayments:
    def __init__(self, succeeds=True):
        self.succeeds, self.calls = succeeds, []
    def charge(self, amount_paise, key):
        self.calls.append((amount_paise, key))
        return self.succeeds`,
    },
    pitfalls: [
      { t: 'Ports shaped like the vendor', d: 'A port called `createPaymentIntent` is one provider wearing a mask. Name ports after what your business needs.' },
      { t: 'Rules in adapters', d: 'If a discount lives in the REST adapter, the queue consumer skips it.' },
      { t: 'Fakes that lie', d: 'An in-memory store that never fails or rejects duplicates hides real bugs. Run the same contract tests against the fake and the real adapter.' },
    ],
    compare: [
      { with: 'Clean', d: 'Clean prescribes inner rings for entities and use cases. Hexagonal insists only on the inside-outside boundary, which makes it lighter to adopt.' },
      { with: 'Layered', d: 'Layered has a top and a bottom, with the database at the foot. Hexagonal has an inside and an outside, and the database is just one more thing outside.' },
    ],
    adopt: 'Pick **the one dependency that hurts**: a flaky third-party API, a database you want to leave, or code that is impossible to test. Define a port for what you really use, write the adapter, write a fake, and move the calls over. The rest of the code can stay as it is.',
    quiz: {
      q: 'The same order logic must now run from a nightly file import as well as from the web. What do you add?',
      options: ['A new driving adapter that reads the file and calls the same application', 'A copy of the domain logic for batch jobs', 'A new driven adapter for the database', 'SQL in the importer that inserts orders directly'],
      answer: 0,
      why: 'Another way in is another driving adapter. The rules are reused untouched.',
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
    code: {
      title: 'A function with the good habits built in',
      lang: 'javascript',
      src: `import { S3Client, GetObjectCommand, PutObjectCommand } from '@aws-sdk/client-s3';
import sharp from 'sharp';

// created once per instance, reused by every warm invocation
const s3 = new S3Client({});

export async function handler(event) {
  for (const r of event.Records) {
    const Bucket = r.s3.bucket.name;
    const Key = decodeURIComponent(r.s3.object.key.replace(/\\+/g, ' '));
    if (Key.startsWith('thumbs/')) continue;       // never trigger yourself forever

    const { Body } = await s3.send(new GetObjectCommand({ Bucket, Key }));
    const image = Buffer.from(await Body.transformToByteArray());
    const small = await sharp(image).resize(320).toBuffer();

    // the same output name every time, so a retry simply overwrites it
    await s3.send(new PutObjectCommand({ Bucket, Key: \`thumbs/\${Key}\`, Body: small }));
  }
}`,
    },
    pitfalls: [
      { t: 'A database connection per call', d: 'A spike creates hundreds of instances and uses up the database’s connections. Reuse them between calls and put a pooler in front.' },
      { t: 'Loops that bill you', d: 'A function that writes into the bucket that triggers it can loop and run up a large bill. Write elsewhere, or filter.' },
      { t: 'Functions waiting on functions', d: 'Chaining synchronous calls means paying to wait, and stacking cold starts. Use a queue or a workflow service.' },
    ],
    compare: [
      { with: 'Containers', d: 'Containers run continuously and give you control of the runtime and concurrency. You set the scaling rules and pay while they are idle.' },
      { with: 'Platform as a service', d: 'A PaaS runs your whole long-lived app and scales it. A function is a smaller unit that exists only while handling events.' },
    ],
    adopt: 'Start with **work that is already event-shaped**: image processing, scheduled reports, incoming webhooks. Give each function only the permissions it needs, cap concurrency to protect the database, send failures to a dead-letter queue, and set a **billing alarm** before you launch.',
    quiz: {
      q: 'Traffic jumps, 500 instances each open a database connection, and the database starts refusing them. What is the best fix?',
      options: ['Give each instance more memory', 'Reuse connections, cap concurrency and add a connection pooler', 'Remove all retries', 'Open a new connection for every query'],
      answer: 1,
      why: 'The database accepts a limited number of connections, so the callers must share them.',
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
    code: {
      title: 'A core that knows the contract, not the plug-ins',
      lang: 'javascript',
      src: `// core/host.js
const API_VERSION = 2;
const hooks = new Map();                       // extension point -> handlers

export function register(plugin) {
  if (plugin.apiVersion !== API_VERSION) throw new Error(plugin.name + ': unsupported API version');
  for (const [point, handler] of Object.entries(plugin.contributes)) {
    if (!hooks.has(point)) hooks.set(point, []);
    hooks.get(point).push({ name: plugin.name, handler });
  }
}

export async function run(point, value) {
  for (const { name, handler } of hooks.get(point) ?? []) {
    try {
      value = await handler(value);
    } catch (err) {
      console.warn(name, 'failed at', point, err.message);     // keep going
    }
  }
  return value;   // a plug-in stuck in a loop needs a separate process to stop it
}

// plugins/trim-whitespace.js: added without touching the core
register({
  name: 'trim-whitespace',
  apiVersion: 2,
  contributes: { 'file.beforeSave': (text) => text.replace(/[ \\t]+$/gm, '') },
});`,
    },
    pitfalls: [
      { t: 'A core that keeps growing', d: 'Each special case added to the core “just this once” erodes the reason for having plug-ins.' },
      { t: 'Plug-ins that depend on each other', d: 'Hidden ordering between plug-ins means disabling one breaks another. Declare dependencies, or let them meet only through the core.' },
      { t: 'An API you cannot change', d: 'Exposing internal objects turns every refactor into a breaking change. Offer narrow, versioned interfaces.' },
    ],
    compare: [
      { with: 'Microservices', d: 'Both split features into units. Plug-ins usually run inside one product on one machine; services are deployed and operated separately across a network.' },
      { with: 'The operating-system microkernel', d: 'The same idea at another level: the kernel does the minimum, and drivers and file systems run outside it.' },
    ],
    adopt: 'Do not invent an extension API in advance. Build **two or three features as internal plug-ins** first; their needs will show what the contract should be. Open it to others only when you are ready to support it for years, and version it from the first day.',
    quiz: {
      q: 'A third-party plug-in gets stuck in an endless loop. Which design protects the editor best?',
      options: ['Load all plug-ins on the main thread', 'Run plug-ins in a separate process the core can restart', 'Wrap the call in try/catch', 'Trust anything listed in the marketplace'],
      answer: 1,
      why: 'try/catch cannot interrupt a busy loop. A separate process can be stopped.',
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
    code: {
      title: 'A command, a projection and a query',
      lang: 'javascript',
      src: `// command side: rules, and one authoritative write
async function placeOrder(cmd) {
  if (cmd.lines.length === 0) throw new Error('empty order');
  return db.tx(async (t) => {
    await t.insert('orders', { id: cmd.id, userId: cmd.userId, status: 'PLACED' });
    await t.insert('order_lines', cmd.lines.map((l) => ({ orderId: cmd.id, ...l })));
    await t.insert('outbox', {
      type: 'OrderPlaced', orderId: cmd.id, userId: cmd.userId, total: total(cmd.lines),
    });
    return cmd.id;                               // no read model returned
  });
}

// projector: build the shape the screen wants (safe to run twice)
async function onOrderPlaced(e) {
  await readDb.upsert('order_history', { orderId: e.orderId }, {
    userId: e.userId, total: e.total, status: 'PLACED',
  });
}

// query side: no joins, no rules
const myOrders = (userId) => readDb.find('order_history', { userId }, { limit: 10 });`,
    },
    pitfalls: [
      { t: 'Using it for simple CRUD', d: 'If the read shape matches the write shape, you maintain two of everything for nothing.' },
      { t: 'Ignoring the delay', d: 'Someone saves a profile, sees the old name and saves again. Update the screen from the command result, or let authors read from the write side.' },
      { t: 'No way to rebuild', d: 'A projector bug leaves views wrong. Be able to rebuild them from the events or the write store, and practise doing it.' },
    ],
    compare: [
      { with: 'Read replicas', d: 'A replica has the same shape as the primary and only adds read capacity. A CQRS read model has a **different** shape, built to answer one question.' },
      { with: 'Event sourcing', d: 'Event sourcing stores the changes instead of the current state. CQRS separates reading from writing. They pair well, but neither requires the other.' },
    ],
    adopt: 'Apply it to **one painful screen**, such as a dashboard that joins eight tables. Build a read table for it, fill it from an outbox, compare it with the old query for a while, then switch. Leave everything else as ordinary CRUD.',
    quiz: {
      q: 'A user changes their delivery address and the next page still shows the old one. What is the most likely cause?',
      options: ['The command was rejected', 'The read view has not been updated yet', 'The write database lost the data', 'A query changed the data back'],
      answer: 1,
      why: 'Separate read models lag briefly. Show the command’s result, or read from the write side for the person who made the change.',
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
    code: {
      title: 'The server never takes the client’s word',
      lang: 'javascript',
      src: `// server
app.post('/transfers', requireLogin, async (req, res) => {
  const { toAccount, amountPaise } = req.body;
  const from = req.user.accountId;          // from the session, never from the request

  if (!Number.isInteger(amountPaise) || amountPaise <= 0) {
    return res.status(400).json({ error: 'amount must be a positive whole number' });
  }
  const key = req.get('Idempotency-Key');   // a repeat must not send money twice
  if (!key) return res.status(400).json({ error: 'missing Idempotency-Key' });

  const moved = await bank.transfer(from, toAccount, amountPaise, key); // checks funds atomically
  if (!moved) return res.status(409).json({ error: 'insufficient funds' });
  res.status(201).json({ ok: true });
});

// client: helpful checks only; the server repeats every one
await fetch('/transfers', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'Idempotency-Key': crypto.randomUUID() },
  body: JSON.stringify({ toAccount: 'acc-9', amountPaise: 5000 }),
});`,
    },
    pitfalls: [
      { t: 'Trusting the client', d: 'Hiding a button is not security. Check who may do what on the server, on every request.' },
      { t: 'Sessions in one server’s memory', d: 'You cannot add a second server or restart without logging people out. Keep session state in a shared store or a signed token.' },
      { t: 'Chatty screens', d: 'Twenty small requests to draw one screen is slow on a phone. Offer an endpoint that returns what the screen needs.' },
    ],
    compare: [
      { with: 'Peer-to-peer', d: 'Peers are clients and servers at once and exchange data directly. It saves central bandwidth, but control, consistency and finding each other are harder.' },
      { with: 'Three-tier', d: 'Client, application server and database: client–server applied twice, with the application server as the database’s client.' },
    ],
    adopt: 'This is the default shape of the web, so the choices are about **doing it well**: a versioned API, authentication and permission checks on the server, stateless application servers, timeouts and retries in the client, and at least two of everything that must not stop.',
    quiz: {
      q: 'A game client reports “I now have 1,000,000 coins”. What should the server do?',
      options: ['Save it, because the client knows the game state', 'Ignore client totals and compute coins from actions it can verify', 'Encrypt the number and save it', 'Ask the client to confirm'],
      answer: 1,
      why: 'The server is the authority. A tampered client can send any number.',
    },
  },
};
