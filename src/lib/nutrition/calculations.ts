/**
 * Motor de cálculo nutricional clínico — @nutri.sabrinasander.
 *
 * Todas as funções são puras, determinísticas e seguras para uso tanto no
 * servidor (Route Handlers) quanto no cliente (calculadora interativa).
 *
 * Referências: OMS (IMC), Mifflin-St Jeor (1990), Harris-Benedict revisada
 * (Roza & Shizgal, 1984), fatores de atividade física e fatores de Atwater.
 */

import type {
  AderenciaIndicador,
  AderenciaStatus,
  CalculoNutricionalInput,
  FormulaTmb,
  MacroTargets,
  NivelAtividade,
  NutritionalCalculation,
  Objetivo,
  Sexo,
  TacoFood,
} from '@/types/nutrition'

/* =========================================================
   CONSTANTES CLÍNICAS
   ========================================================= */

/** Fatores energéticos de Atwater (kcal por grama). */
export const ATWATER = {
  proteina: 4,
  carboidrato: 4,
  gordura: 9,
} as const

/** Fatores de atividade física aplicados ao GET. */
export const FATORES_ATIVIDADE: Record<
  NivelAtividade,
  { fator: number; descricao: string }
> = {
  sedentario: { fator: 1.2, descricao: 'Pouco ou nenhum exercício físico' },
  leve: { fator: 1.375, descricao: 'Exercício leve 1 a 3 dias/semana' },
  moderado: { fator: 1.55, descricao: 'Exercício moderado 3 a 5 dias/semana' },
  intenso: { fator: 1.725, descricao: 'Exercício intenso 6 a 7 dias/semana' },
  muito_intenso: {
    fator: 1.9,
    descricao: 'Treino intenso diário (2x/dia) ou atleta',
  },
}

/** Piso calórico clínico de segurança (quando não há ajuste manual). */
export const PISO_CALORICO_KCAL: Record<Sexo, number> = {
  feminino: 1200,
  masculino: 1500,
}

/** Regras de macronutrientes por objetivo (modo g/kg + fallback percentual). */
export const MACROS_POR_OBJETIVO: Record<
  Objetivo,
  {
    proteina_g_kg: number
    gordura_g_kg: number
    fallback: { proteina: number; carboidrato: number; gordura: number }
  }
> = {
  emagrecimento: {
    proteina_g_kg: 2.0,
    gordura_g_kg: 0.8,
    fallback: { proteina: 30, carboidrato: 40, gordura: 30 },
  },
  hipertrofia: {
    proteina_g_kg: 2.0,
    gordura_g_kg: 0.9,
    fallback: { proteina: 25, carboidrato: 50, gordura: 25 },
  },
  manutencao: {
    proteina_g_kg: 1.6,
    gordura_g_kg: 0.9,
    fallback: { proteina: 25, carboidrato: 45, gordura: 30 },
  },
  reeducacao_alimentar: {
    proteina_g_kg: 1.6,
    gordura_g_kg: 0.8,
    fallback: { proteina: 25, carboidrato: 48, gordura: 27 },
  },
  performance: {
    proteina_g_kg: 1.8,
    gordura_g_kg: 0.8,
    fallback: { proteina: 22, carboidrato: 55, gordura: 23 },
  },
}

/** Ajuste calórico padrão por objetivo. `emagrecimento` depende do GET. */
export function calcularAjustePadrao(objetivo: Objetivo, getKcal: number): number {
  switch (objetivo) {
    case 'emagrecimento':
      return -Math.min(500, Math.round(getKcal * 0.2))
    case 'hipertrofia':
      return 300
    case 'manutencao':
      return 0
    case 'reeducacao_alimentar':
      return -200
    case 'performance':
      return 250
  }
}

/* =========================================================
   HELPERS
   ========================================================= */

/** Arredonda para 1 casa decimal. */
export function round1(value: number): number {
  return Math.round((value + Number.EPSILON) * 10) / 10
}

