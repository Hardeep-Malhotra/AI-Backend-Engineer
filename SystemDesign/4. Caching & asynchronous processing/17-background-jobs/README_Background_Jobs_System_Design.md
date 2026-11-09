# Background Jobs in System Design

> Hinglish + English Notes \| Node.js Backend \| BullMQ + Redis

## 1. What are Background Jobs?

Background Job ek aisa task hai jo main user request-response cycle ke
bahar execute hota hai.

Simple words: User ko immediate response dene ke baad time-consuming ya
non-urgent work ko background worker process karta hai.

### Real-world example: Order placement

User order place karta hai. API order create karke confirmation return
kar sakti hai. Email, invoice PDF generation, analytics update aur
shipping notification background workers process kar sakte hain.

``` mermaid
flowchart LR
    U[User] --> API[Order API]
    API --> DB[(Orders DB)]
    API -->|Enqueue jobs| Q[(Job Queue)]
    API -->|Quick response| U
    Q --> W1[Email Worker]
    Q --> W2[Invoice Worker]
    Q --> W3[Analytics Worker]
    classDef api fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    classDef queue fill:#fef3c7,stroke:#d97706,color:#78350f
    classDef worker fill:#dcfce7,stroke:#16a34a,color:#14532d
    class API,DB api
    class Q queue
    class W1,W2,W3 worker
```

## 2. Why Do We Need Background Jobs?

-   **Fast API response:** User ko long task complete hone ka wait nahi
    karna padta.
-   **Better scalability:** Web/API servers aur workers independently
    scale ho sakte hain.
-   **Reliability:** Durable job storage and retry policies temporary
    failures handle kar sakti hain.
-   **Scheduling:** Future mein ya recurring time par tasks run kar
    sakte hain.
-   **Work isolation:** Heavy CPU/I/O tasks request handlers se separate
    rehte hain.

## 3. Common Use Cases

  Use case           Background task
  ------------------ -------------------------------------------
  E-commerce order   Confirmation email, invoice generation
  User signup        Welcome email, onboarding notification
  Media upload       Image resize, video processing, thumbnail
  Payments           Reconciliation, receipt generation
  Reports            PDF/Excel report generation
  Social app         Push notifications, feed fan-out
  SaaS               Subscription reminders, cleanup tasks
  Analytics          Event aggregation and data processing

## 4. Background Job Architecture

``` mermaid
flowchart TB
    C[Client] --> API[Node.js API]
    API --> DB[(Application Database)]
    API --> Q[(Redis / Job Queue)]
    Q --> W[Worker Process]
    W --> S[External Service]
    W --> DB
    W -->|Success / Failure| O[Logs and Monitoring]
    classDef a fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    classDef b fill:#fef3c7,stroke:#d97706,color:#78350f
    classDef c fill:#dcfce7,stroke:#16a34a,color:#14532d
    class C,API,DB a
    class Q b
    class W,S,O c
```

Typical flow: 1. Client request API ko hit karti hai. 2. API validation
aur main DB operation karti hai. 3. API queue mein job enqueue karti
hai. 4. API client ko quick response deti hai. 5. Worker queue se job
pick karta hai. 6. Worker task execute karta hai. 7. Success par job
completed; failure par configured retry/DLQ policy apply hoti hai.

## 5. Job Queue vs Background Worker

  -----------------------------------------------------------------------
  Job Queue                           Background Worker
  ----------------------------------- -----------------------------------
  Jobs ko store/manage karti hai      Jobs ko execute karta hai

  Pending jobs ka buffer              Business logic/process execution

  Retry/delay/priority metadata rakh  Job data read karke task perform
  sakti hai                           karta hai

  Example: Redis + BullMQ queue       Example: BullMQ Worker process
  -----------------------------------------------------------------------

## 6. Node.js + BullMQ Practical

BullMQ Redis-backed Node.js job queue library hai.

Install:

``` bash
npm install bullmq
```

Redis server running hona chahiye.

### Project structure

``` text
background-jobs/
├── queues/
│   └── emailQueue.js
├── workers/
│   └── emailWorker.js
├── producer.js
└── package.json
```

### Step 1: Create a queue

``` js
// queues/emailQueue.js
const { Queue } = require("bullmq");

const connection = {
  host: "127.0.0.1",
  port: 6379,
};

const emailQueue = new Queue("email-queue", { connection });

module.exports = { emailQueue, connection };
```

### Step 2: Add a background job (Producer)

``` js
// producer.js
const { emailQueue } = require("./queues/emailQueue");

async function enqueueWelcomeEmail() {
  const job = await emailQueue.add(
    "welcome-email",
    {
      userId: "user_101",
      email: "user@example.com",
    },
    {
      attempts: 3,
      backoff: {
        type: "exponential",
        delay: 2000,
      },
      removeOnComplete: 100,
      removeOnFail: 500,
    }
  );

  console.log("Job queued:", job.id);
  await emailQueue.close();
}

enqueueWelcomeEmail().catch(console.error);
```

