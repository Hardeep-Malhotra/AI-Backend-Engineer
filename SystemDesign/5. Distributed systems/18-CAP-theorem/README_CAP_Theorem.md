# CAP Theorem --- Complete System Design Notes

> **Part 5: Distributed Systems** \| Beginner to Interview-Ready \| Easy
> English + Hinglish

## 1. What is CAP Theorem?

The **CAP Theorem** explains a fundamental trade-off in distributed data
systems:

> When a network partition occurs, a distributed system must trade off
> between **Consistency (C)** and **Availability (A)**.

The three properties are:

-   **Consistency (C):** Every read observes the latest successfully
    committed value according to the system's consistency guarantee, or
    the request fails.
-   **Availability (A):** Every request received by a non-failing node
    gets a non-error response, though the response may contain stale
    data.
-   **Partition Tolerance (P):** The system continues operating despite
    network communication failures between nodes.

### Hinglish mein

Maan le application ke multiple database servers hain. Ye servers
network ke through communicate karte hain. Agar network fail ho jaaye
aur servers ek doosre se baat na kar paayein, toh system ko decide karna
padega:

-   Latest/correct data ensure karne ke liye request wait ya reject
    karein? (**Consistency**)
-   Ya user ko response dete rahein, chahe data temporarily old ho?
    (**Availability**)

Yahi CAP Theorem ka central idea hai.

## 2. The Three Properties

### 2.1 Consistency (C)

Successful write ke baad subsequent reads ko latest committed value
milni chahiye, according to the system's guarantee.

**Example --- Bank balance**

1.  Balance = ₹10,000.
2.  User deposits ₹5,000.
3.  Deposit successfully commits.
4.  Strong consistency guarantee ke under next read should return
    ₹15,000, not ₹10,000.

``` text
Before:       ₹10,000
Deposit:      +₹5,000
After commit: ₹15,000
```

**Important:** CAP consistency ACID consistency ke same nahi hai. CAP
mein consistency ka matlab replicated data ka single-copy/linearizable
view hai.

### 2.2 Availability (A)

Availability means every request received by a non-failing node gets a
non-error response. Response latest data hona zaroori nahi.

**Example --- Social media likes**

-   Replica A has 1,001 likes.
-   Replica B still has 1,000 because the update has not reached it.
-   B responds with 1,000. The response is available, but stale.

Availability ka matlab zero downtime ya guaranteed fastest response nahi
hai.

### 2.3 Partition Tolerance (P)

Network partition tab hota hai jab network failure ki wajah se
distributed nodes ek doosre se messages exchange nahi kar paate.

**Example:** India mein Node A aur USA mein Node B hain. Network link
fail ho gaya. Dono nodes running hain, lekin communicate nahi kar paa
rahe.

Distributed system ko aise failures handle karne ke liye design karna
hota hai.

## 3. Architecture: Normal Operation

``` mermaid
flowchart TB
    U[Client] --> LB[Load Balancer]
    LB --> A[(Database Node A)]
    LB --> B[(Database Node B)]
    A <-->|Replication / Network| B

    classDef client fill:#dbeafe,stroke:#2563eb,color:#172554,stroke-width:2px
    classDef infra fill:#ede9fe,stroke:#7c3aed,color:#3b0764,stroke-width:2px
    classDef db fill:#dcfce7,stroke:#16a34a,color:#14532d,stroke-width:2px
    class U client
    class LB infra
    class A,B db
```

Healthy network mein nodes updates exchange aur coordinate kar sakte
hain.

## 4. Architecture: Network Partition

``` mermaid
flowchart TB
    U1[Client 1] --> A[(Node A)]
    U2[Client 2] --> B[(Node B)]
    A -.->|Network link failed| X{{PARTITION}}
    X -.->|Communication unavailable| B

    classDef client fill:#dbeafe,stroke:#2563eb,color:#172554,stroke-width:2px
    classDef db fill:#dcfce7,stroke:#16a34a,color:#14532d,stroke-width:2px
    classDef failure fill:#fee2e2,stroke:#dc2626,color:#7f1d1d,stroke-width:3px
    class U1,U2 client
    class A,B db
    class X failure
```

