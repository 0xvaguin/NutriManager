/**
 * Camada de acesso à Tabela TACO 4ª edição (NEPA/UNICAMP).
 *
 * Estratégia resiliente:
 * 1. Consulta a API externa definida em `TACO_API_URL` (timeout de 3 s e cache
 *    em memória de 1 hora), quando configurada.
 * 2. Em caso de indisponibilidade, timeout ou ausência da variável, usa o
 *    catálogo local curado em `src/data/taco-fallback.json` (118 alimentos).
 *
 * Todos os valores nutricionais são normalizados para a base de 100 g.
 */

import fallbackData from '@/data/taco-fallback.json'
import { sanitizeTacoNumber } from '@/lib/nutrition/calculations'
import { normalizeSearchTerm } from '@/lib/utils'
import type { TacoFood } from '@/types/nutrition'

export type TacoSource = 'api' | 'fallback'

export interface TacoSearchOptions {
  /** Termo livre de busca (nome do alimento). */
  q?: string
  /** Categoria exata (ex.: "Frutas"). */
  categoria?: string
  /** Limite de itens retornados (padrão 25, máximo 100). */
  limit?: number
}

export interface TacoSearchResult {
  foods: TacoFood[]
  total: number
  source: TacoSource
  /** Categorias disponíveis no catálogo efetivamente utilizado. */
  categorias: string[]
}

export interface TacoFoodResult {
  food: TacoFood | null
  source: TacoSource
}

/* =========================================================
   CATÁLOGO LOCAL
   ========================================================= */

const rawFallback = fallbackData as unknown as TacoFood[]

/** Catálogo local sanitizado e imutável. */
const FALLBACK_FOODS: TacoFood[] = rawFallback.map((food) => ({
  id: String(food.id),
  nome: String(food.nome ?? '').trim(),
  categoria: String(food.categoria ?? 'Outros').trim(),
  energia_kcal: sanitizeTacoNumber(food.energia_kcal),
  proteina_g: sanitizeTacoNumber(food.proteina_g),
  carboidrato_g: sanitizeTacoNumber(food.carboidrato_g),
  gordura_g: sanitizeTacoNumber(food.gordura_g),
  fibra_g: sanitizeTacoNumber(food.fibra_g),
  medida_caseira_padrao: food.medida_caseira_padrao,
  gramas_medida_padrao: food.gramas_medida_padrao,
}))

/** Retorna uma cópia do catálogo local completo. */
export function listarAlimentosFallback(): TacoFood[] {
  return FALLBACK_FOODS.map((food) => ({ ...food }))
}

/** Extrai as categorias únicas (ordenadas) de uma lista de alimentos. */
function extrairCategorias(foods: TacoFood[]): string[] {
  return Array.from(new Set(foods.map((food) => food.categoria))).sort((a, b) =>
    a.localeCompare(b, 'pt-BR'),
  )
}



/** Lista as categorias disponíveis no catálogo local. */
export function listarCategoriasTaco(): string[] {
  return extrairCategorias(FALLBACK_FOODS)
}

/* =========================================================
   API EXTERNA + CACHE
   ========================================================= */

const CACHE_TTL_MS = 60 * 60 * 1000 // 1 hora
const API_TIMEOUT_MS = 3000

interface CacheEntry {
  foods: TacoFood[]
  expiresAt: number
}

let apiCache: CacheEntry | null = null

function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === 'object'
    ? (value as Record<string, unknown>)
    : null
}

function asString(value: unknown): string {
  if (typeof value === 'string') return value.trim()
  if (typeof value === 'number' && Number.isFinite(value)) return String(value)
  return ''
}

/** Extrai a lista de alimentos de diferentes formatos de resposta da API. */
function extrairLista(payload: unknown): unknown[] {
  if (Array.isArray(payload)) return payload

  const record = asRecord(payload)
  if (!record) return []

  for (const key of ['foods', 'data', 'results', 'items', 'alimentos']) {
    const value = record[key]
    if (Array.isArray(value)) return value

    const nested = asRecord(value)
    if (nested) {
      for (const nestedKey of ['foods', 'data', 'results', 'items', 'alimentos']) {
        const nestedValue = nested[nestedKey]
        if (Array.isArray(nestedValue)) return nestedValue
      }
    }
  }

  return []
}

