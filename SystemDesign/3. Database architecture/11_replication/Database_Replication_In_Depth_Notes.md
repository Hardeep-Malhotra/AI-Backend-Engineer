# Database Replication — In-Depth Notes
### System Design | Easy English + Hinglish | MongoDB Focus

> **Goal:** Understand why databases replicate data, how MongoDB Replica Sets work, how failover happens, and what trade-offs replication introduces.

---

## 1. What is Database Replication?

**Database replication** means maintaining copies of the same logical data on multiple database servers (nodes).

Imagine an e-commerce application such as NexusCart. If every read and write request goes to one database server, that server can become a bottleneck and a single point of failure.

Replication keeps copies of the data on other nodes so the system can continue operating when a node fails and, where appropriate, distribute read traffic.

### Without replication

```text
                Application
                     |
                     v
              +--------------+
              |   Database   |
              |  One server  |
              +--------------+
                     |
              Server failure
                     |
              Database unavailable
```

### With replication

```text
                 Application
                      |
                      v
             +------------------+
             |  Primary Node    |
             |  Reads + Writes  |
             +------------------+
                /           \
       Replication           Replication
             /                 \
            v                   v
   +----------------+   +----------------+
   | Secondary 1    |   | Secondary 2    |
   | Data copy      |   | Data copy      |
   +----------------+   +----------------+
```

**Hinglish:** Ek hi database server par depend rehne ke bajaye, same data ki copies multiple servers par maintain karna replication hai.

---

## 2. Why do we need replication?

### A. High availability

Agar primary node fail ho jaaye, replica set ke eligible nodes election karke naya primary choose kar sakte hain. Isse outage ka duration kam ho sakta hai.

### B. Fault tolerance

Ek node fail hone par baaki healthy nodes ke paas data ki copies reh sakti hain. Fault tolerance ka level replica count, failure domains, acknowledgement policy aur configuration par depend karta hai.

### C. Read scaling

Application kuch read requests secondaries ko bhej sakti hai. Isse primary ka read load reduce ho sakta hai.

**Important:** Secondary reads stale data return kar sakti hain because replication is asynchronous in MongoDB. Read scaling is not automatically suitable for every query.

### D. Geographic distribution

Different regions mein replicas rakhne se regional reads improve ho sakti hain, lekin network latency, replication lag, data residency and failover design ko carefully consider karna hota hai.

### What replication does NOT guarantee

- Replication is **not a backup**. Accidental deletes or corrupted writes can replicate too.
- Replication alone does not increase write capacity by splitting writes across primaries.
- Replication does not guarantee zero data loss for every write concern or failure scenario.
- Replication is not the same as sharding.

---

## 3. Important terminology

| Term | Meaning |
|---|---|
| Node | A database server/member |
| Primary | MongoDB replica-set member that accepts writes |
| Secondary | Member that copies and applies primary's oplog entries |
| Replica Set | Group of MongoDB nodes maintaining the same data set |
| Oplog | Capped operation log used to replicate data changes |
| Replication lag | Delay between a change on primary and its application on a secondary |
| Election | Process used to choose a new primary |
| Failover | Transition after primary becomes unavailable |
| Write concern | Acknowledgement requirement for a write |
| Read preference | Rule deciding which replica-set members may serve reads |
| Resync | Rebuilding a member's data when it cannot catch up from available oplog history |

---

## 4. MongoDB Replica Set architecture

A MongoDB replica set is a group of `mongod` instances that maintain the same data set.

A common production topology is three data-bearing members:

```text
                  MongoDB Replica Set: rs0

              +---------------------------+
              |        Application        |
              |      Node.js / Mongoose   |
              +-------------+-------------+
                            |
                            v
              +---------------------------+
              |       PRIMARY             |
              |       mongo1              |
              |       Reads + Writes      |
              +-------------+-------------+
                            |
                       Oplog changes
                      /             \
                     v               v
        +-------------------+   +-------------------+
        | SECONDARY         |   | SECONDARY         |
        | mongo2            |   | mongo3            |
        | Replicates data   |   | Replicates data   |
        +-------------------+   +-------------------+
```

