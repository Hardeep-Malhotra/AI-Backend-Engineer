# Backpressure in System Design

> Hinglish + English Notes \| Distributed Systems \| Node.js Backend

## 1. What is Backpressure?

Backpressure ek mechanism hai jo fast producer ko slow consumer ki
processing capacity ke according control karta hai.

Simple words: Agar data/messages itni fast aa rahe hain ki consumer unhe
process nahi kar paa raha, toh system producer ki speed ko slow, pause,
buffer ya reject karta hai --- taaki system overload na ho.

### Real-world example

Maan lo e-commerce platform par 10,000 orders per minute aa rahe hain,
lekin invoice workers sirf 2,000 invoices per minute process kar sakte
hain. Agar incoming work ko control nahi kiya, queue continuously grow
karegi, memory/storage pressure badhega aur processing delay hoga.

``` mermaid
flowchart LR
    P[Fast Producer] --> Q[(Queue / Buffer)]
    Q --> C[Slow Consumer]
    C -->|Capacity signal| P
    classDef producer fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    classDef queue fill:#fef3c7,stroke:#d97706,color:#78350f
    classDef consumer fill:#dcfce7,stroke:#16a34a,color:#14532d
    class P producer
    class Q queue
    class C consumer
```

## 2. Why is Backpressure Needed?

Without backpressure: - Queue size continuously increase ho sakta hai. -
Memory exhaustion / out-of-memory errors aa sakte hain. - Request
latency increase hoti hai. - Database ya downstream service overload ho
sakti hai. - System cascading failures ka shikaar ho sakta hai.

With backpressure: - Incoming workload ko control kiya ja sakta hai. -
Memory usage predictable rehti hai. - Consumers apni capacity ke
according process karte hain. - Overload ko reject, delay ya buffer kiya
ja sakta hai.

## 3. Backpressure Architecture

``` mermaid
flowchart TB
    P[Producers] --> G[Admission Control]
    G --> Q[(Bounded Queue)]
    Q --> W1[Worker 1]
    Q --> W2[Worker 2]
    Q --> W3[Worker 3]
    W1 --> DB[(Database)]
    W2 --> DB
    W3 --> DB
    G -.->|Queue full: throttle / reject| P
    classDef input fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    classDef control fill:#fef3c7,stroke:#d97706,color:#78350f
    classDef worker fill:#dcfce7,stroke:#16a34a,color:#14532d
    class P input
    class G,Q control
    class W1,W2,W3,DB worker
```

## 4. Common Backpressure Strategies

### A. Bounded Queue

Queue ki maximum capacity define karo. Queue full hone par new work ko
wait, reject ya alternate storage mein route karo.

### B. Rate Limiting

Producer ko fixed time window mein limited requests/messages publish
karne do.

Example: 100 requests per minute per client.

### C. Throttling

Producer ki processing/publishing speed dynamically reduce karna.

### D. Load Shedding

System overload mein low-priority ya non-critical work reject/drop
karna, taaki critical requests survive karein.

### E. Worker Scaling

More workers add karke consumer processing capacity increase karna.
Lekin downstream DB/API ki capacity bhi consider karni hogi.

### F. Pause and Resume

Consumer ya stream API jab buffer full dekhe toh input reading pause
kare; capacity available hone par resume kare.

## 5. Backpressure in Node.js Streams

Node.js streams built-in backpressure support karti hain.

Important concepts: - `write()` returns `false` when the writable buffer
reaches its high-water mark. - Jab `write()` false return kare, producer
ko `drain` event tak wait karna chahiye. - `pipe()` readable aur
writable streams ke beech backpressure automatically manage karta hai in
normal stream usage.

### Example: Respecting write() return value

``` js
const fs = require("node:fs");

const readable = fs.createReadStream("large-input.txt");
const writable = fs.createWriteStream("large-output.txt");

readable.on("data", (chunk) => {
  const canContinue = writable.write(chunk);

  if (!canContinue) {
    readable.pause();
    writable.once("drain", () => {
      readable.resume();
    });
  }
});

readable.on("end", () => {
  writable.end();
});

writable.on("finish", () => {
  console.log("File copied successfully");
});
```

**Simpler recommended approach:** `pipe()` use karo, jo backpressure
handle karta hai:

``` js
const fs = require("node:fs");

fs.createReadStream("large-input.txt")
  .pipe(fs.createWriteStream("large-output.txt"));
```

Modern code mein `stream.pipeline()` error handling ke liye often better
choice hai:

``` js
const fs = require("node:fs");
const { pipeline } = require("node:stream");

pipeline(
  fs.createReadStream("large-input.txt"),
  fs.createWriteStream("large-output.txt"),
  (err) => {
    if (err) console.error("Pipeline failed:", err);
    else console.log("Pipeline completed");
  }
);
```

## 6. Backpressure in Message Queues

Message queue consumer ki capacity se zyada messages receive kar sakti
hai. Isliye: - Consumer concurrency limit set karo. - Prefetch / max
in-flight messages configure karo (broker support ke according). - Queue
depth aur oldest-message age monitor karo. - Queue capacity/retention
policy define karo. - Producer ko throttle ya reject karne ka mechanism
rakho.