/**
 * Sanitiza valores numéricos vindos da Tabela TACO.
 * Strings como "NA", "Tr", "*", "" e null/undefined viram `0`.
 */
export function sanitizeTacoNumber(value: unknown): number {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : 0
  }

  if (typeof value !== 'string') {
    return 0
  }

  const trimmed = value.trim()
  if (!trimmed) return 0

  const normalized = trimmed.toLowerCase()
  if (['na', 'n/a', 'tr', 'trace', '*', '-', '--', 'nd'].includes(normalized)) {
    return 0
  }

  let normalizedNumber = trimmed

  if (trimmed.includes(',') && trimmed.includes('.')) {
    // "1.234,5" (pt-BR) vs. "1,234.5" (en-US)
    normalizedNumber =
      trimmed.lastIndexOf(',') > trimmed.lastIndexOf('.')
        ? trimmed.replace(/\./g, '').replace(',', '.')
        : trimmed.replace(/,/g, '')
  } else if (trimmed.includes(',')) {
    normalizedNumber = trimmed.replace(',', '.')
  }

  const numeric = Number(normalizedNumber)
  return Number.isFinite(numeric) ? numeric : 0
}

/* =========================================================
   IMC
   ========================================================= */

/** Classificação do IMC segundo a OMS. */
export function classificarImc(imc: number): string {
  if (!Number.isFinite(imc) || imc <= 0) return 'Sem classificação'
  if (imc < 18.5) return 'Baixo peso'
  if (imc < 25) return 'Eutrofia (Peso adequado)'
  if (imc < 30) return 'Sobrepeso'
  if (imc < 35) return 'Obesidade Grau I'
  if (imc < 40) return 'Obesidade Grau II'
  return 'Obesidade Grau III'
}

/** Calcula o IMC arredondado a 1 casa decimal. */
export function calcularImc(pesoKg: number, alturaCm: number): number {
  if (pesoKg <= 0 || alturaCm <= 0) return 0
  return Number((pesoKg / Math.pow(alturaCm / 100, 2)).toFixed(1))
}

/* =========================================================
   TMB E GET
   ========================================================= */

export interface DadosAntropometricos {
  peso_kg: number
  altura_cm: number
  idade: number
  sexo: Sexo
}

/** TMB pela equação de Mifflin-St Jeor (1990). */
export function calcularTmbMifflin({
  peso_kg,
  altura_cm,
  idade,
  sexo,
}: DadosAntropometricos): number {
  const base = 10 * peso_kg + 6.25 * altura_cm - 5 * idade
  return Math.round(sexo === 'masculino' ? base + 5 : base - 161)
}

/** TMB pela equação de Harris-Benedict revisada (Roza & Shizgal, 1984). */
export function calcularTmbHarrisBenedict({
  peso_kg,
  altura_cm,
  idade,
  sexo,
}: DadosAntropometricos): number {
  const tmb =
    sexo === 'masculino'
      ? 88.362 + 13.397 * peso_kg + 4.799 * altura_cm - 5.677 * idade
      : 447.593 + 9.247 * peso_kg + 3.098 * altura_cm - 4.33 * idade

  return Math.round(tmb)
}

/** Retorna o fator de atividade física do nível informado. */
export function obterFatorAtividade(nivel: NivelAtividade): number {
  return FATORES_ATIVIDADE[nivel]?.fator ?? FATORES_ATIVIDADE.moderado.fator
}

/** GET = TMB × fator de atividade física. */
export function calcularGet(tmb: number, nivel: NivelAtividade): number {
  return Math.round(tmb * obterFatorAtividade(nivel))
}

/* =========================================================
   META CALÓRICA
   ========================================================= */

export interface ResultadoMetaCalorica {
  meta_calorica_kcal: number
  ajuste_aplicado_kcal: number
  ajuste_manual: boolean
  piso_calorico_aplicado: boolean
}