### Primary

- There is normally one primary at a time in a replica set.
- It receives writes from clients.
- It records data-changing operations in its oplog.
- It replicates those operations to secondaries.

### Secondary

- Continuously fetches oplog entries from a sync source.
- Applies those operations to its own data set.
- Can serve reads if the client's read preference permits it.
- Does not normally accept application writes.

### Arbiter (special case)

An arbiter votes in elections but does **not** store a copy of the data. It can help with voting in certain topologies, but it does not provide another data-bearing copy and is not a substitute for a proper replica member. Prefer three data-bearing members where practical.

---

## 5. How replication works: Oplog

**Oplog** means operations log. In MongoDB, the primary records data-changing operations in a special capped collection called `local.oplog.rs`.

Conceptual example (not the exact internal BSON structure):

```js
{
  operation: "update",
  collection: "products",
  change: {
    productId: 101,
    price: 75000
  }
}
```

### Replication flow

```text
1. Client sends write
       |
       v
2. Primary applies write
       |
       v
3. Primary records operation in oplog
       |
       v
4. Secondary fetches new oplog entries
       |
       v
5. Secondary applies entries locally
       |
       v
6. Secondary catches up with primary
```

**Hinglish:** Primary par insert/update/delete hota hai. Us operation ka record oplog mein aata hai. Secondary oplog entries fetch karke apne data par apply karta hai.

### Why is the oplog capped?

A capped collection has a configured maximum size and retains a rolling window of entries. When it fills, older entries can be overwritten.

If a secondary is offline for too long and the operations it needs have already rolled out of the oplog, it may need an initial sync/resync rather than ordinary catch-up.

Useful shell inspection:

```js
use local
db.oplog.rs.find().sort({ $natural: -1 }).limit(5)
```

This is an operational inspection example; do not modify the oplog manually.

---

## 6. Replication is asynchronous in MongoDB

MongoDB replica-set replication is asynchronous. A primary does not wait for every secondary to apply every operation before it can acknowledge a write.

```text
                 Application
                      |
                      v
                   Primary
                      |
              write acknowledged
                 /         \
                v           v
           Client gets   Secondaries fetch
           response      and apply oplog
```

This means a secondary can temporarily be behind the primary.

### Replication lag

Example timeline:

```text
Primary:    Product price updated at 10:00:00
Secondary:  Same update applied at 10:00:03

Replication lag in this example = 3 seconds
```

Possible causes:
- Network latency or packet loss.
- Slow secondary disk or CPU.
- Heavy write workload.
- Long-running operations or maintenance.
- Secondary being offline or overloaded.

### Stale read example

1. User updates their profile.
2. Primary acknowledges the write.
3. Application immediately reads from a lagging secondary.
4. The read may return the previous profile value.

For read-after-write behavior, use an appropriate read preference and consistency strategy. Often the simplest option is to read from the primary for that workflow; sessions and causal consistency can also be relevant.

---

## 7. Synchronous vs asynchronous replication

These terms describe whether a writer waits for replica acknowledgement. Exact guarantees depend on the database and acknowledgement policy.

### Synchronous-style acknowledgement

```text
Client -> Primary -> Required replica acknowledgement
                         |
                         v
                  Acknowledge client
```

- Can provide stronger durability guarantees.
- May increase write latency.
- Availability can be affected if required replicas are unreachable.

### Asynchronous replication

```text
Client -> Primary -> Acknowledge client
              |
              +-------> Replicas catch up later
```

- Usually lower acknowledgement latency.
- Replicas may temporarily lag.
- Some failure scenarios can lose recently acknowledged writes, depending on the durability policy.

### MongoDB nuance: `writeConcern`

