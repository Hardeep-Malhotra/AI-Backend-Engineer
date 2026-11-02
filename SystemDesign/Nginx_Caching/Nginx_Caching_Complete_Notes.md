# Nginx Caching --- Complete Practical Notes

### Hinglish + English \| Concepts, Configuration, Practical Lab, Troubleshooting & Interview Prep

> **Goal:** Is README se Nginx Proxy Cache ke fundamentals se lekar
> production considerations tak concepts clear honge. Practical examples
> tumhare Ubuntu WSL2 lab ke according hain: Node.js `6000`, Nginx
> `8085`.

## Table of Contents

1.  [Caching Fundamentals](#1-caching-fundamentals)
2.  [Why Caching?](#2-why-caching)
3.  [Types of Caching](#3-types-of-caching)
4.  [Redis Cache vs Nginx Proxy
    Cache](#4-redis-cache-vs-nginx-proxy-cache)
5.  [Nginx Proxy Cache Workflow](#5-nginx-proxy-cache-workflow)
6.  [Important Directives](#6-important-directives)
7.  [Complete Practical Setup](#7-complete-practical-setup)
8.  [Cache Statuses](#8-cache-statuses)
9.  [Cache Key](#9-cache-key)
10. [TTL and Expiration](#10-ttl-and-expiration)
11. [Bypass vs No Cache](#11-bypass-vs-no-cache)
12. [Cache Invalidation](#12-cache-invalidation)
13. [HTTP Cache Headers](#13-http-cache-headers)
14. [Security: Private Data](#14-security-private-data)
15. [Storage: Memory vs Disk](#15-storage-memory-vs-disk)
16. [Monitoring and Troubleshooting](#16-monitoring-and-troubleshooting)
17. [Production Best Practices](#17-production-best-practices)
18. [Quick Revision](#18-quick-revision)
19. [Interview Questions](#19-interview-questions)
20. [Practical Checklist](#20-practical-checklist)

------------------------------------------------------------------------

## 1. Caching Fundamentals

**Cache ek temporary storage layer hai** jahan frequently requested data
ya HTTP response store hota hai. Same request dobara aaye toh original
backend/database ko baar-baar hit karne ke bajaye cached response return
kiya ja sakta hai.

### Without caching

``` mermaid
flowchart TD
    A[Client] --> B[Node.js API]
    B --> C[(MongoDB)]
    C --> B
    B --> A
```

Har request backend aur potentially database tak jaati hai.

### With caching

``` mermaid
flowchart TD
    A[Client] --> B[Cache]
    B -->|HIT| C[Return cached response]
    B -->|MISS| D[Node.js API]
    D --> E[(MongoDB)]
    E --> D
    D -->|Store response| B
    B --> C
```

### Important terms

  Term           Meaning
  -------------- -----------------------------------------------------
  Cache          Temporary copy of data/response
  Cache hit      Requested response cache mein mil gaya
  Cache miss     Us key ke liye usable response nahi mila
  TTL            Time To Live; response kitni der fresh maana jayega
  Eviction       Space manage karne ke liye cache entry remove karna
  Invalidation   Old/stale entry ko unusable ya remove karna
  Stale data     Outdated cached data
  Cache key      Unique identifier used to find a cached response

## 2. Why Caching?

Suppose 1,000 users same public products API request karte hain.

Without cache: - Repeated backend execution. - Repeated database
queries. - More CPU, memory and DB connection usage. - Latency increase
ho sakti hai.

With cache: - First request backend se data laati hai. - Subsequent
eligible requests cached response use kar sakti hain. - Backend/database
load reduce hota hai.

**Benefits:** lower latency, reduced backend load, fewer repeated DB
queries, higher throughput, and better resource efficiency.

**Trade-off:** cache stale ho sakta hai. Isliye TTL, invalidation, cache
key design and privacy carefully handle karni hoti hai.

## 3. Types of Caching

  Type                  Location            Example
  --------------------- ------------------- -------------------------
  Browser cache         User's browser      CSS, JS, images
  CDN cache             Edge locations      Public assets/content
  Reverse proxy cache   Nginx/Varnish       Upstream HTTP responses
  Application cache     App/service layer   Redis, in-memory cache
  Database cache        Database engine     Buffer/query cache

Nginx ka feature **reverse proxy caching** hai. Nginx client aur backend
ke beech baithkar eligible upstream HTTP responses cache kar sakta hai.

``` mermaid
flowchart LR
    U[Browser] --> N[Nginx]
    N -->|HIT| U
    N -->|MISS| A[Node.js / Express]
    A --> D[(MongoDB)]
    D --> A
    A --> N
```

## 4. Redis Cache vs Nginx Proxy Cache

Tum Redis cache-aside pattern bhi use kar chuke ho. Dono different
layers par kaam karte hain.

### Cache-Aside (Redis / application-level)

Application: 1. Redis key check karti hai. 2. HIT ho toh Redis data
return. 3. MISS ho toh database query. 4. Result Redis mein TTL ke saath
save. 5. Update/delete par application cache invalidate kar sakti hai.

``` mermaid
flowchart TD
    R[API Request] --> C{Redis key exists?}
    C -->|HIT| X[Return Redis data]
    C -->|MISS| D[Query MongoDB]
    D --> S[Save in Redis with TTL]
    S --> X
```

Example:

``` js
app.get("/products", async (req, res) => {
  const cached = await redis.get("products");

  if (cached) {
    return res.json(JSON.parse(cached));
  }

  const products = await Product.find();

  await redis.set("products", JSON.stringify(products), {
    EX: 60
  });

  res.json(products);
});
```

### Nginx Proxy Cache (proxy-level)

Application mein Redis lookup logic likhne ki zaroorat nahi. Nginx HTTP
response cache karta hai based on configured rules.

``` mermaid
flowchart TD
    R[Client] --> N[Nginx]
    N --> C{Cached response valid?}
    C -->|HIT| X[Return cached HTTP response]
    C -->|MISS| A[Express API]
    A --> N
    N -->|Store eligible response| X
```

  -----------------------------------------------------------------------
  Feature                 Redis Cache-Aside       Nginx Proxy Cache
  ----------------------- ----------------------- -----------------------
  Layer                   Application             Reverse proxy

  Logic                   Developer writes it     Nginx directives

  Cached item             App-defined data        HTTP response

  DB awareness            App can query DB        Nginx generally DB
                                                  unaware

  Invalidation            App deletes/updates     TTL, key versioning,
                          keys                    purge mechanism

  Good for                Complex business data   Repeated public HTTP
                                                  responses
  -----------------------------------------------------------------------

**Key point:** Redis and Nginx cache can work together; one does not
automatically replace the other.

## 5. Nginx Proxy Cache Workflow

1.  Client sends request.
2.  Nginx calculates cache key.
3.  Nginx checks cache.
4.  Valid entry found → HIT → return cached response.
5.  Missing/expired entry → request goes to upstream backend.
6.  Nginx receives response.
7.  If response is eligible and rules allow it, Nginx stores it.
8.  Response goes to client.

``` mermaid
flowchart TD
    A[Client Request] --> B[Nginx]
    B --> C[Build Cache Key]
    C --> D{Valid cache entry?}
    D -->|Yes| E[HIT: Return cache]
    D -->|No| F[Call upstream]
    F --> G[Node.js Backend]
    G --> H[HTTP Response]
    H --> I{Cache eligible?}
    I -->|Yes| J[Store response]
    I -->|No| K[Do not store]
    J --> L[Return response]
    K --> L
```

Nginx reverse proxy hona alone enough nahi. Cache zone define karna aur
required location mein `proxy_cache` enable karna padta hai.

## 6. Important Directives

### 6.1 `proxy_cache_path`

Cache disk location and shared-memory metadata zone define karta hai.
**Only `http {}` context** mein use karo, `server`/`location` ke andar
nahi.

``` nginx
http {
    proxy_cache_path /var/cache/nginx/products
        levels=1:2
        keys_zone=products_cache:10m
        max_size=100m
        inactive=60m
        use_temp_path=off;
}
```

  -----------------------------------------------------------------------
  Parameter                           Meaning
  ----------------------------------- -----------------------------------
  `/var/cache/nginx/products`         Disk directory for cache files

  `levels=1:2`                        Two-level directory structure

  `keys_zone=products_cache:10m`      Shared-memory zone name and size

  `max_size=100m`                     Approximate disk cache size target

  `inactive=60m`                      Unused entry becomes eligible for
                                      removal after this period

  `use_temp_path=off`                 Temporary cache files use the cache
                                      filesystem path
  -----------------------------------------------------------------------

**Important:** `keys_zone=...:10m` is metadata/index memory, not 10 MB
response-body storage. `max_size` is the disk cache size target.
`inactive` is not the same as TTL. Nginx cache manager cleans up
inactive/over-limit cache asynchronously.

### 6.2 `proxy_cache`

Enable a named cache zone in a location:

``` nginx
location /api/products {
    proxy_cache products_cache;
}
```

Zone name must match `keys_zone` exactly.

### 6.3 `proxy_cache_valid`

Set validity based on response status:

``` nginx
proxy_cache_valid 200 30s;
proxy_cache_valid 404 10s;
```

Successful 200 response 30 seconds; 404 response 10 seconds. TTL should
match the data's freshness requirement.

### 6.4 `proxy_cache_key`

Defines cache identity:

``` nginx
proxy_cache_key "$scheme$request_method$host$request_uri";
```

-   `$scheme`: http/https
-   `$request_method`: GET/HEAD etc.
-   `$host`: requested host
-   `$request_uri`: URI including query string

`/api/products?page=1` and `/api/products?page=2` become different keys.

### 6.5 `proxy_cache_bypass`

Skip reading an existing cached response when condition is true:

``` nginx
proxy_cache_bypass $arg_nocache;
```

### 6.6 `proxy_no_cache`

Do not save the upstream response when condition is true:

``` nginx
proxy_no_cache $arg_nocache;
```

### 6.7 `add_header`

Expose cache status for testing:

``` nginx
add_header X-Cache-Status $upstream_cache_status always;
```

`always` asks Nginx to add the header regardless of response status.
Debug headers can be removed/hidden in public production responses.

### 6.8 `proxy_cache_methods`

Nginx normally caches GET and HEAD by default. You can explicitly state:

``` nginx
proxy_cache_methods GET HEAD;
```

Avoid caching POST/mutation requests casually.

### 6.9 `proxy_cache_lock`

Can prevent many concurrent requests for the same missing cache key from
all reaching upstream at once:

``` nginx
proxy_cache_lock on;
```

Useful for reducing a cache stampede for a single key.

## 7. Complete Practical Setup

### Lab architecture

-   Express backend: `127.0.0.1:6000`
-   Nginx: `localhost:8085`
-   Endpoint: `/api/products`
-   TTL: 30 seconds

### 7.1 Backend route (`backend/server.js`)

``` js
let requestCount = 0;

app.get("/api/products", (req, res) => {
    requestCount++;
    console.log("Backend API Called:", requestCount);

    res.json({
        success: true,
        message: "Products fetched successfully",
        requestCount,
        products: [
            { id: 1, name: "Laptop", price: 50000 },
            { id: 2, name: "Keyboard", price: 1500 },
            { id: 3, name: "Mouse", price: 800 }
        ]
    });
});
```

`requestCount` is only a lab/debug counter. It resets when Node restarts
and is not a production metric.

### 7.2 Create cache directory

``` bash
sudo mkdir -p /var/cache/nginx/products
sudo chown -R www-data:www-data /var/cache/nginx/products
```

Nginx worker user must be able to write there. If your worker uses a
different account, use the correct owner/permissions.

### 7.3 Define zone in `/etc/nginx/nginx.conf`

Inside `http {}` and outside `server {}`:

``` nginx
proxy_cache_path /var/cache/nginx/products
    levels=1:2
    keys_zone=products_cache:10m
    max_size=100m
    inactive=60m
    use_temp_path=off;
```

### 7.4 Site config `/etc/nginx/sites-available/logging-lab`

``` nginx
server {
    listen 8085;
    listen [::]:8085;
    server_name localhost;

    access_log /var/log/nginx/logging-lab-access.log;
    error_log /var/log/nginx/logging-lab-error.log warn;

    location /api/products {
        proxy_pass http://127.0.0.1:6000;

        proxy_cache products_cache;
        proxy_cache_key "$scheme$request_method$host$request_uri";
        proxy_cache_valid 200 30s;

        proxy_cache_bypass $arg_nocache;
        proxy_no_cache $arg_nocache;

        add_header X-Cache-Status $upstream_cache_status always;
    }

    location / {
        proxy_pass http://127.0.0.1:6000;

        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

**Logging note:** Above uses default access-log format. If using custom
`log_format`, define it inside `http {}` and reference it in
`access_log`.

### 7.5 Validate and reload

``` bash
sudo nginx -t
```

Only if successful:

``` bash
sudo service nginx reload
```

Check backend direct:

``` bash
curl -i http://localhost:6000/api/products
```

Check through Nginx:

``` bash
curl -i http://localhost:8085/api/products
```

## 8. Cache Statuses

  -----------------------------------------------------------------------
  Status                  Meaning                 What happened
  ----------------------- ----------------------- -----------------------
  `MISS`                  No usable cache entry   Nginx fetched upstream

  `HIT`                   Valid cached response   Returned cache

  `EXPIRED`               Existing entry expired  Nginx refreshed from
                                                  upstream

  `BYPASS`                Cache lookup            Request went upstream
                          intentionally skipped   

  `STALE`                 Stale response served   Often used during
                          under configured stale  upstream issues/update
                          rules                   

  `UPDATING`              Cache update is in      Depends on stale
                          progress and stale      configuration
                          response may be served  

  `REVALIDATED`           Cached response was     Conditional validation
                          validated with upstream succeeded
  -----------------------------------------------------------------------

Observed in your lab:

``` text
First request       -> MISS
Second request      -> HIT
After 30 seconds    -> EXPIRED
?nocache=1          -> BYPASS
```

Test commands:

``` bash
# First request (usually MISS if no valid entry)
curl -i http://localhost:8085/api/products

# Repeat within 30 seconds (HIT)
curl -i http://localhost:8085/api/products

# Wait >30 seconds, then request (EXPIRED if an old entry exists)
curl -i http://localhost:8085/api/products

# Skip cache read and cache write
curl -i "http://localhost:8085/api/products?nocache=1"
```

On normal HIT, `requestCount` should remain unchanged. On
MISS/EXPIRED/BYPASS, backend is generally contacted, so it increments.

**Caution:** `MISS` does not guarantee storage. Response may be
ineligible because of status, headers, cookies, or other cache rules.

## 9. Cache Key

A cache key decides which requests share a cached response.

``` nginx
proxy_cache_key "$scheme$request_method$host$request_uri";
```

  Request                                Different key?
  -------------------------------------- ----------------
  `/api/products?page=1`                 Yes
  `/api/products?page=2`                 Yes
  `/api/products?category=books`         Yes
  `/api/products?category=electronics`   Yes

Design rules: - Include all request dimensions that change the
response. - Avoid irrelevant parameters that create needless cache
entries. - Never include secrets/raw auth tokens casually. - Ensure
tenant, language, currency or other variants are isolated when they
affect output. - A bad key can serve the wrong response to a user.

## 10. TTL and Expiration

`proxy_cache_valid 200 30s;` means a 200 response is considered fresh
for 30 seconds.

``` mermaid
sequenceDiagram
    participant C as Client
    participant N as Nginx
    participant B as Backend
    C->>N: Request 1
    N->>B: MISS: fetch upstream
    B-->>N: Fresh response
    N-->>C: Response (MISS)
    Note over N: Fresh for 30 seconds
    C->>N: Request 2 within TTL
    N-->>C: Cached response (HIT)
    Note over N: TTL expires
    C->>N: Request 3
    N->>B: Fetch fresh response
    B-->>N: Updated response
    N-->>C: Response (EXPIRED)
```

Example starting TTLs (not universal rules):

  --------------------------------------------------------------------------
  Data                                   Example TTL Consideration
  --------------------- ---------------------------- -----------------------
  Public product list                    30--300 sec Changes occasionally

  Public categories                        5--30 min Usually changes less

  Inventory/stock            Very short or no shared Correctness matters
                                               cache 

  User profile               Usually no shared cache Private/user-specific

  Versioned static                          Long TTL Filename changes on
  asset                                              update
  --------------------------------------------------------------------------

## 11. Bypass vs No Cache

These directives are different:

-   `proxy_cache_bypass`: do not **read** existing cache.
-   `proxy_no_cache`: do not **write** this upstream response into
    cache.

Pair them:

``` nginx
proxy_cache_bypass $arg_nocache;
proxy_no_cache $arg_nocache;
```

Test:

``` bash
curl -i "http://localhost:8085/api/products?nocache=1"
```

Expected:

``` http
X-Cache-Status: BYPASS
```

In your lab `requestCount` increased because backend was called. Since
`$request_uri` includes query string, `?nocache=1` is also a different
key; bypass directives explicitly prevent cache lookup and storage for
that request.

## 12. Cache Invalidation

**Cache invalidation** means making old cached data unusable or removing
it so new data can be fetched.

Example: - Product price was ₹50,000. - Nginx cached the response. -
Admin changes price to ₹45,000. - Cache still contains old response. -
Users may see old price until refresh/invalidation.

### Strategy A: TTL

``` nginx
proxy_cache_valid 200 30s;
```

Simple, but stale response can remain available until TTL ends.

### Strategy B: Versioned cache key

``` nginx
proxy_cache_key "$scheme$request_method$host$request_uri:v2";
```

Changing version (`v1` to `v2`) makes requests use a new key namespace.
Old files can remain until cleanup.

### Strategy C: Purge mechanism

Some Nginx editions/modules support targeted cache purge. Do **not**
assume a standard open-source Nginx install has a built-in HTTP PURGE
endpoint.

Before adding purge: - Verify installed Nginx build/module supports
it. - Restrict purge access to trusted internal/admin callers. - Never
expose unrestricted public purge. - Follow the exact module syntax for
your build.

### Strategy D: Clear cache directory (lab only)

Carefully stop Nginx, clear the exact cache directory, then start it:

``` bash
sudo service nginx stop
sudo rm -rf /var/cache/nginx/products/*
sudo service nginx start
```

Verify the path before deletion. Never run broad `rm -rf` on an
uncertain directory. This is disruptive and not a normal production
invalidation strategy.

  Strategy          Benefit            Trade-off
  ----------------- ------------------ ---------------------------
  TTL               Simple             Stale window until expiry
  Versioned key     Easy bulk switch   Old files need cleanup
  Purge module      Targeted           Build/security complexity
  Manual deletion   Useful in lab      Disruptive/risky

## 13. HTTP Cache Headers

Backend response headers can influence Nginx proxy-cache eligibility and
freshness.

  Header            Purpose
  ----------------- -------------------------------------------
  `Cache-Control`   Cache directives
  `Expires`         Expiration date/time
  `ETag`            Representation validator
  `Last-Modified`   Last modification time
  `Vary`            Response varies based on request headers
  `Set-Cookie`      Sets cookie; can affect cache eligibility

Examples:

``` http
Cache-Control: public, max-age=60
```

Public/shared caching may be allowed for 60 seconds, subject to other
rules.

``` http
Cache-Control: private
```

Response is intended for a private cache, not a shared proxy cache.

``` http
Cache-Control: no-store
```

Do not store this response.

``` http
Cache-Control: no-cache
```

A stored response must be revalidated before reuse; it does not simply
mean "never store".

Inspect headers:

``` bash
curl -I http://localhost:6000/api/products
curl -i http://localhost:8085/api/products
```

Nginx normally respects relevant upstream headers such as
`X-Accel-Expires`, `Expires`, `Cache-Control`, `Set-Cookie`, and `Vary`
when deciding caching behavior. Exact behavior depends on response and
directives. Do not use `proxy_ignore_headers` to ignore
cookie/cache-control protections casually.

## 14. Security: Private Data

**Very important:** Shared cache misconfiguration can leak one user's
response to another.

Scenario: - User A requests `/api/profile`. - Nginx caches User A's
private response. - User B requests same URL. - If cache isolation is
wrong, B could receive A's data.

Safer rules: 1. Do not shared-cache authenticated/private APIs by
default. 2. Avoid caching personal, financial, or sensitive data unless
reviewed carefully. 3. Use appropriate `Cache-Control: private` or
`no-store`. 4. Include all response-changing dimensions in cache design.
5. Never assume URL alone identifies a user's data. 6. Do not casually
ignore `Set-Cookie` or `Cache-Control`. 7. Test with separate
users/sessions before enabling shared caching.

Example: disable cache for private profile route:

``` nginx
location /api/profile {
    proxy_pass http://127.0.0.1:6000;
    proxy_cache_bypass 1;
    proxy_no_cache 1;
}
```

Good candidates (when freshness is acceptable): public products, public
categories, public read-only content.

Risky candidates: profile, orders, cart, account dashboard,
authorization-dependent or tenant-specific data.

## 15. Storage: Memory vs Disk

Nginx proxy cache uses: - **Shared memory zone:** cache keys/metadata. -
**Disk:** cached response bodies/files.

``` text
keys_zone=products_cache:10m
        |
        +--> Shared memory: cache metadata

/var/cache/nginx/products
        |
        +--> Disk: cached response files

max_size=100m
        |
        +--> Approximate disk cache size target
```

### `inactive` vs TTL

-   `proxy_cache_valid 200 30s`: response freshness duration.
-   `inactive=60m`: entry not accessed for 60 minutes becomes eligible
    for removal.

An entry can expire after 30 seconds but remain physically on disk until
cleanup. Expiration and physical deletion are not identical.

## 16. Monitoring and Troubleshooting

### Validate config

``` bash
sudo nginx -t
```

### Reload after successful test

``` bash
sudo service nginx reload
```

### Inspect active config

``` bash
sudo nginx -T
```

### Inspect cache directory

``` bash
sudo ls -lah /var/cache/nginx/products
```

### Follow access/error logs

``` bash
sudo tail -f /var/log/nginx/access.log
sudo tail -f /var/log/nginx/error.log
```

Your lab's custom paths:

``` bash
sudo tail -f /var/log/nginx/logging-lab-access.log
sudo tail -f /var/log/nginx/logging-lab-error.log
```

### Troubleshooting table

  -----------------------------------------------------------------------
  Problem                             Check
  ----------------------------------- -----------------------------------
  `unknown cache zone`                `proxy_cache_path` in active
                                      `http {}`? Zone name matches?

  `mkdir() failed`                    Cache directory exists?

  Permission denied                   Nginx worker user can write?

  No `X-Cache-Status`                 Correct location active?
                                      `add_header` present?

  Always `MISS`                       Cache key changing? Response
                                      eligible? TTL too short?

  Always `BYPASS`                     Bypass condition always non-empty?

  Old data                            TTL, key, invalidation and upstream
                                      headers

  Private-data risk                   Authorization, cookies, key
                                      isolation and cache rules
  -----------------------------------------------------------------------

## 17. Production Best Practices

1.  Cache only endpoints with a clear public/shared caching requirement.
2.  Set TTL based on freshness requirements.
3.  Design cache keys to include every response-changing dimension.
4.  Do not shared-cache private/user-specific data without strong
    isolation.
5.  Consider `proxy_cache_lock` to reduce cache stampedes.
6.  Monitor cache status, backend traffic, disk usage and error rates.
7.  Set `max_size` and `inactive` intentionally.
8.  Keep cache directory permissions limited to the required Nginx
    worker/service account.
9.  Test after every config change.
10. Restrict bypass and purge controls.
11. Use versioned URLs/keys for deployment-driven content changes.
12. Remember caching does not replace DB optimization, rate limiting, or
    application correctness.

Example starting point for a public endpoint:

``` nginx
location /api/public/products {
    proxy_pass http://127.0.0.1:6000;

    proxy_cache products_cache;
    proxy_cache_key "$scheme$request_method$host$request_uri";
    proxy_cache_valid 200 60s;
    proxy_cache_lock on;

    add_header X-Cache-Status $upstream_cache_status always;
}
```

This is not a universal production config. Verify upstream headers,
privacy, query parameters, and freshness needs first.

## 18. Quick Revision

  -----------------------------------------------------------------------
  Concept                             One-line answer
  ----------------------------------- -----------------------------------
  Caching                             Temporary storage of reusable
                                      data/response

  Nginx Proxy Cache                   Caches eligible upstream HTTP
                                      responses

  `proxy_cache_path`                  Defines cache path and
                                      shared-memory zone

  `keys_zone`                         Shared memory for cache metadata

  `max_size`                          Disk cache size target

  `inactive`                          Cleanup eligibility after no access

  `proxy_cache`                       Enables named cache zone

  `proxy_cache_valid`                 Sets response validity

  `proxy_cache_key`                   Identifies cache entry

  `proxy_cache_bypass`                Skips cache read

  `proxy_no_cache`                    Skips cache write

  HIT                                 Cache se response mila

  MISS                                Usable cache response nahi mila

  EXPIRED                             Existing response expire ho gaya

  BYPASS                              Cache intentionally skip hua

  TTL                                 Freshness duration

  Invalidation                        Old cache ko unusable/remove karna

  Cache stampede                      Many requests same missing/expired
                                      key hit backend together
  -----------------------------------------------------------------------

**Memory trick:** - HIT = cache se mila. - MISS = cache mein nahi
mila. - EXPIRED = cache purana ho gaya. - BYPASS = cache intentionally
skip. - TTL = kitni der fresh. - Invalidation = old cache ko
hatao/invalid banao.

## 19. Interview Questions

### Q1. What is caching?

Caching stores reusable data or responses temporarily so repeated
requests can be served faster, reducing backend/database load and
latency.

### Q2. What is Nginx Proxy Cache?

A reverse-proxy feature that stores eligible upstream HTTP responses and
serves them for matching requests.

### Q3. Redis vs Nginx cache?

Redis is usually application-level data caching with app-managed
reads/writes/invalidation. Nginx caches HTTP responses at the
reverse-proxy layer.

### Q4. What is `proxy_cache_path`?

Defines disk cache path and shared-memory metadata zone. It belongs in
`http` context.

### Q5. What is `keys_zone`?

Shared memory used for cache keys/metadata; it is not response-body disk
capacity.

### Q6. `inactive` vs `proxy_cache_valid`?

`proxy_cache_valid` controls freshness. `inactive` controls cleanup
eligibility based on lack of access.

### Q7. `proxy_cache_bypass` vs `proxy_no_cache`?

First skips cache reading; second skips storing the upstream response.

### Q8. What is cache invalidation?

Making stale entries unusable or removing them so updated data can be
served.

### Q9. What is cache stampede?

Many concurrent requests for the same missing/expired key hit backend
together. Cache locking/request coalescing can help.

### Q10. Why avoid shared caching of private APIs?

A cache-key/isolation mistake can expose one user's response to another.

### Q11. Does HIT call the backend?

Normally a valid cache hit is returned without fetching a fresh response
from backend.

### Q12. Does Nginx reload clear cache?

No. Normal reload does not automatically purge cache files.

## 20. Practical Checklist

-   [ ] Understand caching fundamentals and benefits
-   [ ] Understand Cache-Aside vs Nginx Proxy Cache
-   [ ] Understand `proxy_cache_path`
-   [ ] Understand `keys_zone`, `max_size`, `inactive`
-   [ ] Configure `proxy_cache`
-   [ ] Configure `proxy_cache_valid`
-   [ ] Understand `proxy_cache_key`
-   [ ] Test MISS
-   [ ] Test HIT
-   [ ] Test EXPIRED
-   [ ] Test BYPASS
-   [ ] Understand invalidation strategies
-   [ ] Understand HTTP cache headers
-   [ ] Understand private-data caching risks
-   [ ] Know monitoring and troubleshooting commands

**Lab completed:** Node.js backend on port `6000` + Nginx on port
`8085` + Proxy Cache with 30-second TTL.

------------------------------------------------------------------------

## Final Takeaway

Nginx Proxy Cache frequently requested, cacheable HTTP responses ko
store karke backend load aur latency reduce karta hai. Production mein
sabse important points hain: **correct cache key, suitable TTL, safe
invalidation, and never accidentally sharing private user data.**
