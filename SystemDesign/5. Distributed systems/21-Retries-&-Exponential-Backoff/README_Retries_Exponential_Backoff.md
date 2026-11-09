# Retries & Exponential Backoff in Distributed Systems

> **System Design Notes \| Hinglish + English \| Node.js / Backend
> Focus**

Retries are a common reliability technique in distributed systems. When
a temporary failure occurs, the application can try the operation again
instead of immediately failing the request.

But retries must be designed carefully. Uncontrolled retries can
overload an already failing service and create a **retry storm**.

------------------------------------------------------------------------

## 1. What is a Retry?

A **retry** means attempting the same operation again after a failure.

### Real-world example

Suppose your Node.js backend calls an external payment service:

1.  Backend sends a payment-status request.
2.  Payment service temporarily returns `503 Service Unavailable`.
3.  Backend waits for a short duration.
4.  Backend tries again.
5.  Payment service responds successfully.

``` mermaid
sequenceDiagram
    participant API as Node.js API
    participant S as External Service
    API->>S: Request 1
    S-->>API: 503 Service Unavailable
    Note over API: Wait before retry
    API->>S: Request 2
    S-->>API: 503 Service Unavailable
    Note over API: Wait longer
    API->>S: Request 3
    S-->>API: 200 OK
```

Retries are useful for **temporary / transient failures**, not every
error.

------------------------------------------------------------------------

## 2. Why Do We Need Retries?

Distributed systems depend on networks and external services. Temporary
failures are normal.

Common transient failures: - Network connection reset - Temporary DNS or
network issue - Request timeout (outcome may be unknown) - HTTP
`429 Too Many Requests` - HTTP `502 Bad Gateway` - HTTP
`503 Service Unavailable` - HTTP `504 Gateway Timeout` - Temporary
database connection failure

Retries can improve the chance of success when a failure is temporary.

### But retries are not always safe

Suppose a payment request times out. The payment provider may have
completed the charge even though your backend did not receive the
response.

Blindly retrying can create a duplicate payment.

**Rule:** For operations that can create side effects, use idempotency
keys or another deduplication mechanism before retrying.

------------------------------------------------------------------------

## 3. What is Exponential Backoff?

**Exponential Backoff** means increasing the wait time after each failed
attempt, usually by multiplying the previous delay by a factor such as
2.

Formula:

\[ delay = baseDelay `\times 2`{=tex}\^{(attempt - 1)} \]

Suppose: - Base delay = 1 second - Multiplier = 2

  Attempt     Wait before next attempt
  --------- --------------------------
  1                           1 second
  2                          2 seconds
  3                          4 seconds
  4                          8 seconds
  5                         16 seconds

This gives a temporarily failing service time to recover.

``` mermaid
flowchart TD
    A[Request fails] --> B[Wait 1 second]
    B --> C[Retry]
    C --> D{Success?}
    D -->|Yes| E[Return result]
    D -->|No| F[Wait 2 seconds]
    F --> G[Retry]
    G --> H{Success?}
    H -->|Yes| E
    H -->|No| I[Wait 4 seconds]
    I --> J[Retry]
    J --> K{Success?}
    K -->|Yes| E
    K -->|No| L[Stop after retry limit]
    classDef start fill:#dbeafe,stroke:#2563eb,color:#172554
    classDef wait fill:#fef3c7,stroke:#d97706,color:#78350f
    classDef success fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef fail fill:#fee2e2,stroke:#dc2626,color:#7f1d1d
    class A,C,G,J start
    class B,F,I wait
    class E success
    class L fail
```

### Why not retry immediately?

If a service is already overloaded, thousands of clients retrying
instantly can increase traffic and make the outage worse.

Exponential backoff spreads retry attempts over time.

------------------------------------------------------------------------

## 4. What is Jitter?

If every client uses the exact same backoff schedule, they may retry at
the same time.

Example: - 10,000 clients fail at 10:00:00. - All wait exactly 2
seconds. - All retry at 10:00:02. - The service receives another huge
burst.