Ab Node A aur Node B coordinate nahi kar paa rahe. CAP trade-off saamne
aata hai.

## 5. CP --- Consistency + Partition Tolerance

A **CP-oriented** system partition ke dauraan consistency prioritize
karta hai.

-   System stale ya conflicting data return karne se bach sakta hai.
-   Jo node safely coordinate nahi kar sakta, woh request reject ya
    delay kar sakta hai.
-   Affected requests ke liye availability sacrifice ho sakti hai.

**Example --- Critical account balance**

Agar replicas communicate nahi kar paa rahe, system isolated side par
balance-changing operation ko temporarily reject kar sakta hai, taaki
conflicting updates na hon.

``` mermaid
flowchart TB
    C[Client] --> N1[(Node A)]
    C --> N2[(Node B)]
    N1 -.->|Partition| N2
    N1 --> D{Can operation be safely coordinated?}
    D -->|Yes| OK[Accept operation]
    D -->|No| WAIT[Wait / Reject request]

    classDef client fill:#dbeafe,stroke:#2563eb,color:#172554,stroke-width:2px
    classDef db fill:#dcfce7,stroke:#16a34a,color:#14532d,stroke-width:2px
    classDef decision fill:#fef3c7,stroke:#d97706,color:#78350f,stroke-width:2px
    classDef good fill:#dcfce7,stroke:#16a34a,color:#14532d,stroke-width:2px
    classDef blocked fill:#fee2e2,stroke:#dc2626,color:#7f1d1d,stroke-width:2px
    class C client
    class N1,N2 db
    class D decision
    class OK good
    class WAIT blocked
```

**Advantages** - Protects consistency. - Helps avoid conflicting
updates. - Useful when incorrect data is costly.

**Trade-off:** Some requests may not receive a successful response
during a partition.

## 6. AP --- Availability + Partition Tolerance

An **AP-oriented** system partition ke dauraan availability prioritize
karta hai.

-   Nodes continue responding.
-   Responses may contain stale data.
-   Conflicting updates may need reconciliation later.
-   Replicas may converge after communication is restored.

**Example --- Social media likes**

Ek replica ko like update mil gaya, doosre ko abhi nahi. Dono requests
ka response de sakte hain, even if counts temporarily differ.

``` mermaid
flowchart TB
    C1[Client 1] --> A[(Replica A)]
    C2[Client 2] --> B[(Replica B)]
    A -.->|Partition| B
    A --> R1[Respond with available data]
    B --> R2[Respond with available data]
    R1 --> S[Temporary differences possible]
    R2 --> S
    S --> REC[Reconcile after communication returns]

    classDef client fill:#dbeafe,stroke:#2563eb,color:#172554,stroke-width:2px
    classDef db fill:#dcfce7,stroke:#16a34a,color:#14532d,stroke-width:2px
    classDef response fill:#fef3c7,stroke:#d97706,color:#78350f,stroke-width:2px
    classDef reconcile fill:#ede9fe,stroke:#7c3aed,color:#3b0764,stroke-width:2px
    class C1,C2 client
    class A,B db
    class R1,R2,S response
    class REC reconcile
```

**Advantages** - More requests can receive responses during a
partition. - Useful where temporary stale data is acceptable.

**Trade-off** - Users may temporarily see different values. - Conflict
resolution and reconciliation may be needed.

## 7. What about CA?

**CA = Consistency + Availability**, without partition tolerance.

A single-node database may provide consistency and availability while it
is operating normally, but it does not provide distributed partition
tolerance across multiple nodes.

In a real distributed system, network partitions can happen. During a
partition, the system must make the CP or AP trade-off for affected
operations.

> **Interview point:** CAP is not a menu where a distributed system
> permanently chooses any two properties in every situation. The key
> trade-off is between C and A **when P (a network partition) occurs**.

