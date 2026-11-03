# Performance vs Scalability

> Beginner-friendly System Design notes with diagrams, backend examples, and interview revision.

## 1. Core idea

- **Performance:** How quickly and efficiently a system handles a particular workload.
- **Scalability:** How well a system handle's a growing workload when demand or capacity increases.

Example:
- Performance asks: “How quickly does my API respond?”
- Scalability asks: “Can my API keep working when traffic grows from 100 to 100,000 users?”

## 2. Visual overview

```mermaid
flowchart TD
    A[System Design] --> B[Performance]
    A --> C[Scalability]
    B --> D[Response time]
    B --> E[Resource efficiency]
    C --> F[Handle more requests]
    C --> G[Add capacity]
```

| | Performance | Scalability |
|---|---|---|
| Main focus | Speed and efficiency | Handling growth |
| Typical question | Why is this request slow? | What happens when traffic grows 10×? |
| Useful metrics | Latency, CPU time, p95/p99 | Capacity under increasing load |
| Common approaches | Optimize queries, cache, reduce work | Add instances, load balance, partition workload |

## 3. Backend example

Imagine a Node.js + Express API that returns products.

**Before optimization**
```text
Client -> Express API -> Slow MongoDB query -> Response in 800 ms
```

**After query/index optimization**
```text
Client -> Express API -> Optimized MongoDB query -> Response in 90 ms
```

This is a **performance improvement**: the same request completes faster.

Now imagine traffic grows from 100 requests/second to 5,000 requests/second. You may need multiple API instances, a load balancer, caching, and database capacity planning.

```mermaid
flowchart TD
    C[Clients] --> LB[Load Balancer]
    LB --> A1[Node.js instance 1]
    LB --> A2[Node.js instance 2]
    LB --> A3[Node.js instance 3]
    A1 --> DB[(Database)]
    A2 --> DB
    A3 --> DB
```

This is **scalability design**. But if MongoDB is already the bottleneck, adding API instances alone may not fix the problem.

## 4. Can a system be one without the other?

Yes:
- A system may be fast with 100 users but fail under 100,000 users.
- A system may handle more traffic after scaling but still have slow responses due to a database bottleneck.
- A good design aims to be both performant and scalable at its expected workload.

## 5. Techniques

### Improve performance
- Find and optimize slow database queries.
- Add appropriate indexes.
- Cache frequently requested data when freshness rules allow.
- Reduce unnecessary computation and network calls.
- Measure p50, p95, and p99 latency.

### Improve scalability
- Add application instances (horizontal scaling).
- Use a load balancer and health checks.
- Keep app instances stateless where practical.
- Use caching and a CDN for suitable content.
- Scale or redesign database access if it becomes the bottleneck.
- Move non-urgent work to background queues.

## 6. Common mistakes

- **“More servers always make everything faster.”** Not necessarily; the database or another shared dependency may still be overloaded.
- **“Fast under light load means scalable.”** Not proven; test with increasing traffic.
- **“Caching is always safe.”** Consider data freshness, invalidation, privacy, and correctness.

## 7. Interview-ready answer

**Performance** describes how efficiently a system responds under a given workload. **Scalability** describes how well it can handle increasing workload by adding or using capacity. Optimizing a MongoDB query from 800 ms to 90 ms improves performance; adding API instances behind a load balancer to handle more traffic improves scalability. Always check shared bottlenecks such as the database.

## 8. Quick revision

- Performance = speed/efficiency for a workload.
- Scalability = ability to handle growth.
- Measure before choosing a fix.
- More application servers do not automatically solve a database bottleneck.

## 9. Self-check

1. An API query drops from 800 ms to 90 ms. Performance or scalability?
2. Traffic grows 10× and you add healthy API instances behind a load balancer. What are you improving?
3. Why might more API instances fail to fix slow responses?
4. Does low latency at 100 requests/second prove the system can handle 10,000 requests/second?

<details>
<summary>Answers</summary>

1. Performance.
2. Scalability/capacity.
3. A shared bottleneck, such as the database, may still be overloaded.
4. No. Test with increasing load and measure the results.
</details>
