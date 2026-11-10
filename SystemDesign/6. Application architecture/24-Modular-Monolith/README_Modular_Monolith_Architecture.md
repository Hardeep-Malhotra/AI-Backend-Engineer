# Modular Monolith Architecture

> System Design Notes \| Application Architecture\
> Practical examples with Node.js + Express

------------------------------------------------------------------------

## 1. What is a Modular Monolith?

A **Modular Monolith** is a software architecture in which an
application is built and deployed as **one unit**, but its internal code
is divided into well-defined, loosely coupled modules.

Each module owns a specific business responsibility.

### E-commerce example

-   **Auth Module** --- registration, login, authentication
-   **User Module** --- profiles and user management
-   **Product Module** --- product catalogue and inventory
-   **Order Module** --- order creation and order lifecycle
-   **Payment Module** --- payment processing
-   **Notification Module** --- email, SMS and push notifications

The modules run as part of the same application process in a typical
implementation. They can communicate through function calls or
explicitly defined internal interfaces rather than network calls.

``` mermaid
flowchart TB
    Client["Client / Frontend"] --> App["Single Deployable Application"]
    subgraph AppModules["Modular Monolith"]
        Auth["Auth Module"]
        Users["Users Module"]
        Products["Products Module"]
        Orders["Orders Module"]
        Payments["Payments Module"]
        Notifications["Notifications Module"]
        Orders --> Products
        Orders --> Payments
        Orders --> Notifications
    end
    App --> DB[("Shared Database")]
```

**Remember:** A modular monolith is not one giant file. It is one
deployable application containing multiple well-structured modules.

------------------------------------------------------------------------

## 2. Traditional Monolith vs Modular Monolith

Both architectures are generally deployed as a single application. The
main difference is how responsibilities and dependencies are organized.

  -----------------------------------------------------------------------
  Feature                 Traditional / tightly   Modular monolith
                          coupled monolith        
  ----------------------- ----------------------- -----------------------
  Deployment              Single unit             Single unit

  Internal organization   May be poorly separated Explicit module
                                                  boundaries

  Dependencies            Can become tangled      Controlled through
                                                  interfaces

  Data ownership          Often unclear           Defined per module

  Maintainability         Can become difficult    Easier when boundaries
                                                  are respected

  Independent deployment  No                      No
  -----------------------------------------------------------------------

``` mermaid
flowchart TB
    subgraph Traditional["Tightly Coupled Monolith"]
        A1["Auth"] --- A2["Users"]
        A2 --- A3["Products"]
        A3 --- A4["Orders"]
        A4 --- A5["Payments"]
        A1 --- A5
        A2 --- A4
    end
    subgraph Modular["Modular Monolith"]
        B1["Auth Module"]
        B2["Users Module"]
        B3["Products Module"]
        B4["Orders Module"]
        B5["Payments Module"]
        B4 -->|"Defined interface"| B3
        B4 -->|"Defined interface"| B5
    end
```

A traditional monolith is not automatically badly designed. A monolith
can also have good internal boundaries. The term *modular monolith*
emphasizes enforcing those boundaries deliberately.

------------------------------------------------------------------------

## 3. How Does It Work?

Consider a customer placing an order in an e-commerce application.

1.  The Order Module receives the request.
2.  It asks the Product Module to validate product information and
    availability.
3.  It coordinates with the Payment Module.
4.  It saves the order through its own repository.
5.  It asks the Notification Module to send a confirmation.

``` mermaid
sequenceDiagram
    participant C as Client
    participant O as Order Module
    participant P as Product Module
    participant Pay as Payment Module
    participant N as Notification Module

    C->>O: Create order
    O->>P: Validate product
    P-->>O: Product details / availability
    O->>Pay: Process payment
    Pay-->>O: Payment result
    O->>O: Save order
    O->>N: Request confirmation
    O-->>C: Order response
```

