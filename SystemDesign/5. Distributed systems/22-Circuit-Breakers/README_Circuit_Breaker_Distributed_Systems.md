# Circuit Breaker Pattern in Distributed Systems

> **System Design Notes \| Hinglish + English \| Node.js / Backend
> Focus**

The Circuit Breaker pattern protects an application from repeatedly
calling a dependency that is failing or responding too slowly. It helps
prevent cascading failures and gives the dependency time to recover.

------------------------------------------------------------------------

## 1. What is Circuit Breaker?

Circuit Breaker is a **resilience design pattern**. It monitors calls to
an external service and temporarily blocks calls when failures cross a
configured threshold.

Simple Hinglish: maan le tera Node.js backend baar-baar Payment Service
ko request bhej raha hai, lekin Payment Service down hai. Agar tu
continuously requests bhejta rahega, toh tera backend bhi slow ya
overloaded ho sakta hai.

Circuit Breaker kuch failures ke baad circuit **OPEN** kar deta hai.
OPEN state mein requests ko external service tak bhejne ke bajaye
fast-fail ya fallback diya jaata hai.

### Real-world example

-   E-commerce API calls Inventory Service.
-   Inventory Service repeatedly times out.
-   Circuit breaker opens.
-   New requests are rejected quickly or receive a safe fallback.
-   After a waiting period, a few probe requests are allowed.
-   If the dependency has recovered, the circuit closes.

------------------------------------------------------------------------

## 2. Why Do We Need Circuit Breaker?

Without a circuit breaker, repeated calls to a failing service can
cause:

-   Thread / connection pool exhaustion
-   Long request queues
-   Increased latency
-   More timeouts
-   Cascading failures across services
-   Resource exhaustion in the caller service

### Without Circuit Breaker

``` mermaid
flowchart TD
    A[Client Requests] --> B[Order Service]
    B --> C[Payment Service]
    C --> D[Repeated timeouts]
    D --> E[Order Service waits]
    E --> F[Requests and connections pile up]
    F --> G[Order Service becomes unhealthy]
    classDef bad fill:#fee2e2,stroke:#dc2626,color:#7f1d1d
    class A,B,C,D,E,F,G bad
```

### With Circuit Breaker

``` mermaid
flowchart TD
    A[Client Requests] --> B[Order Service]
    B --> C{Circuit Breaker}
    C -->|Closed: allow| D[Payment Service]
    D -->|Failures exceed threshold| E[Open circuit]
    C -->|Open: fast fail| F[Fallback / clear error]
    E --> G[Wait recovery interval]
    G --> H[Half-Open: limited probes]
    H -->|Probe succeeds| I[Close circuit]
    H -->|Probe fails| E
    classDef service fill:#dbeafe,stroke:#2563eb,color:#172554
    classDef open fill:#fee2e2,stroke:#dc2626,color:#7f1d1d
    classDef probe fill:#fef3c7,stroke:#d97706,color:#78350f
    classDef good fill:#dcfce7,stroke:#16a34a,color:#14532d
    class A,B,D service
    class E,F open
    class G,H probe
    class I good
```

------------------------------------------------------------------------

## 3. Three States of Circuit Breaker

A circuit breaker generally has three states:

`<box-placeholder />`{=html}

### 3.1 CLOSED

-   Normal state.
-   Requests are allowed to reach the dependency.
-   Circuit breaker tracks failures.
-   If failures cross the configured threshold within the monitoring
    window, it opens.

Example: Payment Service is healthy, so requests pass through.

### 3.2 OPEN

-   Dependency is considered unhealthy.
-   Requests are blocked from reaching it.
-   Application can return a fast error or use a fallback.
-   After a configured reset / recovery interval, circuit transitions to
    HALF-OPEN.

Example: Payment Service is timing out repeatedly. Stop sending it more
traffic for a while.

### 3.3 HALF-OPEN

-   Recovery-check state.
-   Only a limited number of probe requests are allowed.
-   If probes succeed, circuit closes.
-   If a probe fails, circuit opens again.

Example: After 30 seconds, allow one or a few test requests to Payment
Service.

### State transition diagram

``` mermaid
stateDiagram-v2
    [*] --> CLOSED
    CLOSED --> OPEN: Failure threshold reached
    OPEN --> HALF_OPEN: Recovery timer expires
    HALF_OPEN --> CLOSED: Probe succeeds
    HALF_OPEN --> OPEN: Probe fails
```

### Quick comparison

  State       Requests to dependency   Behavior
  ----------- ------------------------ -----------------------
  CLOSED      Allowed                  Track failures
  OPEN        Blocked                  Fast fail or fallback
  HALF-OPEN   Limited probes           Test recovery

------------------------------------------------------------------------

## 4. How Does Circuit Breaker Decide to Open?

A circuit breaker needs a failure policy.

