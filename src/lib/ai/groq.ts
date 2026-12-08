import Groq from 'groq-sdk'
import { z } from 'zod'
import {
  calcularItemTaco,
  calcularTotaisItens,
  LABELS_OBJETIVO,
  round1,
  type ValoresNutricionais,
} from '@/lib/nutrition/calculations'
import {
  detectarMedidaDaString,
  formatarMedidaCaseira,
  obterMedidasCaseiras,
} from '@/lib/nutrition/household-measures'
import { buscarAlimentosTaco, obterCatalogoTaco } from '@/lib/taco/client'
import { calculateAge, normalizeSearchTerm } from '@/lib/utils'
import type {
  AiMealPlanSuggestion,
  AiMealReplacement,
  MealPlanItem,
  MealPlanRefeicao,
  Objetivo,
  Sexo,
  TacoFood,
} from '@/types/nutrition'

const DEFAULT_GROQ_MODEL = 'openai/gpt-oss-120b'
const DEFAULT_GROQ_FAST_MODEL = 'openai/gpt-oss-20b'
const MAX_ITENS_CATALOGO_PLANO = 55
const MAX_ITENS_CATALOGO_SUBSTITUICAO = 25
const RATE_LIMIT_MIN_INTERVAL_MS = 6_000
const RATE_LIMIT_MAX_DIARIO = 40

const GRUPOS_TACO_QUOTAS: Array<{ categoria: string; quota: number }> = [
  { categoria: 'Carnes e ovos', quota: 8 },
  { categoria: 'Cereais e derivados', quota: 8 },
  { categoria: 'Pães e tubérculos', quota: 6 },
  { categoria: 'Leguminosas', quota: 5 },
  { categoria: 'Frutas', quota: 8 },
  { categoria: 'Verduras e legumes', quota: 8 },
  { categoria: 'Gorduras e oleaginosas', quota: 6 },
  { categoria: 'Laticínios', quota: 6 },
]

const STOPWORDS_PREFERENCIAS = new Set([
  'com',
  'sem',
  'para',
  'mais',
  'menos',
  'por',
  'que',
  'uma',
  'uns',
  'umas',
  'dos',
  'das',
  'nos',
  'nas',
  'nao',
  'gosta',
  'gosto',
  'prefere',
  'preferencia',
  'preferencias',
  'evitar',
  'priorizar',
])

interface RateLimitEstado {
  ultimoEnvioMs: number
  diaUtc: string
  contagemDia: number
}

// shortcut: controle em memória por instância; migrar para Redis/Upstash se escalar horizontalmente
const rateLimitPorUsuario = new Map<string, RateLimitEstado>()

/** Erro lançado quando `GROQ_API_KEY` não está configurada no ambiente. */
export class GroqConfigError extends Error {
  constructor(message = 'GROQ_API_KEY não configurada no ambiente.') {
    super(message)
    this.name = 'GroqConfigError'
  }
}

/** Erro lançado quando a chamada ou resposta JSON da Groq AI falha. */
export class GroqApiError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'GroqApiError'
  }
}

/** Instancia o cliente Groq de forma lazy (nunca no carregamento do módulo). */
export function getGroqClient(): Groq {
  const apiKey = process.env.GROQ_API_KEY?.trim()
  if (!apiKey) {
    throw new GroqConfigError('GROQ_API_KEY não configurada no ambiente.')
  }
  return new Groq({ apiKey })
}

function getGroqModel(): string {
  return process.env.GROQ_MODEL?.trim() || DEFAULT_GROQ_MODEL
}

function getGroqFastModel(): string {
  return process.env.GROQ_FAST_MODEL?.trim() || DEFAULT_GROQ_FAST_MODEL
}

/**
 * Aplica rate limit em memória por usuário: mínimo de 6s entre chamadas
 * e teto de 40 requisições por dia UTC por instância.
 */