### Step 3: Process the job (Worker)

``` js
// workers/emailWorker.js
const { Worker } = require("bullmq");
const { connection } = require("../queues/emailQueue");

const worker = new Worker(
  "email-queue",
  async (job) => {
    const { userId, email } = job.data;

    console.log(`Sending welcome email to ${email}`);

    // Call your email provider here.
    // Throw an error if the operation failed and should be retried.

    return { userId, sent: true };
  },
  {
    connection,
    concurrency: 5,
  }
);

worker.on("completed", (job, result) => {
  console.log(`Job ${job.id} completed`, result);
});

worker.on("failed", (job, err) => {
  console.error(`Job ${job?.id} failed:`, err.message);
});

async function shutdown() {
  console.log("Closing worker...");
  await worker.close();
  process.exit(0);
}

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
```

Run worker and producer in separate terminals:

``` bash
node workers/emailWorker.js
node producer.js
```

## 7. Job Lifecycle

``` mermaid
stateDiagram-v2
    [*] --> Waiting
    Waiting --> Active: Worker picks job
    Active --> Completed: Success
    Active --> Delayed: Retry scheduled
    Delayed --> Waiting: Delay elapsed
    Active --> Failed: Attempts exhausted
    Completed --> [*]
    Failed --> [*]
```

Common job states (exact states depend on library): - Waiting: queue
mein pending. - Active: worker process kar raha hai. - Delayed: future
time/retry ke liye wait. - Completed: successfully processed. - Failed:
processing fail hui. - Stalled: worker unexpectedly stop hua aur job
recovery ki zaroorat ho sakti hai.

## 8. Important Background Job Features

### A. Retries

Temporary failure par job dobara run karna. Attempts limit aur backoff
strategy define karo.

### B. Delayed Jobs

Job ko future time par execute karna, e.g. payment reminder after 24
hours.

### C. Repeatable / Scheduled Jobs

Recurring work, e.g. daily report or hourly cleanup. BullMQ versions
mein scheduler APIs evolve hui hain; installed version ki current docs
follow karo.

### D. Priority

Critical jobs ko lower-priority jobs se pehle process karna, supported
queue semantics ke according.

### E. Concurrency

Worker ek time par kitne jobs process kare. Too much concurrency
downstream DB/API ko overload kar sakti hai.

### F. Job Progress

Long-running task ka progress record/report karna, e.g. video processing
40% complete.

### G. Graceful Shutdown

New work lena stop karo aur active jobs ko safely finish/close karne ka
chance do.

## 9. Background Jobs and API Response

Synchronous approach:

``` text
Client -> API -> Generate PDF (20 seconds) -> Response
```

Asynchronous approach:

``` text
Client -> API -> Enqueue PDF job -> Return jobId
                         |
                         v
                    Worker generates PDF
                         |
                         v
                  Save result / update status
```

Client ko job ID return kar sakte ho:

``` js
res.status(202).json({
  message: "Report generation started",
  jobId: job.id,
  status: "queued",
});
```

`202 Accepted` ka meaning hai request accepted for processing; iska
matlab task already complete ho gaya nahi hota.

Status endpoint example:

``` text
GET /jobs/:jobId
```

Response:

``` json
{
  "jobId": "12345",
  "status": "completed",
  "progress": 100
}
```

Production mein status source queue metadata, database job record ya
dedicated job-status store ho sakta hai.

## 10. Reliability and Production Considerations

### A. Idempotency

Worker same job multiple times process kar sakta hai (retry, crash
recovery, redelivery). Business operation ko idempotent banao.

### B. Retry Carefully

Sirf transient failures retry karo. Permanent validation errors ko
endlessly retry mat karo.

### C. Dead Letter Handling

Repeatedly failing jobs ko isolate karo, error reason store karo aur
controlled replay process banao.

### D. Timeout

External API calls and job execution ke liye reasonable timeout set
karo.

### E. Observability

Monitor waiting/active/failed counts, job age, processing duration,
retry count, worker health.

### F. Graceful Shutdown

Deployment/restart ke time active job ko abruptly interrupt karne se
bachao.

### G. Queue Isolation

Different workloads (emails, payments, reports, image processing) ko
separate queues/concurrency limits dena useful ho sakta hai.

### H. Avoid Large Payloads

Queue mein huge files ya sensitive data store karne ke bajaye
file/object reference aur minimal identifiers pass karo.

## 11. Database Transaction and Queue Publishing

Ek important issue: API database mein order save kar de, lekin queue
publish karne se pehle server crash ho jaye. Order exist karega but
background event lost ho sakta hai.

Transactional Outbox Pattern: - Order aur outbox event same DB
transaction mein save karo. - Publisher outbox se event read karke
queue/broker mein publish kare. - Published event ko mark karo. -
Consumer idempotent rakho, kyunki duplicate publish/delivery still
possible hai.

