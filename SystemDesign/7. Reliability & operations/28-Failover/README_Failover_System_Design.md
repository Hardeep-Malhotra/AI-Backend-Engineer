# Failover in System Design

> Practical, interview-ready notes with architecture diagrams, examples,
> and Node.js concepts.

## 1. What is Failover?

**Failover** is the process of switching a workload from a failed
primary component to a healthy backup component.

In simple words: when the main server, database, or service fails,
another component takes over so that the system can continue operating.

### E-commerce example

Imagine NexusCart has a primary database and a secondary replica.

-   The primary database handles writes.
-   The secondary replica receives replicated data.
-   The primary becomes unavailable.
-   An eligible replica is promoted to become the new primary.
-   The application reconnects to the new primary.

``` mermaid
flowchart TD
    A[Application] --> P[(Primary Database)]
    P -. replication .-> R[(Secondary Replica)]
    P --> F{Primary fails}
    F --> E[Detect failure and elect/promote eligible replica]
    E --> R
    R --> N[New Primary]
    N --> A
```

Failover is more than starting a backup. It may require failure
detection, leader election or promotion, traffic redirection, connection
recovery, and data-consistency safeguards.

## 2. How Failover works

A typical failover process:

1.  Monitor the primary component.
2.  Detect that it is unavailable or unhealthy.
3.  Decide whether the failure is real and whether failover is safe.
4.  Promote or activate a suitable backup.
5.  Redirect traffic or update service discovery/configuration.
6.  Reconnect clients and verify normal operation.
7.  Recover the old primary safely before returning it to service.

The exact sequence depends on the technology and architecture.

## 3. Types of Failover

### 3.1 Active-Passive

One instance handles normal traffic. A second instance stays on standby
and takes over if the active instance fails.

``` mermaid
flowchart TD
    U[Users] --> A[Active Instance]
    A -->|Failure| P[Passive Standby]
    P --> T[Take over workload]
```

**Advantages** - Often simpler to reason about. - Standby capacity is
reserved for recovery. - Useful for primary/standby database designs.

**Disadvantages** - Standby resources may be underutilized. - Switching
may cause a brief interruption. - Standby data or configuration can
become stale if not maintained.

### 3.2 Active-Active

Multiple instances actively serve requests. If one fails, the remaining
healthy instances continue handling traffic.

``` mermaid
flowchart TD
    U[Users] --> LB[Load Balancer]
    LB --> A[Active Instance A]
    LB --> B[Active Instance B]
    LB --> C[Active Instance C]
    A -. failure .-> X[Remove A from traffic]
    B --> S[Healthy instances continue]
    C --> S
```

**Advantages** - Instances are used during normal operation. - Traffic
can be distributed across nodes. - Remaining nodes can continue serving
after one failure.

**Disadvantages** - More complex state management and coordination. -
Remaining instances need enough spare capacity. - Shared data writes may
require concurrency and consistency controls.

### Active-Passive vs Active-Active

  -----------------------------------------------------------------------
  Active-Passive                      Active-Active
  ----------------------------------- -----------------------------------
  One active instance, another on     Multiple active instances
  standby                             

  Standby usually does not serve      All active instances serve traffic
  normal traffic                      

  Often simpler                       Usually more complex

  Standby capacity may be             Better normal-time resource
  underutilized                       utilization

  Workload switches to standby        Traffic shifts to surviving
                                      instances
  -----------------------------------------------------------------------

## 4. Automatic vs Manual Failover

### Automatic failover

The system detects a failure and switches to a backup according to
configured policies.

Example: - Primary database becomes unavailable. - Health monitoring and
election logic detect the failure. - An eligible replica is promoted. -
Clients reconnect to the new primary.

Benefits: fast response and less human intervention.

Risks: false failure detection, network partitions, unsafe promotion, or
split-brain if coordination is poorly designed.

### Manual failover

An operator investigates and triggers the switch.