Typical configuration includes:

-   **Failure threshold:** e.g. 5 failures
-   **Monitoring window:** e.g. 10 seconds
-   **Open duration:** e.g. 30 seconds
-   **Half-open probe limit:** e.g. 2 requests
-   **Slow-call threshold:** e.g. calls taking more than 2 seconds
-   **Minimum calls:** minimum sample count before calculating failure
    rate

Example policy:

``` text
If at least 10 calls occur in a 10-second window
AND more than 50% fail,
OPEN the circuit for 30 seconds.
Then allow 2 probe requests in HALF-OPEN.
```

This is an example configuration, not a universal default. Production
thresholds should be based on service behavior and SLOs.

**Important:** A single failure should not necessarily open the circuit.
Use a sensible rolling time window and minimum sample size to avoid
reacting to one random error.

------------------------------------------------------------------------

## 5. Circuit Breaker vs Retry vs Timeout

These patterns solve different problems.

  -----------------------------------------------------------------------
  Pattern                 Purpose                 Example
  ----------------------- ----------------------- -----------------------
  Timeout                 Stop waiting too long   Stop waiting after 2
                          for one call            seconds

  Retry                   Re-attempt a transient  Try again with backoff
                          failure                 

  Circuit Breaker         Stop calling a          Block calls for 30
                          dependency that keeps   seconds
                          failing                 
  -----------------------------------------------------------------------

### How they work together

1.  Set a timeout for each dependency call.
2.  Retry only selected transient errors, with bounded attempts and
    backoff.
3.  Circuit breaker tracks failures and blocks calls when the dependency
    is unhealthy.
4.  Use a safe fallback only when business semantics allow it.

Avoid retrying endlessly inside an OPEN circuit. The circuit breaker
should prevent calls from reaching the unhealthy dependency.

------------------------------------------------------------------------

## 6. Node.js Practical Implementation

The following is a **simplified learning implementation** using
JavaScript. It demonstrates the three states, failure threshold, open
duration, and one half-open probe at a time.

It is not a complete production library. Production systems need
rolling-window metrics, concurrency-safe state, slow-call handling,
cancellation, monitoring, and careful fallback design.

``` js
class CircuitBreaker {
  constructor(options = {}) {
    this.failureThreshold = options.failureThreshold ?? 3;
    this.resetTimeout = options.resetTimeout ?? 5000;

    this.state = "CLOSED";
    this.failureCount = 0;
    this.nextAttempt = Date.now();
    this.halfOpenProbeInProgress = false;
  }

  async fire(operation) {
    if (this.state === "OPEN") {
      if (Date.now() < this.nextAttempt) {
        throw new Error("Circuit is OPEN. Request blocked.");
      }

      this.state = "HALF_OPEN";
      console.log("Circuit moved to HALF_OPEN");
    }

    if (
      this.state === "HALF_OPEN" &&
      this.halfOpenProbeInProgress
    ) {
      throw new Error("Half-open probe already in progress");
    }

    const isProbe = this.state === "HALF_OPEN";

    if (isProbe) {
      this.halfOpenProbeInProgress = true;
    }

    try {
      const result = await operation();

      this.failureCount = 0;

      if (isProbe) {
        this.state = "CLOSED";
        this.halfOpenProbeInProgress = false;
        console.log("Probe succeeded. Circuit CLOSED");
      }

      return result;
    } catch (error) {
      if (isProbe) {
        this.halfOpenProbeInProgress = false;
        this.open();
      } else {
        this.failureCount++;

        if (this.failureCount >= this.failureThreshold) {
          this.open();
        }
      }

      throw error;
    }
  }

  open() {
    this.state = "OPEN";
    this.nextAttempt = Date.now() + this.resetTimeout;
    this.halfOpenProbeInProgress = false;
    console.log("Circuit OPEN");
  }
}
```

### Using the Circuit Breaker

``` js
const breaker = new CircuitBreaker({
  failureThreshold: 3,
  resetTimeout: 5000
});

async function callPaymentService() {
  // Demo dependency: replace with a real HTTP request.
  const shouldFail = Math.random() < 0.7;

  if (shouldFail) {
    throw new Error("Payment service unavailable");
  }

  return { status: "SUCCESS" };
}

async function makePaymentRequest() {
  try {
    const result = await breaker.fire(callPaymentService);
    console.log("Payment result:", result);
  } catch (error) {
    console.error("Request failed:", error.message);
  }
}

makePaymentRequest();
```

### What happens?

-   First failures increase `failureCount`.
-   After 3 consecutive failures, circuit opens.
-   While OPEN, calls fail fast.
-   After 5 seconds, one call is allowed as a HALF-OPEN probe.
-   If it succeeds, circuit closes.
-   If it fails, circuit opens again.

