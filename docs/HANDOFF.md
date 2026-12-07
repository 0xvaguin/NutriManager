# HANDOFF.md — Resumo de Implementação

## T03 | BUILDER | Motor de cálculo, Tabela TACO e calculadora clínica

- **Status:** `[x] CONCLUIDO`
- **Data:** 07/12/2026

- **Resumo:**
  - `src/lib/nutrition/calculations.ts` implementado como motor puro,
    determinístico e tipado em TS strict:
    - `calcularImc` + `classificarImc` (faixas OMS do PLAN §6.2);
    - `calcularTmbMifflin` (1990) e `calcularTmbHarrisBenedict` (Roza &
      Shizgal, 1984), retornando as duas fórmulas para comparação;
    - fatores de atividade (`sedentario` 1.200 → `muito_intenso` 1.900) e
      `calcularGet`;
    - `calcularMetaCalorica` com ajuste padrão por objetivo (emagrecimento
      `-min(500, 20% do GET)`, hipertrofia `+300`, manutenção `0`,
      reeducação `-200`, performance `+250`) e piso clínico de 1.200 kcal
      (feminino) / 1.500 kcal (masculino) apenas quando não há ajuste manual;
    - `calcularMacros` no modo g/kg (proteína e gordura por kg, gordura mínima
      de 20% das kcal, carboidrato residual) com fallback percentual
      automático quando o carboidrato residual fica abaixo de 20% da meta, e
      modo percentual customizado;
    - `calcularFibra` (14 g/1.000 kcal, mínimo 25 g), `calcularAgua`
      (35 ml/kg arredondado de 50 em 50 ml);
    - conversão TACO proporcional por 100 g (`calcularItemTaco`), soma de itens
      (`calcularTotaisItens`), sanitização de `"NA"`/`"Tr"`/`"*"`/vazios
      (`sanitizeTacoNumber`) e indicadores de aderência 95–105% / 85–94,9% /
      105,1–115% (`calcularAderencia`);
    - `calcularNutricao` devolve o resultado detalhado com diagnóstico
      (`ajuste_manual`, `piso_calorico_aplicado`, `metodo_macros`,
      `fallback_percentual_aplicado`, percentuais e kcal por macro).
  - `src/data/taco-fallback.json` substituído por catálogo curado com **118
    alimentos** da Tabela TACO 4ª ed. (valores por 100 g), distribuídos nas 8
    categorias do PLAN: Cereais e derivados (16), Carnes e ovos (17),
    Laticínios (14), Leguminosas (9), Frutas (18), Verduras e legumes (20),
    Gorduras e oleaginosas (13) e Pães e tubérculos (11). Itens comuns trazem
    `medida_caseira_padrao` e `gramas_medida_padrao`.
  - `src/lib/taco/client.ts` criado com busca resiliente:
    - normalização por `normalizeSearchTerm` (minúsculas + sem acentos) e
      ranking (igual > prefixo > trecho > tokens);
    - API externa `TACO_API_URL` com `AbortSignal.timeout(3000)`, cache em
      memória de 1 hora e mapeamento flexível de campos/nutrientes;
    - fallback automático para o catálogo local em falha, timeout ou ausência
      da variável;
    - helpers `buscarAlimentosTaco`, `buscarAlimentoTacoPorId`,
      `obterCatalogoTaco`, `listarCategoriasTaco` e
      `listarAlimentosFallback`.
  - Rotas de API implementadas (todas dinâmicas, sem exigir `.env.local`):
    - `GET /api/taco?q=&categoria=&limit=` → `{ foods, total, source,
      categorias }` (`source: "api" | "fallback"`);
    - `GET /api/taco/[id]` → `{ food, source }` ou `404 { error }`;
    - `POST /api/calculos/nutricional` valida o corpo com Zod e responde
      `{ resultado }`; erros retornam `400 { error, detalhes }` ou
      `500 { error }`.
  - Página `/calculadora` (`src/app/(dashboard)/calculadora/page.tsx`)
    implementada com `NutritionCalculator` (client): formulário com peso,
    altura, idade, sexo, objetivo, nível de atividade, fórmula de TMB, ajuste
    manual e macros percentuais opcionais; resultados ao vivo de IMC +
    classificação, TMB, GET, meta calórica, comparação Mifflin vs.
    Harris-Benedict, composição da meta, macros em g/kcal/% com barras,
    fibras, hidratação e avisos de piso/fallback.
  - `TacoQuickConverter` integrado à página: busca TACO com debounce, filtro
    por categoria, seleção de alimento e conversão proporcional para a
    quantidade em gramas (exercita `/api/taco` em runtime).
  - Novo primitivo `src/components/ui/select.tsx` no padrão visual existente.