export function verificarRateLimitIa(
  userId: string,
): { ok: true } | { ok: false; retryAfterSec: number; message: string } {
  const agora = Date.now()
  const diaAtual = new Date(agora).toISOString().slice(0, 10)

  if (rateLimitPorUsuario.size > 1000) {
    for (const [id, item] of rateLimitPorUsuario) {
      if (item.diaUtc !== diaAtual) rateLimitPorUsuario.delete(id)
    }
  }

  const estado = rateLimitPorUsuario.get(userId)
  if (estado) {
    const decorridoMs = agora - estado.ultimoEnvioMs
    if (decorridoMs < RATE_LIMIT_MIN_INTERVAL_MS) {
      const retryAfterSec = Math.max(
        1,
        Math.ceil((RATE_LIMIT_MIN_INTERVAL_MS - decorridoMs) / 1000),
      )
      return {
        ok: false,
        retryAfterSec,
        message: `Aguarde ${retryAfterSec}s antes de fazer uma nova solicitação à IA.`,
      }
    }

    const contagemAtual = estado.diaUtc === diaAtual ? estado.contagemDia : 0
    if (contagemAtual >= RATE_LIMIT_MAX_DIARIO) {
      const dataAgora = new Date(agora)
      const proximoDiaUtc = Date.UTC(
        dataAgora.getUTCFullYear(),
        dataAgora.getUTCMonth(),
        dataAgora.getUTCDate() + 1,
      )
      const retryAfterSec = Math.max(1, Math.ceil((proximoDiaUtc - agora) / 1000))
      return {
        ok: false,
        retryAfterSec,
        message:
          'Limite diário de solicitações à IA atingido (40/dia). Tente novamente amanhã.',
      }
    }

    rateLimitPorUsuario.set(userId, {
      ultimoEnvioMs: agora,
      diaUtc: diaAtual,
      contagemDia: contagemAtual + 1,
    })
    return { ok: true }
  }

  rateLimitPorUsuario.set(userId, {
    ultimoEnvioMs: agora,
    diaUtc: diaAtual,
    contagemDia: 1,
  })
  return { ok: true }
}

/* =========================================================
   SCHEMAS ZOD (ENTRADA E SAÍDA)
   ========================================================= */

export const sugerirPlanoInputSchema = z.object({
  paciente: z.object({
    nome: z.string().trim().optional(),
    sexo: z.enum(['masculino', 'feminino'] satisfies [Sexo, ...Sexo[]]),
    idade: z.number().int().positive().optional(),
    data_nascimento: z.string().trim().optional(),
    objetivo: z.enum([
      'emagrecimento',
      'hipertrofia',
      'manutencao',
      'reeducacao_alimentar',
      'performance',
    ] satisfies [Objetivo, ...Objetivo[]]),
    restricoes_alimentares: z.array(z.string().trim()).default([]),
    alergias: z.array(z.string().trim()).default([]),
    preferencias: z.string().trim().nullish(),
  }),
  metas: z.object({
    meta_calorica_kcal: z.number().positive(),
    meta_proteina_g: z.number().positive(),
    meta_carboidrato_g: z.number().positive(),
    meta_gordura_g: z.number().positive(),
  }),
  numero_refeicoes: z.number().int().min(3).max(7).default(5),
  observacoes_extras: z.string().trim().max(1000).optional(),
})

export type SugerirPlanoInput = z.infer<typeof sugerirPlanoInputSchema>

export const aiMealPlanSuggestionSchema: z.ZodType<AiMealPlanSuggestion> =
  z.object({
    orientacoes_gerais: z.string().trim().min(1),
    refeicoes: z
      .array(
        z.object({
          nome: z.string().trim().min(1),
          horario: z.string().trim().min(1),
          observacoes: z
            .string()
            .trim()
            .nullish()
            .transform((value) => value || undefined),
          itens: z
            .array(
              z.object({
                taco_id: z
                  .string()
                  .trim()
                  .nullable()
                  .optional()
                  .transform((value) => (value && value.length > 0 ? value : null)),
                alimento_nome: z.string().trim().min(1),
                quantidade_g: z.coerce.number().positive(),
                medida_caseira: z.string().trim().min(1),
              }),
            )
            .min(1),
        }),
      )
      .min(1),
  })

export const substituirAlimentoInputSchema = z.object({
  alimento: z.object({
    alimento_nome: z.string().trim().min(1),
    quantidade_g: z.number().positive(),
    calorias_kcal: z.number().min(0),
    proteina_g: z.number().min(0),
    carboidrato_g: z.number().min(0),
    gordura_g: z.number().min(0),
  }),
  restricoes_alimentares: z.array(z.string().trim()).default([]),
  alergias: z.array(z.string().trim()).default([]),
})

export type SubstituirAlimentoInput = z.infer<typeof substituirAlimentoInputSchema>

export const aiSubstituicaoResponseSchema = z.object({
  substituicoes: z
    .array(
      z.object({
        alimento_nome: z.string().trim().min(1),
        quantidade_g: z.coerce.number().positive(),
        medida_caseira: z.string().trim().min(1),
        motivo_equivalencia: z.string().trim().min(1),
      }),
    )
    .min(1)
    .max(3),
})

export interface SugerirPlanoResult {
  orientacoes_gerais: string
  refeicoes: MealPlanRefeicao[]
  totais: ValoresNutricionais
}

/* =========================================================
   HELPERS INTERNOS
   ========================================================= */

export interface ChamarGroqOptions {
  model?: string
  fallbackModel?: string
  maxCompletionTokens?: number
}

function extrairStatusHttp(error: unknown): number | undefined {
  if (typeof error === 'object' && error !== null && 'status' in error) {
    const status = (error as { status?: unknown }).status
    return typeof status === 'number' ? status : undefined
  }
  return undefined
}

