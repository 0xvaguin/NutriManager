/**
 * Tipos do banco de dados Supabase — espelham 1:1 `supabase/schema.sql`.
 *
 * Estruturados no formato esperado pelo `@supabase/ssr`
 * (`Database['public']['Tables'][...]`), com Row / Insert / Update.
 */
import type {
  FormulaTmb,
  NivelAtividade,
  Objetivo,
  Sexo,
  StatusPaciente,
  StatusPlano,
} from './nutrition'

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

/** Substituição equivalente salva em `refeicao_itens.substituicoes`. */
export type SubstituicaoItem = {
  alimento_nome: string
  quantidade_g: number
  medida_caseira?: string
  motivo_equivalencia?: string
}

// =========================================================
// 1. PERFIL DA NUTRICIONISTA
// =========================================================
export type PerfilNutricionistaRow = {
  id: string
  user_id: string
  nome_completo: string
  instagram: string
  crn: string
  especialidade: string
  telefone_whatsapp: string | null
  email_contato: string | null
  formula_padrao: FormulaTmb
  created_at: string
  updated_at: string
}

export type PerfilNutricionistaInsert = {
  id?: string
  user_id: string
  nome_completo?: string
  instagram?: string
  crn?: string
  especialidade?: string
  telefone_whatsapp?: string | null
  email_contato?: string | null
  formula_padrao?: FormulaTmb
  created_at?: string
  updated_at?: string
}

export type PerfilNutricionistaUpdate = Partial<PerfilNutricionistaInsert>

// =========================================================
// 2. PACIENTES
// =========================================================
export type PacienteRow = {
  id: string
  nutricionista_id: string
  nome: string
  email: string | null
  telefone: string | null
  data_nascimento: string
  sexo: Sexo
  objetivo: Objetivo
  nivel_atividade: NivelAtividade
  restricoes_alimentares: string[]
  alergias: string[]
  preferencias: string | null
  observacoes_clinicas: string | null
  status: StatusPaciente
  created_at: string
  updated_at: string
}

export type PacienteInsert = {
  id?: string
  nutricionista_id: string
  nome: string
  email?: string | null
  telefone?: string | null
  data_nascimento: string
  sexo: Sexo
  objetivo?: Objetivo
  nivel_atividade?: NivelAtividade
  restricoes_alimentares?: string[]
  alergias?: string[]
  preferencias?: string | null
  observacoes_clinicas?: string | null
  status?: StatusPaciente
  created_at?: string
  updated_at?: string
}

export type PacienteUpdate = Partial<PacienteInsert>

// =========================================================
// 3. AVALIAÇÕES ANTROPOMÉTRICAS
// =========================================================
export type AvaliacaoRow = {
  id: string
  paciente_id: string
  data_avaliacao: string
  peso_kg: number
  altura_cm: number
  circunferencia_cintura_cm: number | null
  circunferencia_quadril_cm: number | null
  percentual_gordura: number | null
  formula_tmb: FormulaTmb
  fator_atividade: number
  ajuste_calorico_kcal: number
  imc: number
  classificacao_imc: string
  tmb_kcal: number
  get_kcal: number
  meta_calorica_kcal: number
  meta_proteina_g: number
  meta_carboidrato_g: number
  meta_gordura_g: number
  meta_fibra_g: number
  meta_agua_ml: number
  observacoes: string | null
  created_at: string
}

export type AvaliacaoInsert = {
  id?: string
  paciente_id: string
  data_avaliacao?: string
  peso_kg: number
  altura_cm: number
  circunferencia_cintura_cm?: number | null
  circunferencia_quadril_cm?: number | null
  percentual_gordura?: number | null
  formula_tmb?: FormulaTmb
  fator_atividade?: number
  ajuste_calorico_kcal?: number
  imc: number
  classificacao_imc: string
  tmb_kcal: number
  get_kcal: number
  meta_calorica_kcal: number
  meta_proteina_g: number
  meta_carboidrato_g: number
  meta_gordura_g: number
  meta_fibra_g?: number
  meta_agua_ml?: number
  observacoes?: string | null
  created_at?: string
}

export type AvaliacaoUpdate = Partial<AvaliacaoInsert>

