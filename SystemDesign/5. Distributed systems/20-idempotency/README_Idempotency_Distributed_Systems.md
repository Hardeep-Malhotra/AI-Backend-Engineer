# Idempotency in Distributed Systems

> **System Design Notes \| Hinglish + English \| Node.js / Backend
> Focus**

Idempotency is a critical concept in distributed systems and backend
engineering. It helps ensure that repeating the same request does not
accidentally repeat the business operation.

------------------------------------------------------------------------

## 1. What is Idempotency?

An operation is **idempotent** if performing it one or multiple times
produces the same final effect as performing it once.

Mathematically:

\[ f(f(x)) = f(x) \]

Simple Hinglish: agar same request galti se 2, 3 ya 10 baar aa jaaye,
toh business operation ka final result ek baar execute hone jaisa hi
rehna chahiye.

### Example: Payment

Suppose a customer pays ₹1,000.

-   First request: payment is successful.
-   Client does not receive the response because of a network timeout.
-   Client retries the same request.
-   Without idempotency, customer might be charged twice.
-   With idempotency, server recognizes the duplicate request and
    returns the original result instead of creating another charge.

**Important:** Idempotency does not mean the server receives only one
request. Duplicate requests may arrive; the system ensures they do not
create duplicate business effects.

------------------------------------------------------------------------

## 2. Why Do We Need Idempotency?

In distributed systems, a client cannot always know whether a request
succeeded when a connection fails.

Common reasons: - Network timeout - Client retry - Browser refresh or
double-click - Mobile app reconnect - Load balancer or gateway retry -
Message broker redelivery - Worker crash after performing an action but
before acknowledging a job

Idempotency protects against: - Duplicate payments - Duplicate orders -
Duplicate refunds - Duplicate email or notification jobs (where
supported) - Duplicate inventory operations

### The classic timeout problem

``` mermaid
sequenceDiagram
    participant C as Client
    participant S as Backend
    participant P as Payment Provider
    C->>S: POST /payments
    S->>P: Charge ₹1,000
    P-->>S: Payment successful
    Note over S,C: Network timeout before response reaches client
    C->>S: Retry POST /payments
    S->>P: Another charge? (unsafe without idempotency)
```

The backend may have completed the payment even though the client saw a
timeout. A retry must not blindly create a second payment.

------------------------------------------------------------------------

## 3. Idempotency Key

An **Idempotency-Key** is a unique identifier sent by the client for one
logical operation.

Example request:

``` http
POST /api/payments
Idempotency-Key: pay-order-123-attempt-1
Content-Type: application/json
```

``` json
{
  "orderId": "order_123",
  "amount": 1000,
  "currency": "INR"
}
```

When the same logical payment is retried, the client must reuse the same
key.

``` mermaid
flowchart TD
    A[Client sends request + Idempotency-Key] --> B[Backend checks key]
    B --> C{Key already exists?}
    C -->|No| D[Atomically reserve key]
    D --> E[Execute business operation]
    E --> F[Store final result]
    F --> G[Return result]
    C -->|Yes, completed| H[Return stored result]
    C -->|Yes, in progress| I[Wait or return in-progress response]
    classDef request fill:#dbeafe,stroke:#2563eb,color:#172554
    classDef process fill:#fef3c7,stroke:#d97706,color:#78350f
    classDef success fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef pending fill:#fee2e2,stroke:#dc2626,color:#7f1d1d
    class A request
    class B,D,E process
    class F,G,H success
    class I pending
```

### Rules for a good key

-   Generate a high-entropy unique key for each logical operation.
-   Reuse the same key for retries of that operation.
-   Generate a new key for a genuinely new operation.
-   Scope keys to the authenticated user/account and operation where
    appropriate.
-   Store a request fingerprint so the same key cannot be reused with
    different payment details.
-   Define a retention period based on business and provider
    requirements.

Never generate a fresh key for every retry; that defeats the purpose.

------------------------------------------------------------------------

## 4. How the Backend Handles Idempotency

A robust backend typically stores:

  Field                       Purpose
  --------------------------- --------------------------------------
  `key`                       Client's idempotency key
  `userId` / `accountId`      Owner / scope
  `requestHash`               Detect changed payload for same key
  `status`                    `IN_PROGRESS`, `COMPLETED`, `FAILED`
  `responseCode`              Original HTTP status
  `responseBody`              Original result to replay
  `resourceId`                Payment/order identifier
  `createdAt` / `expiresAt`   Retention and cleanup