This is called a **thundering herd** effect.

**Jitter** adds randomness to retry delays so clients do not all retry
together.

### Full Jitter

A common strategy:

\[ delay = random(0, min(maxDelay, baseDelay
`\times 2`{=tex}\^{attempt-1})) \]

Example with a 1-second base delay:

  Attempt     Backoff cap Actual full-jitter delay
  --------- ------------- --------------------------------
  1              1 second Random between 0 and 1 second
  2             2 seconds Random between 0 and 2 seconds
  3             4 seconds Random between 0 and 4 seconds
  4             8 seconds Random between 0 and 8 seconds

The actual delay is random; the table shows the allowed range, not fixed
values.

``` mermaid
flowchart TD
    A[Many clients receive temporary errors] --> B[Calculate exponential backoff cap]
    B --> C[Add random jitter]
    C --> D[Clients wait different durations]
    D --> E[Requests spread over time]
    E --> F[Lower chance of retry burst]
    classDef input fill:#dbeafe,stroke:#2563eb,color:#172554
    classDef process fill:#fef3c7,stroke:#d97706,color:#78350f
    classDef result fill:#dcfce7,stroke:#16a34a,color:#14532d
    class A input
    class B,C,D process
    class E,F result
```

------------------------------------------------------------------------

## 5. Which Errors Should We Retry?

Retry only when the failure is likely to be temporary and retrying is
safe.

  -----------------------------------------------------------------------
  Error / Status          Retry?                  Reason
  ----------------------- ----------------------- -----------------------
  Network reset           Usually yes             May be temporary

  Timeout                 Depends                 Operation may already
                                                  have succeeded

  `429`                   Usually yes             Respect `Retry-After`
                                                  if present

  `500`                   Depends                 Could be transient or a
                                                  permanent application
                                                  bug

  `502`                   Usually yes, bounded    Gateway/upstream issue
                                                  may be temporary

  `503`                   Usually yes, bounded    Service temporarily
                                                  unavailable

  `504`                   Usually yes, bounded    Upstream timeout;
                                                  outcome may be
                                                  uncertain

  `400`                   Usually no              Invalid request

  `401`                   Usually no              Authentication must be
                                                  fixed/refreshed

  `403`                   Usually no              Permission denied

  `404`                   Usually no              Resource not found,
                                                  unless eventual
                                                  creation is expected
  -----------------------------------------------------------------------

### Important

-   Do not retry every `500` blindly; inspect the API's error contract.
-   For `429`, honor `Retry-After` when provided, subject to your
    overall deadline.
-   A timeout does not prove the server did not perform the operation.
-   Never retry forever.

------------------------------------------------------------------------

## 6. Node.js + JavaScript Practical Example

This is a simplified learning implementation of bounded retries with
exponential backoff and full jitter.

``` js
function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isRetryableError(error) {
  const status = error.status;

  // Example policy only. Adapt to the API's documented error behavior.
  return (
    error.code === "ECONNRESET" ||
    error.code === "ETIMEDOUT" ||
    status === 429 ||
    status === 502 ||
    status === 503 ||
    status === 504
  );
}

async function retryOperation(operation, options = {}) {
  const {
    maxAttempts = 4,
    baseDelayMs = 500,
    maxDelayMs = 8000
  } = options;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await operation();
    } catch (error) {
      const lastAttempt = attempt === maxAttempts;

      if (lastAttempt || !isRetryableError(error)) {
        throw error;
      }

      const backoffCap = Math.min(
        maxDelayMs,
        baseDelayMs * 2 ** (attempt - 1)
      );

      // Full jitter: random delay between 0 and the current cap.
      const delayMs = Math.random() * backoffCap;

      console.log(
        `Attempt ${attempt} failed. Retrying in ${Math.round(delayMs)} ms`
      );

      await sleep(delayMs);
    }
  }
}
```

### Usage

