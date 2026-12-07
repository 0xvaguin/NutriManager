/**
 * Tipos de domínio nutricional da plataforma @nutri.sabrinasander.
 *
 * Estes tipos são compartilhados entre o motor de cálculo, a camada TACO,
 * as rotas de API, o assistente de IA e os componentes de UI.
 */

/** Sexo biológico utilizado nas fórmulas de TMB. */
export type Sexo = 'masculino' | 'feminino'

/** Objetivo clínico do paciente. */
export type Objetivo =
  | 'emagrecimento'
  | 'hipertrofia'
  | 'manutencao'
  | 'reeducacao_alimentar'
  | 'performance'

/** Nível de atividade física (define o fator FA do GET). */
export type NivelAtividade =
  | 'sedentario'
  | 'leve'
  | 'moderado'
  | 'intenso'
  | 'muito_intenso'

/** Fórmula de Taxa Metabólica Basal suportada. */
export type FormulaTmb = 'mifflin_st_jeor' | 'harris_benedict'

/** Status cadastral do paciente. */
export type StatusPaciente = 'ativo' | 'inativo'

/** Status do plano alimentar. */
export type StatusPlano = 'rascunho' | 'ativo' | 'arquivado'

/** Classificação de aderência de um macro em relação à meta. */
export type AderenciaStatus = 'ideal' | 'atencao' | 'fora_meta'

/**
 * Modelo unificado de alimento da Tabela TACO 4ª edição (NEPA/UNICAMP).
 * Todos os valores nutricionais são sempre por 100 g.
 */
export interface TacoFood {
  id: string
  nome: string
  categoria: string
  energia_kcal: number
  proteina_g: number
  carboidrato_g: number
  gordura_g: number
  fibra_g: number
  medida_caseira_padrao?: string
  gramas_medida_padrao?: number
}

/** Metas diárias calculadas para um paciente. */
export interface MacroTargets {
  meta_calorica_kcal: number
  meta_proteina_g: number
  meta_carboidrato_g: number
  meta_gordura_g: number
  meta_fibra_g: number
  meta_agua_ml: number
}

/** Entrada do motor de cálculo nutricional. */
export interface CalculoNutricionalInput {
  peso_kg: number
  altura_cm: number
  idade: number
  sexo: Sexo
  objetivo: Objetivo
  nivel_atividade: NivelAtividade
  formula?: FormulaTmb
  ajuste_calorico_kcal?: number
  percentual_macros?: {
    proteina: number
    carboidrato: number
    gordura: number
  }
}

/** Resultado completo do motor de cálculo nutricional. */
export interface NutritionalCalculation extends MacroTargets {
  imc: number
  classificacao_imc: string
  tmb_mifflin: number
  tmb_harris: number
  tmb: number
  get_kcal: number
  fator_atividade: number
  formula_utilizada: FormulaTmb
}

/** Valores proporcionais calculados de um item do plano. */
export interface MealPlanItem {
  taco_id?: string
  alimento_nome: string
  categoria_taco?: string
  quantidade_g: number
  medida_caseira?: string
  calorias_kcal: number
  proteina_g: number
  carboidrato_g: number
  gordura_g: number
  fibra_g: number
}

/** Refeição dentro de um plano alimentar. */
export interface MealPlanRefeicao {
  id?: string
  nome: string
  horario: string
  ordem?: number
  observacoes?: string
  itens: MealPlanItem[]
}

/** Plano alimentar completo com totais e metas. */
export interface MealPlanResponse {
  id?: string
  titulo: string
  descricao?: string
  status?: StatusPlano
  refeicoes: MealPlanRefeicao[]
  total_calorias_kcal: number
  total_proteina_g: number
  total_carboidrato_g: number
  total_gordura_g: number
  total_fibra_g: number
  meta_calorica_kcal: number
  meta_proteina_g: number
  meta_carboidrato_g: number
  meta_gordura_g: number
  meta_fibra_g: number
}

/** Saída estruturada e validada do endpoint de sugestão de plano via Groq. */
export interface AiMealPlanSuggestion {
  orientacoes_gerais: string
  refeicoes: Array<{
    nome: string
    horario: string
    observacoes?: string
    itens: Array<{
      taco_id: string | null
      alimento_nome: string
      quantidade_g: number
      medida_caseira: string
    }>
  }>
}

/** Saída estruturada e validada do endpoint de substituições via Groq. */
export interface AiMealReplacement {
  alimento_original: {
    nome: string
    quantidade_g: number
    calorias_kcal: number
    proteina_g: number
    carboidrato_g: number
    gordura_g: number
  }
  substituicoes: Array<{
    alimento_nome: string
    quantidade_g: number
    medida_caseira: string
    motivo_equivalencia: string
  }>
}

/** Índice de aderência calculado para um nutriente do plano. */
export interface AderenciaIndicador {
  atual: number
  meta: number
  percentual: number
  status: AderenciaStatus
}