MongoDB replication itself is asynchronous. `writeConcern` controls how many members must acknowledge a write; it does not turn the replication mechanism into fully synchronous replication.

Example:

```js
db.orders.insertOne(
  { userId: 42, amount: 50000 },
  {
    writeConcern: {
      w: "majority",
      wtimeout: 5000
    }
  }
);
```

- `w: "majority"`: wait for acknowledgement from a majority of the replica set's voting data-bearing members, subject to MongoDB's write-concern rules.
- `wtimeout: 5000`: stop waiting after the specified time and report a write-concern timeout if the requirement was not met.
- A write-concern timeout does **not** necessarily mean the write was rolled back or never happened. The client may need to verify the outcome safely.

For durability-sensitive workloads, journaling and deployment configuration also matter; do not assume `w:1` and `w:"majority"` have identical guarantees.

---

## 8. Read preference

MongoDB read preference determines which members can serve reads.

Common modes:

| Read preference | Meaning |
|---|---|
| `primary` | Read only from primary (default) |
| `primaryPreferred` | Prefer primary; use secondary if primary unavailable |
| `secondary` | Read only from secondaries |
| `secondaryPreferred` | Prefer secondary; fall back to primary |
| `nearest` | Read from a member with suitable network latency, subject to latency window |

Example using the Node.js driver / Mongoose connection options:

```js
await mongoose.connect(process.env.MONGO_URI, {
  readPreference: "secondaryPreferred"
});
```

Use secondary reads only when the application can tolerate potentially stale data. For critical read-after-write paths, choose a consistency strategy deliberately.

---

## 9. Automatic failover and elections

What happens if the primary crashes?

```text
BEFORE FAILURE

        +----------------+
        | PRIMARY        |
        | mongo1         |
        +----------------+
           /        \
          v          v
    Secondary 2  Secondary 3


PRIMARY FAILS

        +----------------+
        | mongo1         |
        | DOWN           |
        +----------------+


AFTER ELECTION

    +----------------+     +----------------+
    | NEW PRIMARY    |     | SECONDARY       |
    | mongo2         |     | mongo3          |
    +----------------+     +----------------+
```

High-level process:

1. Replica-set members detect that the primary is unavailable.
2. Eligible members participate in an election.
3. A candidate must receive a majority of votes to become primary.
4. The elected member becomes the new primary.
5. Drivers discover the new topology and route writes to the new primary.

### Important details

- Election is not instantaneous; writes may temporarily fail or be retried.
- A majority is required. A network partition without a majority cannot elect a primary.
- Priority, votes, member health, and data freshness affect eligibility/election.
- A former primary may rejoin as a secondary after recovery and catch-up.
- Applications should use a replica-set-aware driver and implement safe retry/idempotency practices.

### Majority example

For a three-voting-member replica set, a majority is two votes. If only one member can communicate with the others, it cannot obtain a majority and cannot remain/elect primary.

---

## 10. Practical implementation using Docker Compose

This lab creates three local MongoDB containers and configures them as one replica set. It is for learning, not a production security template.

### Folder structure

```text
nexuscart/
├── docker-compose.yml
├── .env
└── src/
```

### Step 1 — `docker-compose.yml`

```yaml
services:
  mongo1:
    image: mongo:8
    container_name: mongo1
    command: ["mongod", "--replSet", "rs0", "--bind_ip_all"]
    ports:
      - "27017:27017"
    volumes:
      - mongo1_data:/data/db

  mongo2:
    image: mongo:8
    container_name: mongo2
    command: ["mongod", "--replSet", "rs0", "--bind_ip_all"]
    ports:
      - "27018:27017"
    volumes:
      - mongo2_data:/data/db

  mongo3:
    image: mongo:8
    container_name: mongo3
    command: ["mongod", "--replSet", "rs0", "--bind_ip_all"]
    ports:
      - "27019:27017"
    volumes:
      - mongo3_data:/data/db

volumes:
  mongo1_data:
  mongo2_data:
  mongo3_data:
```