/** Busca um valor numérico em múltiplas chaves do objeto e dos nutrientes. */
function extrairNumero(
  record: Record<string, unknown>,
  nutrientes: Record<string, unknown> | null,
  keys: string[],
): number {
  for (const key of keys) {
    if (record[key] !== undefined && record[key] !== null) {
      return sanitizeTacoNumber(record[key])
    }
    if (nutrientes && nutrientes[key] !== undefined && nutrientes[key] !== null) {
      return sanitizeTacoNumber(nutrientes[key])
    }
  }
  return 0
}

/** Mapeia um item bruto da API externa para o modelo unificado `TacoFood`. */
function mapearAlimentoExterno(raw: unknown, index: number): TacoFood | null {
  const record = asRecord(raw)
  if (!record) return null

  const nome = asString(
    record.nome ??
      record.name ??
      record.description ??
      record.descricao ??
      record.title ??
      record.alimento,
  )
  if (!nome) return null

  const nutrientes =
    asRecord(record.nutrients) ??
    asRecord(record.nutrientes) ??
    asRecord(record.nutrition) ??
    null

  const id =
    asString(record.id ?? record.codigo ?? record.code ?? record.uuid) ||
    `api-${index + 1}`

  const categoria =
    asString(
      record.categoria ??
        record.category ??
        record.grupo ??
        record.group ??
        record.class,
    ) || 'Outros'

  const energia = extrairNumero(record, nutrientes, [
    'energia_kcal',
    'energia',
    'energy_kcal',
    'energy',
    'kcal',
    'calorias',
    'calories',
  ])

  const proteina = extrairNumero(record, nutrientes, [
    'proteina_g',
    'proteina',
    'protein_g',
    'protein',
    'proteins',
  ])

  const carboidrato = extrairNumero(record, nutrientes, [
    'carboidrato_g',
    'carboidrato',
    'carbohydrate_g',
    'carbohydrate',
    'carbohydrates',
    'carbs',
  ])

  const gordura = extrairNumero(record, nutrientes, [
    'gordura_g',
    'gordura',
    'lipid_g',
    'lipid',
    'lipids',
    'fat_g',
    'fat',
  ])

  const fibra = extrairNumero(record, nutrientes, [
    'fibra_g',
    'fibra',
    'fiber_g',
    'fiber',
    'fibers',
  ])

  const medida = asString(
    record.medida_caseira_padrao ??
      record.medida_caseira ??
      record.measure ??
      record.household_measure,
  )

  const gramas = sanitizeTacoNumber(
    record.gramas_medida_padrao ?? record.gramas_medida ?? record.measure_grams,
  )

  return {
    id,
    nome,
    categoria,
    energia_kcal: energia,
    proteina_g: proteina,
    carboidrato_g: carboidrato,
    gordura_g: gordura,
    fibra_g: fibra,
    ...(medida ? { medida_caseira_padrao: medida } : {}),
    ...(gramas > 0 ? { gramas_medida_padrao: gramas } : {}),
  }
}

/** Consulta a API externa com timeout e cache. Retorna `null` em falha. */
async function buscarAlimentosApi(): Promise<TacoFood[] | null> {
  const url = process.env.TACO_API_URL
  if (!url) return null

  if (apiCache && Date.now() < apiCache.expiresAt) {
    return apiCache.foods
  }

  try {
    const response = await fetch(url, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(API_TIMEOUT_MS),
      cache: 'no-store',
    })

    if (!response.ok) return null

    const payload: unknown = await response.json()
    const foods = extrairLista(payload)
      .map((item, index) => mapearAlimentoExterno(item, index))
      .filter((food): food is TacoFood => food !== null)

    if (foods.length === 0) return null

    apiCache = { foods, expiresAt: Date.now() + CACHE_TTL_MS }
    return foods
  } catch {
    return null
  }
}

