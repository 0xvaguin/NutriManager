# Planos Alimentares, IA Groq, PDF/WhatsApp e Perfil Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Completar o SaaS nutricional `@nutri.sabrinasander` implementando as tarefas T05A, T05B, T06 e T07 com mínimo diff, reuso integral dos módulos de T01–T04 e validação final via `npx tsc --noEmit` e `npm run build`.

**Architecture:** Camada de dados/APIs de planos em `src/lib/planos/*` e `src/app/api/planos/*`, assistente clínico Groq com recálculo determinístico TACO em `src/lib/ai/groq.ts` e `/api/ia/*`, gerador de PDF A4 + WhatsApp em `src/lib/pdf/export-plan-pdf.ts`, perfil profissional em `/api/perfil` e `/configuracoes`, e montador interativo em `/planos/[id]` com impressão limpa em `/planos/[id]/imprimir`. Execução em 2 ondas paralelas com propriedade estrita de arquivos por subagente.

**Tech Stack:** Next.js 16.5 (App Router, `src/`), React 19, TypeScript strict, Tailwind CSS v4, Zod 4, Supabase (`@supabase/ssr`), Groq SDK (`groq-sdk`), `jspdf` + `jspdf-autotable`, Lucide Icons.

**Spec:** `docs/PLAN.md` (seções 4, 5, 6.8, 7, 8, 9, 10, 11, 12) e `docs/DECISIONS.md` (D01–D11).

## Global Constraints

- NUNCA alterar `package.json` (todas as dependências já estão instaladas).
- Windows PowerShell 5.1: nunca usar `&&`; usar `;` ou comandos separados.
- `src/middleware.ts` deve permanecer na raiz de `src/` (não criar `src/app/middleware.ts`).
- TypeScript `strict: true`: zero `any` implícito/explícito desnecessário; usar `Promise<{ id: string }>` para `params` em páginas e Route Handlers do Next 16.
- Build resiliente sem `.env.local`: clientes Supabase e Groq só podem ser instanciados sob demanda (lazy) em runtime; páginas Server Component usam `export const dynamic = 'force-dynamic'` e degradam para `EnvNotice` quando `createClient()` retorna `null`.
- Toda rota `/api/*` valida entrada com `zod`, usa `requireApiUser()` (de `@/lib/supabase/api`) e retorna erros no contrato `{ error: string, detalhes?: Array<{ campo: string; mensagem: string }> }`.
- Reutilizar `idUuidSchema` de `@/lib/pacientes/schemas`, `calcularItemTaco`/`calcularTotaisItens`/`calcularAderencia` de `@/lib/nutrition/calculations`, `buscarAlimentosTaco`/`obterCatalogoTaco` de `@/lib/taco/client`, e primitivos de `src/components/ui/*`.
- Idioma 100% `pt-BR`, datas `DD/MM/AAAA` via `formatDate`, números formatados via `formatNumber`/`formatInteger`.

## Review Focus

1. **UUIDs não-RFC-4122 do seed/Postgres:** usar `idUuidSchema` de `@/lib/pacientes/schemas` em todas as rotas `/api/planos/[id]` e schemas de criação de plano (nunca `z.string().uuid()`).
2. **Macros zerados ou `fibra_g` decimal em itens TACO:** itens como azeite têm `proteina_g = 0`, `carboidrato_g = 0`, `fibra_g = 0`, e alimentos têm `fibra_g` decimal (ex.: `2.7`). Schemas Zod de itens e metas devem usar `z.number().min(0)` (não `.positive()` nem `.int()` para macros/fibras).
3. **Ausência de `GROQ_API_KEY` em build ou runtime:** `src/lib/ai/groq.ts` não pode instanciar `new Groq()` no escopo de módulo; se a chave faltar na chamada, retornar erro estruturado tratado com HTTP `503 { error }`.
4. **Concorrência/integridade ao salvar refeições no `PATCH /api/planos/[id]`:** verificar propriedade do plano antes de deletar/reinserir `refeicoes`, recalcular `total_*` no servidor com `calcularTotaisItens` e aceitar lista vazia de refeições sem falhar.
5. **Importação de `jspdf-autotable` no Next 16 / React 19 / ESM:** usar `autoTable(doc, options)` (import nomeado `import autoTable from 'jspdf-autotable'`) exclusivamente em client code (`'use client'` ou handler de clique), evitando mutação de prototype frágil no bundler.

