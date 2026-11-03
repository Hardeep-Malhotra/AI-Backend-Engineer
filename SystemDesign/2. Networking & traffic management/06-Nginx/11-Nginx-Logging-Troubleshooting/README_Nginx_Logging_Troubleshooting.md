# Nginx Logging & Troubleshooting --- Complete Practical Guide

**Language:** Hinglish + English \| **Level:** Beginner → Intermediate\
**Lab:** Ubuntu on WSL2 + Nginx + Node.js/Express\
**Project:** `nginx-logging-lab`

This README covers access/error logs, custom log formats, real-time
monitoring, filtering, log rotation, and troubleshooting HTTP 500, 502
and 504 errors.

## Table of Contents

1.  [Learning goals](#1-learning-goals)
2.  [Lab architecture](#2-lab-architecture)
3.  [What are logs?](#3-what-are-logs)
4.  [Access logs](#4-access-logs)
5.  [Error logs](#5-error-logs)
6.  [Nginx contexts](#6-nginx-contexts)
7.  [Custom log format](#7-custom-log-format)
8.  [Important variables and
    timings](#8-important-variables-and-timings)
9.  [Real-time monitoring](#9-real-time-monitoring)
10. [Filtering and searching](#10-filtering-and-searching)
11. [HTTP status codes](#11-http-status-codes)
12. [502 troubleshooting](#12-502-bad-gateway-troubleshooting)
13. [504 troubleshooting](#13-504-gateway-timeout-troubleshooting)
14. [500 vs 502 vs 504](#14-500-vs-502-vs-504)
15. [Log rotation](#15-log-rotation-with-logrotate)
16. [Production troubleshooting
    workflow](#16-production-troubleshooting-workflow)
17. [Command cheat sheet](#17-command-cheat-sheet)
18. [Common mistakes](#18-common-mistakes)
19. [Security best practices](#19-security-best-practices)
20. [Hands-on exercises](#20-hands-on-exercises)
21. [Final revision](#21-final-revision)

------------------------------------------------------------------------

## 1. Learning goals

After completing this module, you should be able to:

-   Explain access logs vs error logs.
-   Configure custom log files and custom log formats.
-   Understand `$request_time` and `$upstream_response_time`.
-   Monitor logs live using `tail -f` and `tail -F`.
-   Search logs using `grep`, `awk`, and `less`.
-   Troubleshoot `500`, `502`, and `504` responses.
-   Configure log rotation and retention.
-   Debug systematically instead of randomly changing configuration.

## 2. Lab architecture

Our practical lab uses Nginx as a reverse proxy in front of an Express
backend.

  Component           Value
  ------------------- ------------------------------------------
  OS                  Ubuntu on WSL2
  Project             `~/nginx-logging-lab`
  Backend             Node.js + Express
  Backend port        `6000`
  Nginx port          `8085`
  Site config         `/etc/nginx/sites-available/logging-lab`
  Enabled site        `/etc/nginx/sites-enabled/logging-lab`
  Custom access log   `/var/log/nginx/logging-lab-access.log`
  Custom error log    `/var/log/nginx/logging-lab-error.log`
  Global config       `/etc/nginx/nginx.conf`

### Request flow

``` mermaid
flowchart TD
    A["Client / curl"] -->|"HTTP :8085"| B["Nginx"]
    B --> C["Access Log"]
    B --> D["Reverse Proxy"]
    D -->|"HTTP :6000"| E["Node.js / Express"]
    E -->|"Response"| B
    B --> A
    B -. "Nginx errors" .-> F["Nginx Error Log"]
    E -. "Application errors" .-> G["Node.js App Logs"]
```

**Hinglish:** Client ki request pehle Nginx tak aati hai. Nginx request
ko access log mein record karta hai, phir backend port `6000` par
forward karta hai. Backend ka response Nginx ke through client ko milta
hai.

-   Nginx logs show what Nginx observed.
-   Node.js logs show application-level errors and events.

Start backend in Terminal 1:

``` bash
cd ~/nginx-logging-lab/backend
node server.js
```

Direct backend test:

``` bash
curl -i http://localhost:6000/health
```

Through Nginx:

``` bash
curl -i http://localhost:8085/health
```

Keep the backend terminal running during normal tests.

## 3. What are logs?

A **log** is a time-stamped record of an event inside a system.

Logs help answer: - Kis client ne request bheji? - Kaunsi URL request
hui? - Response status kya tha? - Request slow thi ya fast? - Backend
reachable tha? - Server ko kya error mila?

  Use           Benefit
  ------------- ---------------------------------------
  Debugging     Root cause investigate karna
  Monitoring    Traffic and failures observe karna
  Performance   Slow requests identify karna
  Security      Suspicious activity investigate karna
  Reliability   Outage ke time evidence collect karna

A browser error alone rarely proves the root cause. Correlate Nginx
access logs, Nginx error logs, backend logs, and connectivity tests.

## 4. Access logs

Access log records requests handled by Nginx.

Example:

``` text
::1 - - [30/Oct/2026:04:42:34 +0000] "GET / HTTP/1.1" 200 62 "-" "curl/8.18.0"
```

  Field            Example                          Meaning
  ---------------- -------------------------------- --------------------------------
  Client address   `::1`                            Request source; IPv6 localhost
  Remote user      `-`                              No authenticated remote user
  Time             `[30/Oct/2026:04:42:34 +0000]`   Request log time
  Request          `"GET / HTTP/1.1"`               Method, URI, HTTP version
  Status           `200`                            HTTP response status
  Body bytes       `62`                             Response body bytes sent
  Referer          `"-"`                            No referer header
  User agent       `"curl/8.18.0"`                  Client software

`::1` is IPv6 loopback, equivalent in purpose to IPv4 `127.0.0.1`.

View recent entries:

``` bash
sudo tail -n 20 /var/log/nginx/logging-lab-access.log
```

## 5. Error logs

Error logs contain diagnostic messages about Nginx operations.

Example:

``` text
2026/10/30 04:48:26 [error] 1493#1493: *9 connect() failed (111: Connection refused) while connecting to upstream, client: ::1, server: localhost, request: "GET /health HTTP/1.1", upstream: "http://127.0.0.1:6000/health", host: "localhost:8085"
```

  Part                             Meaning
  -------------------------------- ---------------------------------------
  Timestamp                        When the error happened
  `[error]`                        Severity level
  `connect() failed`               Nginx could not establish connection
  `111: Connection refused`        Target port did not accept connection
  `while connecting to upstream`   Failure occurred contacting backend
  `client: ::1`                    Client address
  `request`                        Request being handled
  `upstream`                       Backend URL Nginx tried

View errors:

``` bash
sudo tail -n 20 /var/log/nginx/logging-lab-error.log
```

Nginx error levels, from less to more severe:

`debug`, `info`, `notice`, `warn`, `error`, `crit`, `alert`, `emerg`.

Example:

``` nginx
error_log /var/log/nginx/logging-lab-error.log warn;
```

`warn` records warnings and more severe messages. Debug logging can be
extremely verbose; use it temporarily and deliberately.

**Important:** An HTTP 500 response does not automatically mean Nginx
itself had an error. If Express successfully returns a valid HTTP 500,
Nginx may record `500` in access log while the exception appears in
Node.js application logs.

## 6. Nginx contexts

Nginx directives are allowed only in particular configuration contexts.

``` nginx
# Main context
worker_processes auto;

events {
    worker_connections 768;
}

http {
    # log_format belongs here
    log_format custom_debug '...';

    server {
        # access_log can be configured here
        location / {
            # proxy_pass belongs here
        }
    }
}
```

  Directive              Valid context (simplified)
  ---------------------- -------------------------------------------------------
  `worker_processes`     main
  `worker_connections`   events
  `log_format`           http
  `access_log`           http, server, location, and some other contexts
  `error_log`            main, http, server, location, and some other contexts
  `proxy_pass`           location

**Remember:** `log_format` belongs inside `http {}`. It cannot be placed
directly inside `server {}` or at the top-level main context.

## 7. Custom log format

Default logs are useful, but debugging often needs request timing and
upstream details. Nginx's `log_format` lets us define our own format.

### Step 1 --- Define it in `nginx.conf`

``` bash
sudo nano /etc/nginx/nginx.conf
```

Inside the `http { }` block, add:

``` nginx
log_format custom_debug
    '$remote_addr - $remote_user '
    '[$time_local] '
    '"$request" '
    'status=$status '
    'body_bytes=$body_bytes_sent '
    'request_time=$request_time '
    'upstream_time=$upstream_response_time '
    'user_agent="$http_user_agent"';
```

### Step 2 --- Use it in the lab server

``` bash
sudo nano /etc/nginx/sites-available/logging-lab
```

Inside `server { }`:

``` nginx
access_log /var/log/nginx/logging-lab-access.log custom_debug;
error_log /var/log/nginx/logging-lab-error.log warn;
```

Do **not** put the `log_format` definition inside this server block.

### Step 3 --- Validate and reload

``` bash
sudo nginx -t
```

Only if the test succeeds:

``` bash
sudo service nginx reload
```

### Step 4 --- Generate request and inspect

``` bash
curl -i http://localhost:8085/health
sudo tail -n 5 /var/log/nginx/logging-lab-access.log
```

Illustrative output (your timing/byte values will differ):

``` text
::1 - - [30/Oct/2026:05:00:00 +0000] "GET /health HTTP/1.1" status=200 body_bytes=60 request_time=0.002 upstream_time=0.002 user_agent="curl/8.18.0"
```

## 8. Important variables and timings

  -----------------------------------------------------------------------
  Variable                            Meaning
  ----------------------------------- -----------------------------------
  `$remote_addr`                      Client IP address

  `$remote_user`                      Authenticated user, if any

  `$time_local`                       Local server time

  `$request`                          Complete request line

  `$request_method`                   GET, POST, PUT, DELETE, etc.

  `$request_uri`                      Original URI, including arguments

  `$status`                           Final response status

  `$body_bytes_sent`                  Response body bytes sent

  `$request_time`                     Total time from reading the first
                                      client bytes until logging after
                                      response processing

  `$upstream_response_time`           Time spent receiving response from
                                      upstream server(s)

  `$upstream_addr`                    Upstream server address

  `$upstream_status`                  Status received from upstream
                                      server(s)

  `$http_user_agent`                  User-Agent request header

  `$http_referer`                     Referer request header

  `$request_length`                   Request length including request
                                      line, headers, and body
  -----------------------------------------------------------------------

### `$request_time` vs `$upstream_response_time`

``` mermaid
sequenceDiagram
    participant C as Client
    participant N as Nginx
    participant B as Node.js
    C->>N: Send request
    Note over N: Overall request timing starts
    N->>B: Proxy request
    B-->>N: Backend response
    Note over N: Upstream response timing measured
    N-->>C: Send response
    Note over N: Request timing ends
```

-   `$request_time`: overall request lifecycle time measured by Nginx.
-   `$upstream_response_time`: time associated with receiving the
    upstream response.

Example:

``` text
request_time=2.500 upstream_time=2.450
```

Most observed time is associated with the upstream response.

``` text
request_time=2.500 upstream_time=0.100
```

Upstream response time is short compared with total request time.
Investigate client transfer, buffering, and other request lifecycle
stages.

These values are diagnostic clues, not proof of a single root cause.
Multiple upstream attempts can produce multiple values separated by
commas or colons.

## 9. Real-time monitoring

### `tail -f`

``` bash
sudo tail -f /var/log/nginx/logging-lab-access.log
```

`-f` follows the file as it grows. New entries appear live. Stop with
`Ctrl + C`.

### Follow both logs

Terminal 1:

``` bash
sudo tail -f /var/log/nginx/logging-lab-access.log
```

Terminal 2:

``` bash
sudo tail -f /var/log/nginx/logging-lab-error.log
```

### `tail -F`

``` bash
sudo tail -F /var/log/nginx/logging-lab-access.log
```

`-F` follows by filename and retries if the file is rotated/recreated.
This is useful with log rotation.

Generate traffic from another terminal:

``` bash
curl http://localhost:8085/
curl http://localhost:8085/health
curl http://localhost:8085/users
curl http://localhost:8085/wrong-url
```

## 10. Filtering and searching

### Find 500, 502, or 504 in our custom format

``` bash
sudo grep 'status=500' /var/log/nginx/logging-lab-access.log
sudo grep 'status=502' /var/log/nginx/logging-lab-access.log
sudo grep 'status=504' /var/log/nginx/logging-lab-access.log
```

For default-format logs, a status pattern can look like:

``` bash
sudo grep '" 500 ' /var/log/nginx/access.log
```

### Search upstream errors

``` bash
sudo grep -i 'upstream' /var/log/nginx/logging-lab-error.log
sudo grep -i 'connect() failed' /var/log/nginx/logging-lab-error.log
```

### Count 502 entries

``` bash
sudo grep -c 'status=502' /var/log/nginx/logging-lab-access.log
```

### Show latest 502 and 504 entries

``` bash
sudo grep -E 'status=502|status=504' /var/log/nginx/logging-lab-access.log | tail -n 20
```

### Read large logs page by page

``` bash
sudo less /var/log/nginx/logging-lab-access.log
```

Inside `less`: `/502` searches, `n` finds next match, `q` exits.

### Follow and filter live failures

``` bash
sudo tail -F /var/log/nginx/logging-lab-access.log | grep --line-buffered -E 'status=500|status=502|status=504'
```

### Count status codes with awk

``` bash
sudo awk '{
  for (i = 1; i <= NF; i++) {
    if ($i ~ /^status=/) count[$i]++
  }
}
END {
  for (code in count) print code, count[code]
}' /var/log/nginx/logging-lab-access.log
```

-   `grep` searches matching lines.
-   `awk` processes text fields and can count/group values.
-   `less` is useful for navigating large files.

## 11. HTTP status codes

  -----------------------------------------------------------------------
  Status                  Meaning                 Typical interpretation
  ----------------------- ----------------------- -----------------------
  `200`                   OK                      Request successful

  `301` / `302`           Redirect                Client sent to another
                                                  URL

  `400`                   Bad Request             Invalid request

  `401`                   Unauthorized            Authentication
                                                  required/failed

  `403`                   Forbidden               Access denied

  `404`                   Not Found               Route/resource not
                                                  found

  `429`                   Too Many Requests       Rate limit exceeded

  `500`                   Internal Server Error   Application/server
                                                  encountered unexpected
                                                  condition

  `502`                   Bad Gateway             Gateway/proxy did not
                                                  obtain a valid upstream
                                                  response

  `503`                   Service Unavailable     Service temporarily
                                                  unavailable

  `504`                   Gateway Timeout         Gateway/proxy did not
                                                  receive a timely
                                                  upstream response
  -----------------------------------------------------------------------

Status tells you what the client received. Logs and upstream checks help
identify why.

## 12. 502 Bad Gateway troubleshooting

### Meaning

Nginx is acting as a gateway/reverse proxy. It tried to communicate with
the upstream backend but did not obtain a valid response.

In our lab: - Nginx: `localhost:8085` - Node.js: `127.0.0.1:6000`

### Request flow when backend is down

``` mermaid
sequenceDiagram
    participant C as Client
    participant N as Nginx :8085
    participant B as Node.js :6000
    C->>N: GET /health
    N->>B: Connect to 127.0.0.1:6000
    B--xN: Connection refused
    N-->>C: 502 Bad Gateway
    N->>N: Record upstream error
```

Common causes: 1. Node.js backend is stopped or crashed. 2. Backend is
listening on a different port. 3. `proxy_pass` points to the wrong
host/port. 4. Container/network connectivity issue. 5. Upstream returned
an invalid or prematurely closed response.

### Reproduce safely

Stop the lab backend using `Ctrl + C` in its terminal.

Request through Nginx:

``` bash
curl -i http://localhost:8085/health
```

Expected in this lab: `502 Bad Gateway`.

Inspect Nginx error log:

``` bash
sudo tail -n 10 /var/log/nginx/logging-lab-error.log
```

A typical message:

``` text
connect() failed (111: Connection refused) while connecting to upstream
```

`Connection refused` usually means nothing was accepting connections at
that target address/port, or a firewall actively rejected the
connection.

### Troubleshooting checklist

**1. Check Node process**

``` bash
ps aux | grep '[n]ode server.js'
```

**2. Check port 6000**

``` bash
sudo ss -ltnp | grep ':6000'
```

When backend is running, expect a `LISTEN` entry.

**3. Test backend directly**

``` bash
curl -i http://localhost:6000/health
```

**4. Check proxy_pass**

``` bash
sudo grep -n 'proxy_pass' /etc/nginx/sites-available/logging-lab
```

Expected:

``` nginx
proxy_pass http://127.0.0.1:6000;
```

**5. Start backend again**

``` bash
cd ~/nginx-logging-lab/backend
node server.js
```

**6. Retest through Nginx**

``` bash
curl -i http://localhost:8085/health
```

Expected: `200 OK`.

### 502 decision tree

``` mermaid
flowchart TD
    A["Client receives 502"] --> B["Read Nginx error log"]
    B --> C{"Connection refused?"}
    C -->|"Yes"| D["Check backend process and port"]
    D --> E["Check proxy_pass host and port"]
    E --> F["Start/fix backend"]
    C -->|"No"| G["Inspect upstream response, resets, DNS, network"]
    F --> H["Retest through Nginx"]
    G --> H
    H --> I["Confirm success and no new error"]
```

Old error log entries remain after recovery. Compare timestamps and
confirm no new failures are being added.

## 13. 504 Gateway Timeout troubleshooting

### Meaning

A `504 Gateway Timeout` means Nginx, acting as a gateway/proxy, did not
receive an upstream response within the configured timeout.

Hinglish: Backend tak request pahunch sakti hai, lekin backend ne
configured time ke andar response nahi diya.

### Request flow

``` mermaid
sequenceDiagram
    participant C as Client
    participant N as Nginx
    participant B as Node.js
    C->>N: GET /slow
    N->>B: Proxy request
    Note over B: Backend waits 10 seconds
    Note over N: Waits for upstream response
    N-->>C: 504 when read timeout expires
    Note over B: Backend may still be processing
```

Our lab `/slow` route waits 10 seconds:

``` js
app.get("/slow", async (req, res) => {
    await new Promise(resolve => setTimeout(resolve, 10000));

    res.status(200).json({
        message: "Slow response completed!"
    });
});
```

### Reproduce a 504

Temporarily add a short read timeout inside the lab server's
`location /` block:

``` nginx
location / {
    proxy_pass http://127.0.0.1:6000;

    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;

    proxy_read_timeout 3s;
}
```

Validate and reload:

``` bash
sudo nginx -t
sudo service nginx reload
```

Call slow route:

``` bash
curl -i http://localhost:8085/slow
```

Since the backend waits 10 seconds and Nginx's read timeout is 3
seconds, a `504` should occur if no upstream response data arrives
before the timeout.

Inspect:

``` bash
sudo tail -n 10 /var/log/nginx/logging-lab-access.log
sudo tail -n 10 /var/log/nginx/logging-lab-error.log
```

Typical error text may include:

``` text
upstream timed out (110: Connection timed out) while reading response header from upstream
```

### Restore a suitable timeout

For this lab, use:

``` nginx
proxy_read_timeout 15s;
```

Then:

``` bash
sudo nginx -t
sudo service nginx reload
curl -i http://localhost:8085/slow
```

Expected: `200 OK` after approximately 10 seconds, if backend is
healthy.

### Important proxy timeout directives

  -----------------------------------------------------------------------
  Directive                           Controls
  ----------------------------------- -----------------------------------
  `proxy_connect_timeout`             Time allowed to establish
                                      connection to upstream

  `proxy_send_timeout`                Timeout between successive writes
                                      while sending request to upstream

  `proxy_read_timeout`                Timeout between successive reads
                                      while reading response from
                                      upstream
  -----------------------------------------------------------------------

Example:

``` nginx
location / {
    proxy_pass http://127.0.0.1:6000;

    proxy_connect_timeout 5s;
    proxy_send_timeout 15s;
    proxy_read_timeout 15s;
}
```

**Important:** These are not universal end-to-end deadlines. For
example, `proxy_read_timeout` is measured between successive read
operations, not as a maximum total response duration.

### Fixing a real 504

Do not blindly increase timeouts. Investigate: - Slow database queries
or missing indexes. - Slow external API calls. - Node.js event-loop
blocking. - Backend overload. - Whether the task should run
asynchronously.

Possible solutions include query optimization, caching, background
queues, appropriate timeouts at each layer, and scaling the backend. A
bigger timeout alone does not fix a slow application.

## 14. 500 vs 502 vs 504

  -----------------------------------------------------------------------
  Error                   Investigate first       Typical example
  ----------------------- ----------------------- -----------------------
  `500`                   Backend application     Express throws an
                          logs                    exception

  `502`                   Nginx error log +       Node is not listening
                          upstream connectivity   on port 6000

  `504`                   Nginx error log +       Backend response
                          backend timing          exceeds configured
                                                  timeout
  -----------------------------------------------------------------------

``` mermaid
flowchart TD
    A["Client request"] --> B["Nginx"]
    B --> C["Node.js Backend"]
    C --> D{"Outcome"}
    D -->|"Application error response"| E["500"]
    D -->|"Invalid/unavailable upstream"| F["502"]
    D -->|"Upstream response too late"| G["504"]
    D -->|"Successful response"| H["200"]
```

A `500` may be generated by the backend and passed through Nginx. `502`
and `504` commonly indicate gateway/upstream problems. Always verify
using actual logs.

## 15. Log rotation with logrotate

### What is log rotation?

As traffic grows, logs keep growing. Without retention and rotation,
logs can consume disk space.

Log rotation generally: 1. Renames/rotates the current log. 2.
Compresses older logs. 3. Creates a fresh active log. 4. Removes old
logs according to retention rules.

``` mermaid
flowchart TD
    A["Active access.log"] --> B["Rotation scheduled"]
    B --> C["Old log renamed"]
    C --> D["Old log compressed"]
    D --> E["New active log created"]
    E --> F["Old logs removed after retention"]
```

### Inspect installed configuration

``` bash
logrotate --version
cat /etc/logrotate.d/nginx
```

A typical Ubuntu Nginx policy looks similar to:

``` text
/var/log/nginx/*.log {
    daily
    missingok
    rotate 14
    compress
    delaycompress
    notifempty
    create 0640 www-data adm
    sharedscripts
    prerotate
        if [ -d /etc/logrotate.d/httpd-prerotate ]; then
            run-parts /etc/logrotate.d/httpd-prerotate
        fi
    endscript
    postrotate
        invoke-rc.d nginx rotate >/dev/null 2>&1
    endscript
}
```

Your installed file may differ. Inspect it rather than blindly replacing
it.

### Common directives

  Directive         Meaning
  ----------------- ---------------------------------------------------------
  `daily`           Rotate daily
  `weekly`          Rotate weekly
  `rotate 14`       Keep 14 rotated files
  `compress`        Compress rotated logs
  `delaycompress`   Delay compression until a later rotation
  `missingok`       Do not error if log file is missing
  `notifempty`      Do not rotate an empty file
  `create`          Create a new log with specified permissions/owner/group
  `sharedscripts`   Run scripts once for the group of matching files

### Dry-run

``` bash
sudo logrotate -d /etc/logrotate.d/nginx
```

`-d` shows what would happen without performing rotation.

### Force a lab rotation

Only after inspecting the policy:

``` bash
sudo logrotate -f /etc/logrotate.d/nginx
```

`-f` forces rotation and changes log files. Use deliberately.

List files:

``` bash
sudo ls -lh /var/log/nginx/
```

Possible files:

``` text
logging-lab-access.log
logging-lab-access.log.1
logging-lab-access.log.2.gz
```

Exact names depend on policy.

### Why reopen logs?

After a log file is renamed, Nginx may still hold the old file
descriptor. The packaged logrotate policy commonly asks Nginx to
reopen/rotate its logs. This ensures new requests go into the active log
path.

Do not manually delete active log files as a substitute for rotation.

**Avoid duplicate policies:** Ubuntu's `/etc/logrotate.d/nginx` often
matches `/var/log/nginx/*.log`, including lab files. Check before
creating another rule for the same files.

## 16. Production troubleshooting workflow

``` mermaid
flowchart TD
    A["User reports issue"] --> B["Reproduce request"]
    B --> C["Check HTTP status"]
    C --> D["Inspect access log"]
    D --> E["Inspect Nginx error log"]
    E --> F["Check backend process and port"]
    F --> G["Check backend application logs"]
    G --> H["Compare request_time and upstream_time"]
    H --> I["Identify root cause"]
    I --> J["Apply smallest safe fix"]
    J --> K["Validate config and reload if needed"]
    K --> L["Retest and confirm"]
```

Useful diagnostic commands:

``` bash
# Validate configuration
sudo nginx -t

# Nginx service status
sudo systemctl status nginx --no-pager

# Recent access entries
sudo tail -n 30 /var/log/nginx/logging-lab-access.log

# Recent error entries
sudo tail -n 30 /var/log/nginx/logging-lab-error.log

# Check Node process
ps aux | grep '[n]ode server.js'

# Check listening ports
sudo ss -ltnp | grep -E ':6000|:8085'

# Direct backend test
curl -i http://localhost:6000/health

# Through Nginx
curl -i http://localhost:8085/health
```

  -----------------------------------------------------------------------
  Direct backend          Through Nginx           Investigate
  ----------------------- ----------------------- -----------------------
  Fails                   Fails                   Backend process, port,
                                                  application

  Works                   Fails                   Nginx config, upstream
                                                  address, proxy/network

  Works                   Works                   Basic path healthy;
                                                  inspect failing route

  Slow                    Slow                    Backend, database,
                                                  external dependency

  Fast                    Slow                    Proxy path, buffering,
                                                  network,
                                                  request/response
                                                  behaviour
  -----------------------------------------------------------------------

This table is a starting point, not a final diagnosis. Correlate
timestamps and logs.

## 17. Command cheat sheet

  ----------------------------------------------------------------------------------------------------
  Task                                Command
  ----------------------------------- ----------------------------------------------------------------
  Test Nginx config                   `sudo nginx -t`

  Reload Nginx                        `sudo service nginx reload`

  Check service                       `sudo systemctl status nginx`

  Last 20 access entries              `sudo tail -n 20 /var/log/nginx/logging-lab-access.log`

  Follow access log                   `sudo tail -f /var/log/nginx/logging-lab-access.log`

  Follow across rotation              `sudo tail -F /var/log/nginx/logging-lab-access.log`

  View error log                      `sudo tail -n 20 /var/log/nginx/logging-lab-error.log`

  Search 502                          `sudo grep 'status=502' /var/log/nginx/logging-lab-access.log`

  Search upstream errors              `sudo grep -i upstream /var/log/nginx/logging-lab-error.log`

  Check backend port                  `sudo ss -ltnp \| grep ':6000'`

  Test backend                        `curl -i http://localhost:6000/health`

  Test proxy                          `curl -i http://localhost:8085/health`

  View logrotate policy               `cat /etc/logrotate.d/nginx`

  Logrotate dry-run                   `sudo logrotate -d /etc/logrotate.d/nginx`

  List log files                      `sudo ls -lh /var/log/nginx/`
  ----------------------------------------------------------------------------------------------------

## 18. Common mistakes

### `log_format directive is not allowed here`

**Reason:** `log_format` is outside `http {}` (for example inside
`server {}` or main context).

**Fix:** Define it inside `http {}` in `/etc/nginx/nginx.conf`.

### Nginx reload fails

Run:

``` bash
sudo nginx -t
```

Fix the reported configuration error before reloading. Do not repeatedly
restart without understanding the failure.

### Access log shows 500 but Nginx error log is empty

This can be normal. Express may return a valid HTTP 500 response. The
application exception appears in Node.js logs; Nginx records the
response status in access log.

### Old 502 entries remain after recovery

Logs are historical. A later `200` does not erase old `502` records.
Compare timestamps and see whether new errors are still appearing.

### Backend works directly but not through Nginx

Check `proxy_pass`, server block/listening port, Nginx error log, and
connectivity from the Nginx environment.

### Increasing timeout without investigation

A larger timeout may hide symptoms and keep connections occupied longer.
Find why the backend is slow first.

### Duplicate logrotate rules

Inspect `/etc/logrotate.d/nginx` before creating another policy. Avoid
multiple policies rotating the same files.

## 19. Security and production best practices

1.  **Protect log files:** Logs can contain IP addresses, URLs, and
    operational details. Restrict permissions.
2.  **Never log secrets:** Avoid passwords, tokens, session cookies,
    authorization headers, and sensitive request bodies.
3.  **Be careful with query strings:** `$request_uri` can include
    sensitive query parameters. Do not log them blindly.
4.  **Set retention:** Keep logs only as long as operational, legal, and
    security requirements require.
5.  **Compress old logs:** Reduce disk usage.
6.  **Monitor disk space:** Rotation does not replace disk monitoring.
7.  **Use suitable log levels:** Avoid leaving verbose debug logging
    enabled in production.
8.  **Correlate requests:** A request ID shared by Nginx and backend
    makes tracing easier.
9.  **Protect log access:** Never expose log files as public static
    website files.
10. **Centralize at scale:** Production systems may ship logs to
    ELK/OpenSearch, Loki, or managed logging platforms.

## 20. Hands-on exercises

Complete these tasks in `nginx-logging-lab`.

### Task 1 --- Successful request

``` bash
curl -i http://localhost:8085/health
```

Expected: `200`. Identify status and timing in access log.

### Task 2 --- Missing route

``` bash
curl -i http://localhost:8085/does-not-exist
```

Expected: `404`. Find its access-log entry.

### Task 3 --- Backend application error

``` bash
curl -i http://localhost:8085/error
```

Expected: `500`. Compare Nginx access log, Nginx error log, and Node
terminal. Explain why the application error may appear only in Node
logs.

### Task 4 --- Backend unavailable

1.  Stop Node.js using `Ctrl + C`.
2.  Request `/health` through Nginx.
3.  Observe `502`.
4.  Inspect Nginx error log.
5.  Restart Node.js.
6.  Verify `/health` returns `200`.

### Task 5 --- Slow backend / timeout

1.  Temporarily set `proxy_read_timeout 3s;`.
2.  Call `/slow` (the backend waits 10 seconds).
3.  Observe `504`.
4.  Inspect error log.
5.  Restore `proxy_read_timeout 15s;`.
6.  Verify `/slow` returns `200`.

### Task 6 --- Live monitoring

``` bash
sudo tail -F /var/log/nginx/logging-lab-access.log
```

Generate requests from another terminal.

### Task 7 --- Log rotation

1.  Inspect `/etc/logrotate.d/nginx`.
2.  Run a dry-run.
3.  Inspect current log files.
4.  Force a lab rotation only when ready.
5.  Confirm a fresh active log file receives new requests.

### Task 8 --- Explain without notes

-   Access log vs error log.
-   `$request_time` vs `$upstream_response_time`.
-   `500` vs `502` vs `504`.
-   `tail -f` vs `tail -F`.
-   Why log rotation is needed.

## 21. Final revision

-   **Access Log:** Kisne request bheji, kaunsi URL, status kya tha.
-   **Error Log:** Nginx ko operation ke time kya problem aayi.
-   **Custom Log Format:** Required fields ko log mein capture karna.
-   **Real-time Monitoring:** New log entries live observe karna.
-   **grep:** Specific errors/status codes search karna.
-   **awk:** Text fields process and count karna.
-   **Log Rotation:** Old logs rotate/compress karke disk space manage
    karna.
-   **502:** Gateway ko valid upstream response nahi mila.
-   **504:** Upstream response configured timeout ke andar nahi mila.
-   **500:** Application/server-side internal error response.

### Golden troubleshooting rule

> **Reproduce → Check Status → Read Access Log → Read Error Log → Check
> Backend → Identify Root Cause → Fix → Retest.**

Do not guess. Observe evidence, isolate the failing layer, and make one
controlled change at a time.

## References

-   [NGINX Logging
    Module](https://nginx.org/en/docs/http/ngx_http_log_module.html)
-   [NGINX Core Module](https://nginx.org/en/docs/ngx_core_module.html)
-   [NGINX Proxy
    Module](https://nginx.org/en/docs/http/ngx_http_proxy_module.html)
-   [Ubuntu logrotate
    manual](https://manpages.ubuntu.com/manpages/jammy/en/man8/logrotate.8.html)

------------------------------------------------------------------------

**Lab reminder:** Nginx lab uses port `8085`; Node.js backend uses port
`6000`. Keep the separate existing load-balancer project on port `8082`
untouched while practising.
