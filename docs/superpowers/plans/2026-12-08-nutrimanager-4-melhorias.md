# NutriManager 4 Melhorias Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implementar cadastro por medida caseira, labels descritivos de atividade física, catálogo TACO enxuto com ajuste calórico determinístico e roteamento/proteção de cota na Groq mantendo 100% na Groq, sem alterar schema Supabase nem `package.json`.

**Architecture:** Um novo módulo puro `src/lib/nutrition/household-measures.ts` centraliza medidas caseiras e conversões usadas tanto na UI de `/planos/[id]` (`TacoFoodSearchModal`, `MealCard`) quanto no pós-processamento calórico em `src/lib/ai/groq.ts`. `LABELS_ATIVIDADE` em `src/lib/nutrition/calculations.ts` atualiza todos os selects de paciente e calculadora via fonte única. `src/lib/ai/groq.ts` e as duas rotas `/api/ia/*` implementam seleção balanceada de catálogo, ajuste calórico `[95%, 102%]`, roteamento `120b -> 20b`, `max_completion_tokens` reduzidos e rate limit em memória por `user_id`.

**Tech Stack:** Next.js 16, React 19, TypeScript, Groq SDK, Zod, Tailwind CSS v4.

**Spec:** Requisitos numerados 1–4 do usuário.

## Global Constraints

- Manter 100% na Groq (sem Gemini), sem alterar schema Supabase e sem alterar `package.json`.
- Seguir `/ponytail:ponytail`: menor diff completo, zero abstrações desnecessárias, manter assinaturas públicas existentes intactas e incluir assert/check simples para o conversor de medida caseira e para o ajustador de meta calórica.
- Preservar em `chamarGroqJson` `reasoning_effort: 'low'`, extração do bloco `{ ... }` antes de `JSON.parse` + Zod e sem `response_format: { type: 'json_object' }`.
- Windows PowerShell 5.1: nunca usar `&&` (usar `;` ou comandos separados).

## Review Focus

- **Conversão correta para gramas:** Selecionar medida caseira (ex.: `2 unidades` em ovo = `100g`) deve exibir `"2 unidades (100g)"`, calcular macros sobre `100g` e persistir `quantidade_g: 100` e `medida_caseira: "2 unidades"` (nunca `2g`).
- **Pluralização e passo fracionado:** `1 unidade` vs `2 unidades`, `1 colher de sopa` vs `2 colheres de sopa`, `1 filé` vs `2 filés`, `1 fatia` vs `2 fatias`, `1 concha` vs `2 conchas`, `1 copo` vs `2 copos`, `1 pote` vs `2 potes`.
- **Ajuste calórico determinístico:** Itens `<= 15 kcal/porção` permanecem intactos; itens calóricos são reescalados em múltiplos de `5g` com mínimo `10g`; `medida_caseira` e `totais` são atualizados após o ajuste.
- **Fallback e rate limit Groq:** Fallback automático para `GROQ_FAST_MODEL` apenas em `429`, `413` ou `5xx` em `sugerirPlanoComIa`; `substituirAlimentoComIa` usa diretamente `GROQ_FAST_MODEL`; rotas retornam `401` sem sessão e `429` acima de 1 req/6s ou 40 req/dia por `user_id`.
- **Sincronia de estado em `MealCard.tsx`:** Alterar `quantidade_g` por fora (ex.: aplicar sugestão de IA) sincroniza corretamente o estado local do input sem quebrar edição inline.

---

### Task 1: Módulo puro de medidas caseiras + labels de nível de atividade

**Files:**
- Create: `src/lib/nutrition/household-measures.ts`
- Modify: `src/lib/nutrition/calculations.ts:36-48,625-631`

