# Vercel Production Deploy Preparation Plan

> **For agentic workers:** Execute sequentially in the main session (no parallel subagents) following `/ponytail:ponytail` minimal-diff rules.

**Goal:** Ensure security hygiene, Vercel serverless compatibility, clean production build validation (`tsc` + `next build`), clean Git commit, and publish (or print exact final auth/publish commands if remote/CLI auth is missing).

**Architecture:** Minimal targeted fixes to `.gitignore` and `supabase/seed.sql`, cleanup of 3 stale compiled `.js` files inside `src/`, verification of existing `src/middleware.ts`, `src/lib/taco/client.ts` static JSON import, API `force-dynamic` exports, `next.config.ts`, and `src/app/layout.tsx`, followed by sequential `npx tsc --noEmit`, `npm run build`, commit, and remote/Vercel CLI checks.

**Tech Stack:** Next.js 16 (App Router), Supabase, Groq SDK, TypeScript, Vercel CLI, Git.

**Spec:** User pre-deploy checklist (Security hygiene, Vercel Serverless compatibility, Local production validation, Commit & Deploy).

## Global Constraints

- Never modify `package.json` or install extra dependencies.
- Never print, log, or commit real values from `.env.local`.
- Windows PowerShell 5.1: NEVER use `&&` (use `;` or separate commands).
- Minimal diff only (`/ponytail:ponytail`): do not refactor working features.

## Review Focus

- `supabase/seed.sql`: Must have ZERO `INSERT INTO auth.users`, ZERO `INSERT INTO auth.identities`, and ZERO plaintext passwords/emails in comments or SQL variables.
- `.gitignore`: Must ignore `.env.local`, `.env*.local`, `scripts/orchestrator.log`, `.vercel/`, and `.superpowers/`, and none of those may be tracked in Git.
- Static TACO bundling: `src/lib/taco/client.ts` statically imports `@/data/taco-fallback.json` (note: `taco-complete.json` does not exist in this repo; `taco-fallback.json` is the bundled catalog).
- API routes & build: All 12 `src/app/api/**/route.ts` export `dynamic = 'force-dynamic'`; `next.config.ts` and `src/app/layout.tsx` reference only existing assets (`public/logo-sabrina.svg`, `src/app/fonts/plus-jakarta-sans-latin.woff2`).
- Deploy gate: Because `git remote -v` is empty and `vercel` CLI is not installed/authenticated, validate build, commit cleanly, and stop with exact 2-command deploy instructions + env var list.

---

### Task 1: Security Hygiene & Repo Cleanup

**Files:**
- Modify: `.gitignore`
- Modify: `supabase/seed.sql:1-95`
- Remove stale compiled files: `src/lib/taco/client.js`, `src/lib/utils.js`, `src/types/nutrition.js`

- [ ] **Step 1: Update `.gitignore`**
  - Add `.env*.local`, `scripts/orchestrator.log`, `.vercel/`, `.superpowers/`, and `.agents/` so local/temp artifacts stay untracked.
- [ ] **Step 2: Sanitize `supabase/seed.sql`**
  - Remove lines 8-85 (all credential comments and the entire `DO $$ ... INSERT INTO auth.users / auth.identities ... END $$;` block with plaintext password/email).
  - Replace with a safe instruction comment explaining how to create the practitioner user in Supabase Auth and map `user_id` before running the seed.
- [ ] **Step 3: Remove stale compiled `.js` files in `src/`**
  - Delete `src/lib/taco/client.js`, `src/lib/utils.js`, and `src/types/nutrition.js`.

### Task 2: Final Production Validation & Commit

- [ ] **Step 1: Run `npx tsc --noEmit`**
  - Expected: exit code 0.
- [ ] **Step 2: Run `npm run build`**
  - Expected: exit code 0 with all 25 routes built.
- [ ] **Step 3: Commit production prep changes and verify remote/Vercel status**
  - Stage `.gitignore`, `supabase/seed.sql`, `src/lib/taco/client.ts`, and `docs/superpowers/plans/2026-12-08-vercel-deploy-prep.md` and commit with `chore: prepare production deploy and sanitize seed`.
  - Confirm `git remote -v` and `vercel` CLI status; if unconfigured/unauthenticated, output the exact 2 commands and required env var names.