Benefits: - Human verification before a potentially risky action. -
Useful for planned maintenance or unusual incidents.

Trade-off: - Recovery may take longer because a person must investigate
and act.

  -----------------------------------------------------------------------
  Automatic                           Manual
  ----------------------------------- -----------------------------------
  Triggered by configured system      Triggered by an operator
  logic                               

  Can be faster                       May take longer

  Requires reliable detection and     Allows human judgment
  safeguards                          

  False positives can cause           Human response can be delayed
  unnecessary switching               
  -----------------------------------------------------------------------

## 5. Database Failover: MongoDB Replica Set

A MongoDB replica set commonly contains: - **Primary:** accepts
writes. - **Secondary:** replicates operations from the primary. -
**Eligible members:** participate in an election when the primary
becomes unavailable.

Conceptual example:

``` text
Before:
  Node A = Primary
  Node B = Secondary
  Node C = Secondary

Primary A becomes unavailable:
  Eligible members hold an election

After a successful election:
  Node B = New Primary
  Node C = Secondary
  Node A = Recovering member (when it returns)
```

Important points: - A replica set needs sufficient voting members to
elect a primary. - An election can cause a temporary write
interruption. - Replication lag may mean the newest acknowledged or
unacknowledged data is not present on every secondary. - Write concern
affects durability guarantees. - The application should use an
appropriate replica-set connection string and handle transient
errors/retries safely.

A replica set is not a substitute for independent backups.

## 6. Failover in application infrastructure

For application servers, a load balancer can route requests only to
healthy instances.

``` mermaid
flowchart TD
    U[Users] --> LB[Load Balancer]
    LB --> H{Health check}
    H -->|Healthy| A[Application A]
    H -->|Healthy| B[Application B]
    H -->|Unhealthy| X[Remove failed instance from traffic]
    B --> C[Continue serving requests]
```

If one app instance fails, the load balancer can stop sending it new
requests. This is often called health-based traffic removal or instance
failover.

The load balancer itself should also be deployed redundantly; otherwise
it can become a single point of failure.

## 7. RTO and RPO

These are important recovery objectives.

### RTO --- Recovery Time Objective

The maximum targeted time to restore a service after disruption.

Example: RTO = 5 minutes means the recovery plan aims to restore the
service within five minutes.

### RPO --- Recovery Point Objective

The maximum acceptable data loss measured in time.

Example: RPO = 1 minute means the business can tolerate losing up to
approximately one minute of recent data, depending on the recovery
design.

``` mermaid
flowchart LR
    D[Last recoverable data point] -->|RPO window| F[Failure]
    F -->|RTO window| R[Service restored]
```

-   **RPO:** How far back might the recovered data be?
-   **RTO:** How long until the service is restored?

RTO and RPO are targets, not automatic guarantees. Measure them through
recovery tests.

## 8. Node.js example: simple fallback between service instances

This learning example tries one service instance and then another if the
first request fails.

``` js
const servers = [
  "http://localhost:5001",
  "http://localhost:5002"
];

async function callService(path) {
  for (const server of servers) {
    try {
      const response = await fetch(`${server}${path}`, {
        signal: AbortSignal.timeout(2000)
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error(`${server} failed: ${error.message}`);
    }
  }

  throw new Error("All service instances are unavailable");
}

callService("/products")
  .then(data => console.log(data))
  .catch(error => console.error(error.message));
```

### How it works

1.  The client tries the first instance.
2.  If it times out or returns an error, the client tries the next
    instance.
3.  If an instance responds successfully, its data is returned.
4.  If every instance fails, the operation returns an error.

**Production warning:** This is a simplified fallback example, not a
complete failover system. Production systems need health-aware routing,
connection management, observability, bounded retries, timeouts, circuit
breakers, and safe handling of writes. Do not blindly retry
non-idempotent operations such as payments or order creation.

