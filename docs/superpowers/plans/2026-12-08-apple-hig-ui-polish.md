# Apple HIG & Clinical Editorial UI Polish Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:dispatching-parallel-agents (Phase 2 only, after Phase 1 consolidates tokens and shared UI components). Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Refactor the visual and UX layer of Projeto Nutri (`@nutri.sabrinasander`) applying Apple Human Interface Guidelines and high-craft clinical editorial restraint while keeping 100% of business logic, API routes, Supabase auth, nutritional engine, TACO search, and PDF export intact.

**Architecture:** Sequential Phase 1 establishes design tokens in `src/app/globals.css`, font weights in `src/app/layout.tsx`, the translucent floating navigation shell (`Sidebar`, `Header`, `DashboardShell`), and shared UI primitives (`Button`, `Card`, `Badge`, `Input`, `Select`, `Textarea`, `TagInput`, `EmptyState`, plus new `Dialog` and `Skeleton`). Parallel Phase 2 dispatches three disjoint subagents owning non-overlapping route groups (`/login` + `/dashboard` + `/calculadora` + `/configuracoes`, `/pacientes/**`, and `/planos/**` including `/imprimir`).

**Tech Stack:** Next.js 16, React 19, Tailwind CSS v4 (`@theme` tokens + native CSS), `lucide-react`, `clsx`, `tailwind-merge` (zero changes to `package.json`).

**Spec:** User prompt visual & UX directives (Apple HIG + `/apple-design` + `/design-taste-frontend` + `/impeccable` + `/ponytail:ponytail`).

## Global Constraints

- Do NOT modify `package.json`, `package-lock.json`, API routes (`src/app/api/**`), Supabase helpers (`src/lib/supabase/**`), nutritional calculations (`src/lib/nutrition/**`, `src/lib/pacientes/**`, `src/lib/planos/**`), TACO client, or PDF generator (`src/lib/pdf/**`).
- Translucent surfaces (`backdrop-filter: blur(20px) saturate(180%)` + subtle top/edge highlight) ONLY on floating navigation (`Sidebar`, `Header`), modals/popovers (`Dialog`), and the sticky adherence bar (`MacroSummaryBar` in `/planos/[id]`). Never stack translucency on translucency.
- Opaque, high-contrast `#FFFFFF` surfaces for content cards, patient records, meal tables, and forms.
- Font weights strictly Regular (`400`), Medium (`500`), Semibold (`600`), Bold (`700`) — remove all `800`/`font-extrabold`, `Thin`, and `Light`.
- Negative letter-spacing (`-0.02em`) on large headings/display numbers; neutral tracking on body copy; `font-variant-numeric: tabular-nums` on all clinical values (`kcal`, `g`, `%`, `IMC`, `TMB`, `GET`, dates, times).
- Immediate tactile press feedback (`active:scale-[0.98]`) and critically damped transitions (`cubic-bezier(0.22, 1, 0.36, 1)`), zero artificial bounce.
- Respect `@media (prefers-reduced-motion: reduce)` and `@media (prefers-reduced-transparency: reduce)` in `src/app/globals.css`.
- Zero AI slop: remove purple/neon gradients, colored glow shadows, decorative eyebrow/Sparkles badges, symmetric filler cards, and mixed icon stroke weights (`strokeWidth={1.75}` uniform on Lucide).
- Progressive disclosure on dense screens (`/pacientes/[id]` and `/planos/[id]`).
- Keep `/planos/[id]/imprimir` 100% clean, white, and A4 print-optimized (zero blur or heavy shadows in `@media print`).
- Windows PowerShell 5.1: NEVER use `&&`; use `;` or separate commands. Single validation pass (`npx tsc --noEmit` and `npm run build`) after all Phase 2 tasks complete.

## Review Focus

- **Sticky offset mismatch after header streamlining:** Removing the decorative `Sparkles` sub-bar in `Header.tsx` reduces header height from ~92px to ~68px; `MacroSummaryBar` (`top-[68px]`) and `NutritionCalculator` (`lg:top-20`) must match so content never clips or leaves a gap.
- **Reduced transparency fallback:** Every `.nutri-glass-*` surface must remain ≥4.5:1 text-contrast readable when `@media (prefers-reduced-transparency: reduce)` disables `backdrop-filter`.
- **Print route regression:** `/planos/[id]/imprimir` must stay pure white (`#FFFFFF`) in `@media print` with no `backdrop-filter`, no `box-shadow`, and intact `ocultarCalorias` toggle.
- **Interactive state & form submission preservation:** Refactoring `PatientForm`, `AssessmentForm`, `MealPlanBuilder`, `TacoFoodSearchModal`, `AiSuggestDialog`, `LoginForm`, `PerfilForm`, and `NovoPlanoForm` must preserve all `id`, `name`, `value`, `onChange`, `onSubmit`, and ARIA attributes.
- **Progressive disclosure accessibility:** Collapsible clinical/plan sections on `/pacientes/[id]` and `/planos/[id]` must keep form inputs mounted or reachable with one click/Enter and never hide validation errors.

