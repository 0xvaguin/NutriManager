import {
  calcularNutricao,
  type ResultadoNutricionalDetalhado,
} from '@/lib/nutrition/calculations'
import { calculateAge, todayISO } from '@/lib/utils'
import type { AvaliacaoInsert } from '@/types/database'
import type { FormulaTmb, NivelAtividade, Objetivo, Sexo } from '@/types/nutrition'
import type { AvaliacaoInput } from './schemas'

/**
 * Dados mínimos do paciente necessários para recalcular uma avaliação.
 * Compartilhado entre o servidor (Route Handlers) e o cliente (preview ao vivo).
 */
export interface ContextoPacienteCalculo {
  data_nascimento: string
  sexo: Sexo
  objetivo: Objetivo
  nivel_atividade: NivelAtividade
}

export interface ResultadoCalculoAvaliacao {
  idade: number
  data_avaliacao: string
  formula: FormulaTmb
  resultado: ResultadoNutricionalDetalhado
  /** Campos prontos para inserir em `avaliacoes` (sem `paciente_id`). */
  dados: Omit<AvaliacaoInsert, 'paciente_id'>
}

/**
 * Calcula deterministicamente uma avaliação antropométrica a partir dos dados
 * do paciente e dos valores medidos. Nunca confia em valores calculados pelo
 * cliente: a mesma função roda no servidor antes de persistir.
 */
export function calcularAvaliacaoPaciente(
  contexto: ContextoPacienteCalculo,
  input: AvaliacaoInput,
): ResultadoCalculoAvaliacao {
  const dataAvaliacao = input.data_avaliacao ?? todayISO()
  const idade = calculateAge(contexto.data_nascimento, dataAvaliacao)
  const formula: FormulaTmb = input.formula_tmb ?? 'mifflin_st_jeor'

  const resultado = calcularNutricao({
    peso_kg: input.peso_kg,
    altura_cm: input.altura_cm,
    idade,
    sexo: contexto.sexo,
    objetivo: contexto.objetivo,
    nivel_atividade: contexto.nivel_atividade,
    formula,
    ajuste_calorico_kcal: input.ajuste_calorico_kcal,
  })

  return {
    idade,
    data_avaliacao: dataAvaliacao,
    formula,
    resultado,
    dados: {
      data_avaliacao: dataAvaliacao,
      peso_kg: input.peso_kg,
      altura_cm: input.altura_cm,
      circunferencia_cintura_cm: input.circunferencia_cintura_cm ?? null,
      circunferencia_quadril_cm: input.circunferencia_quadril_cm ?? null,
      percentual_gordura: input.percentual_gordura ?? null,
      formula_tmb: formula,
      fator_atividade: resultado.fator_atividade,
      ajuste_calorico_kcal: resultado.ajuste_aplicado_kcal,
      imc: resultado.imc,
      classificacao_imc: resultado.classificacao_imc,
      tmb_kcal: resultado.tmb,
      get_kcal: resultado.get_kcal,
      meta_calorica_kcal: resultado.meta_calorica_kcal,
      meta_proteina_g: resultado.meta_proteina_g,
      meta_carboidrato_g: resultado.meta_carboidrato_g,
      meta_gordura_g: resultado.meta_gordura_g,
      meta_fibra_g: resultado.meta_fibra_g,
      meta_agua_ml: resultado.meta_agua_ml,
      observacoes: input.observacoes ?? null,
    },
  }
}
