# Nginx Domain Configuration — Complete Practical Notes
### Easy English + Hinglish | Ubuntu (WSL2) | Beginner-Friendly | Practical + Interview Ready

> **Goal:** Learn how two websites can use readable hostnames while running on the same Nginx server and HTTP port (`80`).
>
> **Our lab:** `site1.test` → `/var/www/mywebsite` and `site2.test` → `/var/www/website2`

## Table of Contents
1. [What are we building?](#1-what-are-we-building)
2. [Important terms](#2-important-terms)
3. [Complete request flow](#3-complete-request-flow)
4. [Windows hosts file](#4-windows-hosts-file)
5. [Nginx server blocks](#5-nginx-server-blocks)
6. [sites-available vs sites-enabled](#6-sites-available-vs-sites-enabled)
7. [Enable, test, and reload](#7-enable-test-and-reload)
8. [How Nginx selects a website](#8-how-nginx-selects-a-website)
9. [Verification commands](#9-verification-commands)
10. [Troubleshooting](#10-troubleshooting)
11. [Security and production notes](#11-security-and-production-notes)
12. [Interview questions](#12-interview-questions)
13. [Quick revision](#13-quick-revision)
14. [Practice quiz](#14-practice-quiz)

---

## 1. What are we building?

Earlier, the two sites used different ports:

| Website | URL | Document root |
|---|---|---|
| Website 1 | `http://localhost:8080` | `/var/www/mywebsite` |
| Website 2 | `http://localhost:8081` | `/var/www/website2` |

Now we want easier local URLs:

| Website | Local testing URL | Document root |
|---|---|---|
| Website 1 | `http://site1.test` | `/var/www/mywebsite` |
| Website 2 | `http://site2.test` | `/var/www/website2` |

Both hostnames resolve to the local machine, and both use HTTP port `80`. Nginx selects the website based on the requested hostname. This is called **name-based virtual hosting**.

### Visual overview

```text
Browser: http://site1.test
          |
          v
Windows hosts file
site1.test -> 127.0.0.1
          |
          v
Nginx on port 80 (Ubuntu/WSL)
          |
          v
HTTP Host header: site1.test
          |
          v
Nginx matches server_name site1.test
          |
          v
/var/www/mywebsite/index.html
          |
          v
HTML response -> Browser renders page
```

For `site2.test`, the same flow happens, but Nginx selects `/var/www/website2/`.

> **Important:** These are local testing hostnames. We did **not** purchase or publicly register a domain. The Windows hosts-file mapping applies to this computer only.

---

## 2. Important terms

| Term | Easy meaning |
|---|---|
| **Hostname** | A readable name used to reach a host, e.g. `site1.test`. |
| **IP address** | Network address. `127.0.0.1` is the IPv4 loopback address. |
| **Loopback** | Lets a computer refer to itself. |
| **Port** | Identifies a service endpoint. HTTP normally uses port `80`. |
| **DNS** | System used to resolve domain names/hostnames to IP addresses. |
| **Hosts file** | Local, manually maintained hostname-to-IP mappings. |
| **Server block** | Nginx rules for a virtual host/site. |
| **`server_name`** | Hostnames that should match a server block. |
| **`root`** | Base directory from which Nginx serves static files. |
| **HTTP `Host` header** | Tells the HTTP server which hostname the client requested. |
| **Virtual hosting** | Serving multiple sites from one server, often by hostname. |

### Domain vs URL

```text
http://site1.test:8080/products?id=5
|---| |---------| |--| |-------------|
scheme  hostname   port  path + query
```

- `http://` is the scheme/protocol.
- `site1.test` is the hostname.
- `:8080` is an explicitly specified port.
- `/products?id=5` is the path and query string.

If the port is omitted from an HTTP URL, the browser normally uses port `80`. HTTPS normally uses port `443`.

### What does `.test` mean?

`.test` is reserved for testing use. It is useful for local labs and examples and does not require purchasing a public domain.

---

## 3. Complete request flow

When you enter `http://site1.test` in the browser, the process is approximately:

1. **Parse URL:** Browser sees HTTP and hostname `site1.test`. Since no port is specified, it uses port `80`.
2. **Resolve hostname:** Windows hostname resolution uses our hosts-file entry to map `site1.test` to `127.0.0.1`.
3. **Connect locally:** Browser connects to the local machine on port `80`. In our WSL2 setup, Windows localhost forwarding allows the request to reach Nginx in Ubuntu.
4. **Send HTTP request:** The request includes `Host: site1.test`.
5. **Select server block:** Nginx matches the request hostname against configured `server_name` values for the relevant listening address/port.
6. **Choose file:** The selected block's `root`, `index`, and `location` rules determine which file to serve.
7. **Return response:** Nginx returns an HTTP status and content, often HTML for the homepage.
8. **Render:** Browser interprets the HTML and displays the page.

Example HTTP request:

```http
GET / HTTP/1.1
Host: site1.test
```

This means: “Give me the `/` resource for hostname `site1.test`.”

For `site2.test`, the Host header is different:

```http
GET / HTTP/1.1
Host: site2.test
```

That hostname difference lets Nginx route requests to different server blocks even when the destination IP and port are the same.

---

## 4. Windows hosts file

### File path

```text
C:\Windows\System32\drivers\etc\hosts
```

### Lines used in our lab

```text
127.0.0.1 site1.test
127.0.0.1 site2.test
```

Each line maps a hostname to an IP address.

### Edit safely

1. Search for Notepad in Windows Start.
2. Right-click Notepad → **Run as administrator**.
3. Open `C:\Windows\System32\drivers\etc\hosts`.
4. If the file does not appear, change the file picker filter to **All files (*.*)**.
5. Add the two lines at the end and save.

### What does `127.0.0.1` mean?

It is the IPv4 loopback address. Traffic is directed back to the local machine. Both hostnames can use it because Nginx distinguishes requests using the HTTP hostname.

### Common mistake

Adding hostnames to the Windows hosts file does **not** create the Nginx configuration. It only helps Windows resolve the names. Nginx still needs matching `server_name` blocks.

Optional check from Windows Command Prompt:

```bat
ping site1.test
ping site2.test
```

Ping can help check name resolution, but ping success/failure alone does not prove HTTP works; ICMP can be blocked or handled differently.

---

## 5. Nginx server blocks

### File we created

```text
/etc/nginx/sites-available/local-domains
```

### Complete configuration

```nginx
server {
    listen 80;
    listen [::]:80;

    server_name site1.test;

    root /var/www/mywebsite;
    index index.html;

    location / {
        try_files $uri $uri/ =404;
    }
}

server {
    listen 80;
    listen [::]:80;

    server_name site2.test;

    root /var/www/website2;
    index index.html;

    location / {
        try_files $uri $uri/ =404;
    }
}
```

Both server blocks can listen on port `80`; their different hostnames allow Nginx to choose the matching block.

### Directive-by-directive explanation

#### `server { ... }`
Defines a virtual server configuration. We use one block for each hostname/site.

#### `listen 80;`
Listens for IPv4 HTTP connections on port `80`, depending on system socket setup.

#### `listen [::]:80;`
Listens on port `80` using the IPv6 wildcard address. Exact IPv4/IPv6 behavior can depend on OS socket settings.

#### `server_name site1.test;`
Declares the hostname this server block should match. Nginx compares it with the request hostname, normally supplied through the HTTP `Host` header.

#### `root /var/www/mywebsite;`
Sets the document-root base path for requests handled by this block.

For example, `/about.html` normally maps to:

```text
/var/www/mywebsite/about.html
```

In the second block, the same path maps to:

```text
/var/www/website2/about.html
```

#### `index index.html;`
Lists the default index file Nginx looks for when a directory is requested, such as `/`.

#### `location / { ... }`
Defines handling rules for request paths matching `/`. This is the general prefix location for paths beginning with `/`.

#### `try_files $uri $uri/ =404;`
Checks whether the requested URI corresponds to an existing file (`$uri`) or directory (`$uri/`). If neither exists, Nginx returns `404 Not Found`.

### File lookup examples

| Request | Likely lookup |
|---|---|
| `site1.test/` | `/var/www/mywebsite/index.html` |
| `site1.test/about.html` | `/var/www/mywebsite/about.html` |
| `site2.test/` | `/var/www/website2/index.html` |
| `site2.test/missing.html` | 404 if the resource does not exist |

### Why can both blocks use port 80?

The port identifies the listening endpoint. Once the request arrives, Nginx uses the requested hostname to choose among server blocks sharing that address/port.

```text
127.0.0.1:80
    |
    +-- Host: site1.test --> server block 1 --> /var/www/mywebsite
    |
    +-- Host: site2.test --> server block 2 --> /var/www/website2
```

---

## 6. `sites-available` vs `sites-enabled`

On Ubuntu/Debian installations, these folders are a common convention for organizing site configurations.

### `sites-available`

```text
/etc/nginx/sites-available/local-domains
```

Contains the configuration file we created.

### `sites-enabled`

```text
/etc/nginx/sites-enabled/local-domains
```

Contains a symbolic link to the available configuration file. The main Nginx configuration commonly includes files from `sites-enabled`.

We enabled the configuration with:

```bash
sudo ln -s /etc/nginx/sites-available/local-domains \
  /etc/nginx/sites-enabled/local-domains
```

### What is a symbolic link?

A symbolic link is like a filesystem pointer/shortcut to another path. It is not a second independent copy of the configuration.

Check whether the main config includes the enabled folder:

```bash
grep -n "sites-enabled" /etc/nginx/nginx.conf
```

Inspect the enabled link:

```bash
ls -l /etc/nginx/sites-enabled/local-domains
```

**Important:** These folder names are not mandatory Nginx keywords. They are a common packaging/layout convention. Nginx loads whatever configuration files its `include` directives specify.

If `ln -s` reports `File exists`, inspect the existing path first instead of blindly deleting it:

```bash
ls -l /etc/nginx/sites-enabled/local-domains
```

---

## 7. Enable, test, and reload

### Step 1 — Create or edit the file

```bash
sudo nano /etc/nginx/sites-available/local-domains
```

Paste/save the two-server-block configuration from Section 5.

Nano keys:
- `Ctrl + O` — save/write
- `Enter` — confirm filename
- `Ctrl + X` — exit

### Step 2 — Enable configuration

Only if the link does not already exist:

```bash
sudo ln -s /etc/nginx/sites-available/local-domains \
  /etc/nginx/sites-enabled/local-domains
```

### Step 3 — Test configuration

```bash
sudo nginx -t
```

A successful test normally reports that the syntax is OK and the test is successful. If there is an error, read the reported file/line and fix it before reloading.

### Step 4 — Reload Nginx

```bash
sudo service nginx reload
```

Reload asks the running Nginx service to load the new configuration. Test first, reload second.

### Step 5 — Verify

Use the commands in Section 9 to check both hostname routes.

---

## 8. How Nginx selects a website

Nginx first considers the listening address and port. For requests reaching the same address/port, it checks the hostname against configured `server_name` values.

Example:

```http
GET / HTTP/1.1
Host: site2.test
```

Nginx matches:

```nginx
server_name site2.test;
root /var/www/website2;
```

Then it serves the requested resource from that document root.

### What if no hostname matches?

Nginx uses the default server for the relevant listening address/port. If no server is explicitly declared with `default_server`, the first server block loaded for that address/port generally becomes the default. Therefore, a request can still return `200 OK` even if it matched the wrong/default website.

> **Important:** `200 OK` proves that an HTTP response succeeded. It does not prove the intended hostname matched the intended server block. Verify the response body or unique content too.

---

## 9. Verification commands

### A. Confirm both server blocks exist

```bash
cat /etc/nginx/sites-available/local-domains
```

Or show only hostname/root lines:

```bash
grep -nE "server_name|root" /etc/nginx/sites-available/local-domains
```

Expected relevant lines:

```text
server_name site1.test;
root /var/www/mywebsite;
server_name site2.test;
root /var/www/website2;
```

If only the first pair appears, the second block was not saved. Edit the file, add the second block, then test and reload.

### B. Test config and reload

```bash
sudo nginx -t
sudo service nginx reload
```

Run reload only if the config test succeeds.

### C. Test each response body

```bash
curl -s -H "Host: site1.test" http://localhost | head
```

```bash
curl -s -H "Host: site2.test" http://localhost | head
```

`-H "Host: ..."` manually sets the HTTP Host header. It tests Nginx hostname routing without depending on browser hostname resolution.

To inspect response headers:

```bash
curl -I -H "Host: site1.test" http://localhost
curl -I -H "Host: site2.test" http://localhost
```

### D. Compare unique page content

```bash
grep -i "<title" /var/www/mywebsite/index.html
grep -i "<title" /var/www/website2/index.html
```

If both pages have identical content, temporarily change one page's title or heading to make routing easy to distinguish.

### E. Open in browser

```text
http://site1.test
http://site2.test
```

No `:80` is required because port 80 is the default for HTTP.

### F. Optional Windows DNS/hosts cache refresh

If Windows appears to use an old resolution after editing hosts, open Command Prompt as administrator:

```bat
ipconfig /flushdns
```

Then retry the browser.

---

## 10. Troubleshooting

### Problem: `site1.test` opens, but `site2.test` shows Website 1

Possible causes:
- The second server block is missing or was not saved.
- Nginx has not reloaded the updated file.
- The enabled configuration is not the one being loaded.

Check:

```bash
cat /etc/nginx/sites-available/local-domains
sudo nginx -t
sudo nginx -T
```

Ensure the second block contains:

```nginx
server_name site2.test;
root /var/www/website2;
```

If the test succeeds, reload:

```bash
sudo service nginx reload
```

### Problem: Both domains show the Nginx welcome page

Possible causes:
- The default server block is answering.
- The custom configuration is not enabled or loaded.
- The request hostname does not match the expected `server_name`.

Inspect loaded config:

```bash
sudo nginx -T
```

Search its output for `site1.test`, `site2.test`, and `listen 80`.

### Problem: Browser cannot reach the site

Check in order:

1. Confirm Windows hosts entries are saved.
2. Check Nginx in Ubuntu:

   ```bash
   sudo service nginx status
   ```

3. Test local HTTP:

   ```bash
   curl -I http://localhost
   ```

4. Test hostname routing:

   ```bash
   curl -I -H "Host: site1.test" http://localhost
   ```

5. If manual `curl` works but browser hostname resolution fails, re-check the Windows hosts file and optionally flush the DNS cache.

WSL2 localhost forwarding is usually available, but networking can vary by configuration.

### Problem: `nginx -t` reports an error

- Read the reported file and line number.
- Check missing semicolons (`;`).
- Check braces `{}` are balanced.
- Check file paths and directive spelling.
- Do not reload until `sudo nginx -t` succeeds.

### Problem: `ln -s` says `File exists`

Inspect the existing path first:

```bash
ls -l /etc/nginx/sites-enabled/local-domains
```

Do not blindly create a duplicate link or remove existing configuration.

### Problem: `curl` returns 200 but the wrong page

A default server can return `200 OK` for an unmatched hostname. Compare response bodies or unique HTML titles, and inspect loaded configuration using `sudo nginx -T`.

---

## 11. Security and production notes

This setup is for local development.

A public production website usually also needs:
- A registered domain and correct public DNS records.
- Public network routing and firewall/security-group rules.
- HTTPS/TLS certificates and renewal.
- Correct file permissions and only intended files exposed.
- Logs, monitoring, backups, and deployment procedures.

A local hosts-file entry does not make a website publicly accessible. Other computers do not automatically inherit this mapping.

---

## 12. Interview questions

### Q1. What is name-based virtual hosting in Nginx?
**Answer:** It lets Nginx serve multiple websites from the same IP address and port by selecting a server block based on the requested hostname.

### Q2. What is the role of `server_name`?
**Answer:** It declares the hostname(s) that should match a server block. Nginx uses the request hostname, normally from the HTTP `Host` header, to select the matching virtual server.

### Q3. What is the purpose of the Windows hosts file?
**Answer:** It maps local test hostnames like `site1.test` to `127.0.0.1`, allowing the computer to resolve them without public DNS.

### Q4. Why can both sites use port 80?
**Answer:** Both requests arrive at the same listening port, but their HTTP Host headers contain different hostnames. Nginx matches those hostnames to different server blocks.

### Q5. Difference between `root` and `server_name`?
**Answer:** `server_name` helps choose the virtual server; `root` specifies the base directory for serving files for that server.

### Q6. Difference between `sites-available` and `sites-enabled`?
**Answer:** In the common Ubuntu/Debian layout, `sites-available` stores site configurations, while `sites-enabled` contains links to configurations intended to be loaded. The main config commonly includes the enabled directory.

### Q7. Why run `nginx -t` before reload?
**Answer:** It checks configuration syntax/basic validity before applying changes, reducing the chance of loading invalid configuration.

### Q8. Does `200 OK` prove the correct virtual host matched?
**Answer:** No. It only means a successful HTTP response was returned. A default server could respond for an unmatched hostname. Check unique response content.

### Q9. Is `site1.test` a purchased public domain?
**Answer:** No. It is a local testing hostname in this lab, mapped with the local hosts file.

---

## 13. Quick revision

```text
Windows hosts file:
127.0.0.1 site1.test
127.0.0.1 site2.test

Nginx config:
 /etc/nginx/sites-available/local-domains

Website 1:
site1.test -> server_name site1.test
           -> root /var/www/mywebsite

Website 2:
site2.test -> server_name site2.test
           -> root /var/www/website2

Enable (only if link is absent):
sudo ln -s /etc/nginx/sites-available/local-domains \
  /etc/nginx/sites-enabled/local-domains

Test:
sudo nginx -t

Reload:
sudo service nginx reload

Verify:
curl -s -H "Host: site1.test" http://localhost | head
curl -s -H "Host: site2.test" http://localhost | head
```

**Remember:** Hosts file resolves the name → Nginx matches the Host header → `root` points to the website files → Nginx returns the content.

---

## 14. Practice quiz

Try answering before checking the key.

1. What IP does `site1.test` resolve to in our lab?
2. Which file contains the `server_name` directives?
3. What does `server_name site2.test;` tell Nginx?
4. Why can both websites use port `80`?
5. What does `root /var/www/website2;` do?
6. Why run `sudo nginx -t` before reload?
7. If `site2.test` returns `200 OK` but displays Website 1, what should you inspect?
8. Does adding a hostname to Windows hosts publish a website to the internet?

<details>
<summary><strong>Answer key</strong></summary>

1. `127.0.0.1`
2. `/etc/nginx/sites-available/local-domains`
3. It tells Nginx which hostname should match that server block.
4. Nginx distinguishes requests by their hostnames after they arrive at the listening address/port.
5. It sets the document-root directory for that site.
6. To validate configuration syntax/basic validity before applying changes.
7. The second server block, enabled/loaded config, Host header, and response body; inspect `sudo nginx -T`.
8. No. It changes local hostname resolution on that computer only.

</details>

---

**End of Topic 6 — Domain Configuration with Nginx**

**Next suggested topic:** HTTPS/SSL with Nginx — certificates, HTTPS flow, and a local development setup.