``` mermaid
flowchart TB
    API[Order API] --> TX[Single DB Transaction]
    TX --> DB[(Orders Table)]
    TX --> OB[(Outbox Table)]
    OB --> PUB[Outbox Publisher]
    PUB --> Q[(Message Broker)]
    Q --> W[Background Worker]
    W --> S[Email / Invoice / Other Side Effect]
    classDef a fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    classDef b fill:#fef3c7,stroke:#d97706,color:#78350f
    classDef c fill:#dcfce7,stroke:#16a34a,color:#14532d
    class API,TX,DB,OB a
    class Q b
    class PUB,W,S c
```

## 12. Background Jobs vs Cron Jobs

  -----------------------------------------------------------------------
  Background Job                      Cron Job
  ----------------------------------- -----------------------------------
  Usually queue se individual jobs    Schedule/time expression par
  process karta hai                   command/task run karta hai

  Event/request ke response mein      Time-based recurring execution
  enqueue ho sakta hai                common

  Retry, priority, concurrency queue  Retry/queue behavior separately
  library provide kar sakti hai       implement karna pad sakta hai

  Example: One user's invoice         Example: Every night cleanup

  BullMQ worker                       Linux cron / scheduler
  -----------------------------------------------------------------------

Cron job scheduled work enqueue bhi kar sakta hai; dono approaches
complementary hain.

## 13. When Should You Use Background Jobs?

Use them for: - Emails, SMS, push notifications. - PDF/report
generation. - Image/video processing. - Data imports/exports. -
Scheduled reminders. - Analytics aggregation. - Slow third-party API
integrations.

Keep work synchronous when: - User ko immediate result chahiye. -
Operation short and predictable hai. - Next step background result ke
bina proceed nahi kar sakta. - Async complexity ka meaningful benefit
nahi hai.

## 14. Interview Questions

**Q1. What is a background job?**\
A task executed outside the main request-response cycle, typically by a
worker consuming jobs from a queue.

**Q2. Why use background jobs?**\
To improve API responsiveness, isolate heavy work, scale workers
independently and handle retries/scheduling.

**Q3. What is BullMQ?**\
A Redis-backed job queue library for Node.js that supports workers,
retries, delays, priorities and concurrency.

**Q4. What does HTTP 202 Accepted mean?**\
The request has been accepted for processing, but processing may not be
complete.

**Q5. Why must background workers be idempotent?**\
Jobs may be retried or delivered again, so duplicate execution must not
create duplicate business effects.

**Q6. What is graceful shutdown?**\
Stopping new work and allowing active jobs to finish or close safely
before the worker process exits.

**Q7. How do you check job status?**\
Return a job ID and expose a status endpoint backed by queue metadata or
a persistent job-status record.

**Q8. What problem does Transactional Outbox solve?**\
It prevents the database-write/message-publish dual-write gap by
recording the event in the same DB transaction as the business update.

## 15. Quick Revision

-   Background Job = main API response ke baad execute hone wala task.
-   Producer/API = job enqueue karta hai.
-   Queue = pending jobs store karti hai.
-   Worker = job execute karta hai.
-   BullMQ = Node.js + Redis job queue.
-   Retry = failed job ko dobara attempt karna.
-   Delayed job = future time par execute.
-   Concurrency = parallel jobs ki limit.
-   Idempotency = duplicate execution se duplicate effect na ho.
-   Graceful shutdown = active work ko safely close karna.
-   HTTP 202 = accepted, not necessarily completed.
-   Transactional Outbox = DB update aur event publish ko reliably
    coordinate karna.

## 16. MCQ Practice

**Q1. Background job kahan execute hota hai?**\
A. Only browser UI\
B. Worker process\
C. CSS engine\
D. DNS server

**Q2. Node.js mein Redis-backed job queue library kaunsi hai?**\
A. BullMQ\
B. React Router\
C. Mongoose only\
D. EJS

**Q3. HTTP 202 Accepted ka kya meaning hai?**\
A. Task definitely complete\
B. Request accepted for processing\
C. Request always rejected\
D. User authenticated

**Q4. Worker retries ke karan same job dobara process kare toh duplicate
side effects rokne ke liye kya important hai?**\
A. Idempotency\
B. CSS\
C. DNS\
D. HTML

**Q5. Queue mein future time par execute hone wala job kya kehlata
hai?**\
A. Delayed job\
B. Static job\
C. Dead server\
D. Replica

**Q6. Database update aur queue publish ke beech reliability gap solve
karne ka common pattern?**\
A. Singleton\
B. Transactional Outbox\
C. MVC\
D. CSS Grid

### Answer Key

1-B, 2-A, 3-B, 4-A, 5-A, 6-B

------------------------------------------------------------------------

## Further Learning

-   [BullMQ Documentation](https://docs.bullmq.io/)
-   [Node.js Streams Documentation](https://nodejs.org/api/stream.html)
-   [Transactional Outbox
    Pattern](https://microservices.io/patterns/data/transactional-outbox.html)
-   [Redis Documentation](https://redis.io/docs/latest/)