``` js
async function fetchProduct() {
  const response = await fetch("https://api.example.com/products/101");

  if (!response.ok) {
    const error = new Error(`HTTP ${response.status}`);
    error.status = response.status;
    throw error;
  }

  return response.json();
}

async function main() {
  try {
    const product = await retryOperation(fetchProduct, {
      maxAttempts: 4,
      baseDelayMs: 500,
      maxDelayMs: 5000
    });

    console.log("Product:", product);
  } catch (error) {
    console.error("Operation failed:", error.message);
  }
}

main();
```

This is a learning example. A production implementation should also
handle `Retry-After`, request deadlines, cancellation, response-body
cleanup, and the API's exact retryable-error contract.

------------------------------------------------------------------------

## 7. Retry-After Header

Some APIs tell the client how long to wait before retrying.

Example response:

``` http
HTTP/1.1 429 Too Many Requests
Retry-After: 3
```

The server is asking the client to wait 3 seconds before retrying.

`Retry-After` can be expressed as: - A number of seconds - An HTTP date

A client should respect it when valid, while also respecting its own
maximum request deadline and retry budget.

------------------------------------------------------------------------

## 8. Retry Limits, Timeouts and Deadlines

A reliable retry strategy needs more than a delay formula.

### Maximum attempts

Limit how many times an operation can run.

Example: - 1 initial attempt - 3 retries - 4 total attempts

Be precise whether a setting means *attempts* or *retries*.

### Per-attempt timeout

Each individual request should have a timeout so one attempt cannot hang
forever.

### Overall deadline

The complete operation should have a maximum total duration, including
all attempts and wait periods.

### Retry budget

A retry budget limits how much extra traffic retries can generate. It
helps prevent retries from overwhelming the service during an outage.

### Avoid nested retries

If API Gateway, service A, service B, and the database driver all retry
independently, the number of downstream attempts can multiply quickly.

Coordinate retry ownership and keep retry counts bounded.

------------------------------------------------------------------------

## 9. Retry Storm and Thundering Herd

### Retry storm

A retry storm occurs when many clients repeatedly retry a failing
dependency, increasing its load and worsening the failure.

### Thundering herd

Many clients attempt the same action at nearly the same time, often
after a shared delay or event.

``` mermaid
flowchart TD
    A[Service becomes unhealthy] --> B[Many requests fail]
    B --> C[All clients retry immediately]
    C --> D[Traffic spikes]
    D --> E[Service becomes even less healthy]
    E --> B
    classDef danger fill:#fee2e2,stroke:#dc2626,color:#7f1d1d
    classDef process fill:#fef3c7,stroke:#d97706,color:#78350f
    class A,B,C,D,E danger
```

### Prevention

-   Exponential backoff
-   Random jitter
-   Maximum attempts
-   Request timeouts and deadlines
-   Retry budgets
-   Rate limiting
-   Circuit breakers
-   Load shedding and graceful degradation

------------------------------------------------------------------------

## 10. Retries + Idempotency

These two concepts work together.

-   **Retry:** Try the operation again after a temporary failure.
-   **Idempotency:** Ensure repeating the same logical operation does
    not repeat its business effect.

### Payment example

1.  Client sends payment with key `payment-order-123`.
2.  Provider processes payment.
3.  Response is lost due to network timeout.
4.  Client retries with the same key.
5.  Backend/provider recognizes the same operation and returns the
    existing result.

``` mermaid
sequenceDiagram
    participant C as Client
    participant API as Backend
    participant PSP as Payment Provider
    C->>API: Pay ₹1,000 + key K
    API->>PSP: Charge + key K
    PSP-->>API: Payment successful
    Note over API,C: Response is lost
    C->>API: Retry + same key K
    API->>PSP: Retry / reconcile with key K
    PSP-->>API: Existing payment result
    API-->>C: Return payment result
```

**Rule:** Never assume a timeout means the payment failed. Reconcile
uncertain outcomes using the same stable idempotency key.