### Request lifecycle

1.  Validate authentication and request format.
2.  Read the idempotency key.
3.  Calculate a stable hash of the relevant request fields.
4.  Atomically create or claim a record protected by a unique
    constraint.
5.  If the key already exists:
    -   Different request hash → reject key reuse.
    -   Completed → return stored result.
    -   In progress → return a documented in-progress response or wait
        safely.
    -   Failed → apply a deliberate retry/recovery policy.
6.  Execute the operation.
7.  Persist the result and status.
8.  Return the result.

### State diagram

``` mermaid
stateDiagram-v2
    [*] --> IN_PROGRESS: Key claimed atomically
    IN_PROGRESS --> COMPLETED: Operation succeeds
    IN_PROGRESS --> FAILED: Operation fails
    FAILED --> IN_PROGRESS: Safe retry / recovery policy
    COMPLETED --> COMPLETED: Duplicate request replays result
```

------------------------------------------------------------------------

## 5. Node.js + Express Learning Example

This example demonstrates the basic idea with an in-memory `Map`.

**Warning:** This is only a learning demo. It is not production-safe: -
Data disappears when the process restarts. - Multiple Node.js instances
do not share the Map. - It does not provide durable atomic
reservation. - Concurrent requests and crash recovery need stronger
handling.

``` js
const express = require("express");
const crypto = require("crypto");

const app = express();
app.use(express.json());

const idempotencyStore = new Map();

function createRequestHash(body) {
  // Hash only the fields that define this logical operation.
  const stablePayload = JSON.stringify({
    orderId: body.orderId,
    amount: body.amount,
    currency: body.currency
  });

  return crypto
    .createHash("sha256")
    .update(stablePayload)
    .digest("hex");
}

app.post("/payments", async (req, res) => {
  const key = req.get("Idempotency-Key");

  if (!key) {
    return res.status(400).json({
      message: "Idempotency-Key header is required"
    });
  }

  const requestHash = createRequestHash(req.body);
  const existing = idempotencyStore.get(key);

  if (existing) {
    if (existing.requestHash !== requestHash) {
      return res.status(409).json({
        message: "Idempotency key reused with a different request"
      });
    }

    if (existing.status === "COMPLETED") {
      return res.status(existing.response.status).json(
        existing.response.body
      );
    }

    return res.status(409).json({
      message: "Request is already being processed"
    });
  }

  // Demo only: this check-and-set is not a distributed atomic claim.
  idempotencyStore.set(key, {
    requestHash,
    status: "IN_PROGRESS"
  });

  try {
    // Replace with a real payment-provider integration.
    const payment = {
      paymentId: crypto.randomUUID(),
      orderId: req.body.orderId,
      amount: req.body.amount,
      currency: req.body.currency,
      status: "SUCCESS"
    };

    const response = {
      status: 201,
      body: payment
    };

    idempotencyStore.set(key, {
      requestHash,
      status: "COMPLETED",
      response
    });

    return res.status(response.status).json(response.body);
  } catch (error) {
    idempotencyStore.set(key, {
      requestHash,
      status: "FAILED"
    });

    return res.status(500).json({
      message: "Payment processing failed"
    });
  }
});

app.listen(3000, () => {
  console.log("Server running on port 3000");
});
```

### Test with curl

First request:

``` bash
curl -X POST http://localhost:3000/payments \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: order-123-payment-1" \
  -d '{"orderId":"order-123","amount":1000,"currency":"INR"}'
```

Send the exact same request again with the same key. The demo returns
the stored payment result.

Now change the amount but reuse the same key. The demo returns
`409 Conflict`.

------------------------------------------------------------------------

## 6. Production-Level Design

For production, an in-memory Map is not enough. Use a durable shared
store such as a relational database or another datastore that provides
atomic uniqueness/conditional writes.

### Example database table

``` sql
CREATE TABLE idempotency_keys (
    id BIGSERIAL PRIMARY KEY,
    account_id VARCHAR(100) NOT NULL,
    idempotency_key VARCHAR(255) NOT NULL,
    request_hash VARCHAR(64) NOT NULL,
    status VARCHAR(20) NOT NULL,
    response_code INTEGER,
    response_body JSONB,
    resource_id VARCHAR(100),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP,
    UNIQUE (account_id, idempotency_key)
);
```

