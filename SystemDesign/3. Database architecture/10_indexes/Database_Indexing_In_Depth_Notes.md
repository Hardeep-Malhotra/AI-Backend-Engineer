# Database Indexing — In-Depth Notes
### Easy English + Hinglish | MongoDB + SQL Concepts | Interview & System Design

> Goal: Understand how database indexes work internally, when to create them, how to choose the right index, and how to verify query performance. These notes focus on concepts and practical reasoning—not on repeating basic project implementation.

---

## 1. What problem does indexing solve?

Imagine a `users` collection with 1,000,000 documents. You run:

```js
db.users.findOne({ email: "rahul@gmail.com" });
```

Without a suitable index, MongoDB may perform a **collection scan**: it checks documents one by one until it finds a match (or reaches the end).

With a suitable index, the database can navigate a separate, ordered data structure to find matching index entries, then fetch the matching document if needed.

### Analogy: Book index

- Without an index: page-by-page search.
- With an index: look up a topic in the book's index, get its page number, and jump there.

**Important:** An index is an additional data structure maintained by the database. It is not simply a duplicate copy of the whole collection.

### Basic flow

```text
Application query
       |
       v
Query parser / optimizer
       |
       v
Choose an execution plan
       |
       +------ suitable index ------> Index scan (IXSCAN)
       |                                  |
       |                                  v
       |                           matching index entries
       |                                  |
       |                           fetch documents if needed
       |
       +------ no useful index ------> Collection scan (COLLSCAN)
                                          |
                                          v
                                  inspect collection documents
```

The optimizer chooses a plan. **An existing index is not a guarantee that it will be used.**

---

## 2. What is stored in an index?

Conceptually, an index contains:

1. The indexed field value (key).
2. A reference/location that lets the database find the corresponding record.

For example, for `email`:

| Index key (email) | Record reference (conceptual) |
|---|---|
| aman@gmail.com | document A |
| rahul@gmail.com | document B |
| simran@gmail.com | document C |

The real on-disk representation is database-engine-specific. Treat this table as a learning model, not a literal storage format.

### Creating an index in MongoDB

```js
db.users.createIndex({ email: 1 });
```

- `email` = field to index.
- `1` = ascending key order.
- `-1` = descending key order.

`1` does **not** mean the first email, one user, or a unique value.

Check indexes:

```js
db.users.getIndexes();
```

Drop an index by its key pattern or name:

```js
db.users.dropIndex({ email: 1 });
// or
db.users.dropIndex("email_1");
```

MongoDB creates a default unique index on `_id` for a collection.

---

## 3. How does a tree-based index search?

A balanced search tree keeps keys ordered and routes a search toward the relevant child node.

Suppose the indexed keys are:

```text
10, 20, 30, 40, 50, 60, 70
```

A simplified multiway tree might look like:

```text
                 [40]
                /    \
        [10 | 20 | 30] [50 | 60 | 70]
```

To find `60`:

1. Compare `60` with `40`.
2. Since `60 > 40`, follow the right child.
3. Find `60` in that node.

It does not need to inspect every key.

### Complexity intuition

- Full scan: often described as O(N), because it may inspect N records.
- Balanced tree lookup: often described as O(log N) in a simplified model.

Real database performance also depends on disk/page reads, cache, selectivity, record fetching, data distribution, and query shape. Big-O alone does not predict exact milliseconds.

### B-Tree and B+ Tree

These are related balanced multiway tree designs:

- In a classic B-Tree, records/entries may be stored in internal and leaf nodes.
- In a classic B+ Tree, internal nodes guide the search; leaf nodes hold the data entries, and leaf nodes are commonly linked for ordered traversal.

B+ Tree leaf links make range traversal natural: find the first key, then move through consecutive leaf entries.

**Engine-specific caution:**
- MySQL InnoDB uses B+ Tree-based indexes.
- MongoDB documentation describes its indexes as B-tree data structures. Do not claim MongoDB's implementation is identical to a textbook B+ Tree diagram.
- The diagrams here explain the general idea, not the exact physical layout of every engine.

---

## 4. Collection Scan vs Index Scan

### COLLSCAN

The engine scans documents in the collection and evaluates the filter.

```js
db.users.find({ email: "rahul@gmail.com" })
  .explain("executionStats");
```

A plan containing `COLLSCAN` indicates a collection scan.

### IXSCAN

