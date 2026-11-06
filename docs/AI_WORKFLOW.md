# How I used AI on this project

The brief encourages "thoughtful and effective use of AI tools". This file records how I did that: what I delegated, what I kept for myself, and where I had to correct the AI.

## My approach

1. **I plan first, then delegate.** I write the requirements, contract and ADRs (with AI as a sparring partner) before any code is generated. The agent builds against a spec instead of guessing.
2. **The agent follows written rules.** `CLAUDE.md` sets the architecture, conventions and things it must never do. That's context engineering: steering the agent with standing instructions instead of repeating them in every prompt.
3. **I give the agent small tasks.** One iteration = one branch = a few focused tasks, each small enough to review fully.
4. **I review everything.** I read every diff, run it, and check it against the plan. Nothing is merged that I can't explain.
5. **The AI quizzes me.** After each iteration I have the AI question me on the code, to confirm I understand it and haven't just accepted it.

## Log

One entry per notable moment, recorded as it happens.

| Iteration | What I asked for | What the AI got wrong / what I caught | What I did |
|---|---|---|---|
| v0.0 | Turn the brief into a requirements checklist | — | Mapped each item to an iteration so nothing gets missed |