## 9. Failover vs Replication vs Backup

  -----------------------------------------------------------------------
  Concept                 Meaning                 Example
  ----------------------- ----------------------- -----------------------
  Replication             Maintain copies of data Primary database
                          on multiple nodes       replicates to secondary

  Failover                Switch workload to a    Secondary becomes the
                          backup component        new primary

  Backup                  Preserve recoverable    Scheduled database
                          data snapshots/copies   backup
  -----------------------------------------------------------------------

Replication improves availability, but accidental deletion or corruption
can also replicate. Independent backups are necessary for recovery.

## 10. Common challenges

### Split-brain

Two nodes both believe they are the primary and accept writes. This can
create conflicting data. Quorum, fencing, leases, and leader-election
safeguards help prevent it.

### False failure detection

A slow network may make a healthy server appear unavailable. Failure
detection should use sensible timeouts, multiple signals, and safe
promotion rules.

### Replication lag

A replica may not contain the latest writes when failover occurs.
Understand the data-loss implications and configure write concern
appropriately.

### Client reconnection

Applications may hold stale connections to the old primary. They must
recover connections and handle transient errors.

### Insufficient capacity

After one active instance fails, the remaining instances must have
enough capacity for the extra workload.

## 11. Failover vs High Availability

-   **High Availability (HA):** The broader goal of keeping a service
    available.
-   **Failover:** One technique used to achieve or improve HA by
    switching to a backup component.

HA may also use redundancy, load balancing, health checks, multi-zone
deployment, graceful degradation, and monitoring.

## 12. Interview questions

**Q1. What is failover?**\
Failover is the process of switching a workload from a failed primary
component to a healthy backup component.

**Q2. What is Active-Passive failover?**\
One instance handles normal traffic while another stays on standby and
takes over after failure.

**Q3. What is Active-Active architecture?**\
Multiple instances actively serve traffic. When one fails, the remaining
healthy instances continue serving requests.

**Q4. What is the difference between automatic and manual failover?**\
Automatic failover is triggered by configured system logic; manual
failover is triggered by an operator.

**Q5. What are RTO and RPO?**\
RTO is the targeted time to restore service. RPO is the maximum
acceptable data loss measured in time.

**Q6. Does replication guarantee zero data loss?**\
No. Replication lag, acknowledgement policy, and failure conditions
affect what data is available after failover.

**Q7. What is split-brain?**\
Split-brain occurs when multiple nodes believe they are the active
primary at the same time, potentially accepting conflicting writes.

**Q8. Is failover the same as backup?**\
No. Failover switches service to another component; backup preserves
data for recovery.

## 13. Quick revision

-   **Failover:** Backup takes over after a failure.
-   **Active-Passive:** One active, one standby.
-   **Active-Active:** Multiple active instances.
-   **Automatic failover:** System triggers the switch.
-   **Manual failover:** Operator triggers the switch.
-   **RTO:** Target time to restore service.
-   **RPO:** Acceptable data-loss window.
-   **Replication:** Copies data between nodes.
-   **Backup:** Recoverable copy of data.
-   **Split-brain:** Multiple nodes incorrectly act as primary.

## 14. Knowledge check

1.  What happens when a primary database fails in a replica-set
    architecture?
2.  Why can automatic failover be risky if failure detection is
    inaccurate?
3.  What is the key difference between Active-Passive and Active-Active?
4.  Why does replication not replace backups?
5.  Explain RTO and RPO using an e-commerce example.

## 15. Learning checklist

-   [ ] Understand failover and its purpose.
-   [ ] Explain Active-Passive architecture.
-   [ ] Explain Active-Active architecture.
-   [ ] Compare automatic and manual failover.
-   [ ] Understand MongoDB replica-set elections at a high level.
-   [ ] Understand health-based application traffic removal.
-   [ ] Explain RTO and RPO.
-   [ ] Understand split-brain and replication lag.
-   [ ] Distinguish failover, replication, and backup.

------------------------------------------------------------------------

**Next topic:** 7.3 Observability --- logs, metrics, distributed
tracing, monitoring, and alerting.
