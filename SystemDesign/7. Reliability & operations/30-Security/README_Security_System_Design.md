# Security in System Design

> Practical, interview-ready notes covering authentication,
> authorization, least privilege, defense in depth, password hashing,
> encryption, API security, common web vulnerabilities, and
> Node.js/Express examples.

## 1. What is Security in System Design?

**Security** means protecting an application, its users, data, and
infrastructure from unauthorized access, attacks, and misuse.

For an e-commerce platform such as NexusCart, security should ensure: -
Users can access only their own accounts and permitted resources. -
Sellers can manage only the resources they are authorized to manage. -
Admin operations are restricted to trusted administrators. - Passwords,
tokens, and sensitive data are protected. - APIs and databases are
protected against malicious requests. - Suspicious activity can be
detected and investigated.

Security is not a single feature. It is a property of the entire system.

## 2. Authentication vs Authorization

### Authentication --- Who are you?

Verifies the identity of a user or service.

Example: A user logs in using an email address and password.

### Authorization --- What are you allowed to do?

Checks whether an authenticated identity has permission to perform an
action.

Example: Only an admin can delete another user's account.

``` mermaid
flowchart TD
    A[Incoming Request] --> B[Authentication]
    B --> C{Identity Valid?}
    C -->|No| D[401 Unauthorized]
    C -->|Yes| E[Authorization]
    E --> F{Permission Allowed?}
    F -->|No| G[403 Forbidden]
    F -->|Yes| H[Allow Request]
```

  Status             Meaning
  ------------------ --------------------------------------------------
  401 Unauthorized   Authentication is missing or invalid
  403 Forbidden      Identity is known but permission is insufficient

**Remember:** Authentication = identity. Authorization = permission.

## 3. Principle of Least Privilege

Give each user, service, and process only the permissions required to
perform its task.

Example:

  Role                   Example permissions
  ---------------------- -----------------------------------------------
  User                   View products and place own orders
  Seller                 Manage own products and seller orders
  Admin                  Manage users, sellers, and platform resources
  Notification service   Send notifications only

A notification service should not have permission to change payment
records if it does not need that capability.

Use separate service identities, scoped database accounts, and narrowly
scoped cloud permissions.

## 4. Defense in Depth

**Defense in Depth** means using multiple security layers rather than
relying on one control.

``` mermaid
flowchart TD
    U[User / Internet] --> N[Network Controls: Firewall, WAF]
    N --> T[Transport Security: TLS]
    T --> A[Authentication]
    A --> Z[Authorization]
    Z --> V[Input Validation]
    V --> APP[Application]
    APP --> DB[Database Access Controls]
    DB --> ENC[Encryption and Backups]
    APP --> OBS[Audit Logs and Monitoring]
```

Example layers: 1. Network controls: firewalls, security groups, and
network segmentation. 2. Transport security: HTTPS/TLS. 3.
Authentication: verify identity. 4. Authorization: enforce permissions.
5. Application security: validation and safe query construction. 6. Data
security: least-privilege database access and encryption. 7. Detection:
audit logs and monitoring.

If one layer fails, other controls can reduce the impact.

## 5. Encryption vs Hashing

### Encryption

Encryption transforms data so it can be recovered only by someone with
the appropriate key.

Used for: - Sensitive stored data. - Database backups. - Network
communication.

### Hashing

Hashing transforms input into a one-way digest. It is useful for
password verification when a password-specific hashing algorithm is
used.

  Encryption                       Password hashing
  -------------------------------- ----------------------------
  Reversible with the right key    Designed to be one-way
  Uses encryption and decryption   Uses hash and verification
  Protects confidential data       Protects stored passwords
  Example: AES                     Example: Argon2id, bcrypt

**Important:** Do not store plaintext passwords. Do not use fast
general-purpose hashes such as plain SHA-256 for password storage. Use a
password-hashing algorithm such as Argon2id or bcrypt with appropriate
parameters.

### Password hashing with bcrypt

Install:

``` bash
npm install bcrypt
```

Hash a password at registration:

``` javascript
const bcrypt = require("bcrypt");

const password = "example-password";

// Store this hash, never the original password.
const passwordHash = await bcrypt.hash(password, 12);
```

Verify during login:

``` javascript
const isValid = await bcrypt.compare(
  submittedPassword,
  user.passwordHash
);

if (!isValid) {
  return res.status(401).json({
    message: "Invalid credentials"
  });
}
```

Use a library's recommended work factor and benchmark it for your
production environment. Never log passwords.

## 6. Encryption in Transit vs Encryption at Rest

### Encryption in Transit

Protects data while it travels between clients, services, and databases.

Example: HTTPS using TLS.

### Encryption at Rest

Protects data stored on disks, database storage, and backups.

Example: Encrypted database volumes and encrypted backup storage.

Production systems commonly need both.

## 7. JWT and Session Security

Authentication systems often use server-side sessions or tokens such as
JWTs.

### JWT basics

