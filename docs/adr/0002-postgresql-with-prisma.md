# ADR 0002 – PostgreSQL with Prisma

**Status:** Accepted · v0

## Context
Blog posts have a fixed shape (title, content, author, timestamps), and in v6 each post will belong to a user (a relation). The brief accepts relational or NoSQL storage.

## Options considered
1. **PostgreSQL + Prisma.** Relational, strict schema, versioned migrations, type-safe queries.
2. **MongoDB + Mongoose.** Flexible schema, but nothing here needs that flexibility, and relations are weaker.
3. **SQLite.** Zero setup, but a weaker production story and less to demonstrate with Docker.

## Decision
PostgreSQL, accessed only through Prisma, and only from the repository layer.

## Consequences
- ✅ Prisma uses parameterised queries, which protects against SQL injection by default.
- ✅ Migrations are in git, so the database schema has a history like the code does.
- ✅ Docker Compose runs a real Postgres, so the reviewer's setup matches mine.
- ⚠️ Prisma types would leak into the service if I'm careless. The repository therefore returns plain domain objects, not Prisma types.
