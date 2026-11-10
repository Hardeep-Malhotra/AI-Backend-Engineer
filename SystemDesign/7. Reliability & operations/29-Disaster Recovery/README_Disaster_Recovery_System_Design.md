# Disaster Recovery (DR) in System Design

> Practical, interview-ready notes covering backups, RTO, RPO, recovery
> strategies, MongoDB backup/restore, PITR, failover, and failback.

## 1. What is Disaster Recovery?

**Disaster Recovery (DR)** is the planned process of restoring
applications, databases, and infrastructure after a major failure or
disaster.

Possible incidents: - Database server crash. - Cloud region outage. -
Disk corruption. - Accidental deletion or data corruption. -
Infrastructure or network failure.

The goal is to restore business services and data within acceptable
recovery targets.

## 2. HA vs Backup vs Disaster Recovery

  -----------------------------------------------------------------------
  Concept                             Purpose
  ----------------------------------- -----------------------------------
  High Availability (HA)              Keep a service available despite
                                      component failures

  Backup                              Keep a recoverable copy of data

  Disaster Recovery (DR)              Restore services and data after a
                                      major disruption
  -----------------------------------------------------------------------

**Important:** Replication is not a replacement for backup. Accidental
deletions or corrupted changes can also be replicated.

## 3. RTO vs RPO

### Recovery Time Objective (RTO)

The maximum acceptable time to restore a service after disruption.

Example: RTO = 1 hour means the service should be restored within one
hour.

### Recovery Point Objective (RPO)

The maximum acceptable amount of data loss, measured in time.

Example: RPO = 15 minutes means losing up to 15 minutes of recent data
is the defined tolerance.

``` mermaid
flowchart LR
    A[Last Recoverable Point<br/>10:00 AM] --> B[Disaster<br/>10:15 AM]
    B --> C[Service Restored<br/>11:00 AM]
```

In this example: - RPO exposure = 15 minutes of data. - RTO = 45 minutes
to restore service, assuming recovery begins at 10:15 AM.

**Remember:** - RTO = How quickly must we recover? - RPO = How much data
can we afford to lose?

## 4. Backup Strategies

### 4.1 Full Backup

Stores a complete copy of the selected data.

``` text
Day 1 → Full backup
Day 2 → Full backup
Day 3 → Full backup
```

-   Straightforward restore.
-   More storage and backup time may be required.

### 4.2 Incremental Backup

Stores changes since the previous backup.

``` text
Sunday    → Full backup
Monday    → Changes since Sunday
Tuesday   → Changes since Monday
Wednesday → Changes since Tuesday
```

-   Usually smaller and faster backups.
-   Restore requires the base full backup and the necessary incremental
    chain.

### 4.3 Differential Backup

Stores changes since the last full backup.

``` text
Sunday    → Full backup
Monday    → Changes since Sunday
Tuesday   → All changes since Sunday
Wednesday → All changes since Sunday
```

-   Differential backup size can grow until the next full backup.
-   Restore generally requires the full backup and the latest
    differential backup.

  -----------------------------------------------------------------------
  Strategy                What it stores          Restore requirement
  ----------------------- ----------------------- -----------------------
  Full                    Complete selected data  Full backup

  Incremental             Changes since previous  Full + required
                          backup                  incremental chain

  Differential            Changes since last full Full + latest
                          backup                  differential
  -----------------------------------------------------------------------

## 5. Disaster Recovery Strategies

### 5.1 Backup and Restore / Cold Recovery

-   Keep backups in durable storage.
-   Provision infrastructure after a disaster.
-   Restore data and deploy services.
-   Lower standby cost, but recovery can take longer.

### 5.2 Warm Standby

-   Keep a smaller secondary environment running.
-   Replicate data periodically or continuously.
-   Scale up and redirect traffic during a disaster.
-   Medium cost and recovery time.

### 5.3 Hot Standby / Multi-Site

-   Keep a fully provisioned secondary environment ready.
-   Data is replicated frequently or continuously.
-   Traffic can be shifted quickly, subject to application and data
    consistency design.
-   Higher cost and operational complexity.

  Strategy                   Typical recovery speed   Relative cost
  -------------------------- ------------------------ ---------------
  Backup and Restore         Slower                   Lower
  Warm Standby               Medium                   Medium
  Hot Standby / Multi-Site   Faster                   Higher

Actual RTO and RPO depend on architecture, replication lag, automation,
data volume, and tested procedures.

## 6. MongoDB Backup and Restore

MongoDB Database Tools include `mongodump` and `mongorestore`. Example
for a local database named `nexuscarts`:

### Create a backup

``` bash
mongodump \
  --uri="mongodb://localhost:27017/nexuscarts" \
  --out="./backup"
```

### Restore the backup

``` bash
mongorestore \
  --uri="mongodb://localhost:27017" \
  ./backup/nexuscarts
```

### Verify the restored data

``` javascript
use nexuscarts

show collections

db.orders.countDocuments()
```