function deveUsarFallbackGroq(error: unknown): boolean {
  const status = extrairStatusHttp(error)
  if (status === 429 || status === 413) return true
  return status !== undefined && status >= 500 && status < 600
}

async function chamarGroqJson<T>(
  systemPrompt: string,
  userPrompt: string,
  schema: z.ZodType<T>,
  options: ChamarGroqOptions = {},
): Promise<T> {
  const client = getGroqClient()
  const model = options.model || getGroqModel()
  const maxCompletionTokens = options.maxCompletionTokens ?? 2500

  const executarChamada = async (modeloAlvo: string) =>
    client.chat.completions.create({
      model: modeloAlvo,
      temperature: 0.35,
      max_completion_tokens: maxCompletionTokens,
      reasoning_effort: 'low',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
    })

  let content: string | null | undefined

  try {
    const completion = await executarChamada(model)
    content = completion.choices[0]?.message?.content
  } catch (error) {
    if (error instanceof GroqConfigError) throw error

    const fallbackModel = options.fallbackModel
    if (fallbackModel && fallbackModel !== model && deveUsarFallbackGroq(error)) {
      try {
        const completionFallback = await executarChamada(fallbackModel)
        content = completionFallback.choices[0]?.message?.content
      } catch (fallbackError) {
        if (fallbackError instanceof GroqConfigError) throw fallbackError
        const detail =
          fallbackError instanceof Error ? fallbackError.message : 'erro desconhecido'
        throw new GroqApiError(`Falha na comunicação com a Groq AI: ${detail}`)
      }
    } else {
      const detail = error instanceof Error ? error.message : 'erro desconhecido'
      throw new GroqApiError(`Falha na comunicação com a Groq AI: ${detail}`)
    }
  }

  const trimmed = content?.trim() ?? ''
  const start = trimmed.indexOf('{')
  const end = trimmed.lastIndexOf('}')

  if (start === -1 || end === -1 || end <= start) {
    throw new GroqApiError('A Groq AI retornou uma resposta sem JSON válido.')
  }

  let parsedJson: unknown
  try {
    parsedJson = JSON.parse(trimmed.slice(start, end + 1))
  } catch {
    throw new GroqApiError('A Groq AI retornou um JSON malformado.')
  }

  const validated = schema.safeParse(parsedJson)
  if (!validated.success) {
    throw new GroqApiError(
      'A resposta da Groq AI não corresponde ao schema estruturado esperado.',
    )
  }

  return validated.data
}

function formatarCatalogoCompacto(foods: TacoFood[]): string {
  return foods
    .map(
      (food) =>
        `${food.id}|${food.nome}|${Math.round(food.energia_kcal)}|${Math.round(food.proteina_g)}|${Math.round(food.carboidrato_g)}|${Math.round(food.gordura_g)}`,
    )
    .join('\n')
}

function normalizarHorario(horario: string): string {
  const match = horario.trim().match(/(\d{1,2})\s*[:hH]\s*(\d{2})/)
  if (!match) return '08:00'
  const horas = Math.min(23, Number(match[1])).toString().padStart(2, '0')
  const minutos = Math.min(59, Number(match[2])).toString().padStart(2, '0')
  return `${horas}:${minutos}`
}

function resolverIdadePaciente(paciente: SugerirPlanoInput['paciente']): number {
  if (paciente.idade && paciente.idade > 0) {
    return paciente.idade
  }
  if (paciente.data_nascimento) {
    const calculada = calculateAge(paciente.data_nascimento)
    if (calculada > 0) return calculada
  }
  return 30
}

function buscarPorNomeNoCatalogo(
  nome: string,
  catalogo: TacoFood[],
): TacoFood | null {
  const termo = normalizeSearchTerm(nome)
  if (!termo) return null

  const exato = catalogo.find((food) => normalizeSearchTerm(food.nome) === termo)
  if (exato) return exato

  const contemTermo = catalogo.find((food) =>
    normalizeSearchTerm(food.nome).includes(termo),
  )
  if (contemTermo) return contemTermo

  if (termo.length >= 3) {
    const termoContemNome = catalogo.find((food) => {
      const normalizado = normalizeSearchTerm(food.nome)
      return normalizado.length >= 3 && termo.includes(normalizado)
    })
    if (termoContemNome) return termoContemNome
  }

  return null
}

async function resolverAlimentoTaco(
  tacoId: string | null,
  alimentoNome: string,
  catalogoPorId: Map<string, TacoFood>,
  catalogo: TacoFood[],
): Promise<TacoFood | null> {
  if (tacoId) {
    const porId = catalogoPorId.get(tacoId.trim())
    if (porId) return porId
  }

  const porNome = buscarPorNomeNoCatalogo(alimentoNome, catalogo)
  if (porNome) return porNome

  const resultado = await buscarAlimentosTaco({ q: alimentoNome, limit: 1 })
  return resultado.foods[0] ?? null
}

