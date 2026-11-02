# 🌍 Content Delivery Network (CDN) — Interview Notes

![CDN](https://img.shields.io/badge/Topic-CDN-2563EB?style=for-the-badge)
![Level](https://img.shields.io/badge/Level-Fundamentals-success?style=for-the-badge)
![Focus](https://img.shields.io/badge/Focus-Interview%20Preparation-orange?style=for-the-badge)

> **Simple definition:** A Content Delivery Network (CDN) is a geographically distributed network of servers that delivers cached content to users from locations closer to them.

## 📌 1. Why do we need a CDN?

Imagine your application is hosted in the USA, but users access it from India, Europe and Japan. If every image, CSS file and JavaScript file must travel from the origin server, distant users may experience higher latency.

A CDN stores eligible copies of content at distributed **edge locations**. A user can receive cached content from a nearby edge instead of repeatedly fetching it from the origin.

### Main benefits

| Benefit | Meaning |
|---|---|
| Reduced latency | Content can be served from a nearby edge location |
| Faster page loading | Static assets can be delivered quickly |
| Reduced origin load | Cacheable requests do not all reach your origin |
| Bandwidth savings | Repeated content can be served from edge cache |
| Availability and resilience | Distributed infrastructure can help absorb traffic spikes |
| Security features | Many providers offer DDoS mitigation, WAF and TLS features |

## 🧭 2. How does a CDN work?

![CDN request flow](cdn_readme_assets/cdn_request_flow.png)

### Cache HIT
1. Browser requests a resource, for example `logo.png`.
2. The request reaches a CDN edge location.
3. The edge has a valid cached copy.
4. CDN returns that copy without fetching it from the origin.

### Cache MISS
1. Browser requests a resource.
2. CDN edge checks its cache.
3. The resource is missing or not valid in cache.
4. CDN fetches it from the origin server.
5. CDN returns the response and may cache it according to its caching rules.

> **Important:** Exact cache behaviour depends on provider configuration, cache headers, cache key, TTL, query strings, cookies and request method.

## 🧱 3. Important CDN terminology

| Term | Explanation |
|---|---|
| Origin server | The original server hosting the website or application |
| Edge server / PoP | A CDN location that serves users and may cache content |
| PoP | Point of Presence — a CDN infrastructure location |
| Cache HIT | Requested object is available and valid in cache |
| Cache MISS | Requested object is not available/valid in that cache |
| TTL | Time To Live — how long an object may remain fresh |
| Cache invalidation / purge | Removing or expiring cached content before its normal expiry |
| Cache key | Attributes used to identify a cached response |

## 🗂️ 4. What can a CDN cache?

Common examples:
- Images and icons
- CSS and JavaScript files
- Fonts
- Public downloadable files
- Videos and other media
- Carefully selected, cacheable API responses

### What should not be cached blindly?
- Personalised account pages
- Private user information
- Authenticated API responses
- Responses containing sensitive cookies or tokens

Always configure cache rules carefully. A wrong cache key or policy can expose one user's response to another user.

## ⚖️ 5. CDN vs Reverse Proxy vs Nginx Proxy Cache

| Feature | Reverse Proxy | Nginx Proxy Cache | CDN |
|---|---|---|---|
| Main role | Receives requests and forwards them to upstream servers | Caches upstream responses at the proxy | Delivers content through distributed edge locations |
| Distributed globally by definition? | No | No | Typically yes |
| Caching | Optional | Yes | Common capability |
| Typical location | In front of backend | Often near the origin | Across CDN edge locations |
| Example | Nginx reverse proxy | Your Nginx `/api/products` cache lab | Cloudflare / CloudFront |

**Key point:** A CDN can use reverse-proxy behaviour and caching. But not every reverse proxy is a CDN.

### Connect this to your Nginx practical

You configured Nginx proxy caching for `/api/products`:
- Nginx was acting as a reverse proxy.
- Nginx stored a cached response for a configured TTL.
- `X-Cache-Status: HIT` indicated the cached response was served.

That is **origin-side proxy caching**, not a globally distributed CDN. A CDN adds geographically distributed edge locations in front of your origin.

## 🏗️ 6. CDN + Nginx + Backend architecture

![CDN with Nginx and backend](cdn_readme_assets/cdn_nginx_origin_architecture.png)

A common deployment can look like:

```text
User / Browser
      |
      v
CDN Edge Network
      |
      | Cache MISS / dynamic request
      v
Nginx (Origin Reverse Proxy)
      |
      v
Node.js / Express Backend
      |
      v
Database
```

- CDN can serve cacheable static content.
- Nginx can route incoming origin requests.
- Node.js handles application logic.
- Database stores application data.

This is a conceptual architecture; actual deployments may include load balancers, object storage, multiple services and additional security layers.

## 🌐 7. Popular CDN providers

| Provider | Product |
|---|---|
| Cloudflare | Cloudflare CDN |
| Amazon Web Services | Amazon CloudFront |
| Google Cloud | Cloud CDN |
| Akamai | Akamai CDN |

## 🧠 8. Interview questions and short answers

### Q1. What is a CDN?
A CDN is a geographically distributed network of servers that delivers cached content from locations closer to users, helping reduce latency and origin load.

### Q2. What is an edge server?
An edge server is a CDN server located near users that can serve cached content without always contacting the origin.

### Q3. What is an origin server?
The origin server is the original source of the website or resource. The CDN fetches content from it when needed.

### Q4. What is a cache HIT?
A cache HIT occurs when the requested content is available and fresh in the CDN cache, so it can be served from that cache.

### Q5. What is a cache MISS?
A cache MISS occurs when the requested content is not available or is not valid in the cache. The CDN may fetch it from the origin.

### Q6. How does a CDN reduce latency?
It can serve cached content from an edge location geographically closer to the user, reducing the distance data needs to travel.

### Q7. Can a CDN cache dynamic content?
Sometimes. It depends on the response, cache rules and provider capabilities. Personalised or private responses should not be cached unless the policy is explicitly safe.

### Q8. What happens when cached content becomes outdated?
The CDN may revalidate it with the origin, wait for TTL expiry, or have the cached object purged/invalidated.

### Q9. Does CDN replace the backend server?
No. The origin backend is still needed for application logic, database operations and content that is not served from cache.

### Q10. Name some CDN providers.
Cloudflare, Amazon CloudFront, Google Cloud CDN and Akamai.

## 🎯 9. One-minute interview answer

> A CDN stands for Content Delivery Network. It is a geographically distributed network of edge servers that delivers cached content from locations closer to users. When a user requests a resource, the CDN checks its edge cache. If there is a cache HIT, it serves the content directly. If there is a cache MISS, it fetches the resource from the origin server and may cache it based on the configured policy. CDN improves content delivery speed, reduces latency, saves bandwidth and decreases load on the origin server. Examples include Cloudflare and Amazon CloudFront.

## ✅ 10. Quick revision checklist

- [ ] Define CDN
- [ ] Explain origin server and edge server
- [ ] Explain PoP
- [ ] Explain cache HIT and cache MISS
- [ ] Explain TTL and cache invalidation
- [ ] List CDN benefits
- [ ] Know what content is safe to cache
- [ ] Differentiate CDN, reverse proxy and proxy cache
- [ ] Explain CDN + Nginx + backend architecture

## 🧪 11. Quick MCQ practice

1. CDN stands for:
   - A. Central Data Network
   - B. Content Delivery Network
   - C. Cached Data Node
   - D. Content Database Network

2. On a cache HIT, the CDN generally:
   - A. Serves the cached object
   - B. Deletes the origin
   - C. Restarts the backend
   - D. Writes to the database

3. Which is a common CDN caching candidate?
   - A. Public CSS file
   - B. User password
   - C. Private access token
   - D. Database credential

4. The original source of content is called:
   - A. Edge server
   - B. Browser cache
   - C. Origin server
   - D. DNS resolver

5. Which statement is correct?
   - A. Every reverse proxy is a CDN
   - B. CDN always replaces the backend
   - C. CDN can use caching at distributed edge locations
   - D. CDN only caches database tables

<details>
<summary><strong>Show MCQ answers</strong></summary>

1. B — Content Delivery Network  
2. A — Serves the cached object  
3. A — Public CSS file  
4. C — Origin server  
5. C — CDN can use caching at distributed edge locations  

</details>

---

**Revision note:** Learn CDN architecture and terminology clearly. For this fundamentals/interview stage, understanding the request flow and cache behaviour is more important than building a production CDN yourself.
