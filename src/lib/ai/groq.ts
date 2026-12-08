import Groq from 'groq-sdk'
import { z } from 'zod'
import {
  calcularItemTaco,
  calcularTotaisItens,
  LABELS_OBJETIVO,
  type ValoresNutricionais,
} from '@/lib/nutrition/calculations'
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

async function chamarGroqJson<T>(
  systemPrompt: string,
  userPrompt: string,
  schema: z.ZodType<T>,
): Promise<T> {
  const client = getGroqClient()
  const model = getGroqModel()

  let content: string | null | undefined

  try {
    const completion = await client.chat.completions.create({
      model,
      temperature: 0.35,
      max_completion_tokens: 3072,
      reasoning_effort: 'low',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
    })
    content = completion.choices[0]?.message?.content
  } catch (error) {
    if (error instanceof GroqConfigError) throw error
    const detail = error instanceof Error ? error.message : 'erro desconhecido'
    throw new GroqApiError(`Falha na comunicação com a Groq AI: ${detail}`)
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

function formatarCatalogoCompacto(foods: TacoFood[], incluirCategoria = false): string {
  return foods
    .map((food) =>
      incluirCategoria
        ? `${food.id}|${food.nome}|${food.categoria}|${food.energia_kcal}|${food.proteina_g}|${food.carboidrato_g}|${food.gordura_g}`
        : `${food.id}|${food.nome}|${food.energia_kcal}|${food.proteina_g}|${food.carboidrato_g}|${food.gordura_g}`,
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
  alimento: SubstituirAlimentoInput['alimento'],
): string {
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
  const { foods: catalogo } = await obterCatalogoTaco(120)
  const catalogoPorId = new Map(catalogo.map((food) => [food.id, food]))
  const idade = resolverIdadePaciente(paciente)

  const systemPrompt = [
    'Você é uma nutricionista clínica brasileira especialista em prescrição alimentar baseada na Tabela TACO (4ª edição).',
    'Responda EXCLUSIVAMENTE em JSON válido, sem markdown ou texto fora do objeto JSON.',
    'Selecione alimentos reais presentes no catálogo TACO fornecido, preservando o `taco_id` exato e ajustando `quantidade_g` para atingir as metas diárias.',
    'Respeite rigorosamente restrições alimentares e alergias do paciente.',
    'Formato obrigatório do JSON:',
    '{',
    '  "orientacoes_gerais": "string com orientações clínicas práticas e hidratação",',
    '  "refeicoes": [',
    '    {',
    '      "nome": "Ex.: Café da manhã",',
    '      "horario": "Ex.: 07:30",',
    '      "observacoes": "string opcional",',
    '      "itens": [',
    '        { "taco_id": "id do catálogo ou null", "alimento_nome": "nome do alimento", "quantidade_g": 100, "medida_caseira": "Ex.: 1 unidade média" }',
    '      ]',
    '    }',
    '  ]',
    '}',
  ].join('\n')

  const userPrompt = [
    'DADOS DO PACIENTE:',
    `- Nome: ${paciente.nome || 'Paciente'}`,
    `- Sexo: ${paciente.sexo}`,
    `- Idade: ${idade} anos`,
    `- Objetivo clínico: ${LABELS_OBJETIVO[paciente.objetivo]}`,
    `- Restrições alimentares: ${paciente.restricoes_alimentares.length ? paciente.restricoes_alimentares.join(', ') : 'nenhuma'}`,
    `- Alergias: ${paciente.alergias.length ? paciente.alergias.join(', ') : 'nenhuma'}`,
    `- Preferências: ${paciente.preferencias || 'não informadas'}`,
    observacoes_extras ? `- Observações extras: ${observacoes_extras}` : null,
    '',
    'METAS DIÁRIAS:',
    `- Calorias: ${metas.meta_calorica_kcal} kcal`,
    `- Proteínas: ${metas.meta_proteina_g} g`,
    `- Carboidratos: ${metas.meta_carboidrato_g} g`,
    `- Gorduras: ${metas.meta_gordura_g} g`,
    `- Quantidade de refeições: ${numero_refeicoes}`,
    '',
    'CATÁLOGO TACO (id|nome|kcal/100g|P|C|G):',
    formatarCatalogoCompacto(catalogo),
  ]
    .filter((linha) => linha !== null)
    .join('\n')

  const sugestao = await chamarGroqJson(
    systemPrompt,
    userPrompt,
    aiMealPlanSuggestionSchema,
  )

  const refeicoes: MealPlanRefeicao[] = await Promise.all(
    sugestao.refeicoes.map(async (refeicao, index) => ({
      nome: refeicao.nome,
      horario: normalizarHorario(refeicao.horario),
      ordem: index,
      ...(refeicao.observacoes ? { observacoes: refeicao.observacoes } : {}),
      itens: await Promise.all(
        refeicao.itens.map((item) =>
          recalcularItemComTaco(item, catalogoPorId, catalogo),
        ),
      ),
    })),
  )

  const totais = calcularTotaisItens(refeicoes.flatMap((refeicao) => refeicao.itens))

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
  const { foods: catalogo } = await obterCatalogoTaco(120)

  const alimentoTaco = buscarPorNomeNoCatalogo(alimento.alimento_nome, catalogo)
  const referenciaCatalogo = alimentoTaco
    ? [
        ...catalogo.filter((item) => item.categoria === alimentoTaco.categoria),
        ...catalogo.filter((item) => item.categoria !== alimentoTaco.categoria),
      ].slice(0, 120)
    : catalogo

  const macroPredominante = identificarMacroPredominante(alimento)

  const systemPrompt = [
    'Você é uma nutricionista clínica brasileira especialista em substituições alimentares pela Tabela TACO.',
    'Responda EXCLUSIVAMENTE em JSON válido, sem markdown ou texto adicional.',
    'Sugira EXATAMENTE 3 substituições equivalentes no mesmo macronutriente predominante e calorias aproximadas do alimento original.',
    'Nunca sugira alimentos incompatíveis com as restrições alimentares ou alergias informadas.',
    'Formato obrigatório do JSON:',
    '{',
    '  "substituicoes": [',
    '    {',
    '      "alimento_nome": "nome do alimento substituto",',
    '      "quantidade_g": 100,',
    '      "medida_caseira": "Ex.: 4 colheres de sopa",',
    '      "motivo_equivalencia": "breve explicação clínica da equivalência"',
    '    }',
    '  ]',
    '}',
  ].join('\n')

  const userPrompt = [
    'ALIMENTO ORIGINAL:',
    `- Nome: ${alimento.alimento_nome}`,
    `- Quantidade: ${alimento.quantidade_g} g`,
    `- Calorias: ${alimento.calorias_kcal} kcal`,
    `- Proteínas: ${alimento.proteina_g} g | Carboidratos: ${alimento.carboidrato_g} g | Gorduras: ${alimento.gordura_g} g`,
    `- Macronutriente predominante a preservar: ${macroPredominante}`,
    `- Restrições alimentares: ${restricoes_alimentares.length ? restricoes_alimentares.join(', ') : 'nenhuma'}`,
    `- Alergias: ${alergias.length ? alergias.join(', ') : 'nenhuma'}`,
    '',
    'CATÁLOGO TACO DE REFERÊNCIA (id|nome|categoria|kcal/100g|P|C|G):',
    formatarCatalogoCompacto(referenciaCatalogo, true),
  ].join('\n')

  const resposta = await chamarGroqJson(
    systemPrompt,
    userPrompt,
    aiSubstituicaoResponseSchema,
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