async function recalcularItemComTaco(
  item: AiMealPlanSuggestion['refeicoes'][number]['itens'][number],
  catalogoPorId: Map<string, TacoFood>,
  catalogo: TacoFood[],
): Promise<MealPlanItem> {
  const taco = await resolverAlimentoTaco(
    item.taco_id,
    item.alimento_nome,
    catalogoPorId,
    catalogo,
  )

  if (!taco) {
    return {
      alimento_nome: item.alimento_nome,
      quantidade_g: item.quantidade_g,
      medida_caseira: item.medida_caseira,
      calorias_kcal: 0,
      proteina_g: 0,
      carboidrato_g: 0,
      gordura_g: 0,
      fibra_g: 0,
    }
  }

  const macros = calcularItemTaco(taco, item.quantidade_g)

  return {
    taco_id: taco.id,
    alimento_nome: taco.nome,
    categoria_taco: taco.categoria,
    quantidade_g: item.quantidade_g,
    medida_caseira: item.medida_caseira,
    ...macros,
  }
}

function identificarMacroPredominante(
  alimento: Pick<
    SubstituirAlimentoInput['alimento'],
    'proteina_g' | 'carboidrato_g' | 'gordura_g'
  >,
): 'proteína' | 'carboidrato' | 'gordura' {
  const kcalProteina = alimento.proteina_g * 4
  const kcalCarbo = alimento.carboidrato_g * 4
  const kcalGordura = alimento.gordura_g * 9

  if (kcalProteina >= kcalCarbo && kcalProteina >= kcalGordura) {
    return 'proteína'
  }
  if (kcalCarbo >= kcalGordura) {
    return 'carboidrato'
  }
  return 'gordura'
}

const GRUPOS_EXCLUSAO_CLINICA: Array<{
  gatilhos: RegExp
  alimentoMatch: (nomeNorm: string, catNorm: string) => boolean
}> = [
  {
    gatilhos: /\b(lactose|aplv|caseina|laticinio|laticinios|leite|queijo|iogurte|manteiga|requeijao|ricota|creme de leite)\b/,
    alimentoMatch: (nomeNorm, catNorm) =>
      catNorm === 'laticinios' ||
      (/\b(leite|queijo|iogurte|manteiga|requeijao|ricota|cottage|mussarela|creme de leite)\b/.test(
        nomeNorm,
      ) &&
        !nomeNorm.includes('leite de coco')),
  },
  {
    gatilhos: /\b(gluten|celiaco|celiaca|trigo|pao|paes|macarrao|biscoito|farinha|aveia|centeio)\b/,
    alimentoMatch: (nomeNorm) =>
      /\b(trigo|pao frances|pao de forma|pao integral|macarrao|biscoito|aveia|centeio|torrada|granola|corn flakes)\b/.test(
        nomeNorm,
      ),
  },
  {
    gatilhos: /\b(ovo|ovos|albumina)\b/,
    alimentoMatch: (nomeNorm) => /\b(ovo|ovos)\b/.test(nomeNorm),
  },
  {
    gatilhos: /\b(peixe|peixes|pescado|salmao|tilapia|atum|sardinha)\b/,
    alimentoMatch: (nomeNorm) =>
      /\b(peixe|salmao|tilapia|atum|sardinha|sardinhas)\b/.test(nomeNorm),
  },
  {
    gatilhos: /\b(camarao|frutos do mar|crustaceo|crustaceos|marisco|mariscos)\b/,
    alimentoMatch: (nomeNorm) =>
      /\b(camarao|lagosta|caranguejo|lula|polvo|marisco)\b/.test(nomeNorm),
  },
  {
    gatilhos: /\b(castanha|castanhas|amendoim|nozes|amendoa|amendoas|oleaginosa|oleaginosas)\b/,
    alimentoMatch: (nomeNorm) =>
      /\b(castanha|amendoim|nozes|amendoa|amendoas)\b/.test(nomeNorm),
  },
  {
    gatilhos: /\b(vegano|vegana)\b/,
    alimentoMatch: (nomeNorm, catNorm) =>
      catNorm === 'carnes e ovos' ||
      catNorm === 'laticinios' ||
      (/\b(ovo|ovos|queijo|leite|manteiga|requeijao|iogurte|carne|frango|peixe|camarao)\b/.test(
        nomeNorm,
      ) &&
        !nomeNorm.includes('leite de coco')),
  },
  {
    gatilhos: /\b(vegetariano|vegetariana)\b/,
    alimentoMatch: (nomeNorm, catNorm) =>
      catNorm === 'carnes e ovos' && !/\b(ovo|ovos)\b/.test(nomeNorm),
  },
]

