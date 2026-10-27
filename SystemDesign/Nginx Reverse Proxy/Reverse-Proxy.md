# Nginx Reverse Proxy — Practical Notes
### Easy English + Hinglish | Beginner-friendly | Ubuntu WSL2 + Nginx + Node.js/Express

> **What we built:** Browser → Nginx (`8080`) → Express (`5000`) → Nginx → Browser  
> **Status:** Practical successfully tested with `curl`.

---

## 1. What is a Reverse Proxy?

A **reverse proxy** is a server that receives requests from clients and forwards them to one or more backend servers. It then returns the backend response to the client.

**Hinglish:** Client pehle Nginx se baat karta hai. Nginx decide karta hai request kis backend ko bhejni hai. Backend response deta hai, aur Nginx woh response client ko wapas bhej deta hai.

### Visual: request and response flow

```mermaid
flowchart TD
    A["Client / Browser"] -->|"GET /api/hello"| B["Nginx Reverse Proxy :8080"]
    B -->|"Forward request"| C["Express Backend :5000"]
    C -->|"JSON response"| B
    B -->|"HTTP response"| A
```

Example:
- Public entry point in our local lab: `http://localhost:8080`
- Express backend address: `http://127.0.0.1:5000`
- API endpoint: `/api/hello`

When the browser requests `http://localhost:8080/api/hello`, Nginx forwards the request to Express at port `5000`.

> **Important:** `localhost` in this lab means your own computer/WSL environment. These URLs are local examples, not public internet URLs.

---

## 2. Why use a Reverse Proxy?

### A. One public entry point
Users connect to Nginx, while Nginx routes requests to internal application servers.

### B. Hide internal implementation details
A client can use the Nginx URL without needing to know the backend's internal address. However, **a reverse proxy does not guarantee that the backend address is secret**. It may be revealed through configuration leaks, logs, DNS, application responses, or other sources.

### C. Help protect the backend
Nginx can apply request limits, timeouts, access rules, and TLS/HTTPS handling. Network rules can keep the backend port private.

**Crucial security point:** Nginx alone is not a complete security solution. If the backend port is still publicly reachable, attackers may bypass Nginx and connect directly. Use a firewall/private network and secure application code too.

### D. Other common uses
- Load balancing across multiple application servers
- TLS/HTTPS termination
- Request routing by path or hostname
- Centralized access/error logging
- Timeouts and request-size limits

---

## 3. Reverse Proxy vs Forward Proxy

| Forward proxy | Reverse proxy |
|---|---|
| Usually acts on behalf of clients | Acts on behalf of backend servers |
| Client sends traffic through it to reach other services | External client sends traffic to it to reach an application |
| Often used for client-side access control, filtering, or privacy | Often used for routing, TLS, load balancing, and backend protection |

```mermaid
flowchart LR
    subgraph FP["Forward proxy"]
      C1["Client"] --> F["Forward Proxy"] --> W["Internet service"]
    end
    subgraph RP["Reverse proxy"]
      C2["Client"] --> R["Nginx"] --> A["Application server"]
    end
```

---

## 4. Our lab architecture

We used two ports:

```text
Port 8080 → Nginx (the entry point)
Port 5000 → Express (the backend API)
```

Nginx listens on port `8080`. Express listens on port `5000`.

The browser or `curl` calls port `8080`. Nginx forwards `/api/` requests to Express. The static website can still be served by Nginx for other paths, such as `/`.

---

## 5. Step 1 — Create the Express project

Run these commands in **Ubuntu / WSL terminal**, not PowerShell:

```bash
mkdir -p ~/nginx-reverse-proxy
cd ~/nginx-reverse-proxy
npm init -y
npm install express
```

What each command means:

- `mkdir -p ...` — create the project directory; `-p` also creates missing parent directories.
- `cd ...` — move into that directory.
- `npm init -y` — create a basic `package.json` without asking interactive questions.
- `npm install express` — install the Express web framework for Node.js.

### `server.js`

Create a file named `server.js` inside `~/nginx-reverse-proxy`:

```js
const express = require("express");

const app = express();
const PORT = 5000;

app.get("/api/hello", (req, res) => {
    res.json({
        message: "Hello from Express Backend!",
        success: true
    });
});

app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
});
```

### Understand the code

- `require("express")` imports Express.
- `express()` creates the application.
- `PORT = 5000` sets the backend port.
- `app.get("/api/hello", ...)` defines a handler for a GET request to `/api/hello`.
- `res.json(...)` sends a JSON response.
- `app.listen(...)` starts the server.
- `0.0.0.0` tells Node to listen on all network interfaces in this environment. In production, control network access with a firewall/private network; binding to all interfaces by itself does not make a service secure.

### Start Express

```bash
node server.js
```

Keep this terminal open while testing. The server runs in the foreground. To stop it, press `Ctrl + C`.

---

## 6. Step 2 — Test Express directly first

Open a **second Ubuntu terminal** and run:

```bash
curl http://localhost:5000/api/hello
```

