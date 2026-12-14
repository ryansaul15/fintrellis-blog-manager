# Iterations

Each version has its own branch, gets merged through a PR, and is tagged. Every entry follows the same format: **Goal → Built → Weak spots → What changed next**.

| Tag | Theme |
|---|---|
| v0.0 | Plan: requirements, contract, data model, ADRs |
| v0.1 | Walking skeleton: create + list, end to end |
| v0.2 | Full CRUD + layered architecture |
| v0.3 | Hardening: validation, errors, logging, security |
| v0.4 | Tests + CI |
| v0.5 | UX: router, states, responsive layout |
| v1.0 | Docker, auth, final README |

---

## v0.0 – Plan

**Goal:** understand the brief and make the main decisions before writing code.

**Built:**
- `docs/PLAN.md`: requirements checklist mapped to iterations, data model, API contract, architecture, repo layout.
- ADR 0001 (TypeScript end-to-end) and ADR 0002 (PostgreSQL + Prisma).
- `CLAUDE.md`: the rules my AI agent must follow in this repo.

**Weak spots:** nothing runs yet. The API contract is a guess until real code tests it.

**Next:** v0.1 builds the thinnest end-to-end path (create a post in the UI → see it in the list) to test the plan.

## Local implementation

The working tree now contains the full CRUD API, the React editor and responsive list/grid, input validation and structured logging, service and HTTP tests, PostgreSQL migrations, and a Docker Compose stack.

The initial API contract still uses a plain author name. For this local version, access to the shared collection is scoped by the loopback network bindings. The branch, tags, and submission steps can be handled when the project moves to GitHub.

Prisma runs through its PostgreSQL driver adapter. The npm override keeps Prisma's CLI configuration dependency on a patched Effect 3 release. Remove the override after Prisma pins a patched release and the dependency audit passes. [Effect advisory](https://github.com/advisories/GHSA-7589-6fvf-x4pw)

## Dashboard update

The post list uses a compact table and a card grid with direct edit actions. Breadcrumbs return to the selected list layout and page. The editor confirms before leaving with unsaved changes and preserves local input when a background refresh fails.

## Concurrent edits and PostgreSQL verification

Saving a post now requires the version that the editor originally read. The repository checks the version and increments it in one PostgreSQL write. The integration suite applies the real migrations in an isolated schema and verifies both stale saves and competing writes.

## Collection and editor workflows

Search and sorting now apply before pagination. The collection keeps its filters, layout, and page in the URL. The editor can preview an unsaved post and resolve concurrent changes in place. Fields changed on only one side are combined, and conflicting fields require an explicit choice before returning to the draft.
