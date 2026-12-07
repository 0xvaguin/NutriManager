# PLAN.md — Arquitetura Completa do SaaS Nutricional (`@nutri.sabrinasander`)

## 1. Visão Geral do Produto

Plataforma SaaS clínica de gestão nutricional desenvolvida sob medida para a nutricionista **Sabrina Sander (`@nutri.sabrinasander`)**, focada em produtividade no atendimento ambulatorial e online:

- **Gestão de Pacientes e Prontuário Antropométrico:** cadastro completo, restrições alimentares, alergias, histórico de avaliações e evolução de peso/IMC/metas.
- **Motor de Cálculo Nutricional Clínico:** cálculo automático de IMC, TMB (Mifflin-St Jeor e Harris-Benedict Revisada), GET, meta calórica por objetivo, macronutrientes (g/kg e %), fibras e hidratação.
- **Montador de Planos Alimentares com Tabela TACO:** busca rápida de alimentos brasileiros (TACO 4ª edição NEPA/UNICAMP), ajuste em gramas e medidas caseiras, recálculo em tempo real e indicadores visuais de aderência às metas.
- **Assistente Clínico com IA (Groq API):** geração de rascunho completo de cardápio respeitando metas e restrições do paciente + sugestão instantânea de 3 substituições equivalentes por alimento.
- **Entrega Profissional ao Paciente:** exportação de PDF A4 limpo com cabeçalho da Dra. Sabrina Sander (`@nutri.sabrinasander`), visualização dedicada para impressão (`@media print`) e resumo formatado pronto para envio via WhatsApp.

---

## 2. Stack Tecnológica e Dependências

| Camada | Tecnologia | Versão / Pacote |
| :--- | :--- | :--- |
| Framework Full-Stack | Next.js (App Router, `src/`) | `next` (16.x), `react` (19.x), `react-dom` (19.x) |
| Linguagem | TypeScript (`strict: true`) | `typescript` (^5) |
| Estilização | Tailwind CSS v4 + utilitários | `tailwindcss`, `clsx`, `tailwind-merge` |
| Ícones | Lucide Icons | `lucide-react` |
| Validação de Schemas | Zod | `zod` |
| Banco de Dados & Auth | Supabase (PostgreSQL + Auth + RLS) | `@supabase/supabase-js`, `@supabase/ssr` |
| Tabela Nutricional | API TACO REST + Fallback JSON TACO 4ª ed. | Fetch nativo + `src/data/taco-fallback.json` |
| Inteligência Artificial | Groq SDK | `groq-sdk` (`llama-3.3-70b-versatile`) |
| Exportação PDF | jsPDF + AutoTable (client-side, compatível com Next 16/React 19) | `jspdf`, `jspdf-autotable` |

### Decisões Arquiteturais Obrigatórias
1. **Raiz do Repositório:** O projeto Next.js (`package.json`, `next.config.ts`, `tsconfig.json`, `src/`, `supabase/`) **deve residir na raiz do repositório** (`./`), para que `npm run build` e `npx tsc --noEmit` executem diretamente na raiz (conforme `AGENTS.md`). Eventuais subpastas residuais de scaffold (`projeto-nutri/`, `projeto-nutri-novo/`) devem ser removidas na tarefa `T01`.
2. **Build Resiliente sem Segredos:** Nenhuma página ou módulo pode falhar em tempo de build (`npm run build`) caso `.env.local` ainda não tenha chaves reais. Clientes Supabase e Groq devem ser instanciados sob demanda (lazy) em runtime com validação explícita de variáveis de ambiente.
3. **PDF sem Quebra de Bundler:** Usar `jspdf` + `jspdf-autotable` no cliente (evitando `@react-pdf/renderer` por conflitos de peer-dependency com React 19 / Turbopack) somado à rota `/planos/[id]/imprimir` com CSS `@page` / `@media print`.
4. **Resiliência da Tabela TACO:** Consultar a API TACO configurada em `TACO_API_URL` com timeout de `3000ms` e cache; em caso de indisponibilidade ou URL não configurada, utilizar automaticamente o catálogo local curado `src/data/taco-fallback.json` (com ≥ 80 alimentos brasileiros clássicos da Tabela TACO 4ª ed.) sem degradar a experiência.

---

## 3. Variáveis de Ambiente (`.env.example`)

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://seu-projeto.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=sua-chave-anon-publica
SUPABASE_SERVICE_ROLE_KEY=sua-chave-service-role-opcional

# Groq AI
GROQ_API_KEY=gsk_sua_chave_groq
GROQ_MODEL=llama-3.3-70b-versatile

# API TACO (opcional — fallback local em src/data/taco-fallback.json é ativado automaticamente)
TACO_API_URL=https://taco-api.onrender.com/api/v1/food