------------------------------------------------------------------------

## 11. Retries in BullMQ / Background Jobs

BullMQ supports retry configuration for failed jobs.

Example:

``` js
await queue.add(
  "send-invoice",
  { orderId: "order-123" },
  {
    attempts: 5,
    backoff: {
      type: "exponential",
      delay: 1000
    }
  }
);
```

This configures up to 5 total processing attempts with exponential
backoff starting at 1 second.

### Important production considerations

-   Make the worker's business operation idempotent.
-   Classify permanent vs transient errors; do not retry invalid jobs
    forever.
-   Configure bounded attempts.
-   Monitor failed jobs and use an appropriate failed-job / dead-letter
    workflow.
-   Ensure external side effects can safely be retried.
-   BullMQ's built-in exponential backoff is not automatically the same
    as a custom full-jitter policy. Add custom backoff behavior if
    jitter is required.

### Example flow

``` mermaid
flowchart TD
    Q[Queue job] --> W[Worker processes job]
    W --> D{Success?}
    D -->|Yes| C[Mark completed]
    D -->|No, retryable| R[Wait using backoff]
    R --> W
    D -->|Permanent error or attempts exhausted| F[Mark failed / recovery workflow]
    classDef queue fill:#dbeafe,stroke:#2563eb,color:#172554
    classDef process fill:#fef3c7,stroke:#d97706,color:#78350f
    classDef success fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef fail fill:#fee2e2,stroke:#dc2626,color:#7f1d1d
    class Q queue
    class W,R process
    class C success
    class F fail
```

------------------------------------------------------------------------

## 12. Retry vs Circuit Breaker

  -----------------------------------------------------------------------
  Feature                 Retry                   Circuit Breaker
  ----------------------- ----------------------- -----------------------
  Purpose                 Re-attempt temporary    Stop calls to an
                          failure                 unhealthy dependency

  Behavior                Calls again after       Opens and rejects/fails
                          waiting                 fast

  Best for                Short-lived transient   Repeated or sustained
                          errors                  failures

  Main risk               Extra traffic           Some calls are rejected
                                                  while open

  Works with              Backoff, jitter,        Timeouts, fallback,
                          idempotency             monitoring
  -----------------------------------------------------------------------

They complement each other: - Retry handles brief failures. - Circuit
breaker prevents repeated calls when the dependency is persistently
unhealthy.

A retry policy should not keep retrying while a circuit breaker is open.

------------------------------------------------------------------------

## 13. Common Mistakes

1.  Retrying every error, including permanent `400` or `403` errors.
2.  Retrying forever without a maximum attempt count.
3.  Using fixed delays for every client, causing synchronized retry
    bursts.
4.  Forgetting jitter.
5.  Retrying a payment without idempotency.
6.  Ignoring `Retry-After` on rate-limited APIs.
7.  Setting no timeout for an individual attempt.
8.  Ignoring the overall operation deadline.
9.  Creating nested retry loops across multiple services.
10. Treating every timeout as proof that the operation failed.
11. Using retries instead of fixing a persistent service failure.
12. Retrying non-idempotent queue jobs without deduplication or
    recovery.

------------------------------------------------------------------------

## 14. Interview Questions and Answers

### Q1. What is a retry?

A retry is another attempt to execute an operation after a failure,
usually when the failure may be temporary.

### Q2. What is exponential backoff?

A retry strategy that increases the delay exponentially after each
failed attempt, often using a multiplier such as 2.

### Q3. What is jitter?

Randomness added to retry delays to spread requests over time and
prevent synchronized retry bursts.

### Q4. What is a retry storm?

A situation where repeated retries from many clients increase load on an
unhealthy service and make the outage worse.

### Q5. Which errors should be retried?

Only errors classified as transient by the API contract, such as
selected network failures, `429`, `502`, `503`, or `504`, with bounded
attempts.

### Q6. Why is retrying a payment dangerous?

The payment may have succeeded even if the response timed out. A retry
without idempotency can charge the customer twice.