- **Contratos para as próximas tarefas:**
  - O motor aceita `CalculoNutricionalInput` (`peso_kg`, `altura_cm`, `idade`,
    `sexo`, `objetivo`, `nivel_atividade`, `formula?`,
    `ajuste_calorico_kcal?`, `percentual_macros?`) e pode ser importado
    diretamente em Server Components/Route Handlers ou no cliente.
  - `obterCatalogoTaco()` já está pronto para alimentar o prompt da IA (T06).
  - `calcularItemTaco`/`calcularTotaisItens`/`calcularAderencia` atendem o
    montador de planos (T05).

- **Arquivos alterados/criados:**
  - `src/lib/nutrition/calculations.ts`
  - `src/lib/taco/client.ts`
  - `src/data/taco-fallback.json` (118 alimentos)
  - `src/app/api/taco/route.ts`
  - `src/app/api/taco/[id]/route.ts`
  - `src/app/api/calculos/nutricional/route.ts`
  - `src/app/(dashboard)/calculadora/page.tsx`
  - `src/components/calculadora/NutritionCalculator.tsx`
  - `src/components/calculadora/TacoQuickConverter.tsx`
  - `src/components/ui/select.tsx`
  - `docs/TASKS.md` (T03 movida para `## REVISAO_QA` como `[~]`)
  - `docs/DECISIONS.md` (D10)
  - `docs/HANDOFF.md` (este registro)

- **Validação local (BUILDER):**
  - `npx tsc --noEmit` → 0 erros.
  - `npm run build` → compilação, TypeScript e geração de páginas com
    sucesso sem `.env.local`; rotas geradas: `/calculadora` (estática),
    `/api/taco`, `/api/taco/[id]` e `/api/calculos/nutricional` (dinâmicas).
  - Smoke test em `next start`:
    - `GET /api/taco?q=arroz&limit=5` → 200, 3 resultados, `source:
      "fallback"`, 8 categorias;
    - `GET /api/taco/taco-057` → 200 (Banana prata) e id inexistente → 404
      `{ error }`;
    - `POST /api/calculos/nutricional` com João Silva (92,4 kg / 178 cm /
      36 anos / masculino / emagrecimento / moderado / ajuste -500) →
      IMC 29,2 Sobrepeso, TMB Mifflin 1.862, GET 2.886, meta 2.386 kcal,
      macros 184,8 / 245,4 / 73,9 g, fibra 33 g, água 3.250 ml — idêntico ao
      seed da T02;
    - modo percentual 30/40/30 (60 kg / 165 cm / 30 anos / feminino /
      manutenção / leve) → meta 1.815 kcal, macros 136,1 / 181,5 / 60,5 g;
    - piso clínico (50 kg / 160 cm / 40 anos / feminino / sedentário /
      emagrecimento) → meta 1.200 kcal com `piso_calorico_aplicado: true`;
    - corpo inválido → 400 com `error` e `detalhes` por campo;
    - `GET /calculadora` → 200 com o heading do motor renderizado.
  - Observação: o diretório não é um repositório git no momento, então não foi
    feito commit; a validação final de `tsc`/`build` e o commit ficam a cargo
    do QA conforme `AGENTS.md`.

