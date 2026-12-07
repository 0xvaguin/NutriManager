# DECISIONS.md — Decisões técnicas

## D01 — Projeto na raiz do repositório
O app Next.js fica em `./` (sem subpastas de scaffold) para que
`npx tsc --noEmit` e `npm run build` rodem diretamente na raiz, conforme
`AGENTS.md`. Não havia pastas temporárias a remover na execução da T01.

## D02 — Clientes Supabase lazy e resilientes
`src/lib/supabase/config.ts` centraliza a leitura das variáveis e retorna `null`
quando o ambiente não está configurado. `client.ts` e `server.ts` só instanciam
o Supabase sob demanda, e o middleware apenas segue a navegação sem env. Isso
mantém `npm run build` funcional sem `.env.local` e evita chaves hardcoded.

## D03 — Middleware na raiz de `src/`
O middleware foi movido de `src/app/middleware.ts` para `src/middleware.ts`.
No App Router, o arquivo dentro de `app/` não é reconhecido como middleware.
A proteção de rotas e a renovação de sessão ficam em
`src/lib/supabase/middleware.ts` (`updateSession`), com redirect para
`/login?redirectTo=...`.

## D04 — Next 16 + TypeScript 6
O `tsconfig.json` usa `moduleResolution: "bundler"`, `jsx: "react-jsx"` e alias
`@/*`. Opções depreciadas na TS 6 (`target: ES5`, `moduleResolution: node`,
`baseUrl`) e a opção inexistente `noImplicitCoercion` foram removidas para que
`tsc --noEmit` rode com 0 erros.

## D05 — Tailwind CSS v4
Não há `tailwind.config.ts`: os tokens vivem em `@theme` dentro de
`src/app/globals.css` e o PostCSS usa `@tailwindcss/postcss` via
`postcss.config.mjs`. Cores são expostas como utilitários
(`bg-nutri-primary`, `text-nutri-muted`, etc.).

## D06 — Tipagem do banco espelhando o Supabase
`src/types/database.ts` segue o formato `Database['public']['Tables']` com
`Row`/`Insert`/`Update` (objetos via `type`, não `interface`, para satisfazer o
constraint `Record<string, unknown>` do `@supabase/ssr`). Colunas anuláveis são
tipadas como `| null` e os enums do schema viram unions literais.

## D07 — Fontes
Plus Jakarta Sans é carregada via `next/font/google` no `RootLayout`, com
variável CSS `--font-plus-jakarta` integrada ao token `--font-sans` do
Tailwind. O build foi validado com a fonte disponível.

## D08 — UI base antes dos módulos
T01 entrega apenas os primitivos (`Button`, `Input`, `Label`, `Card`, `Badge`),
o shell autenticado e o dashboard inicial. As telas de pacientes, planos,
calculadora e configurações entram nas tarefas T03–T07.

## D09 — Schema e seed SQL idempotentes
`supabase/schema.sql` usa `CREATE TABLE/INDEX IF NOT EXISTS`, recria a função
`set_updated_at()` com `CREATE OR REPLACE` e faz `DROP TRIGGER/POLICY IF EXISTS`
antes de recriá-los, permitindo reexecução segura. `supabase/seed.sql` depende
de `schema.sql` (não cria tabelas) e usa `ON CONFLICT DO NOTHING` para manter a
reexecução idempotente. O usuário local de Auth da nutricionista é criado via
bloco `DO` com hash bcrypt via `pgcrypto`, e a inserção em `auth.identities` é
protegida por `EXCEPTION` para não abortar o seed em versões diferentes do
Supabase.

## D10 — Motor de cálculo puro e camada TACO resiliente
`src/lib/nutrition/calculations.ts` não depende de APIs do servidor e é
importado tanto pelos Route Handlers quanto pelo componente client da
calculadora; o cálculo ao vivo acontece no cliente, sem round-trip. O resultado
detalhado expõe diagnóstico do método aplicado (`g_kg` vs. `percentual`,
`fallback_percentual_aplicado`, `piso_calorico_aplicado`), e o piso clínico só
incide quando não há `ajuste_calorico_kcal` explícito.

A camada TACO busca o catálogo completo da API externa (sem depender do formato
de query do provedor), aplica cache em memória de 1 hora, timeout de 3 s,
mapeamento flexível de campos/nutrientes e fallback automático para os 118
alimentos curados em `src/data/taco-fallback.json`. A busca, o filtro por
categoria e o ranking (igual > prefixo > trecho > tokens) são feitos localmente.
Contratos adotados: `GET /api/taco` → `{ foods, total, source, categorias }`,
`GET /api/taco/[id]` → `{ food, source }` (404 `{ error }`) e
`POST /api/calculos/nutricional` → `{ resultado }` (400 `{ error, detalhes }`).
Todas as rotas validam a entrada com Zod e retornam erros no formato
`{ error, detalhes? }`.

