# TaskFlow

A minimal yet production-grade task management system with authentication, relational data modeling, a REST API, and a clean, responsive UI.

---

## 1. Overview

TaskFlow is a full-stack application that allows users to:

* Register and authenticate securely using JWT
* Create and manage projects
* Add, update, and delete tasks
* Track task status and priority
* View project-level task statistics

### Tech Stack

* **Backend:** Go 1.22, Gin, sqlx, golang-migrate, zap logger, JWT
* **Database:** PostgreSQL 16 (UUIDs, proper indexing, ENUMs)
* **Frontend:** React 18, TypeScript, Vite, TanStack Query, React Router
* **Infrastructure:** Docker, Docker Compose (multi-stage builds)

---

## 2. Architecture Decisions

### Backend

Structured using a clean layered architecture:

```
cmd/server/main.go          — entrypoint
internal/
  handlers/                 — HTTP layer
  services/                 — business logic
  repositories/             — DB queries
  models/                   — shared types
  middleware/               — JWT, logging
  utils/                    — helpers
migrations/                 — SQL migrations
```

### Key Decisions

* **Gin over Fiber:** Better ecosystem, middleware support, and native validation
* **sqlx over ORM:** Transparent SQL, no hidden queries, better control
* **Manual DI:** Simple and explicit, avoids unnecessary abstraction
* **JWT Auth:** Stateless authentication with 24-hour expiry

### Tradeoffs / Omissions

* No refresh tokens (kept simple for scope)
* No RBAC system (only ownership checks)
* No caching layer
* No rate limiting

---

## 3. Running Locally

**Prerequisites:** Docker and Docker Compose

```bash
git clone https://github.com/sonawaneom12/taskflow
cd taskflow

# Create environment file
cp .env.example .env

# Start everything
docker compose down -v
docker compose up --build
```

### Access the app:

* Frontend: http://localhost:3000
* Backend API: http://localhost:8080
* Health check: http://localhost:8080/health

> First run may take a few minutes due to Docker image builds.

---

## Environment Variables

Create a `.env` file in the root:

```env
JWT_SECRET=your-secret-key
DB_USER=taskflow
DB_PASSWORD=taskflow
DB_NAME=taskflow
```

* JWT secret is required for authentication
* Secrets are NOT hardcoded in source code

---

## 4. Running Migrations

Migrations run automatically on backend startup using golang-migrate.

Manual run (optional):

```bash
go install -tags 'postgres' github.com/golang-migrate/migrate/v4/cmd/migrate@latest

migrate -path ./backend/migrations \
        -database "postgres://taskflow:taskflow@localhost:5432/taskflow?sslmode=disable" \
        up
```

---

## 5. Test Credentials

Seed data provides a ready-to-use account:

```
Email:    test@example.com
Password: password123
```

Includes:

* 1 demo project
* 3 sample tasks (todo, in_progress, done)

---

## 6. API Reference

### Authentication

#### POST /auth/register

```json
{ "name": "Jane", "email": "jane@example.com", "password": "password123" }
```

#### POST /auth/login

```json
{ "email": "jane@example.com", "password": "password123" }
```

---

### Projects

* GET `/projects`
* POST `/projects`
* GET `/projects/:id`
* PATCH `/projects/:id`
* DELETE `/projects/:id`
* GET `/projects/:id/stats`

---

### Tasks

* GET `/projects/:id/tasks`
* POST `/projects/:id/tasks`
* PATCH `/tasks/:id`
* DELETE `/tasks/:id`

---

### Example Task Request

```json
{
  "title": "Design homepage",
  "priority": "high",
  "due_date": "2026-04-15T00:00:00Z"
}
```

> Due dates must be in ISO 8601 (RFC3339) format.

---

## 7. Security

* Passwords hashed using bcrypt
* JWT authentication for protected routes
* Secrets managed via environment variables

---

## 8. What I’d Do With More Time

### Backend

* Add refresh tokens and token rotation
* Implement RBAC (project members, roles)
* Add rate limiting (Redis-based)
* Add WebSocket for real-time updates

### Frontend

* Drag-and-drop Kanban board
* Improved filtering/search
* Better UX with skeleton loaders

### Infrastructure

* Kubernetes deployment
* Centralized logging (Loki/Datadog)
* Secrets management (Vault/AWS Secrets Manager)

### Testing

* Integration tests with test containers
* Frontend unit tests

---

## Final Notes

* Fully Dockerized application
* Runs with a single command
* No manual setup required
* Backend automatically runs migrations

---
