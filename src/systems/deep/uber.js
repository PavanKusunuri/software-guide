export default {
  reqs: {
    fn: [
      '**Show nearby available drivers** and an estimated arrival time.',
      '**Request a ride** and **match** it with a suitable driver within seconds.',
      '**Track the trip live** for rider and driver, then complete it and take payment.',
      '**Price** the trip, including higher prices when demand outstrips supply (surge).',
    ],
    nfn: [
      '**Low latency** matching: seconds, not minutes.',
      '**Location updates dominate traffic**, so ingestion must be very cheap.',
      '**Never assign one driver to two riders** (strong correctness for the match).',
      '**Keep working when one city or data centre has trouble.**',
    ],
    est: {
      title: 'Location traffic (worked example)',
      note: 'Assumptions are invented for practice. They are not Uber figures.',
      rows: [
        ['Drivers online at once', '1,000,000', 'Assumption.'],
        ['Location ping interval', 'every 4 seconds', 'Assumption: frequent enough to look smooth.'],
        ['Location writes per second', '1,000,000 ÷ 4 = 250,000 / s', 'Far more than ride requests, so this path is the heaviest.'],
        ['Size of one ping', '~100 bytes', 'ID, latitude, longitude, time, heading.'],
        ['Ingest bandwidth', '250,000 × 100 B ≈ 25 MB/s', 'Modest in bytes, huge in request count.'],
        ['Trips per day', '2 million ≈ 23 / s average', 'Assumption. Matching is low-rate but latency-sensitive.'],
        ['Is every ping stored forever?', 'No', 'Keep only the **latest** position in memory for matching; sample or batch the history for later analysis.'],
      ],
    },
  },

  components: [
    { icon: '📱', n: 'Rider and driver apps', what: 'Two apps: the rider requests and watches the trip; the driver goes online, receives offers and reports location.', why: 'They are the sensors and the screens of the whole system.', build: 'The driver app sends GPS pings on a timer and keeps a live connection open to receive ride offers. The rider app shows the map and trip status. Handle poor networks with retries and buffering.', scale: 'Adapt the ping rate (slower when stationary) to save battery and traffic.' },
    { icon: '🚪', n: 'API gateway', what: 'Entry point that authenticates, rate limits and routes requests to services.', why: 'Keeps cross-cutting concerns out of every service.', build: 'Route HTTP/gRPC to services. Keep it stateless.', scale: 'Scale horizontally; shard traffic by city or region so one region’s spike stays contained.' },
    { icon: '📡', n: 'Location ingestion', what: 'Receives the stream of driver positions and updates the current location of each driver.', why: 'Matching needs fresh positions, and there are hundreds of thousands of updates per second.', build: 'Accept pings over a lightweight connection, publish them to a stream, and have consumers update the **geo index**. Write only the latest position to the fast store; send the rest to cheap storage in batches.', scale: 'Partition the stream by region or driver. Drop or coalesce older pings if consumers fall behind: freshness beats completeness here.' },
    { icon: '🗺️', n: 'Geospatial index', what: 'A structure that answers “which drivers are near this point?” quickly.', why: 'Scanning every driver for every request would be far too slow.', build: 'Divide the map into **cells** (a geohash, quadtree, S2 cell or H3 hexagon) and keep, per cell, the set of drivers inside it. To search, look at the rider’s cell and its neighbours. Uber open-sourced H3, a hexagonal grid it uses for analysis, pricing and dispatch.', scale: 'Keep the index **in memory**, sharded by region. Choose a cell size that holds a reasonable number of drivers; use smaller cells in dense cities.' },
    { icon: '🧭', n: 'Supply and demand services', what: 'Supply tracks drivers and their state (available, offered, on trip). Demand tracks open ride requests.', why: 'Separating them lets matching read both sides of the marketplace cleanly. Uber has described its dispatch as supply and demand services plus a service that matches them.', build: 'Each driver has a state machine: `OFFLINE → AVAILABLE → OFFERED → ON_TRIP → AVAILABLE`. Each request has one too.', scale: 'Shard by city so that each city’s marketplace is independent and a failure is contained.' },
    { icon: '🎯', n: 'Dispatch and matching', what: 'Chooses the driver for a request.', why: 'This is the core product decision: it determines wait times and driver earnings.', build: 'Fetch nearby candidates from the geo index, compute an **ETA** for each (not straight-line distance), score them and send an offer to the best. If declined or timed out, offer to the next. Reports on Uber’s system say it considers drivers who will become free soon, not just those free now.', scale: 'Matching **in batches** (collect requests for a second or two, then assign globally) can beat first-come greedy matching, at the cost of a small delay.' },
    { icon: '⏱️', n: 'ETA and routing service', what: 'Estimates travel time along real roads with traffic.', why: 'Straight-line distance misleads: a driver across a river may be 20 minutes away.', build: 'Use a road graph with live traffic data and a routing algorithm. Cache popular routes and estimates, and precompute coarse travel times between cells.', scale: 'ETA is called for many candidates per request, so it must be fast: use approximate estimates for ranking and exact ones for the final pick.' },
    { icon: '💲', n: 'Pricing and surge', what: 'Computes the fare, and raises prices where demand exceeds supply.', why: 'Higher prices reduce demand and attract drivers to busy areas, balancing the marketplace.', build: 'Count supply and demand per cell over a short window, derive a multiplier with smoothing, and show it to the rider **before** they confirm. Uber’s blog describes computing surge pricing from supply and demand in each city’s hexagons.', scale: 'Smooth over time and neighbours so prices do not flicker. Log the multiplier used for every trip for audit and disputes.' },
    { icon: '🔄', n: 'Trip service (state machine)', what: 'Owns the lifecycle of a trip from request to completion.', why: 'Many services need one authoritative answer to “what state is this trip in?”.', build: 'Persist each transition (`REQUESTED → MATCHED → ARRIVED → STARTED → COMPLETED / CANCELLED`) with a version number and make transitions **idempotent**. Long flows can be run by a workflow engine that survives restarts.', scale: 'Store trips in a durable, sharded datastore. Uber built Schemaless on MySQL because it could no longer store trip data in a single Postgres setup.' },
    { icon: '🔔', n: 'Real-time push channel', what: 'Pushes updates (offer, driver moved, trip started) to the apps.', why: 'Polling every second from millions of phones would be wasteful and slow.', build: 'Keep a connection (WebSocket or a platform push service) per active user and deliver trip events from the trip service.', scale: 'Connections are stateful, so spread them across many gateway nodes and track which node holds which user.' },
    { icon: '💳', n: 'Payments', what: 'Charges the rider and pays the driver.', why: 'Money must be exact even when parts fail.', build: 'Authorise on request, charge on completion, and use **idempotency keys** so a retry never charges twice. Record every movement in a ledger.', scale: 'Treat payments as asynchronous and reconcilable; a trip can complete before the charge finishes.' },
    { icon: '🧩', n: 'Sharded, self-organising services', what: 'Services that spread their own work across many instances without a central coordinator.', why: 'Stateful services such as the geo index need each request to reach the node that owns that region.', build: 'Uber open-sourced **Ringpop**, which arranges instances in a **hash ring**, finds members by a gossip protocol and forwards a request to the owning node. It was first used for the geospatial service.', scale: 'When a node dies its range is taken over by a neighbour. Plan for rebalancing and for brief inconsistency while membership settles.' },
  ],

  concepts: [
    { t: 'Geospatial indexing', body: 'Turning “near me” into a fast lookup by dividing the world into cells and storing which things are in each cell. **Geohash** and **quadtree** use squares; **S2** uses cells on a sphere; **H3** uses hexagons. A search checks the target cell plus its ring of neighbours. Hexagons are handy because every neighbour is the same distance away.' },
    { t: 'Write-heavy location stream', body: 'Locations change constantly but only the **latest** one matters for matching. So keep the current position in memory, update it in place, and push history to cheap batch storage. Dropping an old ping is harmless; dropping a ride request is not.' },
    { t: 'Matching: greedy vs batched', body: '**Greedy:** assign the nearest free driver the moment a request arrives. Simple and fast. **Batched:** wait a short window, then solve the assignment for many riders and drivers together, which can reduce total wait. The cost is a small deliberate delay.' },
    { t: 'ETA vs distance', body: 'Rank candidates by **time to arrive**, which uses roads, one-way streets and traffic, not by straight-line distance.' },
    { t: 'No double assignment', body: 'A driver must not receive two offers they could both accept. Mark the driver `OFFERED` atomically (compare-and-set) before sending the offer, with a timeout that returns them to `AVAILABLE`. This is a small locking problem inside a big marketplace.' },
    { t: 'Surge pricing as a feedback loop', body: 'Measure demand ÷ supply per area. If demand is higher, raise the price a little: some riders wait or walk, and drivers are drawn in. The system aims for balance. Smoothing and caps prevent wild swings.' },
    { t: 'Sharding by region', body: 'A ride in Mumbai never needs data from Chicago. Partition the marketplace by city or region so each shard is small, fast, and can fail alone. Hash-ring libraries like Ringpop help route requests to the right shard.' },
    { t: 'State machines and idempotency', body: 'Every entity (driver, request, trip) has explicit states and allowed transitions. Because networks retry, each transition must be safe to apply twice.' },
    { t: 'Real-time channels', body: 'A long-lived connection per active user lets the server push events. Because connections live on specific machines, you need a directory (“user 42 is on gateway 7”) to route a message to them.' },
  ],

  code: [
    {
      title: 'Core API (sketch)', lang: 'HTTP',
      src: `POST /v1/driver/location   { lat, lng, heading, ts }      -> 204   (every few seconds)
POST /v1/driver/online                                    -> 204
GET  /v1/nearby?lat=..&lng=..                             -> { drivers: [...], etaMin }
POST /v1/rides   { pickup, dropoff }  Idempotency-Key: K  -> { rideId, fareEstimate }
POST /v1/rides/{id}/cancel                                -> 204
WS   /v1/stream                                           (offers, driver position, state changes)`,
    },
    {
      title: 'Geo index with cells (pseudocode)', lang: 'pseudocode',
      src: `cellOf(lat, lng) -> cellId                 # geohash / S2 / H3 at a chosen resolution

update(driverId, lat, lng):
    old = location[driverId]
    if old and cellOf(old) != cellOf(lat, lng):
        cells[cellOf(old)].remove(driverId)
    cells[cellOf(lat, lng)].add(driverId)
    location[driverId] = (lat, lng, now())

nearby(lat, lng, k):
    ids = []
    for c in cell(lat, lng) + neighbours(lat, lng):
        ids += [d for d in cells[c] if state[d] == AVAILABLE]
    return top_k(ids, by=eta, k=k)`,
    },
    {
      title: 'Claiming a driver safely (pseudocode)', lang: 'pseudocode',
      src: `# compare-and-set: only one request can move the driver AVAILABLE -> OFFERED
ok = driverState.compareAndSet(driverId, expect=AVAILABLE, set=OFFERED, ttl=15s)
if ok:
    sendOffer(driverId, rideId)
else:
    tryNextCandidate()`,
    },
  ],

  build: [
    { h: 'One city, one database', t: 'Store driver positions in a table, query “drivers within N km” with a simple bounding box, and match the nearest. Works for hundreds of drivers.' },
    { h: 'Introduce the in-memory geo index', t: 'Move current positions into memory, keyed by cell. Update on every ping, query cell plus neighbours.' },
    { h: 'Separate ingestion from matching', t: 'Put location pings on a stream so ingestion can scale without slowing dispatch. Keep only the latest position hot.' },
    { h: 'Make matching correct', t: 'Add the driver state machine, an atomic claim with timeout, and the trip state machine with persisted, idempotent transitions.' },
    { h: 'Add ETA and pricing', t: 'Use a routing service for real ETAs. Compute supply and demand per cell and derive a smoothed surge multiplier.' },
    { h: 'Shard by region and add the push channel', t: 'Partition the marketplace by city, route requests to the owning shard, and deliver events over persistent connections.' },
    { h: 'Payments, reliability and observability', t: 'Use idempotency keys and a ledger. Track match time, offer acceptance rate, ping lag and cancellation rate. Practise losing a region.' },
  ],

  mistakes: [
    '**Writing every ping to the main database.** Keep latest positions in memory; send history elsewhere.',
    '**Matching by straight-line distance.** The nearest driver on the map may be the slowest to arrive.',
    '**Offering one driver to several riders.** Use an atomic claim with an expiry.',
    '**One global marketplace.** A single shard for the world is a single point of failure and a latency problem.',
    '**Showing a price that changes after confirmation.** Lock the quoted fare for the trip.',
  ],
};
