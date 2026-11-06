# ADR 0001 – TypeScript end-to-end

**Status:** Accepted · v0

## Context
The brief allows "C# .NET, Java, Rust or any language" for the API and requires React for the UI. Reviewers will assess both my code and my understanding of it, so the stack has to be one I can explain line by line.

## Options considered
1. **TypeScript (Node/Express) + React.** One language across both halves; types can be shared; fast feedback loop.
2. **C# ASP.NET Core + React.** Strong fit for fintech and listed first in the brief, but it means two languages and a slower dev loop for me.
3. **Python (FastAPI) + React.** Clean and fast to write, but it's still two languages.

## Decision
Option 1: TypeScript on both sides, with Express (not NestJS).

Why Express instead of NestJS: NestJS gives you layering and dependency injection automatically through decorators. With Express I have to build the controller/service/repository layers and wire the dependencies myself. That makes the SOLID structure visible in the code instead of hidden inside the framework.

## Consequences
- ✅ One language, one toolchain (npm, Vitest, ESLint, Prettier).
- ✅ I write the dependency wiring by hand in one place (`api/src/container.ts`), which is easy to show and explain.
- ⚠️ Express doesn't enforce a structure, so I have to keep it disciplined myself (rules in `CLAUDE.md`).
- ⚠️ Node is single-threaded. That's fine for this workload and worth noting under scaling.
