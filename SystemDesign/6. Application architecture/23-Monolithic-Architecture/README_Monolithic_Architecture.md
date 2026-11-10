# Monolithic Architecture

> System Design --- Application Architecture \| Hinglish + English Notes
> \| Node.js + Express

## 1. What is Monolithic Architecture?

**Monolithic Architecture** is a software architecture pattern in which
an application is built and deployed as a single unit.

Simple words mein: application ke multiple functional modules ek hi
application ke andar hote hain aur generally ek saath deploy hote hain.

Example: E-commerce backend mein ye modules ho sakte hain: -
Authentication - User Management - Product Management - Order
Management - Payment - Notification

Ye modules logically separate ho sakte hain, lekin same backend
application ka part hote hain.

**Important:** Monolith ka matlab ye nahi ki saara code ek file mein
likha ho. Aap folders, layers aur modules ke through code organize kar
sakte ho.

## 2. Architecture Diagram

``` mermaid
flowchart TB
    U[Users / Client] --> API[Single Backend Application]
    subgraph APP["Monolithic Application — One Deployable Unit"]
      AUTH[Authentication Module]
      USER[User Module]
      PRODUCT[Product Module]
      ORDER[Order Module]
      PAYMENT[Payment Module]
      NOTIFY[Notification Module]
    end
    API --> APP
    APP --> DB[(Database)]
    classDef client fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    classDef module fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef database fill:#fef3c7,stroke:#d97706,color:#78350f
    class U,API client
    class AUTH,USER,PRODUCT,ORDER,PAYMENT,NOTIFY module
    class DB database
```

Diagram mein single database dikhaya gaya hai, lekin monolithic
application multiple databases bhi use kar sakti hai. Architecture ki
defining property single deployable application hai, not necessarily one
database.

## 3. How It Works

Suppose user e-commerce website par order place karta hai:

1.  Client `POST /api/orders` request bhejta hai.
2.  Express Order Controller request receive karta hai.
3.  Order Service product aur stock validate karti hai.
4.  Payment Service payment workflow execute karti hai.
5.  Order database mein save hota hai.
6.  Notification module confirmation bhejne ka kaam kar sakta hai.

Ye modules same application process/codebase ke andar function calls ke
through interact kar sakte hain. External payment provider ya email
provider ke calls network par honge.

``` mermaid
sequenceDiagram
    participant C as Client
    participant API as Express API
    participant O as Order Module
    participant P as Payment Module
    participant DB as Database
    participant N as Notification Module
    C->>API: POST /api/orders
    API->>O: createOrder()
    O->>P: processPayment()
    P-->>O: Payment result
    O->>DB: Save order
    DB-->>O: Saved
    O-->>API: Order result
    API-->>C: HTTP response
    O->>N: Send confirmation
```

*Production systems often move non-critical notification work to a
background queue so the request does not wait for email delivery.*

## 4. Node.js Project Structure

``` text
ecommerce-backend/
│
├── controllers/
│   ├── userController.js
│   ├── productController.js
│   ├── orderController.js
│   └── paymentController.js
│
├── models/
│   ├── User.js
│   ├── Product.js
│   └── Order.js
│
├── routes/
│   ├── userRoutes.js
│   ├── productRoutes.js
│   ├── orderRoutes.js
│   └── paymentRoutes.js
│
├── services/
│   ├── userService.js
│   ├── orderService.js
│   └── paymentService.js
│
├── middleware/
├── config/
├── app.js
└── server.js
```

### Express application example

``` js
const express = require("express");
const app = express();

app.use(express.json());

// Different functional modules, same application
app.use("/api/users", require("./routes/userRoutes"));
app.use("/api/products", require("./routes/productRoutes"));
app.use("/api/orders", require("./routes/orderRoutes"));
app.use("/api/payments", require("./routes/paymentRoutes"));

app.listen(5000, () => {
  console.log("Server running on port 5000");
});
```

Yahan users, products, orders aur payments ke routes alag hain, lekin
sab ek hi Express application mein run ho rahe hain.

## 5. Advantages of Monolithic Architecture

  -----------------------------------------------------------------------
  Advantage                           Explanation
  ----------------------------------- -----------------------------------
  Easy initial development            Starting mein project setup aur
                                      development relatively simple

  Simple deployment                   Generally one application
                                      build/deploy karni hoti hai

  Easier debugging                    Ek codebase aur centralized logs
                                      mein debugging convenient ho sakti
                                      hai

  Simple testing                      Modules ko same application
                                      environment mein test kar sakte
                                      hain

  Lower operational overhead          Multiple independent services
                                      manage nahi karni padti

  In-process communication            Internal function calls network
                                      calls se simpler aur faster ho
                                      sakti hain
  -----------------------------------------------------------------------

## 6. Disadvantages of Monolithic Architecture

  -----------------------------------------------------------------------
  Disadvantage                        Explanation
  ----------------------------------- -----------------------------------
  Tight coupling risk                 Poor design mein modules ek doosre
                                      par heavily dependent ho jaate hain

  Scaling limitations                 Ek module ke load ke liye poori
                                      application scale karni pad sakti
                                      hai

  Deployment coupling                 Small change ke liye bhi complete
                                      application redeploy ho sakti hai

  Large codebase                      Application grow hone par
                                      maintenance difficult ho sakti hai

  Technology constraints              Different modules ko independently
                                      different stacks par deploy karna
                                      difficult hota hai

  Shared failure/resource impact      Resource-heavy component same
                                      process/host ke resources affect
                                      kar sakta hai
  -----------------------------------------------------------------------