# Identidade Padrão da Nutricionista
NEXT_PUBLIC_NUTRI_NAME="Sabrina Sander"
NEXT_PUBLIC_NUTRI_HANDLE="@nutri.sabrinasander"
NEXT_PUBLIC_NUTRI_CRN="CRN-X 00000"
```

---

## 4. Estrutura de Pastas (Raiz do Repositório)

```text
./
├── docs/
│   ├── PLAN.md
│   ├── TASKS.md
│   ├── DECISIONS.md
│   └── HANDOFF.md
├── supabase/
│   ├── schema.sql                       # DDL completo: enums, tabelas, índices, triggers e RLS
│   └── seed.sql                         # Dados iniciais da Dra. Sabrina Sander e 2 pacientes demo
├── public/
│   └── logo-sabrina.svg                 # Monograma/identidade limpa @nutri.sabrinasander
├── src/
│   ├── middleware.ts                    # Proteção de rotas autenticadas via @supabase/ssr
│   ├── types/
│   │   ├── database.ts                  # Interfaces TypeScript espelhando 1:1 o schema SQL
│   │   └── nutrition.ts                 # Tipos de cálculos, TACO, plano alimentar e IA
│   ├── lib/
│   │   ├── utils.ts                     # cn(), formatadores pt-BR, cálculo de idade, remoção de acentos
│   │   ├── supabase/
│   │   │   ├── client.ts                # createBrowserClient()
│   │   │   └── server.ts                # createServerClient() para Server Components e Route Handlers
│   │   ├── nutrition/
│   │   │   └── calculations.ts          # Motor puro: IMC, Mifflin, Harris-Benedict, GET, macros, TACO
│   │   ├── taco/
│   │   │   └── client.ts                # Busca TACO (API externa + fallback local + normalização)
│   │   ├── ai/
│   │   │   └── groq.ts                  # Cliente Groq SDK, prompts estruturados e schemas Zod
│   │   └── pdf/
│   │       └── export-plan-pdf.ts       # Gerador PDF A4 (jspdf + autotable) + texto WhatsApp
│   ├── data/
│   │   └── taco-fallback.json           # Catálogo curado da Tabela TACO 4ª ed. (valores por 100g)
│   ├── components/
│   │   ├── ui/                          # Primitivos reutilizáveis (Button, Card, Input, Select, Badge, Modal, ProgressBar)
│   │   ├── layout/
│   │   │   ├── Sidebar.tsx              # Navegação lateral desktop/mobile (@nutri.sabrinasander)
│   │   │   └── Header.tsx               # Cabeçalho contextual de página e ações rápidas
│   │   ├── dashboard/
│   │   │   ├── KpiCards.tsx             # Métricas de pacientes ativos, planos, avaliações
│   │   │   └── RecentPatients.tsx       # Acesso rápido aos últimos atendimentos
│   │   ├── pacientes/
│   │   │   ├── PatientForm.tsx          # Cadastro/edição de paciente + restrições/alergias
│   │   │   ├── AssessmentForm.tsx       # Nova avaliação com preview em tempo real de TMB/GET/Macros
│   │   │   └── AssessmentHistory.tsx    # Tabela/evolução de peso, IMC e metas calóricas
│   │   ├── planos/
│   │   │   ├── MealPlanBuilder.tsx      # Orquestrador do montador de planos alimentares
│   │   │   ├── MacroSummaryBar.tsx      # Painel sticky com barras de aderência (Kcal/P/C/G/Fibra)
│   │   │   ├── MealCard.tsx             # Card de refeição com itens, horários e ordenação
│   │   │   ├── TacoFoodSearchModal.tsx  # Modal de busca TACO com cálculo proporcional ao vivo
│   │   │   ├── AiSuggestDialog.tsx      # Modal para gerar plano completo ou substituições via Groq
│   │   │   └── ExportActions.tsx        # Botões: Baixar PDF, Imprimir A4, Enviar WhatsApp
│   │   └── calculadora/
│   │       └── NutritionCalculator.tsx  # Calculadora clínica interativa (Mifflin vs Harris-Benedict)
│   └── app/
│       ├── layout.tsx                   # RootLayout (Plus Jakarta Sans, metadata pt-BR)
│       ├── globals.css                  # Design tokens Tailwind v4 + regras @media print
│       ├── page.tsx                     # Redirect para /dashboard (ou /login)
│       ├── login/
│       │   └── page.tsx                 # Tela de login Supabase com branding @nutri.sabrinasander
│       ├── (dashboard)/
│       │   ├── layout.tsx               # Shell com Sidebar + área principal responsiva
│       │   ├── dashboard/page.tsx       # Painel inicial com KPIs e atalhos
│       │   ├── pacientes/
│       │   │   ├── page.tsx             # Listagem, busca e filtros de pacientes
│       │   │   ├── novo/page.tsx        # Novo paciente + avaliação inicial opcional
│       │   │   └── [id]/
│       │   │       ├── page.tsx         # Prontuário, histórico de avaliações e planos do paciente
│       │   │       └── editar/page.tsx  # Edição de dados do paciente
│       │   ├── planos/
│       │   │   ├── page.tsx             # Listagem geral de planos alimentares
│       │   │   ├── novo/page.tsx        # Seleção de paciente/avaliação para iniciar plano
│       │   │   └── [id]/
│       │   │       └── page.tsx         # Montador interativo do plano alimentar
│       │   ├── calculadora/page.tsx     # Calculadora clínica avulsa TMB/GET/Macros
│       │   └── configuracoes/page.tsx   # Perfil da nutricionista (CRN, @handle, WhatsApp)
│       ├── planos/[id]/imprimir/
│       │   └── page.tsx                 # Rota limpa A4 sem sidebar, pronta para impressão/PDF
│       └── api/
│           ├── taco/
│           │   ├── route.ts             # GET /api/taco?q=&categoria=&limit=
│           │   └── [id]/route.ts        # GET /api/taco/[id]
│           ├── calculos/
│           │   └── nutricional/route.ts # POST /api/calculos/nutricional
│           ├── pacientes/
│           │   ├── route.ts             # GET, POST /api/pacientes
│           │   └── [id]/
│           │       ├── route.ts         # GET, PATCH, DELETE /api/pacientes/[id]
│           │       └── avaliacoes/route.ts # GET, POST /api/pacientes/[id]/avaliacoes
│           ├── planos/
│           │   ├── route.ts             # GET, POST /api/planos
│           │   └── [id]/route.ts        # GET, PATCH, DELETE /api/planos/[id]
│           ├── ia/
│           │   ├── sugerir-plano/route.ts      # POST /api/ia/sugerir-plano
│           │   └── substituir-alimento/route.ts # POST /api/ia/substituir-alimento
│           └── perfil/
│               └── route.ts             # GET, PATCH /api/perfil
├── .env.example
├── next.config.ts
├── package.json
└── tsconfig.json
```

---

## 5. Schema Completo do Banco de Dados (`supabase/schema.sql`)

### 5.1 Diagrama de Relacionamentos

```text
auth.users (1) ──── (1) perfil_nutricionista
auth.users (1) ──── (N) pacientes
pacientes  (1) ──── (N) avaliacoes
pacientes  (1) ──── (N) planos_alimentares
avaliacoes (1) ──── (N) planos_alimentares (opcional: SET NULL)
planos_alimentares (1) ──── (N) refeicoes
refeicoes  (1) ──── (N) refeicao_itens
```

### 5.2 Definição SQL Completa

```sql
-- Extensões necessárias
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Função auxiliar para atualizar updated_at automaticamente
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- =========================================================
-- 1. PERFIL DA NUTRICIONISTA
-- =========================================================
CREATE TABLE IF NOT EXISTS public.perfil_nutricionista (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  nome_completo TEXT NOT NULL DEFAULT 'Sabrina Sander',
  instagram TEXT NOT NULL DEFAULT '@nutri.sabrinasander',
  crn TEXT NOT NULL DEFAULT 'CRN-X 00000',
  especialidade TEXT NOT NULL DEFAULT 'Nutrição Clínica e Comportamental',
  telefone_whatsapp TEXT,
  email_contato TEXT,
  formula_padrao TEXT NOT NULL DEFAULT 'mifflin_st_jeor'
    CHECK (formula_padrao IN ('mifflin_st_jeor', 'harris_benedict')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =========================================================
-- 2. PACIENTES
-- =========================================================
CREATE TABLE IF NOT EXISTS public.pacientes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nutricionista_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  nome TEXT NOT NULL,
  email TEXT,
  telefone TEXT,
  data_nascimento DATE NOT NULL,
  sexo TEXT NOT NULL CHECK (sexo IN ('masculino', 'feminino')),
  objetivo TEXT NOT NULL DEFAULT 'reeducacao_alimentar'
    CHECK (objetivo IN ('emagrecimento', 'hipertrofia', 'manutencao', 'reeducacao_alimentar', 'performance')),
  nivel_atividade TEXT NOT NULL DEFAULT 'moderado'
    CHECK (nivel_atividade IN ('sedentario', 'leve', 'moderado', 'intenso', 'muito_intenso')),
  restricoes_alimentares TEXT[] NOT NULL DEFAULT '{}',
  alergias TEXT[] NOT NULL DEFAULT '{}',
  preferencias TEXT,
  observacoes_clinicas TEXT,
  status TEXT NOT NULL DEFAULT 'ativo' CHECK (status IN ('ativo', 'inativo')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =========================================================
-- 3. AVALIAÇÕES ANTROPOMÉTRICAS E METAS CALCULADAS
-- =========================================================
CREATE TABLE IF NOT EXISTS public.avaliacoes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  paciente_id UUID NOT NULL REFERENCES public.pacientes(id) ON DELETE CASCADE,
  data_avaliacao DATE NOT NULL DEFAULT CURRENT_DATE,
  peso_kg NUMERIC(5,2) NOT NULL CHECK (peso_kg > 0 AND peso_kg < 500),
  altura_cm NUMERIC(5,2) NOT NULL CHECK (altura_cm > 50 AND altura_cm < 280),
  circunferencia_cintura_cm NUMERIC(5,2),
  circunferencia_quadril_cm NUMERIC(5,2),
  percentual_gordura NUMERIC(4,1) CHECK (percentual_gordura IS NULL OR (percentual_gordura >= 2 AND percentual_gordura <= 70)),
  formula_tmb TEXT NOT NULL DEFAULT 'mifflin_st_jeor'
    CHECK (formula_tmb IN ('mifflin_st_jeor', 'harris_benedict')),
  fator_atividade NUMERIC(4,3) NOT NULL DEFAULT 1.550,
  ajuste_calorico_kcal INTEGER NOT NULL DEFAULT 0,
  imc NUMERIC(4,1) NOT NULL,
  classificacao_imc TEXT NOT NULL,
  tmb_kcal INTEGER NOT NULL,
  get_kcal INTEGER NOT NULL,
  meta_calorica_kcal INTEGER NOT NULL,
  meta_proteina_g NUMERIC(6,1) NOT NULL,
  meta_carboidrato_g NUMERIC(6,1) NOT NULL,
  meta_gordura_g NUMERIC(6,1) NOT NULL,
  meta_fibra_g NUMERIC(5,1) NOT NULL DEFAULT 25.0,
  meta_agua_ml INTEGER NOT NULL DEFAULT 2000,
  observacoes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =========================================================
-- 4. PLANOS ALIMENTARES
-- =========================================================
CREATE TABLE IF NOT EXISTS public.planos_alimentares (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  paciente_id UUID NOT NULL REFERENCES public.pacientes(id) ON DELETE CASCADE,
  avaliacao_id UUID REFERENCES public.avaliacoes(id) ON DELETE SET NULL,
  titulo TEXT NOT NULL,
  descricao TEXT,
  status TEXT NOT NULL DEFAULT 'rascunho' CHECK (status IN ('rascunho', 'ativo', 'arquivado')),
  data_inicio DATE DEFAULT CURRENT_DATE,
  data_fim DATE,
  meta_calorica_kcal INTEGER NOT NULL,
  meta_proteina_g NUMERIC(6,1) NOT NULL,
  meta_carboidrato_g NUMERIC(6,1) NOT NULL,
  meta_gordura_g NUMERIC(6,1) NOT NULL,
  meta_fibra_g NUMERIC(5,1) NOT NULL DEFAULT 25.0,
  total_calorias_kcal NUMERIC(7,1) NOT NULL DEFAULT 0,
  total_proteina_g NUMERIC(6,1) NOT NULL DEFAULT 0,
  total_carboidrato_g NUMERIC(6,1) NOT NULL DEFAULT 0,
  total_gordura_g NUMERIC(6,1) NOT NULL DEFAULT 0,
  total_fibra_g NUMERIC(6,1) NOT NULL DEFAULT 0,
  orientacoes_gerais TEXT,
  gerado_por_ia BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =========================================================
-- 5. REFEIÇÕES DO PLANO ALIMENTAR
-- =========================================================
CREATE TABLE IF NOT EXISTS public.refeicoes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plano_id UUID NOT NULL REFERENCES public.planos_alimentares(id) ON DELETE CASCADE,
  nome TEXT NOT NULL,
  horario TEXT NOT NULL DEFAULT '08:00',
  ordem INTEGER NOT NULL DEFAULT 0,
  observacoes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =========================================================
-- 6. ITENS ALIMENTARES DE CADA REFEIÇÃO (BASE TACO)
-- =========================================================
CREATE TABLE IF NOT EXISTS public.refeicao_itens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  refeicao_id UUID NOT NULL REFERENCES public.refeicoes(id) ON DELETE CASCADE,
  taco_id TEXT,
  alimento_nome TEXT NOT NULL,
  categoria_taco TEXT,
  quantidade_g NUMERIC(7,1) NOT NULL CHECK (quantidade_g > 0),
  medida_caseira TEXT,
  calorias_kcal NUMERIC(7,1) NOT NULL DEFAULT 0,
  proteina_g NUMERIC(6,1) NOT NULL DEFAULT 0,
  carboidrato_g NUMERIC(6,1) NOT NULL DEFAULT 0,
  gordura_g NUMERIC(6,1) NOT NULL DEFAULT 0,
  fibra_g NUMERIC(6,1) NOT NULL DEFAULT 0,
  substituicoes JSONB NOT NULL DEFAULT '[]'::jsonb,
  ordem INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =========================================================
-- ÍNDICES DE PERFORMANCE
-- =========================================================
CREATE INDEX IF NOT EXISTS idx_pacientes_nutricionista ON public.pacientes(nutricionista_id, status);
CREATE INDEX IF NOT EXISTS idx_pacientes_nome ON public.pacientes(nome);
CREATE INDEX IF NOT EXISTS idx_avaliacoes_paciente_data ON public.avaliacoes(paciente_id, data_avaliacao DESC);
CREATE INDEX IF NOT EXISTS idx_planos_paciente_status ON public.planos_alimentares(paciente_id, status);
CREATE INDEX IF NOT EXISTS idx_refeicoes_plano_ordem ON public.refeicoes(plano_id, ordem);
CREATE INDEX IF NOT EXISTS idx_refeicao_itens_refeicao_ordem ON public.refeicao_itens(refeicao_id, ordem);

-- =========================================================
-- TRIGGERS UPDATED_AT
-- =========================================================
DROP TRIGGER IF EXISTS trg_perfil_updated_at ON public.perfil_nutricionista;
CREATE TRIGGER trg_perfil_updated_at
  BEFORE UPDATE ON public.perfil_nutricionista
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_pacientes_updated_at ON public.pacientes;
CREATE TRIGGER trg_pacientes_updated_at
  BEFORE UPDATE ON public.pacientes
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_planos_updated_at ON public.planos_alimentares;
CREATE TRIGGER trg_planos_updated_at
  BEFORE UPDATE ON public.planos_alimentares
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- =========================================================
-- ROW LEVEL SECURITY (RLS)
-- =========================================================
ALTER TABLE public.perfil_nutricionista ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pacientes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.avaliacoes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.planos_alimentares ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.refeicoes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.refeicao_itens ENABLE ROW LEVEL SECURITY;

-- Perfil: dona do registro
CREATE POLICY "nutri_gerencia_proprio_perfil" ON public.perfil_nutricionista
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Pacientes: dona do paciente
CREATE POLICY "nutri_gerencia_proprios_pacientes" ON public.pacientes
  FOR ALL USING (auth.uid() = nutricionista_id) WITH CHECK (auth.uid() = nutricionista_id);

-- Avaliações: via posse do paciente
CREATE POLICY "nutri_gerencia_avaliacoes_dos_pacientes" ON public.avaliacoes
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.pacientes p
      WHERE p.id = avaliacoes.paciente_id AND p.nutricionista_id = auth.uid()
    )
  ) WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.pacientes p
      WHERE p.id = avaliacoes.paciente_id AND p.nutricionista_id = auth.uid()
    )
  );

