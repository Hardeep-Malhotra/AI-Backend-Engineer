# 2. Nginx Configuration Basics — Easy Hinglish Notes

## What is an Nginx configuration?

A configuration file tells Nginx **how it should behave**: which port to listen on, where website files live, which page to show first, and how to handle a request.

Think of it like instructions for a receptionist:
- Which entrance should receive visitors?
- Where are the files?
- What should happen when someone asks for a page?

## The two configuration files we explored

### Main configuration

```text
/etc/nginx/nginx.conf
```

This is the main Nginx configuration. It includes global settings and loads other configuration files.

### Default website configuration

```text
/etc/nginx/sites-available/default
```

This file contains settings for the default website. On Ubuntu, enabled website configurations are commonly linked from:

```text
/etc/nginx/sites-enabled/
```

### Visual diagram

```mermaid
flowchart TD
    A["nginx.conf<br/>Main configuration"] --> B["Loads enabled site configurations"]
    B --> C["sites-enabled/default"]
    B --> D["sites-enabled/mywebsite"]
    C --> E["Default website rules"]
    D --> F["Our custom website rules"]
```

`sites-available` is where a site configuration can be stored. A link in `sites-enabled` makes it part of the configurations Nginx loads in this common Ubuntu setup.

## The server block we created

Our custom file was:

```text
/etc/nginx/sites-available/mywebsite
```

Its configuration:

```nginx
server {
    listen 8080;
    listen [::]:8080;

    server_name localhost;

    root /var/www/mywebsite;
    index index.html;

    location / {
        try_files $uri $uri/ =404;
    }
}
```

## Line-by-line explanation

| Setting | Easy meaning |
|---|---|
| `server { ... }` | Defines rules for a website/server block |
| `listen 8080;` | Listen for IPv4 requests on port 8080 |
| `listen [::]:8080;` | Listen on port 8080 using IPv6 |
| `server_name localhost;` | Name this server block should match; here we use localhost |
| `root /var/www/mywebsite;` | Folder where this website's files are stored |
| `index index.html;` | Use `index.html` as the default page for a directory request |
| `location / { ... }` | Rules for requests whose path starts with `/` |
| `try_files $uri $uri/ =404;` | Try the requested file, then a directory; if neither exists, return 404 |

### What are `$uri` and `=404`?

- `$uri` is an Nginx variable containing the current request URI path.
- `$uri/` checks whether that path maps to a directory.
- `=404` means return HTTP status **404 Not Found** if no listed file/directory matches.

Example: If the browser requests `/missing.html` and the file is absent, Nginx returns 404 rather than pretending that the page exists.

## Why did we use port 8080?

Our default Nginx site was already using port `80`. We used `8080` for the new website so the two sites could use different ports during practice.

```mermaid
flowchart TD
    A[Browser] --> B{Which port?}
    B -->|localhost:80| C[Default Nginx site]
    B -->|localhost:8080| D[Our mywebsite site]
```

A port is like a numbered entry point. `http://localhost:8080` specifically requests port 8080.

## Why did the website not work at first?

We created the configuration in `sites-available`, but Nginx was not yet loading it from `sites-enabled`.

We enabled it with a symbolic link:

```bash
sudo ln -s /etc/nginx/sites-available/mywebsite /etc/nginx/sites-enabled/mywebsite
```

A symbolic link is like a filesystem shortcut that points to another path. In this setup, it lets Nginx find the website configuration through `sites-enabled`.

Then we checked the configuration:

```bash
sudo nginx -t
```

If the test succeeds, we can reload Nginx to apply changes:

```bash
sudo service nginx reload
```

**Good habit:** test the configuration before reloading. If the configuration test fails, read the error and fix it first.

## Commands we used

| Command | Purpose |
|---|---|
| `pwd` | Print the current directory |
| `ls` / `ls -la` | List files; `-la` also shows hidden entries and details |
| `cd /path` | Change directory |
| `cat filename` | Print a file's contents |
| `sudo nginx -t` | Test Nginx configuration syntax |
| `sudo service nginx reload` | Ask Nginx to reload its configuration |
| `ls -l /etc/nginx/sites-enabled/` | Check enabled site links |

These are Linux/Nginx commands, not HTML or CSS commands.

## Quick revision

- `nginx.conf` is the main configuration file.
- `server` defines a server block.
- `listen` chooses the port/address.
- `root` tells Nginx where the website files are.
- `index` chooses the default page.
- `location` matches request paths.
- `try_files` checks for files/directories and can return 404.
- `nginx -t` tests configuration; reload applies valid changes.

## Mini check

**Q: If `root` is `/var/www/mywebsite`, where does Nginx look for `index.html`?**

**Answer:** `/var/www/mywebsite/index.html`.
