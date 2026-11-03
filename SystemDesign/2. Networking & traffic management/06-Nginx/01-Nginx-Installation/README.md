# 1. Nginx Installation — Easy Hinglish Notes

## What is Nginx?

**Nginx (pronounced “Engine-X”) is web server software.** It receives requests from a browser and can send back website files or responses.

Easy example: Browser asks, “Please give me this website.” Nginx receives the request and sends the requested content back.

### Visual diagram

```mermaid
flowchart TD
    A[Browser] -->|HTTP request| B[Nginx Web Server]
    B -->|Website response| A
```

## What did we do?

We installed Nginx inside **Ubuntu on WSL2**. WSL2 lets us run a Linux environment on Windows.

```text
Windows 11
└── WSL2
    └── Ubuntu
        └── Nginx
```

This is a **local learning setup**. Installing Nginx on your laptop does not automatically publish your website to the public internet.

## Commands we used

### 1. Update the package list

```bash
sudo apt update
```

- `apt` is Ubuntu's package manager.
- `update` refreshes the list of available packages; it does not upgrade every installed program.
- `sudo` runs the command with administrator permissions.

### 2. Install Nginx

```bash
sudo apt install nginx -y
```

- `install nginx` installs Nginx.
- `-y` automatically answers “yes” to confirmation prompts.

### 3. Start Nginx

```bash
sudo service nginx start
```

This asks Ubuntu to start the Nginx service.

### 4. Check the version

```bash
nginx -v
```

This prints the installed Nginx version.

### 5. Check service status

```bash
sudo service nginx status
```

This shows whether Nginx is running. Press `q` if the status opens in a pager.

## How did we know it worked?

We opened this address in our Windows browser:

```text
http://localhost
```

The default **“Welcome to nginx!”** page appeared.

```mermaid
flowchart LR
    A[Browser: localhost] --> B[Local access to WSL]
    B --> C[Nginx receives request]
    C --> D[Default welcome page]
    D --> A
```

`localhost` means **this same computer**. The default Nginx site normally listens on port `80`, so we did not need to type `:80`.

## Important words

| Word | Easy meaning |
|---|---|
| Web server | Software that receives web requests and returns content |
| Service | A program that can run in the background |
| Package manager | A tool used to install and manage software |
| `localhost` | This computer |
| Port | A numbered entry point a network service listens on |
| WSL2 | A way to run a Linux environment on Windows |

## When is Nginx used?

- Serving HTML, CSS, JavaScript, images and other static files.
- Acting as a reverse proxy in front of a Node.js backend.
- Distributing requests between multiple backend instances.
- Helping configure HTTPS and other web-server features.

We have **only installed and started Nginx** in this topic. The other uses need their own configuration and practical work.

## Quick revision

- Nginx is web server software.
- We installed it inside Ubuntu running through WSL2.
- `sudo apt update` refreshes the package list.
- `sudo apt install nginx -y` installs Nginx.
- `sudo service nginx start` starts it.
- `http://localhost` showed the default welcome page.

## Mini check

**Q: Does installing Nginx on a laptop automatically make a website public on the internet?**

**Answer:** No. This setup is local. Public hosting requires additional network/server configuration and usually a public server or hosting environment.