function alimentoIncompativel(food: TacoFood, termosRestricao: string[]): boolean {
  if (termosRestricao.length === 0) return false

  const nomeNorm = normalizeSearchTerm(food.nome)
  const catNorm = normalizeSearchTerm(food.categoria)

  for (const termo of termosRestricao) {
    if (
      termo.length >= 3 &&
      (nomeNorm.includes(termo) || catNorm.includes(termo)) &&
      !(termo === 'leite' && nomeNorm.includes('leite de coco'))
    ) {
      return true
    }

    for (const grupo of GRUPOS_EXCLUSAO_CLINICA) {
      if (grupo.gatilhos.test(termo) && grupo.alimentoMatch(nomeNorm, catNorm)) {
        return true
      }
    }
  }

  return false
}

function extrairPalavrasPreferencia(preferencias?: string | null): string[] {
  if (!preferencias) return []
  return Array.from(
    new Set(
      normalizeSearchTerm(preferencias)
        .replace(/[^a-z0-9\s]/g, ' ')
        .split(' ')
        .filter((palavra) => palavra.length >= 3 && !STOPWORDS_PREFERENCIAS.has(palavra)),
    ),
  )
}

function pontuarPreferencia(food: TacoFood, palavras: string[]): number {
  if (palavras.length === 0) return 0
  const nomeNorm = normalizeSearchTerm(food.nome)
  let score = 0
  for (const palavra of palavras) {
    if (nomeNorm.includes(palavra)) score += 1
  }
  return score
}

export type SelecionarCatalogoOptions =
  | {
      modo: 'plano'
      catalogo: TacoFood[]
      restricoes?: string[]
      alergias?: string[]
      preferencias?: string | null
      limite?: number
    }
  | {
      modo: 'substituicao'
      catalogo: TacoFood[]
      alimentoOriginal: {
        id?: string
        nome: string
        categoria?: string | null
        proteina_g: number
        carboidrato_g: number
        gordura_g: number
      }
      restricoes?: string[]
      alergias?: string[]
      limite?: number
    }

/**
 * Seleciona e filtra o subconjunto enxuto do catálogo TACO adequado ao contexto
 * clínico (plano completo balanceado até 55 itens ou substituição até 25 itens).
 */
export function selecionarCatalogoParaIa(options: SelecionarCatalogoOptions): TacoFood[] {
  const termosRestricao = [
    ...(options.restricoes ?? []),
    ...(options.alergias ?? []),
  ]
    .map(normalizeSearchTerm)
    .filter((termo) => termo.length > 0 && termo !== 'nenhuma' && termo !== 'nenhum')

  const seguros = options.catalogo.filter(
    (food) => !alimentoIncompativel(food, termosRestricao),
  )

  if (options.modo === 'substituicao') {
    const limite = options.limite ?? MAX_ITENS_CATALOGO_SUBSTITUICAO
    const nomeOriginalNorm = normalizeSearchTerm(options.alimentoOriginal.nome)
    const categoriaNorm = options.alimentoOriginal.categoria
      ? normalizeSearchTerm(options.alimentoOriginal.categoria)
      : ''
    const macroAlvo = identificarMacroPredominante(options.alimentoOriginal)

    const candidatos = seguros.filter(
      (food) =>
        food.id !== options.alimentoOriginal.id &&
        normalizeSearchTerm(food.nome) !== nomeOriginalNorm,
    )

    const relevantes = candidatos.filter((food) => {
      const mesmaCategoria =
        Boolean(categoriaNorm) && normalizeSearchTerm(food.categoria) === categoriaNorm
      const mesmoMacro = identificarMacroPredominante(food) === macroAlvo
      return mesmaCategoria || mesmoMacro
    })

    const base = relevantes.length > 0 ? relevantes : candidatos

    return [...base]
      .sort((a, b) => {
        const aCat = categoriaNorm && normalizeSearchTerm(a.categoria) === categoriaNorm ? 2 : 0
        const bCat = categoriaNorm && normalizeSearchTerm(b.categoria) === categoriaNorm ? 2 : 0
        const aMacro = identificarMacroPredominante(a) === macroAlvo ? 1 : 0
        const bMacro = identificarMacroPredominante(b) === macroAlvo ? 1 : 0
        return bCat + bMacro - (aCat + aMacro)
      })
      .slice(0, limite)
  }

  const limite = options.limite ?? MAX_ITENS_CATALOGO_PLANO
  const palavrasPref = extrairPalavrasPreferencia(options.preferencias)

  const ordenarPorPreferencia = (lista: TacoFood[]) =>
    palavrasPref.length === 0
      ? lista
      : [...lista].sort(
          (a, b) =>
            pontuarPreferencia(b, palavrasPref) - pontuarPreferencia(a, palavrasPref),
        )

  const selecionados: TacoFood[] = []
  const idsSelecionados = new Set<string>()
  const sobrasPorGrupo: TacoFood[][] = []

  for (const grupo of GRUPOS_TACO_QUOTAS) {
    const catNorm = normalizeSearchTerm(grupo.categoria)
    const itensGrupo = ordenarPorPreferencia(
      seguros.filter((food) => normalizeSearchTerm(food.categoria) === catNorm),
    )
    const escolhidos = itensGrupo.slice(0, grupo.quota)
    for (const item of escolhidos) {
      if (selecionados.length >= limite) break
      if (!idsSelecionados.has(item.id)) {
        selecionados.push(item)
        idsSelecionados.add(item.id)
      }
    }
    if (itensGrupo.length > grupo.quota) {
      sobrasPorGrupo.push(itensGrupo.slice(grupo.quota))
    }
  }

  // Completa vagas restantes (ex.: grupos excluídos por restrição) em round-robin
  if (selecionados.length < limite) {
    let idx = 0
    let adicionou = true
    while (selecionados.length < limite && adicionou) {
      adicionou = false
      for (const sobras of sobrasPorGrupo) {
        const candidato = sobras[idx]
        if (candidato && !idsSelecionados.has(candidato.id)) {
          selecionados.push(candidato)
          idsSelecionados.add(candidato.id)
          adicionou = true
          if (selecionados.length >= limite) break
        }
      }
      idx += 1
    }
  }

  if (selecionados.length < limite) {
    for (const food of ordenarPorPreferencia(seguros)) {
      if (selecionados.length >= limite) break
      if (!idsSelecionados.has(food.id)) {
        selecionados.push(food)
        idsSelecionados.add(food.id)
      }
    }
  }

  return selecionados.slice(0, limite)
}