---

### Task 1 (Wave 1 — Paralela): T05A — Schemas, Data Layer e APIs de Planos

**Files:**
- Modify/Rewrite: `src/lib/planos/schemas.ts`
- Create: `src/lib/planos/data.ts`
- Modify/Rewrite: `src/app/api/planos/route.ts`
- Modify/Rewrite: `src/app/api/planos/[id]/route.ts`

**Interfaces:**
- Consumes: `requireApiUser`, `detalhesZod` (`@/lib/supabase/api`); `idUuidSchema` (`@/lib/pacientes/schemas`); `calcularTotaisItens` (`@/lib/nutrition/calculations`); tipos de `@/types/database` e `@/types/nutrition`.
- Produces:
  - `src/lib/planos/schemas.ts`: `criarPlanoSchema`, `atualizarPlanoSchema`, `filtroPlanosSchema`, `refeicaoInputSchema`, `refeicaoItemInputSchema`, `substituicaoItemSchema`, `CriarPlanoInput`, `AtualizarPlanoInput`, `RefeicaoInput`, `RefeicaoItemInput`.
  - `src/lib/planos/data.ts`:
    - `export interface RefeicaoComItens extends RefeicaoRow { itens: RefeicaoItemRow[] }`
    - `export interface PlanoComPaciente extends PlanoAlimentarRow { paciente_nome: string; paciente_objetivo: PacienteRow['objetivo'] }`
    - `export interface PlanoCompleto { plano: PlanoAlimentarRow; paciente: PacienteRow; refeicoes: RefeicaoComItens[] }`
    - `listarPlanos(supabase, filtros?: { status?: StatusPlano; pacienteId?: string; q?: string }): Promise<PlanoComPaciente[]>`
    - `obterPlanoCompleto(supabase, planoId: string): Promise<PlanoCompleto | null>`
    - `substituirRefeicoesEItens(supabase, planoId: string, refeicoes: RefeicaoInput[]): Promise<{ refeicoes: RefeicaoComItens[]; totais: ValoresNutricionais }>`
  - `GET /api/planos` → `200 { planos, total }`
  - `POST /api/planos` → `201 { plano, refeicoes }`
  - `GET /api/planos/[id]` → `200 { plano, paciente, refeicoes }` (`404` se não existir)
  - `PATCH /api/planos/[id]` → `200 { plano, paciente, refeicoes }`
  - `DELETE /api/planos/[id]` → `200 { success: true, id }`

- [ ] **Step 1: Reescrever `src/lib/planos/schemas.ts`**
  - Corrigir enums com `z.enum(['rascunho', 'ativo', 'arquivado'])`, usar `idUuidSchema` para `paciente_id` e `avaliacao_id`, permitir `>= 0` em `calorias_kcal`, `proteina_g`, `carboidrato_g`, `gordura_g`, `fibra_g`, `meta_fibra_g` (aceitando decimais), e definir `refeicoes` com `itens` (incluindo `alimento_nome`, `categoria_taco`, `substituicoes`).
- [ ] **Step 2: Criar `src/lib/planos/data.ts`**
  - Implementar `listarPlanos` (query em `planos_alimentares` com join ou mapa de `pacientes` evitando N+1), `obterPlanoCompleto` (busca plano + paciente + refeições ordenadas + itens ordenados em 3 queries paralelas/encadeadas) e `substituirRefeicoesEItens` (remove refeições antigas do plano, insere novas refeições, insere itens em lote, recalcula totais via `calcularTotaisItens` e atualiza `total_*` em `planos_alimentares`).