## 8. CP vs AP vs CA --- Comparison

  -----------------------------------------------------------------------
  Property          CP                AP                CA
  ----------------- ----------------- ----------------- -----------------
  Consistency       Prioritized       May be            Prioritized
                                      temporarily       
                                      relaxed           

  Availability      May be sacrificed Prioritized       Not guaranteed
  during partition                                      

  Partition         Yes               Yes               No
  tolerance                                             

  Typical behavior  Wait/reject when  Respond with      Assumes no
                    safe coordination possibly stale    partition
                    is impossible     data              

  Example use case  Critical          Social feeds /    Single-node or
                    coordinated       engagement counts no-partition
                    updates                             assumption
  -----------------------------------------------------------------------

Examples describe design choices and operations, not permanent labels
for every database product.

## 9. Real-world E-commerce Example

Suppose an e-commerce system has two replicas and only one laptop
remains in stock.

``` text
Product: Laptop
Available stock: 1

             NETWORK PARTITION
        ┌────────────────────────┐
        │                        │
   Database A               Database B
   Stock = 1                Stock = 1
        │                        │
   Customer A              Customer B
   places order             places order
```

### CP approach

-   System coordinates stock updates safely.
-   If a node cannot coordinate, it may reject or delay the order.
-   Helps prevent both customers from successfully buying the same final
    unit.

### AP approach

-   Both sides may accept orders while disconnected.
-   System stays responsive.
-   Later, it may discover two orders competed for one unit.
-   It needs conflict resolution, compensation, or an overselling
    workflow.

**Engineering lesson:** For critical inventory, payments, and account
balances, correctness may matter more than accepting every request
immediately. For likes, views, or some feeds, temporary differences may
be acceptable.

## 10. CAP Consistency vs Eventual Consistency

  -----------------------------------------------------------------------
  Concept                             Meaning
  ----------------------------------- -----------------------------------
  CAP Consistency                     During a partition, avoid responses
                                      that violate the system's strong
                                      consistency guarantee; some
                                      requests may fail or wait

  Eventual Consistency                Replicas may temporarily differ but
                                      converge after updates stop and
                                      synchronization succeeds

  Strong Consistency                  Reads observe the latest committed
                                      write according to the system's
                                      guarantee
  -----------------------------------------------------------------------

These concepts are related but not interchangeable. Eventual consistency
is a consistency model, not another name for AP.

## 11. Common CAP Misconceptions

1.  **"A system chooses only two of C, A, and P forever."**\
    Not exactly. The central CAP trade-off appears when a network
    partition occurs.

2.  **"Availability means zero downtime."**\
    No. CAP availability has a precise request-response meaning.

3.  **"Consistency means ACID consistency."**\
    No. CAP consistency concerns the latest/single-copy view of
    replicated data. ACID consistency concerns preserving database rules
    and constraints.

4.  **"Every read from an AP system is always stale."**\
    No. Reads may be fresh or stale. The system simply does not
    guarantee the latest value during a partition.

5.  **"MongoDB is always CP" or "Cassandra is always AP."**\
    Avoid absolute labels. Actual guarantees depend on configuration,
    topology, consistency levels, and the operation.

6.  **"Partition tolerance can be ignored."**\
    Network failures are a normal possibility in distributed systems.

## 12. How CAP Connects to Other Distributed-System Concepts

  -----------------------------------------------------------------------
  Concept                             Connection
  ----------------------------------- -----------------------------------
  Replication                         Creates multiple copies that must
                                      coordinate or synchronize

  Consistency models                  Define what values reads may
                                      observe

  Idempotency                         Protects repeated operations from
                                      duplicate effects

  Retries                             Attempts recovery from temporary
                                      failures; should be bounded

  Circuit Breaker                     Stops repeatedly calling an
                                      unhealthy service

  Distributed transactions            Coordinate changes across
                                      services/databases

  Sharding                            Distributes data across nodes;
                                      introduces routing and failure
                                      considerations
  -----------------------------------------------------------------------

CAP does not replace these techniques. They solve different parts of
distributed-system design.