**Learning-code limitation:** This simple example counts consecutive
failures rather than using a rolling failure-rate window. It is not safe
for multiple Node.js processes or all concurrent production scenarios.
Prefer a well-tested library for production.

------------------------------------------------------------------------

## 7. Fallback Strategy

When the circuit is OPEN, the application may return a fallback if that
fallback is correct for the business operation.

Examples: - Product recommendation service down → show popular
products. - Reviews service down → show product details without
reviews. - Analytics service down → show last-known dashboard data. -
Payment service down → clearly report that payment could not currently
be processed; never pretend payment succeeded.

### Fallback flow

``` mermaid
flowchart TD
    A[Incoming request] --> B[Circuit Breaker]
    B -->|Closed| C[Call dependency]
    B -->|Open| D[Fallback]
    C -->|Success| E[Return real result]
    C -->|Failure| F[Update breaker state]
    F --> G{Fallback safe?}
    G -->|Yes| D
    G -->|No| H[Return clear service error]
    D --> I[Return fallback response]
    classDef input fill:#dbeafe,stroke:#2563eb,color:#172554
    classDef process fill:#fef3c7,stroke:#d97706,color:#78350f
    classDef success fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef fail fill:#fee2e2,stroke:#dc2626,color:#7f1d1d
    class A input
    class B,C,F process
    class D,E,I success
    class H fail
```

**Critical:** A fallback must not hide a failed critical operation. For
example, a payment endpoint must not return a fake successful payment
just because the payment provider is unavailable.

------------------------------------------------------------------------

## 8. Circuit Breaker in Microservices

Consider an e-commerce architecture:

-   API Gateway
-   Order Service
-   Payment Service
-   Inventory Service
-   Notification Service

If Notification Service becomes unhealthy, Order Service should not wait
indefinitely for it.

A circuit breaker can: - Block calls to the failing notification
dependency. - Allow order processing to continue if notification is
asynchronous and non-critical. - Queue notification work for later
delivery. - Recover when the dependency becomes healthy.

``` mermaid
flowchart TD
    C[Client] --> API[API Gateway]
    API --> O[Order Service]
    O --> P[Circuit Breaker: Payment]
    O --> N[Circuit Breaker: Notification]
    P --> PS[Payment Service]
    N --> NS[Notification Service]
    N --> Q[Notification Queue / Retry Later]
    classDef client fill:#dbeafe,stroke:#2563eb,color:#172554
    classDef service fill:#fef3c7,stroke:#d97706,color:#78350f
    classDef queue fill:#ede9fe,stroke:#7c3aed,color:#3b0764
    class C,API client
    class O,P,N,PS,NS service
    class Q queue
```

The correct behavior depends on business criticality: - Payment failure
should usually stop or leave the payment in a pending/failed state. -
Notification failure may be handled asynchronously. - Inventory
reservation failure should prevent order confirmation if stock is
required.

------------------------------------------------------------------------

## 9. Production-Level Considerations

A production circuit breaker should consider:

1.  **Rolling time window:** Count failures over a time window instead
    of only lifetime or simple totals.
2.  **Failure-rate threshold:** Open when the percentage of failed calls
    crosses a threshold.
3.  **Minimum call volume:** Avoid opening based on too few samples.
4.  **Slow-call threshold:** Treat excessively slow calls as unhealthy
    when appropriate.
5.  **Concurrency control:** Limit how many HALF-OPEN probes can run.
6.  **Timeouts:** Bound the duration of every dependency call.
7.  **Failure classification:** Do not count every error as a dependency
    failure. For example, a caller's invalid request should not usually
    trip the dependency breaker.
8.  **Fallback:** Use only a semantically safe fallback.
9.  **Metrics and logs:** Track state changes, rejected calls, failures,
    slow calls, and probe results.
10. **Scope:** Usually maintain a breaker per dependency/operation or
    other carefully chosen boundary.
11. **Multi-instance behavior:** Decide whether each process has a local
    breaker or whether shared coordination is genuinely required. Local
    breakers are common; a distributed shared breaker adds complexity.
12. **Testing:** Test open, half-open, recovery, concurrency, and
    dependency timeout behavior.

------------------------------------------------------------------------

## 10. Common Mistakes

1.  Calling the dependency even while the circuit is OPEN.
2.  Opening the circuit after one random failure without a sensible
    policy.
3.  Having no timeout on dependency calls.
4.  Retrying repeatedly while the circuit is OPEN.
5.  Returning fake success as a fallback for payments.
6.  Counting client validation errors as dependency failures.
7.  Allowing unlimited HALF-OPEN probes.
8.  Never measuring circuit state or failure rate.
9.  Treating the simple demo class as production-ready.
10. Assuming one process's breaker state automatically protects every
    other service instance.

------------------------------------------------------------------------

## 11. Interview Questions and Answers

### Q1. What is the Circuit Breaker pattern?