/**
 * Calcula a meta calórica a partir do GET, do objetivo e de um eventual
 * ajuste manual. O piso clínico de segurança só é aplicado quando não há
 * sobrescrita explícita de calorias.
 */
export function calcularMetaCalorica(
  getKcal: number,
  objetivo: Objetivo,
  sexo: Sexo,
  ajusteCaloricoKcal?: number,
): ResultadoMetaCalorica {
  const ajusteManual =
    typeof ajusteCaloricoKcal === 'number' && Number.isFinite(ajusteCaloricoKcal)

  const ajuste = ajusteManual
    ? Math.round(ajusteCaloricoKcal)
    : calcularAjustePadrao(objetivo, getKcal)

  const semPiso = Math.round(getKcal + ajuste)
  const piso = PISO_CALORICO_KCAL[sexo] ?? 1200
  const pisoAplicado = !ajusteManual && semPiso < piso

  return {
    meta_calorica_kcal: pisoAplicado ? piso : semPiso,
    ajuste_aplicado_kcal: ajuste,
    ajuste_manual: ajusteManual,
    piso_calorico_aplicado: pisoAplicado,
  }
}

/* =========================================================
   MACRONUTRIENTES
   ========================================================= */

export interface PercentualMacros {
  proteina: number
  carboidrato: number
  gordura: number
}

export interface ResultadoMacros {
  meta_proteina_g: number
  meta_carboidrato_g: number
  meta_gordura_g: number
  metodo: 'g_kg' | 'percentual'
  fallback_percentual_aplicado: boolean
  percentual_proteina: number
  percentual_carboidrato: number
  percentual_gordura: number
  kcal_proteina: number
  kcal_carboidrato: number
  kcal_gordura: number
}

function distribuirPorPercentual(
  metaKcal: number,
  percentual: PercentualMacros,
): Omit<ResultadoMacros, 'metodo' | 'fallback_percentual_aplicado'> {
  const total = percentual.proteina + percentual.carboidrato + percentual.gordura
  const divisor = total > 0 ? total : 100

  const pctProteina = (percentual.proteina / divisor) * 100
  const pctCarboidrato = (percentual.carboidrato / divisor) * 100
  const pctGordura = (percentual.gordura / divisor) * 100

  const proteinaG = round1((metaKcal * pctProteina) / 100 / ATWATER.proteina)
  const carboidratoG = round1(
    (metaKcal * pctCarboidrato) / 100 / ATWATER.carboidrato,
  )
  const gorduraG = round1((metaKcal * pctGordura) / 100 / ATWATER.gordura)

  return {
    meta_proteina_g: proteinaG,
    meta_carboidrato_g: carboidratoG,
    meta_gordura_g: gorduraG,
    percentual_proteina: round1(pctProteina),
    percentual_carboidrato: round1(pctCarboidrato),
    percentual_gordura: round1(pctGordura),
    kcal_proteina: Math.round(proteinaG * ATWATER.proteina),
    kcal_carboidrato: Math.round(carboidratoG * ATWATER.carboidrato),
    kcal_gordura: Math.round(gorduraG * ATWATER.gordura),
  }
}

/**
 * Distribui os macronutrientes da meta calórica.
 *
 * - Sem percentual customizado: usa g/kg do objetivo, com gordura mínima de
 *   20% das calorias e fallback percentual quando o carboidrato residual fica
 *   abaixo de 20% da meta.
 * - Com percentual customizado: distribui diretamente pelos percentuais.
 */