The calls between modules are normally in-process calls. This is
different from microservices, where services typically communicate over
a network.

> **Important:** Real payment and order workflows need careful
> transaction and failure handling. Do not assume that a successful
> function call alone guarantees that an external payment and database
> update are atomic.

------------------------------------------------------------------------

## 4. Core Design Principles

### 4.1 High Cohesion

Related functionality should live together inside the same module.

Example: Product creation, product validation and product-specific
business rules belong in the Product Module.

### 4.2 Low Coupling

Modules should depend on as few internal details of other modules as
possible.

Example: Order Module should request product information through a
Product Module service instead of directly editing Product Module's
internal data.

### 4.3 Encapsulation

A module should expose only the functionality that other modules need.
Its internal implementation should remain private.

### 4.4 Clear Module Boundaries

Each module should have a clearly defined business responsibility and
ownership.

### 4.5 Controlled Communication

Use exported services, interfaces, or application-level events. Avoid
importing another module's internal repository or reaching into its
private files.

------------------------------------------------------------------------

## 5. Node.js + Express Project Structure

Example structure for an e-commerce backend:

``` text
src/
├── modules/
│   ├── auth/
│   │   ├── auth.controller.js
│   │   ├── auth.service.js
│   │   ├── auth.repository.js
│   │   ├── auth.routes.js
│   │   └── index.js
│   │
│   ├── users/
│   │   ├── user.controller.js
│   │   ├── user.service.js
│   │   ├── user.repository.js
│   │   ├── user.routes.js
│   │   └── index.js
│   │
│   ├── products/
│   │   ├── product.controller.js
│   │   ├── product.service.js
│   │   ├── product.repository.js
│   │   ├── product.routes.js
│   │   └── index.js
│   │
│   ├── orders/
│   │   ├── order.controller.js
│   │   ├── order.service.js
│   │   ├── order.repository.js
│   │   ├── order.routes.js
│   │   └── index.js
│   │
│   └── payments/
│       ├── payment.controller.js
│       ├── payment.service.js
│       ├── payment.repository.js
│       ├── payment.routes.js
│       └── index.js
│
├── config/
├── middlewares/
├── app.js
└── server.js
```

This is one possible structure, not a mandatory standard. As the project
grows, each module may also contain its own schemas, validators, events
and tests.

### Layer responsibilities

  Layer                             Responsibility
  --------------------------------- -----------------------------------
  Controller                        Handles HTTP request and response
  Service                           Contains business logic
  Repository                        Handles database access
  Routes                            Defines HTTP endpoints
  Module entry point (`index.js`)   Exposes the module's public API

------------------------------------------------------------------------

## 6. Practical Example: Module-to-Module Communication

Suppose the Order Module needs product information.

### Product Module --- `product.service.js`

``` js
const Product = require("./product.model");

async function getProductById(productId) {
    return Product.findById(productId);
}

module.exports = {
    getProductById
};
```

### Product Module --- `index.js`

``` js
const {
    getProductById
} = require("./product.service");

module.exports = {
    getProductById
};
```

The module entry point acts as its public interface. Other modules
should import from this entry point rather than reaching into private
implementation files.

### Order Module --- `order.service.js`

``` js
const {
    getProductById
} = require("../products");

async function createOrder(productId) {
    const product = await getProductById(productId);

    if (!product) {
        throw new Error("Product not found");
    }

    // Continue order creation and validation.
}

module.exports = {
    createOrder
};
```

### What is happening?

-   Order Module knows that it can request product information.
-   It does not need to know how Product Module queries MongoDB.
-   Product Module can change its internal repository implementation
    without requiring every caller to change.

For a production system, define and validate the public contract
carefully. Also consider authorization, stock reservation, transaction
boundaries and concurrent order requests.

------------------------------------------------------------------------

## 7. Database Design and Data Ownership

A modular monolith **can use one shared database**. A shared database
does not automatically make the architecture poorly modular.

The important rule is to define which module owns which data.