---

## Phase 1: Design System Tokens, Shell & Shared UI Primitives (Sequential)

### Task 1: Design Tokens, Reduced-Motion/Transparency Rules & Font Weights

**Files:**
- Modify: `src/app/globals.css:1-120`
- Modify: `src/app/layout.tsx:1-59`

**Interfaces:**
- Produces CSS custom properties and component classes in `src/app/globals.css`: `--color-nutri-bg`, `--color-nutri-card`, `--color-nutri-surface`, `--color-nutri-border`, `--color-nutri-primary`, `--color-nutri-primary-hover`, `--color-nutri-secondary`, `--color-nutri-text`, `--color-nutri-muted`, `.nutri-glass-chrome`, `.nutri-glass-bar`, `.nutri-scroll-edge`, `.nutri-card`, `.nutri-label`, `.nutri-heading`.

- [ ] **Step 1: Update font weights in `src/app/layout.tsx`**
  - Set `weight: ['400', '500', '600', '700']` in `Plus_Jakarta_Sans` (removing `'800'`), keeping `metadata`, `viewport`, and `body` classes intact.
- [ ] **Step 2: Refine `src/app/globals.css` tokens, typography, glass materials, reduced-motion, reduced-transparency, and print rules**
  - Define crisp clinical editorial `@theme` tokens (`#f7f8f6` bg, `#ffffff` card, `#eef3ef` surface, `#e2e7e3` border, `#23533d` primary, `#193d2d` primary-hover, `#3d8b66` secondary, `#111d17` text, `#53635b` muted, neutral shadows without color halo).
  - Add `@layer base` rules for `-0.02em` tracking on `h1, h2` and `.nutri-heading`, neutral tracking on body, `tabular-nums` on `table, .tabular-nums`, smooth focus-visible ring, and `@media (prefers-reduced-motion: reduce)` resetting animations/transitions.
  - Add `.nutri-glass-chrome`, `.nutri-glass-bar`, `.nutri-glass-scrim`, `.nutri-scroll-edge` in `@layer components` with `@media (prefers-reduced-transparency: reduce)` solid fallbacks.
  - Strengthen `@media print` to strip `backdrop-filter` and `box-shadow` and force `#ffffff` background.

### Task 2: Shared UI Primitives (`ui/*`)

**Files:**
- Modify: `src/components/ui/button.tsx`
- Modify: `src/components/ui/card.tsx`
- Modify: `src/components/ui/badge.tsx`
- Modify: `src/components/ui/input.tsx`
- Modify: `src/components/ui/select.tsx`
- Modify: `src/components/ui/textarea.tsx`
- Modify: `src/components/ui/tag-input.tsx`
- Modify: `src/components/ui/label.tsx`
- Modify: `src/components/ui/empty-state.tsx`
- Create: `src/components/ui/dialog.tsx`
- Create: `src/components/ui/skeleton.tsx`

**Interfaces:**
- Produces `Dialog` (`open`, `onClose`, `title`, `description?`, `badge?`, `maxWidth?: 'md' | 'lg' | '2xl' | '4xl'`, `disableClose?: boolean`, `footer?: ReactNode`, `children: ReactNode`) in `src/components/ui/dialog.tsx`.
- Produces `Skeleton` (`className?: string`) in `src/components/ui/skeleton.tsx`.
- Preserves existing prop contracts of `Button`, `Card*`, `Badge`, `Input`, `Select`, `Textarea`, `TagInput`, `Label`, `EmptyState`.

