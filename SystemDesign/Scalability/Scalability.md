# System Design: Scalability

> Beginner-friendly notes on scalability for System Design / HLD, with
> visual diagrams, practical backend examples, metrics, trade-offs, and
> interview revision.

## Table of Contents

-   [1. What Is Scalability?](#1-what-is-scalability)
-   [2. Why Does Scalability Matter?](#2-why-does-scalability-matter)
-   [3. Scaling vs Scalability](#3-scaling-vs-scalability)
-   [4. Types of Scaling](#4-types-of-scaling)
-   [5. Understanding Load](#5-understanding-load)
-   [6. Performance Metrics](#6-performance-metrics)
-   [7. Bottlenecks](#7-bottlenecks)
-   [8. Celebrity Problem and
    Hotspots](#8-celebrity-problem-and-hotspots)
-   [9. Common Techniques for Improving
    Scalability](#9-common-techniques-for-improving-scalability)
-   [10. Practical Node.js Example](#10-practical-nodejs-example)
-   [11. Important Trade-offs](#11-important-trade-offs)
-   [12. Interview Questions](#12-interview-questions)
-   [13. Quick Revision](#13-quick-revision)

------------------------------------------------------------------------

## 1. What Is Scalability?

**Scalability is a system's ability to handle an increase in workload by
adding or using resources while keeping performance and reliability at
an acceptable level.**

Simple Hinglish:

> Agar application par users, requests, ya data badh jaaye, aur hum
> system ki capacity ko uske according badha sakein, toh system scalable
> hai.

### Example

Imagine an Express.js API:

-   Initially, it receives 100 requests per second.
-   Later, it receives 1,000 requests per second.
-   Eventually, it receives 10,000 requests per second.

A scalable architecture gives us ways to handle this growth without the
application becoming unacceptably slow or unreliable.

``` mermaid
flowchart TD
    A["Workload grows"] --> B["More requests / users / data"]
    B --> C["Existing capacity becomes insufficient"]
    C --> D["Identify bottleneck"]
    D --> E["Improve or add capacity"]
    E --> F["Handle workload at acceptable performance"]
```

**Important:** Scalability does not mean infinite capacity, zero
latency, or that adding servers will always improve performance
linearly. Every system has limits, costs, and bottlenecks.

## 2. Why Does Scalability Matter?

A system that works well for 100 users may struggle when 100,000 users
arrive at once.

Without enough capacity, you may see:

-   Increased response times.
-   Request timeouts.
-   CPU or memory exhaustion.
-   Database overload.
-   Failed requests.
-   Higher infrastructure costs due to inefficient resource use.

### How an application can become overloaded

``` mermaid
flowchart TD
    U["Many users"] --> LB["Incoming traffic"]
    LB --> APP["Application server"]
    APP --> DB["Database"]
    DB --> S{"Can the database handle the load?"}
    S -- "Yes" --> OK["Requests complete"]
    S -- "No" --> BAD["Slow queries / timeouts / errors"]
```

Adding application servers will not necessarily fix a database
bottleneck. First identify the part of the system that is limiting
capacity.

## 3. Scaling vs Scalability

These terms are related but not identical.

-   **Scaling** is the action of increasing or decreasing resources.
-   **Scalability** is the system's ability to handle workload growth
    effectively as resources or capacity change.

Example: Increasing a server from 4 GB RAM to 16 GB RAM is scaling up.
Whether that solves the actual performance problem depends on the
bottleneck.

## 4. Types of Scaling

### 4.1 Vertical Scaling (Scale Up)

Increase the resources of an existing machine, such as CPU, RAM, or
storage performance.

``` mermaid
flowchart TB
    A["Before"] --> S1["One server<br/>2 CPU / 4 GB RAM"]
    B["After"] --> S2["One stronger server<br/>8 CPU / 16 GB RAM"]
```

**Advantages** - Often simple to implement. - May require fewer
architecture changes. - Can be effective when the bottleneck is a
machine's CPU or memory.

**Limitations** - Hardware has an upper limit. - A single machine can
remain a single point of failure. - Larger machines may become
expensive. - It does not fix unrelated bottlenecks, such as inefficient
queries.

**Example:** Upgrade the virtual machine running an Express API from 2
vCPUs and 4 GB RAM to 8 vCPUs and 16 GB RAM.

### 4.2 Horizontal Scaling (Scale Out)

Add more machines or application instances and distribute the workload
among them.

``` mermaid
flowchart TD
    U["Users"] --> LB["Load balancer"]
    LB --> A1["App instance 1"]
    LB --> A2["App instance 2"]
    LB --> A3["App instance 3"]
    A1 --> DB["Shared database"]
    A2 --> DB
    A3 --> DB
```

**Advantages** - Can increase total capacity. - Can improve availability
when designed with redundancy and health checks. - Allows instances to
be added or removed as demand changes.

**Limitations** - Requires traffic distribution and operational
coordination. - Shared databases or other dependencies can become
bottlenecks. - Application instances should avoid relying on local-only
session state or local files when requests may reach different
instances. - More instances add infrastructure and debugging complexity.

**Example:** Run three Node.js instances behind Nginx or a cloud load
balancer.

### Vertical vs Horizontal Scaling

  -----------------------------------------------------------------------
  Point                   Vertical scaling        Horizontal scaling
  ----------------------- ----------------------- -----------------------
  Basic idea              Make one machine        Add more
                          stronger                machines/instances

  Resource change         CPU, RAM, storage       Number of
                                                  nodes/instances

  Upper limit             Limited by machine size Limited by architecture
                                                  and available resources

  Complexity              Often simpler initially Usually more
                                                  distributed-system
                                                  complexity

  Failure handling        One machine may remain  Redundancy is possible
                          critical                when designed correctly

  Typical example         Upgrade VM size         Add more Node.js
                                                  instances behind a load
                                                  balancer
  -----------------------------------------------------------------------

Neither approach is universally better. Choose based on the bottleneck,
availability requirements, cost, and application architecture.

## 5. Understanding Load

**Load is the amount and type of work the system is asked to perform.**

Request count alone does not describe the full workload. A simple cached
product lookup may be much cheaper than generating a large report.

### Important ways to describe load

1.  **Request rate:** Incoming requests per second (RPS).
2.  **Concurrency:** Number of requests or operations in progress at the
    same time.
3.  **Data volume:** Amount of data read, written, transferred, or
    processed.
4.  **Workload type:** CPU-heavy, memory-heavy, database-heavy, or
    network-heavy work.
5.  **Read/write mix:** The proportion of read operations compared with
    write operations.
6.  **Traffic pattern:** Steady traffic, daily peaks, sudden bursts, or
    seasonal demand.

### Example workload

Suppose an e-commerce backend receives:

-   500 product reads per second.
-   100 search requests per second.
-   40 order writes per second.

These request rates total 640 requests per second if measured over the
same interval. However, the workload's cost depends on what each request
does and which resources it uses.

### Little's Law: concurrency, throughput, and latency

For a stable system over a suitable measurement window:

**Average concurrency ≈ throughput × average response time**

Units must match. For example:

-   Throughput = 200 requests/second.
-   Average response time = 0.25 seconds.
-   Average requests in progress ≈ 200 × 0.25 = 50.

This is a relationship between average values, not a guarantee about
every request.

## 6. Performance Metrics

Scalability and performance are related, but they are not the same
thing. Metrics help us understand how a system behaves under a
particular workload.

### 6.1 Latency

The time taken for an operation or request to complete, measured using
an explicitly defined start and end point.

Example: An API request takes 180 milliseconds.

Lower latency is generally better for user-facing operations.

### 6.2 Throughput

The amount of work completed per unit of time.

Examples: - 800 completed requests per second. - 2,000 messages
processed per second. - 500 database transactions per second.

Higher throughput is useful only when the system still meets its
latency, error-rate, and correctness requirements.

### 6.3 Response time

The time from a client's request to receiving the response, as defined
by the measurement. Depending on the system and metric, this may include
network time, server processing, and waiting time.

### 6.4 Error rate

The proportion of requests that fail, such as requests returning server
errors or timing out.

A service processing many requests per second is not healthy if a large
fraction of them fail.

### 6.5 Resource utilization

-   CPU utilization: how busy the CPU is.
-   Memory utilization: how much memory is in use.
-   Disk I/O: how much reading/writing the storage system performs.
-   Network utilization: how much network capacity is being used.

High utilization is not automatically bad; the key is whether it causes
saturation, queue growth, latency, or errors.

### 6.6 Percentile latency: p50, p95, p99

Suppose p95 latency is 300 ms. This means approximately 95% of measured
requests completed in 300 ms or less, while approximately 5% took
longer.

-   **p50:** Median request latency.
-   **p95:** A useful view of slower requests.
-   **p99:** Helps reveal the slowest tail of requests.

Always define the time window and request population used to calculate a
percentile.

### Latency vs throughput

  -----------------------------------------------------------------------
  Metric                  Question answered       Example
  ----------------------- ----------------------- -----------------------
  Latency                 How long does a request 120 ms per request
                          take?                   

  Throughput              How much work is        1,000 requests/second
                          completed per second?   

  Concurrency             How much work is in     120 active requests
                          progress at once?       

  Error rate              How often do requests   0.5% of requests fail
                          fail?                   
  -----------------------------------------------------------------------

``` mermaid
flowchart LR
    L["Latency<br/>Time per operation"]
    T["Throughput<br/>Work completed per time"]
    C["Concurrency<br/>Work in progress"]
    E["Error rate<br/>Failed requests"]
    L --- T
    T --- C
    C --- E
```

These metrics influence one another, but they measure different things.
A system can have high throughput while some requests still experience
high latency.

## 7. Bottlenecks

A **bottleneck** is a component that limits the overall capacity or
performance of a system.

Common examples:

-   CPU-bound code uses too much processing time.
-   Memory pressure causes garbage collection or out-of-memory failures.
-   An unindexed database query scans too many documents or rows.
-   A database connection pool is exhausted.
-   One cache key receives disproportionate traffic.
-   A slow external API holds requests open.
-   A queue grows faster than workers can process it.

### Example: adding app servers does not solve every problem

``` mermaid
flowchart TD
    U["Users"] --> LB["Load balancer"]
    LB --> A1["Node.js instance 1"]
    LB --> A2["Node.js instance 2"]
    LB --> A3["Node.js instance 3"]
    A1 --> DB["One overloaded database"]
    A2 --> DB
    A3 --> DB
    DB --> X["Database remains bottleneck"]
```

### A sensible troubleshooting process

1.  Measure the system under representative load.
2.  Identify where time is spent: application, database, network, cache,
    or external dependency.
3.  Check latency percentiles, throughput, errors, CPU, memory, queue
    depth, and database metrics.
4.  Form a hypothesis about the bottleneck.
5.  Make one targeted change.
6.  Run the same test again and compare results.
7.  Check cost, correctness, and failure behavior as well as speed.

Do not add servers blindly. Measure first.

## 8. Celebrity Problem and Hotspots

In system-design discussions, a celebrity example often illustrates
**skewed traffic**: a very popular user, post, product, or cache key
receives much more traffic than others.

This is different from the classic DSA celebrity problem, which asks you
to identify someone who is known by everyone but knows no one.

### System-design example

A celebrity publishes a post. Millions of followers open the same post
around the same time. Requests may concentrate on one post ID, cache
key, database row, or partition.

``` mermaid
flowchart TD
    F["Millions of followers"] --> P["Popular post"]
    P --> K["Same post ID / cache key"]
    K --> H["Hotspot: concentrated demand"]
    H --> S["High latency or overloaded resource"]
```

### Potential mitigations

-   Cache frequently accessed post data.
-   Distribute read traffic across suitable replicas or cache nodes.
-   Identify hot keys and monitor skew in traffic.
-   Use request coalescing or single-flight techniques where suitable,
    so concurrent cache misses do not all trigger the same expensive
    work.
-   Use rate limits or load shedding when necessary to protect the
    system.
-   Design partitions and data access patterns to avoid concentrating
    all work on one shard.

There is no universal fix. The right approach depends on freshness
requirements, write volume, cache consistency, and the system's data
model.

## 9. Common Techniques for Improving Scalability

### 9.1 Load balancing

Distributes incoming traffic among healthy application instances. It
helps only if the instances and downstream dependencies have enough
capacity.

### 9.2 Caching

Stores reusable results closer to the application or user to reduce
repeated work.

Example: Cache popular product details in Redis rather than querying
MongoDB for every read.

Caching introduces decisions about expiration, invalidation, stale data,
and cache misses.

### 9.3 Database optimization

-   Add indexes that support actual query patterns.
-   Avoid unnecessary queries and large payloads.
-   Inspect query plans and slow-query logs.
-   Use connection pooling appropriately.
-   Consider read replicas or sharding only when the workload and
    bottleneck justify them.

### 9.4 Asynchronous processing

Move work that does not need to finish during the request into
background jobs or queues.

Example: Accept an order request, persist the order safely, then process
email notifications asynchronously. Critical business guarantees must
still be preserved.

### 9.5 Stateless application instances

Keep shared state in suitable external systems where appropriate, such
as a database, Redis, or object storage, so requests can be handled by
different application instances.

Not all state must be externalized, but local-only state can make
horizontal scaling harder.

### 9.6 Autoscaling

Automatically increase or decrease the number of instances based on
demand or metrics. Autoscaling has startup delays and limits; it cannot
instantly solve every traffic spike or a saturated shared database.

### 9.7 CDN and object storage

A CDN can serve cacheable static assets closer to users. Object storage
can store files without forcing every file transfer through an
application server.

## 10. Practical Node.js Example

Suppose you have a simple Express API:

``` js
import express from "express";

const app = express();

app.get("/products", async (req, res, next) => {
  try {
    const products = await Product.find({})
      .limit(50)
      .lean();

    res.json(products);
  } catch (error) {
    next(error);
  }
});

app.listen(5000, () => {
  console.log("Server running on port 5000");
});
```

This is a simplified example; it assumes a `Product` model is defined
and imported.

If traffic grows, investigate before changing the architecture:

1.  Is the database query slow?
2.  Does the query use a suitable index?
3.  Is the endpoint returning too much data?
4.  Would caching help if product data is read frequently?
5.  Is the Node.js process CPU-bound or waiting on I/O?
6.  Would multiple instances help after the database bottleneck is
    addressed?

A conceptual architecture after adding multiple app instances and
caching might look like this:

``` mermaid
flowchart TD
    U["Clients"] --> LB["Load balancer"]
    LB --> A1["Node.js instance A"]
    LB --> A2["Node.js instance B"]
    A1 --> R["Redis cache"]
    A2 --> R
    R -->|Cache miss| DB["MongoDB"]
    A1 -->|Cache miss| DB
    A2 -->|Cache miss| DB
```

This diagram is illustrative, not a complete production architecture. A
real implementation needs clear cache keys, expiration and invalidation
rules, error handling, database capacity planning, security,
observability, and deployment configuration.

### How to test it

Use a load-testing tool such as k6, autocannon, or another approved tool
to generate a representative workload in a controlled environment.

Record: - Requests per second. - p50, p95, and p99 latency. - Error and
timeout rates. - CPU and memory utilization. - Database latency and
connection usage. - Cache hit rate. - Queue depth, if asynchronous
processing is involved.

Increase load gradually, observe where performance degrades, and avoid
running aggressive tests against production without permission and
safeguards.

## 11. Important Trade-offs

System design is about trade-offs, not choosing a technology because it
sounds advanced.

  -----------------------------------------------------------------------
  Choice                  Benefit                 Cost or limitation
  ----------------------- ----------------------- -----------------------
  Vertical scaling        Simple capacity         Machine limits and
                          increase                potentially expensive
                                                  upgrades

  Horizontal scaling      More aggregate capacity Coordination and
                          and potential           shared-dependency
                          redundancy              bottlenecks

  Caching                 Faster repeated reads,  Invalidation and
                          fewer origin requests   possible stale data

  Read replicas           More read capacity      Replication lag and
                                                  consistency
                                                  considerations

  Sharding                Can distribute data and Routing, rebalancing,
                          load                    and operational
                                                  complexity

  Async queues            Decouple work and       Eventual completion,
                          absorb bursts           retries, duplicate
                                                  delivery concerns

  Autoscaling             Adjusts capacity with   Delays, limits, and
                          demand                  possible scaling
                                                  oscillations
  -----------------------------------------------------------------------

## 12. Interview Questions

### Q1. What is scalability?

Scalability is a system's ability to handle increasing workload by
increasing or using capacity while maintaining acceptable performance
and reliability.

### Q2. What is the difference between vertical and horizontal scaling?

Vertical scaling increases resources on one machine. Horizontal scaling
adds machines or instances to distribute workload.

### Q3. Does adding more application servers always increase throughput?

No. A shared database, external API, network, or another dependency may
remain the bottleneck.

### Q4. What is the difference between latency and throughput?

Latency measures how long an operation takes. Throughput measures how
much work is completed per unit of time.

### Q5. What is a hotspot?

A hotspot is a resource receiving disproportionately high traffic or
work, such as a celebrity's post or a popular cache key.

### Q6. How would you investigate a slow API?

Measure latency percentiles, request rate, errors, CPU, memory, database
query times, connection pools, cache behavior, and downstream
dependencies. Then target the measured bottleneck.

### Q7. Why can caching improve scalability?

Caching can serve repeated reads without doing the same expensive work
at the origin each time. It is less helpful when data changes constantly
or requests rarely repeat.

### Q8. Is a scalable system automatically highly available?

No. Scalability concerns handling workload growth. High availability
concerns keeping a service usable despite failures. Good architecture
may address both, but one does not guarantee the other.

### Q9. What is p95 latency?

It is the latency threshold at or below which approximately 95% of
measured requests completed during the selected measurement window.

### Q10. What is the first step before scaling a system?

Measure the system and identify the bottleneck under a representative
workload.

## 13. Quick Revision

  Term            Remember it as
  --------------- ------------------------------------------------
  Scalability     Ability to handle growth in workload
  Scaling         Increasing or decreasing resources
  Scale up        Make one machine stronger
  Scale out       Add more machines or instances
  Load            Work imposed on the system
  Latency         Time taken per operation
  Throughput      Work completed per unit of time
  Concurrency     Work in progress at the same time
  Bottleneck      Component limiting overall performance
  Hotspot         Disproportionately loaded resource
  Load balancer   Distributes traffic across instances
  Cache           Stores reusable results to avoid repeated work
  p95 latency     95th percentile of measured latency

### Final mental model

``` mermaid
flowchart LR
    A["Workload / load"] --> B["Measure performance"]
    B --> C["Find bottleneck"]
    C --> D["Choose a targeted improvement"]
    D --> E["Test again"]
    E --> F["Verify capacity, latency, errors, and cost"]
```

**One-line summary:** Understand the load, measure the system, identify
the bottleneck, choose the right scaling strategy, and test whether the
change actually improved the system.

------------------------------------------------------------------------

*Suggested next topic: Performance vs Scalability --- how a fast system
differs from a system that can handle growing demand.*
