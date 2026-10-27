# 🐳 Docker Mastery — From Fundamentals to Practical Backend Deployment

A practical Docker learning repository covering containerization, Docker images, containers, Dockerfiles, port mapping, networking, volumes, Docker Compose, Docker Hub, and essential CLI commands.

This repository includes a Dockerized Node.js REST API connected to MongoDB, demonstrating how to run and manage a multi-container backend application using Docker Compose.

## 📌 Table of Contents

- [Overview](#-overview)
- [Learning Objectives](#-learning-objectives)
- [Technologies Used](#-technologies-used)
- [Docker Fundamentals](#-docker-fundamentals)
- [Docker Architecture](#-docker-architecture)
- [Images vs Containers](#-images-vs-containers)
- [Docker Installation and Verification](#-docker-installation-and-verification)
- [Essential Docker Commands](#-essential-docker-commands)
- [Dockerizing a Node.js Application](#-dockerizing-a-nodejs-application)
- [Dockerfile Instructions](#-dockerfile-instructions)
- [Port Mapping](#-port-mapping)
- [Docker Networking](#-docker-networking)
- [Docker Volumes](#-docker-volumes)
- [Docker Compose](#-docker-compose)
- [Project Architecture](#-project-architecture)
- [Task Manager API](#-task-manager-api)
- [Running the Project](#-running-the-project)
- [Testing the API](#-testing-the-api)
- [Docker Hub](#-docker-hub)
- [Development vs Production](#-development-vs-production)
- [Troubleshooting](#-troubleshooting)
- [Docker Security Best Practices](#-docker-security-best-practices)
- [Complete Command Cheat Sheet](#-complete-command-cheat-sheet)
- [Key Learnings](#-key-learnings)
- [Future Improvements](#-future-improvements)

---

## 🚀 Overview

Docker is a containerization platform that packages an application and its dependencies into a standardized unit called a container image. This makes applications easier to run consistently across different environments.

Without Docker, an application may work on one machine but fail on another because of differences in runtime versions, dependencies, operating systems, or configuration.

Docker helps reduce these environment-related issues by packaging the application with its required runtime and dependencies.

### Why Docker?

- Consistent development and deployment environments.
- Simplified application setup.
- Isolation between application services.
- Reproducible builds.
- Easy management of multiple services.
- Portable application packaging.
- Better integration with CI/CD pipelines and cloud deployment.

## 🎯 Learning Objectives

By completing this project, I learned how to:

- Understand Docker images and containers.
- Create custom images using a Dockerfile.
- Containerize a Node.js application.
- Install production dependencies inside an image.
- Publish container ports to the host machine.
- Connect application and database containers through Docker networking.
- Persist MongoDB data using named volumes.
- Orchestrate multiple containers with Docker Compose.
- Monitor containers and inspect application logs.
- Build, tag, push, and pull Docker images.
- Troubleshoot common Docker errors.
- Follow basic containerization and security best practices.

## 🛠️ Technologies Used

| Technology | Purpose |
|---|---|
| Docker | Containerization |
| Docker Compose | Multi-container orchestration |
| Node.js | JavaScript runtime |
| Express.js | REST API framework |
| MongoDB | NoSQL database |
| Mongoose | MongoDB object modeling |
| Postman | API testing |
| Git and GitHub | Source control and documentation |
| Docker Hub | Container image registry |

---

## 🧠 Docker Fundamentals

### 1. What is Docker?

Docker is a platform used to build, package, distribute, and run applications in containers.

A container includes the application process, its dependencies, and the configuration needed to run it. Containers share the host operating system's kernel rather than running a separate guest operating system for each container.

### 2. What is a container?

A container is an isolated running instance created from an image.

For example, a Node.js API and a MongoDB database can run in separate containers while communicating through a Docker network.

### 3. What is a Docker image?

A Docker image is a packaged, read-only template used to create containers.

An image can include:

- Application source code.
- Runtime environment.
- Installed dependencies.
- Required files.
- Default startup configuration.

### 4. What is a Dockerfile?

A Dockerfile is a text file containing instructions used to build a Docker image.

It defines the base image, working directory, files to copy, dependencies to install, environment settings, and default startup command.

### 5. What is Docker Compose?

Docker Compose manages applications consisting of multiple services through a YAML configuration file.

For example, a backend application may require:

- An API service.
- A MongoDB service.
- A shared Docker network.
- A persistent database volume.

Compose allows these components to be configured and started together.

### 6. What is a Docker volume?

A Docker volume provides persistent storage that exists independently of a container's writable filesystem.

Volumes are particularly useful for databases because containers may be removed and recreated without needing to discard stored data.

### 7. What is Docker networking?

Docker networking allows containers to communicate with one another and, when configured, with external systems.

In a Compose application, services on the same network can generally communicate using their service names.

---

## 🏗️ Docker Architecture

Docker uses a client-server architecture.

```text
Docker CLI
    |
    | Docker API
    v
Docker Engine
    |
    +---- Images
    |
    +---- Containers
    |
    +---- Networks
    |
    +---- Volumes
```

### Main Components

**Docker Client:** The command-line interface used to execute commands such as `docker build`, `docker run`, and `docker ps`.

**Docker Daemon:** The Docker Engine component responsible for managing images, containers, networks, and volumes.

**Docker Registry:** A service that stores and distributes container images. Docker Hub is a popular public registry.

**Docker Engine:** The technology that builds and runs containers.

---

## 📦 Images vs Containers

| Docker Image | Docker Container |
|---|---|
| Packaged template | Instance created from an image |
| Used to create containers | Runs an application process |
| Immutable image layers | Has a writable container layer |
| Can be tagged and pushed to a registry | Can be started, stopped, and removed |
| Created by building or pulling an image | Created by running an image |

### Inspect images

```bash
docker images
docker image ls
docker image inspect node:22-alpine
docker image history node:22-alpine
```

### Inspect containers

```bash
docker ps
docker ps -a
docker container ls
docker container inspect CONTAINER_NAME
docker container stats
```

### Build an image

```bash
docker build -t my-node-app .
```

- `docker build`: Builds an image.
- `-t my-node-app`: Assigns a name or tag.
- `.`: Uses the current directory as the build context.

### Run a container

```bash
docker run --name my-node-container -p 5000:5000 my-node-app
```

### Run in detached mode

```bash
docker run -d --name my-node-container -p 5000:5000 my-node-app
```

The `-d` flag runs the container in the background.

### Interactive mode

```bash
docker run -it --rm node:22-alpine sh
```

- `-i`: Keeps standard input open.
- `-t`: Allocates a terminal.
- `--rm`: Removes the container after it exits.
- `sh`: Opens a shell inside the container.

To exit the shell:

```bash
exit
```

---

## 💻 Docker Installation and Verification

Docker Desktop is a convenient way to run Docker on Windows.

After installing and starting Docker Desktop, verify the setup:

```powershell
docker --version
docker compose version
docker info
docker run hello-world
```

`hello-world` downloads a small image if necessary, creates a container, and prints a confirmation message.

---

## ⚙️ Essential Docker Commands

### Container lifecycle

```bash
# List running containers
docker ps

# List all containers
docker ps -a

# Start a stopped container
docker start CONTAINER_NAME

# Stop a running container
docker stop CONTAINER_NAME

# Restart a container
docker restart CONTAINER_NAME

# Remove a stopped container
docker rm CONTAINER_NAME

# Force-remove a container
docker rm -f CONTAINER_NAME

# Rename a container
docker rename OLD_NAME NEW_NAME
```

### Container logs

```bash
# View logs
docker logs CONTAINER_NAME

# Follow logs continuously
docker logs -f CONTAINER_NAME

# Show the most recent 100 lines
docker logs --tail 100 CONTAINER_NAME

# Include timestamps
docker logs -t CONTAINER_NAME
```

### Execute commands inside containers

```bash
# Open a shell
docker exec -it CONTAINER_NAME sh

# Open Bash when installed
docker exec -it CONTAINER_NAME bash

# Run a command inside the container
docker exec CONTAINER_NAME ls /app
```

The shell available depends on the image. Minimal Alpine-based images often provide `sh` rather than Bash.

### Resource monitoring

```bash
docker stats
docker stats CONTAINER_NAME
docker top CONTAINER_NAME
docker inspect CONTAINER_NAME
```

### Remove unused resources

```bash
# Remove stopped containers
docker container prune

# Remove unused images
docker image prune

# Remove unused networks
docker network prune

# Remove unused build cache
docker builder prune

# Remove unused Docker resources
docker system prune

# Display disk usage
docker system df
```

**Warning:** Prune commands remove unused resources. Review the impact before running them, especially on machines containing other projects.

---

## 🐳 Dockerizing a Node.js Application

The following Dockerfile packages the Task Manager API into a container image.

### Dockerfile

```dockerfile
FROM node:22-alpine

WORKDIR /app

COPY package*.json ./

RUN npm ci --omit=dev

COPY src ./src

ENV NODE_ENV=production
ENV PORT=5000

EXPOSE 5000

CMD ["npm", "start"]
```

### Explanation

**1. `FROM node:22-alpine`**

Uses the Node.js 22 Alpine-based image as the base image.

**2. `WORKDIR /app`**

Sets the working directory for subsequent instructions.

**3. `COPY package*.json ./`**

Copies the package manifest and lockfile into the image.

**4. `RUN npm ci --omit=dev`**

Installs production dependencies using the lockfile. `npm ci` expects a compatible lockfile, such as `package-lock.json`.

**5. `COPY src ./src`**

Copies the application's source code.

**6. `ENV NODE_ENV=production`**

Sets the environment variable used by Node.js libraries and application code.

**7. `ENV PORT=5000`**

Defines the application's listening port.

**8. `EXPOSE 5000`**

Documents the port the application intends to use. It does not publish that port on the host by itself.

**9. `CMD ["npm", "start"]`**

Defines the default command executed when the container starts.

### Docker build commands

```bash
docker build -t docker-task-api:latest .
docker images
docker image inspect docker-task-api:latest
```

### Run the image

```bash
docker run -d --name task-api -p 5000:5000 docker-task-api:latest
```

### Remove the container

```bash
docker stop task-api
docker rm task-api
```

---

## 🔌 Port Mapping

Port mapping connects a port on the host machine to a port inside a container.

```bash
docker run -p 5000:5000 docker-task-api:latest
```

The format is:

```text
HOST_PORT:CONTAINER_PORT
```

For this project:

```text
Host machine:     localhost:5000
                       |
                       v
API container:         port 5000
```

### Important points

- The host port is the port exposed on the developer's machine.
- The container port is the port on which the application listens.
- The application should listen on `0.0.0.0` inside the container to accept traffic through its container network interface.
- `EXPOSE` alone does not publish a port.
- MongoDB does not need a host port mapping for the API to reach it over their shared Docker network.

---

## 🌐 Docker Networking

Docker networking connects containers and controls how they communicate.

### Common network types

| Network | Purpose |
|---|---|
| Bridge | Connects containers on a local Docker network |
| Host | Uses the host network directly where supported |
| None | Disables normal container networking |
| Overlay | Connects services across Docker hosts in supported configurations |

### Create and inspect a network

```bash
docker network create my-network
docker network ls
docker network inspect my-network
```

### Run containers on a network

```bash
docker run -d --name my-mongo --network my-network mongo:8
docker run -d --name my-api --network my-network docker-task-api:latest
```

These commands demonstrate network attachment, but the example API still needs a suitable MongoDB connection string and credentials to connect successfully.

### Connect or disconnect a container

```bash
docker network connect my-network CONTAINER_NAME
docker network disconnect my-network CONTAINER_NAME
```

### Remove a network

```bash
docker network rm my-network
```

A network cannot normally be removed while containers remain attached to it.

### Container-to-container communication

Inside a Docker network, services can use their container or service names for name resolution.

In the Task Manager project:

```text
API container
    |
    | mongodb://taskadmin:...@mongo:27017/taskdb
    v
MongoDB container
```

**Why not `localhost:27017`?**

Inside the API container, `localhost` refers to the API container itself. The hostname `mongo` resolves to the MongoDB service on the shared network.

---

## 💾 Docker Volumes

Volumes store data independently of the container's writable layer.

### Volume commands

```bash
# List volumes
docker volume ls

# Create a volume
docker volume create my-volume

# Inspect a volume
docker volume inspect my-volume

# Remove a volume
docker volume rm my-volume

# Remove unused volumes
docker volume prune
```

### Named volume

```bash
docker run -d \
  --name mongo-db \
  -v mongo-data:/data/db \
  mongo:8
```

Here, `mongo-data` is the named volume and `/data/db` is the mount point inside the container.

### Bind mount

```bash
docker run -d \
  --name my-node-app \
  -p 5000:5000 \
  -v "${PWD}/src:/app/src" \
  docker-task-api:latest
```

A bind mount maps a specific host filesystem path into a container. It is often useful during development, although the application must also reload or restart when files change.

### Named volumes vs bind mounts

| Named Volume | Bind Mount |
|---|---|
| Managed by Docker | Uses an explicit host path |
| Useful for persistent database data | Useful for source-code development |
| Less dependent on host directory layout | Directly exposes a host directory |
| Example: `mongo-data:/data/db` | Example: `./src:/app/src` |

### Persistence behavior

Removing a container does not automatically remove a separately managed named volume. However, deleting the volume destroys its stored data.

For example:

```bash
docker compose down
docker compose up -d
```

A named volume normally remains available.

Use `docker compose down -v` only when deleting the associated volumes and their data is intentional.

---

## 🧩 Docker Compose

Docker Compose defines and manages multi-container applications in a YAML file, typically named `compose.yaml`.

### Example Compose configuration

```yaml
services:
  api:
    build:
      context: .
    ports:
      - "5000:5000"
    environment:
      PORT: 5000
      MONGO_URI: mongodb://taskadmin:taskpass123@mongo:27017/taskdb?authSource=admin
    depends_on:
      mongo:
        condition: service_healthy
    networks:
      - task-network
    restart: unless-stopped

  mongo:
    image: mongo:8
    environment:
      MONGO_INITDB_ROOT_USERNAME: taskadmin
      MONGO_INITDB_ROOT_PASSWORD: taskpass123
    volumes:
      - mongo-data:/data/db
    networks:
      - task-network
    healthcheck:
      test:
        - CMD
        - mongosh
        - --quiet
        - --username
        - taskadmin
        - --password
        - taskpass123
        - --authenticationDatabase
        - admin
        - --eval
        - "db.adminCommand('ping').ok"
      interval: 5s
      timeout: 3s
      retries: 10
      start_period: 10s
    restart: unless-stopped

networks:
  task-network:
    driver: bridge

volumes:
  mongo-data:
```

This is the configuration used for the learning project. The hardcoded credentials are for local demonstration only and must be replaced with proper secrets management for production.

### Key Compose properties

| Property | Purpose |
|---|---|
| `services` | Defines the containers/services |
| `build` | Builds an image from a Dockerfile |
| `image` | Specifies an image to use |
| `ports` | Publishes container ports on the host |
| `environment` | Defines environment variables |
| `depends_on` | Defines service startup dependencies |
| `healthcheck` | Tests whether a service is healthy |
| `networks` | Connects services to Docker networks |
| `volumes` | Mounts persistent or shared storage |
| `restart` | Configures container restart behavior |

### Compose commands

```bash
# Validate the configuration
docker compose config

# Build images and start services
docker compose up --build

# Run in the background
docker compose up --build -d

# Start existing services
docker compose start

# Stop services without removing containers
docker compose stop

# Restart services
docker compose restart

# List services
docker compose ps

# Follow all service logs
docker compose logs -f

# Follow API logs
docker compose logs -f api

# Rebuild images
docker compose build

# Rebuild without using cached build layers
docker compose build --no-cache

# Stop and remove Compose containers and networks
docker compose down

# Also remove project volumes
docker compose down -v
```

### Execute commands in a service

```bash
docker compose exec api sh
docker compose exec mongo mongosh
```

### Inspect configuration and logs

```bash
docker compose config
docker compose ps
docker compose logs --tail 100 api
docker compose top
```

### What does `depends_on` do?

`depends_on` defines startup dependencies. Basic dependency ordering does not automatically guarantee that a database is ready to accept connections.

Using:

```yaml
depends_on:
  mongo:
    condition: service_healthy
```

allows the API service to wait for the configured MongoDB health check to pass before starting.

---

## 🏗️ Project Architecture

The project runs two main services.

```text
                    Client / Postman
                           |
                           | HTTP :5000
                           v
                  +-------------------+
                  |   Node.js API     |
                  |   Express + Mongoose
                  +-------------------+
                           |
                           | mongo:27017
                           v
                  +-------------------+
                  |     MongoDB       |
                  |    Database       |
                  +-------------------+
                           |
                           v
                     mongo-data
                    Named Volume
```

### Request flow

1. A client sends an HTTP request to the API.
2. Docker forwards published host port 5000 to the API container.
3. Express processes the request.
4. Mongoose communicates with MongoDB through the Compose network.
5. MongoDB reads or writes data in its database directory.
6. The named volume preserves database files across container recreation.

### Project structure

```text
docker-task-api/
├── src/
│   └── server.js
├── .dockerignore
├── .env.example
├── .gitignore
├── Dockerfile
├── compose.yaml
├── package.json
├── package-lock.json
└── README.md
```

---

## 📋 Task Manager API

The project implements a basic CRUD REST API.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/health` | Check API status |
| POST | `/api/tasks` | Create a task |
| GET | `/api/tasks` | Retrieve tasks |
| PATCH | `/api/tasks/:id` | Update a task |
| DELETE | `/api/tasks/:id` | Delete a task |

### Example health response

```json
{
  "status": "ok",
  "service": "docker-task-api"
}
```

### Example task payload

```json
{
  "title": "Learn Docker networking"
}
```

### Example task response

```json
{
  "_id": "YOUR_TASK_ID",
  "title": "Learn Docker networking",
  "completed": false
}
```

MongoDB generates the actual document ID and timestamps when the task is created.

---

## ▶️ Running the Project

### Prerequisites

- Docker Desktop installed and running.
- Docker CLI and Docker Compose available.
- Git installed if you want to clone the repository.

### Step 1: Open the project directory

```bash
cd docker-task-api
```

### Step 2: Build and start the application

```bash
docker compose up --build -d
```

This command builds the API image, pulls the MongoDB image if needed, creates the required network and volume, and starts the services in the background.

### Step 3: Check service status

```bash
docker compose ps
```

Expected result:

- API service: running.
- MongoDB service: running and healthy after its health check succeeds.
- API port: published on host port 5000.

### Step 4: Check application logs

```bash
docker compose logs -f api
```

Expected startup messages:

```text
MongoDB connected
Server running on port 5000
```

### Step 5: Test the API

Open:

```text
http://localhost:5000/health
```

### Step 6: Stop the application

```bash
docker compose down
```

The named MongoDB volume normally remains available after this command.

---

## 🧪 Testing the API

Use Postman or another HTTP client.

### Create a task

**POST** `http://localhost:5000/api/tasks`

Body → raw → JSON:

```json
{
  "title": "Learn Redis and BullMQ"
}
```

Expected status: `201 Created`.

### Get all tasks

**GET** `http://localhost:5000/api/tasks`

Returns the tasks stored in MongoDB.

### Update a task

**PATCH** `http://localhost:5000/api/tasks/YOUR_TASK_ID`

```json
{
  "completed": true
}
```

Replace `YOUR_TASK_ID` with an actual ID returned by the create request.

### Delete a task

**DELETE** `http://localhost:5000/api/tasks/YOUR_TASK_ID`

Returns a confirmation response when the task is deleted.

### Verify persistence

1. Create a task.
2. Run `docker compose down`.
3. Run `docker compose up -d`.
4. Request `GET /api/tasks` again.
5. Confirm that the previously created task still exists.

This verifies persistence across container recreation while the named volume remains intact.

---

## ☁️ Docker Hub

Docker Hub is a registry for storing and distributing container images. GitHub stores source code and documentation, while Docker Hub can store built images.

### Basic image workflow

```text
Build → Tag → Push → Pull → Run
```

### Step 1: Log in

```bash
docker login
```

Use the appropriate Docker Hub credentials or supported authentication method.

### Step 2: Build an image

Replace `YOUR_DOCKERHUB_USERNAME` with your Docker Hub username.

```bash
docker build -t YOUR_DOCKERHUB_USERNAME/docker-task-api:1.0.0 .
```

### Step 3: List images

```bash
docker images
```

### Step 4: Push the image

```bash
docker push YOUR_DOCKERHUB_USERNAME/docker-task-api:1.0.0
```

### Step 5: Pull the image

On another machine, or after the image is unavailable locally:

```bash
docker pull YOUR_DOCKERHUB_USERNAME/docker-task-api:1.0.0
```

### Step 6: Run the image

The image needs a reachable MongoDB instance and the correct connection string.

```bash
docker run -d \
  --name task-api \
  -p 5000:5000 \
  -e PORT=5000 \
  -e MONGO_URI="YOUR_MONGODB_CONNECTION_STRING" \
  YOUR_DOCKERHUB_USERNAME/docker-task-api:1.0.0
```

The placeholder connection string must be replaced with valid configuration. A MongoDB service name such as `mongo` only resolves when the API container is attached to the appropriate Docker network.

### Image tagging

```bash
docker tag docker-task-api:latest YOUR_DOCKERHUB_USERNAME/docker-task-api:1.0.0
docker push YOUR_DOCKERHUB_USERNAME/docker-task-api:1.0.0
```

Tags help identify image versions. Avoid relying exclusively on `latest` when reproducible deployments are important.

---

## 🔄 Development vs Production

| Development | Production |
|---|---|
| Frequent code changes | Controlled releases |
| Bind mounts and hot reload may be useful | Immutable, versioned images |
| Local environment variables | Managed secrets and configuration |
| Debug logs | Structured and monitored logs |
| Convenient local setup | Health checks and operational monitoring |
| Development dependencies | Production dependencies only where appropriate |

### Hot reload during development

A development container may mount source code from the host and use a tool such as Nodemon.

Example:

```yaml
services:
  api:
    build: .
    ports:
      - "5000:5000"
    volumes:
      - ./src:/app/src
    command: npm run dev
```

This example assumes a `dev` script exists in `package.json` and Nodemon is installed. Development bind mounts and production image-copy strategies should generally be configured separately.

---

## 🛠️ Troubleshooting

### 1. Image not found

Example:

```text
node:22-alpin: not found
```

Cause: An incorrect image tag.

Solution:

```dockerfile
FROM node:22-alpine
```

Verify the spelling of the image name and tag.

### 2. Port already in use

Example:

```text
port is already allocated
```

A different process or container may already be using the host port.

Check:

```bash
docker ps
```

Alternatively, change the host port mapping:

```yaml
ports:
  - "5001:5000"
```

The API would then be accessible through host port 5001.

### 3. MongoDB connection failure

Check:

```bash
docker compose ps
docker compose logs mongo
docker compose logs api
```

Verify:

- MongoDB is running and healthy.
- The connection string uses `mongo:27017`.
- Credentials and `authSource` are correct.
- Both services share the expected network.

### 4. Container exits unexpectedly

Check:

```bash
docker ps -a
docker logs CONTAINER_NAME
docker inspect CONTAINER_NAME
```

The logs often reveal startup failures, missing environment variables, or application errors.

### 5. Code changes are not appearing

If source code is copied into the image, rebuild it after making changes:

```bash
docker compose up --build -d
```

For development, configure a bind mount and a file-watching tool if hot reload is required.

### 6. Data disappears

Check whether the database is using a named volume:

```bash
docker volume ls
docker compose config
```

Avoid deleting volumes unless data loss is intended.

### 7. Check Docker resource usage

```bash
docker stats
docker system df
```

These commands help identify resource consumption and Docker disk usage.

---

## 🔐 Docker Security Best Practices

- Never commit real passwords, API keys, or production connection strings.
- Use environment variables or an appropriate secrets-management mechanism.
- Do not use demonstration credentials in production.
- Use a `.dockerignore` file to exclude unnecessary files and secrets from the build context.
- Prefer small, trusted base images and keep them updated.
- Pin and review dependency versions.
- Use a non-root user where practical.
- Avoid publishing database ports unless external access is required.
- Limit container privileges and exposed ports.
- Scan images for known vulnerabilities.
- Keep production configuration separate from development configuration.

### Example `.dockerignore`

```text
node_modules
.git
.env
npm-debug.log
```

### Example `.gitignore`

```text
node_modules/
.env
```

The `.dockerignore` file controls what enters the Docker build context. The `.gitignore` file controls which untracked files Git ignores. They serve different purposes.

---

## 📚 Complete Command Cheat Sheet

### Images

```bash
docker images
docker pull IMAGE
docker build -t IMAGE_NAME .
docker image inspect IMAGE
docker image history IMAGE
docker tag SOURCE_IMAGE TARGET_IMAGE
docker push TARGET_IMAGE
docker rmi IMAGE
```

### Containers

```bash
docker run IMAGE
docker run -d IMAGE
docker run -it --rm IMAGE sh
docker ps
docker ps -a
docker start CONTAINER
docker stop CONTAINER
docker restart CONTAINER
docker rm CONTAINER
docker logs -f CONTAINER
docker exec -it CONTAINER sh
docker inspect CONTAINER
docker stats
```

### Ports and networking

```bash
docker port CONTAINER
docker network ls
docker network create NETWORK
docker network inspect NETWORK
docker network connect NETWORK CONTAINER
docker network disconnect NETWORK CONTAINER
docker network rm NETWORK
```

### Volumes

```bash
docker volume ls
docker volume create VOLUME
docker volume inspect VOLUME
docker volume rm VOLUME
docker volume prune
```

### Compose

```bash
docker compose config
docker compose up --build -d
docker compose ps
docker compose logs -f
docker compose logs -f api
docker compose exec api sh
docker compose build
docker compose restart
docker compose stop
docker compose start
docker compose down
docker compose down -v
```

### Cleanup and diagnostics

```bash
docker system df
docker system prune
docker builder prune
docker events
docker version
docker info
```

**Caution:** `docker rmi`, `docker rm`, prune commands, and `docker compose down -v` can remove resources. Check what will be affected before executing them.

---

## 🎓 Key Learnings

This project demonstrates the practical use of Docker for backend development.

The major concepts covered are:

1. **Images and containers:** Building reusable application images and running container instances.
2. **Dockerfiles:** Packaging a Node.js application and its production dependencies.
3. **Port mapping:** Making an API accessible from the host machine.
4. **Networking:** Connecting backend and database containers through service-name resolution.
5. **Volumes:** Preserving database data beyond the lifetime of a container.
6. **Docker Compose:** Managing a multi-service application through a single YAML configuration.
7. **Docker Hub:** Distributing versioned container images.
8. **Troubleshooting:** Diagnosing image-tag mistakes, startup errors, networking issues, and port conflicts.
9. **Deployment fundamentals:** Understanding the relationship between application code, images, containers, configuration, and persistent storage.

## 🚀 Future Improvements

- Add automated API tests.
- Implement request validation and stronger error handling.
- Add a production-oriented multi-stage Dockerfile.
- Run the API as a non-root user.
- Introduce Docker Compose development and production configurations.
- Add CI/CD automation for image builds.
- Publish versioned images to Docker Hub.
- Add centralized logging and health monitoring.
- Explore Redis and BullMQ for asynchronous background jobs.
- Extend the backend into an AI document-processing and RAG ingestion pipeline.

## 👨‍💻 Author

**Hardeep Singh**

BCA Student | Backend Development | JavaScript Ecosystem | AI Backend Engineering

This repository is part of my practical learning journey toward building reliable, containerized backend applications and AI-powered services.

## 🏁 Final Summary

Docker simplifies the packaging, execution, and distribution of applications. By combining Dockerfiles, images, containers, port mapping, networking, volumes, and Docker Compose, I built and ran a Node.js Task Manager API connected to MongoDB.

This project provides a practical foundation for containerized backend development and prepares me to explore more advanced infrastructure concepts, background processing, and AI backend systems.