-- Planos alimentares: via posse do paciente
CREATE POLICY "nutri_gerencia_planos_dos_pacientes" ON public.planos_alimentares
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.pacientes p
      WHERE p.id = planos_alimentares.paciente_id AND p.nutricionista_id = auth.uid()
    )
  ) WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.pacientes p
      WHERE p.id = planos_alimentares.paciente_id AND p.nutricionista_id = auth.uid()
    )
  );

-- Refeições: via posse do plano -> paciente
CREATE POLICY "nutri_gerencia_refeicoes" ON public.refeicoes
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.planos_alimentares pl
      JOIN public.pacientes p ON p.id = pl.paciente_id
      WHERE pl.id = refeicoes.plano_id AND p.nutricionista_id = auth.uid()
    )
  ) WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.planos_alimentares pl
      JOIN public.pacientes p ON p.id = pl.paciente_id
      WHERE pl.id = refeicoes.plano_id AND p.nutricionista_id = auth.uid()
    )
  );

-- Itens da refeição: via posse da refeição -> plano -> paciente
CREATE POLICY "nutri_gerencia_refeicao_itens" ON public.refeicao_itens
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.refeicoes r
      JOIN public.planos_alimentares pl ON pl.id = r.plano_id
      JOIN public.pacientes p ON p.id = pl.paciente_id
      WHERE r.id = refeicao_itens.refeicao_id AND p.nutricionista_id = auth.uid()
    )
  ) WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.refeicoes r
      JOIN public.planos_alimentares pl ON pl.id = r.plano_id
      JOIN public.pacientes p ON p.id = pl.paciente_id
      WHERE r.id = refeicao_itens.refeicao_id AND p.nutricionista_id = auth.uid()
    )
  );
