# Availability vs Reliability

> Beginner-friendly System Design notes with uptime calculations, backend examples, diagrams, and interview revision.

## 1. Definitions

- **Availability:** The degree to which a system is accessible and usable when needed.
- **Reliability:** The degree to which a system performs its intended function correctly and consistently over time.

In simple words:
- Availability asks: **“Can I use the service right now?”**
- Reliability asks: **“Does it keep doing the right thing consistently?”**

They are related, but not identical. In this beginner note, reliability focuses on correct, consistent operation.

## 2. Visual comparison

| Situation | Availability | Reliability |
|---|---|---|
| Service is down | Low during the outage | A failure has occurred |
| API responds but returns incorrect payment amounts | It may be available | Poor correctness/reliability |
| API works correctly and consistently | Available while accessible | Reliable behaviour |
| One server fails, another takes over | Service may remain available | Depends on whether operations remain correct |

## 3. Availability percentage

A common simplified formula:

\[
\text{Availability} = \frac{\text{Total time} - \text{Downtime}}{\text{Total time}} \times 100\%
\]

Example: A 30-day month has 720 hours. If the service is down for 1 hour:
- Total time = 720 hours
- Downtime = 1 hour
- Uptime = 719 hours

\[
\frac{719}{720}\times100 \approx 99.86\%
\]

Approximate downtime budgets for a 30-day month:

| Availability target | Approximate downtime |
|---|---:|
| 99% | 7 hours 12 minutes |
| 99.9% | 43 minutes 12 seconds |
| 99.99% | 4 minutes 19 seconds |

These are illustrative calculations. Real service-level objectives define their own measurement windows and what counts as downtime.

## 4. Backend example: payment API

```mermaid
flowchart TD
    C[Customer] --> API[Payment API]
    API --> DB[(Order / payment records)]
    API --> PSP[Payment provider]
    API --> R[Payment result]
```

An API might respond to requests but occasionally charge a customer twice. The endpoint was reachable, but the system did not behave correctly.

Ways to improve reliability:
- Validate inputs and payment states.
- Use database transactions where appropriate.
- Use idempotency keys so retries do not create duplicate operations.
- Handle timeouts and retries carefully.
- Test failure scenarios and monitor errors.

## 5. High availability with redundancy

One application server can be a single point of failure. Multiple instances and health checks can help keep the service working when one instance fails.

```mermaid
flowchart TD
    C[Clients] --> LB[Load balancer]
    LB --> A[App instance A: healthy]
    LB -. avoids unhealthy instance .-> B[App instance B: failed]
    A --> DB[(Database)]
```

If instance B fails, the load balancer can stop sending it traffic while A continues—provided A has enough capacity.

**Important:** Two app instances do not guarantee end-to-end high availability. The load balancer, database, network, and other dependencies can also fail; they need appropriate redundancy and recovery design.

## 6. Improve availability

- Run multiple application instances across suitable failure boundaries.
- Use health checks and route traffic away from unhealthy instances.
- Plan database backups, replication, and recovery.
- Monitor the service and alert on failures.
- Test failover and disaster-recovery procedures.
- Avoid single points of failure where the business requirements justify the cost.

## 7. Improve reliability

- Add automated tests and failure-path tests.
- Validate data and enforce important invariants.
- Use idempotency for operations that may be retried.
- Use bounded retries with backoff instead of retrying forever.
- Use transactions or atomic updates where appropriate.
- Add observability: logs, metrics, traces, and useful alerts.

## 8. Interview-ready answer

Availability is about whether a system is accessible and usable when needed. Reliability is about whether it performs its intended function correctly and consistently. A payment API could be reachable but unreliable if it sometimes processes the same payment twice. Multiple instances and health checks can improve availability; testing, idempotency, validation, and careful failure handling can improve reliability.

## 9. Quick revision

- Availability = accessible/usable when needed.
- Reliability = correct and consistent operation over time.
- An available system can still return incorrect results.
- Redundancy and failover can improve availability.
- Tests, idempotency, transactions, and careful retries can improve reliability.
- Measure availability over an explicit time window with a clear definition of downtime.

## 10. Self-check

1. What does availability measure?
2. An API is reachable but sometimes returns incorrect payment amounts. What property is suffering?
3. In a 720-hour month, a service has 7.2 hours of downtime. What is its availability?
4. How can a load balancer help when one app instance fails?
5. Does 100% availability guarantee every response is correct?

<details>
<summary>Answers</summary>

1. Whether the service is accessible and usable when needed.
2. Reliability/correctness.
3. (720 − 7.2) / 720 × 100 = 99%.
4. It can route traffic away from the unhealthy instance to a healthy one.
5. No. Availability and correctness are different properties.
</details>
