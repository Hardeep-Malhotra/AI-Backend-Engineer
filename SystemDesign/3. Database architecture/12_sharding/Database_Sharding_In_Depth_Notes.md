# Database Sharding --- In-Depth Notes

> System Design \| Database Architecture \| MongoDB \| Interview
> Preparation

## 1. What is Database Sharding?

**Database sharding is a horizontal scaling technique in which a large
dataset is divided into smaller logical partitions called shards, and
those shards are distributed across multiple database servers.**

Simple Hinglish: Agar application mein bahut zyada data aa raha hai, toh
saara data ek hi database server par rakhne ke bajaye hum use multiple
servers mein distribute kar dete hain. Har server dataset ka ek portion
store karta hai.

### Why do we need sharding?

A single database server can eventually face storage limitations, high
CPU/RAM/disk I/O usage, too many concurrent operations, increased
latency, and practical limits to vertical scaling. Sharding distributes
data and workload across multiple machines.

## 2. Horizontal vs Vertical Scaling

  -----------------------------------------------------------------------
  Vertical scaling (scale up)         Horizontal scaling (scale out)
  ----------------------------------- -----------------------------------
  Increase resources of one server    Add more servers

  More CPU, RAM, storage              Distribute data/workload

  Has hardware and cost limits        Can grow across multiple machines

  Does not itself partition data      Sharding is a common horizontal
                                      scaling technique
  -----------------------------------------------------------------------

## 3. How Sharding Works

Imagine NexusCart has 10 crore users. Instead of storing every user's
record on one database server, data is distributed across multiple
shards.

``` text
                 Application
                      |
                 Mongos Router
                      |
          +-----------+-----------+
          |           |           |
       Shard 1      Shard 2     Shard 3
       Users A-H    Users I-P   Users Q-Z
```

Each shard stores only a portion of the collection's data. The exact
distribution depends on the shard key and sharding strategy. The letter
ranges above are illustrative only.

## 4. Important Terminology

### Shard

A database partition that stores a subset of the sharded data. In a
production MongoDB cluster, each shard is commonly deployed as a replica
set for availability.

### Shard Key

A field or combination of fields in a document that MongoDB uses to
distribute data across shards and route relevant queries.

Example:

``` javascript
{ userId: "user-1001", name: "Aman" }
```

Here, `userId` could be considered a candidate shard key.

### Chunk

MongoDB divides sharded data into logical ranges called chunks. Chunks
are assigned to shards, and the balancer can move chunks between shards
to maintain distribution.

### Mongos

The query router. Applications connect to `mongos`, which uses cluster
metadata to route operations to the relevant shard or shards.

### Config Servers

Store sharded-cluster metadata, including information about databases,
collections, chunks and their shard placement. MongoDB uses a config
server replica set (CSRS).

## 5. MongoDB Sharded Cluster Architecture

``` text
                         Node.js API
                              |
                         Mongoose Driver
                              |
                         Mongos Router
                              |
               +--------------+--------------+
               |              |              |
          Config Server    Shard 1        Shard 2
          Replica Set      Replica Set    Replica Set
                              |              |
                         User Data      User Data
                         Part A         Part B
```

-   **Application:** Sends normal database operations.
-   **Mongos:** Routes requests using shard metadata.
-   **Config Server Replica Set:** Maintains cluster metadata.
-   **Shards:** Store the actual partitioned application data.
-   **Replica set inside a shard:** Provides redundancy and failover for
    that shard.

A cluster can contain more than two shards. Production deployments need
redundancy, monitoring, capacity planning and backups.

## 6. Sharding Strategies

### A. Range-Based Sharding

Documents are distributed according to ranges of shard-key values.

``` text
Shard 1: userId 1–1000
Shard 2: userId 1001–2000
Shard 3: userId 2001–3000
```

**Advantages** - Can support efficient range queries when query patterns
align with the shard key. - Related key ranges may be located together.

**Disadvantages** - Sequential or unevenly distributed writes can create
hotspots. - Data distribution may become unbalanced.

### B. Hashed Sharding

MongoDB hashes the shard-key value and distributes documents based on
the resulting hash values.

``` text
userId -> hash(userId) -> shard placement
```