- [ ] **Step 3: Reescrever `src/app/api/planos/route.ts`**
  - Remover handlers duplicados (`PATCH`/`DELETE` indevidos) e bugs de código antigo.
  - `GET`: filtra por `status`, `paciente_id`, `q` usando `listarPlanos`.
  - `POST`: valida com `criarPlanoSchema`, verifica existência do paciente via `obterPaciente` (404 se não pertencer à nutricionista), insere plano, e se `refeicoes` vier preenchido persiste via `substituirRefeicoesEItens` (se `refeicoes` não vier, opcionalmente aceita `criar_refeicoes_padrao` ou cria 5 refeições padrão vazias: Café da manhã `07:30`, Lanche da manhã `10:00`, Almoço `12:30`, Lanche da tarde `16:00`, Jantar `19:30`).
- [ ] **Step 4: Reescrever `src/app/api/planos/[id]/route.ts`**
  - Usar `{ params }: { params: Promise<{ id: string }> }` e validar `id` com `idUuidSchema` (400).
  - `GET`, `PATCH` (atualiza campos do plano + `substituirRefeicoesEItens` quando `refeicoes` estiver presente no payload), `DELETE` (retorna `200 { success: true, id }`, checando existência antes ou `.select('id').single()` para retornar 404 se inexistente).

---

### Task 2 (Wave 1 — Paralela): T06-Backend — Groq AI (`src/lib/ai/groq.ts`) e Rotas `/api/ia/*`

**Files:**
- Create: `src/lib/ai/groq.ts`
- Create: `src/app/api/ia/sugerir-plano/route.ts`
- Create: `src/app/api/ia/substituir-alimento/route.ts`

**Interfaces:**
- Consumes: `Groq` (`groq-sdk`); `obterCatalogoTaco`, `buscarAlimentosTaco` (`@/lib/taco/client`); `calcularItemTaco`, `calcularTotaisItens`, `LABELS_OBJETIVO` (`@/lib/nutrition/calculations`); `normalizeSearchTerm`, `calculateAge` (`@/lib/utils`); `requireApiUser`, `detalhesZod` (`@/lib/supabase/api`); tipos `AiMealPlanSuggestion`, `AiMealReplacement`, `MealPlanRefeicao`, `TacoFood` (`@/types/nutrition`).
- Produces:
  - `src/lib/ai/groq.ts`:
    - `sugerirPlanoInputSchema`, `substituirAlimentoInputSchema`
    - `GroqConfigError` (erro identificável quando `GROQ_API_KEY` ausente)
    - `sugerirPlanoComIa(input): Promise<{ orientacoes_gerais: string; refeicoes: MealPlanRefeicao[]; totais: ValoresNutricionais }>`
    - `substituirAlimentoComIa(input): Promise<AiMealReplacement>`
  - `POST /api/ia/sugerir-plano` → `200 { orientacoes_gerais, refeicoes, totais }` (ou `503 { error }` sem chave)
  - `POST /api/ia/substituir-alimento` → `200 { substituicao }` (ou `503 { error }` sem chave)

- [ ] **Step 1: Implementar `src/lib/ai/groq.ts`**
  - Instanciar `new Groq({ apiKey })` apenas dentro de `getGroqClient()` (lança `GroqConfigError` se `process.env.GROQ_API_KEY` vazio). Modelo `process.env.GROQ_MODEL || 'llama-3.3-70b-versatile'`, `temperature: 0.35`, `response_format: { type: 'json_object' }`.
  - Para `sugerirPlanoComIa`: enviar contexto clínico do paciente (sexo, idade, objetivo, restrições, alergias, preferências), metas diárias, número de refeições e resumo compacto do catálogo TACO (`id | nome | kcal/100g | P | C | G`). Validar resposta JSON com `zod`. Fazer match determinístico de cada item no catálogo TACO (por `taco_id` exato ou melhor match normalizado de nome) e recalcular `calorias_kcal`, `proteina_g`, `carboidrato_g`, `gordura_g`, `fibra_g` via `calcularItemTaco`. Se não houver match TACO, manter macros >= 0 estimados ou buscar via `buscarAlimentosTaco({ q: item.alimento_nome, limit: 1 })`.
  - Para `substituirAlimentoComIa`: enviar item atual + macros + restrições/alergias; exigir exatamente 3 substituições em JSON validado por Zod; tentar casar com TACO e ajustar/recalcular quando encontrado.
