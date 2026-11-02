<div align="center">

# 🚀 Nginx Performance Optimization

### Practical Guide · Ubuntu WSL2 · Node.js · Express

**Optimize connections. Compress responses. Buffer traffic. Cache smarter.**

![Nginx](https://img.shields.io/badge/Nginx-Reverse%20Proxy-009639?logo=nginx&logoColor=white)
![Node.js](https://img.shields.io/badge/Backend-Node.js-339933?logo=node.js&logoColor=white)
![Ubuntu](https://img.shields.io/badge/Environment-Ubuntu%20WSL2-E95420?logo=ubuntu&logoColor=white)
![Status](https://img.shields.io/badge/Practical-Verified-success)

</div>

---

## 📌 Overview

Nginx performance optimization means configuring Nginx to use connections and resources efficiently, reduce unnecessary backend work, and deliver responses effectively.

In this practical, Nginx was configured in front of a Node.js/Express API. We worked with:

- Worker processes and connections
- Client and upstream keepalive
- Gzip response compression
- Proxy buffering
- Proxy timeouts
- TCP and file-transfer directives
- Proxy caching

> **Practical environment**
>
> | Component | Value |
> |---|---|
> | Operating system | Ubuntu on WSL2 |
> | Web server | Nginx |
> | Backend | Node.js + Express |
> | Backend address | `127.0.0.1:6000` |
> | Nginx lab address | `localhost:8085` |
> | API endpoint | `/api/products` |
> | Cache validity | 30 seconds for HTTP 200 responses |

---

## 🧭 How the request flows

```mermaid
flowchart TD
    A[Client] --> B[Nginx :8085]
    B --> C{Usable cache entry?}
    C -->|HIT| D[Return cached response]
    C -->|MISS / EXPIRED| E[Node.js / Express :6000]
    E --> F[API response]
    F --> G[Store eligible response in cache]
    G --> H[Return response to client]
```

Nginx acts as the reverse proxy. For a cache hit, it can return the stored response without calling the Express route again.

---

## 1. ⚙️ Worker processes & connections

### Worker processes

```nginx
worker_processes auto;
```

`auto` asks Nginx to determine the worker-process count based on available CPU cores.

### Worker connections

```nginx
events {
    worker_connections 1024;
}
```

Each worker can handle up to 1024 connections, subject to operating-system limits and the connections needed by the configuration.

**Remember:** `worker_processes × worker_connections` is not a guaranteed number of client requests. A proxied request can use both a client-side and an upstream connection.

---

## 2. 🔗 Keepalive connections

Keepalive allows HTTP connections to be reused instead of repeatedly establishing new ones.

### Client-side keepalive

```nginx
keepalive_timeout 65;
keepalive_requests 1000;
```

| Directive | Meaning |
|---|---|
| `keepalive_timeout` | How long an idle client connection can remain open |
| `keepalive_requests` | Maximum requests served through one keepalive connection |

### Upstream keepalive

Inside the `http {}` block:

```nginx
upstream node_backend {
    server 127.0.0.1:6000;
    keepalive 16;
}
```

Inside each relevant proxied `location`:

```nginx
proxy_pass http://node_backend;
proxy_http_version 1.1;
proxy_set_header Connection "";
```

`keepalive 16` keeps a cache of up to 16 **idle** upstream connections per worker. It is not a limit on all active connections.

**Why use it?**

- Reduces repeated TCP connection setup.
- Reuses connections between Nginx and the Node.js backend.
- Can reduce connection overhead under repeated traffic.

---

## 3. 🗜️ Gzip compression

Gzip can compress eligible responses before Nginx sends them to clients.

```nginx
gzip on;
gzip_vary on;
gzip_min_length 1024;
gzip_comp_level 5;

gzip_types
    text/plain
    text/css
    application/json
    application/javascript
    application/xml;
```

| Directive | Purpose |
|---|---|
| `gzip on` | Enables gzip compression |
| `gzip_vary on` | Adds `Vary: Accept-Encoding` |
| `gzip_min_length 1024` | Sets the minimum response size |
| `gzip_comp_level 5` | Sets compression level |
| `gzip_types` | Lists additional MIME types eligible for compression |

**Example only:** A compressible 100 KB response might become much smaller after gzip. The actual result depends on the content.

> **Practical note:** Our products API response was 203 bytes, below the configured 1024-byte minimum. Gzip was configured, but compression was **not verified** on that small API response.

---

## 4. 📦 Proxy buffering

Proxy buffering lets Nginx read data from the upstream server into buffers before sending it to the client.

```nginx
proxy_buffering on;
proxy_buffer_size 16k;
proxy_buffers 8 16k;
proxy_request_buffering on;
```

| Directive | Purpose |
|---|---|
| `proxy_buffering on` | Enables buffering of the upstream response |
| `proxy_buffer_size 16k` | Sets the buffer for the initial response portion, including headers |
| `proxy_buffers 8 16k` | Configures additional buffers for response data |
| `proxy_request_buffering on` | Buffers the client request body before forwarding it upstream |

Buffering can help Nginx manage slow clients and separate upstream response handling from client download speed. Its best settings depend on response sizes and traffic patterns.

---

## 5. ⏱️ Proxy timeouts

```nginx
proxy_connect_timeout 5s;
proxy_send_timeout 60s;
proxy_read_timeout 60s;
```

| Directive | Meaning |
|---|---|
| `proxy_connect_timeout` | Time allowed to establish the upstream connection |
| `proxy_send_timeout` | Timeout between successive writes to the upstream |
| `proxy_read_timeout` | Timeout between successive reads from the upstream |

Timeouts help Nginx handle unresponsive upstream connections. They are not total request-duration limits; send/read timeouts generally apply between successive operations.

---

## 6. 🌐 TCP & file-transfer optimization

```nginx
sendfile on;
tcp_nopush on;
tcp_nodelay on;
```

| Directive | What it does |
|---|---|
| `sendfile on` | Uses the operating system's `sendfile()` mechanism for efficient file transfers |
| `tcp_nopush on` | Helps send response headers and file data efficiently when `sendfile` is used |
| `tcp_nodelay on` | Disables Nagle's algorithm on applicable connections to avoid delaying small packets |

These directives tune file transfer and TCP behavior. Their real-world impact depends on workload and environment.

---

## 7. 🧠 Proxy caching

Proxy caching stores eligible upstream responses so that later requests can be served by Nginx without repeating the backend work.

### Step A — Define the cache zone

Place this inside `http {}` in `/etc/nginx/nginx.conf`:

```nginx
proxy_cache_path /var/cache/nginx/products
    levels=1:2
    keys_zone=products_cache:10m
    max_size=100m
    inactive=60m
    use_temp_path=off;
```

| Setting | Meaning |
|---|---|
| `proxy_cache_path` | Cache storage location |
| `levels=1:2` | Cache directory layout |
| `keys_zone=products_cache:10m` | Shared-memory zone for cache keys and metadata |
| `max_size=100m` | Target maximum cache size |
| `inactive=60m` | Removes entries not accessed for this period |
| `use_temp_path=off` | Uses the cache directory for temporary cache files |

### Step B — Enable caching for the API

Inside the relevant server block:

```nginx
location /api/products {
    proxy_pass http://node_backend;

    proxy_http_version 1.1;
    proxy_set_header Connection "";

    proxy_cache products_cache;
    proxy_cache_key "$scheme$request_method$host$request_uri";
    proxy_cache_valid 200 30s;

    proxy_cache_bypass $arg_nocache;
    proxy_no_cache $arg_nocache;

    add_header X-Cache-Status $upstream_cache_status always;
}
```

This configuration caches HTTP 200 responses for 30 seconds. The `nocache` query argument bypasses cache lookup and prevents the response from being stored when it is non-empty.

### Cache status reference

| Status | Meaning |
|---|---|
| `MISS` | No usable cached response was found |
| `HIT` | Response was served from cache |
| `EXPIRED` | The cached response had expired; Nginx fetched a fresh response |
| `BYPASS` | Cache lookup was bypassed |
| `STALE` | An expired response was served under an applicable stale-cache rule |

### Cache decision flow

```mermaid
flowchart TD
    A[Request: /api/products] --> B[Nginx checks cache]
    B --> C{Fresh cached response?}
    C -->|Yes| D[HIT: return cached response]
    C -->|No| E[MISS or EXPIRED]
    E --> F[Call Node.js API]
    F --> G[Receive eligible response]
    G --> H[Store response in cache]
    H --> I[Return response]
```

**Why caching helps**

- Avoids repeating eligible backend work.
- Can reduce API response latency.
- Reduces repeated load on the application and database.
- Makes better use of backend resources.

---

## 8. 🧩 Practical architecture

```mermaid
flowchart LR
    U[Client] -->|HTTP request| N[Nginx :8085]
    N -->|Cache HIT| C[(Nginx cache)]
    N -->|MISS / EXPIRED| B[Express API :6000]
    B --> R[JSON response]
    R --> N
    N --> U
```

**Request path:** Client → Nginx → cache check → Node.js backend when needed → response.

---

## 9. 🧪 Practical implementation & verification

### Step 1 — Test Nginx configuration

```bash
sudo nginx -t
```

Expected successful output:

```text
nginx: the configuration file /etc/nginx/nginx.conf syntax is ok
nginx: configuration file /etc/nginx/nginx.conf test is successful
```

### Step 2 — Reload Nginx

Only after the configuration test succeeds:

```bash
sudo service nginx reload
```

### Step 3 — Start the Node.js backend

From the backend project directory:

```bash
node server.js
```

Observed startup message:

```text
Backend running on http://localhost:6000
```

Keep this terminal running while testing Nginx.

### Step 4 — Verify that the backend is listening

```bash
sudo ss -ltnp | grep :6000
```

The practical showed a Node.js process listening on port `6000`.

### Step 5 — Test the backend directly

```bash
curl -i http://localhost:6000/api/products
```

Observed result:

```text
HTTP/1.1 200 OK
Content-Type: application/json; charset=utf-8
```

### Step 6 — Test through Nginx

```bash
curl -i http://localhost:8085/api/products
```

Observed result:

```text
HTTP/1.1 200 OK
Server: nginx
X-Cache-Status: ...
```

This verified that Nginx successfully proxied the request to Express.

### Step 7 — Verify cache behavior

Run the same command twice, within the 30-second cache validity window:

```bash
curl -i http://localhost:8085/api/products
```

Observed behavior:

| Request | Observed cache status | Meaning |
|---|---|---|
| First request in the final test | `EXPIRED` | An older entry had expired; Nginx fetched a fresh response |
| Immediate second request | `HIT` | Nginx served the newly cached response |

The Express response included:

```json
{
  "success": true,
  "message": "Products fetched successfully",
  "requestCount": 3
}
```

The next cached response still showed `requestCount: 3`. This confirmed that the second request was served from cache and did not execute the backend route again.

### Practical verification summary

| Check | Result |
|---|---|
| `nginx -t` | ✅ Successful |
| Nginx reload | ✅ Successful |
| Node.js listening on port 6000 | ✅ Verified |
| Direct backend API | ✅ HTTP 200 |
| Nginx reverse proxy | ✅ HTTP 200 |
| Cache refresh after expiry | ✅ Observed |
| Cache HIT | ✅ Verified |
| Gzip compression | ⚙️ Configured; not output-tested |
| Load / latency benchmark | ⏳ Not performed |

> **Accuracy note:** We verified configuration validity, reverse-proxy functionality and cache HIT behavior. We did not run a formal load test or before/after latency benchmark, so no measured performance-improvement percentage is claimed.

---

## 10. ⚖️ Performance optimization vs scalability

| Performance optimization | Scalability |
|---|---|
| Makes the current system more efficient | Helps the system handle increasing workload |
| Focuses on latency and resource utilization | Focuses on capacity as demand grows |
| Examples: caching, compression, buffering | Examples: load balancing, horizontal scaling |

**Example:** Gzip reduces transferred data, caching avoids repeated backend work, and load balancing distributes traffic across backend servers.

---

## 11. 💬 Interview questions

**Q1. What is Nginx performance optimization?**  
Configuring Nginx to handle traffic efficiently, use resources effectively and reduce unnecessary backend work.

**Q2. What are worker processes?**  
Nginx processes that handle client connections and requests.

**Q3. What is keepalive?**  
A mechanism that allows an HTTP connection to be reused for multiple requests.

**Q4. What is Gzip compression?**  
Compression of eligible HTTP response bodies to reduce the amount of data transferred.

**Q5. What is proxy buffering?**  
Buffering of upstream responses by Nginx before they are sent to clients.

**Q6. What is proxy caching?**  
Storing eligible upstream responses so later requests can be served without calling the backend again.

**Q7. What is the difference between cache MISS and HIT?**  
`MISS` means no usable cached response was found; `HIT` means the response was served from cache.

**Q8. What does `proxy_read_timeout` control?**  
The maximum time between successive read operations from the upstream server.

**Q9. How can Nginx reduce backend workload?**  
By serving eligible cached responses, reusing upstream connections and efficiently managing traffic.

**Q10. What is the difference between Nginx and Kubernetes?**  
Nginx is commonly used as a web server and reverse proxy. Kubernetes orchestrates containers, deployments, scaling and application availability.

---

## 12. ✅ Final checklist

- [x] Worker processes and connections configured
- [x] Client and upstream keepalive configured
- [x] Gzip compression configured
- [x] Proxy buffering configured
- [x] Proxy timeouts configured
- [x] TCP and file-transfer directives configured
- [x] Proxy cache configured
- [x] Nginx configuration test passed
- [x] Reverse proxy returned HTTP 200
- [x] Cache HIT verified using response headers
- [ ] Gzip output verified on a sufficiently large response
- [ ] Load testing and before/after benchmarks

---

<div align="center">

## 🎯 Final Takeaway

**Nginx Performance Optimization = Efficient connections + smaller responses + smart buffering + fewer repeated backend requests.**

Practical status: **Core configuration and cache behavior verified.**

Keep learning. Keep building. 🚀

</div>
