# v0 – Plan

> Goal of v0: understand the problem before writing code. Everything below is a decision I can change later, and each change will be logged in `ITERATIONS.md`.

## 1. Requirements breakdown

The brief, turned into checkable items. Each one maps to the iteration that delivers it.

| # | Requirement (from brief) | How I'll meet it | Iteration |
|---|---|---|---|
| B1 | RESTful API | Resource-based routes under `/api/posts`, correct verbs + status codes | v1–v2 |
| B2 | CRUD for blog posts | Create, list, get one, update, delete | v1–v2 |
| B3 | Error handling | Custom error classes + one global error handler, consistent JSON error shape | v3 |
| B4 | Logging | Structured JSON logs (Pino) with a request ID on every line | v3 |
| B5 | Input validation | Zod schemas on every write endpoint; 400 with field-level messages | v3 |
| B6 | SOLID / best practices | Controller → Service → Repository layers, dependencies injected via interfaces | v2 |
| B7 | Relational / NoSQL DB | PostgreSQL via Prisma ORM, schema under migrations | v1 |
| B8 | Unit tests | Vitest; service layer tested against an in-memory repository | v4 |
| B9 | *Bonus*: Docker | Dockerfiles + `docker compose up` runs DB, API and UI | v6 |
| F1 | React UI | React + Vite + TypeScript | v1 |
| F2 | Forms to add / update / delete | One reusable `PostForm` (create + edit modes); delete with confirmation | v2, v5 |
| F3 | List/grid, clean + responsive | CSS grid of post cards, mobile-first | v5 |
| F4 | React state management | `useState` for form state; TanStack Query for server state | v1, v5 |
| F5 | *Bonus*: React Router | `/`, `/posts/new`, `/posts/:id`, `/posts/:id/edit`, 404 | v5 |
| X1 | Security | Validation, ORM (no SQL injection), CORS allow-list, helmet, rate limit, no secrets in git | v3 |
| X2 | *Bonus*: Authentication | JWT login; only a post's author can edit/delete it | v6 |
| D1 | README | Run instructions, design choices, bonus features | v6 |

**Out of scope (on purpose):** the brief says *"Please stick to the above requirements!"*, so I'm not adding features outside it (no comments, likes, AI features, rich-text editor).

## 2. Data model

```
Post
  id          UUID        primary key
  title       string      required, 3–150 chars, trimmed
  content     text        required, 10–20,000 chars
  author      string      required, 2–80 chars   (becomes a User relation in v6)
  createdAt   timestamp   set by DB
  updatedAt   timestamp   set by DB on every update
  version     integer     starts at 1 and increments on each update
```

Why UUIDs: they don't reveal how many posts exist and can't be guessed in sequence.

## 3. API contract

Base URL: `/api`. JSON in, JSON out.

| Method | Path | Body | Success | Errors |
|---|---|---|---|---|
| GET | `/posts?page=1&pageSize=10` (optional `q` and `sort`) | – | 200 `{ data: Post[], meta: { page, pageSize, total } }` | 400 bad query |
| GET | `/posts/:id` | – | 200 `Post` | 404 |
| POST | `/posts` | `{ title, content, author }` | 201 `Post` + `Location` header | 400 |
| PUT | `/posts/:id` | `{ title, content, author, version }` | 200 `Post` | 400, 404, 409 stale version |
| DELETE | `/posts/:id` | – | 204 (empty) | 404 |
| GET | `/health` | – | 200 `{ status: "ok" }` | – |

**Error shape** (based on RFC 7807 Problem Details), the same for every error:

```json
{
  "type": "validation_error",
  "title": "Invalid request body",
  "status": 400,
  "detail": "One or more fields are invalid.",
  "errors": { "title": ["Title must be at least 3 characters"] },
  "requestId": "b1f3…"
}
```

500 errors never include stack traces or internal messages.

## 4. Architecture

```
React (Vite)                         Express API                                  PostgreSQL
┌──────────────┐  HTTP/JSON  ┌────────────┐   ┌─────────────┐   ┌────────────────┐   ┌─────┐
│ Pages        │ ──────────▶ │ Routes /   │ ─▶│ PostService │ ─▶│ PostRepository │ ─▶│ DB  │
│ Components   │             │ Controller │   │ (rules)     │   │ (Prisma impl)  │   └─────┘
│ api/posts.ts │ ◀────────── │ + Zod      │ ◀─│             │ ◀─│                │
└──────────────┘             └────────────┘   └─────────────┘   └────────────────┘
                                   ▲  middleware: requestId → logger → helmet/cors/rate-limit → routes → errorHandler
```

- **Controller**: handles HTTP only (reads the request, calls the service, sends the response).
- **Service**: business rules (e.g. "post must exist before update"). Knows nothing about HTTP or Prisma.
- **Repository**: the only layer that talks to the database. The service depends on an *interface*, so tests can swap in an in-memory version.

## 5. Repo layout

```
fintrellis-blog-manager/
├── api/            Express + Prisma backend
├── web/            React frontend
├── docs/
│   ├── PLAN.md          ← this file
│   ├── ITERATIONS.md    ← what changed in each version, and why
│   ├── AI_WORKFLOW.md   ← how I used AI agents, and where I corrected them
│   └── adr/             ← one file per significant decision
├── CLAUDE.md       rules my AI agent follows in this repo
├── docker-compose.yml
└── README.md
```

## 6. Definition of done (per iteration)

- It runs.
- Tests pass (from v4 onward).
- `ITERATIONS.md` updated with what was weak and what I changed.
- Merged through a PR and tagged `vX.Y`.
- I can explain every file I touched without looking at the AI chat.
