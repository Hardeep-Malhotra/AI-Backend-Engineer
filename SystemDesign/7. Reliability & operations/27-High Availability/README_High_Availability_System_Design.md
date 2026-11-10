# High Availability (HA) --- System Design Notes

> Practical, interview-ready notes with Node.js examples.

## 1. What is High Availability?

**High Availability (HA)** is the ability of a system to remain
operational and accessible for a high percentage of time, even when some
components fail.

In simple words: keep the application available to users as much as
possible.

### Example: E-commerce application

Imagine an e-commerce application where users browse products, place
orders, and make payments.

If the application has only one server and that server crashes, the
entire application may become unavailable.

``` mermaid
flowchart TD
    U[Users] --> S[Single Application Server]
    S --> X[Server crashes]
    X --> D[Application unavailable]
```

With High Availability, multiple instances can serve traffic. If one
instance fails, healthy instances continue handling requests.

``` mermaid
flowchart TD
    U[Users] --> LB[Load Balancer]
    LB --> S1[Application Server 1]
    LB --> S2[Application Server 2]
    S1 --> H1{Healthy?}
    H1 -->|No| R[Remove from traffic]
    H1 -->|Yes| C[Continue serving]
    S2 --> C
```

## 2. Core principles

### 2.1 Redundancy

Redundancy means maintaining additional instances or alternative
components so that a failure does not stop the whole system.

Examples: - Multiple application server instances. - Database
replicas. - Redundant network paths. - Backup power and storage.

Redundancy is useful only when the alternate component is actually
independent and ready to take over.

### 2.2 Single Point of Failure (SPOF)

A **Single Point of Failure** is a component whose failure can make the
whole system, or a critical part of it, unavailable.

Examples: - One application server with no backup. - One load balancer
with no redundant instance. - One database node with no replica or
recovery plan. - A single network link used by all traffic.

Having multiple application servers does not guarantee HA if the load
balancer, database, DNS, or network remains a SPOF.

### 2.3 Health checks

Health checks help determine whether an instance is alive and whether it
is ready to serve requests.

Common types:

  -----------------------------------------------------------------------
  Check                   What it answers         Typical action
  ----------------------- ----------------------- -----------------------
  Liveness                Is the application      Restart if it is stuck
                          process alive?          or dead

  Readiness               Can this instance       Add/remove it from
                          safely accept traffic   traffic
                          now?                    

  Dependency check        Are critical            Report degraded health;
                          dependencies reachable? use carefully
  -----------------------------------------------------------------------

A readiness failure should generally stop new traffic to that instance,
not necessarily restart it. Avoid making liveness depend on every
external service: a temporary database outage could otherwise cause
every application instance to restart repeatedly.

## 3. How High Availability works

A common architecture uses: 1. A traffic entry point or load balancer.
2. Multiple application instances. 3. Health checks to identify
unhealthy instances. 4. Redundant data and infrastructure components. 5.
Monitoring and alerts to detect failures.

``` mermaid
flowchart TD
    U[Users] --> LB[Highly Available Load Balancer]
    LB --> A1[App Instance A]
    LB --> A2[App Instance B]
    LB --> A3[App Instance C]
    A1 --> DB[(Database)]
    A2 --> DB
    A3 --> DB
    DB -. replication / recovery .-> DR[(Replica or Recovery Copy)]
```

This is a conceptual diagram. The database, load balancer, network, DNS,
and storage also need appropriate redundancy; otherwise they may remain
single points of failure.

## 4. Availability calculation

A simple availability formula is:

\[ Availability = `\frac{Uptime}{Total\ Time}`{=tex} `\times 100`{=tex}
\]

For a 30-day month:

-   Total time = 30 × 24 × 60 = 43,200 minutes.
-   Downtime = 30 minutes.
-   Uptime = 43,200 − 30 = 43,170 minutes.

\[ Availability = `\frac{43170}{43200}`{=tex} `\times 100`{=tex}
`\approx 99.93`{=tex}% \]

### Common availability targets

  Availability     Approx. downtime per 365-day year
  -------------- -----------------------------------
  99%                   3 days, 15 hours, 36 minutes
  99.9%              8 hours, 45 minutes, 36 seconds
  99.99%                      52 minutes, 34 seconds
  99.999%                      5 minutes, 15 seconds

These are approximate theoretical budgets. Actual SLA calculations may
define measurement windows, exclusions, and service boundaries
differently.

## 5. Node.js + Express: basic health endpoints

Install Express:

``` bash
npm install express
```

Create `server.js`:

``` js
const express = require("express");

const app = express();

app.get("/health/live", (req, res) => {
  // The process is running and can respond.
  res.status(200).json({
    status: "alive",
    uptimeSeconds: process.uptime()
  });
});

app.get("/health/ready", async (req, res) => {
  // In a real application, check whether required dependencies
  // and initialization steps are ready for this instance.
  const isReady = true;

  if (!isReady) {
    return res.status(503).json({
      status: "not_ready"
    });
  }

  return res.status(200).json({
    status: "ready"
  });
});

app.listen(5000, () => {
  console.log("Server listening on port 5000");
});
```