The unique constraint prevents two concurrent requests from claiming the
same key for the same account.

### Production architecture

``` mermaid
flowchart TD
    C[Client] --> API[API Gateway / Express API]
    API --> V[Validate key and request]
    V --> DB[(Idempotency Records)]
    DB --> D{Existing key?}
    D -->|Completed| R[Replay stored response]
    D -->|In progress| P[Return documented pending response]
    D -->|New key| X[Atomically claim key]
    X --> PAY[Payment Provider]
    PAY --> SAVE[Persist payment result]
    SAVE --> DB
    SAVE --> OUT[Return response]
    classDef client fill:#dbeafe,stroke:#2563eb,color:#172554
    classDef process fill:#fef3c7,stroke:#d97706,color:#78350f
    classDef store fill:#ede9fe,stroke:#7c3aed,color:#3b0764
    classDef success fill:#dcfce7,stroke:#16a34a,color:#14532d
    class C client
    class API,V,X,PAY process
    class DB store
    class R,OUT success
```

### Important production concerns

1.  **Atomic key reservation:** Use a unique constraint or atomic
    conditional insert. Do not rely on `findOne()` followed by
    `insertOne()` without protection.
2.  **Request fingerprint:** Same key + different payload should be
    rejected.
3.  **In-progress requests:** Define what duplicates receive while the
    first request is running.
4.  **Crash recovery:** If a process crashes after the external payment
    succeeds but before the result is saved, reconcile using the
    provider's idempotency support or payment reference. Do not blindly
    charge again.
5.  **External provider:** Pass a stable idempotency key to the payment
    provider if supported.
6.  **Retention:** Keep records long enough to cover realistic retry
    windows and business requirements.
7.  **Security:** Scope keys to the authenticated account; avoid
    exposing another user's stored response.
8.  **Observability:** Log key identifiers safely, duplicate hits,
    in-progress conflicts, and reconciliation failures. Avoid logging
    secrets or sensitive payment data.

------------------------------------------------------------------------

## 7. The Hardest Case: Crash After Payment Success

This is a crucial interview and production-design scenario.

Suppose: 1. Backend sends a charge request to the payment provider. 2.
Provider successfully charges the customer. 3. Backend crashes before
saving `COMPLETED` in its database. 4. Client retries.

The local idempotency record may still say `IN_PROGRESS`. If the backend
charges again, duplicate payment can occur.

### Safe recovery approach

-   Use the same stable idempotency key with the payment provider, if
    supported.
-   Save a provider payment/reference ID as soon as safely available.
-   On retry, query/reconcile the provider's status using the stable
    reference.
-   Mark the local record completed after confirming the provider
    result.
-   Use webhooks as an additional source of payment status, with
    idempotent webhook handling.

``` mermaid
sequenceDiagram
    participant C as Client
    participant API as Backend
    participant DB as Idempotency DB
    participant PSP as Payment Provider
    C->>API: Pay + stable key K
    API->>DB: Claim key K
    API->>PSP: Charge with key K
    PSP-->>API: Payment successful
    Note over API,DB: Backend crashes before saving result
    C->>API: Retry with same key K
    API->>DB: Find K = IN_PROGRESS
    API->>PSP: Reconcile / retry with same provider key K
    PSP-->>API: Return existing payment result
    API->>DB: Save COMPLETED + payment reference
    API-->>C: Return original payment result
```

**Key lesson:** Idempotency across your own API and a third-party
provider requires coordination and reconciliation. A local database
record alone cannot guarantee exactly-once execution of an external side
effect.

------------------------------------------------------------------------

## 8. Idempotency in HTTP Methods

HTTP defines some methods as idempotent in terms of their intended
effect.

  -----------------------------------------------------------------------
  HTTP Method             Idempotent by           Explanation
                          definition?             
  ----------------------- ----------------------- -----------------------
  GET                     Yes                     Read operation should
                                                  not change server state

  PUT                     Yes                     Replacing a resource
                                                  with the same
                                                  representation has the
                                                  same intended effect

  DELETE                  Yes                     Repeating deletion
                                                  leaves the resource
                                                  deleted

  POST                    Usually no              May create a new
                                                  resource or trigger an
                                                  action each time

  PATCH                   Depends                 Depends on the patch
                                                  operation
  -----------------------------------------------------------------------

