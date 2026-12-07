# HANDOFF.md — Resumo de Implementação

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
