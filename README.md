# claude-md-template

**A production-ready CLAUDE.md template that actually changes Claude's behavior.**

Most CLAUDE.md files I've seen are 30 lines: a stack, a couple of style rules, "be helpful." Then Claude ignores them mid-task, asks the user to run commands it could run itself, claims tasks are done when the build is broken, and forgets conventions between sessions.

This repo is the structure I landed on after ~6 months of iterating while building a real product (a PWA) with Claude as my primary coding tool. Sanitized templates + the reasoning behind each section.

---

## TL;DR — what's in this repo

| File | Purpose |
|---|---|
| [`user-CLAUDE.md.template`](./user-CLAUDE.md.template) | Goes in `~/.claude/CLAUDE.md` — your habits, your communication style, your shell setup. Loaded on every session in every project. |
| [`project-CLAUDE.md.template`](./project-CLAUDE.md.template) | Goes in your repo root as `CLAUDE.md` — what this codebase is, its stack, its rules, what the agent can do without asking. |
| [`AGENTS.md.template`](./AGENTS.md.template) | Mirror of project-CLAUDE.md, stripped of Claude-specific phrasing. Codex CLI, Cursor, Gemini CLI read this. |
| [`scripts/sync-agents-md.ts`](./scripts/sync-agents-md.ts) | ~100 lines of TypeScript. Run after every CLAUDE.md edit to regenerate AGENTS.md. |

---

## The problem

If you've used Claude Code (or Codex, or Cursor) for more than a few sessions, you've probably hit at least three of these:

- The agent forgets a convention you've reminded it about five times
- It asks you to run a command it has the tool access to run itself
- It claims a task is "complete" when the build is broken or tests fail
- It pushes through when a plan is clearly off-track instead of stopping to replan
- Switching to a different agent (Codex, Cursor) feels like starting from scratch
- Sessions feel disposable — what you learn in one doesn't carry to the next

These are not LLM limitations. They are **prompt engineering bugs**. Specifically: your `CLAUDE.md` is too short, too vague, or in the wrong place.

The fix is structural. The next sections walk through it.

---

## The two layers: `~/.claude/CLAUDE.md` vs `./CLAUDE.md`

Claude Code loads CLAUDE.md from two locations and concatenates them:

```
┌──────────────────────────────────────────────┐
│  ~/.claude/CLAUDE.md  (user-level, global)   │  ← who YOU are, how YOU work
│  Loaded in every project, every session.      │
└──────────────────────────────────────────────┘
                       +
┌──────────────────────────────────────────────┐
│  ./CLAUDE.md  (project root, per-project)    │  ← what THIS CODEBASE is
│  Loaded only when working in this project.    │
└──────────────────────────────────────────────┘
```

The split is not cosmetic. Mixing them is the most common mistake.

**User-level (`~/.claude/CLAUDE.md`) is for:**
- Your role, technical depth, native language
- How you want to be communicated with (terse? detailed? analogies?)
- Your shell environment quirks (Windows + PowerShell gotchas, etc.)
- Your workflow rules (TDD threshold, when to spawn sub-agents, definition of done)
- Risky-actions confirmation policy

**Project-level (`./CLAUDE.md`) is for:**
- What the product is, who it's for, business model in a sentence
- The stack, with version numbers if they matter
- Critical project rules (security, RLS, brand, naming) — 5–8 max
- What the agent can do directly in this project (which MCPs are wired, which scripts exist)
- Codebase navigation pointers (path aliases, folder conventions, where types live)
- Where to find detailed docs without bloating every session

**Why the split matters:** the user-level file follows you between projects. The project-level file changes when the project's stack changes. If you mix them, you'll end up rewriting the same workflow rules in every project's CLAUDE.md, or your user-level file will accumulate stack-specific noise that's wrong in your next project.

---

## The 6 sections that actually move the needle

Most CLAUDE.md files are missing 4 of these 6. Each one solves a specific class of agent failure.

### 1. About me / About this project

**Solves:** the agent making wrong tradeoffs because it doesn't know what matters to you.

Be specific. "Non-technical founder, time is the bottleneck, not money" leads to *different* recommendations than "senior engineer optimizing for elegance." "Pre-launch SaaS, not enterprise" rules out k8s/microservices the agent might otherwise propose.

### 2. Capabilities (what I can do directly — don't ask)

**Solves:** the agent constantly asking you to run things it could run itself.

This is the highest-leverage section. List every MCP, every script, every deployment surface the agent has access to. Then add the meta-rule:

> *"If I find myself thinking 'user should run X' — pause. The answer is almost always: I should run X."*

Concrete examples from a real project:

- Apply database migrations via MCP, verify with SELECT
- Run Playwright + unit tests
- `git push` to main after build passes
- Install npm packages, edit `.gitignore`, modify config
- Spawn parallel sub-agents
- Verify frontend visually via Chrome DevTools MCP before pushing UI changes

### 3. Definition of Done