Start containers:

```bash
docker compose up -d
docker ps
```

### Step 2 — Initialize replica set

Open a shell in the first container:

```bash
docker exec -it mongo1 mongosh
```

Run inside `mongosh`:

```js
rs.initiate({
  _id: "rs0",
  members: [
    { _id: 0, host: "mongo1:27017" },
    { _id: 1, host: "mongo2:27017" },
    { _id: 2, host: "mongo3:27017" }
  ]
});
```

Check status:

```js
rs.status()
```

Check the current node's role:

```js
db.hello()
```

Look for `isWritablePrimary: true` on the primary. Allow a short time for election and initial setup to finish.

### Step 3 — Test replication

Connect to the primary (check which node is primary first):

```bash
docker exec -it mongo1 mongosh
```

If `mongo1` is primary:

```js
use nexuscart

db.products.insertOne({
  name: "iPhone 17",
  price: 80000
});
```

Connect to a secondary:

```bash
docker exec -it mongo2 mongosh
```

Inside the secondary shell:

```js
db.getMongo().setReadPref("secondary");
use nexuscart
db.products.find();
```

The inserted document should appear once replication has caught up. If `mongo1` was not elected primary, connect to the actual primary before inserting. For a robust lab, inspect `rs.status()` rather than assuming a specific node always wins.

### Step 4 — Connect Node.js / Mongoose

If the Node.js application is running **inside the same Docker Compose network**, use service hostnames:

```env
MONGO_URI=mongodb://mongo1:27017,mongo2:27017,mongo3:27017/nexuscart?replicaSet=rs0
```

```js
import mongoose from "mongoose";

await mongoose.connect(process.env.MONGO_URI);
console.log("MongoDB Replica Set connected");
```

**Important networking note:** If Node.js runs directly on Windows/host rather than inside the Compose network, the replica set advertises internal hostnames (`mongo1`, `mongo2`, `mongo3`) that the host may not resolve. Port publishing alone does not fix this. Configure replica-set advertised hostnames for host access, or run the backend in the same Compose network. Do not simply replace the URI hosts with `localhost` unless the replica set configuration also advertises reachable addresses.

### Step 5 — Test failover

First identify the current primary with `rs.status()` or `db.hello()`.

Stop the current primary container (example only if `mongo1` is primary):

```bash
docker stop mongo1
```

Check the remaining replica-set member:

```bash
docker exec -it mongo2 mongosh
```

```js
rs.status()
db.hello()
```

After an election, an eligible secondary should become the new primary if a majority is available. There may be a short period when writes fail.

Restart the old primary:

```bash
docker start mongo1
```

It should rejoin and catch up, typically as a secondary.

### Lab cleanup

To stop containers but keep data:

```bash
docker compose down
```

To remove containers **and their named volumes/data**:

```bash
docker compose down -v
```

Warning: `-v` deletes this lab's persisted MongoDB data.

---

## 11. Production considerations

A local Docker lab demonstrates the concepts but is not a production-ready deployment.

Before production, consider:

- Use authentication and TLS; never expose unauthenticated MongoDB publicly.
- Use private networking and firewall rules.
- Place members across appropriate failure domains / availability zones.
- Use durable storage and monitor disk capacity.
- Configure backups and regularly test restores.
- Monitor replication lag, member health, elections, and oplog window.
- Set appropriate write concern and read preference for each workload.
- Use replica-set-aware connection strings and drivers.
- Design retries and idempotency carefully; a retry after a network error can otherwise create duplicate business actions.
- Understand that a three-member replica set improves availability but does not automatically scale writes.

### Monitoring commands

```js
rs.status()
rs.printReplicationInfo()
rs.printSecondaryReplicationInfo()
db.hello()
```

Use these to inspect member states, oplog window information, and secondary lag. Exact output and command availability can vary by MongoDB version.

---

## 12. Replication vs Sharding

These solve different problems.