**Interfaces:**
- Produces in `src/lib/nutrition/household-measures.ts`:
  - `export interface MedidaCaseiraOption { id: string; label: string; singular: string; plural: string; gramas: number }`
  - `export function obterMedidasCaseiras(alimentoNome: string, categoriaTaco?: string | null, medidaPadrao?: { label?: string | null; gramas?: number | null }): MedidaCaseiraOption[]`
  - `export function formatarMedidaCaseira(quantidadeMedida: number, option: Pick<MedidaCaseiraOption, 'singular' | 'plural'>): string`
  - `export function converterMedidaParaGramas(quantidadeMedida: number, gramasPorUnidade: number): number`
  - `export function detectarMedidaDaString(medidaAtual: string | null | undefined, opcoes: MedidaCaseiraOption[]): { option: MedidaCaseiraOption; quantidade: number } | null`
- Modifies `LABELS_ATIVIDADE` in `src/lib/nutrition/calculations.ts` to the exact 5 descriptive strings.

- [ ] **Step 1: Atualizar `LABELS_ATIVIDADE` em `src/lib/nutrition/calculations.ts`**
  - Atualizar `sedentario`, `leve`, `moderado`, `intenso`, `muito_intenso` para os rótulos descritivos exatos solicitados.
- [ ] **Step 2: Criar `src/lib/nutrition/household-measures.ts`**
  - Implementar tabela por correspondência de nome (`ovo=50g/unidade`, `pão francês=50g/unidade`, `fatia pão=25g`, `banana=100g/unidade`, `maçã=130g/unidade`, `arroz=25g/colher de sopa`, `aveia=15g/colher de sopa`, `feijão=20g/colher de sopa` + `120g/concha`, `filé frango/carne/peixe=120g`, `azeite=5g/colher de chá`, `queijo=30g/fatia`, `iogurte=170g/pote`, `leite/suco=200g/copo`, `castanha=5g/unidade`) + fallback por categoria TACO + deduplicação com `medidaPadrao`.

### Task 2: Seletor de medida caseira em `/planos/[id]` (`TacoFoodSearchModal` e `MealCard`)

**Files:**
- Modify: `src/components/planos/TacoFoodSearchModal.tsx`
- Modify: `src/components/planos/MealCard.tsx`

**Interfaces:**
- Consumes `obterMedidasCaseiras`, `formatarMedidaCaseira`, `converterMedidaParaGramas`, `detectarMedidaDaString` from `@/lib/nutrition/household-measures`.
- Preserva interfaces `NovoItemRefeicao`, `TacoFoodSearchModalProps`, `MealCardProps`, `BuilderRefeicao`, `BuilderRefeicaoItem`.

- [ ] **Step 1: Atualizar `TacoFoodSearchModal.tsx`**
  - Adicionar seletor de unidade (`"Gramas (g)"` ou opções retornadas por `obterMedidasCaseiras`, com label `Unidade (50g)` etc.) ao lado do campo de quantidade.
  - Quando uma medida caseira estiver ativa e o usuário digitar `N` (ex.: `2` em `Ovo de galinha, cozido`), calcular `quantidadeG = converterMedidaParaGramas(N, medida.gramas)` (`100g`), exibir preview `"2 unidades (100g)"`, calcular macros via `calcularItemTaco(selectedFood, 100)` e ao confirmar enviar `quantidade_g: 100` e `medida_caseira: "2 unidades"`.
- [ ] **Step 2: Atualizar `MealCard.tsx`**
  - Em `MealItemRow`, adicionar o mesmo seletor de unidade (`"Gramas (g)"` ou medidas de `obterMedidasCaseiras(item.alimento_nome, item.categoria_taco)`) ao lado da quantidade, com preview de gramas equivalente quando em medida caseira e atualização proporcional imediata de `quantidade_g`, `medida_caseira` e macros.

### Task 3: Seleção enxuta de catálogo TACO, ajuste calórico determinístico, roteamento e rate limit Groq

**Files:**
- Modify: `src/lib/ai/groq.ts`
- Modify: `src/app/api/ia/sugerir-plano/route.ts`
- Modify: `src/app/api/ia/substituir-alimento/route.ts`
- Modify: `src/components/planos/AiSuggestDialog.tsx`
- Modify: `.env.example`