**Advantages** - Often gives more even distribution for high-cardinality
keys. - Helps avoid sequential-key write hotspots.

**Disadvantages** - Range queries on the original key are generally less
efficient because nearby original values hash to unrelated values. -
Query patterns should be evaluated before choosing it.

### C. Zone-Based Sharding

Zones associate shard-key ranges with designated shards. This can help
place data near a particular workload or support data-placement
requirements.

**Important:** Zone-based placement alone does not guarantee legal or
regulatory compliance. Compliance depends on the complete architecture,
operations and applicable rules.

## 7. Choosing a Good Shard Key

Shard-key selection is one of the most important design decisions.

1.  **High cardinality:** Many distinct values allow finer distribution.
2.  **Even distribution:** Avoid concentrating most data or writes on
    one shard.
3.  **Query-pattern alignment:** Frequent queries should ideally include
    the shard key or a useful prefix of a compound shard key.
4.  **Write distribution:** Avoid a key that sends most new writes to
    one shard.
5.  **Stability:** Avoid shard-key values that frequently need to
    change.
6.  **Growth:** Consider how the key behaves as data volume and traffic
    increase.

### Poor shard-key example

`gender` is usually a poor shard key for a large users collection
because it has very low cardinality and can produce uneven distribution.

### Example candidate for NexusCart

  -----------------------------------------------------------------------
  Collection              Candidate to evaluate   Important consideration
  ----------------------- ----------------------- -----------------------
  Users                   `userId`                Distribution and user
                                                  lookup patterns

  Orders                  `userId` or `orderId`   User order history vs
                                                  global order lookup

  Products                `productId` or          Catalog queries and
                          category-related        category skew
                          compound key            
  -----------------------------------------------------------------------

These are candidates, not universal recommendations. Choose after
examining real query patterns, write rates, cardinality and
distribution. A single shard key rarely optimizes every query.

## 8. Targeted Query vs Scatter-Gather

### Targeted Query

A query includes the shard key (or enough of a compound shard key) for
MongoDB to identify the relevant shard or shards.

``` javascript
db.users.find({ userId: "user-1001" });
```

Mongos can target the shard that owns the matching shard-key range.

### Scatter-Gather Query

A query does not provide enough shard-key information to identify the
relevant shard. Mongos may need to send the query to multiple shards and
merge the results.

``` javascript
db.users.find({ name: "Aman" });
```

If `name` is not part of a useful shard-key pattern, the query may
involve multiple shards.

**Why does this matter?** Scatter-gather operations can increase network
traffic, latency and cluster workload. Design important queries with
shard routing in mind.

## 9. Replication vs Sharding vs Partitioning

  --------------------------------------------------------------------------
  Concept                 Meaning                    Main goal
  ----------------------- -------------------------- -----------------------
  Replication             Keep copies of the same    Availability and fault
                          data on multiple nodes     tolerance

  Sharding                Distribute different       Horizontal storage and
                          portions of data across    workload scaling
                          servers                    

  Partitioning            Divide a                   Data organization and
                          dataset/table/collection   manageability
                          into smaller logical       
                          pieces                     
  --------------------------------------------------------------------------

Sharding is a form of horizontal partitioning distributed across
multiple database servers. Terminology can vary by database system.

**Remember:** A MongoDB sharded cluster can use replica sets for its
shards. Sharding and replication solve different problems and can work
together.

## 10. MongoDB Sharding --- Conceptual Setup

The following commands illustrate operations performed against a
correctly configured sharded cluster. They do **not** create the cluster
infrastructure by themselves.

Connect to the `mongos` router:

``` bash
mongosh "mongodb://mongos-host:27017"
```

Enable sharding for the database:

``` javascript
sh.enableSharding("nexuscart");
```

Create an index that supports the intended hashed shard key:

``` javascript
use nexuscart
db.users.createIndex({ userId: "hashed" });
```

Shard the collection:

``` javascript
sh.shardCollection(
  "nexuscart.users",
  { userId: "hashed" }
);
```

Inspect the cluster:

``` javascript
sh.status();
```

Check collection distribution:

``` javascript
db.users.getShardDistribution();
```