```

---

## 6. Regras de Cálculo Nutricional (`src/lib/nutrition/calculations.ts`)

Todas as funções de cálculo devem ser puras, determinísticas e tipadas em TypeScript strict.

### 6.1 Idade Exata
Calculada a partir de `data_nascimento` em relação à `data_avaliacao` (padrão: data atual), considerando se o aniversário já ocorreu no ano corrente.

### 6.2 IMC e Classificação (OMS)
- Fórmula: `imc = Number((peso_kg / Math.pow(altura_cm / 100, 2)).toFixed(1))`
- Classificação:
  - `< 18.5`: `"Baixo peso"`
  - `18.5 – 24.9`: `"Eutrofia (Peso adequado)"`
  - `25.0 – 29.9`: `"Sobrepeso"`
  - `30.0 – 34.9`: `"Obesidade Grau I"`
  - `35.0 – 39.9`: `"Obesidade Grau II"`
  - `>= 40.0`: `"Obesidade Grau III"`

### 6.3 Taxa Metabólica Basal (TMB)
Ambas as fórmulas devem ser suportadas e calculáveis simultaneamente para comparação clínica:

1. **Mifflin-St Jeor (1990) — Padrão Clínico (`mifflin_st_jeor`):**
   - Masculino: `TMB = (10 * peso_kg) + (6.25 * altura_cm) - (5 * idade) + 5`
   - Feminino: `TMB = (10 * peso_kg) + (6.25 * altura_cm) - (5 * idade) - 161`

2. **Harris-Benedict Revisada (Roza & Shizgal, 1984) (`harris_benedict`):**
   - Masculino: `TMB = 88.362 + (13.397 * peso_kg) + (4.799 * altura_cm) - (5.677 * idade)`
   - Feminino: `TMB = 447.593 + (9.247 * peso_kg) + (3.098 * altura_cm) - (4.330 * idade)`

Resultado arredondado para inteiro (`Math.round(tmb)`).

### 6.4 Fator de Atividade Física (FA) e GET

| `nivel_atividade` | Fator (FA) | Descrição |
| :--- | :---: | :--- |
| `sedentario` | `1.200` | Pouco ou nenhum exercício físico |
| `leve` | `1.375` | Exercício leve 1 a 3 dias/semana |
| `moderado` | `1.550` | Exercício moderado 3 a 5 dias/semana |
| `intenso` | `1.725` | Exercício intenso 6 a 7 dias/semana |
| `muito_intenso` | `1.900` | Treino intenso diário (2x/dia) ou atleta |

- Fórmula: `GET = Math.round(TMB * FA)`

### 6.5 Meta Calórica por Objetivo e Piso de Segurança
Se `ajuste_calorico_kcal` não for informado manualmente, aplica-se o ajuste padrão por objetivo:

| `objetivo` | Ajuste Padrão | Observação Clínica |
| :--- | :---: | :--- |
| `emagrecimento` | `-Math.min(500, Math.round(GET * 0.20))` | Déficit moderado sustentável (máx. 20% ou 500 kcal) |
| `hipertrofia` | `+300 kcal` | Superávit controlado para ganho de massa magra |
| `manutencao` | `0 kcal` | Equilíbrio energético |
| `reeducacao_alimentar` | `-200 kcal` | Déficit leve focado em qualidade alimentar |
| `performance` | `+250 kcal` | Suporte energético para alto rendimento |

- **Piso de segurança clínico (quando sem sobrescrita explícita):** mínimo `1200 kcal` para `feminino` e `1500 kcal` para `masculino`.

### 6.6 Distribuição de Macronutrientes (Fatores Atwater)
Constantes energéticas: **Proteína = `4 kcal/g`**, **Carboidrato = `4 kcal/g`**, **Gordura = `9 kcal/g`**.

- **Modo Padrão Clínico (`g/kg` de peso corporal + carboidrato residual):**

| `objetivo` | Proteína (g/kg) | Gordura (g/kg) | Fallback Percentual (P / C / G) |
| :--- | :---: | :---: | :---: |
| `emagrecimento` | `2.0` | `0.8` | `30% / 40% / 30%` |
| `hipertrofia` | `2.0` | `0.9` | `25% / 50% / 25%` |
| `manutencao` | `1.6` | `0.9` | `25% / 45% / 30%` |
| `reeducacao_alimentar` | `1.6` | `0.8` | `25% / 48% / 27%` |
| `performance` | `1.8` | `0.8` | `22% / 55% / 23%` |

- **Regra de proteção:**
  - `proteina_g = round1(peso_kg * prot_g_kg)`
  - `gordura_g = round1(Math.max(peso_kg * gord_g_kg, (meta_kcal * 0.20) / 9))` (mínimo 20% das kcal em gorduras para saúde hormonal)
  - `kcal_restantes = meta_kcal - (proteina_g * 4) - (gordura_g * 9)`
  - Se `kcal_restantes < meta_kcal * 0.20` (ex.: pacientes com IMC muito alto em déficit), aplica-se automaticamente o **Fallback Percentual** do objetivo.
  - Caso contrário: `carboidrato_g = round1(kcal_restantes / 4)`.
- **Modo Percentual Customizado (opcional):** aceita `{ pctProteina, pctCarboidrato, pctGordura }` somando `100%`.

### 6.7 Fibras e Hidratação
- **Fibra:** `Math.max(25, Math.round((meta_calorica_kcal / 1000) * 14))` g/dia (diretriz 14 g / 1000 kcal).
- **Água:** `Math.round((peso_kg * 35) / 50) * 50` ml/dia (35 ml/kg arredondado de 50 em 50 ml).

### 6.8 Cálculo Proporcional de Itens da Tabela TACO e Totais do Plano
- Valores TACO são sempre por `100 g`:
  - `fator = quantidade_g / 100`
  - `calorias_kcal = round1(taco.energy_kcal * fator)`
  - `proteina_g = round1(taco.protein_g * fator)`
  - `carboidrato_g = round1(taco.carbohydrate_g * fator)`
  - `gordura_g = round1(taco.lipid_g * fator)`
  - `fibra_g = round1(taco.fiber_g * fator)`
- Sanitização TACO: strings `"NA"`, `"Tr"`, `"*"`, `""`, `null` ou `undefined` devem ser convertidas para `0`.
- **Indicadores de Aderência no Montador (`percentual = total / meta * 100`):**
  - `95% – 105%`: **Verde (`ideal`)**
  - `85% – 94.9%` ou `105.1% – 115%`: **Âmbar (`atencao`)**
  - `< 85%` ou `> 115%`: **Vermelho (`fora_meta`)**

---

## 7. Integração com API da Tabela TACO (`src/lib/taco/client.ts`)

### Modelo Unificado `TacoFood`
```ts
export interface TacoFood {
  id: string;
  nome: string;
  categoria: string;
  energia_kcal: number;
  proteina_g: number;
  carboidrato_g: number;
  gordura_g: number;
  fibra_g: number;
  medida_caseira_padrao?: string;
  gramas_medida_padrao?: number;
}
```

### Fluxo de Busca
1. Normalizar o termo de busca (lowercase + remoção de diacríticos via `.normalize("NFD").replace(/[\u0300-\u036f]/g, "")`).
2. Se `process.env.TACO_API_URL` estiver definido, consultar com `AbortSignal.timeout(3000)` e cache em memória de 1 hora; mapear os campos da resposta TACO sanitizando `"NA"`/`"Tr"`.
3. Caso a API externa falhe, dê timeout ou não esteja configurada, filtrar instantaneamente o arquivo `src/data/taco-fallback.json` (≥ 80 alimentos essenciais divididos por categorias: Cereais e derivados, Carnes e ovos, Laticínios, Leguminosas, Frutas, Verduras e legumes, Gorduras e oleaginosas, Pães e tubérculos).
4. Expor via `GET /api/taco?q=<termo>&categoria=<cat>&limit=25` e `GET /api/taco/[id]`.

---

## 8. Integração com Groq API (`src/lib/ai/groq.ts`)

- **SDK:** `groq-sdk` (`new Groq({ apiKey: process.env.GROQ_API_KEY })`).
- **Modelo padrão:** `process.env.GROQ_MODEL || "llama-3.3-70b-versatile"`, com `temperature: 0.35` e `response_format: { type: "json_object" }`.
- **Validação estrita:** toda saída da IA é validada com `zod` antes de ser devolvida ao cliente.

### Endpoint 1: `POST /api/ia/sugerir-plano`
- **Entrada:** perfil do paciente (sexo, idade, objetivo, restrições, alergias, preferências), metas (`meta_calorica_kcal`, `meta_proteina_g`, `meta_carboidrato_g`, `meta_gordura_g`), número de refeições (padrão 5: Café da Manhã, Lanche da Manhã, Almoço, Lanche da Tarde, Jantar) e lista resumida de alimentos TACO disponíveis.
- **Saída validada (Zod):**
  ```ts
  {
    orientacoes_gerais: string;
    refeicoes: Array<{
      nome: string;
      horario: string;
      observacoes?: string;
      itens: Array<{
        taco_id: string | null;
        alimento_nome: string;
        quantidade_g: number;
        medida_caseira: string;
      }>;
    }>;
  }
  ```
- **Pós-processamento obrigatório:** o backend faz o match de cada item retornado contra o catálogo TACO (por `taco_id` ou similaridade de nome) e **recalcula calorias e macros deterministicamente** usando `calculations.ts` (nunca confiar em contas aritméticas da LLM).

### Endpoint 2: `POST /api/ia/substituir-alimento`
- **Entrada:** item atual (`alimento_nome`, `quantidade_g`, `calorias_kcal`, `proteina_g`, `carboidrato_g`, `gordura_g`), restrições/alergias do paciente.
- **Saída validada (Zod):** 3 substituições equivalentes em calorias e macronutriente predominante, com `alimento_nome`, `quantidade_g`, `medida_caseira` e `motivo_equivalencia`, recalculadas via TACO sempre que houver correspondência.

---

## 9. Contratos de Rotas da Aplicação

### 9.1 Páginas (App Router)
| Rota | Acesso | Função |
| :--- | :--- | :--- |
| `/login` | Público | Login por e-mail/senha via Supabase Auth (`@nutri.sabrinasander`) |
| `/dashboard` | Autenticado | KPIs gerais, pacientes recentes, planos ativos e atalhos rápidos |
| `/pacientes` | Autenticado | Lista pesquisável/filtrável de pacientes com última meta calórica |
| `/pacientes/novo` | Autenticado | Formulário de novo paciente + primeira avaliação com cálculo ao vivo |
| `/pacientes/[id]` | Autenticado | Prontuário completo, evolução antropométrica, nova avaliação e planos |
| `/pacientes/[id]/editar` | Autenticado | Edição de dados cadastrais, restrições e alergias |
| `/calculadora` | Autenticado | Calculadora clínica comparativa Mifflin-St Jeor vs. Harris-Benedict |
| `/planos` | Autenticado | Listagem de planos alimentares filtráveis por paciente/status |
| `/planos/novo` | Autenticado | Seleção de paciente + avaliação base para inicializar um plano |
| `/planos/[id]` | Autenticado | Montador completo de plano alimentar (TACO + Groq IA + metas ao vivo) |
| `/planos/[id]/imprimir` | Autenticado | Layout limpo A4 otimizado para impressão/PDF do paciente |
| `/configuracoes` | Autenticado | Dados da profissional (Sabrina Sander, CRN, `@nutri.sabrinasander`, WhatsApp) |

### 9.2 API Route Handlers
| Método e Rota | Descrição |
| :--- | :--- |
| `GET /api/taco` | Busca alimentos TACO (`?q=`, `&categoria=`, `&limit=`) |
| `GET /api/taco/[id]` | Retorna alimento TACO específico por ID |
| `POST /api/calculos/nutricional` | Valida com Zod e retorna IMC, TMB (ambas), GET, meta kcal, macros, fibra e água |
| `GET / POST /api/pacientes` | Lista pacientes da nutricionista autenticada / cria paciente (+ avaliação inicial opcional) |
| `GET / PATCH / DELETE /api/pacientes/[id]` | Obtém prontuário completo / atualiza / exclui paciente |
| `GET / POST /api/pacientes/[id]/avaliacoes` | Lista histórico / registra nova avaliação recalculada |
| `GET / POST /api/planos` | Lista planos / cria novo plano a partir de paciente e avaliação |
| `GET / PATCH / DELETE /api/planos/[id]` | Lê plano com refeições+itens / salva transacionalmente plano+refeições+itens / remove |
| `POST /api/ia/sugerir-plano` | Gera sugestão estruturada de cardápio via Groq + recálculo TACO |
| `POST /api/ia/substituir-alimento` | Gera 3 substituições equivalentes via Groq |
| `GET / PATCH /api/perfil` | Lê e atualiza dados do `perfil_nutricionista` |

---

## 10. Exportação PDF & Compartilhamento WhatsApp (`src/lib/pdf/export-plan-pdf.ts`)

1. **Download de PDF A4 Direto (`exportMealPlanToPdf`):**
   - Biblioteca: `jspdf` + `jspdf-autotable`.
   - **Cabeçalho Institucional:** faixa verde-sálvia (`#2D6A4F`), nome **"Sabrina Sander — Nutricionista"**, handle **`@nutri.sabrinasander`**, CRN e data de emissão.
   - **Bloco do Paciente:** nome, objetivo, data de vigência e quadro-resumo das metas diárias (Calorias, Proteínas, Carboidratos, Gorduras, Fibras e Hidratação).
   - **Tabela por Refeição:** horário, nome da refeição, alimentos com quantidade (g) e medida caseira, substituições sugeridas e subtotal de macros da refeição (opcionalmente exibível via toggle "Ocultar calorias para o paciente" — padrão importante em nutrição comportamental!).
   - **Rodapé:** orientações gerais da nutricionista + numeração de páginas (`Página X de Y`) + assinatura `@nutri.sabrinasander`.
   - Nome do arquivo: `plano-alimentar-<slug-paciente>-<YYYY-MM-DD>.pdf`.