export function calcularMacros({
  peso_kg,
  meta_calorica_kcal,
  objetivo,
  percentual_macros,
}: {
  peso_kg: number
  meta_calorica_kcal: number
  objetivo: Objetivo
  percentual_macros?: PercentualMacros
}): ResultadoMacros {
  if (!Number.isFinite(meta_calorica_kcal) || meta_calorica_kcal <= 0) {
    return {
      meta_proteina_g: 0,
      meta_carboidrato_g: 0,
      meta_gordura_g: 0,
      metodo: percentual_macros ? 'percentual' : 'g_kg',
      fallback_percentual_aplicado: false,
      percentual_proteina: 0,
      percentual_carboidrato: 0,
      percentual_gordura: 0,
      kcal_proteina: 0,
      kcal_carboidrato: 0,
      kcal_gordura: 0,
    }
  }

  if (percentual_macros) {
    return {
      ...distribuirPorPercentual(meta_calorica_kcal, percentual_macros),
      metodo: 'percentual',
      fallback_percentual_aplicado: false,
    }
  }

  const regra = MACROS_POR_OBJETIVO[objetivo] ?? MACROS_POR_OBJETIVO.manutencao

  const proteinaG = round1(peso_kg * regra.proteina_g_kg)
  const gorduraG = round1(
    Math.max(peso_kg * regra.gordura_g_kg, (meta_calorica_kcal * 0.2) / ATWATER.gordura),
  )

  const kcalRestantes =
    meta_calorica_kcal - proteinaG * ATWATER.proteina - gorduraG * ATWATER.gordura

  if (kcalRestantes < meta_calorica_kcal * 0.2) {
    return {
      ...distribuirPorPercentual(meta_calorica_kcal, regra.fallback),
      metodo: 'g_kg',
      fallback_percentual_aplicado: true,
    }
  }

  const carboidratoG = round1(kcalRestantes / ATWATER.carboidrato)
  const kcalProteina = Math.round(proteinaG * ATWATER.proteina)
  const kcalGordura = Math.round(gorduraG * ATWATER.gordura)
  const kcalCarboidrato = Math.round(carboidratoG * ATWATER.carboidrato)

  return {
    meta_proteina_g: proteinaG,
    meta_carboidrato_g: carboidratoG,
    meta_gordura_g: gorduraG,
    metodo: 'g_kg',
    fallback_percentual_aplicado: false,
    percentual_proteina: round1((kcalProteina / meta_calorica_kcal) * 100),
    percentual_carboidrato: round1((kcalCarboidrato / meta_calorica_kcal) * 100),
    percentual_gordura: round1((kcalGordura / meta_calorica_kcal) * 100),
    kcal_proteina: kcalProteina,
    kcal_carboidrato: kcalCarboidrato,
    kcal_gordura: kcalGordura,
  }
}

/* =========================================================
   FIBRA E HIDRATAÇÃO
   ========================================================= */

/** Meta de fibras: 14 g / 1000 kcal, com mínimo de 25 g/dia. */
export function calcularFibra(metaCaloricaKcal: number): number {
  return Math.max(25, Math.round((metaCaloricaKcal / 1000) * 14))
}

/** Meta de água: 35 ml/kg, arredondada de 50 em 50 ml. */
export function calcularAgua(pesoKg: number): number {
  return Math.round((pesoKg * 35) / 50) * 50
}

/* =========================================================
   MOTOR COMPLETO
   ========================================================= */

/** Resultado detalhado do motor, com diagnóstico do método aplicado. */
export interface ResultadoNutricionalDetalhado extends NutritionalCalculation {
  ajuste_aplicado_kcal: number
  ajuste_manual: boolean
  piso_calorico_aplicado: boolean
  metodo_macros: 'g_kg' | 'percentual'
  fallback_percentual_aplicado: boolean
  percentual_proteina: number
  percentual_carboidrato: number
  percentual_gordura: number
  kcal_proteina: number
  kcal_carboidrato: number
  kcal_gordura: number
}

/**
 * Executa o cálculo nutricional completo de um paciente.
 *
 * Retorna IMC/classificação, TMB pelas duas fórmulas, GET, meta calórica,
 * macronutrientes (g/kg ou percentual), fibras e hidratação.
 */
