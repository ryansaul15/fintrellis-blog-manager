# How I used AI on this project

I used an AI coding agent to implement the assignment, review the implementation against the brief, and verify the result. I provided the brief, directed the interface changes, and asked the agent to fix the issues surfaced in review.

## From review to fix

The review surfaced a lost-update problem. Two tabs could open the same post, and the second save could silently overwrite the first. I asked the agent to fix that behavior and add PostgreSQL integration tests.

The agent reproduced the problem, added a post version, and made PostgreSQL check and increment it in one write. A stale save now returns a conflict. The editor keeps the draft, combines changes to different fields, and asks the editor to choose a value when both versions changed the same field.

## Verification

The agent ran the production build, 32 service and HTTP tests, and four PostgreSQL integration tests from a fresh clone of the private repository. The integration suite applies migrations in an isolated schema and checks that exactly one of two competing saves succeeds. In Chromium, the agent verified both conflict resolution and a second concurrent edit during review. These checks also exercised search, pagination, and draft preview.
