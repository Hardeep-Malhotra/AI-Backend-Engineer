# Microservices Architecture

> System Design Notes \| Application Architecture\
> Practical examples with Node.js + Express

------------------------------------------------------------------------

## 1. What are Microservices?

**Microservices Architecture** is an architectural style in which an
application is divided into small, independently deployable services.
Each service is responsible for a specific business capability.

### E-commerce example

-   **Auth Service** --- registration, login and authentication
-   **User Service** --- user profiles
-   **Product Service** --- product catalogue and inventory
-   **Order Service** --- order creation and lifecycle
-   **Payment Service** --- payment processing
-   **Notification Service** --- email, SMS and push notifications

Each service typically runs as a separate process and communicates with
other services over a network or through a message broker.

``` mermaid
flowchart TB
    Client["Client / Frontend"] --> Gateway["API Gateway"]
    Gateway --> Auth["Auth Service"]
    Gateway --> Product["Product Service"]
    Gateway --> Order["Order Service"]
    Order --> Payment["Payment Service"]
    Order --> Notification["Notification Service"]
    Auth --> AuthDB[("Auth Data")]
    Product --> ProductDB[("Product Data")]
    Order --> OrderDB[("Order Data")]
    Payment --> PaymentDB[("Payment Data")]
```

**Remember:** Microservices are not simply folders or modules inside one
codebase. The defining idea is independently deployable services with
clear business responsibilities.

------------------------------------------------------------------------

## 2. How Microservices Work

Consider a customer placing an order:

1.  The client sends a request to the API Gateway.
2.  The gateway routes it to the Order Service.
3.  The Order Service coordinates with the Product Service.
4.  The Payment Service processes the payment.
5.  The Order Service records the order and its status.
6.  The Notification Service sends a confirmation.

``` mermaid
sequenceDiagram
    participant C as Client
    participant G as API Gateway
    participant O as Order Service
    participant P as Product Service
    participant Pay as Payment Service
    participant N as Notification Service

    C->>G: Create order
    G->>O: Forward request
    O->>P: Validate product / stock
    P-->>O: Product result
    O->>Pay: Request payment
    Pay-->>O: Payment result
    O->>O: Persist order state
    O->>N: Publish/request notification
    O-->>G: Order response
    G-->>C: HTTP response
```

This is a simplified flow. Real payment and order systems need
idempotency, timeouts, retries, compensation or other recovery
mechanisms, and careful handling of partial failures.

------------------------------------------------------------------------

## 3. Microservices vs Modular Monolith

  -----------------------------------------------------------------------
  Feature                 Modular Monolith        Microservices
  ----------------------- ----------------------- -----------------------
  Deployment              Single deployable unit  Multiple independently
                                                  deployable services

  Runtime                 Usually one application Multiple processes /
                          process                 services

  Communication           Often in-process calls  Usually network calls
                                                  or messaging

  Scaling                 Usually scale the       Scale services
                          application             independently

  Data                    May share a database    Each service owns its
                          with clear ownership    data

  Operational complexity  Lower                   Higher

  Failure isolation       Limited within the      Can be stronger with
                          process                 proper design
  -----------------------------------------------------------------------

``` mermaid
flowchart TB
    subgraph Modular["Modular Monolith"]
        App["One Deployable Application"]
        App --> M1["Auth Module"]
        App --> M2["Product Module"]
        App --> M3["Order Module"]
        App --> M4["Payment Module"]
    end

    subgraph Micro["Microservices"]
        GW["API Gateway"]
        GW --> S1["Auth Service"]
        GW --> S2["Product Service"]
        GW --> S3["Order Service"]
        GW --> S4["Payment Service"]
    end
```

Microservices are not automatically better. For many products, a
well-designed modular monolith is simpler and more economical.

------------------------------------------------------------------------

## 4. Core Components

### 4.1 API Gateway

The API Gateway is an entry point through which clients access backend
services.

Common responsibilities:

-   Request routing
-   Authentication and authorization checks
-   Rate limiting
-   Request validation
-   Logging and correlation IDs
-   Sometimes response aggregation

Avoid putting all business logic into the gateway. Business rules should
generally remain in their owning services.

### 4.2 Independent Services

Each service owns a business capability and its implementation.

For example, Product Service handles product catalogue operations, while
Order Service handles order lifecycle operations.

### 4.3 Database per Service

Each service should own and control its data.

Example:

  Service           Data ownership
  ----------------- ----------------------------------------
  Auth Service      Credentials and authentication records
  User Service      User profiles
  Product Service   Product catalogue and stock
  Order Service     Orders
  Payment Service   Payment records

The services may use the same database technology or even share physical
database infrastructure, but they should not directly query or modify
one another's private tables or collections.

### 4.4 Inter-Service Communication

Two common approaches:

**Synchronous communication** - HTTP / REST - gRPC - Caller waits for a
response.