- [ ] **Step 1: Refine `button.tsx`, `card.tsx`, `badge.tsx`, `label.tsx`, `empty-state.tsx`**
  - `button.tsx`: Replace `active:translate-y-px` with `active:scale-[0.98]`, use critically-damped `duration-150 ease-[cubic-bezier(0.22,1,0.36,1)]`, crisp contrast on all 5 variants (`primary`, `secondary`, `outline`, `ghost`, `danger`).
  - `card.tsx`: Opaque `#FFFFFF` surface, hairline border, `CardTitle` `text-base font-bold tracking-[-0.015em]`.
  - `badge.tsx`: Crisp clinical semantic pills with subtle `ring-1 ring-inset` and `font-semibold`.
  - `empty-state.tsx`: Editorial clinical empty state with clean negative space and uniform icon stroke `strokeWidth={1.75}`.
- [ ] **Step 2: Refine `input.tsx`, `select.tsx`, `textarea.tsx`, `tag-input.tsx`**
  - Crisp opaque `#FFFFFF` backgrounds, hairline borders, clear focus rings, high-contrast placeholder (`text-nutri-muted/70`), tactile press on tag remove buttons.
- [ ] **Step 3: Create `src/components/ui/dialog.tsx` and `src/components/ui/skeleton.tsx`**
  - `Dialog`: Translucent backdrop scrim (`bg-nutri-text/35 backdrop-blur-sm`), frosted header/footer chrome or clean opaque sheet with subtle top highlight, critically-damped entrance, `Escape` key handler, `overscroll-contain`, ARIA `role="dialog" aria-modal="true" aria-labelledby`.
  - `Skeleton`: Accessible `aria-hidden` skeleton shimmer/pulse bar honoring `prefers-reduced-motion`.

### Task 3: Layout Shell (`Sidebar`, `Header`, `DashboardShell`, `EnvNotice`)

**Files:**
- Modify: `src/components/layout/Sidebar.tsx`
- Modify: `src/components/layout/Header.tsx`
- Modify: `src/components/layout/DashboardShell.tsx`
- Modify: `src/components/layout/EnvNotice.tsx`

**Interfaces:**
- Consumes `Button` from `@/components/ui/button`, `.nutri-glass-chrome` and `.nutri-scroll-edge` from `src/app/globals.css`.
- `Header` height becomes ~68px (sticky top offset for downstream sticky bars is `top-[68px]` / `lg:top-20`).

- [ ] **Step 1: Refactor `Sidebar.tsx` to translucent Apple HIG navigation rail**
  - Translucent frosted surface (`.nutri-glass-chrome` / light sage-tinted glass on desktop `lg:sticky lg:top-0 lg:h-screen`, frosted drawer on mobile) with dark ink text, crisp opaque active item pill (`bg-white text-nutri-primary shadow-xs ring-1 ring-nutri-border/80`), direct labels (`Visão geral`, `Pacientes`, `Planos alimentares`, `Calculadora`, `Configurações`), removed uppercase micro-eyebrows (`CLÍNICA`, `PERFIL`), uniform `strokeWidth={1.75}`, and `active:scale-[0.98]` press states.
- [ ] **Step 2: Streamline `Header.tsx` and `DashboardShell.tsx` + `EnvNotice.tsx`**
  - `Header.tsx`: Translucent `.nutri-glass-chrome` with `.nutri-scroll-edge` bottom fade; remove decorative `Sparkles` sub-bar; `h1` `font-bold tracking-[-0.02em]`; `active:scale-[0.98]` on menu button and header links.
  - `DashboardShell.tsx`: Clean spacing-separated footer without heavy border.
  - `EnvNotice.tsx`: Crisp clinical alert card without translucent nesting.

---

## Phase 2: Screen & Feature Component Refinements (Parallel by Disjoint File Ownership)

### Task 4 (Agent A): `/login`, `/dashboard`, `/calculadora`, `/configuracoes`

**Files:**
- Modify: `src/app/login/page.tsx`
- Modify: `src/app/login/LoginForm.tsx`
- Modify: `src/app/(dashboard)/dashboard/page.tsx`
- Modify: `src/components/dashboard/KpiCards.tsx`
- Modify: `src/components/dashboard/RecentPatients.tsx`
- Modify: `src/app/(dashboard)/calculadora/page.tsx`
- Modify: `src/components/calculadora/NutritionCalculator.tsx`
- Modify: `src/components/calculadora/TacoQuickConverter.tsx`
- Modify: `src/app/(dashboard)/configuracoes/page.tsx`
- Modify: `src/components/configuracoes/PerfilForm.tsx`

**Interfaces:**
- Consumes `Dialog`, `Skeleton`, `Button`, `Card*`, `Badge`, `Input`, `Select`, `Label`, `EmptyState`.
- Sticky offset in `NutritionCalculator`: `lg:top-20` (matching streamlined ~68px `Header`).

