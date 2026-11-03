::: {align="center"}
# 🚦 Nginx Load Balancing --- Complete Guide

### Easy Hinglish + English • Colorful Diagrams • Practical Lab • Load Testing

![Nginx](https://img.shields.io/badge/Nginx-Reverse%20Proxy-009639?style=for-the-badge&logo=nginx&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-Backend-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Level](https://img.shields.io/badge/Level-Beginner%20to%20Intermediate-2563EB?style=for-the-badge)

**Goal:** Understand how Nginx distributes requests across multiple
backend servers, handles failures, and how we test performance.
:::

------------------------------------------------------------------------

## 📚 Table of Contents

-   [1. Load Balancing kya hai?](#1-load-balancing-kya-hai)
-   [2. Without vs With Load Balancer](#2-without-vs-with-load-balancer)
-   [3. Our Practical Architecture](#3-our-practical-architecture)
-   [4. Nginx Configuration Explained](#4-nginx-configuration-explained)
-   [5. Load Balancing Algorithms](#5-load-balancing-algorithms)
-   [6. Reverse Proxy vs Load
    Balancer](#6-reverse-proxy-vs-load-balancer)
-   [7. Health Checks and Failure
    Handling](#7-health-checks-and-failure-handling)
-   [8. Practical Lab](#8-practical-lab)
-   [9. Load Testing with Autocannon](#9-load-testing-with-autocannon)
-   [10. Metrics Explained](#10-metrics-explained)
-   [11. Troubleshooting](#11-troubleshooting)
-   [12. Production Best Practices](#12-production-best-practices)
-   [13. Quick Revision](#13-quick-revision)
-   [14. Interview Questions](#14-interview-questions)

------------------------------------------------------------------------

## 1. Load Balancing kya hai?

**Simple definition:** Load balancing ek technique hai jisme incoming
client requests ko multiple backend servers ke beech distribute kiya
jaata hai.

**Easy example:** College mein 3 fee counters hain. Agar saare students
ek hi counter par jaayenge, line lambi hogi. Students ko 3 counters mein
distribute karne se waiting time kam ho sakta hai. Load balancer traffic
ke saath similar kaam karta hai.

### Why use it?

-   **Scalability:** More backend instances add kar sakte hain.
-   **Availability:** Ek backend fail ho, to configuration ke according
    remaining healthy backends traffic handle kar sakte hain.
-   **Performance:** Ek server par concentrated load kam ho sakta hai.
-   **Flexibility:** Backend instances ko independently update/replace
    karna easier ho sakta hai.

> Load balancing automatically har app ko faster nahi banata. Database,
> external APIs, shared resources, ya application code bottleneck ho
> sakte hain.

------------------------------------------------------------------------

## 2. Without vs With Load Balancer

### ❌ Without load balancing

``` mermaid
flowchart TD
    U[🧑‍💻 Many Users] --> B[🟠 Single Backend :5001]
    B --> DB[(🗄️ Database)]
    classDef users fill:#DBEAFE,stroke:#2563EB,color:#172554,stroke-width:2px
    classDef backend fill:#FEE2E2,stroke:#DC2626,color:#7F1D1D,stroke-width:2px
    classDef database fill:#EDE9FE,stroke:#7C3AED,color:#3B0764,stroke-width:2px
    class U users
    class B backend
    class DB database
```

-   Saari requests ek hi backend ko milti hain.
-   High traffic par server bottleneck ban sakta hai.
-   Single backend fail hone par service unavailable ho sakti hai.

### ✅ With Nginx load balancing

``` mermaid
flowchart TD
    U[🧑‍💻 Users] --> N[🟢 Nginx :8082]
    N --> B1[🔵 Backend 1 :5001]
    N --> B2[🟣 Backend 2 :5002]
    N --> B3[🟠 Backend 3 :5003]
    B1 --> DB[(🗄️ Shared Database)]
    B2 --> DB
    B3 --> DB
    classDef users fill:#DBEAFE,stroke:#2563EB,color:#172554,stroke-width:2px
    classDef nginx fill:#DCFCE7,stroke:#16A34A,color:#14532D,stroke-width:2px
    classDef backend fill:#F3E8FF,stroke:#9333EA,color:#581C87,stroke-width:2px
    classDef database fill:#FEF3C7,stroke:#D97706,color:#78350F,stroke-width:2px
    class U users
    class N nginx
    class B1,B2,B3 backend
    class DB database
```

**Request flow:**

1.  Client `localhost:8082` par request bhejta hai.
2.  Nginx request receive karta hai.
3.  Nginx upstream configuration ke according backend select karta hai.
4.  Backend response deta hai.
5.  Nginx response client ko return karta hai.

Client ko backend ports directly access karne ki zaroorat nahi hoti.

------------------------------------------------------------------------

## 3. Our Practical Architecture

Humne Ubuntu on WSL mein ye lab banaya:

``` mermaid
flowchart LR
    C[💻 Browser / Autocannon] -->|HTTP :8082| N[🟢 Nginx]
    N --> U[Upstream: backend_servers]
    U --> B1[Node.js :5001]
    U --> B2[Node.js :5002]
    U --> B3[Node.js :5003]
    classDef client fill:#DBEAFE,stroke:#2563EB,color:#172554,stroke-width:2px
    classDef proxy fill:#DCFCE7,stroke:#16A34A,color:#14532D,stroke-width:2px
    classDef upstream fill:#FEF3C7,stroke:#D97706,color:#78350F,stroke-width:2px
    classDef backend fill:#F3E8FF,stroke:#9333EA,color:#581C87,stroke-width:2px
    class C client
    class N proxy
    class U upstream
    class B1,B2,B3 backend
```

  Component                    Role
  ---------------------------- --------------------------------
  Browser / Autocannon         Client requests send karta hai
  Nginx `:8082`                Reverse proxy + load balancer
  `upstream backend_servers`   Backend group define karta hai
  Node.js `:5001`              Backend instance 1
  Node.js `:5002`              Backend instance 2
  Node.js `:5003`              Backend instance 3

**Important:** Load-balancing test ke liye
`http://localhost:8082/health` hit karo. Direct `5001` par request
bhejne se Nginx bypass ho jaata hai.

------------------------------------------------------------------------

## 4. Nginx Configuration Explained

Config file: `/etc/nginx/sites-available/load-balancer`

``` nginx
upstream backend_servers {
    least_conn;
    server 127.0.0.1:5001;
    server 127.0.0.1:5002;
    server 127.0.0.1:5003;
}

server {
    listen 8082;
    listen [::]:8082;
    server_name localhost;

    location / {
        proxy_pass http://backend_servers;

        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

### Line-by-line

-   **`upstream backend_servers`**: Backend servers ka group define
    karta hai. Group name aap choose kar sakte ho.
-   **`least_conn;`**: Available backends mein se fewer active
    connections wale backend ko prefer karta hai. Ye CPU ya actual
    response time measure nahi karta.
-   **`server 127.0.0.1:5001;`**: Backend ka address aur port define
    karta hai.
-   **`listen 8082;`**: Nginx incoming HTTP requests ko port `8082` par
    accept karta hai.
-   **`location /`**: Root path aur uske andar aane wale requests ke
    rules define karta hai.
-   **`proxy_pass http://backend_servers;`**: Request ko selected
    upstream backend tak forward karta hai.

### Forwarded headers

  -----------------------------------------------------------------------
  Header                              Purpose
  ----------------------------------- -----------------------------------
  `Host`                              Original host information preserve
                                      karta hai

  `X-Real-IP`                         Client IP backend ko pass karta hai

  `X-Forwarded-For`                   Proxy chain mein client IP
                                      information add karta hai

  `X-Forwarded-Proto`                 Original scheme, such as
                                      HTTP/HTTPS, batata hai
  -----------------------------------------------------------------------

> Security: Forwarded headers ko blindly trust mat karo. Production mein
> application ko sirf trusted proxies ke headers trust karne chahiye.

### Config test and reload

``` bash
sudo nginx -t
sudo service nginx reload
```

`nginx -t` config syntax check karta hai. Test successful ho tab reload
karo.

------------------------------------------------------------------------

## 5. Load Balancing Algorithms

### 5.1 Round Robin --- default behavior

``` nginx
upstream backend_servers {
    server 127.0.0.1:5001;
    server 127.0.0.1:5002;
    server 127.0.0.1:5003;
}
```

Requests generally servers ke beech turn-by-turn distribute hoti hain.

``` mermaid
flowchart TD
    R[Incoming requests] --> A[Request 1]
    R --> B[Request 2]
    R --> C[Request 3]
    A --> S1[Backend 1]
    B --> S2[Backend 2]
    C --> S3[Backend 3]
    classDef req fill:#DBEAFE,stroke:#2563EB,color:#172554
    classDef srv fill:#DCFCE7,stroke:#16A34A,color:#14532D
    class R,A,B,C req
    class S1,S2,S3 srv
```

**Use when:** Backend instances ki capacity similar ho aur simple
distribution chahiye.

### 5.2 Least Connections

``` nginx
upstream backend_servers {
    least_conn;
    server 127.0.0.1:5001;
    server 127.0.0.1:5002;
    server 127.0.0.1:5003;
}
```

Nginx fewer active connections wale backend ko prefer karta hai.

**Use when:** Requests ki duration different ho, jaise slow APIs ya
long-running requests.

**Remember:** Least connections ka matlab least CPU usage ya fastest
response nahi hai.

### 5.3 Weighted Round Robin

``` nginx
upstream backend_servers {
    server 127.0.0.1:5001 weight=3;
    server 127.0.0.1:5002 weight=2;
    server 127.0.0.1:5003 weight=1;
}
```

Higher weight wale server ko proportionally more requests mil sakti
hain. Example ratio `3:2:1` hai, assuming all servers available and
normal conditions.

**Use when:** Servers ki capacity different ho.

### 5.4 IP Hash

``` nginx
upstream backend_servers {
    ip_hash;
    server 127.0.0.1:5001;
    server 127.0.0.1:5002;
    server 127.0.0.1:5003;
}
```

Client IP ke basis par backend mapping ki koshish karta hai.

**Use when:** Specific scenario mein session affinity useful ho.

**Caveats:** - Ye shared session storage ka replacement nahi hai. -
NAT/proxy ke peeche multiple users same IP share kar sakte hain. -
Backend membership change hone par mapping change ho sakti hai. -
Distributed apps mein Redis/database-backed sessions often more robust
hote hain.

  Algorithm           Selection basis      Typical use
  ------------------- -------------------- ------------------------------------
  Round Robin         Turn-by-turn         Similar backends
  Least Connections   Active connections   Request durations vary
  Weighted            Configured weights   Different server capacity
  IP Hash             Client IP hash       Limited session-affinity use cases

------------------------------------------------------------------------

## 6. Reverse Proxy vs Load Balancer

**Reverse proxy:** Client request receive karke backend ko forward karta
hai. TLS termination, routing, headers, caching jaise tasks bhi handle
kar sakta hai.

**Load balancer:** Multiple backend instances ke beech traffic
distribute karta hai.

``` mermaid
flowchart LR
    C[Client] --> N[Nginx Reverse Proxy]
    N -->|Select backend| A[Backend A]
    N -->|Select backend| B[Backend B]
    classDef client fill:#DBEAFE,stroke:#2563EB,color:#172554
    classDef proxy fill:#DCFCE7,stroke:#16A34A,color:#14532D
    classDef backend fill:#F3E8FF,stroke:#9333EA,color:#581C87
    class C client
    class N proxy
    class A,B backend
```

Nginx reverse proxy bhi ho sakta hai aur multiple upstream servers
configure hone par load balancer bhi.

------------------------------------------------------------------------

## 7. Health Checks and Failure Handling

### Health endpoints

Hamare app mein ye endpoints hain:

-   `GET /health`: Basic health response.
-   `GET /health/live`: App process alive hone ka signal dene ke liye.
-   `GET /health/ready`: App requests accept karne ke liye ready hai ya
    nahi, ye indicate karne ke liye.

Production mein in routes ko actual status represent karna chahiye. Sirf
hard-coded `200 OK` dena meaningful health check nahi hota.

### Passive failure handling

Nginx Open Source real requests ke results se backend failures observe
karta hai. `max_fails` aur `fail_timeout` jaise parameters failure
handling behavior ko control karte hain.

``` nginx
upstream backend_servers {
    least_conn;
    server 127.0.0.1:5001 max_fails=3 fail_timeout=10s;
    server 127.0.0.1:5002 max_fails=3 fail_timeout=10s;
    server 127.0.0.1:5003 max_fails=3 fail_timeout=10s;
}
```

-   `max_fails=3`: Configured failure threshold.
-   `fail_timeout=10s`: Failure tracking window aur temporary
    unavailability se related interval.

Exact behavior failure type, request method, upstream config aur Nginx
version par depend karta hai.

### Passive vs Active health checks

  -----------------------------------------------------------------------
  Passive                             Active
  ----------------------------------- -----------------------------------
  Real requests ke outcomes observe   Separate health probes bhejta hai
  karta hai                           

  Nginx Open Source mein basic        Native active health checks Nginx
  passive failure handling available  Plus mein available hain
  hai                                 

  Real request failure detect hone se Probes ke through health status
  pehle affect ho sakti hai           proactively check ho sakta hai
  -----------------------------------------------------------------------

**Important:** `/health` endpoint exist karna automatically ye mean nahi
karta ki Nginx us endpoint ko actively probe kar raha hai.

### Failure test

1.  Teenon backends start karo.
2.  `http://localhost:8082/health` check karo.
3.  Lab mein ek backend, e.g. `5002`, stop karo.
4.  Nginx ke through multiple requests bhejo.
5.  Check karo remaining backends responses de rahe hain ya nahi.
6.  Backend restart karke recovery test karo.

Ye experiment sirf local lab mein karo; production mein
permission/maintenance plan ke bina backend stop mat karo.

------------------------------------------------------------------------

## 8. Practical Lab

### Step 1: Project directory

``` bash
cd ~/nginx-load-balancing
```

### Step 2: Three backend instances

Ubuntu/WSL ke separate terminals mein:

``` bash
PORT=5001 node server.js
```

``` bash
PORT=5002 node server.js
```

``` bash
PORT=5003 node server.js
```

Ye commands tab kaam karengi jab `server.js` `PORT` environment variable
read karta ho.

### Step 3: Direct backend checks

``` bash
curl http://localhost:5001/health
curl http://localhost:5002/health
curl http://localhost:5003/health
```

Isse har Node.js instance ko individually test karte hain.

### Step 4: Nginx entry point check

``` bash
curl http://localhost:8082/health
```

Repeated requests:

``` bash
for i in {1..10}; do
  curl -s http://localhost:8082/
  echo
done
```

Agar `/` response backend port show karta hai, output se routing observe
kar sakte ho. Agar nahi, app mein backend-identifying endpoint use karo.

### Step 5: Nginx status

``` bash
sudo nginx -t
sudo service nginx status
sudo ss -ltnp | grep 8082
```

------------------------------------------------------------------------

## 9. Load Testing with Autocannon

**Load testing** controlled traffic generate karke throughput, latency
aur errors observe karna hai.

Autocannon Node.js ka HTTP load-testing tool hai.

### Command

``` bash
npx autocannon -c 50 -d 15 http://localhost:8082/health
```

  Option    Meaning
  --------- ------------------------------------------
  `-c 50`   50 concurrent connections
  `-d 15`   15-second test duration
  URL       Target endpoint; yahan Nginx entry point

Concurrency exact human users ki count ke equal nahi hoti.

### Tests used in our lab

``` bash
npx autocannon -c 20 -d 10 http://localhost:8082/health
npx autocannon -c 50 -d 10 http://localhost:8082/health
npx autocannon -c 100 -d 15 http://localhost:8082/health
```

In tests se different concurrency levels par throughput aur latency
compare ki.

### Save JSON output

``` bash
npx autocannon -c 50 -d 15 --json http://localhost:8082/health > load-test.json
```

Selected values inspect karo:

``` bash
node -e '
const r = require("./load-test.json");
console.log("Requests/sec:", r.requests?.average);
console.log("Latency:", JSON.stringify(r.latency, null, 2));
console.log("2xx responses:", r["2xx"]);
console.log("Errors:", r.errors);
console.log("Timeouts:", r.timeouts);
'
```

Agar koi field `undefined` ho, JSON structure inspect karo; missing
field ko zero assume mat karo.

### Metrics

-   **RPS (requests/sec):** Average completed requests per second.
-   **Latency:** Request ka response aane ka time.
-   **p50:** Median latency.
-   **p95:** 95% measured requests is latency ya usse kam mein complete
    hui.
-   **p99:** 99% measured requests is latency ya usse kam mein complete
    hui.
-   **Errors:** Request errors reported by the tool.
-   **Timeouts:** Requests that timed out.

``` mermaid
flowchart TD
    A[All measured request latencies] --> B[p50: median]
    A --> C[p95: tail latency]
    A --> D[p99: slower tail]
    classDef all fill:#DBEAFE,stroke:#2563EB,color:#172554,stroke-width:2px
    classDef mid fill:#DCFCE7,stroke:#16A34A,color:#14532D,stroke-width:2px
    classDef tail fill:#FEF3C7,stroke:#D97706,color:#78350F,stroke-width:2px
    class A all
    class B mid
    class C,D tail
```

### Our observed final test

One 15-second test with 50 concurrent connections:

  Metric                     Result
  ---------------------- ----------
  Average requests/sec      3,278.2
  Average latency          14.75 ms
  p99 latency                 29 ms
  p99.9 latency               68 ms
  2xx responses              49,164
  Errors                          0
  Timeouts                        0

**p95 note:** The Autocannon JSON we inspected had `p90 = 19 ms` and
`p97.5 = 25 ms`, but no exact `p95` field. A value around 23 ms is only
an estimate, not a directly measured p95.

### What did the tests teach us?

-   Throughput improved from 20 to 50 concurrent connections.
-   At 100 concurrency, latency increased and throughput was lower than
    the 50-concurrency run.
-   This can indicate saturation or test-environment effects, but the
    exact bottleneck was not confirmed.
-   These were local WSL tests against a lightweight `/health`
    endpoint---not a production capacity guarantee.

### Types of load tests

-   **Load test:** Expected traffic level par behavior check karna.
-   **Stress test:** Capacity limit ke paas push karke
    degradation/failure observe karna.
-   **Spike test:** Traffic suddenly increase karna.
-   **Soak test:** Longer duration tak sustained traffic run karna to
    find leaks/degradation.

Local laptop par unnecessarily extreme traffic generate mat karo.

------------------------------------------------------------------------

## 10. Troubleshooting

### 502 Bad Gateway

Nginx upstream se valid response receive nahi kar paaya.

``` bash
curl http://localhost:5001/health
curl http://localhost:5002/health
curl http://localhost:5003/health
sudo tail -n 50 /var/log/nginx/error.log
```

Possible causes: backend stopped, wrong port, app crash, or connection
refused.

### 504 Gateway Timeout

Upstream response timeout ke andar nahi mila.

Check: - Backend slow hai? - Database/external API wait kar rahi hai? -
Node.js event loop blocked hai? - Timeout configuration appropriate hai?

Timeout increase karna automatically correct fix nahi; pehle root cause
investigate karo.

### Config syntax error

``` bash
sudo nginx -t
```

Error message mein file path aur line number check karo. Fix ke baad
test repeat karo.

### Nginx logs

``` bash
sudo tail -f /var/log/nginx/access.log
```

``` bash
sudo tail -f /var/log/nginx/error.log
```

-   `access.log`: Requests aur status codes.
-   `error.log`: Upstream/config/connectivity issues aur warnings.

### Nginx not listening

``` bash
sudo service nginx status
sudo ss -ltnp | grep 8082
```

Check config enabled hai, Nginx running hai, aur port kisi other process
ke use mein nahi hai.

------------------------------------------------------------------------

## 11. Production Best Practices

-   **Run multiple real instances:** Same laptop par multiple processes
    production high availability nahi hain.
-   **Keep app stateless where practical:** In-memory sessions ke bajaye
    shared session storage use karo if requests can land on different
    instances.
-   **Monitor dependencies:** Database, cache aur external APIs bhi
    bottlenecks ban sakte hain.
-   **Meaningful health checks:** Liveness aur readiness ko clearly
    define karo.
-   **Configure timeouts thoughtfully:** Application behavior ke
    according.
-   **Retry carefully:** Non-idempotent requests blindly retry karne se
    duplicate operations ho sakte hain.
-   **Monitor the right metrics:** RPS, p95/p99, errors, CPU, memory,
    event-loop delay, database latency.
-   **Secure backend ports:** Unnecessary public exposure avoid karo.
-   **Trust proxy headers carefully:** Sirf known/trusted proxy chain ko
    trust karo.
-   **Use realistic tests:** Representative endpoints, payloads and
    traffic patterns.
-   **Remember the load balancer itself:** It can also become a single
    point of failure unless deployed redundantly.

------------------------------------------------------------------------

## 12. Quick Revision

  -----------------------------------------------------------------------
  Term                                Easy meaning
  ----------------------------------- -----------------------------------
  Load balancer                       Requests multiple backends mein
                                      distribute karta hai

  Upstream                            Backend servers ka group

  Reverse proxy                       Client request backend ko forward
                                      karta hai

  Round Robin                         Turn-by-turn distribution

  Least Connections                   Fewer active connections wale
                                      backend ko prefer karta hai

  Weighted                            Configured weights ke hisaab se
                                      distribution

  IP Hash                             Client IP based backend mapping

  Passive failure handling            Real request outcomes se failures
                                      observe karna

  RPS                                 Requests per second

  Latency                             Response aane ka time

  p95/p99                             Tail latency percentiles

  502                                 Bad Gateway; upstream
                                      connection/response issue ho sakta
                                      hai

  504                                 Gateway Timeout; upstream response
                                      late ho sakta hai
  -----------------------------------------------------------------------

**One-line flow:**
`Client → Nginx :8082 → Upstream selection → Node.js :5001 / :5002 / :5003 → Response`

------------------------------------------------------------------------

## 13. Interview Questions

**Q1. What is load balancing?**\
Load balancing distributes incoming requests across multiple backend
servers to improve scalability, availability, and resource utilization.

**Q2. What is an Nginx upstream?**\
An `upstream` block defines a group of backend servers used for
proxying/load balancing.

**Q3. Round Robin vs Least Connections?**\
Round Robin distributes requests turn-by-turn by default. Least
Connections prefers a backend with fewer active connections.

**Q4. Does a health endpoint mean Nginx actively checks it?**\
No. An endpoint is just an application route. Nginx Open Source passive
failure handling observes real request outcomes; native active health
checks are available in Nginx Plus.

**Q5. What does p99 latency mean?**\
Approximately 99% of measured requests completed within that latency
threshold; the slowest 1% took longer.

**Q6. Why might throughput fall at higher concurrency?**\
Possible causes include CPU/memory saturation, event-loop limits,
connection overhead, downstream bottlenecks, or the load generator
itself. More measurements are needed to identify the cause.

**Q7. Does load balancing guarantee high availability?**\
No. The load balancer, database, network, and other dependencies can
still fail.

**Q8. Why test port 8082 instead of 5001?**\
Port `8082` is the Nginx entry point. Testing `5001` directly bypasses
Nginx.

------------------------------------------------------------------------

::: {align="center"}
### 🚀 Key takeaway

**Nginx receives the request → selects an upstream backend → forwards
the request → returns the response.**

Load testing helps measure throughput, latency, errors, and how the
setup behaves as concurrency increases.
:::
