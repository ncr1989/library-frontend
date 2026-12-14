
# Quick Start Guide

This guide explains how to install and start Library Manager locally using Docker Compose.

## Prerequisites

Before starting, make sure the following tools are installed:

- [Git](https://git-scm.com/)
- [Docker Desktop](https://www.docker.com/products/docker-desktop/)

Docker Desktop includes Docker Compose.

You do not need to install Java, Maven or Node.js separately when using the Docker Compose setup.

## 1. Prepare the repositories

The application is split into two separate GitHub repositories:

- [Frontend repository](https://github.com/ncr1989/library-frontend)
- [Backend repository](https://github.com/ncr1989/library_api)

Both repositories must be available locally.

The Compose configuration expects the following directory structure:

    library_workspace/
    |
    +-- library_frontend/
    |   |
    |   +-- library-frontend/
    |       |
    |       +-- compose.e2e.yaml
    |
    +-- library_api/
        |
        +-- library-api/
            |
            +-- Dockerfile

If you are cloning the repositories for the first time, make sure they are placed in these corresponding directories.

## 2. Start Docker Desktop

Start Docker Desktop and make sure the Docker engine is running.

You can verify that Docker is available by executing:

    docker --version

And:

    docker compose version

## 3. Start the application

Open a terminal in the frontend repository directory:

    cd library_workspace/library_frontend/library-frontend

Build the required Docker images and start the services:

    docker compose -f compose.e2e.yaml up --build -d

Docker Compose starts three services:

| Service | Description |
| --- | --- |
| MySQL | Stores application data. |
| Backend | Runs the Spring Boot REST API. |
| Frontend | Serves the Angular application through Nginx. |

The backend waits for the database to become healthy before starting.

The frontend waits for the backend to become healthy before starting.

## 4. Check the services

To verify that the containers are running, execute:

    docker compose -f compose.e2e.yaml ps

The services should eventually report a healthy or running status.

To inspect application logs, use:

    docker compose -f compose.e2e.yaml logs

You can also inspect an individual service:

    docker compose -f compose.e2e.yaml logs backend

## 5. Access Library Manager

Once the services are running, open a web browser and navigate to:

[http://localhost:4200](http://localhost:4200)

The login page will be displayed.

Enter your application account credentials to access the corresponding interface.

The available features depend on the permissions associated with your account.

## 6. Stop the application

To stop and remove the containers, execute:

    docker compose -f compose.e2e.yaml down

This stops the frontend, backend and MySQL containers.

**Important:** this Compose configuration is intended for local integration testing and demonstration. It does not configure persistent database storage, so treat the database contents as temporary. It should not be used as a production deployment configuration.

## Troubleshooting

### Docker is not running

Make sure Docker Desktop is started and the Docker engine is available.

### The frontend cannot be reached

Check that the containers are running:

    docker compose -f compose.e2e.yaml ps

Make sure port 4200 is not already being used by another application.

### A service fails to start

Inspect the logs to identify the problem:

    docker compose -f compose.e2e.yaml logs

If the backend cannot be built, verify that the frontend and backend repositories follow the directory structure described above.