- [ ] **Step 1: Refine `/login` (`page.tsx` and `LoginForm.tsx`)**
  - Remove decorative blur-3xl blobs, dot grid, and `Sparkles` eyebrow pill; build clean editorial clinical brand column with `-0.02em` display heading, uniform `strokeWidth={1.75}` icons, and crisp opaque form surface. Keep Supabase auth and error translation unchanged.
- [ ] **Step 2: Refine `/dashboard` (`page.tsx`, `KpiCards.tsx`, `RecentPatients.tsx`)**
  - Remove decorative `Sparkles` `"Painel clínico"` badge and `blur-3xl` glow on hero banner; replace with editorial clinical summary header, `font-bold tracking-[-0.02em]`, direct `Novo paciente` CTA.
  - `KpiCards.tsx`: Remove `font-extrabold`, apply `tracking-[-0.02em] tabular-nums`, unify icon styling to clean monochrome/forest clinical tokens instead of rainbow boxes.
  - `RecentPatients.tsx`: Spacing-led row items with subtle hover surface and `active:scale-[0.995]`, `tabular-nums`.
- [ ] **Step 3: Refine `/calculadora` (`page.tsx`, `NutritionCalculator.tsx`, `TacoQuickConverter.tsx`)**
  - Remove 5 `Sparkles` feature badges in `calculadora/page.tsx`; use clean editorial header + concise description.
  - `NutritionCalculator.tsx`: Update sticky card to `lg:top-20`, remove `font-extrabold`, enforce `tabular-nums`, `active:scale-[0.98]` on sex toggle, clean progress bars respecting reduced motion.
  - `TacoQuickConverter.tsx`: Replace text loading state with `Skeleton` rows, add `active:scale-[0.99]` on food selection buttons, `tabular-nums`.
- [ ] **Step 4: Refine `/configuracoes` (`page.tsx` and `PerfilForm.tsx`)**
  - Remove decorative `Badge` with `Settings` icon in header; display clean `@instagram` subtitle, `font-bold tracking-[-0.02em]`, clean form layout.

### Task 5 (Agent B): `/pacientes` (Lista, Cadastro, Prontuário `[id]`, Edição)

**Files:**
- Modify: `src/app/(dashboard)/pacientes/page.tsx`
- Modify: `src/app/(dashboard)/pacientes/novo/page.tsx`
- Modify: `src/app/(dashboard)/pacientes/[id]/page.tsx`
- Modify: `src/app/(dashboard)/pacientes/[id]/editar/page.tsx`
- Modify: `src/components/pacientes/PatientForm.tsx`
- Modify: `src/components/pacientes/AssessmentForm.tsx`
- Modify: `src/components/pacientes/AssessmentHistory.tsx`
- Modify: `src/components/pacientes/DeletePatientButton.tsx`

**Interfaces:**
- Consumes `Button`, `Card*`, `Badge`, `Input`, `Select`, `Textarea`, `TagInput`, `Label`, `EmptyState`.
- Keeps all Zod validation (`criarPacienteSchema`, `atualizarPacienteSchema`, `avaliacaoInputSchema`), `AssessmentFields`/`AssessmentPreview` exports, and API calls unchanged.

- [ ] **Step 1: Refine `/pacientes` list (`pacientes/page.tsx`) and forms (`novo/page.tsx`, `editar/page.tsx`, `PatientForm.tsx`)**
  - Replace `font-extrabold` with `font-bold tracking-[-0.02em]`, remove heavy dividers in `PatientForm` in favor of negative space section spacing, add `active:scale-[0.995]` on patient list rows, `tabular-nums` on age/kcal/IMC/dates.
- [ ] **Step 2: Refine `/pacientes/[id]` (`[id]/page.tsx`, `AssessmentForm.tsx`, `AssessmentHistory.tsx`, `DeletePatientButton.tsx`)**
  - Apply **progressive disclosure** on `/pacientes/[id]`: prioritize the patient summary + 4 key consultation metrics (Peso, IMC, Meta calórica, GET) + quick actions at top; make `Nova avaliação antropométrica` cleanly expandable/collapsible via native `<details open={avaliacoes.length === 0}>` (or clean disclosure toggle inside `AssessmentForm` when `avaliacoes.length > 0`) and keep secondary consultation notes (`Observações das consultas`) cleanly scannable.
  - Ensure `tabular-nums` on every metric, table cell, and SVG weight evolution header; clean hover/press feedback on `DeletePatientButton` and action links.