**Asynchronous communication** - RabbitMQ - Apache Kafka - Other message
brokers - Publisher sends a message or event; consumers process it
independently.

``` mermaid
flowchart TD
    A["Order Service"] -->|"HTTP / gRPC request"| B["Product Service"]
    A -->|"Publish OrderCreated event"| C["Message Broker"]
    C -->|"Consume event"| D["Notification Service"]
    C -->|"Consume event"| E["Analytics Service"]
```

------------------------------------------------------------------------

## 5. Node.js + Express Example

Example project structure:

``` text
ecommerce-microservices/
├── api-gateway/
│   └── src/
│       └── server.js
├── auth-service/
│   └── src/
│       └── server.js
├── product-service/
│   └── src/
│       └── server.js
├── order-service/
│   └── src/
│       └── server.js
├── payment-service/
│   └── src/
│       └── server.js
└── notification-service/
    └── src/
        └── server.js
```

Each service has its own application, configuration, dependencies as
needed, tests, and deployment lifecycle.

### Product Service --- `server.js`

``` js
const express = require("express");

const app = express();

app.use(express.json());

app.get("/products/:id", async (req, res) => {
    const { id } = req.params;

    // Example only: fetch product from Product DB.
    const product = {
        id,
        name: "Laptop",
        price: 50000
    };

    res.json({
        success: true,
        product
    });
});

app.listen(5001, () => {
    console.log("Product Service running on port 5001");
});
```

### Order Service calling Product Service

``` js
const express = require("express");

const app = express();

app.use(express.json());

app.post("/orders", async (req, res) => {
    try {
        const { productId } = req.body;

        const response = await fetch(
            `http://localhost:5001/products/${productId}`,
            { signal: AbortSignal.timeout(3000) }
        );

        if (!response.ok) {
            throw new Error("Product service returned an error");
        }

        const data = await response.json();
        const product = data.product;

        // Continue order validation and creation.
        res.status(201).json({
            message: "Order request validated",
            product
        });
    } catch (error) {
        res.status(502).json({
            message: "Unable to complete order request"
        });
    }
});

app.listen(5002, () => {
    console.log("Order Service running on port 5002");
});
```

This demonstrates a network call between two separate services. In
production, do not hardcode `localhost` URLs. Use configuration or
service discovery, authenticate service-to-service calls, set timeouts,
and handle errors deliberately.

------------------------------------------------------------------------

## 6. Synchronous vs Asynchronous Communication

  -----------------------------------------------------------------------
  Synchronous                         Asynchronous
  ----------------------------------- -----------------------------------
  Request-response                    Message/event based

  Caller waits for response           Caller can continue after
                                      publishing

  REST and gRPC are common            RabbitMQ and Kafka are common

  Useful when an immediate answer is  Useful for background and
  needed                              event-driven work

  Can create runtime dependency       Can reduce direct runtime coupling
  -----------------------------------------------------------------------

### Example

-   **Synchronous:** Order Service requests Product Service to check
    product availability.
-   **Asynchronous:** Order Service publishes `OrderCreated`;
    Notification Service consumes it and sends an email.

``` mermaid
sequenceDiagram
    participant O as Order Service
    participant B as Message Broker
    participant N as Notification Service

    O->>B: Publish OrderCreated
    B-->>O: Broker acknowledges publish
    B->>N: Deliver event
    N->>N: Send confirmation email
    N-->>B: Acknowledge message