## 13. Interview Questions and Answers

### Q1. What is CAP Theorem?

CAP Theorem states that when a network partition occurs in a distributed
data system, it must trade off between Consistency and Availability.

### Q2. What is a network partition?

A network partition is a communication failure that prevents some nodes
in a distributed system from exchanging messages.

### Q3. What is a CP system?

A CP-oriented system prioritizes consistency during a partition and may
reject or delay requests that cannot be safely processed.

### Q4. What is an AP system?

An AP-oriented system prioritizes responding to requests during a
partition, even if some responses may contain stale data.

### Q5. Why can't a distributed system guarantee C, A, and P together during a partition?

Disconnected nodes cannot coordinate to guarantee that every response
contains the latest globally committed value while also responding
successfully to every request.

### Q6. Is CAP consistency the same as ACID consistency?

No. CAP consistency concerns the latest/single-copy view of replicated
data. ACID consistency concerns preserving database rules and
constraints.

### Q7. Is eventual consistency the same as availability?

No. Eventual consistency describes how replicas converge over time.
Availability describes whether requests receive successful responses.

### Q8. Which is better: CP or AP?

Neither is universally better. Choose based on business requirements,
the cost of stale data, and the cost of rejecting or delaying requests.

## 14. Quick Revision Notes

``` text
CAP = Consistency + Availability + Partition Tolerance

C = Latest consistent data
A = Every request to a non-failing node gets a non-error response
P = Continue operating despite network communication failures

During a partition:
CP = Prioritize consistency; some requests may wait/fail
AP = Prioritize availability; stale data may be returned
CA = No partition tolerance; not a practical guarantee during a partition

CP use case = critical coordinated account/inventory updates
AP use case = social feeds / likes / views where stale data is acceptable
```

### One-line memory trick

-   **CP:** Correctness first; some requests may wait.
-   **AP:** Response first; data may temporarily differ.
-   **P:** Network partition ko tolerate karna.

## 15. Practice MCQs

Try these without looking at the answers first.

**Q1. CAP Theorem ka P kya represent karta hai?**

A. Performance\
B. Partition Tolerance\
C. Parallel Processing\
D. Persistence

**Q2. Network partition ke time CP system kya kar sakta hai?**

A. Always return stale data\
B. Reject or delay some requests\
C. Ignore consistency\
D. Remove replicas

**Q3. Which property allows a node to return a response even if that
response may be stale?**

A. Availability\
B. Consistency\
C. Partition Tolerance\
D. Durability

**Q4. Eventual Consistency ka meaning kya hai?**

A. Replicas never synchronize\
B. Replicas may converge after synchronization\
C. Every request must fail\
D. Network partition cannot happen

**Q5. CAP Consistency aur ACID Consistency:**

A. Always mean the same thing\
B. Are different concepts\
C. Both mean database indexing\
D. Both mean replication lag

```{=html}
<details>
```
```{=html}
<summary>
```
`<strong>`{=html}Show Answers`</strong>`{=html}
```{=html}
</summary>
```
1.  B --- Partition Tolerance
2.  B --- Reject or delay some requests
3.  A --- Availability
4.  B --- Replicas may converge after synchronization
5.  B --- They are different concepts

```{=html}
</details>
```
## 16. Final Takeaway

CAP Theorem helps engineers understand trade-offs when distributed nodes
lose communication.

The key design question is:

**When nodes cannot communicate, what matters more for this operation:
returning a response or guaranteeing the latest consistent data?**

That decision should come from the business requirement.

## Further Reading

-   [CAP Theorem overview ---
    IBM](https://www.ibm.com/topics/cap-theorem)
-   [Azure Architecture Center --- Architecture
    styles](https://learn.microsoft.com/en-us/azure/architecture/guide/architecture-styles/)
-   [Designing Data-Intensive Applications --- Martin
    Kleppmann](https://dataintensive.net/)

------------------------------------------------------------------------

**End of CAP Theorem Notes**\
*System Design • Distributed Systems • Code With Hardeep*