The engine scans an index to locate matching keys.

A plan containing `IXSCAN` indicates an index scan. The plan may also contain `FETCH`, meaning the engine retrieves full documents after finding their index entries.

### Important metrics

```js
db.users.find({ email: "rahul@gmail.com" })
  .explain("executionStats");
```

Look at:

| Field | Meaning |
|---|---|
| `winningPlan` | Plan selected by the optimizer |
| `stage` | Execution stage, e.g. IXSCAN / COLLSCAN / FETCH |
| `nReturned` | Number of documents returned |
| `totalDocsExamined` | Number of documents examined |
| `totalKeysExamined` | Number of index keys examined |
| `executionTimeMillis` | Reported execution time for this explain run |

Useful intuition:
- `totalDocsExamined` much larger than `nReturned` can indicate extra document work.
- `totalKeysExamined` shows index-key work.
- A low `totalDocsExamined` is often desirable for selective lookups.
- Do not judge a query from one timing alone. Repeat tests and consider warm cache, data size, concurrency, and realistic workload.

### Why might MongoDB choose COLLSCAN even if an index exists?

- Collection is tiny, so scanning it is cheaper.
- Query matches a large fraction of the collection (low selectivity).
- No suitable index exists for the query shape.
- The optimizer estimates another plan to be cheaper.
- Query predicates, collation, sort, or expressions do not align with the index.

**Interview line:** The optimizer selects a cost-effective execution plan; an index is an option, not a command.

---

## 5. Selectivity and cardinality

### Selectivity

Selectivity describes how narrowly a condition filters data.

Suppose there are 100,000 orders:

- `status: "pending"` matches 70,000 → broad / low selectivity.
- `orderId: "ORD-92831"` matches 1 → highly selective.

An index is often most helpful when a predicate narrows the result to a small subset. But the best choice depends on the full query, data distribution, sorting, and workload.

### Cardinality

Cardinality is the number of distinct values in a field.

Examples:
- `gender` or a boolean `isActive`: often low cardinality.
- `email`, `userId`, `orderId`: often high cardinality.

High-cardinality fields are often useful for selective equality lookups. Low cardinality does not automatically mean “never index”; a compound index or workload-specific query may still benefit.

---

## 6. Single-field index

An index on one field:

```js
db.users.createIndex({ email: 1 });
```

Useful for queries such as:

```js
db.users.find({ email: "rahul@gmail.com" });
```

Another example:

```js
db.products.createIndex({ price: 1 });
db.products.find({ price: { $gte: 1000, $lte: 5000 } });
```

Choose fields based on actual filters, sorts, and query frequency—not simply because a field exists.

---

## 7. Compound index

A compound index contains more than one field:

```js
db.orders.createIndex({ customerId: 1, createdAt: -1 });
```

It may support queries such as:

```js
db.orders.find({ customerId: "C101" })
  .sort({ createdAt: -1 });
```

And:

```js
db.orders.find({
  customerId: "C101",
  createdAt: { $gte: ISODate("2026-01-01") }
}).sort({ createdAt: -1 });
```

### Field order matters

`{ customerId: 1, createdAt: -1 }` is not the same index as `{ createdAt: -1, customerId: 1 }`.

MongoDB compound indexes are ordered by the specified key sequence.

### Prefix rule

For this index:

```js
db.users.createIndex({ city: 1, age: 1, status: 1 });
```

The index prefixes are:

- `{ city: 1 }`
- `{ city: 1, age: 1 }`
- `{ city: 1, age: 1, status: 1 }`

So queries filtering by `city`, or by `city` plus `age`, can use the leading prefix.

A query filtering only by `age` does not have the leftmost prefix and generally cannot efficiently use this index for that filter alone.

```js
// Prefix: yes
db.users.find({ city: "Delhi" });

// Prefix: yes
db.users.find({ city: "Delhi", age: 22 });

// No leftmost prefix for this index
db.users.find({ age: 22 });
```

Nuance: The optimizer may still use an index in other ways (for example, scanning a whole index in some situations), but it is not an efficient age-only lookup using the leading prefix.

### Practical field-order heuristic: ESR

A useful MongoDB design heuristic is **Equality, Sort, Range (ESR)**:

- Equality fields: exact matches, e.g. `customerId`.
- Sort fields: fields used for sorting, e.g. `createdAt`.
- Range fields: `$gt`, `$gte`, `$lt`, `$lte`, etc.