Expected response:

```json
{"message":"Hello from Express Backend!","success":true}
```

This confirms the Express endpoint works directly.

### What is `curl`?
`curl` is a command-line tool that sends HTTP requests and prints responses. It is useful for testing APIs without opening a browser.

---

## 7. Step 3 — Configure Nginx

We edited this file:

```text
/etc/nginx/sites-available/mywebsite
```

Configuration:

```nginx
server {
    listen 8080;
    listen [::]:8080;

    server_name localhost;

    root /var/www/mywebsite;
    index index.html;

    location /api/ {
        proxy_pass http://127.0.0.1:5000;

        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    location / {
        try_files $uri $uri/ =404;
    }
}
```

### Understand the important directives

| Directive | Meaning |
|---|---|
| `server { ... }` | Defines a virtual server configuration block. |
| `listen 8080;` | Makes this server block listen on port `8080` for IPv4. |
| `listen [::]:8080;` | Configures an IPv6 listener, if IPv6 is available. |
| `server_name localhost;` | Matches the hostname `localhost` for this server block. |
| `root /var/www/mywebsite;` | Directory used to serve static files. |
| `index index.html;` | Default index file for a directory request. |
| `location /api/ { ... }` | Matches requests whose path starts with `/api/`. |
| `proxy_pass http://127.0.0.1:5000;` | Forwards matching requests to Express. |
| `proxy_set_header ...` | Sets HTTP headers sent by Nginx to the backend. |
| `location / { ... }` | Handles other paths, such as the static website homepage. |
| `try_files ... =404;` | Tries matching files/directories; if none exist, returns HTTP 404. |

### Why does `/api/` come before `/`?

Nginx selects the most specific matching prefix location. `/api/` is more specific than `/`, so API paths are handled by the proxy location; other paths fall through to the static website location.

---

## 8. Understand the proxy headers

These lines pass useful request information to Express:

```nginx
proxy_set_header Host $host;
proxy_set_header X-Real-IP $remote_addr;
proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
proxy_set_header X-Forwarded-Proto $scheme;
```

| Header / variable | Meaning |
|---|---|
| `Host` | HTTP header carrying the requested hostname. |
| `$host` | Nginx variable representing the request host. |
| `X-Real-IP` | Common header used to pass the client IP as seen by Nginx. |
| `$remote_addr` | IP address of the peer connected to Nginx. If another proxy is in front, it may be that proxy's IP. |
| `X-Forwarded-For` | Common header carrying a chain of client/proxy IPs. |
| `$proxy_add_x_forwarded_for` | Keeps an existing forwarded-for chain and appends the address Nginx sees. Do not blindly trust values supplied by untrusted clients. |
| `X-Forwarded-Proto` | Common header telling the app which protocol the client used to connect to Nginx. |
| `$scheme` | Nginx variable such as `http` or `https`. |

**Security note:** If Express needs to use forwarded headers for client IP, HTTPS detection, or secure cookies, configure Express `trust proxy` carefully for your actual deployment topology. Do not blindly trust forwarded headers from arbitrary clients.

---

## 9. A subtle but important `proxy_pass` detail

We used:

```nginx
proxy_pass http://127.0.0.1:5000;
```

There is **no URI/path after the port**, and there is **no trailing slash**. With this configuration, Nginx preserves the `/api/hello` path when forwarding this request.

The request flow is:

```text
Browser requests:
http://localhost:8080/api/hello

Nginx forwards to:
http://127.0.0.1:5000/api/hello
```

A `proxy_pass` with a URI component, such as a trailing `/` in some configurations, can change how the matching location prefix is replaced. Always reason about the exact incoming and upstream paths when changing this line.

---

## 10. Step 4 — Test and reload Nginx

After editing the configuration:

```bash
sudo nginx -t
```

This checks Nginx configuration syntax and whether referenced configuration pieces can be loaded.

Expected successful messages include:

```text
syntax is ok
test is successful
```

Then reload Nginx:

```bash
sudo service nginx reload
```

`reload` asks Nginx to apply the configuration without a full stop/start in the usual case.

**Safe workflow:** edit → `sudo nginx -t` → only if successful, reload.

If the configuration test fails, read the error and fix it before reloading.

---

## 11. Step 5 — Test through Nginx

Run:

```bash
curl http://localhost:8080/api/hello
```

Expected JSON:

```json
{"message":"Hello from Express Backend!","success":true}
```

To see HTTP response headers as well:

```bash
curl -i http://localhost:8080/api/hello
```

Our successful response included:

```http
HTTP/1.1 200 OK
Server: nginx/1.28.3 (Ubuntu)
Content-Type: application/json; charset=utf-8
X-Powered-By: Express

{"message":"Hello from Express Backend!","success":true}
```

### What does this output tell us?

- `HTTP/1.1 200 OK` — request succeeded.
- `Server: nginx/...` — the response includes Nginx's server header.
- `Content-Type: application/json` — response body is JSON.
- `X-Powered-By: Express` — Express added its default header; it is not, by itself, proof of reverse proxying.
- The same endpoint also worked via port `8080`, and the Nginx configuration forwards `/api/` to port `5000`; together, this confirms our reverse-proxy test.