Example:

``` http
PUT /users/123
{
  "name": "Hardeep"
}
```

Sending the same PUT repeatedly should leave the resource in the same
state.

But:

``` http
POST /payments
{
  "amount": 1000
}
```

Repeating it may create multiple payment attempts unless the application
implements idempotency.

**Note:** Idempotent does not necessarily mean every repeated HTTP
response is identical. The important property is the intended
server-side effect.

------------------------------------------------------------------------

## 9. Idempotency vs Retry vs Deduplication

  -----------------------------------------------------------------------
  Concept                             Main purpose
  ----------------------------------- -----------------------------------
  Idempotency                         Repeated operation has the same
                                      final effect

  Retry                               Attempt an operation again after a
                                      failure

  Deduplication                       Detect and discard duplicate
                                      messages/events

  Exactly-once processing             A system-level outcome goal that
                                      needs careful coordination; often
                                      implemented using idempotency,
                                      transactions, offsets, and
                                      reconciliation
  -----------------------------------------------------------------------

### How they work together

-   Retry handles temporary failures.
-   Idempotency makes repeated requests safe.
-   Deduplication prevents duplicate event processing.
-   Durable state and reconciliation handle crashes and uncertain
    outcomes.

------------------------------------------------------------------------

## 10. Idempotency in Message Queues and BullMQ

Message brokers and job queues may redeliver a message or run a job
again after a worker crash.

Example: - Worker processes `send-invoice`. - Worker sends invoice
email. - Worker crashes before acknowledging/completing the job. - Queue
retries the job. - Email might be sent twice unless the side effect is
protected.

### Common techniques

-   Use a stable business operation ID, such as `invoiceId`.
-   Store processing/completion state in a durable database.
-   Enforce a unique constraint for the side effect.
-   Use provider idempotency support where available.
-   Make consumers safe for duplicate delivery.
-   Use BullMQ `jobId` to reduce duplicate job insertion for the same
    ID, while remembering that this alone does not make external side
    effects exactly-once.

``` mermaid
flowchart TD
    Q[Queue delivers job] --> W[Worker]
    W --> DB[Check durable processed-event record]
    DB --> D{Already completed?}
    D -->|Yes| ACK[Acknowledge / finish safely]
    D -->|No| X[Perform idempotent business action]
    X --> SAVE[Persist completion]
    SAVE --> ACK
    classDef queue fill:#dbeafe,stroke:#2563eb,color:#172554
    classDef work fill:#fef3c7,stroke:#d97706,color:#78350f
    classDef store fill:#ede9fe,stroke:#7c3aed,color:#3b0764
    classDef done fill:#dcfce7,stroke:#16a34a,color:#14532d
    class Q queue
    class W,X work
    class DB,SAVE store
    class ACK done
```

------------------------------------------------------------------------

## 11. Common Mistakes

1.  Generating a new idempotency key for every retry.
2.  Checking for an existing key and inserting separately without an
    atomic unique constraint.
3.  Storing idempotency state only in process memory.
4.  Not checking whether the same key was reused with a different
    payload.
5.  Assuming a database record alone guarantees exactly-once external
    payment.
6.  Deleting idempotency records too early.
7.  Not handling concurrent duplicate requests.
8.  Assuming BullMQ job IDs alone protect all external side effects.
9.  Retrying failed payments without reconciling uncertain provider
    outcomes.
10. Returning a generic error for in-progress requests without a
    documented client retry strategy.

------------------------------------------------------------------------

## 12. Interview Questions and Answers

### Q1. What is idempotency?

Idempotency means executing the same operation multiple times has the
same final effect as executing it once.

### Q2. Why is idempotency important in distributed systems?

Because network failures, retries, and message redelivery can cause
duplicate requests or jobs.

### Q3. What is an idempotency key?

A unique identifier for one logical operation. The server stores its
state and result so duplicate requests can be recognized.

### Q4. Should a client use the same key when retrying?

Yes. All retries of the same logical operation should reuse the same
key.

### Q5. What if the same key is sent with a different payload?

