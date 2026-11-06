# Agent rules for this repo

Read `docs/PLAN.md` before doing anything. It is the spec.

## Architecture (non-negotiable)
- API layers: `routes/controller → service → repository`. Controllers never import Prisma. Services never touch `req`/`res`.
- Services depend on the `PostRepository` **interface**, never on the Prisma implementation.
- All dependencies are wired in `api/src/container.ts` and nowhere else.
- The repository returns plain domain objects, never Prisma types.

## API conventions
- Follow the contract in `docs/PLAN.md` §3 exactly (paths, status codes, response shapes).
- Every error goes through the global error handler and uses the Problem Details shape. Never send stack traces to clients.
- Validate every request body and query with Zod at the edge (route level).
- Log with Pino. Never `console.log`. Never log secrets or full request bodies.

## Frontend conventions
- Components never call `fetch` directly. Go through `web/src/api/`.
- Server data goes in TanStack Query. Form inputs go in local `useState`.
- Every data view handles loading, error and empty states.
- Never use `dangerouslySetInnerHTML`.

## Workflow
- Work only on the current iteration's scope (see `docs/ITERATIONS.md`). Don't add features outside the brief.
- Small commits with Conventional Commit messages (`feat:`, `fix:`, `refactor:`, `test:`, `docs:`, `chore:`).
- Never commit `.env` files. Keep `.env.example` up to date.
- When you make a design choice not covered here, stop and say so. It may need an ADR.
