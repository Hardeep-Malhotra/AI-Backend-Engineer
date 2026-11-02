# 3. Static Website Hosting — Easy Hinglish Notes

## What is a static website?

A static website uses files such as HTML, CSS, JavaScript, images and fonts. Nginx can send those files to a browser without needing a Node.js backend to generate each page.

- **HTML** = page structure and content.
- **CSS** = page design and layout.
- **Browser** = reads HTML/CSS and renders the visible page.
- **Nginx** = receives the browser's request and serves the files.

Nginx does not design the page. It delivers the files; the browser displays them.

## What did we build?

We created this folder:

```text
/var/www/mywebsite/
├── index.html
└── style.css
```

### `index.html` — the content

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>My First Nginx Website</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <main class="container">
    <h1>Hello Nginx! 🚀</h1>
    <p>My first website hosted using Nginx on Ubuntu WSL2.</p>
  </main>
</body>
</html>
```

The important line is:

```html
<link rel="stylesheet" href="style.css">
```

It tells the browser to load the CSS file named `style.css` from the same folder as this HTML file.

### `style.css` — the design

```css
body {
    font-family: Arial, sans-serif;
    background-color: #f1f5f9;
    color: #1e293b;
    padding: 24px;
}

.container {
    max-width: 650px;
    margin: 0 auto;
    text-align: center;
}

h1 {
    color: #2563eb;
}
```

This sample CSS changes the font, background, text color and heading style. Our actual practice file had more styling, including a card and a success message.

## How does the request work?

```mermaid
sequenceDiagram
    participant B as Browser
    participant N as Nginx
    participant F as Website files
    B->>N: GET / (localhost:8080)
    N->>F: Find index.html in /var/www/mywebsite
    F-->>N: HTML file
    N-->>B: Send HTML response
    B->>N: GET /style.css
    N->>F: Find style.css
    F-->>N: CSS file
    N-->>B: Send CSS response
    Note over B: Browser renders the styled page
```

In simple words:

1. You open `http://localhost:8080`.
2. Nginx receives the request on port 8080.
3. Its `root` setting points to `/var/www/mywebsite`.
4. Its `index` setting tells it to serve `index.html` for the root page.
5. The browser reads the HTML and asks for `style.css`.
6. Nginx sends the CSS file too.
7. The browser combines the structure and styles and displays the page.

## Our Nginx website configuration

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

This configuration says:
- listen on port 8080;
- serve files from `/var/www/mywebsite`;
- use `index.html` as the default page;
- return 404 when the requested file/directory cannot be found.

## Why did we enable the site?

The configuration was stored in `sites-available/mywebsite`. We created a link inside `sites-enabled` so Nginx would load it. Then we tested and reloaded the configuration.

```bash
sudo nginx -t
sudo service nginx reload
```

We also checked whether port 8080 was listening:

```bash
sudo ss -ltnp | grep 8080
```

This command is a diagnostic check: it looks for a listening TCP port 8080. It does not create the website or start Nginx.

## How did we test it?

Open this in the browser:

```text
http://localhost:8080
```

Expected result: the page shows **“Hello Nginx! 🚀”**, the description, a learning list and **“Website created successfully!”**

If it does not load, check:
1. Is Nginx running?
2. Does `/var/www/mywebsite/index.html` exist?
3. Is the custom site enabled?
4. Does `sudo nginx -t` pass?
5. Is port 8080 listening?
6. Is the browser URL exactly `http://localhost:8080`?

## When is static hosting useful?

- Portfolio websites.
- Landing pages and documentation sites.
- Frontend production builds, including React/Vite builds.
- Static HTML/CSS/JS sites that do not need server-side rendering for every request.

For a React/Vite app, you usually build the project first and configure Nginx to serve the generated build directory. That is a separate practical.

## Static hosting vs reverse proxy

| Static hosting | Reverse proxy |
|---|---|
| Nginx serves files from a folder | Nginx forwards requests to another server |
| Example: HTML/CSS portfolio | Example: Nginx forwards `/api/` to Express |
| Our practical is complete | Practical still pending |

## Quick revision

- HTML provides structure/content.
- CSS provides styling.
- Nginx serves the files.
- The browser renders the website.
- `root` points to the folder.
- `index` selects the default page.
- `http://localhost:8080` opens our local website.
- This was local hosting, not a public internet deployment.

## Mini check

**Q: If the page structure appears but the styling is missing, which file should you check first?**

**Answer:** Check `style.css` and the HTML `<link rel="stylesheet" href="style.css">` path.