function atualizarItemComQuantidade(
  item: MealPlanItem,
  novaQtd: number,
  catalogoPorId?: Map<string, TacoFood>,
): MealPlanItem {
  if (novaQtd === item.quantidade_g) return item

  const taco = item.taco_id ? catalogoPorId?.get(item.taco_id) : undefined
  let macros: ValoresNutricionais

  if (taco) {
    macros = calcularItemTaco(taco, novaQtd)
  } else if (item.quantidade_g > 0) {
    const ratio = novaQtd / item.quantidade_g
    macros = {
      calorias_kcal: round1(item.calorias_kcal * ratio),
      proteina_g: round1(item.proteina_g * ratio),
      carboidrato_g: round1(item.carboidrato_g * ratio),
      gordura_g: round1(item.gordura_g * ratio),
      fibra_g: round1(item.fibra_g * ratio),
    }
  } else {
    macros = {
      calorias_kcal: 0,
      proteina_g: 0,
      carboidrato_g: 0,
      gordura_g: 0,
      fibra_g: 0,
    }
  }

  let medidaCaseira = item.medida_caseira
  if (item.medida_caseira) {
    const opcoes = obterMedidasCaseiras(
      item.alimento_nome,
      item.categoria_taco ?? taco?.categoria,
      taco?.medida_caseira_padrao && taco?.gramas_medida_padrao
        ? { label: taco.medida_caseira_padrao, gramas: taco.gramas_medida_padrao }
        : undefined,
    )
    const detectada = detectarMedidaDaString(item.medida_caseira, opcoes)
    if (detectada && detectada.option.gramas > 0) {
      const novaQtdMedida = round1(novaQtd / detectada.option.gramas)
      if (novaQtdMedida > 0) {
        medidaCaseira = formatarMedidaCaseira(novaQtdMedida, detectada.option)
      }
    }
  }

  return {
    ...item,
    quantidade_g: novaQtd,
    ...(medidaCaseira ? { medida_caseira: medidaCaseira } : {}),
    ...macros,
  }
}

/**
 * Ajusta proporcionalmente as porções dos itens calóricos (> 15 kcal) quando o
 * total diário está fora de [95%, 102%] da meta, preservando itens leves e
 * atualizando macros e medidas caseiras.
 */
