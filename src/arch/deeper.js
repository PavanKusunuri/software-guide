/* Extra depth for each architecture style.
   breaks  – how it actually fails in real projects (symptom → cause)
   vs      – the styles it is mixed up with, and the deciding difference
   path    – how teams usually arrive at it, and what they move to when it stops fitting
   The runnable "seam" example for each lives in ./seams (<id>.js and <id>.py). */
import { SEAMS } from './seams.js';

const D = {
  layered: {
    breaks: [
      { t: 'The sinkhole', d: 'Most requests just pass through three layers doing nothing. If more than about 80% are pass-through, the layers are ceremony, not structure.' },
      { t: 'Layer skipping', d: 'A controller "just this once" queries the database directly. Within a year the rules are duplicated in three places.' },
      { t: 'Database-shaped domain', d: 'Everything depends on the layer below, so business rules end up shaped by table design instead of the other way round.' },
    ],
    vs: [
      { with: 'clean', d: 'Layered depends **downward** (UI → logic → data). Clean points every dependency **inward** at the business rules, so the database becomes a detail.' },
      { with: 'mvc', d: 'Layers split the whole app by responsibility. MVC splits just the **UI layer** into model, view and controller.' },
    ],
    path: { into: 'The default for almost every new business app. You start here without a decision.', out: 'When the rules need to outlive the framework, move to Clean/Hexagonal. When teams collide in one codebase, split by business area into a modular monolith.' },
  },
  mvc: {
    breaks: [
      { t: 'Fat controllers', d: 'Validation, queries and pricing pile up in route handlers because that is where the request lands. Controllers should be thin.' },
      { t: 'Logic in views', d: 'Templates start doing calculations and database lookups, so the same rule is written twice (page and JSON).' },
      { t: 'Everything is "the model"', d: 'One huge model class mixes persistence and business rules, which makes it hard to test without a database.' },
    ],
    vs: [
      { with: 'layered', d: 'MVC organises the **presentation** of one app. Layered organises the whole app. Most web apps use both: MVC at the top, layers beneath.' },
      { with: 'clean', d: 'MVC says nothing about where business rules live. Clean makes that the central question.' },
    ],
    path: { into: 'Chosen by default whenever you pick Rails, Django, Spring MVC or ASP.NET.', out: 'Single-page apps move rendering to the browser and keep the server as an API. Growing rules move into a service layer or a Clean core.' },
  },
  microservices: {
    breaks: [
      { t: 'The distributed monolith', d: 'Services must be deployed together or call each other in long chains. You pay for the network and still cannot release independently.' },
      { t: 'Cascading failure', d: 'One slow service ties up callers\' threads, and the whole system stalls. It needs timeouts, circuit breakers and bulkheads.' },
      { t: 'Lost transactions', d: 'No single database transaction spans services, so "order placed but payment failed" states need sagas and compensation.' },
      { t: 'Invisible bugs', d: 'A request touches ten services. Without distributed tracing and shared logging, nobody can find where it went wrong.' },
    ],
    vs: [
      { with: 'event-driven', d: 'Microservices describe **how the system is cut up and deployed**. Event-driven describes **how the parts talk**. Most microservice systems use both.' },
      { with: 'serverless', d: 'Both split work into small units. Serverless also hands you the servers, scaling and billing model.' },
    ],
    path: { into: 'Usually extracted piece by piece from a monolith once teams or load make one codebase painful. Starting with microservices before boundaries are clear is a well-known trap.', out: 'Teams that over-split merge services back into a modular monolith. That is a normal, healthy correction.' },
  },
  'event-driven': {
    breaks: [
      { t: 'Duplicates and reordering', d: 'Brokers deliver at least once, and not always in order. Consumers that are not idempotent double-charge or double-email.' },
      { t: 'Invisible flow', d: 'No single place shows what happens after an event. Debugging means reading every subscriber.' },
      { t: 'Event schema drift', d: 'Changing an event breaks consumers you did not know existed. Version events and treat them as a public contract.' },
      { t: 'Poison messages', d: 'One malformed event fails forever and blocks the queue. You need retries with limits and a dead-letter queue.' },
    ],
    vs: [
      { with: 'microservices', d: 'Events are a way for services to communicate **without calling each other**. You can use events inside a monolith too.' },
      { with: 'cqrs', d: 'CQRS separates reads from writes. Events are often how the read side learns about writes, but neither requires the other.' },
    ],
    path: { into: 'Often introduced when a synchronous chain gets too long ("place order" calling five services) and one failure blocks everything.', out: 'Parts that need an immediate answer go back to plain request/response. Many systems stay deliberately mixed.' },
  },
  clean: {
    breaks: [
      { t: 'Mapping overkill', d: 'Every layer has its own copy of the same data and a mapper between them. For simple CRUD that is pure overhead.' },
      { t: 'Use cases that are just pass-through', d: 'A use case that only forwards to a repository adds a file and no value. Not every action needs one.' },
      { t: 'Dependency rule leaks', d: 'An entity imports an ORM decorator "to save time", and the core is now tied to the database again.' },
    ],
    vs: [
      { with: 'hexagonal', d: 'Very close cousins. Hexagonal emphasises **ports and adapters** at the edge. Clean adds named **inner rings** (entities, use cases) inside.' },
      { with: 'layered', d: 'Same idea of separation, opposite dependency direction. Clean keeps the domain at the centre, depending on nothing.' },
    ],
    path: { into: 'Adopted when business rules are valuable and long-lived, or when tests are slow because everything needs a database.', out: 'If the app turns out to be mostly CRUD, relax to a simple layered or MVC structure and keep the parts that paid off.' },
  },
  hexagonal: {
    breaks: [
      { t: 'Port explosion', d: 'A port for every tiny thing makes the code harder to follow. Create a port only where something genuinely varies or must be faked in tests.' },
      { t: 'Leaky ports', d: 'A port that returns ORM rows or vendor responses lets the outside world back into the core.' },
      { t: 'Adapters with logic', d: 'Business rules creep into controllers or repositories because it is quicker. The adapter should only translate.' },
    ],
    vs: [
      { with: 'clean', d: 'Hexagonal is the focused version of the same dependency rule. It does not prescribe the layers inside the hexagon.' },
      { with: 'layered', d: 'Layered has a "top" and a "bottom". Hexagonal has an inside and an outside, and every external system is treated the same way.' },
    ],
    path: { into: 'Chosen when integrations keep changing (payment providers, databases) or when you want fast tests that need no infrastructure.', out: 'Often evolves into services where each hexagon becomes its own deployable unit.' },
  },
  serverless: {
    breaks: [
      { t: 'Cold starts', d: 'The first request after idle is slow while a runtime boots. Latency-critical paths need provisioned capacity or a different approach.' },
      { t: 'Bill shock', d: 'Per-request pricing is cheap at low volume and expensive at constant high load. A runaway retry loop can cost real money.' },
      { t: 'Hidden state', d: 'Code that quietly keeps data in memory works in a test and breaks in production when the platform starts a second instance.' },
      { t: 'Vendor coupling', d: 'Triggers, permissions and limits are platform-specific. Moving away is a rewrite of the glue, not just the code.' },
    ],
    vs: [
      { with: 'microservices', d: 'Microservices are about boundaries. Serverless is about **who runs the infrastructure**. A function can be one microservice, or a service can run in containers.' },
      { with: 'event-driven', d: 'Functions are usually triggered by events, so the two combine naturally.' },
    ],
    path: { into: 'Often starts with glue work (image resize, webhooks, scheduled jobs) and grows into whole backends when traffic is spiky.', out: 'Steady, heavy workloads often move to containers where cost per request is lower and limits are looser.' },
  },
  microkernel: {
    breaks: [
      { t: 'Unstable core API', d: 'Every change to the core breaks plugins you do not control. The plugin contract must be versioned and treated as public.' },
      { t: 'Plugin conflicts', d: 'Two plugins hook the same point and fight over the result. Define ordering and who wins.' },
      { t: 'Untrusted code', d: 'A plugin runs with the core\'s permissions. Third-party plugins need sandboxing or review.' },
    ],
    vs: [
      { with: 'layered', d: 'Layers stack responsibilities top to bottom. A microkernel is a **small centre with optional extensions around it**.' },
      { with: 'hexagonal', d: 'Both plug things into a core. Hexagonal plugs in **adapters for external systems**. Microkernel plugs in **features**.' },
    ],
    path: { into: 'Chosen up front for products that others extend (IDEs, browsers, CMSs) or that vary per customer.', out: 'Rarely abandoned. It tends to grow, with more extension points and a bigger public contract.' },
  },
  cqrs: {
    breaks: [
      { t: 'Eventual consistency surprises', d: 'A user saves, the page reloads, and the old value shows because the read model has not caught up. The UI must be designed for it.' },
      { t: 'Complexity for simple apps', d: 'Two models, a projection and a sync mechanism are a lot of machinery for a CRUD screen. Do not adopt CQRS everywhere.' },
      { t: 'Projection bugs', d: 'A bug in a projection corrupts the read side silently. Plan to rebuild read models from the source of truth.' },
    ],
    vs: [
      { with: 'event-driven', d: 'CQRS is about **separate models for reads and writes**. Event sourcing and event-driven messaging are optional ways to connect them.' },
      { with: 'layered', d: 'Layered uses one model for everything. CQRS deliberately uses two because reads and writes want different shapes.' },
    ],
    path: { into: 'Starts when reads vastly outnumber writes, or when screens need data shaped very differently from how it is stored.', out: 'Often applied to just the one hot area of a system and left out everywhere else.' },
  },
  'client-server': {
    breaks: [
      { t: 'Trusting the client', d: 'Prices, roles or "is admin" flags accepted from the browser. Anything the client sends can be forged, so the server must re-check it.' },
      { t: 'Single point of failure', d: 'One server down means everyone is down. Add redundancy and a load balancer before you need it.' },
      { t: 'Chatty clients', d: 'A screen that needs twenty round trips feels slow on a mobile network. Design coarse-grained endpoints, or batch.' },
    ],
    vs: [
      { with: 'layered', d: 'Client–server is **where code runs** (two or more machines). Layered is **how code is organised** inside one of them.' },
      { with: 'microservices', d: 'Microservices are many servers that are also clients of each other.' },
    ],
    path: { into: 'The starting point of nearly every networked product.', out: 'Grows into tiers (load balancer, app servers, cache, database), then into services as teams and load grow.' },
  },
};

export const ARCH_DEEPER = Object.fromEntries(
  Object.entries(D).map(([id, v]) => [id, { ...v, seam: SEAMS[id] }]),
);