**Important:** Monolithic architecture automatically bad architecture
nahi hai. A well-structured monolith production mein maintainable aur
scalable ho sakta hai.

## 7. Real-World E-commerce Example

``` mermaid
flowchart TB
    C[Customer] --> APP[Single E-commerce Backend]
    subgraph M["Modules inside the same application"]
      A[Auth & Users]
      P[Products & Inventory]
      O[Orders]
      PAY[Payments]
      N[Notifications]
    end
    APP --> M
    M --> DB[(Application Database)]
    classDef app fill:#dbeafe,stroke:#2563eb,color:#1e3a8a
    classDef modules fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef data fill:#fef3c7,stroke:#d97706,color:#78350f
    class C,APP app
    class A,P,O,PAY,N modules
    class DB data
```

Suppose Payment module mein bug fix karna hai. Traditional monolithic
deployment mein complete backend application rebuild aur redeploy karni
pad sakti hai---even if only Payment code changed.

## 8. When to Use Monolith?

Monolith often makes sense when: - Project small ya medium-sized hai. -
Team small hai. - Requirements rapidly evolve ho rahi hain. -
Independent service deployment ki abhi need nahi. - Infrastructure
simple rakhna hai. - Product/startup early stage mein hai.

Examples: - College Management System - Blog Application - Small
E-commerce Platform - Admin Dashboard - Early-stage SaaS application

## 9. Monolith vs Microservices

  -----------------------------------------------------------------------
  Feature                 Monolith                Microservices
  ----------------------- ----------------------- -----------------------
  Application             Single deployable unit  Multiple independently
                                                  deployable services

  Code organization       One application         Multiple service
                          codebase is common      codebases or projects

  Deployment              Usually together        Independently

  Scaling                 Usually whole           Individual services
                          application             

  Communication           In-process calls common Network communication
                                                  common

  Operational complexity  Initially lower         Usually higher

  Data ownership          Shared database is      Service-owned data is
                          common                  common
  -----------------------------------------------------------------------

Microservices automatically better nahi hoti. Unke saath network
failures, distributed tracing, service discovery, data consistency aur
deployment complexity bhi aati hain.

## 10. Interview Questions

**Q1. What is Monolithic Architecture?**

Monolithic architecture is a software design approach in which an
application is developed and deployed as a single unit containing
multiple functional modules.

**Q2. Can a monolithic application have separate modules?**

Yes. Authentication, products, orders and payments can be logically
separate modules within the same application.

**Q3. Is Monolithic Architecture scalable?**

Yes. A monolith can scale vertically or horizontally. However, scaling
individual modules independently is generally difficult.

**Q4. What is a common disadvantage of a monolith?**

As the application grows, tight coupling, deployment coupling and a
large codebase can make maintenance more challenging.

**Q5. Is monolith suitable for startups?**

Often yes. It can enable faster initial development with less
infrastructure and operational complexity.

**Q6. Does monolith mean one database?**

No. A monolith can use one or multiple databases. Its defining
characteristic is that the application is deployed as one unit.

**Q7. Does monolith mean all code is in one file?**

No. It can have well-organized controllers, services, models, routes and
modules.

## 11. Quick Revision

-   Monolith = Single deployable application.
-   Multiple functional modules = Same application.
-   Deployment = Generally complete application together.
-   Communication = Internal function/method calls are common.
-   Scaling = Usually application-level.
-   Advantages = Simple development, testing and operations.
-   Disadvantages = Deployment coupling, scaling limitations, growing
    codebase.
-   Best fit = Small teams, early-stage products and applications
    without independent deployment needs.
-   Monolith does not mean one file or necessarily one database.

## 12. MCQ Practice

**Q1. Monolithic Architecture mein application kaise deploy hoti hai?**

A. Every module independently\
B. As a single deployable unit\
C. Only database is deployed\
D. Only frontend is deployed

**Q2. Kya monolith mein separate functional modules ho sakte hain?**

A. No\
B. Yes\
C. Only two modules\
D. Only one route

**Q3. Traditional monolith ki common scaling limitation kya hai?**

A. Individual modules ko independently scale karna difficult ho sakta
hai\
B. Scaling impossible hai\
C. Database use nahi kar sakte\
D. APIs create nahi kar sakte

**Q4. Small startup ke liye monolith useful kyun ho sakta hai?**

A. No coding required\
B. Lower initial infrastructure complexity\
C. It is always faster than every architecture\
D. It never needs maintenance

**Q5. Monolith ka matlab kya saara code ek file mein hona hai?**

A. Yes\
B. No\
C. Only in Node.js\
D. Only in Java

**Q6. Monolithic architecture ki defining property kya hai?**

A. One database only\
B. Single deployable application unit\
C. No modules\
D. No API

### Answer Key

1-B, 2-B, 3-A, 4-B, 5-B, 6-B

------------------------------------------------------------------------

## Further Learning

-   [Martin Fowler --- Monolith
    First](https://martinfowler.com/bliki/MonolithFirst.html)
-   [Martin Fowler ---
    Microservices](https://martinfowler.com/articles/microservices.html)
-   [Microsoft --- Architecture
    Styles](https://learn.microsoft.com/en-us/azure/architecture/guide/architecture-styles/)
-   [Express.js Documentation](https://expressjs.com/)
