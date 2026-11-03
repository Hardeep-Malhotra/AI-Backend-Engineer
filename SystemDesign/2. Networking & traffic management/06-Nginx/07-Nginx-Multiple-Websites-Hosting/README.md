# 🌐 Nginx Multiple Websites Hosting
### Super-easy notes for beginners | Easy English + Hinglish | Ubuntu / WSL2

> **Our practical:** We hosted two different websites using one Nginx server.
> - Website 1 → `http://localhost:8080`
> - Website 2 → `http://localhost:8081`

---

## 1. Imagine Nginx is a school receptionist

Imagine a school has two classrooms. A receptionist helps visitors reach the correct classroom.

- Visitor = browser/client
- Receptionist = Nginx
- Classroom 1 = Website 1
- Classroom 2 = Website 2

**Hinglish:** Nginx ek manager/receptionist ki tarah hai. Browser request bhejta hai, aur Nginx correct website ki files return karta hai.

```mermaid
flowchart TD
    B["Browser / Client"] -->|"localhost:8080"| N["Nginx"]
    B -->|"localhost:8081"| N
    N -->|"Port 8080"| W1["Website 1 files<br/>/var/www/mywebsite"]
    N -->|"Port 8081"| W2["Website 2 files<br/>/var/www/website2"]
```

## 2. What does Multiple Websites Hosting mean?

It means **one Nginx server can serve more than one website**.

| Website | URL | Website files |
|---|---|---|
| Website 1 | `http://localhost:8080` | `/var/www/mywebsite` |
| Website 2 | `http://localhost:8081` | `/var/www/website2` |

Each website has its own files, Nginx `server` configuration, and a listening port.

> These are local testing URLs. `localhost` means your own machine; it does not make the websites public on the internet.

## 3. The three main places

### A. Website folder — the actual content

```text
/var/www/
├── mywebsite/
│   ├── index.html
│   └── style.css
└── website2/
    └── index.html
```

Think of this as the books and furniture inside a classroom. These are the actual HTML/CSS files the browser receives.

### B. `sites-available` — the configuration cupboard

Path: `/etc/nginx/sites-available/`

This is where Ubuntu/Debian's usual Nginx setup stores site configuration files.

```text
/etc/nginx/sites-available/
├── default
├── mywebsite
└── website2
```

Think of it as a cupboard holding instructions for different websites. A configuration being here does **not automatically mean it is enabled**.

### C. `sites-enabled` — configurations selected for use

Path: `/etc/nginx/sites-enabled/`

This usually contains symbolic links (symlinks) to the site configurations we want Nginx to load.

```text
sites-available/website2  ← original configuration file
           ▲
           │ points to
           │
sites-enabled/website2   ← symbolic link (symlink)
```

**Kid-friendly analogy:**
- `sites-available` = all class plans in a cupboard.
- `sites-enabled` = plans selected to use.
- Website folder = the classroom itself.
- Nginx = the receptionist who reads the plans and directs visitors.

> `sites-available` and `sites-enabled` are not special Nginx functions or keywords. They are a common Ubuntu/Debian folder convention. Nginx loads enabled configurations because the main config commonly includes `sites-enabled/*`.

## 4. How does Nginx read enabled configurations?

Main configuration file:

```text
/etc/nginx/nginx.conf
```

Inside its `http` block, Ubuntu/Debian setups commonly have:

```nginx
include /etc/nginx/sites-enabled/*;
```

Meaning: “Load matching configuration files from the `sites-enabled` directory.”

- `include` is a **built-in Nginx configuration directive**.
- `sites-enabled` is a folder name used by this packaging convention.
- `*` is a wildcard matching entries in that directory.

The included `server` blocks tell Nginx which ports, hostnames, folders, and request rules to use.

## 5. Our Website 2 configuration

File: `/etc/nginx/sites-available/website2`

```nginx
server {
    listen 8081;
    listen [::]:8081;

    server_name localhost;

    root /var/www/website2;
    index index.html;

    location / {
        try_files $uri $uri/ =404;
    }
}
```

### Explain it like I'm a kid

