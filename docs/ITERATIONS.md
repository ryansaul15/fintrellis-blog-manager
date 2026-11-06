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