### Q7. What is the Retry-After header?

An HTTP response header that tells the client when it should retry,
commonly used with `429` or `503`.

### Q8. What is a retry budget?

A limit on the extra traffic generated by retries, helping protect the
system during failures.

### Q9. How are retry and circuit breaker different?

Retry makes another attempt after a failure; a circuit breaker stops
calls to a dependency that is repeatedly failing.

### Q10. Does BullMQ support exponential backoff?

Yes. BullMQ supports retry attempts and exponential backoff
configuration. Custom jitter requires additional
configuration/implementation.

------------------------------------------------------------------------

## 15. Quick Revision Notes

-   Retry = try an operation again after a failure.
-   Retry only transient failures.
-   Exponential backoff: `baseDelay × 2^(attempt - 1)`.
-   Use a maximum delay cap.
-   Jitter randomizes wait times.
-   Full jitter: random delay between 0 and the backoff cap.
-   Respect `Retry-After` where applicable.
-   Set per-attempt timeout and overall deadline.
-   Use bounded attempts and retry budgets.
-   Avoid nested retries and retry storms.
-   Use idempotency for side-effecting operations.
-   Timeout does not prove the operation failed.
-   Circuit breaker protects against sustained dependency failure.
-   BullMQ supports attempts and exponential backoff.

------------------------------------------------------------------------

## 16. MCQ Test

**Q1. What is the purpose of exponential backoff?**

A. Increase request payload size\
B. Increase wait time between failed attempts\
C. Disable the server\
D. Remove authentication

**Q2. Why do we add jitter?**

A. To synchronize all clients\
B. To spread retry attempts over time\
C. To remove network latency\
D. To increase database storage

**Q3. Which response commonly asks a client to slow down?**

A. `200 OK`\
B. `201 Created`\
C. `429 Too Many Requests`\
D. `204 No Content`

**Q4. What should a client do when a payment request times out?**

A. Assume payment failed and create a new payment\
B. Retry safely using the same idempotency key / reconcile status\
C. Generate a new key for every retry\
D. Ignore the payment

**Q5. What is a retry storm?**

A. A planned database backup\
B. Excessive retry traffic that worsens an outage\
C. A DNS record\
D. A successful deployment

**Q6. What does Retry-After communicate?**

A. When the client should retry\
B. The database password\
C. The API version\
D. The response size

**Q7. Which protects a failing dependency from repeated calls?**

A. Circuit breaker\
B. CSS\
C. HTML form\
D. Static file hosting

### Answer Key

  Question   Answer
  ---------- --------
  Q1         B
  Q2         B
  Q3         C
  Q4         B
  Q5         B
  Q6         A
  Q7         A

------------------------------------------------------------------------

## 17. One-Minute Interview Summary

"Retries improve reliability by attempting an operation again after a
transient failure. Exponential backoff increases the delay between
attempts, while jitter randomizes those delays to prevent synchronized
traffic spikes. A production retry policy should classify retryable
errors, respect Retry-After, use bounded attempts, timeouts, an overall
deadline, and a retry budget. For side-effecting operations such as
payments, retries must be combined with idempotency and reconciliation
because a timeout does not prove the operation failed. Circuit breakers
complement retries by stopping calls to dependencies that remain
unhealthy."

------------------------------------------------------------------------

## 18. Further Reading

-   [AWS Builders' Library: Timeouts, retries, and backoff with
    jitter](https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/)
-   [Google Cloud: Retry
    strategy](https://cloud.google.com/storage/docs/retry-strategy)
-   [BullMQ: Retrying failing
    jobs](https://docs.bullmq.io/guide/retrying-failing-jobs)
-   [HTTP Semantics --- RFC
    9110](https://www.rfc-editor.org/rfc/rfc9110)

------------------------------------------------------------------------

**Next topic in Distributed Systems:** Circuit Breaker --- Closed, Open,
Half-Open states, fallback, and production-level Node.js design.