| Line | Simple meaning |
|---|---|
| `server { ... }` | Rules for one website/server block. |
| `listen 8081;` | Listen for requests arriving on port 8081. |
| `listen [::]:8081;` | Also configure an IPv6 listener, if available. |
| `server_name localhost;` | Hostname used for local testing. |
| `root /var/www/website2;` | Look for website files in this folder. |
| `index index.html;` | Use `index.html` as the default homepage. |
| `location / { ... }` | Rules for normal paths beginning with `/`. |
| `try_files $uri $uri/ =404;` | Try the requested file or directory; if neither exists, return 404. |

### Why is there a semicolon (`;`)?

Nginx directives usually end with a semicolon. Forgetting it can cause an error like `directive "index" is not terminated by ";"`.

Correct: `index index.html;`

Incorrect: `index index.html`

## 6. What is a symbolic link (symlink)?

A symlink is like a **shortcut** to another file or folder.

We created it using:

```bash
sudo ln -s /etc/nginx/sites-available/website2 /etc/nginx/sites-enabled/website2
```

| Part | Meaning |
|---|---|
| `sudo` | Run with administrator privileges. |
| `ln` | Linux command to create a link. |
| `-s` | Create a symbolic link. |
| First path | Original configuration file. |
| Second path | Where the link should be created. |

```mermaid
flowchart LR
    A["Original file<br/>sites-available/website2"] -->|"symlink points to"| B["Link<br/>sites-enabled/website2"]
    B --> C["Nginx includes enabled config"]
```

**Important:** Creating the link does not copy your HTML files and does not instantly start the site. It makes the configuration available through the enabled directory. Nginx must successfully load/reload that configuration.

If the link already exists, `ln -s` may show a “File exists” error. Inspect it first:

```bash
ls -l /etc/nginx/sites-enabled/
```

## 7. The complete request journey

When you visit `http://localhost:8081/`:

```mermaid
sequenceDiagram
    participant B as Browser
    participant N as Nginx
    participant F as Website files
    B->>N: GET / on localhost:8081
    N->>N: Match server block listening on 8081
    N->>F: Find index.html in /var/www/website2
    F-->>N: Return file contents
    N-->>B: Send HTTP response
    B->>B: Render the HTML page
```

In easy words:
1. Browser sends a request to port `8081`.
2. Nginx matches the server block listening on `8081`.
3. `root` tells Nginx where to find the requested files.
4. `index index.html;` makes Nginx look for the homepage.
5. Nginx sends the file to the browser.
6. The browser renders it as a webpage.

Nginx serves the HTML; the browser displays it.

## 8. The exact practical steps we followed

### Step 1 — Create the second website directory

```bash
sudo mkdir -p /var/www/website2
```

`mkdir` creates a directory. `-p` also creates any missing parent directories.

### Step 2 — Create its homepage

```bash
sudo nano /var/www/website2/index.html
```

Example content:

```html
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Website 2</title>
</head>
<body>
    <h1>Hello from Website 2! 🚀</h1>
    <p>This website is hosted using Nginx.</p>
    <p>We are learning Multiple Websites Hosting.</p>
</body>
</html>
```

Save in Nano: `Ctrl + O`, then `Enter`, then `Ctrl + X`.

### Step 3 — Create the Nginx site configuration

```bash
sudo nano /etc/nginx/sites-available/website2
```

Paste the configuration from Section 5 and save it.

### Step 4 — Enable the configuration

```bash
sudo ln -s /etc/nginx/sites-available/website2 /etc/nginx/sites-enabled/website2
```

### Step 5 — Test the configuration

```bash
sudo nginx -t
```

Successful output usually includes:

```text
syntax is ok
test is successful
```

If an error appears, fix it **before reloading**.

### Step 6 — Reload Nginx

```bash
sudo service nginx reload
```

Reload asks the running Nginx service to apply the new configuration.

### Step 7 — Open the websites

- Website 1: `http://localhost:8080`
- Website 2: `http://localhost:8081`

Both opened successfully in our practical.

## 9. Useful verification commands