// =========================================================
// 4. PLANOS ALIMENTARES
// =========================================================
export type PlanoAlimentarRow = {
  id: string
  paciente_id: string
  avaliacao_id: string | null
  titulo: string
  descricao: string | null
  status: StatusPlano
  data_inicio: string | null
  data_fim: string | null
  meta_calorica_kcal: number
  meta_proteina_g: number
  meta_carboidrato_g: number
  meta_gordura_g: number
  meta_fibra_g: number
  total_calorias_kcal: number
  total_proteina_g: number
  total_carboidrato_g: number
  total_gordura_g: number
  total_fibra_g: number
  orientacoes_gerais: string | null
  gerado_por_ia: boolean
  created_at: string
  updated_at: string
}

export type PlanoAlimentarInsert = {
  id?: string
  paciente_id: string
  avaliacao_id?: string | null
  titulo: string
  descricao?: string | null
  status?: StatusPlano
  data_inicio?: string | null
  data_fim?: string | null
  meta_calorica_kcal: number
  meta_proteina_g: number
  meta_carboidrato_g: number
  meta_gordura_g: number
  meta_fibra_g?: number
  total_calorias_kcal?: number
  total_proteina_g?: number
  total_carboidrato_g?: number
  total_gordura_g?: number
  total_fibra_g?: number
  orientacoes_gerais?: string | null
  gerado_por_ia?: boolean
  created_at?: string
  updated_at?: string
}

export type PlanoAlimentarUpdate = Partial<PlanoAlimentarInsert>

// =========================================================
// 5. REFEIÇÕES
// =========================================================
export type RefeicaoRow = {
  id: string
  plano_id: string
  nome: string
  horario: string
  ordem: number
  observacoes: string | null
  created_at: string
}

export type RefeicaoInsert = {
  id?: string
  plano_id: string
  nome: string
  horario?: string
  ordem?: number
  observacoes?: string | null
  created_at?: string
}

export type RefeicaoUpdate = Partial<RefeicaoInsert>

// =========================================================
// 6. ITENS DAS REFEIÇÕES (BASE TACO)
// =========================================================
export type RefeicaoItemRow = {
  id: string
  refeicao_id: string
  taco_id: string | null
  alimento_nome: string
  categoria_taco: string | null
  quantidade_g: number
  medida_caseira: string | null
  calorias_kcal: number
  proteina_g: number
  carboidrato_g: number
  gordura_g: number
  fibra_g: number
  substituicoes: SubstituicaoItem[]
  ordem: number
  created_at: string
}

export type RefeicaoItemInsert = {
  id?: string
  refeicao_id: string
  taco_id?: string | null
  alimento_nome: string
  categoria_taco?: string | null
  quantidade_g: number
  medida_caseira?: string | null
  calorias_kcal?: number
  proteina_g?: number
  carboidrato_g?: number
  gordura_g?: number
  fibra_g?: number
  substituicoes?: SubstituicaoItem[]
  ordem?: number
  created_at?: string
}

export type RefeicaoItemUpdate = Partial<RefeicaoItemInsert>

// =========================================================
// BANCO DE DADOS
// =========================================================
export type Database = {
  public: {
    Tables: {
      perfil_nutricionista: {
        Row: PerfilNutricionistaRow
        Insert: PerfilNutricionistaInsert
        Update: PerfilNutricionistaUpdate
        Relationships: []
      }
      pacientes: {
        Row: PacienteRow
        Insert: PacienteInsert
        Update: PacienteUpdate
        Relationships: []
      }
      avaliacoes: {
        Row: AvaliacaoRow
        Insert: AvaliacaoInsert
        Update: AvaliacaoUpdate
        Relationships: []
      }
      planos_alimentares: {
        Row: PlanoAlimentarRow
        Insert: PlanoAlimentarInsert
        Update: PlanoAlimentarUpdate
        Relationships: []
      }
      refeicoes: {
        Row: RefeicaoRow
        Insert: RefeicaoInsert
        Update: RefeicaoUpdate
        Relationships: []
      }
      refeicao_itens: {
        Row: RefeicaoItemRow
        Insert: RefeicaoItemInsert
        Update: RefeicaoItemUpdate
        Relationships: []
      }
    }
    Views: { [_ in never]: never }
    Functions: { [_ in never]: never }
    Enums: { [_ in never]: never }
    CompositeTypes: { [_ in never]: never }
  }
}

export type Tables<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Row']

export type TablesInsert<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Insert']

export type TablesUpdate<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Update']

/** Alias de leitura usados amplamente pela aplicação. */
export type PerfilNutricionista = PerfilNutricionistaRow
export type Paciente = PacienteRow
export type Avaliacao = AvaliacaoRow
export type PlanoAlimentar = PlanoAlimentarRow
export type Refeicao = RefeicaoRow
export type RefeicaoItem = RefeicaoItemRow