- **Validação QA (07/12/2026):**
  - `npx tsc --noEmit` → 0 erros.
  - `npm run build` → compilação, TypeScript e geração de páginas concluídos
    com sucesso sem `.env.local`; rotas geradas: `/calculadora`, `/api/taco`,
    `/api/taco/[id]` e `/api/calculos/nutricional`.
  - Conferência do motor contra `docs/PLAN.md` §6: IMC/classificação OMS,
    Mifflin-St Jeor, Harris-Benedict revisado, fatores de atividade, ajuste
    por objetivo, piso clínico condicionado a ajuste manual, macros g/kg com
    gordura mínima de 20% e fallback percentual, modo percentual customizado,
    fibra (14 g/1.000 kcal, mínimo 25 g), água (35 ml/kg em passos de 50 ml),
    conversão TACO por 100 g, sanitização de `NA`/`Tr`/`*` e aderência
    95–105% / 85–115% — todos corretos.
  - Catálogo `src/data/taco-fallback.json`: 118 alimentos, 118 IDs únicos,
    campos numéricos válidos e distribuição nas 8 categorias do PLAN.
  - Smoke test em `next start`:
    - `GET /api/taco?q=arroz&limit=5` → 200, 3 resultados, `source:
      "fallback"`, 8 categorias;
    - `GET /api/taco/taco-057` → 200 (Banana prata); id inexistente → 404
      `{ error }`; `limit` inválido → 400 `{ error, detalhes }`;
    - `POST /api/calculos/nutricional` (92,4 kg / 178 cm / 36 anos /
      masculino / emagrecimento / moderado / ajuste -500) → IMC 29,2,
      TMB 1.862, GET 2.886, meta 2.386 kcal, macros 184,8 / 245,4 / 73,9 g,
      fibra 33 g, água 3.250 ml — idêntico ao seed da T02;
    - corpo inválido → 400 `{ error, detalhes }`;
    - `GET /calculadora` → 200.
  - Correção de conformidade com o PLAN §12.4: `GET /api/taco` e
    `GET /api/taco/[id]` passaram a validar os parâmetros de entrada com Zod
    (400 com `{ error, detalhes }`), sem alterar os contratos de sucesso.
  - Nenhuma credencial hardcoded; decisões registradas em `docs/DECISIONS.md`
    (D10).

## T02 | BUILDER | Schema SQL e seed inicial

- **Status:** `[x] CONCLUIDO`
- **Data:** 07/12/2026

- **Resumo:**
  - `supabase/schema.sql` reescrito por completo e de forma idempotente
    (pode ser executado novamente sem erros) com:
    - extensão `pgcrypto` e função `public.set_updated_at()`;
    - tabelas `perfil_nutricionista`, `pacientes`, `avaliacoes`,
      `planos_alimentares`, `refeicoes` e `refeicao_itens`, com todos os
      `CHECK`, defaults e FKs definidos em `docs/PLAN.md` §5.2;
    - 6 índices de performance (`pacientes` por nutricionista/status e nome,
      `avaliacoes` por paciente/data, `planos` por paciente/status,
      `refeicoes` e `refeicao_itens` por ordem);
    - 3 triggers `updated_at` (perfil, pacientes e planos);
    - RLS habilitado nas 6 tabelas e 6 políticas `FOR ALL` com posse em
      cascata (perfil → pacientes → avaliações/planos → refeições → itens).
    - `DROP POLICY IF EXISTS` antes de cada `CREATE POLICY` para permitir
      reexecução segura do script.
  - `supabase/seed.sql` reescrito com dados de demonstração completos e
    idempotentes (`ON CONFLICT DO NOTHING`):
    - usuário de Auth local da Dra. Sabrina
      (`sabrina.sander@nutri.local` / senha `Nutri@2026`, hash bcrypt via
      `pgcrypto`) + registro em `auth.identities`; perfil com nome, Instagram
      `@nutri.sabrinasander`, CRN, especialidade, WhatsApp e e-mail;
    - 2 pacientes demo: **João Silva** (emagrecimento, moderado, restrição a
      lactose, alergia a camarão) e **Maria Oliveira** (reeducação alimentar,
      leve, restrição a glúten, alergia a castanha-de-caju);
    - 4 avaliações antropométricas (2 por paciente, histórico + atual), com
      IMC, TMB Mifflin-St Jeor, GET, meta calórica, macros g/kg, fibras e água
      calculados manualmente e conferidos;
    - 2 planos alimentares ativos (um por paciente) com 5 refeições cada,
      36 itens no total (19 + 17) com medidas caseiras, macros proporcionais
      por 100 g e 3 substituições equivalentes em JSONB por item;
    - totais dos planos conferidos contra a soma dos itens:
      João `1936,0 kcal / P 141,5 g / C 206,8 g / G 61,1 g / Fibra 31,0 g`;
      Maria `1332,6 kcal / P 95,8 g / C 141,9 g / G 43,7 g / Fibra 21,7 g`.
  - Seed não cria as tabelas: deve ser executado **após** `schema.sql`
    (ex.: `supabase db reset` ou SQL Editor do Supabase).