/* =========================================================
   BUSCA E RANKING
   ========================================================= */

function pontuarBusca(food: TacoFood, termo: string): number {
  if (!termo) return 0

  const nome = normalizeSearchTerm(food.nome)

  if (nome === termo) return 100
  if (nome.startsWith(termo)) return 80

  const indice = nome.indexOf(termo)
  if (indice >= 0) return 60 - Math.min(indice, 20)

  const tokens = termo.split(' ').filter(Boolean)
  if (tokens.length > 1 && tokens.every((token) => nome.includes(token))) {
    return 40
  }

  return -1
}

function filtrarAlimentos(
  foods: TacoFood[],
  { q, categoria, limit = 25 }: TacoSearchOptions,
): TacoFood[] {
  const termo = normalizeSearchTerm(q ?? '')
  const categoriaNormalizada = normalizeSearchTerm(categoria ?? '')
  const limite = Math.min(Math.max(Math.trunc(limit) || 25, 1), 100)

  const filtrados = foods.filter((food) => {
    if (
      categoriaNormalizada &&
      normalizeSearchTerm(food.categoria) !== categoriaNormalizada
    ) {
      return false
    }

    if (!termo) return true
    return pontuarBusca(food, termo) >= 0
  })

  if (termo) {
    filtrados.sort((a, b) => {
      const diff = pontuarBusca(b, termo) - pontuarBusca(a, termo)
      if (diff !== 0) return diff
      return a.nome.localeCompare(b.nome, 'pt-BR')
    })
  } else {
    filtrados.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
  }

  return filtrados.slice(0, limite)
}

/**
 * Busca alimentos TACO por nome e/ou categoria.
 *
 * Usa a API externa quando disponível e cai automaticamente no catálogo local
 * curado em caso de falha, timeout ou ausência de configuração.
 */
export async function buscarAlimentosTaco(
  options: TacoSearchOptions = {},
): Promise<TacoSearchResult> {
  const apiFoods = await buscarAlimentosApi()

  if (apiFoods) {
    const foods = filtrarAlimentos(apiFoods, options)
    return {
      foods,
      total: foods.length,
      source: 'api',
      categorias: extrairCategorias(apiFoods),
    }
  }

  const foods = filtrarAlimentos(FALLBACK_FOODS, options)
  return {
    foods,
    total: foods.length,
    source: 'fallback',
    categorias: listarCategoriasTaco(),
  }
}

/** Busca um alimento TACO pelo identificador. */
export async function buscarAlimentoTacoPorId(
  id: string,
): Promise<TacoFoodResult> {
  const alvo = id.trim()
  if (!alvo) return { food: null, source: 'fallback' }

  const apiFoods = await buscarAlimentosApi()
  if (apiFoods) {
    const food = apiFoods.find((item) => item.id === alvo)
    if (food) return { food, source: 'api' }
  }

  const food = FALLBACK_FOODS.find((item) => item.id === alvo)
  return { food: food ? { ...food } : null, source: 'fallback' }
}

/**
 * Retorna o catálogo completo (API externa ou fallback), respeitando um limite.
 * Útil para o assistente de IA montar planos com alimentos reais.
 */
export async function obterCatalogoTaco(
  limit = 200,
): Promise<TacoSearchResult> {
  const apiFoods = await buscarAlimentosApi()

  if (apiFoods) {
    const foods = apiFoods.slice(0, Math.max(1, limit))
    return {
      foods,
      total: foods.length,
      source: 'api',
      categorias: extrairCategorias(apiFoods),
    }
  }

  const foods = FALLBACK_FOODS.slice(0, Math.max(1, limit)).map((food) => ({
    ...food,
  }))
  return {
    foods,
    total: foods.length,
    source: 'fallback',
    categorias: listarCategoriasTaco(),
  }
}
