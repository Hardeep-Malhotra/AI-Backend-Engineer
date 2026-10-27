<div align="center">

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:dc382d,100:7a1712&height=230&section=header&text=Redis%20Learning%20Journey&fontSize=48&fontColor=ffffff&animation=fadeIn&fontAlignY=38&desc=Data%20Structures%20%E2%80%A2%20Caching%20%E2%80%A2%20Streams%20%E2%80%A2%20Locks%20%E2%80%A2%20Production&descAlignY=58&descSize=18" alt="Redis Learning Journey banner" width="100%"/>

<img src="https://skillicons.dev/icons?i=redis,nodejs,express,js,docker,git,github&theme=dark" alt="tech icons"/>

<br/><br/>

![Redis](https://img.shields.io/badge/Redis-Hands--On-DC382D?style=for-the-badge&logo=redis&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-node--redis-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![BullMQ](https://img.shields.io/badge/BullMQ-Job%20Queues-orange?style=for-the-badge)
![Goal](https://img.shields.io/badge/Goal-AI%20Backend%20Engineer-blueviolet?style=for-the-badge)

### ⚡ My complete Redis notes — practicals, theory, diagrams and roadmap

**Author:** Hardeep Singh &nbsp;|&nbsp; **MERN Developer → AI Backend Engineer**

</div>

---

## 📑 Table of Contents

1. [What is Redis?](#1--what-is-redis)
2. [Learning Roadmap (Visual)](#2--learning-roadmap-visual)
3. [Practice Projects (Folder Map)](#3--practice-projects-folder-map)
4. [Redis + Node.js Setup](#4--redis--nodejs-setup)
5. [Strings & Keys (TTL)](#5--strings--keys-ttl)
6. [Hashes](#6--hashes)
7. [Lists](#7--lists)
8. [Sets](#8--sets)
9. [Sorted Sets](#9--sorted-sets)
10. [Geospatial](#10--geospatial)
11. [Caching Strategies](#11--caching-strategies)
12. [Rate Limiting](#12--rate-limiting)
13. [Pub/Sub](#13--pubsub)
14. [Streams](#14--streams)
15. [BullMQ Job Queues](#15--bullmq-job-queues)
16. [Atomicity: Transactions vs Lua](#16--atomicity-transactions-vs-lua)
17. [Distributed Locks](#17--distributed-locks)
18. [Production & Reliability](#18--production--reliability)
19. [Security: Auth, ACLs, Network](#19--security-auth-acls-network)
20. [Progress Tracker](#-progress-tracker)
21. [Command Cheat Sheet](#-command-cheat-sheet)
22. [Interview Questions](#-interview-questions)
23. [What Next?](#-what-next)

---

## 1. ⚡ What is Redis?

> **Redis (Remote Dictionary Server) is an in-memory data store. It keeps data in RAM, so reads and writes are extremely fast. It is used as a cache, database, message broker and queue.**

### 🧠 Easy Analogy — Desk vs Cupboard

- **RAM (Redis)** = the books on your **desk**. You grab them instantly.
- **Disk (normal database)** = the books in a **cupboard**. You must walk and search.

Redis keeps your most-used data on the desk.

```mermaid
graph LR
    U[👤 User] --> A[🟢 Node.js / Express API]
    A -- "1️⃣ check cache" --> R[(⚡ Redis<br/>in-memory)]
    A -- "2️⃣ if miss" --> D[(🍃 MongoDB / SQL)]
    D -- "3️⃣ data" --> A
    A -- "4️⃣ save in cache" --> R
```

### 🌟 Why developers love Redis

| Feature | Meaning |
|---|---|
| ⚡ **Very fast** | Data lives in memory |
| 🧱 **Rich data types** | Strings, Hashes, Lists, Sets, Sorted Sets, Streams, Geo |
| ⏱️ **TTL / Expiry** | Keys can delete themselves automatically |
| 🔒 **Atomic operations** | Commands run one by one, no mixing |
| 📡 **Messaging** | Pub/Sub and Streams |
| 💾 **Persistence** | Optional save to disk (RDB / AOF) |
| 🌐 **Scaling** | Replication, Sentinel, Cluster |

### 🧰 Common use cases

| Use case | Redis feature |
|---|---|
| Cache API responses | Strings / Hashes + TTL |
| Session storage | Hashes / Strings |
| Leaderboard | Sorted Sets |
| Rate limiting | `INCR` + `EXPIRE` |
| Real-time notifications | Pub/Sub |
| Reliable event processing | Streams + Consumer Groups |
| Background jobs | BullMQ |
| Nearby search | Geospatial |
| Distributed lock | `SET NX PX` |

---

## 2. 🗺️ Learning Roadmap (Visual)

```mermaid
graph TD
    S([🚀 Start]) --> F1[📘 Fundamentals<br/>Strings, Keys, TTL]
    F1 --> F2[🧱 Data Structures<br/>Hashes · Lists · Sets · Sorted Sets · Geo]
    F2 --> F3[⚡ Caching<br/>Cache-aside, TTL, invalidation]
    F3 --> F4[🚦 Rate Limiting<br/>Fixed window, INCR + EXPIRE]
    F4 --> F5[📡 Pub/Sub<br/>Real-time messaging]
    F5 --> F6[🌊 Streams<br/>Consumer Groups, XACK, XAUTOCLAIM]
    F6 --> F7[📬 BullMQ<br/>Background jobs]
    F7 --> F8[🔒 Atomicity & Locks<br/>WATCH/MULTI/EXEC, Lua, SET NX PX]
    F8 --> F9[🏭 Production<br/>RDB/AOF, Replication, Sentinel, Cluster]
    F9 --> F10[🔐 Security<br/>Auth, ACLs, TLS]
    F10 --> F11[🏎️ Performance<br/>Pipelining, Eviction, SLOWLOG]
    F11 --> E([🏆 Production-ready Redis])

    classDef done fill:#16a34a,stroke:#14532d,color:#fff;
    classDef theory fill:#f59e0b,stroke:#92400e,color:#000;
    classDef todo fill:#64748b,stroke:#1e293b,color:#fff;
    class F1,F2,F3,F4,F5,F6,F7,F8 done;
    class F9,F10 theory;
    class F11 todo;
```

**Legend:** 🟩 Practical done &nbsp; 🟧 Theory done, hands-on lab pending &nbsp; ⬜ Still to do

### 🧭 Three levels

```mermaid
graph LR
    A[🟢 Level 1<br/>Beginner<br/>Types + TTL] --> B[🟡 Level 2<br/>Intermediate<br/>Caching, Streams, Locks]
    B --> C[🔴 Level 3<br/>Production<br/>HA, Backup, Security, Tuning]
```

---

## 3. 📂 Practice Projects (Folder Map)

All my hands-on practice lives in one folder, one small project per topic.

```
ai-backend-engineer/
└── redis/
    ├── 📁 node-redis-strings         # Strings, keys, TTL
    ├── 📁 node-redis-hashes          # Objects / sessions
    ├── 📁 node-redis-lists           # Queues, stacks
    ├── 📁 node-redis-sets            # Unique items, membership
    ├── 📁 node-redis-sorted-sets     # Leaderboards, ranking
    ├── 📁 node-redis-geospatial      # Location search
    ├── 📁 node-redis-pubsub          # Real-time messaging
    ├── 📁 node-redis-streams         # Consumer groups, ACK, claim
    ├── 📁 redis-product-cache        # Cache-aside pattern
    ├── 📁 redis-rate-limiter         # Request limiting
    ├── 📁 redis-bullmq-demo          # Background job queue
    └── 📁 redis-atomicity-locks      # Transactions, Lua, locks
```

| Folder | Topic | What I practiced |
|---|---|---|
| `node-redis-strings` | Strings | `SET`, `GET`, `INCR`, `EXPIRE`, `TTL` |
| `node-redis-hashes` | Hashes | `HSET`, `HGET`, `HGETALL` |
| `node-redis-lists` | Lists | `LPUSH`, `RPOP`, `LRANGE` |
| `node-redis-sets` | Sets | `SADD`, `SISMEMBER` |
| `node-redis-sorted-sets` | Sorted Sets | `ZADD`, `ZRANGE`, `ZREVRANGE` |
| `node-redis-geospatial` | Geo | Location commands |
| `node-redis-pubsub` | Pub/Sub | `PUBLISH`, `SUBSCRIBE` |
| `node-redis-streams` | Streams | `XADD`, `XREADGROUP`, `XACK`, `XPENDING`, `XAUTOCLAIM`, `XTRIM` |
| `redis-product-cache` | Caching | Cache-aside, TTL |
| `redis-rate-limiter` | Rate limiting | Counter + expiry |
| `redis-bullmq-demo` | Queues | BullMQ producer / worker |
| `redis-atomicity-locks` | Atomicity | `WATCH/MULTI/EXEC`, Lua, `SET NX PX`, safe release |

---

## 4. 🔌 Redis + Node.js Setup

### Run Redis (Docker — easiest on Windows)

```bash
docker run -d --name my-redis -p 6379:6379 redis
docker exec -it my-redis redis-cli
```

### Connect from Node.js

```bash
npm install redis
```

```js
import { createClient } from "redis";

const client = createClient({ url: "redis://localhost:6379" });

client.on("error", (err) => console.error("Redis error:", err));

await client.connect();
console.log(await client.ping()); // PONG
```

```mermaid
sequenceDiagram
    participant App as Node.js App
    participant R as Redis Server
    App->>R: connect()
    App->>R: SET name "Hardeep"
    R-->>App: OK
    App->>R: GET name
    R-->>App: "Hardeep"
```

---

## 5. 🔤 Strings & Keys (TTL)

**String** is the simplest type: one key → one value (text, number, JSON string).

```js
await client.set("user:1:name", "Hardeep");
await client.get("user:1:name");

await client.set("otp:9876", "123456", { EX: 60 }); // expires in 60 seconds
await client.ttl("otp:9876");                       // seconds left

await client.incr("page:views");                    // atomic counter
```

```
 KEY               VALUE
 ─────────────     ─────────────
 user:1:name   →   "Hardeep"
 otp:9876      →   "123456"   ⏳ (60s)
 page:views    →   "42"
```

> 💡 **Key naming tip:** use colons for structure → `app:entity:id:field`

---

## 6. 🗃️ Hashes

A **hash** is like a small JavaScript object: one key with many fields.

```js
await client.hSet("user:1", { name: "Hardeep", city: "Yamuna Nagar", role: "student" });
await client.hGet("user:1", "name");
await client.hGetAll("user:1");
```

```
 user:1  ──►  { name: "Hardeep", city: "Yamuna Nagar", role: "student" }
```

**Best for:** user profiles, sessions, product details.

---

## 7. 📜 Lists

A **list** is an ordered collection. Push and pop from both ends.

```js
await client.lPush("tasks", "task-1");
await client.lPush("tasks", "task-2");
await client.rPop("tasks");              // gets "task-1" (oldest)
await client.lRange("tasks", 0, -1);
```

```
 LPUSH →  [ task-2 | task-1 ]  ← RPOP
          newest         oldest
```

**Best for:** simple queues, recent activity feeds, undo history.

---

## 8. 🎯 Sets

A **set** stores **unique** values, with no order.

```js
await client.sAdd("tags:post1", ["redis", "node", "redis"]); // "redis" saved once
await client.sIsMember("tags:post1", "node");                // true
await client.sMembers("tags:post1");
```

**Best for:** unique visitors, tags, "who liked this", mutual friends (`SINTER`).

---

## 9. 🏆 Sorted Sets

A **sorted set** stores unique members, each with a **score**. Redis keeps them sorted by score.

```js
await client.zAdd("leaderboard", [
  { score: 120, value: "Amit" },
  { score: 340, value: "Hardeep" },
  { score: 210, value: "Riya" },
]);

await client.zRange("leaderboard", 0, -1, { REV: true }); // top to bottom
```

```
 🥇 Hardeep  340
 🥈 Riya     210
 🥉 Amit     120
```

**Best for:** leaderboards, ranking, priority queues, time-based sorting.

---

## 10. 📍 Geospatial

Store locations (longitude, latitude) and search by distance.

```js
await client.geoAdd("shops", { longitude: 77.28, latitude: 30.13, member: "Shop-A" });
await client.geoDist("shops", "Shop-A", "Shop-B", "km");
```

**Best for:** nearby shops, delivery radius, "find within 5 km".

---

## 11. 🧊 Caching Strategies

### Cache-aside pattern (used in `redis-product-cache`)

```mermaid
flowchart TD
    A[📥 Request: GET /products/1] --> B{Key in Redis?}
    B -- "✅ HIT" --> C[⚡ Return cached data]
    B -- "❌ MISS" --> D[🍃 Read from database]
    D --> E[💾 Save in Redis with TTL]
    E --> F[📤 Return data]
```

```js
async function getProduct(id) {
  const key = `product:${id}`;

  const cached = await client.get(key);
  if (cached) return JSON.parse(cached);           // HIT

  const product = await db.findProduct(id);        // MISS → database
  await client.set(key, JSON.stringify(product), { EX: 300 });
  return product;
}
```

### Key caching concepts

| Concept | Meaning |
|---|---|
| **Cache hit / miss** | Found in cache / not found |
| **TTL** | Cache auto-expires after some time |
| **Invalidation** | Delete or update cache when the data changes |
| **Stale cache** | Cache has old data |

### ⚠️ Three classic cache problems

| Problem | What happens | Common fix |
|---|---|---|
| 🐘 **Cache stampede** | A hot key expires and many requests hit the database together | Lock per key, request coalescing, TTL jitter |
| 🚫 **Cache penetration** | Requests for data that does not exist always reach the database | Cache "not found" results briefly, validate input |
| 🏔️ **Cache avalanche** | Many keys expire at the same time | Add random jitter to TTLs |

---

## 12. 🚦 Rate Limiting

Limit how many requests a user can make in a time window (used in `redis-rate-limiter`).

### Fixed window with `INCR` + `EXPIRE`

```mermaid
flowchart TD
    A[📥 Request from IP] --> B[INCR rate:IP]
    B --> C{First request<br/>count = 1?}
    C -- Yes --> D[EXPIRE key 60s]
    C -- No --> E
    D --> E{count > limit?}
    E -- Yes --> F[🛑 429 Too Many Requests]
    E -- No --> G[✅ Allow request]
```

```js
export async function rateLimiter(req, res, next) {
  const key = `rate:${req.ip}`;
  const count = await client.incr(key);

  if (count === 1) await client.expire(key, 60);   // 60-second window

  if (count > 5) {
    return res.status(429).json({ message: "Too many requests" });
  }
  next();
}
```

### Algorithm comparison

| Algorithm | Idea | Note |
|---|---|---|
| **Fixed window** | Count per fixed time block | Simple; bursts possible at window edges |
| **Sliding window** | Count over the last N seconds | More accurate, more work |
| **Token bucket** | Tokens refill over time | Allows controlled bursts |

> 💡 For multi-server apps, keep the counter in Redis so **all servers share the same count**. For stricter safety, make "increment + set expiry" atomic with a Lua script.

---

## 13. 📡 Pub/Sub

**Publish/Subscribe** is a live broadcast. Publishers send to a channel; all current subscribers receive it.

```mermaid
graph LR
    P[📢 Publisher] -- "PUBLISH news 'Hello'" --> CH((Channel: news))
    CH --> S1[👂 Subscriber 1]
    CH --> S2[👂 Subscriber 2]
    CH --> S3[👂 Subscriber 3]
```

```js
const subscriber = client.duplicate();   // subscribers need their own connection
await subscriber.connect();

await subscriber.subscribe("news", (message) => {
  console.log("Received:", message);
});

await client.publish("news", "Hello everyone!");
```

> 📻 **Analogy:** Pub/Sub is a **radio**. If you are not tuned in when the song plays, you miss it.

### Pub/Sub vs Streams

| Feature | Pub/Sub | Streams |
|---|---|---|
| Message stored? | ❌ No (fire-and-forget) | ✅ Yes |
| Offline consumer gets old messages? | ❌ No | ✅ Yes |
| Consumer groups | ❌ | ✅ |
| Acknowledgement | ❌ | ✅ `XACK` |
| Best for | Live notifications | Reliable event processing |

---

## 14. 🌊 Streams

A **Stream** is an append-only log of messages. Messages are stored, so consumers can read later and acknowledge them.

```mermaid
graph LR
    P1[Producer] -- XADD --> S[(🌊 Stream<br/>orders)]
    S --> G{{Consumer Group}}
    G --> C1[Worker 1]
    G --> C2[Worker 2]
    C1 -- XACK --> S
    C2 -- XACK --> S
```

### Message life cycle

```mermaid
stateDiagram-v2
    [*] --> Added: XADD
    Added --> Delivered: XREADGROUP
    Delivered --> Acknowledged: XACK ✅
    Delivered --> Pending: worker crashes / no ACK
    Pending --> Delivered: XAUTOCLAIM (another worker takes over)
    Acknowledged --> [*]
```

### Commands I practiced

| Command | Purpose |
|---|---|
| `XADD` | Add message |
| `XREAD` | Read messages |
| `XGROUP CREATE` | Create consumer group |
| `XREADGROUP` | Read as a consumer in a group |
| `XACK` | Confirm message processed |
| `XPENDING` | See delivered-but-unacknowledged messages |
| `XAUTOCLAIM` | Take over stuck messages from dead consumers |
| `XTRIM` | Limit stream size |

```js
await client.xAdd("orders", "*", { orderId: "101", item: "book" });

await client.xGroupCreate("orders", "workers", "0", { MKSTREAM: true });

const result = await client.xReadGroup("workers", "worker-1",
  { key: "orders", id: ">" }, { COUNT: 5, BLOCK: 2000 });

await client.xAck("orders", "workers", messageId);
```

---

## 15. 📬 BullMQ Job Queues

**BullMQ** is a Node.js queue library that uses Redis to run background jobs (emails, reports, AI tasks).

```mermaid
graph LR
    API[🟢 API Server] -- "queue.add()" --> Q[(📬 Redis Queue)]
    Q --> W1[⚙️ Worker 1]
    Q --> W2[⚙️ Worker 2]
    W1 --> R[✅ Job completed / ❌ failed + retry]
```

```js
import { Queue, Worker } from "bullmq";

const connection = { host: "localhost", port: 6379 };

const emailQueue = new Queue("emails", { connection });
await emailQueue.add("welcome", { to: "student@example.com" });

new Worker("emails", async (job) => {
  console.log("Sending email to", job.data.to);
}, { connection });
```

**Why use it?** The API replies instantly, and heavy work runs in the background with retries.

---

## 16. 🧪 Atomicity: Transactions vs Lua

### The problem: Race condition

Two buyers purchase the **last** product at the same time:

```
 Stock = 1
 Buyer A: reads 1  ──┐
 Buyer B: reads 1  ──┼──►  both decrement  →  Stock = -1  💥 (oversold)
```

> `DECR` is atomic, but it does **not** know the business rule "stock must not go below 0". You need check + decrement together.

### Option A — `WATCH` / `MULTI` / `EXEC`

```mermaid
flowchart LR
    W[WATCH stock] --> R[GET stock] --> M[MULTI] --> D[DECR stock] --> E{EXEC}
    E -- "key unchanged ✅" --> OK[Committed]
    E -- "key changed ❌" --> RT[Aborted → app retries]
```

### Option B — Lua script

```lua
-- KEYS[1] = stock key
local stock = tonumber(redis.call("GET", KEYS[1]))
if stock and stock > 0 then
  redis.call("DECR", KEYS[1])
  return 1   -- purchase allowed
end
return 0     -- sold out
```

### Comparison

| | Transactions (`WATCH`) | Lua Script |
|---|---|---|
| Mechanism | Optimistic locking | Server-side atomic script |
| Conflict handling | Aborts, app retries | Logic runs atomically |
| Round trips | More | Fewer |
| Best for | Detect concurrent changes | Compact "check + update" logic |

### ⚠️ Rollback limitations (important!)

- Redis transactions **do not** auto-rollback like SQL.
- If one queued command fails at runtime, the others may still run.
- A Lua script is atomic, but if it errors **after** writing, earlier writes are **not** undone.
- Long Lua scripts block Redis — keep them short.
- If the connection drops after `EXEC`, the result may be unknown. Blind retry can duplicate side effects.

---

## 17. 🔒 Distributed Locks

A lock makes sure **only one worker** touches a shared resource at a time.

### Acquire

```
SET lock:order:101 <unique-token> NX PX 10000
```

| Part | Meaning |
|---|---|
| `NX` | Set only if the key does **not** exist |
| `PX 10000` | Auto-expire in 10 seconds (no stuck locks) |
| `<unique-token>` | Identifies the owner (for safe release) |

### Safe release (token-checked, atomic via Lua)

```lua
if redis.call("GET", KEYS[1]) == ARGV[1] then
  return redis.call("DEL", KEYS[1])
else
  return 0
end
```

> ❌ **Never** do a plain `DEL lock_key`. You may delete **someone else's** lock.

### 🧟 Stale owner problem

```mermaid
sequenceDiagram
    participant A as Server A
    participant R as Redis
    participant B as Server B
    participant X as Resource
    A->>R: SET lock NX PX 2000 ✅
    Note over A: Task is slow (5s)...
    R-->>R: ⏳ Lock expires after 2s
    B->>R: SET lock NX PX 2000 ✅
    B->>X: write (token 2) ✅
    A->>X: write (token 1) ❌ REJECTED (stale)
```

### 🎫 Fencing tokens

- A **fencing token** is an ever-increasing number given with each lock.
- The **resource** remembers the highest token it accepted and **rejects older ones**.
- A random UUID is **not** a fencing token — order matters.
- It only works if the **resource itself validates** the token.

### Edge cases table

| Scenario | Risk | Protection |
|---|---|---|
| Owner crashes | Lock stuck | Expiry (`PX`) |
| Lock expires, old task still running | Stale writes | Fencing token + resource validation |
| Old owner calls `DEL` | Deletes new owner's lock | Token-checked Lua release |
| Many workers retry together | Retry storm | Exponential backoff + jitter |
| Redis failover | Lock guarantees may weaken | Careful design for the deployment |

---

## 18. 🏭 Production & Reliability

### 💾 Persistence: RDB vs AOF

Redis keeps data in RAM. Persistence saves it to disk so data survives restarts.

| Feature | 📸 RDB (Snapshot) | 📝 AOF (Append Only File) |
|---|---|---|
| Saves | Point-in-time snapshots | Log of every write |
| File size | Compact | Usually larger |
| Restore speed | Faster | Can be slower |
| Data loss risk | Changes since last snapshot | Depends on `appendfsync` |
| Best for | Backups, fast recovery | Better durability |

**`appendfsync` options:** `always` (safest, slowest) · `everysec` (balanced, common) · `no` (OS decides, riskiest)

### 🔁 Replication, Sentinel, Cluster

```mermaid
graph TD
    subgraph REP["1️⃣ Replication"]
        P1[👑 Primary] -- async copy --> R1[📋 Replica]
    end
    subgraph SEN["2️⃣ Sentinel (High Availability)"]
        SE{{👀 Sentinels}} -. monitor .-> P2[👑 Primary]
        SE -. monitor .-> R2[📋 Replica]
        SE -- "primary down → promote" --> R2
    end
    subgraph CLU["3️⃣ Cluster (Sharding)"]
        N1[👑 Primary A<br/>slots 0–5460]
        N2[👑 Primary B<br/>slots 5461–10922]
        N3[👑 Primary C<br/>slots 10923–16383]
    end
```

| Feature | Purpose | Key point |
|---|---|---|
| **Replication** | Copy data to other nodes | Asynchronous by default → recent writes can be lost on failover. **Not a backup.** |
| **Sentinel** | Monitor + automatic failover | Does **not** shard data. Use multiple Sentinels. |
| **Cluster** | Shard data across primaries | 16,384 hash slots. Client must handle `MOVED` / `ASK`. |

**When to use what?**

| Need | Choice |
|---|---|
| Extra copy / read scaling | Replication |
| Auto-promote a replica if primary fails | Sentinel |
| Data too big for one server | Cluster |
| Recover from deletion / corruption | Independent backups |

### 🛟 Failover, Backups & Recovery

| Term | Meaning |
|---|---|
| **Failover** | Promote another node so service continues |
| **Backup** | Independent copy used to restore data |
| **RPO** (Recovery Point Objective) | How much recent data loss is acceptable |
| **RTO** (Recovery Time Objective) | How fast service must be restored |

**Production checklist**

- [ ] Configure a persistence policy (RDB / AOF)
- [ ] Automate backups and set retention
- [ ] Store backups **away from** the Redis server
- [ ] **Test restores** regularly
- [ ] Monitor replication lag, disk usage, failed backups

---

## 19. 🔐 Security: Auth, ACLs, Network

> An exposed Redis without authentication lets anyone read, change or delete your data.

```mermaid
graph TD
    I[🌍 Internet] -. ❌ blocked .-> R[(⚡ Redis)]
    APP[🟢 App Server<br/>trusted] -- "🔑 password / ACL user + TLS" --> R
    subgraph PN["🏠 Private Network"]
        APP
        R
    end
```

| Layer | What to do |
|---|---|
| 🔑 **Authentication** | Set strong credentials |
| 👤 **ACLs** | Create users with **least privilege** (limit commands and key patterns) |
| 🌐 **Network** | Keep Redis on a private network; use firewall; do not expose publicly |
| 🔒 **TLS** | Encrypt traffic on untrusted networks |
| 🗝️ **Secrets** | Keep passwords in env vars / secret manager — never in Git |
| ⚙️ **`bind` / `protected-mode`** | Control listening interfaces; helpful but **not** a replacement for firewall + auth |

**ACL idea (example):**

| User | Allowed |
|---|---|
| `app_reader` | Only read commands |
| `app_writer` | Needed read / write commands |
| `admin` | Administrative commands |

> ⚠️ Do not set `bind 0.0.0.0` on a learning machine unless you understand the exposure.

---

## ✅ Progress Tracker

| # | Topic | Practical | Theory | Status |
|---|---|:---:|:---:|---|
| 1 | Strings, keys, TTL | ✅ | ✅ | Done |
| 2 | Hashes | ✅ | ✅ | Done |
| 3 | Lists | ✅ | ✅ | Done |
| 4 | Sets | ✅ | ✅ | Done |
| 5 | Sorted Sets | ✅ | ✅ | Done |
| 6 | Geospatial | ✅ | ✅ | Done |
| 7 | Caching (cache-aside) | ✅ | ✅ | Done |
| 8 | Rate limiting | ✅ | ✅ | Done |
| 9 | Pub/Sub | ✅ | ✅ | Done |
| 10 | Streams + Consumer Groups | ✅ | ✅ | Done |
| 11 | BullMQ | ✅ | ✅ | Done |
| 12 | Transactions vs Lua | ✅ | ✅ | Done |
| 13 | Distributed locks + safe release | ✅ | ✅ | Done |
| 14 | Fencing tokens | — | ✅ | Theory done |
| 15 | RDB vs AOF | 🟡 | ✅ | Lab pending |
| 16 | Replication / Sentinel / Cluster | 🟡 | ✅ | Lab pending |
| 17 | Backup & Restore | 🟡 | ✅ | Lab pending |
| 18 | Auth, ACLs, TLS | 🟡 | ✅ | Lab pending |
| 19 | Performance (pipelining, eviction, SLOWLOG) | ⬜ | ⬜ | To do |

```
Core (practical):     ████████████████████░░░░  done
Production (theory):  ████████████████████░░░░  done, labs pending
Performance tuning:   ░░░░░░░░░░░░░░░░░░░░░░░░  next
```

---

## 🧾 Command Cheat Sheet

| Type | Commands |
|---|---|
| **Keys / Strings** | `SET` `GET` `DEL` `EXISTS` `EXPIRE` `TTL` `INCR` `DECR` `MSET` `MGET` |
| **Hashes** | `HSET` `HGET` `HGETALL` `HDEL` `HINCRBY` |
| **Lists** | `LPUSH` `RPUSH` `LPOP` `RPOP` `LRANGE` `LLEN` |
| **Sets** | `SADD` `SREM` `SISMEMBER` `SMEMBERS` `SINTER` `SUNION` |
| **Sorted Sets** | `ZADD` `ZRANGE` `ZREVRANGE` `ZRANK` `ZINCRBY` `ZREM` |
| **Geo** | `GEOADD` `GEODIST` `GEOSEARCH` |
| **Pub/Sub** | `PUBLISH` `SUBSCRIBE` `UNSUBSCRIBE` |
| **Streams** | `XADD` `XREAD` `XGROUP` `XREADGROUP` `XACK` `XPENDING` `XAUTOCLAIM` `XTRIM` |
| **Transactions** | `WATCH` `MULTI` `EXEC` `DISCARD` |
| **Lock** | `SET key token NX PX ms` + Lua release |
| **Admin** | `INFO` `SLOWLOG` `MONITOR` `DBSIZE` `CONFIG GET` `SAVE` `BGSAVE` |

---

## 🎤 Interview Questions

<details>
<summary><b>1. What is a race condition?</b></summary>

When concurrent operations touch shared data and the final result depends on timing.
</details>

<details>
<summary><b>2. Why is <code>DECR</code> alone not enough for inventory?</b></summary>

It is atomic but does not enforce "stock must stay ≥ 0". You need a conditional check + decrement (Lua or `WATCH`).
</details>

<details>
<summary><b>3. What does <code>WATCH</code> do?</b></summary>

It enables optimistic concurrency: if a watched key changes before `EXEC`, the transaction aborts.
</details>

<details>
<summary><b>4. Does Redis roll back a failed Lua script?</b></summary>

No. Execution is atomic, but writes done before a runtime error are not undone.
</details>

<details>
<summary><b>5. Why must a lock have an expiry?</b></summary>

So a crashed owner cannot hold the lock forever.
</details>

<details>
<summary><b>6. Why use a unique token in a lock?</b></summary>

To identify the owner and release safely only when the token matches.
</details>

<details>
<summary><b>7. What is the stale-owner problem and how do fencing tokens help?</b></summary>

A lock expires while the old owner still works. Fencing tokens are increasing numbers; the resource rejects requests with older tokens.
</details>

<details>
<summary><b>8. Pub/Sub vs Streams?</b></summary>

Pub/Sub is fire-and-forget (no storage). Streams store messages, support consumer groups and acknowledgements.
</details>

<details>
<summary><b>9. RDB vs AOF?</b></summary>

RDB = periodic snapshots (compact, fast restore). AOF = log of writes (better durability, larger file).
</details>

<details>
<summary><b>10. Replication vs Sentinel vs Cluster?</b></summary>

Replication copies data. Sentinel monitors and does failover. Cluster shards data across primaries.
</details>

<details>
<summary><b>11. Is replication a backup?</b></summary>

No. Accidental deletes or corruption can replicate too. Keep independent backups.
</details>

<details>
<summary><b>12. What is the cache-aside pattern? Name three cache problems.</b></summary>

App checks cache first, loads from DB on a miss, then stores in cache. Problems: stampede, penetration, avalanche.
</details>

---

## 🚀 What Next?

```mermaid
graph TD
    A[✅ Data Structures, Caching,<br/>Streams, Locks done] --> B[🧪 Production Labs]
    B --> B1[Inspect RDB / AOF config<br/>and test a real restore]
    B --> B2[Create ACL users<br/>and test permissions]
    B --> B3[Try replication + Sentinel locally]
    A --> C[🏎️ Performance]
    C --> C1[Pipelining & batching]
    C --> C2[Eviction policies<br/>allkeys-lru, allkeys-lfu, volatile-lru]
    C --> C3[SLOWLOG, INFO, big keys]
    A --> D[🧩 Integrated Project]
    D --> D1[Node.js API with caching + rate limiting<br/>+ Streams / BullMQ workers]
```

### 🔜 To-do list

- [ ] Inspect RDB / AOF settings and run a real backup → restore test
- [ ] Create restricted ACL users and verify what they can and cannot do
- [ ] Set up primary + replica (and Sentinel) in a safe local lab
- [ ] Learn pipelining, eviction policies, `SLOWLOG`, `INFO memory`
- [ ] Build one integrated Node.js project (cache + rate limit + Streams/BullMQ)
- [ ] Containerize with Docker Compose (Redis + Node app)

---

## 💡 Key Takeaways

1. **Choose the right data structure** for the problem — that is real Redis skill.
2. **Cache-aside + TTL** is the most common caching pattern.
3. **Pub/Sub forgets; Streams remember.**
4. **Atomic ≠ rollback.** Lua and transactions do not undo earlier writes.
5. **Always release locks with a token check**, and use fencing tokens for stale owners.
6. **Replication is not backup.** Test your restores.
7. **Never expose Redis publicly** — use auth, ACLs, private network and TLS.

---

<div align="center">

### ⭐ Keep learning. Keep building.

Made with ❤️ and ⚡ by **Hardeep Singh**

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:7a1712,100:dc382d&height=120&section=footer" width="100%" alt="footer"/>

</div>