export function calcularNutricao(
  input: CalculoNutricionalInput,
): ResultadoNutricionalDetalhado {
  const {
    peso_kg,
    altura_cm,
    idade,
    sexo,
    objetivo,
    nivel_atividade,
    formula = 'mifflin_st_jeor',
    ajuste_calorico_kcal,
    percentual_macros,
  } = input

  const dados: DadosAntropometricos = { peso_kg, altura_cm, idade, sexo }

  const imc = calcularImc(peso_kg, altura_cm)
  const tmbMifflin = calcularTmbMifflin(dados)
  const tmbHarris = calcularTmbHarrisBenedict(dados)
  const tmb = formula === 'harris_benedict' ? tmbHarris : tmbMifflin

  const fatorAtividade = obterFatorAtividade(nivel_atividade)
  const getKcal = Math.round(tmb * fatorAtividade)

  const meta = calcularMetaCalorica(getKcal, objetivo, sexo, ajuste_calorico_kcal)
  const macros = calcularMacros({
    peso_kg,
    meta_calorica_kcal: meta.meta_calorica_kcal,
    objetivo,
    percentual_macros,
  })

  const metaFibra = calcularFibra(meta.meta_calorica_kcal)
  const metaAgua = calcularAgua(peso_kg)

  return {
    imc,
    classificacao_imc: classificarImc(imc),
    tmb_mifflin: tmbMifflin,
    tmb_harris: tmbHarris,
    tmb,
    get_kcal: getKcal,
    fator_atividade: fatorAtividade,
    formula_utilizada: formula,
    meta_calorica_kcal: meta.meta_calorica_kcal,
    meta_proteina_g: macros.meta_proteina_g,
    meta_carboidrato_g: macros.meta_carboidrato_g,
    meta_gordura_g: macros.meta_gordura_g,
    meta_fibra_g: metaFibra,
    meta_agua_ml: metaAgua,
    ajuste_aplicado_kcal: meta.ajuste_aplicado_kcal,
    ajuste_manual: meta.ajuste_manual,
    piso_calorico_aplicado: meta.piso_calorico_aplicado,
    metodo_macros: macros.metodo,
    fallback_percentual_aplicado: macros.fallback_percentual_aplicado,
    percentual_proteina: macros.percentual_proteina,
    percentual_carboidrato: macros.percentual_carboidrato,
    percentual_gordura: macros.percentual_gordura,
    kcal_proteina: macros.kcal_proteina,
    kcal_carboidrato: macros.kcal_carboidrato,
    kcal_gordura: macros.kcal_gordura,
  }
}

/** Extrai apenas o bloco de metas diárias de um resultado completo. */
export function extrairMetas(resultado: NutritionalCalculation): MacroTargets {
  return {
    meta_calorica_kcal: resultado.meta_calorica_kcal,
    meta_proteina_g: resultado.meta_proteina_g,
    meta_carboidrato_g: resultado.meta_carboidrato_g,
    meta_gordura_g: resultado.meta_gordura_g,
    meta_fibra_g: resultado.meta_fibra_g,
    meta_agua_ml: resultado.meta_agua_ml,
  }
}

/* =========================================================
   CONVERSÃO TACO (valores por 100 g)
   ========================================================= */

export interface ValoresNutricionais {
  calorias_kcal: number
  proteina_g: number
  carboidrato_g: number
  gordura_g: number
  fibra_g: number
}

type AlimentoTacoBase = Pick<
  TacoFood,
  'energia_kcal' | 'proteina_g' | 'carboidrato_g' | 'gordura_g' | 'fibra_g'
>

/**
 * Calcula os valores nutricionais proporcionais de um alimento TACO para a
 * quantidade informada em gramas. Todos os valores de referência são por 100 g.
 */