```

A broker acknowledgement and a consumer acknowledgement are different
stages. Production publishers should use the broker's appropriate
durability and confirmation features.

------------------------------------------------------------------------

## 7. Advantages

1.  **Independent deployment:** A service can be released without
    deploying every other service.
2.  **Independent scaling:** High-traffic services can receive more
    instances.
3.  **Business separation:** Each service has a focused responsibility.
4.  **Team autonomy:** Teams can own services and their delivery
    lifecycle.
5.  **Technology flexibility:** Different services can use suitable
    technologies where justified.
6.  **Potential fault isolation:** Failures can be contained with
    timeouts, bulkheads and other resilience patterns.

## 8. Disadvantages and Challenges

1.  **Distributed system complexity:** Components communicate over
    unreliable networks.
2.  **Network latency:** Remote calls are slower than ordinary
    in-process calls.
3.  **Partial failures:** One service may fail while others remain
    available.
4.  **Data consistency:** Separate databases make cross-service updates
    harder.
5.  **Distributed transactions:** Coordinating changes across services
    requires careful patterns such as Saga.
6.  **Observability:** Logs, metrics and traces must work across service
    boundaries.
7.  **Operational overhead:** More deployments, infrastructure,
    configuration and monitoring are needed.
8.  **Testing complexity:** Integration and end-to-end testing across
    services require extra effort.

Microservices do not automatically provide scalability, reliability or
fault tolerance. Those outcomes require deliberate engineering.

------------------------------------------------------------------------

## 9. Important Distributed-System Concepts Used in Microservices

  -----------------------------------------------------------------------
  Concept                             Why it matters
  ----------------------------------- -----------------------------------
  Timeouts                            Prevent waiting indefinitely for a
                                      dependency

  Retries + backoff + jitter          Recover from temporary failures
                                      without creating retry storms

  Circuit Breaker                     Stop repeatedly calling an
                                      unhealthy dependency

  Idempotency                         Make repeated requests safe for
                                      operations such as payments

  Message Queue                       Process work asynchronously

  Eventual Consistency                Handle data that becomes consistent
                                      over time

  Distributed Tracing                 Follow one request across multiple
                                      services

  Service Discovery                   Find healthy service instances
                                      dynamically

  Saga Pattern                        Coordinate multi-service business
                                      transactions
  -----------------------------------------------------------------------

These concepts are especially important because a network call can fail
even when the caller and callee are individually healthy.

------------------------------------------------------------------------

## 10. When Should You Use Microservices?

Consider microservices when:

-   The product has multiple well-defined business capabilities.
-   Different parts need independent scaling.
-   Teams need independent release cycles.
-   Independent service ownership provides measurable value.
-   The organization can operate distributed systems reliably.

Avoid adopting microservices just because they are popular. For a small
application or a small team, a modular monolith is often a better
starting point.

------------------------------------------------------------------------

## 11. Interview Questions and Answers

### Q1. What are Microservices?

Microservices are an architectural style in which an application is
divided into small, independently deployable services, each responsible
for a specific business capability.

### Q2. What is an API Gateway?

An API Gateway is an entry point for client requests. It routes requests
to backend services and may handle authentication, rate limiting,
logging and request aggregation.

### Q3. What is Database per Service?

Each service owns and controls its data. Other services access that data
through APIs or events instead of directly querying its private
database.

### Q4. Why are microservices complex?

They introduce network communication, partial failures, distributed data
consistency, observability and operational challenges.

### Q5. Can microservices use different programming languages?

Yes. Services can use different languages and frameworks as long as they
follow agreed communication contracts.

### Q6. What is the difference between REST and message-based communication?

REST commonly uses synchronous request-response communication.
Message-based communication lets services publish and consume messages
asynchronously through a broker.

### Q7. What is a partial failure?

A partial failure occurs when some components of a distributed system
fail while other components continue working.

### Q8. Are microservices always better than monoliths?

No. The right architecture depends on system size, team structure,
scaling needs and operational maturity.

------------------------------------------------------------------------

## 12. Quick Revision

  -----------------------------------------------------------------------
  Term                                Meaning
  ----------------------------------- -----------------------------------
  Microservice                        Independently deployable
                                      business-focused service

  API Gateway                         Entry point and request router

  Service-to-service communication    Network or message-based
                                      interaction

  Database per Service                Each service owns its data

  Synchronous                         Caller waits for response

  Asynchronous                        Work is communicated through
                                      messages/events

  Partial Failure                     Some components fail while others
                                      work

  Independent Scaling                 Scale a service without scaling
                                      every service
  -----------------------------------------------------------------------

### Remember this

**Microservices = Independent Services + Independent Deployment +
Network Communication + Data Ownership.**

------------------------------------------------------------------------

## 13. MCQ Practice

**1. What is a defining characteristic of microservices?**

A. One large application process\
B. Independently deployable services\
C. One shared code file\
D. No database

**Answer:** B

**2. What is the primary role of an API Gateway?**

A. Store every service's data\
B. Route client requests to appropriate services\
C. Replace all databases\
D. Compile application code

**Answer:** B

**3. Which is a common asynchronous communication technology?**

A. RabbitMQ\
B. HTML\
C. CSS\
D. Local function call

**Answer:** A

**4. What does Database per Service emphasize?**

A. Every service must use a different database vendor\
B. Each service owns and controls its data\
C. All services share all tables\
D. No database is required

**Answer:** B

**5. Which is a major challenge in microservices?**

A. No network communication\
B. Distributed data consistency\
C. No independent deployment\
D. No service boundaries

**Answer:** B

**6. What is a partial failure?**

A. Every service stops simultaneously\
B. Some components fail while others continue\
C. A successful deployment\
D. A database backup

**Answer:** B

------------------------------------------------------------------------

## 14. Learning Checklist

Before moving to Service Discovery, make sure you can explain:

-   [ ] What is Microservices Architecture?
-   [ ] Microservices vs Modular Monolith
-   [ ] API Gateway and its responsibilities
-   [ ] Database per Service
-   [ ] Synchronous vs Asynchronous communication
-   [ ] REST vs message brokers
-   [ ] Advantages and disadvantages
-   [ ] Partial failures and distributed-system challenges
-   [ ] Why timeouts, retries and circuit breakers matter

**Next Topic:** 6.4 Service Discovery
