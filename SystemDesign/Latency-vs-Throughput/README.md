# Latency vs Throughput

> Beginner-friendly System Design notes covering response time, request rate, concurrency, Little’s Law, and backend examples.

## 1. Definitions

- **Latency:** How long one operation takes. Usually measured in milliseconds (ms).
- **Throughput:** How much work completes per unit of time. APIs often use requests per second (RPS).
- **Concurrency:** How many operations are in progress at the same time.

Examples:
- One request takes **200 ms** → latency is 200 ms.
- The service completes **1,000 requests/second** → throughput is 1,000 RPS.
- 80 requests are in progress at one moment → concurrency is 80.

## 2. Visual idea

```mermaid
flowchart LR
    A[Client sends request] --> B[API processes request]
    B --> C[Response received]
    A -. elapsed time .-> C
```

Latency measures elapsed time for an operation. Throughput counts completed operations over a time interval.

## 3. Restaurant analogy

- **Latency:** How long one customer waits for their meal.
- **Throughput:** How many meals the restaurant serves per hour.
- **Concurrency:** How many orders are being handled at once.

A restaurant can serve many meals per hour while some customers still wait a long time. Therefore, **high throughput does not guarantee low latency**.

## 4. Comparison

| Metric | What it answers | Typical unit |
|---|---|---|
| Latency | How long did this request take? | ms or seconds |
| Throughput | How much work finished per second? | requests/second |
| Concurrency | How many operations are in progress? | count |

### Latency percentiles
- **p50:** 50% of measured requests finish at or below this time.
- **p95:** 95% finish at or below this time.
- **p99:** 99% finish at or below this time.

If p95 latency is 400 ms, 95% of measured requests completed in 400 ms or less; the slowest 5% took longer.

## 5. What causes high latency?

- Slow database queries or missing indexes.
- Too many network calls.
- CPU-heavy processing.
- Queueing when requests arrive faster than work can finish.
- Resource limits or connection-pool exhaustion.

### Improve latency
- Profile and fix the actual bottleneck.
- Add suitable database indexes.
- Cache repeated reads when freshness rules allow.
- Reduce unnecessary processing and network round trips.
- Avoid uncontrolled queue buildup.

### Improve throughput
- Increase useful parallelism or add application instances.
- Improve database capacity and query efficiency.
- Cache repeated reads.
- Move non-urgent work to background workers.
- Tune connection pools and concurrency limits based on measurements.

**Warning:** Increasing timeouts does not make work faster. It may keep resources occupied for longer.

## 6. Little’s Law

For a stable system:

\[
L = \lambda W
\]

Where:
- **L** = average number of operations in the system (in progress)
- **λ** = average throughput (operations per second)
- **W** = average time in the system (seconds)

Example: throughput = **200 requests/second**, average time = **0.5 seconds**.

\[
L = 200 \times 0.5 = 100
\]

So, on average, about **100 requests are in progress**.

Units check: requests/second × seconds = requests. Little’s Law describes averages in a stable system; individual requests can have different latencies.

## 7. Backend example

```text
Client -> Node.js / Express -> MongoDB -> Response
```

If MongoDB is slow, latency may rise. If requests arrive faster than the system can complete them, the queue can grow and increase latency.

```mermaid
flowchart TD
    A[Requests arrive] --> B[API processing]
    B --> C[(Database)]
    C --> D[Completed responses]
    C -->|Too slow| E[Queue grows]
    E --> F[Latency rises]
```

Monitor latency and throughput together; one metric alone does not describe the whole system.

## 8. Interview-ready answer

Latency is the time taken by an individual request, while throughput is the amount of work completed per unit of time. Concurrency is the number of operations in progress. High throughput does not automatically mean low latency because queueing or a slow dependency can make requests wait. For a stable system, Little’s Law relates average in-progress work to throughput and average time: **L = λW**.

## 9. Quick revision

- Latency = time per operation.
- Throughput = completed operations per unit time.
- Concurrency = operations in progress.
- High throughput does not guarantee low latency.
- Little’s Law: **L = λW**.
- Measure p95/p99 as well as averages to understand slow requests.

## 10. Self-check

1. An API request takes 150 ms. Which metric is this?
2. A service completes 2,500 requests each second. Which metric is this?
3. Does high throughput guarantee every request has low latency?
4. Throughput is 200 requests/second and average time is 0.5 seconds. What is the average number of requests in progress?
5. Why might increasing every timeout make a struggling service worse?

<details>
<summary>Answers</summary>

1. Latency.
2. Throughput.
3. No.
4. 200 × 0.5 = 100 requests.
5. Requests may hold connections/resources longer and allow queues to build up; timeouts do not speed up processing.
</details>