| Command | What it checks |
|---|---|
| `ls -l /etc/nginx/sites-enabled/` | Lists enabled entries and shows symlink targets. |
| `cat /etc/nginx/sites-available/website2` | Prints Website 2 configuration. |
| `cat /etc/nginx/nginx.conf` | Prints main config; look for the `include` line. |
| `sudo nginx -t` | Tests configuration syntax. |
| `sudo service nginx status` | Checks Nginx service status. |
| `sudo ss -ltnp \| grep -E ':8080|:8081'` | Checks whether processes listen on ports 8080 and 8081. |
| `curl -I http://localhost:8081/` | Requests response headers only from Website 2. |

## 10. Common errors and fixes

### `directive "index" is not terminated by ";"`

Incorrect:

```nginx
index index.html
```

Correct:

```nginx
index index.html;
```

Then run `sudo nginx -t`.

### `File exists` when creating the symlink

The link/path may already exist. Inspect it first:

```bash
ls -l /etc/nginx/sites-enabled/website2
```

Do not remove it until you know what it points to.

### `404 Not Found`

Check:
- Does `/var/www/website2/index.html` exist?
- Is `root` pointing to `/var/www/website2`?
- Is the request going to the expected port?
- Does `sudo nginx -t` pass?

### Website 2 is not opening

```bash
sudo nginx -t
sudo service nginx status
sudo ss -ltnp | grep -E ':8080|:8081'
```

Read any error messages before changing configuration.

## 11. Port-based vs domain-based hosting

In this practical, we used **different ports**:

```text
localhost:8080 → Website 1
localhost:8081 → Website 2
```

Another approach uses different hostnames on the same port, for example:

```text
site1.local → Website 1
site2.local → Website 2
```

For domain-based hosting, Nginx uses the request hostname and `server_name` to select the matching server block. Local testing may require hosts-file entries; public domains also need DNS and network configuration.

**We have completed port-based multiple website hosting. Domain-based virtual hosting is the next separate topic.**

## 12. Mini quiz

Try answering before looking at the answers:

1. What does `root /var/www/website2;` tell Nginx?
2. Is `sites-available` a built-in Nginx directive?
3. What does `ln -s` create?
4. Why does Ubuntu/Debian Nginx use `sites-enabled`?
5. What does `sudo nginx -t` do?
6. Why do we reload Nginx after the configuration test passes?
7. Which port serves Website 2 in our practical?
8. Does Nginx render the HTML page visually?

### Answers

1. It tells Nginx where Website 2's files are located.
2. No; it is a folder convention commonly used by Ubuntu/Debian packaging.
3. A symbolic link, similar to a shortcut.
4. The main config commonly includes files from that directory.
5. It checks the Nginx configuration.
6. To apply the updated configuration.
7. Port `8081`.
8. No. Nginx sends the HTML; the browser renders it.

## 13. Interview-ready answer

**Question: How can Nginx host multiple websites?**

Nginx can host multiple websites using separate `server` blocks. Each block can specify a listening port, a `server_name`, a document root, and request-handling rules. On Ubuntu/Debian, site configurations are commonly stored in `sites-available` and enabled through symbolic links in `sites-enabled`, which is included by the main Nginx configuration. After enabling a configuration, we validate it with `nginx -t` and reload Nginx.

**Hinglish version:** Ek Nginx server multiple websites chala sakta hai. Har website ke liye alag `server` block aur files ka folder set karte hain. Nginx request ke port ya hostname ke basis par correct website ki files serve karta hai.

## ✅ Final recap

```text
Website files + Nginx server block
             ↓
      sites-available
             ↓  (symlink)
       sites-enabled
             ↓  (include)
       Nginx loads config
             ↓
      nginx -t → reload
             ↓
localhost:8080 / localhost:8081
```

### What we completed
- Created Website 2 files in `/var/www/website2`.
- Added its own Nginx server block on port `8081`.
- Enabled it with a symbolic link.
- Fixed the missing-semicolon configuration error.
- Tested the configuration and opened both websites successfully.

**Topic complete: Multiple Websites Hosting with Nginx — beginner notes and practical.**