A JWT commonly contains: - Header - Payload - Signature

A signed JWT is not automatically encrypted. Its payload can generally
be decoded by whoever possesses it. Do not put passwords, secrets, or
sensitive personal data in the payload.

Security practices: 1. Verify the signature using a trusted library. 2.
Validate issuer, audience, expiration, and allowed algorithms. 3. Use
short-lived access tokens where appropriate. 4. Rotate refresh tokens
and detect reuse. 5. Keep signing keys in a secrets manager. 6. Support
revocation or session invalidation where required. 7. Never trust a user
ID or role supplied only by the client.

### Token storage

For browser applications, storage decisions require an XSS and CSRF
threat assessment: - `HttpOnly`, `Secure`, appropriately configured
`SameSite` cookies can reduce token theft through JavaScript access. -
Cookie-based authentication requires appropriate CSRF protections. -
`localStorage` is accessible to JavaScript, so an XSS vulnerability can
expose stored tokens.

There is no storage option that makes an application automatically
secure. Apply layered controls.

## 8. Secrets Management

Secrets include: - Database passwords. - JWT signing keys. - API keys. -
Cloud credentials. - Payment provider secrets.

Never hardcode secrets in source code or commit `.env` files.

Example `.env`:

``` env
PORT=5000
MONGODB_URI=your-database-connection-string
JWT_SECRET=your-long-random-secret
```

Load environment variables:

``` bash
npm install dotenv
```

``` javascript
require("dotenv").config();

const databaseUrl = process.env.MONGODB_URI;
```

Add `.env` to `.gitignore`:

``` gitignore
.env
.env.*
!.env.example
```

Production best practices: - Use a managed secrets manager or secure
deployment secret store. - Restrict access to each secret. - Rotate
compromised or expired secrets. - Avoid printing secrets in logs. - Use
separate credentials for development, staging, and production.

## 9. Input Validation and Injection

Never trust incoming client data.

Validate: - Type and format. - Required fields. - Length and allowed
ranges. - IDs and pagination limits. - Business rules and ownership.

### NoSQL injection example

Unsafe pattern:

``` javascript
// Do not pass an untrusted object directly into a query.
const user = await User.findOne(req.body);
```

Safer approach:

``` javascript
const { email } = req.body;

if (typeof email !== "string") {
  return res.status(400).json({
    message: "Invalid email"
  });
}

const user = await User.findOne({
  email: email.toLowerCase()
});
```

Use schema validation, allowlisted fields, and safe query construction.
Do not rely only on blocking special characters.

For SQL databases, use parameterized queries or prepared statements
rather than building SQL by string concatenation.

## 10. Common Web Vulnerabilities

### 10.1 SQL / NoSQL Injection

An attacker manipulates query input to change the meaning of a database
operation.

Defences: - Parameterized SQL queries. - Safe query construction. -
Input schema validation. - Least-privilege database accounts.

### 10.2 Cross-Site Scripting (XSS)

Malicious script runs in another user's browser.

Defences: - Context-aware output encoding. - Avoid unsafe HTML
insertion. - Sanitize permitted rich HTML. - Use a Content Security
Policy (CSP). - Keep dependencies updated.

### 10.3 Cross-Site Request Forgery (CSRF)

An attacker tricks a user's browser into sending an unwanted
authenticated request, commonly when credentials are automatically
attached as cookies.

Defences: - CSRF tokens where appropriate. - SameSite cookie settings. -
Origin/Referer validation as an additional control. - Avoid
state-changing GET endpoints.

### 10.4 Broken Access Control / IDOR

An attacker changes a resource ID and accesses another user's data.

Unsafe idea:

``` javascript
const order = await Order.findById(req.params.orderId);
```

Safer ownership-scoped query for a normal user:

``` javascript
const order = await Order.findOne({
  _id: req.params.orderId,
  user: req.user.id
});

if (!order) {
  return res.status(404).json({
    message: "Order not found"
  });
}
```

Admin access should be handled through a separate, explicit
authorization rule.

### 10.5 Brute Force and Credential Stuffing

Attackers repeatedly try passwords or reused credentials.

Defences: - Rate limiting. - Progressive delays or risk-based
challenges. - Multi-factor authentication (MFA). - Secure password reset
workflows. - Monitoring suspicious login patterns.

## 11. Rate Limiting

Rate limiting controls how many requests a client can make during a time
window.

Example:

``` bash
npm install express-rate-limit
```

``` javascript
const rateLimit = require("express-rate-limit");

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    message: "Too many login attempts. Try again later."
  }
});

app.use("/auth/login", loginLimiter);
```

This is a basic example. In a multi-instance deployment, use a shared
store so limits are coordinated across instances. Configure proxy trust
carefully, and choose limits based on the endpoint and abuse risk.

## 12. WAF --- Web Application Firewall

A **WAF** filters HTTP traffic and can help detect or block common web
attack patterns.