export function ajustarCardapioParaMeta(
  refeicoes: MealPlanRefeicao[],
  metaCalorica: number,
  catalogoPorId?: Map<string, TacoFood>,
): { refeicoes: MealPlanRefeicao[]; totais: ValoresNutricionais } {
  const totaisIniciais = calcularTotaisItens(refeicoes.flatMap((r) => r.itens))
  if (!Number.isFinite(metaCalorica) || metaCalorica <= 0) {
    return { refeicoes, totais: totaisIniciais }
  }

  const minMeta = metaCalorica * 0.95
  const maxMeta = metaCalorica * 1.02

  if (
    totaisIniciais.calorias_kcal >= minMeta &&
    totaisIniciais.calorias_kcal <= maxMeta
  ) {
    return { refeicoes, totais: totaisIniciais }
  }

  let kcalFixas = 0
  let kcalEscalaveis = 0

  for (const refeicao of refeicoes) {
    for (const item of refeicao.itens) {
      if (item.calorias_kcal <= 15) {
        kcalFixas += item.calorias_kcal
      } else {
        kcalEscalaveis += item.calorias_kcal
      }
    }
  }

  if (kcalEscalaveis <= 0) {
    return { refeicoes, totais: totaisIniciais }
  }

  const kcalAlvoEscalaveis = metaCalorica - kcalFixas
  const fator =
    kcalAlvoEscalaveis > 0
      ? kcalAlvoEscalaveis / kcalEscalaveis
      : metaCalorica / totaisIniciais.calorias_kcal

  const refeicoesAjustadas: MealPlanRefeicao[] = refeicoes.map((refeicao) => ({
    ...refeicao,
    itens: refeicao.itens.map((item) => {
      if (item.calorias_kcal <= 15 || item.quantidade_g <= 0) return item
      const novaQtd = Math.max(10, Math.round((item.quantidade_g * fator) / 5) * 5)
      return atualizarItemComQuantidade(item, novaQtd, catalogoPorId)
    }),
  }))

  let totais = calcularTotaisItens(refeicoesAjustadas.flatMap((r) => r.itens))

  // No máximo 1 passo de ajuste fino (+/-5g) nos itens mais calóricos se ainda fora da faixa
  if (totais.calorias_kcal < minMeta || totais.calorias_kcal > maxMeta) {
    const aumentar = totais.calorias_kcal < minMeta
    const deltaG = aumentar ? 5 : -5
    let totalAtual = totais.calorias_kcal

    const candidatos: Array<{ refIdx: number; itemIdx: number; kcal: number }> = []
    refeicoesAjustadas.forEach((refeicao, refIdx) => {
      refeicao.itens.forEach((item, itemIdx) => {
        if (item.calorias_kcal > 15) {
          candidatos.push({ refIdx, itemIdx, kcal: item.calorias_kcal })
        }
      })
    })
    candidatos.sort((a, b) => b.kcal - a.kcal)

    for (const { refIdx, itemIdx } of candidatos) {
      if (totalAtual >= minMeta && totalAtual <= maxMeta) break
      const itemAtual = refeicoesAjustadas[refIdx]?.itens[itemIdx]
      if (!itemAtual) continue

      const novaQtd = itemAtual.quantidade_g + deltaG
      if (novaQtd < 10) continue

      const itemNovo = atualizarItemComQuantidade(itemAtual, novaQtd, catalogoPorId)
      const diffKcal = itemNovo.calorias_kcal - itemAtual.calorias_kcal

      if (aumentar && totalAtual + diffKcal > maxMeta) continue
      if (!aumentar && totalAtual + diffKcal < minMeta) continue

      refeicoesAjustadas[refIdx].itens[itemIdx] = itemNovo
      totalAtual = round1(totalAtual + diffKcal)
    }

    totais = calcularTotaisItens(refeicoesAjustadas.flatMap((r) => r.itens))
  }

  return { refeicoes: refeicoesAjustadas, totais }
}

/* =========================================================
   CASOS DE USO COM GROQ AI
   ========================================================= */

/**
 * Gera uma sugestão de plano alimentar via Groq AI utilizando o catálogo TACO
 * e recalcula todos os itens e totais deterministicamente pela Tabela TACO.
 */