- [ ] **Step 2: Criar `src/app/api/ia/sugerir-plano/route.ts` e `src/app/api/ia/substituir-alimento/route.ts`**
  - Proteger com `requireApiUser()`, validar JSON com Zod (`400` se inválido), mapear `GroqConfigError` para `503 { error }`, erros da API Groq para `502 { error }`.

---

### Task 3 (Wave 1 — Paralela): T07-PDF/WhatsApp & T07-Perfil (`/api/perfil` e `/configuracoes`)

**Files:**
- Create: `src/lib/pdf/export-plan-pdf.ts`
- Create: `src/app/api/perfil/route.ts`
- Create: `src/components/configuracoes/PerfilForm.tsx`
- Create: `src/app/(dashboard)/configuracoes/page.tsx`

**Interfaces:**
- Consumes: `jsPDF` (`jspdf`), `autoTable` (`jspdf-autotable`); `LABELS_OBJETIVO`, `LABELS_FORMULA` (`@/lib/nutrition/calculations`); `formatDate`, `formatInteger`, `formatNumber`, `slugify` (`@/lib/utils`); `requireApiUser`, `detalhesZod` (`@/lib/supabase/api`); `createClient` (`@/lib/supabase/server`); UI primitives (`Button`, `Card`, `Input`, `Label`, `Select`, `EnvNotice`).
- Produces:
  - `src/lib/pdf/export-plan-pdf.ts`:
    - `export interface ExportPlanParams { plano: PlanoAlimentarRow; paciente: PacienteRow; refeicoes: RefeicaoComItens[]; perfil?: Partial<PerfilNutricionistaRow> | null; ocultarCalorias?: boolean }`
    - `exportMealPlanToPdf(params: ExportPlanParams): void` (gera e baixa `plano-alimentar-<slug>-<YYYY-MM-DD>.pdf`)
    - `buildWhatsAppPlanText(params: ExportPlanParams): string`
    - `buildWhatsAppShareUrl(params: ExportPlanParams): string | null` (retorna `https://wa.me/...` se paciente tiver telefone válido, ou `null` para fallback de copiar texto)
  - `GET /api/perfil` → `200 { perfil }` (retorna registro do banco ou defaults `@nutri.sabrinasander` se ainda não salvo)
  - `PATCH /api/perfil` → `200 { perfil }` (upsert em `perfil_nutricionista` por `user_id`)
  - Página `/configuracoes` funcional.

- [ ] **Step 1: Criar `src/lib/pdf/export-plan-pdf.ts`**
  - Implementar `exportMealPlanToPdf` com `jsPDF` (A4 portrait), faixa superior `#2D6A4F`, dados da Dra. Sabrina Sander (`@nutri.sabrinasander`, CRN, telefone), bloco do paciente e metas (respeitando `ocultarCalorias`: quando `true`, omite colunas/subtotais calóricos e macro numéricos no PDF, mantendo apenas alimentos, quantidades em gramas, medidas caseiras e substituições), tabelas por refeição via `autoTable(doc, ...)`, orientações gerais e rodapé paginado (`Página X de Y`).
  - Implementar `buildWhatsAppPlanText` (resumo limpo com refeições, horários, medidas caseiras, substituições e assinatura) e `buildWhatsAppShareUrl` (normaliza DDI `55` para telefones BR de 10–11 dígitos).