Reject it, commonly with `409 Conflict`, because the key has already
been associated with a different request.

### Q6. Is POST idempotent?

Not by default. An API can implement application-level idempotency for
POST using an idempotency key.

### Q7. Is idempotency the same as exactly-once execution?

No. Idempotency makes repeated attempts safe with respect to the defined
effect. Exactly-once outcomes across independent systems require
additional coordination and recovery.

### Q8. How do you handle a crash after a payment succeeds?

Use a stable provider idempotency key, persist references, reconcile
provider status on retry, and process webhooks idempotently.

### Q9. How do you make a queue consumer idempotent?

Use a stable event/business ID, durable deduplication state, unique
constraints, and idempotent side effects.

### Q10. Why is an in-memory Map not production-ready?

It is not durable, is not shared across instances, and does not provide
distributed atomic reservation or crash recovery.

------------------------------------------------------------------------

## 13. Quick Revision Notes

-   Idempotency = same final effect even if operation is repeated.
-   Formula: `f(f(x)) = f(x)`.
-   Duplicate requests can happen because of timeouts, retries, and
    redelivery.
-   Use an `Idempotency-Key` for one logical operation.
-   Reuse the same key for retries.
-   Store key, request hash, status, response, resource ID, timestamps.
-   Protect key creation with a unique constraint or atomic operation.
-   Same key + different payload → reject.
-   Handle `IN_PROGRESS`, `COMPLETED`, and failure/recovery states.
-   In-memory Map is only a learning demo.
-   Payment provider idempotency + reconciliation protects uncertain
    external outcomes.
-   Queue consumers should be idempotent too.
-   Idempotency is not the same as exactly-once execution.

------------------------------------------------------------------------

## 14. MCQ Test

**Q1. What is the main purpose of idempotency?**

A. Make every request faster\
B. Prevent repeated requests from creating repeated business effects\
C. Remove database replication\
D. Avoid authentication

**Q2. What should a client do when retrying the same logical payment?**

A. Generate a new key\
B. Reuse the same idempotency key\
C. Remove the request body\
D. Change the amount

**Q3. Which protection helps prevent two concurrent requests from
claiming the same key?**

A. CSS validation\
B. Database unique constraint / atomic insert\
C. Browser cache\
D. DNS

**Q4. What should happen if the same key is reused with a different
payload?**

A. Silently process it as a new payment\
B. Reject the key reuse\
C. Delete the account\
D. Ignore the payload

**Q5. Why is an in-memory Map insufficient for production idempotency?**

A. It cannot store strings\
B. It is not durable or shared across instances\
C. It is too strongly consistent\
D. It requires SQL

**Q6. Does idempotency automatically guarantee exactly-once execution at
an external provider?**

A. Yes\
B. No

**Q7. What is useful if a backend crashes after a provider charged the
customer but before saving the result?**

A. Generate a new key and charge again\
B. Reconcile using the same stable provider key/reference\
C. Delete the order\
D. Disable retries forever

### Answer Key

  Question   Answer
  ---------- --------
  Q1         B
  Q2         B
  Q3         B
  Q4         B
  Q5         B
  Q6         B
  Q7         B

------------------------------------------------------------------------

## 15. One-Minute Interview Summary

"Idempotency ensures that multiple executions of the same logical
operation produce the same final business effect as one execution. It is
important because distributed systems experience network timeouts,
retries, and duplicate message delivery. A client sends a stable
idempotency key and reuses it for retries. The backend atomically stores
the key, request fingerprint, processing status, and final response.
Completed duplicates receive the stored result, while concurrent
requests are handled through an in-progress state. For payment systems,
we also use the payment provider's idempotency support and
reconciliation to handle crashes and uncertain outcomes."

------------------------------------------------------------------------

## 16. Further Reading

-   [Stripe: Idempotent
    Requests](https://docs.stripe.com/api/idempotent_requests)
-   [HTTP Semantics --- RFC
    9110](https://www.rfc-editor.org/rfc/rfc9110)
-   [BullMQ Documentation](https://docs.bullmq.io/)
-   [Designing Data-Intensive Applications](https://dataintensive.net/)

------------------------------------------------------------------------

**Next topic in Distributed Systems:** Retries and Exponential Backoff →
Jitter → Retry Budgets → Circuit Breakers.
