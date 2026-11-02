# 🚪 API Gateway — Interview Preparation Notes

![Topic](https://img.shields.io/badge/Topic-API%20Gateway-2563EB?style=for-the-badge)
![Level](https://img.shields.io/badge/Level-Fundamentals-success?style=for-the-badge)
![Focus](https://img.shields.io/badge/Focus-Interview%20Preparation-orange?style=for-the-badge)

> **Simple definition:** An API Gateway is a single entry point between clients and backend services. It receives API requests and routes them to the appropriate service. Depending on the product and configuration, it can also provide authentication, rate limiting, logging, load balancing and other API-management capabilities.

## 📚 1. Why do we need an API Gateway?

Imagine an e-commerce application with separate backend services:

- User Service
- Product Service
- Order Service
- Payment Service

Without a gateway, the frontend may need to know the address and communication details of each service. This couples the client to the internal backend architecture.

An API Gateway provides one public entry point. The gateway applies routing rules and forwards each request to the appropriate backend service.

## 🏗️ 2. How does an API Gateway work?

![API Gateway microservices request flow](api_gateway_readme_assets/api_gateway_microservices.png)

Example request:

```http
GET /api/products
```

Typical flow:

1. Browser or mobile app sends a request to the API Gateway.
2. Gateway receives the request.
3. It may perform configured checks such as authentication and rate limiting.
4. Routing rules send the request to Product Service.
5. Product Service processes the request and returns a response.
6. Gateway sends the response back to the client.

**Important:** The gateway does not automatically send every request to every service. Routing rules decide the destination.

## 🛒 3. E-commerce example

| Client request | Destination service |
|---|---|
| `GET /api/users/profile` | User Service |
| `GET /api/products` | Product Service |
| `POST /api/orders` | Order Service |
| `POST /api/payments` | Payment Service |

The frontend communicates with the gateway's public address instead of needing direct access to every internal service.

## ⚙️ 4. Main responsibilities / features

| Feature | Explanation |
|---|---|
| Request routing | Sends requests to the correct backend service |
| Authentication | Can validate JWTs, API keys or delegate validation |
| Rate limiting | Controls how frequently a client can call an API |
| Load balancing | Can distribute traffic across service instances |
| SSL/TLS termination | Can handle HTTPS at the gateway |
| Logging and monitoring | Captures request and error information |
| Request transformation | Can modify headers, paths or payloads |
| Response aggregation | Can combine data from multiple services |

> These are common capabilities, not a promise that every gateway product supports all of them by default.

## 🔐 5. Important concepts

### Authentication
The gateway can validate a JWT or API key before forwarding a request. Some architectures delegate authentication to a dedicated identity service.

### Rate limiting
Controls the number of requests allowed within a time window.

Example: a configured policy might allow 100 requests per minute per client. The actual limit depends on the application.

### Request routing
Uses paths, hostnames, headers or other rules to select a backend.

### Response aggregation
The gateway calls multiple services and combines their results into one response.

Example: a dashboard response may combine profile data from User Service and order totals from Order Service.

### SSL/TLS termination
The gateway handles the public HTTPS connection. Communication from the gateway to internal services should also be secured appropriately for the deployment.

## 🧩 6. API Gateway vs Reverse Proxy vs Load Balancer

| Feature | API Gateway | Reverse Proxy | Load Balancer |
|---|---|---|---|
| Main purpose | API traffic management | Intermediary between client and backend | Distributes traffic across instances |
| Routing | Often API/service-aware | Request-based | Backend/instance selection |
| Authentication | Common capability | Possible with configuration or extensions | Depends on product |
| Rate limiting | Common capability | Possible with configuration or extensions | Depends on product |
| Load balancing | May provide it | May provide it | Core responsibility |

**Key point:** These roles overlap. An API Gateway commonly uses reverse-proxy behaviour and may include load balancing. They are related concepts, not always separate boxes in a real deployment.

## 🌍 7. API Gateway vs CDN

| CDN | API Gateway |
|---|---|
| Optimizes content delivery | Manages API traffic |
| Distributed edge caching is a key capability | Request routing is a key responsibility |
| Commonly serves static assets | Commonly forwards API requests to backend services |
| Helps reduce content delivery latency and origin load | Centralizes API policies and service access |

A system can use both. A CDN may serve cacheable static assets at the edge, while API requests continue to the API Gateway.

## 🧱 8. CDN + API Gateway + Backend architecture

![CDN API Gateway backend architecture](api_gateway_readme_assets/cdn_gateway_backend_architecture.png)

Conceptual request flow:

```text
                 Browser / Mobile App
                          |
                          v
                     CDN / Edge
                    /           \
         Static cache HIT       API / dynamic request
               |                         |
         Return asset                    v
                                  API Gateway
                               /       |       \
                              v        v        v
                          User     Product    Order
                         Service   Service   Service
```

The exact routing depends on CDN and gateway configuration. Some deployments put the gateway before the CDN for certain traffic, or use different paths/domains.

## 🧪 9. Nginx as a basic API Gateway

Nginx can be configured as a reverse proxy to route API paths to different backend services.

Example:

```nginx
server {
    listen 8080;
    server_name localhost;

    location /api/users/ {
        proxy_pass http://127.0.0.1:6001;
    }

    location /api/products/ {
        proxy_pass http://127.0.0.1:6002;
    }

    location /api/orders/ {
        proxy_pass http://127.0.0.1:6003;
    }
}
```

In this example:

- `/api/users/` is forwarded to User Service on port `6001`.
- `/api/products/` is forwarded to Product Service on port `6002`.
- `/api/orders/` is forwarded to Order Service on port `6003`.

**Note:** `proxy_pass` URI and trailing-slash behaviour matters in Nginx. Test the exact upstream path before relying on this configuration.

Nginx can implement basic gateway-like routing and some traffic controls. It is not automatically a full API management platform with every policy, developer portal, analytics and lifecycle feature.

## 🧰 10. Popular API Gateway solutions

| Product | Description |
|---|---|
| Kong Gateway | API gateway and traffic management |
| Amazon API Gateway | Managed API gateway service on AWS |
| Apigee | Google Cloud API management platform |
| NGINX | Web server and reverse proxy with gateway capabilities |

## ⚖️ 11. Advantages and disadvantages

| Advantages | Disadvantages |
|---|---|
| Single entry point for clients | Adds another network hop |
| Centralized API policies | Can become a bottleneck if undersized |
| Hides internal service topology | Adds operational complexity |
| Centralized logging and monitoring | Can become a single point of failure without HA |
| Simplifies client integration | Gateway configuration must be maintained |

### How do we avoid a single point of failure?

- Run multiple gateway instances.
- Put a load balancer in front of them where appropriate.
- Monitor health, latency and error rates.
- Use safe deployment and configuration practices.
- Plan capacity and failover.

## 🎤 12. Interview questions and short answers

### Q1. What is an API Gateway?
An API Gateway is a single entry point for clients to access backend services. It routes requests and can centralize policies such as authentication, rate limiting and logging.

### Q2. Why is an API Gateway used in microservices?
It hides internal service details from clients and provides a centralized place to manage API traffic.

### Q3. Is an API Gateway a load balancer?
Not exactly. A gateway manages API requests and may also load-balance them. A load balancer's primary role is distributing traffic across instances.

### Q4. Can an API Gateway handle authentication?
Yes. Depending on the product, it can validate JWTs or API keys, or delegate authentication to another service.

### Q5. What happens if the API Gateway goes down?
Clients that depend on that gateway may lose access to backend services. Multiple instances, health checks and high availability reduce this risk.

### Q6. What is the difference between API Gateway and Service Discovery?
The gateway is an entry point that routes client traffic. Service Discovery helps services locate other service instances.

### Q7. What is response aggregation?
Combining data from multiple backend services into one response for the client.

### Q8. Can Nginx work as an API Gateway?
Nginx can provide reverse-proxy routing and selected gateway-like features. A full API management platform may provide additional capabilities such as developer portals, API analytics and policy management.

### Q9. Does an API Gateway replace microservices?
No. It provides an entry point and traffic-management layer; backend services still perform the business logic.

### Q10. How can we secure an API Gateway?
Use HTTPS, authentication and authorization, rate limiting, input validation, secure upstream communication, logging and careful secret management.

## 🗣️ 13. One-minute interview answer

> An API Gateway is a single entry point between clients and backend services, commonly used in microservices architecture. It receives API requests and routes them to the appropriate service. It can also provide cross-cutting capabilities such as authentication, rate limiting, logging, SSL termination and response aggregation. It simplifies client communication and centralizes API traffic management. Examples include Kong Gateway, Amazon API Gateway and Apigee.

## 📝 14. Quick MCQ practice

1. What is the primary purpose of an API Gateway?
   - A. Store database records
   - B. Provide a single entry point to backend services
   - C. Replace the frontend
   - D. Compile backend code

2. Which component routes `/api/products` to Product Service?
   - A. API Gateway
   - B. Database
   - C. Browser cache
   - D. Compiler

3. What does rate limiting control?
   - A. Database size
   - B. Number/frequency of requests
   - C. Number of developers
   - D. File size

4. Can an API Gateway perform load balancing?
   - A. No, never
   - B. Yes, depending on implementation
   - C. Only for images
   - D. Only for databases

5. What is response aggregation?
   - A. Deleting API responses
   - B. Combining responses from multiple services
   - C. Blocking all requests
   - D. Caching passwords

<details>
<summary><strong>Show MCQ answers</strong></summary>

1. B — Single entry point to backend services  
2. A — API Gateway  
3. B — Number/frequency of requests  
4. B — Depends on the gateway implementation  
5. B — Combining responses from multiple services  

</details>

## ✅ 15. Interview revision checklist

- [ ] Define API Gateway
- [ ] Explain why microservices use it
- [ ] Understand request routing
- [ ] Understand authentication and rate limiting
- [ ] Explain response aggregation
- [ ] Differentiate API Gateway, reverse proxy and load balancer
- [ ] Explain CDN + API Gateway architecture
- [ ] Know how Nginx can perform basic gateway-like routing
- [ ] Understand gateway high availability

---

**Revision note:** For fundamentals and interviews, understand the purpose, request flow, key responsibilities and trade-offs. A production-grade gateway implementation is not required at this stage.