- [ ] **Step 2: Criar `src/app/api/perfil/route.ts`**
  - `GET`: busca `perfil_nutricionista` por `user_id`; se não existir (`PGRST116` / `null`), devolve defaults baseados nas env vars públicas (`Sabrina Sander`, `@nutri.sabrinasander`, `CRN-X 00000`, `mifflin_st_jeor`).
  - `PATCH`: valida com Zod (`nome_completo`, `instagram`, `crn`, `especialidade`, `telefone_whatsapp`, `email_contato`, `formula_padrao`) e faz `upsert(..., { onConflict: 'user_id' })`.
- [ ] **Step 3: Criar `src/components/configuracoes/PerfilForm.tsx` e `src/app/(dashboard)/configuracoes/page.tsx`**
  - Server Component carrega perfil (ou `EnvNotice` se `supabase === null`), Client Form salva via `PATCH /api/perfil` com feedback visual claro.

---

### Task 4 (Wave 2 — Paralela após Wave 1): T05B/T07 — Listagem `/planos`, Criação `/planos/novo` e Impressão `/planos/[id]/imprimir`

**Files:**
- Create: `src/app/(dashboard)/planos/page.tsx`
- Create: `src/app/(dashboard)/planos/novo/page.tsx`
- Create: `src/components/planos/NovoPlanoForm.tsx`
- Create: `src/app/planos/[id]/imprimir/page.tsx`
- Create: `src/components/planos/PrintActions.tsx`

**Interfaces:**
- Consumes: `listarPlanos`, `obterPlanoCompleto` (`@/lib/planos/data`); `listarPacientes`, `listarAvaliacoes` (`@/lib/pacientes/data`); `createClient` (`@/lib/supabase/server`); `LABELS_OBJETIVO`, `calcularNutricao` (`@/lib/nutrition/calculations`); UI primitives + `EnvNotice`.

- [ ] **Step 1: Criar `src/app/(dashboard)/planos/page.tsx`**
  - Lista planos alimentares com filtros por `q` e `status` (`searchParams`), mostrando título, paciente, badge de status (`rascunho`/`ativo`/`arquivado`), badge `IA` quando `gerado_por_ia`, barra/resumo de `total_calorias_kcal / meta_calorica_kcal`, ações para abrir montador (`/planos/[id]`) e imprimir (`/planos/[id]/imprimir`), e botão "Novo plano".
- [ ] **Step 2: Criar `src/components/planos/NovoPlanoForm.tsx` e `src/app/(dashboard)/planos/novo/page.tsx`**
  - Aceita `?paciente=<id>` (e `?paciente_id=<id>`). Lista pacientes ativos da nutricionista com sua última avaliação; ao selecionar paciente, preenche automaticamente `meta_calorica_kcal`, `meta_proteina_g`, `meta_carboidrato_g`, `meta_gordura_g`, `meta_fibra_g` da última avaliação (ou valores padrão editáveis caso o paciente ainda não tenha avaliação), cria via `POST /api/planos` com 5 refeições iniciais padrão e redireciona para `/planos/[id]`.
- [ ] **Step 3: Criar `src/components/planos/PrintActions.tsx` e `src/app/planos/[id]/imprimir/page.tsx`**
  - Rota fora de `(dashboard)` (sem Sidebar/Header), layout A4 limpo com cabeçalho institucional (`Sabrina Sander`, `@nutri.sabrinasander`, CRN), dados do paciente, metas, tabela de refeições com horários, quantidades, medidas caseiras e substituições, suporte a `?ocultarCalorias=1` (e toggle na barra `.no-print` de `PrintActions`) + botão `window.print()`.

---

### Task 5 (Wave 2 — Paralela após Wave 1): T05B/T06/T07 — Montador Completo `/planos/[id]`

**Files:**
- Create: `src/components/planos/MacroSummaryBar.tsx`
- Create: `src/components/planos/TacoFoodSearchModal.tsx`
- Create: `src/components/planos/AiSuggestDialog.tsx`
- Create: `src/components/planos/MealCard.tsx`
- Create: `src/components/planos/ExportActions.tsx`
- Create: `src/components/planos/MealPlanBuilder.tsx`
- Create: `src/app/(dashboard)/planos/[id]/page.tsx`