Example ownership:

  Data                    Owning module
  ----------------------- ---------------
  Users and credentials   Auth / User
  Product catalogue       Product
  Orders                  Order
  Payment records         Payment

### Good practice

-   A module should write to data it owns.
-   Other modules should use its public service or interface to request
    changes.
-   Avoid directly updating another module's collections or tables.
-   Keep business rules close to the data they protect.
-   Use database transactions where multiple database changes must
    succeed or fail together and the database supports the required
    transaction semantics.

``` mermaid
flowchart TB
    subgraph App["One Application"]
        O["Order Module"]
        P["Product Module"]
        Pay["Payment Module"]
    end
    O -->|"Public API"| P
    O -->|"Public API"| Pay
    O --> OD[("Orders data")]
    P --> PD[("Products data")]
    Pay --> PayD[("Payments data")]
```

The diagram shows logical ownership. These data stores may be separate
schemas or collections inside the same physical database.

------------------------------------------------------------------------

## 8. Advantages

1.  **Simpler deployment:** One application artifact and deployment
    pipeline.
2.  **Better maintainability:** Clear module boundaries make code easier
    to understand.
3.  **Fast internal communication:** Modules can call one another
    in-process.
4.  **Lower operational complexity:** No need to operate a separate
    service for every module.
5.  **Clear ownership:** Teams can work on different modules with agreed
    contracts.
6.  **Future flexibility:** A well-isolated module may be extracted into
    a separate service if there is a real need.

## 9. Disadvantages

1.  **Single deployment unit:** The whole application is generally
    deployed together.
2.  **Limited independent scaling:** You usually scale the application
    rather than one module alone.
3.  **Shared resource impact:** CPU, memory or event-loop pressure in
    one area can affect other modules in the same process.
4.  **Boundary erosion:** Without discipline, developers may introduce
    direct cross-module dependencies.
5.  **Extraction is not automatic:** Turning a module into a
    microservice requires network contracts, independent data ownership,
    failure handling and deployment changes.

------------------------------------------------------------------------

## 10. Modular Monolith vs Microservices

  -----------------------------------------------------------------------
  Feature                 Modular Monolith        Microservices
  ----------------------- ----------------------- -----------------------
  Deployment              Single unit             Multiple independent
                                                  services

  Runtime                 Usually one application Multiple independently
                          process                 running services

  Communication           Often in-process        Usually network-based

  Scaling                 Usually whole           Services can scale
                          application             independently

  Data                    May share a database    Each service should own
                          with ownership          its data
                          boundaries              

  Operations              Simpler                 More complex

  Failure isolation       Limited within one      Can be stronger with
                          process                 proper isolation

  Best fit                Many small-to-medium    Systems needing
                          and growing systems     independent deployment
                                                  or scaling
  -----------------------------------------------------------------------

``` mermaid
flowchart TB
    subgraph MM["Modular Monolith"]
        MAPP["One Application"]
        MAPP --> MA["Auth"]
        MAPP --> MP["Products"]
        MAPP --> MO["Orders"]
        MAPP --> MPAY["Payments"]
    end

    subgraph MS["Microservices"]
        GW["API Gateway"]
        GW --> S1["Auth Service"]
        GW --> S2["Product Service"]
        GW --> S3["Order Service"]
        GW --> S4["Payment Service"]
        S1 --> D1[("Auth DB")]
        S2 --> D2[("Product DB")]
        S3 --> D3[("Order DB")]
        S4 --> D4[("Payment DB")]
    end
```

Microservices are not automatically better. They introduce network
latency, partial failures, distributed tracing, service discovery, data
consistency and deployment complexity.

------------------------------------------------------------------------

## 11. When Should You Choose a Modular Monolith?

Choose it when:

-   Your codebase is growing and needs stronger organization.
-   Multiple developers work on the same application.
-   You need clear business boundaries.
-   Independent deployment of every module is not yet necessary.
-   You want to avoid premature microservices complexity.
-   You may need to extract selected modules later.

