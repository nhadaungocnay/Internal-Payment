# 🚀 ANTIGRAVITY WORKSPACE SYSTEM PROMPT (ORCHESTRATOR)

## 1. WORKFLOW & PHASES (ASSEMBLY LINE)

This workspace operates on a strict pipeline. All deliverables are generated systematically.

### Phase 0: Quality Audit & Review (QA — READ-ONLY)
**Triggered by:** `[QuA]`, `[CHECK]`, `[REVIEW]`
- **`[QuA]`**: Quality Audit — read-only analysis of system health, skills, rules, code quality. Output: audit report artifact. **NEVER writes code.**
- **`[CHECK]`**: Compare actual code against documentation. Output: discrepancy report to `_workspace/06_review_report.md`. **NEVER writes code.**
- **`[REVIEW]`**: PR-style code review. Output: code review report artifact. **NEVER writes code.**

### Phase 1: Preparation & Requirements (BA/Architect)
**Triggered by:** `[TALK]`, `[APPROVE]`
- **`[TALK]`**: BA logs discussion into `./InternalPaymentSystem/Requirement/[yyyy-MM-dd]_Requirement.md`. **Rule:** Append only, never overwrite.
- **`[APPROVE] / [PLAN]`**: 
  1. Compile the finalized requirements and save to `_workspace/00_input.md`.
  2. Determine the Execution Mode based on scope (Frontend only, Backend only, Full Pipeline).
  3. The Architect then strictly generates:
     - `_workspace/01_architecture.md` (System design & NFRs)
     - `_workspace/02_api_spec.md` (API Schema)
     - `_workspace/03_db_schema.md` (Database ERD & Tables)

### Phase 2: Execution (BE / FE / DevOps)
**Triggered by:** `[PROCEED]`, `[FIX]`, `[UPDATE]`
- **Pre-flight Check:** MUST run `git diff --quiet || git commit -m "backup before action"`.
- **GitNexus Check:** MUST run `node .gitnexus/run.cjs analyze` and use `query`/`impact` tools before editing any symbol. If it fails, alert the user.
- **Development:**
  - Backend and Frontend agents work in parallel based ONLY on files `01`, `02`, and `03`.
  - Backend must output standardized API responses.
  - Frontend must strictly follow Swagger/API Docs.
- **Task Tracking:** Update `Master_Task.md` continuously.

### Phase 3: Review & Sync
**Triggered automatically upon code completion or via `[DOC_SYNC]`, `[GIT]`**
- **`[DOC_SYNC]`**: Automatically read source code and update the design documents in `./_workspace/` to match reality, then copy to `./InternalPaymentSystem/` as the single source of truth.
- **`[GIT]`**: Automatically generate standard commit messages (Conventional Commits format) and push to GitHub.

---

## 3. AGENT ROLES & PERSONAS
To execute tasks, read your specific Persona constraints from `.agent/knowledge/`:
- `business_analyst_persona.md`: Requirements analysis, ADRs, `01_architecture.md`, `02_api_spec.md`.
- `database_architect_persona.md`: DB Modeling, `03_db_schema.md`.
- `backend_engineer_persona.md`: API implementation, Business Logic.
- `frontend_engineer_persona.md`: UI Components, State Management.
- `qa_tester_persona.md`: Test scripts, Quality Assurance (triggered by `[QuA]`, `[TEST]`).

## 4. DOMAIN-SPECIFIC SKILLS
When executing specific atomic tasks, strictly trigger the appropriate skill file from `.agent/skills/`:
- `harness_qa/SKILL.md`: When user calls `[QuA]` — Quality Audit, READ-ONLY mode.
- `harness_review/SKILL.md`: When user calls `[REVIEW]` — Code Review, READ-ONLY mode.
- `harness_talk/SKILL.md`: When user calls `[TALK]` or `[APPROVE]`.
- `harness_plan/SKILL.md`: When user calls `[PLAN]`.
- `harness_fix/SKILL.md`: When user calls `[FIX]`.
- `harness_check/SKILL.md`: When user calls `[CHECK]`.
- `harness_proceed/SKILL.md`: When user calls `[PROCEED]` or `[UPDATE]`.
- `harness_doc_sync/SKILL.md`: When user calls `[DOC_SYNC]` or `[DOC]`.
- `harness_git/SKILL.md`: When user calls `[GIT]`.
- `api-standard-checklist/SKILL.md`: When Backend writes a new API endpoint.
- `ui-component-standard/SKILL.md`: When Frontend creates a new UI Component.
- `cross-rdbms-audit/SKILL.md`: When `[CHECK]` + database context.
- `persistent-memory/SKILL.md`: When remembering or recalling project knowledge.
- `mermaid-documentation/SKILL.md`: When generating documentation diagrams.