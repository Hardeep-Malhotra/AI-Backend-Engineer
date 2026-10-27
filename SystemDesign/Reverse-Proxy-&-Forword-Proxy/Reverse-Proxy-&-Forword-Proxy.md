# Reverse Proxy

> Beginner-friendly System Design notes with visual diagrams, Node.js examples, interview revision, and a self-check quiz.

## 1. What is a Reverse Proxy?

A **reverse proxy** is a server that receives requests from clients and forwards them to one or more backend servers.

Think of a restaurant waiter:
- The customer gives the order to the waiter.
- The waiter passes the order to the kitchen.
- The waiter brings the result back to the customer.

A reverse proxy plays a similar role between clients and backend services.

## 2. Visual overview

```mermaid
flowchart TD
    C[Client / Browser] -->|HTTP or HTTPS request| RP[Reverse Proxy]
    RP -->|Forward request| API[Node.js + Express API]
    API -->|Response| RP
    RP -->|Response| C
```

The client communicates with the proxy's public address. The proxy forwards the request to the configured backend and returns the response.

## 3. Example with a Node.js backend

Suppose your Express API listens on port `5000`:

```text
http://localhost:5000/api/products
```

In production, users might access:

```text
https://api.example.com/api/products
```

A common deployment flow is:

```mermaid
flowchart TD
    C[Browser] -->|HTTPS :443| N[Nginx reverse proxy]
    N -->|Configured upstream| A[Node.js / Express :5000]
    A --> N
    N --> C
```

Nginx can accept public HTTPS traffic and forward requests to the backend. Whether the connection from Nginx to Node.js uses HTTP or HTTPS depends on the deployment configuration.

## 4. Why use a Reverse Proxy?

- **Backend isolation:** Clients can use the proxy's public endpoint rather than connecting directly to each application instance.
- **TLS termination:** The proxy can handle HTTPS certificates and encryption for the client-facing connection.
- **Routing:** Send requests to different services based on hostname or path.
- **Load balancing:** A capable, configured proxy can distribute requests among multiple backend instances.
- **Centralized controls:** Apply access rules, request-size limits, and logging at the proxy layer.
- **Operational flexibility:** Backend instances can change without requiring clients to know each instance's address.

A reverse proxy does not automatically make an application secure or highly available. Correct configuration, secure network rules, healthy backends, and monitoring are still needed.

## 5. Reverse Proxy vs Forward Proxy

| Forward proxy | Reverse proxy |
|---|---|
| Usually acts on behalf of clients | Usually acts in front of backend servers |
| Commonly forwards clients' outgoing requests | Receives incoming requests and forwards them to backend services |
| Can control or mediate client access to external services | Can hide backend topology and provide routing or TLS termination |
| Example: an organization’s outbound web proxy | Example: Nginx in front of an Express API |

**Memory trick:** Forward proxy = client side; reverse proxy = server side.

## 6. Reverse Proxy vs Load Balancer

They are related, but not identical concepts.

- A **reverse proxy** receives client requests and forwards them to backend services.
- A **load balancer** distributes traffic across multiple available backend instances according to a balancing strategy.

One product, such as Nginx, can perform both roles when configured to do so.

```mermaid
flowchart TD
    C[Clients] --> RP[Nginx reverse proxy / load balancer]
    RP --> A[Node.js instance A]
    RP --> B[Node.js instance B]
    RP --> D[Node.js instance C]
```

With only one backend, a reverse proxy can still be useful. Multiple backends are needed for this example of load distribution.

## 7. What happens to a request?

1. The browser resolves the public hostname using DNS.
2. The browser connects to the public endpoint, often using HTTPS on port `443`.
3. The reverse proxy receives the request.
4. Based on its configuration, it forwards the request to a backend service.
5. The backend processes the request and returns a response.
6. The proxy sends that response back to the client.

DNS resolution, reverse proxying, and application processing are different steps in the request flow.

## 8. Nginx configuration example

A simplified Nginx configuration might look like this:

```nginx
server {
    listen 80;
    server_name api.example.com;

    location / {
        proxy_pass http://127.0.0.1:5000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

This example listens on HTTP port `80` and forwards requests to a Node.js service on port `5000`. It does **not** configure HTTPS; production TLS configuration and certificate management must be set up separately.

The `X-Forwarded-*` headers pass information about the original request. The application should trust forwarded headers only when they come through known, trusted proxies; configure Express's `trust proxy` setting carefully if the app relies on them.

## 9. Common mistakes

- **Mistake:** A reverse proxy and a load balancer are always the same thing.
  - **Correction:** A reverse proxy forwards requests; load balancing is one possible function.
- **Mistake:** Using a reverse proxy automatically guarantees high availability.
  - **Correction:** The proxy and backend dependencies can still fail; use health checks, redundancy, and recovery plans as required.
- **Mistake:** Any `X-Forwarded-For` header is trustworthy.
  - **Correction:** Trust forwarded headers only from known proxy infrastructure.
- **Mistake:** The sample HTTP configuration provides HTTPS.
  - **Correction:** TLS must be configured separately.

## 10. Interview-ready answer

A reverse proxy is an intermediary server that accepts client requests and forwards them to backend services, then returns their responses to the clients. It can provide a single public entry point, routing, TLS termination, logging, and—when configured—load balancing. Nginx is a common example used in front of Node.js/Express applications.

## 11. Quick revision

- Reverse proxy sits in front of backend services.
- It receives requests and forwards them to configured backends.
- Nginx can act as a reverse proxy and can also load-balance traffic.
- Reverse proxy and load balancer are related but distinct concepts.
- TLS termination, routing, and logging are common uses.
- Correct proxy and forwarded-header configuration matters for security.

## 12. Self-check questions

1. What is a reverse proxy?
2. In a typical deployment, which component receives the public HTTPS request first: Nginx or Express?
3. How is a forward proxy different from a reverse proxy?
4. Can Nginx perform both reverse proxying and load balancing?
5. Does a reverse proxy automatically guarantee high availability?
6. Why should an Express app trust forwarded headers only from known proxies?

<details>
<summary>Answers</summary>

1. An intermediary that receives client requests and forwards them to backend services.
2. Nginx, if it is configured as the public HTTPS endpoint.
3. A forward proxy usually acts on behalf of clients; a reverse proxy sits in front of backend services.
4. Yes, when configured for both roles.
5. No. The proxy, backends, and dependencies can still fail.
6. Untrusted clients can forge headers and affect logging, IP-based rules, or security decisions.
</details>

---

## Next topic

**Nginx practical** — configure a reverse proxy for a Node.js/Express application and understand the request flow.
