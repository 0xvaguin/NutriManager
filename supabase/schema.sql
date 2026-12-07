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