Example workload:

```js
db.orders.find({
  customerId: "C101",
  total: { $gte: 1000 }
}).sort({ createdAt: -1 });
```

A candidate index to evaluate could be:

```js
db.orders.createIndex({
  customerId: 1,
  createdAt: -1,
  total: 1
});
```

This is a heuristic, not a universal law. Validate the actual query plan and workload.

---

## 8. Unique index

A unique index enforces uniqueness of indexed values:

```js
db.users.createIndex(
  { email: 1 },
  { unique: true }
);
```

Now two separate documents cannot have the same indexed email value.

Use cases:
- Email (if product rules require one account per email).
- Username.
- External payment reference.
- Tenant-specific identifiers (sometimes a compound unique index).

### Compound unique index

```js
db.memberships.createIndex(
  { organizationId: 1, userId: 1 },
  { unique: true }
);
```

This prevents duplicate `(organizationId, userId)` pairs. The same `userId` can still appear in a different organization.

### Existing duplicates

If duplicate values already exist, creating a unique index fails until the data is cleaned.

### Missing and null values

Unique indexes have important rules for missing and `null` fields. A regular unique single-field index can allow only one `null`/missing index key combination. If optional values are expected, investigate partial or sparse unique indexes and test the exact schema/data behavior.

---

## 9. Multikey index (array fields)

MongoDB automatically makes an index multikey when the indexed field contains an array.

Example:

```js
{
  name: "Laptop",
  tags: ["electronics", "computer", "gadget"]
}
```

Create:

```js
db.products.createIndex({ tags: 1 });
```

Query:

```js
db.products.find({ tags: "electronics" });
```

Conceptually, the index contains entries for the array's elements, each associated with its document.

Important constraints:
- A compound multikey index cannot index more than one array field in the same document.
- Unique multikey indexes have special uniqueness behavior: repeated array values within one document do not work like duplicate values across separate documents.
- Array indexing can increase index size because one document can produce multiple index keys.

---

## 10. Covered query

A query is covered when MongoDB can satisfy the filter and return all requested projected fields directly from the index, without fetching the full document.

Example:

```js
db.users.createIndex({ email: 1, name: 1 });

db.users.find(
  { email: "rahul@gmail.com" },
  { _id: 0, email: 1, name: 1 }
).explain("executionStats");
```

Why `_id: 0`? MongoDB includes `_id` by default in an inclusion projection. If `_id` is not part of the index, excluding it may be necessary for this example to be covered.

Look for a plan that avoids a document `FETCH` stage and verify the explain output for your MongoDB version.

Covered queries can reduce document reads, but adding every projected field to indexes can make indexes larger and writes more expensive. Use only when workload justifies it.

---

## 11. Sorting and indexes

An index can help a sort when its key order matches the query's sort pattern (or a compatible reverse order), subject to the query's filter and compound-index prefix rules.

Example:

```js
db.orders.createIndex({ createdAt: -1 });

db.orders.find({}).sort({ createdAt: -1 });
```

For a compound index:

```js
db.orders.createIndex({
  customerId: 1,
  createdAt: -1
});
```

This can support a query that filters by `customerId` and sorts by `createdAt`:

```js
db.orders.find({ customerId: "C101" })
  .sort({ createdAt: -1 });
```

If an index cannot support the sort, the plan may include a `SORT` stage. Always inspect `explain()`.

---

## 12. Index maintenance: reads vs writes

Indexes are not free.

### Benefits
- Faster selective lookups.
- Can help sorting and range queries.
- Can enforce uniqueness.
- Can reduce document scanning.

### Costs
- Extra disk and memory/cache usage.
- Inserts, updates, and deletes must maintain relevant indexes.
- More indexes mean more write work and operational complexity.
- Index builds consume system resources.

A practical rule: create indexes to support real, frequent, important query patterns. Avoid indexing every field blindly.

---

## 13. A real backend design example

Suppose an e-commerce application has an `orders` collection.

Common API requests:

1. A user views their newest orders.
2. Admin filters orders by status.
3. Admin searches a unique order number.
4. A user opens one order by `_id`.

Candidate indexes to evaluate:

```js
// User's orders, newest first
db.orders.createIndex({ userId: 1, createdAt: -1 });

// Admin filters by status and sorts newest first
db.orders.createIndex({ status: 1, createdAt: -1 });

// If orderNumber must be globally unique
db.orders.createIndex({ orderNumber: 1 }, { unique: true });
```

MongoDB already creates an `_id` index, so do not create a duplicate `_id` index.

Do not blindly create all three. Confirm:
- Are these queries frequent?
- How many documents do they return?
- Do they need sorting?
- Is `orderNumber` truly unique?
- What is the write volume?
- Does `explain("executionStats")` show improvement?

---

## 14. Practical lab: compare plans

Use a test collection with realistic data (for example, thousands of users). Do not rely on a collection of only a few records to prove an index is faster.

### Step 1 — inspect current indexes

```js
db.users.getIndexes();
```

### Step 2 — run the query before adding an index

```js
db.users.find({ email: "user5000@example.com" })
  .explain("executionStats");
```

Record:
- winning plan stage
- totalDocsExamined
- totalKeysExamined
- nReturned
- executionTimeMillis

### Step 3 — create the index

```js
db.users.createIndex({ email: 1 });
```

### Step 4 — run the same query again

```js
db.users.find({ email: "user5000@example.com" })
  .explain("executionStats");
```

### Step 5 — compare

Expected conceptual result:
- Before: may show `COLLSCAN`.
- After: may show `IXSCAN` (and possibly `FETCH`).
- `totalDocsExamined` may fall substantially for a selective lookup.

The optimizer may still choose COLLSCAN for tiny collections or low-selectivity queries. That is not automatically an error.

### Step 6 — test a compound index

```js
db.orders.createIndex({ customerId: 1, createdAt: -1 });

db.orders.find({ customerId: "C101" })
  .sort({ createdAt: -1 })
  .explain("executionStats");
```

---

## 15. Common interview questions with short answers

**Q1. What is a database index?**  
An index is an additional data structure that helps the database locate records without scanning the entire collection/table.

**Q2. Does an index always make a query faster?**  
No. The optimizer may choose a scan; indexes also add storage and write-maintenance cost.

**Q3. COLLSCAN vs IXSCAN?**  
COLLSCAN scans collection documents. IXSCAN scans index keys.

**Q4. Why do indexes slow writes?**  
Because inserts, updates, and deletes may require changes to every relevant index.

**Q5. What is a compound index?**  
An index built on multiple fields in a specified order.

**Q6. What is the prefix rule?**  
A compound index can efficiently support its leading field sequence, not generally a query that skips the first indexed field.

**Q7. What is a unique index?**  
An index that enforces uniqueness of indexed key values according to its rules.

**Q8. What is a multikey index?**  
A MongoDB index created on an array field; array elements produce index entries.

**Q9. What is a covered query?**  
A query whose filter and projected result can be satisfied entirely from an index, avoiding a document fetch.

**Q10. What does explain do?**  
It reports the query plan and, with `executionStats`, execution statistics.

**Q11. What is selectivity?**  
How narrowly a predicate filters the data. Highly selective conditions match a small fraction of records.

**Q12. Should we index every field?**  
No. Choose indexes based on query patterns, sorting, selectivity, write load, and measured plans.

---

## 16. Quick revision cheat sheet

| Term | Remember |
|---|---|
| Index | Additional structure for faster lookup |
| `1` / `-1` | Ascending / descending key order |
| COLLSCAN | Collection documents scanned |
| IXSCAN | Index keys scanned |
| B-Tree | Balanced ordered search structure |
| B+ Tree | Linked leaf-level entries in the classic design |
| Single index | One indexed field |
| Compound index | Multiple ordered fields |
| Prefix | Leading fields of a compound index |
| Unique | Enforces key uniqueness |
| Multikey | Index on array field |
| Covered query | Result can come entirely from index |
| Selectivity | How narrowly a filter matches |
| `explain()` | Inspect execution plan/statistics |

---

## 17. What to study next

After indexing, a sensible System Design database sequence is:

1. **Replication** — primary/secondary copies, failover, read scaling.
2. **Sharding** — partitioning data across machines, shard keys, balancing.
3. **Read/write concerns and consistency** — what acknowledgements and guarantees mean.
4. **Transactions** — ACID, isolation, trade-offs.
5. **Caching** — cache-aside, invalidation, TTL.

**Recommended next topic: Database Replication.** It explains how databases remain available when a server fails and how read traffic can be distributed.
