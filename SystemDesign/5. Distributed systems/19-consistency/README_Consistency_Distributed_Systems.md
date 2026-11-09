# Consistency in Distributed Systems

> **System Design Notes \| Hinglish + English \| Backend / Node.js
> Focus**

Consistency is one of the most important concepts in distributed
systems. Jab same data ki multiple copies different servers par hoti
hain, tab challenge hota hai ki har user ko data kis state mein dikhna
chahiye.

------------------------------------------------------------------------

## 1. What is Consistency?

**Consistency** means that all clients and services observe data
according to the consistency guarantee provided by the system.

Simple words mein: agar data multiple servers par stored hai, toh system
define karta hai ki read operation ko kaunsa version of data mil sakta
hai aur kab.

### Example: E-commerce order

Suppose user ne order place kiya:

1.  Order service ne order status `PLACED` save kiya.
2.  Data primary database se secondary replica par replicate hona hai.
3.  User turant order status check karta hai.

Agar user ko `PLACED` dikhta hai, system ne latest write reflect kar di.
Agar temporary `PENDING` ya old state dikhti hai, toh read stale ho
sakti hai (depending on the system's guarantee).

**Important:** Consistency ka matlab sirf "all databases always have
identical data" nahi hota. Different consistency models different
guarantees dete hain.

------------------------------------------------------------------------

## 2. Why Do We Need Consistency?

Distributed architecture mein same data ki copies ho sakti hain:

-   Database primary and secondary replicas
-   Multiple database regions
-   Distributed caches
-   Microservices ke separate data stores
-   Replicated key-value stores

Consistency important hai because:

-   Users ko incorrect or outdated information se bachana hota hai.
-   Concurrent updates ko correctly handle karna hota hai.
-   Financial transactions aur inventory jaise critical data ko protect
    karna hota hai.
-   Services ke beech predictable behavior maintain karna hota hai.

### Without suitable consistency

Imagine product ka stock `1` hai. Do users simultaneously order place
karte hain. Agar system stale stock read kare aur updates safely
coordinate na kare, toh overselling ho sakti hai.

Consistency alone concurrency control ka replacement nahi hai; atomic
updates, transactions, locking, or conditional writes bhi required ho
sakte hain.

------------------------------------------------------------------------

## 3. Consistency and Replication

Replication means same data ki copies multiple nodes/servers par
maintain karna.

``` mermaid
flowchart TD
    C[Client] --> P[Primary Database]
    P -->|Replication| S1[Replica 1]
    P -->|Replication| S2[Replica 2]
    C -->|Read request| R[Read Router]
    R --> S1
    R --> S2
    classDef client fill:#dbeafe,stroke:#2563eb,color:#172554
    classDef primary fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef replica fill:#fef3c7,stroke:#d97706,color:#78350f
    class C client
    class P primary
    class S1,S2 replica
```

Suppose primary par balance `₹5,000` se `₹4,000` ho gaya. Replicas ko
update receive karne mein time lag sakta hai.

Is delay ko **replication lag** kehte hain.

During replication lag: - Primary may return `₹4,000`. - A lagging
replica may still return `₹5,000`.

System ka consistency model decide karta hai ki aisi read allowed hai ya
nahi.

------------------------------------------------------------------------

## 4. Strong Consistency (Linearizable Consistency)

Strong consistency ka common practical form **linearizability** hai.

A successful write complete hone ke baad, uske baad start hone wali
reads ko latest completed write observe karni chahiye, as if operations
happened atomically in a single global order that respects real-time
ordering.

### Example

Initial bank balance: `₹10,000`

-   User withdraws `₹2,000`.
-   Write successfully completes.
-   User then reads balance.

Strongly consistent read should return `₹8,000`, not `₹10,000`.

``` mermaid
sequenceDiagram
    participant U as User
    participant P as Primary
    participant R as Read Node
    U->>P: Withdraw ₹2,000
    P->>P: Balance = ₹8,000
    P-->>U: Write successful
    U->>R: Read balance
    R-->>U: ₹8,000 (latest value)
```

### Advantages

-   Predictable latest-value reads.
-   Useful for critical operations.
-   Easier reasoning for application developers.

### Trade-offs

-   May require coordination between nodes.
-   Some operations may wait or fail during network problems.
-   Higher latency can occur, depending on architecture.

### Use cases

-   Bank balance and ledger operations
-   Critical inventory updates
-   Seat booking / ticket allocation
-   Payment state transitions

**Note:** A strongly consistent system still needs transactions or
atomic operations to protect multi-step business rules.

------------------------------------------------------------------------

## 5. Eventual Consistency

**Eventual consistency** means that if no new updates occur and the
system continues to communicate successfully, replicas are expected to
converge to the same value eventually.

Temporary stale reads are allowed.

### Example: Social media likes

Suppose a post has `100` likes.

-   User A likes the post; primary value becomes `101`.
-   Replicas are still catching up.
-   Another user may briefly see `100`.
-   After replication completes, replicas show `101`.

``` mermaid
flowchart TD
    W[Write: likes = 101] --> P[Primary: 101]
    P -->|Replication in progress| R1[Replica A: 100]
    P -->|Replication completed| R2[Replica B: 101]
    R1 -->|Later converges| R1N[Replica A: 101]
    classDef write fill:#dbeafe,stroke:#2563eb,color:#172554
    classDef old fill:#fee2e2,stroke:#dc2626,color:#7f1d1d
    classDef new fill:#dcfce7,stroke:#16a34a,color:#14532d
    class W write
    class R1 old
    class P,R2,R1N new
```

### Advantages

-   Can support high availability and geographic distribution.
-   Often lower coordination overhead for writes.
-   Useful when temporary stale data is acceptable.

### Trade-offs

-   Users may see older values temporarily.
-   Application must tolerate temporary disagreement.
-   Conflict resolution may be needed when multiple nodes accept writes.

### Use cases

-   Social media likes and views
-   Activity feeds
-   Product review counts
-   Analytics dashboards
-   Cached product descriptions

------------------------------------------------------------------------

## 6. Strong vs Eventual Consistency

  -----------------------------------------------------------------------
  Feature                 Strong Consistency      Eventual Consistency
  ----------------------- ----------------------- -----------------------
  Read after completed    Latest value required   May temporarily be
  write                   by guarantee            stale

  Replica convergence     Coordinated guarantee   Expected eventually

  Latency                 Can be higher           Often lower

  Availability during     May reject/wait for     May continue serving
  failures                some operations         stale data

  Complexity              Coordination overhead   Conflict/staleness
                                                  handling

  Typical use             Payments, critical      Feeds, likes, analytics
                          balances                
  -----------------------------------------------------------------------

**Interview line:** Strong consistency prioritizes seeing the latest
committed value according to its guarantee; eventual consistency allows
temporary stale reads but replicas converge when updates stop and
communication recovers.

------------------------------------------------------------------------

## 7. Other Important Consistency Models

Strong and eventual are not the only models. Distributed databases may
provide several guarantees.

### 7.1 Read-Your-Writes Consistency

A client that successfully writes a value should see its own write in
subsequent reads.

Example: - You update your profile name to `Hardeep`. - Immediately
refresh your profile. - You should see `Hardeep`, even if another
replica is behind.

This guarantee may be implemented by routing the user's reads to the
primary or tracking the write version.

### 7.2 Monotonic Reads

Once a client has observed a particular version of data, later reads
should not return an older version.

Example: - First read shows likes = `105`. - A later read should not go
backwards to `101`.

### 7.3 Monotonic Writes

Writes from the same client are applied in the order they were issued.

Example: - First update address to `Address A`. - Then update address to
`Address B`. - System should preserve the intended order for that
client's writes.

### 7.4 Causal Consistency

If one operation causally depends on another, observers should see them
in that causal order.

Example: 1. User creates a post. 2. Another user comments on that post.

A client should not see the comment before the post it depends on.

### Quick comparison

  -----------------------------------------------------------------------
  Model                               Guarantee
  ----------------------------------- -----------------------------------
  Linearizability                     Operations appear in one
                                      real-time-respecting global order

  Read-your-writes                    Client sees its own successful
                                      writes

  Monotonic reads                     Client does not move backward to
                                      older data

  Monotonic writes                    Same client's writes preserve order

  Causal consistency                  Causally related operations
                                      preserve order

  Eventual consistency                Replicas converge after updates
                                      stop and communication recovers
  -----------------------------------------------------------------------

------------------------------------------------------------------------

## 8. Consistency vs Availability vs Durability

These terms are related but different.

-   **Consistency (distributed systems):** What values can reads observe
    across distributed replicas?
-   **Availability:** Does the system respond to requests?
-   **Durability:** Once a write is acknowledged under the configured
    guarantee, will it survive failures?
-   **ACID consistency:** A transaction takes the database from one
    valid state to another, preserving defined constraints.

### Important distinction

CAP consistency is not the same as ACID consistency.

For example: - ACID consistency: an account balance must not violate a
business constraint. - Distributed consistency: a read from a replica
should or may return an older version depending on the consistency
model.

------------------------------------------------------------------------

## 9. Consistency During Network Partition

A network partition occurs when nodes cannot communicate with each other
reliably.

Example: - Region A cannot communicate with Region B. - Both regions may
have local copies of the data. - The system must decide whether to
reject/wait for some operations or continue with potentially divergent
data.

This is where CAP theorem becomes relevant.

``` mermaid
flowchart TD
    A[Region A] -. Network partition .- B[Region B]
    A --> DB1[(Replica A)]
    B --> DB2[(Replica B)]
    DB1 --> X[Data version 12]
    DB2 --> Y[Data version 11]
    classDef region fill:#dbeafe,stroke:#2563eb,color:#172554
    classDef db fill:#fef3c7,stroke:#d97706,color:#78350f
    class A,B region
    class DB1,DB2 db
```

During a partition: - A CP-oriented choice may reject or delay
operations that cannot be safely coordinated. - An AP-oriented choice
may continue responding and reconcile conflicting updates later.

CAP is specifically about the trade-off between consistency and
availability when a partition occurs. It does not mean every system
permanently chooses only two properties.

------------------------------------------------------------------------

## 10. How to Choose the Right Consistency Model?

Choose based on business requirements, not just technology preference.

  -----------------------------------------------------------------------
  Feature                 Suggested approach      Reason
  ----------------------- ----------------------- -----------------------
  Bank ledger / payment   Strong, transactional   Incorrect state is
  state                   guarantees              costly

  Inventory decrement     Atomic conditional      Avoid overselling
                          update / transaction    

  Seat booking            Strong coordination for Avoid double booking
                          allocation              

  Social media feed       Eventual may be         Slight delay is
                          acceptable              tolerable

  Like counter            Eventual or             Temporary mismatch is
                          asynchronously updated  acceptable

  Analytics dashboard     Eventual                Freshness can be
                                                  delayed

  User profile update     Read-your-writes is     User expects own update
                          useful                  immediately
  -----------------------------------------------------------------------

Real systems often use **different consistency levels for different
operations**. A single application does not need one consistency model
for everything.

------------------------------------------------------------------------

## 11. Practical Example: E-commerce Product Stock

Suppose product stock is `5`.

Two users try to buy the same product at nearly the same time. A safe
database operation should decrement stock only if enough stock remains.

Conceptual SQL:

``` sql
UPDATE products
SET stock = stock - 1
WHERE id = 101 AND stock > 0;
```

Then check affected rows: - `1 row updated` → stock successfully
reserved/decremented. - `0 rows updated` → stock unavailable.

This is an atomic conditional update. It prevents two requests from both
decrementing a stock value that is already zero.

### MongoDB-style example

``` js
const product = await Product.findOneAndUpdate(
  {
    _id: productId,
    stock: { $gt: 0 }
  },
  {
    $inc: { stock: -1 }
  },
  {
    new: true
  }
);

if (!product) {
  throw new Error("Out of stock");
}
```

This is a simplified example. Real order flows may need a transaction or
reservation/expiry design to coordinate stock, payment, and order
creation.

### Flow

``` mermaid
flowchart TD
    A[Customer places order] --> B[Check stock and decrement atomically]
    B --> C{Stock available?}
    C -->|Yes| D[Create order / continue checkout]
    C -->|No| E[Return out of stock]
    D --> F[Confirm payment and order]
    classDef start fill:#dbeafe,stroke:#2563eb,color:#172554
    classDef success fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef fail fill:#fee2e2,stroke:#dc2626,color:#7f1d1d
    class A,B start
    class D,F success
    class E fail
```

------------------------------------------------------------------------

## 12. Consistency in MongoDB

MongoDB provides configurable read and write guarantees. The exact
behavior depends on deployment topology and configuration.

Important concepts:

### Write Concern

Defines the acknowledgement level requested for a write.

Example:

``` js
await collection.insertOne(
  { name: "Keyboard", price: 1500 },
  { writeConcern: { w: "majority" } }
);
```

`w: "majority"` requests acknowledgement after the write has been
applied to a majority of voting members. Journaling and timeout behavior
are separate configuration details.

### Read Concern

Defines the consistency/isolation properties for read results.

Examples include: - `local` - `majority` - `linearizable` - `snapshot`

Each has specific semantics and restrictions.

### Read Preference

Controls which replica-set members can serve reads.

Common options: - `primary` - `primaryPreferred` - `secondary` -
`secondaryPreferred` - `nearest`

Reading from secondaries can expose replication lag. Read preference is
not itself a complete consistency guarantee.

### Interview point

MongoDB is not accurately described as "always strongly consistent" or
"always eventually consistent." Discuss read concern, write concern,
read preference, replica-set state, and the operation being performed.

------------------------------------------------------------------------

## 13. Consistency in Microservices

In microservices, services often own separate databases.

Example: - Order Service → Order DB - Payment Service → Payment DB -
Inventory Service → Inventory DB

One business workflow may update multiple services. A single ACID
transaction generally does not span independent service databases.

A common approach is the **Saga pattern**: - Each service performs a
local transaction. - The workflow progresses through events or
commands. - If a later step fails, compensating actions may undo earlier
business effects.

``` mermaid
flowchart TD
    A[Order Created] --> B[Reserve Inventory]
    B --> C[Process Payment]
    C --> D[Confirm Order]
    C -->|Failure| E[Release Inventory]
    E --> F[Cancel Order]
    classDef step fill:#dbeafe,stroke:#2563eb,color:#172554
    classDef done fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef compensate fill:#fee2e2,stroke:#dc2626,color:#7f1d1d
    class A,B,C step
    class D done
    class E,F compensate
```

Because events and local transactions are asynchronous, the system may
be temporarily inconsistent while the Saga is running. The workflow is
designed to reach a valid final business state.

------------------------------------------------------------------------

## 14. Common Mistakes / Misconceptions

1.  **"Consistency means every replica is identical at every
    millisecond."**\
    Not necessarily. That is stronger than many consistency models
    promise.

2.  **"Eventual consistency means data can remain inconsistent
    forever."**\
    No. Under the model's assumptions, replicas converge after updates
    stop and communication recovers.

3.  **"Strong consistency means zero latency."**\
    No. Coordination can add latency.

4.  **"CAP consistency and ACID consistency are the same."**\
    No. They describe different properties.

5.  **"Using a primary database automatically solves every consistency
    issue."**\
    Not necessarily. Caches, concurrent writes, transactions, and
    downstream services still matter.

6.  **"Read preference = consistency guarantee."**\
    No. It controls where reads are routed; read concern and topology
    also matter.

7.  **"Every feature in an application needs strong consistency."**\
    No. Select guarantees according to business impact.

------------------------------------------------------------------------

## 15. Interview Questions and Answers

### Q1. What is consistency in distributed systems?

Consistency defines what values a read operation is allowed to observe
when data is distributed or replicated across multiple nodes.

### Q2. What is strong consistency?

A strong guarantee such as linearizability ensures that completed writes
are visible to subsequent reads, respecting real-time ordering.

### Q3. What is eventual consistency?

Replicas may temporarily return different values, but they are expected
to converge if updates stop and communication continues successfully.

### Q4. What is replication lag?

The delay between a write being applied on one node and that update
becoming visible on a replica.

### Q5. What is read-your-writes consistency?

A client is guaranteed to observe its own successful writes in
subsequent reads.

### Q6. What is causal consistency?

Operations that are causally related are observed in an order that
respects their dependency.

### Q7. Is eventual consistency suitable for payment systems?

It depends on the operation, but critical payment state and ledger
correctness generally require strong transactional and coordination
guarantees. Eventual consistency can still be used for downstream views
and analytics.

### Q8. How can we prevent overselling in e-commerce?

Use atomic conditional stock updates, transactions or reservation
mechanisms, and idempotent order/payment workflows.

### Q9. What is the difference between consistency and availability?

Consistency concerns the values returned by operations; availability
concerns whether the system responds successfully to requests.

### Q10. Does MongoDB provide strong consistency?

MongoDB supports configurable guarantees. The answer depends on read
concern, write concern, read preference, topology, and operation.

------------------------------------------------------------------------

## 16. Quick Revision Notes

-   Consistency defines what data version a read can observe.
-   Replication creates multiple copies of data.
-   Replication lag can cause stale reads.
-   Strong consistency / linearizability gives a latest-value guarantee
    respecting real-time ordering.
-   Eventual consistency permits temporary stale reads and expects
    convergence.
-   Read-your-writes: see your own write.
-   Monotonic reads: don't move backward to older versions.
-   Monotonic writes: preserve one client's write order.
-   Causal consistency: preserve cause-and-effect ordering.
-   CAP theorem matters during network partitions.
-   ACID consistency is different from distributed consistency.
-   MongoDB guarantees depend on read concern, write concern, read
    preference, and topology.
-   Use stronger guarantees for critical money/stock operations;
    eventual consistency can suit feeds and analytics.

------------------------------------------------------------------------

## 17. MCQ Test

**Q1. What does eventual consistency allow?**

A. Every read always returns the latest write\
B. Temporary stale reads\
C. No replication\
D. No network communication

**Q2. What is replication lag?**

A. Delay in copying updates to replicas\
B. Delay in compiling code\
C. Delay in DNS resolution\
D. Delay in creating an index

**Q3. Which model guarantees a client can see its own successful
writes?**

A. Eventual consistency only\
B. Read-your-writes consistency\
C. Availability\
D. Durability

**Q4. Which consistency model preserves causal ordering?**

A. Causal consistency\
B. Eventual availability\
C. Durability\
D. Partition tolerance

**Q5. Which is a suitable technique to avoid overselling stock?**

A. Read a cached stock value and decrement in application memory\
B. Atomic conditional database update\
C. Disable validation\
D. Retry every request forever

**Q6. Is CAP consistency the same as ACID consistency?**

A. Yes\
B. No

**Q7. Which MongoDB setting controls the requested acknowledgement level
for writes?**

A. Read preference\
B. Write concern\
C. Index type\
D. Aggregation stage

### Answer Key

  Question   Answer
  ---------- --------
  Q1         B
  Q2         A
  Q3         B
  Q4         A
  Q5         B
  Q6         B
  Q7         B

------------------------------------------------------------------------

## 18. One-Minute Interview Summary

"Consistency in distributed systems defines what version of data clients
can observe when data is replicated across multiple nodes. Strong
consistency, such as linearizability, ensures completed writes are
visible to subsequent reads according to real-time ordering. Eventual
consistency allows temporary stale reads but replicas converge when
updates stop and communication recovers. Other models include
read-your-writes, monotonic reads, monotonic writes, and causal
consistency. We choose the model based on business requirements:
payments and inventory need stronger guarantees, while feeds and
analytics can often tolerate eventual consistency."

------------------------------------------------------------------------

## 19. Further Reading

-   [Jepsen: Distributed Systems Safety](https://jepsen.io/consistency)
-   [MongoDB Read
    Concern](https://www.mongodb.com/docs/manual/reference/read-concern/)
-   [MongoDB Write
    Concern](https://www.mongodb.com/docs/manual/reference/write-concern/)
-   [MongoDB Read
    Preference](https://www.mongodb.com/docs/manual/core/read-preference/)
-   [Designing Data-Intensive Applications](https://dataintensive.net/)

------------------------------------------------------------------------

**Next topic in Distributed Systems:** Idempotency → Retries → Circuit
Breakers (revision and production-level design).