### Task 6 (Agent C): `/planos` (Lista, Novo, Montador `/planos/[id]`, Impressão `/planos/[id]/imprimir`)

**Files:**
- Modify: `src/app/(dashboard)/planos/page.tsx`
- Modify: `src/app/(dashboard)/planos/novo/page.tsx`
- Modify: `src/app/(dashboard)/planos/[id]/page.tsx`
- Modify: `src/app/planos/[id]/imprimir/page.tsx`
- Modify: `src/components/planos/NovoPlanoForm.tsx`
- Modify: `src/components/planos/MacroSummaryBar.tsx`
- Modify: `src/components/planos/MealPlanBuilder.tsx`
- Modify: `src/components/planos/MealCard.tsx`
- Modify: `src/components/planos/TacoFoodSearchModal.tsx`
- Modify: `src/components/planos/AiSuggestDialog.tsx`
- Modify: `src/components/planos/ExportActions.tsx`
- Modify: `src/components/planos/PrintActions.tsx`

**Interfaces:**
- Consumes `Dialog` from `@/components/ui/dialog`, `Skeleton` from `@/components/ui/skeleton`, `.nutri-glass-bar` / `.nutri-glass-chrome` from `src/app/globals.css`.
- `MacroSummaryBar` sticky offset: `top-[68px]`.

- [ ] **Step 1: Refine `/planos` list & `/planos/novo` (`planos/page.tsx`, `planos/novo/page.tsx`, `NovoPlanoForm.tsx`)**
  - Replace `font-extrabold` with `font-bold tracking-[-0.02em]`, `tabular-nums` on kcal/macros/dates, tactile `active:scale-[0.98]` on buttons, clean opaque cards.
- [ ] **Step 2: Refine `/planos/[id]` (`MacroSummaryBar.tsx`, `MealPlanBuilder.tsx`, `MealCard.tsx`, `ExportActions.tsx`)**
  - `MacroSummaryBar.tsx`: Apply `.nutri-glass-bar` translucent floating surface at `sticky top-[68px] z-20`, crisp `tabular-nums` adherence metrics, smooth progress bars honoring `prefers-reduced-motion`.
  - `MealPlanBuilder.tsx`: Apply **progressive disclosure** for dense plan metadata (`Metas nutricionais` and `Vigência` inside a clean `<details>` disclosure `"Metas e datas do plano"`, keeping `Título`, `Status`, patient clinical summary, `MacroSummaryBar`, `ExportActions`, and `Refeições` immediately front-and-center).
  - `MealCard.tsx`: Clean opaque card, `tabular-nums` on time/grams/kcal/macros, `active:scale-[0.98]` on controls, crisp AI replacement panel.
  - `ExportActions.tsx`: Tactile button/link press states and uniform `strokeWidth={1.75}`.
- [ ] **Step 3: Refactor `TacoFoodSearchModal.tsx` and `AiSuggestDialog.tsx` to use shared `Dialog` + `Skeleton`**
  - Replace custom fixed-overlay boilerplate with `@/components/ui/dialog`, replace `"Carregando alimentos..."` text with `Skeleton` rows, keep all TACO/Groq API logic intact.
- [ ] **Step 4: Preserve & polish `/planos/[id]/imprimir` (`imprimir/page.tsx` and `PrintActions.tsx`)**
  - `PrintActions.tsx`: Translucent `.nutri-glass-chrome` toolbar (`no-print`), `active:scale-[0.98]`.
  - `imprimir/page.tsx`: Keep 100% clean white A4 layout, replace `font-extrabold` with `font-bold tracking-[-0.02em]`, ensure zero blur/heavy shadows in `print:*` classes.

---

## Final Verification & Single Commit

- [ ] **Step 1: Run `npx tsc --noEmit` and `npm run build`**
  - PowerShell command: `npx tsc --noEmit ; if ($LASTEXITCODE -eq 0) { npm run build }`
  - Expected: Both exit 0 with zero TypeScript or Next.js build errors. Fix any issues found and re-run.
- [ ] **Step 2: Verify `git diff` respects all Global Constraints**
  - Confirm `package.json`, API routes, Supabase config, nutrition calculations, and PDF export logic were NOT modified.
- [ ] **Step 3: Stage only UI polish files and create single commit**
  - Stage modified/created files in `src/app/`, `src/components/`, and `docs/superpowers/plans/2026-12-08-apple-hig-ui-polish.md` and commit with `style: polish clinical editorial UI with Apple HIG`.