Run:

``` bash
node server.js
```

Test:

``` text
GET http://localhost:5000/health/live
GET http://localhost:5000/health/ready
```

Example liveness response:

``` json
{
  "status": "alive",
  "uptimeSeconds": 120.45
}
```

**Important:** This is a learning example. A production readiness
endpoint should check the dependencies and initialization state that are
genuinely required to serve traffic. Use timeouts and avoid expensive
checks on every probe.

## 6. High Availability vs Scalability

  -----------------------------------------------------------------------
  High Availability                   Scalability
  ----------------------------------- -----------------------------------
  Keeps a system accessible despite   Helps a system handle increased
  failures                            workload

  Focuses on uptime and fault         Focuses on capacity and performance
  tolerance                           under load

  Uses redundancy, health checks, and Uses vertical or horizontal scaling
  failover                            

  Example: another instance serves    Example: add more instances to
  traffic after one fails             handle more users
  -----------------------------------------------------------------------

A system can be scalable without being highly available, and vice versa.

## 7. High Availability vs Reliability

-   **Availability:** Is the service accessible when users need it?
-   **Reliability:** Does the system perform its required function
    correctly and consistently over time?

A service can respond successfully but return incorrect order totals. It
may be available but not reliable.

## 8. Common techniques

-   **Redundancy:** Keep alternate instances for critical components.
-   **Load balancing:** Distribute requests across healthy instances.
-   **Health checks:** Detect instances that should not receive traffic.
-   **Failover:** Switch to a backup component after failure.
-   **Replication:** Maintain additional copies of data.
-   **Monitoring and alerting:** Detect degradation and notify
    operators.
-   **Graceful degradation:** Keep essential features working when
    optional dependencies fail.
-   **Multi-zone deployment:** Spread instances across independent
    availability zones to reduce the impact of a zone failure.

No single technique guarantees HA. The whole dependency chain must be
considered.

## 9. Common mistakes

1.  Running multiple app instances while keeping one unprotected
    database.
2.  Treating a successful HTTP response from `/health` as proof that
    every dependency is healthy.
3.  Restarting an instance because a non-critical third-party API is
    temporarily unavailable.
4.  Forgetting that a load balancer or shared network can itself fail.
5.  Assuming replication is the same as backup. Replication can copy
    accidental deletion or corruption; independent backups are still
    needed.
6.  Targeting five nines without considering the cost and operational
    complexity.

## 10. When should we use High Availability?

HA is especially important for: - Payment and banking systems. -
E-commerce checkout and order processing. - Healthcare and critical
services. - SaaS platforms with uptime commitments. - Applications where
downtime causes significant financial or user impact.

The required availability target should be based on business impact,
cost, and the service's SLA/SLO.

## 11. Interview questions

**Q1. What is High Availability?**\
High Availability is the ability of a system to remain accessible and
operational for a high percentage of time, even when some components
fail.

**Q2. What is redundancy?**\
Redundancy means maintaining additional components or instances so
another can take over when one fails.

**Q3. What is SPOF?**\
A Single Point of Failure is a component whose failure can make a
critical part of the system unavailable.

**Q4. Does a load balancer guarantee High Availability?**\
No. It helps distribute traffic, but the load balancer, database,
network, DNS, and other dependencies must also be protected against
failure.

**Q5. What is the difference between liveness and readiness?**\
Liveness checks whether the process is alive. Readiness checks whether
it is currently prepared to receive traffic.

**Q6. Is replication the same as backup?**\
No. Replication maintains additional copies for availability, while
backups provide recovery points. Replication may also copy unwanted
changes or corruption.

**Q7. What is graceful degradation?**\
It means preserving essential functionality when optional services or
features are unavailable.

## 12. Quick revision

-   HA = Keep the service available as much as possible.
-   Redundancy = Extra components or instances.
-   SPOF = One failure can take down a critical part.
-   Load balancer = Distributes traffic.
-   Health check = Evaluates instance health.
-   Liveness = Is the process alive?
-   Readiness = Can it receive traffic?
-   Failover = Backup takes over.
-   Availability = Uptime ÷ Total time × 100.

## 13. Knowledge check

1.  What happens if all app servers are redundant but the only database
    fails?
2.  Why should readiness and liveness checks be separate?
3.  Can a load balancer itself become an SPOF?
4.  Why are independent backups needed even when database replication
    exists?
5.  What is the difference between High Availability and Scalability?

## 14. Learning checklist

-   [ ] Understand High Availability.
-   [ ] Understand redundancy and SPOF.
-   [ ] Understand load balancing in HA architecture.
-   [ ] Understand liveness and readiness checks.
-   [ ] Calculate availability percentages and downtime budgets.
-   [ ] Explain HA vs scalability vs reliability.
-   [ ] Identify SPOFs in a sample architecture.

------------------------------------------------------------------------

**Next topic:** 7.2 Failover --- primary/secondary failover, automatic
vs manual failover, database failover, and practical architecture.