- **Arquivos alterados:**
  - `supabase/schema.sql`
  - `supabase/seed.sql`
  - `docs/TASKS.md` (T02 movida para `## REVISAO_QA` como `[~]`)
  - `docs/HANDOFF.md` (este registro)

- **Validação local (BUILDER):**
  - Checagem estrutural dos SQLs: 6 tabelas, 6 índices, 3 triggers, 6 tabelas
    com RLS e 6 políticas; parênteses/strings balanceados nos dois arquivos.
  - IDs de seed únicos e somas de macros dos itens conferidas contra os totais
    declarados nos planos (diferença zero).
  - `node node_modules/typescript/bin/tsc --noEmit` → 0 erros.
  - Observação: o diretório não é um repositório git no momento, então não foi
    feito commit; `npm run build` fica a cargo do QA conforme `AGENTS.md`.

- **Validação QA (07/12/2026):**
  - Estrutura conferida: 6 tabelas, 6 índices, 3 triggers `updated_at`, RLS
    habilitado nas 6 tabelas e 6 políticas; parênteses balanceados em ambos os
    SQLs.
  - Integridade do seed: UUIDs de PK únicos, FKs coerentes
    (itens → refeições → planos → pacientes) e totais dos planos conferidos
    contra a soma dos itens (João `1936,0/141,5/206,8/61,1/31,0`; Maria
    `1332,6/95,8/141,9/43,7/21,7`).
  - Cálculos das 4 avaliações reconferidos (IMC, Mifflin-St Jeor, GET, ajuste
    por objetivo, macros g/kg, fibra e água) — todos batem com `docs/PLAN.md`.
  - `npx tsc --noEmit` → 0 erros.
  - `npm run build` → compilação, TypeScript e geração de páginas concluídos com
    sucesso sem `.env.local`.

## T01 | BUILDER | Estruturar projeto Next.js

- **Status:** `[~] REVISAO_QA`
- **Data:** 07/12/2026