**Interfaces:**
- Produces in `src/lib/ai/groq.ts`:
  - `export function selecionarCatalogoParaIa(...)`
  - `export function ajustarCardapioParaMeta(refeicoes: MealPlanRefeicao[], metaCalorica: number, catalogoPorId?: Map<string, TacoFood>): { refeicoes: MealPlanRefeicao[]; totais: ValoresNutricionais }`
  - `export function verificarRateLimitIa(userId: string): { ok: true } | { ok: false; retryAfterSec: number; message: string }`
- Preserves signatures of `sugerirPlanoComIa` and `substituirAlimentoComIa`.

- [ ] **Step 1: Atualizar `src/lib/ai/groq.ts`**
  - Implementar `selecionarCatalogoParaIa`: filtra restrições/alergias; seleciona até 55 alimentos equilibrados por grupo para `sugerirPlanoComIa` (priorizando `preferencias`) e até 25 da mesma categoria/macro predominante para `substituirAlimentoComIa` (excluindo o próprio alimento); serializa com inteiros (`id|nome|kcal|P|C|G`) e prompts curtos.
  - Implementar `ajustarCardapioParaMeta(refeicoes, metaCalorica, catalogoPorId)`: mantém itens `<= 15 kcal`, reescala proporcionalmente itens calóricos em múltiplos de `5g` (mín. `10g`) quando fora de `[95%, 102%]`, atualiza `medida_caseira` usando `household-measures` quando aplicável e recalcula `totais`.
  - Atualizar `chamarGroqJson` mantendo `reasoning_effort: 'low'`, extração segura `{ ... }` e sem `response_format`: adicionar suporte a `model`, `fallbackModel` (disparado 1x em erro `429`, `413` ou `5xx`) e `maxCompletionTokens` (`2500` em `sugerirPlanoComIa` com `GROQ_MODEL || 'openai/gpt-oss-120b'` -> fallback `GROQ_FAST_MODEL || 'openai/gpt-oss-20b'`; `800` em `substituirAlimentoComIa` direto em `GROQ_FAST_MODEL || 'openai/gpt-oss-20b'`).
  - Adicionar `verificarRateLimitIa(userId)` em memória (mín. 6s entre requisições e máx. 40/dia por instância).
- [ ] **Step 2: Proteger `/api/ia/sugerir-plano/route.ts` e `/api/ia/substituir-alimento/route.ts` + UI 429 + `.env.example`**
  - Verificar `verificarRateLimitIa(auth.userId)` logo após `requireApiUser()` retornando HTTP `429` com mensagem em português e `Retry-After`.
  - Em `AiSuggestDialog.tsx`, tratar `response.status === 429` explicitamente exibindo a mensagem retornada pela API (botões já ficam `disabled={loading}`).
  - Documentar `GROQ_MODEL=openai/gpt-oss-120b` e `GROQ_FAST_MODEL=openai/gpt-oss-20b` em `.env.example`.

### Task 4: Self-check automatizado, validação `tsc` + `build`, commit e `git push`

**Files:**
- Temporary or scratch check via `node --experimental-strip-types` (ou `npx tsx`? Não instalar deps — usar script TS/JS com Node ou verificar se Node 22+ suporta `--experimental-strip-types`!).
- No `package.json` edits.

- [ ] **Step 1: Rodar assert/check simples para `household-measures.ts` e `ajustarCardapioParaMeta`**
  - Validar `Ovo de galinha, cozido` (2 unidades = 100g, `"2 unidades"`), plural/singular e fallback de categoria; validar `ajustarCardapioParaMeta` levando total fora da faixa para `[95%, 102%]` mantendo item `<= 15 kcal` intacto.
- [ ] **Step 2: Rodar `npx tsc --noEmit` e `npm run build`**
  - Ambos exit code `0`.
- [ ] **Step 3: Commit limpo e `git push`**
  - `git add` nos arquivos alterados, `git commit`, e `git push`.