**Production considerations:** - Use secure authentication and
least-privilege credentials. - Protect backup files and connection
strings. - Consider consistency requirements for live databases. - Test
restores, not just backup creation. - Managed database services may
provide their own snapshot and point-in-time recovery features. -
Confirm tool and server version compatibility.

## 7. Point-in-Time Recovery (PITR)

**Point-in-Time Recovery** restores a database to a selected moment,
typically using a base backup plus transaction logs or an operation log.

Example:

``` text
10:00 AM — Last known-good point
10:05 AM — Accidental destructive update
10:30 AM — Problem discovered

Target: Restore to a safe point before 10:05 AM
```

PITR availability and granularity depend on the database platform and
backup configuration.

## 8. Failover vs Failback

-   **Failover:** Workloads move from a failed primary environment to a
    secondary environment.
-   **Failback:** After the primary is recovered and synchronized,
    workloads are deliberately moved back.

``` mermaid
flowchart TD
    A[Primary Region Active] --> B{Primary failure?}
    B -->|No| A
    B -->|Yes| C[Failover]
    C --> D[Secondary Region Active]
    D --> E[Primary Region Recovered]
    E --> F[Reconcile and Synchronize Data]
    F --> G[Planned Failback]
    G --> A
```

Failback needs careful planning to avoid data loss, conflicting writes,
and unnecessary downtime.

## 9. Example DR Architecture

``` mermaid
flowchart TD
    U[Users] --> DNS[Global Traffic Manager]
    DNS --> P[Primary Region]
    DNS -. During disaster .-> S[Secondary Region]
    P --> DB1[(Primary Database)]
    DB1 --> R[Replication]
    R --> DB2[(Secondary Database)]
    DB1 --> B[Encrypted Backups]
    B --> O[Offsite / Immutable Storage]
    S --> DB2
```

A robust design considers: 1. Separate failure domains for backups. 2.
Encryption in transit and at rest. 3. Immutable or protected backup
copies. 4. Retention policies and access controls. 5. Tested restore
procedures. 6. Documented recovery runbooks. 7. Defined RTO and RPO
targets. 8. Tested failover and failback processes.

## 10. DR Drills and Runbooks

A backup strategy is incomplete until recovery is tested.

A DR drill should verify: - Can the team access backups? - Can the
database be restored? - Do restored records pass integrity checks? - Can
services connect to the recovered database? - Can traffic be redirected
safely? - Were actual recovery time and data loss within RTO/RPO?

A **runbook** is a documented, step-by-step procedure for responding to
an incident and restoring the system.

## 11. Common Mistakes

-   Treating replication as a backup.
-   Keeping every backup in the same failure domain as production.
-   Never testing restoration.
-   Ignoring backup retention and encryption.
-   Defining RTO/RPO without business input.
-   Forgetting DNS, secrets, network rules, and dependencies during
    recovery.
-   Failing to plan failback.
-   Assuming a secondary region is automatically ready without regular
    drills.

## 12. Interview Questions

**Q1. What is Disaster Recovery?**\
A planned process for restoring applications, infrastructure, and data
after a major disruption.

**Q2. What is RTO?**\
The maximum acceptable time to restore a service after an outage.

**Q3. What is RPO?**\
The maximum acceptable data loss, measured in time.

**Q4. Is replication the same as backup?**\
No. Replication copies changes and may also copy accidental deletion or
corruption. Independent backups provide another recovery path.

**Q5. What is the difference between incremental and differential
backups?**\
Incremental stores changes since the previous backup; differential
stores changes since the last full backup.

**Q6. What is PITR?**\
Restoring data to a selected point in time using a base backup and
suitable logs.

**Q7. What is failback?**\
Moving workloads back to the recovered primary environment after
synchronization and validation.

**Q8. Why are DR drills important?**\
They validate that backups, people, infrastructure, and recovery
procedures work within the required targets.

## 13. Quick Revision

  Term           Meaning
  -------------- ---------------------------------------
  DR             Recovery after a major disruption
  RTO            Maximum recovery time
  RPO            Maximum tolerable data loss
  Full backup    Complete selected data
  Incremental    Changes since previous backup
  Differential   Changes since last full backup
  PITR           Restore to a chosen point in time
  Failover       Secondary takes over
  Failback       Workloads return to recovered primary
  DR drill       Test the recovery plan

## 14. Learning Checklist

-   [ ] Understand Disaster Recovery.
-   [ ] Know HA vs Backup vs DR.
-   [ ] Explain RTO and RPO with examples.
-   [ ] Understand full, incremental, and differential backups.
-   [ ] Compare cold recovery, warm standby, and hot standby.
-   [ ] Practise MongoDB `mongodump` and `mongorestore`.
-   [ ] Understand Point-in-Time Recovery.
-   [ ] Explain failover vs failback.
-   [ ] Understand offsite, encrypted, and immutable backups.
-   [ ] Know why restore testing and DR drills matter.

------------------------------------------------------------------------

**Next topic:** 7.5 Security --- authentication, authorization,
encryption, secure APIs, secrets, and common web vulnerabilities.