export async function sugerirPlanoComIa(
  input: SugerirPlanoInput,
): Promise<SugerirPlanoResult> {
  const { paciente, metas, numero_refeicoes, observacoes_extras } = input
  const { foods: catalogoCompleto } = await obterCatalogoTaco(200)
  const catalogoPorId = new Map(catalogoCompleto.map((food) => [food.id, food]))
  const catalogoSelecionado = selecionarCatalogoParaIa({
    modo: 'plano',
    catalogo: catalogoCompleto,
    restricoes: paciente.restricoes_alimentares,
    alergias: paciente.alergias,
    preferencias: paciente.preferencias,
  })
  const idade = resolverIdadePaciente(paciente)

  const systemPrompt = [
    'Nutricionista clínica brasileira (Tabela TACO). Responda APENAS JSON válido, sem markdown.',
    'Use somente alimentos do catálogo mantendo `taco_id` exato e ajustando `quantidade_g` para atingir as metas.',
    'Respeite rigorosamente restrições e alergias.',
    'JSON: {"orientacoes_gerais":"string","refeicoes":[{"nome":"string","horario":"HH:MM","observacoes":"opcional","itens":[{"taco_id":"id ou null","alimento_nome":"string","quantidade_g":100,"medida_caseira":"string"}]}]}',
  ].join('\n')

  const userPrompt = [
    `PACIENTE: ${paciente.nome || 'Paciente'}, ${paciente.sexo}, ${idade}a, objetivo ${LABELS_OBJETIVO[paciente.objetivo]}`,
    `Restrições: ${paciente.restricoes_alimentares.length ? paciente.restricoes_alimentares.join(', ') : 'nenhuma'} | Alergias: ${paciente.alergias.length ? paciente.alergias.join(', ') : 'nenhuma'}`,
    `Preferências: ${paciente.preferencias || 'não informadas'}${observacoes_extras ? ` | Obs: ${observacoes_extras}` : ''}`,
    `METAS (${numero_refeicoes} refeições): ${metas.meta_calorica_kcal} kcal | P ${metas.meta_proteina_g}g | C ${metas.meta_carboidrato_g}g | G ${metas.meta_gordura_g}g`,
    'TACO (id|nome|kcal|P|C|G):',
    formatarCatalogoCompacto(catalogoSelecionado),
  ].join('\n')

  const sugestao = await chamarGroqJson(
    systemPrompt,
    userPrompt,
    aiMealPlanSuggestionSchema,
    {
      model: getGroqModel(),
      fallbackModel: getGroqFastModel(),
      maxCompletionTokens: 2500,
    },
  )

  const refeicoesRecalculadas: MealPlanRefeicao[] = await Promise.all(
    sugestao.refeicoes.map(async (refeicao, index) => ({
      nome: refeicao.nome,
      horario: normalizarHorario(refeicao.horario),
      ordem: index,
      ...(refeicao.observacoes ? { observacoes: refeicao.observacoes } : {}),
      itens: await Promise.all(
        refeicao.itens.map((item) =>
          recalcularItemComTaco(item, catalogoPorId, catalogoCompleto),
        ),
      ),
    })),
  )

  const { refeicoes, totais } = ajustarCardapioParaMeta(
    refeicoesRecalculadas,
    metas.meta_calorica_kcal,
    catalogoPorId,
  )

  return {
    orientacoes_gerais: sugestao.orientacoes_gerais,
    refeicoes,
    totais,
  }
}

/**
 * Sugere exatamente 3 substituições nutricionalmente equivalentes para um
 * alimento usando a Groq AI e o catálogo TACO como referência.
 */
export async function substituirAlimentoComIa(
  input: SubstituirAlimentoInput,
): Promise<AiMealReplacement> {
  const { alimento, restricoes_alimentares, alergias } = input
  const { foods: catalogoCompleto } = await obterCatalogoTaco(200)

  const alimentoTaco = buscarPorNomeNoCatalogo(alimento.alimento_nome, catalogoCompleto)
  const macroPredominante = identificarMacroPredominante(alimento)
  const referenciaCatalogo = selecionarCatalogoParaIa({
    modo: 'substituicao',
    catalogo: catalogoCompleto,
    alimentoOriginal: {
      id: alimentoTaco?.id,
      nome: alimento.alimento_nome,
      categoria: alimentoTaco?.categoria,
      proteina_g: alimento.proteina_g,
      carboidrato_g: alimento.carboidrato_g,
      gordura_g: alimento.gordura_g,
    },
    restricoes: restricoes_alimentares,
    alergias,
  })

  const systemPrompt = [
    'Nutricionista clínica brasileira (Tabela TACO). Responda APENAS JSON válido, sem markdown.',
    'Sugira EXATAMENTE 3 substituições equivalentes no mesmo macronutriente predominante e calorias aproximadas, respeitando restrições e alergias.',
    'JSON: {"substituicoes":[{"alimento_nome":"string","quantidade_g":100,"medida_caseira":"string","motivo_equivalencia":"string"}]}',
  ].join('\n')

  const userPrompt = [
    `ORIGINAL: ${alimento.alimento_nome} (${alimento.quantidade_g}g) | ${alimento.calorias_kcal} kcal | P ${alimento.proteina_g}g C ${alimento.carboidrato_g}g G ${alimento.gordura_g}g | Macro: ${macroPredominante}`,
    `Restrições: ${restricoes_alimentares.length ? restricoes_alimentares.join(', ') : 'nenhuma'} | Alergias: ${alergias.length ? alergias.join(', ') : 'nenhuma'}`,
    'TACO (id|nome|kcal|P|C|G):',
    formatarCatalogoCompacto(referenciaCatalogo),
  ].join('\n')

  const resposta = await chamarGroqJson(
    systemPrompt,
    userPrompt,
    aiSubstituicaoResponseSchema,
    {
      model: getGroqFastModel(),
      maxCompletionTokens: 800,
    },
  )

  return {
    alimento_original: {
      nome: alimento.alimento_nome,
      quantidade_g: alimento.quantidade_g,
      calorias_kcal: alimento.calorias_kcal,
      proteina_g: alimento.proteina_g,
      carboidrato_g: alimento.carboidrato_g,
      gordura_g: alimento.gordura_g,
    },
    substituicoes: resposta.substituicoes,
  }
}