A resilience pattern that temporarily blocks calls to a failing
dependency to prevent repeated failures and cascading outages.

### Q2. What are its three states?

CLOSED, OPEN, and HALF-OPEN.

### Q3. What happens in CLOSED state?

Calls are allowed and the breaker monitors failures.

### Q4. What happens in OPEN state?

Calls are blocked or fast-failed, often with a safe fallback.

### Q5. What is HALF-OPEN?

A recovery-testing state where a limited number of probe calls are
allowed.

### Q6. What happens if a HALF-OPEN probe fails?

The circuit returns to OPEN and starts another recovery interval.

### Q7. Difference between retry and circuit breaker?

Retry attempts an operation again after a failure. Circuit breaker stops
calls when a dependency is repeatedly unhealthy.

### Q8. Why are timeouts important?

Without timeouts, calls may hang and consume resources even when a
circuit breaker is present.

### Q9. Should every error count toward opening the circuit?

No. Count dependency failures and slow calls according to policy; do not
usually count caller validation errors.

### Q10. Can a fallback be used for payment?

Only if it is semantically safe. A payment service outage must never be
represented as a successful payment.

------------------------------------------------------------------------

## 12. Quick Revision Notes

-   Circuit Breaker protects a service from repeatedly calling a failing
    dependency.
-   Three states: CLOSED, OPEN, HALF-OPEN.
-   CLOSED: calls allowed, failures tracked.
-   OPEN: calls blocked / fast-fail.
-   HALF-OPEN: limited probe requests test recovery.
-   Probe success → CLOSED.
-   Probe failure → OPEN.
-   Use timeouts, failure thresholds, and rolling windows.
-   Retry handles temporary failures; Circuit Breaker handles sustained
    failures.
-   Use fallback only when business semantics allow it.
-   Do not retry endlessly while circuit is OPEN.
-   Monitor state transitions and rejected calls.
-   A simple in-memory class is a learning demo, not a production
    implementation.

------------------------------------------------------------------------

## 13. MCQ Test

**Q1. What is the main purpose of Circuit Breaker?**

A. Compress database records\
B. Prevent repeated calls to an unhealthy dependency\
C. Increase image size\
D. Replace authentication

**Q2. Which state allows normal requests?**

A. OPEN\
B. HALF-OPEN\
C. CLOSED\
D. FAILED

**Q3. Which state blocks calls and usually fast-fails?**

A. CLOSED\
B. OPEN\
C. HALF-OPEN\
D. STARTED

**Q4. What is the purpose of HALF-OPEN?**

A. Permanently disable the service\
B. Test whether the dependency has recovered\
C. Delete failed requests\
D. Increase retry count forever

**Q5. What happens when a HALF-OPEN probe succeeds?**

A. Circuit usually moves to CLOSED\
B. Circuit always stays OPEN\
C. Server shuts down\
D. Database is deleted

**Q6. Which pattern is used to attempt a transient failure again?**

A. Circuit Breaker\
B. Retry\
C. Sharding\
D. Replication

**Q7. Should a payment fallback return fake success when the provider is
down?**

A. Yes\
B. No

### Answer Key

  Question   Answer
  ---------- --------
  Q1         B
  Q2         C
  Q3         B
  Q4         B
  Q5         A
  Q6         B
  Q7         B

------------------------------------------------------------------------

## 14. One-Minute Interview Summary

"Circuit Breaker is a resilience pattern used in distributed systems to
prevent repeated calls to an unhealthy dependency. It has three states:
CLOSED, OPEN, and HALF-OPEN. In CLOSED, calls are allowed and failures
are monitored. When the configured failure threshold is reached, it
opens and blocks calls quickly. After a recovery interval, it allows
limited probe requests in HALF-OPEN. If probes succeed, it closes; if
they fail, it opens again. In production, it should work with timeouts,
bounded retries, safe fallbacks, metrics, and a rolling failure window
to reduce cascading failures."

------------------------------------------------------------------------

## 15. Further Reading

-   [Martin Fowler: Circuit
    Breaker](https://martinfowler.com/bliki/CircuitBreaker.html)
-   [Microsoft: Circuit Breaker
    pattern](https://learn.microsoft.com/en-us/azure/architecture/patterns/circuit-breaker)
-   [Opossum --- Node.js Circuit
    Breaker](https://github.com/nodeshift/opossum)
-   [Resilience4j CircuitBreaker
    concepts](https://resilience4j.readme.io/docs/circuitbreaker)

------------------------------------------------------------------------

**Distributed Systems core topics complete:** Fundamentals, Replication,
CAP Theorem, Consistency, Idempotency, Retries, and Circuit Breaker.
Next roadmap section: **Application Architecture --- Monolith vs
Microservices, API Gateway, Service Discovery, and Service-to-Service
Communication.**