### Replication — copies the same data

```text
              Same logical data
                /     |     \
               v      v      v
           Node A  Node B  Node C
```

Purpose:
- Availability
- Fault tolerance
- Optional read scaling

### Sharding — distributes different portions of data

```text
              All application data
                      |
             +--------+--------+
             |        |        |
             v        v        v
          Shard 1  Shard 2  Shard 3
          Users    Orders   Products
          A-H      I-P      Q-Z
```

Purpose:
- Distribute storage and workload
- Scale data capacity and write throughput
- Handle datasets/workloads beyond one server's capacity

A sharded MongoDB cluster can itself use replica sets for each shard.

---

## 13. Advantages and disadvantages

| Advantages | Trade-offs |
|---|---|
| Higher availability | More infrastructure cost |
| Data copies on multiple nodes | Extra storage |
| Can distribute eligible reads | Secondary reads can be stale |
| Failover can reduce downtime | Elections can interrupt writes |
| Geographic read options | Cross-region replication adds latency |

---

## 14. Interview questions and answers

### Q1. What is database replication?
Maintaining copies of the same data across multiple database nodes to improve availability, fault tolerance, and sometimes read scalability.

### Q2. What is a MongoDB Replica Set?
A group of `mongod` instances that maintain the same data set, with one primary and one or more secondaries during normal operation.

### Q3. What is an oplog?
A capped collection in the `local` database that records data-changing operations for replication.

### Q4. What is replication lag?
The delay between an operation being applied on the primary and being applied on a secondary.

### Q5. What happens when the primary fails?
The replica set detects the failure and eligible members can elect a new primary if a voting majority is available.

### Q6. Does MongoDB use synchronous replication?
MongoDB replica-set replication is asynchronous. Write concern controls the acknowledgement requirement.

### Q7. What is `w: "majority"`?
It requests acknowledgement from a majority of voting data-bearing replica-set members, according to MongoDB's write-concern rules.

### Q8. Can a secondary accept writes?
Not ordinary application writes in a standard replica set. Writes go to the primary.

### Q9. Is replication a backup?
No. Replicated accidental deletes or corrupted changes can affect all copies. Maintain independent backups.

### Q10. Replication vs sharding?
Replication creates copies of the same data; sharding partitions data across multiple shards.

### Q11. What is an arbiter?
A replica-set member that votes in elections but does not store data.

### Q12. Why can a secondary return stale data?
Because it may not have applied the latest oplog entries yet.

---

## 15. Quick revision

```text
DATABASE REPLICATION
        |
        v
Multiple copies of same logical data
        |
        v
MongoDB Replica Set
        |
        +---- Primary
        |       |
        |       +---- Accepts writes
        |       +---- Records oplog entries
        |
        +---- Secondary
        |       |
        |       +---- Fetches oplog
        |       +---- Applies changes
        |       +---- May serve reads
        |
        +---- Secondary
                |
                +---- Maintains another data copy

Primary failure
        |
        v
Election
        |
        v
New Primary (if voting majority is available)
```

**Remember these five points:**

1. Replication = same data ki multiple copies.
2. Primary = writes handle karta hai.
3. Secondary = oplog se changes replicate karta hai.
4. Replication lag = secondary primary se behind hai.
5. Failover = primary fail hone par election ke through new primary select hona.

---

## 16. Practice checklist

- [ ] Explain replication without looking at notes.
- [ ] Draw Primary–Secondary architecture.
- [ ] Explain oplog and replication lag.
- [ ] Differentiate synchronous acknowledgement and asynchronous replication.
- [ ] Explain write concern and read preference.
- [ ] Explain automatic failover and majority voting.
- [ ] Build a three-node MongoDB Replica Set locally.
- [ ] Verify data replication.
- [ ] Perform a controlled failover test.
- [ ] Explain why replication is not a backup.

**Next topic: Database Sharding** — how to distribute a large dataset across multiple database servers.