---

## 12. Test the static website too

The same Nginx server block also serves static files from `/var/www/mywebsite`.

```bash
curl -I http://localhost:8080/
```

`-I` requests response headers only. You can also open this URL in your browser:

```text
http://localhost:8080/
```

It should show the static website created in the previous topic, provided the site files and Nginx configuration remain in place.

---

## 13. Reverse proxy and security — what it does NOT guarantee

A reverse proxy can improve the architecture, but it is **not a magic security shield**.

### Recommended production layout

```mermaid
flowchart TD
    I["Internet"] -->|"HTTPS :443"| N["Nginx — public entry point"]
    N -->|"Private network / localhost"| E["Express API"]
    E --> D["Database — private access"]
    F["Firewall / security rules"] -. "Restrict direct access" .-> E
    F -. "Restrict direct access" .-> D
```

Good practices:

1. Expose only the required public ports (usually `80` for HTTP redirect and `443` for HTTPS).
2. Keep the backend port private; block direct public access with firewall/network rules.
3. Keep the database private and restrict its credentials and network access.
4. Validate inputs and implement authentication/authorization in the application.
5. Configure timeouts, body-size limits, rate limits, logs, and monitoring as appropriate.
6. Patch Nginx, Node.js, dependencies, and the operating system.
7. Use HTTPS in production.

**Remember:** hiding a backend address is not the same as securing it. If the backend remains publicly reachable, a client may be able to bypass Nginx. A vulnerable backend may also be attacked through Nginx.

---

## 14. Useful commands cheat sheet

| Command | Purpose |
|---|---|
| `node server.js` | Start the Express server. |
| `curl http://localhost:5000/api/hello` | Test Express directly. |
| `curl http://localhost:8080/api/hello` | Test the API through Nginx. |
| `curl -i http://localhost:8080/api/hello` | Show HTTP response headers and body. |
| `curl -I http://localhost:8080/` | Show only homepage response headers. |
| `sudo nginx -t` | Test Nginx configuration. |
| `sudo service nginx reload` | Reload configuration. |
| `sudo service nginx status` | Check Nginx service status. |
| `sudo ss -ltnp \| grep -E ':8080\|:5000'` | Inspect listeners on ports 8080 and 5000. |
| `Ctrl + C` | Stop the foreground Node.js process. |

---

## 15. Troubleshooting

### `502 Bad Gateway`
Nginx could not get a valid response from the upstream backend.

Check:
- Is `node server.js` still running?
- Does `curl http://localhost:5000/api/hello` work?
- Is `proxy_pass` pointing to the correct host and port?
- Review Nginx error logs if needed: `sudo tail -n 50 /var/log/nginx/error.log`

### `404 Not Found`
Possible reasons:
- The requested path does not match the Express route.
- The proxy path is being changed unexpectedly.
- The static file does not exist and the request reached `try_files`.

### `Address already in use`
Another process is already listening on that port. Check:

```bash
sudo ss -ltnp | grep -E ':8080|:5000'
```

### Nginx config test fails
Run `sudo nginx -t` and use the reported filename and line number to fix the issue. Do not reload until the test succeeds.

---

## 16. Mini knowledge check

Try answering these without looking above:

1. Which port does the browser use in our lab?
2. Which port does Express use?
3. Which Nginx directive forwards a request to Express?
4. What does `location /api/` match?
5. Why do we run `sudo nginx -t` before reload?
6. Does a reverse proxy alone guarantee that the backend is secure?
7. What does HTTP status `200 OK` mean?
8. What does `curl -i` show that a normal `curl` call usually does not show?

### Answers

1. `8080`
2. `5000`
3. `proxy_pass`
4. Request paths beginning with `/api/`
5. To catch configuration errors before applying the change
6. No; private networking/firewall and secure application code are also needed
7. The request succeeded
8. Response headers along with the response body

---

## 17. Interview-ready answer

**Question: What is a reverse proxy?**

A reverse proxy is a server that receives client requests and forwards them to backend servers. It returns the backend responses to clients. Nginx can act as a reverse proxy to provide request routing, TLS termination, load balancing, centralized logging, and request controls. In production, the backend should usually be protected from direct public access using private networking and firewall rules.

**Hinglish short version:** Reverse proxy client aur backend ke beech entry point hota hai. Client Nginx ko request bhejta hai; Nginx backend ko forward karta hai aur response client ko return karta hai. Ye routing aur security controls mein help karta hai, lekin akela complete security solution nahi hai.

---

## Final recap

```text
Client
  ↓
Nginx :8080
  ↓ proxy_pass
Express :5000
  ↓ JSON response
Nginx
  ↓
Client
```

**Topic completed:** Nginx Reverse Proxy — concept, configuration, Express integration, testing, headers, security caveats, troubleshooting, and interview answer.
