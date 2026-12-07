-- =========================================================
-- schema.sql — SaaS Nutricional @nutri.sabrinasander
-- DDL completo: extensões, tabelas, índices, triggers e RLS.
-- Idempotente: pode ser executado novamente sem erros.
-- =========================================================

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
DROP POLICY IF EXISTS "nutri_gerencia_proprio_perfil" ON public.perfil_nutricionista;
CREATE POLICY "nutri_gerencia_proprio_perfil" ON public.perfil_nutricionista
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Pacientes: dona do paciente
DROP POLICY IF EXISTS "nutri_gerencia_proprios_pacientes" ON public.pacientes;
CREATE POLICY "nutri_gerencia_proprios_pacientes" ON public.pacientes
  FOR ALL USING (auth.uid() = nutricionista_id) WITH CHECK (auth.uid() = nutricionista_id);

-- Avaliações: via posse do paciente
DROP POLICY IF EXISTS "nutri_gerencia_avaliacoes_dos_pacientes" ON public.avaliacoes;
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
DROP POLICY IF EXISTS "nutri_gerencia_planos_dos_pacientes" ON public.planos_alimentares;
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
DROP POLICY IF EXISTS "nutri_gerencia_refeicoes" ON public.refeicoes;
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
DROP POLICY IF EXISTS "nutri_gerencia_refeicao_itens" ON public.refeicao_itens;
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