- **Resumo:**
  - Confirmado que o projeto Next.js reside na raiz do repositório; não existiam as
    pastas temporárias `projeto-nutri/` ou `projeto-nutri-novo/` para remover.
  - `package.json` preservado com as dependências já instaladas (Next 16.5.1,
    React 19.3.1, Tailwind v4, Lucide, Zod, Supabase SSR, Groq SDK, jsPDF +
    autotable, clsx, tailwind-merge, date-fns). Nenhuma versão foi alterada.
  - `tsconfig.json` corrigido para TypeScript strict real: removidas as opções
    inválidas/depreciadas (`noImplicitCoercion`, `target: ES5`, `moduleResolution:
    node`, `baseUrl`), adotando `moduleResolution: bundler`, alias `@/*` e
    include de `next-env.d.ts` e tipos do Next.
  - `next.config.ts` migrado para `export default` tipado (`NextConfig`),
    removendo `experimental.serverActions` (já estável) e `images.domains`
    (depreciado).
  - Criado `postcss.config.mjs` com `@tailwindcss/postcss` (obrigatório no
    Tailwind CSS v4) e `next-env.d.ts`.
  - `src/app/globals.css` reescrito para Tailwind v4 (`@import "tailwindcss"`),
    com design tokens `@theme` de `@nutri.sabrinasander`: verde-sálvia
    `#2D6A4F`, botânico `#52B788`, mint `#EDF6F0`, fundo `#F8FAF9`, borda
    `#E5ECE8`, textos, semânticas (sucesso/alerta/erro/IA), raios, sombras,
    tipografia Plus Jakarta Sans, números tabulares e regras de impressão A4.
  - `.env.example` validado com todas as variáveis do PLAN: Supabase (URL, anon,
    service role), Groq (chave e modelo), TACO (URL opcional) e identidade da
    nutricionista.
  - `src/types/nutrition.ts` tipado com enums de domínio (sexo, objetivo, nível
    de atividade, fórmula de TMB, status), `TacoFood`, metas, entrada/saída do
    motor de cálculo, itens/refeições/plano, aderência e contratos de IA.
  - `src/types/database.ts` reestruturado no formato esperado pelo Supabase
    (`Database['public']['Tables'][...]` com Row/Insert/Update/Relationships),
    espelhando 1:1 `supabase/schema.sql`, com aliases de leitura.
  - Clientes Supabase implementados de forma lazy e resiliente (sem segredos
    hardcoded): `config.ts` (leitura centralizada de env), `client.ts`
    (`createBrowserClient` reutilizado), `server.ts` (`createServerClient` com
    `cookies()` assíncrono do Next 16 + cliente service role opcional) e
    `middleware.ts` (`updateSession` com renovação de sessão, proteção de rotas
    e redirect `/login?redirectTo=`).
  - `src/middleware.ts` movido para o local correto do Next (antes estava em
    `src/app/middleware.ts`, onde nunca era executado), com matcher excluindo
    estáticos.
  - `src/lib/utils.ts` reescrito em UTF-8: `cn()`, remoção de acentos,
    normalização de busca, formatadores pt-BR (data, hora, número, kcal, %),
    idade exata, iniciais, slug, `todayISO`, `capitalize`, `clamp`.
  - Primitivos de UI criados: `Button` (variantes), `Input`, `Label`, `Card`
    (header/title/content/footer) e `Badge`.
  - Tela de login (`/login`) com branding `@nutri.sabrinasander`, painel de
    marca, formulário acessível (`LoginForm` client), estados de carregamento,
    tradução de erros do Supabase e fallback explícito quando o ambiente ainda
    não está configurado.
  - Layout shell autenticado em `src/app/(dashboard)/layout.tsx` com
    `DashboardShell` responsivo: `Sidebar` (navegação, perfil, logout),
    `Header` (título contextual, atalhos) e dashboard inicial `/dashboard` com
    KPIs, atendimentos recentes (empty state) e atalhos rápidos.
  - `src/app/page.tsx` redireciona para `/dashboard`; `RootLayout` em pt-BR com
    metadata, viewport, favicon e Plus Jakarta Sans via `next/font/google`.
  - Criado `public/logo-sabrina.svg` (monograma/folha) usado como favicon.
  - Removidas referências inválidas a pacotes não instalados
    (`@supabase/auth-helpers-nextjs`) e a componentes inexistentes.

- **Validação local (BUILDER):**
  - `npx tsc --noEmit` → 0 erros.
  - `npm run build` → compilação, TypeScript e geração de páginas concluídos com
    sucesso, inclusive sem `.env.local` (rotas `/`, `/login`, `/dashboard`).
  - Observação: Next 16.5 emite aviso de que a convenção `middleware` foi
    renomeada para `proxy`; mantido `src/middleware.ts` conforme `docs/PLAN.md`
    e a tarefa T01.