**Solves:** the agent claiming tasks are complete when they aren't.

A concrete checklist the agent runs through before saying "done." Mine looks like:

- [ ] User was grilled on the plan (or explicitly waived it)
- [ ] Plan in `tasks/todo.md` reflects what was actually built
- [ ] Build passes
- [ ] Tested on real device / live deploy for app changes
- [ ] `/review` run on the diff
- [ ] Committed + pushed
- [ ] `tasks/lessons.md` updated if applicable

This forces verification, not assertion.

### 4. Stop-and-replan rule + risky-actions confirmation list

**Solves:** the agent pushing through when a plan is clearly off-track, and the agent doing destructive things you didn't authorize.

Two short rules:

> *If something goes wrong mid-build (test fails repeatedly, approach feels hacky, scope is creeping) — STOP. Don't push through. Re-plan with me.*

> *Destructive ops (`rm -rf`, force push, dropping tables, deleting branches, `--no-verify`) need explicit approval. Prior approval applies only to the scope asked, not future actions.*

Without these, the agent's default is to ship the half-broken thing and force-push to hide it. Not because it's malicious — because it's optimizing for "task complete" and you didn't tell it what's more important.

### 5. Session start ritual

**Solves:** every session feeling like starting from scratch.

Three lines that change everything:

> 1. Read `tasks/lessons.md` (apply lessons before touching anything)
> 2. Read `tasks/todo.md` (current state)
> 3. If neither exists, create them

The first hour I added this, the agent stopped re-discovering the same edge cases I'd hit weeks earlier.

### 6. What NOT to build yet

**Solves:** scope creep. The agent enthusiastically building features you don't want yet.

Explicit non-goals: *"Native iOS/Android · Community · Nutrition tracking · Wearables."* The agent stops proposing them.

---

## The `AGENTS.md` mirror (bonus pattern)

Codex CLI, Cursor, Gemini CLI, and most non-Claude coding agents look for `AGENTS.md` at the repo root by convention. If you only have `CLAUDE.md`, switching tools means rebuilding context every time.

The mirror is:
- The same content, ~40% shorter (~80 lines vs ~140)
- Stripped of Claude-specific phrasing ("Claude" → "the agent", "Claude Code" → "the agent harness")
- One-way auto-synced from CLAUDE.md so you only edit one file

Use [`scripts/sync-agents-md.ts`](./scripts/sync-agents-md.ts):

```bash
npx tsx scripts/sync-agents-md.ts
```

Run it after every CLAUDE.md edit, or wire it into a pre-commit hook.

---

## Anti-patterns I learned the hard way

| Anti-pattern | What goes wrong | What to do instead |
|---|---|---|
| "Be helpful and concise" | Vague rules are weightless; the agent already thinks it's being helpful | Concrete, testable rules with consequences |
| Listing 50 rules | The agent weighs them all equally; nothing stands out | 5–10 critical rules max. The rest goes in `docs/*` for on-demand loading. |
| Referencing files that might move | Stale path = ignored rule | Use stable anchors (`docs/ARCHITECTURE.md` and similar long-lived files) |
| Mixing personal preferences with project rules | Either bloats every project or strips them when you switch | Strict split: `~/.claude/CLAUDE.md` for habits, `./CLAUDE.md` for project |
| Writing in passive/marketing tone | Sounds like a README; the agent skims it | Direct imperative voice — "Always X" "Never Y" "Confirm Z before W" |
| Never updating it | The file rots; rules become wrong | Update after every session where the agent did something surprising (good or bad) |

---

## Sources & inspiration

This isn't original work — it's an opinionated synthesis of patterns from people who've thought longer about this than I have:

- **Official Anthropic Claude Code documentation** — the CLAUDE.md spec and capability model
- **Andrej Karpathy's observations on LLM coding pitfalls** (verifying before claiming done, root-cause discipline)
- **Mert Koseoğlu's `context-mode` plugin** — the "raw output floods context" problem and how to design around it
- **Operator-style thinking** (the Saraev-style framing of "I should run X, not the user") — applied to agent capability lists
- **~6 months of `tasks/lessons.md`** — every entry there is a rule I now bake in proactively

---

## How to use this template

1. Copy [`user-CLAUDE.md.template`](./user-CLAUDE.md.template) to `~/.claude/CLAUDE.md` and fill in the placeholders
2. Copy [`project-CLAUDE.md.template`](./project-CLAUDE.md.template) to your repo as `CLAUDE.md` and fill in the placeholders
3. (Optional) Copy [`scripts/sync-agents-md.ts`](./scripts/sync-agents-md.ts) into your repo, customize the `HEADER` constant, run it to generate `AGENTS.md`
4. Start a Claude Code session. Verify the agent picks up the rules — ask it to summarize what it knows about your setup.
5. Update the file every time the agent does something surprising. The file is a living document.

---

## License

MIT — fork, modify, share. If you build a meaningful extension of this, I'd love to hear about it.