2. **Impressão Limpa (`/planos/[id]/imprimir`):**
   - Página dedicada com `@page { size: A4; margin: 14mm; }` e `window.print()` para fidelidade tipográfica máxima.
3. **Compartilhamento via WhatsApp (`buildWhatsAppShareUrl`):**
   - Gera resumo legível em texto com emojis discretos, horários das refeições, itens com medidas caseiras, meta de água e assinatura `Sabrina Sander | @nutri.sabrinasander`.
   - Abre `https://wa.me/<telefone_limpo>?text=<encodeURIComponent(mensagem)>` (ou copia para área de transferência se o paciente não tiver telefone cadastrado).

---

## 11. Design System (`@nutri.sabrinasander`)

- **Identidade Visual:** estética clínica contemporânea, leve, acolhedora e legível.
- **Paleta de Cores (Tailwind tokens em `globals.css`):**
  - Primária (Verde-Sálvia Profundo): `#2D6A4F` (`hover: #1B4332`)
  - Secundária / Destaque (Verde Botânico): `#52B788`
  - Superfície Suave (Mint Claro): `#EDF6F0`
  - Fundo da Aplicação: `#F8FAF9`
  - Cards / Superfícies: `#FFFFFF` com borda `#E5ECE8`
  - Texto Principal: `#112A1F` | Texto Secundário: `#52665D`
  - Semânticas: Sucesso `#16A34A`, Alerta `#D97706`, Erro `#DC2626`, IA/Groq `#0F766E`
- **Tipografia:** `Plus Jakarta Sans` (títulos e UI) via `next/font/google`, números com `tabular-nums` em tabelas nutricionais e KPIs.
- **Idioma:** 100% Português do Brasil (`pt-BR`), datas `DD/MM/AAAA`, decimais formatados com vírgula na UI.

---

## 12. Critérios de Aceitação & Gate de QA

Para cada tarefa movida para `## REVISAO_QA`, o agente QA validará:
1. `npx tsc --noEmit` passa com **0 erros** em modo `strict`.
2. `npm run build` conclui com sucesso sem quebrar por falta de `.env.local`.
3. Nenhuma chave de API ou credencial hardcoded no repositório.
4. Toda rota de API valida entrada com `zod` e trata erros retornando JSON padronizado `{ error: string }`.
5. Documentação de decisões relevantes registrada em `docs/DECISIONS.md` e handoff atualizado em `docs/HANDOFF.md`.