It can provide rules for: - Suspicious request patterns. - Common
injection attempts. - Known malicious IPs or traffic. - Rate-based
protections.

A WAF is an additional layer, not a replacement for secure application
code, authorization, or validation.

## 13. Audit Logging and Security Monitoring

Audit logs record security-relevant actions, such as: - Successful and
failed logins. - Password and email changes. - Role or permission
changes. - Admin actions. - Sensitive data access. - Token or session
revocation.

Log enough context to investigate events, but never log passwords,
access tokens, API keys, or unnecessary sensitive data.

Combine audit logs with alerts for suspicious patterns.

## 14. OWASP Top 10

The OWASP Top 10 is a widely used awareness document describing major
web application security risk categories. Always check the current
official edition when using it as a project checklist.

Commonly discussed areas include: - Broken Access Control. -
Cryptographic Failures. - Injection. - Security Misconfiguration. -
Vulnerable and Outdated Components. - Identification and Authentication
Failures. - Security Logging and Monitoring Failures.

Security reviews should consider the full current OWASP list and the
application's specific threat model.

## 15. Node.js / Express Security Checklist

-   [ ] Use HTTPS/TLS in production.
-   [ ] Hash passwords with Argon2id or bcrypt.
-   [ ] Validate authentication tokens and their claims.
-   [ ] Enforce authorization on every protected resource.
-   [ ] Scope user queries to the authenticated user's ownership.
-   [ ] Validate and allowlist incoming fields.
-   [ ] Use safe database query patterns.
-   [ ] Configure secure cookies and CSRF protections where applicable.
-   [ ] Apply rate limiting to login and sensitive endpoints.
-   [ ] Store secrets outside source control.
-   [ ] Restrict database and service permissions.
-   [ ] Configure security headers and an appropriate CSP.
-   [ ] Keep dependencies and runtimes patched.
-   [ ] Redact sensitive values from logs.
-   [ ] Back up and encrypt important data.
-   [ ] Monitor and audit security-relevant activity.

## 16. Interview Questions

**Q1. What is the difference between authentication and
authorization?**\
Authentication verifies identity; authorization determines which actions
or resources that identity may access.

**Q2. What is the principle of least privilege?**\
Give each identity only the minimum permissions necessary to do its job.

**Q3. What is Defense in Depth?**\
Using multiple independent security layers so one failed control does
not expose the entire system.

**Q4. Why should passwords be hashed instead of encrypted?**\
Password verification does not require recovering the original password.
A slow, salted password-hashing algorithm reduces the impact of a stolen
password database.

**Q5. What is the difference between encryption in transit and at
rest?**\
In-transit encryption protects data moving over networks; at-rest
encryption protects stored data.

**Q6. Is a JWT payload encrypted?**\
Not by default. A signed JWT protects integrity, but its payload is
normally readable. Do not put secrets in it.

**Q7. What is XSS?**\
A vulnerability that allows attacker-controlled script to execute in
another user's browser.

**Q8. What is CSRF?**\
An attack that tricks a browser into sending an unwanted authenticated
request.

**Q9. What is NoSQL injection?**\
An attack that manipulates an application's database query through
untrusted input.

**Q10. What is rate limiting?**\
Restricting request frequency to help protect services from abuse and
excessive traffic.

**Q11. What is a WAF?**\
A Web Application Firewall filters HTTP traffic and can block suspicious
or malicious request patterns.

**Q12. What is IDOR?**\
Insecure Direct Object Reference is an access-control flaw where
changing an object identifier can expose another user's resource.

## 17. Quick Revision

  Concept              Remember
  -------------------- --------------------------------------
  Authentication       Who are you?
  Authorization        What can you access?
  Least Privilege      Minimum permissions
  Defense in Depth     Multiple security layers
  Encryption           Reversible with the right key
  Password hashing     One-way password verification
  TLS                  Protects data in transit
  Encryption at rest   Protects stored data
  XSS                  Malicious script in browser
  CSRF                 Forged authenticated browser request
  Injection            Untrusted input changes a query
  Rate limiting        Restricts request frequency
  WAF                  Filters web traffic
  IDOR                 Missing object-level access control

## 18. Learning Checklist

-   [ ] Understand authentication vs authorization.
-   [ ] Apply least privilege and defense in depth.
-   [ ] Understand encryption vs password hashing.
-   [ ] Implement secure password hashing and verification.
-   [ ] Understand TLS and encryption at rest.
-   [ ] Understand JWT validation and session security.
-   [ ] Keep secrets out of source control.
-   [ ] Validate inputs and prevent injection.
-   [ ] Understand XSS, CSRF, and IDOR.
-   [ ] Configure rate limiting.
-   [ ] Understand WAF and security headers.
-   [ ] Add safe audit logging and monitoring.
-   [ ] Review the current OWASP Top 10.

------------------------------------------------------------------------

**Section completed:** Reliability & Operations --- High Availability,
Failover, Observability, Disaster Recovery, and Security.
