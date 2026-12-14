# Fintrellis Blog Post Manager

A full-stack technical assignment with a React interface, an Express REST API, and PostgreSQL persistence. Create, read, edit, and delete posts. Search and sort the collection, switch between list and grid views, or preview a draft before saving.

## Run with Docker

From the project directory, start Docker and run:

```sh
docker compose up --build --wait
```

Open [http://localhost:8080](http://localhost:8080). The API applies database migrations at startup. The database starts empty. To add six example posts:

```sh
docker compose exec api npm run db:seed:compiled -w api
```

The named volume preserves posts across container restarts. Run `docker compose down` to stop the stack.

## Run in development

Use Node.js 22.13 or later, npm, and PostgreSQL. Start only PostgreSQL with Docker, or point `DATABASE_URL` at an existing local database in `.env`.

```sh
cp .env.example .env
docker compose up -d --wait db
npm ci
npm run db:generate
npm run db:migrate
npm run db:seed  # Optional example posts
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). Vite proxies `/api` to the Express server on port 3001. The example configuration expects PostgreSQL on port 5434.

```sh
npm test       # Service unit tests and HTTP API tests with a mock repository
npm run build  # Type-checks and builds both workspaces
```

### PostgreSQL integration tests

```sh
docker compose up --wait db
npm run test:integration
```

The suite boots the real API, applies every migration to a unique PostgreSQL schema, and drops that schema on teardown. It exercises CRUD, search, pagination, and overlapping updates against PostgreSQL. Set `TEST_DATABASE_URL` to use a different PostgreSQL database whose test user can create schemas.

## REST API

| Method | Path | Result |
| --- | --- | --- |
| GET | `/api/health` | `200` with API liveness |
| GET | `/api/posts?page=1&pageSize=10` | `200` with `{ data, meta: { page, pageSize, total } }` |
| POST | `/api/posts` | `201` with the post and a `Location` header |
| GET | `/api/posts/:id` | `200` with the post |
| PUT | `/api/posts/:id` | `200` with the updated post, or `409` for a stale version |
| DELETE | `/api/posts/:id` | `204` with an empty response |

Create and update expect a JSON object with `title`, `author`, and `content`. Updates also require the `version` from the post response used to open the editor. PostgreSQL checks and increments that version in the same write. On conflict the editor keeps the draft and combines changes to different fields. When both versions changed the same field, the editor asks which value to use. List results default to the most recently updated posts. Use the optional `q` to search title, author, or content, and `sort` to select `updated`, `newest`, or `oldest`. Page size is capped at 100. API errors use `application/problem+json` and include a request ID that matches the server logs.

## Design choices

- **Frontend.** React Router provides direct links for listing, creating, viewing, and editing. TanStack Query owns server state, while the shared editor keeps unsaved input in React state. The interface uses inline validation, explicit loading and empty states, and a keyboard-accessible delete dialog. Post content is rendered as plain text.
- **Backend.** Express routes handle HTTP and validation. The service depends on the `PostRepository` interface. Prisma implements persistence and maps missing writes to the same domain error as missing reads. The repository reads the page and its count from the same PostgreSQL snapshot.
- **Local security.** Zod validates request shapes, Helmet sets response headers, and requests are subject to a JSON size limit, an origin allow-list for CORS, and per-IP rate limits. Pino logs request IDs, routes, timings, and status codes. The Compose setup binds to loopback and uses local-only database credentials. Anyone who can reach the API can edit the shared collection.
- **Bonus features.** React Router navigation and a Docker Compose stack with application, web server, and PostgreSQL containers.

See [the original plan](docs/PLAN.md), [the implementation log](docs/ITERATIONS.md), and the [architecture decisions](docs/adr/).
