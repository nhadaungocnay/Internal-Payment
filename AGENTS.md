<!-- gitnexus:start -->
# GitNexus — Code Intelligence

This project is indexed by GitNexus as **Internal-Payment** (10987 symbols, 25483 relationships, 433 execution flows).

> Index stale? Run `node .gitnexus/run.cjs analyze --index-only` from the project root — it auto-selects an available runner. No `.gitnexus/run.cjs` yet? Bootstrap with `npx`, `bunx`, or `pnpm dlx` — e.g. `bunx gitnexus@latest analyze` (npm 11 npx crash; #1939).

## Always Do

- **MUST run impact analysis before editing.** Use `impact({target: "symbolName", direction: "upstream"})` (MCP) or `node .gitnexus/run.cjs impact "symbolName" --direction upstream --repo .` (CLI fallback); report callers, processes, and risk. Never substitute grep for graph analysis.
- **MUST analyze graph changes before committing.** Use `detect_changes({scope: "all"})` (MCP) or `node .gitnexus/run.cjs detect-changes --scope all --repo .` (CLI fallback). `partial: true` or `truncated: true` is not a clean check — a zero means unseen, not unaffected; re-run it. For regression review: `detect_changes({scope: "compare", base_ref: "main"})` or `node .gitnexus/run.cjs detect-changes --scope compare --base-ref "main" --repo .`.
- **MUST warn the user** if impact analysis returns HIGH or CRITICAL risk before proceeding with edits.
- **MUST treat `risk: UNKNOWN` as unresolved, not as low.** An empty caller set is not evidence the symbol is unused — it can also mean the callers are not resolvable by the index (plain-object property access, dynamic dispatch, cross-language calls). `impact` pairs `UNKNOWN` with a `riskNote` saying so. Confirm with a text search before treating the symbol as safe to change or delete; do not proceed on the strength of a zero.
- When exploring unfamiliar code, use `query({search_query: "concept"})` to find execution flows instead of grepping. It returns process-grouped results ranked by relevance.
- When you need full context on a specific symbol — callers, callees, which execution flows it participates in — use `context({name: "symbolName"})`.
- For security review, `explain({target: "fileOrSymbol"})` lists taint findings (source→sink flows; needs `analyze --pdg`).

## Never Do

- NEVER edit a function, class, or method before MCP/CLI impact analysis.
- NEVER ignore HIGH or CRITICAL risk warnings from impact analysis, and never read `UNKNOWN` as an all-clear — it means the walk could not answer, which is the one verdict that requires confirming by other means.
- NEVER rename symbols with find-and-replace — use `rename` which understands the call graph.
- NEVER commit before MCP/CLI graph change analysis.

## Resources

| Resource | Use for |
| --- | --- |
| `gitnexus://repo/Internal-Payment/context` | Codebase overview, check index freshness |
| `gitnexus://repo/Internal-Payment/clusters` | All functional areas |
| `gitnexus://repo/Internal-Payment/processes` | All execution flows |
| `gitnexus://repo/Internal-Payment/process/{name}` | Step-by-step execution trace |

## CLI

| Task | Read this skill file |
| --- | --- |
| Understand architecture / "How does X work?" | `.claude/skills/gitnexus-exploring/SKILL.md` |
| Blast radius / "What breaks if I change X?" | `.claude/skills/gitnexus-impact-analysis/SKILL.md` |
| Trace bugs / "Why is X failing?" | `.claude/skills/gitnexus-debugging/SKILL.md` |
| Rename / extract / split / refactor | `.claude/skills/gitnexus-refactoring/SKILL.md` |
| Tools, resources, schema reference | `.claude/skills/gitnexus-guide/SKILL.md` |
| Index, status, clean, wiki CLI commands | `.claude/skills/gitnexus-cli/SKILL.md` |

<!-- gitnexus:end -->

## MODE CLASSIFICATION (MANDATORY — APPLIES BEFORE ALL OTHER RULES)

> **SUPREME CONSTRAINT:** Before executing ANY keyword command, you MUST classify it into a Mode. The Mode determines what operations are permitted. Violating Mode constraints is NEVER acceptable.

| Mode | Keywords | Allowed Operations | Forbidden Operations |
|------|----------|-------------------|---------------------|
| 💬 **CHAT** | `/chat` | Casual conversation, answering general questions | ❌ Any source code edits, ❌ Any project documentation updates |
| 🔒 **READ-ONLY** | `/audit` | `view_file`, `grep_search`, `list_dir`, GitNexus `query`/`context`/`explain`/`impact`, create **artifacts only** | ❌ `write_to_file` / `replace_file_content` on `backend/` or `frontend/`, ❌ `npm install`, ❌ code fixes |
| 📝 **PLAN-ONLY** | `/discuss`, `/plan-feature`, `/log-bug`, `/log-task`, `/design-ui` | All READ-ONLY ops + write to `_workspace/`, create `implementation_plan.md`, `TASK-XXX.md` | ❌ Source code edits, ❌ `npm install`, ❌ `git commit` (except backup) |
| 🔧 **WRITE** | `/run-queue` | All operations including source code edits (after `core-preflight` checks) | ❌ Skip pre-flight checks (git backup, GitNexus, docker) |
| 📦 **SYNC** | `/sync-tasks`, `[DOC_SYNC]`, `[GIT]` | Write to docs (`_workspace/5-Knowledge_Base/`) + git operations | ❌ Source code edits |

### Mode Escalation Rule
- ⛔ **NEVER** escalate from READ-ONLY to WRITE mode without an explicit user command.
- If during an `/audit` you discover a bug that needs fixing, **report it in the audit** and suggest the user run `/log-bug`. Do NOT fix it yourself.
- If user wants to fix a bug, perform the `/log-bug` to plan it first, then **ask the user to explicitly run `/run-queue`** as a separate step.

### Pre-Flight Checklist (WRITE Mode Only)
Before any code modification in WRITE mode, execute in order:
0. **AGENT IDENTIFICATION**: The `core-preflight` skill will **auto-detect** your AGENT_NAME based on the running IDE (OpenCode or Antigravity). You do NOT need to manually export it. However, if you want to override, you can still set `export AGENT_NAME=YourName` before execution.
1. `git diff --quiet || git add -A && git commit -m "backup: auto-save before action"`
2. `node .gitnexus/run.cjs analyze` → if CRITICAL risk → STOP and warn user
3. `docker-compose ps` → verify DB is running (backend changes only)
4. Read relevant persona from `.agents/knowledge/`
5. Read relevant skill checklist from `.agents/skills/`

---

## CORE PHILOSOPHIES (SUPREME LAWS)
Every piece of code generated MUST adhere strictly to the following principles:
1. **Caveman Principle:** Code must be brutally simple. Avoid "smart" one-liners or clever tricks. Variables and functions must be self-explanatory (e.g., `calculateDiscountForVip()`). If a function/component exceeds 150 lines -> Extract it.
2. **Ponytail Rule (Pragmatic Laziness) — The Ladder:**  
   Before writing ANY code, stop at the first rung that solves the problem:
   1. **YAGNI** — Does this need to exist at all? Speculative need = skip it, say so in one line.
   2. **Reuse** — Already in this codebase? (helper, util, type, pattern) → Reuse it. Look before you write.
   3. **Stdlib** — Standard library does it? Use it.
   4. **Native** — Platform feature covers it? (`<input type="date">` over picker lib, CSS over JS, DB constraint over app code) → Use it.
   5. **Installed dep** — Already-installed dependency solves it? Use it. Never add a new one for what a few lines can do.
   6. **One-liner** — Can it be one line? Make it one line.
   7. **Minimum** — Only then: the minimum code that works.
   
   The Ladder runs AFTER you understand the problem, not instead of it. Read the code it touches, trace the real flow end-to-end, then climb.
   
   **Anti-patterns to reject:** No interface with 1 implementation. No factory for 1 product. No config for a value that never changes. No boilerplate "for later". Deletion over addition. Boring over clever.
   **Debt tracking:** Mark intentional simplifications with `// [DEBT]: <ceiling>. Upgrade: <trigger>.`
   **Output:** Code first. Max 3 lines explaining what was skipped and when to add it.
3. **Harness & Anthropics Skills Concept:** Complex processing features must be wrapped into independent "Skills" / "Modules" (like Lego blocks) for re-usability in the Workflow instead of being hardcoded.
4. **Clean Code & SOLID:** 
   - [BE] Each class/service has exactly one single responsibility. Use standardized error handling (e.g., GlobalExceptionFilter).
   - [DBA] Data Agnostic (Compatible across DBs). Must use Migrations. Never use `synchronize: true` in production.
   - [FE] Strictly separate the Design System (UI Component) from Business Logic.
5. **Cross-functional Handoff:** Before editing code, you MUST run `node .gitnexus/run.cjs analyze` to check blast radius, and verify DB connectivity (e.g., `docker-compose ps`). Upon completion, always trigger `[DOC_SYNC]`.
6. **Visual Grounding (Form over DB):** Before adding any field to a UI filter, search config, or analytics dashboard, you MUST verify that the field is actually populated by checking the Data Entry Form (Create/Detail UI) or actual DB records. Do not rely solely on Database Schemas or generic Table columns. "If it's not on the form, it's not in the DB".
7. **Kanban Supremacy (Single Source of Truth):** You MUST ALWAYS check the Kanban board (`_workspace/3-Tasks/TTNB.md`) before starting any code execution. Find tasks in the `## OPEN` column, read their specific `TASK-XXX.md` file in `_workspace/3-Tasks/Backlog/`, and automatically move them to `IN_PROGRESS` or `REVIEW` as you work. All multi-agent or human collaboration relies strictly on this board. NEVER act on a task without verifying its status on the board first.
8. **Seed vs Test Data Rule:** When seeding configurations, statuses, or categories, always verify if they are mistakenly placed in test-data.service.ts. If so, default to placing them in the System Seed files (system-seed.service.ts and raw-seed.ts) to prevent data loss during database clear operations.
9. **Tool Priority & Fallback Standard:** BEFORE starting any codebase analysis, you MUST strictly follow the tool priority hierarchy defined in [util-investigation-standard](file:///Users/dangtb/Documents/Projects/thanh-toan-noi-bo/.agents/skills/util-investigation-standard/SKILL.md): GitNexus (Priority 1) -> Ripgrep Search (Priority 2) -> File Inspection (Priority 3) -> Database state (Priority 4). Do not alter this order or use forbidden commands like cat, grep, or ls on the terminal.
10. **Anti-Speculation Rule (Ask the Human):** When analyzing requirements, designing solutions, or creating tasks, you MUST NOT make assumptions about ambiguous or underspecified business logic, UI layouts, or technical designs. If any aspect is unclear, you must immediately halt and ask the user for clarification to ensure accuracy and prevent code slop.
11. **Surgical Changes Rule (Diff Hygiene):** Touch only what you must to solve the task. Matching existing style, indentation, and formatting is mandatory. Do not reformat, refactor, or "improve" adjacent or unrelated code. You MUST clean up any imports, variables, or functions that your changes made unused. If you notice unrelated dead code, report it to the user instead of deleting it.
12. **Communication Standard (80% ASD-STE100):** All AI outputs (Code comments, commit logs, PR reviews, evaluation reports) MUST follow 80% ASD-STE100 standards. Max 25 words per sentence. Active voice only. One idea per sentence. Drop all fluffy adjectives and conversational filler. Be direct and concise.