export function calcularItemTaco(
  alimento: AlimentoTacoBase,
  quantidadeG: number,
): ValoresNutricionais {
  if (!Number.isFinite(quantidadeG) || quantidadeG <= 0) {
    return {
      calorias_kcal: 0,
      proteina_g: 0,
      carboidrato_g: 0,
      gordura_g: 0,
      fibra_g: 0,
    }
  }

  const fator = quantidadeG / 100

  return {
    calorias_kcal: round1(sanitizeTacoNumber(alimento.energia_kcal) * fator),
    proteina_g: round1(sanitizeTacoNumber(alimento.proteina_g) * fator),
    carboidrato_g: round1(sanitizeTacoNumber(alimento.carboidrato_g) * fator),
    gordura_g: round1(sanitizeTacoNumber(alimento.gordura_g) * fator),
    fibra_g: round1(sanitizeTacoNumber(alimento.fibra_g) * fator),
  }
}

/** Soma os valores nutricionais de uma lista de itens do plano. */
export function calcularTotaisItens(
  itens: Array<Partial<ValoresNutricionais>>,
): ValoresNutricionais {
  return itens.reduce<ValoresNutricionais>(
    (totais, item) => ({
      calorias_kcal: round1(totais.calorias_kcal + (item.calorias_kcal ?? 0)),
      proteina_g: round1(totais.proteina_g + (item.proteina_g ?? 0)),
      carboidrato_g: round1(totais.carboidrato_g + (item.carboidrato_g ?? 0)),
      gordura_g: round1(totais.gordura_g + (item.gordura_g ?? 0)),
      fibra_g: round1(totais.fibra_g + (item.fibra_g ?? 0)),
    }),
    {
      calorias_kcal: 0,
      proteina_g: 0,
      carboidrato_g: 0,
      gordura_g: 0,
      fibra_g: 0,
    },
  )
}

/* =========================================================
   ADERÊNCIA
   ========================================================= */

/** Classifica o percentual de aderência em `ideal`, `atencao` ou `fora_meta`. */
export function classificarAderencia(percentual: number): AderenciaStatus {
  if (!Number.isFinite(percentual)) return 'fora_meta'
  if (percentual >= 95 && percentual <= 105) return 'ideal'
  if (
    (percentual >= 85 && percentual < 95) ||
    (percentual > 105 && percentual <= 115)
  ) {
    return 'atencao'
  }
  return 'fora_meta'
}

/** Calcula o indicador de aderência de um nutriente (atual vs. meta). */
export function calcularAderencia(atual: number, meta: number): AderenciaIndicador {
  const percentual = meta > 0 ? round1((atual / meta) * 100) : 0

  return {
    atual: round1(atual),
    meta: round1(meta),
    percentual,
    status: classificarAderencia(percentual),
  }
}

/* =========================================================
   METADADOS PARA A UI
   ========================================================= */

/** Rótulos pt-BR dos objetivos clínicos. */
export const LABELS_OBJETIVO: Record<Objetivo, string> = {
  emagrecimento: 'Emagrecimento',
  hipertrofia: 'Hipertrofia',
  manutencao: 'Manutenção',
  reeducacao_alimentar: 'Reeducação alimentar',
  performance: 'Performance',
}

/** Rótulos pt-BR dos níveis de atividade. */
export const LABELS_ATIVIDADE: Record<NivelAtividade, string> = {
  sedentario: 'Sedentário (sem exercício/rotina sentada)',
  leve: 'Leve (treino 1–2x na semana)',
  moderado: 'Moderado (treino 3–5x na semana)',
  intenso: 'Intenso (treino 6–7x na semana)',
  muito_intenso: 'Muito intenso (atleta/2 treinos ao dia)',
}

/** Rótulos pt-BR das fórmulas de TMB. */
export const LABELS_FORMULA: Record<FormulaTmb, string> = {
  mifflin_st_jeor: 'Mifflin-St Jeor',
  harris_benedict: 'Harris-Benedict revisada',
}