**Notes** - Replace `mongos-host` with the reachable address of your
actual `mongos` router. - The database, collection, index and shard-key
design must be appropriate for your MongoDB version and deployment. - A
production sharded cluster requires config servers, shard replica sets,
mongos routers, networking, authentication, monitoring and backup
planning. - Sharding an existing collection has prerequisites and
operational considerations. Review MongoDB documentation for your server
version before doing it in production.

## 11. Connecting a Node.js / Mongoose Application

The application normally connects to `mongos`, rather than opening
separate connections to every shard.

``` javascript
import mongoose from "mongoose";

await mongoose.connect(
  "mongodb://mongos-host:27017/nexuscart"
);
```

A normal query can then be issued through Mongoose:

``` javascript
const user = await User.findOne({
  userId: "user-1001"
});
```

Mongos and MongoDB handle shard routing. The application should still
design queries and indexes carefully; connecting through `mongos` does
not automatically make every query efficient.

For production, use the actual cluster connection string and secure
credentials through environment variables or a secrets manager. Do not
hard-code passwords.

## 12. Advantages and Disadvantages

### Advantages

-   Horizontal scaling of storage and workload.
-   More capacity than a single database server.
-   Potentially higher aggregate read/write throughput.
-   Workload can be distributed across multiple machines.
-   Can be combined with replication for availability.

### Disadvantages

-   More operational and architectural complexity.
-   Shard-key mistakes can cause hotspots or uneven distribution.
-   Scatter-gather queries may be expensive.
-   Cross-shard transactions and queries can add coordination overhead.
-   Monitoring, backups, migrations and troubleshooting become more
    involved.
-   Sharding too early adds complexity without necessarily improving
    performance.

## 13. When Should We Use Sharding?

Consider sharding when measurements show that a single database server
cannot meet requirements for: - Data storage capacity. - Write
throughput. - Read throughput. - CPU, memory, disk I/O or network
capacity.

Before sharding, investigate query optimization, indexing, caching,
schema design, connection management and vertical scaling. Sharding is
not the first solution to every slow query.

## 14. Common Interview Questions

### Q1. What is sharding?

Sharding is horizontal partitioning in which a dataset is distributed
across multiple database servers to scale storage and workload.

### Q2. What is a shard key?

A shard key is the field or fields MongoDB uses to distribute documents
and route queries in a sharded collection.

### Q3. What is mongos?

Mongos is the query router through which applications access a MongoDB
sharded cluster.

### Q4. What is the difference between range and hashed sharding?

Range sharding distributes data by shard-key value ranges and can
support range queries. Hashed sharding distributes by hash values and
often improves distribution, but generally makes original-key range
queries less efficient.

### Q5. What is scatter-gather?

It is an operation where the router sends a query to multiple shards
because it cannot target only the relevant shard(s) from the supplied
shard-key information.

### Q6. Can sharding and replication be used together?

Yes. In MongoDB, each shard is commonly a replica set, combining
horizontal data distribution with redundancy and failover.

### Q7. Is sharding the same as backup?

No. Sharding distributes data; it does not provide an independent
backup. Accidental deletion or corruption can affect the distributed
dataset. Maintain separate backups.

### Q8. Should every application use sharding?

No. Sharding adds complexity. Use it when measured data size or workload
justifies horizontal distribution.

## 15. Quick Revision

-   Sharding = Horizontal scaling.
-   Shard = One partition of the dataset.
-   Shard key = Determines data distribution and query routing.
-   Mongos = Query router.
-   Config servers = Store cluster metadata.
-   Range sharding = Distributes key ranges.
-   Hashed sharding = Distributes hash values.
-   Zone sharding = Places key ranges on designated shards.
-   Targeted query = Routes to relevant shard(s).
-   Scatter-gather = Queries multiple shards.
-   Replication = Copies data; sharding = Splits data.
-   A shard can itself be a replica set.

## 16. Official Documentation

-   [MongoDB Sharding
    Overview](https://www.mongodb.com/docs/manual/sharding/)
-   [Hashed
    Sharding](https://www.mongodb.com/docs/manual/core/hashed-sharding/)
-   [Range
    Sharding](https://www.mongodb.com/docs/manual/core/ranged-sharding/)
-   [Zone
    Sharding](https://www.mongodb.com/docs/manual/core/zone-sharding/)
