# HANDOFF.md — Resumo de Implementação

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