A modular monolith is often a sensible starting architecture for a new
product that has meaningful domain complexity but does not yet require
independently deployed services.

------------------------------------------------------------------------

## 12. Interview Questions and Answers

### Q1. What is a Modular Monolith?

A Modular Monolith is a single deployable application divided internally
into well-defined modules, each responsible for a specific business
domain.

### Q2. What is the difference between a Monolith and a Modular Monolith?

Both are deployed as one unit. A modular monolith enforces clear module
boundaries, encapsulation and controlled communication, whereas a
traditional monolith may allow tightly coupled code.

### Q3. Can a Modular Monolith use a single database?

Yes. It can use a shared database, but each module should maintain
ownership of its data and avoid directly modifying another module's
data.

### Q4. Can a Modular Monolith be converted into Microservices?

Yes. Well-isolated modules can be extracted, but extraction requires
additional work such as API contracts, independent data ownership,
network communication, deployment and failure handling.

### Q5. Why is in-process communication faster?

Modules can generally call functions directly within the same process,
avoiding network round trips and serialization overhead.

### Q6. Does a Modular Monolith support independent scaling?

Not usually at module level. The application is generally scaled as a
whole, although individual internal workloads can sometimes be optimized
or moved to separate workers.

### Q7. What are high cohesion and low coupling?

High cohesion means related responsibilities stay together. Low coupling
means modules depend minimally on each other's internal details.

------------------------------------------------------------------------

## 13. Quick Revision

  -----------------------------------------------------------------------
  Concept                             One-line meaning
  ----------------------------------- -----------------------------------
  Modular Monolith                    One deployable application,
                                      multiple well-defined modules

  Module                              A unit responsible for a business
                                      capability

  High Cohesion                       Related functionality stays
                                      together

  Low Coupling                        Modules avoid unnecessary
                                      dependencies

  Encapsulation                       Hide internal implementation

  Module Boundary                     Defines what a module owns and
                                      exposes

  Public Interface                    Approved way to communicate with a
                                      module

  Data Ownership                      Each module controls its own
                                      business data
  -----------------------------------------------------------------------

### Remember this

**Modular Monolith = Single Deployment + Clear Module Boundaries +
Controlled Communication.**

------------------------------------------------------------------------

## 14. MCQ Practice

**1. What is the defining deployment characteristic of a Modular
Monolith?**

A. Every module is deployed separately\
B. The application is deployed as one unit\
C. Every module runs on a different server\
D. It does not require a runtime

**Answer:** B

**2. What does high cohesion mean?**

A. Unrelated code in one module\
B. Every module uses a different database\
C. Related responsibilities stay together\
D. Modules cannot communicate

**Answer:** C

**3. How should the Order Module access Product Module functionality?**

A. Directly modify its database\
B. Access private repository files\
C. Use its public service or interface\
D. Duplicate all product logic

**Answer:** C

**4. Can a Modular Monolith have one shared database?**

A. Yes, with clear data ownership\
B. No, never\
C. Only when using SQL\
D. Only when using MongoDB

**Answer:** A

**5. What is a common limitation of a Modular Monolith?**

A. It cannot have modules\
B. It cannot use APIs\
C. Independent module deployment is not the default\
D. It cannot scale horizontally

**Answer:** C

------------------------------------------------------------------------

## 15. Learning Check

Before moving to Microservices, make sure you can explain:

-   [ ] What is a Modular Monolith?
-   [ ] Traditional Monolith vs Modular Monolith
-   [ ] High Cohesion and Low Coupling
-   [ ] Encapsulation and Module Boundaries
-   [ ] Module-to-module communication in Node.js
-   [ ] Database ownership
-   [ ] Modular Monolith vs Microservices
-   [ ] Advantages, disadvantages and use cases

**Next Topic:** 6.3 Microservices Architecture