``` mermaid
flowchart LR
    P[Producer] --> Q[(Message Queue)]
    Q -->|Limited in-flight messages| W[Consumer Workers]
    W --> DB[(Database)]
    W -.->|ACK after processing| Q
    Q -.->|Queue depth too high| T[Throttle Producer]
    classDef a fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    classDef b fill:#fef3c7,stroke:#d97706,color:#78350f
    classDef c fill:#dcfce7,stroke:#16a34a,color:#14532d
    class P,T a
    class Q b
    class W,DB c
```

## 7. Important Metrics

  Metric               Why it matters
  -------------------- ----------------------------------------------------
  Queue depth          Kitna pending work hai
  Oldest message age   Work kitna purana wait kar raha hai
  Consumer lag         Producer aur consumer progress ka gap
  Processing rate      Consumer per second/minute kitna kaam kar raha hai
  Rejection rate       Kitne requests/messages reject hue
  Memory usage         Buffer/memory pressure
  End-to-end latency   Work submit se completion tak time

Queue depth alone enough nahi hai; oldest-message age aur processing
rate bhi dekho.

## 8. Backpressure vs Rate Limiting vs Load Shedding

  -----------------------------------------------------------------------
  Concept                             Main purpose
  ----------------------------------- -----------------------------------
  Backpressure                        Producer ko downstream capacity ke
                                      according control karna

  Rate limiting                       Requests/messages ki allowed rate
                                      cap karna

  Throttling                          Work ki speed reduce karna

  Load shedding                       Overload mein selected work
                                      reject/drop karna

  Buffering                           Temporary incoming work store karna
  -----------------------------------------------------------------------

## 9. Practical E-commerce Example

Suppose flash sale chal rahi hai: - 20,000 order events per minute
publish ho rahe hain. - Inventory service 5,000 events per minute
process kar sakti hai. - Queue buffer traffic spikes absorb karti hai. -
Worker concurrency and prefetch limit downstream DB ko protect karte
hain. - Queue age threshold cross hone par producer throttling ya
controlled rejection activate hota hai. - Payment/order critical flows
ko low-priority analytics jobs se alag queues mil sakti hain.

**Important:** Queue buffering capacity create nahi karti. Agar average
incoming rate long-term processing rate se zyada hai, backlog grow hota
rahega. Capacity increase, admission control, load shedding ya workload
reduction zaroori hai.

## 10. Best Practices

-   Queues and in-memory buffers ko bounded rakho.
-   Consumer concurrency ko downstream capacity ke according tune karo.
-   Timeouts and cancellation support karo.
-   Queue depth ke saath oldest-message age monitor karo.
-   Critical and non-critical workloads separate karo.
-   Retries ko bounded rakho; retry storms avoid karo.
-   Load tests se saturation point identify karo.
-   Overload behavior clearly define karo: wait, reject, throttle, or
    shed.

## 11. Interview Questions

**Q1. What is backpressure?**\
Backpressure is a flow-control technique that prevents a fast producer
from overwhelming a slower consumer.

**Q2. Why is backpressure important?**\
It protects memory, queues and downstream services from overload and
helps maintain predictable latency.

**Q3. How does Node.js handle stream backpressure?**\
A writable stream's `write()` can return false when its buffer is full;
the producer should wait for `drain`. `pipe()` manages this flow
automatically.

**Q4. Does a message queue eliminate backpressure?**\
No. It buffers work temporarily, but if producers continuously outpace
consumers, backlog grows. Admission control and capacity management are
still needed.

**Q5. What is load shedding?**\
Rejecting or dropping selected work during overload to preserve critical
system functionality.

**Q6. What metrics help detect backpressure?**\
Queue depth, oldest-message age, consumer lag, processing rate, latency,
rejection rate and memory usage.

## 12. Quick Revision

-   Backpressure = producer speed ko consumer capacity ke according
    control karna.
-   Queue buffer = temporary backlog absorb karna.
-   Bounded queue = memory/backlog ko limit karna.
-   `write() === false` = wait for `drain`.
-   `pipe()` = stream backpressure automatically manage karta hai.
-   Rate limiting = request rate cap.
-   Load shedding = overload mein selected work reject/drop.
-   Queue depth + oldest message age = important monitoring metrics.
-   Long-term producer rate \> consumer rate = backlog keeps growing.

## 13. MCQ Practice

**Q1. Backpressure ka main goal kya hai?**\
A. UI styling\
B. Fast producer se slow consumer ko protect karna\
C. Database schema banana\
D. Authentication

**Q2. Node.js writable stream `write()` false return kare toh kya karna
chahiye?**\
A. Ignore\
B. Wait for `drain`\
C. Process exit\
D. Delete file

**Q3. Queue full hone par selected low-priority work reject karna kya
kehlata hai?**\
A. Load shedding\
B. Replication\
C. Sharding\
D. Serialization

**Q4. Agar producer long-term consumer se faster hai toh kya hoga?**\
A. Backlog grow karega\
B. Queue automatically disappear hogi\
C. Latency zero hogi\
D. No effect

**Q5. Queue monitoring mein oldest message age kya batati hai?**\
A. User password age\
B. Oldest pending work kitni der se wait kar raha hai\
C. Server manufacture date\
D. Database version

### Answer Key

1-B, 2-B, 3-A, 4-A, 5-B
