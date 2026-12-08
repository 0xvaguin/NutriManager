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

## D11 — Pacientes: camada de dados única e recálculo no servidor
As consultas de pacientes, avaliações e planos vivem em
`src/lib/pacientes/data.ts` e recebem um `SupabaseClient<Database>`, podendo ser
reutilizadas por Server Components e Route Handlers sem duplicar queries. O RLS
do schema é a fonte de autorização: a listagem já retorna apenas os pacientes da
nutricionista autenticada, e a última avaliação de cada paciente é anexada em
memória (uma única query `in (...)` para todos os ids), evitando N+1.

As regras de criação/edição de pacientes e de avaliações ficam em
`src/lib/pacientes/schemas.ts` (Zod) e são compartilhadas entre cliente e
servidor. O formulário faz validação otimista, mas a API revalida e **recalcula
toda a avaliação no servidor** com `calcularAvaliacaoPaciente`
(`src/lib/pacientes/calculo.ts`), que reutiliza o motor de T03. O campo
`avaliacoes.ajuste_calorico_kcal` guarda o ajuste efetivamente aplicado
(`resultado.ajuste_aplicado_kcal`), coerente com o seed de T02; quando o usuário
deixa o ajuste em branco, o ajuste padrão do objetivo é aplicado e o piso
clínico continua valendo.

Contratos adotados:
- `GET /api/pacientes?q=&status=&limit=` → `{ pacientes, total }`, com
  `ultima_avaliacao` em cada paciente;
- `POST /api/pacientes` → 201 `{ paciente, avaliacao }` (avaliação inicial
  opcional; se a avaliação falhar, o paciente recém-criado é removido);
- `GET /api/pacientes/[id]` → `{ paciente, avaliacoes, planos }` (404 `{ error }`);
- `PATCH /api/pacientes/[id]` → `{ paciente }`;
- `DELETE /api/pacientes/[id]` → `{ success, id }`;
- `GET /api/pacientes/[id]/avaliacoes` → `{ avaliacoes, total }`;
- `POST /api/pacientes/[id]/avaliacoes` → 201 `{ avaliacao }`.

`src/lib/supabase/api.ts` centraliza `requireApiUser()`: sem `.env.local`
responde 503 e sem sessão responde 401, ambos `{ error }`. O Dashboard consulta
KPIs reais (pacientes ativos, planos ativos, avaliações do mês e planos gerados
por IA) e os 5 pacientes mais recentes. Todas as páginas usam
`dynamic = 'force-dynamic'` e degradam para um aviso de ambiente não configurado
quando o Supabase não está disponível, preservando o build sem segredos.

O `id` das rotas `/api/pacientes/[id]` e `/api/pacientes/[id]/avaliacoes` é
validado por `idUuidSchema` antes de chegar ao Postgres (400 `{ error,
detalhes }` para identificadores malformados). O schema usa regex de UUID em vez
de `z.string().uuid()` porque este último exige versão/variante RFC 4122 e
rejeitaria ids que o Postgres aceita.

## D12 — Planos alimentares, Groq AI lazy e entrega ao paciente (T05A–T07)
- **Persistência de planos (`src/lib/planos/data.ts`):** o `PATCH /api/planos/[id]`
  atualiza os metadados do plano e, quando `refeicoes` é enviado, substitui
  integralmente as refeições (e itens em lote) recalculando `total_*` no
  servidor via `calcularTotaisItens`. Os schemas aceitam `>= 0` (decimal) para
  macros e fibras, pois óleos/gorduras possuem `0 g` de proteína/carboidrato e
  fibras são decimais.
- **Groq AI resiliente (`src/lib/ai/groq.ts`):** `getGroqClient()` instancia
  `Groq` sob demanda apenas na requisição, retornando HTTP `503` quando
  `GROQ_API_KEY` não está configurada (sem quebrar `npm run build`). Toda
  sugestão de plano passa por validação Zod, normalização de horário `HH:MM` e
  recálculo determinístico dos nutrientes pela Tabela TACO.
- **PDF, Impressão A4 e WhatsApp (`src/lib/pdf/export-plan-pdf.ts`):** uso de
  `jspdf` + `autoTable(doc, ...)` no cliente com cabeçalho `#2D6A4F`, toggle
  para ocultar calorias/macros (nutrição comportamental), rota dedicada
  `/planos/[id]/imprimir` fora do shell `(dashboard)` e link `wa.me` com
  fallback para cópia na área de transferência.
- **Perfil profissional (`/api/perfil`, `/configuracoes`):** `GET /api/perfil`
  retorna defaults de `@nutri.sabrinasander` caso o usuário ainda não tenha
  registro em `perfil_nutricionista`, e `PATCH /api/perfil` realiza `upsert`
  por `user_id`.