**Interfaces:**
- Consumes: `obterPlanoCompleto` (`@/lib/planos/data`); `calcularItemTaco`, `calcularTotaisItens`, `calcularAderencia` (`@/lib/nutrition/calculations`); `exportMealPlanToPdf`, `buildWhatsAppPlanText`, `buildWhatsAppShareUrl` (`@/lib/pdf/export-plan-pdf`); APIs `/api/taco`, `/api/planos/[id]`, `/api/ia/sugerir-plano`, `/api/ia/substituir-alimento`.

- [ ] **Step 1: `MacroSummaryBar.tsx`** — Painel sticky exibindo 5 indicadores (`Calorias`, `Proteínas`, `Carboidratos`, `Gorduras`, `Fibras`) com `calcularAderencia(atual, meta)` e cores semânticas (`ideal` verde `#16A34A`, `atencao` âmbar `#D97706`, `fora_meta` vermelho `#DC2626`).
- [ ] **Step 2: `TacoFoodSearchModal.tsx`** — Busca em `/api/taco?q=&categoria=&limit=25` com debounce simples (250 ms), filtro por categoria, seleção de alimento, input de gramas e medida caseira com cálculo proporcional ao vivo via `calcularItemTaco`, adicionando o item completo na refeição alvo.
- [ ] **Step 3: `AiSuggestDialog.tsx`** — Modal para configurar nº de refeições e observação extra, chamar `POST /api/ia/sugerir-plano` com dados/restrições do paciente + metas do plano, e aplicar o cardápio gerado (marcando `gerado_por_ia = true`) no estado do montador.
- [ ] **Step 4: `MealCard.tsx`** — Edição inline do nome/horário/observações da refeição, reordenação (subir/descer) ou remoção da refeição, lista de itens com ajuste rápido de gramas (recalculando proporcionalmente a partir dos macros/g atuais quando `quantidade_g > 0`), botão "Substituir IA" que chama `POST /api/ia/substituir-alimento` e exibe/aplica ou salva as 3 substituições equivalentes no item (`substituicoes`), e botão "+ Alimento TACO".
- [ ] **Step 5: `ExportActions.tsx` e `MealPlanBuilder.tsx`** — Barra superior com edição de título/status (`rascunho`/`ativo`/`arquivado`), orientações gerais, botão "Salvar plano" (`PATCH /api/planos/[id]`), "Gerar com IA" (`AiSuggestDialog`), toggle "Ocultar calorias no PDF/Impressão", "Baixar PDF", "Imprimir A4" (`/planos/[id]/imprimir`), "WhatsApp" (`wa.me` ou copiar para área de transferência) e exclusão do plano (`DELETE /api/planos/[id]`).
- [ ] **Step 6: `src/app/(dashboard)/planos/[id]/page.tsx`** — Server Component carregando `obterPlanoCompleto` + `perfil_nutricionista` e renderizando `MealPlanBuilder` (ou `EnvNotice` / `notFound()`).

---

### Task 6 (Final): Validação Única, Documentação e Commit

- [ ] **Step 1:** Conferir ausência de `src/app/middleware.ts` e rodar um check unitário rápido em Node (`node` ou script temporário sem alterar `package.json`) se necessário para validar `calculations` / `schemas`.
- [ ] **Step 2:** Rodar `npx tsc --noEmit` e `npm run build` na raiz do repositório. Corrigir eventuais erros e revalidar.
- [ ] **Step 3:** Atualizar `docs/TASKS.md` movendo `T05A`, `T05B`, `T06`, `T07` para `## CONCLUIDO` como `[x]`, registrar resumo em `docs/HANDOFF.md` e decisões em `docs/DECISIONS.md`.
- [ ] **Step 4:** Executar `git add . ; git commit -m "feat: completar modulos de planos alimentares, IA Groq, PDF e perfil"` (mantendo `graphify-out` fora do git ou removendo temporários se não forem versionados — checar antes com `git status`).
