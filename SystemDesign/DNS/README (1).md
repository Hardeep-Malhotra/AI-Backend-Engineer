# DNS (Domain Name System)

> Beginner-friendly System Design notes with simple explanations, visual diagrams, examples, and interview revision.

## 1. What is DNS?

**DNS stands for Domain Name System.**

DNS helps find the IP address associated with a domain name. Think of it like the internet's phone directory.

- Domain name: `api.example.com`
- Example IPv4 address: `203.0.113.10` (illustrative only)

People remember domain names more easily than IP addresses. DNS helps a browser discover the network destination for a domain.

## 2. How DNS fits into a web request

```mermaid
flowchart TD
    A[Browser requests api.example.com] --> B{Valid cached DNS answer?}
    B -- Yes --> C[Use cached IP address]
    B -- No --> D[Ask recursive DNS resolver]
    D --> E[Resolver finds DNS answer]
    E --> F[Return IP address]
    C --> G[Browser attempts network connection]
    F --> G
    G --> H[HTTP / HTTPS request to service]
```

**Important:** DNS resolution and HTTP/HTTPS communication are different steps. DNS helps discover the destination; HTTP/HTTPS carries application requests and responses.

## 3. DNS lookup, step by step

Suppose your browser needs the IP for `api.myapp.com`.

1. **Browser / operating system cache:** Check whether a valid answer is already cached.
2. **Recursive resolver:** If needed, the resolver finds an answer or returns one from its own cache.
3. **DNS hierarchy:** If no cached answer is available, the resolver may query root DNS servers, a top-level domain (TLD) server such as `.com`, and the domain's authoritative DNS servers.
4. **Answer returned:** The IP address is returned to the client.
5. **Connection:** The browser uses the resolved address to attempt a network connection, then sends its HTTP/HTTPS request.

Not every lookup contacts every level. Caching often makes repeat lookups faster.

## 4. DNS record types

| Record | What it does | Example purpose |
|---|---|---|
| `A` | Maps a hostname to an IPv4 address | `api.example.com` → IPv4 |
| `AAAA` | Maps a hostname to an IPv6 address | `api.example.com` → IPv6 |
| `CNAME` | Makes a hostname an alias of another hostname | `www.example.com` → another hostname |
| `MX` | Specifies mail servers for a domain | Receiving email |
| `TXT` | Stores text data used for verification and email policies | Domain verification, SPF |
| `NS` | Identifies authoritative name servers for a DNS zone | DNS hosting delegation |

### Easy memory trick

- **A** → IPv4 address
- **AAAA** → IPv6 address
- **MX** → Mail
- **CNAME** → Another hostname
- **TXT** → Text / verification
- **NS** → Name servers

A CNAME generally points to another hostname, not directly to an IP address.

## 5. What is TTL?

**TTL means Time To Live.** In DNS, it tells caches how long a DNS answer may be cached before it should be refreshed.

Example:
- DNS TTL = `300 seconds`
- 300 seconds = 5 minutes
- A resolver may reuse the cached answer during that time.

If you change a DNS record, some users may continue seeing an older answer until their cached copy expires. Changing TTL does not instantly clear every cache.

Lower TTLs can help changes be noticed sooner, but may increase DNS query traffic.

## 6. DNS in a MERN deployment

Imagine:
- React frontend: `myapp.com`
- Node.js backend: `api.myapp.com`

```mermaid
flowchart TD
    A[React app / browser] --> B[Resolve api.myapp.com using DNS]
    B --> C[Destination IP found]
    C --> D[Reverse proxy or load balancer, if configured]
    D --> E[Node.js + Express API]
    E --> F[(MongoDB)]
```

DNS does **not** authenticate API requests, execute MongoDB queries, or itself route HTTP paths such as `/api/products`. It helps the client find the destination address. A reverse proxy or load balancer may handle traffic after the connection reaches the service.

## 7. What if DNS fails?

If a domain cannot be resolved, the browser may fail before it can reach the backend. This does **not automatically mean the Node.js server is down**.

Possible causes:
- Missing or incorrect DNS record.
- Incorrect nameserver configuration.
- Cached stale answer after a DNS change.
- Resolver or DNS provider issue.

When debugging, distinguish a DNS resolution failure from a TCP connection failure, TLS/HTTPS problem, or an application error.

## 8. Interview-ready answer

**DNS (Domain Name System)** helps translate a domain name into the relevant DNS records, such as an IP address. A client first checks available caches; if an answer is not cached, a recursive resolver finds it through DNS infrastructure. After resolution, the client attempts to connect to the destination and can then communicate using HTTP/HTTPS. DNS records include A, AAAA, CNAME, MX, TXT, and NS, while TTL controls how long answers may be cached.

## 9. Quick revision

- DNS helps resolve domain names to IP addresses or other DNS records.
- A = IPv4; AAAA = IPv6; MX = mail.
- CNAME is an alias to another hostname.
- TTL controls DNS caching duration.
- DNS and HTTP/HTTPS are separate steps.
- DNS caching means not every lookup contacts root/TLD/authoritative servers.
- A DNS issue can prevent a request from reaching the backend.

## 10. Self-check questions

1. What does DNS stand for, and what problem does it solve?
2. Which record maps a hostname to an IPv4 address?
3. What does a TTL of 300 seconds mean?
4. Does every DNS lookup have to contact root DNS servers?
5. After DNS resolution, what does a browser typically try to do?
6. Does a DNS resolution error prove that the Node.js server is down?

<details>
<summary>Answers</summary>

1. Domain Name System; it helps discover DNS information associated with a domain.
2. A record.
3. A cached DNS answer may be reused for 300 seconds, subject to DNS caching behaviour.
4. No. A valid cached answer can be used.
5. Establish a network connection to the resolved destination and then send an HTTP/HTTPS request.
6. No. The failure may happen before the request reaches the backend.
</details>

---

## Next topic

**Reverse Proxy** — how a server sits between clients and backend services and forwards requests to the appropriate destination.
