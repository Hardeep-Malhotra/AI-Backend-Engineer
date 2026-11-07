# 🚀 Caching Strategies — Backend & System Design Notes

> **Chapter 01 · Caching & Asynchronous Processing**  
> In-depth, Hinglish-friendly, interview-focused notes for Node.js, Redis, MongoDB, and distributed backend systems.

## 📚 Table of Contents
1. [Caching Fundamentals](#1-caching-fundamentals)
2. [Cache Hit vs Cache Miss](#2-cache-hit-vs-cache-miss)
3. [Cache-aside](#3-cache-aside--lazy-loading)
4. [Read-through](#4-read-through-caching)
5. [Write-through](#5-write-through-caching)
6. [Write-back](#6-write-back--write-behind-caching)
7. [Write-around](#7-write-around-caching)
8. [Cache Invalidation](#8-cache-invalidation)
9. [TTL](#9-ttl--time-to-live)
10. [Eviction: LRU, LFU, FIFO](#10-cache-eviction-lru-lfu-fifo)
11. [Cache Stampede](#11-cache-stampede)
12. [Cache Penetration](#12-cache-penetration)
13. [Cache Avalanche](#13-cache-avalanche)
14. [Local vs Distributed Cache](#14-local-cache-vs-distributed-cache)
15. [Redis Architecture](#15-redis-caching-architecture)
16. [Interview Scenarios](#16-interview-scenarios)

---

# 1. Caching Fundamentals

**Caching** is a technique in which frequently accessed data is stored temporarily in a faster storage layer, so future requests can retrieve it quickly.

Example: An e-commerce app receives thousands of requests for the same product. Instead of querying MongoDB every time, the backend can keep the product data in Redis.

### Without caching

```mermaid
flowchart TD
    U["👤 User"] --> API["🟦 Node.js Backend"]
    API --> DB[("🟥 MongoDB")]
    DB --> API
    API --> U
    classDef user fill:#dbeafe,stroke:#2563eb,color:#1e3a8a,stroke-width:2px
    classDef api fill:#ede9fe,stroke:#7c3aed,color:#4c1d95,stroke-width:2px
    classDef db fill:#fee2e2,stroke:#dc2626,color:#7f1d1d,stroke-width:2px
    class U user
    class API api
    class DB db
```

Every request reaches the database, even when the same data is repeatedly requested.

### With caching

```mermaid
flowchart TD
    U["👤 User"] --> API["🟦 Node.js Backend"]
    API --> C{"🟩 Redis Cache"}
    C -->|"HIT"| R["⚡ Return cached data"]
    C -->|"MISS"| DB[("🟥 MongoDB")]
    DB --> S["Store result in Redis"]
    S --> R
    R --> U
    classDef user fill:#dbeafe,stroke:#2563eb,color:#1e3a8a,stroke-width:2px
    classDef api fill:#ede9fe,stroke:#7c3aed,color:#4c1d95,stroke-width:2px
    classDef cache fill:#dcfce7,stroke:#16a34a,color:#14532d,stroke-width:2px
    classDef db fill:#fee2e2,stroke:#dc2626,color:#7f1d1d,stroke-width:2px
    classDef fast fill:#fef3c7,stroke:#d97706,color:#78350f,stroke-width:2px
    class U user
    class API api
    class C cache
    class DB db
    class R,S fast
```

### Why caching?
- ⚡ **Lower latency:** Memory access is generally faster than a database round trip.
- 📉 **Reduced database load:** Repeated reads can be served from cache.
- 📈 **Higher throughput:** The system can serve more requests with the same database capacity.
- 💰 **Lower infrastructure pressure:** Fewer database operations may reduce resource consumption.

> **Interview answer:** Caching stores frequently accessed data in a faster storage layer to reduce repeated database queries, lower latency, and improve application throughput.

# 2. Cache Hit vs Cache Miss

- **Cache Hit:** Requested data is already present in cache. Backend can return it without querying MongoDB.
- **Cache Miss:** Requested data is absent from cache. The backend fetches it from the database and may populate the cache.

```mermaid
flowchart TD
    A["📨 Request: Product 101"] --> B{"🔎 Check Redis"}
    B -->|"Found"| C["🟢 CACHE HIT"]
    C --> D["⚡ Return from Redis"]
    B -->|"Not found"| E["🟠 CACHE MISS"]
    E --> F[("Query MongoDB")]
    F --> G["Save in Redis"]
    G --> H["Return response"]
    classDef hit fill:#dcfce7,stroke:#16a34a,color:#14532d,stroke-width:2px
    classDef miss fill:#ffedd5,stroke:#ea580c,color:#7c2d12,stroke-width:2px
    classDef db fill:#fee2e2,stroke:#dc2626,color:#7f1d1d,stroke-width:2px
    class C,D hit
    class E miss
    class F db
```

### Cache hit ratio

\[
\text{Hit Ratio} = \frac{\text{Cache Hits}}{\text{Total Cache Requests}} \times 100
\]

Example: 800 hits out of 1,000 requests = **80% hit ratio**.

A high hit ratio is desirable, but it must be considered alongside latency and data correctness. A cache that serves stale data is not a good cache.

# 3. Cache-aside / Lazy Loading

The application manages the cache lookup and database fallback.

### Steps
1. Application checks Redis.
2. If data exists, return it.
3. If missing, fetch it from MongoDB.
4. Store fetched data in Redis with an appropriate TTL.
5. Return the result.

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant App as 🟦 Node.js App
    participant Redis as 🟩 Redis
    participant DB as 🟥 MongoDB
    User->>App: GET /products/101
    App->>Redis: GET product:101
    Redis-->>App: Cache MISS
    App->>DB: Find product 101
    DB-->>App: Product data
    App->>Redis: SET product:101 (TTL)
    Redis-->>App: OK
    App-->>User: Product response
```

### Example pseudocode

```js
async function getProduct(productId) {
  const key = `product:${productId}`;

  const cached = await redis.get(key);
  if (cached) return JSON.parse(cached);

  const product = await Product.findById(productId);
  if (!product) return null;

  await redis.set(key, JSON.stringify(product), "EX", 300);
  return product;
}
```

**Advantages:** Simple, application controls the logic, only requested data is cached.

**Disadvantages:** First request after expiration may be slower; cache can become stale if invalidation is missed; popular keys can cause stampedes.

**Use cases:** Product details, profiles, listings, dashboard summaries.

# 4. Read-through Caching

In **read-through**, the application asks the cache layer for data. If data is missing, the cache layer itself loads it from the database and populates the cache.

**Key distinction:**
- Cache-aside: Application handles cache miss and DB fetch.
- Read-through: Cache provider/layer handles cache miss and loading.

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant App as 🟦 Application
    participant Cache as 🟩 Read-through Cache
    participant DB as 🟥 Database
    User->>App: Request product
    App->>Cache: Read product
    alt Cache HIT
        Cache-->>App: Return cached value
    else Cache MISS
        Cache->>DB: Load product
        DB-->>Cache: Product data
        Cache->>Cache: Store product
        Cache-->>App: Return product
    end
    App-->>User: Response
```

**Why use it?**
- Centralizes cache-miss handling.
- Reduces repeated loading logic in application code.
- Useful when the cache abstraction supports database loaders.

**Trade-off:** The cache layer needs a loader/integration. A plain Redis client does not automatically provide native read-through behavior; it may require a library or custom abstraction.

# 5. Write-through Caching

In **write-through**, a write is applied to the cache and the underlying database as part of the write operation. The application generally waits for the required writes to complete before reporting success.

Example: Admin changes a product price from ₹1,000 to ₹1,500.

```mermaid
flowchart TD
    A["👤 Admin updates price"] --> B["🟦 Application"]
    B --> C["🟩 Write-through layer"]
    C --> D["Update Redis"]
    C --> E[("Update MongoDB")]
    D --> F["Required writes complete"]
    E --> F
    F --> G["✅ Return success"]
    classDef app fill:#ede9fe,stroke:#7c3aed,color:#4c1d95,stroke-width:2px
    classDef cache fill:#dcfce7,stroke:#16a34a,color:#14532d,stroke-width:2px
    classDef db fill:#fee2e2,stroke:#dc2626,color:#7f1d1d,stroke-width:2px
    classDef ok fill:#d1fae5,stroke:#059669,color:#064e3b,stroke-width:2px
    class A,B app
    class C,D cache
    class E db
    class F,G ok
```

**Advantages**
- Cache is updated in the write path.
- Reduces chance of serving old cached data after a successful update.
- Useful when recently written data is read frequently.

**Disadvantages**
- Writes can be slower because multiple storage operations are involved.
- Cache/database partial failures need careful handling.
- Updating both systems does not make them one atomic transaction.

**Production note:** Redis and MongoDB do not share one atomic transaction. Define a failure/reconciliation strategy.

# 6. Write-back / Write-behind Caching

In **write-back**, the application first writes to cache and can acknowledge the write before the database is updated. The database update happens later, often asynchronously or in batches.

Example: A gaming platform receives frequent score updates. Instead of writing every update immediately to the database, it can accumulate updates and persist them later.

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant App as 🟦 Application
    participant Redis as 🟩 Cache
    participant Worker as 🟨 Background Worker
    participant DB as 🟥 Database
    User->>App: Update score
    App->>Redis: Write latest score
    Redis-->>App: Acknowledged
    App-->>User: Success response
    Note over Redis,Worker: Persist pending updates later
    Worker->>Redis: Read pending updates
    Worker->>DB: Save updates
    DB-->>Worker: Persisted
    Worker->>Redis: Mark processed update
```

**Advantages:** Fast write acknowledgement, batching, reduced database write pressure.

**Disadvantages / risks:**
- Database may temporarily contain stale data.
- Cache failure before persistence can cause data loss.
- Requires durable pending-update tracking, retries, recovery, and monitoring.

**Use cases:** High-frequency counters, metrics aggregation, gaming scores, workloads where delayed persistence is acceptable.

> ⚠️ Do not use a volatile cache as the only copy of important data. Use durable persistence and a recovery strategy.

# 7. Write-around Caching

In **write-around**, new data is written directly to the database. The cache is not populated by that write operation. A later read can load the data into cache.

```mermaid
flowchart TD
    A["🟦 Application writes"] --> B[("🟥 MongoDB")]
    B --> C["✅ Write complete"]
    D["👤 Later read request"] --> E{"🟩 Check Redis"}
    E -->|"HIT"| F["Return cached data"]
    E -->|"MISS"| G[("Read MongoDB")]
    G --> H["Optionally populate Redis"]
    H --> I["Return data"]
    classDef app fill:#ede9fe,stroke:#7c3aed,color:#4c1d95,stroke-width:2px
    classDef db fill:#fee2e2,stroke:#dc2626,color:#7f1d1d,stroke-width:2px
    classDef cache fill:#dcfce7,stroke:#16a34a,color:#14532d,stroke-width:2px
    class A,C,D app
    class B,G db
    class E,F,H,I cache
```

**Advantages:** Avoids filling cache with data that may never be read; saves cache space for hot data.

**Disadvantages:** First read may miss cache. If an old cache entry exists, it must be invalidated or updated to avoid stale data.

**Use cases:** Historical records, rarely accessed data, write-heavy workloads with comparatively few reads.

# 8. Cache Invalidation

**Cache invalidation** means removing or updating cached data when it is no longer correct.

### Example: stale product price
1. MongoDB has price ₹1,000.
2. Redis also has ₹1,000.
3. Admin updates MongoDB to ₹1,500.
4. Redis still has ₹1,000.
5. Users may receive the old price.

### Common approaches

| Approach | Meaning | Example |
|---|---|---|
| Delete invalidation | Delete old key after DB update | `DEL product:101` |
| Update cache | Write new value to cache | Update price in Redis |
| TTL expiration | Let entry expire | 5-minute TTL |
| Version-based | Use a new version/key after changes | `product:101:v2` |

```mermaid
sequenceDiagram
    autonumber
    actor Admin
    participant App as 🟦 Backend
    participant DB as 🟥 MongoDB
    participant Redis as 🟩 Redis
    Admin->>App: Update price
    App->>DB: Set price to ₹1,500
    DB-->>App: Update successful
    App->>Redis: DEL product:101
    Redis-->>App: Key deleted
    App-->>Admin: Success
    Note over App,Redis: Next read loads fresh DB value
```

Example:

```js
async function updateProductPrice(productId, price) {
  await Product.findByIdAndUpdate(productId, { price });
  await redis.del(`product:${productId}`);
  return { message: "Product updated" };
}
```

**Production note:** If DB update succeeds but Redis invalidation fails, stale data may remain. Consider retries, an outbox/event mechanism, or a TTL safety boundary.

# 9. TTL — Time To Live

**TTL** defines how long a cache entry should remain valid before it expires.

```bash
SET product:101 '{"name":"Laptop","price":1500}' EX 300
```

`EX 300` means 300 seconds (5 minutes).

Illustrative TTL choices:

| Data | Example TTL |
|---|---:|
| Product listing | 5 minutes |
| User profile | 10 minutes |
| Dashboard summary | 1 minute |
| Static configuration | 1 hour |

These are examples, not universal defaults. Choose TTL according to data-change frequency and acceptable staleness.

**Why TTL?**
- Limits how long old values remain cached.
- Expires entries that are no longer useful.
- Helps control memory usage.
- Provides a freshness boundary if explicit invalidation is missed.

> TTL alone does not guarantee immediate consistency. A value can be stale until its TTL expires.

# 10. Cache Eviction: LRU, LFU, FIFO

When cache memory reaches its configured limit, entries may need to be removed. This is called **eviction**.

### LRU — Least Recently Used
Removes the item that has not been accessed for the longest time.

### LFU — Least Frequently Used
Removes the item with the lowest access frequency.

### FIFO — First In, First Out
Removes the item that entered the cache earliest, regardless of how often it was accessed.

```mermaid
flowchart TD
    A["🧠 Cache reaches memory limit"] --> B{"Choose eviction policy"}
    B --> C["🔵 LRU"]
    B --> D["🟣 LFU"]
    B --> E["🟠 FIFO"]
    C --> C1["Remove least recently accessed"]
    D --> D1["Remove least frequently accessed"]
    E --> E1["Remove earliest inserted"]
    classDef main fill:#dbeafe,stroke:#2563eb,color:#1e3a8a,stroke-width:2px
    classDef lru fill:#dbeafe,stroke:#2563eb,color:#1e40af,stroke-width:2px
    classDef lfu fill:#ede9fe,stroke:#7c3aed,color:#4c1d95,stroke-width:2px
    classDef fifo fill:#ffedd5,stroke:#ea580c,color:#7c2d12,stroke-width:2px
    class A,B main
    class C,C1 lru
    class D,D1 lfu
    class E,E1 fifo
```

| Policy | Basis | Key question |
|---|---|---|
| LRU | Recency | When was it last used? |
| LFU | Frequency | How often was it used? |
| FIFO | Insertion order | When was it inserted? |

Redis supports configurable eviction policies. Exact behavior depends on the configured `maxmemory-policy`.

# 11. Cache Stampede

## What is it?

A **cache stampede** happens when a popular key expires and many requests attempt to rebuild the same value simultaneously.

### Scenario
- Product `101` is cached in Redis.
- Its TTL expires.
- 50,000 users request it around the same time.
- All requests see a cache miss.
- All may query MongoDB.
- Database receives a burst of duplicate reads.

```mermaid
flowchart TD
    A["⏰ Popular key expires"] --> B["🟠 Redis MISS"]
    B --> C["👥 Concurrent requests"]
    C --> D["Request 1"]
    C --> E["Request 2"]
    C --> F["Request 3"]
    C --> G["... many more"]
    D --> DB[("🟥 MongoDB")]
    E --> DB
    F --> DB
    G --> DB
    DB --> H["🔥 Database load spike"]
    classDef problem fill:#fee2e2,stroke:#dc2626,color:#7f1d1d,stroke-width:2px
    classDef cache fill:#ffedd5,stroke:#ea580c,color:#7c2d12,stroke-width:2px
    class A,B,C problem
    class D,E,F,G cache
    class DB,H problem
```

## Solutions

### 1. Distributed locking / request coalescing

Allow one request to rebuild the missing cache entry. Other requests wait briefly, retry the cache, or use stale data if safe.

```bash
SET lock:product:101 unique-token NX PX 10000
```

- `NX`: Create only if the lock does not already exist.
- `PX 10000`: Lock expires after 10 seconds.
- `unique-token`: Unique owner token used for safe release.

```mermaid
flowchart TD
    A["👥 Many requests: cache MISS"] --> B["🔐 Try Redis lock"]
    B --> C{"Lock acquired?"}
    C -->|"YES"| D["Re-check cache"]
    D --> E["Fetch MongoDB if still missing"]
    E --> F["Populate Redis"]
    F --> G["Release own lock"]
    C -->|"NO"| H["Wait briefly / retry cache"]
    H --> I["Use newly cached value"]
    classDef start fill:#dbeafe,stroke:#2563eb,color:#1e3a8a,stroke-width:2px
    classDef lock fill:#ede9fe,stroke:#7c3aed,color:#4c1d95,stroke-width:2px
    classDef success fill:#dcfce7,stroke:#16a34a,color:#14532d,stroke-width:2px
    classDef wait fill:#ffedd5,stroke:#ea580c,color:#7c2d12,stroke-width:2px
    class A start
    class B,C lock
    class D,E,F,G,I success
    class H wait
```

**Production details:**
- Re-check cache after acquiring the lock.
- Release only if the stored token matches the owner token.
- Use bounded waits and timeouts.
- Handle lock expiry and database failures.
- A lock reduces duplicate work; it does not guarantee one DB query under every failure condition.

### 2. TTL jitter

Avoid giving many keys exactly the same expiration time.

```js
const ttl = 300 + Math.floor(Math.random() * 60);
```

TTL will be between 300 and 359 seconds.

### 3. Stale-while-revalidate

Serve a previously cached value while refreshing it in the background, when slightly stale data is acceptable.

```mermaid
flowchart TD
    A["Request arrives"] --> B{"Fresh cache?"}
    B -->|"YES"| C["Return fresh value"]
    B -->|"NO, stale value exists"| D["Return stale value"]
    D --> E["Refresh in background"]
    E --> F[("MongoDB")]
    F --> G["Update Redis"]
    classDef fresh fill:#dcfce7,stroke:#16a34a,color:#14532d,stroke-width:2px
    classDef stale fill:#ffedd5,stroke:#ea580c,color:#7c2d12,stroke-width:2px
    classDef db fill:#fee2e2,stroke:#dc2626,color:#7f1d1d,stroke-width:2px
    class C fresh
    class D,E stale
    class F,G db
```

**Interview answer:** "I would use distributed locking or request coalescing so only one request rebuilds a missing popular key. Other requests can wait briefly, retry the cache, or receive stale data if acceptable. I would also use TTL jitter and background refresh."

# 12. Cache Penetration

## What is it?

Cache penetration happens when requests repeatedly ask for data that does not exist in the database.

Example: `GET /api/products/999999`, where the product does not exist.

- Redis: MISS
- MongoDB: Document not found
- Response: 404
- Repeated request: Redis MISS again, MongoDB queried again

```mermaid
flowchart TD
    A["📨 Request: product 999999"] --> B["🟩 Redis"]
    B -->|"MISS"| C[("🟥 MongoDB")]
    C --> D["❌ Document does not exist"]
    D --> E["404 response"]
    E -. "Repeated request" .-> A
    classDef request fill:#dbeafe,stroke:#2563eb,color:#1e3a8a,stroke-width:2px
    classDef cache fill:#dcfce7,stroke:#16a34a,color:#14532d,stroke-width:2px
    classDef db fill:#fee2e2,stroke:#dc2626,color:#7f1d1d,stroke-width:2px
    class A,E request
    class B cache
    class C,D db
```

## Solutions

### 1. Negative caching

Cache the fact that a record does not exist for a short period.

```js
const product = await Product.findById(productId);

if (!product) {
  await redis.set(`product:${productId}`, "NOT_FOUND", "EX", 60);

  return res.status(404).json({
    message: "Product not found"
  });
}
```

On the next request:

```js
const cached = await redis.get(`product:${productId}`);

if (cached === "NOT_FOUND") {
  return res.status(404).json({
    message: "Product not found"
  });
}
```

Now repeated requests can be answered from Redis instead of MongoDB.

**Important:** Use a short TTL. If the product is created later, invalidate its negative cache entry.

### 2. Bloom Filter

A Bloom Filter is a memory-efficient probabilistic data structure used to test whether an item may exist in a set.

It can answer:
- **Definitely not present:** Skip database lookup.
- **Possibly present:** Continue with database lookup.

A standard Bloom Filter can produce false positives, but not false negatives.

```mermaid
flowchart TD
    A["📨 Product ID request"] --> B["🌸 Bloom Filter"]
    B -->|"Definitely absent"| C["Return 404"]
    B -->|"Possibly present"| D[("Query MongoDB")]
    D --> E["Return actual result"]
    classDef start fill:#dbeafe,stroke:#2563eb,color:#1e3a8a,stroke-width:2px
    classDef bloom fill:#f3e8ff,stroke:#9333ea,color:#581c87,stroke-width:2px
    classDef absent fill:#ffedd5,stroke:#ea580c,color:#7c2d12,stroke-width:2px
    classDef db fill:#fee2e2,stroke:#dc2626,color:#7f1d1d,stroke-width:2px
    class A start
    class B bloom
    class C absent
    class D,E db
```

### 3. Input validation

Validate identifiers before querying the database. For example, reject malformed MongoDB ObjectIds before calling `findById()`.

**Interview answer:** "I would validate identifiers, use negative caching for missing records, and consider a Bloom Filter when lookup volume is very high."

# 13. Cache Avalanche

## What is it?

A cache avalanche occurs when many cache entries expire around the same time, or a cache outage causes a large amount of traffic to fall back to the database.

Example:
- Redis contains 100,000 product keys.
- Many keys have the same TTL of 300 seconds.
- They expire around the same time.
- Requests miss the cache and hit MongoDB.
- Database load suddenly spikes.

```mermaid
flowchart TD
    A["⏰ Many keys expire together"] --> B["🟠 Large number of cache misses"]
    B --> C["👥 Requests reach backend"]
    C --> D[("🟥 MongoDB")]
    D --> E["🔥 Sudden database load"]
    classDef problem fill:#fee2e2,stroke:#dc2626,color:#7f1d1d,stroke-width:2px
    classDef cache fill:#ffedd5,stroke:#ea580c,color:#7c2d12,stroke-width:2px
    class A,B,C problem
    class D,E problem
```

## Solutions

### 1. TTL jitter

```js
const baseTTL = 300;
const randomTTL = Math.floor(Math.random() * 120);
const ttl = baseTTL + randomTTL;
```

### 2. Cache warming

Load frequently requested data into Redis before a known traffic spike. Example: Before a sale begins, a background job loads popular products.

### 3. Staggered expiration

Spread refreshes across time instead of assigning identical expiration times to large groups of keys.

### 4. Graceful degradation and controlled fallback

If Redis is unavailable:
- Use database connection limits and request timeouts.
- Apply rate limiting or load shedding.
- Serve stale data if safe and available.
- Prioritize critical requests.
- Monitor database saturation.

**Interview answer:** "I would use randomized TTLs, cache warming, staggered refreshes, and controlled database fallback to avoid a sudden load spike."

# 14. Local Cache vs Distributed Cache

## Local Cache

Stored inside an individual application's memory.

```js
const cache = new Map();

cache.set("product:101", {
  name: "Laptop",
  price: 1500
});
```

Each Node.js process has its own memory.

## Distributed Cache

A shared cache service accessible by multiple application instances. Example: Redis.

```mermaid
flowchart TB
    subgraph LOCAL["🔵 Local Cache"]
        U1["Users"] --> LB1["Load Balancer"]
        LB1 --> A1["Node Instance 1"]
        LB1 --> A2["Node Instance 2"]
        A1 --> M1[("Memory Cache 1")]
        A2 --> M2[("Memory Cache 2")]
    end
    subgraph DIST["🟢 Distributed Cache"]
        U2["Users"] --> LB2["Load Balancer"]
        LB2 --> B1["Node Instance 1"]
        LB2 --> B2["Node Instance 2"]
        B1 --> R[("Shared Redis")]
        B2 --> R
    end
    classDef local fill:#dbeafe,stroke:#2563eb,color:#1e3a8a,stroke-width:2px
    classDef dist fill:#dcfce7,stroke:#16a34a,color:#14532d,stroke-width:2px
    class A1,A2,M1,M2,U1,LB1 local
    class B1,B2,R,U2,LB2 dist
```

| Feature | Local Cache | Distributed Cache |
|---|---|---|
| Storage | Application memory | Shared cache service |
| Access | Very fast, no network hop | Network request |
| Sharing | Usually not shared between processes | Shared by connected instances |
| Consistency | Instances may hold different values | Shared cache state |
| Example | Node.js `Map` | Redis |

**Why Redis with multiple Node.js instances?** All instances can read and update a shared cache instead of maintaining separate copies that may differ.

# 15. Redis Caching Architecture

Redis is an in-memory data store commonly used as a distributed cache.

```mermaid
flowchart TD
    U["👤 Client / Browser"] --> LB["🌐 Load Balancer"]
    LB --> A1["🟦 Node.js Instance 1"]
    LB --> A2["🟦 Node.js Instance 2"]
    LB --> A3["🟦 Node.js Instance 3"]
    A1 --> R[("🟩 Redis Distributed Cache")]
    A2 --> R
    A3 --> R
    R -->|"Cache MISS"| DB[("🟥 MongoDB Primary Database")]
    DB --> R
    classDef user fill:#dbeafe,stroke:#2563eb,color:#1e3a8a,stroke-width:2px
    classDef app fill:#ede9fe,stroke:#7c3aed,color:#4c1d95,stroke-width:2px
    classDef cache fill:#dcfce7,stroke:#16a34a,color:#14532d,stroke-width:2px
    classDef db fill:#fee2e2,stroke:#dc2626,color:#7f1d1d,stroke-width:2px
    class U,LB user
    class A1,A2,A3 app
    class R cache
    class DB db
```

### Typical request flow
1. Client sends request.
2. Load balancer routes it to a backend instance.
3. Backend checks Redis.
4. Cache HIT: return cached data.
5. Cache MISS: fetch from MongoDB.
6. Store result in Redis with suitable TTL.
7. Return response.

### What should we monitor?
- Cache hit ratio and miss rate
- Redis latency and availability
- Redis memory usage
- Evictions and expired keys
- Database query volume
- API p50, p95, and p99 latency
- Redis connection errors

# 16. Interview Scenarios

## Scenario 1: 50,000 requests hit MongoDB after one key expires

**Likely problem:** Cache stampede.

**Approach:**
1. Use distributed lock or request coalescing.
2. Let one request rebuild the cache entry.
3. Other requests wait briefly, retry, or use stale data if safe.
4. Add TTL jitter and monitoring.

## Scenario 2: Users repeatedly request a non-existing product

**Likely problem:** Cache penetration.

**Approach:** Validate ID, negative-cache `NOT_FOUND` with short TTL, consider Bloom Filter for high-volume existence checks.

## Scenario 3: 100,000 keys expire together

**Likely problem:** Cache avalanche.

**Approach:** TTL jitter, cache warming, staggered refreshes, controlled database fallback.

## Scenario 4: Redis becomes unavailable

**Likely problem:** Cache outage / database fallback overload.

**Approach:** Timeouts, connection limits, rate limiting, load shedding, safe stale fallback, monitoring, and gradual cache warming after recovery.

## Scenario 5: MongoDB price changes but Redis has old value

**Likely problem:** Stale cache.

**Approach:** Update DB, invalidate/update cache, retry invalidation reliably, and use TTL as an additional safety boundary.

---

## Quick Revision Table

| Concept | One-line meaning |
|---|---|
| Caching | Store frequently used data in faster storage |
| Cache Hit | Requested data exists in cache |
| Cache Miss | Requested data is absent from cache |
| Cache-aside | Application manages cache and DB fallback |
| Read-through | Cache layer loads data on a miss |
| Write-through | Cache and DB updated in write path |
| Write-back | Cache first, DB later |
| Write-around | Write to DB, skip cache population |
| Invalidation | Remove or refresh stale cached data |
| TTL | How long a cache entry remains valid |
| LRU | Evict least recently used |
| LFU | Evict least frequently used |
| FIFO | Evict earliest inserted |
| Stampede | Many requests rebuild the same expired key |
| Penetration | Repeated requests for non-existing data |
| Avalanche | Many keys expire together or cache outage causes miss storm |
| Local Cache | Cache inside one application process |
| Distributed Cache | Shared cache across application instances |

## Important Interview Distinctions

### Stampede vs Penetration vs Avalanche

| Problem | Main trigger | Common protection |
|---|---|---|
| Stampede | One popular key expires under concurrent traffic | Locking, request coalescing |
| Penetration | Requested record does not exist | Negative caching, Bloom Filter |
| Avalanche | Many keys expire together or cache outage | TTL jitter, warming, fallback controls |

### Cache-aside vs Read-through

| Cache-aside | Read-through |
|---|---|
| Application handles miss | Cache layer handles miss |
| Application fetches DB data | Cache layer loads DB data |
| Common in custom Redis code | Requires cache loader/abstraction |

### Write-through vs Write-back vs Write-around

| Strategy | Write path | Main trade-off |
|---|---|---|
| Write-through | Cache + DB | More write latency |
| Write-back | Cache first, DB later | Durability and recovery complexity |
| Write-around | DB only | First read may miss cache |

---

## 🎯 Final Learning Checklist

- [ ] Understand caching and its benefits
- [ ] Explain Cache Hit and Cache Miss
- [ ] Explain Cache-aside / Lazy Loading
- [ ] Differentiate Read-through and Write-through
- [ ] Explain Write-back / Write-behind
- [ ] Explain Write-around
- [ ] Understand Cache Invalidation
- [ ] Understand TTL
- [ ] Differentiate LRU, LFU, and FIFO
- [ ] Explain Cache Stampede and its solutions
- [ ] Explain Cache Penetration and its solutions
- [ ] Explain Cache Avalanche and its solutions
- [ ] Differentiate Local and Distributed Cache
- [ ] Explain Redis caching architecture
- [ ] Answer the 50,000 concurrent requests scenario

## 🧠 Final Takeaway

Caching is not just about storing data in Redis. A production-ready caching design must also handle:

- **Performance:** How quickly can we serve data?
- **Consistency:** Can users receive stale data?
- **Scalability:** Can the cache handle growing traffic?
- **Reliability:** What happens when Redis is unavailable?
- **Memory management:** Which entries should expire or be evicted?
- **Failure handling:** How do we protect the database during cache failures?

> **Backend Engineering Mindset:** A good caching system makes normal requests faster and prevents cache failures from taking down the database.

---

**Chapter:** 01 — Caching Strategies  
**Stack:** Node.js · Redis · MongoDB · System Design  
**Focus:** Backend Engineering & Interview Preparation
